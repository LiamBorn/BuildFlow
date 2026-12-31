/**
 * The menus of the pages behind the front page (the bar on a desktop, the list on a phone), and the
 * site photos those pages share. Every entry carries its own address, so the menu cannot offer a page
 * that isn't there: client/src/tests/welcome-routes.test.ts checks each one against the route table.
 */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=640&q=80`;

/** Photos of jobsites and offices, by what is on them. They are decoration: no caption, no name. */
export const SITE_PHOTOS = {
  crew: unsplash("1504307651254-35680f356dfd"),
  site: unsplash("1508450859948-4e04fabaa4ea"),
  building: unsplash("1541888946425-d81bb19240f5"),
  materials: unsplash("1503708928676-1cb796a0891e"),
  machine: unsplash("1590496793929-36417d3117de"),
  charts: unsplash("1460925895917-afdab827c52f"),
  desk: unsplash("1454165804606-c3d57bc86b40"),
  meeting: unsplash("1560472354-b33ff0c44a43"),
  planning: unsplash("1557804506-669a67965ba0"),
  tower: unsplash("1486406146926-c627a92ad1ab"),
  news: unsplash("1553877522-43269d4ea984"),
  team: unsplash("1522071820081-009f0129c71c"),
  help: unsplash("1581091226825-a6a2a5aee158"),
  circuits: unsplash("1518709268805-4e9042af9f23"),
  office: unsplash("1497366216548-37526070297c"),
  papers: unsplash("1450101499163-c8848c66ca85"),
  storm: unsplash("1504608524841-42fe6f032b4b"),
  facade: unsplash("1487958449943-2429e8be8625")
} as const;

export type WelcomeMenuItem = { label: string; hash: string; blurb: string; image: string };
export type WelcomeMenu = {
  id: string;
  label: string;
  /** The line beside the opened menu. */
  intro: string;
  /** The line under the section's name in the phone's list, and its picture. */
  blurb: string;
  image: string;
  /** Where "See overview" goes. */
  overview: string;
  columns: Array<{ heading: string; items: WelcomeMenuItem[] }>;
};

/** Every page about a part of the program, in menu order. */
export const PRODUCT_PAGES: WelcomeMenuItem[] = [
  { label: "Crew Scheduling", hash: "#crew-scheduling", blurb: "Book crews to jobs across the week", image: SITE_PHOTOS.crew },
  {
    label: "Field Updates & DelayIQs",
    hash: "#field-updates-delayIQs",
    blurb: "Progress and delays straight from the field",
    image: SITE_PHOTOS.building
  },
  {
    label: "Materials Readiness",
    hash: "#materials-readiness",
    blurb: "What is on site, and what is still on its way",
    image: SITE_PHOTOS.materials
  },
  {
    label: "Equipment Tracking",
    hash: "#equipment-tracking",
    blurb: "Which machine is free, in use or in the shop",
    image: SITE_PHOTOS.machine
  },
  { label: "Production Reports", hash: "#production-reports", blurb: "Hours, backlog and utilization", image: SITE_PHOTOS.charts }
];

/** What BuildFlow warns about before it happens. */
export const WARNING_PAGES: WelcomeMenuItem[] = [
  { label: "Weather", hash: "#weather-integration", blurb: "The week's forecast on your job days", image: SITE_PHOTOS.storm },
  { label: "DelayIQ Detection", hash: "#delayIQ-detection", blurb: "The jobs that are falling behind", image: SITE_PHOTOS.facade }
];

const INTEGRATIONS_PAGE: WelcomeMenuItem = {
  label: "Integrations",
  hash: "#integrations",
  blurb: "Schedule files, calendars and weather",
  image: SITE_PHOTOS.circuits
};

/** The product overview's row of cards: every page that says what the program does. */
export const OVERVIEW_PAGES: WelcomeMenuItem[] = [...PRODUCT_PAGES, ...WARNING_PAGES, INTEGRATIONS_PAGE];

export const WELCOME_MENUS: WelcomeMenu[] = [
  {
    id: "product",
    label: "Product",
    intro: "What BuildFlow does",
    blurb: "Scheduling, field updates and reports, built for crews",
    image: SITE_PHOTOS.crew,
    overview: "#overview",
    columns: [
      { heading: "Products", items: PRODUCT_PAGES },
      { heading: "Early warnings", items: WARNING_PAGES }
    ]
  },
  {
    id: "plans",
    label: "Plans",
    intro: "Find the plan that fits your team",
    blurb: "Free to Enterprise, by the size of your team",
    image: SITE_PHOTOS.desk,
    overview: "#plans-overview",
    columns: [
      {
        heading: "Plans",
        items: [
          { label: "Free", hash: "#free-plan", blurb: "For a small crew", image: SITE_PHOTOS.desk },
          { label: "Pro", hash: "#pro-plan", blurb: "For as many people as you need", image: SITE_PHOTOS.meeting },
          { label: "Business", hash: "#business-plan", blurb: "With TimeCard included", image: SITE_PHOTOS.planning },
          { label: "Enterprise", hash: "#enterprise-plan", blurb: "A price agreed with you", image: SITE_PHOTOS.tower },
          { label: "Compare plans", hash: "#compare-plans", blurb: "All four, side by side", image: SITE_PHOTOS.papers }
        ]
      }
    ]
  },
  {
    id: "resources",
    label: "Resources",
    intro: "Help, news and what BuildFlow works with",
    blurb: "Help, updates and integrations",
    image: SITE_PHOTOS.help,
    overview: "#resources-overview",
    columns: [
      {
        heading: "Discover",
        items: [
          { label: "Help Center", hash: "#help-center", blurb: "Your first week, step by step", image: SITE_PHOTOS.help },
          { label: "Updates", hash: "#updates", blurb: "What was added, and when", image: SITE_PHOTOS.news },
          INTEGRATIONS_PAGE,
          { label: "Templates", hash: "#templates", blurb: "What your workspace starts with", image: SITE_PHOTOS.materials }
        ]
      }
    ]
  },
  {
    id: "company",
    label: "Company",
    intro: "Who we are, and how to reach us",
    blurb: "Who we are, and how to reach us",
    image: SITE_PHOTOS.team,
    overview: "#company-overview",
    columns: [
      {
        heading: "Company",
        items: [
          { label: "About BuildFlow", hash: "#about", blurb: "Why BuildFlow is here", image: SITE_PHOTOS.office },
          { label: "Contact Sales", hash: "#contact-sales", blurb: "Talk to us about a large team", image: SITE_PHOTOS.papers }
        ]
      }
    ]
  }
];
