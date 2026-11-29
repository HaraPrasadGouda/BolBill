# BolBill

Voice-first billing for a kirana counter. Bolo the items, check the bill, take
cash / paid QR / udhaar, close the day in **Aaj ka galla**, and share a
self-contained receipt that works without a server.

This is the Round 2 hackathon prototype: a React single-page app with a hash
router, a pure browser JavaScript parser, and a `localStorage` data layer. There
is **no backend, no database and no secret key anywhere** — `docker compose up`
is enough.

## Run it (zero keys)

Prerequisites: Docker Desktop (or Docker Engine + Compose v2).

```bash
docker compose up
```

Open **http://localhost:3000**.

After changing frontend files:

```bash
docker compose up --build
```

Stop with `docker compose down`.

- No `.env` file is required or committed.
- No API keys, payment keys, LLM keys, cloud accounts or network calls are needed.
- The container builds the production bundle and serves it with nginx. There is
  no dev server in the image.
- `.env.example` is only a placeholder for the optional receipt URL below.

Local development (optional):

```bash
cd frontend
npm ci
npm run dev
```

Vite 8 needs Node `^20.19.0` or `>=22.12.0`; the Docker image pins
`node:22-alpine`.

## Screens

| Route       | Screen                                                                 |
| ----------- | ---------------------------------------------------------------------- |
| `#/`        | Counter: mic/transcript, parsed bill rows, Auto price edit, park tabs, checkout |
| `#/receipt` | Mobile customer receipt with UPI, Copy UPI ID and WhatsApp sharing      |
| `#/galla`   | Aaj ka galla: paid vs udhaar, closed bills, udhaar khata, settlement     |

Hash routing keeps every route working on any static host without rewrite rules.

### Counter

- Tap **Speak** once to start, again to stop. The mic stays on through pauses.
- Wispr Flow dictation and typing land in the same transcript box.
- Commas are optional; the parser splits items the way a shopkeeper speaks.
- Grey text under each English item is the original spoken phrase, visible only
  to the shopkeeper.
- Amber `Auto` badges open an inline price editor and remember the new rate.
- `?` on an unknown word saves an English name to a local custom dictionary.
- Park tabs (`Customer #1`, `+ New`) each keep their own bill.

### Checkout

- **Pay now (QR)** opens a locally generated QR. The link carries the whole bill,
  so the receipt page needs no server. Tap **Received** after the customer pays.
- **Cash received** saves a `CASH` closed bill and speaks a confirmation.
- Top-6 **Regulars (udhaar, one tap)** save an `UDHAAR` bill, increase the
  customer's balance and offer a `wa.me` bill share.

### Galla

1. **Aaj ka galla** — total billed, `Paid` (cash + QR), `Udhaar`, and the list of
   closed bills with receipt links.
2. **Udhaar khata** — every regular's balance, a WhatsApp reminder per regular,
   and credit settlement (full, half or a custom amount).
3. **Add regular** — name, colony/flat tag, optional phone and opening balance.

### Settings demo tools

- **Load demo order** puts the five-item sample order into the current bill.
- **Reset demo data** clears all local state and reseeds price memory, regulars
  and settings (two-step confirmation).

## Voice accuracy and limits

The parser is deterministic, pure JavaScript and runs in the browser. It does
not call any service. It handles:

- Roman Hinglish and Devanagari: `aata/आटा`, `doodh/दूध`, `केजी`, `₹`, `रुपये`
- Hindi/English number words, Devanagari digits, fractions and decimals
- Weight totals vs per-piece pricing (`do dus rupe ka paste`)
- Missing commas, fillers, mixed scripts and two items in one breath
- Corrections: `kam kar do`, `hata do`, `badha do`, `doodh 33 ka`
- Brand names and multiword items; unknown names are marked for one-tap naming

Test status:

```bash
cd frontend
npm test
```

- Parser golden accuracy: **100% (57/57 cases)**
- Adversarial dictation edge cases: **35 cases**
- Seeded fuzz corpus: **490 generated utterances** (single, two-item,
  three-item and correction flows)
- Total: **98 tests passing**
- Dictionary: **214 entries including 63 common brand entries**, each with
  Roman and Devanagari variants

### Honest limits

- **Chrome Web Speech needs internet.** It sends audio to Google's speech
  service. If it returns a `network` error, the app shows a clear message and a
  **Dictate with Wispr Flow** button that focuses the transcript box.
- **Wispr Flow dictation and typing work offline** and are the reliable demo
  path. No mic permission is required for them.
- **QR payment is manual.** There is no payment gateway key and no automatic
  detection. The shopkeeper taps **Received**.
- **LLM parsing is not configured** (`refineWithLLM()` returns `null`). Optional
  adapters show `Not configured`.
- Everything lives in one browser's `localStorage`. Clearing site data removes
  the shop's bills. A database sync is roadmap.

