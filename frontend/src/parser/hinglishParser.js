import { createBillItem, createId } from "../data/contract.js";
import { DICTIONARY } from "./dictionary.js";

export const ENGINE_MODE = "rule_parser";

const DEVANAGARI_DIGITS = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

const SPELLING_VARIANTS = new Map([
  // Numbers and fractions (Roman + Devanagari).
  ["ek", "ek"], ["एक", "ek"], ["one", "ek"],
  ["do", "do"], ["दो", "do"], ["two", "do"],
  ["teen", "teen"], ["तीन", "teen"], ["three", "teen"],
  ["char", "char"], ["chaar", "char"], ["चार", "char"], ["four", "char"],
  ["paanch", "paanch"], ["panch", "paanch"], ["पांच", "paanch"], ["पाँच", "paanch"], ["five", "paanch"],
  ["chhe", "chhe"], ["che", "chhe"], ["छह", "chhe"], ["छे", "chhe"], ["six", "chhe"],
  ["saat", "saat"], ["sat", "saat"], ["सात", "saat"], ["seven", "saat"],
  ["aath", "aath"], ["ath", "aath"], ["आठ", "aath"], ["eight", "aath"],
  ["nau", "nau"], ["नौ", "nau"], ["nine", "nau"],
  ["das", "das"], ["dus", "das"], ["दस", "das"], ["ten", "das"],
  ["gyarah", "gyarah"], ["ग्यारह", "gyarah"], ["eleven", "gyarah"],
  ["barah", "barah"], ["बारह", "barah"], ["twelve", "barah"],
  ["terah", "terah"], ["तेरह", "terah"], ["thirteen", "terah"],
  ["chaudah", "chaudah"], ["चौदह", "chaudah"], ["fourteen", "chaudah"],
  ["pandrah", "pandrah"], ["पंद्रह", "pandrah"], ["fifteen", "pandrah"],
  ["solah", "solah"], ["सोलह", "solah"], ["sixteen", "solah"],
  ["satrah", "satrah"], ["सत्रह", "satrah"], ["seventeen", "satrah"],
  ["atharah", "atharah"], ["अठारह", "atharah"], ["eighteen", "atharah"],
  ["unnis", "unnis"], ["उन्नीस", "unnis"], ["nineteen", "unnis"],
  ["bees", "bees"], ["बीस", "bees"], ["twenty", "bees"],
  ["tees", "tees"], ["तीस", "tees"], ["thirty", "tees"],
  ["chalis", "chalis"], ["चालीस", "chalis"], ["forty", "chalis"],
  ["pachas", "pachas"], ["पचास", "pachas"], ["fifty", "pachas"],
  ["saath", "saath"], ["साठ", "saath"], ["sixty", "saath"],
  ["sattar", "sattar"], ["सत्तर", "sattar"], ["seventy", "sattar"],
  ["assi", "assi"], ["अस्सी", "assi"], ["eighty", "assi"],
  ["nabbe", "nabbe"], ["नब्बे", "nabbe"], ["ninety", "nabbe"],
  ["sau", "sau"], ["सौ", "sau"], ["hundred", "sau"],
  ["aadha", "aadha"], ["adha", "aadha"], ["आधा", "aadha"], ["half", "aadha"],
  ["paav", "paav"], ["pav", "paav"], ["pao", "paav"], ["पाव", "paav"],
  ["paune", "paune"], ["pavne", "paune"], ["पौने", "paune"],
  ["sawa", "sawa"], ["sava", "sawa"], ["सवा", "sawa"],
  ["dedh", "dedh"], ["dedha", "dedh"], ["डेढ़", "dedh"], ["डेढ", "dedh"],
  ["dhai", "dhai"], ["dhaai", "dhai"], ["ढाई", "dhai"],
  ["sadhe", "sadhe"], ["saadhe", "sadhe"], ["साढ़े", "sadhe"],
  ["bhar", "bhar"], ["भर", "bhar"],

  // Units.
  ["kilo", "kg"], ["kilos", "kg"], ["kilogram", "kg"], ["kilograms", "kg"],
  ["kgs", "kg"], ["किलो", "kg"], ["किलोग्राम", "kg"],
  ["केजी", "kg"], ["किजी", "kg"], ["किग्रा", "kg"],
  ["gram", "g"], ["grams", "g"], ["gm", "g"], ["gms", "g"], ["ग्राम", "g"],
  ["litre", "l"], ["liter", "l"], ["litres", "l"], ["liters", "l"], ["ltr", "l"], ["लीटर", "l"],
  ["ml", "ml"], ["millilitre", "ml"], ["milliliter", "ml"], ["मिलीलीटर", "ml"],
  ["packet", "pack"], ["packets", "pack"], ["pkt", "pack"], ["पैकेट", "pack"],
  ["piece", "pcs"], ["pieces", "pcs"], ["pc", "pcs"], ["pcs", "pcs"], ["nag", "pcs"], ["पीस", "pcs"],
  ["dozen", "dozen"], ["darvjan", "dozen"], ["दर्जन", "dozen"],

  // Money words.
  ["rupe", "rupe"], ["rupee", "rupe"], ["rupees", "rupe"], ["rupaye", "rupe"],
  ["rupaya", "rupe"], ["rupya", "rupe"], ["rupaiya", "rupe"], ["rs", "rupe"],
  ["रुपये", "rupe"], ["रुपए", "rupe"], ["रुपया", "rupe"],

  // Devanagari function words, so edit/price intent works in both scripts.
  ["का", "ka"], ["के", "ke"], ["की", "ki"], ["को", "ko"],
  ["में", "mein"], ["से", "se"], ["पर", "par"], ["है", "hai"], ["हैं", "hain"],
  ["और", "aur"], ["कम", "kam"], ["कर", "kar"], ["करो", "karo"],
  ["तो", "to"], ["ही", "hi"], ["भी", "bhi"],
  ["खुला", "loose"], ["खुली", "loose"], ["खुले", "loose"],
  ["सब", "sab"], ["खाली", "khali"],
  ["साफ", "saf"], ["साफ़", "saf"], ["मिटा", "mita"], ["मिटाओ", "mitao"],
  ["शुगर", "sugar"], ["सुगर", "sugar"], ["साल्ट", "salt"], ["सोप", "soap"],
  ["हटा", "hata"], ["हटाओ", "hatao"], ["निकाल", "nikal"], ["निकालो", "nikalo"],
  ["बढ़ा", "badha"], ["बढ़ाओ", "badhao"], ["लगाना", "lagana"], ["लगाओ", "lagao"],
  ["प्राइस", "price"], ["रेट", "rate"], ["अपडेट", "update"],

  // Common speech-to-text spelling shifts.
  ["dudh", "doodh"], ["dodh", "doodh"], ["dhoodh", "doodh"],
  ["atta", "aata"], ["aatta", "aata"],
  ["chini", "cheeni"],
  ["zeera", "jeera"], ["jira", "jeera"],
  ["daal", "dal"], ["dhal", "dal"],
  ["mirchi", "mirch"],
  ["dhania", "dhaniya"],
  ["sooji", "suji"],
  ["saboon", "sabun"],
]);

