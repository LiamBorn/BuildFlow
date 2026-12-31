/**
 * The words of the two early-warning pages: Weather (#weather-integration) and DelayIQ Detection
 * (#delayIQ-detection). Their layout is `WelcomeAutomationPage` in App.tsx.
 *
 * Checked against the program on 2026-12-31: the forecast covers seven days, the limits are fixed and
 * the same for every trade, nothing is moved by itself, and a delay's reason is what a person typed.
 */
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CloudSun,
  Layers,
  LineChart,
  MapPin,
  ShieldAlert,
  type LucideIcon
} from "lucide-react";

export type AutomationTone = "clear" | "rain" | "wind" | "storm";
export type AutomationShowcase = {
  title: string;
  text: string;
  tone: "blue" | "lavender";
  mock:
    | { kind: "board"; bar: string; cols: Array<{ label: string; tone: AutomationTone }> }
    | { kind: "list"; bar: string; rows: Array<{ label: string; flag: string; tone: AutomationTone }> };
};

export type AutomationConfig = {
  id: string;
  eyebrow: string;
  heroTitle: string;
  heroSub: string;
  glow: string;
  cardIcon: LucideIcon;
  cardTitle: string;
  cardSubject: string;
  cardRows: Array<{ a: string; b: string; c: string; tone: AutomationTone }>;
  showcaseHead: string;
  showcaseTitle: string;
  showcase: [AutomationShowcase, AutomationShowcase];
  featuresTitle: string;
  features: Array<{ title: string; text: string; icon: LucideIcon }>;
  consoleTitle: string;
  consoleLines: Array<{ tag: string; text: string; ok?: boolean }>;
  stepsTitle: string;
  steps: Array<{ title: string; text: string }>;
  ctaTitle: string;
  ctaText: string;
};

