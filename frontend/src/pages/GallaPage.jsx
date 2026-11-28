import { Link } from "react-router-dom";
import { ArrowIcon, LedgerIcon, ReceiptIcon } from "../components/Icons.jsx";
import { BILL_MODES } from "../data/contract.js";
import { getClosedBillsForDay } from "../data/storage.js";
import { formatINR } from "../lib/format.js";

const MODE_COPY = {
  [BILL_MODES.CASH]: { label: "Cash", className: "mode-cash" },
  [BILL_MODES.QR_PAID]: { label: "QR paid", className: "mode-qr_paid" },
  [BILL_MODES.UDHAAR]: { label: "Udhaar", className: "mode-udhaar" },
};

export default function GallaPage() {
  const bills = getClosedBillsForDay();
  const total = bills.reduce((sum, bill) => sum + bill.total, 0);
  const byMode = Object.values(BILL_MODES).reduce((totals, mode) => {
    totals[mode] = bills
      .filter((bill) => bill.mode === mode)
      .reduce((sum, bill) => sum + bill.total, 0);
    return totals;
  }, {});

  return (
    <>
      <section className="page-head page-head-row">
        <div>
          <span className="eyebrow">
            <span className="live-dot" />
            Day book
          </span>
          <h1>Aaj ka galla</h1>
          <p>
            One clean total for today, split by how the money came in. Close
            bills at the counter and this page fills itself.
          </p>
        </div>
        <Link className="button button-primary" to="/">
          <ReceiptIcon size={18} />
          Back to counter
        </Link>
      </section>

      <div className="stat-grid">
        <section className="stat-card stat-dark">
          <span>Total collection</span>
          <strong>{formatINR(total)}</strong>
          <span>{bills.length} bill{bills.length === 1 ? "" : "s"} today</span>
        </section>

        {Object.values(BILL_MODES).map((mode) => (
          <section className="stat-card" key={mode}>
            <span>{MODE_COPY[mode].label}</span>
            <strong>{formatINR(byMode[mode] || 0)}</strong>
            <span className={`mode-line ${MODE_COPY[mode].className}`}>
              {bills.filter((bill) => bill.mode === mode).length} bill
              {bills.filter((bill) => bill.mode === mode).length === 1 ? "" : "s"}
            </span>
          </section>
        ))}
      </div>

      <section className="panel ledger-panel">
        <div className="panel-head">
          <div>
            <span className="panel-icon tone-ink">
              <LedgerIcon size={20} />
            </span>
            <h3>Today&apos;s closed bills</h3>
          </div>
          <span className="badge badge-neutral">
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>

        {bills.length === 0 ? (
          <div className="empty-state">
            <span className="empty-orb">
              <LedgerIcon size={30} />
            </span>
            <strong>No bills closed yet</strong>
            <p>
              The galla is empty because the counter is still a placeholder.
              Once voice billing lands, every cash, QR and udhaar bill will show
              up here.
            </p>
            <Link className="text-link" to="/">
              Go to counter <ArrowIcon size={15} />
            </Link>
          </div>
        ) : (
          <ul className="bill-list">
            {bills.map((bill) => (
              <li key={bill.id}>
                <span className="bill-id">{bill.id.slice(-6).toUpperCase()}</span>
                <span className="bill-copy">
                  <strong>{bill.customerName || "Walk-in"}</strong>
                  <span>
                    {new Date(bill.timestamp).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    · {MODE_COPY[bill.mode].label}
                  </span>
                </span>
                <strong>{formatINR(bill.total)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
