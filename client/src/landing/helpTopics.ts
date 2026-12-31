/**
 * The help center, topic by topic. Written again on 2026-12-31 for the BuildFlow of that day; every
 * step was tried in the program.
 *
 * When something in the program changes, change it here too. Taking all data along and deleting a
 * workspace belong in here once they have landed; docs/plans/launch/notes/honest-site.md lists what
 * goes where.
 */
import { HISTORY_LIMITS } from "@buildflow/shared";
import { CalendarDays, Database, HardHat, LifeBuoy, Plug, Wallet, type LucideIcon } from "lucide-react";
import { ACCOUNT_CALENDARS_ON, HELP_EMAIL, HELP_REPLY_TIME } from "./cta";
import { BUSINESS_SAVES_TEXT, FREE_DAYS, FREE_PLAN_SEATS, TIMECARD_PRICE, formatPlanUsd, planById, planRate } from "./plans";

export type HelpPicture = { src: string; alt: string; width: number; height: number };
export type HelpStep = { title: string; text: string; picture?: HelpPicture };
export type HelpAnswer = { q: string; a: string; link?: { label: string; hash: string } };
export type HelpTopic = {
  id: "first-week" | "phone" | "prices" | "data" | "works-with" | "getting-help";
  title: string;
  /** One line under the title on the card. */
  short: string;
  icon: LucideIcon;
  intro: string;
  steps?: HelpStep[];
  answers: HelpAnswer[];
};

const picture = (name: string, alt: string, width = 1200, height = 760): HelpPicture => ({
  src: `/landing/program/${name}.webp`,
  alt,
  width,
  height
});

