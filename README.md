<div align="center">

# BolBill

### Voice-first billing for the kirana counter

**Bolo, bill ho jayega.** Speak an order in Hinglish, get a clean English bill,
close it with cash / QR / udhaar, and share a receipt that needs no server.

![zero keys](https://img.shields.io/badge/keys-zero-brightgreen)
![backend](https://img.shields.io/badge/backend-none-blue)
![docker](https://img.shields.io/badge/docker%20compose-ready-2496ED?logo=docker&logoColor=white)
![tests](https://img.shields.io/badge/tests-98%20passing-brightgreen)
![parser](https://img.shields.io/badge/parser-100%25%20golden-success)

**Repo:** [HaraPrasadGouda/BolBill](https://github.com/HaraPrasadGouda/BolBill) · **Status:** Stop 1–5 complete

</div>

---

## ⚡ TL;DR

```bash
docker compose up
```

Open **http://localhost:3000**. No `.env`, no API keys, no database, no cloud
account. The container builds the React app and serves it with nginx.

> **For judges on a phone:** `localhost` will not work. Deploy the static build
> and set `PUBLIC_BASE_URL` to the hosted URL, or enter it in Settings.

---

## ✨ What it does

| | Feature | What the shopkeeper gets |
|---|---|---|
| 🎙️ | **Voice first** | Tap Speak once, talk through pauses, tap Stop. Chrome Speech, Wispr Flow dictation and typing all land in one box. |
| 🧠 | **Human-like parser** | Roman + Devanagari Hinglish, missing commas, loose weights, brands, `₹`, `रुपये`, filler words and corrections in one breath. |
| 🏷️ | **Clean English rows** | Bold English name, grey original spoken text, formula pill, amber `Auto` price badge and `?` one-tap naming. |
| 🧾 | **Self-contained QR** | The link carries shop, bill number, date, items and total. No server, no lookup. |
| 💳 | **Three ways to close** | Cash with spoken confirmation, QR with manual **Received**, one-tap udhaar for regulars. |
| 📱 | **Customer receipt** | Mobile page with UPI deep link, Copy UPI ID fallback and WhatsApp share. |
| 📊 | **Aaj ka galla** | Paid vs Udhaar totals, closed bills, udhaar khata, reminders and settlement. |

---

## 🧭 Screens

| Route | Screen |
|---|---|
| `#/` | Counter — voice, bill rows, park tabs, checkout |
| `#/receipt` | Customer receipt — UPI, WhatsApp, itemised bill |
| `#/galla` | Aaj ka galla — totals, bills, khata, settlement |

Hash routing means every route works on any static host with **no rewrite rules**.

---

## 🎙️ Say it like a shopkeeper

The parser is built for the way a counter actually sounds.

| Spoken / typed | What BolBill prints |
|---|---|
| `1 केजी आटा 120 का एक फ्रेंड ऑयल 180 तो परले-म बिस्किट ₹10 का` | Wheat flour ₹120 · Freedom oil ₹180 · Parle-M biscuit ₹10 |
| `200 gram jeera 40 ka, 20 rupaye ka cloves, 500 gm ka besan 60 ka` | Cumin seeds 200 g ₹40 · Cloves ₹20 · Gram flour 500 g ₹60 |
| `ek doodh ek bread 40 ka` | Milk (auto ₹31) · Bread ₹40 |
| `doodh 33 ka` | Updates Milk price to ₹33 and remembers it |
| `ek paste kam kar do` | Reduces Toothpaste quantity |
| `ek foo bar 20 ka` → tap `?` | Names an unknown item once; recognised forever after |

No punctuation. No "please parse this". Just the order.

---

## 🧠 How it thinks

```mermaid
flowchart LR
    A[Mic / Wispr Flow / typing] --> B[Normalize + segment]
    B --> C[Pure JS parser]
    C --> D[Bill rows + price memory]
    D --> E{Checkout}
    E --> F[Cash / QR / Udhaar]
    F --> G[Receipt + Aaj ka galla]
    D -. one-tap ? naming .-> H[Local custom dictionary]
    H --> C
```

- `hinglishParser.js` is **pure**: text and state in, JSON out. No React, no browser APIs.
- `storage.js` is the **only** `localStorage` boundary — a future database drops in here.
- Everything else is React + hash router + static nginx.

---

## 🚀 Run locally

Prerequisite: Docker Desktop (or Docker Engine + Compose v2).

```bash
docker compose up
```

After frontend changes:

```bash
docker compose up --build
```

Stop with `docker compose down`.

Prefer hot reload?

```bash
cd frontend
npm ci
npm run dev
```

Vite 8 needs Node `^20.19.0` or `>=22.12.0`; the image pins `node:22-alpine`.

---

## 🌐 Deploy for a real phone

The repo ships deploy configs:

- `netlify.toml` — base `frontend`, build `npm ci && npm run build`, publish `dist`
- `vercel.json` — build `cd frontend && npm ci && npm run build`, output `frontend/dist`

Import the repo, accept the detected settings, then add one **non-secret** env var:

```text
PUBLIC_BASE_URL = https://your-deployed-url
```

Baking it into the build is better than setting it in one browser's Settings:
every judge gets the correct QR base on first load.

Receipt URL resolution order:

1. Settings → `receiptBaseUrl`
2. `PUBLIC_BASE_URL` build arg
3. Current browser origin

The QR payload is compact base64url JSON — shop name, UPI ID, bill number,
date, total and short item arrays. A 10-item payload stays under 1.2 kB.

---

## 🔬 Accuracy & verification

```bash
cd frontend
npm test
```

| Metric | Result |
|---|---|
| Golden parser cases | **100% (57/57)** |
| Adversarial dictation cases | **35** |
| Seeded fuzz utterances | **490** (single, two-item, three-item, corrections) |
| Total tests | **98 passing** |
| Dictionary | **214 entries**, including **63 brands** with Roman + Devanagari variants |
| Build | `npm run build` ✅ |
| Docker | `docker compose up --build` from a clean clone → HTTP 200 ✅ |

The fuzz suite is seeded, so every failure is reproducible.

---

## 🧩 Repo map

```text
.
├── docker-compose.yml       # port 3000:80, optional PUBLIC_BASE_URL
├── netlify.toml             # static hosting
├── vercel.json              # static hosting
├── frontend/
│   ├── Dockerfile           # Node build → nginx:alpine
│   ├── nginx.conf           # hash-route safe static serving
│   └── src/
│       ├── components/      # counter, QR, receipt, ledger, settings
│       ├── data/            # contract, seed data, localStorage boundary
│       ├── lib/             # format, receipt payload, links, clipboard
│       ├── parser/          # pure parser + golden, edge, fuzz tests
│       └── App.jsx          # HashRouter
└── README.md
```

---

## 🎬 60-second demo script

1. Show `docker compose up` and the hosted URL — point out there is no `.env`.
2. Settings → **Load demo order** → 5 rows, ₹521, grey spoken text.
3. Dictate the loose-weight line above → 3 clean rows, ₹120.
4. Tap an amber `Auto` badge → edit price → total and price memory update.
5. Type an unknown word → tap `?` → name it once.
6. `Pay now (QR)` → scan with a phone → receipt, UPI, WhatsApp.
7. Back on laptop → **Received** → `#/galla` shows Paid vs Udhaar.
8. Finish with **Reset demo data** → fresh shop.

Say it out loud: *zero keys, no backend, parser 100% on golden cases, 98 tests.*

---

## ⚠️ Honest limits

- **QR payment is manual.** No gateway key, no auto-detection; the shopkeeper taps **Received**.
- **Chrome Web Speech needs internet.** Chrome Web Speech sends audio to Google's speech service.
- If it returns a `network` error, the app shows a **Dictate with Wispr Flow** button. Wispr Flow is a separate dictation app that types into the same box; typing always works with no internet.
- **LLM parsing is not configured.** `refineWithLLM()` returns `null`; the UI says "Not configured".
- **State is per browser.** `localStorage` means no cross-device sync yet.
- **One shop per browser.** Clearing site data resets the shop; Settings has **Reset demo data**.

---

## 🗺️ Roadmap

- Backend/database behind `storage.js`
- Payment gateway auto-confirm
- Optional LLM adapter for very messy Hinglish
- More languages and a larger local brand dictionary
- Print-friendly receipt and exported day book

---

## ✅ Zero-secret checklist

- No `.env` is committed or required
- No API keys, payment keys or LLM keys
- `docker compose up` serves the real app at port `3000`
- All state is local via `localStorage`
- Fresh clone builds, tests and serves successfully

---

## 📮 Submit

Before the deadline, submit:

- GitHub repo URL
- Hosted app URL
- Demo video link
- Pitch deck link

Then do the real-phone QR/UPI/WhatsApp check using the hosted URL.