const NUMBER_WORDS = new Map([
  ["zero", 0], ["shunya", 0],
  ["ek", 1], ["do", 2], ["teen", 3], ["char", 4], ["paanch", 5],
  ["chhe", 6], ["saat", 7], ["aath", 8], ["nau", 9], ["das", 10],
  ["gyarah", 11], ["barah", 12], ["terah", 13], ["chaudah", 14],
  ["pandrah", 15], ["solah", 16], ["satrah", 17], ["atharah", 18],
  ["unnis", 19], ["bees", 20], ["ikkis", 21], ["bais", 22],
  ["teis", 23], ["chaubis", 24], ["pachees", 25], ["chhabbis", 26],
  ["sattais", 27], ["atthais", 28], ["untis", 29], ["tees", 30],
  ["chalis", 40], ["pachas", 50], ["saath", 60], ["sattar", 70],
  ["assi", 80], ["nabbe", 90], ["sau", 100],
]);

const FRACTION_WORDS = new Map([
  ["aadha", 0.5], ["paav", 0.25], ["paune", 0.75], ["sawa", 1.25],
  ["dedh", 1.5], ["dhai", 2.5],
]);

const UNIT_WORDS = new Set(["kg", "g", "l", "ml", "pack", "pcs", "dozen"]);

const PRICE_MARKERS = new Set(["ka", "ke", "ki", "rupe"]);

