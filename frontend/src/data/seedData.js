import { createCustomer, createShopSettings } from "./contract.js";

/**
 * First-run data. Prices are in rupees.
 * Names are the English keys the parser will match against.
 */
export const SEED_PRICE_MEMORY = Object.freeze({
  Milk: 31,
  Curd: 30,
  Bread: 40,
  Eggs: 7,
  Salt: 20,
});

/** Top six regulars shown at the counter. */
export const SEED_CUSTOMERS = Object.freeze([
  Object.freeze(
    createCustomer({
      id: "cust_ramesh",
      name: "Ramesh",
      tag: "Flat 304",
      phone: "9876543210",
      udhaarBalance: 240,
    }),
  ),
  Object.freeze(
    createCustomer({
      id: "cust_verma",
      name: "Verma",
      tag: "Gali 2",
      phone: "9812345670",
      udhaarBalance: 120,
    }),
  ),
  Object.freeze(
    createCustomer({
      id: "cust_sunita",
      name: "Sunita",
      tag: "Flat 108",
      phone: "9900112233",
      udhaarBalance: 0,
    }),
  ),
  Object.freeze(
    createCustomer({
      id: "cust_imran",
      name: "Imran",
      tag: "Gali 4",
      phone: "9871203456",
      udhaarBalance: 560,
    }),
  ),
  Object.freeze(
    createCustomer({
      id: "cust_kavita",
      name: "Kavita",
      tag: "Flat 501",
      phone: "9765432109",
      udhaarBalance: 80,
    }),
  ),
  Object.freeze(
    createCustomer({
      id: "cust_gupta",
      name: "Gupta",
      tag: "Gali 1",
      phone: "9898989898",
      udhaarBalance: 0,
    }),
  ),
]);

export const SEED_SHOP_SETTINGS = Object.freeze(
  createShopSettings({
    shopName: "Sharma Kirana Store",
    shopUpiId: "",
    receiptBaseUrl: "",
  }),
);
