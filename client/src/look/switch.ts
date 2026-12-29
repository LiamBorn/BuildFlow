/**
 * The switch for the new look (docs/plans/recastable-look/PLAN.md). Off unless this browser asked for it, so the program
 * everyone sees is unchanged. On: localStorage "buildflow.look" = "recastable", or once with ?look=recastable (?look=off undoes it).
 */
import { useLayoutEffect } from "react";

export const LOOK_KEY = "buildflow.look";
/** What a browser that never chose gets. Step 11 of the plan makes this true; a build or a test run can ask for it early. */
const ON_FOR_EVERYONE = import.meta.env.VITE_LOOK === "recastable";

function read(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const asked = new URLSearchParams(window.location.search).get("look");
    if (asked) window.localStorage.setItem(LOOK_KEY, asked);
    const kept = window.localStorage.getItem(LOOK_KEY);
    return kept ? kept === "recastable" : ON_FOR_EVERYONE;
  } catch {
    return ON_FOR_EVERYONE;
  }
}

const MODE_KEY = "buildflow.look.mode";
function remembered(): string | null {
  try {
    return window.localStorage.getItem(MODE_KEY);
  } catch {
    return null;
  }
}

const on = read();
export const lookOn = () => on;

/** Called once from main.tsx, before the first paint. The new sheets are only fetched when the look is on. */
export async function startLook() {
  if (!on) return;
  // before sign-in: the mode last used in this browser, else Dark, which is how Recastable starts
  document.documentElement.dataset.rcMode = remembered() ?? "dark";
  await import("./sheets");
}

/**
 * Whoever is on screen says whether the look is theirs: the program and the way in (sign in, sign up, setup, emailed links)
 * wear it, the front page and its sub-pages never do. null: someone else on screen decides.
 */
export function useLook(wears: boolean | null) {
  useLayoutEffect(() => {
    if (wears === null) return;
    const root = document.documentElement;
    if (on && wears) root.dataset.look = "recastable";
    else delete root.dataset.look;
  }, [wears]);
}

/**
 * Writes the person's own choice (Light, Dark or System, the colour set and the font) on <html>, where the new sheets read it.
 * `font` is the family list to set the program in; null leaves the look its own, which is tokens.css's --rc-font.
 */
export function dressLook(mode: string, colors: string, font: string | null) {
  const root = document.documentElement;
  if (font) root.style.setProperty("--rc-font", font);
  const system = window.matchMedia?.("(prefers-color-scheme: light)");
  const set = () => {
    root.dataset.rcMode = mode === "system" ? (system?.matches ? "light" : "dark") : mode;
    root.dataset.rcTheme = colors;
    try {
      window.localStorage.setItem(MODE_KEY, root.dataset.rcMode);
    } catch {
      /* private mode: Dark until the program opens */
    }
  };
  set();
  system?.addEventListener?.("change", set);
  return () => {
    system?.removeEventListener?.("change", set);
    root.style.removeProperty("--rc-font"); // signing in and up are never in one person's font
  };
}
