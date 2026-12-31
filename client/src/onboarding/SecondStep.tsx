/**
 * The second step of signing in, on the sign-in page's own design: the six numbers off the phone, or a spare code, or the slow way in
 * for somebody who has neither. Nobody is signed in here yet: the server only knows that the first step was right, and forgets it
 * after ten minutes.
 */
import { useEffect, useState, type FormEvent } from "react";
import { LOST_PHONE_DAYS } from "@buildflow/shared";
import { ApiError } from "../api";
import { CodeBoxes } from "../settings/CodeBoxes";
import { askLostPhone, fetchSecondStep, sendSecondStep } from "../settings/securityApi";
import { dayAndTime } from "../settings/securityWords";
import { Beats } from "./Beats";

type Way = "phone" | "spare" | "lost";

export function SecondStep({
  onSignedIn,
  onStartAgain
}: {
  /** The session is there: open the workspace. */
  onSignedIn: () => Promise<void>;
  /** Back to the first step, with a reason when it wasn't their choice. */
  onStartAgain: (reason?: string) => void;
}) {
  const [way, setWay] = useState<Way>("phone");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);
  const [readyAt, setReadyAt] = useState<string | null>(null);

  const failed = (err: unknown) => {
    if (err instanceof ApiError && err.code === "second_step_over") onStartAgain(err.message);
    else setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
  };

  useEffect(() => {
    let gone = false;
    fetchSecondStep()
      .then((waiting) => !gone && setReadyAt(waiting?.lostPhoneReadyAt ?? null))
      .catch((err: unknown) => !gone && failed(err));
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const change = (next: Way) => {
    setWay(next);
    setCode("");
    setError("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (way === "phone" && code.length < 6) return setError("Type all 6 numbers.");
    if (way === "spare" && !code.trim()) return setError("Type one of your spare codes.");
    setError("");
    setBusy(true);
    try {
      if (way === "lost") {
        setReadyAt((await askLostPhone()).lostPhoneReadyAt);
        setAsked(true);
      } else {
        await sendSecondStep(code);
        await onSignedIn(); // the workspace opens and this goes away
        return;
      }
    } catch (err) {
      setCode("");
      failed(err);
    }
    setBusy(false);
  };

  const again = (
    <button type="button" className="onb-link" onClick={() => onStartAgain()}>
      Back to sign in
    </button>
  );
  const problem = error && (
    <p className="onb-error" id="second-step-error" role="alert">
      {error}
    </p>
  );

  if (way === "lost")
    return (
      <form className="onb-form" onSubmit={submit} key={way} noValidate>
        <Beats>
          <h1 className="onb-h1" id="onb-title">
            No phone and no spare codes?
          </h1>
          <p className="onb-sub">
            Still signed in on another device? Turn two-step sign-in off there, in Settings, Security. Otherwise there is a slow way in. It
            is slow so that somebody who has your password can&apos;t use it before you notice.
          </p>
          {readyAt ? (
            <p className="onb-note" role="status">
              The {LOST_PHONE_DAYS} days are running. From <b>{dayAndTime(readyAt)}</b> you can sign in without a code.
            </p>
          ) : (
            <ol className="second-step-list">
              <li>We send a link to your email.</li>
              <li>You open it and press the button. That starts {LOST_PHONE_DAYS} days.</li>
              <li>After that you can sign in without a code for a week, and two-step sign-in is turned off.</li>
            </ol>
          )}
          <div className="onb-form-note">
            {asked && !readyAt && (
              <p className="onb-note" role="status">
                The link is on its way to your email. It works for one hour.
              </p>
            )}
            {problem}
          </div>
          <div className="onb-actions">
            {!asked && !readyAt && (
              <button type="submit" className="onb-btn onb-btn-primary" disabled={busy}>
                {busy ? "Sending…" : "Send me the link"}
              </button>
            )}
            <button type="button" className="onb-link" onClick={() => change("phone")}>
              I have my phone after all
            </button>
            {again}
          </div>
        </Beats>
      </form>
    );

  const phone = way === "phone";
  return (
    <form className="onb-form" onSubmit={submit} key={way} noValidate>
      <Beats>
        <h1 className="onb-h1" id="onb-title">
          {phone ? "One more step." : "Type a spare code."}
        </h1>
        <p className="onb-sub">
          {phone
            ? "Open the app on your phone and type the 6 numbers it shows for BuildFlow."
            : "One of the 8 you kept when you turned two-step sign-in on. Each of them works once."}
        </p>
        <div className="onb-field">
          <label htmlFor="second-step-code">{phone ? "Code from your phone" : "Spare code"}</label>
          {phone ? (
            <CodeBoxes
              id="second-step-code"
              value={code}
              onChange={(value) => {
                setCode(value);
                setError("");
              }}
              invalid={Boolean(error)}
              describedBy={error ? "second-step-error" : undefined}
              autoFocus
            />
          ) : (
            <input
              id="second-step-code"
              className={`onb-input${error ? " is-invalid" : ""}`}
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                setError("");
              }}
              placeholder="XXXXX-XXXXX"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "second-step-error" : undefined}
              autoFocus
            />
          )}
          {problem}
        </div>
        <div className="onb-actions">
          <button type="submit" className="onb-btn onb-btn-primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <button type="button" className="onb-link" onClick={() => change(phone ? "spare" : "phone")}>
            {phone ? "Use a spare code" : "Use my phone"}
          </button>
          <button type="button" className="onb-link" onClick={() => change("lost")}>
            I have neither
          </button>
          {again}
        </div>
      </Beats>
    </form>
  );
}
