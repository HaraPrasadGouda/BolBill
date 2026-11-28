# BolBill

Voice-first billing for a kirana counter. Bolo the items, check the bill, take
cash / paid QR / udhaar, and close the day in **Aaj ka galla**.

This repository is the Round 2 prototype scaffold: a React single-page app with
a hash router, a browser-only data layer, and a static nginx container. There is
**no backend and no secret key anywhere** — `docker compose up` is enough.

## Run it (zero keys)

Prerequisites: Docker Desktop (or Docker Engine + Compose v2).

```bash
docker compose up
```

The first run builds the image automatically. Use
`docker compose up --build` after changing frontend files.

Open **http://localhost:3000**.

- No `.env` file is required.
- No API keys, tokens, database, or cloud account are required.
- The container serves the production build with nginx; there is no dev server
  in the image.
- Stop it with `docker compose down`.

`.env.example` is only a placeholder for the optional receipt URL described
below. Copying it is never necessary for the app to start.

## What is in this step

| Route          | Screen                                                |
| -------------- | ----------------------------------------------------- |
| `#/`           | Counter shell with the **BolBill counter** placeholder |
| `#/receipt`    | Receipt preview + receipt URL resolution              |
| `#/galla`      | Aaj ka galla day book (empty until bills are closed)  |

The counter already shows the seeded price memory and Top-6 regulars from
`localStorage`. Voice capture, the parser, bill editing, QR generation and the
Settings screen are intentionally left for the next steps.

Hash routing is used so every route works on any static host without rewrite
rules. Deep links look like `http://localhost:3000/#/receipt?bill=...`.

## Receipt links on a real phone

A phone cannot open `localhost` — that resolves to the phone itself. For a QR
scan to work, receipt links need a URL reachable on your Wi-Fi, such as
`http://192.168.1.20:3000`. BolBill resolves the receipt base URL in this order:

1. **Settings → `receiptBaseUrl`** (runtime, stored in `localStorage`)
2. **`PUBLIC_BASE_URL`** build arg (baked into the bundle at build time)
3. The current browser origin

### Option A — build arg

```bash
# optional, not a secret
PUBLIC_BASE_URL=http://192.168.1.20:3000 docker compose up --build
```

or copy `.env.example` to `.env` and change the value, then rebuild:

```bash
docker compose up --build
```

`PUBLIC_BASE_URL` is compiled into the static bundle, so changing it requires a
rebuild. The default is empty, which makes the app use the browser origin.

### Option B — Settings receipt URL

Shop settings are stored as:

```js
{ shopName, shopUpiId, receiptBaseUrl }
```

Setting `receiptBaseUrl` overrides the build arg at runtime, with no rebuild.
The Settings screen is a later UI step; until then the field can be set through
the storage API (`saveSettings`) or left empty. The receipt page shows the
resolved base and an example bill link so the value can be checked immediately.

For either option:

- Use your computer's LAN IP, not `localhost`.
- Keep the phone and computer on the same Wi-Fi.
- Allow inbound TCP port `3000` in the computer's firewall if the phone cannot
  connect.

## Data contract

`frontend/src/data/contract.js` defines the plain-JSON shapes:

```js
// Bill item
{ id, englishName, spokenRaw, qty, unit, unitPrice, totalPrice,
  formula, isAutoPrice, isUnknownName }

// Parked bill
{ id, label, items, updatedAt }

// Regular customer
{ id, name, tag, phone, udhaarBalance }

// Closed bill (Aaj ka galla)
{ id, timestamp, items, total, mode, customerName }
// mode: "CASH" | "QR_PAID" | "UDHAAR"

// Shop settings
{ shopName, shopUpiId, receiptBaseUrl }
```

First-run data lives in `frontend/src/data/seedData.js`:

- Price memory: Milk ₹31, Curd ₹30, Bread ₹40, Eggs ₹7, Salt ₹20.
- Six regulars with colony/flat tags, e.g. `Ramesh · Flat 304` and
  `Verma · Gali 2`.

## Persistence boundary

`frontend/src/data/storage.js` is the **only** file that reads or writes
`localStorage`. Pages call its API instead of touching browser storage directly:

- `getPriceMemory` / `savePriceMemory` / `getPrice` / `rememberPrice`
- `getCustomers` / `saveCustomers` / `addCustomer` / `updateCustomer`
- `getParkedBills` / `saveParkedBills` / `upsertParkedBill` / `removeParkedBill`
- `getClosedBills` / `saveClosedBills` / `addClosedBill` /
  `getClosedBillsForDay`
- `getSettings` / `saveSettings`

This is deliberate: at the finale, these functions can be reimplemented against
a database without changing the counter, parser, or receipt screens. Data is
namespaced under `bolbill.v1.*` and seeded on first read.

## Project layout

```text
.
├── docker-compose.yml       # one service, port 3000:80, optional build arg
├── .env.example             # optional placeholder, never required
├── frontend/
│   ├── Dockerfile           # Node build stage -> nginx:alpine runtime
│   ├── nginx.conf           # static serving + hash-route fallback
│   ├── package.json
│   ├── package-lock.json    # committed for `npm ci`
│   └── src/
│       ├── data/            # contract, seed data, localStorage boundary
│       ├── pages/           # counter, receipt, galla
│       ├── lib/             # formatting + receipt URL resolution
│       └── App.jsx          # HashRouter
└── README.md
```

## Local development (optional)

```bash
cd frontend
npm ci
npm run dev
```

Then open the Vite URL. Node `^20.19.0` or `>=22.12.0` is required by Vite 8.
The Docker image pins `node:22-alpine`, so container builds are reproducible
from `package-lock.json`.

Production build check:

```bash
cd frontend
npm run build
npm run preview
```

## Optional features and roadmap

These are deliberately **not** required for the prototype to run, and none of
them need a key to demo the core flow:

- **LLM parsing (optional).** The planned default parser is deterministic and
  runs in the browser. An LLM fallback for messy Hinglish could be added later,
  but the app must keep working with no key when it is absent.
- **Payment gateway auto-confirm (optional).** QR payments are manually marked
  `QR_PAID` for now. A gateway webhook / auto-confirm is roadmap, not a
  dependency.
- **Settings screen.** Edit shop name, UPI ID and receipt base URL.
- **Receipt QR + print view.** Generate a QR for the resolved receipt URL and a
  print-friendly itemised bill.
- **Parked bills UI.** The contract and storage helpers are ready; the counter
  UI is next.
- **Udhaar ledger.** Customer balances are seeded and typed, but settlement and
  history screens are roadmap.
- **Backend / multi-device sync.** Today everything is local to one browser.
  `storage.js` is the seam for that migration.

## Zero-secret checklist

- No `.env` is committed or required.
- No API keys, payment keys, or LLM keys are used.
- `docker compose up` builds and serves the real app at port `3000`.
- All state is local to the browser via `localStorage`.