const yearly = (id: "pro" | "business") => formatPlanUsd(planRate(id, "yearly") ?? 0);

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "first-week",
    title: "Your first week",
    short: "A crew, a project, a job, a booking: four steps.",
    icon: CalendarDays,
    intro:
      "A new workspace has sample projects for your trade in it, so you can try things. When you are ready for your own, delete the sample projects on the Projects page: their jobs go with them. Schedule then shows you these four steps.",
    steps: [
      {
        title: "Create a crew",
        text: "Give it a name, a lead and a trade. More about it, like how many people it has and what an hour costs, goes in on the Crews page.",
        picture: picture("help-crew", "The first step on the Schedule page: a form for a crew's name, lead and trade")
      },
      {
        title: "Create a project",
        text: "A name, where it is and when it should be done. The place matters: that is where BuildFlow looks for the weather.",
        picture: picture("help-project", "The second step: a form for a project's name, location and target completion")
      },
      {
        title: "Add a job",
        text: "A job is a piece of work with a first and a last day, like “Pour slab, bay 2”. Or import a whole schedule from Primavera P6 or Microsoft Project.",
        picture: picture("help-job", "The form for a new job, with its project, crew and days")
      },
      {
        title: "Book it",
        text: "A job you add on the schedule is booked on its crew right away. To book another day or another crew, open the day on the Month calendar.",
        picture: picture("help-booking", "The Month calendar with the first job on it")
      }
    ],
    answers: [
      {
        q: "How do I bring in the others?",
        a: "Open Settings, then People, and invite them by email. Make them a Member if they only read the plan and post updates, or an Admin if they change it."
      },
      {
        q: "Who can do what?",
        a: "Members read everything, post field updates and put in their own time. Admins also change jobs, bookings, projects, crews and the inventory. Only an Owner changes roles, the plan and billing."
      },
      {
        q: "I moved the wrong job.",
        a: "Press Undo in the message at the bottom. It stays for a few seconds after every move. After that, open the project, choose History and press Undo on that line."
      },
      {
        q: "What do the warnings mean?",
        a: "A crew is booked twice, a crew is too small for the job, materials are missing, or a machine is in maintenance. BuildFlow only tells you; the job stays where you put it."
      },
      {
        q: "Can I say which days we don't work?",
        a: "Yes. Open Settings, then Work calendar, and set your working days and holidays. BuildFlow leaves the others out when it counts days."
      }
    ]
  },
  {
    id: "phone",
    title: "For crews on a phone",
    short: "See the week, post an update, put in your hours.",
    icon: HardHat,
    intro: "There is no app to install. Open BuildFlow in the phone's browser and sign in with the email you were invited with.",
    steps: [
      {
        title: "See your week",
        text: "Press the calendar at the bottom, then Kanban: every job with its days, by how far it is. Press a job to read more. Month shows the same jobs as dots on a calendar.",
        picture: picture("help-phone-week", "The Kanban board on a phone, with sample jobs", 390, 780)
      },
      {
        title: "Post an update",
        text: "Press the clipboard at the bottom, then Add Field Update. Pick the project and the job, say how it stands, write a line, and add photos. Tick Report percent complete to say how far it is.",
        picture: picture("help-phone-update", "The form for a field update on a phone", 390, 780)
      },
      {
        title: "Put in your hours",
        text: "If your company uses TimeCard: press the three dots at the bottom, then TimeCard, then Put in today. Fill in when you started, when you stopped and your break, and press Submit time.",
        picture: picture("help-phone-hours", "The form for a time entry on a phone", 390, 780)
      }
    ],
    answers: [
      {
        q: "Can I put it on my home screen?",
        a: "Yes. On an iPhone, press Share in Safari, then Add to Home Screen. On Android, open Chrome's menu and press Add to Home screen."
      },
      { q: "Does it work without a signal?", a: "No. BuildFlow needs a connection to show the plan and to send an update." },
      {
        q: "Can I see my jobs in my own calendar?",
        a: "Yes. Ask an Owner or Admin for your crew's calendar link and add it to the calendar on your phone. Your bookings show up there and change when the plan changes."
      },
      { q: "How big can a photo be?", a: "15 MB each, and up to eight files with one update." },
      {
        q: "I can't sign in.",
        a: "Press Forgot password on the sign-in page; the link in the email works for an hour. After five wrong passwords, wait 15 minutes."
      },
      {
        q: "It asks for a code when I sign in.",
        a: "You turned on two-step sign-in. Open the app on your phone that shows your codes and type the one for BuildFlow, or use one of your eight spare codes. Without either, press “I have neither”: it takes three days."
      },
      { q: "My invitation doesn't work any more.", a: "An invitation is good for seven days. Ask for a new one." }
    ]
  },
  {
    id: "prices",
    title: "Prices in plain words",
    short: "What is free, what costs money, and when.",
    icon: Wallet,
    intro: `A new workspace starts with ${FREE_DAYS} days of everything. Nobody asks for a card, and nothing is charged when the days are over.`,
    answers: [
      {
        q: "What does it cost?",
        a: `Free is ${planById.free.price} for up to ${FREE_PLAN_SEATS} people. Pro is ${planById.pro.price} and Business ${planById.business.price} per person a month. Paid by the year it's ${yearly("pro")} and ${yearly("business")}. For Enterprise we agree on a price with you.`,
        link: { label: "Compare the plans", hash: "#compare-plans" }
      },
      {
        q: `What happens after the ${FREE_DAYS} days?`,
        a: `The Owner picks a plan in Settings, under Billing: Free for up to ${FREE_PLAN_SEATS} people, or a paid one. Until then everybody can read and export everything, but not change it. Nothing is deleted.`
      },
      {
        q: "What is the difference between the plans?",
        a: "The number of people, TimeCard, and the price. The schedule, field updates, weather, inventory and reports are the same in all of them."
      },
      {
        q: "What is TimeCard, and what does it cost?",
        a: `Everybody puts in their own hours and an Owner or Admin approves the week. It's ${formatPlanUsd(TIMECARD_PRICE)} per person a month on Free and Pro, and part of Business and Enterprise.${BUSINESS_SAVES_TEXT}`
      },
      {
        q: "Who counts as a person?",
        a: "Everybody with a login to your workspace. A crew's calendar link isn't a login and costs nothing."
      },
      { q: "Can we change the plan later?", a: "Yes, up or down. An Owner does it in Settings, under Billing." }
    ]
  },
  {
    id: "data",
    title: "Your data",
    short: "Where it is, who sees it, how to take it along.",
    icon: Database,
    intro: "What you put into BuildFlow is yours. Only the people you invite can open your workspace.",
    answers: [
      {
        q: "Who can see our data?",
        a: "The people in your workspace. Each company's data is kept in a database of its own, and we don't sell or share it.",
        link: { label: "Read the security page", hash: "#security" }
      },
      {
        q: "Who changed what?",
        a: `Open a project and choose History to see what changed on it, who did it and when. An Owner or Admin finds the whole list in Settings, under History. It keeps the last ${HISTORY_LIMITS.lines.toLocaleString("en-US")} changes, for up to a year.`
      },
      {
        q: "How do I make my sign-in safer?",
        a: "Open Settings, then Security, and turn on two-step sign-in: from then on BuildFlow also asks for a code from an app on your phone. The same page shows where you are signed in, and signs a device out."
      },
      {
        q: "How do I take data out?",
        a: "Press Export on the page you're looking at. The schedule pages, Projects, Crews, Inventory, Field Updates, DelayIQs, Reports and TimeCard each give you a CSV file, which opens in any spreadsheet."
      },
      { q: "Can I export everything at once?", a: "Not yet. Each page has an export of its own." },
      {
        q: "How do I remove the sample data?",
        a: "On the Projects page, delete each sample project: its jobs, bookings, updates and materials go with it. Sample crews and equipment are deleted on their own pages. If you loaded the samples yourself on Schedule, Remove sample data takes them all out at once."
      },
      {
        q: "How do we delete our workspace?",
        a: "There is no button for it yet. Write to us and we'll delete it for you.",
        link: { label: "Write to us", hash: "#contact-sales" }
      },
      {
        q: "Can I get something back that I deleted?",
        a: "Often. In the history, a change that can be taken back has an Undo beside it, and a question mark says why another can't. A deleted project can't be brought back: its reports and photos went with it."
      }
    ]
  },
  {
    id: "works-with",
    title: "What works with BuildFlow",
    short: "Schedule files, calendars and the weather.",
    icon: Plug,
    intro: "A short list, and all of it is in every plan.",
    answers: [
      {
        q: "Primavera P6",
        a: "Save the schedule as an .xer file. In BuildFlow open Projects, press Import schedule and pick the file. You see what it found before anything is added."
      },
      {
        q: "Microsoft Project",
        a: "In Microsoft Project choose Save As and pick XML. Then import that file the same way. An .mpp file can't be read."
      },
      {
        q: "What comes along from a schedule file?",
        a: "Projects, phases and jobs with their dates. Links between jobs come in as notes, so draw the ones you need again on the Gantt chart."
      },
      {
        q: "Google, Apple and Outlook calendars, for a crew",
        a: "On a schedule page, open Export, press Calendar feeds and copy the crew's link. Add it in the calendar as a subscription. Whoever has the link can read the crew's bookings."
      },
      {
        q: "Your own Google or Outlook calendar",
        a: ACCOUNT_CALENDARS_ON
          ? "On Home, connect it under Meetings. Your meetings then show beside the day's work. BuildFlow only reads them, and only you see them."
          : "Not switched on yet. When it is, your meetings can show on Home beside the day's work."
      },
      {
        q: "The weather",
        a: "It works by itself once a project has a place. The forecast covers seven days, and marks the job days that rain, wind, heat or cold will reach during working hours."
      },
      { q: "Accounting, payroll, Procore, spreadsheets", a: "Nothing is connected to them. Use the CSV exports." }
    ]
  },
  {
    id: "getting-help",
    title: "Getting help",
    short: "Where to write, and what to put in.",
    icon: LifeBuoy,
    intro: HELP_EMAIL
      ? `Write to ${HELP_EMAIL}. ${HELP_REPLY_TIME ? `Somebody answers ${HELP_REPLY_TIME}.` : "Somebody reads every message."}`
      : `Write to us through the contact page. ${HELP_REPLY_TIME ? `Somebody answers ${HELP_REPLY_TIME}.` : "Somebody reads every message and answers by email."}`,
    answers: [
      {
        q: "What should I write?",
        a: "What you wanted to do, what happened instead, and on which page. A picture of the screen helps. Never send a password.",
        link: { label: "Write to us", hash: "#contact-sales" }
      },
      {
        q: "Something looks wrong or old.",
        a: "Load the page again first. If it stays wrong, tell us."
      },
      {
        q: "Where do I see what is new?",
        a: "On the Updates page, here and in the program.",
        link: { label: "Open Updates", hash: "#updates" }
      },
      { q: "Is there a phone number?", a: "No. We answer by email." }
    ]
  }
];

/** Every topic has an address of its own, so a page of the program can open the right one. */
export const helpHash = (id: HelpTopic["id"]) => `#help-center/${id}`;
