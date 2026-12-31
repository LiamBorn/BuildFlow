/**
 * The Updates page: its name, a card that says what it is, then every update as a post, newest first (updates.ts), laid out like
 * Recastable's. Opening it marks what came since the last visit New, for this visit, and clears the dot on the megaphone.
 */
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bell,
  BookOpenText,
  Building2,
  CalendarDays,
  CalendarRange,
  ChartGantt,
  ClipboardList,
  Clock,
  CloudSun,
  FileUp,
  HardHat,
  House,
  Laptop,
  Layers,
  LineChart,
  ListChecks,
  Megaphone,
  MessageSquareText,
  Move,
  Palette,
  PanelLeft,
  RefreshCw,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  SquareKanban,
  TextCursorInput,
  Type,
  UserPlus,
  Users,
  Video,
  Warehouse,
  type LucideIcon
} from "lucide-react";
import { markSeen, readSeen } from "./seen";
import { UPDATES, formatUpdateDate, newSince, type Update, type UpdateIcon } from "./updates";

/** The plan and its pages in blue, BuildFlow's look in Home's red, the rest gray: three kinds, as Recastable's tiles have. */
type Tone = "plan" | "look" | "plain";
const ICONS: Record<UpdateIcon, { Icon: LucideIcon; tone: Tone }> = {
  updates: { Icon: Megaphone, tone: "look" },
  look: { Icon: HardHat, tone: "look" },
  home: { Icon: House, tone: "look" },
  move: { Icon: Move, tone: "plan" },
  pages: { Icon: Layers, tone: "look" },
  schedule: { Icon: CalendarDays, tone: "plan" },
  gantt: { Icon: ChartGantt, tone: "plan" },
  kanban: { Icon: SquareKanban, tone: "plan" },
  month: { Icon: CalendarRange, tone: "plan" },
  weather: { Icon: CloudSun, tone: "plan" },
  projects: { Icon: Building2, tone: "plain" },
  people: { Icon: Users, tone: "plain" },
  time: { Icon: Clock, tone: "plain" },
  inventory: { Icon: Warehouse, tone: "plain" },
  field: { Icon: ClipboardList, tone: "plan" },
  delay: { Icon: ShieldAlert, tone: "plan" },
  reports: { Icon: LineChart, tone: "plain" },
  meetings: { Icon: Video, tone: "plain" },
  bell: { Icon: Bell, tone: "plain" },
  mac: { Icon: Laptop, tone: "plain" },
  version: { Icon: RefreshCw, tone: "plain" },
  sidebar: { Icon: PanelLeft, tone: "look" },
  colours: { Icon: Palette, tone: "look" },
  text: { Icon: TextCursorInput, tone: "plain" },
  fonts: { Icon: Type, tone: "plain" },
  import: { Icon: FileUp, tone: "plan" },
  start: { Icon: UserPlus, tone: "plain" },
  guide: { Icon: BookOpenText, tone: "plain" },
  workspaces: { Icon: Building2, tone: "plain" },
  roles: { Icon: ShieldCheck, tone: "plain" },
  feedback: { Icon: MessageSquareText, tone: "plain" },
  lists: { Icon: ListChecks, tone: "plain" },
  launch: { Icon: Rocket, tone: "look" }
};

/** The small badge of an update, on the page and in the card on Home. */
export function UpdateTile({ icon }: { icon: UpdateIcon }) {
  const { Icon, tone } = ICONS[icon];
  return (
    <span className="rc-post-tile" data-tone={tone} aria-hidden="true">
      <Icon strokeWidth={1.75} />
    </span>
  );
}

export type OpenUpdate = (link: NonNullable<Update["link"]>) => void;

function Post({ update, isNew, onOpen }: { update: Update; isNew: boolean; onOpen: OpenUpdate }) {
  const { id, date, title, summary, points, icon, link } = update;
  return (
    <li>
      <article className="rc-post" aria-labelledby={`update-${id}`}>
        <UpdateTile icon={icon} />
        <div className="rc-post-head">
          <h2 id={`update-${id}`}>{title}</h2>
          <p>
            {isNew && <span className="rc-new">New</span>}
            <time dateTime={date}>{formatUpdateDate(date)}</time>
          </p>
        </div>
        <div className="rc-post-body">
          <p>{summary}</p>
          {points && (
            <ul>
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
          {link && (
            <button type="button" className="rc-post-open" onClick={() => onOpen(link)}>
              {link.label}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </article>
    </li>
  );
}

export function UpdatesPage({ userId, onOpen }: { userId: string; onOpen: OpenUpdate }) {
  // what was new when the page opened: it stays marked while the page is, though the dot is gone at once
  const [fresh] = useState(() => new Set(newSince(readSeen("page", userId))));
  useEffect(() => markSeen("page", userId), [userId]);
  const first = UPDATES[UPDATES.length - 1];
  return (
    <div className="page-stack rc-updates">
      <h1 data-tutorial-id="updates-page-title">Updates</h1>
      <section className="rc-updates-about" aria-labelledby="updates-about">
        <h2 id="updates-about">What&rsquo;s new</h2>
        <p>Everything added to BuildFlow, newest first, with the day it was built. Anything added since your last visit is marked New.</p>
        <p className="rc-updates-count">
          {UPDATES.length} updates since <time dateTime={first.date}>{formatUpdateDate(first.date)}</time>
        </p>
      </section>
      <ol className="rc-updates-list" aria-label="Updates, newest first">
        {UPDATES.map((update) => (
          <Post key={update.id} update={update} isNew={fresh.has(update.id)} onOpen={onOpen} />
        ))}
      </ol>
    </div>
  );
}
