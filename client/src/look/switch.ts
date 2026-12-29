/**
 * The switch for the new look (docs/plans/recastable-look/PLAN.md). Off unless this browser asked for it, so the program
 * everyone sees is unchanged. On: localStorage "buildflow.look" = "recastable", or once with ?look=recastable (?look=off undoes it).
 */
export const LOOK_KEY = "buildflow.look";

function read(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const asked = new URLSearchParams(window.location.search).get("look");
    if (asked) window.localStorage.setItem(LOOK_KEY, asked);
    return window.localStorage.getItem(LOOK_KEY) === "recastable";
  } catch {
    return false;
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

/** Called once from main.tsx. The new sheets are only fetched when the look is on. */
export function startLook() {
  if (!on) return;
  const root = document.documentElement;
  root.dataset.look = "recastable";
  // before sign-in: the mode last used in this browser, else Dark, which is how Recastable starts
  root.dataset.rcMode = remembered() ?? "dark";
  void import("./sheets");
}

/** Writes the person's own choice (Light, Dark or System, and the colour set) on <html>, where the new sheets read it. */
export function dressLook(mode: string, colors: string) {
  const root = document.documentElement;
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
  return () => system?.removeEventListener?.("change", set);
}
