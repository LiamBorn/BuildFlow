/**
 * What's new in BuildFlow. The Updates page (UpdatesPage.tsx) shows these as posts, newest first, each with the day it was built;
 * the card at the top left of Home (WhatsNew.tsx) shows the newest ones once; and the megaphone in the bar at the left has a dot
 * while one hasn't been seen.
 *
 * TO ADD AN UPDATE, add one entry at the TOP of UPDATES. The page, the card and the dot pick it up by themselves.
 * - id: short, unique, in-this-style. Never change it later: it is how a browser remembers what was seen.
 * - date: the day it was built, "YYYY-MM-DD".
 * - title: a few words. summary: what was added, in a sentence or two (about 150 letters fit the card on Home).
 *   points: the details, one line each, if there are any.
 * - icon: one of UPDATE_ICONS.
 * - link: optional, the page where it can be tried ("settings" with a view opens Settings there).
 * Only list what is really in the program. tests/updates-page.test.tsx checks the order, the dates, the ids and the links.
 *
 * This is not the release: shared/src/release.ts says which version is published, and offers it to pages that are open.
 */

export const UPDATE_ICONS = [
  "updates",
  "look",
  "home",
  "move",
  "pages",
  "schedule",
  "gantt",
  "kanban",
  "month",
  "weather",
  "projects",
  "people",
  "time",
  "inventory",
  "field",
  "delay",
  "reports",
  "meetings",
  "bell",
  "mac",
  "version",
  "sidebar",
  "colours",
  "text",
  "fonts",
  "import",
  "start",
  "guide",
  "workspaces",
  "roles",
  "feedback",
  "lists",
  "launch"
] as const;
export type UpdateIcon = (typeof UPDATE_ICONS)[number];

export type Update = {
  id: string;
  /** The day it was built, YYYY-MM-DD. */
  date: string;
  title: string;
  summary: string;
  points?: readonly string[];
  icon: UpdateIcon;
  link?: { page: string; view?: string; label: string };
};

