/**
 * Everything the landing page says, and everywhere it links.
 *
 * The page is laid out on linear.app/homepage (2026-09-27): header, hero, logo row, the platform
 * section, four feature sections, changelog, closing call to action and footer. The words are
 * BuildFlow's own; none of Linear's copy is reused.
 *
 * Only what the program does today is said here (2026-12-31): no customers, quotes or numbers that
 * don't exist, and no page for something BuildFlow can't do.
 *
 * Every `hash` is a route in App.tsx's `welcomeRoutes`. tests/landing-page.test.tsx reads this
 * file and that table and fails on a link that goes nowhere, because a hash SPA gives no other
 * sign of one: the URL changes and the page stays put.
 */

import { ACCOUNT_CALENDARS_ON, MAC_PAGE_SHOWN, MAIN_CTA } from "./cta";

/** A link to one of the marketing pages. */
export type LandingLink = { label: string; hash: string };

/** The Mac app's page, in the menu and the footer once it is part of the launch (./cta.ts). */
const MAC_LINKS: LandingLink[] = MAC_PAGE_SHOWN ? [{ label: "BuildFlow for Mac", hash: "#mac" }] : [];

/** One column of a drawer category: a heading over its links. */
export type DrawerColumn = { title: string; links: LandingLink[] };

/** A category of the top drawer navigation: its button in the bar and its panel in the drawer. */
export type DrawerCategory = {
  /** The panel key (`data-menu` / `data-panel`). "menu" is reserved for the phone list. */
  id: string;
  label: string;
  /** Two or three columns, drawn left to right. */
  columns: DrawerColumn[];
};

/** A feature named in a section's "Features" row; clicking it opens its details sheet. */
export type LandingFeature = {
  name: string;
  summary: string;
  /** The line under the sheet's picture. */
  caption: string;
  details: Array<[label: string, value: string]>;
  /** Where "Learn more" in the sheet goes. */
  link: LandingLink;
};

/** How a section's picture is composed, after the reference's own compositions. */
export type LandingVisual = "board" | "timeline" | "cards" | "review";

export type LandingSection = {
  id: string;
  /** The heading, as its two lines. */
  title: [string, string];
  description: string;
  link: LandingLink;
  visual: LandingVisual;
  features: LandingFeature[];
};

/**
 * The Platform section's pictures, from how many features each category has: its clip
 * (`platform-<category>`, an .mp4 with a `-poster` first frame) and a still per feature
 * (`platform-<category>-<n>`, a .webp), all in client/public/landing/platform/.
 */
function platformMedia(features: Record<string, number>) {
  const media: Record<string, string> = {};
  for (const [id, count] of Object.entries(features)) {
    media[`platform-${id}`] = `/landing/platform/platform-${id}.mp4`;
    media[`platform-${id}-poster`] = `/landing/platform/platform-${id}-poster.jpg`;
    for (let n = 1; n <= count; n++) media[`platform-${id}-${n}`] = `/landing/platform/platform-${id}-${n}.webp`;
  }
  return media;
}

/**
 * The pictures and videos, by slot. Every one is the real program with its sample data (2026-12-31).
 * An empty slot draws a blank white picture in its place, so none is left empty; to change one, give
 * its slot another path under `client/public`: an image, or an .mp4/.webm for a video.
 *
 * The slots: hero · platform-<category> and platform-<category>-<n> (the Platform section) ·
 * <section>-list and <section>-detail, or warnings-1 … warnings-4 (the feature sections) · and
 * feature-<name> for each details sheet (e.g. feature-crew-scheduling).
 */
