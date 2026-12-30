/**
 * Every page's own sky and picture, and which pages turn with the pill. The colours are Recastable's: its four skies, then the
 * theme colours it offers in its Settings. Home and Schedule share the pink, as Recastable's first page and first skill do.
 */
import { CalendarDays, CalendarRange, ChartNoAxesGantt, ClipboardList, HardHat, Building2, Kanban, TriangleAlert } from "lucide-react";
import type { PillItem } from "./Pill";
import type { SkyKind } from "./Sky";

export const SECTIONS: Record<string, { sky: SkyKind; art: string }> = {
  dashboard: { sky: "auto", art: "hat" },
  schedule: { sky: "auto", art: "blueprint" },
  month: { sky: "ui", art: "calendar" },
  kanban: { sky: "gfx", art: "cards" },
  gantt: { sky: "animate", art: "tape" },
  projects: { sky: "orange", art: "tower" },
  crews: { sky: "purple", art: "vest" },
  inventory: { sky: "bronze", art: "toolbox" },
  field: { sky: "green", art: "radio" },
  delayIQs: { sky: "crimson", art: "cone" },
  reports: { sky: "yellow", art: "bars" },
  timecard: { sky: "pink", art: "clock" },
  bookmarks: { sky: "blue", art: "star" }
};

/** The sections with more than one page: the black pill turns between them (on a phone, the row of names at the top). */
export const TURNS: Array<{ name: string; pages: PillItem[] }> = [
  {
    name: "Schedule",
    pages: [
      { id: "schedule", label: "Schedule", icon: <CalendarDays size={16} />, sky: "auto" },
      { id: "month", label: "Month", icon: <CalendarRange size={16} />, sky: "ui" },
      { id: "kanban", label: "Kanban", icon: <Kanban size={16} />, sky: "gfx" },
      { id: "gantt", label: "Gantt", icon: <ChartNoAxesGantt size={16} />, sky: "animate" }
    ]
  },
  {
    name: "Operations",
    pages: [
      { id: "projects", label: "Projects", icon: <Building2 size={16} />, sky: "orange" },
      { id: "crews", label: "Crews", icon: <HardHat size={16} />, sky: "purple" }
    ]
  },
  {
    name: "Field",
    pages: [
      { id: "field", label: "Updates", icon: <ClipboardList size={16} />, sky: "green" },
      { id: "delayIQs", label: "DelayIQs", icon: <TriangleAlert size={16} />, sky: "crimson" }
    ]
  }
];
