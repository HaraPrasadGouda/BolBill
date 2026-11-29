/**
 * Pure helper for browser speech recognition.
 *
 * Chrome can return several transcript alternatives for the same audio. The
 * parser already knows which item names it recognises, so we use it only to
 * pick the best alternative — parsing itself is unchanged.
 *
 * Scoring, in order:
 *   1. more recognised items (known English name and not isUnknownName)
 *   2. fewer unknown-name rows
 *   3. the first alternative wins a tie
 */
export function pickBestAlternative(alternatives, parse) {
  if (!Array.isArray(alternatives)) return "";

  const candidates = alternatives.filter(
    (value) => typeof value === "string" && value.trim(),
  );
  if (candidates.length === 0) return "";

  let best = candidates[0];
  let bestScore = scoreAlternative(candidates[0], parse);

  for (let index = 1; index < candidates.length; index += 1) {
    const currentScore = scoreAlternative(candidates[index], parse);
    const better =
      currentScore.recognised > bestScore.recognised ||
      (currentScore.recognised === bestScore.recognised &&
        currentScore.unknown < bestScore.unknown);

    if (better) {
      best = candidates[index];
      bestScore = currentScore;
    }
  }

  return best;
}

function scoreAlternative(text, parse) {
  try {
    const result = parse(text) || {};
    const items = Array.isArray(result.items) ? result.items : [];

    let recognised = 0;
    let unknown = 0;

    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      if (item.isUnknownName) unknown += 1;
      else if (String(item.englishName || "").trim()) recognised += 1;
    }

    return { recognised, unknown };
  } catch {
    return { recognised: 0, unknown: Number.POSITIVE_INFINITY };
  }
}