const program = (name: string) => `/landing/program/${name}.webp`;
export const LANDING_MEDIA: Partial<Record<string, string>> = {
  // Someone at work in the program: Home, a job carried from Ready to In Progress on the Kanban, the Gantt chart.
  // 2400×1310 (the frame's 11:6), looping. The poster is its first frame, shown until it plays and to
  // people who asked for less motion. How to film it again: docs/plans/launch/tools/honest-site/.
  hero: "/landing/hero-demo.mp4",
  "hero-poster": "/landing/hero-demo-poster.jpg",
  // each category's clip is someone doing that part of the job, looping; each feature's picture is that screen
  ...platformMedia({ plan: 4, field: 4, warn: 4, resources: 3, workspace: ACCOUNT_CALENDARS_ON ? 4 : 3 }),
  // the feature sections
  "scheduling-list": program("schedule"),
  "scheduling-detail": program("part-job"),
  "field-list": program("field"),
  "field-detail": program("part-progress"),
  "warnings-1": program("part-weather"),
  "warnings-2": program("part-early"),
  "warnings-3": program("part-bell"),
  "warnings-4": program("part-changed"),
  "reports-list": program("part-reports"),
  "reports-detail": program("part-materials"),
  // the details sheets
  "feature-crew-scheduling": program("schedule"),
  "feature-month-calendar": program("month"),
  "feature-gantt-chart": program("gantt"),
  "feature-time-cards": program("timecard"),
  "feature-schedule-import": program("import"),
  "feature-field-updates": program("field"),
  "feature-progress-check": program("part-progress"),
  "feature-notifications": program("notifications"),
  "feature-weatheriq": program("weather"),
  "feature-delayiq": program("delays"),
  "feature-weekly-digest": program("part-changed"),
  "feature-materials-readiness": program("materials"),
  "feature-equipment-tracking": program("equipment"),
  "feature-production-reports": program("reports"),
  "feature-integrations": program("import")
};

/**
 * The top drawer navigation's categories (2026-09-27). Between them they reach every page the
 * site has, so the bar needs nothing else but Log in and the main button (./cta.ts).
 */
export const DRAWER_CATEGORIES: DrawerCategory[] = [
  {
    id: "product",
    label: "Product",
    columns: [
      {
        title: "Product",
        links: [
          { label: "Crew Scheduling", hash: "#crew-scheduling" },
          { label: "Field Updates & DelayIQs", hash: "#field-updates-delayIQs" },
          { label: "Weather", hash: "#weather-integration" },
          { label: "DelayIQ Detection", hash: "#delayIQ-detection" },
          { label: "Materials Readiness", hash: "#materials-readiness" },
          { label: "Equipment Tracking", hash: "#equipment-tracking" },
          { label: "Production Reports", hash: "#production-reports" },
          ...MAC_LINKS
        ]
      },
      {
        title: "Quick Links",
        links: [
          { label: "Product overview", hash: "#overview" },
          { label: "Integrations", hash: "#integrations" },
          { label: "Updates", hash: "#updates" }
        ]
      },
      {
        title: "Plans",
        links: [
          { label: "Free", hash: "#free-plan" },
          { label: "Pro", hash: "#pro-plan" },
          { label: "Business", hash: "#business-plan" },
          { label: "Enterprise", hash: "#enterprise-plan" },
          { label: "Compare plans", hash: "#compare-plans" }
        ]
      }
    ]
  },
  {
    id: "resources",
    label: "Resources",
    columns: [
      {
        title: "Resources",
        links: [
          { label: "Help Center", hash: "#help-center" },
          { label: "Templates", hash: "#templates" },
          { label: "Updates", hash: "#updates" }
        ]
      },
      {
        title: "Solutions",
        links: [
          { label: "Scheduling", hash: "#solutions-schedule" },
          { label: "Field updates", hash: "#solutions-field-updates-delayIQs" },
          { label: "Reports", hash: "#solutions-reports" }
        ]
      },
      {
        title: "By company size",
        links: [
          { label: "Startups", hash: "#solutions-startups" },
          { label: "Small businesses", hash: "#solutions-small-businesses" },
          { label: "Enterprise", hash: "#solutions-enterprise" }
        ]
      }
    ]
  },
  {
    id: "company",
    label: "Company",
    columns: [
      {
        title: "Company",
        links: [
          { label: "About", hash: "#about" },
          { label: "Company overview", hash: "#company-overview" }
        ]
      },
      {
        title: "Connect",
        links: [
          { label: "Contact sales", hash: "#contact-sales" },
          { label: "Security", hash: "#security" }
        ]
      }
    ]
  }
];