export const UPDATES: readonly Update[] = [
  {
    id: "history-of-changes",
    date: "2026-12-31",
    icon: "updates",
    title: "See who changed what",
    summary:
      "BuildFlow now keeps a history: who changed what and when, with the value before and after, and an Undo where nothing gets lost.",
    points: [
      "Open a project and choose History to see everything that changed on it.",
      "The Workspace Owner and Admins find the whole list in Settings, under History, with a search and a filter by person.",
      "Undo sits on the line itself. Where it can't be done, the question mark says why.",
      "BuildFlow leaves out links, passwords and gate codes it recognizes in your notes."
    ],
    link: { page: "projects", label: "Open Projects" }
  },
  {
    id: "safer-sign-in",
    date: "2026-12-31",
    icon: "roles",
    title: "Safer sign-in",
    summary: "Ask for a code from your phone each time you sign in. See where you are signed in, and sign a device out.",
    points: [
      "Turn it on in Settings, Security. You scan a square code with an app on your phone.",
      "Eight spare codes get you in when the phone isn't there.",
      "You can change your password while signed in. Your other devices are signed out then.",
      "Changing your email asks for your password."
    ],
    link: { page: "settings", view: "security", label: "Open Security" }
  },
  {
    id: "plans-and-free-days",
    date: "2026-12-31",
    icon: "launch",
    title: "Plans and billing in one place",
    summary: "Billing in Settings shows where your workspace stands, what each plan costs for your people, and the way to your bills.",
    points: [
      "Once paid plans start, every workspace first gets 14 days with everything open.",
      "Without a plan you can still read and download everything. Nothing is deleted or hidden.",
      "Free is for up to 5 people. Nobody has to leave when there are more."
    ],
    link: { page: "settings", view: "billing", label: "Open Billing" }
  },
  {
    id: "a-help-center-for-today",
    date: "2026-12-31",
    icon: "guide",
    title: "A help center for today's BuildFlow",
    summary: "The help is written again: your first week in four steps, BuildFlow on a phone, prices, your data, and what works with it.",
    points: [
      "Your first week shows each step with a picture.",
      "The public pages now show the program as it is, with new pictures and films.",
      "The Security page says what is in place, and what isn't yet."
    ]
  },
  {
    id: "names-beside-the-icons",
    date: "2026-12-30",
    icon: "sidebar",
    title: "Names beside the icons",
    summary: "Point at a category in the bar at the left and its name shows beside it. Move on to the name to open its menu.",
    points: [
      "The menu still has its pages, your saved views and the stars.",
      "With the keyboard, the right arrow opens it and Esc closes it."
    ]
  },
  {
    id: "updates-page",
    date: "2026-12-30",
    icon: "updates",
    title: "An Updates page",
    summary: "Everything added to BuildFlow now has a page of its own, with the day it was built. It stands where Bookmarks was.",
    points: [
      "A blue dot on the megaphone says that something was added since your last visit.",
      "The newest additions also show once at the top left of Home, in a small card.",
      "Your bookmarks are all still there: the Bookmarks button at the top left opens them from every page."
    ]
  },
  {
    id: "month-on-every-page",
    date: "2026-12-30",
    icon: "pages",
    title: "Every page laid out like Month",
    summary: "The figures, cards, lists and filters on every page now follow the design of Month, so the whole program reads the same way.",
    points: [
      "The filters stand in the big bar, beside the search.",
      "Every card starts with the same head: a stamp, a title and its buttons.",
      "Every page but Home shares Month’s blue sky, with a picture of its own."
    ],
    link: { page: "month", label: "Open Month" }
  },
  {
    id: "jobs-that-move",
    date: "2026-12-30",
    icon: "move",
    title: "Jobs go to their new place",
    summary: "When you change the plan, its parts travel from where they were to where they are, so you can follow what happened.",
    points: [
      "Kanban cards make room for the one you carry, and it lands where you let go.",
      "The Gantt stretches from days to weeks to months, and linked jobs move along with the one you drag.",
      "Months slide past in the direction you turn them."
    ],
    link: { page: "gantt", label: "Open the Gantt" }
  },
  {
    id: "lists-and-charts-move",
    date: "2026-12-30",
    icon: "reports",
    title: "Lists and charts that move",
    summary: "Rows glide when you sort a list, bars fill up, and the charts on Reports draw themselves when you get to them.",
    points: [
      "A saved form shows a ring and a check before it closes.",
      "Every page’s picture does one small thing as the page opens.",
      "With “reduce motion” on in your system, everything simply stands there."
    ],
    link: { page: "reports", label: "Open Reports" }
  },
  {
    id: "bars-that-tuck-in",
    date: "2026-12-30",
    icon: "sidebar",
    title: "Side bars that tuck away",
    summary:
      "The bar at the left now pops in and out of its edge the way the one at the right does, and leaves a small tab to bring it back.",
    points: ["Turn the mouse wheel over the bar at the right to go through a section’s pages, round and round."],
    link: { page: "schedule", label: "Open the Schedule" }
  },
  {
    id: "pages-open-like-home",
    date: "2026-12-30",
    icon: "home",
    title: "Every page opens like Home",
    summary:
      "A sky, the page’s name with what is true of it right now, one big bar to search it, and its main button first in the row below.",
    link: { page: "projects", label: "Open Projects" }
  },
  {
    id: "new-look",
    date: "2026-12-29",
    icon: "look",
    title: "A new look",
    summary: "BuildFlow has a new design from the first screen to the last: a black frame, a sky over every page, and larger, calmer type.",
    points: [
      "In Light, Dark, or whatever your system is set to.",
      "Settings opens as a window over the page you were on.",
      "On a phone, the main pages stand along the foot of the screen."
    ],
    link: { page: "dashboard", label: "Open Home" }
  },
  {
    id: "rolling-figures",
    date: "2026-12-29",
    icon: "move",
    title: "Figures that roll into place",
    summary: "The figures at the top of a page roll to their value, digit by digit."
  },
  {
    id: "your-name-and-font",
    date: "2026-12-29",
    icon: "fonts",
    title: "Your own name, and a font that stays",
    summary: "The program shows the name of whoever is signed in, and the font you pick in Preferences is still there after a reload.",
    link: { page: "settings", view: "preferences", label: "Open Preferences" }
  },
  {
    id: "no-text-cut-off",
    date: "2026-12-28",
    icon: "text",
    title: "No more text cut off",
    summary: "Names, notes and buttons on every page, menu, panel and form now show all their words instead of ending in dots."
  },
  {
    id: "new-version-notice",
    date: "2026-09-28",
    icon: "version",
    title: "BuildFlow says when it has a new version",
    summary: "A page you have open tells you when a newer version is out. Update right away, pick a time for it, or skip it."
  },
  {
    id: "sidebar-with-names",
    date: "2026-09-28",
    icon: "sidebar",
    title: "A sidebar with names",
    summary: "Prefer words to icons? Set Sidebar Style to Labeled, and the bar at the left lists every page by name, in groups that fold.",
    link: { page: "settings", view: "preferences", label: "Open Preferences" }
  },
  {
    id: "time-picker",
    date: "2026-09-28",
    icon: "time",
    title: "Pick a time from a list",
    summary: "Time in and Time out on TimeCard open BuildFlow’s own list, the same as every other field.",
    link: { page: "timecard", label: "Open TimeCard" }
  },
  {
    id: "timecard-rebuilt",
    date: "2026-09-26",
    icon: "time",
    title: "TimeCard, built again",
    summary: "TimeCard now works like the other pages. Members put in their own time, and Owners and Admins approve it.",
    link: { page: "timecard", label: "Open TimeCard" }
  },
  {
    id: "buildflow-for-mac",
    date: "2026-09-26",
    icon: "mac",
    title: "BuildFlow for Mac",
    summary: "BuildFlow in the notch of your MacBook: your notifications, jobs, tasks and meetings drop down from the top of the screen.",
    points: [
      "It works in the workspace you connect it from, as you.",
      "Settings, under Devices, lists the connected Macs. Revoke one and it is signed out at once."
    ],
    link: { page: "settings", view: "devices", label: "Open Devices" }
  },
  {
    id: "own-calendar",
    date: "2026-09-26",
    icon: "meetings",
    title: "Everyone connects their own calendar",
    summary:
      "Connecting Google Calendar or Outlook is no longer only for the Owner. Each person connects their own, and nobody else sees it.",
    link: { page: "dashboard", label: "Open Home" }
  },
  {
    id: "read-everywhere",
    date: "2026-09-26",
    icon: "bell",
    title: "Read once, read everywhere",
    summary: "What you have read under the bell is kept with your account, so it is also read on your other computer and on the Mac."
  },
  {
    id: "weather-iq",
    date: "2026-09-23",
    icon: "weather",
    title: "WeatherIQ",
    summary: "The week’s forecast at every job site, on Home, with the job days the weather reaches.",
    points: [
      "Call a day off, keep it on, or move the job to the next day it can work.",
      "A day that was called off is marked on every Schedule page.",
      "If a site’s forecast is read from the wrong place, set its location from the job’s panel."
    ],
    link: { page: "dashboard", label: "Open Home" }
  },
  {
    id: "one-inventory",
    date: "2026-09-23",
    icon: "inventory",
    title: "One Inventory",
    summary: "Equipment and materials stand in one list, each with its status, and what needs attention comes first.",
    points: ["Equipment is part of every plan now; it was a paid add-on."],
    link: { page: "inventory", label: "Open Inventory" }
  },
  {
    id: "reports-on-your-numbers",
    date: "2026-09-23",
    icon: "reports",
    title: "Reports on your own numbers",
    summary: "The charts on Reports are drawn from your projects and jobs, follow the period you pick, and Export gives you a CSV file.",
    link: { page: "reports", label: "Open Reports" }
  },
  {
    id: "sign-up-in-five-steps",
    date: "2026-09-22",
    icon: "start",
    title: "Sign up in five steps",
    summary: "A new account takes five short steps, from your name to the plan that fits, and signing in is on the same page."
  },
  {
    id: "schedule-panels",
    date: "2026-09-22",
    icon: "schedule",
    title: "Every date on Month opens",
    summary: "Phases and finish dates on the calendar open a panel now, the same as jobs do, and their dates can be changed there.",
    link: { page: "month", label: "Open Month" }
  },
  {
    id: "workspaces",
    date: "2026-09-18",
    icon: "workspaces",
    title: "Several workspaces, one login",
    summary: "Run more than one business from the same account, and change between them from the top of Home."
  },
  {
    id: "give-feedback",
    date: "2026-09-18",
    icon: "feedback",
    title: "Give feedback",
    summary: "The tab in the right edge of the screen sends a note, with files if you like, to the people who make BuildFlow."
  },
  {
    id: "arrange-the-board",
    date: "2026-09-18",
    icon: "kanban",
    title: "Kanban in your own order",
    summary: "Put the cards of a lane in the order you want by dragging them. BuildFlow keeps that order for you.",
    link: { page: "kanban", label: "Open Kanban" }
  },
  {
    id: "five-colours",
    date: "2026-09-18",
    icon: "colours",
    title: "Red, Green and Yellow",
    summary: "Three more colour sets join Default and Blue in Preferences.",
    link: { page: "settings", view: "preferences", label: "Open Preferences" }
  },
  {
    id: "own-lists-and-calendars",
    date: "2026-09-18",
    icon: "lists",
    title: "BuildFlow’s own lists and calendars",
    summary: "Every list and every date field opens in BuildFlow’s own design, the same in every browser."
  },
  {
    id: "meetings",
    date: "2026-09-15",
    icon: "meetings",
    title: "Your meetings on Home",
    summary: "Connect Google Calendar or Outlook, and the day’s meetings stand beside the day’s work. BuildFlow only reads them.",
    link: { page: "dashboard", label: "Open Home" }
  },
  {
    id: "all-notifications",
    date: "2026-09-15",
    icon: "bell",
    title: "All notifications in one panel",
    summary: "The bell opens everything that happened, with filters and a search. Click one to go to the record it is about."
  },
  {
    id: "clearer-month",
    date: "2026-09-15",
    icon: "month",
    title: "A clearer Month",
    summary: "The calendar was drawn again, with the same jobs, milestones and colours, and more room for each day.",
    link: { page: "month", label: "Open Month" }
  },
  {
    id: "gantt-you-can-read",
    date: "2026-09-15",
    icon: "gantt",
    title: "A Gantt you can read",
    summary: "Solid bars with the job’s name beside them, one row that sums up each project, and the dates in the list.",
    link: { page: "gantt", label: "Open the Gantt" }
  },
  {
    id: "guided-tour",
    date: "2026-09-15",
    icon: "guide",
    title: "A guided tour",
    summary: "Somebody new to BuildFlow is shown around once, a step at a time, with a small demonstration of each."
  },
  {
    id: "light-and-dark",
    date: "2026-09-12",
    icon: "colours",
    title: "Light, Dark, or your system’s choice",
    summary: "Pick how bright BuildFlow is in Preferences, or let it follow your computer.",
    link: { page: "settings", view: "preferences", label: "Open Preferences" }
  },
  {
    id: "eighteen-fonts",
    date: "2026-09-12",
    icon: "fonts",
    title: "Eighteen fonts",
    summary: "Set the whole program in the font you like to read.",
    link: { page: "settings", view: "preferences", label: "Open Preferences" }
  },
  {
    id: "owner-admin-member",
    date: "2026-09-11",
    icon: "roles",
    title: "Owner, Admin and Member",
    summary: "Three levels say who may do what. Billing is the Owner’s alone, and an invitation carries the level it is for.",
    link: { page: "settings", view: "people", label: "Open People" }
  },
  {
    id: "month-and-kanban",
    date: "2026-09-08",
    icon: "kanban",
    title: "Month and Kanban",
    summary: "Two more pages for the Schedule: a calendar of every job, and a board that sorts them by status.",
    points: [
      "Drag a job to another day to move it, or into another lane to change its status.",
      "Click a day to add a job, or open a busy one for its full list."
    ],
    link: { page: "kanban", label: "Open Kanban" }
  },
  {
    id: "gantt-chart",
    date: "2026-09-06",
    icon: "gantt",
    title: "Gantt Chart",
    summary: "The whole plan on one wall: every job as a bar on one timeline, by project, in the colour of its status.",
    points: [
      "Drag a bar to move a job, or an edge to change its dates.",
      "A line shows today, and each project’s target finish is marked."
    ],
    link: { page: "gantt", label: "Open the Gantt" }
  },
  {
    id: "delay-iq",
    date: "2026-07-24",
    icon: "delay",
    title: "DelayIQ sees a delay coming",
    summary: "BuildFlow compares the work done with the work planned and warns you early when a job is falling behind.",
    link: { page: "delayIQs", label: "Open DelayIQs" }
  },
  {
    id: "progress-from-the-field",
    date: "2026-07-24",
    icon: "field",
    title: "The field moves the plan, if you agree",
    summary: "Progress reported on site shows what it does to the dates and the cost. You accept it or reject it; nothing moves by itself.",
    link: { page: "field", label: "Open Field Updates" }
  },
  {
    id: "schedule-import",
    date: "2026-07-24",
    icon: "import",
    title: "Bring in a schedule",
    summary: "Import a plan from Primavera P6 (.xer) or Microsoft Project (XML), with its jobs, dates and links.",
    link: { page: "projects", label: "Open Projects" }
  },
  {
    id: "first-version",
    date: "2026-07-15",
    icon: "launch",
    title: "The first BuildFlow",
    summary: "Projects, crews, equipment, materials, field updates and reports around one production schedule."
  }
];

