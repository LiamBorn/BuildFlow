/**
 * What the five product pages say: Crew Scheduling, Field Updates & DelayIQs, Materials Readiness,
 * Equipment Tracking and Production Reports. They share one layout (`WelcomeCrewSchedulingPage` in
 * App.tsx) and differ only in these words.
 *
 * Checked against the program on 2026-12-31. The small drawn boards and lists show sample jobs.
 */
import {
  AlertTriangle,
  Boxes,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  CloudSun,
  Download,
  HardHat,
  ImagePlus,
  LineChart,
  PackageCheck,
  ShieldAlert,
  TrendingUp,
  Truck,
  Users,
  Warehouse,
  Wrench,
  type LucideIcon
} from "lucide-react";
import { MAIN_CTA } from "./cta";
import { SITE_PHOTOS } from "./menu";

export type CsCell = { t?: string; c?: string; ghost?: boolean; drop?: boolean } | null;
export type CsRow = { crew: string; dot: string; days: CsCell[] };
export type CsListItem = { icon: LucideIcon; title: string; sub: string; badge: string; tone: "risk" | "wait" | "ready"; alert?: boolean };
export type CsMockSpec =
  | { kind: "bars"; title: string; rows: Array<{ label: string; pct: number; cls: string }> }
  | { kind: "list"; title: string; tabs?: string[]; items: CsListItem[] };
export type WxMockSpec =
  | { kind: "board"; title: string; meta: string; cols: string[]; rows: Array<{ label: string; cells: Array<string | null> }> }
  | { kind: "bars"; title: string; meta: string; rows: Array<{ label: string; pct: number }> }
  | { kind: "list"; title: string; meta: string; items: Array<{ icon: LucideIcon; text: string; tag: string; tone?: "warn" }> };

export type ProductPageContent = {
  /** The id of the page and its address, e.g. "crew-scheduling". */
  id: string;
  hash: string;
  name: string;
  /** The photo beside the closing words. */
  photo: string;
  hero: { prefix: string; phrases: string[]; sub: string; liveLabel: string; boardTitle: string; board: CsRow[] };
  /** The four features: one card in the row, one tab in the viewer. */
  features: Array<{ id: string; short: string; icon: LucideIcon; title: string; text: string; mock: CsMockSpec }>;
  /** The long rows under them. `tab` jumps to that viewer tab; without it the button opens the demo. */
  rows: Array<{ kicker: string; title: string; text: string; ctaLabel: string; tab?: number; seed: number; mock: WxMockSpec }>;
  /** The slides, each with a real picture of the program from client/public/landing/program. */
  reasons: Array<{ label: string; title: string; text: string; more: string; shot: string; alt: string }>;
  cta: { title: string; text: string };
  faqs: Array<{ q: string; a: string }>;
};

const shot = (name: string) => `/landing/program/${name}.webp`;

/** The two questions every one of these pages gets asked. */
const PLAN_FAQ = {
  q: "Which plan do we need for this?",
  a: "Any of them. The whole program is in every plan, Free too. Only TimeCard, for crew hours, is an extra on Free and Pro."
};
const START_FAQ = {
  q: "Can we try it?",
  a: `Yes. The demo is a whole workspace with sample jobs, and it opens without an account. The button that says “${MAIN_CTA.label}” is for your own.`
};

