/**
 * The public pages say only what is true (2026-12-31).
 *
 * Before the launch they had an invented waitlist number, customers, quotes, partner logos, jobs, and
 * pages with prices for things the program doesn't do. This opens every public page by its address and
 * holds it to four rules: nothing of that comes back; every link goes to a page there is; the main
 * button says the same everywhere (landing/cta.ts); and the prices are the ones in landing/plans.ts.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import App from "../App";
import { installAppHarness } from "../test/appHarness";
import { MAC_PAGE_SHOWN, MAIN_CTA } from "../landing/cta";
import { HELP_TOPICS, helpHash } from "../landing/helpTopics";
import { BUSINESS_SAVES, FREE_DAYS, FREE_PLAN_SEATS, PLAN_PRICES, TIMECARD_PRICE, formatPlanUsd, planRate } from "../landing/plans";
import { PUBLIC_UPDATES } from "../landing/publicUpdates";

const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "App.tsx"), "utf8");
const table = app.slice(app.indexOf("const welcomeRoutes: Record<string, WelcomeView> = {"));
const ROUTES = new Set([...table.slice(0, table.indexOf("\n};")).matchAll(/^ {2}"(#[^"]+)"/gm)].map((m) => m[1]));

/** Every public page with the shared head and foot. */
const PAGES = [
  "#overview",
  "#plans-overview",
  "#resources-overview",
  "#company-overview",
  "#crew-scheduling",
  "#field-updates-delayIQs",
  "#materials-readiness",
  "#equipment-tracking",
  "#production-reports",
  "#free-plan",
  "#pro-plan",
  "#business-plan",
  "#enterprise-plan",
  "#compare-plans",
  "#solutions-schedule",
  "#solutions-field-updates-delayIQs",
  "#solutions-reports",
  "#solutions-startups",
  "#solutions-small-businesses",
  "#solutions-enterprise",
  "#weather-integration",
  "#delayIQ-detection",
  "#updates",
  "#help-center",
  "#integrations",
  "#templates",
  "#about",
  "#contact-sales",
  "#privacy",
  "#terms",
  "#security"
];

/** Things the program doesn't have, or that were made up. The security and help pages may say that something is NOT there. */
const INVENTED: Array<[what: string, pattern: RegExp]> = [
  ["a live map", /\blive map\b|field ops map|\bGPS\b/i],
  ["route planning", /route optimi[sz]ation|best route|drive time/i],
  ["tonnage", /\btonnage\b/i],
  ["suggestions", /crew suggestions|schedule suggestions|suggests? (?:the|a) (?:best )?crew/i],
  ["the AI", /\bAI\b|\bassistant\b|machine learning/],
  ["customers", /customer stor(?:y|ies)|trusted by|our customers say|case stud/i],
  ["investors", /\binvestors?\b|series [ab]\b|backed by/i],
  ["jobs at BuildFlow", /open roles|we.re hiring|apply now|careers/i],
  ["partners", /partner program|certified partner/i],
  ["a phone app", /App Store|Google Play|native app/i],
  ["placeholders", /image placeholder|lorem ipsum/i],
  ["a past opening day", /august 2026|september 2026 launch/i],
  ["promised numbers", /\b\d+% (?:fewer|faster|less|more)\b|\$[\d,]+\+? ?\/ ?day|99\.\d+%/i]
];

const open = async (hash: string) => {
  window.history.replaceState(null, "", `/${hash}`);
  render(<App />);
  return screen.findByRole("navigation", { name: "Footer" });
};

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("every public page", () => {
  installAppHarness();

  it("is in this list, so none is left unread", () => {
    const covered = new Set([...PAGES, "#create-account", "#invite-team", "#business-type", "#additional-products", "#waitlist", "#mac"]);
    const retired = table.slice(table.indexOf("// the pages that came out with the AI"), table.indexOf("\n};"));
    const missing = [...ROUTES].filter((hash) => !covered.has(hash) && !hash.startsWith("#help-center/") && !retired.includes(`"${hash}"`));
    expect(missing).toEqual([]);
  });

  it.each(PAGES)("%s: nothing invented, and every link goes to a page there is", async (hash) => {
    const footer = await open(hash);
    const page = footer.closest("main") ?? document.body;
    // the pages say what is NOT there in so many words: "What we don't have yet", "Is there a phone app?"
    const said = page.textContent ?? "";
    const found = INVENTED.filter(([, pattern]) => pattern.test(said)).map(([what, pattern]) => `${what}: “${pattern.exec(said)![0]}”`);
    expect(found).toEqual([]);

    const dead = Array.from(page.querySelectorAll<HTMLAnchorElement>("a[href^='#']"), (a) => a.getAttribute("href")!).filter(
      (href) => !ROUTES.has(href) && !document.getElementById(href.slice(1))
    );
    expect(dead).toEqual([]);
    expect(within(footer).queryByRole("link", { name: /Mac/ }) !== null, "a link to the Mac's page").toBe(MAC_PAGE_SHOWN);

    // the main button: the same words on every page
    expect(screen.getAllByText(MAIN_CTA.label).length).toBeGreaterThan(0);
    for (const other of ["Start free", "Get started", "Get BuildFlow", "Join the waitlist", "Start free trial"].filter(
      (w) => w !== MAIN_CTA.label
    ))
      expect(screen.queryAllByRole("button", { name: other }), other).toEqual([]);

    // a price on a public page is one from landing/plans.ts
    const known = new Set([formatPlanUsd(TIMECARD_PRICE), formatPlanUsd(BUSINESS_SAVES)]);
    for (const id of ["free", "pro", "business"] as const)
      for (const period of ["monthly", "yearly"] as const) {
        const rate = planRate(id, period)!;
        known.add(formatPlanUsd(rate));
        // the plan pages multiply it by the number of people picked on the slider
        for (let people = 1; people <= 250; people++) known.add(formatPlanUsd(Math.round(rate * people * 100) / 100));
      }
    const prices = said.match(/\$\d{1,3}(?:,\d{3})*(?:\.\d+)?/g) ?? [];
    expect([...new Set(prices)].filter((price) => !known.has(price))).toEqual([]);
  });

  it("opens the product overview for the Mac app's address while it is out of the launch", async () => {
    await open("#mac");
    expect(document.title).toBe(MAC_PAGE_SHOWN ? "BuildFlow for Mac — BuildFlow" : "Product overview — BuildFlow");
  });

  it("keeps the Draft note on the legal pages", async () => {
    for (const hash of ["#privacy", "#terms", "#security"]) {
      await open(hash);
      expect(screen.getByText(/Draft for review/), hash).toBeInTheDocument();
      cleanup();
    }
  });
});

