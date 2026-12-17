import { useEffect } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { useVault } from "./VaultContext.js";
import { Auth } from "../features/Auth.js";
import { EntryForm } from "../features/EntryForm.js";
import { EntryList, EntryDetail } from "../features/Entries.js";
import { Generator } from "../features/Generator.js";
export function App() {
  const vault = useVault();
  const location = useLocation();
  useEffect(() => {
    const main = document.querySelector<HTMLElement>("main");
    main?.focus();
  }, [location.pathname]);
  if (vault.booting)
    return (
      <div className="boot" role="status">
        Opening SecureVault…
      </div>
    );
  if (!vault.identity)
    return (
      <Routes>
        <Route path="/login" element={<Auth key="login" />} />
        <Route path="/register" element={<Auth key="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  if (!vault.unlocked) return <Auth locked key={`locked-${vault.epoch}`} />;
  return (
    <div className="app-shell" key={vault.epoch}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link to="/vault" className="brand">
          <span className="brand-mark" aria-hidden="true">
            [sv]
          </span>
          securevault
          <span className="terminal-cursor" aria-hidden="true">
            _
          </span>
        </Link>
        <div className="workspace-label">~/vault</div>
        <nav aria-label="Main navigation">
          <NavLink to="/vault" end aria-label="All entries">
            <span aria-hidden="true">[01]</span> All entries{" "}
            <small>{vault.entries.length}</small>
          </NavLink>
          <NavLink to="/generator">
            <span aria-hidden="true">[02]</span> Password generator
          </NavLink>
        </nav>
        <div className="sidebar-bottom">
          <p className="lock-note">Auto-lock: 5 min</p>
          <div className="account">
            <small>{vault.identity.user.email}</small>
          </div>
          <div className="sidebar-actions">
            <button onClick={vault.lock}>Lock vault</button>
            <button onClick={() => void vault.logout()}>Sign out</button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span>
            <span aria-hidden="true">$</span>{" "}
            <strong>
              {location.pathname === "/generator" ? "Generator" : "My vault"}
            </strong>
          </span>
          <span className="unlocked-status">
            <span aria-hidden="true">[OK]</span> Vault unlocked
          </span>
        </header>
        <main id="main" tabIndex={-1}>
          <Routes>
            <Route path="/vault" element={<EntryList />} />
            <Route
              path="/vault/new"
              element={<Navigate to="/vault" replace />}
            />
            <Route
              path="/vault/:id"
              element={<EntryDetail key={location.pathname} />}
            />
            <Route
              path="/vault/:id/edit"
              element={<EntryForm key={location.pathname} />}
            />
            <Route path="/generator" element={<Generator />} />
            <Route path="*" element={<Navigate to="/vault" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
