/**
 * The words of four public pages: Integrations, Templates, Contact and About.
 * Checked against the program on 2026-12-31: only what BuildFlow does, no customers, no numbers.
 */
import {
  Boxes,
  Building2,
  CalendarDays,
  CheckCircle2,
  CloudSun,
  FileText,
  HardHat,
  Layers,
  LockKeyhole,
  MessageCircle,
  Timer,
  Users,
  type LucideIcon
} from "lucide-react";
import { ACCOUNT_CALENDARS_ON, HELP_REPLY_TIME } from "./cta";

/* ── Integrations ── */

export type Integration = {
  icon: LucideIcon;
  accent: string;
  name: string;
  tag: string;
  text: string;
  points: string[];
  how: string;
  link?: { label: string; href: string };
};

export const INTEGRATIONS: Integration[] = [
  {
    icon: FileText,
    accent: "#1f9d55",
    name: "Primavera P6",
    tag: "Schedule file",
    text: "Bring a P6 schedule in as an .xer file.",
    points: [
      "You see the projects, phases and jobs it found first",
      "A health check points out what looks wrong in the file",
      "Links between jobs come in as notes"
    ],
    how: "Import"
  },
  {
    icon: Layers,
    accent: "#1a73e8",
    name: "Microsoft Project",
    tag: "Schedule file",
    text: "Save the project as XML in Microsoft Project, and import that file.",
    points: [
      "The same look at it before anything is added",
      "Projects, phases and jobs with their dates",
      "Links between jobs come in as notes"
    ],
    how: "Import"
  },
  {
    icon: CalendarDays,
    accent: "#e8622a",
    name: "Crew calendars",
    tag: "Google, Apple, Outlook",
    text: "Every crew can have a link. Add it to a calendar and the crew's bookings show up there.",
    points: [
      "Works in any calendar that can subscribe to a link",
      "A changed booking changes in the calendar too",
      "Whoever has the link can read it, so give it to the crew only"
    ],
    how: "Link"
  },
  {
    icon: CloudSun,
    accent: "#2e9bd6",
    name: "Weather",
    tag: "At your job sites",
    text: "Seven days of forecast where the job is, on the job days it reaches.",
    points: ["Rain, wind, heat, cold and more", "Only the working hours count", "You keep the day, or call it off"],
    how: "Reads the forecast",
    link: { label: "See Weather", href: "#weather-integration" }
  },
  {
    icon: Building2,
    accent: "#7a5cd6",
    name: "Your own calendar",
    tag: "Google or Outlook",
    text: "Your meetings on Home, beside the day's work. BuildFlow only reads them, and only you see them.",
    points: ["Each person connects their own", "Nothing is written to your calendar", "Disconnect it at any time"],
    how: ACCOUNT_CALENDARS_ON ? "Reads your meetings" : "Not switched on yet"
  }
];

export const IMPORT_STEPS: Array<{ n: string; title: string; text: string }> = [
  { n: "01", title: "Save the file", text: "From Primavera P6 as .xer, or from Microsoft Project as XML." },
  { n: "02", title: "Look at what's in it", text: "BuildFlow lists the projects and jobs it found, and what looks wrong with them." },
  { n: "03", title: "Add it", text: "Say yes and they are on your schedule. Nothing is added before that." }
];

export const SECURITY_POINTS: Array<{ icon: LucideIcon; title: string; text: string }> = [
  { icon: LockKeyhole, title: "Passwords are scrambled", text: "They are stored so that nobody can read them back, us included." },
  { icon: Users, title: "Rights by role", text: "Owner, Admin and Member. The program checks them on every change." },
  { icon: Timer, title: "Limits on guessing", text: "After five wrong passwords, signing in stops for 15 minutes." },
  { icon: Boxes, title: "Every company by itself", text: "Each company's data is in a database of its own." }
];

export const INTEGRATION_FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Can we import a spreadsheet?",
    a: "No. BuildFlow reads Primavera P6 and Microsoft Project files. Jobs from a spreadsheet have to be typed in."
  },
  {
    q: "What about accounting and payroll?",
    a: "There is no connection to them. Time cards, reports and every list export as CSV files, which open in a spreadsheet."
  },
  {
    q: "Does a change in somebody's calendar change the schedule?",
    a: "No. A crew's calendar shows its bookings; it can't change them. Change the booking in BuildFlow."
  },
  {
    q: "How fast does a changed booking show in the calendar?",
    a: "That is up to the calendar. Google, Apple and Outlook look at a link every few hours, some only once a day."
  },
  {
    q: "Does the weather move our jobs?",
    a: "No. It marks the job days it reaches. You keep them or call them off."
  },
  {
    q: "What if our program isn't listed?",
    a: "Write and tell us which one. It helps us decide what comes next, but we can't promise it."
  }
];

/* ── Contact ── */

export const CONTACT_INCLUDES: Array<{ icon: LucideIcon; title: string; text: string }> = [
  { icon: Building2, title: "Everything in Business", text: "The whole program for every project, with TimeCard for everybody's hours." },
  { icon: Users, title: "As many people as you have", text: "We agree on the price and the number of people with you." },
  { icon: Layers, title: "Several companies", text: "One login can have several workspaces, each with its own data and its own people." },
  { icon: MessageCircle, title: "A person to talk to", text: "Ask before you decide. We say what BuildFlow can do, and what it can't." }
];

/** "within one working day" once somebody has decided it; until then, no promise. */
const answered = HELP_REPLY_TIME ? `We answer by email, ${HELP_REPLY_TIME}.` : "We read every message and answer by email.";

export const CONTACT_STEPS: Array<{ n: string; title: string; text: string }> = [
  { n: "01", title: "Write to us", text: "How many you are, what you build and what you want to know." },
  { n: "02", title: "Get an answer", text: answered },
  { n: "03", title: "Agree on it", text: "If BuildFlow fits, we agree on the price and you start with your own workspace." }
];
export const CONTACT_ANSWERED = answered;
export const CONTACT_TEAM_SIZES = ["1–10", "11–50", "51–200", "201–500", "500+"];
export const CONTACT_TOPICS = ["Enterprise plan", "Another plan", "Help with BuildFlow", "My data or privacy", "Something else"];

/* ── About ── */

export const ABOUT_VALUES: Array<{ title: string; text: string; icon: LucideIcon }> = [
  {
    title: "For people on site",
    text: "Short forms, big buttons and plain words. An update has to work with one hand, in a phone's browser.",
    icon: HardHat
  },
  {
    title: "One place for the week",
    text: "The schedule, the crews, the deliveries and the news from the site belong together, not in ten text messages.",
    icon: Layers
  },
  {
    title: "Say it before the crew drives out",
    text: "A delivery that isn't there, a machine in the shop, a storm at noon: you should know the day before.",
    icon: CloudSun
  },
  {
    title: "People decide",
    text: "BuildFlow does the sums and says what it sees. The dates move when a person says yes.",
    icon: CheckCircle2
  }
];
