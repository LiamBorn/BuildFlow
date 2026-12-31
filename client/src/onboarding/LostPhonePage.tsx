/**
 * The two links in the mails about a lost phone (#lost-phone): one starts the three days, one stops them. Each asks for one press,
 * because some mail programs open every link by themselves to look at it.
 */
import { useState } from "react";
import { LOST_PHONE_DAYS } from "@buildflow/shared";
import { startLostPhone, stopLostPhoneByMail } from "../settings/securityApi";
import { dayAndTime } from "../settings/securityWords";
import { AuthShell, tokenFromHash } from "./AuthShell";
import { Beats } from "./Beats";
import { OnboardingPreview } from "./OnboardingPreview";

export function LostPhonePage({ onLogin }: { onLogin: () => void }) {
  const [token] = useState(tokenFromHash);
  const [stop] = useState(() => new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("do") === "stop");
  const [state, setState] = useState<"ask" | "done" | "failed">(token ? "ask" : "failed");
  const [readyAt, setReadyAt] = useState("");
  const [problem, setProblem] = useState("Open the link straight from the mail.");
  const [busy, setBusy] = useState(false);

  const press = async () => {
    setBusy(true);
    try {
      if (stop) await stopLostPhoneByMail(token);
      else setReadyAt((await startLostPhone(token)).lostPhoneReadyAt);
      setState("done");
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setState("failed");
    }
    setBusy(false);
  };

  const words = {
    ask: stop
      ? { title: "Stop this?", text: "Nobody gets in without a code then. Two-step sign-in stays on." }
      : {
          title: `Start the ${LOST_PHONE_DAYS} days?`,
          text: "After that you can sign in without a code for a week, and two-step sign-in is turned off. If you find your phone before then, sign in with it as always and this stops."
        },
    done: stop
      ? {
          title: "Stopped.",
          text: "If it wasn't you who started this, somebody knows your password and can read your mail. Choose a new password for BuildFlow and for your mail."
        }
      : {
          title: `The ${LOST_PHONE_DAYS} days have started.`,
          text: `From ${readyAt ? dayAndTime(readyAt) : "then"} you can sign in without a code. We've sent you a mail with a button to stop it.`
        },
    failed: { title: "That link didn't work.", text: problem }
  }[state];

  return (
    <AuthShell
      id="lost-phone"
      onBack={onLogin}
      backLabel="Back to sign in"
      paneKey={state}
      preview={
        <OnboardingPreview
          step={1}
          firstName=""
          lastName=""
          businessName=""
          trade={null}
          revenueLabel={null}
          teamLabel={null}
          signingInAs=""
        />
      }
    >
      <Beats>
        <h1 className="onb-h1" id="onb-title">
          {words.title}
        </h1>
        <p className="onb-sub" role={state === "ask" ? undefined : "status"}>
          {words.text}
        </p>
        <div className="onb-actions">
          {state === "ask" && (
            <button type="button" className="onb-btn onb-btn-primary" onClick={() => void press()} disabled={busy}>
              {busy ? "One moment…" : stop ? "Stop it" : `Start the ${LOST_PHONE_DAYS} days`}
            </button>
          )}
          <button type="button" className={state === "ask" ? "onb-link" : "onb-btn onb-btn-primary"} onClick={onLogin} disabled={busy}>
            {state === "ask" ? "Not now" : "Back to sign in"}
          </button>
        </div>
      </Beats>
    </AuthShell>
  );
}
