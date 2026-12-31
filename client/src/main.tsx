import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { initAnalytics } from "./analytics";
import { startLook } from "./look/switch";
import "./design-tokens.css"; // the redesign's scale: additive --bf-* tokens, read by everything, overridden by nothing
import "./styles.css";
import "./redesign.css";
import "./timecard.css";
import "./welcome-redesign.css";
import "./landing/landing.css"; // the landing page (linear.app layout, light mode)
import "./landing/drawer-nav.css"; // its Top Drawer Navigation
import "./updates-redesign.css";
import "./reviews-redesign.css";
import "./help-redesign.css";
import "./about-redesign.css";
import "./customers-redesign.css";
import "./careers-redesign.css";
import "./apply-redesign.css";
import "./weather-redesign.css";
import "./dashboard-redesign.css";
import "./projects-redesign.css";
import "./project-dialog-redesign.css";
import "./crews-redesign.css";
import "./inventory-redesign.css";
import "./field-updates-redesign.css";
import "./delayIQs-redesign.css";
import "./settings-redesign.css";
import "./field-variance.css";
import "./topbar-redesign.css";
import "./crew-scheduling-redesign.css";
import "./crew-scheduling-apple.css";
import "./product-overview.css";
import "./plans-overview.css";
import "./updates-page.css";
import "./reviews-page.css";
import "./help-center-page.css";
import "./integrations-page.css";
import "./account-redesign.css";
import "./onboarding/onboarding.css"; // the five-step signup + setup, on the reference recording's design
import "./compare-plans-redesign.css";
import "./contact-sales-redesign.css";
import "./legal-redesign.css";
import "./templates-partners-redesign.css";
import "./integrations-redesign.css";
import "./map-field-ops-redesign.css";
import "./field-updates-delayIQs-redesign.css";
import "./materials-readiness-redesign.css";
import "./equipment-tracking-redesign.css";
import "./production-reports-redesign.css";
import "./delayiq.css";
import "./waitlist.css"; // waitlist (removable feature — safe to delete this line)
import "./hs-index.css"; // HubSpot-style index (list/table) pages
import "./hs-home.css"; // HubSpot "Home" treatment for the Dashboard
import "./hs-update-modal.css"; // "What's new" product-update modal shown on login
import "./schedule.css"; // the Schedule category: landing, six views, status band, dialogs, import, the ported Gantt
import "./schedule-phone.css"; // the Schedule category on phones: scrolling boards, stacked rows, touch
import "./bookmarks-page.css"; // Bookmarks page (starred pages by category)
import "./quantum-cloud-loader.css"; // the particles a file reads behind (ported Quantum Cloud Loader)
import "./interactive-hover-links.css"; // landing side-menu section heads (ported 21st.dev interactive hover links)
import "./command-palette.css"; // the ⌘K palette (components/CommandPalette.tsx)
import "./app-shell-hubspot.css"; // HubSpot-style app shell (top bar + icon rail + flyouts) — loads last so it wins
import "./app-shell-daylight.css"; // the Welcome Page's language over that shell — must load after it
import "./dashboard-admin-kit.css"; // the Dashboard only, on the shadcn admin-kit language — must load after that
import "./setup-stage.css"; // the animation a new workspace shows while the server builds it
import "./tutorial-stage.css"; // the onboarding tutorial, on the reference recording's design
import "./meetings-panel.css"; // the Dashboard's Meetings panel (Google Calendar / Outlook)
import "./weather/weather-iq.css"; // the Dashboard's WeatherIQ section (the week's forecast at every job site)
import "./plan-upgrade.css"; // the top bar's Upgrade button and its plan menu
import "./notifications-panel.css"; // the notifications drawer, on the reference's layout
import "./record-focus.css"; // the landing a notification makes: the row or panel it points at, lit for a moment
import "./dashboard-monday-panels.css"; // the Dashboard's boxes on monday.com's card: one header row on every panel — must load after the admin-kit sheet
import "./feedback-tab.css"; // the Dashboard's "Give feedback" tab and the parts of its dialog the .pdx system does not draw
import "./section-picker.css"; // the Dashboard's "+": the Add-a-section drawer, on the notifications drawer's chrome
import "./workspace-switcher.css"; // the Dashboard's workspace switcher: one login, several BuildFlow programs
import "./schedule-board.css"; // the Schedule page's sections on the Dashboard's panel board — after the panel sheets it leans on
import "./plans/plans.css"; // plans, the free days and paying, as the look before shows them
import "./app-shell-client-desk.css"; // the whole product on the Client Desk language: tokens, the frame, the top row, the rail — loads LAST so it wins ties
import "./look/sheets"; // the look the program wears (docs/plans/recastable-look), over all of the above, which sit in a layer under it

initAnalytics();

startLook();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
