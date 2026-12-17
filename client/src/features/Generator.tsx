import { useState } from "react";
import { classes, generatePassword } from "../lib/generator.js";
export function Generator({
  onInsert,
}: {
  onInsert?: (value: string) => void;
}) {
  const [length, setLength] = useState(20);
  const [enabled, setEnabled] = useState<(keyof typeof classes)[]>([
    "uppercase",
    "lowercase",
    "digits",
    "symbols",
  ]);
  const [value, setValue] = useState("");
  const [message, setMessage] = useState("");
  return (
    <section className="generator">
      <div className="section-label">PASSWORD GENERATOR</div>
      <h2>A stronger starting point.</h2>
      <p className="muted">
        Generate locally, then copy or insert it. Nothing is saved
        automatically.
      </p>
      <label>
        Length: {length}
        <input
          type="range"
          min={12}
          max={64}
          value={length}
          onChange={(e) => setLength(Number(e.target.value))}
        />
      </label>
      <div className="class-options">
        {(Object.keys(classes) as (keyof typeof classes)[]).map((k) => (
          <label className="check" key={k}>
            <input
              type="checkbox"
              checked={enabled.includes(k)}
              onChange={(e) =>
                setEnabled(
                  e.target.checked
                    ? [...enabled, k]
                    : enabled.filter((v) => v !== k),
                )
              }
            />
            {k}
          </label>
        ))}
      </div>
      <button
        type="button"
        className="primary"
        onClick={() => {
          try {
            setValue(generatePassword(length, enabled));
            setMessage("New password generated.");
          } catch (err) {
            setMessage((err as Error).message);
          }
        }}
      >
        Generate password
      </button>
      {value && (
        <>
          <output className="generated">{value}</output>
          <div className="actions">
            <button
              type="button"
              onClick={() => void copyText(value).then(setMessage)}
            >
              Copy generated password
            </button>
            {onInsert && (
              <button
                type="button"
                onClick={() => {
                  onInsert(value);
                  setMessage("Inserted into draft. Save the entry explicitly.");
                }}
              >
                Insert into password
              </button>
            )}
          </div>
        </>
      )}
      <p role="status">{message}</p>
      <p className="fine-print">
        Copied passwords stay on your clipboard until replaced. Automatic
        clearing cannot be guaranteed.
      </p>
    </section>
  );
}
export async function copyText(value: string) {
  try {
    if (!navigator.clipboard) throw new Error();
    await navigator.clipboard.writeText(value);
    return "Copied to clipboard.";
  } catch {
    return "Clipboard unavailable. Reveal and select the value to copy manually.";
  }
}
