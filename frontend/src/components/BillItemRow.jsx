import { useEffect, useState } from "react";
import { CheckIcon, CloseIcon } from "./Icons.jsx";
import { formatINR } from "../lib/format.js";

export default function BillItemRow({ item, onRename, onPriceChange }) {
  const [mode, setMode] = useState(null);
  const [nameDraft, setNameDraft] = useState(item.englishName);
  const [priceDraft, setPriceDraft] = useState(String(item.unitPrice));

  useEffect(() => {
    setNameDraft(item.englishName);
    setPriceDraft(String(item.unitPrice));
  }, [item.englishName, item.unitPrice]);

  function openNameEditor() {
    setNameDraft(item.englishName);
    setMode("name");
  }

  function openPriceEditor() {
    setPriceDraft(String(item.unitPrice));
    setMode("price");
  }

  function saveName(event) {
    event.preventDefault();
    const nextName = nameDraft.trim();
    if (!nextName) return;
    onRename(item, nextName);
    setMode(null);
  }

  function savePrice(event) {
    event.preventDefault();
    const nextPrice = Number(priceDraft);
    if (!Number.isFinite(nextPrice) || nextPrice < 0) return;
    onPriceChange(item, nextPrice);
    setMode(null);
  }

  return (
    <li className="bill-row">
      <div className="bill-row-main">
        <div className="bill-name-row">
          <strong className="bill-name">{item.englishName}</strong>

          {item.isUnknownName ? (
            <button
              type="button"
              className="unknown-chip"
              onClick={openNameEditor}
              aria-label={`Name the unknown item ${item.englishName}`}
            >
              ? Name
            </button>
          ) : null}

          {item.isAutoPrice ? (
            <button
              type="button"
              className="auto-badge"
              onClick={openPriceEditor}
              aria-label={`Edit auto price ${formatINR(item.unitPrice)} for ${item.englishName}`}
            >
              Auto {formatINR(item.unitPrice)} · edit
            </button>
          ) : null}
        </div>

        {item.spokenRaw ? (
          <span className="spoken-raw" title="What the shopkeeper said">
            “{item.spokenRaw}”
          </span>
        ) : null}

        {item.formula ? <span className="formula-pill">{item.formula}</span> : null}

        {mode === "name" ? (
          <form className="inline-editor" onSubmit={saveName}>
            <label>
              <span>English name</span>
              <input
                autoFocus
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                placeholder="e.g. Garam masala"
              />
            </label>
            <div className="inline-editor-actions">
              <button
                type="submit"
                className="mini-button mini-button-primary"
                aria-label="Save English name"
              >
                <CheckIcon size={15} />
                Save
              </button>
              <button
                type="button"
                className="mini-button"
                onClick={() => setMode(null)}
                aria-label="Cancel naming"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          </form>
        ) : null}

        {mode === "price" ? (
          <form className="inline-editor" onSubmit={savePrice}>
            <label>
              <span>New price for {item.englishName}</span>
              <input
                autoFocus
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={priceDraft}
                onChange={(event) => setPriceDraft(event.target.value)}
              />
            </label>
            <div className="inline-editor-actions">
              <button
                type="submit"
                className="mini-button mini-button-primary"
                aria-label="Save price"
              >
                <CheckIcon size={15} />
                Save
              </button>
              <button
                type="button"
                className="mini-button"
                onClick={() => setMode(null)}
                aria-label="Cancel price edit"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          </form>
        ) : null}
      </div>

      <div className="bill-price">
        <strong>{formatINR(item.totalPrice)}</strong>
        <span>
          {item.qty} {item.unit} × {formatINR(item.unitPrice)}
        </span>
      </div>
    </li>
  );
}