export const HERO = {
  title: ["The construction scheduling", "system for crews and the field"] as [string, string],
  sub: "One board for booking crews, planning jobs and keeping every site on schedule.",
  news: { tag: "New", label: "What was added", hash: "#updates" }
};

export const LOGO_CAPTION = "Made for general contractors, specialty trades and field crews";

/** What the carousel above that caption lists (its accessible name): BuildFlow's own trade list. */
export const COMPANIES_LABEL = "Kinds of companies BuildFlow is made for";

/** The Platform section's opening statement: the lead in ink, the rest in grey. */
export const INTRO = {
  lead: "One schedule for the office and the field.",
  rest: "BuildFlow keeps every job, crew and delivery on one plan, so the office and the site look at the same day."
};

/** One feature in the Platform section: a caption over a picture. */
export type PlatformFeature = { title: string; text: string };

/**
 * One of the Platform section's categories: its name in the side list, its statement, what its
 * clip shows (the video's accessible name) and its features.
 */
export type PlatformCategory = { id: string; nav: string; title: string; text: string; clip: string; features: PlatformFeature[] };

/**
 * The Platform section (2026-09-28, after Attio's): every feature BuildFlow has, in five categories.
 * Each category's clip is `platform-<category>` in LANDING_MEDIA, each feature's picture `platform-<category>-<n>`.
 */
export const PLATFORM: { eyebrow: string; categories: PlatformCategory[] } = {
  eyebrow: "Platform",
  categories: [
    {
      id: "plan",
      nav: "Plan the schedule",
      title: "Every crew on the right job.",
      text: "See the whole plan on one page, then open it the way you think about it: by day, by status or on a timeline.",
      clip: "On the Month calendar, a job is dragged two days later, then opened in its job panel",
      features: [
        { title: "Schedule overview.", text: "Status, alerts, crew availability and the jobs still to book, together on one page." },
        { title: "Month calendar.", text: "Every job on the month. Click an empty day to add work there, or drag a job to its new date." },
        {
          title: "Kanban by status.",
          text: "Planned, Ready, In Progress, Blocked, Complete. Move a card along and the job's status moves with it."
        },
        {
          title: "Gantt chart.",
          text: "Every job as a bar, grouped by project, with the critical path and a baseline to measure the plan against."
        }
      ]
    },
    {
      id: "field",
      nav: "Run the field",
      title: "Hear from the jobsite the same day.",
      text: "Check-ins, photos and progress go on the job they belong to, from any phone with a browser.",
      clip: "A field update posted with its percent complete, which then joins the Field Updates list",
      features: [
        { title: "Field updates.", text: "Crews check in with progress, photos and notes, straight from the site." },
        {
          title: "The job panel.",
          text: "Open any job for its crews, progress, materials and weather, and change its dates or status right there."
        },
        {
          title: "Time cards.",
          text: "Members put in their own hours. Owners and admins approve each person's week, or reopen it for a fix."
        },
        {
          title: "Progress that moves the plan.",
          text: "Report a percent complete and BuildFlow works out the new finish and what it pushes. You accept it, or keep the plan."
        }
      ]
    },
    {
      id: "warn",
      nav: "Catch delays early",
      title: "Know before it slips.",
      text: "BuildFlow watches the plan, the weather and the field, and says what is at risk while there is still time to act.",
      clip: "WeatherIQ's week on the Dashboard, and two jobs at weather risk opened one after the other",
      features: [
        { title: "DelayIQ.", text: "Flags the jobs trending behind, early enough to do something about it." },
        { title: "WeatherIQ.", text: "Reads the week's forecast at your job sites and marks the job days the weather reaches." },
        {
          title: "Schedule status.",
          text: "Ahead or behind, the forecast finish, and a snapshot of the plan every week to compare against."
        },
        {
          title: "Notifications.",
          text: "New bookings, double-bookings, deliveries and delays under one bell, each opening straight to its record."
        }
      ]
    },
    {
      id: "resources",
      nav: "Materials & equipment",
      title: "See what is ready.",
      text: "Every delivery and every machine in one list, so the office can see what is there and what still needs chasing.",
      clip: "The Inventory list shown as materials, as items needing attention and as equipment, then searched",
      features: [
        { title: "Materials readiness.", text: "Quantity, delivery date, project and status for every material line." },
        { title: "Equipment tracking.", text: "What is free to send, what is in use and what is in the shop." },
        {
          title: "Production reports.",
          text: "Planned and actual hours, backlog and utilization for the weekly review, with a CSV file to take away."
        }
      ]
    },
    {
      id: "workspace",
      nav: "Make it yours",
      title: "Built around your trade.",
      text: "BuildFlow sets itself up for the work you do and fits the way your team already works.",
      clip: "Trades picked one after another at signup, with the workspace preview beside them",
      features: [
        {
          title: "Trade profiles.",
          text: "Fourteen trades, from asphalt to painting, each with its own crews, phases and reasons for delay."
        },
        { title: "A dashboard you arrange.", text: "Add, move and reset its sections until the morning view is yours." },
        { title: "Workspaces and roles.", text: "One login for every company you work with, with Owner, Admin and Member access." },
        // only once Google's and Microsoft's sign-ins are set up (./cta.ts)
        ...(ACCOUNT_CALENDARS_ON
          ? [
              {
                title: "Your meetings beside the work.",
                text: "Connect your own Google or Outlook calendar and the day's meetings show on Home. BuildFlow only reads them."
              }
            ]
          : [])
      ]
    }
  ]
};