export const CREW_PAGE_CONTENT: ProductPageContent = {
  id: "crew-scheduling",
  hash: "#crew-scheduling",
  name: "Crew Scheduling",
  photo: SITE_PHOTOS.crew,
  hero: {
    prefix: "Put every crew on the ",
    phrases: ["right job.", "right day.", "right site.", "next job.", "job that waits."],
    sub: "Plan the week from one board. Book crews to jobs, see who is free, and hear about a double booking before the crew does.",
    liveLabel: "See crew scheduling live",
    boardTitle: "Weekly crew board",
    board: [
      {
        crew: "Concrete 1",
        dot: "#4285f4",
        days: [{ t: "Deck pour", c: "blue" }, { t: "Deck pour", c: "blue" }, null, { t: "Slab", c: "blue" }, null]
      },
      {
        crew: "Framing 2",
        dot: "#9b72cb",
        days: [null, { t: "Level 3", c: "purple" }, { t: "Level 3", c: "purple" }, { t: "Level 4", c: "purple" }, null]
      },
      {
        crew: "Utility 1",
        dot: "#4bb17a",
        days: [{ t: "Trench", c: "green" }, null, { t: "Tie-in", c: "green" }, null, { t: "Backfill", c: "green" }]
      },
      {
        crew: "Finish 3",
        dot: "#e0808a",
        days: [null, { t: "Punch", c: "coral" }, null, { t: "Punch", c: "coral" }, { t: "Handover", c: "amber" }]
      }
    ]
  },
  features: [
    {
      id: "capacity",
      short: "Capacity",
      icon: TrendingUp,
      title: "See how full every crew is",
      text: "Each crew's booked days against the days it has, so you see who is overloaded and who has room before the week starts.",
      mock: {
        kind: "bars",
        title: "Crew capacity · this week",
        rows: [
          { label: "Concrete 1", pct: 82, cls: "" },
          { label: "Framing 2", pct: 118, cls: "over" },
          { label: "Utility 1", pct: 64, cls: "" },
          { label: "Finish 3", pct: 91, cls: "warn" }
        ]
      }
    },
    {
      id: "conflicts",
      short: "Conflicts",
      icon: ShieldAlert,
      title: "Hear about a conflict while you plan",
      text: "A crew booked twice, a crew too small for the job, missing materials, a machine in the shop: the schedule says so. What to do about it is up to you.",
      mock: {
        kind: "list",
        title: "Conflicts",
        items: [
          {
            icon: AlertTriangle,
            title: "Concrete 1 is booked twice",
            sub: "Deck pour and slab · Wed",
            badge: "CREW",
            tone: "risk",
            alert: true
          },
          { icon: Users, title: "Framing 2 is too small", sub: "The job needs 6, the crew has 4", badge: "CREW", tone: "wait" },
          { icon: PackageCheck, title: "Duct isn't there", sub: "Mechanical rough-in · Thu", badge: "MATERIAL", tone: "wait" }
        ]
      }
    },
    {
      id: "crews",
      short: "Crews",
      icon: HardHat,
      title: "Every crew, with who runs it",
      text: "A crew has its trade, its foreman, its people and its rate. The schedule adds up what the week's labor costs from them.",
      mock: {
        kind: "list",
        title: "Crews",
        items: [
          { icon: HardHat, title: "Concrete 1", sub: "Concrete · 6 people", badge: "3 DAYS", tone: "ready" },
          { icon: HardHat, title: "Framing 2", sub: "Framing · 4 people", badge: "5 DAYS", tone: "wait" },
          { icon: HardHat, title: "Utility 1", sub: "Utilities · 5 people", badge: "2 DAYS", tone: "ready" }
        ]
      }
    },
    {
      id: "links",
      short: "Order of work",
      icon: CalendarDays,
      title: "Jobs that wait for each other",
      text: "Link two jobs and the Gantt chart keeps them in order. It also shows which jobs decide the finish date, and which have room to move.",
      mock: {
        kind: "list",
        title: "Framing, level 3",
        items: [
          { icon: CheckCircle2, title: "Waits for: slab, bay 2", sub: "Starts when it's finished", badge: "LINK", tone: "ready" },
          { icon: Clock, title: "Room to move", sub: "None: it decides the finish", badge: "0 DAYS", tone: "wait" },
          { icon: CalendarDays, title: "Then: rough-in", sub: "Starts the day after", badge: "LINK", tone: "ready" }
        ]
      }
    }
  ],
  rows: [
    {
      kicker: "The week board",
      title: "One board for every crew, every day of the week.",
      text: "Drag a job to another day, or book a crew to it. If something goes wrong, undo it: the button stays there for a moment after every move.",
      ctaLabel: "Open the schedule",
      seed: 21,
      mock: {
        kind: "board",
        title: "This week",
        meta: "3 crews",
        cols: ["MON", "TUE", "WED", "THU"],
        rows: [
          { label: "Concrete 1", cells: ["f1", "f1", null, "f1"] },
          { label: "Framing 2", cells: [null, "f3", "f3", "f3"] },
          { label: "Utility 1", cells: ["f2", null, "f2", null] }
        ]
      }
    },
    {
      kicker: "Double bookings",
      title: "It asks before it books a crew twice.",
      text: "Pick a crew that is already somewhere else that day and BuildFlow tells you where. If you want both, say so: it's booked, and it stays marked.",
      ctaLabel: "See conflicts",
      tab: 1,
      seed: 23,
      mock: {
        kind: "list",
        title: "Concrete 1",
        meta: "Wed",
        items: [
          { icon: AlertTriangle, text: "Already on the deck pour", tag: "Wed", tone: "warn" },
          { icon: Users, text: "Book it anyway?", tag: "You decide" },
          { icon: CheckCircle2, text: "Or pick another crew", tag: "Free" }
        ]
      }
    },
    {
      kicker: "For the crews",
      title: "The plan goes where the crew is.",
      text: "Print a week sheet for each crew, or give them a calendar link: their jobs then show in the calendar on their phone, and change when you change them.",
      ctaLabel: "Open the schedule",
      seed: 25,
      mock: {
        kind: "list",
        title: "Week sheet",
        meta: "Concrete 1",
        items: [
          { icon: CalendarDays, text: "Mon · Deck pour", tag: "7:00" },
          { icon: CalendarDays, text: "Tue · Deck pour", tag: "7:00" },
          { icon: CalendarDays, text: "Thu · Slab", tag: "6:30" }
        ]
      }
    }
  ],
  reasons: [
    {
      label: "The week",
      title: "What is booked, and what isn't.",
      text: "Schedule counts this week's bookings, lists the jobs that still have no crew, and says what is in their way.",
      more: "A change somebody else makes shows up while you look at it.",
      shot: shot("schedule"),
      alt: "The Schedule page with sample jobs"
    },
    {
      label: "The month",
      title: "The same jobs on a calendar.",
      text: "Month shows when jobs start, the milestones and the holidays you've set.",
      more: "Drag a job to another day and it moves on every other view too.",
      shot: shot("month"),
      alt: "The Month calendar with sample jobs"
    },
    {
      label: "By status",
      title: "What is planned, ready, running or blocked.",
      text: "The Kanban board has a column for each, and a job moves when you drag it.",
      more: "Planned, Ready, In Progress, Blocked and Complete.",
      shot: shot("kanban"),
      alt: "The Kanban board with sample jobs"
    },
    {
      label: "The long view",
      title: "Every project on one timeline.",
      text: "The Gantt chart draws the links between jobs and marks the chain that decides the finish.",
      more: "Keep the plan as it is today as a baseline, and see later how far you've moved from it.",
      shot: shot("gantt"),
      alt: "The Gantt chart with sample projects"
    },
    {
      label: "Your old schedule",
      title: "Start from the file you have.",
      text: "Import a Primavera P6 or Microsoft Project file. You see the projects and jobs it found before anything is added.",
      more: "Links between jobs come in as notes, so you draw those again on the Gantt chart.",
      shot: shot("import"),
      alt: "The schedule import, before anything is added"
    }
  ],
  cta: {
    title: "Plan the week on Friday. Run it on Monday.",
    text: "Crews, jobs, materials and the field on one schedule."
  },
  faqs: [
    {
      q: "What counts as a conflict?",
      a: "A crew booked on two jobs the same day, a crew with fewer people than the job needs, materials marked as missing, and a machine that is in maintenance."
    },
    {
      q: "Can we book a crew twice on purpose?",
      a: "Yes. BuildFlow asks first and tells you where the crew already is. If you go ahead, the booking stands and stays marked."
    },
    {
      q: "What happens when the field runs behind?",
      a: "Nothing moves by itself. When the progress doesn't fit the plan any more, BuildFlow works out the new dates, and you accept them or keep the plan."
    },
    {
      q: "Who can change the schedule?",
      a: "Owners and Admins. Members read the whole schedule and post updates from the field."
    },
    PLAN_FAQ,
    START_FAQ
  ]
};

