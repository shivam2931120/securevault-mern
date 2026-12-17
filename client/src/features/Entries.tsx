import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useVault, type Entry } from "../app/VaultContext.js";
import { api } from "../lib/api.js";
import { copyText } from "./Generator.js";
import { NewEntryDialog } from "./NewEntryDialog.js";
export function EntryList() {
  const vault = useVault();
  const [creating, setCreating] = useState(false);
  const openCreate = () => {
    setError("");
    setCreating(true);
  };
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
          <span className="eyebrow">~/vault</span>
          <h1>
            All entries<span className="count">{vault.entries.length}</span>
          </h1>
        </div>
        <button className="primary" onClick={openCreate} aria-label="Add entry">
          <span aria-hidden="true">+</span> Add entry
        </button>
      </div>
      <div className="toolbar">
        <label className="search">
          <span aria-hidden="true">&gt;</span>
          <input
            aria-label="Search entries"
            placeholder="Search entries…"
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
              {e.content?.type === "note" ? "#" : ">"}
            </span>
            <span className="entry-title">
              <strong>{e.content?.title ?? "Unreadable entry"}</strong>
              <small>
                {e.unreadable
                  ? "Unable to decrypt — inspect this entry"
                  : e.content?.tags.join(" / ") || ""}
              </small>
            </span>
            <span className="type-pill">
              {e.content?.type === "note" ? "Secure note" : "Password"}
            </span>
            <span className="updated">
              {new Date(e.updatedAt).toLocaleDateString()}
            </span>
            <span aria-label={e.content?.favourite ? "Favourite" : undefined}>
              {e.content?.favourite ? "*" : ">"}
            </span>
          </Link>
        ))}
        {!filtered.length && (
          <div className="empty">
            <span aria-hidden="true">[ ]</span>
            <h2>
              {vault.entries.length
                ? "No matching entries"
                : "Your vault starts here"}
            </h2>
            <p>
              {vault.entries.length
                ? "Try another search or clear filters."
                : "Add a password or a secure note."}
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
              <button className="primary" onClick={openCreate}>
                Add your first entry
              </button>
            )}
          </div>
        )}
      </div>
      <div className="list-footer">
        <span>[OK] Browser encrypted</span>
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
      {creating && (
        <NewEntryDialog
          onCancel={() => setCreating(false)}
          onSaved={() => {
            setCreating(false);
            setError("Entry saved.");
          }}
        />
      )}
    </>
  );
}
export function EntryDetail() {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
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
        expectedUserId: vault.identity!.user.id,
        body: { revision: item.revision },
      });
      vault.removeSaved(item.id, expected);
      if (active.current && expected === vault.generation.current)
        navigate("/vault");
    } catch (e) {
      if (active.current && expected === vault.generation.current) {
        setMessage((e as Error).message);
        setBusy(false);
      }
    }
  }
  async function reloadLatest() {
    if (busy) return;
    const expected = vault.generation.current;
    setBusy(true);
    try {
      await vault.refresh();
      if (active.current && expected === vault.generation.current)
        setMessage("Refreshed. Review the latest entry before retrying.");
    } catch (error) {
      if (active.current && expected === vault.generation.current)
        setMessage((error as Error).message);
    } finally {
      if (active.current && expected === vault.generation.current)
        setBusy(false);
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
              {content.favourite ? "* Favourite" : "Private entry"} ·{" "}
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
          <button disabled={busy} onClick={() => void reloadLatest()}>
            Reload latest entry
          </button>
        )}
      </section>
    </>
  );
}
