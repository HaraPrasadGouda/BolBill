import { useEffect, useRef, useState } from "react";
import BillItemRow from "./BillItemRow.jsx";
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
import { createParkedBill } from "../data/contract.js";
import {
  addCustomDictionaryEntry,
  getCounterState,
  getCustomDictionary,
  getParkedBills,
  getPriceMemory,
  getSettings,
  rememberPrice,
  saveCounterState,
  saveParkedBills,
  savePriceMemory,
  saveSettings,
} from "../data/storage.js";
import {
  normalizeText,
  parseUtterance,
  recalculateItemPrice,
} from "../parser/hinglishParser.js";
import { formatINR } from "../lib/format.js";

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
  const [settingsOpen, setSettingsOpen] = useState(false);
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

  const activeBill =
    counter.bills.find((bill) => bill.id === counter.activeParkId) ||
    counter.bills[0];
  const items = activeBill?.items || [];
  const total = billTotal(items);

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
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      finalTranscriptRef.current = "";
      hadSpeechErrorRef.current = false;
      setListening(true);
      setVoiceError("");
      setTranscript("");
    };

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const chunk = result[0]?.transcript || "";
        if (result.isFinal) finalText += `${chunk} `;
        else interimText += `${chunk} `;
      }

      if (finalText) finalTranscriptRef.current += finalText;
      setTranscript(`${finalTranscriptRef.current}${interimText}`.trim());
    };

    recognition.onerror = (event) => {
      hadSpeechErrorRef.current = true;
      setListening(false);
      setVoiceError(speechErrorMessage(event.error));
    };

    recognition.onend = () => {
      setListening(false);
      const finalText = finalTranscriptRef.current.trim();
      if (finalText) {
        parseRef.current?.(finalText);
      } else if (!hadSpeechErrorRef.current) {
        setVoiceError("No speech heard. Try again or type into the box.");
      }
    };

    recognitionRef.current = recognition;

    return () => {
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

    if (listening) {
      recognition.stop();
      return;
    }

    try {
      finalTranscriptRef.current = "";
      hadSpeechErrorRef.current = false;
      setTranscript("");
      setVoiceError("");
      recognition.start();
    } catch {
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
              <span className="bill-count">
                {items.length} item{items.length === 1 ? "" : "s"}
              </span>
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

          <section className="counter-card checkout-placeholder">
            <div>
              <span className="section-kicker">Checkout</span>
              <h3>Sale buttons land next</h3>
              <p>
                Pay now (QR), Cash received and Udhaar are added in Prompt 4.
              </p>
            </div>
            <div className="checkout-actions">
              <button type="button" className="btn btn-ghost" disabled>
                Pay now (QR)
              </button>
              <button type="button" className="btn btn-ghost" disabled>
                Cash received
              </button>
              <button type="button" className="btn btn-ghost" disabled>
                Udhaar
              </button>
            </div>
          </section>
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
      />

      {toast ? (
        <div className="counter-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
