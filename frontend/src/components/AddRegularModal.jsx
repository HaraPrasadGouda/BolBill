import { useEffect, useState } from "react";
import { CloseIcon, StoreIcon } from "./Icons.jsx";

const EMPTY = { name: "", tag: "", phone: "", udhaarBalance: "0" };

export default function AddRegularModal({ open, onClose, onSave }) {
  const [draft, setDraft] = useState(EMPTY);

  useEffect(() => {
    if (!open) return undefined;
    setDraft(EMPTY);

    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) return;

    const amount = Number(draft.udhaarBalance);
    onSave({
      name,
      tag: draft.tag.trim(),
      phone: draft.phone.trim(),
      udhaarBalance: Number.isFinite(amount) && amount > 0 ? amount : 0,
    });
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
        aria-labelledby="add-regular-title"
      >
        <div className="modal-head">
          <div className="modal-title">
            <span className="panel-icon tone-green">
              <StoreIcon size={20} />
            </span>
            <div>
              <span className="section-kicker">Udhaar khata</span>
              <h2 id="add-regular-title">Add regular</h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close add regular"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className="settings-form" onSubmit={handleSubmit}>
          <label className="form-field">
            <span>Name</span>
            <input
              autoFocus
              value={draft.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="e.g. Ramesh"
            />
          </label>
          <label className="form-field">
            <span>Colony / flat tag</span>
            <input
              value={draft.tag}
              onChange={(event) => update("tag", event.target.value)}
              placeholder="e.g. Flat 304"
            />
          </label>
          <label className="form-field">
            <span>Phone (optional)</span>
            <input
              value={draft.phone}
              onChange={(event) => update("phone", event.target.value)}
              placeholder="9876543210"
              inputMode="tel"
            />
          </label>
          <label className="form-field">
            <span>Opening udhaar</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.udhaarBalance}
              onChange={(event) => update("udhaarBalance", event.target.value)}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!draft.name.trim()}>
              Add regular
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
