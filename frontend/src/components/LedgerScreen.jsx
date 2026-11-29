import { useState } from "react";
import { Link } from "react-router-dom";
import AddRegularModal from "./AddRegularModal.jsx";
import SettlementModal from "./SettlementModal.jsx";
import {
  ArrowIcon,
  CheckIcon,
  LedgerIcon,
  PlusIcon,
  ReceiptIcon,
  WhatsappIcon,
} from "./Icons.jsx";
import { BILL_MODES } from "../data/contract.js";
import {
  addCustomer,
  addSettlement,
  getClosedBillsForDay,
  getCustomers,
  getSettlements,
  getSettings,
  updateCustomer,
} from "../data/storage.js";
import { formatINR, initials } from "../lib/format.js";
import { buildCompactReceiptUrl } from "../lib/receiptUrl.js";
import { buildReminderText, buildWhatsAppLink } from "../lib/shareText.js";

const MODE_COPY = {
  [BILL_MODES.CASH]: { label: "Cash", className: "mode-cash" },
  [BILL_MODES.QR_PAID]: { label: "QR paid", className: "mode-qr" },
  [BILL_MODES.UDHAAR]: { label: "Udhaar", className: "mode-udhaar" },
};

function receiptFor(bill, settings) {
  return buildCompactReceiptUrl({
    shopName: settings.shopName,
    shopUpiId: settings.shopUpiId,
    billNumber: bill.billNumber || bill.id.slice(-6).toUpperCase(),
    timestamp: bill.timestamp,
    total: bill.total,
    items: bill.items,
  });
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function LedgerScreen() {
  const [bills] = useState(getClosedBillsForDay);
  const [customers, setCustomers] = useState(getCustomers);
  const [settlements, setSettlements] = useState(getSettlements);
  const [settings] = useState(getSettings);
  const [addOpen, setAddOpen] = useState(false);
  const [settleCustomer, setSettleCustomer] = useState(null);

  const byMode = Object.values(BILL_MODES).reduce(
    (totals, mode) => {
      totals[mode] = bills
        .filter((bill) => bill.mode === mode)
        .reduce((sum, bill) => sum + bill.total, 0);
      return totals;
    },
    { CASH: 0, QR_PAID: 0, UDHAAR: 0 },
  );
  const paid = byMode.CASH + byMode.QR_PAID;
  const udhaar = byMode.UDHAAR;
  const total = paid + udhaar;

  function handleAddRegular(draft) {
    addCustomer(draft);
    setCustomers(getCustomers());
    setAddOpen(false);
  }

  function handleSettle(customer, amount) {
    const nextBalance = Math.max(0, Math.round((customer.udhaarBalance - amount) * 100) / 100);
    updateCustomer(customer.id, { udhaarBalance: nextBalance });
    addSettlement({
      customerId: customer.id,
      customerName: customer.name,
      amount,
    });
    setCustomers(getCustomers());
    setSettlements(getSettlements());
    setSettleCustomer(null);
  }

  return (
    <div className="ledger-screen">
      <section className="page-head page-head-row">
        <div>
          <span className="eyebrow">
            <span className="live-dot" />
            Day book
          </span>
          <h1>Aaj ka galla</h1>
          <p>
            Today&apos;s collections, split into money received and udhaar.
            Nothing goes to a server.
          </p>
        </div>
        <Link className="button button-primary" to="/">
          <ReceiptIcon size={18} />
          Back to counter
        </Link>
      </section>

      <section className="ledger-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">Step 1</span>
            <h2>Today&apos;s summary</h2>
          </div>
          <span className="badge badge-saffron">{bills.length} bills</span>
        </div>

        <div className="ledger-stats">
          <div className="ledger-stat ledger-stat-dark">
            <span>Total billed</span>
            <strong>{formatINR(total)}</strong>
            <small>Cash + QR + udhaar</small>
          </div>
          <div className="ledger-stat">
            <span>Paid</span>
            <strong>{formatINR(paid)}</strong>
            <small>
              Cash {formatINR(byMode.CASH)} · QR {formatINR(byMode.QR_PAID)}
            </small>
          </div>
          <div className="ledger-stat">
            <span>Udhaar</span>
            <strong>{formatINR(udhaar)}</strong>
            <small>Payment pending</small>
          </div>
        </div>

        <div className="ledger-card">
          <div className="card-head">
            <div>
              <span className="section-kicker">Completed</span>
              <h3>Closed bills</h3>
            </div>
            <span className="panel-icon tone-ink">
              <LedgerIcon size={19} />
            </span>
          </div>

          {bills.length === 0 ? (
            <div className="ledger-empty">
              <span className="empty-orb">
                <LedgerIcon size={28} />
              </span>
              <strong>Galla is empty</strong>
              <p>Close a cash, QR or udhaar sale at the counter to see it here.</p>
              <Link className="text-link" to="/">
                Go to counter <ArrowIcon size={15} />
              </Link>
            </div>
          ) : (
            <ul className="ledger-bills">
              {bills.map((bill) => (
                <li key={bill.id}>
                  <span className={`mode-chip ${MODE_COPY[bill.mode].className}`}>
                    {MODE_COPY[bill.mode].label}
                  </span>
                  <span className="ledger-bill-copy">
                    <strong>{bill.customerName || "Walk-in"}</strong>
                    <span>
                      {bill.billNumber || bill.id.slice(-6).toUpperCase()} ·{" "}
                      {formatTime(bill.timestamp)} · {bill.items.length} item
                      {bill.items.length === 1 ? "" : "s"}
                    </span>
                  </span>
                  <strong className="ledger-bill-total">{formatINR(bill.total)}</strong>
                  <a
                    className="mini-button"
                    href={receiptFor(bill, settings)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open receipt ${bill.billNumber || bill.id}`}
                  >
                    <ReceiptIcon size={14} />
                    Receipt
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="ledger-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">Step 2</span>
            <h2>Udhaar khata</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setAddOpen(true)}
          >
            <PlusIcon size={16} />
            Add regular
          </button>
        </div>

        <div className="ledger-card">
          {customers.length === 0 ? (
            <div className="ledger-empty">
              <strong>No regulars yet</strong>
              <p>Add a regular to track their udhaar balance.</p>
            </div>
          ) : (
            <ul className="khata-list">
              {[...customers]
                .sort((a, b) => b.udhaarBalance - a.udhaarBalance)
                .map((customer) => {
                  const reminder = buildReminderText({
                    shopName: settings.shopName,
                    customerName: customer.name,
                    balance: customer.udhaarBalance,
                    upiId: settings.shopUpiId,
                  });
                  const lastSettlement = settlements.find(
                    (entry) => entry.customerId === customer.id,
                  );

                  return (
                    <li key={customer.id}>
                      <span className="khata-avatar">{initials(customer.name)}</span>
                      <span className="khata-copy">
                        <strong>{customer.name}</strong>
                        <small>{customer.tag || "Regular"}</small>
                        {lastSettlement ? (
                          <small>
                            Last received {formatINR(lastSettlement.amount)}
                          </small>
                        ) : null}
                      </span>
                      <strong className="khata-balance">
                        {formatINR(customer.udhaarBalance)}
                      </strong>
                      <div className="khata-actions">
                        <a
                          className="mini-button"
                          href={buildWhatsAppLink(reminder)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp reminder to ${customer.name}`}
                        >
                          <WhatsappIcon size={14} />
                          Remind
                        </a>
                        <button
                          type="button"
                          className="mini-button mini-button-primary"
                          onClick={() => setSettleCustomer(customer)}
                          disabled={customer.udhaarBalance <= 0}
                        >
                          <CheckIcon size={14} />
                          Settle
                        </button>
                      </div>
                    </li>
                  );
                })}
            </ul>
          )}
        </div>
      </section>

      <p className="ledger-note">
        Zero-key mode · LLM parsing not configured · payment gateway not
        configured. QR payments use manual Received confirmation.
      </p>

      <AddRegularModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={handleAddRegular}
      />
      <SettlementModal
        open={Boolean(settleCustomer)}
        customer={settleCustomer}
        onClose={() => setSettleCustomer(null)}
        onSettle={handleSettle}
      />
    </div>
  );
}
