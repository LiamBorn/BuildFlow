/**
 * The six pages under "Solutions" and "By company size" in the front page's menu.
 *
 * What was here until 2026-12-31 was mostly made up: company logos, customers' words, savings and
 * numbers nobody had measured. What is left is what the program does, with a real picture of it.
 */
import type { ReactNode } from "react";
import { ArrowRight, Boxes, CalendarDays, ClipboardList, CloudSun, LineChart, Timer, Users, type LucideIcon } from "lucide-react";
import { MAIN_CTA } from "./cta";
import { FREE_PLAN_SEATS } from "./plans";

/** The pages of the program these pages open. */
type OpensPage = "schedule" | "field" | "reports";
type SolutionView = "solutionSchedule" | "solutionField" | "solutionReports";
type BusinessSizeView = "businessStartups" | "businessSmallBusinesses" | "businessEnterprise";

type SolutionPageConfig = {
  view: SolutionView;
  /** The page's address, without the #. */
  id: string;
  /** The page of the program its button opens. */
  opens: OpensPage;
  title: string;
  heroCopy: string;
  primaryCta: string;
  shot: { src: string; alt: string };
  showcaseTitle: string;
  columns: Array<{ heading: string; items: string[] }>;
  more: { kicker: string; title: string; copy: string; link: { label: string; hash: string } };
};

const solutionPages: SolutionPageConfig[] = [
  {
    view: "solutionSchedule",
    id: "solutions-schedule",
    opens: "schedule",
    title: "Schedule",
    heroCopy: "Plan the week, book crews to jobs and see what is in the way, on a schedule the whole team can open.",
    primaryCta: "Open the schedule in the demo",
    shot: {
      src: "/landing/program/schedule.webp",
      alt: "The Schedule page: this week's numbers and the ways to look at the plan, with sample jobs"
    },
    showcaseTitle: "One plan, four ways to look at it.",
    columns: [
      { heading: "Look at it", items: ["Schedule, by job and crew", "Month, on a calendar", "Kanban, by status", "Gantt, on a timeline"] },
      {
        heading: "Change it",
        items: ["Drag a job to another day", "Book a crew to a job", "Link jobs that wait for each other", "Undo right after a move"]
      },
      {
        heading: "It tells you",
        items: ["A crew is booked twice", "A crew is too small", "Materials aren't there", "A machine is in the shop"]
      }
    ],
    more: {
      kicker: "Already have a schedule?",
      title: "Bring in the file you have.",
      copy: "BuildFlow reads Primavera P6 files (.xer) and Microsoft Project files saved as XML. It shows the projects and jobs it found, and adds them when you say so.",
      link: { label: "See integrations", hash: "#integrations" }
    }
  },
  {
    view: "solutionField",
    id: "solutions-field-updates-delayIQs",
    opens: "field",
    title: "Field Updates & DelayIQs",
    heroCopy: "Progress, photos and delays go on the job they belong to, while there is still time to change the plan.",
    primaryCta: "Open field updates in the demo",
    shot: { src: "/landing/program/field.webp", alt: "The Field Updates page: reports from sample jobs, with status and progress" },
    showcaseTitle: "What the site says, beside what the plan says.",
    columns: [
      { heading: "An update", items: ["A status", "A note", "Photos", "How far the job is, in percent"] },
      { heading: "A delay", items: ["What caused it", "How many days it costs", "How serious it is", "What happened, in words"] },
      {
        heading: "What comes of it",
        items: [
          "The new finish, worked out",
          "The jobs it pushes",
          "You accept it, or keep the plan",
          "Early warning for jobs that fall behind"
        ]
      }
    ],
    more: {
      kicker: "The weather too",
      title: "Rain shows up on the job days it reaches.",
      copy: "BuildFlow reads the week's forecast at your job sites and marks the days that rain, wind, heat or cold will reach during working hours. You keep the day, or call it off.",
      link: { label: "See Weather", hash: "#weather-integration" }
    }
  },
  {
    view: "solutionReports",
    id: "solutions-reports",
    opens: "reports",
    title: "Reports",
    heroCopy:
      "How the hours compare with the plan, how much work is waiting and how busy the crews are, from the schedule you already keep.",
    primaryCta: "Open reports in the demo",
    shot: { src: "/landing/program/reports.webp", alt: "The Reports page: planned and actual hours and the backlog of sample jobs" },
    showcaseTitle: "Made from the plan, not typed in again.",
    columns: [
      {
        heading: "Numbers",
        items: ["Jobs finished on time", "Average schedule variance", "Crew and equipment utilization", "Labor hours and backlog"]
      },
      { heading: "Charts", items: ["Planned and actual hours", "Backlog, month by month", "Each crew's efficiency"] },
      {
        heading: "Take it away",
        items: ["A CSV file", "Last quarter, six months or this year", "A digest of the week by email on Mondays"]
      }
    ],
    more: {
      kicker: "Every list has one",
      title: "A CSV file, wherever you are.",
      copy: "The schedule pages, projects, crews, inventory, field updates and delays each have an export of their own.",
      link: { label: "See Production Reports", hash: "#production-reports" }
    }
  }
];

