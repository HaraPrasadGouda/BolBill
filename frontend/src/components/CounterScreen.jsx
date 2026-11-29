import { useEffect, useRef, useState } from "react";
import BillItemRow from "./BillItemRow.jsx";
import CheckoutPanel from "./CheckoutPanel.jsx";
import CounterQRModal from "./CounterQRModal.jsx";
import { EngineStatusCard, PriceMemoryCard } from "./CounterSidePanels.jsx";
import ParkTabs from "./ParkTabs.jsx";
import SettingsModal from "./SettingsModal.jsx";
import VoiceCapture from "./VoiceCapture.jsx";
import {
  MicIcon,
  ReceiptIcon,
  SettingsIcon,
  StoreIcon,
} from "./Icons.jsx";
import {
  BILL_MODES,
  createBillNumber,
  createParkedBill,
} from "../data/contract.js";
import {
  addClosedBill,
  addCustomDictionaryEntry,
  getCounterState,
  getCustomDictionary,
  getCustomers,
  getParkedBills,
  getPriceMemory,
  getSettings,
  rememberPrice,
  resetDemoData,
  saveCounterState,
  saveParkedBills,
  savePriceMemory,
  saveSettings,
  updateCustomer,
} from "../data/storage.js";
import {
  normalizeText,
  parseUtterance,
  recalculateItemPrice,
} from "../parser/hinglishParser.js";
import { pickBestAlternative } from "../parser/pickBestAlternative.js";
import { formatINR } from "../lib/format.js";
import { buildCompactReceiptUrl } from "../lib/receiptUrl.js";

const SAMPLE_CHIPS = [
  "ek 1 kg ka aata 150 ka, ek garam masala 100g 120 ka, do dus rupe ka paste, ek refined oil 200 ka, ek doodh",
  "doodh 33 ka",
  "ek paste kam kar do",
];

const SpeechRecognitionCtor =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

function loadCounter() {
  let bills = getParkedBills();

  if (bills.length === 0) {
    const first = createParkedBill({ label: "Customer #1", items: [] });
    saveParkedBills([first]);
    bills = [first];
  }

  const stored = getCounterState();
  const activeParkId = bills.some((bill) => bill.id === stored.activeParkId)
    ? stored.activeParkId
    : bills[0].id;

  return { bills, activeParkId };
}

function speechErrorMessage(code) {
  if (code === "not-allowed" || code === "service-not-allowed") {
    return "Mic blocked. Allow microphone access in Chrome, or type the order.";
  }
  if (code === "no-speech") {
    return "No speech heard. Try again or type into the box.";
  }
  if (code === "audio-capture") {
    return "No microphone found. Check your mic or type the order.";
  }
  if (code === "network") {
    return "Speech needs internet in this browser. Type the order or use Wispr Flow.";
  }
  return "Could not hear that. Try again or type into the box.";
}

function billTotal(items) {
  return items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0);
}

