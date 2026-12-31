/**
 * Everything the program does about its plan, for App.tsx: opens the payment page, says what came of it, and shows the window of day 15.
 * The page never decides that something may be changed; when the server refuses, it reads the workspace again and says why.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ADD_ON_NEEDED,
  PLAN_NEEDED,
  type BootstrapPayload,
  type OnboardingProductId,
  type PaidPlanId,
  type PlanPeriod
} from "@buildflow/shared";
import { EVENTS, track } from "../analytics";
import { REFUSED_FOR_PLAN } from "../api";
import { askWhatHappened, endPlan, keepPlan, openBills, pickPlan, type PlanAnswer } from "./api";
import { newsFrom, newsOf, standingOf, type News } from "./standing";

const SEEN = "bf:plan-window";
const says = (error: unknown) => (error instanceof Error ? error.message : "That didn't work. Please try again.");

export type Plans = ReturnType<typeof usePlans>;

export function usePlans({ data, reload, quiet }: { data: BootstrapPayload | null; reload: () => Promise<void>; quiet: boolean }) {
  /** What is being opened or done right now. */
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [news, setNews] = useState<News | null>(null);
  const [windowOpen, setWindowOpen] = useState(false);
  const { locked } = standingOf(data);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  // The window comes by itself once, on the first page that opens after the free days, and not over another thing that is being shown.
  useEffect(() => {
    if (!data) return;
    if (!locked) window.sessionStorage.removeItem(SEEN);
    else if (!quiet && !window.sessionStorage.getItem(SEEN)) {
      window.sessionStorage.setItem(SEEN, "1");
      setWindowOpen(true);
    }
  }, [data, locked, quiet]);

  // The server refused a change (this page was open when the days ran out, say). An open window gets the notice; a page gets the window.
  useEffect(() => {
    const onRefused = (event: Event) => {
      const code = (event as CustomEvent<string>).detail;
      if (code === PLAN_NEEDED && !document.querySelector('[role="dialog"]')) setWindowOpen(true);
      if (code === PLAN_NEEDED || code === ADD_ON_NEEDED) void reloadRef.current().catch(() => undefined);
    };
    // Back with the browser's own button: the page is shown as it was left, in the middle of opening the payment page.
    const onShown = (event: PageTransitionEvent) => event.persisted && setBusy(null);
    window.addEventListener(REFUSED_FOR_PLAN, onRefused);
    window.addEventListener("pageshow", onShown);
    return () => {
      window.removeEventListener(REFUSED_FOR_PLAN, onRefused);
      window.removeEventListener("pageshow", onShown);
    };
  }, []);

  const run = useCallback(async (what: string, ask: () => Promise<PlanAnswer>, did?: "free" | "kept") => {
    setBusy(what);
    setError("");
    setNews(null);
    try {
      const answer = await ask();
      if (answer.url) {
        window.location.assign(answer.url); // `busy` stays: this page is on its way out
        return;
      }
      if (answer.done && answer.standing) {
        await reloadRef.current();
        if (did) setNews(newsOf(did, answer.standing));
      } else setError(answer.message ?? "That can't be bought here yet.");
    } catch (failure) {
      setError(says(failure));
      void reloadRef.current().catch(() => undefined);
    }
    setBusy(null);
  }, []);

  /** Back from the payment page: the address says nothing, so the server asks the payment service. */
  const cameBack = useCallback(async () => {
    setBusy("return");
    setError("");
    setNews({ tone: "wait", title: "One moment", text: "Asking the payment page what happened…" });
    try {
      const answer = await askWhatHappened();
      await reloadRef.current();
      setNews(newsFrom(answer));
    } catch (failure) {
      setNews(null);
      setError(says(failure));
    }
    setBusy(null);
  }, []);

  /** Leaving the window or Billing: what was said there has been read. */
  const forget = () => {
    setNews(null);
    setError("");
  };

  return {
    busy,
    error,
    news,
    windowOpen,
    openWindow: () => {
      forget();
      setWindowOpen(true);
    },
    closeWindow: () => {
      setWindowOpen(false);
      forget();
    },
    forget,
    cameBack,
    pick: (want: "free" | PaidPlanId | OnboardingProductId, how: { period: PlanPeriod; people: number }) => {
      if (want !== "free") track(EVENTS.checkoutStarted, { plan: want, seats: how.people, source: "settings" });
      return run(want, () => pickPlan(want, want === "free" ? {} : how), want === "free" ? "free" : undefined);
    },
    end: (what: "plan" | OnboardingProductId) => run(`end ${what}`, () => endPlan(what)),
    keep: (what: "plan" | OnboardingProductId) => run(`keep ${what}`, () => keepPlan(what), "kept"),
    bills: () => run("bills", openBills)
  };
}
