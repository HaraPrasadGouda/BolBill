import assert from "node:assert/strict";
import test from "node:test";

import { parseUtterance } from "./hinglishParser.js";
import { DICTIONARY } from "./dictionary.js";

/**
 * Fuzz test = feed the parser hundreds of generated, slightly messy utterances
 * and assert invariants instead of hand-writing every sentence. It catches
 * crashes, wrong item counts, broken segmentation and negative prices before a
 * shopkeeper ever says them.
 *
 * Everything is seeded, so a failure is always reproducible.
 */

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(29112026);
const pick = (list) => list[Math.floor(random() * list.length)];
const chance = (probability) => random() < probability;

const DEVANAGARI_DIGITS = "०१२३४५६७८९";
function devanagari(value) {
  return String(value).replace(/\d/g, (digit) => DEVANAGARI_DIGITS[Number(digit)]);
}

const QUANTITIES = [
  { word: "ek", deva: "एक", value: 1 },
  { word: "1", deva: "1", value: 1 },
  { word: "do", deva: "दो", value: 2 },
  { word: "2", deva: "2", value: 2 },
  { word: "teen", deva: "तीन", value: 3 },
  { word: "3", deva: "3", value: 3 },
];

const FILLERS = [
  "",
  "mujhe ",
  "bhaiya ",
  "ji ",
  "zara ",
  "please ",
  "mujhe bhaiya ",
];

const SEPARATORS = [", ", "; ", " | ", " aur ", " और ", " and ", " plus ", " "];

const ITEMS = DICTIONARY.filter((entry) => !entry.brand)
  .map((entry) => {
    const variant = (entry.variants || []).find((candidate) => {
      const words = String(candidate).trim().toLowerCase().split(/\s+/);
      return (
        words.length <= 2 &&
        !/\d/.test(candidate) &&
        !words.some((word) => ["ka", "ke", "ki", "aur", "and"].includes(word))
      );
    });
    return variant ? { english: entry.english, variant } : null;
  })
  .filter(Boolean);

function pricePart(price, style, deva) {
  if (style === "symbol") return `₹${price}`;
  if (style === "rupaye") return deva ? `${devanagari(price)} रुपये` : `${price} rupaye`;
  return deva ? devanagari(price) : String(price);
}

function markerPart(style, deva) {
  if (style === "plain") return deva ? "का" : "ka";
  return deva ? "का" : "ka";
}

function makePhrase(item, style) {
  const qty = pick(QUANTITIES);
  const price = 10 + Math.floor(random() * 190);
  const deva = chance(0.35);
  const qtyWord = deva ? qty.deva : qty.word;
  const variant = deva && chance(0.3) ? item.devaVariant || item.variant : item.variant;
  const priceText = pricePart(price, style, deva);
  const perUnit = style !== "plain";
  const total = perUnit ? qty.value * price : price;

  return {
    text: `${qtyWord} ${variant} ${priceText} ${markerPart(style, deva)}`,
    expected: { name: item.english, qty: qty.value, total },
  };
}

function noisy(text) {
  const filler = pick(FILLERS);
  const spaced = text.replace(/ +/g, () => " ".repeat(1 + Math.floor(random() * 3)));
  return `${filler}${spaced}${chance(0.1) ? " ji" : ""}`;
}

function parse(text, options = {}) {
  return parseUtterance(text, {
    priceMemory: {},
    customDictionary: {},
    ...options,
  });
}

function assertResult(result, expected) {
  assert.equal(result.items.length, expected.length, `item count for "${result.transcript}"`);
  expected.forEach((wanted, index) => {
    const row = result.items[index];
    assert.equal(row.englishName, wanted.name, `name ${index} for "${result.transcript}"`);
    assert.equal(row.qty, wanted.qty, `qty ${index} for "${result.transcript}"`);
    assert.equal(
      row.totalPrice,
      Math.round(wanted.total * 100) / 100,
      `total ${index} for "${result.transcript}"`,
    );
    assert.ok(Number.isFinite(row.unitPrice) && row.unitPrice >= 0, "unit price is valid");
    assert.ok(Number.isFinite(row.totalPrice) && row.totalPrice >= 0, "total is valid");
  });
  assert.deepEqual(result.unknownWords, [], "known items stay known");
  assert.ok(result.operations.length >= expected.length, "every item has an operation");
}