export const FIELD_UPDATES_PAGE_CONTENT: ProductPageContent = {
  id: "field-updates-delayIQs",
  hash: "#field-updates-delayIQs",
  name: "Field Updates & DelayIQs",
  photo: SITE_PHOTOS.building,
  hero: {
    prefix: "The whole field, ",
    phrases: ["on the record.", "written down.", "with photos.", "in one place.", "job by job."],
    sub: "Crews post how far the job is, a note and photos. Delays go on the record with their cause and their days, while there is still time to change the plan.",
    liveLabel: "See Field Updates live",
    boardTitle: "What the week reported",
    board: [
      {
        crew: "Concrete 1",
        dot: "#4285f4",
        days: [{ t: "60%", c: "blue" }, { t: "80%", c: "blue" }, { t: "Rain", c: "amber" }, { t: "100%", c: "blue" }, null]
      },
      {
        crew: "Framing 2",
        dot: "#9b72cb",
        days: [null, { t: "25%", c: "purple" }, { t: "50%", c: "purple" }, { t: "Photos", c: "purple" }, { t: "75%", c: "purple" }]
      },
      {
        crew: "Utility 1",
        dot: "#4bb17a",
        days: [{ t: "40%", c: "green" }, { t: "Waiting", ghost: true }, { t: "75%", c: "green" }, null, { t: "Tie-in", c: "green" }]
      },
      {
        crew: "Finish 3",
        dot: "#e0808a",
        days: [null, { t: "20%", c: "coral" }, null, { t: "55%", c: "coral" }, { t: "Walk", c: "amber" }]
      }
    ]
  },
  features: [
    {
      id: "updates",
      short: "Field updates",
      icon: ClipboardList,
      title: "An update from the site takes a minute",
      text: "Pick the job, say how it's going and how far it is, write a line and send it. The people in the office see it under their bell.",
      mock: {
        kind: "list",
        title: "Field updates",
        items: [
          { icon: HardHat, title: "Deck pour", sub: "80% · poured to line C", badge: "ON TRACK", tone: "ready" },
          { icon: ImagePlus, title: "Framing, level 3", sub: "50% · 4 photos", badge: "ON TRACK", tone: "ready" },
          { icon: AlertTriangle, title: "Trench, north", sub: "Waiting for the locates", badge: "BLOCKED", tone: "risk", alert: true }
        ]
      }
    },
    {
      id: "photos",
      short: "Photos",
      icon: ImagePlus,
      title: "Photos on the job they belong to",
      text: "Up to eight files with each update, 15 MB each. They stay with the job, so nobody has to look for them in a chat.",
      mock: {
        kind: "list",
        title: "With this update",
        items: [
          { icon: ImagePlus, title: "Rebar, line C", sub: "Photo · deck pour", badge: "PHOTO", tone: "ready" },
          { icon: ImagePlus, title: "Finish, bay 2", sub: "Photo · deck pour", badge: "PHOTO", tone: "ready" },
          { icon: ClipboardList, title: "Delivery note", sub: "File · deck pour", badge: "FILE", tone: "wait" }
        ]
      }
    },
    {
      id: "delays",
      short: "Delays",
      icon: ShieldAlert,
      title: "A delay with its cause and its days",
      text: "Weather, materials, labor, equipment and the causes of your own trade. Each delay says how many days it costs and how serious it is.",
      mock: {
        kind: "list",
        title: "DelayIQs",
        items: [
          { icon: CloudSun, title: "Rain on the deck", sub: "2 days · deck pour", badge: "WEATHER", tone: "risk", alert: true },
          { icon: PackageCheck, title: "Anchor bolts late", sub: "1 day · steel", badge: "MATERIAL", tone: "wait" },
          { icon: Wrench, title: "Pump down", sub: "1 day · slab", badge: "EQUIPMENT", tone: "wait" }
        ]
      }
    },
    {
      id: "dates",
      short: "New dates",
      icon: CalendarDays,
      title: "The new finish, worked out for you",
      text: "When the progress doesn't fit the plan, BuildFlow says when the job will be done and which jobs it pushes. You accept it, or keep the plan.",
      mock: {
        kind: "list",
        title: "Deck pour: 60%, planned 80%",
        items: [
          { icon: CalendarDays, title: "Finish: Thu instead of Tue", sub: "At the pace so far", badge: "+2 DAYS", tone: "wait" },
          { icon: Users, title: "Framing starts later", sub: "It waits for the deck", badge: "+2 DAYS", tone: "wait" },
          { icon: CheckCircle2, title: "Accept, or keep the plan", sub: "Nothing has moved yet", badge: "YOU", tone: "ready" }
        ]
      }
    }
  ],
  rows: [
    {
      kicker: "The field log",
      title: "What happened on site, job by job.",
      text: "Every update has its job, its day and the name of the person who posted it. Look it up by project months later.",
      ctaLabel: "Open the field log",
      seed: 21,
      mock: {
        kind: "board",
        title: "Updates",
        meta: "This week",
        cols: ["MON", "TUE", "WED", "THU"],
        rows: [
          { label: "Concrete 1", cells: ["f1", "f1", "f3", "f1"] },
          { label: "Framing 2", cells: [null, "f2", "f2", "f2"] },
          { label: "Utility 1", cells: ["f2", "f3", null, "f2"] }
        ]
      }
    },
    {
      kicker: "Early warning",
      title: "The jobs that are falling behind come first.",
      text: "BuildFlow compares the percent reported with the percent planned. Jobs behind their pace, or not started on their day, are on a list with what each one pushes.",
      ctaLabel: "See new dates",
      tab: 3,
      seed: 24,
      mock: {
        kind: "list",
        title: "Falling behind",
        meta: "3 jobs",
        items: [
          { icon: AlertTriangle, text: "Slab, bay 2", tag: "+3 days", tone: "warn" },
          { icon: AlertTriangle, text: "Rough-in, not started", tag: "+1 day", tone: "warn" },
          { icon: Clock, text: "Pushes framing and drywall", tag: "2 jobs" }
        ]
      }
    },
    {
      kicker: "You decide",
      title: "The plan moves when somebody says yes.",
      text: "A report from the field never changes a date by itself. An Owner or Admin accepts the new dates, or keeps the plan as it is.",
      ctaLabel: "Open the field log",
      seed: 25,
      mock: {
        kind: "list",
        title: "Deck pour",
        meta: "Today",
        items: [
          { icon: TrendingUp, text: "60% done, 80% planned", tag: "+2 days", tone: "warn" },
          { icon: CheckCircle2, text: "Accept the new dates", tag: "You" },
          { icon: Clock, text: "Or keep the plan", tag: "You" }
        ]
      }
    }
  ],
  reasons: [
    {
      label: "From the site",
      title: "Everybody can post an update.",
      text: "Members too. It's a short form in the phone's browser: the job, a status, a note, a percent and photos.",
      more: "It needs a connection. BuildFlow doesn't work offline yet.",
      shot: shot("field"),
      alt: "The Field Updates page with sample reports"
    },
    {
      label: "Delays",
      title: "One log for what cost you days.",
      text: "Each delay has a cause, a number of days, how serious it was and what happened.",
      more: "Take the list along as a CSV file when somebody asks what the weather cost.",
      shot: shot("delays"),
      alt: "The DelayIQs page with sample delays"
    },
    {
      label: "Under the bell",
      title: "The office hears about it.",
      text: "New updates, delays, weather and late deliveries are under one bell, and each opens the right page.",
      more: "A delay also goes to everybody in the workspace by email, if you keep that switched on.",
      shot: shot("notifications"),
      alt: "The notifications panel with sample messages"
    }
  ],
  cta: {
    title: "Know today what happened on site today.",
    text: "Progress, photos and delays on the plan your crews already work to."
  },
  faqs: [
    {
      q: "Does a report from the field move the schedule?",
      a: "Not by itself. BuildFlow works out the new dates and shows them. An Owner or Admin accepts them or keeps the plan."
    },
    {
      q: "What is a DelayIQ?",
      a: "A delay you write down: its cause, the days it costs, how serious it is and what happened. The same page also shows the jobs that are falling behind."
    },
    { q: "How many photos can go with an update?", a: "Up to eight files, 15 MB each." },
    {
      q: "Do crews need their own login?",
      a: "Yes, so every update has a name on it. Invite them as Members: they read the plan and post updates, and can't change the schedule."
    },
    { q: "Does it work without a signal?", a: "No. Posting an update needs a connection." },
    PLAN_FAQ
  ]
};

