import { getSettings } from "../data/storage.js";
import { buildReceiptLink } from "./receiptPayload.js";

/**
 * Resolution order for a receipt link:
 *   1. Settings → receiptBaseUrl (runtime, works after deploy)
 *   2. PUBLIC_BASE_URL build arg (baked into the bundle as VITE_PUBLIC_BASE_URL)
 *   3. The current origin/path
 */
export function getReceiptBaseUrl() {
  const configured = getSettings().receiptBaseUrl.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const fromBuild = String(import.meta.env.VITE_PUBLIC_BASE_URL || "").trim();
  if (fromBuild) return fromBuild.replace(/\/+$/, "");

  if (typeof window !== "undefined") {
    const path = window.location.pathname
      .replace(/index\.html$/i, "")
      .replace(/\/+$/, "");
    return `${window.location.origin}${path}`;
  }

  return "";
}

export function buildReceiptUrl(billId) {
  const base = getReceiptBaseUrl();
  return `${base}/#/receipt?bill=${encodeURIComponent(billId)}`;
}

/** Full self-contained QR/WhatsApp receipt link for a compact bill payload. */
export function buildCompactReceiptUrl(payload) {
  return buildReceiptLink(getReceiptBaseUrl(), payload);
}
