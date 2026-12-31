/** "Is it you?": what the server asks for before it changes how somebody signs in (service.ts, prove). */
import { useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { SecurityStatus } from "@buildflow/shared";
import { oauthStartUrl } from "../api";
import "../look/security.css";
import "./security-plain.css";
import { comeBackTo } from "./comeBack";

export const PROVIDERS = { google: "Google", microsoft: "Microsoft" } as const;

/** A password field with an eye. */
export function Secret({
  id,
  label,
  value,
  onChange,
  autoComplete,
  problem,
  children
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  problem?: string;
  children?: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="sec-field">
      <label htmlFor={id}>{label}</label>
      <span className="sec-secret">
        <input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
        />
        <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </span>
      {children}
      {problem && (
        <p className="sec-problem" id={`${id}-problem`} role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}

/** What the server asks for before it changes something: the password, a code, or a fresh sign-in. */
export function ProofField({
  status,
  value,
  onChange,
  problem
}: {
  status: Pick<SecurityStatus, "proof" | "provider">;
  value: string;
  onChange: (value: string) => void;
  problem?: string;
}) {
  if (status.proof === "just-signed-in") return null;
  if (status.proof === "sign-in-again")
    return (
      <p>
        Sign in with {status.provider ? PROVIDERS[status.provider] : "your provider"} again, so we know it&apos;s you. You come back to this
        page and have 15 minutes.
      </p>
    );
  if (status.proof === "password")
    return (
      <Secret id="sec-proof" label="Your password" value={value} onChange={onChange} autoComplete="current-password" problem={problem} />
    );
  return (
    <div className="sec-field">
      <label htmlFor="sec-proof">A code from your phone, or a spare code</label>
      <input
        id="sec-proof"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="one-time-code"
        spellCheck={false}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? "sec-proof-problem" : undefined}
      />
      {problem && (
        <p className="sec-problem" id="sec-proof-problem" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}

/** `back`: the page of Settings they come back to. */
export const signInAgain = (status: Pick<SecurityStatus, "provider">, back: string) => {
  if (!status.provider) return;
  comeBackTo(back);
  window.location.assign(oauthStartUrl(status.provider, { mode: "login" }));
};