const FILLER_WORDS = new Set([
  "mujhe", "please", "bhaiya", "bhai", "ji", "zara", "thoda", "dena",
  "dedo", "de", "wala", "wali", "ke", "ka", "ki", "ko", "me", "mein",
  "se", "par", "hai", "hain", "bhar", "lagana", "lagao", "karo", "kar",
  "x", "rupe", "to", "hi", "bhi", "loose",
]);

const EDIT_WORDS = new Set([
  "kam", "ghata", "ghatao", "reduce", "decrement", "hata", "hatao",
  "nikal", "nikalo", "remove", "delete", "badha", "badhao", "increase",
  "price", "rate", "update", "lagana", "lagao", "karo", "kar", "do",
]);

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function formatQty(value) {
  return String(Number(Number(value).toFixed(3)));
}

function formatFormula(item, kind) {
  const qty = formatQty(item.qty);
  const price = formatQty(item.unitPrice);
  if (kind === "auto") return `Auto ${price}`;
  if (kind === "per_unit") return `${qty} × ${price}`;
  if (item.unit === "kg") {
    return item.qty > 0 && item.qty < 1
      ? `${Math.round(item.qty * 1000)} g × ${price}/kg`
      : `${qty} kg × ${price}/kg`;
  }
  if (item.unit === "g") return `${qty} g × ${price}/g`;
  if (item.unit === "l") return `${qty} L × ${price}/L`;
  if (item.unit === "ml") return `${qty} ml × ${price}/ml`;
  if (item.unit === "dozen") return `${qty} dozen × ${price}`;
  if (item.unit === "pack") return `${qty} pack × ${price}`;
  return `${qty} × ${price}`;
}

export function normalizeText(input) {
  let text = String(input ?? "").normalize("NFKC").toLowerCase();
  text = text.replace(/[०-९]/g, (digit) => DEVANAGARI_DIGITS[digit] || digit);
  // A written ₹ symbol is a strong "per piece rate" cue in speech dictation.
  text = text.replace(/₹\s*/g, " rupe ");
  text = text.replace(/\brs\.?\s*(?=\d)/gi, "rupe ");
  text = text.replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) =>
    String(Number(a) / Number(b)),
  );
  text = text.replace(/(\d)\.(\d)/g, "$1__DOT__$2");
  text = text.replace(/(\d)(kg|kgs|gm|gms|g|ml|ltr|litre|liter|pack|pcs|pc)\b/g, "$1 $2");
  text = text.replace(/[.,;:!?।|/\\()[\]{}"“”‘’]/g, " ");
  text = text.replace(/[–—-]/g, " ");
  text = text.replace(/__DOT__/g, ".");
  text = text.replace(/\s+/g, " ").trim();
  return text
    .split(" ")
    .filter(Boolean)
    .map((token) => SPELLING_VARIANTS.get(token) || token)
    .join(" ");
}

export function tokenize(input) {
  const normalized = normalizeText(input);
  return normalized ? normalized.split(" ") : [];
}

function isNumericToken(token) {
  return /^\d+(\.\d+)?$/.test(token);
}

function isNumberToken(token) {
  return (
    isNumericToken(token) ||
    NUMBER_WORDS.has(token) ||
    FRACTION_WORDS.has(token) ||
    token === "sadhe"
  );
}

function parseNumberAt(tokens, index) {
  const token = tokens[index];
  if (!token) return null;

  if (token === "sadhe") {
    const next = parseNumberAt(tokens, index + 1);
    if (next && next.value < 100) {
      return { value: next.value + 0.5, length: 1 + next.length };
    }
    return { value: 0.5, length: 1 };
  }

  if (FRACTION_WORDS.has(token)) {
    return { value: FRACTION_WORDS.get(token), length: 1 };
  }

  if (isNumericToken(token)) {
    return { value: Number(token), length: 1 };
  }

  if (NUMBER_WORDS.has(token)) {
    let value = NUMBER_WORDS.get(token);
    let length = 1;
    const next = tokens[index + 1];
    if (next === "sau") {
      value *= 100;
      length = 2;
      const after = parseNumberAt(tokens, index + 2);
      if (after && after.value > 0 && after.value < 100) {
        value += after.value;
        length += after.length;
      }
    }
    return { value, length };
  }

  return null;
}

function tokenLength(token) {
  return [...token].length;
}

function editDistance(a, b) {
  const left = [...a];
  const right = [...b];
  const rows = Array.from({ length: left.length + 1 }, () =>
    Array(right.length + 1).fill(0),
  );
  for (let i = 0; i <= left.length; i += 1) rows[i][0] = i;
  for (let j = 0; j <= right.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= left.length; i += 1) {
    for (let j = 1; j <= right.length; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost,
      );
    }
  }
  return rows[left.length][right.length];
}

