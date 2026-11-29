import test from "node:test";
import assert from "node:assert/strict";

import {
  ENGINE_MODE,
  getEngineStatus,
  parseUtterance,
  refineWithLLM,
} from "./hinglishParser.js";
import { DICTIONARY_SIZE } from "./dictionary.js";

const SEED_MEMORY = Object.freeze({
  Milk: 31,
  Curd: 30,
  Bread: 40,
  Eggs: 7,
  Salt: 20,
});

function current(englishName, qty, unit, unitPrice, extra = {}) {
  return {
    id: `seed_${englishName.replace(/[^a-z0-9]/gi, "").toLowerCase()}`,
    englishName,
    spokenRaw: englishName,
    qty,
    unit,
    unitPrice,
    totalPrice: Number((qty * unitPrice).toFixed(2)),
    formula: "seed",
    isAutoPrice: false,
    isUnknownName: false,
    ...extra,
  };
}

function item(englishName, qty, unit, unitPrice, totalPrice, extra = {}) {
  return { englishName, qty, unit, unitPrice, totalPrice, ...extra };
}

const CASES = [
  {
    name: "kilo total price",
    text: "ek kilo aata 150 ka",
    expected: { itemCount: 1, items: [item("Wheat flour", 1, "kg", 150, 150)] },
  },
  {
    name: "two curd total price",
    text: "do dahi 30 ka",
    expected: { itemCount: 1, items: [item("Curd", 2, "pcs", 15, 30)] },
  },
  {
    name: "half kilo sugar",
    text: "aadha kilo cheeni 25 ka",
    expected: { itemCount: 1, items: [item("Sugar", 0.5, "kg", 50, 25)] },
  },
  {
    name: "one and a half kilo rice",
    text: "dedh kilo chawal 90 ka",
    expected: { itemCount: 1, items: [item("Rice", 1.5, "kg", 60, 90)] },
  },
  {
    name: "paav bhar cumin",
    text: "paav bhar jeera 40 ka",
    expected: { itemCount: 1, items: [item("Cumin seeds", 0.25, "kg", 160, 40)] },
  },
  {
    name: "sawa kilo dal",
    text: "sawa kilo dal 130 ka",
    expected: { itemCount: 1, items: [item("Lentils", 1.25, "kg", 104, 130)] },
  },
  {
    name: "milk auto price",
    text: "ek doodh",
    expected: {
      itemCount: 1,
      items: [item("Milk", 1, "pcs", 31, 31, { isAutoPrice: true })],
    },
  },
  {
    name: "per piece price before item",
    text: "do dus rupe ka paste",
    expected: {
      itemCount: 1,
      items: [item("Toothpaste", 2, "pcs", 10, 20, { formulaIncludes: "2 × 10" })],
    },
  },
  {
    name: "two items in one sentence",
    text: "ek tel 200 ka aur ek namak 20 ka",
    expected: {
      itemCount: 2,
      items: [item("Cooking oil", 1, "pcs", 200, 200), item("Salt", 1, "pcs", 20, 20)],
    },
  },
  {
    name: "dictation without comma and Devanagari kg",
    text: "1 केजी आटा 150 का दो पेस्ट ₹10 का",
    expected: {
      itemCount: 2,
      items: [
        item("Wheat flour", 1, "kg", 150, 150),
        item("Toothpaste", 2, "pcs", 10, 20, { formulaIncludes: "2 × 10" }),
      ],
    },
  },
  {
    name: "decrement existing paste",
    text: "ek paste kam kar do",
    options: { currentItems: [current("Toothpaste", 2, "pcs", 10)] },
    expected: { itemCount: 1, items: [item("Toothpaste", 1, "pcs", 10, 10)] },
  },
  {
    name: "milk price correction",
    text: "doodh 33 ka",
    options: {
      currentItems: [
        current("Milk", 1, "pcs", 31, { isAutoPrice: true }),
      ],
    },
    expected: {
      itemCount: 1,
      items: [item("Milk", 1, "pcs", 33, 33, { isAutoPrice: false })],
      updatedPriceMemory: { Milk: 33 },
    },
  },
  {
    name: "brand names stay known",
    text: "ek Parle-G aur do Surf Excel",
    expected: {
      itemCount: 2,
      items: [
        item("Parle-G", 1, "pcs", 0, 0, { isUnknownName: false }),
        item("Surf Excel", 2, "pcs", 0, 0, { isUnknownName: false }),
      ],
    },
  },
  {
    name: "spoken redundant quantity before unit",
    text: "ek 1 kg ka aata 150 ka",
    expected: { itemCount: 1, items: [item("Wheat flour", 1, "kg", 150, 150)] },
  },
  {
    name: "grams total price",
    text: "ek garam masala 100g 120 ka",
    expected: {
      itemCount: 1,
      items: [item("Garam masala", 100, "g", 1.2, 120)],
    },
  },
  {
    name: "refined oil is not generic oil",
    text: "ek refined oil 200 ka",
    expected: { itemCount: 1, items: [item("Refined oil", 1, "pcs", 200, 200)] },
  },
  {
    name: "paune kilo rice",
    text: "paune kilo chawal 75 ka",
    expected: { itemCount: 1, items: [item("Rice", 0.75, "kg", 100, 75)] },
  },
  {
    name: "sadhe teen kilo",
    text: "sadhe teen kilo aata 120 ka",
    expected: { itemCount: 1, items: [item("Wheat flour", 3.5, "kg", 34.29, 120)] },
  },
  {
    name: "dhai kilo sugar",
    text: "dhai kilo cheeni 50 ka",
    expected: { itemCount: 1, items: [item("Sugar", 2.5, "kg", 20, 50)] },
  },
  {
    name: "two bread auto price",
    text: "do bread",
    expected: {
      itemCount: 1,
      items: [item("Bread", 2, "pcs", 40, 80, { isAutoPrice: true })],
    },
  },
  {
    name: "three eggs auto price",
    text: "teen ande",
    expected: {
      itemCount: 1,
      items: [item("Eggs", 3, "pcs", 7, 21, { isAutoPrice: true })],
    },
  },
  {
    name: "salt auto price",
    text: "ek namak",
    expected: {
      itemCount: 1,
      items: [item("Salt", 1, "pcs", 20, 20, { isAutoPrice: true })],
    },
  },
  {
    name: "curd auto price",
    text: "ek curd",
    expected: {
      itemCount: 1,
      items: [item("Curd", 1, "pcs", 30, 30, { isAutoPrice: true })],
    },
  },
  {
    name: "known item without price",
    text: "ek chocolate",
    expected: {
      itemCount: 1,
      items: [item("Chocolate", 1, "pcs", 0, 0, { isUnknownName: false })],
    },
  },
  {
    name: "unknown item is marked",
    text: "ek foo bar 20 ka",
    expected: {
      itemCount: 1,
      items: [item("Foo Bar", 1, "pcs", 20, 20, { isUnknownName: true })],
      unknownWords: ["Foo Bar"],
    },
  },
  {
    name: "remove row",
    text: "paste hata do",
    options: { currentItems: [current("Toothpaste", 2, "pcs", 10)] },
    expected: { itemCount: 0 },
  },
  {
    name: "decrement by two",
    text: "do paste kam kar do",
    options: { currentItems: [current("Toothpaste", 3, "pcs", 10)] },
    expected: { itemCount: 1, items: [item("Toothpaste", 1, "pcs", 10, 10)] },
  },
  {
    name: "flour price correction",
    text: "aata 140 lagana",
    options: { currentItems: [current("Wheat flour", 1, "kg", 150)] },
    expected: {
      itemCount: 1,
      items: [item("Wheat flour", 1, "kg", 140, 140)],
      updatedPriceMemory: { "Wheat flour": 140 },
    },
  },
  {
    name: "mustard oil",
    text: "ek sarson tel 200 ka",
    expected: { itemCount: 1, items: [item("Mustard oil", 1, "pcs", 200, 200)] },
  },
  {
    name: "basmati rice",
    text: "ek basmati chawal 1 kg 120 ka",
    expected: { itemCount: 1, items: [item("Basmati rice", 1, "kg", 120, 120)] },
  },
  {
    name: "potato kilo total",
    text: "do kilo aloo 40 ka",
    expected: { itemCount: 1, items: [item("Potatoes", 2, "kg", 20, 40)] },
  },
  {
    name: "dozen eggs",
    text: "ek dozen ande 84 ka",
    expected: { itemCount: 1, items: [item("Eggs", 1, "dozen", 84, 84)] },
  },
  {
    name: "paneer grams",
    text: "500 gram paneer 200 ka",
    expected: { itemCount: 1, items: [item("Paneer", 500, "g", 0.4, 200)] },
  },
  {
    name: "litre milk",
    text: "ek litre doodh 60 ka",
    expected: { itemCount: 1, items: [item("Milk", 1, "l", 60, 60)] },
  },
  {
    name: "x means per piece",
    text: "2 x 10 paste",
    expected: {
      itemCount: 1,
      items: [item("Toothpaste", 2, "pcs", 10, 20, { formulaIncludes: "2 × 10" })],
    },
  },
  {
    name: "rupe before item means per piece",
    text: "do 10 rupe paste",
    expected: { itemCount: 1, items: [item("Toothpaste", 2, "pcs", 10, 20)] },
  },
  {
    name: "single per piece price",
    text: "10 rupe ka paste",
    expected: { itemCount: 1, items: [item("Toothpaste", 1, "pcs", 10, 10)] },
  },
  {
    name: "explicit quantity adds milk at new price",
    text: "ek doodh 33 ka",
    expected: { itemCount: 1, items: [item("Milk", 1, "pcs", 33, 33)] },
  },
  {
    name: "decrement removes last piece",
    text: "ek paste kam kar do",
    options: { currentItems: [current("Toothpaste", 1, "pcs", 10)] },
    expected: { itemCount: 0 },
  },
  {
    name: "missing edit row warns",
    text: "ek paste kam kar do",
    expected: { itemCount: 0, warningsAtLeast: 1 },
  },
  {
    name: "two weighted items",
    text: "ek kilo aata 150 ka aur aadha kilo cheeni 25 ka",
    expected: {
      itemCount: 2,
      items: [item("Wheat flour", 1, "kg", 150, 150), item("Sugar", 0.5, "kg", 50, 25)],
    },
  },
  {
    name: "Devanagari kilo flour",
    text: "एक किलो आटा 150 का",
    expected: { itemCount: 1, items: [item("Wheat flour", 1, "kg", 150, 150)] },
  },
  {
    name: "Devanagari two curd",
    text: "दो दही 30 का",
    expected: { itemCount: 1, items: [item("Curd", 2, "pcs", 15, 30)] },
  },
  {
    name: "Devanagari half kilo sugar",
    text: "आधा किलो चीनी 25 का",
    expected: { itemCount: 1, items: [item("Sugar", 0.5, "kg", 50, 25)] },
  },
  {
    name: "Devanagari dedh kilo rice",
    text: "डेढ़ किलो चावल 90 का",
    expected: { itemCount: 1, items: [item("Rice", 1.5, "kg", 60, 90)] },
  },
  {
    name: "Devanagari paav jeera",
    text: "पाव भर जीरा 40 का",
    expected: { itemCount: 1, items: [item("Cumin seeds", 0.25, "kg", 160, 40)] },
  },
  {
    name: "Devanagari sawa dal",
    text: "सवा किलो दाल 130 का",
    expected: { itemCount: 1, items: [item("Lentils", 1.25, "kg", 104, 130)] },
  },
  {
    name: "Devanagari milk auto price",
    text: "एक दूध",
    expected: {
      itemCount: 1,
      items: [item("Milk", 1, "pcs", 31, 31, { isAutoPrice: true })],
    },
  },
  {
    name: "Devanagari per piece paste",
    text: "दो दस रुपये का पेस्ट",
    expected: { itemCount: 1, items: [item("Toothpaste", 2, "pcs", 10, 20)] },
  },
  {
    name: "Devanagari two items",
    text: "एक तेल 200 का और एक नमक 20 का",
    expected: {
      itemCount: 2,
      items: [item("Cooking oil", 1, "pcs", 200, 200), item("Salt", 1, "pcs", 20, 20)],
    },
  },
  {
    name: "Devanagari decrement",
    text: "एक पेस्ट कम कर दो",
    options: { currentItems: [current("Toothpaste", 2, "pcs", 10)] },
    expected: { itemCount: 1, items: [item("Toothpaste", 1, "pcs", 10, 10)] },
  },
  {
    name: "Devanagari milk correction",
    text: "दूध 33 का",
    options: {
      currentItems: [
        current("Milk", 1, "pcs", 31, { isAutoPrice: true }),
      ],
    },
    expected: {
      itemCount: 1,
      items: [item("Milk", 1, "pcs", 33, 33)],
      updatedPriceMemory: { Milk: 33 },
    },
  },
  {
    name: "Devanagari brands",
    text: "एक पार्ले-जी और दो सर्फ एक्सेल",
    expected: {
      itemCount: 2,
      items: [
        item("Parle-G", 1, "pcs", 0, 0, { isUnknownName: false }),
        item("Surf Excel", 2, "pcs", 0, 0, { isUnknownName: false }),
      ],
    },
  },
  {
    name: "increment with do",
    text: "do paste badha do",
    options: { currentItems: [current("Toothpaste", 1, "pcs", 10)] },
    expected: { itemCount: 1, items: [item("Toothpaste", 3, "pcs", 10, 30)] },
  },
  {
    name: "milk correction with no existing row adds",
    text: "doodh 33 ka",
    expected: { itemCount: 1, items: [item("Milk", 1, "pcs", 33, 33)] },
  },
  {
    name: "flour correction with no existing row adds",
    text: "aata 140 lagana",
    expected: { itemCount: 1, items: [item("Wheat flour", 1, "kg", 140, 140)] },
  },
  {
    name: "Maggi and Amul butter",
    text: "ek Maggi aur do Amul butter",
    expected: {
      itemCount: 2,
      items: [
        item("Maggi", 1, "pcs", 0, 0, { isUnknownName: false }),
        item("Amul butter", 2, "pcs", 0, 0, { isUnknownName: false }),
      ],
    },
  },
];