describe("the updates that visitors see", () => {
  it("are things that were built, with no word of what was taken out again", () => {
    expect(PUBLIC_UPDATES.length).toBeGreaterThan(3);
    const said = JSON.stringify(PUBLIC_UPDATES);
    expect(INVENTED.filter(([, pattern]) => pattern.test(said)).map(([what]) => what)).toEqual([]);
    if (!MAC_PAGE_SHOWN) expect(said).not.toMatch(/\bfor Mac\b|\bon the Mac\b/);
  });
});

describe("the help center", () => {
  installAppHarness();

  it("has the six topics, and each has an address of its own", () => {
    expect(HELP_TOPICS.map((topic) => topic.id)).toEqual(["first-week", "phone", "prices", "data", "works-with", "getting-help"]);
    for (const topic of HELP_TOPICS) expect(ROUTES, topic.title).toContain(helpHash(topic.id));
  });

  it("shows four steps with a picture each for the first week", async () => {
    await open("#help-center");
    const steps = HELP_TOPICS[0].steps!;
    expect(steps).toHaveLength(4);
    for (const step of steps) {
      expect(screen.getByRole("heading", { name: new RegExp(`${step.title}$`) })).toBeInTheDocument();
      expect(screen.getByRole("img", { name: step.picture!.alt })).toHaveAttribute("src", step.picture!.src);
    }
  });

  it("finds an answer by a word in it, and says so when there is none", async () => {
    await open("#help-center");
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "primavera" } });
    await waitFor(() => expect(screen.getByText("Primavera P6")).toBeInTheDocument());
    expect(screen.queryByText("Who counts as a person?")).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: "zzzz" } });
    await waitFor(() => expect(screen.getByText(/nothing/i)).toBeInTheDocument());
  });

  // It once cost $20 more than the two things it is made of.
  it("sells Business for no more than Pro and TimeCard bought apart", () => {
    expect(PLAN_PRICES.business!).toBeLessThanOrEqual(PLAN_PRICES.pro! + TIMECARD_PRICE);
  });

  it("gives the prices and the free days from landing/plans.ts", () => {
    const prices = JSON.stringify(HELP_TOPICS.find((topic) => topic.id === "prices"));
    for (const figure of [
      `${FREE_DAYS} days`,
      `${FREE_PLAN_SEATS} people`,
      formatPlanUsd(PLAN_PRICES.pro!),
      formatPlanUsd(PLAN_PRICES.business!),
      formatPlanUsd(TIMECARD_PRICE)
    ])
      expect(prices).toContain(figure);
  });
});

describe("the main button", () => {
  installAppHarness();

  // On five pages it used to say "Join the waitlist" and open the sign-up form.
  it.each(PAGES)("%s: every one of them opens the page cta.ts names", async (hash) => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    const buttons = () => {
      const page = screen.getByRole("navigation", { name: "Footer" }).closest("main") ?? document.body;
      return Array.from(page.querySelectorAll<HTMLElement>("button, a")).filter((el) => el.textContent?.trim() === MAIN_CTA.label);
    };
    await open(hash);
    const count = buttons().length;
    cleanup();
    for (let index = 0; index < count; index++) {
      await open(hash);
      const button = buttons()[index];
      if (button.tagName === "A") expect(button).toHaveAttribute("href", MAIN_CTA.hash);
      else {
        fireEvent.click(button);
        expect(window.location.hash, `button ${index + 1} of ${count}`).toBe(MAIN_CTA.hash);
      }
      cleanup();
    }
  });
});
