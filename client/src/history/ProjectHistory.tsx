/** A project's own history, in the window with its details: what changed on it, for everybody who can see the project. */
import { useState } from "react";
import type { HistoryKind } from "@buildflow/shared";
import { HistoryList } from "./HistoryList";
import "./history.css";

export type ProjectView = "details" | "history";

const KINDS: ReadonlyArray<{ id: HistoryKind | ""; label: string }> = [
  { id: "", label: "All" },
  { id: "schedule", label: "Schedule" },
  { id: "crews", label: "Crews" },
  { id: "money", label: "Money" }
];

function Switch<T extends string>({
  label,
  options,
  value,
  onPick
}: {
  label: string;
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onPick: (value: T) => void;
}) {
  return (
    <div className="hist-switch" role="group" aria-label={label}>
      {options.map((option) => (
        <button type="button" key={option.id} aria-pressed={option.id === value} onClick={() => onPick(option.id)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Details or History. */
export function ProjectTabs({ view, onView }: { view: ProjectView; onView: (view: ProjectView) => void }) {
  return (
    <div className="hist-tabs">
      <Switch
        label="What to show of this project"
        options={[
          { id: "details", label: "Details" },
          { id: "history", label: "History" }
        ]}
        value={view}
        onPick={onView}
      />
    </div>
  );
}

export function ProjectHistory({ projectId, onUndone }: { projectId: string; onUndone: () => Promise<void> | void }) {
  const [kind, setKind] = useState<HistoryKind | "">("");
  return (
    <section className="hist hist-project" aria-label="History of this project">
      <Switch label="Which changes" options={KINDS} value={kind} onPick={setKind} />
      <HistoryList
        url={`/api/history/projects/${encodeURIComponent(projectId)}${kind ? `?kind=${kind}` : ""}`}
        empty={
          kind
            ? "No changes of this kind on this project yet."
            : "Nothing has changed on this project yet. What people change from now on shows up here."
        }
        onUndone={onUndone}
      />
    </section>
  );
}