export const automationConfigs: Record<"weatherIntegration" | "delayIQDetection", AutomationConfig> = {
  weatherIntegration: {
    id: "weather-integration",
    eyebrow: "Weather",
    heroTitle: "Plan the week around the weather, not against it.",
    heroSub:
      "BuildFlow reads the week's forecast at your job sites and shows the job days that rain, wind, heat or cold will reach during working hours. What happens then is up to you.",
    glow: "rgba(253, 214, 99, 0.5)",
    cardIcon: CloudSun,
    cardTitle: "This week",
    cardSubject: "A sample site",
    cardRows: [
      { a: "Mon", b: "72°", c: "Clear", tone: "clear" },
      { a: "Tue", b: "68°", c: "Showers", tone: "rain" },
      { a: "Wed", b: "70°", c: "Wind", tone: "wind" },
      { a: "Thu", b: "75°", c: "Clear", tone: "clear" },
      { a: "Fri", b: "58°", c: "Storms", tone: "storm" }
    ],
    showcaseHead: "How it looks",
    showcaseTitle: "Weather where you plan the work.",
    showcase: [
      {
        title: "The week on your Home page",
        text: "Seven days at the site you pick, with the job days in trouble listed under it. No second tab.",
        tone: "blue",
        mock: {
          kind: "board",
          bar: "WeatherIQ",
          cols: [
            { label: "Mon", tone: "clear" },
            { label: "Tue", tone: "rain" },
            { label: "Wed", tone: "wind" },
            { label: "Thu", tone: "clear" },
            { label: "Fri", tone: "storm" }
          ]
        }
      },
      {
        title: "Marked before anybody drives out",
        text: "Each job day the weather reaches says what is coming and at what hours, on the list and in the job itself.",
        tone: "lavender",
        mock: {
          kind: "list",
          bar: "Job days in trouble",
          rows: [
            { label: "Parking deck pour", flag: "Freezing", tone: "storm" },
            { label: "Roof membrane", flag: "High wind", tone: "wind" },
            { label: "Site grading", flag: "Clear", tone: "clear" },
            { label: "Slab finish", flag: "Rain", tone: "rain" }
          ]
        }
      }
    ],
    featuresTitle: "What the forecast tells your schedule.",
    features: [
      {
        title: "Every site, by its own weather",
        text: "The forecast is read where the job is: the point you set, or the project's address.",
        icon: MapPin
      },
      {
        title: "Only the working hours count",
        text: "Rain at night doesn't mark a job that starts at seven. BuildFlow looks at the hours the job is planned for.",
        icon: CalendarDays
      },
      {
        title: "Seven kinds of trouble",
        text: "Lightning, rain, snow, strong gusts, heat, cold and fog, each with a fixed limit that is the same for every job.",
        icon: AlertTriangle
      },
      {
        title: "Keep the day, or call it off",
        text: "An Owner or Admin decides, day by day. BuildFlow never does it for you.",
        icon: CheckCircle2
      },
      {
        title: "A day that is called off",
        text: "The crews are free that day, it is on the record as a weather delay, and BuildFlow proposes the next workable day for you to accept.",
        icon: ShieldAlert
      },
      {
        title: "Under the bell too",
        text: "Weather that reaches a job is in your notifications, and opens straight to it.",
        icon: Bell
      }
    ],
    consoleTitle: "One called-off day",
    consoleLines: [
      { tag: "marked", text: "Fri: storms from 9 AM, 1 job" },
      { tag: "you", text: "Called off Friday's pour" },
      { tag: "asks", text: "Next workable day is Monday. Move it?", ok: true }
    ],
    stepsTitle: "Say where the job is. The forecast does the rest.",
    steps: [
      { title: "Give the project an address", text: "Or set the spot yourself. That is where BuildFlow reads the forecast." },
      { title: "Look at the week", text: "Home shows the seven days, and the job days the weather will reach." },
      { title: "Decide", text: "Keep the day or call it off. The crews on it are free again, and the reason is on the record." }
    ],
    ctaTitle: "See the week's weather on a schedule.",
    ctaText: "The demo has sample jobs with a real forecast on them."
  },
  delayIQDetection: {
    id: "delayIQ-detection",
    eyebrow: "DelayIQ Detection",
    heroTitle: "See a job slipping while there is still time.",
    heroSub:
      "BuildFlow compares the progress reported with the progress planned. It names the jobs that are falling behind or haven't started, and shows what each one pushes.",
    glow: "rgba(217, 101, 112, 0.42)",
    cardIcon: AlertTriangle,
    cardTitle: "Falling behind",
    cardSubject: "Sample jobs",
    cardRows: [
      { a: "Slab, bay 2", b: "+3 days", c: "Behind", tone: "storm" },
      { a: "Punch list", b: "+2 days", c: "Behind", tone: "wind" },
      { a: "Rough-in", b: "+1 day", c: "Not started", tone: "wind" },
      { a: "Deck pour", b: "On time", c: "On plan", tone: "clear" },
      { a: "Grading", b: "On time", c: "On plan", tone: "clear" }
    ],
    showcaseHead: "How it looks",
    showcaseTitle: "The late job, and what waits behind it.",
    showcase: [
      {
        title: "Early warning on DelayIQs",
        text: "The jobs that are behind come first, with the finish they are heading for instead of the one that was planned.",
        tone: "blue",
        mock: {
          kind: "board",
          bar: "This week",
          cols: [
            { label: "Mon", tone: "clear" },
            { label: "Tue", tone: "wind" },
            { label: "Wed", tone: "storm" },
            { label: "Thu", tone: "wind" },
            { label: "Fri", tone: "clear" }
          ]
        }
      },
      {
        title: "What it pushes",
        text: "Jobs that are linked wait for each other, so BuildFlow can say which ones move, and by how many days.",
        tone: "lavender",
        mock: {
          kind: "list",
          bar: "Pushed by Slab, bay 2",
          rows: [
            { label: "Framing, level 1", flag: "+3 days", tone: "storm" },
            { label: "Rough-in", flag: "+2 days", tone: "wind" },
            { label: "Drywall", flag: "+2 days", tone: "wind" },
            { label: "Paint", flag: "Not moved", tone: "clear" }
          ]
        }
      }
    ],
    featuresTitle: "What it looks at, and what it says.",
    features: [
      {
        title: "Behind its pace",
        text: "The percent your crews report against the percent the plan expects today.",
        icon: LineChart
      },
      { title: "Not started", text: "A job whose first day has passed with nothing reported.", icon: CalendarDays },
      {
        title: "The likely finish",
        text: "Worked out from the pace so far, in working days. Plain arithmetic, no guessing.",
        icon: CheckCircle2
      },
      { title: "What it pushes", text: "Every linked job behind it, and whether the project's finish moves.", icon: Layers },
      {
        title: "A log of delays",
        text: "What caused it, how many days it cost and how serious it was, written down by the people who were there.",
        icon: ClipboardList
      },
      { title: "Tell the others", text: "One press sends the warning by email to the people in your workspace.", icon: Bell }
    ],
    consoleTitle: "One warning",
    consoleLines: [
      { tag: "report", text: "Slab, bay 2: 40%. Planned: 70%" },
      { tag: "finish", text: "Thu instead of Mon, 3 jobs wait" },
      { tag: "you", text: "Accept the new dates, or keep the plan", ok: true }
    ],
    stepsTitle: "Report the work. BuildFlow does the sums.",
    steps: [
      { title: "Report a percent", text: "A field update with how far the job is takes a minute, from a phone's browser." },
      { title: "Read the list", text: "DelayIQs shows the jobs that are behind, worst first, with what each one pushes." },
      { title: "Decide", text: "Accept the new dates or keep the plan. Nothing moves until you say so." }
    ],
    ctaTitle: "Look at a job that is behind.",
    ctaText: "The demo has a few, with the work waiting behind them."
  }
};