export const MATERIALS_READINESS_PAGE_CONTENT: ProductPageContent = {
  id: "materials-readiness",
  hash: "#materials-readiness",
  name: "Materials Readiness",
  photo: SITE_PHOTOS.materials,
  hero: {
    prefix: "Know what is ",
    phrases: ["on site.", "on order.", "on its way.", "missing.", "ready to use."],
    sub: "Every delivery with its quantity, its date, its project and where it stands, so you call the supplier before the crew calls you.",
    liveLabel: "See the materials list live",
    boardTitle: "Deliveries this week",
    board: [
      { crew: "Steel", dot: "#4285f4", days: [{ t: "Ordered", ghost: true }, null, { t: "Arrives", c: "blue" }, null, null] },
      { crew: "Rebar", dot: "#4bb17a", days: [{ t: "Ready", c: "green" }, { t: "Used", c: "green" }, null, null, null] },
      { crew: "Duct", dot: "#e0808a", days: [null, { t: "Missing", c: "coral" }, null, null, { t: "New date", c: "amber" }] },
      { crew: "Drywall", dot: "#9b72cb", days: [null, null, null, { t: "Arrives", c: "purple" }, null] }
    ]
  },
  features: [
    {
      id: "status",
      short: "Status",
      icon: PackageCheck,
      title: "Four words for where it stands",
      text: "Ready, Ordered, Waiting on Delivery or Missing. Filter by status or project, or search by name.",
      mock: {
        kind: "list",
        title: "Materials",
        items: [
          { icon: PackageCheck, title: "Structural steel", sub: "24 pieces · Mon", badge: "READY", tone: "ready" },
          { icon: Truck, title: "Rebar #5", sub: "3.2 tons · Wed", badge: "WAITING", tone: "wait" },
          { icon: AlertTriangle, title: "Air handlers", sub: "2 · Fri", badge: "MISSING", tone: "risk", alert: true }
        ]
      }
    },
    {
      id: "attention",
      short: "Needs attention",
      icon: AlertTriangle,
      title: "The ones you have to call about",
      text: "Needs attention shows what is missing or late to arrive, and the machines in the shop, in one view.",
      mock: {
        kind: "list",
        title: "Needs attention",
        items: [
          { icon: AlertTriangle, title: "Air handlers", sub: "Friday's delivery", badge: "MISSING", tone: "risk", alert: true },
          { icon: Clock, title: "Rebar #5", sub: "Wednesday's delivery", badge: "WAITING", tone: "wait" },
          { icon: Wrench, title: "Excavator 320", sub: "In the shop", badge: "MAINTENANCE", tone: "risk" }
        ]
      }
    },
    {
      id: "line",
      short: "One line each",
      icon: Boxes,
      title: "Quantity, date and project on every line",
      text: "Write the quantity the way you order it. When the supplier moves the date, change it, and everybody sees the new one.",
      mock: {
        kind: "list",
        title: "Rebar #5",
        items: [
          { icon: Boxes, title: "3.2 tons", sub: "Written the way you order it", badge: "QUANTITY", tone: "ready" },
          { icon: CalendarDays, title: "Wednesday", sub: "The day it should arrive", badge: "DATE", tone: "ready" },
          { icon: Building2, title: "Parking deck", sub: "The project it's for", badge: "PROJECT", tone: "ready" }
        ]
      }
    },
    {
      id: "schedule",
      short: "On the schedule",
      icon: CalendarDays,
      title: "Missing materials show on the job",
      text: "A job whose materials are marked as missing carries a warning on the Schedule, and the warning opens the list.",
      mock: {
        kind: "list",
        title: "Schedule",
        items: [
          { icon: AlertTriangle, title: "Mechanical rough-in", sub: "Materials missing", badge: "WARNING", tone: "risk", alert: true },
          { icon: Warehouse, title: "Opens the Inventory", sub: "On the materials", badge: "1 CLICK", tone: "ready" }
        ]
      }
    }
  ],
  rows: [
    {
      kicker: "One list",
      title: "Every delivery, in one list.",
      text: "Materials sit in the Inventory beside your equipment. See one project, one status, or all of it.",
      ctaLabel: "Open the Inventory",
      seed: 21,
      mock: {
        kind: "list",
        title: "Inventory",
        meta: "Materials",
        items: [
          { icon: PackageCheck, text: "Structural steel", tag: "Ready" },
          { icon: Truck, text: "Rebar #5", tag: "Waiting", tone: "warn" },
          { icon: AlertTriangle, text: "Air handlers", tag: "Missing", tone: "warn" }
        ]
      }
    },
    {
      kicker: "On your Home page",
      title: "How much of it is there.",
      text: "Home counts your lines by status, and opens the list when you click it.",
      ctaLabel: "See the statuses",
      tab: 0,
      seed: 23,
      mock: {
        kind: "bars",
        title: "Materials",
        meta: "By status",
        rows: [
          { label: "Ready", pct: 80 },
          { label: "Ordered", pct: 45 },
          { label: "Waiting", pct: 30 },
          { label: "Missing", pct: 12 }
        ]
      }
    }
  ],
  reasons: [
    {
      label: "The list",
      title: "What is there, and what isn't.",
      text: "One line for each delivery, with a status anybody can read.",
      more: "Sort by status and the ones you have to chase come first.",
      shot: shot("materials"),
      alt: "The Inventory page with sample materials"
    },
    {
      label: "The job",
      title: "The crew isn't sent to an empty site.",
      text: "Missing materials show as a warning on the job, on the page where you plan it.",
      more: "It's a warning, not a lock: the job stays on the schedule until you move it.",
      shot: shot("alerts"),
      alt: "The Schedule page: sample jobs without a crew, the warnings, and which crews have room"
    },
    {
      label: "Home",
      title: "The first thing you see in the morning.",
      text: "Home has your materials by status next to the weather and the week's jobs.",
      more: "Turn cards off that you don't use.",
      shot: shot("weather"),
      alt: "BuildFlow's Home page: the week's weather and the materials by status, with sample jobs"
    }
  ],
  cta: { title: "Call the supplier first.", text: "Every delivery with its date and its status, beside the jobs that need it." },
  faqs: [
    {
      q: "Does BuildFlow order materials?",
      a: "No. Keep ordering the way you do. BuildFlow keeps the line itself: name, quantity, delivery date, project and status."
    },
    {
      q: "Does a missing delivery take the job off the schedule?",
      a: "No. The job gets a warning and stays where it is until you move it."
    },
    { q: "Who can change a line?", a: "Owners and Admins. Members see the list." },
    { q: "Can we take the list along?", a: "Yes. Export writes what you're looking at to a CSV file." },
    PLAN_FAQ
  ]
};