export const FEATURE_SECTIONS: LandingSection[] = [
  {
    id: "scheduling",
    title: ["Scheduling", "and dispatch"],
    description:
      "Book crews to jobs on one plan, and look at it by month, by status or on a timeline. If a crew is already booked that day, BuildFlow asks before it books them twice.",
    link: { label: "Learn more", hash: "#crew-scheduling" },
    visual: "board",
    features: [
      {
        name: "Crew Scheduling",
        summary:
          "Every job with its crews, its days and what is in the way: a double-booking, a crew that is too small, materials that aren’t there, a machine in the shop. Move a job and everyone who has the schedule open sees it move.",
        caption: "The Schedule page",
        details: [
          ["Views", "Schedule, Month, Kanban and Gantt"],
          ["Flags", "Double-bookings, small crews, missing materials, machines in the shop"],
          ["Undo", "Right after a move, with one press"]
        ],
        link: { label: "Crew Scheduling", hash: "#crew-scheduling" }
      },
      {
        name: "Month calendar",
        summary:
          "Every job on a month you can drag across. Click an empty day to add work, or drag a job to its new date and its crews go along.",
        caption: "Month",
        details: [
          ["Adds", "Click any day to add a job"],
          ["Moves", "Drag a job to a new date"],
          ["Shows", "Milestones and holidays too"]
        ],
        link: { label: "Crew Scheduling", hash: "#crew-scheduling" }
      },
      {
        name: "Gantt chart",
        summary: "Every job as a bar on one timeline, by project, with the links between jobs and the chain that decides the finish date.",
        caption: "Gantt",
        details: [
          ["Shows", "Links between jobs, the critical path and a saved baseline"],
          ["Moves", "Drag a bar, or an edge to change its dates"]
        ],
        link: { label: "Crew Scheduling", hash: "#crew-scheduling" }
      },
      {
        name: "Time Cards",
        summary:
          "Members put in their own hours for the week. Owners and admins look at each person’s time, then approve it or reopen it for a fix.",
        caption: "TimeCard",
        details: [
          ["Entered by", "Each member, for their own week"],
          ["Approved by", "Owners and admins, person by person"],
          ["Available", "As an add-on, and with Business and Enterprise"]
        ],
        link: { label: "Plans", hash: "#compare-plans" }
      },
      {
        name: "Schedule import",
        summary:
          "Bring in a Primavera P6 or Microsoft Project file. BuildFlow shows what it found first, and turns it into projects and jobs when you say so.",
        caption: "Import schedule, on the Projects page",
        details: [
          ["From Primavera P6", "An .xer file"],
          ["From Microsoft Project", "An XML file"]
        ],
        link: { label: "Integrations", hash: "#integrations" }
      }
    ]
  },
  {
    id: "field",
    title: ["Field updates", "and progress"],
    description:
      "Crews report from the site with a note, photos and how far the job is. When the numbers and the plan disagree, you decide which one moves.",
    link: { label: "Learn more", hash: "#field-updates-delayIQs" },
    visual: "timeline",
    features: [
      {
        name: "Field Updates",
        summary:
          "Everyone on the team can post from the jobsite with a status, a note, photos and a percent complete. Each update goes on the job it belongs to.",
        caption: "Field Updates",
        details: [
          ["Takes", "A status, a note, photos and a percent"],
          ["Goes on", "The job’s own record"]
        ],
        link: { label: "Field Updates & DelayIQs", hash: "#field-updates-delayIQs" }
      },
      {
        name: "Progress check",
        summary:
          "A reported percent that doesn’t fit the plan is worked out for you: the new finish, and the jobs it pushes. Nothing moves until you accept it.",
        caption: "A report that disagrees with the plan",
        details: [
          ["Works out", "The new finish and what it pushes"],
          ["You choose", "Accept the new dates, or keep the plan"]
        ],
        link: { label: "Field Updates & DelayIQs", hash: "#field-updates-delayIQs" }
      },
      {
        name: "Notifications",
        summary:
          "Field updates, bookings, deliveries, inspections, delays and weather under one bell. Click one and it opens the record it is about.",
        caption: "Notifications",
        details: [
          ["In the program", "Everything under one bell, with a search"],
          ["By email", "New bookings, double-bookings and delays"]
        ],
        link: { label: "Field Updates & DelayIQs", hash: "#field-updates-delayIQs" }
      }
    ]
  },
  {
    id: "warnings",
    title: ["Weather and", "early warnings"],
    description:
      "BuildFlow holds the plan against the week’s forecast and the progress so far, and says which jobs to look at first. It never moves one by itself.",
    link: { label: "Learn more", hash: "#delayIQ-detection" },
    visual: "cards",
    features: [
      {
        name: "WeatherIQ",
        summary:
          "Reads the week’s forecast at your job sites and shows the job days that rain, wind, heat or cold will reach during working hours. Keep the day, or call it off.",
        caption: "WeatherIQ, on Home",
        details: [
          ["Reads", "Seven days, at each site"],
          ["Flags", "Job days the weather reaches in working hours"],
          ["A called-off day", "Frees the crews and shows on every schedule page"]
        ],
        link: { label: "Weather", hash: "#weather-integration" }
      },
      {
        name: "DelayIQ",
        summary:
          "Compares the work reported with the work planned, and lists the jobs that are falling behind or haven’t started, with what each one pushes.",
        caption: "Early warning, on DelayIQs",
        details: [
          ["Watches", "Progress against the plan, and missed starts"],
          ["Shows", "The likely finish, and the jobs it pushes"]
        ],
        link: { label: "DelayIQ Detection", hash: "#delayIQ-detection" }
      },
      {
        name: "Weekly digest",
        summary:
          "What changed since last week: jobs that moved, new double-bookings and milestones that slipped. It is on the Schedule page, and goes out by email on Monday morning.",
        caption: "What changed this week",
        details: [
          ["Lists", "Moved jobs, new conflicts, slipped milestones"],
          ["Sent", "By email, on Monday morning"]
        ],
        link: { label: "Crew Scheduling", hash: "#crew-scheduling" }
      }
    ]
  },
  {
    id: "reports",
    title: ["Materials, equipment", "and reports"],
    description:
      "Know what has been delivered, which machines are free to send and how the hours compare with the plan, without chasing a spreadsheet.",
    link: { label: "Learn more", hash: "#production-reports" },
    visual: "review",
    features: [
      {
        name: "Materials Readiness",
        summary:
          "Every material line with its quantity, delivery date, project and status, so the office can see what is ready and what still needs chasing.",
        caption: "Materials, on Inventory",
        details: [["Tracks", "Quantity, delivery date, project and status"]],
        link: { label: "Materials Readiness", hash: "#materials-readiness" }
      },
      {
        name: "Equipment Tracking",
        summary: "Every machine with its type, status and project, so you know what is free to send and what is in the shop.",
        caption: "Equipment, on Inventory",
        details: [["Tracks", "Type, status and project"]],
        link: { label: "Equipment Tracking", hash: "#equipment-tracking" }
      },
      {
        name: "Production Reports",
        summary:
          "On-time completion, planned and actual hours, backlog and utilization, for the last quarter, the last six months or the year so far.",
        caption: "Reports",
        details: [
          ["Charts", "Planned and actual hours, backlog, crew efficiency"],
          ["Take away", "A CSV file"]
        ],
        link: { label: "Production Reports", hash: "#production-reports" }
      },
      {
        name: "Integrations",
        summary: ACCOUNT_CALENDARS_ON
          ? "What BuildFlow works with today: schedule files, calendar links for your crews, your own calendar, and the weather."
          : "What BuildFlow works with today: schedule files, calendar links for your crews, and the weather.",
        caption: "Integrations",
        details: [
          ["Schedule files", "Primavera P6 and Microsoft Project"],
          ["Crew calendars", "A link a phone can subscribe to"],
          ACCOUNT_CALENDARS_ON
            ? ["Your meetings", "Google Calendar and Outlook, read only"]
            : ["Weather", "The week’s forecast at each site"]
        ],
        link: { label: "Integrations", hash: "#integrations" }
      }
    ]
  }
];

