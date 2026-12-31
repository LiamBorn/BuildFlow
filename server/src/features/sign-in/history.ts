/**
 * What the history of changes says about signing in (Settings › History, for the Owner and Admins).
 *
 * Left out, because the history has a line for it already: signing up, joining with an invite, and another email address. All three are
 * changes to the accounts table, which it watches (history/decided.ts).
 */
import type { BuildFlowStore } from "../../database.js";
import { noteInHistory } from "../history/write.js";
import type { SignInEvent } from "./events.js";

type Told = { said: string; detail?: string; itself?: boolean };

function tell(event: SignInEvent, name: string): Told | null {
  const { device } = event;
  switch (event.kind) {
    case "signed-in":
      return event.way === "signup" || event.way === "invite" ? null : { said: "Signed in", detail: device };
    case "second-step-on":
      return { said: "Turned on two-step sign-in", detail: device };
    case "second-step-off":
      return event.because === "lost-phone"
        ? { said: "Signed in without the lost phone, which turned off two-step sign-in" }
        : { said: "Turned off two-step sign-in", detail: device };
    case "second-step-locked":
      return { said: `Paused the second step of ${name} for 15 minutes, after too many wrong codes`, itself: true };
    case "backup-code-used":
      return { said: "Used a spare code to sign in" };
    case "backup-codes-made":
      return { said: "Made new spare codes", detail: device };
    case "password-changed":
      return event.way === "reset"
        ? { said: "Set a new password with the link from the email" }
        : { said: "Changed their password", detail: device };
    case "email-changed":
      return null;
    case "device-signed-out":
      return device
        ? { said: `Signed out ${device}` }
        : { said: `Signed out ${event.count === 1 ? "one device" : `${event.count} devices`}` };
    case "lost-phone-started":
      return { said: "Said that their phone is gone", detail: device };
    case "lost-phone-stopped":
      return { said: "Stopped the wait for a lost phone" };
  }
}

/** Writes it down in the main file; it moves to the workspace's own the next time somebody opens the history. */
export function noteSignIn(mainStore: BuildFlowStore, event: SignInEvent): void {
  const person = mainStore.get<{ name: string }>("SELECT name FROM accounts WHERE id = ?", [event.accountId]);
  const told = person && tell(event, person.name);
  if (!told) return;
  noteInHistory(mainStore, {
    kind: "people",
    said: told.said,
    detail: told.detail,
    orgId: event.orgId,
    who: told.itself ? "buildflow" : { id: event.accountId, name: person.name },
    at: Date.parse(event.at)
  });
}
