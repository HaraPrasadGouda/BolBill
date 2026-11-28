import { Link, useSearchParams } from "react-router-dom";
import { ArrowIcon, ReceiptIcon } from "../components/Icons.jsx";
import { getSettings } from "../data/storage.js";
import { buildReceiptUrl, getReceiptBaseUrl } from "../lib/receiptUrl.js";

export default function ReceiptPage() {
  const [searchParams] = useSearchParams();
  const billId = searchParams.get("bill") || "demo-bill";
  const settings = getSettings();
  const baseUrl = getReceiptBaseUrl();
  const receiptUrl = buildReceiptUrl(billId);

  return (
    <>
      <section className="page-head">
        <span className="eyebrow">
          <span className="live-dot" />
          Shareable receipt
        </span>
        <h1>Receipt preview</h1>
        <p>
          Every closed bill gets a phone-friendly receipt at this hash route.
          The QR code and itemised print view arrive with the billing flow.
        </p>
      </section>

      <div className="two-col">
        <section className="panel receipt-preview">
          <div className="receipt-top">
            <span className="panel-icon tone-saffron">
              <ReceiptIcon size={22} />
            </span>
            <span className="badge badge-saffron">preview</span>
          </div>

          <div className="receipt-paper">
            <span className="receipt-shop">{settings.shopName}</span>
            <span className="receipt-muted">BolBill receipt</span>
            <div className="receipt-dash" />
            <div className="receipt-empty">
              <strong>No bill selected</strong>
              <span>
                Open this page from a closed bill and its items will appear
                here.
              </span>
            </div>
            <div className="receipt-dash" />
            <div className="receipt-row">
              <span>Total</span>
              <strong>₹ —</strong>
            </div>
            <span className="receipt-muted">
              {settings.shopUpiId
                ? `UPI · ${settings.shopUpiId}`
                : "UPI ID can be added in shop settings"}
            </span>
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <h3>Receipt base URL</h3>
            <p className="panel-note">
              QR links resolve in this order: Settings receipt URL, then the
              optional <code>PUBLIC_BASE_URL</code> build arg, then this
              browser&apos;s origin.
            </p>
            <div className="url-box">
              <span>Base</span>
              <code>{baseUrl || "—"}</code>
            </div>
            <div className="url-box">
              <span>Bill link</span>
              <code>{receiptUrl}</code>
            </div>
          </section>

          <section className="panel callout">
            <h3>Scanning from a real phone?</h3>
            <p>
              A phone cannot open <code>localhost</code>. Use your computer&apos;s
              LAN address, for example{" "}
              <code>http://192.168.1.20:3000</code>, as the receipt base URL.
              The phone and laptop must be on the same Wi-Fi.
            </p>
            <Link className="text-link" to="/">
              Back to counter <ArrowIcon size={15} />
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
