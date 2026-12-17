import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  contentSchema,
  type Content,
  type StoredItem,
  type Envelope,
} from "../../../packages/shared/src/index.js";
import { useVault } from "../app/VaultContext.js";
import { api, ApiError } from "../lib/api.js";
import { encryptEntry } from "../lib/crypto.js";
import { Generator } from "./Generator.js";
type EntryFormProps = {
  onSaved?: () => void;
  onBusyChange?: (busy: boolean) => void;
};
export function EntryForm({ onSaved, onBusyChange }: EntryFormProps = {}) {
  const inDialog = !!onSaved;
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const { id } = useParams();
  const vault = useVault();
  const [itemId] = useState(() => id ?? crypto.randomUUID());
  const attempt = useRef<{ content: string; envelope: Envelope } | null>(null);
  const navigate = useNavigate();
  const existing = vault.entries.find((e) => e.id === id);
  const [draft, setDraft] = useState<Content>(
    existing?.content ?? {
      type: "password",
      title: "",
      username: "",
      password: "",
      url: "",
      tags: [],
      favourite: false,
    },
  );
  const [tags, setTags] = useState(existing?.content?.tags.join(", ") ?? "");
  const [revision] = useState(existing?.revision);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  if (id && !existing?.content)
    return (
      <p role="alert">
        This entry is unavailable or unreadable.{" "}
        <Link to="/vault">Return to vault</Link>
      </p>
    );
  const change = (values: Partial<Content>) =>
    setDraft((d) => ({ ...d, ...values }) as Content);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    onBusyChange?.(true);
    const expected = vault.generation.current;
    const key = vault.key.current;
    if (!key) {
      setBusy(false);
      onBusyChange?.(false);
      return;
    }
    try {
      const content = contentSchema.parse({
        ...draft,
        tags: tags
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      });
      const serialized = JSON.stringify(content);
      const envelope =
        !id && attempt.current?.content === serialized
          ? attempt.current.envelope
          : await encryptEntry(key, itemId, content);
      if (!id) attempt.current = { content: serialized, envelope };
      if (!active.current || expected !== vault.generation.current) return;
      let saved: StoredItem;
      if (id) {
        const { id: ignored, ...body } = envelope;
        void ignored;
        ({ item: saved } = await api<{ item: StoredItem }>(
          `/vault/items/${id}`,
          {
            method: "PATCH",
            expectedUserId: vault.identity!.user.id,
            body: { ...body, revision },
          },
        ));
      } else {
        try {
          ({ item: saved } = await api<{ item: StoredItem }>("/vault/items", {
            method: "POST",
            body: envelope,
            expectedUserId: vault.identity!.user.id,
          }));
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 409) throw error;
          const { item } = await api<{ item: StoredItem }>(
            `/vault/items/${itemId}`,
            {
              expectedUserId: vault.identity!.user.id,
            },
          );
          // A retry is confirmed only if the persisted encrypted attempt matches exactly.
          if (
            item.iv !== envelope.iv ||
            item.encryptedData !== envelope.encryptedData ||
            item.cryptoVersion !== envelope.cryptoVersion
          )
            throw new Error(
              "An earlier save already exists. Check the saved entry before editing it.",
            );
          saved = item;
        }
      }
      if (!active.current || expected !== vault.generation.current) return;
      await vault.acceptSaved(saved, expected);
      if (active.current && expected === vault.generation.current) {
        if (onSaved) onSaved();
        else navigate(`/vault/${itemId}`);
      }
    } catch (e) {
      if (active.current && expected === vault.generation.current) {
        setError(
          e instanceof Error && e.name === "ZodError"
            ? "Check field limits: title required, password or note required, valid http/https URL, at most 10 tags of 24 characters."
            : (e as Error).message,
        );
        setBusy(false);
        onBusyChange?.(false);
      }
    }
  }
  async function reloadLatest() {
    if (
      busy ||
      !window.confirm("Discard your draft and reload the latest entry?")
    )
      return;
    const expected = vault.generation.current;
    setBusy(true);
    onBusyChange?.(true);
    try {
      await vault.refresh();
      if (active.current && expected === vault.generation.current)
        navigate(`/vault/${itemId}`);
    } catch (error) {
      if (active.current && expected === vault.generation.current) {
        setError((error as Error).message);
        setBusy(false);
        onBusyChange?.(false);
      }
    }
  }
  return (
    <>
      {!inDialog && (
        <>
          <Link className="back-link" to={id ? `/vault/${id}` : "/vault"}>
            ← Cancel and return
          </Link>
          <div className="page-heading">
            <div>
              <span className="eyebrow">ENCRYPTED BEFORE SAVING</span>
              <h1>{id ? "Edit entry" : "Add an entry"}</h1>
            </div>
          </div>
        </>
      )}
      <form
        id={inDialog ? "new-entry-form" : undefined}
        className={inDialog ? "entry-form" : "content-panel entry-form"}
        onSubmit={(e) => void save(e)}
      >
        <fieldset
          className="entry-fields"
          aria-label="Entry fields"
          disabled={busy}
        >
          <label>
            Entry type
            <select
              value={draft.type}
              disabled={!!id}
              onChange={(e) => {
                const common = {
                  title: draft.title,
                  tags: draft.tags,
                  favourite: draft.favourite,
                };
                setDraft(
                  e.target.value === "note"
                    ? { ...common, type: "note", notes: "" }
                    : {
                        ...common,
                        type: "password",
                        username: "",
                        password: "",
                        url: "",
                      },
                );
                setShowGenerator(false);
              }}
            >
              <option value="password">Password</option>
              <option value="note">Secure note</option>
            </select>
          </label>
          <label>
            Title
            <input
              value={draft.title}
              maxLength={100}
              required
              onChange={(e) => change({ title: e.target.value })}
            />
          </label>
          {draft.type === "password" ? (
            <>
              <label>
                Username
                <input
                  autoComplete="off"
                  maxLength={254}
                  value={draft.username}
                  onChange={(e) => change({ username: e.target.value })}
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="new-password"
                  maxLength={512}
                  required
                  value={draft.password}
                  onChange={(e) => change({ password: e.target.value })}
                />
              </label>
              <button type="button" onClick={() => setShowGenerator((v) => !v)}>
                {showGenerator ? "Close generator" : "Generate a password"}
              </button>
              <label>
                Website URL
                <input
                  type="url"
                  maxLength={2048}
                  placeholder="https://example.com"
                  value={draft.url}
                  onChange={(e) => change({ url: e.target.value })}
                />
              </label>
            </>
          ) : (
            <label>
              Note
              <textarea
                rows={10}
                maxLength={10000}
                required
                value={draft.notes}
                onChange={(e) => change({ notes: e.target.value })}
              />
            </label>
          )}
          <label>
            Tags <span className="muted">(comma separated, up to 10)</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)} />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={draft.favourite}
              onChange={(e) => change({ favourite: e.target.checked })}
            />
            Add to favourites
          </label>
        </fieldset>
        {error && (
          <div role="alert" className="error">
            {error}
            {(id || attempt.current) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void reloadLatest()}
              >
                {id
                  ? "Reload latest and discard draft"
                  : "Check saved entry and discard draft"}
              </button>
            )}
          </div>
        )}
        {!inDialog && (
          <div className="actions">
            <button className="primary" disabled={busy}>
              {busy ? "Encrypting and saving…" : "Save entry"}
            </button>
            <Link className="button" to={id ? `/vault/${id}` : "/vault"}>
              Cancel
            </Link>
          </div>
        )}
        <p className="fine-print">Locking discards unsaved changes.</p>
      </form>
      {showGenerator && draft.type === "password" && (
        <fieldset
          className="entry-fields generator-fields"
          aria-label="Password generator controls"
          disabled={busy}
        >
          <Generator onInsert={(password) => change({ password })} />
        </fieldset>
      )}
    </>
  );
}
