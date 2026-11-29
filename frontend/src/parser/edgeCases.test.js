import assert from "node:assert/strict";
import test from "node:test";

import { parseUtterance } from "./hinglishParser.js";

const SEED_MEMORY = Object.freeze({
  Milk: 31,
  Curd: 30,
  Bread: 40,
  Eggs: 7,
  Salt: 20,
});

function current(englishName, qty, unitPrice) {
  return {
    id: `seed_${englishName.replace(/[^a-z0-9]/gi, "").toLowerCase()}`,
    englishName,
    spokenRaw: englishName,
    qty,
    unit: "pcs",
    unitPrice,
    totalPrice: Number((qty * unitPrice).toFixed(2)),
    formula: "seed",
    isAutoPrice: false,
    isUnknownName: false,
  };
}

function item(englishName, qty, unit, unitPrice, totalPrice) {
  return { englishName, qty, unit, unitPrice, totalPrice };
}

function run(text, options = {}) {
  return parseUtterance(text, {
    priceMemory: SEED_MEMORY,
    customDictionary: {},
    ...options,
  });
}

function summary(result) {
  return result.items.map((row) =>
    item(row.englishName, row.qty, row.unit, row.unitPrice, row.totalPrice),
  );
}

const CASES = [
  {
    name: "commas between items",
    text: "ek doodh, ek bread, ek eggs",
    expected: [
      item("Milk", 1, "pcs", 31, 31),
      item("Bread", 1, "pcs", 40, 40),
      item("Eggs", 1, "pcs", 7, 7),
    ],
  },
  {
    name: "semicolon and pipe separators",
    text: "ek doodh; ek bread | ek eggs",
    expected: [
      item("Milk", 1, "pcs", 31, 31),
      item("Bread", 1, "pcs", 40, 40),
      item("Eggs", 1, "pcs", 7, 7),
    ],
  },
  {
    name: "mixed Hindi and English joiners",
    text: "ek doodh और ek bread plus ek eggs",
    expected: [
      item("Milk", 1, "pcs", 31, 31),
      item("Bread", 1, "pcs", 40, 40),
      item("Eggs", 1, "pcs", 7, 7),
    ],
  },
  {
    name: "two items with no separator at all",
    text: "ek doodh ek bread 40 ka",
    expected: [
      item("Milk", 1, "pcs", 31, 31),
      item("Bread", 1, "pcs", 40, 40),
    ],
  },
  {
    name: "priced item followed by another item without a separator",
    text: "doodh 31 ka bread 40 ka",
    expected: [
      item("Milk", 1, "pcs", 31, 31),
      item("Bread", 1, "pcs", 40, 40),
    ],
  },
  {
    name: "two long items without a comma",
    text: "1 kg aata 150 ka garam masala 100g 120 ka",
    expected: [
      item("Wheat flour", 1, "kg", 150, 150),
      item("Garam masala", 100, "g", 1.2, 120),
    ],
  },
  {
    name: "ASR spelling shifts with तो filler",
    text: "1 केजी आटा 120 का एक फ्रेंड ऑयल 180 तो परले-म बिस्किट ₹10 का",
    expected: [
      item("Wheat flour", 1, "kg", 120, 120),
      item("Freedom oil", 1, "pcs", 180, 180),
      item("Parle-M biscuit", 1, "pcs", 10, 10),
    ],
  },
  {
    name: "loose weight item with grams",
    text: "200 gram jeera 40 ka",
    expected: [item("Cumin seeds", 200, "g", 0.2, 40)],
  },
  {
    name: "rupee-price loose cloves",
    text: "20 rupaye ka cloves",
    expected: [item("Cloves", 1, "pcs", 20, 20)],
  },
  {
    name: "loose weight with ka before item",
    text: "500 gm ka besan 60 ka",
    expected: [item("Gram flour", 500, "g", 0.12, 60)],
  },
  {
    name: "Devanagari grams and loose word",
    text: "250 ग्राम खुला बेसन 50 का",
    expected: [item("Gram flour", 250, "g", 0.2, 50)],
  },
  {
    name: "rupee word after price means per piece",
    text: "do paste 10 rupaye ka",
    expected: [item("Toothpaste", 2, "pcs", 10, 20)],
  },
  {
    name: "written rupee symbol means per piece",
    text: "do paste ₹10 ka",
    expected: [item("Toothpaste", 2, "pcs", 10, 20)],
  },
  {
    name: "rupee symbol with weight stays a total",
    text: "2 kg aata ₹150 ka",
    expected: [item("Wheat flour", 2, "kg", 75, 150)],
  },
  {
    name: "loose weight rupee amount is a total",
    text: "चीनी 500 ग्राम 32 रुपये का",
    expected: [item("Sugar", 500, "g", 0.06, 32)],
  },
  {
    name: "decimal price",
    text: "ek doodh 31.50 ka",
    expected: [item("Milk", 1, "pcs", 31.5, 31.5)],
  },
  {
    name: "Devanagari digits and rupee word",
    text: "दो दूध ६२ रुपये का",
    expected: [item("Milk", 2, "pcs", 62, 124)],
  },
  {
    name: "Devanagari kg shorthand",
    text: "केजी आटा 150 का",
    expected: [item("Wheat flour", 1, "kg", 150, 150)],
  },
  {
    name: "fraction with Devanagari words",
    text: "आधा किलो चीनी 25 का",
    expected: [item("Sugar", 0.5, "kg", 50, 25)],
  },
  {
    name: "explicit litre unit uses price memory",
    text: "एक लीटर दूध",
    expected: [item("Milk", 1, "l", 31, 31)],
  },
  {
    name: "polite fillers are ignored",
    text: "mujhe ek doodh bhaiya, zara ek bread dena ji",
    expected: [
      item("Milk", 1, "pcs", 31, 31),
      item("Bread", 1, "pcs", 40, 40),
    ],
  },
  {
    name: "common spelling variants",
    text: "ek atta 150 ka aur ek dudh",
    expected: [
      item("Wheat flour", 1, "pcs", 150, 150),
      item("Milk", 1, "pcs", 31, 31),
    ],
  },
  {
    name: "multiword dictionary item",
    text: "ek garam masala 120 ka",
    expected: [item("Garam masala", 1, "pcs", 120, 120)],
  },
  {
    name: "brand stays known",
    text: "ek surf excel 200 ka",
    expected: [item("Surf Excel", 1, "pcs", 200, 200)],
  },
  {
    name: "everyday brand variants stay known",
    text: "ek aashirvaad atta 200 ka aur ek सैफोला 150 ka",
    expected: [
      item("Aashirvaad atta", 1, "pcs", 200, 200),
      item("Saffola oil", 1, "pcs", 150, 150),
    ],
  },
  {
    name: "two unknown items are both marked",
    text: "ek foo bar 20 ka ek baz 30 ka",
    expected: [
      item("Foo Bar", 1, "pcs", 20, 20),
      item("Baz", 1, "pcs", 30, 30),
    ],
    warnings: [
      'Unknown item "Foo Bar". Tap ? to name it.',
      'Unknown item "Baz". Tap ? to name it.',
    ],
  },
  {
    name: "empty order gives no items",
    text: " ek ",
    expected: [],
    warnings: ["Could not find an item name in this phrase."],
  },
];

