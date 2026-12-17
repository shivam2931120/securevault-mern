import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  contentSchema,
  type Content,
  type StoredItem,
} from "../../../packages/shared/src/index.js";
import { useVault, type Entry } from "../app/VaultContext.js";
import { api } from "../lib/api.js";
import { encryptEntry } from "../lib/crypto.js";
import { Generator, copyText } from "./Generator.js";
export function EntryList() {
  const vault = useVault();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [favourites, setFavourites] = useState(false);
  const [error, setError] = useState("");
  const filtered = vault.entries.filter((e) => {
    if (!e.content) return true;
    const c = e.content;
    const text = [
      c.title,
      ...c.tags,
      c.type === "note" ? c.notes : c.username,
      c.type === "password" ? c.url : "",
    ]
      .join(" ")
      .toLowerCase();
    return (
      text.includes(query.toLowerCase()) &&
      (type === "all" || c.type === type) &&
      (!favourites || c.favourite)
    );
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR PRIVATE WORKSPACE</span>
          <h1>
            All entries<span className="count">{vault.entries.length}</span>
          </h1>
          <p className="muted">Everything important, in one quiet place.</p>
        </div>
        <Link className="button primary" to="/vault/new" aria-label="Add entry">
          ＋ Add entry
        </Link>
      </div>
      <div className="toolbar">
        <label className="search">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search entries"
            placeholder="Search your vault…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Entry type filter"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="all">All types</option>
          <option value="password">Passwords</option>
          <option value="note">Secure notes</option>
        </select>
        <label className="check favourite-filter">
          <input
            type="checkbox"
            checked={favourites}
            onChange={(e) => setFavourites(e.target.checked)}
          />
          Favourites
        </label>
      </div>
      <div className="vault-table">
        <div className="table-heading">
          <span>NAME</span>
          <span>TYPE</span>
          <span>LAST UPDATED</span>
        </div>
        {filtered.map((e) => (
          <Link className="entry-row" to={`/vault/${e.id}`} key={e.id}>
            <span
              className={`entry-symbol ${e.content?.type === "note" ? "note-symbol" : ""}`}
              aria-hidden="true"
            >
              {e.content?.type === "note" ? "▤" : "⌘"}
            </span>
            <span className="entry-title">
              <strong>{e.content?.title ?? "Unreadable entry"}</strong>
              <small>
                {e.unreadable
                  ? "Unable to decrypt — inspect this entry"
                  : e.content?.tags.join(" · ") || "Private entry"}
              </small>
            </span>
            <span className="type-pill">
              {e.content?.type === "note" ? "Secure note" : "Password"}
            </span>
            <span className="updated">
              {new Date(e.updatedAt).toLocaleDateString()}
            </span>
            <span aria-label={e.content?.favourite ? "Favourite" : undefined}>
              {e.content?.favourite ? "★" : "›"}
            </span>
          </Link>
        ))}
        {!filtered.length && (
          <div className="empty">
            <span aria-hidden="true">◇</span>
            <h2>
              {vault.entries.length
                ? "No matching entries"
                : "Your vault starts here"}
            </h2>
            <p>
              {vault.entries.length
                ? "Try another search or clear your filters."
                : "Add a password or a note. It will be encrypted before saving."}
            </p>
            {vault.entries.length ? (
              <button
                onClick={() => {
                  setQuery("");
                  setType("all");
                  setFavourites(false);
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link className="button primary" to="/vault/new">
                Add your first entry
              </Link>
            )}
          </div>
        )}
      </div>
      <div className="list-footer">
        <span>◇ Encrypted in your browser</span>
        <button
          className="text-button"
          onClick={() =>
            void vault
              .refresh()
              .then(() => setError("Vault refreshed."))
              .catch((e) => setError(e.message))
          }
        >
          Refresh entries
        </button>
      </div>
      <p role="status">{error}</p>
    </>
  );
}
export function EntryDetail() {
  const { id } = useParams();
  const vault = useVault();
  const navigate = useNavigate();
  const entry = vault.entries.find((e) => e.id === id);
  const [reveal, setReveal] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (!entry)
    return (
      <div className="empty">
        <h1>Entry not found</h1>
        <Link to="/vault">Return to vault</Link>
      </div>
    );
  const content = entry.content;
  async function remove(item: Entry) {
    if (
      !window.confirm("Delete this entry permanently? This cannot be undone.")
    )
      return;
    setBusy(true);
    const expected = vault.generation.current;
    try {
      await api(`/vault/items/${item.id}`, {
        method: "DELETE",
        body: { revision: item.revision },
      });
      await vault.refresh();
      if (expected === vault.generation.current) navigate("/vault");
    } catch (e) {
      if (expected === vault.generation.current) {
        setMessage((e as Error).message);
        setBusy(false);
      }
    }
  }
  return (
    <>
      <Link className="back-link" to="/vault" aria-label="All entries">
        ← All entries
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {content?.type === "note" ? "SECURE NOTE" : "PASSWORD"}
          </span>
          <h1>{content?.title ?? "Unreadable entry"}</h1>
        </div>
        {content && (
          <Link className="button primary" to={`/vault/${entry.id}/edit`}>
            Edit entry
          </Link>
        )}
      </div>
      <section className="content-panel">
        {!content ? (
          <p role="alert">
            This entry could not be decrypted or has invalid content. Other
            entries remain available. Retry refreshing; do not replace it with
            blank data.
          </p>
        ) : (
          <>
            <div className="detail-meta">
              {content.favourite ? "★ Favourite" : "Private entry"} ·{" "}
              {content.tags.join(", ") || "No tags"}
            </div>
            {content.type === "password" ? (
              <>
                <dl>
                  <dt>Username</dt>
                  <dd>{content.username || "—"}</dd>
                  <dt>Password</dt>
                  <dd className="secret">
                    {reveal ? content.password : "••••••••••••••••"}
                  </dd>
                </dl>
                <div className="actions">
                  <button onClick={() => setReveal((v) => !v)}>
                    {reveal ? "Hide password" : "Reveal password"}
                  </button>
                  <button
                    onClick={() =>
                      void copyText(content.password).then(setMessage)
                    }
                  >
                    Copy password
                  </button>
                </div>
                <dl>
                  <dt>Website</dt>
                  <dd>
                    {content.url ? (
                      <a
                        href={content.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {content.url}
                      </a>
                    ) : (
                      "—"
                    )}
                  </dd>
                </dl>
              </>
            ) : (
              <div className="note-content">{content.notes}</div>
            )}
          </>
        )}
        <div className="panel-footer">
          <small>Updated {new Date(entry.updatedAt).toLocaleString()}</small>
          <button
            className="danger"
            disabled={busy}
            onClick={() => void remove(entry)}
          >
            Delete entry
          </button>
        </div>
        <p role="status">{message}</p>
        {message && (
          <button
            onClick={() =>
              void vault
                .refresh()
                .then(() =>
                  setMessage(
                    "Refreshed. Review the latest entry before retrying.",
                  ),
                )
                .catch((e) => setMessage(e.message))
            }
          >
            Reload latest entry
          </button>
        )}
      </section>
    </>
  );
}
export function EntryForm() {
  const { id } = useParams();
  const vault = useVault();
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
    setError("");
    setBusy(true);
    const expected = vault.generation.current;
    const key = vault.key.current;
    if (!key) return;
    try {
      const content = contentSchema.parse({
        ...draft,
        tags: tags
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
      });
      const itemId = id ?? crypto.randomUUID();
      const envelope = await encryptEntry(key, itemId, content);
      if (expected !== vault.generation.current) return;
      if (id) {
        const { id: ignored, ...body } = envelope;
        void ignored;
        await api<{ item: StoredItem }>(`/vault/items/${id}`, {
          method: "PATCH",
          body: { ...body, revision },
        });
      } else await api("/vault/items", { method: "POST", body: envelope });
      await vault.refresh();
      if (expected === vault.generation.current) navigate(`/vault/${itemId}`);
    } catch (e) {
      if (expected === vault.generation.current) {
        setError(
          e instanceof Error && e.name === "ZodError"
            ? "Check field limits: title required, password or note required, valid http/https URL, at most 10 tags of 24 characters."
            : (e as Error).message,
        );
        setBusy(false);
      }
    }
  }
  return (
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
      <form className="content-panel entry-form" onSubmit={(e) => void save(e)}>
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
        {error && (
          <div role="alert" className="error">
            {error}
            {id && (
              <button
                type="button"
                onClick={() => {
                  if (
                    !window.confirm(
                      "Discard your draft and reload the latest entry?",
                    )
                  )
                    return;
                  void vault
                    .refresh()
                    .then(() => navigate(`/vault/${id}`))
                    .catch((e) => setError(e.message));
                }}
              >
                Reload latest and discard draft
              </button>
            )}
          </div>
        )}
        <div className="actions">
          <button className="primary" disabled={busy}>
            {busy ? "Encrypting and saving…" : "Save entry"}
          </button>
          <Link className="button" to={id ? `/vault/${id}` : "/vault"}>
            Cancel
          </Link>
        </div>
        <p className="fine-print">
          Your title, tags, and content are encrypted together. Locking discards
          this draft.
        </p>
      </form>
      {showGenerator && draft.type === "password" && (
        <Generator onInsert={(password) => change({ password })} />
      )}
    </>
  );
}
