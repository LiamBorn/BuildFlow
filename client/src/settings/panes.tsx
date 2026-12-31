/**
 * The pages of Settings that belong to one feature each. App.tsx (SettingsPage) draws them in the same frame as its own pages:
 * name in the list at the left, title and description at the top, `Panel` under it.
 *
 * TO ADD A PAGE, add one entry to SETTINGS_PANES and put the page itself in a file beside this one. Only add what works: until
 * 2026-12-31 Settings had 34 switches, lists and buttons that did nothing, one of them a two-factor switch that stood on.
 *
 * - id: what opens it, for example openSettingsView("security"). Not one of App.tsx's own (CoreSettingsView). Never change it later:
 *   links in emails and on the Updates page use it.
 * - group: the heading it stands under in the list. A group without pages isn't shown.
 * - show: leave it out for a page everybody has; otherwise it says who sees it (the server decides again who may do what).
 */
import type { ComponentType } from "react";
import { HISTORY_LIMITS, type BootstrapPayload } from "@buildflow/shared";
import { History, ShieldCheck, type LucideIcon } from "lucide-react";
import { HistoryPane } from "./HistoryPane";
import { SecurityPane } from "./SecurityPane";

export const SETTINGS_GROUPS = ["Account", "Workspace", "Features", "Admin"] as const;
export type SettingsGroup = (typeof SETTINGS_GROUPS)[number];

export type SettingsPaneProps = {
  /** The live workspace. */
  data: BootstrapPayload;
  /** Reads the workspace again after a change. */
  reload: () => Promise<void>;
  /** Goes to another page of Settings. */
  openView: (view: string) => void;
};

export type SettingsPane = {
  id: string;
  group: SettingsGroup;
  label: string;
  icon: LucideIcon;
  title: string;
  description: string;
  Panel: ComponentType<SettingsPaneProps>;
  show?: (data: BootstrapPayload) => boolean;
};

export const SETTINGS_PANES: readonly SettingsPane[] = [
  {
    id: "security",
    group: "Account",
    label: "Security",
    icon: ShieldCheck,
    title: "Security",
    description: "How you sign in, and where you are signed in.",
    Panel: SecurityPane
  },
  {
    id: "history",
    group: "Admin",
    label: "History",
    icon: History,
    title: "History",
    description: `Who changed what, and when. BuildFlow keeps the last ${HISTORY_LIMITS.lines.toLocaleString("en-US")} changes, for up to a year.`,
    Panel: HistoryPane,
    // the login's level and not the person's: the demo's person has none, and the server opens the history to that login too
    show: (data) => ["owner", "admin"].includes(data.account?.level ?? data.activeUser?.permission ?? "")
  }
];
