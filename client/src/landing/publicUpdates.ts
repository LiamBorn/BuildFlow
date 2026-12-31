/**
 * What the public Updates page, the front page's changelog and the overviews show: the program's own
 * list of what was built (updates/updates.ts), and nothing beside it. There used to be a second list
 * here, with releases that never happened and quotes nobody said.
 *
 * To add something, add it to updates.ts; it shows here by itself.
 */
import { UPDATES, type Update } from "../updates/updates";
import { MAC_PAGE_SHOWN } from "./cta";

export type PublicUpdate = {
  /** The entry's address on the page: `update-<id>`. */
  anchor: string;
  title: string;
  summary: string;
  points: readonly string[];
  /** ISO day, e.g. `2026-12-30`. */
  dateTime: string;
  dateLabel: string;
  /** The part of BuildFlow it is about, as its menu names it. */
  area: string;
};

const AREAS: Record<string, string> = {
  dashboard: "Home",
  updates: "Updates",
  schedule: "Schedule",
  gantt: "Gantt",
  kanban: "Kanban",
  month: "Month",
  projects: "Projects",
  crews: "Crews",
  inventory: "Inventory",
  field: "Field Updates",
  delayIQs: "DelayIQs",
  reports: "Reports",
  timecard: "TimeCard",
  settings: "Settings"
};

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** BuildFlow for Mac isn't offered yet (cta.ts), so nothing here talks about it. */
const MAC = /\bMacs?\b|\bMacBook\b/;
const offered = (update: Update) => MAC_PAGE_SHOWN || update.icon !== "mac";
const withoutMac = (update: Update) => ({
  summary: MAC_PAGE_SHOWN ? update.summary : update.summary.replace(/ and on the Mac\./, "."),
  points: (update.points ?? []).filter((point) => MAC_PAGE_SHOWN || !MAC.test(point))
});

export const PUBLIC_UPDATES: readonly PublicUpdate[] = UPDATES.filter(offered).map((update) => ({
  anchor: `update-${update.id}`,
  title: update.title,
  ...withoutMac(update),
  dateTime: update.date,
  dateLabel: dayLabel(update.date),
  area: AREAS[update.link?.page ?? ""] ?? "BuildFlow"
}));
