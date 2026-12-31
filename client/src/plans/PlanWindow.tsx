/** The window of day 15: the free days are over, and this is what happens now. It can always be closed; reading goes on. */
import { useState } from "react";
import { createPortal } from "react-dom";
import type { BootstrapPayload, PlanPeriod } from "@buildflow/shared";
import { useModalDialog } from "../schedule/hooks";
import { Leaving } from "./Leaving";
import { PeriodSwitch, PlanCards } from "./PlanCards";
import { isOwner, ownerOf, standingOf } from "./standing";
import type { Plans } from "./usePlans";

export function PlanWindow({ data, plans }: { data: BootstrapPayload; plans: Plans }) {
  const panel = useModalDialog<HTMLElement>(plans.closeWindow);
  const [period, setPeriod] = useState<PlanPeriod>("monthly");
  const standing = standingOf(data);
  const owner = isOwner(data);
  const done = !standing.locked;
  const picks = owner && !done;
  const title = done ? (plans.news?.title ?? "Everything is open again") : "Your 14 days are over";
  const text = done
    ? (plans.news?.text ?? "")
    : owner
      ? "Nothing is lost. You can still read everything; pick a plan to change it again."
      : `Nothing is lost. You can still read everything. It can be changed again once ${ownerOf(data)}, the Owner, has picked a plan.`;
  return createPortal(
    <div className="bfplan-backdrop" role="presentation">
      <section
        className={`bfplan-window${picks ? "" : " is-small"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bfplan-window-title"
        aria-describedby="bfplan-window-text"
        ref={panel}
      >
        <header>
          <div>
            <h2 id="bfplan-window-title">{title}</h2>
            <p id="bfplan-window-text">{text}</p>
          </div>
          {picks && <PeriodSwitch period={period} onChange={setPeriod} />}
        </header>
        {picks && (
          <PlanCards standing={standing} period={period} people={Math.max(1, standing.people.used)} plans={plans} mayPick inWindow />
        )}
        {plans.error && (
          <p className="bfplan-error" role="alert">
            {plans.error}
          </p>
        )}
        <footer>
          <Leaving />
          <button type="button" className={`hs-btn bfplan-btn${done ? " hs-btn-primary" : ""}`} onClick={plans.closeWindow}>
            {done ? "Go on" : "Just look around"}
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
}
