import { formatINR } from "../lib/format.js";

export function PriceMemoryCard({ priceMemory }) {
  const entries = Object.entries(priceMemory);

  return (
    <section className="counter-card price-memory-card">
      <div className="card-head">
        <div>
          <span className="section-kicker">Price memory</span>
          <h3>Remembered rates</h3>
        </div>
        <span className="badge badge-saffron">{entries.length} rates</span>
      </div>

      {entries.length === 0 ? (
        <p className="panel-note">No rates yet. Say a price to add one.</p>
      ) : (
        <ul className="rate-list">
          {entries.map(([name, price]) => (
            <li key={name}>
              <span>{name}</span>
              <span className="rate-rule" />
              <strong>{formatINR(price)}</strong>
            </li>
          ))}
        </ul>
      )}

      <p className="panel-note">
        Auto badges use these rates. Edit an Auto badge to remember a new price.
      </p>
    </section>
  );
}

export function EngineStatusCard({ warnings, lastSummary }) {
  return (
    <section className="counter-card status-card">
      <div className="card-head">
        <div>
          <span className="section-kicker">Engine</span>
          <h3>Zero-key mode</h3>
        </div>
        <span className="engine-pill">rule_parser</span>
      </div>

      <div className="status-list">
        <div className="status-line">
          <span className="status-dot status-dot-green" />
          <span>Rule parser</span>
          <strong>Active</strong>
        </div>
        <div className="status-line">
          <span className="status-dot status-dot-muted" />
          <span>LLM parsing</span>
          <strong>Not configured</strong>
        </div>
        <div className="status-line">
          <span className="status-dot status-dot-muted" />
          <span>Payment gateway</span>
          <strong>Not configured</strong>
        </div>
      </div>

      {lastSummary ? <p className="last-summary">{lastSummary}</p> : null}

      {warnings.length > 0 ? (
        <div className="warning-box" role="status">
          {warnings.slice(0, 3).map((warning, index) => (
            <p key={`${warning}-${index}`}>{warning}</p>
          ))}
        </div>
      ) : null}

      <p className="panel-note">
        No keys, no cloud. Bills and rates stay in this browser.
      </p>
    </section>
  );
}