const EDIT_CASES = [
  {
    name: "spoken price update",
    text: "doodh 33 lagana",
    items: [current("Milk", 1, 31)],
    expected: [item("Milk", 1, "pcs", 33, 33)],
  },
  {
    name: "Devanagari remove command",
    text: "पेस्ट हटा दो",
    items: [current("Toothpaste", 2, 10)],
    expected: [],
  },
  {
    name: "Devanagari sugar remove",
    text: "शुगर हटा दो",
    items: [current("Sugar", 1, 32)],
    expected: [],
  },
  {
    name: "voice clear bill",
    text: "bill clear kar do",
    items: [current("Salt", 1, 20), current("Sugar", 1, 32)],
    expected: [],
  },
  {
    name: "Hindi clear bill",
    text: "सब हटा दो",
    items: [current("Salt", 1, 20)],
    expected: [],
  },
  {
    name: "increment command",
    text: "ek paste badha do",
    items: [current("Toothpaste", 1, 10)],
    expected: [item("Toothpaste", 2, "pcs", 10, 20)],
  },
  {
    name: "price update and correction in one breath",
    text: "doodh 33 ka do paste kam kar do",
    items: [current("Milk", 1, 31), current("Toothpaste", 2, 10)],
    expected: [item("Milk", 1, "pcs", 33, 33)],
  },
];

for (const testCase of [...CASES, ...EDIT_CASES]) {
  test(testCase.name, () => {
    const result = run(testCase.text, {
      currentItems: testCase.items || [],
    });
    assert.deepStrictEqual(summary(result), testCase.expected);
    assert.deepStrictEqual(result.warnings, testCase.warnings || []);
  });
}

test("clear command reports a clear operation", () => {
  const result = run("bill clear kar do", {
    currentItems: [current("Salt", 1, 20)],
  });
  assert.ok(result.operations.some((operation) => operation.type === "clear"));
});