function evaluate(testCase) {
  const result = parseUtterance(testCase.text, {
    priceMemory: SEED_MEMORY,
    ...(testCase.options || {}),
  });
  const expected = testCase.expected;
  const errors = [];

  if (expected.itemCount !== undefined && result.items.length !== expected.itemCount) {
    errors.push(`item count: expected ${expected.itemCount}, got ${result.items.length}`);
  }

  for (let index = 0; index < (expected.items || []).length; index += 1) {
    const exp = expected.items[index];
    const actual = result.items[index];
    if (!actual) {
      errors.push(`missing item ${index}: ${exp.englishName}`);
      continue;
    }

    for (const key of ["englishName", "unit", "isAutoPrice", "isUnknownName"]) {
      if (exp[key] !== undefined && actual[key] !== exp[key]) {
        errors.push(`${exp.englishName}.${key}: expected ${exp[key]}, got ${actual[key]}`);
      }
    }

    for (const key of ["qty", "unitPrice", "totalPrice"]) {
      if (exp[key] === undefined) continue;
      if (Math.abs(Number(actual[key]) - Number(exp[key])) > 0.011) {
        errors.push(
          `${exp.englishName}.${key}: expected ${exp[key]}, got ${actual[key]}`,
        );
      }
    }

    if (exp.formulaIncludes && !String(actual.formula).includes(exp.formulaIncludes)) {
      errors.push(
        `${exp.englishName}.formula: expected to include ${exp.formulaIncludes}, got ${actual.formula}`,
      );
    }
  }

  for (const [name, value] of Object.entries(expected.updatedPriceMemory || {})) {
    if (Math.abs(Number(result.updatedPriceMemory[name]) - Number(value)) > 0.011) {
      errors.push(
        `updatedPriceMemory.${name}: expected ${value}, got ${result.updatedPriceMemory[name]}`,
      );
    }
  }

  if (expected.unknownWords) {
    const actual = [...result.unknownWords].sort();
    const wanted = [...expected.unknownWords].sort();
    if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
      errors.push(`unknownWords: expected ${wanted.join(", ")}, got ${actual.join(", ")}`);
    }
  }

  if (expected.warningsAtLeast && result.warnings.length < expected.warningsAtLeast) {
    errors.push(`warnings: expected at least ${expected.warningsAtLeast}, got ${result.warnings.length}`);
  }

  return { result, errors };
}

const EVALUATED = CASES.map((testCase) => ({
  testCase,
  ...evaluate(testCase),
}));

for (const { testCase, errors } of EVALUATED) {
  test(testCase.name, () => {
    assert.deepEqual(errors, []);
  });
}

test("engine is zero-key rule parser with LLM stub", () => {
  assert.equal(ENGINE_MODE, "rule_parser");
  assert.equal(refineWithLLM("ek doodh"), null);
  const status = getEngineStatus();
  assert.equal(status.mode, "rule_parser");
  assert.equal(status.llmConfigured, false);
  assert.ok(DICTIONARY_SIZE >= 150, `dictionary too small: ${DICTIONARY_SIZE}`);
});

test("parser accuracy", () => {
  const passed = EVALUATED.filter(({ errors }) => errors.length === 0).length;
  const total = EVALUATED.length;
  const accuracy = (passed / total) * 100;
  console.log(
    `\nRule parser accuracy: ${accuracy.toFixed(2)}% (${passed}/${total} cases)\n`,
  );
  assert.ok(accuracy >= 95, `accuracy below target: ${accuracy.toFixed(2)}%`);
});
