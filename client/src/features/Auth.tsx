import { useState, type FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  emailSchema,
  masterSchema,
  type Identity,
} from "../../../packages/shared/src/index.js";
import { api, ApiError } from "../lib/api.js";
import { authSecret, salt, vaultKey, makeVerifier } from "../lib/crypto.js";
import { useVault } from "../app/VaultContext.js";
export function Auth({ locked = false }: { locked?: boolean }) {
  const register = useLocation().pathname === "/register" && !locked;
  const vault = useVault();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const expected = vault.generation.current;
    try {
      masterSchema.parse(password);
      if (locked) {
        await vault.unlock(password);
        return;
      }
      const normalized = emailSchema.parse(email);
      let identity: Identity;
      let key: CryptoKey;
      if (register) {
        if (password !== confirm) throw new Error("Passwords must match.");
        if (!accepted) throw new Error("Accept the recovery notice.");
        const authSalt = salt(),
          vaultSalt = salt();
        key = await vaultKey(password, vaultSalt);
        identity = await api<Identity>("/auth/register", {
          method: "POST",
          body: {
            email: normalized,
            authSecret: await authSecret(password, authSalt),
            authSalt,
            vaultSalt,
            protocolVersion: 1,
            kdfIterations: 600000,
            verifier: await makeVerifier(key),
          },
        });
      } else {
        const params = await api<{
          authSalt: string;
          vaultSalt: string;
          protocolVersion: number;
          kdfIterations: number;
        }>("/auth/params", { method: "POST", body: { email: normalized } });
        if (params.protocolVersion !== 1 || params.kdfIterations !== 600000)
          throw new Error("Unsupported vault protocol.");
        identity = await api<Identity>("/auth/login", {
          method: "POST",
          body: {
            email: normalized,
            authSecret: await authSecret(password, params.authSalt),
          },
        });
        key = await vaultKey(password, params.vaultSalt);
      }
      await vault.open(identity, key, expected);
      if (vault.generation.current === expected) navigate("/vault");
    } catch (err) {
      if (vault.generation.current === expected)
        setError(
          err instanceof ApiError
            ? err.message
            : locked
              ? "Unable to unlock. Check your password and connection."
              : err instanceof Error && err.name !== "ZodError"
                ? err.message
                : "Use a valid email and a 12–128 character master password.",
        );
    } finally {
      setPassword("");
      setConfirm("");
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Link className="brand" to="/login">
          <span className="brand-mark">S</span> SecureVault
          <span className="brand-dot">.</span>
        </Link>
        <div>
          <span className="eyebrow">A SPACE THAT’S ONLY YOURS</span>
          <h1>
            Your digital life.
            <br />
            Under your key.
          </h1>
          <p>
            A focused home for passwords and private notes, encrypted in your
            browser before they leave your device.
          </p>
          <div className="security-note">
            <span aria-hidden="true">◇</span>
            <div>
              <strong>Your master password stays with you.</strong>
              <p>One key for your vault. No recovery back door.</p>
            </div>
          </div>
        </div>
        <small>Personal vault · Browser encryption · MERN</small>
      </section>
      <section className="auth-form">
        <div className="auth-box">
          <span className="eyebrow">
            {locked ? "WELCOME BACK" : "YOUR PRIVATE WORKSPACE"}
          </span>
          <h2>
            {locked
              ? "Unlock your vault"
              : register
                ? "Create your vault"
                : "Welcome back"}
          </h2>
          <p className="muted">
            {locked
              ? vault.identity?.user.email
              : register
                ? "A little peace of mind starts here."
                : "Sign in to access your passwords and notes."}
          </p>
          {vault.notice && (
            <p role="status" className="notice">
              {vault.notice}
            </p>
          )}
          {vault.notice.includes("could not be confirmed") && (
            <button onClick={() => void vault.logout()}>
              Retry server sign-out
            </button>
          )}
          <form onSubmit={(e) => void submit(e)}>
            {!locked && (
              <label>
                Email address
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  maxLength={254}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
            )}
            <label>
              Master password
              <input
                type="password"
                autoComplete={register ? "new-password" : "current-password"}
                value={password}
                minLength={12}
                maxLength={128}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {register && (
              <>
                <label>
                  Confirm master password
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    minLength={12}
                    maxLength={128}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    required
                  />
                  I understand that a lost master password cannot be recovered.
                </label>
              </>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button className="primary full" disabled={busy}>
              {busy
                ? "Deriving keys, please wait…"
                : locked
                  ? "Unlock vault"
                  : register
                    ? "Create vault"
                    : "Sign in"}{" "}
              <span aria-hidden="true">→</span>
            </button>
          </form>
          {locked ? (
            <button className="text-button" onClick={() => void vault.logout()}>
              Sign out of this account
            </button>
          ) : (
            <p className="auth-switch">
              {register ? "Already have a vault?" : "New to SecureVault?"}{" "}
              <Link to={register ? "/login" : "/register"}>
                {register ? "Sign in" : "Create an account"}
              </Link>
            </p>
          )}
          <p className="fine-print">
            Educational demonstration. Use synthetic credentials while
            evaluating. Locking discards unsaved changes.
          </p>
        </div>
      </section>
    </div>
  );
}
