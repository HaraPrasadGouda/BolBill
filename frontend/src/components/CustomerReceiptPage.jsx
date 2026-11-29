import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowIcon,
  CheckIcon,
  CopyIcon,
  ReceiptIcon,
  WhatsappIcon,
} from "./Icons.jsx";
import { getClosedBills, getSettings } from "../data/storage.js";
import { decodeReceiptPayload } from "../lib/receiptPayload.js";
import {
  buildBillShareText,
  buildUpiLink,
  buildWhatsAppLink,
} from "../lib/shareText.js";
import { formatINR } from "../lib/format.js";
import { copyText } from "../lib/clipboard.js";

function formatReceiptDate(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function fallbackPayload(bill, settings) {
  if (!bill) return null;

  return {
    shopName: settings.shopName,
    shopUpiId: settings.shopUpiId,
    billNumber: bill.billNumber || bill.id.slice(-6).toUpperCase(),
    timestamp: bill.timestamp,
    total: bill.total,
    mode: bill.mode,
    items: bill.items.map((item) => ({
      englishName: item.englishName,
      qty: item.qty,
      unit: item.unit,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
    })),
  };
}

export default function CustomerReceiptPage() {
  const [searchParams] = useSearchParams();
  const [copied, setCopied] = useState(false);

  const encoded = searchParams.get("b");
  const billId = searchParams.get("bill");
  const settings = getSettings();

  const payload = (() => {
    if (encoded) {
      const decoded = decodeReceiptPayload(encoded);
      if (decoded) return decoded;
    }
    if (billId) {
      const bill = getClosedBills().find((entry) => entry.id === billId);
      return fallbackPayload(bill, settings);
    }
    return null;
  })();

  if (!payload) {
    return (
      <div className="receipt-page">
        <section className="receipt-hero">
          <span className="eyebrow">
            <span className="live-dot" />
            Customer receipt
          </span>
          <h1>No bill selected</h1>
          <p>Scan the QR from the counter, or close a sale and open its receipt.</p>
        </section>
        <Link className="text-link" to="/">
          Back to counter <ArrowIcon size={15} />
        </Link>
      </div>
    );
  }

  const items = Array.isArray(payload.items) ? payload.items : [];
  const total =
    Number(payload.total) ||
    items.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0);

  const upiLink = buildUpiLink({
    upiId: payload.shopUpiId,
    shopName: payload.shopName,
    amount: total,
    note: `BolBill ${payload.billNumber}`,
  });
  const receiptUrl =
    typeof window !== "undefined" ? window.location.href : "";
  const whatsappText = buildBillShareText({
    shopName: payload.shopName,
    billNumber: payload.billNumber,
    customerName: payload.customerName,
    items,
    total,
    mode: payload.mode,
    upiId: payload.shopUpiId,
    receiptUrl,
  });
  const whatsappLink = buildWhatsAppLink(whatsappText);

  async function handleCopyUpi() {
    const ok = await copyText(payload.shopUpiId);
    setCopied(ok);
  }

  return (
    <div className="receipt-page">
      <section className="receipt-hero">
        <span className="eyebrow">
          <span className="live-dot" />
          Customer receipt
        </span>
        <h1>Your bill</h1>
        <p>No login, no phone number. Just the bill and a way to pay.</p>
      </section>

      <section className="receipt-sheet">
        <header className="receipt-sheet-head">
          <span className="panel-icon tone-saffron">
            <ReceiptIcon size={22} />
          </span>
          <div>
            <strong>{payload.shopName || "BolBill"}</strong>
            <span>Bill {payload.billNumber || "—"}</span>
          </div>
          <span className="receipt-date">{formatReceiptDate(payload.timestamp)}</span>
        </header>

        <div className="receipt-dash" />

        <ul className="receipt-items">
          {items.map((item) => (
            <li key={item.id || item.englishName}>
              <div>
                <strong>{item.englishName}</strong>
                <span>
                  {item.qty} {item.unit} × {formatINR(item.unitPrice)}
                </span>
              </div>
              <strong>{formatINR(item.totalPrice)}</strong>
            </li>
          ))}
        </ul>

        <div className="receipt-dash" />

        <div className="receipt-total">
          <span>Total</span>
          <strong>{formatINR(total)}</strong>
        </div>

        <p className="receipt-upi-line">
          {payload.shopUpiId ? `UPI · ${payload.shopUpiId}` : "UPI ID not configured"}
        </p>
      </section>

      <section className="receipt-actions">
        {upiLink ? (
          <a className="btn btn-primary" href={upiLink}>
            Pay with UPI
          </a>
        ) : (
          <button type="button" className="btn btn-primary" disabled>
            Pay with UPI · not configured
          </button>
        )}

        <button
          type="button"
          className="btn btn-ghost"
          onClick={handleCopyUpi}
          disabled={!payload.shopUpiId}
        >
          {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          {copied ? "Copied UPI ID" : "Copy UPI ID"}
        </button>

        <a
          className="btn btn-whatsapp"
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsappIcon size={16} />
          Save to WhatsApp
        </a>
      </section>

      <p className="receipt-note">
        Payment gateway key not set, using manual confirm. UPI opens your payment
        app; confirmation happens at the counter.
      </p>

      <Link className="text-link" to="/">
        Back to counter <ArrowIcon size={15} />
      </Link>
    </div>
  );
}
