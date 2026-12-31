/** Settings › History: everything that was changed in the workspace, for the Workspace Owner and Admins. */
import { useEffect, useState } from "react";
import { HISTORY_KINDS, type HistoryKind, type HistoryPage } from "@buildflow/shared";
import { HistoryList } from "../history/HistoryList";
import type { SettingsPaneProps } from "./panes";

/** How long to wait after a letter before looking. */
const PAUSE = 250;

export function HistoryPane({ reload }: SettingsPaneProps) {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [person, setPerson] = useState("");
  const [kind, setKind] = useState<HistoryKind | "">("");
  const [people, setPeople] = useState<HistoryPage["people"]>([]);
  useEffect(() => {
    const wait = window.setTimeout(() => setSearch(typed.trim()), PAUSE);
    return () => window.clearTimeout(wait);
  }, [typed]);

  const query = new URLSearchParams(Object.entries({ search, person, kind }).filter(([, value]) => value)).toString();
  return (
    <section className="hist" aria-label="History">
      <div className="hist-find" role="search">
        <input
          type="search"
          value={typed}
          placeholder="Search a job, a crew, a person…"
          aria-label="Search the history"
          onChange={(event) => setTyped(event.target.value)}
        />
        <select value={person} aria-label="Changed by" onChange={(event) => setPerson(event.target.value)}>
          <option value="">Everybody</option>
          {people.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select value={kind} aria-label="What was changed" onChange={(event) => setKind(event.target.value as HistoryKind | "")}>
          <option value="">Everything</option>
          {HISTORY_KINDS.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <HistoryList
        url={`/api/history${query ? `?${query}` : ""}`}
        showProject
        empty={
          query
            ? "Nothing matches that. Try another word, or another person."
            : "Nothing has changed yet. What people change from now on shows up here."
        }
        onUndone={reload}
        onPage={(page) => setPeople(page.people)}
      />
    </section>
  );
}
