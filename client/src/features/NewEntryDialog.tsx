import { useEffect, useRef, useState } from "react";
import { EntryForm } from "./EntryForm.js";
type Props = { onSaved: () => void; onCancel: () => void };
export function NewEntryDialog({ onSaved, onCancel }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const dialog = dialogRef.current!;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>("input")?.focus();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={dialogRef}
      className="entry-dialog"
      aria-labelledby="new-entry-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <header className="entry-dialog-header">
        <h2 id="new-entry-title">Add an entry</h2>
        <button
          type="button"
          aria-label="Close dialog"
          disabled={busy}
          onClick={onCancel}
        >
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <div className="entry-dialog-body">
        <EntryForm onSaved={onSaved} onBusyChange={setBusy} />
      </div>
      <footer className="entry-dialog-footer">
        <button
          type="submit"
          form="new-entry-form"
          className="primary"
          disabled={busy}
        >
          {busy ? "Encrypting and saving…" : "Save entry"}
        </button>
        <button type="button" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </footer>
    </dialog>
  );
}
