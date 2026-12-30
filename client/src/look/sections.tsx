/**
 * Every page's own picture and the sky it stands in, and which pages turn with the pill. Home has its own sky; every other page
 * has Month's blue, so the pages read as one program.
 */
import { CalendarDays, CalendarRange, ChartNoAxesGantt, ClipboardList, HardHat, Building2, Kanban, TriangleAlert } from "lucide-react";
import type { PillItem } from "./Pill";
import type { SkyKind } from "./Sky";

export const SECTIONS: Record<string, { sky: SkyKind; art: string }> = {
  dashboard: { sky: "auto", art: "hat" },
  schedule: { sky: "ui", art: "blueprint" },
  month: { sky: "ui", art: "calendar" },
  kanban: { sky: "ui", art: "cards" },
  gantt: { sky: "ui", art: "tape" },
  projects: { sky: "ui", art: "tower" },
  crews: { sky: "ui", art: "vest" },
  inventory: { sky: "ui", art: "toolbox" },
  field: { sky: "ui", art: "radio" },
  delayIQs: { sky: "ui", art: "cone" },
  reports: { sky: "ui", art: "bars" },
  timecard: { sky: "ui", art: "clock" },
  bookmarks: { sky: "ui", art: "star" }
};

/** The sections with more than one page: the black pill turns between them (on a phone, the row of names at the top). */
export const TURNS: Array<{ name: string; pages: PillItem[] }> = [
  {
    name: "Schedule",
    pages: [
      { id: "schedule", label: "Schedule", icon: <CalendarDays size={16} />, sky: "ui" },
      { id: "month", label: "Month", icon: <CalendarRange size={16} />, sky: "ui" },
      { id: "kanban", label: "Kanban", icon: <Kanban size={16} />, sky: "ui" },
      { id: "gantt", label: "Gantt", icon: <ChartNoAxesGantt size={16} />, sky: "ui" }
    ]
  },
  {
    name: "Operations",
    pages: [
      { id: "projects", label: "Projects", icon: <Building2 size={16} />, sky: "ui" },
      { id: "crews", label: "Crews", icon: <HardHat size={16} />, sky: "ui" }
    ]
  },
  {
    name: "Field",
    pages: [
      { id: "field", label: "Updates", icon: <ClipboardList size={16} />, sky: "ui" },
      { id: "delayIQs", label: "DelayIQs", icon: <TriangleAlert size={16} />, sky: "ui" }
    ]
  }
];
