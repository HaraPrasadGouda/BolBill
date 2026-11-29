import assert from "node:assert/strict";
import test from "node:test";

import {
  buildReceiptLink,
  decodeReceiptPayload,
  encodeReceiptPayload,
  payloadToItems,
} from "./receiptPayload.js";
import {
  buildBillShareText,
  buildUpiLink,
  buildWhatsAppLink,
} from "./shareText.js";

const TEN_ITEMS = Array.from({ length: 10 }, (_, index) => ({
  englishName: `Item number ${index + 1}`,
  qty: index + 1,
  unit: "pcs",
  unitPrice: (index + 1) * 11,
}));

test("compact 10-item bill survives encode/decode and stays QR-friendly", () => {
  const payload = {
    shopName: "Sharma Kirana Store",
    shopUpiId: "shop@upi",
    billNumber: "BB-20261129-1234",
    timestamp: "2026-11-29T06:30:00.000Z",
    total: TEN_ITEMS.reduce((sum, item) => sum + item.qty * item.unitPrice, 0),
    items: TEN_ITEMS,
  };

  const encoded = encodeReceiptPayload(payload);
  const decoded = decodeReceiptPayload(encoded);

  assert.ok(encoded.length < 1200, `QR payload too long: ${encoded.length}`);
  assert.equal(decoded.shopName, payload.shopName);
  assert.equal(decoded.shopUpiId, payload.shopUpiId);
  assert.equal(decoded.billNumber, payload.billNumber);
  assert.equal(decoded.items.length, 10);
  assert.equal(decoded.total, payload.total);
  assert.equal(decoded.items[9].englishName, "Item number 10");
  assert.equal(decoded.items[9].totalPrice, 10 * 110);
});

test("receipt link uses the supplied base without a trailing slash", () => {
  const encoded = encodeReceiptPayload({
    shopName: "Test Shop",
    billNumber: "BB-1",
    total: 40,
    items: [],
  });
  const link = buildReceiptLink("https://example.test/bill/", {
    shopName: "Test Shop",
    billNumber: "BB-1",
    total: 40,
    items: [],
  });

  assert.equal(
    link,
    `https://example.test/bill/#/receipt?b=${encoded}`,
  );
});

test("invalid payload decodes to null", () => {
  assert.equal(decodeReceiptPayload("not-a-real-payload"), null);
});

test("payloadToItems derives totals from qty and unit price", () => {
  const items = payloadToItems({
    i: [["Milk", 2, "pcs", 31]],
  });

  assert.equal(items[0].englishName, "Milk");
  assert.equal(items[0].totalPrice, 62);
});

test("UPI and WhatsApp links are built from settings and bill data", () => {
  const upi = buildUpiLink({
    upiId: "shop@upi",
    shopName: "Sharma Kirana Store",
    amount: 99,
    note: "BolBill BB-1",
  });
  assert.ok(upi.startsWith("upi://pay?"));
  assert.ok(upi.includes("pa=shop%40upi"));
  assert.ok(upi.includes("pn=Sharma%20Kirana%20Store"));
  assert.ok(upi.includes("am=99"));
  assert.ok(upi.includes("cu=INR"));
  assert.equal(buildUpiLink({ upiId: "", amount: 10 }), "");

  const text = buildBillShareText({
    shopName: "Sharma Kirana Store",
    billNumber: "BB-1",
    customerName: "Ramesh",
    items: [
      {
        englishName: "Milk",
        qty: 1,
        unit: "pcs",
        unitPrice: 31,
        totalPrice: 31,
      },
    ],
    total: 31,
  });
  assert.ok(text.includes("Milk · 1 pcs × ₹31 = ₹31"));
  assert.ok(text.includes("Total ₹31"));
  assert.ok(text.includes("UPI ID not configured"));

  const link = buildWhatsAppLink(text);
  assert.ok(link.startsWith("https://wa.me/?text="));
  assert.ok(link.includes(encodeURIComponent("Bill BB-1")));
});
