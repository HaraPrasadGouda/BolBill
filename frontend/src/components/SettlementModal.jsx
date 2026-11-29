import { useEffect, useState } from "react";
import { CheckIcon, CloseIcon } from "./Icons.jsx";
import { formatINR } from "../lib/format.js";

export default function SettlementModal({ open, customer, onClose, onSettle }) {
  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (!open || !customer) return undefined;
    setAmount(String(customer.udhaarBalance || 0));

    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, customer, onClose]);

  if (!open || !customer) return null;

  const numericAmount = Number(amount);
  const valid =
    Number.isFinite(numericAmount) &&
    numericAmount > 0 &&
    numericAmount <= customer.udhaarBalance;
  const remaining = Math.max(0, customer.udhaarBalance - (valid ? numericAmount : 0));

  function handleSubmit(event) {
    event.preventDefault();
    if (!valid) return;
    onSettle(customer, numericAmount);
  }

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settle-title"
      >
        <div className="modal-head">
          <div className="modal-title">
            <span className="panel-icon tone-saffron">
              <CheckIcon size={20} />
            </span>
            <div>
              <span className="section-kicker">Credit settlement</span>
              <h2 id="settle-title">Receive from {customer.name}</h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close settlement"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className="settings-form" onSubmit={handleSubmit}>
          <div className="settle-balance">
            <span>Current udhaar</span>
            <strong>{formatINR(customer.udhaarBalance)}</strong>
          </div>

          <label className="form-field">
            <span>Amount received</span>
            <input
              autoFocus
              type="number"
              min="0"
              step="0.01"
              max={customer.udhaarBalance}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>

          <div className="settle-shortcuts">
            <button type="button" className="mini-button" onClick={() => setAmount(String(customer.udhaarBalance))}>
              Full {formatINR(customer.udhaarBalance)}
            </button>
            <button
              type="button"
              className="mini-button"
              onClick={() => setAmount(String(Math.round((customer.udhaarBalance / 2) * 100) / 100))}
            >
              Half {formatINR(customer.udhaarBalance / 2)}
            </button>
          </div>

          <p className="settle-remaining">
            Remaining after this: <strong>{formatINR(remaining)}</strong>
          </p>
          {!valid ? (
            <p className="settle-error" role="alert">
              Enter an amount between ₹0 and {formatINR(customer.udhaarBalance)}.
            </p>
          ) : null}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!valid}>
              Save settlement
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
