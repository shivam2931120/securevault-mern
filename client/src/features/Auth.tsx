import { z, ZodError } from "zod";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  emailSchema,
  masterSchema,
  type Identity,
} from "../../../packages/shared/src/index.js";
import { api, ApiError, invalidateApiRequests } from "../lib/api.js";
import { authSecret, salt, vaultKey, makeVerifier } from "../lib/crypto.js";
import { useVault } from "../app/VaultContext.js";
export function Auth({ locked = false }: { locked?: boolean }) {
  const register = useLocation().pathname === "/register" && !locked;
  const vault = useVault();
  const navigate = useNavigate();
  const passwordRef = useRef<HTMLInputElement>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    if (locked) passwordRef.current?.focus();
    return () => {
      active.current = false;
      invalidateApiRequests();
    };
  }, [locked]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    invalidateApiRequests();
    setBusy(true);
    setError("");
    setFieldErrors({});
    const expected = vault.generation.current;
    const isCurrent = () =>
      active.current && vault.generation.current === expected;
    try {
      if (locked) {
        masterSchema.parse(password);
        await vault.unlock(password, isCurrent);
        return;
      }
      const { email: normalized } = z
        .object({
          email: emailSchema,
          password: masterSchema,
          confirm: z.string(),
          accepted: z.boolean(),
        })
        .superRefine((value, ctx) => {
          if (register && value.password !== value.confirm)
            ctx.addIssue({
              code: "custom",
              path: ["confirm"],
              message: "Passwords must match.",
            });
          if (register && !value.accepted)
            ctx.addIssue({
              code: "custom",
              path: ["accepted"],
              message: "Accept the recovery notice.",
            });
        })
        .parse({ email, password, confirm, accepted });
      let identity: Identity;
      let key: CryptoKey;
      if (register) {
        const authSalt = salt(),
          vaultSalt = salt();
        key = await vaultKey(password, vaultSalt);
        const credential = await authSecret(password, authSalt);
        const verifier = await makeVerifier(key);
        if (!isCurrent()) return;
        identity = await api<Identity>("/auth/register", {
          method: "POST",
          body: {
            email: normalized,
            authSecret: credential,
            authSalt,
            vaultSalt,
            protocolVersion: 1,
            kdfIterations: 600000,
            verifier,
          },
        });
      } else {
        const params = await api<{
          authSalt: string;
          vaultSalt: string;
          protocolVersion: number;
          kdfIterations: number;
        }>("/auth/params", { method: "POST", body: { email: normalized } });
        if (!isCurrent()) return;
        if (params.protocolVersion !== 1 || params.kdfIterations !== 600000)
          throw new Error("Unsupported vault protocol.");
        const credential = await authSecret(password, params.authSalt);
        if (!isCurrent()) return;
        identity = await api<Identity>("/auth/login", {
          method: "POST",
          body: {
            email: normalized,
            authSecret: credential,
          },
        });
        if (!isCurrent()) return;
        key = await vaultKey(password, params.vaultSalt);
      }
      if (!isCurrent()) return;
      await vault.open(identity, key, expected, true, isCurrent);
      if (isCurrent()) navigate("/vault");
    } catch (err) {
      if (isCurrent()) {
        if (err instanceof ZodError)
          setFieldErrors(err.flatten().fieldErrors as Record<string, string[]>);
        else if (err instanceof ApiError && err.fields)
          setFieldErrors(err.fields);
        setError(
          err instanceof ApiError
            ? err.message
            : locked
              ? "Unable to unlock. Check your password and connection."
              : err instanceof Error && err.name !== "ZodError"
                ? err.message
                : "Use a valid email and a 12–128 character master password.",
        );
      }
    } finally {
      if (active.current) {
        setPassword("");
        setConfirm("");
        setBusy(false);
      }
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Link className="brand" to="/login">
          <span className="brand-mark" aria-hidden="true">
            [sv]
          </span>{" "}
          securevault
          <span className="terminal-cursor" aria-hidden="true">
            _
          </span>
        </Link>
      </section>
      <section className="auth-form">
        <div className="auth-box">
          <span className="eyebrow">
            {locked ? "[LOCKED]" : register ? "~/register" : "~/login"}
          </span>
          <h2>
            {locked
              ? "Unlock your vault"
              : register
                ? "Create your vault"
                : "Welcome back"}
          </h2>
          {locked && (
            <p className="muted account-email">{vault.identity?.user.email}</p>
          )}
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
                  aria-invalid={!!fieldErrors.email}
                  aria-describedby={
                    fieldErrors.email ? "auth-email-error" : undefined
                  }
                  autoComplete="email"
                  value={email}
                  maxLength={254}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
            )}
            {fieldErrors.email && (
              <small id="auth-email-error" className="error">
                {fieldErrors.email[0]}
              </small>
            )}
            <label>
              Master password
              <input
                type="password"
                ref={passwordRef}
                aria-invalid={!!fieldErrors.password}
                aria-describedby={
                  fieldErrors.password ? "auth-password-error" : undefined
                }
                autoComplete={register ? "new-password" : "current-password"}
                value={password}
                minLength={12}
                maxLength={128}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {fieldErrors.password && (
              <small id="auth-password-error" className="error">
                {fieldErrors.password[0]}
              </small>
            )}
            {register && (
              <>
                <label>
                  Confirm master password
                  <input
                    type="password"
                    aria-invalid={!!fieldErrors.confirm}
                    aria-describedby={
                      fieldErrors.confirm ? "auth-confirm-error" : undefined
                    }
                    autoComplete="new-password"
                    value={confirm}
                    minLength={12}
                    maxLength={128}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                  />
                </label>
                {fieldErrors.confirm && (
                  <small id="auth-confirm-error" className="error">
                    {fieldErrors.confirm[0]}
                  </small>
                )}
                <label className="check">
                  <input
                    type="checkbox"
                    aria-invalid={!!fieldErrors.accepted}
                    aria-describedby={
                      fieldErrors.accepted ? "auth-accepted-error" : undefined
                    }
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    required
                  />
                  I understand that a lost master password cannot be recovered.
                </label>
                {fieldErrors.accepted && (
                  <small id="auth-accepted-error" className="error">
                    {fieldErrors.accepted[0]}
                  </small>
                )}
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
            Educational demo. Use synthetic credentials.
          </p>
        </div>
      </section>
    </div>
  );
}
