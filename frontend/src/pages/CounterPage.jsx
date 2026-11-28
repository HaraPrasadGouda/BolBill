import { Link } from "react-router-dom";
import { ArrowIcon, LedgerIcon, MicIcon, ReceiptIcon } from "../components/Icons.jsx";
import { BILL_MODES } from "../data/contract.js";
import {
  getClosedBillsForDay,
  getCustomers,
  getPriceMemory,
  getSettings,
} from "../data/storage.js";
import { formatINR, initials } from "../lib/format.js";

const MODE_LABELS = {
  [BILL_MODES.CASH]: "Cash",
  [BILL_MODES.QR_PAID]: "QR paid",
  [BILL_MODES.UDHAAR]: "Udhaar",
};

export default function CounterPage() {
  const prices = getPriceMemory();
  const customers = getCustomers();
  const settings = getSettings();
  const todayBills = getClosedBillsForDay();
  const todayTotal = todayBills.reduce((sum, bill) => sum + bill.total, 0);
  const udhaarToday = todayBills
    .filter((bill) => bill.mode === BILL_MODES.UDHAAR)
    .reduce((sum, bill) => sum + bill.total, 0);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="live-dot" />
            {settings.shopName} · voice-first billing
          </span>

          <h1>
            BolBill <span>counter</span>
          </h1>

          <p className="hero-lede">
            Bolo <em>“do doodh, ek bread”</em> and let the bill write itself.
            This is the counter shell — the browser parser and microphone land
            in the next step.
          </p>

          <div className="hero-actions">
            <span className="button button-disabled" aria-disabled="true">
              <MicIcon size={19} />
              Voice billing
              <span className="soon-tag">next step</span>
            </span>
            <Link className="button button-ghost" to="/galla">
              <LedgerIcon size={18} />
              Open galla
            </Link>
          </div>

          <div className="hero-meta">
            <span>
              <strong>{Object.keys(prices).length}</strong> remembered rates
            </span>
            <span className="meta-divider" />
            <span>
              <strong>{customers.length}</strong> regulars
            </span>
            <span className="meta-divider" />
            <span>Runs with zero keys</span>
          </div>
        </div>

        <div className="voice-stage" aria-hidden="true">
          <span className="orbit orbit-one" />
          <span className="orbit orbit-two" />
          <span className="orbit orbit-three" />
          <div className="voice-orb">
            <MicIcon size={46} />
          </div>
          <span className="voice-caption">Mic slot ready</span>
          <span className="voice-subcaption">parser wires up next</span>
          <span className="floating-chip chip-one">₹ auto-price</span>
          <span className="floating-chip chip-two">हिंदी + English</span>
        </div>
      </section>

      <section className="section-head">
        <div>
          <span className="section-kicker">Counter desk</span>
          <h2>Everything the parser will need</h2>
        </div>
        <p>
          Seeded locally on first visit. Add a bill and it will be waiting here
          after a refresh.
        </p>
      </section>

      <div className="desk-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <span className="panel-icon tone-saffron">
                <ReceiptIcon size={20} />
              </span>
              <h3>Price memory</h3>
            </div>
            <span className="badge badge-saffron">auto-price</span>
          </div>

          <ul className="price-list">
            {Object.entries(prices).map(([name, price]) => (
              <li key={name}>
                <span>{name}</span>
                <span className="price-rule" />
                <strong>{formatINR(price)}</strong>
              </li>
            ))}
          </ul>

          <p className="panel-note">
            Say an item and BolBill fills the rate without asking again.
          </p>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <span className="panel-icon tone-green">
                <MicIcon size={20} />
              </span>
              <h3>Top 6 regulars</h3>
            </div>
            <span className="badge badge-green">tap to bill</span>
          </div>

          <ul className="customer-list">
            {customers.slice(0, 6).map((customer) => (
              <li key={customer.id}>
                <span className="avatar">{initials(customer.name)}</span>
                <span className="customer-copy">
                  <strong>{customer.name}</strong>
                  <span>{customer.tag}</span>
                </span>
                {customer.udhaarBalance > 0 ? (
                  <span className="udhaar">
                    <span>udhaar</span>
                    {formatINR(customer.udhaarBalance)}
                  </span>
                ) : (
                  <span className="clear-tag">clear</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="panel panel-galla">
          <div className="panel-head">
            <div>
              <span className="panel-icon tone-ink">
                <LedgerIcon size={20} />
              </span>
              <h3>Aaj ka galla</h3>
            </div>
            <Link className="text-link" to="/galla">
              View <ArrowIcon size={15} />
            </Link>
          </div>

          <div className="galla-total">
            <span>Today&apos;s collection</span>
            <strong>{formatINR(todayTotal)}</strong>
            <span className="galla-sub">
              {todayBills.length} bill{todayBills.length === 1 ? "" : "s"} ·{" "}
              {formatINR(udhaarToday)} on udhaar
            </span>
          </div>

          <div className="mode-row">
            {Object.values(BILL_MODES).map((mode) => (
              <span key={mode} className={`mode-chip mode-${mode.toLowerCase()}`}>
                {MODE_LABELS[mode]}
              </span>
            ))}
          </div>

          <p className="panel-note">
            Close a bill in cash, paid QR or udhaar — the day adds itself up.
          </p>
        </section>
      </div>
    </>
  );
}