function currentItem(name, qty, unitPrice) {
  return {
    id: `fuzz_${name.replace(/[^a-z0-9]/gi, "")}`,
    englishName: name,
    spokenRaw: name,
    qty,
    unit: "pcs",
    unitPrice,
    totalPrice: Number((qty * unitPrice).toFixed(2)),
    formula: "seed",
    isAutoPrice: false,
    isUnknownName: false,
  };
}

test("fuzz: 200 noisy single-item utterances", () => {
  for (let index = 0; index < 200; index += 1) {
    const item = pick(ITEMS);
    const style = pick(["plain", "plain", "symbol", "rupaye"]);
    const phrase = makePhrase(item, style);
    const result = parse(noisy(phrase.text));
    assertResult(result, [phrase.expected]);
  }
});

test("fuzz: 150 two-item utterances with messy separators", () => {
  for (let index = 0; index < 150; index += 1) {
    const first = pick(ITEMS);
    let second = pick(ITEMS);
    while (second.english === first.english) second = pick(ITEMS);

    const firstPhrase = makePhrase(first, "plain");
    const secondPhrase = makePhrase(second, chance(0.25) ? "symbol" : "plain");
    const separator = pick(SEPARATORS);
    const text = `${firstPhrase.text}${separator}${secondPhrase.text}`;
    const result = parse(noisy(text));

    assertResult(result, [firstPhrase.expected, secondPhrase.expected]);
  }
});

test("fuzz: 60 three-item utterances without reliable punctuation", () => {
  for (let index = 0; index < 60; index += 1) {
    const used = new Set();
    const phrases = [];
    while (phrases.length < 3) {
      const item = pick(ITEMS);
      if (used.has(item.english)) continue;
      used.add(item.english);
      phrases.push(makePhrase(item, "plain"));
    }

    const text = phrases.map((phrase) => phrase.text).join(pick(SEPARATORS));
    const result = parse(noisy(text));
    assertResult(
      result,
      phrases.map((phrase) => phrase.expected),
    );
  }
});

test("fuzz: 80 generated corrections never break the bill", () => {
  for (let index = 0; index < 80; index += 1) {
    const item = pick(ITEMS);
    const startingQty = 2 + Math.floor(random() * 4);
    const unitPrice = 10 + Math.floor(random() * 90);
    const kind = pick(["decrement", "increment", "price", "remove"]);
    const amount = 1 + Math.floor(random() * 2);
    const newPrice = 10 + Math.floor(random() * 90);

    let text;
    let expected;
    if (kind === "decrement") {
      text = `${item.variant} ${amount} kam kar do`;
      const qty = Math.max(0, startingQty - amount);
      expected = qty
        ? [{ name: item.english, qty, total: Number((qty * unitPrice).toFixed(2)) }]
        : [];
    } else if (kind === "increment") {
      text = `${item.variant} ${amount} badha do`;
      const qty = startingQty + amount;
      expected = [{ name: item.english, qty, total: Number((qty * unitPrice).toFixed(2)) }];
    } else if (kind === "price") {
      text = `${item.variant} ${newPrice} ka`;
      expected = [
        {
          name: item.english,
          qty: startingQty,
          total: Number((startingQty * newPrice).toFixed(2)),
        },
      ];
    } else {
      text = `${item.variant} hata do`;
      expected = [];
    }

    const result = parse(noisy(text), {
      currentItems: [currentItem(item.english, startingQty, unitPrice)],
    });
    assertResult(result, expected);
  }
});
