/**
 * Six boxes for the six numbers off a phone. One real field lies over them, so typing, pasting, a password manager and a screen
 * reader all meet an ordinary input; the boxes only show what is in it.
 */
import "../look/security.css";
import "./security-plain.css";

export function CodeBoxes({
  id,
  value,
  onChange,
  invalid,
  describedBy,
  autoFocus
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
}) {
  const next = Math.min(value.length, 5);
  return (
    <div className={`code-boxes${invalid ? " is-invalid" : ""}`}>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoFocus={autoFocus}
      />
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className={i === next ? "is-next" : undefined} aria-hidden="true">
          {value[i] ?? ""}
        </span>
      ))}
    </div>
  );
}