export const solutionPagesByView = Object.fromEntries(solutionPages.map((page) => [page.view, page])) as Record<
  SolutionView,
  SolutionPageConfig
>;

export function SolutionPage({
  page,
  footer,
  onOpenProgram,
  onGetStarted,
  onOpenHash
}: {
  page: SolutionPageConfig;
  footer: ReactNode;
  onOpenProgram: (page: OpensPage) => void;
  onGetStarted: () => void;
  onOpenHash: (hash: string) => void;
}) {
  return (
    <>
      <main className="solution-schedule-page" id={page.id}>
        <section className="solution-schedule-hero" aria-labelledby={`${page.id}-title`}>
          <div className="solution-schedule-breadcrumb">
            <span>BuildFlow</span>
            <ArrowRight size={14} />
            <span>Solutions</span>
          </div>
          <h1 id={`${page.id}-title`}>{page.title}</h1>
          <p>{page.heroCopy}</p>
          <div className="solution-schedule-actions">
            <button type="button" className="welcome-blue-button" onClick={onGetStarted}>
              {MAIN_CTA.label} <ArrowRight size={17} />
            </button>
            <button type="button" className="welcome-soft-button" onClick={() => onOpenProgram(page.opens)}>
              {page.primaryCta}
            </button>
          </div>
          <img className="pp-shot" src={page.shot.src} alt={page.shot.alt} width={1600} height={1000} />
        </section>

        <section className="pp-points" aria-labelledby={`${page.id}-showcase-title`}>
          <h2 id={`${page.id}-showcase-title`}>{page.showcaseTitle}</h2>
          <div className="pp-point-columns">
            {page.columns.map((column) => (
              <div key={column.heading}>
                <h3>{column.heading}</h3>
                <ul>
                  {column.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="pp-more" aria-labelledby={`${page.id}-more-title`}>
          <span>{page.more.kicker}</span>
          <h2 id={`${page.id}-more-title`}>{page.more.title}</h2>
          <p>{page.more.copy}</p>
          <button type="button" className="welcome-soft-button" onClick={() => onOpenHash(page.more.link.hash)}>
            {page.more.link.label}
          </button>
        </section>
      </main>
      <div className="welcome-rx" style={{ display: "contents" }}>
        {footer}
      </div>
    </>
  );
}

type BusinessSizePageConfig = {
  id: "startups" | "smallBusinesses" | "enterprise";
  view: BusinessSizeView;
  htmlId: string;
  kicker: string;
  title: string;
  heroCopy: string;
  cta: string;
  shot: { src: string; alt: string };
  useCasesTitle: string;
  useCasesCopy: string;
  useCases: Array<{ icon: LucideIcon; title: string; text: string }>;
  plan: { label: string; hash: string };
  faqs: Array<[string, string]>;
};

const PRICE_ANSWER = "The plans page has all four, side by side. They run the same program.";

const businessSizePages: BusinessSizePageConfig[] = [
  {
    id: "startups",
    view: "businessStartups",
    htmlId: "solutions-startups",
    kicker: "BuildFlow for startups",
    title: "Your first crews, on one schedule.",
    heroCopy: "Just starting out? Put the first jobs and the first crew on a schedule before the week lives in ten text messages.",
    cta: MAIN_CTA.label,
    shot: { src: "/landing/program/home.webp", alt: "BuildFlow's Home page with sample jobs" },
    useCasesTitle: "Enough to run the week.",
    useCasesCopy: "You can use all of it from the first day, and leave out what you don't need yet.",
    useCases: [
      {
        icon: CalendarDays,
        title: "Start from a filled-in workspace",
        text: "Pick your trade and BuildFlow puts in sample projects, crews and jobs. Look at how it works, then put your own in."
      },
      {
        icon: Users,
        title: "Bring the others in",
        text: "Invite people by email. Members read the plan and post updates, Admins change it."
      },
      {
        icon: ClipboardList,
        title: "Hear from the site",
        text: "A status, a note, photos and how far the job is, posted from a phone's browser."
      },
      { icon: CloudSun, title: "See the rain coming", text: "The week's forecast at your job sites, on the job days it reaches." }
    ],
    plan: { label: `The Free plan is for up to ${FREE_PLAN_SEATS} people`, hash: "#free-plan" },
    faqs: [
      [
        "Do we need somebody to set it up?",
        "No. Signing up asks for your trade and how many of you there are, and the workspace is ready when you're done."
      ],
      ["What does it cost?", PRICE_ANSWER],
      ["Can we bring what we have?", "A Primavera P6 or Microsoft Project file, yes. Spreadsheets can't be read; type those jobs in."]
    ]
  },
  {
    id: "smallBusinesses",
    view: "businessSmallBusinesses",
    htmlId: "solutions-small-businesses",
    kicker: "BuildFlow for small businesses",
    title: "More jobs, the same office.",
    heroCopy: "Several crews on several sites: one schedule says who is where, what is missing and which job needs you today.",
    cta: MAIN_CTA.label,
    shot: { src: "/landing/program/schedule.webp", alt: "The Schedule page with sample jobs" },
    useCasesTitle: "What it takes off your desk.",
    useCasesCopy: "The week, the deliveries and the news from the site, in the same place.",
    useCases: [
      {
        icon: Users,
        title: "No crew booked twice",
        text: "If a crew is already on another job that day, BuildFlow asks before it books them again."
      },
      {
        icon: Boxes,
        title: "Know what is there",
        text: "Every delivery and every machine with its status, so you call the supplier before the crew calls you."
      },
      {
        icon: ClipboardList,
        title: "Progress on the job it belongs to",
        text: "Updates with photos and a percent, and the new finish worked out when the plan doesn't fit any more."
      },
      {
        icon: LineChart,
        title: "A report that is already made",
        text: "Planned and actual hours, backlog and utilization, from the schedule you keep anyway."
      }
    ],
    plan: { label: "Pro takes as many people as you need", hash: "#pro-plan" },
    faqs: [
      [
        "Can the crews see everything?",
        "Members read the whole schedule and post updates. They can't change jobs, crews or deliveries; Owners and Admins can."
      ],
      ["Does it work on a phone?", "Yes, in the phone's browser. A crew's bookings can also show in the phone's own calendar."],
      ["What does it cost?", PRICE_ANSWER]
    ]
  },
  {
    id: "enterprise",
    view: "businessEnterprise",
    htmlId: "solutions-enterprise",
    kicker: "BuildFlow for large teams",
    title: "Many projects, one picture.",
    heroCopy:
      "Every project, crew and delivery on the same schedule, so the people who answer for it see the same thing as the people who run it.",
    cta: "Contact sales",
    shot: { src: "/landing/program/gantt.webp", alt: "The Gantt chart with sample projects" },
    useCasesTitle: "For the ones who look after all of it.",
    useCasesCopy: "The same program the crews use, with the views you need.",
    useCases: [
      {
        icon: CalendarDays,
        title: "Every project on one timeline",
        text: "The Gantt chart shows the links between jobs and the chain that decides each finish date."
      },
      {
        icon: LineChart,
        title: "What is falling behind",
        text: "Progress against the plan, across projects, with what each late job pushes."
      },
      { icon: Users, title: "Who may do what", text: "Owner, Admin and Member. Only an Owner changes roles, the plan and billing." },
      {
        icon: Timer,
        title: "The hours beside the plan",
        text: "With TimeCard everyone puts in their own time, and an Owner or Admin approves the week."
      }
    ],
    plan: { label: "Enterprise is priced with you", hash: "#enterprise-plan" },
    faqs: [
      ["Can we keep companies apart?", "Yes. One login can have several workspaces, and each has its own data and its own people."],
      ["How is our data looked after?", "The security page says exactly what BuildFlow does, and nothing it doesn't."],
      ["What does it cost?", "We agree on a price with you, by how many people you have."]
    ]
  }
];

export const businessSizePagesByView = Object.fromEntries(businessSizePages.map((page) => [page.view, page])) as Record<
  BusinessSizeView,
  BusinessSizePageConfig
>;

export function BusinessSizePage({
  page,
  footer,
  onGetStarted,
  onOpenDemo,
  onOpenHash
}: {
  page: BusinessSizePageConfig;
  footer: ReactNode;
  onGetStarted: () => void;
  onOpenDemo: () => void;
  onOpenHash: (hash: string) => void;
}) {
  return (
    <>
      <main className="startup-solution-page" id={page.htmlId}>
        <section className="startup-hero" aria-labelledby={`${page.htmlId}-title`}>
          <span>{page.kicker}</span>
          <h1 id={`${page.htmlId}-title`}>{page.title}</h1>
          <p>{page.heroCopy}</p>
          <div className="startup-actions">
            <button type="button" className="welcome-blue-button" onClick={onGetStarted}>
              {page.cta} <ArrowRight size={17} />
            </button>
            <button type="button" className="welcome-soft-button" onClick={onOpenDemo}>
              Open the demo
            </button>
          </div>
          <img className="pp-shot" src={page.shot.src} alt={page.shot.alt} width={1600} height={1000} />
        </section>

        <section className="startup-use-cases" aria-labelledby={`${page.htmlId}-use-cases-title`}>
          <div className="startup-section-copy">
            <h2 id={`${page.htmlId}-use-cases-title`}>{page.useCasesTitle}</h2>
            <p>{page.useCasesCopy}</p>
          </div>
          <div className="startup-use-case-grid pp-use-cases">
            {page.useCases.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title}>
                  <div>
                    <Icon size={22} />
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="pp-more" aria-labelledby={`${page.htmlId}-plan-title`}>
          <span>Plans</span>
          <h2 id={`${page.htmlId}-plan-title`}>{page.plan.label}.</h2>
          <button type="button" className="welcome-soft-button" onClick={() => onOpenHash(page.plan.hash)}>
            Look at the plan
          </button>
        </section>

        <section className="startup-faq" aria-labelledby={`${page.htmlId}-faq-title`}>
          <h2 id={`${page.htmlId}-faq-title`}>Questions &amp; answers</h2>
          {page.faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
      </main>
      <div className="welcome-rx" style={{ display: "contents" }}>
        {footer}
      </div>
    </>
  );
}
