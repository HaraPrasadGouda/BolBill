import { HashRouter, Link, Navigate, NavLink, Route, Routes } from "react-router-dom";
import CounterPage from "./pages/CounterPage.jsx";
import LedgerScreen from "./components/LedgerScreen.jsx";
import CustomerReceiptPage from "./components/CustomerReceiptPage.jsx";
import { LedgerIcon, MicIcon } from "./components/Icons.jsx";

const NAV_ITEMS = [
  { to: "/", label: "Counter", icon: MicIcon, end: true },
  { to: "/galla", label: "Aaj ka galla", icon: LedgerIcon },
];

function AppShell({ children }) {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand" aria-label="BolBill counter">
          <span className="brand-mark">
            <MicIcon size={21} />
          </span>
          <span className="brand-copy">
            <strong>BolBill</strong>
            <span>bolo, bill ho jayega</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Main">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <span className="local-pill">
          <span className="local-dot" />
          Local-first
        </span>
      </header>

      <main className="main">{children}</main>

      <footer className="footer">
        <span>BolBill · Scaler × Wispr Flow prototype</span>
        <span>Your bills stay in this browser. No keys, no cloud.</span>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route
          path="/"
          element={
            <AppShell>
              <CounterPage />
            </AppShell>
          }
        />
        <Route
          path="/galla"
          element={
            <AppShell>
              <LedgerScreen />
            </AppShell>
          }
        />
        {/* Customer receipt is deliberately outside the shopkeeper shell. */}
        <Route path="/receipt" element={<CustomerReceiptPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
