/**
 * Says on the page, before anybody types, that a change would be refused. One line, in three places: over every page (PlanBar), in the
 * pages of Settings that change the workspace, and in every window that edits something (PlanNoticeLayer).
 */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import type { BootstrapPayload, OnboardingProductId } from "@buildflow/shared";
import { noticeFor, type Notice } from "./standing";

type Props = {
  data: BootstrapPayload;
  /** The add-on the open page belongs to. */
  addOn?: OnboardingProductId | null;
  /** "Pick a plan", "Add TimeCard", "Check the card". */
  onAct: (about: Notice["about"]) => void;
};

function Line({ notice, onAct, className }: { notice: Notice; onAct: Props["onAct"]; className: string }) {
  return (
    <p className={`bfplan-notice ${className}`} role="status">
      <Info size={16} aria-hidden="true" />
      <span>
        <strong>{notice.title}</strong> {notice.text}
      </span>
      {notice.action && (
        <button type="button" onClick={() => onAct(notice.about)}>
          {notice.action}
        </button>
      )}
    </p>
  );
}

export function PlanBar({ data, addOn, onAct, className = "is-bar" }: Props & { className?: string }) {
  const notice = noticeFor(data, addOn);
  return notice && <Line notice={notice} onAct={onAct} className={className} />;
}

/** The windows that change something, by the frames they are made of, so that a new one is found without anybody thinking of it.
    Left out: feedback, calendar links and one's own meetings, which go on without a plan. */
const EDITS = [".pdx-dialog:not(.bffb-dialog, .bfmd)", ".sim-dialog", ".schedule-dialog:not(.sched-feeds)", ".gantt-drawer"].join(", ");

export function PlanNoticeLayer({ data, addOn, onAct }: Props) {
  const notice = noticeFor(data, addOn);
  const refuses = notice !== null && notice.about !== "payment";
  const [places, setPlaces] = useState<HTMLElement[]>([]);
  useEffect(() => {
    if (!refuses) return;
    const made = new Map<Element, HTMLElement>();
    const look = () => {
      let changed = false;
      for (const [dialog] of made) {
        if (dialog.isConnected) continue;
        made.delete(dialog);
        changed = true;
      }
      for (const dialog of document.querySelectorAll(EDITS)) {
        if (made.has(dialog)) continue;
        const place = document.createElement("div");
        place.className = "bfplan-place";
        const head = dialog.querySelector("header");
        if (head) head.after(place);
        else dialog.prepend(place);
        made.set(dialog, place);
        changed = true;
      }
      if (changed) setPlaces([...made.values()]);
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
      for (const place of made.values()) place.remove();
      setPlaces([]);
    };
  }, [refuses]);
  if (!notice || !refuses) return null;
  return places.map((place, index) => createPortal(<Line notice={notice} onAct={onAct} className="is-inside" />, place, String(index)));
}
