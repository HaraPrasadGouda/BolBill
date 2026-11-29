import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckIcon, CloseIcon, CopyIcon, QrIcon } from "./Icons.jsx";
import { formatINR } from "../lib/format.js";
import { copyText } from "../lib/clipboard.js";

export default function CounterQRModal({ open, qr, onClose, onReceived }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setCopied(false);

    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open || !qr) return null;

  async function handleCopy() {
    const ok = await copyText(qr.receiptUrl);
    setCopied(ok);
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
        className="settings-modal qr-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-title"
      >
        <div className="modal-head">
          <div className="modal-title">
            <span className="panel-icon tone-green">
              <QrIcon size={20} />
            </span>
            <div>
              <span className="section-kicker">Counter QR</span>
              <h2 id="qr-title">Scan to pay</h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close QR"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="qr-body">
          <div className="qr-code-wrap">
            <QRCodeSVG
              value={qr.receiptUrl}
              size={216}
              level="M"
              marginSize={2}
              bgColor="#fffdf7"
              fgColor="#173229"
              title={`BolBill receipt ${qr.billNumber}`}
            />
          </div>

          <p className="qr-summary">
            <strong>{formatINR(qr.total)}</strong>
            <span>
              {qr.itemCount} item{qr.itemCount === 1 ? "" : "s"} · {qr.billNumber}
            </span>
          </p>

          <div className="url-box">
            <span>Receipt link</span>
            <code>{qr.receiptUrl}</code>
          </div>

          <button type="button" className="mini-button" onClick={handleCopy}>
            {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
            {copied ? "Copied" : "Copy link"}
          </button>

          <div className="qr-warning" role="status">
            <strong>Payment gateway key not set, using manual confirm</strong>
            <span>
              The customer scans, pays in any UPI app, then you tap Received.
              No payment is detected automatically.
            </span>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={onReceived}>
              Received {formatINR(qr.total)}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