function fuzzyTokenEqual(a, b) {
  if (a === b) return true;
  if (tokenLength(a) < 4 || tokenLength(b) < 4) return false;
  if ([...a][0] !== [...b][0]) return false;
  const tolerance = Math.max(tokenLength(a), tokenLength(b)) >= 6 ? 2 : 1;
  return editDistance(a, b) <= tolerance;
}

function buildDictionary(customDictionary) {
  const entries = DICTIONARY.map((entry) => ({ ...entry }));
  if (Array.isArray(customDictionary)) {
    for (const entry of customDictionary) {
      if (entry?.english && Array.isArray(entry.variants)) {
        entries.push({ ...entry, brand: Boolean(entry.brand) });
      }
    }
  } else if (customDictionary && typeof customDictionary === "object") {
    for (const [spoken, english] of Object.entries(customDictionary)) {
      if (typeof english === "string" && english.trim()) {
        entries.push({ english: english.trim(), variants: [spoken] });
      }
    }
  }

  return entries
    .map((entry) => ({
      ...entry,
      normalizedVariants: (entry.variants || [])
        .map((variant) => tokenize(variant))
        .filter((variant) => variant.length > 0),
    }))
    .filter((entry) => entry.normalizedVariants.length > 0);
}

function findDictionaryMatch(tokens, entries) {
  let best = null;

  for (const entry of entries) {
    for (const variant of entry.normalizedVariants) {
      if (variant.length > tokens.length) continue;
      for (let start = 0; start <= tokens.length - variant.length; start += 1) {
        let exact = true;
        let fuzzy = true;
        for (let offset = 0; offset < variant.length; offset += 1) {
          const token = tokens[start + offset];
          if (token !== variant[offset]) exact = false;
          if (!fuzzyTokenEqual(token, variant[offset])) fuzzy = false;
        }
        if (!exact && !fuzzy) continue;

        const score =
          variant.length * 1000 +
          variant.join("").length * 10 +
          (exact ? 100 : 0);
        if (!best || score > best.score) {
          best = {
            entry,
            start,
            end: start + variant.length,
            score,
            fuzzy: !exact,
          };
        }
      }
    }
  }

  return best;
}

function isPriceMarker(tokens, index) {
  const next = tokens[index + 1];
  return next === "rupe" || next === "ka" || next === "ke" || next === "ki";
}

function extractQuantity(tokens, itemStart) {
  for (let unitIndex = 0; unitIndex < tokens.length; unitIndex += 1) {
    if (!UNIT_WORDS.has(tokens[unitIndex])) continue;

    let best = null;
    for (let back = 1; back <= 3; back += 1) {
      const start = unitIndex - back;
      if (start < 0) break;
      const parsed = parseNumberAt(tokens, start);
      if (!parsed || start + parsed.length !== unitIndex) continue;
      if (!best || parsed.length > best.length) {
        best = { start, value: parsed.value, length: parsed.length };
      }
    }

    if (!best) continue;

    const usedIndices = new Set();
    for (let i = 0; i < unitIndex; i += 1) {
      if (isNumberToken(tokens[i])) usedIndices.add(i);
    }

    return {
      qty: best.value,
      unit: tokens[unitIndex],
      usedIndices,
      numberIndex: best.start,
      numberLength: best.length,
      explicit: true,
    };
  }

  for (let i = 0; i < tokens.length; i += 1) {
    if (!FRACTION_WORDS.has(tokens[i]) && tokens[i] !== "sadhe") continue;
    const parsed = parseNumberAt(tokens, i);
    if (!parsed) continue;
    const usedIndices = new Set();
    for (let offset = 0; offset < parsed.length; offset += 1) {
      usedIndices.add(i + offset);
    }
    return {
      qty: parsed.value,
      unit: "kg",
      usedIndices,
      numberIndex: i,
      numberLength: parsed.length,
      explicit: true,
    };
  }

  const limit = Number.isInteger(itemStart) ? itemStart : tokens.length;
  for (let i = 0; i < limit; i += 1) {
    if (!isNumberToken(tokens[i])) continue;
    if (isPriceMarker(tokens, i)) continue;
    const parsed = parseNumberAt(tokens, i);
    if (!parsed) continue;
    const usedIndices = new Set();
    for (let offset = 0; offset < parsed.length; offset += 1) {
      usedIndices.add(i + offset);
    }
    return {
      qty: parsed.value,
      unit: "pcs",
      usedIndices,
      numberIndex: i,
      numberLength: parsed.length,
      explicit: true,
    };
  }

  return {
    qty: 1,
    unit: "pcs",
    usedIndices: new Set(),
    numberIndex: null,
    numberLength: 0,
    explicit: false,
  };
}

