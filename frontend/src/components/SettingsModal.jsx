import { useEffect, useState } from "react";
import { CloseIcon, StoreIcon } from "./Icons.jsx";
import { getReceiptBaseUrl } from "../lib/receiptUrl.js";

export default function SettingsModal({
  open,
  settings,
  onClose,
  onSave,
  onLoadDemo,
  onResetData,
}) {
  const [draft, setDraft] = useState(settings);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setConfirmReset(false);
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) return undefined;

    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const defaultReceiptBase = getReceiptBaseUrl();

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSave({
      shopName: draft.shopName.trim() || settings.shopName,
      shopUpiId: draft.shopUpiId.trim(),
      receiptBaseUrl: draft.receiptBaseUrl.trim(),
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
        aria-labelledby="settings-title"
      >
        <div className="modal-head">
          <div className="modal-title">
            <span className="panel-icon tone-saffron">
              <StoreIcon size={20} />
            </span>
            <div>
              <span className="section-kicker">Shop setup</span>
              <h2 id="settings-title">Settings</h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close settings"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className="settings-form" onSubmit={handleSubmit}>
          <label className="form-field">
            <span>Shop name</span>
            <input
              autoFocus
              value={draft.shopName}
              onChange={(event) => update("shopName", event.target.value)}
              placeholder="Sharma Kirana Store"
            />
          </label>

          <label className="form-field">
            <span>Shop UPI ID</span>
            <input
              value={draft.shopUpiId}
              onChange={(event) => update("shopUpiId", event.target.value)}
              placeholder="shop@upi"
              autoCapitalize="none"
              spellCheck="false"
            />
            <small>Optional. Used by the receipt page in the next step.</small>
          </label>

          <label className="form-field">
            <span>Receipt page URL</span>
            <input
              value={draft.receiptBaseUrl}
              onChange={(event) => update("receiptBaseUrl", event.target.value)}
              placeholder={defaultReceiptBase || "https://your-shop.example"}
              inputMode="url"
              autoCapitalize="none"
              spellCheck="false"
            />
            <small>
              Leave blank to use <code>PUBLIC_BASE_URL</code> when set, otherwise
              this browser&apos;s origin.
            </small>
          </label>

          <div className="demo-tools">
            <span className="section-kicker">Demo tools</span>
            <p>Load a ready-made order, or clear all local data and reseed.</p>
            <div className="demo-tool-actions">
              <button
                type="button"
                className="mini-button mini-button-primary"
                onClick={onLoadDemo}
              >
                Load demo order
              </button>
              {!confirmReset ? (
                <button
                  type="button"
                  className="mini-button"
                  onClick={() => setConfirmReset(true)}
                >
                  Reset demo data
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="mini-button mini-button-danger"
                    onClick={onResetData}
                  >
                    Confirm reset
                  </button>
                  <button
                    type="button"
                    className="mini-button"
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="modal-notices">
            <div className="status-line">
              <span className="status-dot status-dot-green" />
              <span>Rule parser</span>
              <strong>Active · zero key</strong>
            </div>
            <div className="status-line">
              <span className="status-dot status-dot-muted" />
              <span>LLM parsing</span>
              <strong>Not configured</strong>
            </div>
            <div className="status-line">
              <span className="status-dot status-dot-muted" />
              <span>Payment gateway</span>
              <strong>Not configured</strong>
            </div>
          </div>

          <p className="modal-footnote">
            Everything is stored in this browser. No API key, account or backend
            is required.
          </p>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save settings
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