export default function CounterScreen() {
  const [counter, setCounter] = useState(loadCounter);
  const [priceMemory, setPriceMemory] = useState(getPriceMemory);
  const [customDictionary, setCustomDictionary] = useState(getCustomDictionary);
  const [settings, setSettings] = useState(getSettings);
  const [customers, setCustomers] = useState(getCustomers);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [qr, setQr] = useState(null);
  const [lastUdhaar, setLastUdhaar] = useState(null);
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [warnings, setWarnings] = useState([]);
  const [lastSummary, setLastSummary] = useState("");
  const [toast, setToast] = useState("");

  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef("");
  const hadSpeechErrorRef = useRef(false);
  const parseRef = useRef(null);
  const keepListeningRef = useRef(false);
  const manualStopRef = useRef(false);
  const freshStartRef = useRef(false);
  const restartCountRef = useRef(0);

  const activeBill =
    counter.bills.find((bill) => bill.id === counter.activeParkId) ||
    counter.bills[0];
  const items = activeBill?.items || [];
  const total = billTotal(items);

  const itemsRef = useRef(items);
  const priceMemoryRef = useRef(priceMemory);
  const customDictionaryRef = useRef(customDictionary);
  itemsRef.current = items;
  priceMemoryRef.current = priceMemory;
  customDictionaryRef.current = customDictionary;

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function updateActiveBill(nextItems) {
    setCounter((current) => {
      const nextBills = current.bills.map((bill) =>
        bill.id === current.activeParkId
          ? { ...bill, items: nextItems, updatedAt: new Date().toISOString() }
          : bill,
      );
      saveParkedBills(nextBills);
      return { ...current, bills: nextBills };
    });
  }

  function parseTranscript(text) {
    const value = String(text ?? "").trim();
    if (!value) return;

    setTranscript(value);
    setVoiceError("");

    try {
      const result = parseUtterance(value, {
        currentItems: items,
        priceMemory,
        customDictionary,
      });

      updateActiveBill(result.items);
      const savedMemory = savePriceMemory(result.priceMemory);
      setPriceMemory(savedMemory);
      setWarnings(result.warnings || []);

      const nextTotal = billTotal(result.items);
      setLastSummary(
        `${result.operations.length} operation${
          result.operations.length === 1 ? "" : "s"
        } · ${formatINR(nextTotal)} · ${result.engineMode}`,
      );

      // The spoken text now lives under each row. Clear the box so an extra
      // tap on "Add to bill" cannot silently double the order.
      setTranscript("");

      if (result.operations.some((operation) => operation.type === "clear")) {
        setToast("Bill cleared. Speak the items again to start fresh.");
      }

      const changedPrices = Object.entries(result.updatedPriceMemory || {});
      if (changedPrices.length > 0) {
        setToast(
          `Price memory updated: ${changedPrices
            .map(([name, price]) => `${name} ${formatINR(price)}`)
            .join(", ")}`,
        );
      }
    } catch {
      setWarnings(["Could not parse that order. Try again or type it differently."]);
    }
  }

  parseRef.current = parseTranscript;

  useEffect(() => {
    if (!SpeechRecognitionCtor) return undefined;

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "hi-IN";
    // Keep the mic open until the shopkeeper taps Stop. Short pauses between
    // items must not end the order.
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;

    const parseForChoice = (text) =>
      parseUtterance(text, {
        currentItems: itemsRef.current,
        priceMemory: priceMemoryRef.current,
        customDictionary: customDictionaryRef.current,
      });

    recognition.onstart = () => {
      if (freshStartRef.current) {
        finalTranscriptRef.current = "";
        setTranscript("");
        freshStartRef.current = false;
      }
      hadSpeechErrorRef.current = false;
      setListening(true);
      setVoiceError("");
    };

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const chunk = result[0]?.transcript || "";

        if (result.isFinal) {
          const alternatives = Array.from(
            { length: Math.min(result.length || 0, 5) },
            (_, alternativeIndex) => result[alternativeIndex]?.transcript || "",
          );
          const best = pickBestAlternative(alternatives, parseForChoice);
          if (best) finalText += `${best} `;
        } else {
          interimText += `${chunk} `;
        }
      }

      if (finalText) {
        finalTranscriptRef.current += finalText;
        restartCountRef.current = 0;
      }
      setTranscript(`${finalTranscriptRef.current}${interimText}`.trim());
    };

    recognition.onerror = (event) => {
      // Chrome fires "no-speech" as soon as it hears silence, even with
      // continuous = true. That is not a failure — keep listening and let
      // onend reopen the session.
      if (event.error === "no-speech") {
        hadSpeechErrorRef.current = false;
        setVoiceError("");
        return;
      }

      hadSpeechErrorRef.current = true;
      manualStopRef.current = true;
      keepListeningRef.current = false;
      setListening(false);
      setVoiceError(speechErrorMessage(event.error));
    };

    recognition.onend = () => {
      const finalText = finalTranscriptRef.current.trim();

      if (!manualStopRef.current && keepListeningRef.current) {
        // Chrome can still end a continuous session after a long silence.
        // Reopen it so a tap-on/tap-off order keeps listening, but cap the
        // retries so a broken mic cannot spin forever.
        if (restartCountRef.current < 5) {
          restartCountRef.current += 1;
          try {
            recognition.start();
            return;
          } catch {
            // fall through to a clean stop below
          }
        }
        manualStopRef.current = true;
        keepListeningRef.current = false;
        setListening(false);
        if (finalText) parseRef.current?.(finalText);
        else setVoiceError("Mic paused. Tap Speak to continue.");
        return;
      }

      setListening(false);
      keepListeningRef.current = false;
      if (finalText) parseRef.current?.(finalText);
      else if (!hadSpeechErrorRef.current) {
        setVoiceError("No speech heard. Try again or type into the box.");
      }
    };

    recognitionRef.current = recognition;

    return () => {
      keepListeningRef.current = false;
      manualStopRef.current = true;
      recognition.onstart = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
      recognitionRef.current = null;
    };
  }, []);

  function toggleMic() {
    const recognition = recognitionRef.current;
    if (!recognition) return;

    if (keepListeningRef.current) {
      manualStopRef.current = true;
      keepListeningRef.current = false;
      setListening(false);
      recognition.stop();
      return;
    }

    try {
      freshStartRef.current = true;
      manualStopRef.current = false;
      keepListeningRef.current = true;
      restartCountRef.current = 0;
      finalTranscriptRef.current = "";
      hadSpeechErrorRef.current = false;
      setTranscript("");
      setVoiceError("");
      recognition.start();
    } catch {
      keepListeningRef.current = false;
      setVoiceError("Mic is already starting. Tap again in a moment.");
    }
  }

  function handleSample(sample) {
    setTranscript(sample);
    parseTranscript(sample);
  }

  function selectBill(id) {
    setCounter((current) => ({ ...current, activeParkId: id }));
    saveCounterState({ activeParkId: id });
    setTranscript("");
    setWarnings([]);
    setLastSummary("");
  }

  function newBill() {
    setCounter((current) => {
      const nextNumber = current.bills.length + 1;
      const bill = createParkedBill({
        label: `Customer #${nextNumber}`,
        items: [],
      });
      const nextBills = [...current.bills, bill];
      saveParkedBills(nextBills);
      saveCounterState({ activeParkId: bill.id });
      return { bills: nextBills, activeParkId: bill.id };
    });
    setTranscript("");
    setWarnings([]);
    setLastSummary("");
  }

  function handleSaveSettings(nextSettings) {
    const saved = saveSettings(nextSettings);
    setSettings(saved);
    setSettingsOpen(false);
    setToast("Shop settings saved.");
  }

  function handleLoadDemo() {
    setSettingsOpen(false);
    parseTranscript(SAMPLE_CHIPS[0]);
    setToast("Demo order loaded into the current bill.");
  }

  function handleResetData() {
    const fresh = resetDemoData();
    setPriceMemory(fresh.priceMemory);
    setSettings(fresh.settings);
    setCustomDictionary(fresh.customDictionary);
    setCustomers(fresh.customers);
    setCounter(loadCounter());
    setTranscript("");
    setWarnings([]);
    setLastSummary("");
    setLastUdhaar(null);
    setQr(null);
    setSettingsOpen(false);
    setToast("Demo data reset. Fresh shop is ready.");
  }

  function handleRename(item, nextName) {
    const spokenKey = normalizeText(item.englishName);
    const nextDictionary = addCustomDictionaryEntry(spokenKey, nextName);
    setCustomDictionary(nextDictionary);

    updateActiveBill(
      items.map((row) =>
        row.englishName === item.englishName
          ? { ...row, englishName: nextName, isUnknownName: false }
          : row,
      ),
    );
    setWarnings((current) =>
      current.filter((warning) => !warning.includes(item.englishName)),
    );
    setToast(`Saved “${nextName}” to your local dictionary.`);
  }

  function handlePriceChange(item, nextPrice) {
    const updated = recalculateItemPrice(item, nextPrice);
    updateActiveBill(
      items.map((row) => (row.id === item.id ? updated : row)),
    );

    const nextMemory = rememberPrice(updated.englishName, nextPrice);
    setPriceMemory(nextMemory);
    setToast(
      `${updated.englishName} set to ${formatINR(nextPrice)}. Future bills will use it.`,
    );
  }

  function receiptPayload(billNumber, timestamp) {
    return {
      shopName: settings.shopName,
      shopUpiId: settings.shopUpiId,
      billNumber,
      timestamp,
      total,
      items: items.map((item) => ({
        englishName: item.englishName,
        qty: item.qty,
        unit: item.unit,
        unitPrice: item.unitPrice,
      })),
    };
  }

  function closeCurrentBill(mode, customerName = "") {
    if (items.length === 0) {
      setToast("Add items before closing a sale.");
      return null;
    }

    const timestamp = new Date().toISOString();
    const billNumber = createBillNumber(timestamp);
    addClosedBill({
      items,
      total,
      mode,
      customerName,
      billNumber,
      timestamp,
    });

    updateActiveBill([]);
    setTranscript("");
    setWarnings([]);
    setLastSummary("");
    setLastUdhaar(null);
    return { billNumber, timestamp };
  }

  function handleCash() {
    const closed = closeCurrentBill(BILL_MODES.CASH);
    if (!closed) return;

    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new window.SpeechSynthesisUtterance(
          `Cash received. Bill ${closed.billNumber}, ${formatINR(total)}`,
        );
        utterance.lang = "en-IN";
        window.speechSynthesis.speak(utterance);
      } catch {
        // Speech confirmation is a nice-to-have; the sale is already saved.
      }
    }

    setToast(
      `Cash received · ${closed.billNumber} · ${formatINR(total)}`,
    );
  }

  function handleQR() {
    if (items.length === 0) {
      setToast("Add items before closing a sale.");
      return;
    }

    const timestamp = new Date().toISOString();
    const billNumber = createBillNumber(timestamp);
    const payload = receiptPayload(billNumber, timestamp);

    setQr({
      receiptUrl: buildCompactReceiptUrl(payload),
      billNumber,
      timestamp,
      items: [...items],
      total,
      itemCount: items.length,
    });
  }

  function handleReceived() {
    if (!qr) return;

    addClosedBill({
      items: qr.items,
      total: qr.total,
      mode: BILL_MODES.QR_PAID,
      customerName: "",
      billNumber: qr.billNumber,
      timestamp: qr.timestamp,
    });

    setQr(null);
    updateActiveBill([]);
    setTranscript("");
    setWarnings([]);
    setLastSummary("");
    setLastUdhaar(null);
    setToast(
      `QR payment received · ${qr.billNumber} · ${formatINR(qr.total)}`,
    );
  }

  function handleUdhaar(customer) {
    const closed = closeCurrentBill(BILL_MODES.UDHAAR, customer.name);
    if (!closed) return;

    const nextBalance = customer.udhaarBalance + total;
    const updated =
      updateCustomer(customer.id, { udhaarBalance: nextBalance }) ||
      { ...customer, udhaarBalance: nextBalance };
    setCustomers(getCustomers());

    const payload = receiptPayload(closed.billNumber, closed.timestamp);
    setLastUdhaar({
      customer: updated,
      items: [...items],
      total,
      billNumber: closed.billNumber,
      receiptUrl: buildCompactReceiptUrl(payload),
    });
    setToast(`${customer.name} · ${formatINR(total)} added to udhaar`);
  }

  return (
    <div className="counter-screen">
      <div className="counter-head">
        <div className="counter-title">
          <span className="counter-brand">BolBill</span>
          <span className="counter-sep">|</span>
          <span className="counter-shop" title={settings.shopName}>
            {settings.shopName}
          </span>
        </div>

        <div className="counter-head-actions">
          <span className="engine-pill">rule_parser · zero key</span>
          <button
            type="button"
            className="settings-button"
            onClick={() => setSettingsOpen(true)}
          >
            <SettingsIcon size={17} />
            Settings
          </button>
        </div>
      </div>

      <div className="counter-layout">
        <div className="counter-main">
          <section className="counter-card park-card">
            <div className="card-head">
              <div>
                <span className="section-kicker">Parked bills</span>
                <h3>Serve the next customer</h3>
              </div>
              <span className="badge badge-neutral">
                {counter.bills.length} tab{counter.bills.length === 1 ? "" : "s"}
              </span>
            </div>
            <ParkTabs
              bills={counter.bills}
              activeId={counter.activeParkId}
              onSelect={selectBill}
              onNew={newBill}
            />
          </section>

          <VoiceCapture
            transcript={transcript}
            onTranscriptChange={setTranscript}
            onParse={() => parseTranscript(transcript)}
            listening={listening}
            onToggleMic={toggleMic}
            speechSupported={Boolean(SpeechRecognitionCtor)}
            voiceError={voiceError}
            sampleChips={SAMPLE_CHIPS}
            onSample={handleSample}
          />

          <section className="counter-card bill-card">
            <div className="card-head">
              <div>
                <span className="section-kicker">Current bill</span>
                <h3>{activeBill?.label || "Customer"}</h3>
              </div>
              <div className="bill-head-actions">
                <span className="bill-count">
                  {items.length} item{items.length === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  className="mini-button"
                  onClick={() => {
                    updateActiveBill([]);
                    setTranscript("");
                    setWarnings([]);
                    setToast("Bill cleared. Speak the items again to start fresh.");
                  }}
                  disabled={items.length === 0}
                >
                  Clear bill
                </button>
              </div>
            </div>

            {items.length === 0 ? (
              <div className="bill-empty">
                <span className="empty-orb">
                  <MicIcon size={28} />
                </span>
                <strong>No items yet</strong>
                <p>
                  Tap Speak, type an order, or try a sample. Spoken text stays
                  under each English item for the shopkeeper.
                </p>
              </div>
            ) : (
              <ul className="bill-list">
                {items.map((item) => (
                  <BillItemRow
                    key={item.id}
                    item={item}
                    onRename={handleRename}
                    onPriceChange={handlePriceChange}
                  />
                ))}
              </ul>
            )}

            <div className="bill-total-row">
              <div>
                <span className="bill-total-label">Running total</span>
                <small>Shopkeeper view · spoken text stays local</small>
              </div>
              <strong>{formatINR(total)}</strong>
            </div>
          </section>

          <CheckoutPanel
            items={items}
            total={total}
            customers={customers}
            settings={settings}
            onCash={handleCash}
            onQR={handleQR}
            onUdhaar={handleUdhaar}
            lastUdhaar={lastUdhaar}
          />
        </div>

        <aside className="counter-side">
          <PriceMemoryCard priceMemory={priceMemory} />
          <EngineStatusCard warnings={warnings} lastSummary={lastSummary} />

          <section className="counter-card shop-card">
            <div className="card-head">
              <div>
                <span className="section-kicker">Shop</span>
                <h3>{settings.shopName}</h3>
              </div>
              <span className="panel-icon tone-green">
                <StoreIcon size={19} />
              </span>
            </div>
            <div className="shop-meta">
              <span>
                <ReceiptIcon size={15} />
                {settings.shopUpiId || "UPI ID not set"}
              </span>
              <span>Receipt link uses PUBLIC_BASE_URL or this origin.</span>
            </div>
          </section>
        </aside>
      </div>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        onLoadDemo={handleLoadDemo}
        onResetData={handleResetData}
      />

      <CounterQRModal
        open={Boolean(qr)}
        qr={qr}
        onClose={() => setQr(null)}
        onReceived={handleReceived}
      />

      {toast ? (
        <div className="counter-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