function extractPrice(tokens, qtyInfo, itemStart) {
  const candidates = [];
  for (let i = 0; i < tokens.length; i += 1) {
    if (qtyInfo.usedIndices.has(i)) continue;
    const parsed = parseNumberAt(tokens, i);
    if (!parsed) continue;
    candidates.push({
      value: parsed.value,
      index: i,
      length: parsed.length,
    });
    i += parsed.length - 1;
  }

  if (candidates.length === 0) return null;

  const qtyNumberIndex = Number.isInteger(qtyInfo.numberIndex)
    ? qtyInfo.numberIndex
    : -1;

  // "10 rupaye ka paste" means ₹10 per piece. But "500 gram chini 32 rupaye
  // ka" means ₹32 total for that weight, not ₹32 per gram.
  const isWeight = qtyInfo.unit === "g" || qtyInfo.unit === "kg";

  const perUnit = candidates.find((candidate) => {
    if (isWeight) return false;
    const after = tokens[candidate.index + candidate.length];
    const hasX = tokens
      .slice(qtyNumberIndex + 1, candidate.index)
      .includes("x");
    const hasRupeBefore = tokens[candidate.index - 1] === "rupe";
    return hasRupeBefore || after === "rupe" || hasX;
  });

  if (perUnit) {
    return { ...perUnit, perUnit: true };
  }

  return { ...candidates[candidates.length - 1], perUnit: false };
}

function extractFirstNumber(tokens) {
  for (let i = 0; i < tokens.length; i += 1) {
    if (!isNumberToken(tokens[i])) continue;
    if (
      tokens[i] === "do" &&
      ["kar", "de", "badha", "badhao", "kam", "ghata", "ghatao", "hata", "hatao"].includes(
        tokens[i - 1],
      )
    ) {
      continue;
    }
    const parsed = parseNumberAt(tokens, i);
    if (parsed) return parsed.value;
  }
  return null;
}

