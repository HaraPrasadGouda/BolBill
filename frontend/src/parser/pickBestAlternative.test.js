import assert from "node:assert/strict";
import test from "node:test";

import { pickBestAlternative } from "./pickBestAlternative.js";

function item(englishName, isUnknownName = false) {
  return { englishName, isUnknownName };
}

function parseFrom(map) {
  return (text) => ({ items: map[text] || [] });
}

test("single alternative is returned unchanged", () => {
  const parse = parseFrom({ "ek doodh": [item("Milk")] });
  assert.equal(pickBestAlternative(["ek doodh"], parse), "ek doodh");
});

test("alternative with more recognised items wins", () => {
  const parse = parseFrom({
    "ek dood": [item("Dood", true)],
    "ek doodh": [item("Milk"), item("Bread")],
  });

  assert.equal(
    pickBestAlternative(["ek dood", "ek doodh"], parse),
    "ek doodh",
  );
});

test("tie falls back to the first alternative", () => {
  const parse = parseFrom({
    "ek doodh": [item("Milk")],
    "ek milk": [item("Milk")],
  });

  assert.equal(
    pickBestAlternative(["ek doodh", "ek milk"], parse),
    "ek doodh",
  );
});

test("empty alternatives return an empty string", () => {
  const parse = parseFrom({});
  assert.equal(pickBestAlternative([], parse), "");
  assert.equal(pickBestAlternative(null, parse), "");
});
