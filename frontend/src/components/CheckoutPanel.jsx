import { formatINR, initials } from "../lib/format.js";
import { buildBillShareText, buildWhatsAppLink } from "../lib/shareText.js";
import { QrIcon, WhatsappIcon } from "./Icons.jsx";

export default function CheckoutPanel({
  items,
  total,
  customers,
  settings,
  onCash,
  onQR,
  onUdhaar,
  lastUdhaar,
}) {
  const disabled = items.length === 0;

  const shareText = lastUdhaar
    ? buildBillShareText({
        shopName: settings.shopName,
        billNumber: lastUdhaar.billNumber,
        customerName: lastUdhaar.customer.name,
        items: lastUdhaar.items,
        total: lastUdhaar.total,
        mode: "UDHAAR",
        upiId: settings.shopUpiId,
        receiptUrl: lastUdhaar.receiptUrl,
      })
    : "";
  const whatsappLink = shareText ? buildWhatsAppLink(shareText) : "";

  return (
    <section className="counter-card checkout-panel">
      <div className="card-head">
        <div>
          <span className="section-kicker">Checkout</span>
          <h3>Close this sale</h3>
        </div>
        <span className="badge badge-saffron">{formatINR(total)}</span>
      </div>

      <div className="sale-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onQR}
          disabled={disabled}
        >
          <QrIcon size={16} />
          Pay now (QR)
        </button>
        <button
          type="button"
          className="btn btn-amber"
          onClick={onCash}
          disabled={disabled}
        >
          Cash received
        </button>
      </div>

      <div className="regulars-block">
        <div className="regulars-title">
          <span>Regulars (udhaar, one tap)</span>
          <small>{customers.length} saved</small>
        </div>

        {customers.length === 0 ? (
          <p className="panel-note">No regulars saved yet.</p>
        ) : (
          <div className="regular-chips">
            {customers.slice(0, 6).map((customer) => (
              <button
                key={customer.id}
                type="button"
                className="regular-chip"
                onClick={() => onUdhaar(customer)}
                disabled={disabled}
                title={`${customer.name} · ${customer.tag} · ${formatINR(customer.udhaarBalance)} udhaar`}
              >
                <span className="regular-avatar">{initials(customer.name)}</span>
                <span className="regular-copy">
                  <strong>{customer.name}</strong>
                  <small>{customer.tag}</small>
                </span>
                <span className="regular-balance">
                  {formatINR(customer.udhaarBalance)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {lastUdhaar ? (
        <div className="udhaar-share" role="status">
          <div>
            <strong>
              {lastUdhaar.customer.name} · {formatINR(lastUdhaar.total)} on udhaar
            </strong>
            <span>Bill {lastUdhaar.billNumber} saved. Send the bill on WhatsApp.</span>
          </div>
          <a
            className="btn btn-whatsapp"
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsappIcon size={16} />
            Send to {lastUdhaar.customer.name}
          </a>
        </div>
      ) : null}

      <p className="checkout-note">
        Payment gateway key not set, using manual confirm for QR. Cash and udhaar
        are saved locally.
      </p>
    </section>
  );
}
