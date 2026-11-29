/**
 * BolBill data contract.
 *
 * These shapes are the agreement between the voice parser, the counter UI,
 * localStorage (today) and a real database (later). Keep them plain JSON so a
 * backend can store them without translation.
 */

/** @typedef {"CASH" | "QR_PAID" | "UDHAAR"} BillMode */

/**
 * @typedef {Object} BillItem
 * @property {string} id
 * @property {string} englishName   Canonical item name, e.g. "Milk".
 * @property {string} spokenRaw     What the shopkeeper actually said.
 * @property {number} qty
 * @property {string} unit          e.g. "pcs", "kg", "L", "pack".
 * @property {number} unitPrice
 * @property {number} totalPrice
 * @property {string} formula       Human-readable working, e.g. "2 × ₹31".
 * @property {boolean} isAutoPrice  Price came from price memory.
 * @property {boolean} isUnknownName Item was not recognised by the parser.
 */

/**
 * @typedef {Object} ParkedBill
 * @property {string} id
 * @property {string} label
 * @property {BillItem[]} items
 * @property {string} updatedAt     ISO timestamp.
 */

/**
 * @typedef {Object} RegularCustomer
 * @property {string} id
 * @property {string} name
 * @property {string} tag           Colony / flat label, e.g. "Flat 304".
 * @property {string} phone
 * @property {number} udhaarBalance Outstanding credit in rupees.
 */

/**
 * @typedef {Object} ClosedBill
 * @property {string} id
 * @property {string} timestamp     ISO timestamp.
 * @property {BillItem[]} items
 * @property {number} total
 * @property {BillMode} mode
 * @property {string} customerName  Empty for walk-in cash/QR bills.
 * @property {string} billNumber    Short human-readable number shown on receipts.
 */

/**
 * @typedef {Object} ShopSettings
 * @property {string} shopName
 * @property {string} shopUpiId
 * @property {string} receiptBaseUrl
 */

export const BILL_MODES = Object.freeze({
  CASH: "CASH",
  QR_PAID: "QR_PAID",
  UDHAAR: "UDHAAR",
});

export const BILL_MODE_VALUES = Object.freeze(Object.values(BILL_MODES));

export const DEFAULT_SHOP_SETTINGS = Object.freeze({
  shopName: "Sharma Kirana Store",
  shopUpiId: "",
  receiptBaseUrl: "",
});

let fallbackIdCounter = 0;

/** Stable-enough IDs in the browser, with a non-crypto fallback for tests. */
export function createId(prefix = "id") {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return `${prefix}_${globalThis.crypto.randomUUID()}`;
  }

  fallbackIdCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${fallbackIdCounter.toString(36)}`;
}

function asNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asText(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function roundMoney(value) {
  return Math.round(asNumber(value) * 100) / 100;
}

/** @returns {BillItem} */
export function createBillItem(input = {}) {
  const qty = asNumber(input.qty, 1);
  const unitPrice = roundMoney(input.unitPrice);
  const totalPrice =
    input.totalPrice === undefined || input.totalPrice === null
      ? roundMoney(qty * unitPrice)
      : roundMoney(input.totalPrice);

  return {
    id: asText(input.id) || createId("item"),
    englishName: asText(input.englishName),
    spokenRaw: asText(input.spokenRaw),
    qty,
    unit: asText(input.unit, "pcs"),
    unitPrice,
    totalPrice,
    formula: asText(input.formula),
    isAutoPrice: Boolean(input.isAutoPrice),
    isUnknownName: Boolean(input.isUnknownName),
  };
}

/** @returns {ParkedBill} */
export function createParkedBill(input = {}) {
  const items = Array.isArray(input.items)
    ? input.items.map((item) => createBillItem(item))
    : [];

  return {
    id: asText(input.id) || createId("parked"),
    label: asText(input.label, "Parked bill"),
    items,
    updatedAt: asText(input.updatedAt) || new Date().toISOString(),
  };
}

/** @returns {RegularCustomer} */
export function createCustomer(input = {}) {
  return {
    id: asText(input.id) || createId("customer"),
    name: asText(input.name),
    tag: asText(input.tag),
    phone: asText(input.phone),
    udhaarBalance: roundMoney(input.udhaarBalance),
  };
}

export function isBillMode(value) {
  return BILL_MODE_VALUES.includes(value);
}

/** @returns {ClosedBill} */
export function createClosedBill(input = {}) {
  const items = Array.isArray(input.items)
    ? input.items.map((item) => createBillItem(item))
    : [];
  const calculatedTotal = roundMoney(
    items.reduce((sum, item) => sum + item.totalPrice, 0),
  );
  const mode = isBillMode(input.mode) ? input.mode : BILL_MODES.CASH;

  return {
    id: asText(input.id) || createId("bill"),
    timestamp: asText(input.timestamp) || new Date().toISOString(),
    items,
    total:
      input.total === undefined || input.total === null
        ? calculatedTotal
        : roundMoney(input.total),
    mode,
    customerName: asText(input.customerName),
    billNumber: asText(input.billNumber),
  };
}

/** Human-friendly bill number for receipts and WhatsApp text. */
export function createBillNumber(date = new Date()) {
  const parsed = date instanceof Date ? date : new Date(date);
  const safe = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const year = safe.getFullYear();
  const month = String(safe.getMonth() + 1).padStart(2, "0");
  const day = String(safe.getDate()).padStart(2, "0");
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `BB-${year}${month}${day}-${suffix}`;
}

/** @returns {ShopSettings} */
export function createShopSettings(input = {}) {
  return {
    shopName: asText(input.shopName, DEFAULT_SHOP_SETTINGS.shopName),
    shopUpiId: asText(input.shopUpiId, DEFAULT_SHOP_SETTINGS.shopUpiId),
    receiptBaseUrl: asText(
      input.receiptBaseUrl,
      DEFAULT_SHOP_SETTINGS.receiptBaseUrl,
    ),
  };
}