export const EQUIPMENT_TRACKING_PAGE_CONTENT: ProductPageContent = {
  id: "equipment-tracking",
  hash: "#equipment-tracking",
  name: "Equipment Tracking",
  photo: SITE_PHOTOS.machine,
  hero: {
    prefix: "Know which machine is ",
    phrases: ["free.", "in use.", "in the shop.", "on which job.", "in the yard."],
    sub: "Every machine with its type, its project and whether it is free, so nobody promises the crane that is in the shop.",
    liveLabel: "See the equipment list live",
    boardTitle: "Machines this week",
    board: [
      {
        crew: "Tower crane",
        dot: "#4285f4",
        days: [
          { t: "In use", c: "blue" },
          { t: "In use", c: "blue" },
          { t: "In use", c: "blue" },
          { t: "In use", c: "blue" },
          { t: "In use", c: "blue" }
        ]
      },
      { crew: "Excavator", dot: "#e0808a", days: [{ t: "Shop", c: "coral" }, { t: "Shop", c: "coral" }, null, null, null] },
      { crew: "Pump", dot: "#9b72cb", days: [null, { t: "In use", c: "purple" }, { t: "In use", c: "purple" }, null, null] },
      { crew: "Truck 8", dot: "#4bb17a", days: [{ t: "Free", ghost: true }, null, null, null, null] }
    ]
  },
  features: [
    {
      id: "free",
      short: "What's free",
      icon: CheckCircle2,
      title: "Available, in use or in the shop",
      text: "Three states, set by a person. Filter to Available and you see what you can send.",
      mock: {
        kind: "list",
        title: "Equipment",
        items: [
          { icon: Truck, title: "Utility truck 8", sub: "Truck", badge: "AVAILABLE", tone: "ready" },
          { icon: HardHat, title: "Tower crane 2", sub: "Crane", badge: "IN USE", tone: "wait" },
          { icon: Wrench, title: "Excavator 320", sub: "Excavator", badge: "MAINTENANCE", tone: "risk", alert: true }
        ]
      }
    },
    {
      id: "where",
      short: "Which project",
      icon: Building2,
      title: "Which project has which machine",
      text: "Each machine shows its project, or that it has none. Pick a project and see everything it has.",
      mock: {
        kind: "list",
        title: "By project",
        items: [
          { icon: HardHat, title: "Tower crane 2", sub: "Harborview", badge: "IN USE", tone: "wait" },
          { icon: HardHat, title: "Concrete pump 2", sub: "Parking deck", badge: "IN USE", tone: "wait" },
          { icon: Truck, title: "Utility truck 8", sub: "No project", badge: "AVAILABLE", tone: "ready" }
        ]
      }
    },
    {
      id: "shop",
      short: "In the shop",
      icon: Wrench,
      title: "A machine in the shop never looks free",
      text: "Set it to Maintenance and it goes to Needs attention, beside the deliveries you have to chase.",
      mock: {
        kind: "list",
        title: "Needs attention",
        items: [
          { icon: Wrench, title: "Excavator 320", sub: "In the shop", badge: "MAINTENANCE", tone: "risk", alert: true },
          { icon: AlertTriangle, title: "Air handlers", sub: "Friday's delivery", badge: "MISSING", tone: "risk" }
        ]
      }
    },
    {
      id: "schedule",
      short: "On the schedule",
      icon: CalendarDays,
      title: "The job that needs it knows",
      text: "A job whose machine is in maintenance carries a warning on the Schedule.",
      mock: {
        kind: "list",
        title: "Schedule",
        items: [
          { icon: AlertTriangle, title: "Trench, north", sub: "Its excavator is in the shop", badge: "WARNING", tone: "risk", alert: true },
          { icon: Warehouse, title: "Opens the Inventory", sub: "On the equipment", badge: "1 CLICK", tone: "ready" }
        ]
      }
    }
  ],
  rows: [
    {
      kicker: "One list",
      title: "The whole yard in one list.",
      text: "Name, type, status and project. Add a machine in a few seconds, and change its project when it moves.",
      ctaLabel: "Open the Inventory",
      seed: 21,
      mock: {
        kind: "list",
        title: "Inventory",
        meta: "Equipment",
        items: [
          { icon: HardHat, text: "Tower crane 2", tag: "In use" },
          { icon: Truck, text: "Utility truck 8", tag: "Available" },
          { icon: AlertTriangle, text: "Excavator 320", tag: "Maintenance", tone: "warn" }
        ]
      }
    },
    {
      kicker: "What's spare",
      title: "Find the machine that is standing around.",
      text: "Filter to the machines without a project and you have everything that is spare.",
      ctaLabel: "See projects",
      tab: 1,
      seed: 24,
      mock: {
        kind: "list",
        title: "No project",
        meta: "2 machines",
        items: [
          { icon: Truck, text: "Utility truck 8", tag: "Available" },
          { icon: Wrench, text: "Boom lift 4", tag: "Available" }
        ]
      }
    }
  ],
  reasons: [
    {
      label: "The list",
      title: "Know what is free before you promise it.",
      text: "One line for each machine, with its status and the project it's on.",
      more: "Sort by status or project, or search by name and type.",
      shot: shot("equipment"),
      alt: "The Inventory page with sample equipment"
    },
    {
      label: "The job",
      title: "The warning is where you plan.",
      text: "When a job's machine goes into the shop, the job says so on the Schedule.",
      more: "It's a warning, not a lock. You decide whether the job moves.",
      shot: shot("alerts"),
      alt: "The Schedule page: sample jobs without a crew, the warnings, and which crews have room"
    },
    {
      label: "Reports",
      title: "How busy the machines are.",
      text: "Reports has a number for equipment utilization beside the one for your crews.",
      more: "It is worked out from each machine's status.",
      shot: shot("reports"),
      alt: "The Reports page with sample numbers"
    }
  ],
  cta: { title: "Keep the iron moving.", text: "Every machine, its project and its status, beside the jobs that need it." },
  faqs: [
    {
      q: "Does it show where a machine is on a map?",
      a: "No. It shows which project a machine is on. Change the project when the machine moves."
    },
    {
      q: "Can a machine be booked twice?",
      a: "Machines aren't booked by the day, so BuildFlow won't catch that. You see which ones are already in use, and where."
    },
    {
      q: "Does it keep service dates?",
      a: "No. A machine is available, in use or in maintenance. Service dates and inspections aren't in BuildFlow."
    },
    { q: "Can we take the list along?", a: "Yes. Export writes what you're looking at to a CSV file." },
    PLAN_FAQ
  ]
};

