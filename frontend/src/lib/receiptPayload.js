/**
 * Self-contained receipt payload for QR codes.
 *
 * There is no server, so every receipt link carries the whole bill. Keys are
 * deliberately short to keep the QR easy to scan, and the payload is encoded as
 * base64url so it survives hash-router URLs without escaping surprises.
 *
 * This module is pure: no React, no localStorage, no browser globals beyond
 * TextEncoder/TextDecoder/btoa/atob, which also exist in Node tests.
 */

const VERSION = 1;

function roundMoney(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(encoded) {
  const normalized = String(encoded || "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const padded =
    normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function compactItems(items) {
  if (!Array.isArray(items)) return [];

  return items
    .map((item) => {
      if (Array.isArray(item)) {
        const [name, qty, unit, unitPrice] = item;
        return [
          String(name || "").slice(0, 80),
          Number(qty) || 0,
          String(unit || "pcs").slice(0, 12),
          roundMoney(unitPrice),
        ];
      }

      return [
        String(item.englishName || "").slice(0, 80),
        Number(item.qty) || 0,
        String(item.unit || "pcs").slice(0, 12),
        roundMoney(item.unitPrice),
      ];
    })
    .filter((row) => row[0]);
}

function compactPayload(payload) {
  const source = payload || {};
  const upi = String(source.shopUpiId ?? source.u ?? "").trim();

  const compact = {
    v: VERSION,
    s: String(source.shopName ?? source.s ?? "").trim(),
    n: String(source.billNumber ?? source.n ?? "").trim(),
    d: String(source.timestamp ?? source.d ?? ""),
    t: roundMoney(source.total ?? source.t),
    i: compactItems(source.items ?? source.i),
  };

  if (upi) compact.u = upi;
  return compact;
}

/** Encode a bill into a URL-safe string that the receipt page can decode. */
export function encodeReceiptPayload(payload) {
  return toBase64Url(JSON.stringify(compactPayload(payload)));
}

/** Decode a receipt link parameter back into a readable bill object. */
export function decodeReceiptPayload(encoded) {
  try {
    const raw = JSON.parse(fromBase64Url(encoded));
    if (!raw || typeof raw !== "object" || raw.v !== VERSION) return null;
    if (!Array.isArray(raw.i)) return null;

    return {
      shopName: String(raw.s || ""),
      shopUpiId: String(raw.u || ""),
      billNumber: String(raw.n || ""),
      timestamp: String(raw.d || ""),
      total: roundMoney(raw.t),
      items: payloadToItems(raw),
      raw,
    };
  } catch {
    return null;
  }
}

/** Turn compact `[name, qty, unit, price]` rows into receipt-friendly items. */
export function payloadToItems(payload) {
  const rows = (payload && (payload.items || payload.i)) || [];
  if (!Array.isArray(rows)) return [];

  return rows.map((row, index) => {
    if (Array.isArray(row)) {
      const [name, qty, unit, unitPrice] = row;
      const safeQty = Number(qty) || 0;
      const safePrice = roundMoney(unitPrice);
      return {
        id: `receipt_item_${index + 1}`,
        englishName: String(name || ""),
        qty: safeQty,
        unit: String(unit || "pcs"),
        unitPrice: safePrice,
        totalPrice: roundMoney(safeQty * safePrice),
      };
    }

    const qty = Number(row.qty) || 0;
    const unitPrice = roundMoney(row.unitPrice);
    return {
      id: row.id || `receipt_item_${index + 1}`,
      englishName: String(row.englishName || ""),
      qty,
      unit: String(row.unit || "pcs"),
      unitPrice,
      totalPrice: roundMoney(row.totalPrice ?? qty * unitPrice),
    };
  });
}

/**
 * Build the full shareable URL. `baseUrl` should come from getReceiptBaseUrl()
 * so it resolves Settings → PUBLIC_BASE_URL → current origin, never localhost.
 */
export function buildReceiptLink(baseUrl, payload) {
  const suffix = `#/receipt?b=${encodeReceiptPayload(payload)}`;
  const base = String(baseUrl || "").replace(/\/+$/g, "");
  return base ? `${base}/${suffix}` : suffix;
}