## Receipt links on a real phone

A phone cannot open `localhost` — that resolves to the phone itself. For a QR
scan to work, receipt links need a URL reachable on your Wi-Fi or the hosted
address. BolBill resolves the base URL in this order:

1. **Settings → Receipt page URL** (runtime, stored locally)
2. **`PUBLIC_BASE_URL`** build arg (baked into the bundle at build time)
3. The current browser origin

### Option A — build arg

```bash
PUBLIC_BASE_URL=http://192.168.1.20:3000 docker compose up --build
```

Changing a build arg requires a rebuild. The default is empty, so the app uses
the browser origin.

### Option B — Settings

Open **Settings → Receipt page URL** and enter the LAN or hosted URL. This
overrides the build arg immediately, with no rebuild. Leave it blank to keep the
fallback chain.

### Option C — static host (recommended for submission)

The repo includes deploy configs:

- **Netlify:** `netlify.toml` — base `frontend`, build `npm ci && npm run build`,
  publish `dist`
- **Vercel:** `vercel.json` — build `cd frontend && npm ci && npm run build`,
  output `frontend/dist`

Import the GitHub repo, accept the detected settings, and set one **non-secret**
environment variable in the host dashboard:

```text
PUBLIC_BASE_URL=https://your-deployed-url
```

Baking it into the build is better than setting it in one browser's Settings,
because every judge gets the correct QR base on first load. Hash routing means
no rewrite rules are needed.

For either option:

- Use the computer's LAN IP or a hosted URL, never `localhost` on the phone.
- Keep the phone and computer on the same Wi-Fi.
- Allow inbound TCP port `3000` in the firewall if the phone cannot connect.

The QR payload is a compact base64url JSON containing shop name, UPI ID, bill
number, date, total and short item arrays. A ten-item payload stays under 1.2 kB
and is covered by a test.

## Data contract

`frontend/src/data/contract.js` defines plain JSON shapes:

```js
// Bill item
{ id, englishName, spokenRaw, qty, unit, unitPrice, totalPrice,
  formula, isAutoPrice, isUnknownName }

// Parked bill
{ id, label, items, updatedAt }

// Regular customer
{ id, name, tag, phone, udhaarBalance }

// Closed bill (Aaj ka galla)
{ id, timestamp, items, total, mode, customerName, billNumber }
// mode: "CASH" | "QR_PAID" | "UDHAAR"

// Shop settings
{ shopName, shopUpiId, receiptBaseUrl }
```

First-run data in `frontend/src/data/seedData.js`:

- Price memory: Milk ₹31, Curd ₹30, Bread ₹40, Eggs ₹7, Salt ₹20.
- Six regulars with colony/flat tags, e.g. `Ramesh · Flat 304`.

## Persistence boundary

`frontend/src/data/storage.js` is the **only** file that reads or writes
`localStorage`. Pages call its API instead of touching browser storage directly:

- `getPriceMemory` / `savePriceMemory` / `rememberPrice`
- `getCustomers` / `saveCustomers` / `addCustomer` / `updateCustomer`
- `getParkedBills` / `saveParkedBills` / `removeParkedBill`
- `getClosedBills` / `addClosedBill` / `getClosedBillsForDay`
- `getSettlements` / `addSettlement`
- `getCustomDictionary` / `addCustomDictionaryEntry`
- `getSettings` / `saveSettings` / `resetDemoData`

Data is namespaced under `bolbill.v1.*` and seeded on first read. A future
database only needs new implementations inside this module.

## Project layout

```text
.
├── docker-compose.yml       # one service, port 3000:80, optional build arg
├── .env.example             # optional placeholder, never required
├── frontend/
│   ├── Dockerfile           # Node build -> nginx:alpine runtime
│   ├── nginx.conf           # static serving + hash-route fallback
│   ├── package.json         # includes qrcode.react, bundled locally
│   ├── package-lock.json    # committed for `npm ci`
│   └── src/
│       ├── components/      # counter, QR, receipt, ledger, settings, rows
│       ├── data/            # contract, seed data, localStorage boundary
│       ├── lib/             # format, receipt URL/payload, links, clipboard
│       ├── parser/          # pure parser + golden, edge and fuzz tests
│       └── App.jsx          # HashRouter
└── README.md
```

## Roadmap

- Backend/database behind `storage.js` for multi-device shops
- Payment gateway auto-confirm instead of manual **Received**
- Optional LLM adapter for very messy Hinglish (still zero-key by default)
- More languages and a larger curated item dictionary
- Print-friendly receipt and exported day book

## Zero-secret checklist

- No `.env` is committed or required.
- No API keys, payment keys or LLM keys are used.
- `docker compose up` builds and serves the real app at port `3000`.
- All state is local to the browser via `localStorage`.
- `npm run build` and `npm test` pass from a clean clone.