export const CTA = {
  title: ["Plan the work.", "Work the plan."] as [string, string],
  /** The main button: its words and its address are in ./cta.ts. */
  primary: MAIN_CTA as LandingLink,
  secondary: { label: "Contact sales", hash: "#contact-sales" }
};

/** The footer of the front page and of every page behind it (SiteFooter.tsx). */
export const FOOTER_COLUMNS: Array<{ title: string; links: LandingLink[] }> = [
  {
    title: "Product",
    links: [
      { label: "Crew Scheduling", hash: "#crew-scheduling" },
      { label: "Field Updates", hash: "#field-updates-delayIQs" },
      { label: "Weather", hash: "#weather-integration" },
      { label: "DelayIQ Detection", hash: "#delayIQ-detection" },
      { label: "Materials", hash: "#materials-readiness" },
      { label: "Equipment", hash: "#equipment-tracking" },
      { label: "Reports", hash: "#production-reports" },
      ...MAC_LINKS
    ]
  },
  {
    title: "Resources",
    links: [
      { label: "Help Center", hash: "#help-center" },
      { label: "Updates", hash: "#updates" },
      { label: "Integrations", hash: "#integrations" },
      { label: "Templates", hash: "#templates" }
    ]
  },
  {
    title: "Plans",
    links: [
      { label: "Free", hash: "#free-plan" },
      { label: "Pro", hash: "#pro-plan" },
      { label: "Business", hash: "#business-plan" },
      { label: "Enterprise", hash: "#enterprise-plan" },
      { label: "Compare plans", hash: "#compare-plans" }
    ]
  },
  {
    title: "Company",
    links: [
      { label: "About", hash: "#about" },
      { label: "Contact sales", hash: "#contact-sales" }
    ]
  }
];

export const LEGAL_LINKS: LandingLink[] = [
  { label: "Privacy", hash: "#privacy" },
  { label: "Terms", hash: "#terms" },
  { label: "Security", hash: "#security" }
];
