import {
  createClosedBill,
  createCustomer,
  createId,
  createParkedBill,
  createShopSettings,
} from "./contract.js";
import {
  SEED_CUSTOMERS,
  SEED_PRICE_MEMORY,
  SEED_SHOP_SETTINGS,
} from "./seedData.js";

/**
 * The single persistence boundary for BolBill.
 *
 * Nothing outside this module may touch localStorage. When the prototype gets
 * a database at the finale, only these functions need new implementations —
 * the pages and parser keep calling the same API.
 */

const PREFIX = "bolbill.v1";

export const STORAGE_KEYS = Object.freeze({
  priceMemory: `${PREFIX}.priceMemory`,
  customers: `${PREFIX}.customers`,
  parkedBills: `${PREFIX}.parkedBills`,
  closedBills: `${PREFIX}.closedBills`,
  settings: `${PREFIX}.settings`,
  customDictionary: `${PREFIX}.customDictionary`,
  counterState: `${PREFIX}.counterState`,
  settlements: `${PREFIX}.settlements`,
});

function getLocalStorage() {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function readJSON(key) {
  const storage = getLocalStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJSON(key, value) {
  const storage = getLocalStorage();
  if (!storage) return false;

  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Private mode or a full quota should not break billing.
    return false;
  }
}

function readList(key, seed = []) {
  const stored = readJSON(key);
  if (Array.isArray(stored)) return stored;

  const initial = seed.map((entry) => ({ ...entry }));
  writeJSON(key, initial);
  return initial;
}

function normalizePriceMemory(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const prices = {};
  for (const [name, rawPrice] of Object.entries(value)) {
    const price = Number(rawPrice);
    if (name.trim() && Number.isFinite(price) && price >= 0) {
      prices[name] = Math.round(price * 100) / 100;
    }
  }
  return prices;
}

function localDayKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/* -------------------------------------------------------------------------- */
/* Price memory                                                               */
/* -------------------------------------------------------------------------- */

export function getPriceMemory() {
  const stored = normalizePriceMemory(readJSON(STORAGE_KEYS.priceMemory));
  if (stored) return stored;

  const seeded = { ...SEED_PRICE_MEMORY };
  writeJSON(STORAGE_KEYS.priceMemory, seeded);
  return seeded;
}

export function savePriceMemory(priceMemory) {
  const normalized = normalizePriceMemory(priceMemory);
  if (!normalized) return getPriceMemory();

  writeJSON(STORAGE_KEYS.priceMemory, normalized);
  return normalized;
}

export function getPrice(englishName) {
  const prices = getPriceMemory();
  return Object.prototype.hasOwnProperty.call(prices, englishName)
    ? prices[englishName]
    : null;
}

export function rememberPrice(englishName, price) {
  const name = String(englishName || "").trim();
  const amount = Number(price);
  if (!name || !Number.isFinite(amount) || amount < 0) {
    return getPriceMemory();
  }

  const next = { ...getPriceMemory(), [name]: Math.round(amount * 100) / 100 };
  return savePriceMemory(next);
}

/* -------------------------------------------------------------------------- */
/* Regular customers                                                          */
/* -------------------------------------------------------------------------- */

export function getCustomers() {
  return readList(STORAGE_KEYS.customers, SEED_CUSTOMERS).map((customer) =>
    createCustomer(customer),
  );
}

export function saveCustomers(customers) {
  const normalized = (Array.isArray(customers) ? customers : []).map(
    (customer) => createCustomer(customer),
  );
  writeJSON(STORAGE_KEYS.customers, normalized);
  return normalized;
}

export function addCustomer(customer) {
  const next = createCustomer(customer);
  saveCustomers([...getCustomers(), next]);
  return next;
}

export function updateCustomer(id, patch) {
  const customers = getCustomers();
  let updated = null;

  const next = customers.map((customer) => {
    if (customer.id !== id) return customer;
    updated = createCustomer({ ...customer, ...patch, id: customer.id });
    return updated;
  });

  if (updated) saveCustomers(next);
  return updated;
}

/* -------------------------------------------------------------------------- */
/* Parked bills                                                               */
/* -------------------------------------------------------------------------- */

export function getParkedBills() {
  return readList(STORAGE_KEYS.parkedBills).map((bill) =>
    createParkedBill(bill),
  );
}

export function saveParkedBills(bills) {
  const normalized = (Array.isArray(bills) ? bills : []).map((bill) =>
    createParkedBill(bill),
  );
  writeJSON(STORAGE_KEYS.parkedBills, normalized);
  return normalized;
}

export function upsertParkedBill(bill) {
  const next = createParkedBill({
    ...bill,
    updatedAt: bill?.updatedAt || new Date().toISOString(),
  });
  const others = getParkedBills().filter((entry) => entry.id !== next.id);
  saveParkedBills([next, ...others]);
  return next;
}

export function removeParkedBill(id) {
  const existing = getParkedBills();
  const next = existing.filter((bill) => bill.id !== id);
  if (next.length === existing.length) return false;

  saveParkedBills(next);
  return true;
}

/* -------------------------------------------------------------------------- */
/* Closed bills / Aaj ka galla                                                */
/* -------------------------------------------------------------------------- */

export function getClosedBills() {
  return readList(STORAGE_KEYS.closedBills).map((bill) =>
    createClosedBill(bill),
  );
}

export function saveClosedBills(bills) {
  const normalized = (Array.isArray(bills) ? bills : []).map((bill) =>
    createClosedBill(bill),
  );
  writeJSON(STORAGE_KEYS.closedBills, normalized);
  return normalized;
}

export function addClosedBill(bill) {
  const next = createClosedBill(bill);
  saveClosedBills([next, ...getClosedBills()]);
  return next;
}

export function getClosedBillsForDay(day = new Date()) {
  const target = localDayKey(day);
  return getClosedBills().filter(
    (bill) => localDayKey(bill.timestamp) === target,
  );
}

/* -------------------------------------------------------------------------- */
/* Shop settings                                                              */
/* -------------------------------------------------------------------------- */

export function getSettings() {
  const stored = readJSON(STORAGE_KEYS.settings);
  const merged = createShopSettings({
    ...SEED_SHOP_SETTINGS,
    ...(stored && typeof stored === "object" && !Array.isArray(stored)
      ? stored
      : {}),
  });

  if (!stored) writeJSON(STORAGE_KEYS.settings, merged);
  return merged;
}

export function saveSettings(settings) {
  const next = createShopSettings({ ...getSettings(), ...settings });
  writeJSON(STORAGE_KEYS.settings, next);
  return next;
}

/* -------------------------------------------------------------------------- */
/* Udhaar settlements                                                         */
/* -------------------------------------------------------------------------- */

export function getSettlements() {
  return readList(STORAGE_KEYS.settlements).map((entry) => ({
    id: String(entry.id || ""),
    customerId: String(entry.customerId || ""),
    customerName: String(entry.customerName || ""),
    amount: Math.max(0, Number(entry.amount) || 0),
    timestamp: String(entry.timestamp || ""),
  }));
}

export function saveSettlements(settlements) {
  const normalized = (Array.isArray(settlements) ? settlements : []).map(
    (entry) => ({
      id: String(entry.id || ""),
      customerId: String(entry.customerId || ""),
      customerName: String(entry.customerName || ""),
      amount: Math.max(0, Number(entry.amount) || 0),
      timestamp: String(entry.timestamp || ""),
    }),
  );
  writeJSON(STORAGE_KEYS.settlements, normalized);
  return normalized;
}

export function addSettlement(settlement) {
  const next = {
    id: String(settlement?.id || createId("settle")),
    customerId: String(settlement?.customerId || ""),
    customerName: String(settlement?.customerName || ""),
    amount: Math.max(0, Number(settlement?.amount) || 0),
    timestamp: String(settlement?.timestamp || new Date().toISOString()),
  };
  saveSettlements([next, ...getSettlements()]);
  return next;
}

/* -------------------------------------------------------------------------- */
/* Custom spoken dictionary                                                   */
/* -------------------------------------------------------------------------- */

function normalizeCustomDictionary(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const dictionary = {};
  for (const [spoken, english] of Object.entries(value)) {
    const key = String(spoken || "").trim().toLowerCase();
    const name = String(english || "").trim();
    if (key && name) dictionary[key] = name;
  }
  return dictionary;
}

export function getCustomDictionary() {
  return normalizeCustomDictionary(readJSON(STORAGE_KEYS.customDictionary));
}

export function saveCustomDictionary(dictionary) {
  const normalized = normalizeCustomDictionary(dictionary);
  writeJSON(STORAGE_KEYS.customDictionary, normalized);
  return normalized;
}

export function addCustomDictionaryEntry(spoken, english) {
  const key = String(spoken || "").trim().toLowerCase();
  const name = String(english || "").trim();
  if (!key || !name) return getCustomDictionary();

  const next = { ...getCustomDictionary(), [key]: name };
  return saveCustomDictionary(next);
}

/* -------------------------------------------------------------------------- */
/* Counter session                                                            */
/* -------------------------------------------------------------------------- */

export function getCounterState() {
  const stored = readJSON(STORAGE_KEYS.counterState);
  return {
    activeParkId:
      stored && typeof stored === "object" && typeof stored.activeParkId === "string"
        ? stored.activeParkId
        : "",
  };
}

export function saveCounterState(state) {
  const next = {
    activeParkId:
      state && typeof state.activeParkId === "string" ? state.activeParkId : "",
  };
  writeJSON(STORAGE_KEYS.counterState, next);
  return next;
}

/* -------------------------------------------------------------------------- */
/* Local reset (tests / demo only)                                            */
/* -------------------------------------------------------------------------- */

export function clearBolBillData() {
  const storage = getLocalStorage();
  if (!storage) return;

  Object.values(STORAGE_KEYS).forEach((key) => storage.removeItem(key));
}

/** Demo-only reset: clear everything, then let the getters reseed first-run data. */
export function resetDemoData() {
  clearBolBillData();
  return {
    priceMemory: getPriceMemory(),
    customers: getCustomers(),
    settings: getSettings(),
    customDictionary: getCustomDictionary(),
  };
}