export const PRODUCTION_REPORTS_PAGE_CONTENT: ProductPageContent = {
  id: "production-reports",
  hash: "#production-reports",
  name: "Production Reports",
  photo: SITE_PHOTOS.charts,
  hero: {
    prefix: "The whole job, ",
    phrases: ["in numbers.", "on one page.", "month by month.", "crew by crew.", "next to the plan."],
    sub: "Planned and actual hours, the work that is waiting and how busy the crews are, made from the schedule you already keep.",
    liveLabel: "See Reports live",
    boardTitle: "The week behind the numbers",
    board: [
      {
        crew: "Concrete 1",
        dot: "#4285f4",
        days: [{ t: "48 h", c: "blue" }, { t: "48 h", c: "blue" }, null, { t: "48 h", c: "blue" }, null]
      },
      {
        crew: "Framing 2",
        dot: "#9b72cb",
        days: [null, { t: "32 h", c: "purple" }, { t: "32 h", c: "purple" }, { t: "32 h", c: "purple" }, null]
      },
      {
        crew: "Utility 1",
        dot: "#4bb17a",
        days: [{ t: "40 h", c: "green" }, null, { t: "40 h", c: "green" }, null, { t: "40 h", c: "green" }]
      },
      { crew: "Finish 3", dot: "#e0808a", days: [null, { t: "24 h", c: "coral" }, null, { t: "24 h", c: "coral" }, null] }
    ]
  },
  features: [
    {
      id: "numbers",
      short: "Six numbers",
      icon: LineChart,
      title: "Six numbers at the top",
      text: "Jobs finished on time, how far the running ones are off, crew and equipment utilization, labor hours and backlog.",
      mock: {
        kind: "list",
        title: "Reports",
        items: [
          { icon: CheckCircle2, title: "On time", sub: "Jobs finished by their date", badge: "RATE", tone: "ready" },
          { icon: Users, title: "Crew utilization", sub: "Booked against possible", badge: "RATE", tone: "ready" },
          { icon: Clock, title: "Backlog", sub: "Work still to do", badge: "DAYS OR $", tone: "wait" }
        ]
      }
    },
    {
      id: "hours",
      short: "Plan and reality",
      icon: TrendingUp,
      title: "The plan beside what happened",
      text: "Planned hours and actual hours, month by month. The actual ones come from the jobs the field has reported on.",
      mock: {
        kind: "bars",
        title: "Hours · planned and actual",
        rows: [
          { label: "Planned", pct: 90, cls: "" },
          { label: "Actual", pct: 74, cls: "warn" }
        ]
      }
    },
    {
      id: "crews",
      short: "Crews",
      icon: Users,
      title: "How busy each crew is",
      text: "Your busiest crews on one chart, so you see who has no room left before you book them again.",
      mock: {
        kind: "bars",
        title: "Crew efficiency",
        rows: [
          { label: "Concrete 1", pct: 88, cls: "" },
          { label: "Framing 2", pct: 81, cls: "" },
          { label: "Utility 1", pct: 64, cls: "" }
        ]
      }
    },
    {
      id: "export",
      short: "Take it along",
      icon: Download,
      title: "A file for the meeting",
      text: "Pick the last quarter, the last six months or the year to date, and take the report away as a CSV file.",
      mock: {
        kind: "list",
        title: "Export",
        tabs: ["Last 6 Months", "Last Quarter", "Year to Date"],
        items: [{ icon: Download, title: "The report as a CSV file", sub: "Opens in a spreadsheet", badge: "CSV", tone: "ready" }]
      }
    }
  ],
  rows: [
    {
      kicker: "Backlog",
      title: "See the months that are already full.",
      text: "The hours still to do, laid out over the months they are planned for. You see the crunch coming, and the gap.",
      ctaLabel: "Open Reports",
      seed: 21,
      mock: {
        kind: "bars",
        title: "Backlog",
        meta: "Hours by month",
        rows: [
          { label: "Jan", pct: 92 },
          { label: "Feb", pct: 74 },
          { label: "Mar", pct: 41 },
          { label: "Apr", pct: 18 }
        ]
      }
    },
    {
      kicker: "Mondays",
      title: "The week in your inbox.",
      text: "On Monday morning BuildFlow sends a short email: which jobs moved since the Monday before, which crews are newly booked twice and which milestones slipped.",
      ctaLabel: "See the numbers",
      tab: 0,
      seed: 24,
      mock: {
        kind: "list",
        title: "Your week",
        meta: "Monday",
        items: [
          { icon: CalendarDays, text: "Jobs that moved", tag: "4" },
          { icon: AlertTriangle, text: "Crews booked twice", tag: "1 new", tone: "warn" },
          { icon: Clock, text: "Milestones that slipped", tag: "1" }
        ]
      }
    }
  ],
  reasons: [
    {
      label: "One page",
      title: "Nobody has to put it together.",
      text: "The report is made from your jobs, crews and field updates each time you open it.",
      more: "A job nobody has reported on counts no actual hours, so report progress if you want to rely on them.",
      shot: shot("reports"),
      alt: "The Reports page with sample numbers"
    },
    {
      label: "Projects",
      title: "Every project with how far it is.",
      text: "The Projects page shows progress, dates and the contract value side by side.",
      more: "It has an export of its own.",
      shot: shot("projects"),
      alt: "The Projects page with sample projects"
    },
    {
      label: "Crew hours",
      title: "With TimeCard, the real hours too.",
      text: "Everybody puts in their own time, an Owner or Admin approves the week, and you export it for payroll.",
      more: "TimeCard is an extra on Free and Pro, and part of Business and Enterprise.",
      shot: shot("timecard"),
      alt: "The TimeCard page with sample hours"
    }
  ],
  cta: { title: "Walk into the meeting with the numbers.", text: "Hours, backlog and crews, from the plan your crews already work to." },
  faqs: [
    {
      q: "Do we have to enter anything for a report?",
      a: "No. It's made from the jobs on your schedule and the progress the field reports."
    },
    {
      q: "Where do the actual hours come from?",
      a: "From the days a job has been running, the hours it works and the people it needs. They are worked out, not clocked. For clocked hours there is TimeCard."
    },
    {
      q: "Can we get a PDF?",
      a: "Not yet. Reports export as CSV files, which open in any spreadsheet."
    },
    { q: "How far ahead does the backlog go?", a: "Three months, six months or the rest of the year, depending on the period you pick." },
    PLAN_FAQ
  ]
};
