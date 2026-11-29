import { BILL_MODES } from "../data/contract.js";
import { formatINR } from "./format.js";

/** Build a UPI deep link. Empty UPI ID means no link (honest "not configured"). */
export function buildUpiLink({ upiId, shopName, amount, note }) {
  const pa = String(upiId || "").trim();
  if (!pa) return "";

  const params = {
    pa,
    pn: String(shopName || "BolBill").trim(),
    am: String(Number(amount) || 0),
    cu: "INR",
    tn: String(note || "BolBill payment").trim(),
  };

  const query = Object.entries(params)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");

  return `upi://pay?${query}`;
}

export function buildWhatsAppLink(text) {
  return `https://wa.me/?text=${encodeURIComponent(text || "")}`;
}

/** Friendly payment reminder for an udhaar regular. */
export function buildReminderText({ shopName, customerName, balance, upiId }) {
  return [
    `Namaste ${customerName || "ji"},`,
    `${shopName || "BolBill"} se ek chhoti yaad — aapka bakaya ${formatINR(balance)} hai.`,
    upiId ? `UPI se bhej sakte hain: ${upiId}` : "UPI ID abhi set nahi hai.",
    "BolBill · bolo, bill ho jayega",
  ].join("\n");
}

const MODE_LABELS = {
  [BILL_MODES.CASH]: "Cash sale",
  [BILL_MODES.QR_PAID]: "QR payment received",
  [BILL_MODES.UDHAAR]: "Udhaar · payment pending",
};

/** Itemised WhatsApp text used by both the counter and the receipt page. */
export function buildBillShareText({
  shopName,
  billNumber,
  customerName,
  items = [],
  total,
  mode,
  upiId,
  receiptUrl,
}) {
  const rows = Array.isArray(items) ? items : [];
  const computedTotal =
    total === undefined || total === null
      ? rows.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0)
      : Number(total) || 0;

  const lines = rows.map(
    (item) =>
      `${item.englishName} · ${item.qty} ${item.unit} × ${formatINR(item.unitPrice)} = ${formatINR(item.totalPrice)}`,
  );

  const subtitle = [
    customerName ? `Customer ${customerName}` : "",
    MODE_LABELS[mode] || "Bill",
  ]
    .filter(Boolean)
    .join(" · ");

  return [
    `${shopName || "BolBill"} · BolBill`,
    `Bill ${billNumber || "—"}${subtitle ? ` · ${subtitle}` : ""}`,
    "",
    ...lines,
    "",
    `Total ${formatINR(computedTotal)}`,
    upiId ? `UPI ${upiId}` : "UPI ID not configured",
    receiptUrl ? `Receipt ${receiptUrl}` : "",
    "bolo, bill ho jayega",
  ]
    .filter((line) => line !== "")
    .join("\n");
}