function toTitleCase(value) {
  return String(value || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function extractUnknownName(tokens, usedIndices) {
  const words = tokens.filter((token, index) => {
    if (usedIndices.has(index)) return false;
    if (FILLER_WORDS.has(token) || EDIT_WORDS.has(token)) return false;
    if (UNIT_WORDS.has(token) || isNumberToken(token)) return false;
    return true;
  });
  return toTitleCase(words.join(" "));
}

function buildFormula(item, kind) {
  return formatFormula(item, kind);
}

function makeItem({ englishName, spokenRaw, qty, unit, unitPrice, totalPrice, formula, isAutoPrice, isUnknownName }) {
  return createBillItem({
    id: createId("item"),
    englishName,
    spokenRaw,
    qty,
    unit,
    unitPrice: roundMoney(unitPrice),
    totalPrice: roundMoney(totalPrice),
    formula,
    isAutoPrice,
    isUnknownName,
  });
}

function mergeOrAppend(items, item, operations) {
  const existing = items.find(
    (row) =>
      row.englishName.toLowerCase() === item.englishName.toLowerCase() &&
      row.unit === item.unit &&
      Math.abs(row.unitPrice - item.unitPrice) < 0.01,
  );

  if (!existing) {
    items.push(item);
    operations.push({ type: "add", itemId: item.id, englishName: item.englishName });
    return item;
  }

  existing.qty = roundMoney(existing.qty + item.qty);
  existing.totalPrice = roundMoney(existing.qty * existing.unitPrice);
  existing.formula = buildFormula(existing, item.isAutoPrice ? "auto" : "total");
  existing.isAutoPrice = existing.isAutoPrice && item.isAutoPrice;
  operations.push({ type: "merge", itemId: existing.id, englishName: existing.englishName });
  return existing;
}

function findItemRow(items, entry, tokens) {
  if (entry) {
    const byEnglish = items.find(
      (item) => item.englishName.toLowerCase() === entry.english.toLowerCase(),
    );
    if (byEnglish) return byEnglish;
  }

  const words = tokens.filter(
    (token) => !FILLER_WORDS.has(token) && !EDIT_WORDS.has(token) && !isNumberToken(token),
  );
  if (words.length === 0) return null;
  const spoken = words.join(" ");
  return (
    items.find((item) => normalizeText(item.englishName) === spoken) ||
    items.find((item) => normalizeText(item.spokenRaw).includes(spoken)) ||
    null
  );
}

function removeRow(items, row, operations) {
  const index = items.findIndex((item) => item.id === row.id);
  if (index === -1) return false;
  items.splice(index, 1);
  operations.push({ type: "remove", itemId: row.id, englishName: row.englishName });
  return true;
}

function recalculate(row, kind = "total") {
  row.totalPrice = roundMoney(row.qty * row.unitPrice);
  row.formula = buildFormula(row, row.isAutoPrice ? "auto" : kind);
}

function isPriceUpdateIntent(tokens, normalized, match, price, qtyInfo, items) {
  if (!match || !price) return false;
  if (/\b(lagana|lagao|price|rate|update)\b/.test(normalized)) return true;

  const row = findItemRow(items, match.entry, tokens);
  if (!row) return false;

  const after = tokens[price.index + price.length];
  const nextAfter = tokens[price.index + price.length + 1];
  const hasKa = after === "ka" || nextAfter === "ka";
  const qtyBeforeItem =
    Number.isInteger(qtyInfo.numberIndex) && qtyInfo.numberIndex < match.start;
  return hasKa && !qtyBeforeItem;
}

function applyPriceUpdate(tokens, match, price, state) {
  const row = findItemRow(state.items, match.entry, tokens);
  if (!row) return false;

  row.unitPrice = roundMoney(price.value);
  row.isAutoPrice = false;
  recalculate(row, "total");
  state.priceMemory[row.englishName] = row.unitPrice;
  state.updatedPriceMemory[row.englishName] = row.unitPrice;
  state.operations.push({
    type: "price_update",
    itemId: row.id,
    englishName: row.englishName,
    unitPrice: row.unitPrice,
  });
  return true;
}

function applyEdit(tokens, normalized, match, state) {
  // Whole-bill clear is different from removing one item.
  const clearIntent =
    /\b(clear|khali|saf|mita|mitao)\b/.test(normalized) ||
    /\bsab hata\b/.test(normalized);
  if (clearIntent) {
    state.items.length = 0;
    state.operations.push({ type: "clear" });
    return true;
  }

  const removeIntent = /\b(hata|hatao|nikal|nikalo|remove|delete)\b/.test(normalized);
  const decrementIntent = /\b(kam|ghata|ghatao|reduce|decrement)\b/.test(normalized);
  const incrementIntent = /\b(badha|badhao|increase)\b/.test(normalized);

  if (!removeIntent && !decrementIntent && !incrementIntent) return false;

  const row = findItemRow(state.items, match?.entry, tokens);
  if (!row) {
    state.warnings.push("Item not found for this correction.");
    return true;
  }

  if (removeIntent) {
    removeRow(state.items, row, state.operations);
    return true;
  }

  const amount = extractFirstNumber(tokens) ?? 1;
  if (decrementIntent) {
    const nextQty = roundMoney(row.qty - amount);
    if (nextQty <= 0) {
      removeRow(state.items, row, state.operations);
      return true;
    }
    row.qty = nextQty;
    recalculate(row, "total");
    state.operations.push({
      type: "decrement",
      itemId: row.id,
      englishName: row.englishName,
      amount,
    });
    return true;
  }

  row.qty = roundMoney(row.qty + amount);
  recalculate(row, "total");
  state.operations.push({
    type: "increment",
    itemId: row.id,
    englishName: row.englishName,
    amount,
  });
  return true;
}

function parseSegment(segment, state) {
  const tokens = tokenize(segment);
  if (tokens.length === 0) return;

  const normalized = tokens.join(" ");
  const match = findDictionaryMatch(tokens, state.entries);
  const initialItemStart = match ? match.start : null;
  const qtyInfo = extractQuantity(tokens, initialItemStart);
  const price = extractPrice(tokens, qtyInfo, initialItemStart);

  if (applyEdit(tokens, normalized, match, state)) return;

  if (isPriceUpdateIntent(tokens, normalized, match, price, qtyInfo, state.items)) {
    if (applyPriceUpdate(tokens, match, price, state)) return;
  }

  const entry = match?.entry || null;
  const englishName =
    entry?.english || extractUnknownName(tokens, qtyInfo.usedIndices);

  if (!englishName) {
    state.warnings.push("Could not find an item name in this phrase.");
    return;
  }

  const unit =
    !qtyInfo.explicit && entry?.defaultUnit ? entry.defaultUnit : qtyInfo.unit;
  const qty = qtyInfo.qty;
  let unitPrice = 0;
  let totalPrice = 0;
  let isAutoPrice = false;
  let formulaKind = "total";

  if (price) {
    if (price.perUnit) {
      unitPrice = price.value;
      totalPrice = roundMoney(qty * unitPrice);
      formulaKind = "per_unit";
    } else {
      totalPrice = price.value;
      unitPrice = qty > 0 ? roundMoney(totalPrice / qty) : totalPrice;
      formulaKind = "total";
    }
  } else if (
    Object.prototype.hasOwnProperty.call(state.priceMemory, englishName) &&
    Number.isFinite(Number(state.priceMemory[englishName]))
  ) {
    unitPrice = Number(state.priceMemory[englishName]);
    totalPrice = roundMoney(qty * unitPrice);
    isAutoPrice = true;
    formulaKind = "auto";
  } else {
    state.warnings.push(`No price for ${englishName}. Enter it on the bill.`);
  }

  const item = makeItem({
    englishName,
    spokenRaw: segment.trim(),
    qty,
    unit,
    unitPrice,
    totalPrice,
    formula: "",
    isAutoPrice,
    isUnknownName: !entry,
  });
  item.formula = buildFormula(item, formulaKind);

  if (!entry) {
    state.unknownWords.push(englishName);
    state.warnings.push(`Unknown item "${englishName}". Tap ? to name it.`);
  }

  mergeOrAppend(state.items, item, state.operations);
}

function isNameLike(token) {
  if (!token || isNumberToken(token)) return false;
  if (UNIT_WORDS.has(token) || PRICE_MARKERS.has(token)) return false;
  if (FILLER_WORDS.has(token) || EDIT_WORDS.has(token)) return false;
  if (["aur", "and", "plus", "और"].includes(token)) return false;
  return true;
}

function groupsHaveName(groups, from, to) {
  for (let index = from; index < to; index += 1) {
    if (groups[index].some(isNameLike)) return true;
  }
  return false;
}

/**
 * Dictation rarely gives us clean commas. A human listener still hears where
 * one item ends and the next begins, so we split on the same cues:
 *   - a number right after a price marker ("...150 ka do paste 10 ka")
 *   - a quantity after a named item ("ek doodh ek bread 40 ka")
 *   - a new name after a completed priced item ("doodh 31 ka bread 40 ka")
 *   - a price after a named item, even with "तो/ही" instead of "ka"
 */
function splitImplicitSegments(part) {
  const rawTokens = part.trim().split(/\s+/).filter(Boolean);
  if (rawTokens.length < 4) return [part.trim()];

  const normalizedGroups = rawTokens.map((token) => tokenize(token));
  const segments = [];
  let start = 0;

  for (let index = 1; index < rawTokens.length; index += 1) {
    const previousGroup = normalizedGroups[index - 1];
    const previous = previousGroup[previousGroup.length - 1];
    const current = normalizedGroups[index][0];
    const next = normalizedGroups[index + 1]?.[0];
    const hasNameBefore = groupsHaveName(normalizedGroups, 0, index);
    const hasNameAfter = groupsHaveName(normalizedGroups, index + 1, normalizedGroups.length);

    const nextIsFiller = Boolean(next && FILLER_WORDS.has(next));

    const numberAfterPrice =
      current &&
      isNumberToken(current) &&
      PRICE_MARKERS.has(previous) &&
      index + 1 < rawTokens.length;

    // "phrend oil 180 to parle-m biscuit..." — 180 belongs to the oil, so the
    // break is after the number, not before it.
    const priceAfterItem =
      current &&
      isNumberToken(current) &&
      isNameLike(previous) &&
      hasNameBefore &&
      (PRICE_MARKERS.has(next) || nextIsFiller || !next);

    const quantityAfterItem =
      current &&
      isNumberToken(current) &&
      !PRICE_MARKERS.has(next) &&
      !nextIsFiller &&
      isNameLike(previous) &&
      hasNameBefore &&
      hasNameAfter;

    const nameAfterPricedItem =
      current &&
      isNameLike(current) &&
      PRICE_MARKERS.has(previous) &&
      hasNameBefore;

    if (numberAfterPrice || priceAfterItem || quantityAfterItem || nameAfterPricedItem) {
      // Keep the whole price phrase ("ka", "rupe", "rupe ka") attached to
      // the price it follows.
      let boundary = index;
      if (priceAfterItem) {
        boundary = index + 1;
        if (PRICE_MARKERS.has(next)) {
          boundary += 1;
          const afterNext = normalizedGroups[index + 2]?.[0];
          if (PRICE_MARKERS.has(afterNext)) boundary += 1;
        }
      }
      if (boundary > start && boundary <= rawTokens.length) {
        segments.push(rawTokens.slice(start, boundary).join(" "));
        start = boundary;
      }
    }
  }

  segments.push(rawTokens.slice(start).join(" "));
  return segments.filter(Boolean);
}

export function splitSegments(transcript) {
  return String(transcript ?? "")
    .split(/\s+(?:aur|and|plus|और)\s+|[,;|]\s*/i)
    .map((segment) => segment.trim())
    .filter(Boolean)
    .flatMap(splitImplicitSegments);
}

export function parseUtterance(transcript, options = {}) {
  const state = {
    entries: buildDictionary(options.customDictionary),
    items: (Array.isArray(options.currentItems) ? options.currentItems : []).map(
      (item) => createBillItem(item),
    ),
    priceMemory: { ...(options.priceMemory || {}) },
    updatedPriceMemory: {},
    operations: [],
    warnings: [],
    unknownWords: [],
  };

  for (const segment of splitSegments(transcript)) {
    parseSegment(segment, state);
  }

  return {
    engineMode: ENGINE_MODE,
    transcript: String(transcript ?? ""),
    items: state.items,
    priceMemory: state.priceMemory,
    updatedPriceMemory: state.updatedPriceMemory,
    operations: state.operations,
    warnings: state.warnings,
    unknownWords: [...new Set(state.unknownWords)],
    llm: {
      configured: false,
      message: "LLM parsing not configured; using the zero-key rule parser.",
    },
  };
}

export const parseBill = parseUtterance;

/** Used by the counter when the shopkeeper edits an Auto price inline. */
export function recalculateItemPrice(item, nextUnitPrice) {
  const unitPrice = roundMoney(nextUnitPrice);
  const qty = Number(item?.qty) || 0;
  const next = createBillItem({
    ...item,
    unitPrice,
    totalPrice: roundMoney(qty * unitPrice),
    formula: "",
    isAutoPrice: false,
  });
  next.formula = formatFormula(next, "total");
  return next;
}

/** Optional adapter seam. Round 2 intentionally stays zero-key. */
export function refineWithLLM() {
  return null;
}

export function getEngineStatus() {
  return {
    mode: ENGINE_MODE,
    configured: true,
    llmConfigured: false,
    message: "Rule parser active. LLM parsing is not configured.",
  };
}