/** "2026-12-30": a real day, written that way. */
export function isUpdateDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const at = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === date;
}

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
/** "Dec 30, 2026", the same day in every time zone. */
export const formatUpdateDate = (date: string) => DAY.format(new Date(`${date}T00:00:00Z`));

/** At most this many get a card on Home; the last card says how many more there are. */
export const NEWS_MAX = 3;

/**
 * Where a remembered id stands in the list: everything above it is new since. Nothing remembered: null. An id that is no longer
 * listed counts as having seen everything, rather than showing every update ever made.
 */
const placeOf = (id: string | null, list: readonly Update[]): number | null => {
  if (id === null) return null;
  const at = list.findIndex((update) => update.id === id);
  return at < 0 ? 0 : at;
};

/** How many haven't been seen: all of them for somebody who never opened the page. */
export const unseenCount = (seen: string | null, list: readonly Update[] = UPDATES) => placeOf(seen, list) ?? list.length;

/** What the page marks New: what was added since the last visit, and nothing on a first one, where everything would be. */
export const newSince = (seen: string | null, list: readonly Update[] = UPDATES) =>
  list.slice(0, placeOf(seen, list) ?? 0).map((update) => update.id);

/** What the card on Home shows: what was added since it was last closed or the page was last read, whichever is later. */
export function newsFor(closed: string | null, seen: string | null, list: readonly Update[] = UPDATES) {
  const at = [placeOf(closed, list), placeOf(seen, list)].filter((place) => place !== null);
  const fresh = list.slice(0, at.length ? Math.min(...at) : list.length);
  return { updates: fresh.slice(0, NEWS_MAX), more: Math.max(0, fresh.length - NEWS_MAX) };
}
