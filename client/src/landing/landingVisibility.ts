/**
 * Whether the landing page is hidden (2026-12-28: "hide the landing page only make it so that i can
 * see the program"). Hidden, its address opens the program instead: the workspace of whoever is
 * signed in, or the demo workspace. The page, its sub-pages and the sign-in pages are all still here.
 *
 * The switch is VITE_LANDING_PAGE. client/.env.development turns it off for the dev server; with
 * nothing set — a published build, the tests — the landing page shows.
 */
export function landingHidden(): boolean {
  return import.meta.env.VITE_LANDING_PAGE === "off";
}
