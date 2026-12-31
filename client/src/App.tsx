import {
  Fragment,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from "react";
import { createPortal, flushSync } from "react-dom";
import LandingPage, { type LandingUpdate } from "./landing/LandingPage";
import { landingHidden } from "./landing/landingVisibility";
import { PUBLIC_UPDATES } from "./landing/publicUpdates"; // what the public Updates page and the changelog list
import { SiteFooter } from "./landing/SiteFooter"; // the one footer of every public page
import { ACCOUNT_CALENDARS_ON, MAC_PAGE_SHOWN, MAIN_CTA } from "./landing/cta"; // what changes at launch: the main button's words, what is switched on
import {
  ABOUT_VALUES,
  CONTACT_ANSWERED,
  CONTACT_INCLUDES,
  CONTACT_STEPS,
  CONTACT_TEAM_SIZES,
  CONTACT_TOPICS,
  IMPORT_STEPS,
  INTEGRATIONS,
  INTEGRATION_FAQS,
  SECURITY_POINTS
} from "./landing/publicPages"; // the words of Integrations, Templates, Contact and About
import { OVERVIEW_PAGES, PRODUCT_PAGES, SITE_PHOTOS, WELCOME_MENUS } from "./landing/menu"; // the menus of the pages behind the front page
import {
  FREE_DAYS,
  FREE_PLAN_SEATS,
  PLAN_COMPARISON,
  PLAN_FAQS,
  PLAN_PICKS,
  PLANS_FAQS,
  TIMECARD_PRICE,
  YEARLY_DISCOUNT,
  formatPlanUsd,
  planById,
  planRate,
  productPlans,
  type BillingPeriod,
  type ProductPlan,
  type ProductPlanId
} from "./landing/plans"; // everything the public pages say about the plans
import { automationConfigs, type AutomationConfig, type AutomationShowcase } from "./landing/warningPages"; // Weather and DelayIQ Detection
import {
  CREW_PAGE_CONTENT,
  EQUIPMENT_TRACKING_PAGE_CONTENT,
  FIELD_UPDATES_PAGE_CONTENT,
  MATERIALS_READINESS_PAGE_CONTENT,
  PRODUCTION_REPORTS_PAGE_CONTENT,
  type CsListItem,
  type CsMockSpec,
  type CsRow,
  type ProductPageContent,
  type WxMockSpec
} from "./landing/productPages"; // the words of the five product pages
import { HelpPage } from "./landing/HelpPage";
import { BusinessSizePage, SolutionPage, businessSizePagesByView, solutionPagesByView } from "./landing/SolutionPages";
import {
  DndContext,
  DragOverlay,
  type ClientRect,
  type CollisionDetection,
  closestCenter,
  type DragEndEvent,
  PointerSensor,
  pointerWithin,
  useDndContext,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import { dragModifiers, unzoomDropFlight, unzoomOverlay } from "./dragZoom";
import { readRailHidden, writeRailHidden } from "./railHidden";
import { SortableContext, useSortable, rectSortingStrategy } from "@dnd-kit/sortable";
import { CSS, type Transform } from "@dnd-kit/utilities";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ChartGantt,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleArrowUp,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CloudSun,
  CreditCard,
  Database,
  DollarSign,
  Download,
  Eye,
  FileText,
  FileUp,
  Gauge,
  Gem,
  Grid2X2,
  Hammer,
  HardHat,
  History,
  ImagePlus,
  Laptop,
  Layers,
  Lightbulb,
  LineChart,
  Link2,
  Loader2,
  LogOut,
  MailCheck,
  MapPin,
  MessageCircle,
  Minus,
  Paperclip,
  Pause,
  PauseCircle,
  Pencil,
  Play,
  PlayCircle,
  Plus,
  RefreshCcw,
  Search,
  Settings,
  Share2,
  ShieldAlert,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  SquareKanban,
  Star,
  Timer,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Warehouse,
  Wrench,
  X,
  type LucideIcon
} from "lucide-react";
import {
  JOB_STATUSES,
  businessTypeOptions,
  defaultCrewRate,
  onboardingProductOptions,
  type BootstrapPayload,
  type BusinessTypeId,
  type CreateProjectInput,
  type Crew,
  type CrewLaborMixItem,
  type DelayIQ,
  type FieldUpdate,
  type Job,
  type OnboardingProductId,
  type Project,
  type ScheduleVariance,
  type Status,
  type User,
  type WorkspacesPayload
} from "@buildflow/shared";
import {
  forecastIQFinish,
  tradeProfileFor,
  invitablePermissionLevels,
  permissionLevelLabels,
  type PermissionLevel,
  tradeProfiles,
  type TradeProfile,
  plannedPercentAt,
  scheduleCalendar
} from "@buildflow/shared";
import { NOTIFICATION_STATE_SETTING, greetingFor, type LinkDestination } from "@buildflow/shared";
import {
  applyBusinessProfile,
  startCheckout as apiStartCheckout,
  fetchSession as apiFetchSession,
  resetPassword as apiResetPassword,
  requestEmailVerification as apiRequestEmailVerification,
  listWorkspaces as apiListWorkspaces,
  createWorkspace as apiCreateWorkspace,
  switchWorkspace as apiSwitchWorkspace,
  fetchTeam as apiFetchTeam,
  sendInvites as apiSendInvites,
  resendInvite as apiResendInvite,
  revokeInvite as apiRevokeInvite,
  removeSampleUser as apiRemoveSampleUser,
  updateTeamMemberPermission as apiUpdateTeamMemberPermission,
  acceptInvite as apiAcceptInvite,
  updateAccount as apiUpdateAccount,
  renameOrg as apiRenameOrg,
  setUserSetting as apiSetUserSetting,
  openBillingPortal as apiOpenBillingPortal,
  type InviteDraft,
  type TeamPayload,
  createCrew,
  createDelayIQ,
  acceptVariance,
  fetchDelayEarlyWarning,
  type DelayEarlyWarning as EarlyWarningPayload,
  type DelayRisk,
  createFieldUpdate,
  updateFieldUpdate,
  fetchScheduleStatus,
  type ScheduleStatusProject,
  type ScheduleStatusResponse,
  type ScheduleWeekReading,
  rejectVariance,
  createProject,
  deleteCrew,
  deleteProject,
  loadBootstrap,
  updateCrew,
  updateProject,
  signup as apiSignup,
  login as apiLogin,
  demoLogin as apiDemoLogin,
  ApiError,
  type SignupInput,
  logout as apiLogout
} from "./api";
import { announcementIsLive } from "./announcements";
import { forgetDesktopConnect, pendingDesktopConnect, rememberDesktopConnect, resumeDesktopConnect } from "./desktopConnect";
import { DevicesSettingsPanel } from "./DevicesSettingsPanel";
import { MacDownloadPage } from "./MacDownloadPage";
import { statusTone, toLocalIsoDate, weekDays } from "./schedule/scheduleUtils";
import { startOfScheduleWeek } from "./schedule/week";
import { requestJobDrawer } from "./schedule/jobRequest";
import { consumeOpenLink, noteOpenLink } from "./openLinks";
import {
  EMPTY_SCHEDULE_CONTEXT,
  consumeScheduleDeepLink,
  noteScheduleDeepLink,
  isSchedulePage,
  parseScheduleHash,
  readScheduleContext,
  scheduleHash,
  writeScheduleContext
} from "./schedule/useScheduleContext";
import { WorkCalendarPanel } from "./schedule/WorkCalendarPanel";
import { SETTINGS_GROUPS, SETTINGS_PANES, type SettingsGroup } from "./settings/panes";
import { takeComeBack } from "./settings/comeBack";
import { EmailProof } from "./settings/EmailProof";
import { askNowAndThen, forgetSignedIn, onSignedOut, rememberSignedIn, SIGNED_OUT_URL, signedOutPage } from "./signedOut";
import { arrival } from "./onboarding/arrival";
import { LostPhonePage } from "./onboarding/LostPhonePage";
import { scheduleTourSteps, type ScheduleTourTargetId } from "./schedule/tour";
import { SavedViewsFlyout } from "./schedule/SavedViewsBar";
import { ScheduleLinkMenu, ScheduleLinkTiles } from "./schedule/LinkBookmarkViews";
import { hasLinkBookmark, openScheduleLink, scheduleLinkFor, useLinkBookmarks, type ScheduleLink } from "./schedule/linkBookmarks";
import { scheduleCommands } from "./schedule/commands";
import { CommandPalette } from "./components/CommandPalette";
import { SelectMenuLayer } from "./components/ui/selectMenu";
import { DateMenuLayer } from "./components/ui/dateMenu";
import { TimeMenuLayer } from "./components/ui/timeMenu";
import { UpdateNotice } from "./updates/UpdateNotice";
import { PanelExitLayer } from "./components/ui/panelExit";
import { OnboardingFlow } from "./onboarding/OnboardingFlow";
import { LoginPage } from "./onboarding/LoginPage";
import { ResetPasswordPage } from "./onboarding/ResetPasswordPage";
import { VerifyEmailPage } from "./onboarding/VerifyEmailPage";
import { AcceptInvitePage } from "./onboarding/AcceptInvitePage";
import { InviteTeamPage } from "./onboarding/InviteTeamPage";
import { checkInviteRows } from "./invites";
import { AppFrame, PageSwap, PanelGoo, SegmentPill, TextReveal } from "./motion";
import { GanttPage } from "./schedule/pages/GanttPage";
import { DxTilt, KpiCard, isText, deriveScheduleMilestones, formatScheduleDate } from "./schedule/parts";
import { KanbanPage } from "./schedule/pages/KanbanPage";
import { MonthPage } from "./schedule/pages/MonthPage";
import { SchedulePage } from "./schedule/pages/SchedulePage";
import { ProjectHistory, ProjectTabs, type ProjectView } from "./history/ProjectHistory";
import { InventoryPage } from "./inventory/InventoryPage";
import { requestInventoryView, type InventoryView } from "./inventory/inventory";
import { ScheduleStatusBand } from "./schedule/ScheduleStatusBand";
// aliased: App has its own older relativeTime, which rounds up and returns "" for a bad date
import { relativeTime as relativeAlertTime } from "./schedule/alerts";
import { useHudMotion } from "./useHudMotion";
import { formatDate } from "./formatDate";
import { DASH_COLS, type GridItem, type GridLimits } from "./dashGrid";
import { ScheduleImportDialog } from "./schedule/ScheduleImportDialog";
import { DelayEarlyWarning } from "./DelayEarlyWarning";
import CloudLoader from "./components/ui/quantum-cloud-loader"; // the particles a file reads behind
import { InteractiveHoverLink } from "./components/ui/interactive-hover-links"; // landing side-menu section heads
import { BackgroundBeams } from "./components/ui/background-beams"; // waitlist (removable feature)
import { animate } from "framer-motion";
import { track, trackPageView, EVENTS } from "./analytics";
import { readCheckoutReturn } from "./billing";
import { PreferencesMenu } from "./PreferencesMenu";
import { SetupStage, useSetupStage } from "./SetupStage";
import { TutorialStage } from "./TutorialStage";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { LabeledSidebar, OPEN_NOTIFICATIONS_EVENT } from "./shell/LabeledSidebar";
import { LABELED_CREATE, labeledSections } from "./shell/labeledSections";
import { DashboardHeroArt } from "./dashboard/DashboardHeroArt";
import { AnimatedFigure } from "./components/ui/animated-figure";
import { readUserSetting, rememberUserSetting, syncUserSettings } from "./userSettings";
/* The panel board — move / size / remove / "+" / Reset — lives in its own module since 2026-09-15,
   because the Schedule page hosts it too; the Dashboard tells it its limits and its phone order. */
import {
  BoardCustomizeHint,
  BoardLayoutControls,
  DashBoard,
  HiddenPanelChips,
  usePersistentLayout,
  type DashPanel
} from "./board/panelBoard";
import { MeetingsPanel } from "./MeetingsPanel";
import { WeatherIQPanel } from "./weather/WeatherIQPanel";
import { approvalPrefix as weatherApprovalPrefix } from "./weather/weatherIQ";
import { NotificationsPanel, useReadNotifications } from "./NotificationsPanel";
import { bellNotificationItems, type NotificationTarget } from "./notifications/bellItems";
import { useLastActive } from "./lastActive";
import { FeedbackTab } from "./FeedbackTab";
import { SectionPicker, type SectionOption } from "./SectionPicker";
import { useRecordFocus, type RecordFocusRequest } from "./recordFocus";
import { DEFAULT_PREFERENCES, fontStack, PREFERENCES_SETTING, preferenceAttributes, usePreferences } from "./preferences";
import { buildReportSeries, laborHoursWorked, PERIOD_LABEL, type ReportPeriod } from "./reports/series";
import { REPORT_CSV_COLUMNS, reportCsvRows, reportFilename } from "./reports/export";
import { downloadCsv, toCsv } from "./schedule/export";
import { lookOn, useLook } from "./look/switch"; // the look the program wears (docs/plans/recastable-look)
import { Megaphone } from "./look/Megaphone";
import { LookFrame, LookInside, LookSky, LookWindow, type LookProps } from "./look/Shell";
import { markSeen, useUnseenUpdates } from "./updates/seen";
import { UPDATES } from "./updates/updates";
import { UpdatesPage, type OpenUpdate } from "./updates/UpdatesPage";
import { WhatsNew } from "./updates/WhatsNew";
import { goTo, LookBar, LookHero, LookOpening } from "./look/Hero";
import { BoardFoot, BoardHead, Dot, Pages, SortedBy, Two, rangeOf, type BoardTone } from "./look/Board";
import { SECTIONS } from "./look/sections";
import { Rows } from "./look/lists";
import { BodyMarks } from "./look/BodyMarks";
import { useFilled } from "./look/charts";
import { saving, showSaved } from "./look/save";
import { useRings } from "./look/bell";
import { useRises } from "./look/rises";
import { wrong } from "./look/wrong";

/*
 * Time cards load when someone opens them, not when the landing page does.
 *
 * TimeCard.tsx and the recharts it draws with are 26 kB gzipped of a 560 kB bundle, and nothing
 * outside the signed-in app renders them -- a visitor reading the marketing pages was downloading
 * the whole time-card feature to look at a footer. Both exports come from the same module, so the
 * first of them to render fetches one chunk and the second is already there.
 */
/*
 * recharts arrives with the first chart, not with the landing page.
 *
 * It and its d3 dependencies are 113 kB gzipped of a 560 kB bundle. Charts are drawn on four
 * signed-in pages, so a visitor reading the marketing site was paying for a charting library it
 * never used. charts/AppCharts.tsx holds the chart JSX unchanged; these four share one chunk, so
 * whichever page draws first pays for it and the rest are free.
 */
const DonutChart = lazy(() => import("./charts/AppCharts").then((m) => ({ default: m.DonutChart })));
const ImpactBarChart = lazy(() => import("./charts/AppCharts").then((m) => ({ default: m.ImpactBarChart })));
const PlannedActualChart = lazy(() => import("./charts/AppCharts").then((m) => ({ default: m.PlannedActualChart })));
const BacklogChart = lazy(() => import("./charts/AppCharts").then((m) => ({ default: m.BacklogChart })));

const TimeCardPage = lazy(() => import("./TimeCard").then((m) => ({ default: m.TimeCardPage })));
const TimeCardDashboardCards = lazy(() => import("./TimeCard").then((m) => ({ default: m.TimeCardDashboardCards })));

type Page =
  | "welcome"
  | "dashboard"
  | "bookmarks"
  | "updates"
  | "schedule"
  | "gantt"
  | "kanban"
  | "month"
  | "projects"
  | "crews"
  | "inventory"
  | "field"
  | "delayIQs"
  | "reports"
  | "timecard"
  | "settings";

type WelcomeView =
  | "home"
  | "overview"
  | "plansOverview"
  | "resourcesOverview"
  | "companyOverview"
  | "createAccount"
  | "resetPassword"
  | "verifyEmail"
  | "acceptInvite"
  | "lostPhone"
  | "inviteTeam"
  | "weatherIntegration"
  | "delayIQDetection"
  | "updates"
  | "helpCenter"
  | "about"
  | "businessType"
  | "additionalProducts"
  | "solutionSchedule"
  | "solutionField"
  | "solutionReports"
  | "businessStartups"
  | "businessSmallBusinesses"
  | "businessEnterprise"
  | "plans"
  | "freePlan"
  | "proPlan"
  | "businessPlan"
  | "enterprisePlan"
  | "crewScheduling"
  | "fieldUpdatesDelayIQs"
  | "materialsReadiness"
  | "equipmentTracking"
  | "productionReports"
  | "comparePlans"
  | "contactSales"
  | "privacy"
  | "terms"
  | "security"
  | "templates"
  | "integrations"
  | "mac" // BuildFlow for Mac, the download page
  | "waitlist"; // waitlist (removable feature)

type WelcomeHash =
  | "#overview"
  | "#plans-overview"
  | "#resources-overview"
  | "#company-overview"
  | "#create-account"
  | "#reset-password"
  | "#verify-email"
  | "#accept-invite"
  | "#lost-phone"
  | "#invite-team"
  | "#business-type"
  | "#additional-products"
  | "#weather-integration"
  | "#delayIQ-detection"
  | "#crew-scheduling"
  | "#updates"
  | "#help-center"
  | "#about"
  | "#solutions-schedule"
  | "#solutions-field-updates-delayIQs"
  | "#solutions-reports"
  | "#solutions-startups"
  | "#solutions-small-businesses"
  | "#solutions-enterprise"
  | "#product"
  | "#free-plan"
  | "#pro-plan"
  | "#business-plan"
  | "#enterprise-plan"
  | "#field-updates-delayIQs"
  | "#materials-readiness"
  | "#equipment-tracking"
  | "#production-reports"
  | "#compare-plans"
  | "#contact-sales"
  | "#privacy"
  | "#terms"
  | "#security"
  | "#templates"
  | "#integrations";

const businessTypeStorageKey = "buildflow.businessType";
const selectedPlanStorageKey = "buildflow.selectedPlan";
const selectedProductsStorageKey = "buildflow.selectedProducts";

// Used when a user finishes onboarding via the additional-products path without
// having picked a business type (e.g. returning here from the HUD recovery
// screen). Keeps plan + program selection sufficient to open BuildFlow.
const fallbackBusinessType: BusinessTypeId = "General Contractor";

function isBusinessTypeId(value: string): value is BusinessTypeId {
  return businessTypeOptions.includes(value as BusinessTypeId);
}

function isProductPlanId(value: string): value is ProductPlanId {
  return productPlans.some((plan) => plan.id === value);
}

function isOnboardingProductId(value: string): value is OnboardingProductId {
  return onboardingProductOptions.some((product) => product.id === value);
}

/** The lucide glyph for each trade. Every entry must be a real import — an
    unimported icon renders as `<undefined/>` and blanks #root with no overlay. */
/** The trade profile for the business this workspace was set up as, or null
    before one is chosen. Read from storage on each render — it only changes at
    onboarding, which remounts everything that cares. */
function useTradeProfile(): TradeProfile | null {
  return useMemo(() => tradeProfileFor(readStoredBusinessType()), []);
}

/** The Inventory's Quantity example, in the trade's own units ("Example: 420 tons" for asphalt). */
function materialQuantityHint() {
  const profile = tradeProfileFor(readStoredBusinessType());
  return profile ? `Example: 420 ${profile.materialUnits[0]}` : "Example: 24 bundles";
}

function readStoredBusinessType(): BusinessTypeId | "" {
  if (typeof window === "undefined") return "";
  const stored = window.localStorage.getItem(businessTypeStorageKey) ?? "";
  return isBusinessTypeId(stored) ? stored : "";
}

/** Starting seat count on the plan step — a typical small crew office. */
const DEFAULT_SEATS = 5;

function readStoredPlan(): ProductPlanId | "" {
  if (typeof window === "undefined") return "";
  const stored = window.localStorage.getItem(selectedPlanStorageKey) ?? "";
  return isProductPlanId(stored) ? stored : "";
}

function readStoredProducts(): OnboardingProductId[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(selectedProductsStorageKey) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is OnboardingProductId => typeof item === "string" && isOnboardingProductId(item)))
    );
  } catch {
    return [];
  }
}

// Deep link into one changelog entry from a fresh tab (the "Learn more" button
// on the what's-new modal opens "#updates/update-month-and-kanban" in a new tab).
function readUpdatesAnchorFromHash(): string | null {
  if (typeof window === "undefined") return null;
  const match = window.location.hash.match(/^#updates\/(update-[a-z0-9-]+)$/);
  return match ? match[1] : null;
}

/**
 * Every hash the site answers to, and the view it opens.
 *
 * 2026-09-16 the marketing pages were dropped from this resolver with the Frost landing
 * rebuild, leaving only sign-in, onboarding, the waitlist and the legal pages. The pages
 * themselves were never removed, and `showWelcomeSubpage` navigates with `history.pushState`,
 * which does not fire `hashchange` — so they kept rendering when clicked while their URLs
 * stopped working. The result was 42 views that could be reached but not linked: sharing,
 * bookmarking or reloading any of them landed on the hero with the original URL still in the
 * address bar. `#templates` and `#partners` were worse off still, because `onOpenHash` sets
 * `location.hash` directly and so depended on this resolver entirely.
 *
 * Restored 2026-09-23 as a table rather than a chain of `if`s. The chain is what let the two
 * halves drift: navigation kept its hashes in `showWelcomeSubpage` calls, the solution/business
 * page configs, `productPlanHashes` and `automationConfigs`, and nothing tied them to the
 * resolver. welcome-routes.test.ts now reads those same sources and fails if a hash used for
 * navigation is missing here or points somewhere else.
 */
const welcomeRoutes: Record<string, WelcomeView> = {
  // sign-in, onboarding and the waitlist
  "#create-account": "createAccount",
  "#invite-team": "inviteTeam",
  "#business-type": "businessType",
  "#additional-products": "additionalProducts",
  "#waitlist": "waitlist", // waitlist (removable)
  // legal
  "#privacy": "privacy",
  "#terms": "terms",
  "#security": "security",
  // the category overviews behind the mega-menu
  "#overview": "overview",
  "#plans-overview": "plansOverview",
  "#resources-overview": "resourcesOverview",
  "#company-overview": "companyOverview",
  // product pages
  "#crew-scheduling": "crewScheduling",
  "#field-updates-delayIQs": "fieldUpdatesDelayIQs",
  "#materials-readiness": "materialsReadiness",
  "#equipment-tracking": "equipmentTracking",
  "#production-reports": "productionReports",
  "#mac": MAC_PAGE_SHOWN ? "mac" : "overview", // BuildFlow for Mac: the download page, out of the launch (landing/cta.ts)
  // plans
  "#free-plan": "freePlan",
  "#pro-plan": "proPlan",
  "#business-plan": "businessPlan",
  "#enterprise-plan": "enterprisePlan",
  "#compare-plans": "comparePlans",
  // solutions, by job and by company size
  "#solutions-schedule": "solutionSchedule",
  "#solutions-field-updates-delayIQs": "solutionField",
  "#solutions-reports": "solutionReports",
  "#solutions-startups": "businessStartups",
  "#solutions-small-businesses": "businessSmallBusinesses",
  "#solutions-enterprise": "businessEnterprise",
  // the automation pages
  "#weather-integration": "weatherIntegration",
  "#delayIQ-detection": "delayIQDetection",
  // resources and company
  "#updates": "updates",
  "#help-center": "helpCenter",
  "#help-center/first-week": "helpCenter",
  "#help-center/phone": "helpCenter",
  "#help-center/prices": "helpCenter",
  "#help-center/data": "helpCenter",
  "#help-center/works-with": "helpCenter",
  "#help-center/getting-help": "helpCenter",
  "#integrations": "integrations",
  "#templates": "templates",
  "#about": "about",
  "#contact-sales": "contactSales",
  // the pages that came out with the AI (2026-12-28): nothing links to these any more, but an old
  // link or a bookmark still lands on the page nearest to what it named, not on the front page
  "#ai-overview": "overview",
  "#schedule-ai": "crewScheduling",
  "#buildflow-ai": "crewScheduling",
  // the pages that came out before the launch (2026-12-31), because the program doesn't do what they
  // sold or because what they showed was made up: a live map, routes, tonnage, suggestions, customers,
  // reviews, jobs and partners. The same rule: an old link lands on the nearest true page
  "#map-field-ops": "fieldUpdatesDelayIQs",
  "#solutions-map-field-ops": "solutionField",
  "#tonnage-tracking": "materialsReadiness",
  "#route-optimization": "crewScheduling",
  "#schedule-suggestions": "crewScheduling",
  "#crew-suggestions": "crewScheduling",
  "#customers": "about",
  "#customer-reviews": "about",
  "#careers": "about",
  "#apply": "about",
  "#partners": "contactSales"
};

/** The one title every page falls back to, and the tail of every specific one. */
const SITE_TITLE = "BuildFlow — Scheduling for construction crews";

/**
 * What each welcome route calls itself in the tab, the history entry and a bookmark.
 *
 * Restoring the routes (2026-09-23) made 42 of these URLs shareable for the first time since the
 * Frost rebuild; until this they all reported the same `SITE_TITLE`, so a bookmark, a browser
 * history list or a row of tabs could not tell Crew Scheduling from Privacy. Nothing reports that
 * either -- the pages render correctly and only their names collide.
 *
 * The wording is the site's OWN, not new copy: these are the mega-menu labels from
 * `welcomeNavMenus` where a page appears there, and the page's own eyebrow or heading where it
 * does not. Two of them needed a decision rather than a lookup. The plan pages are "Free plan"
 * and not the menu's bare "Free", which is no use as a title; and the solutions pages are
 * prefixed "Solutions:" because they share a heading with a product page ("Field Updates &
 * DelayIQs" is both), and two URLs with one title is the problem this is fixing.
 *
 * The onboarding and password views are deliberately absent and keep `SITE_TITLE`: they are
 * private steps rather than pages anyone links to, and several take their heading from the
 * workspace name.
 */
const welcomeTitles: Partial<Record<WelcomeView, string>> = {
  overview: "Product overview",
  plansOverview: "Plans overview",
  resourcesOverview: "Resources overview",
  companyOverview: "Company overview",
  crewScheduling: "Crew Scheduling",
  fieldUpdatesDelayIQs: "Field Updates & DelayIQs",
  materialsReadiness: "Materials Readiness",
  equipmentTracking: "Equipment Tracking",
  productionReports: "Production Reports",
  mac: "BuildFlow for Mac",
  freePlan: "Free plan",
  proPlan: "Pro plan",
  businessPlan: "Business plan",
  enterprisePlan: "Enterprise plan",
  comparePlans: "Compare plans",
  solutionSchedule: "Solutions: Schedule",
  solutionField: "Solutions: Field Updates & DelayIQs",
  solutionReports: "Solutions: Reports",
  businessStartups: "Solutions: Startups",
  businessSmallBusinesses: "Solutions: Small businesses",
  businessEnterprise: "Solutions: Enterprise",
  weatherIntegration: "Weather Integration",
  delayIQDetection: "DelayIQ Detection",
  updates: "Updates",
  helpCenter: "Help center",
  integrations: "Integrations",
  templates: "Templates",
  about: "About us",
  contactSales: "Contact sales",
  privacy: "Privacy",
  terms: "Terms",
  security: "Security",
  waitlist: "Waitlist"
};

function getWelcomeViewFromHash(): WelcomeView {
  if (typeof window === "undefined") return "home";
  const hash = window.location.hash;
  // emailed links carry their token after a "?" inside the hash, so these match by prefix
  if (hash.startsWith("#reset-password")) return "resetPassword";
  if (hash.startsWith("#verify-email")) return "verifyEmail";
  if (hash.startsWith("#accept-invite")) return "acceptInvite";
  if (hash.startsWith("#lost-phone")) return "lostPhone";
  // a deep link may carry its own query or anchor after the route
  return welcomeRoutes[hash.split("?")[0]] ?? "home";
}

/** The way in: the views that wear the new look with the program. The front page and its sub-pages keep their own. */
const GETTING_IN: WelcomeView[] = [
  "createAccount",
  "businessType",
  "additionalProducts",
  "inviteTeam",
  "resetPassword",
  "verifyEmail",
  "acceptInvite",
  "lostPhone"
];

const navItems: Array<{ page: Page; label: string; icon: typeof Grid2X2 }> = [
  { page: "dashboard", label: "Dashboard", icon: Grid2X2 },
  // the new look has the Updates page where the Bookmarks page was; its bookmarks open from the button at the top left
  lookOn() ? { page: "updates", label: "Updates", icon: Megaphone } : { page: "bookmarks", label: "Bookmarks", icon: Star },
  { page: "schedule", label: "Schedule", icon: CalendarDays },
  { page: "gantt", label: "Gantt Chart", icon: ChartGantt },
  { page: "month", label: "Month", icon: CalendarDays },
  { page: "kanban", label: "Kanban", icon: SquareKanban },
  { page: "projects", label: "Projects", icon: Building2 },
  { page: "crews", label: "Crews", icon: Users },
  { page: "timecard", label: "TimeCard", icon: Clock },
  { page: "inventory", label: "Inventory", icon: Warehouse },
  { page: "field", label: "Field Updates", icon: ClipboardList },
  { page: "delayIQs", label: "DelayIQs", icon: ShieldAlert },
  { page: "reports", label: "Reports", icon: LineChart }
];

// HubSpot-style navigation: the left rail shows one icon per hub, and hovering a
// hub opens a flyout listing its pages (labels/icons come from navItems above).
// Single-page hubs navigate straight to their page on click.
const navHubs: Array<{ id: string; label: string; icon: typeof Grid2X2; pages: Page[] }> = [
  { id: "home", label: "Home", icon: Grid2X2, pages: ["dashboard"] },
  // a category of one page, straight off the rail
  lookOn()
    ? { id: "updates", label: "Updates", icon: Megaphone, pages: ["updates"] }
    : { id: "bookmarks", label: "Bookmarks", icon: Star, pages: ["bookmarks"] },
  { id: "schedule", label: "Schedule", icon: CalendarDays, pages: ["schedule", "month", "kanban", "gantt"] },
  { id: "operations", label: "Operations", icon: Building2, pages: ["projects", "crews"] },
  // Sales hub — HubSpot's CRM analogue; Contacts is its first page.
  // Resources is one page since 2026-09-23: the Inventory, a list with status (the full Equipment and
  // Materials pages are in the backlog, docs/backlog.md). One page, so the rail opens it straight off.
  { id: "resources", label: "Resources", icon: Wrench, pages: ["inventory"] },
  { id: "field", label: "Field", icon: ClipboardList, pages: ["field", "delayIQs"] },
  { id: "reporting", label: "Reporting", icon: LineChart, pages: ["reports"] },
  { id: "timecard", label: "TimeCard", icon: Clock, pages: ["timecard"] }
];
/* ---------------------------------------------------------------------------
   Bookmarks. A page can be starred from its category's flyout, and every
   bookmark is one click away from the top bar. Saved per user on that device
   only — like the dashboard layout, it never reaches the shared backend.
   ------------------------------------------------------------------------ */
const BOOKMARKS_KEY = (userId: string) => `bf:nav:bookmarks:${userId}`;

function readBookmarks(userId: string): Page[] {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY(userId));
    const parsed = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(parsed)) return [];
    const known = new Set(navItems.map((item) => item.page));
    // Equipment and Materials became the one Inventory page (2026-09-23); a star on either follows it there
    const retired: Record<string, Page> = { equipment: "inventory", materials: "inventory" };
    const pages = parsed.map((entry) => (typeof entry === "string" && retired[entry]) || entry);
    return [...new Set(pages)].filter((entry): entry is Page => typeof entry === "string" && known.has(entry as Page));
  } catch {
    return [];
  }
}

/** The starred pages, in the order they were added, plus a toggle. */
function useBookmarks(userId: string) {
  const [bookmarks, setBookmarks] = useState<Page[]>(() => readBookmarks(userId));
  useEffect(() => {
    setBookmarks(readBookmarks(userId));
  }, [userId]);
  const toggle = useCallback(
    (target: Page) => {
      setBookmarks((current) => {
        const next = current.includes(target) ? current.filter((entry) => entry !== target) : [...current, target];
        try {
          localStorage.setItem(BOOKMARKS_KEY(userId), JSON.stringify(next));
        } catch {
          /* private mode: the stars just do not persist */
        }
        return next;
      });
    },
    [userId]
  );
  return { bookmarks, toggle };
}

// NB: `Map` is the lucide icon in this file, so use a plain object rather than new Map().
const navItemByPage = Object.fromEntries(navItems.map((item) => [item.page, item])) as Record<Page, (typeof navItems)[number]>;

// Which in-app pages each onboarding program covers. The landing/hero copy that
// used to live here went away with the HUD program pages — programPages() (the
// sidebar highlight) is the only consumer of the page fields now, and the
// onboarding product picker reads icon + tone.
type ProgramRegistryEntry = {
  id: OnboardingProductId;
  label: string;
  description: string;
  icon: typeof Grid2X2;
  tone: "blue" | "green" | "purple" | "teal" | "violet" | "orange";
  primaryPage: Page;
  relatedPages: Page[];
};

const programRegistry: Record<OnboardingProductId, ProgramRegistryEntry> = {
  "time-cards": {
    id: "time-cards",
    label: "Time Cards",
    description: "Log crew hours against jobs, then approve them for payroll and job costing.",
    icon: Clock,
    tone: "blue",
    primaryPage: "timecard",
    relatedPages: ["crews"]
  }
};

function programPages(productId: OnboardingProductId) {
  const program = programRegistry[productId];
  return [program.primaryPage, ...program.relatedPages];
}

function selectedProductLabels(selectedProductIds: OnboardingProductId[]) {
  return selectedProductIds.flatMap((productId) => {
    const label = onboardingProductOptions.find((product) => product.id === productId)?.label;
    return label ? [label] : [];
  });
}

// ---- Release tags in the navigation -----------------------------------------
// HubSpot-style: a page that a recent product update introduced (see
// UpdateEntryData.introduces) wears a "New" pill for NEW_TAG_DAYS after that
// update, and pages still in beta wear "Beta" — in the rail flyout, on the hub
// icon, in Create new and next to the page title. Adding a new category is just
// `introduces: [page]` on its release entry (plus BETA_PAGES while it's beta).
const NEW_TAG_DAYS = 30;
// (nothing is in beta right now — the Sales hub was, and it is in the backlog, docs/backlog.md)
const BETA_PAGES: ReadonlySet<Page> = new Set<Page>();
type PageReleaseTag = "New" | "Beta";
function pageReleaseTag(page: Page, today = new Date()): PageReleaseTag | null {
  if (BETA_PAGES.has(page)) return "Beta";
  const cutoff = today.getTime() - NEW_TAG_DAYS * 86_400_000;
  const recentlyIntroduced = UPDATE_ENTRIES.some(
    (entry) => entry.introduces?.includes(page) && new Date(`${entry.dateTime}T00:00:00`).getTime() >= cutoff
  );
  return recentlyIntroduced ? "New" : null;
}
function PageReleaseTag({ page }: { page: Page }) {
  const tag = pageReleaseTag(page);
  return tag ? <span className={`hs-page-tag ${tag.toLowerCase()}`}>{tag}</span> : null;
}

// ---- Paid add-on programs ---------------------------------------------------
// Programs that aren't part of the workspace yet get a HubSpot-style up-arrow
// in the navigation: hovering explains the add-on, choosing it prompts where
// to buy it (Settings → Billing → Add-ons). Equipment has been part of every
// plan since 2026-09-23 (it was a $9 add-on), so it never locks a page.
const ADD_ON_PAGE_LOCKS: Partial<Record<Page, OnboardingProductId>> = {
  timecard: "time-cards"
};
type AddOnCatalogEntry = { price: string; unit: string; includedIn: ProductPlanId[]; pitch: string };
const ADD_ON_CATALOG: Record<OnboardingProductId, AddOnCatalogEntry> = {
  "time-cards": {
    price: "$8",
    unit: "per user / month",
    includedIn: ["business", "enterprise"],
    pitch: "Crew hours logged against jobs and approved for payroll and job costing."
  }
};
function isAddOnUnlocked(productId: OnboardingProductId, selectedProductIds: OnboardingProductId[], planId: ProductPlanId | ""): boolean {
  return selectedProductIds.includes(productId) || (planId !== "" && ADD_ON_CATALOG[productId].includedIn.includes(planId));
}
function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
function addOnIncludedPlanNames(productId: OnboardingProductId): string {
  return joinNames(ADD_ON_CATALOG[productId].includedIn.map((planId) => planById[planId].name));
}
// Copy for the side bubble next to a locked program in the nav flyout.
function addOnTipCopy(productId: OnboardingProductId): { title: string; body: string } {
  const program = programRegistry[productId];
  const catalog = ADD_ON_CATALOG[productId];
  return {
    title: `${program.label} add-on`,
    body: `This program is part of the ${program.label} add-on — ${catalog.price} ${catalog.unit}, or included with the ${addOnIncludedPlanNames(productId)} plans. Choose it to see where to get it.`
  };
}

const imageThemes: Record<string, string> = {
  "office-building": "linear-gradient(135deg, #d5e4f6 0%, #eef5ff 44%, #b67633 44%, #1f4975 45%, #223859 100%)",
  apartments: "linear-gradient(135deg, #cde8ef 0%, #f9fafb 48%, #8b5e34 49%, #456a84 100%)",
  "medical-center": "linear-gradient(135deg, #e4eef4 0%, #ffffff 45%, #8594a6 45%, #53657a 100%)",
  warehouse: "linear-gradient(135deg, #e7edf3 0%, #c5d3e3 45%, #df7a20 46%, #2f4158 100%)",
  "parking-garage": "linear-gradient(135deg, #f2f4f7 0%, #cbd5e1 48%, #64748b 49%, #263445 100%)"
};

// the project faces read the Colors set's four face gradients (skin §47), so they follow the set
const projectAvatarThemes: Record<string, string> = {
  "office-building": "var(--bf-color-face-2)",
  apartments: "var(--bf-color-face-1)",
  "medical-center": "var(--bf-color-face-3)",
  warehouse: "var(--bf-color-face-5)",
  "parking-garage": "var(--bf-color-face-4)",
  default: "var(--bf-color-face-2)"
};

const projectStatusOrder: Record<string, number> = {
  "In Progress": 0,
  DelayIQed: 1,
  "At Risk": 1,
  "Ready to Start": 2,
  Ready: 2,
  Planned: 2,
  "Not Started": 2,
  Complete: 3
};

const projectEditableStatuses: Status[] = [...JOB_STATUSES]; // the one status list, shared with the schedule

const projectScheduleHealthOptions: Project["scheduleHealth"][] = ["On Track", "Monitor", "At Risk", "Complete"];

type ProjectEditorMode = "create" | "edit";

function defaultProjectTargetCompletion() {
  const date = new Date();
  date.setDate(date.getDate() + 90);
  return toLocalIsoDate(date);
}

function initialProjectInput(project: Project | undefined, users: User[]): CreateProjectInput {
  // Anyone on the roster. This used to look for a "Project Manager" or "Superintendent" job
  // title; those were removed on 2026-09-19 and nothing replaced them — managing a project is
  // an assignment, not a rank, and the three levels that remain are about access, not work.
  const defaultManagerId = users[0]?.id ?? "";

  return {
    name: project?.name ?? "",
    location: project?.location ?? "",
    address: project?.address ?? "",
    type: project?.type ?? "Commercial",
    contractType: project?.contractType ?? "Fixed Price",
    managerId: project?.managerId ?? defaultManagerId,
    targetCompletion: project?.targetCompletion ?? defaultProjectTargetCompletion(),
    percentComplete: project?.percentComplete ?? 0,
    status: project?.status ?? "Not Started",
    scheduleHealth: project?.scheduleHealth ?? "On Track",
    // left undefined for a new project — "not priced yet", not zero
    value: project?.value
  };
}

/**
 * The Material Readiness slices, on the reference dashboard's chart palette.
 * Its five chart colours in its own order — chart-2 teal, chart-3 slate,
 * chart-4 sand, chart-1 coral — which keeps the ready → ordered → waiting →
 * missing reading intact while taking its hues.
 *
 * Only the coral is the reference's own hex. A slice is named by a legend, so its
 * colour IS the information and it carries the 3:1 floor for a non-text
 * indicator — against the light card AND the dark one, because this page has a
 * dark mode. Measured against white / #1b1b19, three of the reference's five fail
 * one ground or the other: chart-4 #e8c468 is 1.68 on white, chart-5 #f4a462 is
 * 2.03, and chart-3 #274754 is 9.93 on white but 2.00 on the dark card. Holding
 * both floors confines each hue to a narrow lightness band, so the other three
 * take the reference's hue and saturation at the lightness that clears both:
 *
 *   Ready    #1f756b  hue 173/58 at L29   5.50 light / 3.13 dark
 *   Ordered  #437c93  hue 197/37 at L42   4.62 / 3.73
 *   Waiting  #a47d19  hue  43/74 at L37   3.80 / 4.54
 *   Missing  #e76e50  chart-1 as shipped  3.11 / 5.54
 *
 * They are also picked to stay apart from EACH OTHER, since four slices on one
 * ring are compared to a legend: the weakest pair is 1.19, against 1.10 for the
 * green/blue/amber/red set that shipped here before. 1.19 is the ceiling, not a
 * compromise — holding 3:1 on two grounds leaves no more room than that.
 *
 * It also fixes a slice that was failing outright: the old #f59e0b amber was 2.15.
 */
// The readiness chart's four slices read the Client Desk semantic set (2026-09-15): ready is
// the ok pair's ink, ordered the info pair's, waiting the warn pair's, missing the bad pair's —
// the same four the status pills use, so a colour means one thing everywhere on the board.
const statusColors = {
  Ready: "var(--bf-color-ok)",
  Ordered: "var(--bf-color-info)",
  "Waiting on Delivery": "var(--bf-color-warn)",
  Missing: "var(--bf-color-bad)"
};

// Stable marker set for the home CTA globe (crew locations across the US).
// Defined at module scope so the reference doesn't change per render — a new
// array each render would re-initialise the cobe globe every frame.

/** The photo of each plan, on the plans overview and in the band that closes the plan's own page. */
const PLAN_PHOTOS: Record<ProductPlanId, string> = {
  free: SITE_PHOTOS.crew,
  pro: SITE_PHOTOS.building,
  business: SITE_PHOTOS.site,
  enterprise: SITE_PHOTOS.office
};

// Resolves the displayed price + note for a plan given the selected billing period.
// Yearly shows the discounted effective per-user/month rate (20% off) billed annually.
function planPricing(plan: ProductPlan, period: BillingPeriod): { price: string; note: string; save?: string } {
  if (plan.priceMonthly === null) {
    return { price: plan.price, note: plan.priceNote };
  }
  if (plan.priceMonthly === 0) {
    return { price: "$0", note: period === "yearly" ? "Per user / mo · billed yearly" : "Per user / month" };
  }
  if (period === "yearly") {
    return {
      price: formatPlanUsd(planRate(plan.id, "yearly") ?? 0),
      note: "Per user / mo · billed yearly",
      save: `Save ${Math.round(YEARLY_DISCOUNT * 100)}% vs ${formatPlanUsd(plan.priceMonthly)}/mo`
    };
  }
  return { price: formatPlanUsd(plan.priceMonthly), note: "Per user / month" };
}

// Animated dollar amount — tweens (counts) from the previous value to the new one
// whenever it changes, e.g. when the Monthly/Yearly toggle flips.
function PriceCounter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  const fmt = (v: number) => (Number.isInteger(value) ? Math.round(v).toString() : v.toFixed(2));
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const from = prev.current;
    prev.current = value;
    if (from === value) {
      node.textContent = fmt(value);
      return;
    }
    const controls = animate(from, value, {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        node.textContent = fmt(v);
      }
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `fmt` only formats; a new formatter must not restart the count
  }, [value]);
  return <span ref={ref}>{fmt(value)}</span>;
}

// Plan price display: paid plans render "$" + the animated counter; Custom stays static.
function AnimatedPlanPrice({ plan, period }: { plan: ProductPlan; period: BillingPeriod }) {
  if (plan.priceMonthly === null) return <>{plan.price}</>;
  const value = period === "yearly" ? plan.priceMonthly * (1 - YEARLY_DISCOUNT) : plan.priceMonthly;
  return (
    <>
      $<PriceCounter value={value} />
    </>
  );
}

// Monthly / Yearly toggle with a pill indicator that slides (tweens) between the two options.
function BillingToggle({
  value,
  onChange,
  className = "",
  showSave = true
}: {
  value: BillingPeriod;
  onChange: (period: BillingPeriod) => void;
  className?: string;
  /** Off for a $0 plan, where yearly billing saves nothing. */
  showSave?: boolean;
}) {
  const monthlyRef = useRef<HTMLButtonElement>(null);
  const yearlyRef = useRef<HTMLButtonElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  useEffect(() => {
    const el = value === "monthly" ? monthlyRef.current : yearlyRef.current;
    if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value]);
  return (
    <div className={`plans-billing ${className}`.trim()} role="tablist" aria-label="Billing period">
      <span
        className="plans-billing-indicator"
        aria-hidden="true"
        style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
      />
      <button
        ref={monthlyRef}
        type="button"
        role="tab"
        aria-selected={value === "monthly"}
        className={`plans-billing-opt ${value === "monthly" ? "on" : ""}`}
        onClick={() => onChange("monthly")}
      >
        Monthly
      </button>
      <button
        ref={yearlyRef}
        type="button"
        role="tab"
        aria-selected={value === "yearly"}
        className={`plans-billing-opt ${value === "yearly" ? "on" : ""}`}
        onClick={() => onChange("yearly")}
      >
        Yearly {showSave && <span className="plans-billing-save">Save {Math.round(YEARLY_DISCOUNT * 100)}%</span>}
      </button>
    </div>
  );
}
const productPlanHashes: Record<ProductPlanId, "#free-plan" | "#pro-plan" | "#business-plan" | "#enterprise-plan"> = {
  free: "#free-plan",
  pro: "#pro-plan",
  business: "#business-plan",
  enterprise: "#enterprise-plan"
};

type TutorialStatus = "idle" | "active" | "skipped" | "completed";
type TutorialValidation = "none" | "crewDialogOpen" | "crewCreated" | "jobDialogOpen" | "jobScheduled";
type TutorialTargetId =
  | "dashboard-setup-banner"
  | "dashboard-production-context"
  | "crew-add-button"
  | "crew-dialog"
  | "schedule-filters-button"
  | "schedule-alerts"
  | "schedule-job-dialog"
  | "schedule-job-submit"
  | "field-page-title"
  | "delayIQs-page-title"
  | "reports-page-title"
  | "inventory-page-title"
  | "timecard-page-title"
  | ScheduleTourTargetId;

type TutorialStep = {
  id: string;
  title: string;
  shortTitle: string;
  body: string;
  page?: Page;
  targetId?: TutorialTargetId;
  validation?: TutorialValidation;
  requirement?: string;
  /**
   * A demonstration clip for this step, served from client/public (e.g.
   * "/tutorial/create-crew.mp4"). Optional, and no such files exist yet: until one does,
   * TutorialStage plays a looping animation of the same action instead, and it picks which
   * one from `validation` and `targetId`. Naming a file here is the only change needed to
   * swap a recording in. See TutorialStage.tsx.
   */
  video?: string;
};

type TutorialSpotlightRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type TutorialPanelPosition = {
  top: number;
  left: number;
};

function clampTutorialValue(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function chooseTutorialPanelPosition(targetRect: DOMRect, panelRect: DOMRect | undefined, viewportWidth: number, viewportHeight: number) {
  const margin = 18;
  const panelWidth = Math.min(panelRect?.width ?? 430, viewportWidth - margin * 2);
  const panelHeight = Math.min(panelRect?.height ?? 360, viewportHeight - margin * 2);
  const maxLeft = viewportWidth - panelWidth - margin;
  const maxTop = viewportHeight - panelHeight - margin;
  const centerTargetVertically = clampTutorialValue(targetRect.top + targetRect.height / 2 - panelHeight / 2, margin, maxTop);
  const alignWithTarget = clampTutorialValue(targetRect.left, margin, maxLeft);
  const leftOfTarget = {
    left: targetRect.left - panelWidth - margin,
    top: centerTargetVertically
  };
  const rightOfTarget = {
    left: targetRect.right + margin,
    top: centerTargetVertically
  };
  const belowTarget = {
    left: alignWithTarget,
    top: targetRect.bottom + margin
  };
  const aboveTarget = {
    left: alignWithTarget,
    top: targetRect.top - panelHeight - margin
  };
  const sideCandidates =
    targetRect.left + targetRect.width / 2 > viewportWidth / 2
      ? [leftOfTarget, rightOfTarget, belowTarget, aboveTarget]
      : [rightOfTarget, leftOfTarget, belowTarget, aboveTarget];
  const fallback = { left: maxLeft, top: margin };
  const candidates = [...sideCandidates, fallback];

  return (
    candidates.find(
      (candidate) =>
        candidate.left >= margin &&
        candidate.top >= margin &&
        candidate.left + panelWidth <= viewportWidth - margin &&
        candidate.top + panelHeight <= viewportHeight - margin
    ) ?? {
      left: clampTutorialValue(fallback.left, margin, maxLeft),
      top: clampTutorialValue(fallback.top, margin, maxTop)
    }
  );
}

const tutorialStoragePrefix = "buildflow.tutorial.status";

function tutorialKeyPart(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "none"
  );
}

function createTutorialSetupKey({
  businessType,
  selectedPlan,
  selectedProducts
}: {
  businessType: BusinessTypeId | "";
  selectedPlan: ProductPlanId | "";
  selectedProducts: OnboardingProductId[];
}) {
  const productKey = [...selectedProducts].sort().map(tutorialKeyPart).join("+") || "core";
  return [tutorialKeyPart(businessType || "buildflow"), tutorialKeyPart(selectedPlan || "workspace"), productKey].join("--");
}

function tutorialStorageKey(setupKey: string) {
  return `${tutorialStoragePrefix}:${setupKey}`;
}

/* Tutorial progress follows the person, not the browser. Bootstrap brings the
   server copy down (`userSettings`); reads prefer it, writes go to the server
   and to localStorage (instant, and a fallback for the demo store).

   Since 2026-09-15 the tutorial is a ONE-TIME thing: a person who has seen it
   once is never shown it again, whatever trade, plan or products they set up
   later — so the record is per person (`tutorial:seen`), not per setup as it
   was. It is written the moment the tutorial is shown ("started"), so leaving
   part-way counts as seen, and upgraded to "skipped" / "completed" on the way
   out. The old per-setup records are still read, so nobody who skipped or
   finished it before this change is asked twice. */
type StoredTutorialStatus = Extract<TutorialStatus, "skipped" | "completed"> | "started";
const TUTORIAL_SEEN_KEY = "seen";
const tutorialSettingKey = (key: string) => `tutorial:${key}`;
/* The device copy of the person-level record carries the user id: the server copy is per
   person by nature, and the device copy must not let one person's tour count for the next
   person who signs in on the same browser. */
const tutorialSeenLocalKey = (userId: string) => `${tutorialStorageKey(TUTORIAL_SEEN_KEY)}:${userId}`;
const isStoredTutorialStatus = (value: string | null | undefined): value is StoredTutorialStatus =>
  value === "started" || value === "skipped" || value === "completed";

/** Has this person seen the tutorial — under the person-level record, or the setup-level one it replaced? */
function readStoredTutorialStatus(setupKey: string, userId: string): StoredTutorialStatus | null {
  const remote = [TUTORIAL_SEEN_KEY, setupKey].map((key) => readUserSetting(tutorialSettingKey(key))).find(isStoredTutorialStatus);
  if (remote) return remote;
  if (typeof window === "undefined") return null;
  const local = [tutorialSeenLocalKey(userId), tutorialStorageKey(setupKey)]
    .map((key) => window.localStorage.getItem(key))
    .find(isStoredTutorialStatus);
  return local ?? null;
}

function writeStoredTutorialStatus(status: StoredTutorialStatus, userId: string) {
  rememberUserSetting(tutorialSettingKey(TUTORIAL_SEEN_KEY), status);
  if (typeof window !== "undefined") window.localStorage.setItem(tutorialSeenLocalKey(userId), status);
  // fire-and-forget: a failed save just means this device remembers and the next one asks again
  apiSetUserSetting(tutorialSettingKey(TUTORIAL_SEEN_KEY), status).catch(() => undefined);
}

/**
 * Exported for App.test.tsx. The tutorial's personalisation used to be assertable through
 * the panel's strip of lesson chips; the 2026-09-14 redesign follows the reference
 * recording, which shows one step at a time, so the strip is gone. Two of the steps are
 * gated on really creating a crew and really scheduling a job, which means the list cannot
 * be walked in a test either. Asking this function directly is both simpler and a better
 * test of the actual behaviour than reading it back out of the DOM ever was.
 */
export function buildTutorialSteps({
  selectedBusinessType,
  selectedPlanId,
  selectedProductIds
}: {
  selectedBusinessType: BusinessTypeId | "";
  selectedPlanId: ProductPlanId | "";
  selectedProductIds: OnboardingProductId[];
}): TutorialStep[] {
  const selectedPlanName = selectedPlanId ? planById[selectedPlanId].name : "selected";
  const selectedProductsText = selectedProductLabels(selectedProductIds).join(", ") || "your selected tools";
  const businessLabel = selectedBusinessType || "your business";
  const coreSteps: TutorialStep[] = [
    {
      id: "intro",
      title: "Your BuildFlow workspace is ready",
      shortTitle: "Intro",
      body: `BuildFlow is set up for ${businessLabel} on the ${selectedPlanName} plan with ${selectedProductsText}. This tutorial will walk through the first real actions.`
    },
    {
      id: "dashboard-context",
      title: "Read your workspace context",
      shortTitle: "Dashboard",
      body: "Start on the dashboard to see the selected setup, weekly production schedule, KPIs, and active production context.",
      page: "dashboard",
      targetId: "dashboard-setup-banner"
    },
    {
      id: "open-crew-form",
      title: "Create a crew",
      shortTitle: "Create crew",
      body: "Open Add Crew. Use a sample like Tutorial Crew 1, Training, Jordan Lee, then set the labor and operator mix.",
      page: "crews",
      targetId: "crew-add-button",
      validation: "crewDialogOpen",
      requirement: "Open the Add Crew form to continue."
    },
    {
      id: "submit-crew",
      title: "Save the new crew",
      shortTitle: "Save crew",
      body: "Complete the crew form and submit it. BuildFlow will save the crew as a real demo workspace record.",
      page: "crews",
      targetId: "crew-dialog",
      validation: "crewCreated",
      requirement: "Create a crew to unlock the next step."
    },
    {
      id: "schedule-overview",
      title: "Read the Month calendar",
      shortTitle: "Month calendar",
      body: "The Month calendar shows every job on its start day as a chip, with milestone markers and holidays. Drag a chip to another day to move the job and its bookings.",
      page: "month",
      targetId: "month-calendar"
    },
    {
      id: "open-job-form",
      title: "Add a job to the schedule",
      shortTitle: "Add job",
      body: "Click the empty part of a day on the calendar, or its + button, to create a new job on that day and book it on a crew.",
      page: "month",
      targetId: "month-calendar",
      validation: "jobDialogOpen",
      requirement: "Open the Add job to schedule form to continue."
    },
    {
      id: "submit-job",
      title: "Create and schedule the job",
      shortTitle: "Schedule job",
      body: "Fill in the custom job fields, then create and schedule it. The job and assignment are saved together.",
      page: "month",
      targetId: "schedule-job-dialog",
      validation: "jobScheduled",
      requirement: "Create and schedule a job to continue."
    },
    // the guided tour of the Schedule category, one stop per view (client/src/schedule/tour.ts)
    ...scheduleTourSteps,
    // Equipment and materials are in every plan (2026-09-23), and the Inventory lists both, so its lesson is a core one
    {
      id: "inventory-overview",
      title: "Inventory",
      shortTitle: "Inventory",
      body: "Inventory lists every piece of equipment and every material line with its status. Needs attention shows what is in maintenance, missing or still waiting on delivery.",
      page: "inventory",
      targetId: "inventory-page-title"
    }
  ];

  // Keyed by the paid add-ons in `onboardingProductOptions`; the base product's
  // pages are covered by coreSteps above.
  const productSteps: Record<OnboardingProductId, TutorialStep[]> = {
    "time-cards": [
      {
        id: "product-time-cards",
        title: "Time Cards lesson",
        shortTitle: "Time Cards lesson",
        body: "TimeCard is where crews log hours against jobs, and where you review and approve them for payroll and job costing.",
        page: "timecard",
        targetId: "timecard-page-title"
      }
    ]
  };

  const selectedProductSteps = selectedProductIds.flatMap((productId) => productSteps[productId]);
  const uniqueProductSteps = selectedProductSteps.filter((step, index, steps) => steps.findIndex((item) => item.id === step.id) === index);

  return [
    ...coreSteps,
    ...uniqueProductSteps,
    {
      id: "wrap-up",
      title: "Tutorial complete",
      shortTitle: "Wrap-up",
      body: "That's the walkthrough. Crews, the Month calendar and your add-ons are all one click away in the rail on the left.",
      page: "dashboard"
    }
  ];
}

function targetExists(targetId: TutorialTargetId) {
  if (typeof document === "undefined") return false;
  return Boolean(document.querySelector(`[data-tutorial-id="${targetId}"]`));
}

function tutorialStepIsSatisfied(
  step: TutorialStep,
  data: BootstrapPayload,
  baseline: { crews: number; jobs: number; assignments: number }
) {
  switch (step.validation) {
    case "crewDialogOpen":
      return targetExists("crew-dialog");
    case "crewCreated":
      return data.crews.length > baseline.crews;
    case "jobDialogOpen":
      return targetExists("schedule-job-dialog");
    case "jobScheduled":
      return data.jobs.length > baseline.jobs && data.assignments.length > baseline.assignments;
    default:
      return true;
  }
}

function getPlanIdFromWelcomeView(view: WelcomeView): ProductPlanId | undefined {
  if (view === "freePlan") return "free";
  if (view === "proPlan") return "pro";
  if (view === "businessPlan") return "business";
  if (view === "enterprisePlan") return "enterprise";
  return undefined;
}

function BuildFlowLogoMark() {
  return (
    <span className="brand-mark buildflow-logo-mark" aria-hidden="true">
      <img src="/buildflow-logo.png" alt="" />
    </span>
  );
}

type OnboardingSelections = {
  businessType: BusinessTypeId;
  selectedPlan: ProductPlanId;
  selectedProducts: OnboardingProductId[];
  /** People who will use BuildFlow — every plan is priced per seat. */
  seats: number;
  destinationPage?: Page | "inviteTeam";
};

/* The redesign's scope class. It goes on the app shell AND on <body>, because
   every dialog in this app is a createPortal to document.body and so sits
   outside the shell — a shell-scoped rule cannot reach them. Both applications
   read this one constant, so emptying it still reverts the whole re-skin. */
const BF_SCOPE = "bf-shell";

function App() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [page, setPageRaw] = useState<Page>("welcome");
  // Clicking Home (or Schedule) in the rail while already on that page remounts it, so its
  // entrance (the panels rising in turn, the figures counting up) plays again — the reference
  // plays it on the click that opens the page, and a click on the page it is already showing
  // should too. One nonce serves both: only one of them is mounted at a time.
  const [pageEntrance, setPageEntrance] = useState(0);
  const [activeUserId, setActiveUserId] = useState("u-matt");
  const [selectedBusinessType, setSelectedBusinessType] = useState<BusinessTypeId | "">(readStoredBusinessType);
  const [selectedPlanId, setSelectedPlanId] = useState<ProductPlanId | "">(readStoredPlan);
  const [selectedProductIds, setSelectedProductIds] = useState<OnboardingProductId[]>(readStoredProducts);
  // ---- Add-on programs ---------------------------------------------------
  // A page that belongs to an add-on the workspace doesn't have yet prompts for
  // the add-on instead of opening. Every route into a page — the rail, Home
  // cards, quick links, page panels, the tutorial, the what's-new spotlight —
  // goes through setPage / openAppPage, so the gate lives here.
  const [addOnPrompt, setAddOnPrompt] = useState<OnboardingProductId | null>(null);
  /* Clicking a notification. The same two-part request the Sales pages use — a page plus an id,
     with a nonce so clicking the same notification twice works — except that the four index pages
     have filters, a saved view and pagination of their own, so the request also has to survive
     whatever was on screen when the reader left. `useRecordFocus` on the receiving page does
     that part; this only says which page and which record.

     Panels are separate because two of the seven kinds (weather, inspections) are read on the
     Dashboard and have no page to send anyone to. */
  const [recordFocus, setRecordFocus] = useState<{ page: Page; id: string; nonce: number } | null>(null);
  const [panelFocus, setPanelFocus] = useState<{ id: string; nonce: number } | null>(null);
  /* A week of the team's time to open TimeCard on: a time-cards task's link (`#open/timecard/<monday>`).
     Let go once the reader leaves TimeCard, so the next visit opens on this week as it always has. */
  const [timecardFocus, setTimecardFocus] = useState<{ week: string; nonce: number } | null>(null);
  useEffect(() => {
    if (page !== "timecard") setTimecardFocus(null);
  }, [page]);
  /* The nonce is a counter, not `Date.now()`. Two clicks inside one millisecond would collide
     on a clock, and under test the clock is frozen outright (setup.ts fakes Date so the
     fixtures' dates stay put), which would make every click after the first a no-op. */
  const focusTicket = useRef(0);
  const recordFocusFor = (target: Page) => (recordFocus?.page === target ? { id: recordFocus.id, nonce: recordFocus.nonce } : null);
  /**
   * Takes the reader to where a thing is dealt with: the bell's click-through, and every `#open/…`
   * record link followed on a cold load (./openLinks.ts, the Mac's links), through the one function
   * so the two cannot disagree. `fresh` is the workspace a load has only just brought in, which this
   * render's state has not caught up with: the job, the person and the add-ons are read off it.
   */
  const openDestination = (target: LinkDestination, fresh?: BootstrapPayload) => {
    const from = fresh ?? data;
    if (target.kind === "record") {
      setRecordFocus({ page: target.page, id: target.recordId, nonce: (focusTicket.current += 1) });
      openAppPage(target.page, fresh);
      return;
    }
    if (target.kind === "panel") {
      setPanelFocus({ id: target.panelId, nonce: (focusTicket.current += 1) });
      openAppPage("dashboard", fresh);
      return;
    }
    if (target.kind === "timecard") {
      setTimecardFocus({ week: target.week, nonce: (focusTicket.current += 1) });
      openAppPage("timecard", fresh);
      return;
    }
    const userId = from?.activeUser.id;
    if (!userId) return; // no bootstrap, no notifications to have clicked
    /* A job: the Month at the day it is about, with nothing filtered that could hide it, and its
       drawer open — where a crew is booked and its dates and status are changed. */
    if (target.kind === "job") {
      const day = target.date ?? from?.jobs.find((job) => job.id === target.jobId)?.startDate;
      writeScheduleContext(userId, {
        ...(day ? { weekStart: startOfScheduleWeek(day) } : {}),
        crewId: null,
        crewType: null,
        projectId: null,
        region: null,
        statuses: null
      });
      requestJobDrawer(target.jobId);
      openAppPage("month", fresh);
      return;
    }
    /* A booking on the calendar. The calendar is addressed by date, not by row, and it remembers
       the filters the reader last used — which can be exactly why the booking is not on screen. So
       point it at the booking's week (the month follows it) and the crew, and drop the filters that
       could hide it. This is the same thing a pasted `#schedule/month?…&crew=…` link does, through
       the same writer. */
    writeScheduleContext(userId, {
      weekStart: startOfScheduleWeek(target.date),
      crewId: target.crewId,
      crewType: null,
      projectId: null,
      region: null,
      statuses: null
    });
    openAppPage("month", fresh);
  };
  const openNotificationTarget = (target: NotificationTarget) => openDestination(target);
  /* A record link followed on a fresh load: where it goes, then the Dashboard's landing light let go
     after a moment, as the calendar's return does, so a later visit opens at the top. */
  const followOpenLink = (from: BootstrapPayload) => {
    const link = consumeOpenLink();
    if (!link) return false;
    openDestination(link, from);
    if (link.kind === "panel") {
      const nonce = focusTicket.current;
      window.setTimeout(() => setPanelFocus((current) => (current?.nonce === nonce ? null : current)), 3000);
    }
    return true;
  };
  const lockedAddOnForPage = useCallback(
    (nextPage: Page): OnboardingProductId | null => {
      const productId = ADD_ON_PAGE_LOCKS[nextPage];
      return productId && !isAddOnUnlocked(productId, selectedProductIds, selectedPlanId) ? productId : null;
    },
    [selectedProductIds, selectedPlanId]
  );
  /** The add-on a page needs that this workspace does not have, read off the workspace itself. */
  const lockedAddOnIn = (nextPage: Page, workspace: BootstrapPayload): OnboardingProductId | null => {
    const productId = ADD_ON_PAGE_LOCKS[nextPage];
    const plan = workspace.selectedPlan && isProductPlanId(workspace.selectedPlan) ? workspace.selectedPlan : "";
    return productId && !isAddOnUnlocked(productId, workspace.selectedProducts ?? [], plan) ? productId : null;
  };
  const setPage = useCallback(
    (nextPage: Page) => {
      const lockedAddOn = lockedAddOnForPage(nextPage);
      if (lockedAddOn) setAddOnPrompt(lockedAddOn);
      else setPageRaw(nextPage);
    },
    [lockedAddOnForPage]
  );
  const [selectedProjectId, setSelectedProjectId] = useState("p-riverside");
  const [settingsReturnPage, setSettingsReturnPage] = useState<Page>("dashboard");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(readRailHidden);
  useEffect(() => {
    writeRailHidden(isSidebarCollapsed);
  }, [isSidebarCollapsed]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tutorialStatus, setTutorialStatus] = useState<TutorialStatus>("idle");

  // Returns the payload so callers can branch on the workspace state (see
  // enterAfterAuth). reload() below is the void-returning form used as a prop.
  // whether a workspace load fell back to a demo session (nobody was signed in); a real sign-in clears it
  const demoFallback = useRef(false);
  /** Whose workspace is on the screen, when it isn't the demo's. Signed out elsewhere, they get the sign-in page (signedOut.ts). */
  const signedInAs = useRef("");
  /**
   * Which refresh is the newest. Two are in flight whenever a save's own refresh overlaps one the
   * live feed started, and they can answer out of order — so the older reply used to paint last
   * and wipe a change that had just been saved, while its notice still said it landed.
   */
  const newestLoad = useRef(0);
  const loadWorkspace = async (): Promise<BootstrapPayload> => {
    const ticket = (newestLoad.current += 1);
    let payload;
    try {
      payload = await retryTransient(loadBootstrap);
    } catch (err) {
      // The API gates the workspace behind a session. With no session (e.g. a
      // fresh visit or "Preview the live demo"), get a frictionless demo session
      // and retry once, so the demo works end-to-end. A real login sets its own
      // session first, so this fallback only fires when nobody is signed in.
      if (!signedInAs.current && err instanceof Error && /sign in|not authenticated|401/i.test(err.message)) {
        demoFallback.current = true;
        // somebody's own workspace was open here: the sign-in page, not a demo that looks as if their work were gone
        if (landingHidden() && getWelcomeViewFromHash() === "home" && forgetSignedIn())
          window.history.replaceState(null, "", SIGNED_OUT_URL);
        await retryTransient(apiDemoLogin);
        payload = await retryTransient(loadBootstrap);
      } else {
        throw err;
      }
    }
    // Only the newest refresh paints. An older one still returns its payload to whoever asked
    // for it — that caller wanted that answer — but it does not get to be the board.
    if (ticket === newestLoad.current) {
      setData(payload);
      signedInAs.current = demoFallback.current ? "" : (payload.account?.email ?? "");
      if (signedInAs.current) rememberSignedIn();
      syncUserSettings(payload.userSettings);
      // The signed-in owner is always the active user. Otherwise (demo store,
      // older data) keep whoever is current if they still exist.
      setActiveUserId((current) => {
        const me = payload.activeUser;
        if (me?.accountId) return me.id;
        if (current && payload.users.some((user) => user.id === current)) return current;
        return me?.id ?? current;
      });
    }
    return payload;
  };

  const reload = async (): Promise<void> => {
    await loadWorkspace();
  };

  useEffect(
    () =>
      onSignedOut(() => {
        if (!signedInAs.current) return;
        // asked once more before leaving: only a session that is really gone sends somebody away
        void apiFetchSession().catch((err: unknown) => {
          if (!signedInAs.current || !(err instanceof ApiError) || err.status !== 401) return;
          signedInAs.current = "";
          forgetSignedIn();
          signedOutPage.open();
        });
      }),
    []
  );
  useEffect(() => askNowAndThen(), []);

  // The trade lives on the org, not the browser: a sign-in from another
  // device picks it up from bootstrap and overrides whatever this browser
  // last stored, so every trade-aware surface re-bases on the same answer.
  useEffect(() => {
    const remote = data?.businessType;
    if (!remote || remote === selectedBusinessType) return;
    setSelectedBusinessType(remote);
    if (typeof window !== "undefined") window.localStorage.setItem(businessTypeStorageKey, remote);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.businessType]);

  // Same for the plan and add-ons: the org's record wins over this browser's.
  useEffect(() => {
    const plan = data?.selectedPlan;
    if (plan && isProductPlanId(plan) && plan !== selectedPlanId) {
      setSelectedPlanId(plan);
      if (typeof window !== "undefined") window.localStorage.setItem(selectedPlanStorageKey, plan);
    }
    // an add-on that has since been taken out (Schedule AI, 2026-12-28) is dropped, not looked up
    const products = data?.selectedProducts?.filter(isOnboardingProductId);
    if (products && JSON.stringify(products) !== JSON.stringify(selectedProductIds)) {
      setSelectedProductIds(products);
      if (typeof window !== "undefined") window.localStorage.setItem(selectedProductsStorageKey, JSON.stringify(products));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.selectedPlan, data?.selectedProducts]);

  const runBootstrap = () => {
    // Arriving from the Mac's Connect page to sign in: keep the way back for after the sign-in.
    rememberDesktopConnect();
    setError(null);
    setIsLoading(true);
    const loading = loadWorkspace();
    const mine = newestLoad.current;
    loading
      .then((payload) => {
        // Stripe sends the person back to "/?checkout=…&from=onboarding"; they
        // are signed in and onboarded, so open the workspace, not the landing.
        if (typeof window === "undefined") return;
        const params = new URLSearchParams(window.location.search);
        if (params.get("from") === "onboarding") {
          window.history.replaceState(null, "", window.location.pathname);
          openAppPage("dashboard");
        }
        if (params.get("from") === "settings") {
          window.history.replaceState(null, "", window.location.pathname);
          openSettingsView("billing");
        }
        // Back from connecting Google Calendar or Outlook: the Dashboard opens ON the Meetings panel, lit
        // for a moment (the same landing a notification makes), and the panel reads `?calendar=` and
        // clears it, to say how it went. The request is let go after the landing, so a later visit to
        // the Dashboard opens at the top as usual.
        if (params.get("calendar") && payload.onboardingCompletedAt) {
          openMeetingsPanel();
        }
        // Back from Google/Microsoft with a session: existing accounts go to
        // the workspace, brand-new ones carry "#business-type" and start onboarding.
        if (params.get("oauth") === "login") {
          window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
          void enterAfterAuth().catch(() => undefined);
        } else if (params.get("oauth") === "signup") {
          window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
        }
        // A schedule link on a fresh load with a session lands on its page, the way a link opened before
        // signing in does after the login. With nobody signed in the landing stays and the link is kept
        // for the way in; an onboarding, billing or OAuth return has its own destination.
        if (
          !params.get("from") &&
          !params.get("oauth") &&
          !demoFallback.current &&
          payload.onboardingCompletedAt &&
          noteScheduleDeepLink()
        ) {
          openAppPage("dashboard");
        }
        /* A record link (#open/…) on a fresh load with a session opens that record or panel, exactly
           where the bell's click-through would. It is noted either way: with nobody signed in the
           landing stays and the link waits, and signing in follows it (enterAfterAuth). */
        if (
          noteOpenLink() &&
          !params.get("from") &&
          !params.get("oauth") &&
          !params.get("calendar") &&
          !demoFallback.current &&
          payload.onboardingCompletedAt
        ) {
          followOpenLink(payload);
        }
      })
      .catch((err: unknown) => {
        // overtaken by somebody signing in: what this one was refused no longer matters
        if (mine === newestLoad.current) setError(err instanceof Error ? err.message : "Unable to load BuildFlow data");
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    runBootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the app mounts
  }, []);

  useEffect(() => {
    if (page !== "welcome" && typeof window !== "undefined") {
      if (typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom")) return;
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, [page]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    // The welcome routes name themselves, per view -- see `welcomeTitles`. React runs a child's
    // effects before its parent's, so without this guard the generic title would land last and
    // overwrite every one of them.
    if (page === "welcome") return;
    document.title = SITE_TITLE;
  }, [page]);

  const activeUser = useMemo(() => {
    if (!data) return undefined;
    return data.users.find((user) => user.id === activeUserId) ?? data.activeUser;
  }, [activeUserId, data]);

  const { bookmarks, toggle: toggleBookmark } = useBookmarks(activeUser?.id ?? "anon");

  /* The shell's layout preferences (the top bar's gear). Keyed on the signed-in
     person like the bookmarks above it, and called HERE rather than beside the
     shell's className because App has three early returns below this point --
     a hook after one of them changes the hook order between renders, which is
     exactly the error it produced the first time. */
  const appPreferences = usePreferences(readUserSetting(PREFERENCES_SETTING), `bf:prefs:${activeUser?.id ?? "anon"}`, apiSetUserSetting);
  // bookmarked schedule views: a page as it is (week, month, filters), kept as its link
  const { links: linkBookmarks, toggle: toggleLinkBookmark } = useLinkBookmarks(activeUser?.id ?? "anon");

  /* `workspace`: decide an add-on page's lock by this workspace rather than this render's copy of it —
     for a load that has only just finished, whose products the state has not caught up with yet. */
  const openAppPage = (requestedPage: Page, workspace?: BootstrapPayload | null) => {
    // a schedule link opened before signing in (#schedule/week?w=…) lands there instead of Home
    const deepLink = requestedPage === "dashboard" ? consumeScheduleDeepLink() : null;
    const nextPage: Page = deepLink ? deepLink.page : requestedPage;
    // a locked add-on page prompts for the add-on instead of opening
    const lockedAddOn = workspace ? lockedAddOnIn(nextPage, workspace) : lockedAddOnForPage(nextPage);
    if (lockedAddOn) {
      setAddOnPrompt(lockedAddOn);
      // a link followed on a fresh load has no page behind it yet: the Dashboard, with the offer over it
      if (workspace && page === "welcome") setPageRaw("dashboard");
      return;
    }
    // Funnel activation: fire once when leaving the welcome site for the app
    // (demo login / "Preview the live demo" / any welcome CTA into the product).
    if (page === "welcome" && nextPage !== "welcome") {
      track(EVENTS.enterApp, { destination: nextPage });
    }
    // a marketing hash is cleared on the way in; a schedule page writes its own link once it shows
    if (typeof window !== "undefined" && window.location.hash && !isSchedulePage(nextPage)) {
      window.history.pushState(null, "", `${window.location.pathname}${window.location.search}`);
    }
    if (workspace) setPageRaw(nextPage);
    else setPage(nextPage);
  };

  // Schedule pages live at #schedule/<page>?…: a page change pushes a history entry so Back
  // and Forward work between them, and the schedule context keeps the query current.
  const scheduleLinkUserId = data?.activeUser.id ?? null;
  useEffect(() => {
    if (typeof window === "undefined" || page === "welcome") return;
    const bare = `${window.location.pathname}${window.location.search}`;
    const current = window.location.hash;
    const currentLink = parseScheduleHash(current);
    if (isSchedulePage(page)) {
      const next = scheduleHash(page, scheduleLinkUserId ? readScheduleContext(scheduleLinkUserId) : EMPTY_SCHEDULE_CONTEXT);
      if (current === next) {
        if (window.history.state?.page !== page) window.history.replaceState({ page }, "", next);
      } else if (currentLink?.page === page) {
        window.history.replaceState({ page }, "", next);
      } else {
        window.history.pushState({ page }, "", next);
      }
    } else if (currentLink) {
      window.history.pushState({ page }, "", bare);
    } else if (window.history.state?.page !== page) {
      window.history.replaceState({ page }, "", bare);
    }
  }, [page, scheduleLinkUserId]);
  const latestSetPage = useRef(setPage);
  latestSetPage.current = setPage;
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = (event: PopStateEvent) => {
      const link = parseScheduleHash(window.location.hash);
      if (link) {
        if (scheduleLinkUserId) writeScheduleContext(scheduleLinkUserId, link.patch);
        latestSetPage.current(link.page);
        return;
      }
      const target = (event.state as { page?: Page } | null)?.page;
      if (target && target !== "welcome") latestSetPage.current(target);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [scheduleLinkUserId]);

  // The welcome subpages render off the hash (WelcomePage syncs on "hashchange"),
  // so this is how App hands an account over to the onboarding questions.
  const showOnboarding = () => {
    setPage("welcome");
    if (typeof window !== "undefined") {
      window.location.hash = "#business-type";
    }
  };

  // Auth: after a real sign-up/login the session cookie is set, so reload() loads
  // that account's own workspace, then enter the app.
  //
  // A brand-new org's workspace is empty until onboarding provisions it, so those
  // accounts go to the business-type question rather than the dashboard, which has
  // no active user yet and would render the "data is unavailable" screen. The test
  // is the workspace itself, not which form was submitted, so logging back in after
  // abandoning onboarding resumes it instead of dead-ending.
  //
  // If the workspace can't load at all, let the error reach the caller: the auth
  // form catches it, shows the reason inline, and the user stays on the login page.
  // Entering the app anyway (with no payload) stranded them on the "data is
  // unavailable" screen, whose only action is "Try again" — no route back to login.
  const enterAfterAuth = async () => {
    setError(null);
    setIsLoading(true);
    demoFallback.current = false;
    let payload: BootstrapPayload;
    try {
      payload = await loadWorkspace();
    } finally {
      setIsLoading(false);
    }
    // Onboarding is done when the owner has picked a trade — recorded on the
    // org — not when the workspace happens to contain people (the owner is
    // one from signup onward).
    if (!payload.onboardingCompletedAt) {
      // A workspace that is not set up yet has onboarding to do first; a Mac waiting on the Connect
      // page is not held open that long, so the way back to it is dropped rather than sprung later.
      forgetDesktopConnect();
      showOnboarding();
      return;
    }
    /* Signed in on the way to connecting a Mac: back to the server's Connect page, which now has a
       real session to show "Connect this Mac" to (desktopConnect.ts). */
    if (resumeDesktopConnect()) return;
    /* SIGNING IN LANDS ON THE DASHBOARD, always. The pending schedule link is drained
       first so it cannot redirect the way in.

       It used to win, because openAppPage("dashboard") consumes it — and the link is
       usually this tab's OWN leftover rather than one the person followed: a schedule
       page writes its link into the hash so it can be shared, that hash survives a
       reload, and every later sign-in then opened on whatever schedule page was last
       visited instead of the Dashboard.

       The cost is real and worth naming: someone who follows a shared schedule link
       while signed out now arrives on the Dashboard after signing in, not on that
       schedule page. Landing predictably on the Dashboard is what was asked for; the
       link is still in the hash, so the page is one reload away. */
    consumeScheduleDeepLink();
    /* The one exception is a record link (#open/…) followed while signed out — from the Mac, or an
       email. It is never this tab's leftover: the app never writes one into the address, and takes it
       out as it follows it (openLinks.ts). Someone who followed it meant it, so signing in goes there. */
    if (followOpenLink(payload)) return;
    openAppPage("dashboard");
    const settings = takeComeBack(); // signed in again on the way through a page of Settings
    if (settings) openSettingsView(settings);
  };
  const handleSignup = async (input: SignupInput) => {
    await apiSignup(input); // throws on failure (e.g. email taken) — surfaced by the form
    track(EVENTS.accountCreated, { remember: input.remember !== false });
    await enterAfterAuth();
  };
  const handleLoginSubmit = async (input: { email: string; password: string; remember?: boolean }) => {
    await apiLogin(input);
    track(EVENTS.login, { remember: input.remember !== false });
    await enterAfterAuth();
  };
  // The code from the phone was right: the first step was a password, a reset, Google or Microsoft.
  const handleSecondStep = async () => {
    track(EVENTS.login, { remember: true });
    await enterAfterAuth();
  };
  // The emailed reset link ends with a signed-in person, same as login.
  const handleResetPassword = async (token: string, password: string) => {
    await apiResetPassword(token, password);
    await enterAfterAuth();
  };
  // An accepted invite is a signed-in teammate whose workspace already exists.
  const handleAcceptInvite = async (input: { token: string; name: string; password: string; acceptTerms: true; remember?: boolean }) => {
    await apiAcceptInvite(input);
    await enterAfterAuth();
  };
  // After confirming the address: into the workspace when a session exists, else the login form.
  const handleAfterVerify = async () => {
    const session = await apiFetchSession().catch(() => null);
    if (session) {
      await enterAfterAuth();
      return true;
    }
    return false;
  };
  /* The top bar's Confirm-email pill reports the confirmation it noticed; the account in the
     workspace payload is patched so the pill — and anything else keyed on it — updates without
     a reload. */
  const markEmailVerified = (verifiedAt: string) => {
    setData((current) =>
      current?.account && !current.account.emailVerifiedAt
        ? { ...current, account: { ...current.account, emailVerifiedAt: verifiedAt } }
        : current
    );
  };

  /* Workspaces (2026-09-15): one login, several BuildFlow programs. The Dashboard's switcher
     lists them by trade; switching re-enters the app on the other one, and creating one hands
     off to the same onboarding the first workspace answered (trade, plan, invites), since the
     new workspace is the active one from the moment it exists. The list is re-read whenever
     the Dashboard is entered, so a workspace named at onboarding shows its trade on return. */
  const [workspaces, setWorkspaces] = useState<WorkspacesPayload | null>(null);
  const [workspaceBusy, setWorkspaceBusy] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const refreshWorkspaces = useCallback(() => {
    apiListWorkspaces()
      // a fake or older server can answer with something else; the switcher then simply stays away
      .then((payload) => setWorkspaces(Array.isArray(payload?.workspaces) && payload.workspaces.length > 0 ? payload : null))
      .catch(() => setWorkspaces(null));
  }, []);
  const activeWorkspaceUserId = data?.activeUser?.id;
  useEffect(() => {
    if (page === "dashboard" && activeWorkspaceUserId) refreshWorkspaces();
  }, [page, activeWorkspaceUserId, refreshWorkspaces]);
  /* The trade, the plan and the add-ons are records on the ORG, but this browser also
     remembers them (the fallback for a tenant database older than those fields). With more
     than one workspace that memory is the wrong answer the moment the active workspace
     changes: it would label the workspace being opened with the trade of the one just left --
     the Dashboard's greeting line saying "Roofing workspace" over the demo's board. So a
     workspace change drops the device memory and lets the new workspace's own bootstrap
     repopulate it; a workspace that has not picked a trade yet shows the generic experience,
     which is what it is. */
  const forgetWorkspaceScopedSelections = () => {
    setSelectedBusinessType("");
    setSelectedPlanId("");
    setSelectedProductIds([]);
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(businessTypeStorageKey);
    window.localStorage.removeItem(selectedPlanStorageKey);
    window.localStorage.removeItem(selectedProductsStorageKey);
  };

  /* Both resolve false when they fail, so the switcher keeps its menu up with the reason. */
  const handleSwitchWorkspace = async (id: string) => {
    if (workspaceBusy || workspaces?.activeId === id) return true;
    setWorkspaceBusy(true);
    setWorkspaceError(null);
    try {
      const next = await apiSwitchWorkspace(id);
      setWorkspaces(next);
      forgetWorkspaceScopedSelections();
      await enterAfterAuth();
      return true;
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : "Could not open that workspace.");
      return false;
    } finally {
      setWorkspaceBusy(false);
    }
  };
  const handleCreateWorkspace = async () => {
    if (workspaceBusy) return false;
    setWorkspaceBusy(true);
    setWorkspaceError(null);
    try {
      const next = await apiCreateWorkspace();
      setWorkspaces(next);
      // the new workspace is the active one now, and it has its onboarding to do -- starting
      // from a clean sheet, so the trade step is not pre-answered by the workspace just left
      forgetWorkspaceScopedSelections();
      await enterAfterAuth();
      return true;
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : "Could not create the workspace.");
      return false;
    } finally {
      setWorkspaceBusy(false);
    }
  };

  /* The landing page's address opens the program while the landing page is hidden
     (landing/landingVisibility.ts): the page a schedule or record link names, or the Dashboard. A
     workspace that is not set up yet goes to its onboarding first. */
  const [, setLandingVisits] = useState(0);
  const noticeLanding = () => setLandingVisits((count) => count + 1);
  const atHiddenLanding = page === "welcome" && landingHidden() && getWelcomeViewFromHash() === "home";
  useEffect(() => {
    if (!atHiddenLanding || isLoading || error) return;
    if (!data) {
      runBootstrap();
      return;
    }
    if (!data.onboardingCompletedAt) {
      showOnboarding();
      noticeLanding(); // only the hash changed, and what shows is read from it
      return;
    }
    noteScheduleDeepLink();
    if (followOpenLink(data)) return;
    openAppPage("dashboard", data);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the functions are new every render; these four say when to act
  }, [atHiddenLanding, isLoading, error, data]);

  /* With the landing page hidden, leaving the program goes to the login form: the landing's address
     would only open the program again. A page already asked for in the address (sign-up) stays. */
  const [openOnLogin, setOpenOnLogin] = useState(false);
  const showLoginInsteadOfLanding = () => {
    const toLogin = landingHidden() && getWelcomeViewFromHash() === "home";
    setOpenOnLogin(toLogin);
    if (toLogin) window.location.hash = "#create-account";
  };

  const handleLogout = async () => {
    signedInAs.current = "";
    forgetSignedIn();
    try {
      await apiLogout();
    } catch {
      /* clear locally regardless */
    }
    setData(null);
    showLoginInsteadOfLanding();
    setPage("welcome");
  };

  // Escape hatch off the data-error screen, so a failed load is never a dead end:
  // it always leaves a way back to the welcome page (and its Log in / Sign up).
  /* The demo bar's way out. The hash goes first so the welcome page is already on the sign-up form
     when it mounts, rather than landing on the home page and relying on the hashchange listener
     having attached by then. handleLogout ends the shared session, which is the point: the visitor
     should not carry the demo's cookie into their own workspace. */
  const leaveDemoForSignup = async () => {
    if (typeof window !== "undefined") window.location.hash = "#create-account";
    await handleLogout();
  };

  const returnToWelcome = () => {
    setError(null);
    showLoginInsteadOfLanding();
    setPage("welcome");
  };

  // ⌘K / Ctrl+K: the command palette — every page, and each schedule view with its key
  const [paletteOpen, setPaletteOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Portaled dialogs mount to document.body, outside the shell, so the scope has
  // to exist there too for app-shell-daylight.css to reach them.
  useEffect(() => {
    document.body.classList.add(BF_SCOPE);
    return () => document.body.classList.remove(BF_SCOPE);
  }, []);

  const paletteCommands = () => [
    ...navItems
      .filter((item) => !isSchedulePage(item.page))
      .map((item) => ({ id: `page-${item.page}`, label: item.label, group: "Pages", run: () => openAppPage(item.page) })),
    ...scheduleCommands((target) => openAppPage(target))
  ];

  /* Shows the tutorial once per person: the first look is recorded as seen right here, so a
     person who leaves part-way is not shown it again either (there is no restart — the top
     bar's Tutorial button went with this, 2026-09-15). */
  const showTutorialOnce = (setupKey: string, userId: string) => {
    if (readStoredTutorialStatus(setupKey, userId)) return;
    writeStoredTutorialStatus("started", userId);
    // everything is new to somebody who is shown around: the card on Home waits for the next update
    markSeen("card", userId);
    setTutorialStatus("active");
  };

  const closeTutorial = (status: Extract<TutorialStatus, "skipped" | "completed">) => {
    writeStoredTutorialStatus(status, activeUserId);
    setTutorialStatus("idle");
  };

  // Settings → Workspace: re-tune the org around another trade. Existing work
  // stays (the seed only fills an empty workspace); the copy, categories and
  // units follow the new answer everywhere via the bootstrap sync.
  const changeBusinessType = async (businessType: BusinessTypeId) => {
    const payload = await applyBusinessProfile({ businessType });
    setData(payload);
  };

  const completeOnboarding = async ({
    businessType,
    selectedPlan,
    selectedProducts,
    seats,
    destinationPage = "dashboard"
  }: OnboardingSelections) => {
    // Everything chosen at onboarding lives on the org, so a sign-in from
    // another device sees the same plan, add-ons and seats.
    const payload = await applyBusinessProfile({ businessType, selectedPlan, selectedProducts, seats });
    syncUserSettings(payload.userSettings);
    track(EVENTS.onboardingCompleted, { trade: businessType, plan: selectedPlan, addOns: selectedProducts.length, seats });
    const setupKey = createTutorialSetupKey({ businessType, selectedPlan, selectedProducts });
    setData(payload);
    setActiveUserId(payload.activeUser.id);
    setSelectedProjectId(payload.projects[0]?.id ?? "");
    setSelectedBusinessType(businessType);
    setSelectedPlanId(selectedPlan);
    setSelectedProductIds(selectedProducts);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(businessTypeStorageKey, businessType);
      window.localStorage.setItem(selectedPlanStorageKey, selectedPlan);
      window.localStorage.setItem(selectedProductsStorageKey, JSON.stringify(selectedProducts));
    }
    // A paid plan goes to Stripe Checkout when billing is connected. When it
    // isn't (or Stripe can't be reached) the server has already started a
    // 14-day trial, so the person still lands in their workspace.
    if (selectedPlan === "pro" || selectedPlan === "business") {
      try {
        const session = await apiFetchSession().catch(() => null);
        const checkout = await apiStartCheckout({
          plan: selectedPlan,
          period: "monthly",
          seats,
          email: session?.account.email,
          returnTo: "onboarding"
        });
        if (checkout.configured && checkout.url && typeof window !== "undefined") {
          track(EVENTS.checkoutStarted, { plan: selectedPlan, seats });
          window.location.assign(checkout.url);
          return;
        }
      } catch (error) {
        // eslint-disable-next-line no-console -- a checkout that will not open is worth a line in the console
        console.warn("[billing] checkout unavailable, continuing on trial:", error instanceof Error ? error.message : error);
      }
    }
    if (destinationPage === "inviteTeam") {
      // stay on the welcome shell, show the invite step; the tutorial starts when they land
      if (typeof window !== "undefined") window.location.hash = "#invite-team";
      setPage("welcome");
      showTutorialOnce(setupKey, payload.activeUser.id);
      return;
    }
    openAppPage(destinationPage);
    showTutorialOnce(setupKey, payload.activeUser.id);
  };

  // "Purchase in Billing" from the add-on prompt deep-links Settings → Billing → Add-ons.
  const [settingsInitialView, setSettingsInitialView] = useState<SettingsView | null>(null);
  const [settingsFocusAddOn, setSettingsFocusAddOn] = useState<OnboardingProductId | null>(null);
  const addProductToWorkspace = (productId: OnboardingProductId) => {
    const next = selectedProductIds.includes(productId) ? selectedProductIds : [...selectedProductIds, productId];
    setSelectedProductIds(next);
    if (typeof window !== "undefined") window.localStorage.setItem(selectedProductsStorageKey, JSON.stringify(next));
  };

  const openSettingsPage = () => {
    setSettingsReturnPage(page === "welcome" || page === "settings" ? "dashboard" : page);
    // opened again while it is already showing: replay its entrance, like the rail pages
    if (page === "settings") setPageEntrance((count) => count + 1);
    openAppPage("settings");
  };
  /** Open Settings straight on one view (the dashboard's "choose a plan", the Stripe return trip). */
  const openSettingsView = (view: SettingsView) => {
    setAddOnPrompt(null);
    setSettingsInitialView(view);
    setSettingsFocusAddOn(null);
    openSettingsPage();
  };
  const openSettingsBilling = (productId: OnboardingProductId) => {
    setAddOnPrompt(null);
    setSettingsInitialView("billing");
    setSettingsFocusAddOn(productId);
    openSettingsPage();
  };

  /** Home, at its Meetings panel, lit for a moment. */
  function openMeetingsPanel() {
    const nonce = (focusTicket.current += 1);
    setPanelFocus({ id: "meetings", nonce });
    window.setTimeout(() => setPanelFocus((current) => (current?.nonce === nonce ? null : current)), 3000);
    openAppPage("dashboard");
  }
  // "Import a schedule" from the named sidebar: the window opens over whatever page is showing
  const [scheduleImportOpen, setScheduleImportOpen] = useState(false);

  const closeSettingsPage = () => {
    setSettingsInitialView(null);
    setSettingsFocusAddOn(null);
    openAppPage(settingsReturnPage === "welcome" || settingsReturnPage === "settings" ? "dashboard" : settingsReturnPage);
  };

  // the program wears the new look when it is on; on the front page's side WelcomePage decides
  useLook(page === "welcome" ? null : true);

  // ---- "What's new" on login: surface the newest product update this user has
  // not acknowledged yet. Acknowledgement is stored per user on this device. ----
  const [pendingUpdate, setPendingUpdate] = useState<UpdateEntryData | null>(null);
  const unseenUpdates = useUnseenUpdates(activeUser?.id ?? "anon");
  useEffect(() => {
    // the new look says it in a small card on Home and on its Updates page (updates/)
    if (!activeUser || typeof window === "undefined" || lookOn()) return;
    const latest = UPDATE_ENTRIES[0];
    if (!latest) return;
    const seen = window.localStorage.getItem(`bf:updates:seen:${activeUser.id}`);
    setPendingUpdate(seen === latest.dateTime ? null : latest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUser?.id]);
  const dismissPendingUpdate = () => {
    if (activeUser && pendingUpdate) {
      window.localStorage.setItem(`bf:updates:seen:${activeUser.id}`, pendingUpdate.dateTime);
    }
    setPendingUpdate(null);
  };

  if (page === "welcome" && !atHiddenLanding) {
    return (
      <WelcomePage
        data={data ?? undefined}
        openOnLogin={openOnLogin}
        onHiddenLanding={noticeLanding}
        onEnterDashboard={() => openAppPage("dashboard")}
        onCompleteOnboarding={completeOnboarding}
        onOpenPage={openAppPage}
        onOpenSchedule={() => openAppPage("schedule")}
        onOpenSettings={openSettingsPage}
        onSignup={handleSignup}
        onLoginSubmit={handleLoginSubmit}
        onSecondStep={handleSecondStep}
        onResetPassword={handleResetPassword}
        onAfterVerify={handleAfterVerify}
        onAcceptInvite={handleAcceptInvite}
      />
    );
  }

  if (isLoading || (atHiddenLanding && !error)) {
    // Heading for the Dashboard: show its shape while the data loads, so the
    // first paint is the page rather than a spinner that becomes the page.
    if (page === "dashboard" || atHiddenLanding) return <DashboardSkeleton />;
    return (
      <div className="loading-screen">
        <Loader2 className="spin" />
        <span>Loading BuildFlow HUD</span>
      </div>
    );
  }

  if (error || !data || !activeUser) {
    return (
      <div className="loading-screen error-screen">
        <AlertTriangle />
        <span>{error ?? "BuildFlow data is unavailable."}</span>
        <div className="error-screen-actions">
          <button type="button" className="primary-button" onClick={runBootstrap}>
            Try again
          </button>
          <button type="button" className="error-screen-back" onClick={returnToWelcome}>
            Back to log in
          </button>
        </div>
      </div>
    );
  }

  // In the new look Settings is a window over the page you were on, so that page stays on screen behind it.
  const look = lookOn();
  const shown: { page: Page } = {
    page: look && page === "settings" ? (["welcome", "settings"].includes(settingsReturnPage) ? "dashboard" : settingsReturnPage) : page
  };
  const shellClassName = [
    "app-shell",
    BF_SCOPE,
    shown.page === "schedule" ? "schedule-shell" : "",
    shown.page === "reports" ? "reports-shell" : "",
    shown.page === "settings" ? "settings-shell" : "",
    shown.page !== "settings" && isSidebarCollapsed ? "sidebar-collapsed" : ""
  ]
    .filter(Boolean)
    .join(" ");
  /* Choosing the page already on screen plays its opening again — either sidebar */
  const navigateFromSidebar = (target: Page) => {
    if (
      target === page &&
      (target === "dashboard" ||
        target === "schedule" ||
        target === "projects" ||
        target === "crews" ||
        target === "inventory" ||
        target === "delayIQs" ||
        target === "reports" ||
        target === "timecard" ||
        target === "field" ||
        target === "bookmarks" ||
        target === "updates")
    ) {
      setPageEntrance((count) => count + 1);
    }
    setPage(target);
  };

  /** The pill or the dot beside a page's name: a new page, or updates nobody here has read yet. */
  const tagFor = (target: string): PageReleaseTag | null =>
    target === "updates" ? (unseenUpdates > 0 ? "New" : null) : pageReleaseTag(target as Page);
  const openUpdate: OpenUpdate = ({ page: target, view }) =>
    view ? openSettingsView(view as SettingsView) : target === "settings" ? openSettingsPage() : openAppPage(target as Page);

  const topBar = (
    <TopBar
      onOpenSearch={() => setPaletteOpen(true)}
      data={data}
      reportsMode={page === "reports"}
      onOpenSettings={openSettingsPage}
      onOpenBilling={() => openSettingsView("billing")}
      preferences={appPreferences}
      onEmailVerified={markEmailVerified}
      onLogout={handleLogout}
      setPage={setPage}
      bookmarks={bookmarks}
      currentPage={page}
      onToggleBookmark={toggleBookmark}
      links={linkBookmarks}
      onToggleLink={toggleLinkBookmark}
      scheduleLink={() => (isSchedulePage(page) ? scheduleLinkFor(page, readScheduleContext(data.activeUser.id), data) : null)}
      onOpenNotificationTarget={openNotificationTarget}
    />
  );
  const settingsPage = (
    <SettingsPage
      key={pageEntrance}
      onClose={closeSettingsPage}
      initialView={settingsInitialView ?? undefined}
      focusAddOn={settingsFocusAddOn}
      selectedProductIds={selectedProductIds}
      selectedPlanId={selectedPlanId}
      onAddProduct={addProductToWorkspace}
      data={data}
      reload={reload}
      onChangeBusinessType={changeBusinessType}
      appearance={appPreferences}
    />
  );
  const lookProps: LookProps | null = look
    ? {
        page: shown.page,
        mode: appPreferences.preferences.mode,
        colors: appPreferences.preferences.colors,
        font: appPreferences.preferences.font === DEFAULT_PREFERENCES.font ? null : fontStack(appPreferences.preferences.font),
        pages: navHubs.flatMap((hub) => hub.pages.map((id) => ({ id, label: navItemByPage[id].label, icon: navItemByPage[id].icon }))),
        counts: {
          projects: data.projects.length,
          crews: data.crews.length,
          inventory: data.equipment.length + data.materials.length,
          field: data.fieldUpdates.length,
          delayIQs: data.delayIQs.length
        },
        railHidden: shown.page !== "settings" && isSidebarCollapsed,
        bookmarks,
        links: linkBookmarks,
        viewLink: () => (isSchedulePage(shown.page) ? scheduleLinkFor(shown.page, readScheduleContext(data.activeUser.id), data) : null),
        locked: (target) => lockedAddOnForPage(target as Page) !== null,
        tag: tagFor,
        onOpen: (target) => navigateFromSidebar(target as Page),
        onLocked: (target) => setAddOnPrompt(lockedAddOnForPage(target as Page)),
        onSearch: () => setPaletteOpen(true),
        onSettings: openSettingsPage,
        onToggleBookmark: (target) => toggleBookmark(target as Page),
        onOpenLink: (link) => {
          openScheduleLink(link as ScheduleLink);
          setPage(link.page as Page);
        },
        onToggleLink: (link) => toggleLinkBookmark(link as ScheduleLink)
      }
    : null;

  return (
    <div className={`${shellClassName} hs-shell`} {...preferenceAttributes(appPreferences.preferences)}>
      <BodyMarks preferences={appPreferences.preferences} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={paletteCommands()} />
      {/* every <select> in the program opens this list instead of the system panel (skin §53) */}
      <SelectMenuLayer />
      <DateMenuLayer />
      <TimeMenuLayer />
      {/* a newer release published on the server: update now, schedule it, or skip it (skin §85) */}
      <UpdateNotice />
      <PanelExitLayer />
      {/* the opening: the shell arrives, then the chrome assembles (skin §74) */}
      <AppFrame />
      {/* the selected option in a button group is a pill that travels (skin §78) */}
      <SegmentPill />
      {/* every panel comes out of the thing you opened it with (skin §80) */}
      <PanelGoo />
      {/* HubSpot layout: full-width top bar, then an icon rail + content row.
          APPROVED: Settings renders the top bar again. It had no bar and no rail,
          which made it the one page in the product with no search, no create menu,
          no notifications, no account menu and no way back except its own Close
          control. The RAIL stays gated below, deliberately: Settings uses the full
          width for its own 14-category rail and two nav rails side by side is what
          the original gate was avoiding. */}
      {!look && topBar}
      <div className="hs-body">
        {(page !== "settings" || look) &&
          /* Preferences › Sidebar Style › Labeled (2026-09-27): every page by name, in groups that
             fold, instead of the icon rail — shell/LabeledSidebar.tsx, skin §86 */
          (appPreferences.preferences.sidebar === "labeled" ? (
            <LabeledSidebar
              page={page}
              switcher={
                workspaces ? (
                  <WorkspaceSwitcher
                    workspaces={workspaces}
                    onSwitch={handleSwitchWorkspace}
                    onCreate={handleCreateWorkspace}
                    busy={workspaceBusy}
                    error={workspaceError}
                  />
                ) : (
                  <span className="lbl-brand">
                    <span className="lbl-brand-tile" aria-hidden="true">
                      {(data.businessType || "BuildFlow").slice(0, 1).toUpperCase()}
                    </span>
                    <span className="lbl-label">{data.businessType || "BuildFlow"}</span>
                  </span>
                )
              }
              onOpenSearch={() => setPaletteOpen(true)}
              createItems={LABELED_CREATE}
              {...labeledSections({
                onOpenInbox: () => window.dispatchEvent(new CustomEvent(OPEN_NOTIFICATIONS_EVENT)),
                onInvite: () => openSettingsView("people"),
                onImport: () => setScheduleImportOpen(true),
                onConnectCalendar: openMeetingsPanel,
                workspaceTitle:
                  workspaces?.workspaces.find((workspace) => workspace.id === workspaces.activeId)?.title ||
                  data.businessType ||
                  "BuildFlow",
                onAddWorkspace: workspaces && workspaces.remaining > 0 ? () => void handleCreateWorkspace() : null
              })}
              whatsNew={
                look
                  ? { title: UPDATES[0].title, onOpen: () => navigateFromSidebar("updates"), page: true }
                  : UPDATE_ENTRIES[0]
                    ? { title: UPDATE_ENTRIES[0].title, onOpen: () => setPendingUpdate(UPDATE_ENTRIES[0]) }
                    : null
              }
              onNavigate={(target) => navigateFromSidebar(target as Page)}
              lockedFor={(target) => lockedAddOnForPage(target as Page)}
              onRequestAddOn={(addOn) => setAddOnPrompt(addOn as OnboardingProductId)}
              tagFor={tagFor}
              onOpenSettings={openSettingsPage}
              /* the brand and the person at the ends of the column: the EduLearn trial (2026-09-28, skin §88) */
              brand={{ name: "BuildFlow", tagline: "Plan. Build. Deliver.", logo: "/buildflow-logo.png" }}
              profile={{
                initials: data.activeUser.avatar,
                name: data.activeUser.name,
                role: data.activeUser.permission ? permissionLevelLabels[data.activeUser.permission] : data.activeUser.title
              }}
              collapsed={isSidebarCollapsed}
              onToggleCollapsed={() => setIsSidebarCollapsed((current) => !current)}
            />
          ) : (
            <Sidebar
              collapsed={isSidebarCollapsed}
              onToggleCollapsed={() => setIsSidebarCollapsed((current) => !current)}
              page={page}
              selectedProductIds={selectedProductIds}
              selectedPlanId={selectedPlanId}
              setPage={navigateFromSidebar}
              onOpenSettings={openSettingsPage}
              onRequestAddOn={setAddOnPrompt}
              bookmarks={bookmarks}
              onToggleBookmark={toggleBookmark}
              scheduleViews={<SavedViewsFlyout data={data} onOpenPage={openAppPage} />}
              onSearch={look ? () => setPaletteOpen(true) : undefined}
              counts={lookProps?.counts}
              tagFor={tagFor}
            />
          ))}
        <main className={shown.page === "settings" ? "main-panel settings-main-panel" : "main-panel"}>
          {lookProps && <LookInside {...lookProps} />}
          {/* Said before anything is clicked, not after a refusal. Everyone who opens BuildFlow
              without signing in shares this one workspace, so the server refuses its writes
              (server/src/permissions.ts) — and a program that only tells you that on the third
              attempt is a program that looks broken. The server decides; this reports it. */}
          {data.readOnly && (
            <p className="bf-demo-bar" role="status" aria-label="Shared demo">
              <Eye size={15} aria-hidden="true" />
              <span>
                <strong>Shared demo.</strong> Everyone who opens BuildFlow without signing in sees this same workspace, so it is read-only —
                anything you changed would be everyone&rsquo;s.{" "}
                <button type="button" className="bf-demo-bar-cta" onClick={leaveDemoForSignup}>
                  Create a free workspace
                </button>{" "}
                to get one of your own.
              </span>
            </p>
          )}
          <section className={shown.page === "settings" ? "settings-content-scroll" : "content-scroll"}>
            {look && <LookSky page={shown.page} />}
            {/* the page you are leaving goes rather than vanishing (docs/motion-spec.md §4).
                The children below are untouched: PageSwap only keys them by page. */}
            <PageSwap page={shown.page}>
              {shown.page === "dashboard" && (
                <Dashboard
                  key={pageEntrance}
                  onOpenBilling={() => openSettingsView("billing")}
                  onOpenSearch={() => setPaletteOpen(true)}
                  news={
                    look && tutorialStatus !== "active" ? (
                      <WhatsNew userId={activeUser.id} onOpen={openUpdate} onAll={() => navigateFromSidebar("updates")} />
                    ) : undefined
                  }
                  data={data}
                  activeUser={activeUser}
                  setPage={setPage}
                  reload={reload}
                  selectedBusinessType={selectedBusinessType}
                  selectedPlanId={selectedPlanId}
                  selectedProductIds={selectedProductIds}
                  panelFocus={panelFocus}
                  workspaces={workspaces}
                  onSwitchWorkspace={handleSwitchWorkspace}
                  onCreateWorkspace={handleCreateWorkspace}
                  workspaceBusy={workspaceBusy}
                  workspaceError={workspaceError}
                />
              )}
              {shown.page === "bookmarks" && (
                <BookmarksPage
                  key={pageEntrance}
                  bookmarks={bookmarks}
                  onToggleBookmark={toggleBookmark}
                  setPage={openAppPage}
                  selectedProductIds={selectedProductIds}
                  selectedPlanId={selectedPlanId}
                  onRequestAddOn={setAddOnPrompt}
                  links={linkBookmarks}
                  onToggleLink={toggleLinkBookmark}
                />
              )}
              {shown.page === "updates" && <UpdatesPage key={pageEntrance} userId={activeUser.id} onOpen={openUpdate} />}
              {shown.page === "schedule" && <SchedulePage key={pageEntrance} data={data} reload={reload} onOpenPage={openAppPage} />}
              {shown.page === "gantt" && (
                <GanttPage
                  data={data}
                  reload={reload}
                  onOpenSchedule={() => openAppPage("schedule")}
                  onOpenPage={openAppPage}
                  releaseTag={<PageReleaseTag page="gantt" />}
                />
              )}
              {shown.page === "kanban" && (
                <KanbanPage
                  data={data}
                  reload={reload}
                  onOpenSchedule={() => openAppPage("schedule")}
                  onOpenPage={openAppPage}
                  releaseTag={<PageReleaseTag page="kanban" />}
                />
              )}
              {shown.page === "month" && (
                <MonthPage
                  data={data}
                  reload={reload}
                  onOpenSchedule={() => openAppPage("schedule")}
                  onOpenPage={openAppPage}
                  releaseTag={<PageReleaseTag page="month" />}
                />
              )}
              {shown.page === "projects" && (
                <ProjectsPage
                  key={pageEntrance}
                  data={data}
                  reload={reload}
                  setPage={setPage}
                  selectedProjectId={selectedProjectId}
                  setSelectedProjectId={setSelectedProjectId}
                />
              )}
              {shown.page === "crews" && <CrewsPage key={pageEntrance} data={data} reload={reload} />}
              {shown.page === "inventory" && (
                <InventoryPage
                  key={pageEntrance}
                  data={data}
                  reload={reload}
                  focus={recordFocusFor("inventory")}
                  quantityHint={materialQuantityHint()}
                />
              )}
              {shown.page === "field" && (
                <FieldUpdatesPage key={pageEntrance} data={data} activeUser={activeUser} reload={reload} focus={recordFocusFor("field")} />
              )}
              {shown.page === "delayIQs" && (
                <DelayIQsPage key={pageEntrance} data={data} activeUser={activeUser} reload={reload} focus={recordFocusFor("delayIQs")} />
              )}
              {shown.page === "reports" && <ReportsPage key={pageEntrance} data={data} />}
              {shown.page === "timecard" && (
                <Suspense fallback={null}>
                  <TimeCardPage key={`${pageEntrance}:${timecardFocus?.nonce ?? 0}`} data={data} week={timecardFocus?.week} />
                </Suspense>
              )}
              {shown.page === "settings" && settingsPage}
            </PageSwap>
          </section>
        </main>
      </div>
      {look && topBar}
      {lookProps && <LookFrame {...lookProps} />}
      {/* Home has its own; this one is what "Give feedback" in the phone's More sheet opens on every other page */}
      {look && page !== "dashboard" && (
        <div className="rc-feedback">
          <FeedbackTab data={data} page={page} />
        </div>
      )}
      {look && page === "settings" && <LookWindow onClose={closeSettingsPage}>{settingsPage}</LookWindow>}
      {scheduleImportOpen && <ScheduleImportDialog onClose={() => setScheduleImportOpen(false)} onImported={reload} />}
      {addOnPrompt && (
        <AddOnPrompt
          productId={addOnPrompt}
          selectedPlanId={selectedPlanId}
          onClose={() => setAddOnPrompt(null)}
          onGoToBilling={() => openSettingsBilling(addOnPrompt)}
        />
      )}
      {pendingUpdate && tutorialStatus !== "active" && page !== "settings" && (
        <ProductUpdateModal
          entry={pendingUpdate}
          onClose={dismissPendingUpdate}
          onShowMe={() => {
            const target = pendingUpdate;
            dismissPendingUpdate();
            if (target.page) {
              openAppPage(target.page);
              spotlightUpdateTarget(target.spotlight);
            }
          }}
          onLearnMore={() => {
            const target = pendingUpdate;
            const { anchor } = target;
            dismissPendingUpdate();
            // Open the full changelog entry in a new tab; if the popup is blocked
            // (window.open returns null), fall back to opening it in this tab.
            const url = `${window.location.origin}${window.location.pathname}#updates/${anchor}`;
            const popup = window.open(url, "_blank");
            if (!popup) {
              window.location.assign(url);
              window.location.reload();
            }
          }}
        />
      )}
      {tutorialStatus === "active" && (
        <BuildFlowTutorial
          data={data}
          page={page}
          selectedBusinessType={selectedBusinessType}
          selectedPlanId={selectedPlanId}
          selectedProductIds={selectedProductIds}
          onNavigate={openAppPage}
          onSkip={() => closeTutorial("skipped")}
          onFinish={() => closeTutorial("completed")}
        />
      )}
    </div>
  );
}

// ---- "What's new" product-update modal (HubSpot-style) ----------------------
// Shown once per update per user when they land in the app. Two actions, as
// specified: take the user to where the feature lives (and pulse it), or open
// the full changelog entry on the Updates page in a new tab.
function spotlightUpdateTarget(targetId?: string) {
  if (!targetId || typeof document === "undefined") return;
  let tries = 0;
  const attempt = () => {
    const el = document.querySelector<HTMLElement>(`[data-tutorial-id="${targetId}"]`);
    if (!el) {
      if (tries++ < 14) window.setTimeout(attempt, 150);
      return;
    }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.classList.add("hs-upd-spotlight");
    window.setTimeout(() => el.classList.remove("hs-upd-spotlight"), 4200);
  };
  window.setTimeout(attempt, 260);
}

const HS_UPDATE_RAY_COLORS = ["var(--bf-color-accent)", "var(--bf-color-info)", "var(--bf-color-bad)", "var(--bf-ink-faint)"];

function ProductUpdateModal({
  entry,
  onClose,
  onShowMe,
  onLearnMore
}: {
  entry: UpdateEntryData;
  onClose: () => void;
  onShowMe: () => void;
  onLearnMore: () => void;
}) {
  const dialogRef = useRef<HTMLElement | null>(null);
  useModalDialog(dialogRef, onClose, true);
  const canShowWhere = Boolean(entry.page);

  return createPortal(
    <div className="hs-upd-backdrop" role="presentation">
      <section
        className="hs-upd-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hs-upd-title"
        aria-describedby="hs-upd-desc"
        ref={dialogRef}
      >
        <button type="button" className="hs-upd-close" aria-label="Close what's new" onClick={onClose}>
          <X size={18} />
        </button>

        {/* starburst illustration in BuildFlow's olive / plum / purple / coral (no blue since 2026-09-16) */}
        <div className="hs-upd-art" aria-hidden="true">
          <svg viewBox="0 0 220 220" width="170" height="170">
            <defs>
              <linearGradient id="hs-upd-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--bf-color-info)" />
                <stop offset="1" stopColor="var(--bf-ink-faint)" />
              </linearGradient>
            </defs>
            <g strokeWidth="4" strokeLinecap="round" fill="none">
              {Array.from({ length: 12 }, (_, index) => {
                const angle = (index * Math.PI) / 6 - Math.PI / 2;
                const inner = 50;
                const outer = index % 2 === 0 ? 96 : 80;
                const x1 = 110 + Math.cos(angle) * inner;
                const y1 = 110 + Math.sin(angle) * inner;
                const x2 = 110 + Math.cos(angle) * outer;
                const y2 = 110 + Math.sin(angle) * outer;
                return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke={HS_UPDATE_RAY_COLORS[index % 4]} />;
              })}
            </g>
            <path
              d="M110 68 C114.5 96 124 105.5 152 110 C124 114.5 114.5 124 110 152 C105.5 124 96 114.5 68 110 C96 105.5 105.5 96 110 68 Z"
              fill="url(#hs-upd-grad)"
            />
          </svg>
        </div>

        <span className="hs-upd-eyebrow">
          <Sparkles size={13} />
          What's new{entry.version ? ` · v${entry.version}` : ""} · {entry.dateLabel}
        </span>
        <h2 id="hs-upd-title" className="hs-upd-title">
          {entry.title}
        </h2>
        <p id="hs-upd-desc" className="hs-upd-desc">
          {entry.description}
        </p>

        <div className="hs-upd-actions">
          {canShowWhere && (
            <button type="button" className="hs-upd-btn hs-upd-btn-primary" onClick={onShowMe}>
              <MapPin size={16} />
              Show me where it is
            </button>
          )}
          <button
            type="button"
            className={`hs-upd-btn ${canShowWhere ? "hs-upd-btn-secondary" : "hs-upd-btn-primary"}`}
            onClick={onLearnMore}
          >
            Learn more
            <ArrowUpRight size={16} />
          </button>
        </div>
      </section>
    </div>,
    document.body
  );
}

// ---- Add-on program prompt --------------------------------------------------
// Opened from the navigation when a program that isn't part of the workspace
// is chosen: explains the add-on and points at where it can be purchased.
function AddOnPrompt({
  productId,
  selectedPlanId,
  onClose,
  onGoToBilling
}: {
  productId: OnboardingProductId;
  selectedPlanId: ProductPlanId | "";
  onClose: () => void;
  onGoToBilling: () => void;
}) {
  const dialogRef = useRef<HTMLElement | null>(null);
  useModalDialog(dialogRef, onClose, true);
  const program = programRegistry[productId];
  const catalog = ADD_ON_CATALOG[productId];
  const Icon = program.icon;
  const includedPlans = addOnIncludedPlanNames(productId);
  const currentPlan = selectedPlanId ? planById[selectedPlanId].name : null;

  return createPortal(
    <div className="hs-upd-backdrop" role="presentation">
      <section
        className="hs-upd-dialog hs-addon-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hs-addon-title"
        aria-describedby="hs-addon-desc"
        ref={dialogRef}
      >
        <button type="button" className="hs-upd-close" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <div className={`hs-addon-art tone-${program.tone}`} aria-hidden="true">
          <Icon size={38} />
          <span className="hs-addon-art-badge">
            <CircleArrowUp size={18} />
          </span>
        </div>
        <span className="hs-upd-eyebrow">
          <CircleArrowUp size={13} />
          Add-on · {catalog.price} {catalog.unit}
        </span>
        <h2 id="hs-addon-title" className="hs-upd-title">
          Get {program.label}
        </h2>
        <p id="hs-addon-desc" className="hs-upd-desc">
          {program.description} {catalog.pitch}
        </p>
        <div className="hs-addon-where">
          <span className="hs-addon-where-ico">
            <CreditCard size={16} />
          </span>
          <div>
            <strong>Where to get it</strong>
            <span>
              Settings → Billing → Add-ons: add {program.label} to {currentPlan ? `your ${currentPlan} plan` : "your plan"} for{" "}
              {catalog.price} {catalog.unit}. It comes included with the {includedPlans} plans.
            </span>
          </div>
        </div>
        <div className="hs-upd-actions">
          <button type="button" className="hs-upd-btn hs-upd-btn-primary" onClick={onGoToBilling}>
            <ShoppingCart size={16} />
            Purchase in Billing
          </button>
          <button type="button" className="hs-upd-btn hs-upd-btn-secondary" onClick={onClose}>
            Not now
          </button>
        </div>
      </section>
    </div>,
    document.body
  );
}

function WelcomePage({
  data,
  openOnLogin = false,
  onHiddenLanding,
  onEnterDashboard,
  onCompleteOnboarding,
  onOpenPage,
  onOpenSchedule,
  onSignup,
  onLoginSubmit,
  onSecondStep,
  onResetPassword,
  onAfterVerify,
  onAcceptInvite
}: {
  data?: BootstrapPayload;
  /** Open the account page on the login form rather than sign-up. */
  openOnLogin?: boolean;
  /** Someone went "home" while the landing page is hidden: App opens the program. */
  onHiddenLanding: () => void;
  onEnterDashboard: () => void;
  onCompleteOnboarding: (selections: OnboardingSelections) => Promise<void> | void;
  onOpenPage: (page: Page) => void;
  onOpenSchedule: () => void;
  onOpenSettings: () => void;
  onSignup: (input: SignupInput) => Promise<void>;
  onLoginSubmit: (input: { email: string; password: string; remember?: boolean }) => Promise<void>;
  onSecondStep: () => Promise<void>;
  onResetPassword: (token: string, password: string) => Promise<void>;
  onAfterVerify: () => Promise<boolean>;
  onAcceptInvite: (input: { token: string; name: string; password: string; acceptTerms: true; remember?: boolean }) => Promise<void>;
}) {
  // Representative marketing figures for the welcome stats. The pre-login demo
  // dataset is tiny (often empty), so floor these so the overview counters read
  // as a real operation instead of collapsing toward "0".
  const [activeWelcomeMenu, setActiveWelcomeMenu] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMenuSection, setMobileMenuSection] = useState<string | null>(null);
  const [welcomeView, setWelcomeView] = useState<WelcomeView>(getWelcomeViewFromHash);
  useLook(GETTING_IN.includes(welcomeView));
  const [updatesAnchor, setUpdatesAnchor] = useState<string | null>(readUpdatesAnchorFromHash);
  const [pendingBusinessType, setPendingBusinessType] = useState<BusinessTypeId | "">(readStoredBusinessType);
  const welcomeMenuCloseTimer = useRef<number | null>(null);
  const activeMenu = WELCOME_MENUS.find((menu) => menu.id === activeWelcomeMenu);
  const activePlanId = getPlanIdFromWelcomeView(welcomeView);
  const activeAutomationConfig =
    welcomeView === "weatherIntegration" || welcomeView === "delayIQDetection" ? automationConfigs[welcomeView] : undefined;
  const activeOverviewVariant = overviewVariantForView(welcomeView);
  const isReskinView =
    welcomeView === "home" ||
    welcomeView === "overview" ||
    welcomeView === "plansOverview" ||
    activeOverviewVariant !== null ||
    Boolean(activePlanId) ||
    welcomeView === "crewScheduling" ||
    welcomeView === "fieldUpdatesDelayIQs" ||
    welcomeView === "materialsReadiness" ||
    welcomeView === "equipmentTracking" ||
    welcomeView === "productionReports" ||
    welcomeView === "comparePlans" ||
    welcomeView === "contactSales" ||
    welcomeView === "privacy" ||
    welcomeView === "terms" ||
    welcomeView === "security" ||
    welcomeView === "templates" ||
    welcomeView === "integrations" ||
    welcomeView === "mac" ||
    welcomeView === "about" ||
    welcomeView === "helpCenter" ||
    welcomeView === "weatherIntegration" ||
    welcomeView === "delayIQDetection" ||
    welcomeView === "waitlist" || // waitlist (removable)
    welcomeView === "updates";
  const activeSolution =
    welcomeView === "solutionSchedule" || welcomeView === "solutionField" || welcomeView === "solutionReports"
      ? solutionPagesByView[welcomeView]
      : undefined;
  const activeBusinessSize =
    welcomeView === "businessStartups" || welcomeView === "businessSmallBusinesses" || welcomeView === "businessEnterprise"
      ? businessSizePagesByView[welcomeView]
      : undefined;

  const clearWelcomeMenuClose = () => {
    if (welcomeMenuCloseTimer.current === null || typeof window === "undefined") return;
    window.clearTimeout(welcomeMenuCloseTimer.current);
    welcomeMenuCloseTimer.current = null;
  };

  const scheduleWelcomeMenuClose = () => {
    clearWelcomeMenuClose();
    if (typeof window === "undefined") {
      setActiveWelcomeMenu(null);
      return;
    }
    welcomeMenuCloseTimer.current = window.setTimeout(() => {
      setActiveWelcomeMenu(null);
      welcomeMenuCloseTimer.current = null;
    }, 240);
  };

  const openWelcomeMenu = (menuId: string) => {
    clearWelcomeMenuClose();
    setActiveWelcomeMenu(menuId);
  };

  useEffect(() => () => clearWelcomeMenuClose(), []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncWelcomeView = () => setWelcomeView(getWelcomeViewFromHash());
    syncWelcomeView();
    window.addEventListener("hashchange", syncWelcomeView);
    return () => window.removeEventListener("hashchange", syncWelcomeView);
  }, []);

  // Analytics: record every welcome view as a funnel pageview (this is a hash SPA,
  // so route changes don't produce native pageviews — we send them manually).
  useEffect(() => {
    trackPageView(welcomeView);
  }, [welcomeView]);

  const hiddenLanding = welcomeView === "home" && landingHidden();
  useEffect(() => {
    if (hiddenLanding) onHiddenLanding();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per arrival; the callback is new every render
  }, [hiddenLanding]);

  // The tab, the history entry and the bookmark name. Same reason as the pageview above: a hash
  // SPA changes route without the browser noticing, so nothing updates the title unless we do.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const name = welcomeTitles[welcomeView];
    document.title = name ? `${name} — BuildFlow` : SITE_TITLE;
  }, [welcomeView]);

  // Mobile menu: close whenever the view changes (any navigation).
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileMenuSection(null);
  }, [welcomeView]);

  // Mobile menu: ESC to close, lock body scroll, and close if resized to desktop.
  useEffect(() => {
    if (!mobileMenuOpen || typeof window === "undefined") return;
    const close = () => {
      setMobileMenuOpen(false);
      setMobileMenuSection(null);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onResize = () => {
      if (window.innerWidth > 980) close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const scrollWelcomeToTop = () => {
    if (typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom")) return;
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    } catch {
      // Ignore test environments that do not implement scrolling.
    }
  };

  useEffect(() => {
    if (welcomeView === "home" || typeof window === "undefined") return;
    // A deep-link into a specific update scrolls to its own anchor; don't yank
    // it back to the top here.
    if (welcomeView === "updates" && updatesAnchor) return;
    if (typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom")) return;
    scrollWelcomeToTop();
    if (!window.requestAnimationFrame) return;
    const frameIds: number[] = [];
    frameIds.push(
      window.requestAnimationFrame(() => {
        scrollWelcomeToTop();
        frameIds.push(window.requestAnimationFrame(scrollWelcomeToTop));
      })
    );
    return () => frameIds.forEach((frameId) => window.cancelAnimationFrame(frameId));
    // updatesAnchor is read above but intentionally omitted from deps: it is always
    // set together with welcomeView (in showUpdatesPage), so this effect already sees
    // the current value when welcomeView changes. Keeping deps at [welcomeView] also
    // preserves the array size the hook was created with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [welcomeView]);

  const showWelcomeHome = () => {
    clearWelcomeMenuClose();
    setWelcomeView("home");
    setActiveWelcomeMenu(null);
    if (typeof window !== "undefined") {
      if (window.location.hash) {
        window.history.pushState(null, "", `${window.location.pathname}${window.location.search}`);
      }
      if (window.requestAnimationFrame) {
        window.requestAnimationFrame(scrollWelcomeToTop);
      } else {
        scrollWelcomeToTop();
      }
    }
  };

  const showWelcomeSubpage = (view: Exclude<WelcomeView, "home">, hash: WelcomeHash, skipScrollTop = false) => {
    clearWelcomeMenuClose();
    setWelcomeView(view);
    setActiveWelcomeMenu(null);
    if (typeof window !== "undefined") {
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
      // A deep-link into a subpage (e.g. a specific update) scrolls to its anchor
      // itself, so skip the default scroll-to-top that would fight it.
      if (skipScrollTop) return;
      const scrollToTop = () => {
        if (typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom")) return;
        try {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch {
          // Ignore test environments that do not implement scrolling.
        }
      };
      if (window.requestAnimationFrame) {
        window.requestAnimationFrame(scrollToTop);
      } else {
        scrollToTop();
      }
    }
  };

  const showUpdatesPage = (anchor?: string) => {
    setUpdatesAnchor(anchor ?? null);
    showWelcomeSubpage("updates", "#updates", Boolean(anchor));
  };
  const showHelpCenterPage = () => showWelcomeSubpage("helpCenter", "#help-center");
  const showComparePlansPage = () => showWelcomeSubpage("comparePlans", "#compare-plans");
  const showContactSalesPage = () => showWelcomeSubpage("contactSales", "#contact-sales");
  // Sent here by the Mac's Connect page, the person has an account to sign in to, so the form opens on it.
  const [accountMode, setAccountMode] = useState<"login" | "signup">(() =>
    openOnLogin || pendingDesktopConnect() || arrival() ? "login" : "signup"
  );
  const showCreateAccountPage = () => {
    setAccountMode("signup");
    showWelcomeSubpage("createAccount", "#create-account");
  };
  const showLoginPage = () => {
    setAccountMode("login");
    showWelcomeSubpage("createAccount", "#create-account");
  };
  const showBusinessTypePage = () => showWelcomeSubpage("businessType", "#business-type");
  const showAdditionalProductsPage = () => showWelcomeSubpage("additionalProducts", "#additional-products");
  const handleBusinessTypeSelected = (businessType: BusinessTypeId) => {
    track(EVENTS.tradeChosen, { trade: businessType });
    setPendingBusinessType(businessType);
    showAdditionalProductsPage();
  };

  // The BuildFlow HUD launcher was removed: finishing the additional-products
  // step now completes onboarding and drops straight into the Dashboard.
  // Plan step → invite step → workspace. The trade/plan/seats are applied to the
  // org right away (so the invite step already has a real workspace behind it)
  // and the invite step's "Done" opens the dashboard.
  const [, setPendingSetup] = useState<{ selectedPlan: ProductPlanId; selectedProducts: OnboardingProductId[]; seats: number } | null>(
    null
  );
  /* The last onboarding step is the only real wait in the funnel: the server applies the
     trade, the plan and the seats to the org and seeds a starter workspace behind it, and a
     paid plan then opens a Stripe Checkout session too. `settingUp` is true for exactly that
     span, and SetupStage decides for itself whether the wait was long enough to be worth
     showing — see the note in SetupStage.tsx. It never pads the work. */
  const [settingUp, setSettingUp] = useState(false);
  const showSetupStage = useSetupStage(settingUp);
  const finishOnboarding = async (selectedPlan: ProductPlanId, selectedProducts: OnboardingProductId[], seats: number) => {
    track(EVENTS.planChosen, { plan: selectedPlan, addOns: selectedProducts.length, seats });
    setPendingSetup({ selectedPlan, selectedProducts, seats });
    setSettingUp(true);
    try {
      await onCompleteOnboarding({
        businessType: pendingBusinessType || fallbackBusinessType,
        selectedPlan,
        selectedProducts,
        seats,
        destinationPage: "inviteTeam"
      });
    } finally {
      // `finally`, so a failed setup does not leave the stage up over a page nobody can use
      setSettingUp(false);
    }
  };
  const finishInviteStep = () => {
    setPendingSetup(null);
    onEnterDashboard();
  };

  // Onboarding pages need a real signup behind them. Signed out, the API's
  // self-heal would silently hand the trade/plan to the shared demo org, so
  // anyone landing here without a real session goes to create-account first.
  const onboardingViews: WelcomeView[] = ["businessType", "additionalProducts", "inviteTeam"];
  useEffect(() => {
    if (!onboardingViews.includes(welcomeView)) return;
    let cancelled = false;
    apiFetchSession()
      .then((session) => {
        // The demo is turned away too -- except when its active workspace is one it created
        // beside the demo workspace (a dated trial marks those, 2026-09-15): that one is a
        // fresh org of its own, so the trade, the plan AND the invite step all belong to it
        // and none of them can touch the shared demo data.
        const demoOnItsOwnNewWorkspace = Boolean(session?.demo && data?.workspaceTrial);
        if (!cancelled && (!session || (session.demo && !demoOnItsOwnNewWorkspace))) showCreateAccountPage();
      })
      .catch(() => {
        if (!cancelled) showCreateAccountPage();
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [welcomeView]);

  /** A press on a menu entry, an overview button or a footer link: the route table says which page the address is. */
  const openWelcomeHash = (hash: string) => {
    const view = welcomeRoutes[hash];
    if (view === "updates") showUpdatesPage();
    // where the main button goes from launch day: the form opens on a new account, not on signing in
    else if (view === "createAccount") showCreateAccountPage();
    else if (view && view !== "home") showWelcomeSubpage(view, hash as WelcomeHash);
  };
  /** The main button of every public page: its words and its address are MAIN_CTA's (landing/cta.ts). */
  const openMainCta = () => openWelcomeHash(MAIN_CTA.hash);

  if (hiddenLanding) return <DashboardSkeleton />;

  // The landing page itself (2026-09-27: linear.app's homepage, rebuilt in light mode), with
  // nothing of the marketing shell around it: it brings its own header and footer.
  if (welcomeView === "home") {
    // Its changelog is the Updates page's four newest entries.
    const landingUpdates: LandingUpdate[] = PUBLIC_UPDATES.slice(0, 4).map(({ anchor, title, summary, dateTime }) => ({
      anchor,
      title,
      summary,
      dateTime
    }));
    return (
      <LandingPage
        logo={<BuildFlowLogoMark />}
        onLogin={showLoginPage}
        onNavigate={openWelcomeHash}
        updates={landingUpdates}
        onOpenUpdate={showUpdatesPage}
      />
    );
  }

  return (
    <div className={`welcome-page ${isReskinView ? "welcome-rx" : ""} ${isReskinView ? "" : "updates-open"}`}>
      {/* Over everything, and only while the org is actually being built. It is `fixed`, so
          it covers whichever onboarding screen is behind it without that screen needing to
          know about it. */}
      {showSetupStage && <SetupStage />}
      {/* createAccount + businessType + additionalProducts are full-bleed onboarding
          screens (100vh, own brand mark) — the marketing nav would push them down and
          clip the panel. */}
      {welcomeView !== "createAccount" &&
        welcomeView !== "resetPassword" &&
        welcomeView !== "lostPhone" &&
        welcomeView !== "verifyEmail" &&
        welcomeView !== "acceptInvite" &&
        welcomeView !== "inviteTeam" &&
        welcomeView !== "businessType" &&
        welcomeView !== "additionalProducts" &&
        welcomeView !== "waitlist" /* waitlist (removable) */ && (
          <>
            <header className="welcome-nav">
              <button className="welcome-brand" type="button" onClick={showWelcomeHome}>
                <BuildFlowLogoMark />
                <strong>BuildFlow</strong>
              </button>
              <nav
                aria-label="Welcome"
                onMouseEnter={clearWelcomeMenuClose}
                onMouseLeave={scheduleWelcomeMenuClose}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    clearWelcomeMenuClose();
                    setActiveWelcomeMenu(null);
                  }
                }}
              >
                {WELCOME_MENUS.map((menu) => (
                  <button
                    key={menu.id}
                    type="button"
                    className="welcome-nav-trigger"
                    aria-haspopup="true"
                    aria-expanded={activeWelcomeMenu === menu.id}
                    aria-controls={`welcome-menu-${menu.id}`}
                    onClick={() => openWelcomeMenu(menu.id)}
                    onFocus={() => openWelcomeMenu(menu.id)}
                    onMouseEnter={() => openWelcomeMenu(menu.id)}
                  >
                    {menu.label} <ChevronDown size={18} />
                  </button>
                ))}
                {activeMenu && (
                  <div className="welcome-rx" style={{ display: "contents" }}>
                    <div
                      className="welcome-mega-menu wx-mega"
                      id={`welcome-menu-${activeMenu.id}`}
                      role="menu"
                      aria-label={`${activeMenu.label} menu`}
                      onMouseEnter={clearWelcomeMenuClose}
                      onMouseLeave={scheduleWelcomeMenuClose}
                    >
                      <div className="wx-mega-intro">
                        <h3>{activeMenu.intro}</h3>
                        <button type="button" className="wx-mega-cta" onClick={() => openWelcomeHash(activeMenu.overview)}>
                          See overview <ArrowRight size={16} />
                        </button>
                      </div>
                      <div className="wx-mega-cols">
                        {activeMenu.columns.map((column) => (
                          <section key={column.heading}>
                            <h4>{column.heading}</h4>
                            {column.items.map((item) => (
                              <InteractiveHoverLink
                                key={item.hash}
                                compact
                                role="menuitem"
                                className="wx-mega-hover"
                                heading={item.label}
                                subheading={item.blurb}
                                imgSrc={item.image}
                                href={item.hash}
                                onClick={(event) => {
                                  event.preventDefault();
                                  openWelcomeHash(item.hash);
                                }}
                              />
                            ))}
                          </section>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </nav>
              <div className="welcome-nav-actions">
                <button className="welcome-blue-button" onClick={openMainCta} aria-label={`${MAIN_CTA.label} from welcome navigation`}>
                  {MAIN_CTA.label}
                </button>
                <button className="welcome-link-button" onClick={showLoginPage} aria-label="Login from welcome navigation">
                  Log in
                </button>
                {/* the menu and its button are drawn by the .welcome-rx rules on every front page */}
                <div className="welcome-rx" style={{ display: "contents" }}>
                  <button
                    type="button"
                    className={`welcome-nav-burger${mobileMenuOpen ? " is-open" : ""}`}
                    aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={mobileMenuOpen}
                    aria-controls="welcome-mobile-menu"
                    onClick={() => setMobileMenuOpen((open) => !open)}
                  >
                    <span />
                    <span />
                    <span />
                  </button>
                </div>
              </div>
            </header>
            {mobileMenuOpen && (
              <div className="welcome-rx" style={{ display: "contents" }}>
                <div className="welcome-mobile-menu" id="welcome-mobile-menu" role="dialog" aria-modal="true" aria-label="Menu">
                  <nav className="welcome-mobile-menu-scroll" aria-label="Mobile navigation">
                    {WELCOME_MENUS.map((menu) => {
                      const open = mobileMenuSection === menu.id;
                      return (
                        <div className={`wmm-section${open ? " open" : ""}`} key={menu.id}>
                          <InteractiveHoverLink
                            heading={menu.label}
                            subheading={menu.blurb}
                            imgSrc={menu.image}
                            expanded={open}
                            controlsId={`wmm-body-${menu.id}`}
                            className="wmm-hover-head"
                            onClick={() => setMobileMenuSection((current) => (current === menu.id ? null : menu.id))}
                          />
                          <div className="wmm-body" id={`wmm-body-${menu.id}`}>
                            <div className="wmm-body-inner">
                              {menu.columns
                                .flatMap((column) => column.items)
                                .map((item) => (
                                  <a
                                    key={item.hash}
                                    href={item.hash}
                                    onClick={(event) => {
                                      event.preventDefault();
                                      openWelcomeHash(item.hash);
                                      setMobileMenuOpen(false);
                                      setMobileMenuSection(null);
                                    }}
                                  >
                                    {item.label}
                                  </a>
                                ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div className="wmm-cta-row">
                      <button
                        type="button"
                        className="welcome-blue-button wmm-waitlist"
                        onClick={() => {
                          openMainCta();
                          setMobileMenuOpen(false);
                        }}
                      >
                        {MAIN_CTA.label}
                      </button>
                      <button
                        type="button"
                        className="wmm-login"
                        onClick={() => {
                          onOpenSchedule();
                          setMobileMenuOpen(false);
                        }}
                      >
                        Open the demo
                      </button>
                    </div>
                  </nav>
                </div>
              </div>
            )}
          </>
        )}

      {welcomeView === "createAccount" && accountMode === "login" ? (
        /* Signing in is the flow's own design (onboarding/LoginPage.tsx, 2026-09-22) — the same
           column, card and beats, without the five-step progress it is not part of. */
        <LoginPage
          onBack={showWelcomeHome}
          onLoginSubmit={onLoginSubmit}
          onSecondStep={onSecondStep}
          onSwitchToSignup={showCreateAccountPage}
        />
      ) : welcomeView === "createAccount" || welcomeView === "businessType" || welcomeView === "additionalProducts" ? (
        /* Signing up and setting the workspace up are one five-step flow (onboarding/, 2026-09-22).
           It stays mounted across the three hashes so a step can fade into the next; the hash says
           which group of steps it is on. */
        <OnboardingFlow
          entry={
            welcomeView === "createAccount" ? "create-account" : welcomeView === "businessType" ? "business-type" : "additional-products"
          }
          plans={productPlans}
          onSignup={onSignup}
          onTradeChosen={handleBusinessTypeSelected}
          onBackToTrade={showBusinessTypePage}
          onFinish={(plan, seats) => finishOnboarding(plan, [], seats)}
          onLogIn={showLoginPage}
          onBack={showWelcomeHome}
          onContactSales={showContactSalesPage}
        />
      ) : welcomeView === "resetPassword" ? (
        /* The three pages an emailed link lands on are the flow's design too (onboarding/,
           2026-09-22) — the same column, card and beats as signing in. */
        <ResetPasswordPage onBack={showLoginPage} onReset={onResetPassword} onSecondStep={onSecondStep} />
      ) : welcomeView === "verifyEmail" ? (
        <VerifyEmailPage onContinue={onAfterVerify} onLogin={showLoginPage} />
      ) : welcomeView === "acceptInvite" ? (
        <AcceptInvitePage onAccept={onAcceptInvite} onLogin={showLoginPage} />
      ) : welcomeView === "lostPhone" ? (
        <LostPhonePage onLogin={showLoginPage} />
      ) : welcomeView === "inviteTeam" ? (
        /* the signup flow's last step, on the flow's own design (onboarding/, 2026-09-22) */
        <InviteTeamPage onDone={finishInviteStep} />
      ) : welcomeView === "crewScheduling" ? (
        <WelcomeCrewSchedulingPage onBack={showWelcomeHome} onOpenSchedule={onOpenSchedule} onGetStarted={openMainCta} />
      ) : welcomeView === "fieldUpdatesDelayIQs" ? (
        <WelcomeFieldUpdatesDelayIQsPage onBack={showWelcomeHome} onOpenField={() => onOpenPage("field")} onGetStarted={openMainCta} />
      ) : welcomeView === "materialsReadiness" ? (
        <WelcomeMaterialsReadinessPage
          onBack={showWelcomeHome}
          onOpenMaterials={() => onOpenPage("inventory")}
          onGetStarted={openMainCta}
        />
      ) : welcomeView === "equipmentTracking" ? (
        <WelcomeEquipmentTrackingPage onBack={showWelcomeHome} onOpenEquipment={() => onOpenPage("inventory")} onGetStarted={openMainCta} />
      ) : welcomeView === "productionReports" ? (
        <WelcomeProductionReportsPage onBack={showWelcomeHome} onOpenReports={() => onOpenPage("reports")} onGetStarted={openMainCta} />
      ) : welcomeView === "waitlist" /* waitlist (removable feature) */ ? (
        <WelcomeWaitlistPage onBack={showWelcomeHome} />
      ) : activeAutomationConfig ? (
        <WelcomeAutomationPage
          config={activeAutomationConfig}
          onBack={showWelcomeHome}
          onOpenDemo={() => onOpenPage(welcomeView === "delayIQDetection" ? "delayIQs" : "dashboard")}
          onGetStarted={openMainCta}
        />
      ) : welcomeView === "updates" ? (
        <WelcomeUpdatesPage initialAnchor={updatesAnchor} onBack={showWelcomeHome} />
      ) : welcomeView === "helpCenter" ? (
        <HelpPage footer={<SiteFooter logo={<BuildFlowLogoMark />} onBack={showWelcomeHome} />} onOpenHash={openWelcomeHash} />
      ) : welcomeView === "about" ? (
        <WelcomeAboutPage onBack={showWelcomeHome} onOpenSchedule={onOpenSchedule} onGetStarted={openMainCta} />
      ) : activeSolution ? (
        <SolutionPage
          page={activeSolution}
          footer={<SiteFooter logo={<BuildFlowLogoMark />} onBack={showWelcomeHome} />}
          onOpenProgram={onOpenPage}
          onGetStarted={openMainCta}
          onOpenHash={openWelcomeHash}
        />
      ) : activeBusinessSize ? (
        <BusinessSizePage
          page={activeBusinessSize}
          footer={<SiteFooter logo={<BuildFlowLogoMark />} onBack={showWelcomeHome} />}
          onGetStarted={activeBusinessSize.id === "enterprise" ? showContactSalesPage : openMainCta}
          onOpenDemo={onOpenSchedule}
          onOpenHash={openWelcomeHash}
        />
      ) : welcomeView === "comparePlans" ? (
        <WelcomeComparePlansPage
          onBack={showWelcomeHome}
          onGetStarted={openMainCta}
          onOpenDemo={onOpenSchedule}
          onContactSales={showContactSalesPage}
        />
      ) : welcomeView === "contactSales" ? (
        <WelcomeContactSalesPage onBack={showWelcomeHome} onOpenDemo={onOpenSchedule} />
      ) : welcomeView === "privacy" || welcomeView === "terms" || welcomeView === "security" ? (
        <WelcomeLegalPage key={welcomeView} doc={welcomeView} onBack={showWelcomeHome} onContactSales={showContactSalesPage} />
      ) : welcomeView === "templates" ? (
        <WelcomeTemplatesPage onBack={showWelcomeHome} onGetStarted={openMainCta} onOpenDemo={onOpenSchedule} />
      ) : welcomeView === "integrations" ? (
        <WelcomeIntegrationsPage
          onBack={showWelcomeHome}
          onGetStarted={openMainCta}
          onOpenDemo={onOpenSchedule}
          onContactSales={showContactSalesPage}
        />
      ) : welcomeView === "mac" ? (
        <MacDownloadPage footer={<SiteFooter logo={<BuildFlowLogoMark />} onBack={showWelcomeHome} />} />
      ) : activePlanId ? (
        <WelcomePlanShowcase
          plan={planById[activePlanId]}
          onBack={showWelcomeHome}
          onGetStarted={activePlanId === "enterprise" ? showContactSalesPage : openMainCta}
          onOpenDemo={onOpenSchedule}
          onOpenPlans={showComparePlansPage}
          onShowHelp={showHelpCenterPage}
        />
      ) : welcomeView === "overview" ? (
        <WelcomeProductOverviewPage
          onBack={showWelcomeHome}
          onGetStarted={openMainCta}
          onOpenSchedule={onOpenSchedule}
          onOpenHash={openWelcomeHash}
          onShowUpdates={showUpdatesPage}
          onShowHelp={showHelpCenterPage}
        />
      ) : welcomeView === "plansOverview" ? (
        <WelcomePlansOverviewPage
          onBack={showWelcomeHome}
          onGetStarted={openMainCta}
          onOpenDemo={onOpenSchedule}
          onOpenHash={openWelcomeHash}
        />
      ) : activeOverviewVariant ? (
        <WelcomeOverviewPage
          variant={activeOverviewVariant}
          onBack={showWelcomeHome}
          onGetStarted={openMainCta}
          onOpenDemo={onOpenSchedule}
          onOpenHash={openWelcomeHash}
        />
      ) : null}
    </div>
  );
}

function WxMagnetic({
  children,
  className,
  onClick,
  ariaLabel,
  strength = 0.34,
  disabled = false,
  submit = false
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  strength?: number;
  disabled?: boolean;
  /** Sends the form it stands in, so the Enter key does too. */
  submit?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const handleMove = (event: MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el || disabled) return;
    const rect = el.getBoundingClientRect();
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
  };
  const reset = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <button
      ref={ref}
      type={submit ? "submit" : "button"}
      className={className}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

/* "Bloom Field" mesh gradient (21st.dev "Pipo"): three colour blobs, each a
   radial-gradient anchored at its own point over a paper backdrop, with a grain
   texture blended on top. Animated from a requestAnimationFrame clock: every
   modulation is exactly zero at ph = 0 (sin(x + p) - sin(p)), so motion starts
   from the resting frame instead of snapping. Values are never rounded — a
   rounded centre steps visibly at this speed. Blobs pause while off-screen. */
const BLOOM_GRAIN =
  "url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.305'/></svg>\")";
const BLOOM_BLOBS: Array<{ rgb: [number, number, number]; x: number; y: number; r: number }> = [
  { rgb: [230, 176, 147], x: 68.1, y: 46.03, r: 41.1 }, // Apricot
  { rgb: [163, 206, 255], x: 25.17, y: 75.99, r: 44.6 }, // Sky blue
  { rgb: [250, 249, 239], x: 53.11, y: 12.71, r: 66.65 } // Paper
];
/** A static per-blob phase from the seed: continuous in time, different per blob. */
function bloomPhase(seed: number, index: number, salt: number) {
  const v = Math.sin(seed * 12.9898 + index * 78.233 + salt * 37.719) * 43758.5453;
  return (v - Math.floor(v)) * Math.PI * 2;
}
function bloomBackground(seed: number, ph: number) {
  const amt = 0.72;
  const dir = 1;
  const spin = ph * dir;
  const layers = BLOOM_BLOBS.map((blob, i) => {
    const p = bloomPhase(seed, i, 1);
    const p2 = bloomPhase(seed, i, 2);
    const x = blob.x + (Math.sin(spin * 0.55 + p) - Math.sin(p)) * 14 * amt;
    const y = blob.y + (Math.sin(spin * 0.43 + p2) - Math.sin(p2)) * 14 * amt;
    const [r, g, b] = blob.rgb;
    const stop = (alpha: number, at: number) => `rgba(${r}, ${g}, ${b}, ${alpha}) ${at}%`;
    return `radial-gradient(circle at ${x}% ${y}%, ${stop(1, 0)}, ${stop(0.844, blob.r * 0.25)}, ${stop(0.5, blob.r * 0.5)}, ${stop(0.156, blob.r * 0.75)}, ${stop(0, blob.r)})`;
  });
  return `${BLOOM_GRAIN}, ${layers.join(", ")}`;
}

function WxBloomField({ seed = 1, className = "" }: { seed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const paint = (ph: number) => {
      el.style.backgroundImage = bloomBackground(seed, ph);
    };
    paint(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let running = false;
    let start = 0;
    let pausedAt = 0; // keeps the clock continuous across pause/resume
    const tick = (now: number) => {
      if (!start) start = now;
      const t = (now - start) / 1000;
      paint(t * 0.86);
      raf = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        if (pausedAt) start += performance.now() - pausedAt;
        raf = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && running) {
        running = false;
        pausedAt = performance.now();
        cancelAnimationFrame(raf);
      }
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [seed]);
  return <div ref={ref} className={`wx-bloom ${className}`.trim()} aria-hidden="true" />;
}

function WxTilt({
  children,
  className,
  style,
  id,
  max = 10,
  restRx = 0,
  restRy = 0
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
  max?: number;
  restRx?: number;
  restRy?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const handleMove = (event: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--rx", `${restRx + (px - 0.5) * 2 * max}deg`);
    el.style.setProperty("--ry", `${restRy + (0.5 - py) * 2 * max}deg`);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", `${restRx}deg`);
    el.style.setProperty("--ry", `${restRy}deg`);
  };
  return (
    <div ref={ref} className={className} style={style} id={id} onMouseMove={handleMove} onMouseLeave={reset}>
      {children}
    </div>
  );
}

function WxTypewriter({ normal, em }: { normal: string; em: string }) {
  const full = normal + em;
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [count, setCount] = useState(reduced ? full.length : 0);
  const [done, setDone] = useState(reduced);
  useEffect(() => {
    if (reduced) return;
    let index = 0;
    let handle = 0;
    const step = () => {
      index += 1;
      setCount(index);
      if (index < full.length) {
        handle = window.setTimeout(step, 28 + Math.random() * 30);
      } else {
        setDone(true);
      }
    };
    handle = window.setTimeout(step, 350);
    return () => window.clearTimeout(handle);
  }, [full.length, reduced]);

  const normalShown = normal.slice(0, Math.min(count, normal.length));
  const emShown = count > normal.length ? em.slice(0, count - normal.length) : "";
  return (
    <>
      <span className="wx-type-ghost" aria-hidden="true">
        {normal}
        <em>{em}</em>
      </span>
      <span className="wx-type-real" aria-hidden="true">
        {normalShown}
        <em>{emShown}</em>
        <span className={`wx-caret${done ? " done" : ""}`} aria-hidden="true" />
      </span>
      <span className="wx-type-a11y">{full}</span>
    </>
  );
}

function WxRotatingHeadline({ prefix, phrases }: { prefix: string; phrases: string[] }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const longest = phrases.reduce((a, b) => (b.length > a.length ? b : a), "");
  const [prefixLen, setPrefixLen] = useState(reduced ? prefix.length : 0);
  const [index, setIndex] = useState(0);
  const [phraseLen, setPhraseLen] = useState(reduced ? phrases[0].length : 0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduced) return;
    let handle = 0;
    if (prefixLen < prefix.length) {
      // Phase 1: type the fixed prefix once.
      handle = window.setTimeout(() => setPrefixLen((n) => n + 1), 26 + Math.random() * 26);
    } else if (!deleting && phraseLen < phrases[index].length) {
      // Phase 2: type the current phrase.
      handle = window.setTimeout(() => setPhraseLen((n) => n + 1), 42 + Math.random() * 34);
    } else if (!deleting) {
      // Phase 3: hold the completed phrase, then delete.
      handle = window.setTimeout(() => setDeleting(true), 1900);
    } else if (phraseLen > 0) {
      // Phase 4: delete the current phrase.
      handle = window.setTimeout(() => setPhraseLen((n) => n - 1), 24 + Math.random() * 18);
    } else {
      // Phase 5: advance to the next phrase and type again.
      handle = window.setTimeout(() => {
        setDeleting(false);
        setIndex((i) => (i + 1) % phrases.length);
      }, 260);
    }
    return () => window.clearTimeout(handle);
  }, [prefixLen, phraseLen, deleting, index, prefix.length, phrases, reduced]);

  return (
    <>
      <span className="wx-type-ghost" aria-hidden="true">
        {prefix}
        <em>{longest}</em>
      </span>
      <span className="wx-type-real" aria-hidden="true">
        {prefix.slice(0, prefixLen)}
        <em>{phrases[index].slice(0, phraseLen)}</em>
        <span className="wx-caret" aria-hidden="true" />
      </span>
      <span className="wx-type-a11y">{prefix + phrases[0]}</span>
    </>
  );
}

// Streams a line of copy in character-by-character. Each character fades in on a
// small stagger, so the leading edge reads as a soft gradient rather than a hard caret.
//
// It runs ONCE: the observer disconnects on the first intersection, so scrolling
// back up never retypes it. A page refresh — or leaving this view and returning,
// which remounts the component — plays it again.
function WxTypeIn({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [run, setRun] = useState(false);

  useEffect(() => {
    if (run) return;
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    // Reduced motion (or no IntersectionObserver): show the copy immediately.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") {
      setRun(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRun(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [run]);

  // Plain inline spans: word wrapping, text selection, and screen-reader
  // flattening all behave exactly as they do for a normal paragraph.
  const chars = useMemo(() => Array.from(text.replace(/\s+/g, " ")), [text]);

  return (
    // State rides on data-run, not the className — a dynamic className on/near a
    // [data-reveal] node fights the imperative `.in` reveal class.
    <p className={className ? `wx-typein ${className}` : "wx-typein"} data-run={run ? "1" : undefined} ref={ref}>
      {chars.map((ch, i) => (
        <span key={i} style={{ "--c": i } as CSSProperties}>
          {ch}
        </span>
      ))}
    </p>
  );
}

type OverviewIcon = typeof CalendarDays;
type OverviewModule = {
  kicker: string;
  title: string;
  text: string;
  icon: OverviewIcon;
  hash: WelcomeHash;
};
type OverviewVariant = {
  eyebrow: string;
  titleNormal: string;
  titleEm: string;
  sub: string;
  introA: string;
  introB: string;
  /** A real picture of the program, with the line above it. */
  stageCap: string;
  stageShot: string;
  modulesEyebrow: string;
  modulesTitleNormal: string;
  modulesTitleEm: string;
  modules: OverviewModule[];
  bandEyebrow: string;
  bandLead: string;
  bandGrad: string;
  bandText: string;
  accentBg: string;
  accentInk: string;
};

const resourcesOverview: OverviewVariant = {
  eyebrow: "Resources overview",
  titleNormal: "Everything you need to ",
  titleEm: "get going.",
  sub: "Help for your first week, what was added lately, and what BuildFlow works with.",
  introA: "New to BuildFlow? The help center takes you from an empty workspace to the first crew on the first job in four steps.",
  introB:
    "Already planning? The updates page says what was added, and the integrations page says which files and calendars BuildFlow can read.",
  stageCap: "The Schedule page, with sample jobs",
  stageShot: "/landing/program/schedule.webp",
  modulesEyebrow: "Where to start",
  modulesTitleNormal: "Help, news and ",
  modulesTitleEm: "what it works with.",
  modules: [
    {
      hash: "#help-center",
      kicker: "Step by step",
      title: "Help center",
      text: "Your first week, crews on a phone, prices, your data, and how to reach us.",
      icon: MessageCircle
    },
    { hash: "#updates", kicker: "What's new", title: "Updates", text: "What was added to BuildFlow, and when.", icon: Sparkles },
    {
      hash: "#integrations",
      kicker: "Works with",
      title: "Integrations",
      text: "Primavera P6 and Microsoft Project files, calendars and the weather.",
      icon: Share2
    },
    {
      hash: "#templates",
      kicker: "Start faster",
      title: "Templates",
      text: "What a new workspace is filled with, for each of the fourteen trades.",
      icon: Layers
    }
  ],
  bandEyebrow: "Try it first",
  bandLead: "The demo is",
  bandGrad: "a whole workspace.",
  bandText: "Projects, crews, deliveries and field updates, all made up, for you to click through. You don't need an account.",
  accentBg: "#f0ecfb",
  accentInk: "#7b52d6"
};

const companyOverview: OverviewVariant = {
  eyebrow: "Company overview",
  titleNormal: "The office and the field, ",
  titleEm: "on one plan.",
  sub: "BuildFlow is a scheduling program for contractors and their crews. Here is why it exists, and how to reach us.",
  introA: "On most jobs the plan lives in one place and the news from the site in another. By the time they meet, the day is over.",
  introB: "BuildFlow keeps both on the same schedule, so the people who plan the work and the people who do it look at the same thing.",
  stageCap: "BuildFlow's Home page, with sample jobs",
  stageShot: "/landing/program/home.webp",
  modulesEyebrow: "Get to know us",
  modulesTitleNormal: "More about ",
  modulesTitleEm: "BuildFlow.",
  modules: [
    { hash: "#about", kicker: "Our reasons", title: "About BuildFlow", text: "Why it is here, and what we hold to.", icon: Building2 },
    {
      hash: "#contact-sales",
      kicker: "Talk to us",
      title: "Contact sales",
      text: "For large teams, and any question before you start.",
      icon: MessageCircle
    },
    { hash: "#security", kicker: "Your data", title: "Security", text: "How BuildFlow looks after what you put in it.", icon: ShieldAlert },
    { hash: "#updates", kicker: "What's new", title: "Updates", text: "What was added to BuildFlow, and when.", icon: Bell }
  ],
  bandEyebrow: "What we hold to",
  bandLead: "The plan never moves",
  bandGrad: "by itself.",
  bandText:
    "BuildFlow says what it sees: a crew booked twice, rain on a pour, a job falling behind. What happens next is always your decision.",
  accentBg: "#fdeee9",
  accentInk: "#d1592e"
};

/** The six most recent product updates, newest first, for the overview page. */
const OVERVIEW_LATEST_COUNT = 6;

/* ── Product overview (#overview) ────────────────────────────────────────
   The Product menu's "See overview". Apple's iphone page structure: the whole
   lineup first, then the newest product, then what shipped lately, then why
   you would choose it, then how to learn more, then what else works with it. */
/** The product overview's FAQ, above the footer. Answers stay grounded in what BuildFlow does. */
const OVERVIEW_FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Where should we start?",
    a: "With the schedule. Add a crew, a project and its first jobs, then book the crew to them. Field updates, materials and reports all hang off that."
  },
  {
    q: "Do we have to buy every part?",
    a: "No. Every plan has the whole program. Only TimeCard, for crew hours, is an extra on Free and Pro, and it comes with Business and Enterprise."
  },
  {
    q: "How do we get our schedule in?",
    a: "Import a Primavera P6 or Microsoft Project file, or start from the sample workspace for your trade and put your own jobs in. You see what the import found before anything is added."
  },
  {
    q: "Will the schedule change on its own?",
    a: "No. When a report from the field doesn't fit the plan, BuildFlow works out the new finish and asks. The dates move when a person says yes."
  },
  {
    q: "Does it work in the field, not just the office?",
    a: "Yes, in a phone's browser: crews can post a status, a note, photos and a percent complete. A crew's bookings can also show in the phone's own calendar. BuildFlow needs a connection; it doesn't work offline."
  },
  {
    q: "What happens to our data?",
    a: "Every company has a database of its own, and only the people you invite can open it. Every list and every schedule page can be exported as a CSV file."
  }
];

/** onClick for an in-app <a href>: the href is the page's real address (Enter, a new tab, a copied
    link), and a plain click navigates inside the app instead of reloading it. */
function navigateInApp(navigate: () => void) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigate();
  };
}

function WelcomeProductOverviewPage({
  onBack,
  onGetStarted,
  onOpenSchedule,
  onOpenHash,
  onShowUpdates,
  onShowHelp
}: {
  onBack: () => void;
  onGetStarted: () => void;
  onOpenSchedule: () => void;
  onOpenHash: (hash: string) => void;
  onShowUpdates: (anchor?: string) => void;
  onShowHelp: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  // Pointer-reactive auroras / cursor — the same tween the other welcome pages use.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Reveal-on-scroll tweens.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // "More that works with BuildFlow" — the Crew Scheduling page's tabbed viewer:
  // a vertical tab list whose selected row expands, and the visual beside it.
  const [alsoTab, setAlsoTab] = useState(0);
  const [alsoFrameOn, setAlsoFrameOn] = useState(true);
  const alsoTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectAlsoTab = (index: number, focus = false) => {
    if (index === alsoTab) return;
    setAlsoFrameOn(false);
    setAlsoTab(index);
    if (focus) alsoTabRefs.current[index]?.focus();
  };
  useEffect(() => {
    if (alsoFrameOn) return;
    const raf = requestAnimationFrame(() => setAlsoFrameOn(true));
    return () => cancelAnimationFrame(raf);
  }, [alsoFrameOn]);
  const onAlsoTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number, count: number) => {
    const map: Record<string, number> = {
      ArrowDown: (index + 1) % count,
      ArrowRight: (index + 1) % count,
      ArrowUp: (index - 1 + count) % count,
      ArrowLeft: (index - 1 + count) % count,
      Home: 0,
      End: count - 1
    };
    const next = map[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectAlsoTab(next, true);
  };

  const latest = PUBLIC_UPDATES.slice(0, OVERVIEW_LATEST_COUNT);

  /** The featured product's board: the week after a slab moved a day and rain took one. */
  const featuredBoard: CsRow[] = [
    {
      crew: "Concrete 1",
      dot: "#4285f4",
      days: [
        { t: "Deck pour", c: "blue" },
        { t: "Deck pour", c: "blue" },
        { t: "Slab (moved)", ghost: true },
        { t: "Slab", c: "blue" },
        null
      ]
    },
    {
      crew: "Framing 2",
      dot: "#9b72cb",
      days: [null, { t: "Level 3", c: "purple" }, { t: "Level 3", c: "purple" }, { t: "Level 4", c: "purple" }, null]
    },
    {
      crew: "Utility 1",
      dot: "#4bb17a",
      days: [{ t: "Trench", c: "green" }, { t: "Rain day", c: "amber" }, { t: "Tie-in", c: "green" }, null, { t: "Backfill", c: "green" }]
    },
    {
      crew: "Finish 3",
      dot: "#e0808a",
      days: [null, { t: "Punch", c: "coral" }, null, { t: "Punch", c: "coral" }, { t: "Handover", c: "amber" }]
    }
  ];

  const reasons: Array<{ subtitle: string; title: string; text: string; image: string }> = [
    {
      subtitle: "Production scheduling",
      title: "Built around crews, not to-do lists",
      text: "A job has its days, its crews, its materials and its machines. BuildFlow books crews to jobs and says what is in the way: a crew booked twice, a delivery that isn't there, a machine in the shop.",
      image: SITE_PHOTOS.crew
    },
    {
      subtitle: "One workspace",
      title: "One program, one schedule",
      text: "The schedule, the field log, materials, equipment and the reports are one program on the same jobs, so there is nothing to copy from one tool into the next.",
      image: SITE_PHOTOS.charts
    },
    {
      subtitle: "You stay in control",
      title: "The schedule never moves on its own",
      text: "When a report from the field doesn't fit the plan, BuildFlow works out what it would move, and a planner accepts it or keeps the plan. Dates change when a person decides.",
      image: SITE_PHOTOS.building
    },
    {
      subtitle: "Early warning",
      title: "Slips show up early",
      text: "DelayIQ compares the progress reported with the progress planned, names the jobs that are falling behind and shows the work waiting behind them, while there is still time to act.",
      image: SITE_PHOTOS.facade
    },
    {
      subtitle: "Built for the field",
      title: "It opens on a phone",
      text: "Crews read the schedule and post updates in the phone's browser, and a crew's bookings can sit in the phone's own calendar. There is also a week sheet to print.",
      image: SITE_PHOTOS.site
    },
    {
      subtitle: "Bring your schedule",
      title: "Start from the file you have",
      text: "Import a Primavera P6 or Microsoft Project file. BuildFlow shows the projects and jobs it found before anything is added.",
      image: SITE_PHOTOS.machine
    }
  ];

  const learnCards: Array<{ goodFor: string; title: string; image: string; cta: string; action: () => void }> = [
    {
      goodFor: "Planning",
      title: "Lay the week out before it starts.",
      image: SITE_PHOTOS.crew,
      cta: "Open the demo",
      action: onOpenSchedule
    },
    {
      goodFor: "Weather",
      title: "Know about the rain before the crew does.",
      image: SITE_PHOTOS.storm,
      cta: "See Weather",
      action: () => onOpenHash("#weather-integration")
    },
    {
      goodFor: "Visibility",
      title: "See the job without driving to it.",
      image: SITE_PHOTOS.building,
      cta: "See Field Updates",
      action: () => onOpenHash("#field-updates-delayIQs")
    },
    {
      goodFor: "Reporting",
      title: "How the hours compare with the plan.",
      image: SITE_PHOTOS.charts,
      cta: "See Production Reports",
      action: () => onOpenHash("#production-reports")
    },
    {
      goodFor: "Learning",
      title: "Your first week, in four steps.",
      image: SITE_PHOTOS.team,
      cta: "Browse the help center",
      action: onShowHelp
    },
    {
      goodFor: "Getting started",
      title: "A workspace filled in for your trade.",
      image: SITE_PHOTOS.materials,
      cta: "See templates",
      action: () => onOpenHash("#templates")
    }
  ];

  const alsoCards: Array<{ title: string; text: string; cta: string; action: () => void; mock: CsMockSpec }> = [
    {
      title: "Integrations",
      text: "Primavera P6 and Microsoft Project files, calendars and the weather, on the same schedule your crews run.",
      cta: "See integrations",
      action: () => onOpenHash("#integrations"),
      mock: {
        kind: "list",
        title: "What BuildFlow works with",
        items: [
          { icon: FileText, title: "Schedule files", sub: "Primavera P6 and Microsoft Project", badge: "IMPORT", tone: "ready" },
          {
            icon: CalendarDays,
            title: "Calendars",
            sub: ACCOUNT_CALENDARS_ON ? "A link per crew \u00b7 your own Google or Outlook" : "A link per crew, for any calendar",
            badge: "LINK",
            tone: "ready"
          },
          { icon: CloudSun, title: "Weather", sub: "Seven days, at your job sites", badge: "READ", tone: "ready" }
        ]
      }
    },
    {
      title: "Templates",
      text: "Pick your trade and a new workspace starts with sample projects, crews, materials and equipment to try things on.",
      cta: "See templates",
      action: () => onOpenHash("#templates"),
      mock: {
        kind: "list",
        title: "Two of the fourteen trades",
        items: [
          { icon: Truck, title: tradeProfiles.Asphalt.label, sub: tradeProfiles.Asphalt.tagline, badge: "SAMPLE", tone: "ready" },
          { icon: Hammer, title: tradeProfiles.Concrete.label, sub: tradeProfiles.Concrete.tagline, badge: "SAMPLE", tone: "ready" }
        ]
      }
    },
    {
      title: "Product updates",
      text: "What was added to BuildFlow, when, and where to find it.",
      cta: "Read the updates",
      action: () => onShowUpdates(),
      mock: {
        kind: "list",
        title: "The latest updates",
        items: latest.slice(0, 3).map((update) => ({
          icon: TrendingUp,
          title: update.title,
          sub: `${update.area} \u00b7 ${update.dateLabel}`,
          badge: "NEW",
          tone: "ready"
        }))
      }
    }
  ];
  const activeAlso = alsoCards[alsoTab];

  return (
    <main className="cs-page cpx-page pov-page" id="overview" ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      {/* 1 · Products — the whole lineup, every one a link to its page */}
      <section
        className="cpx-section pov-lineup cpx-light"
        id="pov-products"
        tabIndex={-1}
        aria-labelledby="pov-products-title"
        data-reveal
      >
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="wx-eyebrow">
              <span className="wx-dot" /> Product overview
            </span>
            <h1 className="pov-title" id="pov-products-title">
              Products
            </h1>
            <p className="cpx-body">
              Every part of BuildFlow, on one schedule. Pick the piece you want to see &mdash; each one opens its own page.
            </p>
          </div>
          <div className="pov-lineup-grid">
            {OVERVIEW_PAGES.map((product, index) => (
              <button
                type="button"
                className="pov-product"
                key={product.hash}
                data-reveal
                style={{ "--i": index } as CSSProperties}
                onClick={() => onOpenHash(product.hash)}
              >
                <span className="pov-product-shot">
                  <img src={product.image} alt="" loading="lazy" />
                </span>
                <strong>{product.label}</strong>
                <span className="pov-product-blurb">{product.blurb}</span>
                <span className="pov-product-link">
                  Learn more <ChevronRight size={15} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2 · The early warnings */}
      <section className="cpx-section pov-featured" id="pov-featured" tabIndex={-1} aria-labelledby="pov-featured-title" data-reveal>
        <div className="pov-featured-bg" aria-hidden="true">
          <WxBloomField seed={31} />
        </div>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="pov-tag">DelayIQ</span>
            <h2 className="cpx-statement" id="pov-featured-title">
              See the slip before the field does.
            </h2>
            <p className="cpx-body">
              DelayIQ compares the progress reported with the progress planned, names the jobs that are falling behind and shows the work
              waiting behind them &mdash; while there is still time to do something about it.
            </p>
            <div className="cpx-hero-actions">
              <WxMagnetic
                className="wx-btn wx-btn-ink"
                onClick={() => onOpenHash("#delayIQ-detection")}
                ariaLabel="Explore DelayIQ Detection"
              >
                Explore DelayIQ Detection <ArrowRight size={18} />
              </WxMagnetic>
              <WxMagnetic className="wx-btn wx-btn-line" onClick={onGetStarted} ariaLabel={MAIN_CTA.label}>
                {MAIN_CTA.label}
              </WxMagnetic>
            </div>
          </div>
          <div className="pov-featured-stage">
            <div className="cs-panel cs-hero-panel">
              <CsBoard title="Slab moved a day · week of Jun 15" rows={featuredBoard} />
            </div>
          </div>
        </div>
      </section>

      {/* 3 · The six most recent releases */}
      <section className="cpx-section pov-latest cpx-light" id="pov-latest" tabIndex={-1} aria-labelledby="pov-latest-title" data-reveal>
        <div className="cpx-inner">
          <div className="pov-head">
            <h2 id="pov-latest-title">The latest updates.</h2>
            <button type="button" className="pov-head-link" onClick={() => onShowUpdates()}>
              See all updates <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="pov-latest-grid">
            {latest.map((update, index) => (
              <article className="pov-release" key={update.anchor} data-reveal style={{ "--i": index } as CSSProperties}>
                <h3>{update.title}</h3>
                <p className="pov-release-desc">{update.summary}</p>
                <p className="pov-release-meta">
                  <time dateTime={update.dateTime}>{update.dateLabel}</time>
                  <span className="pov-release-product">{update.area}</span>
                </p>
                <div className="pov-release-actions">
                  <button type="button" className="pov-release-btn" onClick={() => onShowUpdates(update.anchor)}>
                    Learn more
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · Why BuildFlow over other construction software */}
      <section className="cpx-section pov-why cpx-paper-bg" id="pov-why" tabIndex={-1} aria-labelledby="pov-why-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <h2 className="cpx-statement" id="pov-why-title">
              What is different here.
            </h2>
            <p className="cpx-body">
              There is a lot of construction software. This is what you get from one that is built around the schedule the crews work to.
            </p>
          </div>
          <div className="pov-why-grid">
            {reasons.map((reason, index) => (
              <article className="pov-why-card" key={reason.title} data-reveal style={{ "--i": index } as CSSProperties}>
                <span className="pov-why-sub">{reason.subtitle}</span>
                <h3>{reason.title}</h3>
                <p>{reason.text}</p>
                <span className="pov-why-shot">
                  <img src={reason.image} alt="" loading="lazy" />
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · Getting to know the products */}
      <section className="cpx-section pov-learn cpx-light" id="pov-learn" tabIndex={-1} aria-labelledby="pov-learn-title" data-reveal>
        <div className="cpx-inner">
          <div className="pov-head">
            <h2 id="pov-learn-title">Get to know the products.</h2>
          </div>
          <p className="pov-learn-lead">Six things to try first &mdash; each one opens the part of BuildFlow that does it.</p>
          <div className="pov-learn-grid">
            {learnCards.map((card, index) => (
              <button
                type="button"
                className="pov-learn-card"
                key={card.title}
                data-reveal
                style={{ "--i": index } as CSSProperties}
                onClick={card.action}
                aria-label={`${card.goodFor}: ${card.cta}`}
              >
                <span className="pov-learn-good">{card.goodFor}</span>
                <span className="pov-learn-title">{card.title}</span>
                <span className="pov-learn-shot">
                  <img src={card.image} alt="" loading="lazy" />
                </span>
                <span className="pov-learn-plus" aria-hidden="true">
                  <Plus size={18} />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 6 · Everything else that works with it */}
      <section className="cpx-section pov-also cpx-paper-bg" id="pov-more" tabIndex={-1} aria-labelledby="pov-more-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <h2 className="cpx-statement-sm" id="pov-more-title">
              More that works with BuildFlow.
            </h2>
            <p className="cpx-body">What it connects to, what it starts with, and what was added lately.</p>
          </div>
          <div className="cpx-viewer pov-also-viewer">
            <div className="cpx-tabs" role="tablist" aria-orientation="vertical" aria-label="More that works with BuildFlow">
              {alsoCards.map((card, index) => (
                <button
                  type="button"
                  role="tab"
                  id={`pov-also-tab-${index}`}
                  aria-selected={index === alsoTab}
                  aria-controls="pov-also-panel"
                  tabIndex={index === alsoTab ? 0 : -1}
                  className="cpx-tab"
                  key={card.title}
                  ref={(el) => {
                    alsoTabRefs.current[index] = el;
                  }}
                  onClick={() => selectAlsoTab(index)}
                  onKeyDown={(event) => onAlsoTabKey(event, index, alsoCards.length)}
                >
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </button>
              ))}
            </div>
            <div className="cpx-viewer-panel" role="tabpanel" id="pov-also-panel" aria-labelledby={`pov-also-tab-${alsoTab}`}>
              <div className={`cpx-viewer-frame${alsoFrameOn ? " is-on" : ""}`} key={activeAlso.title}>
                <div className="cs-panel">
                  <CsMock spec={activeAlso.mock} />
                </div>
              </div>
              <button type="button" className="pov-also-cta" onClick={activeAlso.action}>
                {activeAlso.cta} <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7 · closing advert — the product pages' band, above the footer */}
      <section className="cpx-section cpx-cta pov-cta-band" id="pov-cta" aria-labelledby="pov-cta-title" data-reveal>
        <div className="cpx-inner cpx-cta-grid">
          <div className="cpx-cta-copy">
            <h2 id="pov-cta-title">Plan the week on Friday. Run it on Monday.</h2>
            <p>Crews, jobs, materials and the field on one schedule. The demo is a whole workspace to click through.</p>
            <div className="cpx-cta-actions">
              <button type="button" className="cpx-cta-btn primary" onClick={onGetStarted}>
                {MAIN_CTA.label}
              </button>
              <button type="button" className="cpx-cta-btn secondary" onClick={onOpenSchedule}>
                Open the demo
              </button>
            </div>
          </div>
          <div className="cpx-cta-visual" aria-hidden="true">
            <img className="cpx-cta-logo" src="/buildflow-logo.png" alt="" loading="lazy" />
            <img className="cpx-cta-photo" src={SITE_PHOTOS.crew} alt="" loading="lazy" />
          </div>
        </div>
      </section>

      {/* 8 · FAQ, directly above the footer */}
      <section className="cpx-section pov-faq" id="pov-faq" aria-labelledby="pov-faq-title" data-reveal>
        <div className="cpx-inner">
          <div className="pov-head">
            <h2 id="pov-faq-title">Frequently asked questions.</h2>
            <button type="button" className="pov-head-link" onClick={onShowHelp}>
              Visit the help center <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="pov-faq-list">
            {OVERVIEW_FAQS.map((item, index) => (
              <details className="pov-faq-item" key={item.q} data-reveal style={{ "--i": index % 3 } as CSSProperties}>
                <summary>
                  {item.q}
                  <ChevronDown className="pov-faq-chevron" size={20} aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

/** Plans > See overview (#plans-overview): the four plans, what they share, and what each one adds. */
function WelcomePlansOverviewPage({
  onBack,
  onGetStarted,
  onOpenDemo,
  onOpenHash
}: {
  onBack: () => void;
  onGetStarted: () => void;
  onOpenDemo: () => void;
  onOpenHash: (hash: string) => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  // Pointer-reactive auroras / cursor — the same tween the other welcome pages use.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Reveal-on-scroll tweens.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const principles = [
    {
      kicker: "The same program",
      title: "Nothing is held back",
      text: "The schedule, field updates, weather, materials and reports are in every plan, Free too.",
      image: SITE_PHOTOS.crew
    },
    {
      kicker: "People",
      title: "You pay per person",
      text: `Each person with a login counts once. Up to ${FREE_PLAN_SEATS} people cost nothing.`,
      image: SITE_PHOTOS.team
    },
    {
      kicker: "TimeCard",
      title: "One extra, only if you want it",
      text: `Crew hours are ${formatPlanUsd(TIMECARD_PRICE)} per person a month on Free and Pro, and part of Business and Enterprise.`,
      image: SITE_PHOTOS.papers
    },
    {
      kicker: "Your data",
      title: "In and out",
      text: "Bring a Primavera P6 or Microsoft Project file, and take any list or schedule page away as a CSV file.",
      image: SITE_PHOTOS.materials
    }
  ];

  // "What each plan adds" — the product pages' tabbed viewer: a vertical tab list
  // whose selected row expands, and that plan's contents beside it.
  const [planTab, setPlanTab] = useState(0);
  const [planFrameOn, setPlanFrameOn] = useState(true);
  const planTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectPlanTab = (index: number, focus = false) => {
    if (index === planTab) return;
    setPlanFrameOn(false);
    setPlanTab(index);
    if (focus) planTabRefs.current[index]?.focus();
  };
  useEffect(() => {
    if (planFrameOn) return;
    const raf = requestAnimationFrame(() => setPlanFrameOn(true));
    return () => cancelAnimationFrame(raf);
  }, [planFrameOn]);
  const onPlanTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number, count: number) => {
    const map: Record<string, number> = {
      ArrowDown: (index + 1) % count,
      ArrowRight: (index + 1) % count,
      ArrowUp: (index - 1 + count) % count,
      ArrowLeft: (index - 1 + count) % count,
      Home: 0,
      End: count - 1
    };
    const next = map[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectPlanTab(next, true);
  };

  const planContents: Record<ProductPlanId, CsListItem[]> = {
    free: [
      { icon: Users, title: `Up to ${FREE_PLAN_SEATS} people`, sub: "Each with their own login", badge: "INCLUDED", tone: "ready" },
      { icon: CalendarDays, title: "The whole schedule", sub: "Schedule, Month, Kanban and Gantt", badge: "INCLUDED", tone: "ready" },
      { icon: ClipboardList, title: "Field updates", sub: "Status, note, photos and percent complete", badge: "INCLUDED", tone: "ready" },
      { icon: LineChart, title: "Reports", sub: "Hours, backlog and utilization, with CSV files", badge: "INCLUDED", tone: "ready" }
    ],
    pro: [
      { icon: Users, title: "As many people as you need", sub: "You pay for each person with a login", badge: "ADDED", tone: "ready" },
      { icon: CheckCircle2, title: "Everything in Free", sub: "The whole program", badge: "INCLUDED", tone: "ready" },
      {
        icon: Timer,
        title: "TimeCard",
        sub: `${formatPlanUsd(TIMECARD_PRICE)} per person a month`,
        badge: "EXTRA",
        tone: "wait"
      }
    ],
    business: [
      { icon: Timer, title: "TimeCard", sub: "Everyone's hours, approved by an Owner or Admin", badge: "ADDED", tone: "ready" },
      {
        icon: CheckCircle2,
        title: "Everything in Pro",
        sub: "The whole program, as many people as you need",
        badge: "INCLUDED",
        tone: "ready"
      }
    ],
    enterprise: [
      { icon: Building2, title: "A price agreed with you", sub: "For as many people as you have", badge: "ADDED", tone: "ready" },
      { icon: CheckCircle2, title: "Everything in Business", sub: "The whole program, TimeCard included", badge: "INCLUDED", tone: "ready" }
    ]
  };
  const planCards: Array<{ title: string; text: string; cta: string; action: () => void; mock: CsMockSpec }> = productPlans.map((plan) => {
    const price = planPricing(plan, "monthly");
    return {
      title: plan.name,
      text: plan.blurb,
      cta: `Look at the ${plan.name} plan`,
      action: () => onOpenHash(productPlanHashes[plan.id]),
      mock: {
        kind: "list",
        title: `${plan.name} \u00b7 ${price.price} ${price.note.toLowerCase()}`,
        items: planContents[plan.id]
      }
    };
  });
  const activePlan = planCards[planTab] ?? planCards[0];

  return (
    <main className="cs-page cpx-page pov-page plx-page" id="plans-overview" ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      {/* 1 · The plans — every tier a link to its own page */}
      <section className="cpx-section pov-lineup cpx-light" id="plx-plans" tabIndex={-1} aria-labelledby="plx-plans-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="wx-eyebrow">
              <span className="wx-dot" /> Plans overview
            </span>
            <h1 className="pov-title" id="plx-plans-title">
              Plans
            </h1>
            <p className="cpx-body">
              Every plan runs the same program. What changes is how many people it is for, whether TimeCard is part of it, and the price.
            </p>
          </div>
          <div className="plx-tier-grid">
            {productPlans.map((plan, index) => {
              const monthly = planPricing(plan, "monthly");
              const yearly = plan.priceMonthly ? planPricing(plan, "yearly") : null;
              return (
                <article className="plx-tier" key={plan.id} data-reveal style={{ "--i": index } as CSSProperties}>
                  <span className="plx-tier-shot">
                    <img src={PLAN_PHOTOS[plan.id]} alt="" loading="lazy" />
                  </span>
                  <h3 className="plx-tier-name">{plan.name}</h3>
                  <p className="plx-tier-lead">{plan.blurb}</p>
                  <p className="plx-tier-price">
                    <b>{monthly.price}</b>
                    <span>{monthly.note}</span>
                  </p>
                  <p className="plx-tier-alt">
                    {yearly
                      ? `or ${yearly.price} per user / month, billed yearly`
                      : plan.priceMonthly === 0
                        ? "No card needed"
                        : "Agreed with you"}
                  </p>
                  <div className="plx-tier-actions">
                    <button type="button" className="plx-tier-btn" onClick={() => onOpenHash(productPlanHashes[plan.id])}>
                      Learn more
                    </button>
                    <button
                      type="button"
                      className="plx-tier-link"
                      onClick={() => (plan.id === "enterprise" ? onOpenHash("#contact-sales") : onGetStarted())}
                    >
                      {plan.cta} <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="plx-tier-for">{plan.detail}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2 · What every tier includes, over the live command center */}
      <section className="cpx-section pov-featured" id="plx-featured" tabIndex={-1} aria-labelledby="plx-featured-title" data-reveal>
        <div className="pov-featured-bg" aria-hidden="true">
          <WxBloomField seed={31} />
        </div>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="pov-tag">In every plan</span>
            <h2 className="cpx-statement" id="plx-featured-title">
              The whole schedule. Every plan.
            </h2>
            <p className="cpx-body">
              Four ways to look at the week, conflict warnings, the weather and early warnings are in all of them, from the first day.
            </p>
            <div className="cpx-hero-actions">
              <WxMagnetic className="wx-btn wx-btn-ink" onClick={onGetStarted} ariaLabel={MAIN_CTA.label}>
                {MAIN_CTA.label} <ArrowRight size={18} />
              </WxMagnetic>
              <WxMagnetic className="wx-btn wx-btn-line" onClick={onOpenDemo} ariaLabel="Open the demo">
                Open the demo
              </WxMagnetic>
            </div>
          </div>
          <div className="pov-featured-stage">
            <div className="cs-panel cs-hero-panel">
              <CsBoard title="One schedule, every plan" rows={CREW_PAGE_CONTENT.hero.board} />
            </div>
          </div>
        </div>
      </section>

      {/* 3 · How the pricing works */}
      <section className="cpx-section pov-why cpx-light" id="plx-fit" tabIndex={-1} aria-labelledby="plx-fit-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="wx-eyebrow-2">How the prices work</span>
            <h2 className="cpx-statement-sm" id="plx-fit-title">
              Four things to know.
            </h2>
          </div>
          <div className="pov-why-grid">
            {principles.map((principle, index) => (
              <article className="pov-why-card" key={principle.title} data-reveal style={{ "--i": index } as CSSProperties}>
                <span className="pov-why-sub">{principle.kicker}</span>
                <h3>{principle.title}</h3>
                <p>{principle.text}</p>
                <span className="pov-why-shot">
                  <img src={principle.image} alt="" loading="lazy" />
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · What each plan adds — the product pages' tabbed viewer, one tab per plan */}
      <section className="cpx-section pov-also cpx-paper-bg" id="plx-more" tabIndex={-1} aria-labelledby="plx-more-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <h2 className="cpx-statement-sm" id="plx-more-title">
              What each plan adds.
            </h2>
            <p className="cpx-body">Pick a plan to see what comes with it.</p>
          </div>
          <div className="cpx-viewer pov-also-viewer">
            <div className="cpx-tabs" role="tablist" aria-orientation="vertical" aria-label="Plans">
              {planCards.map((card, index) => (
                <button
                  type="button"
                  role="tab"
                  id={`plx-plan-tab-${index}`}
                  aria-selected={index === planTab}
                  aria-controls="plx-plan-panel"
                  tabIndex={index === planTab ? 0 : -1}
                  className="cpx-tab"
                  key={card.title}
                  ref={(el) => {
                    planTabRefs.current[index] = el;
                  }}
                  onClick={() => selectPlanTab(index)}
                  onKeyDown={(event) => onPlanTabKey(event, index, planCards.length)}
                >
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </button>
              ))}
            </div>
            <div className="cpx-viewer-panel" role="tabpanel" id="plx-plan-panel" aria-labelledby={`plx-plan-tab-${planTab}`}>
              <div className={`cpx-viewer-frame${planFrameOn ? " is-on" : ""}`} key={activePlan.title}>
                <div className="cs-panel">
                  <CsMock spec={activePlan.mock} />
                </div>
              </div>
              <button type="button" className="pov-also-cta" onClick={activePlan.action}>
                {activePlan.cta} <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6 · Closing advert */}
      <section className="cpx-section cpx-cta pov-cta-band" id="plx-cta" aria-labelledby="plx-cta-title" data-reveal>
        <div className="cpx-inner cpx-cta-grid">
          <div className="cpx-cta-copy">
            <h2 id="plx-cta-title">A price that follows the size of your team.</h2>
            <p>Look around in the demo first. It is a whole workspace with made-up jobs, and you don't need an account.</p>
            <div className="cpx-cta-actions">
              <button type="button" className="cpx-cta-btn primary" onClick={onGetStarted}>
                {MAIN_CTA.label}
              </button>
              <button type="button" className="cpx-cta-btn secondary" onClick={onOpenDemo}>
                Open the demo
              </button>
            </div>
          </div>
          <div className="cpx-cta-visual" aria-hidden="true">
            <img className="cpx-cta-logo" src="/buildflow-logo.png" alt="" loading="lazy" />
            <img className="cpx-cta-photo" src={SITE_PHOTOS.charts} alt="" loading="lazy" />
          </div>
        </div>
      </section>

      {/* 7 · FAQ, directly above the footer */}
      <section className="cpx-section cpx-faq" id="plx-faq" tabIndex={-1} aria-labelledby="plx-faq-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-reasons-head">
            <h2 id="plx-faq-title">Frequently asked questions.</h2>
            <a className="cpx-reasons-link" href="#help-center">
              Visit the help center <ChevronRight size={18} aria-hidden="true" />
            </a>
          </div>
          <div className="cpx-faq-list">
            {PLANS_FAQS.map((item, index) => (
              <details className="cpx-faq-item" key={item.q} data-reveal style={{ "--i": index % 3 } as CSSProperties}>
                <summary>
                  {item.q}
                  <ChevronDown className="cpx-faq-chevron" size={20} aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer — the overview footer, unchanged */}
      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function overviewVariantForView(view: WelcomeView): OverviewVariant | null {
  if (view === "resourcesOverview") return resourcesOverview;
  if (view === "companyOverview") return companyOverview;
  return null;
}

function WelcomeOverviewPage({
  variant,
  onBack,
  onGetStarted,
  onOpenDemo,
  onOpenHash
}: {
  variant: OverviewVariant;
  onBack: () => void;
  onGetStarted: () => void;
  onOpenDemo: () => void;
  onOpenHash: (hash: string) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  // Pointer-reactive auroras / cursor — same tween the welcome home uses.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        root.style.setProperty("--sy", `${window.scrollY}`);
      });
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Reveal-on-scroll tweens (IntersectionObserver adds .in).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="wx wx-overview"
      ref={rootRef}
      style={{ "--ov-accent-bg": variant.accentBg, "--ov-accent-ink": variant.accentInk } as CSSProperties}
    >
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      <main className="wx-main">
        <>
          <section className="wx-hero">
            <div className="wx-eyebrow">
              <span className="wx-dot" /> {variant.eyebrow}
            </div>
            <h1 className="wx-title">
              <WxTypewriter normal={variant.titleNormal} em={variant.titleEm} />
            </h1>
            <p className="wx-sub">{variant.sub}</p>
            <div className="wx-logo-draw" aria-hidden="true">
              <svg viewBox="0 0 100 110" fill="none">
                <path className="wld-p" d="M50 9 L87 30.5 L87 73.5 L50 95 L13 73.5 L13 30.5 Z" pathLength={1} />
                <path className="wld-p" d="M50 52 L50 9" pathLength={1} />
                <path className="wld-p" d="M50 52 L13 73.5" pathLength={1} />
                <path className="wld-p" d="M50 52 L87 73.5" pathLength={1} />
                <path className="wld-p" d="M50 24 L69 35 L50 46 L31 35 Z" pathLength={1} />
              </svg>
            </div>
            <div className="wx-cta-row">
              <WxMagnetic
                className="wx-btn wx-btn-ink"
                onClick={() => {
                  track(EVENTS.ctaClick, { cta: "main", location: "hero" });
                  onGetStarted();
                }}
                ariaLabel={MAIN_CTA.label}
              >
                <Sparkles size={18} /> {MAIN_CTA.label}
              </WxMagnetic>
              <button
                type="button"
                className="wx-hero-demo"
                onClick={() => {
                  track(EVENTS.ctaClick, { cta: "preview_demo", location: "hero" });
                  onOpenDemo();
                }}
              >
                <PlayCircle size={17} /> Open the demo
              </button>
            </div>
          </section>

          <section className="wx-ov-intro" data-reveal>
            <p>{variant.introA}</p>
            <p>{variant.introB}</p>
          </section>

          <section className="wx-hero-video wx-ov-stage" data-reveal>
            <p className="wx-video-cap">{variant.stageCap}</p>
            <div className="wx-demo-frame">
              <img className="wx-ov-shot" src={variant.stageShot} alt={variant.stageCap} loading="lazy" />
            </div>
          </section>

          <div className="wx-scroll-cue" aria-hidden="true">
            <span />
            Scroll
          </div>

          <section className="wx-section" id="overview-modules">
            <div className="wx-sec-head" data-reveal>
              <span className="wx-eyebrow-2">{variant.modulesEyebrow}</span>
              <h2 className="wx-h2">
                {variant.modulesTitleNormal} <em>{variant.modulesTitleEm}</em>
              </h2>
            </div>
            <div className="wx-ov-modules">
              {variant.modules.map((mod, index) => {
                const Icon = mod.icon;
                return (
                  <button
                    type="button"
                    className="wx-ov-module"
                    data-reveal
                    style={{ "--d": `${(index % 4) * 55}ms` } as CSSProperties}
                    key={mod.title}
                    onClick={() => onOpenHash(mod.hash)}
                  >
                    <span className="wx-ov-module-ic">
                      <Icon size={20} />
                    </span>
                    <span className="wx-ov-module-kicker">{mod.kicker}</span>
                    <h3>{mod.title}</h3>
                    <p>{mod.text}</p>
                    <span className="wx-ov-module-link">
                      Explore <ArrowRight size={15} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="wx-band" data-reveal>
            <span className="wx-eyebrow-2">{variant.bandEyebrow}</span>
            <h2 className="wx-h2">
              {variant.bandLead} <span className="wx-grad-band">{variant.bandGrad}</span>
            </h2>
            <p>{variant.bandText}</p>
          </section>
        </>
      </main>

      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </div>
  );
}

// Deliberately loose: the server does the real check; this only catches "jordan"
// or "jordan@reyes" before a round trip.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* How the Confirm-email pill keeps watch after "Sent": every fifteen seconds, for ten minutes. */
const VERIFY_WATCH_MS = 15_000;
const VERIFY_WATCH_TICKS = 40;

/** Top-bar form of the notice: one small pill that resends the confirmation link in place.
    It also watches for the confirmation itself (2026-09-15). The link is almost always opened
    somewhere else — the mail client's tab, a phone — so this tab's copy of the account went
    stale the moment the address was confirmed, and the pill sat there until a reload. Now
    coming back to this tab re-reads the session, and for ten minutes after "Sent" the pill
    checks on its own as well; the first answer that says confirmed takes it down. */
function VerifyEmailBadge({ email, onVerified }: { email: string; onVerified: (verifiedAt: string) => void }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const onVerifiedRef = useRef(onVerified);
  onVerifiedRef.current = onVerified;
  const recheck = useCallback(() => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    apiFetchSession()
      .then((session) => {
        const verifiedAt = session?.account?.emailVerifiedAt;
        if (verifiedAt) onVerifiedRef.current(verifiedAt);
      })
      .catch(() => undefined);
  }, []);
  const sent = state === "sent";
  useEffect(() => {
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", recheck);
    let ticks = 0;
    let timer: number | undefined;
    if (sent) {
      timer = window.setInterval(() => {
        if (++ticks > VERIFY_WATCH_TICKS) {
          window.clearInterval(timer);
          return;
        }
        recheck();
      }, VERIFY_WATCH_MS);
    }
    return () => {
      window.removeEventListener("focus", recheck);
      document.removeEventListener("visibilitychange", recheck);
      window.clearInterval(timer);
    };
  }, [sent, recheck]);
  const resend = async () => {
    setState("sending");
    try {
      const result = await apiRequestEmailVerification();
      if (result.alreadyVerified) {
        // confirmed somewhere else already: nothing to send, and the pill has nothing left to say
        recheck();
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      setState("failed");
    }
  };
  return (
    <button
      type="button"
      className={`topbar-verify${state === "sent" ? " is-sent" : ""}`}
      onClick={resend}
      disabled={state === "sending" || state === "sent"}
      title={`Confirm ${email} to unlock team invites and billing`}
      aria-label={state === "sent" ? "Confirmation email sent" : `Confirm ${email}: resend the confirmation email`}
    >
      <MailCheck size={14} aria-hidden="true" />
      {state === "sent" ? "Sent" : state === "sending" ? "Sending…" : state === "failed" ? "Try again" : "Confirm email"}
    </button>
  );
}
/** An Owner is never invited: ownership is transferred, not emailed. */
const INVITE_LEVELS = invitablePermissionLevels;
/** "an Admin", "a Member" — so a confirmation reads like a sentence. */
const levelArticle = (level: PermissionLevel) => (level === "admin" ? "an" : "a");

/** One editable invite row: email + what they will be allowed to do. Shared by onboarding and Settings. */
function InviteRows({
  rows,
  onChange,
  errors
}: {
  rows: InviteDraft[];
  onChange: (rows: InviteDraft[]) => void;
  errors?: Record<number, string>;
}) {
  const update = (index: number, patch: Partial<InviteDraft>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  return (
    <div className="acct-invite-rows">
      {rows.map((row, index) => (
        <div className="acct-invite-row" key={index}>
          <div className="acct-field">
            <label htmlFor={`invite-email-${index}`} className="acct-sr-only">
              Email {index + 1}
            </label>
            <div className="acct-input-wrap">
              <input
                id={`invite-email-${index}`}
                className={errors?.[index] ? "acct-input is-invalid" : "acct-input"}
                type="email"
                value={row.email}
                placeholder="teammate@company.com"
                autoComplete="off"
                onChange={(event) => update(index, { email: event.target.value })}
                aria-invalid={errors?.[index] ? true : undefined}
              />
            </div>
            {errors?.[index] && <p className="acct-field-error">{errors[index]}</p>}
          </div>
          <div className="acct-field">
            <label htmlFor={`invite-role-${index}`} className="acct-sr-only">
              Access level {index + 1}
            </label>
            <select
              id={`invite-role-${index}`}
              className="acct-input acct-select"
              value={row.permission}
              onChange={(event) => update(index, { permission: event.target.value as PermissionLevel })}
            >
              {INVITE_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {permissionLevelLabels[level]}
                </option>
              ))}
            </select>
          </div>
          {rows.length > 1 && (
            <button
              type="button"
              className="acct-invite-remove"
              aria-label={`Remove row ${index + 1}`}
              onClick={() => onChange(rows.filter((_, i) => i !== index))}
            >
              <X size={16} />
            </button>
          )}
        </div>
      ))}
      {rows.length < 20 && (
        <button
          type="button"
          className="acct-link-btn acct-invite-add"
          onClick={() => onChange([...rows, { email: "", permission: "member" }])}
        >
          + Add another
        </button>
      )}
    </div>
  );
}

/** Validates drafts; blank rows are dropped, bad emails are named. */

/** Last onboarding step: who else should be in the workspace. Skippable — invites also live in Settings. */

const automationParticles = Array.from({ length: 30 }, (_, i) => ({
  x: (i * 37) % 100,
  delayIQ: ((i * 17) % 50) / 10,
  dur: 4 + ((i * 11) % 45) / 10,
  size: 2 + (i % 3),
  drift: (i % 2 === 0 ? 1 : -1) * (6 + (i % 4) * 4)
}));

function AutomationMock({ mock }: { mock: AutomationShowcase["mock"] }) {
  if (mock.kind === "board") {
    return (
      <div className="wi-mock-board">
        <div className="wi-mock-bar">
          <span />
          <span />
          <span />
          <strong>{mock.bar}</strong>
        </div>
        <div className="wi-mock-week">
          {mock.cols.map((col, i) => (
            <div className={`wi-mock-col tone-${col.tone}`} key={i}>
              <span className="wi-mock-day">{col.label}</span>
              <span className="wi-mock-chip" />
              <span className="wi-mock-chip short" />
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="wi-mock-risk">
      <div className="wi-mock-bar">
        <span />
        <span />
        <span />
        <strong>{mock.bar}</strong>
      </div>
      {mock.rows.map((row, i) => (
        <div className="wi-mock-row" key={i}>
          <span>{row.label}</span>
          <span className={`wi-mock-flag tone-${row.tone}`}>{row.flag}</span>
        </div>
      ))}
    </div>
  );
}

function WelcomeAutomationPage({
  config,
  onBack,
  onOpenDemo,
  onGetStarted
}: {
  config: AutomationConfig;
  onBack: () => void;
  onOpenDemo: () => void;
  onGetStarted: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [config.id]);

  const CardIcon = config.cardIcon;

  return (
    <main className="automation-page" id={config.id} ref={rootRef}>
      <section className="wi-hero" aria-labelledby="wi-hero-title" data-reveal>
        <div className="wi-hero-copy">
          <span className="wi-eyebrow">{config.eyebrow}</span>
          <h1 id="wi-hero-title">{config.heroTitle}</h1>
          <p className="wi-hero-sub">{config.heroSub}</p>
          <div className="wi-hero-actions">
            <button type="button" className="welcome-blue-button large" onClick={onGetStarted}>
              {MAIN_CTA.label} <ArrowRight size={18} />
            </button>
            <button type="button" className="wi-explore" onClick={onOpenDemo}>
              Open the demo <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="wi-hero-panel" aria-hidden="true" style={{ "--wi-glow": config.glow } as CSSProperties}>
          <div className="wi-particles">
            {automationParticles.map((p, i) => (
              <span
                key={i}
                className="wi-particle"
                style={
                  {
                    left: `${p.x}%`,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    "--delayIQ": `${p.delayIQ}s`,
                    "--dur": `${p.dur}s`,
                    "--drift": `${p.drift}px`
                  } as CSSProperties
                }
              />
            ))}
          </div>
          <span className="wi-sun-glow" />
          <div className="wi-forecastIQ-card">
            <div className="wi-forecastIQ-head">
              <span>
                <CardIcon size={16} /> {config.cardTitle}
              </span>
              <strong>{config.cardSubject}</strong>
            </div>
            <div className="wi-forecastIQ-days">
              {config.cardRows.map((row, i) => (
                <div className={`wi-forecastIQ-day tone-${row.tone}`} key={i}>
                  <span className="wi-fd-day">{row.a}</span>
                  <span className="wi-fd-dot" />
                  <span className="wi-fd-temp">{row.b}</span>
                  <span className="wi-fd-label">{row.c}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="wi-showcase" aria-labelledby="wi-showcase-title" data-reveal>
        <div className="wi-head">
          <span className="wi-eyebrow">{config.showcaseHead}</span>
          <h2 id="wi-showcase-title">{config.showcaseTitle}</h2>
        </div>
        <div className="wi-showcase-grid">
          {config.showcase.map((item, index) => (
            <article className={`wi-showcase-card tone-${item.tone}`} key={index} data-reveal style={{ "--i": index } as CSSProperties}>
              <div className="wi-mock" aria-hidden="true">
                <AutomationMock mock={item.mock} />
              </div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wi-features" aria-labelledby="wi-features-title" data-reveal>
        <div className="wi-head">
          <span className="wi-eyebrow">Capabilities</span>
          <h2 id="wi-features-title">{config.featuresTitle}</h2>
        </div>
        <div className="wi-feature-grid">
          {config.features.map((feature, index) => {
            const FeatureIcon = feature.icon;
            return (
              <div className="wi-feature" key={feature.title} data-reveal style={{ "--i": index % 3 } as CSSProperties}>
                <span className="wi-feature-ic">
                  <FeatureIcon size={22} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="wi-steps-section" aria-labelledby="wi-steps-title" data-reveal>
        <div className="wi-console" aria-hidden="true">
          <div className="wi-console-bar">
            <span />
            <span />
            <span />
            <strong>{config.consoleTitle}</strong>
          </div>
          <div className="wi-console-body">
            <span className="wi-particles wi-particles-dim">
              {automationParticles.slice(0, 18).map((p, i) => (
                <span
                  key={i}
                  className="wi-particle"
                  style={
                    {
                      left: `${p.x}%`,
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      "--delayIQ": `${p.delayIQ}s`,
                      "--dur": `${p.dur}s`,
                      "--drift": `${p.drift}px`
                    } as CSSProperties
                  }
                />
              ))}
            </span>
            {config.consoleLines.map((line, i) => (
              <div className={`wi-console-line${line.ok ? " ok" : ""}`} key={i}>
                <em>{line.tag}</em> {line.text}
              </div>
            ))}
            <div className="wi-console-caret">▍</div>
          </div>
        </div>
        <div className="wi-steps-copy">
          <div className="wi-head">
            <span className="wi-eyebrow">How it works</span>
            <h2 id="wi-steps-title">{config.stepsTitle}</h2>
          </div>
          <ol className="wi-steps">
            {config.steps.map((step, index) => (
              <li className="wi-step" key={step.title} data-reveal style={{ "--i": index } as CSSProperties}>
                <span className="wi-step-num">{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wi-cta" aria-labelledby="wi-cta-title" data-reveal>
        <span className="wi-eyebrow">Get started</span>
        <h2 id="wi-cta-title">{config.ctaTitle}</h2>
        <p>{config.ctaText}</p>
        <div className="wi-cta-actions">
          <button type="button" className="welcome-blue-button" onClick={onGetStarted}>
            {MAIN_CTA.label} <ArrowRight size={17} />
          </button>
          <button type="button" className="welcome-soft-button" onClick={onOpenDemo}>
            Open the demo
          </button>
        </div>
      </section>

      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function CsBoard({ title, rows }: { title: string; rows: CsRow[] }) {
  return (
    <div className="cs-mock" aria-hidden="true">
      <div className="cs-mock-bar">
        <i />
        <i />
        <i />
        <strong>{title}</strong>
      </div>
      <div className="cs-mock-body">
        <div className="cs-board">
          <div className="cs-board-head">
            <span>Crew</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
          </div>
          {rows.map((row) => (
            <div className="cs-board-row" key={row.crew}>
              <span className="cs-crew">
                <i style={{ background: row.dot }} /> {row.crew}
              </span>
              {row.days.map((cell, ci) => {
                if (!cell) return <span key={ci} className="cs-cell" />;
                if (cell.drop) return <span key={ci} className="cs-cell drop" />;
                if (cell.ghost)
                  return (
                    <span key={ci} className="cs-chip ghost">
                      {cell.t}
                    </span>
                  );
                return (
                  <span key={ci} className={`cs-chip ${cell.c ?? "blue"}`}>
                    {cell.t}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Renders a CsMockSpec inside the browser-chrome mock the product pages use. */
function CsMock({ spec }: { spec: CsMockSpec }) {
  return (
    <div className="cs-mock" aria-hidden="true">
      <div className="cs-mock-bar">
        <i />
        <i />
        <i />
        <strong>{spec.title}</strong>
      </div>
      <div className="cs-mock-body">
        {spec.kind === "bars" ? (
          <div className="cs-util">
            {spec.rows.map((row) => (
              <div className="cs-util-row" key={row.label}>
                <div className="cs-util-top">
                  <span>{row.label}</span>
                  <span>{row.pct}%</span>
                </div>
                <div className="cs-util-track">
                  <div className={`cs-util-fill ${row.cls}`} style={{ "--v": `${Math.min(row.pct, 100)}%` } as CSSProperties} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {spec.tabs ? (
              <div className="cs-tabs">
                {spec.tabs.map((tab, index) => (
                  <span className={`cs-tab${index === 0 ? " on" : ""}`} key={tab}>
                    {tab}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="cs-list">
              {spec.items.map((item) => {
                const Icon = item.icon;
                return (
                  <div className={`cs-item${item.alert ? " alert" : ""}`} key={item.title}>
                    <span className="cs-ic">
                      <Icon size={15} />
                    </span>
                    <span className="cs-tt">
                      <strong>{item.title}</strong>
                      <span>{item.sub}</span>
                    </span>
                    <span className={`cs-badge ${item.tone}`}>{item.badge}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Renders a WxMockSpec inside the dark glass card the welcome rows use. */
function WxMock({ spec }: { spec: WxMockSpec }) {
  return (
    <WxTilt className="wx-mock" max={6}>
      <div className="wx-mock-title">
        <b>{spec.title}</b>
        <span>{spec.meta}</span>
      </div>
      {spec.kind === "board" ? (
        <div className="wx-mock-board">
          <i />
          {spec.cols.map((col) => (
            <i key={col}>{col}</i>
          ))}
          {spec.rows.map((row) => (
            <Fragment key={row.label}>
              <i>{row.label}</i>
              {row.cells.map((cell, index) => (
                <u className={cell ?? undefined} key={index} />
              ))}
            </Fragment>
          ))}
        </div>
      ) : spec.kind === "bars" ? (
        <div className="wx-mock-tl">
          {spec.rows.map((row) => (
            <div key={row.label}>
              <i>{row.label}</i>
              <span style={{ "--o": "0%", "--w": `${row.pct}%` } as CSSProperties} />
            </div>
          ))}
        </div>
      ) : (
        <div className="wx-mock-list">
          {spec.items.map((item) => {
            const Icon = item.icon;
            return (
              <div className={item.tone === "warn" ? "warn" : undefined} key={item.text}>
                <Icon size={17} /> {item.text} <em>{item.tag}</em>
              </div>
            );
          })}
        </div>
      )}
    </WxTilt>
  );
}

function WelcomeCrewSchedulingPage({
  onBack,
  onOpenSchedule,
  onGetStarted,
  content = CREW_PAGE_CONTENT
}: {
  onBack: () => void;
  onOpenSchedule: () => void;
  onGetStarted: () => void;
  /** Everything this page says. Crew Scheduling by default; the other product pages pass their own. */
  content?: ProductPageContent;
}) {
  const rootRef = useRef<HTMLElement>(null);

  // Pointer-reactive auroras / cursor — same tween the welcome home uses.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Reveal-on-scroll tweens (IntersectionObserver adds .in).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Sticky secondary nav: appears once the hero has scrolled past.
  const heroRef = useRef<HTMLElement>(null);
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setPastHero(!entry.isIntersecting && entry.boundingClientRect.top < 0), {
      threshold: 0,
      rootMargin: "-64px 0px 0px 0px"
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  // "Products" sheet in the sticky nav (Apple-style): closes on backdrop click, Escape, or once the nav hides.
  const [productsOpen, setProductsOpen] = useState(false);
  const productsRef = useRef<HTMLDivElement>(null);
  const sheetCloseRef = useRef<HTMLButtonElement>(null);
  const productRailRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState("cpx-highlights");
  useEffect(() => {
    if (!productsOpen) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setProductsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => sheetCloseRef.current?.focus({ preventScroll: true }), 60);
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden"; // page stays put while the dropdown is open
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [productsOpen]);
  useEffect(() => {
    if (!pastHero) setProductsOpen(false);
  }, [pastHero]);
  // Which page section is in view (drives the highlighted pill in the sheet).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ids = Array.from(new Set(sheetSections.map((section) => section.id)));
    const targets = ids.map((id) => root.querySelector<HTMLElement>(`#${id}`)).filter((el): el is HTMLElement => Boolean(el));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const moveProductRail = (direction: 1 | -1) => {
    const track = productRailRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * Math.max(240, track.clientWidth * 0.6), behavior: "smooth" });
  };

  const jumpTo = (id: string) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`#${id}`);
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    target.focus({ preventScroll: true });
  };

  // Tabbed viewer for the four suite features (roving tabindex + arrow keys).
  const [activeTab, setActiveTab] = useState(0);
  const [frameOn, setFrameOn] = useState(true);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectTab = (index: number, focus = false) => {
    if (index === activeTab) return;
    setFrameOn(false);
    setActiveTab(index);
    if (focus) tabRefs.current[index]?.focus();
  };
  useEffect(() => {
    if (frameOn) return;
    const raf = requestAnimationFrame(() => setFrameOn(true));
    return () => cancelAnimationFrame(raf);
  }, [frameOn]);
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number, count: number) => {
    const map: Record<string, number> = {
      ArrowDown: (index + 1) % count,
      ArrowRight: (index + 1) % count,
      ArrowUp: (index - 1 + count) % count,
      ArrowLeft: (index - 1 + count) % count,
      Home: 0,
      End: count - 1
    };
    const next = map[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(next, true);
  };

  // Highlights rail: scroll-snap track with arrow buttons.
  const railRef = useRef<HTMLDivElement>(null);
  const [railEdge, setRailEdge] = useState<{ start: boolean; end: boolean }>({ start: true, end: false });
  const measureRail = () => {
    const track = railRef.current;
    if (!track) return;
    setRailEdge({ start: track.scrollLeft <= 2, end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 2 });
  };
  useEffect(() => {
    measureRail();
    window.addEventListener("resize", measureRail);
    return () => window.removeEventListener("resize", measureRail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [railIndex, setRailIndex] = useState(0);
  const railStep = () => {
    const track = railRef.current;
    const card = track?.querySelector<HTMLElement>(".cpx-rail-card");
    return (card?.offsetWidth ?? 300) + 16;
  };
  const lessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const onRailScroll = () => {
    measureRail();
    const track = railRef.current;
    if (track) setRailIndex(Math.round(track.scrollLeft / railStep()));
  };
  const goRail = (index: number) => {
    railRef.current?.scrollTo({ left: index * railStep(), behavior: lessMotion() ? "auto" : "smooth" });
  };
  const moveRail = (direction: 1 | -1) => {
    railRef.current?.scrollBy({ left: direction * railStep(), behavior: lessMotion() ? "auto" : "smooth" });
  };

  // "Show me one by one": steps through the feature cards.
  const [demoPlaying, setDemoPlaying] = useState(false);
  const demoIndexRef = useRef(0);
  useEffect(() => {
    if (!demoPlaying) return;
    const timer = window.setInterval(() => {
      const next = demoIndexRef.current + 1;
      if (next >= highlights.length) {
        setDemoPlaying(false);
        return;
      }
      demoIndexRef.current = next;
      goRail(next);
    }, 3200);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoPlaying]);
  useEffect(() => {
    demoIndexRef.current = railIndex;
  }, [railIndex]);
  const watchDemo = () => {
    if (demoPlaying) {
      setDemoPlaying(false);
      return;
    }
    // nothing moves by itself for a person who asked for less motion: each press shows the next card
    if (lessMotion()) {
      goRail(railIndex >= highlights.length - 1 ? 0 : railIndex + 1);
      return;
    }
    const start = railIndex >= highlights.length - 1 ? 0 : railIndex;
    demoIndexRef.current = start;
    goRail(start);
    setDemoPlaying(true);
  };
  // "Why you should choose BuildFlow" carousel: one raised card in the middle, neighbours faded either side,
  // auto-rotating with a slide tween. Pauses off-screen and under reduced motion.
  const [reasonIndex, setReasonIndex] = useState(0);
  const [reasonsPlaying, setReasonsPlaying] = useState(true);
  const [reasonsInView, setReasonsInView] = useState(false);
  const [openReason, setOpenReason] = useState<string | null>(null);
  const reasonsRef = useRef<HTMLElement>(null);
  const reasonCount = content.reasons.length;
  const stepReasons = (delta: number) => {
    setOpenReason(null);
    setReasonIndex((index) => (index + delta + reasonCount) % reasonCount);
  };
  useEffect(() => {
    const el = reasonsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setReasonsInView(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!reasonsPlaying || !reasonsInView || openReason) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setReasonIndex((index) => (index + 1) % reasonCount), 4500);
    return () => window.clearInterval(timer);
  }, [reasonsPlaying, reasonsInView, openReason, reasonCount]);
  const onReasonsKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepReasons(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepReasons(-1);
    }
  };
  /** Signed distance from the active card, wrapped so the ring feels endless (-3 … 3 for seven cards). */
  const reasonOffset = (index: number) => {
    const raw = index - reasonIndex;
    const half = Math.floor(reasonCount / 2);
    return ((raw + half + reasonCount * 2) % reasonCount) - half;
  };

  const stopDemoThen = (action: () => void) => {
    setDemoPlaying(false);
    action();
  };

  const highlights = content.features.map((feature) => ({ icon: feature.icon, title: feature.title, target: "cpx-viewer" }));
  const railVisuals: ReactNode[] = content.features.map((feature) => (
    <div className="cs-panel" key={feature.id}>
      <CsMock spec={feature.mock} />
    </div>
  ));
  const suiteTabs = content.features;
  /** Highlights, the long-form rows, the reasons, then one entry per viewer tab. */
  const sheetSections: Array<{ label: string; id: string; tab?: number }> = [
    { label: "Highlights", id: "cpx-highlights" },
    { label: "In detail", id: "cpx-details" },
    { label: "In the program", id: "cpx-reasons" },
    ...content.features.map((feature, index) => ({ label: feature.short, id: "cpx-viewer", tab: index }))
  ];
  const activeFeature = suiteTabs[activeTab];

  return (
    <main className="cs-page cpx-page" id={content.id} ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      {/* Sticky secondary nav — portaled to <body> so it stacks above the site header and covers it once the hero scrolls away */}
      {createPortal(
        <div className="welcome-rx cpx-subnav-portal">
          <nav className={`cpx-subnav${pastHero ? " is-visible" : ""}`} aria-label={content.name} aria-hidden={!pastHero}>
            <div className="cpx-subnav-inner">
              <span className="cpx-subnav-title">{content.name}</span>
              <div className="cpx-subnav-actions" ref={productsRef}>
                <button
                  type="button"
                  className="cpx-subnav-pill"
                  aria-haspopup="dialog"
                  aria-expanded={productsOpen}
                  aria-controls="cpx-products-sheet"
                  onClick={() => setProductsOpen((open) => !open)}
                  tabIndex={pastHero ? 0 : -1}
                >
                  Products
                </button>
                <button type="button" className="cpx-subnav-cta" onClick={onGetStarted} tabIndex={pastHero ? 0 : -1}>
                  {MAIN_CTA.label}
                </button>
              </div>
            </div>
          </nav>

          {/* Products sheet — drops from the top like Apple's "Explore" menu */}
          <div className={`cpx-sheet-wrap${productsOpen ? " is-open" : ""}`} aria-hidden={!productsOpen}>
            <div className="cpx-sheet-backdrop" onClick={() => setProductsOpen(false)} />
            <div className="cpx-sheet" id="cpx-products-sheet" role="dialog" aria-modal="true" aria-label="Products">
              <button
                type="button"
                className="cpx-sheet-close"
                aria-label="Close"
                onClick={() => setProductsOpen(false)}
                ref={sheetCloseRef}
                tabIndex={productsOpen ? 0 : -1}
              >
                <X size={18} />
              </button>

              <div className="cpx-sheet-rail-wrap">
                <button
                  type="button"
                  className="cpx-sheet-arrow left"
                  aria-label="Previous products"
                  onClick={() => moveProductRail(-1)}
                  tabIndex={productsOpen ? 0 : -1}
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="cpx-sheet-rail" ref={productRailRef}>
                  {PRODUCT_PAGES.map((product) => {
                    const current = product.hash === content.hash;
                    return (
                      <a
                        key={product.hash}
                        href={product.hash}
                        className={`cpx-sheet-product${current ? " is-current" : ""}`}
                        aria-current={current ? "page" : undefined}
                        onClick={() => setProductsOpen(false)}
                        tabIndex={productsOpen ? 0 : -1}
                      >
                        <span className="cpx-sheet-thumb">
                          <img src={product.image} alt="" loading="lazy" />
                        </span>
                        <strong>{product.label}</strong>
                        <span className="cpx-sheet-sub">{current ? "Currently viewing" : product.blurb}</span>
                      </a>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="cpx-sheet-arrow right"
                  aria-label="Next products"
                  onClick={() => moveProductRail(1)}
                  tabIndex={productsOpen ? 0 : -1}
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="cpx-sheet-head">
                <h2>{content.name}</h2>
                <button type="button" className="cpx-subnav-cta" onClick={onGetStarted} tabIndex={productsOpen ? 0 : -1}>
                  {MAIN_CTA.label}
                </button>
              </div>

              <div className="cpx-sheet-sections">
                <span className="cpx-sheet-label">Overview</span>
                <ul>
                  {sheetSections.map((section) => {
                    const on =
                      section.tab !== undefined ? activeSection === section.id && activeTab === section.tab : activeSection === section.id;
                    return (
                      <li key={section.label}>
                        <button
                          type="button"
                          className={`cpx-sheet-pill${on ? " is-on" : ""}`}
                          aria-current={on ? "true" : undefined}
                          tabIndex={productsOpen ? 0 : -1}
                          onClick={() => {
                            if (section.tab !== undefined) selectTab(section.tab);
                            setProductsOpen(false);
                            window.setTimeout(() => jumpTo(section.id), 60);
                          }}
                        >
                          {section.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="cpx-sheet-links">
                <button
                  type="button"
                  onClick={() => {
                    setProductsOpen(false);
                    onOpenSchedule();
                  }}
                  tabIndex={productsOpen ? 0 : -1}
                >
                  See it live <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProductsOpen(false);
                    onBack();
                  }}
                  tabIndex={productsOpen ? 0 : -1}
                >
                  Back to home <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Chapter 1 · Hero (light) */}
      <section className="cpx-section cpx-hero cpx-light" data-reveal ref={heroRef}>
        <div className="cpx-inner-narrow">
          <span className="wx-eyebrow">
            <span className="wx-dot" /> {content.name}
          </span>
          <h1 className="cpx-hero-title">
            <WxRotatingHeadline prefix={content.hero.prefix} phrases={content.hero.phrases} />
          </h1>
          <p className="cpx-hero-sub">{content.hero.sub}</p>
          <div className="cpx-hero-actions">
            <WxMagnetic className="wx-btn wx-btn-ink" onClick={onGetStarted} ariaLabel={MAIN_CTA.label}>
              {MAIN_CTA.label} <ArrowRight size={18} />
            </WxMagnetic>
            <WxMagnetic className="wx-btn wx-btn-line" onClick={onOpenSchedule} ariaLabel={content.hero.liveLabel}>
              <PlayCircle size={18} /> See it live
            </WxMagnetic>
          </div>
        </div>
        <div className="cpx-hero-media">
          <div className="cpx-media cpx-media-auto">
            <div className="cpx-media-fallback">
              <div className="cs-panel cs-hero-panel">
                <CsBoard title={content.hero.boardTitle} rows={content.hero.board} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 1b · See all features (light) — one big card per feature, Apple highlights style */}
      <section className="cpx-section cpx-rail cpx-light" id="cpx-highlights" tabIndex={-1} aria-label="See all features" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-rail-head">
            <h2>See all features</h2>
            <button type="button" className="cpx-rail-demo" onClick={watchDemo} aria-pressed={demoPlaying}>
              {demoPlaying ? <PauseCircle size={20} aria-hidden="true" /> : <PlayCircle size={20} aria-hidden="true" />}
              {demoPlaying ? "Pause" : "Show me one by one"}
            </button>
          </div>
          <div className="cpx-rail-track" ref={railRef} onScroll={onRailScroll}>
            {highlights.map((card, index) => (
              <button
                type="button"
                className="cpx-rail-card"
                key={card.title}
                onClick={() => jumpTo(card.target)}
                data-reveal
                style={{ "--i": index } as CSSProperties}
                aria-label={card.title}
              >
                <h3>{card.title}</h3>
                <div className="cpx-rail-visual" aria-hidden="true">
                  {railVisuals[index]}
                </div>
              </button>
            ))}
          </div>
          <div className="cpx-rail-controls">
            <button
              type="button"
              className="cpx-rail-arrow"
              aria-label="Previous feature"
              onClick={() => stopDemoThen(() => moveRail(-1))}
              disabled={railEdge.start}
            >
              <ChevronLeft size={18} />
            </button>
            <div className="cpx-rail-dots" aria-label="Features">
              {highlights.map((card, index) => (
                <button
                  type="button"
                  key={card.title}
                  className={`cpx-rail-dot${railIndex === index ? " is-on" : ""}`}
                  aria-label={`${index + 1} of ${highlights.length}: ${card.title}`}
                  aria-current={railIndex === index ? "true" : undefined}
                  onClick={() => stopDemoThen(() => goRail(index))}
                />
              ))}
            </div>
            <button
              type="button"
              className="cpx-rail-play"
              aria-label={demoPlaying ? "Pause the features" : "Show the features one by one"}
              aria-pressed={demoPlaying}
              onClick={watchDemo}
            >
              {demoPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="cpx-rail-arrow"
              aria-label="Next feature"
              onClick={() => stopDemoThen(() => moveRail(1))}
              disabled={railEdge.end}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Chapter 1c · Feature rows (light) — the welcome page's alternating copy + visual sections, sized up */}
      <section
        className="cpx-section cpx-rows cpx-light"
        id="cpx-details"
        tabIndex={-1}
        aria-label={`${content.name} in detail`}
        data-reveal
      >
        <div className="cpx-inner wx-rows">
          {content.rows.map((row, index) => (
            <div className={`wx-row${index % 2 ? " rev" : ""}`} key={row.title} data-reveal>
              <div className="wx-row-copy">
                <span className="wx-row-kicker">{row.kicker}</span>
                <h3>{row.title}</h3>
                <WxTypeIn text={row.text} />
                <button
                  type="button"
                  className="wx-explore"
                  onClick={() => {
                    if (row.tab === undefined) {
                      onOpenSchedule();
                      return;
                    }
                    selectTab(row.tab);
                    jumpTo("cpx-viewer");
                  }}
                >
                  {row.ctaLabel} <ArrowRight size={16} />
                </button>
              </div>
              <div className="wx-row-visual">
                <WxBloomField seed={row.seed} />
                <WxMock spec={row.mock} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Chapter 2 · The suite + the board (dark) */}
      <section
        className="cpx-section cpx-reasons"
        id="cpx-reasons"
        tabIndex={-1}
        aria-labelledby="cpx-reasons-title"
        data-reveal
        ref={reasonsRef}
      >
        <div className="cpx-reasons-bg" aria-hidden="true">
          <WxBloomField seed={23} />
        </div>
        <div className="cpx-inner">
          <div className="cpx-reasons-head">
            <h2 id="cpx-reasons-title">In the program.</h2>
            <button type="button" className="cpx-reasons-link" onClick={onOpenSchedule}>
              Open the demo <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          <div
            className="cpx-carousel"
            role="group"
            aria-roledescription="carousel"
            aria-label="Pictures of the program"
            onKeyDown={onReasonsKey}
          >
            <button type="button" className="cpx-carousel-arrow left" aria-label="Previous picture" onClick={() => stepReasons(-1)}>
              <ChevronLeft size={22} />
            </button>
            <div className="cpx-carousel-stage">
              {content.reasons.map((reason, index) => {
                const offset = reasonOffset(index);
                const active = offset === 0;
                const open = active && openReason === reason.label;
                const hidden = Math.abs(offset) > 1;
                return (
                  <article
                    className={`cpx-reason${active ? " is-active" : ""}${hidden ? " is-hidden" : ""}`}
                    key={reason.label}
                    style={{ "--o": offset } as CSSProperties}
                    aria-hidden={active ? undefined : true}
                    aria-roledescription="slide"
                    aria-label={`${index + 1} of ${reasonCount}: ${reason.label}`}
                    onClick={active ? undefined : () => stepReasons(offset)}
                  >
                    <div className="cpx-media cpx-reason-media">
                      <img src={reason.shot} alt={reason.alt} loading="lazy" />
                    </div>
                    <span className="cpx-reason-label">{reason.label}</span>
                    <h3>{reason.title}</h3>
                    <p>{reason.text}</p>
                    <p className="cpx-reason-more" id={`cpx-reason-more-${index}`} hidden={!open}>
                      {reason.more}
                    </p>
                    <button
                      type="button"
                      className="cpx-reason-learn"
                      aria-expanded={open}
                      aria-controls={`cpx-reason-more-${index}`}
                      tabIndex={active ? 0 : -1}
                      onClick={() => setOpenReason(open ? null : reason.label)}
                    >
                      {open ? "Show less" : "Learn more"}
                    </button>
                  </article>
                );
              })}
            </div>
            <button type="button" className="cpx-carousel-arrow right" aria-label="Next picture" onClick={() => stepReasons(1)}>
              <ChevronRight size={22} />
            </button>
          </div>

          <div className="cpx-carousel-controls">
            <button
              type="button"
              className="cpx-rail-play"
              aria-label={reasonsPlaying ? "Pause the carousel" : "Play the carousel"}
              aria-pressed={reasonsPlaying}
              onClick={() => setReasonsPlaying((playing) => !playing)}
            >
              {reasonsPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            </button>
            <span className="cpx-carousel-count" aria-live="polite">
              {reasonIndex + 1} / {reasonCount}
            </span>
          </div>
        </div>
      </section>

      {/* Chapter 3 · Tabbed viewer (light paper) */}
      <section className="cpx-section cpx-paper-bg" id="cpx-viewer" tabIndex={-1} data-reveal>
        <div className="cpx-inner">
          <div className="cpx-viewer">
            <div className="cpx-tabs" role="tablist" aria-orientation="vertical" aria-label={`${content.name} features`}>
              {suiteTabs.map((tab, index) => (
                <button
                  type="button"
                  role="tab"
                  id={`cpx-tab-${tab.id}`}
                  aria-selected={index === activeTab}
                  aria-controls="cpx-tabpanel"
                  tabIndex={index === activeTab ? 0 : -1}
                  className="cpx-tab"
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  onClick={() => selectTab(index)}
                  onKeyDown={(event) => onTabKey(event, index, suiteTabs.length)}
                >
                  <h3>{tab.title}</h3>
                  <p>{tab.text}</p>
                </button>
              ))}
            </div>
            <div className="cpx-viewer-panel" role="tabpanel" id="cpx-tabpanel" aria-labelledby={`cpx-tab-${activeFeature.id}`}>
              <div className={`cpx-viewer-frame${frameOn ? " is-on" : ""}`} key={activeFeature.id}>
                <div className="cpx-media cpx-media-auto" aria-hidden="true">
                  <div className="cpx-media-fallback">
                    <div className="cs-panel">
                      <CsMock spec={activeFeature.mock} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing advert — HubSpot-style CTA band above the footer */}
      <section className="cpx-section cpx-cta cpx-cta-band" id="cpx-cta" aria-labelledby="cpx-cta-title" data-reveal>
        <div className="cpx-inner cpx-cta-grid">
          <div className="cpx-cta-copy">
            <h2 id="cpx-cta-title">{content.cta.title}</h2>
            <p>{content.cta.text}</p>
            <div className="cpx-cta-actions">
              <button type="button" className="cpx-cta-btn primary" onClick={onGetStarted}>
                {MAIN_CTA.label}
              </button>
              <button type="button" className="cpx-cta-btn secondary" onClick={onOpenSchedule}>
                Open the demo
              </button>
            </div>
          </div>
          <div className="cpx-cta-visual" aria-hidden="true">
            <img className="cpx-cta-logo" src="/buildflow-logo.png" alt="" loading="lazy" />
            <img className="cpx-cta-photo" src={content.photo} alt="" loading="lazy" />
          </div>
        </div>
      </section>

      {/* FAQ, directly above the footer */}
      <section className="cpx-section cpx-faq" id="cpx-faq" aria-labelledby="cpx-faq-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-reasons-head">
            <h2 id="cpx-faq-title">Frequently asked questions.</h2>
            <a className="cpx-reasons-link" href="#help-center">
              Visit the help center <ChevronRight size={18} aria-hidden="true" />
            </a>
          </div>
          <div className="cpx-faq-list">
            {content.faqs.map((item, index) => (
              <details className="cpx-faq-item" key={item.q} data-reveal style={{ "--i": index % 3 } as CSSProperties}>
                <summary>
                  {item.q}
                  <ChevronDown className="cpx-faq-chevron" size={20} aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function WelcomeFieldUpdatesDelayIQsPage({
  onBack,
  onOpenField,
  onGetStarted
}: {
  onBack: () => void;
  onOpenField: () => void;
  onGetStarted: () => void;
}) {
  return (
    <WelcomeCrewSchedulingPage
      onBack={onBack}
      onOpenSchedule={onOpenField}
      onGetStarted={onGetStarted}
      content={FIELD_UPDATES_PAGE_CONTENT}
    />
  );
}

function WelcomeMaterialsReadinessPage({
  onBack,
  onOpenMaterials,
  onGetStarted
}: {
  onBack: () => void;
  onOpenMaterials: () => void;
  onGetStarted: () => void;
}) {
  return (
    <WelcomeCrewSchedulingPage
      onBack={onBack}
      onOpenSchedule={onOpenMaterials}
      onGetStarted={onGetStarted}
      content={MATERIALS_READINESS_PAGE_CONTENT}
    />
  );
}

function WelcomeEquipmentTrackingPage({
  onBack,
  onOpenEquipment,
  onGetStarted
}: {
  onBack: () => void;
  onOpenEquipment: () => void;
  onGetStarted: () => void;
}) {
  return (
    <WelcomeCrewSchedulingPage
      onBack={onBack}
      onOpenSchedule={onOpenEquipment}
      onGetStarted={onGetStarted}
      content={EQUIPMENT_TRACKING_PAGE_CONTENT}
    />
  );
}

function WelcomeProductionReportsPage({
  onBack,
  onOpenReports,
  onGetStarted
}: {
  onBack: () => void;
  onOpenReports: () => void;
  onGetStarted: () => void;
}) {
  return (
    <WelcomeCrewSchedulingPage
      onBack={onBack}
      onOpenSchedule={onOpenReports}
      onGetStarted={onGetStarted}
      content={PRODUCTION_REPORTS_PAGE_CONTENT}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   WAITLIST PAGE — removable pre-launch feature (welcome hash #waitlist).
   Captures emails for the pre-launch waitlist (pre-marketing hype). Designed to
   be deleted at any time: this whole block, the six `waitlist`-tagged wiring
   lines elsewhere in this file (grep -n waitlist src/App.tsx), the waitlist.css
   file, and its import in main.tsx. The server keeps the list (POST /api/waitlist);
   localStorage ("buildflow.waitlist") only remembers what was sent from this browser.

   Nothing here is made up: no number that isn't the server's own count, no launch
   date before there is one, and nothing that says BuildFlow is already live.
   ═══════════════════════════════════════════════════════════════════════════ */
const WAITLIST_STORAGE_KEY = "buildflow.waitlist";
/** The real count shows from here on; under it, a number says less than none. */
const WAITLIST_SHOWN_FROM = 100;

function readWaitlistEmails(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(WAITLIST_STORAGE_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function WelcomeWaitlistPage({ onBack }: { onBack: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [joined, setJoined] = useState(false);
  /** The server's own count, or null while it isn't known. */
  const [count, setCount] = useState<number | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Pointer-reactive auroras — same tween the welcome home uses.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // The real count. A page that can't get it simply shows none.
  useEffect(() => {
    let here = true;
    fetch("/api/waitlist")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { count?: unknown } | null) => {
        if (here && typeof body?.count === "number") setCount(body.count);
      })
      .catch(() => undefined);
    return () => {
      here = false;
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setSubmitting(true);
    /* The signup has to reach the server before any of this is true. The local copy
       used to be written FIRST and then treated as a fallback when the POST failed,
       so an unreachable or erroring backend produced a full confirmation screen and
       a place in line while nothing had been recorded anywhere we can see —
       localStorage is in that person's browser, not on our list. Only a 400 was
       treated as a failure, so a 500 confirmed too. Before launch the list is the
       whole asset, and a signup lost this way is invisible on both sides. */
    let total: number | null = null;
    try {
      // POST to the backend, which saves the signup and sends the confirmation email.
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value })
      });
      if (!response.ok) {
        setError(
          response.status === 400
            ? "Please enter a valid email address."
            : "We couldn't add you to the list just now. Please try again in a moment."
        );
        setSubmitting(false);
        return;
      }
      const data = (await response.json().catch(() => null)) as { count?: number } | null;
      if (data && typeof data.count === "number") total = data.count;
    } catch {
      setError("We couldn't reach the waitlist. Check your connection and try again.");
      setSubmitting(false);
      return;
    }
    // Saved. Keep a local copy of what was sent from this browser.
    const list = readWaitlistEmails();
    if (!list.includes(value)) list.push(value);
    try {
      window.localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage failures — the signup is already saved on the server
    }
    setSubmittedEmail(value);
    if (total !== null) setCount(total);
    setSubmitting(false);
    setJoined(true);
    track(EVENTS.waitlistSignup, total === null ? {} : { count: total }); // primary pre-launch conversion
  };

  return (
    <main id="waitlist" ref={rootRef}>
      <BackgroundBeams />

      {joined ? (
        <div className="wl-content">
          <span className="wl-brand">
            <BuildFlowLogoMark /> BuildFlow
          </span>
          <span className="wl-check">
            <CheckCircle2 size={30} />
          </span>
          <h1 className="wl-title">You&rsquo;re on the list.</h1>
          <p className="wl-sub">
            Thanks for signing up. We&rsquo;ll write to <strong style={{ color: "#1c1c1a" }}>{submittedEmail}</strong> on the day BuildFlow
            opens.
          </p>
          <a className="wl-back" href="/" onClick={navigateInApp(onBack)}>
            &larr; Back to home
          </a>
        </div>
      ) : (
        <div className="wl-content">
          <span className="wl-brand">
            <BuildFlowLogoMark /> BuildFlow
          </span>
          <div>
            <span className="wl-badge">
              <span className="wl-live" /> Opening soon
            </span>
          </div>
          <h1 className="wl-title">
            <WxTypewriter normal="Join the " em="waitlist" />
          </h1>
          <p className="wl-sub">
            BuildFlow is the command center for construction crews, schedules, and materials. It isn&rsquo;t open yet. Leave your email and
            we&rsquo;ll write to you on the day it is.
          </p>
          <form className="wl-form" onSubmit={submit} noValidate>
            <div className="wl-field">
              <input
                className={`wl-input${error ? " err" : ""}`}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError("");
                }}
                aria-label="Email address"
                aria-invalid={error ? true : undefined}
              />
            </div>
            <button type="submit" className="wl-submit" disabled={email.trim().length === 0 || submitting}>
              {submitting ? (
                "Joining…"
              ) : (
                <>
                  Join the waitlist <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
          {error && (
            <p className="wl-error" role="alert">
              {error}
            </p>
          )}
          {count !== null && count >= WAITLIST_SHOWN_FROM && (
            <div className="wl-proof">
              <span>
                <b>{count.toLocaleString()}</b> people are on the list
              </span>
            </div>
          )}
          <a className="wl-back" href="/" onClick={navigateInApp(onBack)}>
            &larr; Back to home
          </a>
        </div>
      )}
    </main>
  );
}
/* ════════════════════════ END WAITLIST PAGE (removable) ════════════════════ */

function WelcomeContactSalesPage({ onBack, onOpenDemo }: { onBack: () => void; onOpenDemo: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    teamSize: "11–50",
    interest: "Enterprise plan",
    message: ""
  });

  // Pointer-reactive auroras / cursor — same tween the welcome home uses.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Reveal-on-scroll tweens (IntersectionObserver adds .in).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const update = (key: keyof typeof form) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/contact-sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      if (!res.ok) throw new Error("Request failed");
      setSent(true);
      track(EVENTS.contactSales, { source: "contact_sales_page" }); // no PII sent to analytics
    } catch {
      setError("Something went wrong sending your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const firstName = form.name.trim().split(" ")[0];

  return (
    <main className="cs-page csx-page" id="contact-sales" ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      {/* Hero */}
      <section className="cmp-hero csx-hero" data-reveal>
        <span className="wx-eyebrow">
          <span className="wx-dot" /> Contact sales
        </span>
        <h1 className="cmp-title">
          <WxTypewriter normal="Ask us " em="anything." />
        </h1>
        <p className="cmp-sub">About the Enterprise plan, about your data, or because something isn&rsquo;t clear. {CONTACT_ANSWERED}</p>
      </section>

      {/* Info + form */}
      <section className="csx-grid">
        <div className="csx-info" data-reveal>
          <h2 className="csx-info-title">What Enterprise is</h2>
          <ul className="csx-includes">
            {CONTACT_INCLUDES.map((item, index) => {
              const Icon = item.icon;
              return (
                <li className="csx-include" data-reveal style={{ "--i": index } as CSSProperties} key={item.title}>
                  <span className="csx-include-ic">
                    <Icon size={18} />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="csx-form-wrap" data-reveal style={{ "--i": 1 } as CSSProperties}>
          <WxTilt className="csx-form-tilt" max={3} restRx={0} restRy={0}>
            <article className="csx-form-card">
              {sent ? (
                <div className="csx-success">
                  <span className="csx-success-ic">
                    <CheckCircle2 size={30} />
                  </span>
                  <h3>Thanks{firstName ? `, ${firstName}` : ""}!</h3>
                  <p>
                    We have your message, and we&rsquo;ll answer at <strong>{form.email}</strong>.
                  </p>
                  <div className="csx-success-actions">
                    <WxMagnetic
                      className="wx-btn wx-btn-line"
                      onClick={() => {
                        setSent(false);
                        setError("");
                      }}
                      ariaLabel="Send another message"
                    >
                      Send another
                    </WxMagnetic>
                    <WxMagnetic className="wx-btn wx-btn-ink" onClick={onOpenDemo} ariaLabel="Open the demo">
                      Open the demo <ArrowRight size={16} />
                    </WxMagnetic>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="csx-form-title">Write to us</h2>
                  <form className="csx-form" onSubmit={handleSubmit}>
                    <label className="csx-field">
                      <span>Full name</span>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={update("name")}
                        placeholder="Jordan Reyes"
                        autoComplete="name"
                      />
                    </label>
                    <label className="csx-field">
                      <span>Work email</span>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={update("email")}
                        placeholder="jordan@company.com"
                        autoComplete="email"
                      />
                    </label>
                    <label className="csx-field">
                      <span>
                        Phone number <span className="csx-optional">(optional)</span>
                      </span>
                      <input type="tel" value={form.phone} onChange={update("phone")} placeholder="(555) 123-4567" autoComplete="tel" />
                    </label>
                    <label className="csx-field">
                      <span>Company</span>
                      <input
                        type="text"
                        required
                        value={form.company}
                        onChange={update("company")}
                        placeholder="Reyes Construction"
                        autoComplete="organization"
                      />
                    </label>
                    <div className="csx-field-row">
                      <label className="csx-field">
                        <span>Team size</span>
                        <select value={form.teamSize} onChange={update("teamSize")}>
                          {CONTACT_TEAM_SIZES.map((size) => (
                            <option key={size} value={size}>
                              {size} people
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="csx-field">
                        <span>It&rsquo;s about</span>
                        <select value={form.interest} onChange={update("interest")}>
                          {CONTACT_TOPICS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className="csx-field">
                      <span>Your question</span>
                      <textarea rows={4} value={form.message} onChange={update("message")} placeholder="What would you like to know?" />
                    </label>
                    {error && (
                      <p className="csx-form-error" role="alert">
                        {error}
                      </p>
                    )}
                    <WxMagnetic className="wx-btn wx-btn-ink csx-submit" submit ariaLabel="Send the message" disabled={submitting}>
                      {submitting ? (
                        "Sending…"
                      ) : (
                        <>
                          Send <ArrowRight size={17} />
                        </>
                      )}
                    </WxMagnetic>
                    <p className="csx-form-fine">We use what you write here to answer you, and for nothing else.</p>
                  </form>
                </>
              )}
            </article>
          </WxTilt>
        </div>
      </section>

      {/* What happens next */}
      <section className="csx-steps-sec" data-reveal>
        <div className="csx-steps-head">
          <span className="wx-eyebrow-2">What happens next</span>
          <h2>Three steps.</h2>
        </div>
        <div className="csx-steps">
          {CONTACT_STEPS.map((step, index) => (
            <article className="csx-step" data-reveal style={{ "--i": index } as CSSProperties} key={step.n}>
              <span className="csx-step-n">{step.n}</span>
              <strong>{step.title}</strong>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Footer */}
      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

// ── Legal pages (Privacy / Terms / Security) ─────────────────────────────────
// Content is plain template copy for launch prep — have counsel review before
// relying on it. Editing lives entirely in `legalDocs` below; the page renders
// any doc via the shared `.cs-page` welcome system (see legal-redesign.css).
//
// GUARDRAIL — draft status. While LEGAL_DRAFT is true, every legal page renders
// an unmissable amber "draft — not yet binding" banner (always visible, never
// gated behind scroll reveal) and the effective-date line reads "Draft — not yet
// in effect", so this template language can't be mistaken for a live, binding
// policy. Flip LEGAL_DRAFT to false ONLY after counsel has reviewed and approved
// the final copy (then set each doc's real `updated` effective date below).
const LEGAL_DRAFT = true;

type LegalDocId = "privacy" | "terms" | "security";
type LegalBlock = string | { list: string[] };
type LegalSection = { id: string; title: string; body: LegalBlock[] };
type LegalDocConfig = {
  icon: typeof FileText;
  eyebrow: string;
  titleNormal: string;
  titleEm: string;
  summary: string;
  updated: string;
  sections: LegalSection[];
};

const legalDocOrder: LegalDocId[] = ["privacy", "terms", "security"];
const legalDocLabels: Record<LegalDocId, string> = {
  privacy: "Privacy Policy",
  terms: "Terms of Service",
  security: "Security"
};
const legalDocHashes: Record<LegalDocId, WelcomeHash> = {
  privacy: "#privacy",
  terms: "#terms",
  security: "#security"
};

const legalDocs: Record<LegalDocId, LegalDocConfig> = {
  privacy: {
    icon: Database,
    eyebrow: "Privacy",
    titleNormal: "Your data, ",
    titleEm: "handled with care.",
    summary:
      "How BuildFlow collects, uses, and protects the information you and your crews share with us — and the choices and rights you have over it.",
    updated: "Last updated July 15, 2026",
    sections: [
      {
        id: "overview",
        title: "Overview",
        body: [
          "BuildFlow (“BuildFlow,” “we,” “us”) builds scheduling software for construction teams. This Privacy Policy explains what information we collect when you visit our website or use the BuildFlow application, how we use it, and the rights you have over it.",
          "It applies to this website and the BuildFlow program. It does not cover third-party sites or services we link to, which have their own privacy practices."
        ]
      },
      {
        id: "collect",
        title: "Information we collect",
        body: [
          "We collect information in three ways:",
          {
            list: [
              "Information you give us — your name, email, company, phone number, and team size when you create an account, join the waitlist, or write to us.",
              "Information your team enters — the projects, jobs, crews, schedules, materials, time cards, field updates, photos, and notes you add while using BuildFlow (“Customer Data”).",
              "Information your browser sends — one cookie that keeps you signed in, and your IP address, which we use to limit sign-in tries and other misuse."
            ]
          }
        ]
      },
      {
        id: "use",
        title: "How we use information",
        body: [
          "We use the information we collect to provide, secure, and improve BuildFlow — to operate your account, deliver scheduling features, respond to support and sales requests, send the emails the program sends about your schedule, detect and prevent abuse, and meet our legal obligations.",
          "We do not sell your personal information, and we do not use Customer Data for anything but running BuildFlow for you."
        ]
      },
      {
        id: "legal-bases",
        title: "Legal bases for processing",
        body: [
          "Where the GDPR or similar laws apply, we process personal information on the basis of performing our contract with you, our legitimate interests in running and improving the service, your consent (for example, marketing email), and compliance with legal obligations."
        ]
      },
      {
        id: "sharing",
        title: "How we share information",
        body: [
          "We share information only as needed to run BuildFlow:",
          {
            list: [
              "Service providers — the companies that host BuildFlow, deliver its email, and take card payments. A card number goes to the payment company, never to us.",
              "The weather — the address or map point of a job site goes to the weather service, Open-Meteo, to get its forecast. No names go with it.",
              "Fonts and photos — these pages load their fonts from Google and some photos from Unsplash, so those two see your browser’s IP address.",
              "Your own calendar — if you connect Google or Outlook, BuildFlow reads your meetings there. It writes nothing.",
              "Legal and safety — when required by law, or to protect the rights, property, and safety of BuildFlow, our customers, or the public.",
              "Business transfers — in connection with a merger, acquisition, or sale of assets, subject to this Policy."
            ]
          }
        ]
      },
      {
        id: "cookies",
        title: "Cookies & analytics",
        body: [
          "BuildFlow sets one cookie, which keeps you signed in for up to 30 days. If you haven't signed in, it opens the demo for you, so you get it by visiting this website, too. Your browser also remembers a few choices, such as light or dark. We use no advertising cookies and no analytics. If that changes, we will say so here first."
        ]
      },
      {
        id: "retention",
        title: "Data retention",
        body: [
          "We keep personal information for as long as your account is active or as needed to provide the service, unless a longer retention is required by law. There is no button to delete an account yet: write to us through the contact page and we will delete it for you."
        ]
      },
      {
        id: "security",
        title: "How we protect your data",
        body: [
          "Passwords are stored scrambled, each company’s data is in a database of its own, and what a person can change depends on their role. No system is perfectly secure. Our Security page says exactly what is in place."
        ]
      },
      {
        id: "rights",
        title: "Your privacy rights",
        body: [
          "Depending on where you live, you may have the right to access, correct, export, or delete your personal information, and to object to or restrict certain processing. Customers in California (CCPA/CPRA) and the EEA/UK (GDPR) have specific rights we honor.",
          "To exercise any of these rights, write to us through the contact page. We will not discriminate against you for doing so."
        ]
      },
      {
        id: "transfers",
        title: "International data transfers",
        body: [
          "BuildFlow is operated from the United States. If you access it from elsewhere, your information is transferred to and processed in the U.S."
        ]
      },
      {
        id: "children",
        title: "Children’s privacy",
        body: [
          "BuildFlow is a workplace tool intended for people 18 and older. We do not knowingly collect personal information from children."
        ]
      },
      {
        id: "changes",
        title: "Changes & contact",
        body: [
          "We may update this Policy from time to time; we’ll revise the “last updated” date above and, for material changes, notify you by email.",
          "Questions about privacy? Write to us through the contact page."
        ]
      }
    ]
  },
  terms: {
    icon: FileText,
    eyebrow: "Terms",
    titleNormal: "The terms of ",
    titleEm: "using BuildFlow.",
    summary: "The agreement that governs your access to and use of BuildFlow’s scheduling program, website, and related services.",
    updated: "Last updated July 15, 2026",
    sections: [
      {
        id: "agreement",
        title: "Agreement to terms",
        body: [
          "These Terms of Service (“Terms”) are a binding agreement between you and BuildFlow governing your use of the BuildFlow website and application (the “Service”). By accessing or using the Service, you agree to these Terms. If you’re using BuildFlow on behalf of a company, you represent that you’re authorized to accept these Terms for it."
        ]
      },
      {
        id: "accounts",
        title: "Eligibility & accounts",
        body: [
          "You must be at least 18 and able to form a binding contract to use BuildFlow. You’re responsible for the accuracy of your account information, for keeping your credentials secure, and for all activity that happens under your account. Notify us promptly of any unauthorized use."
        ]
      },
      {
        id: "acceptable-use",
        title: "Acceptable use",
        body: [
          "You agree not to misuse the Service. In particular, you will not:",
          {
            list: [
              "Break the law or infringe others’ rights while using BuildFlow;",
              "Attempt to access, probe, or disrupt the Service or its infrastructure without authorization;",
              "Upload malware, or reverse-engineer or resell the Service except as permitted by law;",
              "Use the Service to store or transmit content you don’t have the right to share."
            ]
          }
        ]
      },
      {
        id: "subscriptions",
        title: "Subscriptions, trials & billing",
        body: [
          `A new workspace starts with ${FREE_DAYS} days of the whole program. No card is asked for, and nothing is charged when the days are over: the Owner picks the Free plan or a paid one. Paid plans are billed in advance on a recurring basis until cancelled. Fees are non-refundable except where required by law. We may change pricing with reasonable notice, effective on your next billing cycle.`
        ]
      },
      {
        id: "customer-data",
        title: "Your data & content",
        body: [
          "You own the projects, schedules, and other content you put into BuildFlow (“Customer Data”). You grant us the limited rights needed to host and operate the Service for you. We handle Customer Data under our Privacy Policy, and you can export its lists and schedules as CSV files while your account is active."
        ]
      },
      {
        id: "ip",
        title: "Intellectual property",
        body: [
          "The BuildFlow software, design, and brand are owned by BuildFlow and protected by intellectual-property laws. We grant you a limited, non-exclusive, non-transferable right to use the Service during your subscription. These Terms don’t transfer any BuildFlow IP to you."
        ]
      },
      {
        id: "third-party",
        title: "Third-party services",
        body: [
          "The Service works with a few third-party tools (for example, a weather service and calendar providers). Your use of those tools is governed by their terms, and we’re not responsible for them."
        ]
      },
      {
        id: "disclaimers",
        title: "Disclaimers",
        body: [
          "The Service is provided “as is” and “as available.” To the fullest extent permitted by law, BuildFlow disclaims all warranties, express or implied, including merchantability, fitness for a particular purpose, and non-infringement. We don’t warrant that the Service will be uninterrupted or error-free."
        ]
      },
      {
        id: "liability",
        title: "Limitation of liability",
        body: [
          "To the fullest extent permitted by law, BuildFlow will not be liable for indirect, incidental, special, or consequential damages, or for lost profits or data. Our total liability for any claim relating to the Service is limited to the amount you paid us in the twelve months before the claim."
        ]
      },
      {
        id: "termination",
        title: "Termination",
        body: [
          "You can stop using BuildFlow at any time. We may suspend or terminate access if you breach these Terms or to protect the Service. On termination, your right to use the Service ends. Export what you want to keep before you stop; we delete Customer Data when you ask us to, per our Privacy Policy."
        ]
      },
      {
        id: "governing-law",
        title: "Governing law",
        body: [
          "These Terms are governed by the laws of the State of Delaware, without regard to conflict-of-law rules. The courts located in Delaware will have exclusive jurisdiction, except where applicable law provides otherwise."
        ]
      },
      {
        id: "changes",
        title: "Changes & contact",
        body: [
          "We may update these Terms from time to time; material changes will be posted here with an updated date. Continued use after changes means you accept them.",
          "Questions about these Terms? Write to us through the contact page."
        ]
      }
    ]
  },
  security: {
    icon: ShieldAlert,
    eyebrow: "Security",
    titleNormal: "Security, ",
    titleEm: "built in.",
    summary: "What BuildFlow does to protect your schedules, your projects and what your crews report. Only what is there today.",
    updated: "Last updated July 15, 2026",
    sections: [
      {
        id: "overview",
        title: "Our approach",
        body: [
          "This page lists what is in place today, in plain words. What isn’t on it, we don’t have yet, and we would rather say so than let you assume it."
        ]
      },
      {
        id: "passwords",
        title: "Passwords & signing in",
        body: [
          {
            list: [
              "Passwords are stored scrambled (hashed with scrypt). Nobody can read them back, us included.",
              "After five wrong passwords, signing in to that account stops for 15 minutes.",
              "The link that confirms an email works for 24 hours, the one that sets a new password for one hour, and an invitation for seven days.",
              "A new password signs you out on every device.",
              "You stay signed in for up to 30 days, through a cookie that scripts on the page can’t read."
            ]
          }
        ]
      },
      {
        id: "access",
        title: "Who can do what",
        body: [
          "Everybody in a workspace is an Owner, an Admin or a Member. Members read the schedule, post field updates and put in their own time. Admins also change jobs, crews, projects, materials and equipment. Only an Owner changes roles, the plan and billing. The program checks this on every change, not only on the screen."
        ]
      },
      {
        id: "separation",
        title: "Every company by itself",
        body: [
          "Each company’s data is kept in a database file of its own. A person sees a workspace only after they were invited to it. Customer Data is never sold or shared with other customers."
        ]
      },
      {
        id: "appsec",
        title: "The program itself",
        body: [
          {
            list: [
              "What comes in is checked before it is stored.",
              "Changes to the program go through automated tests.",
              "Card numbers go to the payment company, never to us."
            ]
          }
        ]
      },
      {
        id: "calendar-links",
        title: "Calendar links",
        body: [
          "A crew’s calendar link works without signing in, because a calendar can’t sign in. Whoever has the link can read that crew’s bookings, so give it only to the crew."
        ]
      },
      {
        id: "missing",
        title: "What we don’t have yet",
        body: [
          "A second step at sign-in, a list of who changed what, a security certificate such as SOC 2, and encryption of the stored files by the program itself. If one of these is a must for you, ask us before you start."
        ]
      },
      {
        id: "disclosure",
        title: "Responsible disclosure",
        body: [
          "If you believe you’ve found a security vulnerability in BuildFlow, we want to hear from you. Write to us through the contact page with the details, and we’ll look into it. We appreciate researchers who report issues responsibly and give us time to fix them before disclosure."
        ]
      }
    ]
  }
};

function WelcomeLegalPage({ doc, onBack, onContactSales }: { doc: LegalDocId; onBack: () => void; onContactSales: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const config = legalDocs[doc];
  const NoteIcon = config.icon;

  // Pointer-reactive auroras / cursor — same tween the welcome home uses.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Reveal-on-scroll tweens (IntersectionObserver adds .in).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = rootRef.current?.querySelector(`#${doc}-${sectionId}`) as HTMLElement | null;
    if (el && typeof el.scrollIntoView === "function") {
      try {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch {
        /* ignore environments without smooth scrolling */
      }
    }
  };

  return (
    <main className="cs-page lgx-page" id={doc} ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      {/* Hero */}
      <section className="cmp-hero lgx-hero" data-reveal>
        <span className="wx-eyebrow">
          <span className="wx-dot" /> {config.eyebrow}
        </span>
        <h1 className="cmp-title">
          <WxTypewriter normal={config.titleNormal} em={config.titleEm} />
        </h1>
        <p className="cmp-sub">{config.summary}</p>
        <p className="lgx-updated">
          <Clock size={14} /> {LEGAL_DRAFT ? "Draft — not yet in effect" : config.updated}
        </p>
      </section>

      {/* Draft guardrail — non-binding notice while LEGAL_DRAFT is true. Deliberately
          NOT [data-reveal]: a legal status notice must never depend on scroll to appear. */}
      {LEGAL_DRAFT && (
        <aside className="lgx-draft" role="note" aria-label="Draft notice — not legally binding">
          <span className="lgx-draft-ic" aria-hidden="true">
            <AlertTriangle size={20} />
          </span>
          <div>
            <strong className="lgx-draft-title">Draft for review — not yet binding</strong>
            <p>
              This document is placeholder template language shared for review. It is{" "}
              <b>not yet in effect and is not a binding agreement</b>, and will apply only once BuildFlow&rsquo;s legal counsel has reviewed
              and published the final version.{" "}
              <a href="#contact-sales" onClick={navigateInApp(onContactSales)}>
                Write to us
              </a>{" "}
              with any questions.
            </p>
          </div>
        </aside>
      )}

      {/* Body: sticky TOC + article */}
      <section className="lgx-body">
        <aside className="lgx-toc" data-reveal>
          <span className="lgx-toc-label">On this page</span>
          <nav>
            {config.sections.map((section) => (
              <a
                key={section.id}
                role="button"
                tabIndex={0}
                onClick={() => scrollToSection(section.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    scrollToSection(section.id);
                  }
                }}
              >
                {section.title}
              </a>
            ))}
          </nav>
          <div className="lgx-switch">
            <span className="lgx-toc-label">BuildFlow legal</span>
            {legalDocOrder.map((id) => {
              const Icon = legalDocs[id].icon;
              return (
                <a key={id} href={legalDocHashes[id]} className={id === doc ? "is-active" : ""}>
                  <Icon size={15} /> {legalDocLabels[id]}
                </a>
              );
            })}
          </div>
        </aside>

        <article className="lgx-doc">
          {config.sections.map((section, index) => (
            <section className="lgx-section" id={`${doc}-${section.id}`} data-reveal key={section.id}>
              <h2>
                <span className="lgx-num">{String(index + 1).padStart(2, "0")}</span>
                {section.title}
              </h2>
              {section.body.map((block, blockIndex) =>
                typeof block === "string" ? (
                  <p key={blockIndex}>{block}</p>
                ) : (
                  <ul key={blockIndex}>
                    {block.list.map((item, itemIndex) => (
                      <li key={itemIndex}>{item}</li>
                    ))}
                  </ul>
                )
              )}
            </section>
          ))}

          <div className="lgx-note" data-reveal>
            <span className="lgx-note-ic">
              <NoteIcon size={20} />
            </span>
            <div>
              <h3>Questions about our {config.eyebrow.toLowerCase()}?</h3>
              <p>
                <a href="#contact-sales" onClick={navigateInApp(onContactSales)}>
                  Write to us
                </a>{" "}
                and we&rsquo;ll answer.
              </p>
            </div>
          </div>
        </article>
      </section>

      {/* Footer */}
      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function WelcomeTemplatesPage({
  onBack,
  onGetStarted,
  onOpenDemo
}: {
  onBack: () => void;
  onGetStarted: () => void;
  onOpenDemo: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="cs-page tpx-page" id="templates" ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      <section className="cmp-hero tpx-hero" data-reveal>
        <span className="wx-eyebrow">
          <span className="wx-dot" /> Templates
        </span>
        <h1 className="cmp-title">
          <WxTypewriter normal="Start from " em="your trade." />
        </h1>
        <p className="cmp-sub">
          Pick your trade when you sign up and the new workspace isn&rsquo;t empty: it has sample projects, jobs, crews, materials and
          equipment the way that trade works. Try things on them, then put your own in.
        </p>
        <div className="tpx-hero-actions">
          <WxMagnetic className="wx-btn wx-btn-ink" onClick={onGetStarted} ariaLabel={MAIN_CTA.label}>
            {MAIN_CTA.label} <ArrowRight size={16} />
          </WxMagnetic>
          <WxMagnetic className="wx-btn wx-btn-line" onClick={onOpenDemo} ariaLabel="Open the demo">
            Open the demo
          </WxMagnetic>
        </div>
      </section>

      <section data-reveal>
        <div className="tpx-grid">
          {businessTypeOptions.map((id) => {
            const trade = tradeProfiles[id];
            return (
              <article className="tpx-card" key={id}>
                <div className="tpx-card-top">
                  <span className="tpx-card-ic">
                    <HardHat size={21} />
                  </span>
                  <span className="tpx-tag">{trade.phases.length} phases</span>
                </div>
                <h3>{trade.label}</h3>
                <p>{trade.description}</p>
                <div className="tpx-card-foot">
                  <span className="tpx-meta">
                    <Users size={13} /> {trade.crewTypes.slice(0, 3).join(", ")}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="tpx-cta" data-reveal>
        <h2>More than one trade?</h2>
        <p>
          Pick the one you do most, or General Contractor. The samples are only a start: your crews and jobs get the names you give them.
        </p>
        <div className="tpx-cta-actions">
          <WxMagnetic className="wx-btn wx-btn-ink" onClick={onGetStarted} ariaLabel={MAIN_CTA.label}>
            {MAIN_CTA.label} <ArrowRight size={16} />
          </WxMagnetic>
        </div>
      </section>

      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function WelcomeIntegrationsPage({
  onBack,
  onGetStarted,
  onOpenDemo,
  onContactSales
}: {
  onBack: () => void;
  onGetStarted: () => void;
  onOpenDemo: () => void;
  onContactSales: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="cs-page cpx-page itx-page" id="integrations" ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      {/* 1 · Integrations — the lede */}
      <section className="cpx-section itx-hero cpx-light" id="itx-hero" tabIndex={-1} aria-labelledby="itx-hero-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="wx-eyebrow">
              <span className="wx-dot" /> Integrations
            </span>
            <h1 className="pov-title" id="itx-hero-title">
              Integrations
            </h1>
            <p className="cpx-body">
              Bring in the schedule file you have, put each crew&rsquo;s bookings in its calendar, and see the weather on the job days it
              reaches. That is the whole list, and all of it is in every plan.
            </p>
            <div className="cpx-hero-actions">
              <WxMagnetic className="wx-btn wx-btn-ink" onClick={onGetStarted} ariaLabel={MAIN_CTA.label}>
                {MAIN_CTA.label} <ArrowRight size={18} />
              </WxMagnetic>
              <WxMagnetic className="wx-btn wx-btn-line" onClick={onContactSales} ariaLabel="Ask about another program">
                Ask about another program
              </WxMagnetic>
            </div>
          </div>
        </div>
      </section>

      {/* 2 · The four connectors crews ask for first */}
      <section
        className="cpx-section itx-connectors cpx-paper-bg"
        id="itx-connectors"
        tabIndex={-1}
        aria-labelledby="itx-connectors-title"
        data-reveal
      >
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="wx-eyebrow-2">The list</span>
            <h2 className="cpx-statement-sm" id="itx-connectors-title">
              What BuildFlow works with.
            </h2>
          </div>
          <div className="itx-grid">
            {INTEGRATIONS.map((item, index) => {
              const Icon = item.icon;
              return (
                <article
                  className="itx-card"
                  key={item.name}
                  data-reveal
                  style={{ "--itx-accent": item.accent, "--i": index % 2 } as CSSProperties}
                >
                  <div className="itx-card-head">
                    <span className="itx-card-ic">
                      <Icon size={24} />
                    </span>
                    <span className="itx-tag">{item.tag}</span>
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.text}</p>
                  <ul className="itx-points">
                    {item.points.map((point) => (
                      <li key={point}>
                        <CheckCircle2 size={15} aria-hidden="true" /> {point}
                      </li>
                    ))}
                  </ul>
                  <div className="itx-card-foot">
                    <span className="itx-sync">
                      <RefreshCcw size={14} aria-hidden="true" /> {item.how}
                    </span>
                    {item.link && (
                      <a className="itx-learn" href={item.link.href}>
                        {item.link.label} <ArrowRight size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 · How a schedule file comes in */}
      <section className="cpx-section pov-featured itx-steps" id="itx-steps" tabIndex={-1} aria-labelledby="itx-steps-title" data-reveal>
        <div className="pov-featured-bg" aria-hidden="true">
          <WxBloomField seed={31} />
        </div>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="pov-tag">How it works</span>
            <h2 className="cpx-statement" id="itx-steps-title">
              A schedule file, in three steps.
            </h2>
          </div>
          <div className="itx-steps-grid">
            {IMPORT_STEPS.map((step, index) => (
              <article className="itx-step" data-reveal style={{ "--i": index } as CSSProperties} key={step.n}>
                <span className="itx-step-n">{step.n}</span>
                <strong>{step.title}</strong>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · Security: only what is there */}
      <section className="cpx-section itx-trust cpx-light" id="itx-trust" tabIndex={-1} aria-labelledby="itx-trust-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="wx-eyebrow-2">Security</span>
            <h2 className="cpx-statement-sm" id="itx-trust-title">
              How your data is looked after.
            </h2>
          </div>
          <div className="itx-trust-grid">
            {SECURITY_POINTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <article className="itx-trust-item" key={item.title} data-reveal style={{ "--i": index % 4 } as CSSProperties}>
                  <span className="itx-trust-ic">
                    <Icon size={18} />
                  </span>
                  <strong>{item.title}</strong>
                  <p>{item.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5 · Closing advert */}
      <section className="cpx-section cpx-cta pov-cta-band" id="itx-cta" aria-labelledby="itx-cta-title" data-reveal>
        <div className="cpx-inner cpx-cta-grid">
          <div className="cpx-cta-copy">
            <h2 id="itx-cta-title">Start from the schedule you have.</h2>
            <p>Look around in the demo first. Your own file goes into your own workspace.</p>
            <div className="cpx-cta-actions">
              <button type="button" className="cpx-cta-btn primary" onClick={onGetStarted}>
                {MAIN_CTA.label}
              </button>
              <button type="button" className="cpx-cta-btn secondary" onClick={onOpenDemo}>
                Open the demo
              </button>
            </div>
          </div>
          <div className="cpx-cta-visual" aria-hidden="true">
            <img className="cpx-cta-logo" src="/buildflow-logo.png" alt="" loading="lazy" />
            <img className="cpx-cta-photo" src={SITE_PHOTOS.charts} alt="" loading="lazy" />
          </div>
        </div>
      </section>

      {/* 6 · FAQ, directly above the footer */}
      <section className="cpx-section cpx-faq" id="itx-faq" aria-labelledby="itx-faq-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-reasons-head">
            <h2 id="itx-faq-title">Frequently asked questions.</h2>
            <a className="cpx-reasons-link" href="#help-center">
              Visit the help center <ChevronRight size={18} aria-hidden="true" />
            </a>
          </div>
          <div className="cpx-faq-list">
            {INTEGRATION_FAQS.map((item, index) => (
              <details className="cpx-faq-item" key={item.q} data-reveal style={{ "--i": index % 3 } as CSSProperties}>
                <summary>
                  {item.q}
                  <ChevronDown className="cpx-faq-chevron" size={20} aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function WelcomeComparePlansPage({
  onBack,
  onGetStarted,
  onOpenDemo,
  onContactSales
}: {
  onBack: () => void;
  onGetStarted: () => void;
  onOpenDemo: () => void;
  onContactSales: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const SEAT_MIN = 1;
  const SEAT_MAX = 50;
  // team-size scaling — each plan card carries its own slider so every tier prices independently
  const [seats, setSeats] = useState<Record<ProductPlanId, number>>({ free: 10, pro: 10, business: 10, enterprise: 10 });
  const setSeatFor = (id: ProductPlanId, value: number) => setSeats((prev) => ({ ...prev, [id]: value }));

  // What came of a trip to the payment page, when somebody comes back from it to this one.
  const [checkoutNotice, setCheckoutNotice] = useState<{ tone: "info" | "success" | "error"; message: string } | null>(null);

  // Surface the ?checkout=success|cancelled marker Stripe appends when it redirects back.
  useEffect(() => {
    const ret = readCheckoutReturn();
    if (!ret) return;
    setCheckoutNotice(
      ret.status === "success"
        ? { tone: "success", message: "Payment received — your subscription is active. A receipt is on its way to your email." }
        : { tone: "info", message: "Checkout cancelled — no charge was made. Pick a plan whenever you’re ready." }
    );
  }, []);

  // Pointer-reactive auroras / cursor — same tween the welcome home uses.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Reveal-on-scroll tweens (IntersectionObserver adds .in).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Seat-scaled price for a plan: per-user rate (respecting the billing period)
  // multiplied by the number of seats picked on the slider.
  const planTotalLabel = (plan: ProductPlan): { big: string; suffix?: string; note: string; save?: string } => {
    const rate = planRate(plan.id, period);
    if (rate === null || plan.priceMonthly === null) return { big: "Custom", note: "Agreed with you" };
    if (rate === 0) return { big: "$0", note: `Up to ${FREE_PLAN_SEATS} people` };
    const n = seats[plan.id];
    return {
      big: formatPlanUsd(rate * n),
      suffix: "/mo",
      note: `${n} ${n === 1 ? "user" : "users"} · ${formatPlanUsd(rate)}/user${period === "yearly" ? " · billed yearly" : ""}`,
      save: period === "yearly" ? `Save ${Math.round(YEARLY_DISCOUNT * 100)}% vs ${formatPlanUsd(plan.priceMonthly * n)}/mo` : undefined
    };
  };

  // The entry price in the hero: the cheapest paid plan, in the period picked.
  const startingDisplay = formatPlanUsd(planRate("pro", period) ?? 0);

  const renderValue = (value: boolean | string) => {
    if (value === true)
      return (
        <span className="cmp-check">
          <Check size={17} strokeWidth={3} />
        </span>
      );
    if (value === false) return <span className="cmp-dash" />;
    return <span className="cmp-val">{value}</span>;
  };

  return (
    <main className="cs-page" id="compare-plans" ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>
      <div className="wx-cursor" aria-hidden="true" />

      {/* Hero */}
      <section className="cmp-hero" data-reveal>
        <span className="wx-eyebrow">
          <span className="wx-dot" /> Plans
        </span>
        <h1 className="cmp-title">
          <WxTypewriter normal="Compare every " em="BuildFlow plan." />
        </h1>
        <p className="cmp-sub">
          Every plan runs the same BuildFlow. Here is what is different between them: how many people, TimeCard, and the price.
        </p>
        <div className="cmp-toggle-wrap">
          <BillingToggle value={period} onChange={setPeriod} />
        </div>
        <p className="cmp-starting">
          Free for up to {FREE_PLAN_SEATS} people. Paid plans start at <strong>{startingDisplay}</strong>/user/mo
          {period === "yearly" ? ", billed yearly" : ""}. Every new workspace starts with {FREE_DAYS} days of everything.
        </p>
        <div className="cmp-hero-cta">
          <span>Want to look around first?</span>
          <WxMagnetic className="wx-btn wx-btn-line cmp-demo-btn" onClick={onOpenDemo} ariaLabel="Open the demo">
            <PlayCircle size={17} /> Open the demo
          </WxMagnetic>
        </div>
        <p className="cmp-seats-hint">Set your team size on any plan below to see its total.</p>
      </section>

      {checkoutNotice && (
        <div
          role="status"
          className="cmp-checkout-notice"
          style={{
            margin: "0 auto clamp(14px, 2.5vh, 26px)",
            maxWidth: 720,
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
            padding: "13px 16px",
            borderRadius: 12,
            border: "1px solid var(--wx-line-soft)",
            background: "var(--wx-card)",
            color: "var(--wx-ink)",
            fontSize: 14,
            lineHeight: 1.55
          }}
        >
          <span aria-hidden="true">{checkoutNotice.tone === "success" ? "✅" : checkoutNotice.tone === "error" ? "⚠️" : "ℹ️"}</span>
          <span>{checkoutNotice.message}</span>
        </div>
      )}

      {/* Plan cards */}
      <section className="cmp-cards" aria-label="Plans">
        {productPlans.map((plan, index) => {
          const Icon = plan.icon;
          const price = planTotalLabel(plan);
          return (
            <div className="cmp-card-reveal" data-reveal style={{ "--i": index } as CSSProperties} key={plan.id}>
              <WxTilt className="cmp-card-tilt" max={4} restRx={0} restRy={0}>
                <article className={`cmp-card tone-${plan.tone}${plan.recommended ? " rec" : ""}`}>
                  <div className="cmp-card-top">
                    <span className="cmp-ic">
                      <Icon size={20} />
                    </span>
                    <span className="cmp-name">{plan.name}</span>
                    {plan.recommended && <span className="cmp-rec-badge">Recommended</span>}
                  </div>
                  <p className="cmp-detail">{plan.detail}</p>
                  <div className="cmp-price">
                    {price.big}
                    {price.suffix && <span className="cmp-price-suffix">{price.suffix}</span>}
                  </div>
                  <p className="cmp-price-note">{price.note}</p>
                  {price.save && <span className="cmp-save">{price.save}</span>}
                  <div className="cmp-card-seats">
                    <div className="cmp-card-seats-head">
                      <span className="cmp-card-seats-label">Team size</span>
                      <span className="cmp-card-seats-val">
                        <strong>{seats[plan.id]}</strong> {seats[plan.id] === 1 ? "person" : "people"}
                      </span>
                    </div>
                    <input
                      className="cmp-seats-range"
                      type="range"
                      min={SEAT_MIN}
                      max={SEAT_MAX}
                      step={1}
                      value={seats[plan.id]}
                      onChange={(event) => setSeatFor(plan.id, Number(event.target.value))}
                      style={{ "--pct": `${((seats[plan.id] - SEAT_MIN) / (SEAT_MAX - SEAT_MIN)) * 100}%` } as CSSProperties}
                      aria-label={`Team size for the ${plan.name} plan`}
                    />
                  </div>
                  <div className="cmp-bestfor">
                    <b>Pick it:</b> {PLAN_PICKS[plan.id].pick.toLowerCase()}
                  </div>
                  <ul className="cmp-card-feats">
                    {plan.features.slice(0, 4).map((feature) => (
                      <li key={feature}>
                        <Check size={14} strokeWidth={3} /> {feature.split(": ")[0]}
                      </li>
                    ))}
                  </ul>
                  <WxMagnetic
                    className={`wx-btn ${plan.recommended ? "wx-btn-ink" : "wx-btn-line"}`}
                    onClick={plan.id === "enterprise" ? onContactSales : onGetStarted}
                    ariaLabel={plan.cta}
                  >
                    {plan.cta}
                  </WxMagnetic>
                </article>
              </WxTilt>
            </div>
          );
        })}
      </section>

      {/* Full comparison table */}
      <section className="cmp-compare" data-reveal>
        <div className="cmp-compare-head">
          <span className="wx-eyebrow-2">Every feature, side by side</span>
          <h2>What is the same, and what isn&rsquo;t.</h2>
          <p>Nearly everything is in every plan. The differences are in the first rows.</p>
        </div>
        <div className="cmp-table-scroll">
          <div className="cmp-table">
            <div className="cmp-th">Compare features</div>
            {productPlans.map((plan) => (
              <div className={`cmp-th${plan.recommended ? " rec" : ""}`} key={plan.id}>
                {plan.name}
                <span className="cmp-th-sub">
                  {planTotalLabel(plan).big}
                  {planTotalLabel(plan).suffix ?? ""}
                </span>
              </div>
            ))}
            {PLAN_COMPARISON.map((group) => (
              <Fragment key={group.group}>
                <div className="cmp-group">{group.group}</div>
                {group.rows.map((row) => (
                  <div className="cmp-row" key={row.label}>
                    <div className="cmp-cell label">{row.label}</div>
                    {row.values.map((value, k) => (
                      <div className={`cmp-cell${productPlans[k].recommended ? " rec" : ""}`} key={k}>
                        {renderValue(value)}
                      </div>
                    ))}
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Which plan / why upgrade */}
      <section className="cmp-why" data-reveal>
        <div className="cmp-why-head">
          <span className="wx-eyebrow-2">Which plan is right?</span>
          <h2>Go by how many you are.</h2>
          <p>
            The program is the same in all of them, so there is nothing to miss out on. You can change plans later, up or down, and your
            schedule stays where it is.
          </p>
        </div>
        <div className="cmp-steps">
          {productPlans.map((plan, index) => {
            const step = PLAN_PICKS[plan.id];
            return (
              <article
                className={`cmp-step${plan.recommended ? " rec" : ""}`}
                data-reveal
                style={{ "--i": index } as CSSProperties}
                key={plan.id}
              >
                <div className="cmp-step-name">
                  <span className={`cmp-dot tone-${plan.tone}`} /> {plan.name}
                </div>
                <div className="cmp-step-pick">{step.pick}</div>
                <p>{step.text}</p>
                <p className="cmp-unlock">
                  <b>{step.unlock}</b>
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function WelcomePlanShowcase({
  plan,
  onBack,
  onGetStarted,
  onOpenDemo,
  onOpenPlans,
  onShowHelp
}: {
  plan: ProductPlan;
  onBack: () => void;
  onGetStarted: () => void;
  onOpenDemo: () => void;
  onOpenPlans: () => void;
  onShowHelp: () => void;
}) {
  const [billing, setBilling] = useState<BillingPeriod>("monthly");
  const pricing = planPricing(plan, billing);
  // "Team size" — what the plan costs as people are added. Enabled per plan on
  // request; add an id to SEAT_PICKER_PLANS to switch it on for another tier.
  const PLAN_SEAT_MIN = 1;
  const PLAN_SEAT_MAX = 50;
  const [seats, setSeats] = useState(5);
  const seatRate = planRate(plan.id, billing);
  const proRate = planRate("pro", billing) ?? 0;
  const seatReadout = (() => {
    if (plan.priceMonthly === 0) {
      return seats <= FREE_PLAN_SEATS
        ? {
            cost: "$0",
            unit: "/ month",
            note: `Free is for up to ${FREE_PLAN_SEATS} people.`
          }
        : {
            cost: "$0",
            unit: "/ month",
            note: `Free is for up to ${FREE_PLAN_SEATS} people. A team of ${seats} needs Pro: ${formatPlanUsd(proRate * seats)} a month at ${formatPlanUsd(proRate)} per user${billing === "yearly" ? ", billed yearly" : ""}.`
          };
    }
    if (seatRate === null) {
      // Enterprise has no list rate to multiply, so the slider sizes the conversation.
      return {
        cost: "Custom",
        unit: "",
        note: `The price for a team of ${seats} is agreed with you.`
      };
    }
    return {
      cost: formatPlanUsd(seatRate * seats),
      unit: "/ month",
      note: `${seats} ${seats === 1 ? "user" : "users"} \u00b7 ${formatPlanUsd(seatRate)} per user${billing === "yearly" ? " \u00b7 billed yearly" : ""}.`
    };
  })();
  const titleWords = plan.heroTitle.trim().split(" ");
  const lastWord = titleWords.pop() ?? "";
  const leadWords = titleWords.join(" ");
  const showUnit = plan.price.startsWith("$");
  // Free shows the toggle as well — both periods read $0, and the unit line says which.
  const showBillingToggle = plan.priceMonthly !== null;
  return (
    <>
      <main className="wx-plan-page">
        <div className="wx-plan-inner">
          <div className="wx-plan-hero">
            <span className="wx-eyebrow-2">Pricing · {plan.name} plan</span>
            <h1 className="wx-plan-title">
              {leadWords} <em>{lastWord}</em>
            </h1>
            <p className="wx-plan-sub">{plan.heroCopy}</p>
          </div>

          <article className="wx-plan-card">
            <span className="wx-plan-badge">{plan.badge}</span>
            <div className="wx-plan-head">
              <div className="wx-plan-headline">
                <h2 className="wx-plan-name">{plan.name}</h2>
                {showBillingToggle && (
                  <BillingToggle value={billing} onChange={setBilling} className="wx-plan-billing" showSave={plan.priceMonthly !== 0} />
                )}
                <div className="wx-plan-price">
                  <strong>
                    <AnimatedPlanPrice plan={plan} period={billing} />
                  </strong>
                  {showUnit && <span>{billing === "yearly" ? "/ user / mo · billed yearly" : "/ user / month"}</span>}
                </div>
                {pricing.save && <em className="wx-plan-save">{pricing.save}</em>}
              </div>
              <div className="wx-plan-actions">
                <button type="button" className="wx-btn wx-btn-ink" onClick={onGetStarted}>
                  {plan.cta} <ArrowRight size={17} />
                </button>
                <button type="button" className="wx-btn wx-btn-line" onClick={onOpenDemo}>
                  <PlayCircle size={17} /> Open the demo
                </button>
              </div>
            </div>
            <p className="wx-plan-desc">{plan.blurb}</p>
            <div className="wx-plan-seats">
              <div className="wx-plan-seats-head">
                <span className="wx-plan-seats-label">Team size</span>
                <span className="wx-plan-seats-val">
                  <strong>{seats}</strong> {seats === 1 ? "person" : "people"}
                </span>
              </div>
              <input
                className="wx-plan-seats-range"
                type="range"
                min={PLAN_SEAT_MIN}
                max={PLAN_SEAT_MAX}
                step={1}
                value={seats}
                onChange={(event) => setSeats(Number(event.target.value))}
                style={{ "--pct": `${((seats - PLAN_SEAT_MIN) / (PLAN_SEAT_MAX - PLAN_SEAT_MIN)) * 100}%` } as CSSProperties}
                aria-label={`Team size for the ${plan.name} plan`}
              />
              <div className="wx-plan-seats-out">
                <strong>{seatReadout.cost}</strong>
                {seatReadout.unit && <span>{seatReadout.unit}</span>}
              </div>
              <p className="wx-plan-seats-note">{seatReadout.note}</p>
            </div>
            <div className="wx-plan-rule" />
            <h3 className="wx-plan-includes-title">Plan includes</h3>
            <ul className="wx-plan-list">
              {plan.features.map((feature, index) => {
                const [label, ...rest] = feature.split(": ");
                const detail = rest.join(": ");
                return (
                  <li key={index}>
                    <CheckCircle2 size={18} />
                    <span>
                      <strong>{label}</strong>
                      {detail && <em>{detail}</em>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="wx-plan-compare" onClick={onOpenPlans}>
              Compare all plans <ArrowRight size={15} />
            </button>
          </article>
        </div>

        {/* Closing advert — the product pages' band, full width above the footer */}
        <section className="wx-plan-band" id="wx-plan-band" aria-labelledby="wx-plan-band-title">
          <div className="wx-plan-band-grid">
            <div className="wx-plan-band-copy">
              <h2 id="wx-plan-band-title">{plan.finalCta}</h2>
              <p>{plan.upgradeCopy}</p>
              <div className="wx-plan-band-actions">
                <button type="button" className="wx-plan-band-btn primary" onClick={onGetStarted}>
                  {plan.cta}
                </button>
                <button type="button" className="wx-plan-band-btn secondary" onClick={onOpenPlans}>
                  Compare all plans
                </button>
              </div>
            </div>
            <div className="wx-plan-band-visual" aria-hidden="true">
              <img className="wx-plan-band-logo" src="/buildflow-logo.png" alt="" loading="lazy" />
              <img className="wx-plan-band-photo" src={PLAN_PHOTOS[plan.id]} alt="" loading="lazy" />
            </div>
          </div>
        </section>

        {/* FAQ — directly above the footer, the overview page's accordion */}
        <section className="wx-plan-faq" id="wx-plan-faq" aria-labelledby="wx-plan-faq-title">
          <div className="wx-plan-faq-inner">
            <div className="wx-plan-faq-head">
              <h2 id="wx-plan-faq-title">Frequently asked questions.</h2>
              <button type="button" className="wx-plan-faq-link" onClick={onShowHelp}>
                Visit the help center <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="wx-plan-faq-list">
              {PLAN_FAQS[plan.id].map((item) => (
                <details className="wx-plan-faq-item" key={item.q}>
                  <summary>
                    {item.q}
                    <ChevronDown className="wx-plan-faq-chevron" size={20} aria-hidden="true" />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </>
  );
}

/**
 * The releases the "What's new" window in the program tells about, newest first (it shows the first).
 * shared/src/release.ts holds the same version number, and `introduces` gives those pages their "New"
 * mark. The public Updates page doesn't read this: it lists updates/updates.ts (landing/publicUpdates.ts).
 */
type UpdateEntryData = {
  version?: string;
  dateTime: string;
  dateLabel: string;
  title: string;
  description: string;
  /** The entry of the Updates page that says more: `update-<id in updates.ts>`. */
  anchor: string;
  /** In-app page the update lives on and a data-tutorial-id to pulse there ("Show me where it is"). */
  page?: Page;
  spotlight?: string;
  /** Pages this release introduced — they wear a "New" pill in the navigation for a month. */
  introduces?: Page[];
};

const UPDATE_ENTRIES: UpdateEntryData[] = [
  {
    version: "3.9",
    dateTime: "2026-09-08",
    anchor: "update-month-and-kanban",
    page: "month",
    spotlight: "month-page-title",
    introduces: ["month", "kanban"],
    dateLabel: "September 8, 2026",
    title: "Month and Kanban: the Schedule's views, each on its own page",
    description:
      "Two new pages under Schedule. Month is the calendar, with every job on its start day alongside milestones and holidays; Kanban sorts every job by status into five lanes. Drag a chip to another day to move a job, or a card into another lane to change its status."
  },
  {
    version: "3.8",
    dateTime: "2026-09-06",
    anchor: "update-gantt-chart",
    page: "gantt",
    spotlight: "gantt-page-title",
    introduces: ["gantt"],
    dateLabel: "September 6, 2026",
    title: "Gantt Chart: the whole schedule on one wall",
    description:
      "A new Gantt Chart page under Schedule lays every job out as a bar on a shared timeline, grouped by project and coloured by status. Drag a bar to move a job, drag an edge to change its dates, and the plan updates in place."
  }
];

const UPDATES_FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What is on this page?",
    a: "Everything that was added to BuildFlow, with the day it was built. The same list is inside the program, on its Updates page."
  },
  {
    q: "Do we have to do anything to get an update?",
    a: "No. BuildFlow runs in the browser, so there is nothing to install. A page you have open tells you when a newer version is out, and you pick when to reload."
  },
  {
    q: "Will an update change our plan?",
    a: "No. An update adds to the program. Your jobs, crews and dates stay as you left them."
  },
  {
    q: "Where do we report a problem or ask for something?",
    a: "Inside BuildFlow, with the Give feedback tab at the right edge of the screen. Your note goes to the people who build it."
  }
];

function WelcomeUpdatesPage({ initialAnchor, onBack }: { initialAnchor?: string | null; onBack: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Deep-link: when arriving from a specific "Read update" card, scroll that
  // entry into view and flash it. Guarded so a plain "View all"/#updates lands at the top.
  useEffect(() => {
    if (!initialAnchor) return;
    const el = document.getElementById(initialAnchor);
    if (!el) return;
    el.classList.add("in", "is-target");
    // The updates page keeps re-laying-out for up to ~1s after mount (a dev-only
    // StrictMode remount plus reveal/section settling shifts content above the
    // target by hundreds of px), which strands any single scroll. Re-pin the target
    // to the top with an instant jump every frame (smooth gets cancelled by the same
    // churn) until its layout position holds steady for a few frames, then stop.
    let cancelled = false;
    let lastTop: number | null = null;
    let stableFrames = 0;
    const deadline = performance.now() + 1500;
    const tick = () => {
      if (cancelled) return;
      const node = document.getElementById(initialAnchor);
      if (node) {
        node.scrollIntoView({ behavior: "auto", block: "start" });
        const top = node.offsetTop;
        stableFrames = top === lastTop ? stableFrames + 1 : 0;
        lastTop = top;
        if (stableFrames >= 3) return; // position held steady — settled
      }
      if (performance.now() < deadline) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const flash = window.setTimeout(() => el.classList.remove("is-target"), 2800);
    return () => {
      cancelled = true;
      window.clearTimeout(flash);
    };
  }, [initialAnchor]);

  const newest = PUBLIC_UPDATES[0];
  // Every update is a card; the newest one is also previewed in the band above,
  // and "See what changed" opens that card's detail rather than repeating it.
  const jumpToEntry = (anchor: string) => {
    const el = document.getElementById(anchor);
    if (!el) return;
    const detail = el.querySelector("details");
    if (detail) detail.open = true;
    el.classList.add("is-target");
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => el.classList.remove("is-target"), 2800);
  };

  return (
    <main className="cs-page cpx-page upd-page" id="updates" ref={rootRef}>
      <div className="wx-bg" aria-hidden="true">
        <div className="wx-aurora wx-aurora-1" />
        <div className="wx-aurora wx-aurora-2" />
        <div className="wx-aurora wx-aurora-3" />
      </div>

      {/* 1 · Updates — the lede */}
      <section className="cpx-section upd-hero cpx-light" id="upd-hero" tabIndex={-1} aria-labelledby="upd-hero-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-inner-narrow">
            <span className="wx-eyebrow">
              <span className="wx-dot" /> BuildFlow Updates
            </span>
            <h1 className="pov-title" id="upd-hero-title">
              Updates
            </h1>
            <p className="cpx-body">Everything that was added to BuildFlow, with the day it was built. The newest is on top.</p>
          </div>
        </div>
      </section>

      {/* 2 · The newest one */}
      {newest ? (
        <section
          className="cpx-section pov-featured upd-featured"
          id="upd-featured"
          tabIndex={-1}
          aria-labelledby="upd-featured-title"
          data-reveal
        >
          <div className="pov-featured-bg" aria-hidden="true">
            <WxBloomField seed={31} />
          </div>
          <div className="cpx-inner">
            <div className="cpx-inner-narrow">
              <span className="pov-tag">Latest</span>
              <h2 className="cpx-statement" id="upd-featured-title">
                {newest.title}
              </h2>
              <p className="cpx-body upd-featured-desc">{newest.summary}</p>
              <div className="cpx-hero-actions">
                <WxMagnetic className="wx-btn wx-btn-ink" onClick={() => jumpToEntry(newest.anchor)} ariaLabel="See what changed">
                  See what changed <ArrowRight size={18} />
                </WxMagnetic>
              </div>
              <p className="upd-featured-meta">
                <time dateTime={newest.dateTime}>{newest.dateLabel}</time>
                <span className="pov-release-product">{newest.area}</span>
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* 3 · Every update, newest first */}
      <section className="cpx-section pov-latest cpx-light" id="upd-latest" tabIndex={-1} aria-labelledby="upd-latest-title" data-reveal>
        <div className="cpx-inner">
          <div className="pov-head">
            <h2 id="upd-latest-title">Every update.</h2>
          </div>
          <div className="pov-latest-grid">
            {PUBLIC_UPDATES.map((update, index) => (
              <article
                className="pov-release upd-release"
                id={update.anchor}
                key={update.anchor}
                data-reveal
                style={{ "--i": index % 3 } as CSSProperties}
              >
                <h3>{update.title}</h3>
                <p className="pov-release-desc">{update.summary}</p>
                <p className="pov-release-meta">
                  <time dateTime={update.dateTime}>{update.dateLabel}</time>
                  <span className="pov-release-product">{update.area}</span>
                </p>
                {update.points.length > 0 ? (
                  <details className="upd-detail">
                    <summary>
                      What changed
                      <ChevronDown className="upd-detail-chevron" size={18} aria-hidden="true" />
                    </summary>
                    <div className="upd-detail-body">
                      <div className="upd-entry-section">
                        <ul>
                          {update.points.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </details>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 · Closing advert */}
      <section className="cpx-section cpx-cta pov-cta-band" id="upd-cta" aria-labelledby="upd-cta-title" data-reveal>
        <div className="cpx-inner cpx-cta-grid">
          <div className="cpx-cta-copy">
            <h2 id="upd-cta-title">All of it on one schedule.</h2>
            <p>Every update above is in the program today, for everyone. Nothing to install and nothing to move over.</p>
            <div className="cpx-cta-actions">
              <button
                type="button"
                className="cpx-cta-btn primary"
                onClick={() => {
                  if (typeof window !== "undefined") window.location.hash = "#overview";
                }}
              >
                Explore the products
              </button>
              <button
                type="button"
                className="cpx-cta-btn secondary"
                onClick={() => {
                  if (typeof window !== "undefined") window.location.hash = "#plans-overview";
                }}
              >
                See the plans
              </button>
            </div>
          </div>
          <div className="cpx-cta-visual" aria-hidden="true">
            <img className="cpx-cta-logo" src="/buildflow-logo.png" alt="" loading="lazy" />
            <img className="cpx-cta-photo" src={SITE_PHOTOS.charts} alt="" loading="lazy" />
          </div>
        </div>
      </section>

      {/* 6 · FAQ, directly above the footer */}
      <section className="cpx-section cpx-faq" id="upd-faq" aria-labelledby="upd-faq-title" data-reveal>
        <div className="cpx-inner">
          <div className="cpx-reasons-head">
            <h2 id="upd-faq-title">Frequently asked questions.</h2>
            <a className="cpx-reasons-link" href="#help-center">
              Visit the help center <ChevronRight size={18} aria-hidden="true" />
            </a>
          </div>
          <div className="cpx-faq-list">
            {UPDATES_FAQS.map((item, index) => (
              <details className="cpx-faq-item" key={item.q} data-reveal style={{ "--i": index % 3 } as CSSProperties}>
                <summary>
                  {item.q}
                  <ChevronDown className="cpx-faq-chevron" size={20} aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

function WelcomeAboutPage({
  onBack,
  onOpenSchedule,
  onGetStarted
}: {
  onBack: () => void;
  onOpenSchedule: () => void;
  onGetStarted: () => void;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="about-buildflow-page" id="about" ref={rootRef}>
      <section className="about-hero" aria-labelledby="about-hero-title" data-reveal>
        <div className="about-hero-copy">
          <span className="about-eyebrow">About BuildFlow</span>
          <h1 id="about-hero-title">A schedule the whole crew can work to.</h1>
          <p className="about-hero-sub">
            BuildFlow is a scheduling program for contractors. It keeps crews, jobs, materials, equipment and the news from the site on one
            plan, so everybody looks at the same week.
          </p>
          <button type="button" className="about-explore" onClick={onOpenSchedule}>
            Open the demo <ArrowRight size={16} />
          </button>
        </div>
        <div className="about-hero-media" aria-hidden="true">
          <span className="about-media-glow" />
          <span className="about-media-arc" />
          <span className="about-media-logo">
            <BuildFlowLogoMark />
            BuildFlow
          </span>
        </div>
      </section>

      <section className="about-mission" aria-labelledby="about-mission-title" data-reveal>
        <span className="about-eyebrow">What it is for</span>
        <p id="about-mission-title" className="about-mission-statement">
          The right crew, on the right job, with the right materials. And when that isn&rsquo;t so, you hear it the day before.
        </p>
      </section>

      <section className="about-values" aria-labelledby="about-values-title" data-reveal>
        <div className="about-section-head">
          <span className="about-eyebrow">What we believe</span>
          <h2 id="about-values-title">Four things we hold on to.</h2>
        </div>
        <div className="about-values-grid">
          {ABOUT_VALUES.map((value, index) => {
            const ValueIcon = value.icon;
            return (
              <article className="about-value" key={value.title} data-reveal style={{ "--i": index % 2 } as CSSProperties}>
                <span className="about-value-ic">
                  <ValueIcon size={20} />
                </span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="about-cta" aria-labelledby="about-cta-title" data-reveal>
        <span className="about-eyebrow">Get started</span>
        <h2 id="about-cta-title">Look around in the demo.</h2>
        <div className="about-cta-actions">
          <button type="button" className="welcome-blue-button" onClick={onGetStarted}>
            {MAIN_CTA.label} <ArrowRight size={17} />
          </button>
          <button type="button" className="welcome-soft-button" onClick={onOpenSchedule}>
            Open the demo
          </button>
        </div>
      </section>

      <SiteFooter logo={<BuildFlowLogoMark />} onBack={onBack} />
    </main>
  );
}

// HubSpot-style left rail: one icon per hub; hovering (or focusing) a hub opens a
// flyout listing its pages. The brand/search/account now live in the top bar.
// `collapsed` hides the rail (an arrow at its foot; a Show arrow at the screen's
// edge brings it back) and `onToggleCollapsed` flips it; the choice is kept on the device.
/**
 * Bookmarks — every starred page in one place, grouped by the category it lives
 * in, plus the full catalogue so a page can be starred without hunting through
 * the rail. Same star store as the flyout and the top-bar menu.
 */
function BookmarksPage({
  bookmarks,
  onToggleBookmark,
  setPage,
  links = [],
  onToggleLink,
  selectedProductIds,
  selectedPlanId,
  onRequestAddOn
}: {
  bookmarks: Page[];
  onToggleBookmark: (target: Page) => void;
  setPage: (target: Page) => void;
  /** Bookmarked schedule views, kept as their links. */
  links?: ScheduleLink[];
  onToggleLink?: (link: ScheduleLink) => void;
  selectedProductIds: OnboardingProductId[];
  selectedPlanId: ProductPlanId | "";
  onRequestAddOn: (productId: OnboardingProductId) => void;
}) {
  const lockedAddOnForPage = (target: Page): OnboardingProductId | null => {
    const productId = ADD_ON_PAGE_LOCKS[target];
    return productId && !isAddOnUnlocked(productId, selectedProductIds, selectedPlanId) ? productId : null;
  };
  const open = (target: Page) => {
    const locked = lockedAddOnForPage(target);
    if (locked) onRequestAddOn(locked);
    else setPage(target);
  };
  // starred pages, grouped by their category and kept in rail order
  const grouped = navHubs
    .map((hub) => ({ hub, pages: hub.pages.filter((hubPage) => bookmarks.includes(hubPage) && hubPage !== "bookmarks") }))
    .filter((entry) => entry.pages.length > 0);
  const total = grouped.reduce((count, entry) => count + entry.pages.length, 0);

  const tile = (target: Page, starred: boolean) => {
    const item = navItemByPage[target];
    if (!item) return null;
    const ItemIcon = item.icon;
    const locked = lockedAddOnForPage(target);
    return (
      <div className={`bm-tile${starred ? " is-starred" : ""}`} key={target}>
        <button type="button" className="bm-tile-open" onClick={() => open(target)} title={`Open ${item.label}`}>
          <span className="bm-tile-icon">
            <ItemIcon size={17} />
          </span>
          <span className="bm-tile-label">{item.label}</span>
          {locked && <CircleArrowUp size={15} className="bm-tile-lock" aria-hidden="true" />}
        </button>
        <button
          type="button"
          className={`bm-tile-star${starred ? " is-on" : ""}`}
          aria-pressed={starred}
          aria-label={starred ? `Remove ${item.label} from bookmarks` : `Bookmark ${item.label}`}
          title={starred ? "Remove bookmark" : "Bookmark for quick access"}
          onClick={() => onToggleBookmark(target)}
        >
          <Star size={15} />
        </button>
      </div>
    );
  };

  const everyGroup = navHubs
    .map((hub) => ({ hub, pages: hub.pages.filter((hubPage) => hubPage !== "bookmarks") }))
    .filter((group) => group.pages.length > 0);

  return (
    <div className="page-stack bookmarks-page hs-index">
      <div className="hs-index-main">
        <section className="hs-index-card" aria-labelledby="bookmarks-title">
          <div className="hs-index-head">
            <h1 className="hs-index-title" id="bookmarks-title" data-tutorial-id="bookmarks-page-title">
              <TextReveal text="Bookmarks" nested />
              <PageReleaseTag page="bookmarks" />
            </h1>
            <p className="bm-count">
              {total} {total === 1 ? "page" : "pages"} starred
              {links.length > 0 ? ` · ${links.length} ${links.length === 1 ? "view" : "views"}` : ""}
            </p>
          </div>

          {total > 0 ? (
            <div className="bm-groups">
              {grouped.map(({ hub, pages }) => {
                const HubIcon = hub.icon;
                return (
                  <section className="bm-group" data-hub={hub.id} key={hub.id}>
                    <h2>
                      <HubIcon size={15} />
                      {hub.label}
                    </h2>
                    <div className="bm-tiles">{pages.map((hubPage) => tile(hubPage, true))}</div>
                  </section>
                );
              })}
            </div>
          ) : links.length > 0 ? null : (
            <div className="bm-empty">
              <Star size={22} />
              <strong>No bookmarks yet</strong>
              <span>
                Star any page below, or hover a category in the sidebar and use the star there. Bookmarks show up in the star menu at the
                top of every screen.
              </span>
            </div>
          )}
          {/* APPROVED bug fix: openScheduleLink only rewrote window.location.hash,
              and the shell's one hashchange listener is scoped to the marketing
              routes, so opening a bookmarked schedule view changed the URL and
              nothing else. The link already carries its own target page, so the
              hash keeps the view shareable and setPage actually performs the
              navigation. */}
          <ScheduleLinkTiles
            links={links}
            onOpen={(link) => {
              openScheduleLink(link);
              setPage(link.page);
            }}
            onRemove={(link) => onToggleLink?.(link)}
          />
        </section>

        <section className="hs-index-card" aria-labelledby="bookmarks-all-title">
          <div className="hs-index-head">
            <h1 className="hs-index-title" id="bookmarks-all-title">
              <TextReveal text="All pages" nested />
            </h1>
            <p className="bm-count">Star a page to pin it to quick access</p>
          </div>
          <div className="bm-groups">
            {everyGroup.map(({ hub, pages }) => {
              const HubIcon = hub.icon;
              return (
                <section className="bm-group" data-hub={hub.id} key={hub.id}>
                  <h2>
                    <HubIcon size={15} />
                    {hub.label}
                  </h2>
                  <div className="bm-tiles">{pages.map((hubPage) => tile(hubPage, bookmarks.includes(hubPage)))}</div>
                </section>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

/** What an icon in the new look's bar is called, in a light pill beside it while it is pointed at. Its button says the same. */
function RailName({
  children,
  ...events
}: { children: ReactNode } & Pick<HTMLAttributes<HTMLSpanElement>, "onMouseEnter" | "onMouseLeave">) {
  return (
    <span className="rc-rail-name" aria-hidden="true" {...events}>
      {children}
    </span>
  );
}

function Sidebar({
  collapsed = false,
  onToggleCollapsed,
  page,
  selectedProductIds,
  selectedPlanId,
  setPage,
  onOpenSettings,
  onRequestAddOn,
  bookmarks,
  onToggleBookmark,
  scheduleViews,
  onSearch,
  counts,
  tagFor = (target) => pageReleaseTag(target)
}: {
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  page: Page;
  selectedProductIds: OnboardingProductId[];
  selectedPlanId: ProductPlanId | "";
  setPage: (page: Page) => void;
  onOpenSettings: () => void;
  /** A program that isn't part of the workspace was chosen — prompt where to get it. */
  onRequestAddOn: (productId: OnboardingProductId) => void;
  /** Starred pages, and the toggle behind each flyout star. */
  bookmarks: Page[];
  onToggleBookmark: (target: Page) => void;
  /** The Schedule flyout's extra rows: the person's saved views. */
  scheduleViews?: ReactNode;
  /** The new look only: its rail has the logo at the head and Search among the hubs. */
  onSearch?: () => void;
  /** The new look: how many each page holds, beside its name. */
  counts?: Partial<Record<Page, number>>;
  tagFor?: (page: Page) => PageReleaseTag | null;
}) {
  const highlightedPages = new Set(selectedProductIds.flatMap(programPages));
  // The add-on a page belongs to when that add-on isn't in the workspace yet.
  const lockedAddOnForPage = (hubPage: Page): OnboardingProductId | null => {
    const productId = ADD_ON_PAGE_LOCKS[hubPage];
    return productId && !isAddOnUnlocked(productId, selectedProductIds, selectedPlanId) ? productId : null;
  };
  const [openHubId, setOpenHubId] = useState<string | null>(null);
  const [flyoutTop, setFlyoutTop] = useState(8);
  const closeTimer = useRef<number | null>(null);
  /* The new look: pointing at a category shows its name in a light pill beside the icon, and nothing else; pointing at that name
     (or the right arrow key) opens its menu. In today's look pointing at the category opens the menu. */
  const look = onSearch !== undefined;
  const nameTimer = useRef<number | null>(null);
  const flyoutRef = useRef<HTMLDivElement>(null);
  const activeHubId = navHubs.find((hub) => hub.pages.includes(page))?.id ?? null;

  const cancelClose = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const openHub = (hubId: string, anchor: HTMLElement) => {
    cancelClose();
    setFlyoutTop(anchor.offsetTop);
    setOpenHubId(hubId);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpenHubId(null), 140);
  };
  useEffect(() => cancelClose, []);
  const offName = () => {
    if (nameTimer.current) window.clearTimeout(nameTimer.current);
    nameTimer.current = null;
  };
  useEffect(() => offName, []);
  /** Rested on the name: only then its menu, so that a mouse on its way into the page passes over it. */
  const onName = (hubId: string, slot: HTMLElement) => {
    offName();
    nameTimer.current = window.setTimeout(() => openHub(hubId, slot), 120);
  };
  /** Another category's menu goes as soon as this one is pointed at or reached with Tab; its own stays. */
  const reachHub = (hubId: string) => {
    cancelClose();
    if (openHubId !== hubId) setOpenHubId(null);
  };
  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape" || event.key === "ArrowLeft") {
      document.querySelector<HTMLElement>(`.hs-rail-slot[data-hub="${openHubId}"] .hs-rail-btn`)?.focus();
      setOpenHubId(null);
    } else if (event.key === "ArrowDown") items[(at + 1) % items.length]?.focus();
    else if (event.key === "ArrowUp") items[at <= 0 ? items.length - 1 : at - 1]?.focus();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  const flyoutHub = navHubs.find((hub) => hub.id === openHubId);

  return (
    <>
      {collapsed && (
        <button
          type="button"
          className="hs-rail-show"
          aria-label="Show the sidebar"
          title="Show the sidebar"
          data-sky={onSearch && SECTIONS[page]?.sky}
          onClick={onToggleCollapsed}
        >
          <ChevronRight size={18} />
          {onSearch && <span className="rc-pill-dot" />}
        </button>
      )}
      <aside className={`sidebar hs-rail${collapsed ? " is-hidden" : ""}`} aria-label="Primary navigation" onMouseLeave={scheduleClose}>
        {/* the collapse control sits at the rail's HEAD, under the logo — and the Show arrow that
          brings the rail back stands in exactly this spot (skin §45) */}
        <div className="hs-rail-top">
          {onSearch && (
            <button type="button" className="rc-rail-logo" aria-label="BuildFlow home" onClick={() => setPage("dashboard")}>
              <img src="/buildflow-logo.png" alt="" width={44} height={44} />
            </button>
          )}
          <button
            type="button"
            className="hs-rail-btn hs-rail-hide"
            aria-label="Hide the sidebar"
            title={look ? undefined : "Hide the sidebar"}
            onClick={() => {
              setOpenHubId(null);
              onToggleCollapsed?.();
            }}
          >
            <ChevronLeft size={20} />
            {look && <RailName>Hide the sidebar</RailName>}
          </button>
        </div>
        <nav className="hs-rail-list" aria-label="Hubs">
          {onSearch && (
            <div className="hs-rail-slot rc-rail-search" onMouseEnter={() => setOpenHubId(null)}>
              <button type="button" className="hs-rail-btn" aria-label="Search" aria-keyshortcuts="Meta+K" onClick={onSearch}>
                <Search size={20} />
                <RailName>
                  Search <kbd>⌘K</kbd>
                </RailName>
              </button>
            </div>
          )}
          {navHubs.map((hub) => {
            const Icon = hub.icon;
            const isActive = hub.id === activeHubId;
            const isOpen = hub.id === openHubId;
            const isRecommended = !isActive && hub.pages.some((hubPage) => highlightedPages.has(hubPage));
            const isSingle = hub.pages.length === 1;
            const hubTag = hub.pages.map((hubPage) => tagFor(hubPage)).find((tag): tag is PageReleaseTag => tag !== null) ?? null;
            return (
              <div
                key={hub.id}
                className="hs-rail-slot"
                data-hub={hub.id}
                onMouseEnter={(event) => (look ? reachHub(hub.id) : openHub(hub.id, event.currentTarget))}
              >
                <button
                  type="button"
                  className={["hs-rail-btn", isActive ? "active" : "", isOpen ? "open" : "", isRecommended ? "recommended" : ""]
                    .filter(Boolean)
                    .join(" ")}
                  data-name={hub.label}
                  aria-label={hubTag ? `${hub.label} (${hubTag})` : hub.label}
                  title={look ? undefined : hubTag ? `${hub.label} · ${hubTag}` : hub.label}
                  aria-haspopup={isSingle ? undefined : "menu"}
                  aria-expanded={isSingle ? undefined : isOpen}
                  data-tutorial-id={isSingle ? `nav-${hub.pages[0]}` : undefined}
                  onFocus={(event) => (look ? reachHub(hub.id) : openHub(hub.id, event.currentTarget.parentElement as HTMLElement))}
                  onKeyDown={(event) => {
                    if (!look || event.key !== "ArrowRight") return;
                    event.preventDefault();
                    const slot = event.currentTarget.parentElement as HTMLElement;
                    flushSync(() => openHub(hub.id, slot)); // drawn before the focus goes into it
                    flyoutRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
                  }}
                  onClick={() => {
                    offName();
                    setOpenHubId(null);
                    // land on the hub's first page that's in the workspace; when the
                    // whole hub is an add-on, prompt for it instead
                    const target = hub.pages.find((hubPage) => !lockedAddOnForPage(hubPage)) ?? hub.pages[0];
                    const lockedAddOn = lockedAddOnForPage(target);
                    if (lockedAddOn) onRequestAddOn(lockedAddOn);
                    else setPage(target);
                  }}
                >
                  <Icon size={20} />
                  {hubTag && <span className={`hs-rail-tag ${hubTag.toLowerCase()}`} aria-hidden="true" />}
                  {look && (
                    <RailName
                      onMouseEnter={(event) => onName(hub.id, event.currentTarget.closest<HTMLElement>(".hs-rail-slot")!)}
                      onMouseLeave={offName}
                    >
                      {hub.label}
                    </RailName>
                  )}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="hs-rail-bottom">
          <button
            type="button"
            className={`hs-rail-btn${page === "settings" ? " active" : ""}`}
            aria-label="Settings"
            title={look ? undefined : "Settings"}
            onClick={onOpenSettings}
          >
            <Settings size={20} />
            {look && <RailName>Settings</RailName>}
          </button>
        </div>
        {flyoutHub && (
          <div
            className="hs-flyout"
            role="menu"
            aria-label={`${flyoutHub.label} menu`}
            style={{ "--hs-flyout-top": `${flyoutTop}px` } as CSSProperties}
            ref={flyoutRef}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            onKeyDown={look ? onMenuKey : undefined}
            onBlur={(event) => {
              if (look && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpenHubId(null);
            }}
          >
            <div className="hs-flyout-head">{flyoutHub.label}</div>
            {flyoutHub.pages.map((hubPage) => {
              const item = navItemByPage[hubPage];
              const ItemIcon = item.icon;
              const lockedAddOn = lockedAddOnForPage(hubPage);
              const addOnTip = lockedAddOn ? addOnTipCopy(lockedAddOn) : null;
              const releaseTag = tagFor(hubPage);
              const bookmarked = bookmarks.includes(hubPage);
              // the Bookmarks page is where bookmarks live; starring it would be circular
              const starrable = hubPage !== "bookmarks";
              return (
                <div key={hubPage} className="hs-flyout-row">
                  <button
                    type="button"
                    role="menuitem"
                    className={[
                      "hs-flyout-item",
                      page === hubPage ? "active" : "",
                      highlightedPages.has(hubPage) ? "recommended" : "",
                      lockedAddOn ? "locked" : ""
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    data-tutorial-id={`nav-${hubPage}`}
                    aria-describedby={lockedAddOn ? `hs-addon-tip-${hubPage}` : undefined}
                    onClick={() => {
                      setOpenHubId(null);
                      if (lockedAddOn) onRequestAddOn(lockedAddOn);
                      else setPage(hubPage);
                    }}
                  >
                    <ItemIcon size={16} />
                    <span className="hs-flyout-label">{item.label}</span>
                    {counts?.[hubPage] !== undefined && <span className="rc-count">{counts[hubPage]}</span>}
                    {releaseTag && <span className={`hs-flyout-tag ${releaseTag.toLowerCase()}`}>{releaseTag}</span>}
                    {/* HubSpot-style: an up-arrow marks a program that takes an add-on to unlock */}
                    {lockedAddOn && <CircleArrowUp size={16} className="hs-flyout-upgrade" aria-hidden="true" />}
                    {addOnTip && (
                      <span className="hs-flyout-tip" role="tooltip" id={`hs-addon-tip-${hubPage}`}>
                        <strong>{addOnTip.title}</strong>
                        {addOnTip.body}
                      </span>
                    )}
                  </button>
                  {starrable && (
                    <button
                      type="button"
                      className={`hs-flyout-star${bookmarked ? " is-on" : ""}`}
                      aria-pressed={bookmarked}
                      aria-label={bookmarked ? `Remove ${item.label} from bookmarks` : `Bookmark ${item.label}`}
                      title={bookmarked ? "Remove bookmark" : "Bookmark for quick access"}
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggleBookmark(hubPage);
                      }}
                    >
                      <Star size={14} />
                    </button>
                  )}
                </div>
              );
            })}
            {flyoutHub.id === "schedule" && scheduleViews}
          </div>
        )}
      </aside>
    </>
  );
}

/** The className for an index row: selected, and/or lit because a notification pointed at it. */
const indexRowClass = (selected: boolean, focused: boolean) =>
  [selected ? "is-selected" : "", focused ? "is-bf-focused" : ""].filter(Boolean).join(" ") || undefined;

/* The bell's list — what used to be buildNotificationItems here — is @buildflow/shared's since
   2026-09-26, so the server can build the same list for the Mac: notifications/bellItems.ts. */

/**
 * The top bar's "Upgrade" button and the menu behind it.
 *
 * Asked for from the monday.com reference, whose "See plans" button sits in the top bar and
 * leads to the plan list. This one answers the two things the user asked for in one place:
 * which plan the workspace is on now, and which plans are better than it. Choosing one lands
 * in Settings › Billing, which is where a plan is actually changed — the money is Stripe's
 * job and it already lives there, so this menu never pretends to take a payment.
 *
 * IT HIDES ITSELF WHEN THERE IS NOTHING TO SELL. On the top plan there is no upgrade, so an
 * "Upgrade" button would be a dead end; the button is simply absent. That is also why the
 * current plan is read from the ORG (`data.selectedPlan`) rather than from this browser's
 * localStorage copy: a teammate signing in on another machine must see the same answer.
 */
function PlanUpgradeButton({ data, onOpenBilling }: { data: BootstrapPayload; onOpenBilling?: () => void }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    // globalThis-qualified, because React's MouseEvent/KeyboardEvent are imported in this
    // file and shadow the DOM ones — the same shadowing that makes `new Map()` throw here.
    const onAway = (event: globalThis.MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onAway);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onAway);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const currentId = (data.selectedPlan ?? "free") as ProductPlanId;
  const currentIndex = productPlans.findIndex((plan) => plan.id === currentId);
  const current = productPlans[currentIndex === -1 ? 0 : currentIndex];
  // `productPlans` is ordered cheapest first, so "better" is simply everything after it
  const better = productPlans.slice((currentIndex === -1 ? 0 : currentIndex) + 1);
  if (better.length === 0) return null;

  const trialing = data.billingStatus === "trial";
  const expired = data.billingStatus === "trial_expired";
  const seats = data.seats ?? null;

  return (
    <div className="hs-upgrade" ref={menuRef}>
      <button
        type="button"
        className={`hs-upgrade-btn${expired ? " is-urgent" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <Gem size={15} aria-hidden="true" />
        Upgrade
      </button>
      {open && (
        <div className="hs-menu hs-upgrade-menu" role="menu" aria-label="Plans">
          <div className="hs-upgrade-current">
            <span className="hs-upgrade-eyebrow">Your plan</span>
            <strong>{current.name}</strong>
            <span className="hs-upgrade-meta">
              {[
                current.priceMonthly === null ? current.price : `${current.price} ${current.priceNote.toLowerCase()}`,
                seats ? `${seats} ${seats === 1 ? "seat" : "seats"}` : "",
                expired ? "Trial ended" : trialing && data.trialEndsAt ? `Trial ends ${formatDate(data.trialEndsAt)}` : ""
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          <div className="hs-menu-head">Better plans</div>
          {better.map((plan) => {
            const PlanIcon = plan.icon;
            return (
              <button
                key={plan.id}
                type="button"
                role="menuitem"
                className="hs-upgrade-row"
                onClick={() => {
                  setOpen(false);
                  onOpenBilling?.();
                }}
              >
                <span className="hs-upgrade-mark" aria-hidden="true">
                  <PlanIcon size={16} />
                </span>
                <span className="hs-upgrade-body">
                  <strong>
                    {plan.name}
                    {plan.recommended && <em>Recommended</em>}
                  </strong>
                  <span>{plan.detail}</span>
                </span>
                <span className="hs-upgrade-price">
                  {plan.price}
                  {plan.priceMonthly !== null && <i>/user/mo</i>}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            role="menuitem"
            className="hs-upgrade-all"
            onClick={() => {
              setOpen(false);
              onOpenBilling?.();
            }}
          >
            Compare every plan
          </button>
        </div>
      )}
    </div>
  );
}

function TopBar({
  data,
  onOpenSettings,
  onOpenBilling,
  preferences,
  onEmailVerified,
  onLogout,
  reportsMode = false,
  setPage,
  bookmarks = [],
  currentPage,
  onToggleBookmark,
  onOpenSearch,
  links = [],
  onToggleLink,
  scheduleLink,
  onOpenNotificationTarget
}: {
  data: BootstrapPayload;
  onOpenSettings: () => void;
  /** Settings › Billing, where a plan is actually changed. The Upgrade menu ends here. */
  onOpenBilling?: () => void;
  /** The shell's layout preferences, rendered by the gear's Preferences panel. */
  preferences: ReturnType<typeof usePreferences>;
  /** The Confirm-email pill noticed the address is confirmed: patch the account so the pill comes down. */
  onEmailVerified?: (verifiedAt: string) => void;
  onLogout: () => void;
  reportsMode?: boolean;
  setPage?: (page: Page) => void;
  /** Starred pages for the quick-access menu, and the toggle for the page on screen. */
  bookmarks?: Page[];
  currentPage?: Page;
  onToggleBookmark?: (target: Page) => void;
  /** The ⌘K palette, from the search box. */
  onOpenSearch?: () => void;
  /** Bookmarked schedule views (a page as it is: week, month, filters) and the toggle behind them. */
  links?: ScheduleLink[];
  onToggleLink?: (link: ScheduleLink) => void;
  /** The schedule view on screen as a link, when the page is one. */
  scheduleLink?: () => ScheduleLink | null;
  /** Clicking a notification: open the page that owns the record and light the record. */
  onOpenNotificationTarget?: (target: NotificationTarget) => void;
}) {
  // The signed-in person, not a fixed name: the owner from signup, or the demo's Matt.
  const me = data.activeUser;

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const bookmarkMenuRef = useRef<HTMLDivElement | null>(null);
  const notificationItems = useMemo(() => bellNotificationItems(data), [data]);
  const readNotifications = useReadNotifications(data.activeUser.id, notificationItems, data.userSettings?.[NOTIFICATION_STATE_SETTING]);
  /* The badge counts what this person has NOT BEEN SHOWN yet — not the total, which never goes
     down, and not the unread rows, which stay unread until each is clicked and would leave the
     badge saying "15" after the drawer had been opened and read top to bottom. Opening the
     drawer is being shown them (see useReadNotifications), so the badge clears on open and
     comes back only when something new arrives. Capped at 99+ so the circle never grows past
     three characters. */
  const notificationCount = notificationItems.filter((item) => !readNotifications.isSeen(item.id)).length;
  const notificationBadge = notificationCount > 99 ? "99+" : String(notificationCount);
  useEffect(() => {
    if (isNotificationsOpen) readNotifications.markSeen(notificationItems.map((item) => item.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- opening is the moment; the ids are what is listed then
  }, [isNotificationsOpen, notificationItems]);
  const bell = useRings(notificationItems, (item) => item.alertable && !isNotificationsOpen && !readNotifications.isSeen(item.id));
  const notificationPanelId = reportsMode ? "reports-notifications-panel" : "notifications-panel";
  const accountMenuId = reportsMode ? "reports-account-menu" : "account-menu";
  const notificationRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const topbarClassName = reportsMode ? "topbar reports-topbar" : "topbar";

  useEffect(() => {
    if (!isNotificationsOpen || typeof document === "undefined") return;

    const closeOnOutsideClick = (event: globalThis.MouseEvent) => {
      if (!notificationRef.current?.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isNotificationsOpen]);

  useEffect(() => {
    if (!isAccountMenuOpen || typeof document === "undefined") return;

    const closeOnOutsideClick = (event: globalThis.MouseEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isAccountMenuOpen]);

  useEffect(() => {
    if (!isBookmarksOpen || typeof document === "undefined") return;
    const closeOnOutsideClick = (event: globalThis.MouseEvent) => {
      if (!bookmarkMenuRef.current?.contains(event.target as Node)) setIsBookmarksOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isBookmarksOpen]);

  // the Labeled sidebar's Inbox row opens the bell's list (shell/LabeledSidebar.tsx)
  useEffect(() => {
    const openInbox = () => {
      setIsAccountMenuOpen(false);
      setIsPreferencesOpen(false);
      setIsBookmarksOpen(false);
      setIsNotificationsOpen(true);
    };
    window.addEventListener(OPEN_NOTIFICATIONS_EVENT, openInbox);
    return () => window.removeEventListener(OPEN_NOTIFICATIONS_EVENT, openInbox);
  }, []);

  const goTo = (page: Page) => {
    setIsNotificationsOpen(false);
    setIsAccountMenuOpen(false);
    setPage?.(page);
  };
  return (
    <header className={`${topbarClassName} hs-topbar`}>
      {/* The word alone: the top row's brand carries no logo mark (asked for 2026-09-16). */}
      <button type="button" className="hs-topbar-brand" onClick={() => goTo("dashboard")} aria-label="BuildFlow home">
        <span>BuildFlow</span>
      </button>
      <label className="search-box" onClick={onOpenSearch}>
        <Search size={16} />
        <input placeholder="Search BuildFlow" aria-label="Search BuildFlow" readOnly onFocus={onOpenSearch} />
        <kbd>⌘K</kbd>
      </label>
      <div className="topbar-actions">
        <PlanUpgradeButton data={data} onOpenBilling={onOpenBilling} />
        <div className="hs-bookmarks" ref={bookmarkMenuRef}>
          <button
            className={`icon-button hs-bookmarks-btn${bookmarks.length > 0 ? " has-items" : ""}`}
            type="button"
            aria-label={`Bookmarks (${bookmarks.length})`}
            title="Bookmarked pages"
            aria-haspopup="menu"
            aria-expanded={isBookmarksOpen}
            onClick={() => {
              setIsNotificationsOpen(false);
              setIsAccountMenuOpen(false);
              setIsBookmarksOpen((isOpen) => !isOpen);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setIsBookmarksOpen(false);
            }}
          >
            <Star size={20} />
            {bookmarks.length + links.length > 0 && <span className="hs-bookmarks-count">{bookmarks.length + links.length}</span>}
          </button>
          {isBookmarksOpen && (
            <div className="hs-menu hs-bookmarks-menu" role="menu" aria-label="Bookmarked pages">
              <div className="hs-menu-head">Bookmarks</div>
              {bookmarks.length > 0 || links.length > 0 ? (
                <>
                  {bookmarks.map((target) => {
                    const item = navItemByPage[target];
                    if (!item) return null;
                    const ItemIcon = item.icon;
                    const hub = navHubs.find((entry) => entry.pages.includes(target));
                    return (
                      <div key={target} className="hs-bookmark-row">
                        <button
                          type="button"
                          role="menuitem"
                          className={`hs-menu-item${target === currentPage ? " is-current" : ""}`}
                          onClick={() => {
                            setIsBookmarksOpen(false);
                            goTo(target);
                          }}
                        >
                          <ItemIcon size={16} />
                          <span>{item.label}</span>
                          {hub && <em className="hs-bookmark-hub">{hub.label}</em>}
                        </button>
                        <button
                          type="button"
                          className="hs-bookmark-remove"
                          aria-label={`Remove ${item.label} from bookmarks`}
                          title="Remove bookmark"
                          onClick={(event) => {
                            event.stopPropagation();
                            onToggleBookmark?.(target);
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                  <ScheduleLinkMenu
                    links={links}
                    onOpen={(link) => {
                      setIsBookmarksOpen(false);
                      openScheduleLink(link);
                      // the same dead-hash bug as the Bookmarks page had: setting the
                      // hash alone navigates nowhere, because the shell's only
                      // hashchange listener is scoped to the marketing routes
                      setPage?.(link.page);
                    }}
                    onRemove={(link) => onToggleLink?.(link)}
                  />
                </>
              ) : (
                <p className="hs-bookmarks-empty">No bookmarks yet. Hover a category in the sidebar and star a page to keep it here.</p>
              )}
              {(() => {
                // on a schedule page: the view as it is — this week or month, these filters — as one bookmark
                const link = scheduleLink?.() ?? null;
                if (!link) return null;
                const pinned = hasLinkBookmark(links, link.hash);
                return (
                  <button type="button" className="hs-bookmarks-add" title={link.detail} onClick={() => onToggleLink?.(link)}>
                    <Link2 size={14} />
                    {pinned ? `Unpin this view · ${link.label}` : `Bookmark this view · ${link.label}`}
                  </button>
                );
              })()}
              {currentPage && navItemByPage[currentPage] && (
                <button type="button" className="hs-bookmarks-add" onClick={() => onToggleBookmark?.(currentPage)}>
                  <Star size={14} />
                  {bookmarks.includes(currentPage)
                    ? `Remove ${navItemByPage[currentPage].label}`
                    : `Bookmark ${navItemByPage[currentPage].label}`}
                </button>
              )}
            </div>
          )}
        </div>
        {data.account && !data.account.emailVerifiedAt && (
          <VerifyEmailBadge email={data.account.email} onVerified={(verifiedAt) => onEmailVerified?.(verifiedAt)} />
        )}
        <div className="notification-center" ref={notificationRef}>
          <button
            ref={bell}
            className="icon-button"
            type="button"
            aria-label="Notifications"
            aria-expanded={isNotificationsOpen}
            aria-controls={notificationPanelId}
            onClick={() => {
              setIsAccountMenuOpen(false);
              setIsNotificationsOpen((isOpen) => !isOpen);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setIsNotificationsOpen(false);
              }
            }}
          >
            <Bell size={21} />
            {notificationCount > 0 && <span className="bubble">{notificationBadge}</span>}
          </button>
          {isNotificationsOpen && (
            <NotificationsPanel
              id={notificationPanelId}
              items={notificationItems}
              data={data}
              read={readNotifications}
              onOpenSettings={onOpenSettings}
              onOpen={onOpenNotificationTarget}
              onClose={() => setIsNotificationsOpen(false)}
            />
          )}
        </div>
        {/* The gear opens the Preferences panel. It used to jump straight to the
            Settings page, which is still one click away at the foot of the panel. */}
        <div className="hs-prefs-anchor">
          <button
            className="icon-button hs-settings-button"
            type="button"
            /* "Layout preferences", not "Preferences". The Settings page's rail
               already has a Preferences item, and two controls announced by the
               same name that go to different places is a real ambiguity for
               anyone navigating by name. The panel's own heading stays
               "Preferences", which is what the reference calls it. */
            aria-label="Layout preferences"
            title="Layout preferences"
            aria-haspopup="dialog"
            aria-expanded={isPreferencesOpen}
            onClick={() => {
              setIsNotificationsOpen(false);
              setIsAccountMenuOpen(false);
              setIsPreferencesOpen((isOpen) => !isOpen);
            }}
          >
            <Settings size={20} />
          </button>
          {isPreferencesOpen && (
            <PreferencesMenu
              preferences={preferences.preferences}
              onUpdate={preferences.update}
              onApplyColors={preferences.applyColors}
              onRestoreDefaults={preferences.restoreDefaults}
              isDefault={preferences.isDefault}
              onOpenSettings={onOpenSettings}
              onClose={() => setIsPreferencesOpen(false)}
            />
          )}
        </div>
        <span className="hs-topbar-divider" aria-hidden="true" />
        <div className="reports-account-menu" ref={accountMenuRef}>
          <button
            className="reports-user-button"
            type="button"
            aria-label={`${me.name} account`}
            /* the name and level beside the avatar are drawn from these by the EduLearn trial (skin §88):
               the button is named by aria-label, so they add nothing a screen reader would read twice */
            data-name={me.name}
            data-role={me.permission ? permissionLevelLabels[me.permission] : me.title}
            aria-haspopup="menu"
            aria-expanded={isAccountMenuOpen}
            aria-controls={accountMenuId}
            onClick={() => {
              setIsNotificationsOpen(false);
              setIsPreferencesOpen(false);
              setIsAccountMenuOpen((isOpen) => !isOpen);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setIsAccountMenuOpen(false);
              }
            }}
          >
            <span className="reports-avatar">{me.avatar}</span>
            <ChevronDown size={18} />
          </button>
          {isAccountMenuOpen && (
            <div className="user-settings-menu" id={accountMenuId} role="menu" aria-label="Account menu">
              <div className="user-settings-identity">
                <span className="reports-avatar">{me.avatar}</span>
                <span>
                  <strong>{me.name}</strong>
                  <em>{me.permission ? permissionLevelLabels[me.permission] : me.title}</em>
                </span>
              </div>
              <button
                className="user-settings-button"
                type="button"
                role="menuitem"
                title="Settings"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  onOpenSettings();
                }}
              >
                <Settings size={18} />
                <span>Settings</span>
              </button>
              <button
                className="user-settings-button"
                type="button"
                role="menuitem"
                title="Log out"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  onLogout();
                }}
              >
                <LogOut size={18} />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function BuildFlowTutorial({
  data,
  page,
  selectedBusinessType,
  selectedPlanId,
  selectedProductIds,
  onNavigate,
  onSkip,
  onFinish
}: {
  data: BootstrapPayload;
  page: Page;
  selectedBusinessType: BusinessTypeId | "";
  selectedPlanId: ProductPlanId | "";
  selectedProductIds: OnboardingProductId[];
  onNavigate: (page: Page) => void;
  onSkip: () => void;
  onFinish: () => void;
}) {
  const steps = useMemo(
    () => buildTutorialSteps({ selectedBusinessType, selectedPlanId, selectedProductIds }),
    [selectedBusinessType, selectedPlanId, selectedProductIds]
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<TutorialSpotlightRect | null>(null);
  const [panelPosition, setPanelPosition] = useState<TutorialPanelPosition | null>(null);
  const [domVersion, setDomVersion] = useState(0);
  const panelRef = useRef<HTMLElement | null>(null);
  const baselineRef = useRef({
    crews: data.crews.length,
    jobs: data.jobs.length,
    assignments: data.assignments.length
  });
  const activeStep = steps[Math.min(activeIndex, steps.length - 1)];
  const isFinalStep = activeIndex >= steps.length - 1;
  const isStepSatisfied = tutorialStepIsSatisfied(activeStep, data, baselineRef.current);

  useEffect(() => {
    if (!activeStep.page || activeStep.page === page) return;
    onNavigate(activeStep.page);
  }, [activeStep.page, onNavigate, page]);

  useEffect(() => {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => setDomVersion((value) => value + 1));
    observer.observe(document.body, { attributes: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined" || !activeStep.targetId) {
      setSpotlightRect(null);
      setPanelPosition(null);
      return;
    }

    const updateSpotlight = () => {
      const target = document.querySelector<HTMLElement>(`[data-tutorial-id="${activeStep.targetId}"]`);
      if (!target) {
        setSpotlightRect(null);
        setPanelPosition(null);
        return;
      }

      if (typeof target.scrollIntoView === "function") {
        target.scrollIntoView({ block: "center", inline: "center" });
      }

      const rect = target.getBoundingClientRect();
      const nextSpotlightRect = {
        top: Math.max(8, rect.top - 8),
        left: Math.max(8, rect.left - 8),
        width: rect.width + 16,
        height: rect.height + 16
      };
      setSpotlightRect({
        top: nextSpotlightRect.top,
        left: nextSpotlightRect.left,
        width: nextSpotlightRect.width,
        height: nextSpotlightRect.height
      });

      if (window.innerWidth <= 720) {
        setPanelPosition(null);
        return;
      }

      const nextPanelPosition = chooseTutorialPanelPosition(
        rect,
        panelRef.current?.getBoundingClientRect(),
        window.innerWidth,
        window.innerHeight
      );
      setPanelPosition((current) => {
        if (current && Math.abs(current.top - nextPanelPosition.top) < 1 && Math.abs(current.left - nextPanelPosition.left) < 1) {
          return current;
        }
        return nextPanelPosition;
      });
    };

    updateSpotlight();
    window.addEventListener("resize", updateSpotlight);
    window.addEventListener("scroll", updateSpotlight, true);
    return () => {
      window.removeEventListener("resize", updateSpotlight);
      window.removeEventListener("scroll", updateSpotlight, true);
    };
  }, [activeStep.targetId, domVersion, page]);

  const overlayStyle = spotlightRect
    ? ({
        "--tutorial-spotlight-top": `${spotlightRect.top}px`,
        "--tutorial-spotlight-left": `${spotlightRect.left}px`,
        "--tutorial-spotlight-width": `${spotlightRect.width}px`,
        "--tutorial-spotlight-height": `${spotlightRect.height}px`
      } as CSSProperties)
    : undefined;
  const panelStyle = panelPosition
    ? ({
        top: `${panelPosition.top}px`,
        left: `${panelPosition.left}px`,
        right: "auto"
      } as CSSProperties)
    : undefined;

  const goBack = () => setActiveIndex((current) => Math.max(0, current - 1));
  const goNext = () => {
    if (!isStepSatisfied) return;
    if (isFinalStep) {
      onFinish();
      return;
    }
    setActiveIndex((current) => Math.min(steps.length - 1, current + 1));
  };

  return (
    <section className="buildflow-tutorial-overlay" aria-label="BuildFlow tutorial" style={overlayStyle}>
      {spotlightRect && <div className="buildflow-tutorial-spotlight" aria-hidden="true" />}
      {/* The panel is TutorialStage now — the reference recording's design. It stays
          ANCHORED to the step's target rather than centred, because a step with a gate
          ("Open the Add Crew form to continue") asks the person to use the real control,
          and a centred modal would sit on top of the thing they have to click. So the
          spotlight, the gates and their two tests are untouched; only the panel changed.
          The lesson-chip strip is gone: the reference carries progress as one bar and a
          count, and the chips were a second copy of the same information. */}
      <aside className="buildflow-tutorial-panel is-stage" ref={panelRef} style={panelStyle}>
        <TutorialStage
          step={activeStep}
          index={activeIndex}
          total={steps.length}
          satisfied={isStepSatisfied}
          onBack={goBack}
          onNext={goNext}
          onSkip={onSkip}
        />
      </aside>
    </section>
  );
}

// Billing → "Plans that grow with you": the reference two-card layout, in the
// Command Center light palette, reusing the existing Monthly/Yearly slide +
// price-count tweens (BillingToggle / AnimatedPlanPrice).
const SETTINGS_PLAN_SEGMENTS: Array<{ id: "individual" | "team"; label: string; plans: [ProductPlanId, ProductPlanId] }> = [
  { id: "individual", label: "Individual", plans: ["pro", "business"] },
  { id: "team", label: "Team & Enterprise", plans: ["business", "enterprise"] }
];
const SETTINGS_PLAN_CARDS: Record<
  ProductPlanId,
  { tagline: string; featureHead: string; cta: string; toggle: boolean; note?: string; current?: boolean }
> = {
  free: { tagline: "Demo of BuildFlow", featureHead: "Includes:", cta: "Start free demo", toggle: false },
  pro: {
    tagline: "Live crew scheduling, readiness, and reporting",
    featureHead: "Everything in Free and:",
    cta: "Downgrade to Pro",
    toggle: true
  },
  business: {
    tagline: "Cross-project dispatch and field control",
    featureHead: "Everything in Pro, plus:",
    cta: "Manage plan",
    toggle: false,
    note: "No commitment · Cancel anytime",
    current: true
  },
  enterprise: {
    tagline: "Custom workflows and priority support",
    featureHead: "Everything in Business, plus:",
    cta: "Contact sales",
    toggle: false,
    note: "Tailored onboarding"
  }
};

function SettingsBillingPlans({
  selectedProductIds,
  selectedPlanId,
  focusAddOn = null,
  onAddProduct
}: {
  selectedProductIds: OnboardingProductId[];
  selectedPlanId: ProductPlanId | "";
  /** Arriving from an add-on prompt: bring that add-on into view and pulse it. */
  focusAddOn?: OnboardingProductId | null;
  onAddProduct: (productId: OnboardingProductId) => void;
}) {
  const [segment, setSegment] = useState<"individual" | "team">("individual");
  const [billing, setBilling] = useState<BillingPeriod>("yearly");
  const [addOnNotice, setAddOnNotice] = useState<string | null>(null);
  const focusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!focusAddOn || !focusRef.current) return;
    const el = focusRef.current;
    const timer = window.setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 120);
    return () => window.clearTimeout(timer);
  }, [focusAddOn]);
  const active = SETTINGS_PLAN_SEGMENTS.find((seg) => seg.id === segment) ?? SETTINGS_PLAN_SEGMENTS[0];

  return (
    <div className="sx-plans">
      <h2 className="sx-plans-title">Plans that grow with you</h2>
      <div className="sx-seg" role="tablist" aria-label="Plan audience">
        <span className={`sx-seg-ind sx-seg-ind-${segment}`} aria-hidden="true" />
        {SETTINGS_PLAN_SEGMENTS.map((seg) => (
          <button
            key={seg.id}
            type="button"
            role="tab"
            aria-selected={segment === seg.id}
            className={`sx-seg-opt ${segment === seg.id ? "on" : ""}`}
            onClick={() => setSegment(seg.id)}
          >
            {seg.label}
          </button>
        ))}
      </div>

      <div className="sx-plan-grid" key={segment}>
        {active.plans.map((planId, index) => {
          const plan = planById[planId];
          const card = SETTINGS_PLAN_CARDS[planId];
          const Icon = plan.icon;
          const isPaid = plan.priceMonthly !== null && plan.priceMonthly > 0;
          const pricing = planPricing(plan, billing);
          const features = plan.features.filter((feature) => !/^everything in /i.test(feature));
          return (
            <article key={planId} className={`sx-plan-card${card.current ? " current" : ""}`} style={{ "--i": index } as CSSProperties}>
              <div className="sx-plan-top">
                <span className={`sx-plan-icon tone-${plan.tone}`} aria-hidden="true">
                  <Icon size={22} />
                </span>
                {card.toggle && isPaid && <BillingToggle value={billing} onChange={setBilling} className="sx-plan-toggle" />}
              </div>
              <h3 className="sx-plan-name">{plan.name}</h3>
              <p className="sx-plan-tag">{card.tagline}</p>
              <div className="sx-plan-price">
                <strong>
                  {card.toggle ? <AnimatedPlanPrice plan={plan} period={billing} /> : isPaid ? `From ${plan.price}` : plan.price}
                </strong>
                <span className="sx-plan-unit">
                  {card.toggle ? pricing.note : isPaid ? "USD / user · billed monthly" : "Custom pricing"}
                </span>
              </div>
              <button type="button" className={`sx-plan-cta${card.current ? " primary" : ""}`}>
                {card.cta}
              </button>
              {card.note && <span className="sx-plan-note">{card.note}</span>}
              <div className="sx-plan-sep" aria-hidden="true" />
              <div className="sx-plan-feat">
                <span className="sx-plan-feat-head">{card.featureHead}</span>
                <ul>
                  {features.map((feature) => (
                    <li key={feature}>
                      <Check size={16} /> <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add-ons: the programs the nav marks with an up-arrow until they're added here */}
      <section className="sx-addons" id="settings-addons" aria-labelledby="sx-addons-title">
        <div className="sx-addons-head">
          <h3 id="sx-addons-title">Add-ons</h3>
          <p>Programs you can add to any plan. Business and Enterprise include them all.</p>
        </div>
        <div className="sx-addon-grid">
          {onboardingProductOptions.map((option) => {
            const program = programRegistry[option.id];
            const catalog = ADD_ON_CATALOG[option.id];
            const Icon = program.icon;
            const owned = selectedProductIds.includes(option.id);
            const included = !owned && selectedPlanId !== "" && catalog.includedIn.includes(selectedPlanId);
            const focused = focusAddOn === option.id;
            return (
              <article
                key={option.id}
                ref={focused ? focusRef : undefined}
                className={`sx-addon-card${focused ? " focused" : ""}${owned || included ? " owned" : ""}`}
              >
                <span className={`sx-plan-icon tone-${program.tone}`} aria-hidden="true">
                  <Icon size={20} />
                </span>
                <div className="sx-addon-body">
                  <h4>{program.label}</h4>
                  <p>{program.description}</p>
                </div>
                <div className="sx-addon-side">
                  <strong>{catalog.price}</strong>
                  <span>{catalog.unit}</span>
                  {owned ? (
                    <span className="sx-addon-state">
                      <Check size={14} /> Added
                    </span>
                  ) : included ? (
                    <span className="sx-addon-state">
                      <Check size={14} /> Included with your plan
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="sx-plan-cta primary sx-addon-cta"
                      onClick={() => {
                        onAddProduct(option.id);
                        setAddOnNotice(`${program.label} is now part of your workspace — find it in the left rail.`);
                      }}
                    >
                      Add to plan
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {addOnNotice && (
          <p className="sx-addons-notice" role="status">
            <Check size={14} /> {addOnNotice}
          </p>
        )}
      </section>

      <p className="sx-plans-foot">
        {/* No href, deliberately. This was `href="#usage-limits"` with a preventDefault: a
            control that announced itself as a link, took focus, and did nothing when activated,
            for a footnote with nowhere to go. An anchor without an href is what the HTML spec
            provides for exactly this — "a placeholder for where a link might otherwise have been
            placed" — so it keeps the `.sx-plans-foot a` styling while losing the link role and
            the tab stop. Give it an href if usage limits ever get a page. */}
        <a>*Usage limits apply.</a> Prices and plans are subject to change at BuildFlow's discretion.
      </p>
    </div>
  );
}

/** Settings → People: the real roster + open invites. */
function TeamSettingsPanel({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> }) {
  const [team, setTeam] = useState<TeamPayload | null>(null);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<InviteDraft[]>([{ email: "", permission: "member" }]);
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  /* APPROVED: the two destructive controls in this panel had no confirmation step.
     A two-step inline confirm rather than a dialog, for three reasons: it needs no
     new primitive, it cannot be dismissed by a stray click landing on a backdrop,
     and the destructive button keeps its original accessible name on first render,
     which settings.test.tsx:216 asserts by exact string. Holds the id of the one
     control awaiting confirmation, so only ever one is armed. */
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const load = async () => {
    try {
      setTeam(await apiFetchTeam());
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the team.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { valid, errors } = checkInviteRows(rows);
    setRowErrors(errors);
    if (Object.keys(errors).length > 0 || valid.length === 0) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await apiSendInvites(valid);
      const sent = response.results.filter((r) => r.status === "sent").length;
      const held = response.results.filter((r) => r.status === "held").length;
      const skipped = response.results.filter((r) => r.status === "skipped");
      /* The event is called invites_sent, so it reports how many were sent. It used to carry
         only `count`, the number ATTEMPTED, which counts addresses that already had accounts as
         invites — inviting five people who are all already members logged five. `count` stays so
         nothing reading it breaks; the decomposition is now alongside it. */
      track(EVENTS.invitesSent, { count: valid.length, sent, held, skipped: skipped.length, source: "settings" });
      setNotice(
        [
          sent ? `${sent} invite${sent === 1 ? "" : "s"} sent.` : "",
          held ? `${held} held until you confirm your email.` : "",
          skipped.length ? `${skipped.map((r) => r.email).join(", ")} already ${skipped.length === 1 ? "has" : "have"} an account.` : ""
        ]
          .filter(Boolean)
          .join(" ")
      );
      setRows([{ email: "", permission: "member" }]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send invites.");
    } finally {
      setBusy(false);
    }
  };

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setNotice("");
    try {
      await fn();
      setNotice(done);
      await load();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  };

  const users = team?.users ?? data.users;
  const me = data.activeUser;

  return (
    <section className="settings-team-section" aria-labelledby="settings-team-title">
      <div className="settings-team-heading">
        <div>
          <span className="settings-team-kicker">
            <Users size={18} />
            People
          </span>
          <h2 id="settings-team-title">Team</h2>
          <p>Everyone who can sign in to this workspace, plus invites still waiting on an answer.</p>
        </div>
        <span className="settings-owner-summary">
          {users.filter((user) => user.accountId).length} with logins · {users.filter((user) => user.isSample).length} sample
        </span>
      </div>

      {team && !team.emailVerified && (
        <p className="business-context-verify" role="status">
          <MailCheck size={15} aria-hidden="true" />
          <span>Invites go out once you confirm your own email. New ones are held until then.</span>
        </p>
      )}
      {error && (
        <p className="acct-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="acct-success" role="status">
          {notice}
        </p>
      )}

      <div className="settings-members-heading">
        <h3>Members ({users.length})</h3>
      </div>
      <div className="settings-member-list">
        {users.map((user) => (
          <article className="settings-member-row" key={user.id}>
            <div className="settings-member-identity">
              <span className="settings-member-avatar">{user.avatar}</span>
              <div>
                <strong>
                  {user.name}
                  {user.id === me?.id && <em className="settings-me-tag">you</em>}
                  {user.isSample && <em className="settings-sample-tag">Sample</em>}
                </strong>
                <p>{user.accountId ? user.title : user.isSample ? "Seeded example — safe to remove" : "No login yet"}</p>
              </div>
            </div>
            <div className="settings-member-controls">
              {/*
                The Owner is shown, never offered: ownership moves by transfer, not by picking it
                off a list, so the select carries Admin and Member only. A person with no login
                has no level at all — there is nothing yet for a level to apply to.
              */}
              {team?.canManage && user.permission && user.permission !== "owner" && user.id !== me?.id ? (
                <select
                  className="acct-input acct-select settings-role-select"
                  aria-label={`Access for ${user.name}`}
                  value={user.permission}
                  disabled={busy}
                  onChange={(event) => {
                    const level = event.target.value as PermissionLevel;
                    void act(
                      () => apiUpdateTeamMemberPermission(user.id, level),
                      `${user.name} is now ${levelArticle(level)} ${permissionLevelLabels[level]}.`
                    );
                  }}
                >
                  {INVITE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {permissionLevelLabels[level]}
                    </option>
                  ))}
                </select>
              ) : user.permission ? (
                <span className="settings-role-pill">{permissionLevelLabels[user.permission]}</span>
              ) : null}
              {user.isSample &&
                (confirmingId === `user:${user.id}` ? (
                  <span className="settings-member-confirm" role="group" aria-label={`Confirm removing ${user.name}`}>
                    <button
                      className="settings-member-remove is-confirming"
                      type="button"
                      aria-label={`Confirm: remove ${user.name}`}
                      onClick={() => {
                        setConfirmingId(null);
                        void act(() => apiRemoveSampleUser(user.id), `${user.name} removed.`);
                      }}
                    >
                      Remove
                    </button>
                    <button
                      className="settings-member-cancel"
                      type="button"
                      aria-label={`Keep ${user.name}`}
                      onClick={() => setConfirmingId(null)}
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    className="settings-member-remove"
                    type="button"
                    aria-label={`Remove ${user.name}`}
                    onClick={() => setConfirmingId(`user:${user.id}`)}
                  >
                    <Trash2 size={17} />
                  </button>
                ))}
            </div>
          </article>
        ))}
      </div>

      {team && team.invites.length > 0 && (
        <>
          <div className="settings-members-heading">
            <h3>Pending invites ({team.invites.length})</h3>
          </div>
          <div className="settings-member-list">
            {team.invites.map((inv) => (
              <article className="settings-member-row" key={inv.id}>
                <div className="settings-member-identity">
                  <span className="settings-member-avatar is-pending">@</span>
                  <div>
                    <strong>{inv.email}</strong>
                    <p>
                      {inv.sentAt
                        ? `Sent ${formatDate(inv.sentAt)} · expires ${formatDate(inv.expiresAt)}`
                        : "Held until your email is confirmed"}
                    </p>
                  </div>
                </div>
                <div className="settings-member-controls">
                  <span className="settings-role-pill">{permissionLevelLabels[inv.permission]}</span>
                  <button
                    type="button"
                    className="acct-link-btn"
                    onClick={() => act(() => apiResendInvite(inv.id), `Invite re-sent to ${inv.email}.`)}
                    disabled={!team.emailVerified}
                  >
                    Resend
                  </button>
                  {confirmingId === `invite:${inv.id}` ? (
                    <span className="settings-member-confirm" role="group" aria-label={`Confirm withdrawing the invite for ${inv.email}`}>
                      <button
                        className="settings-member-remove is-confirming"
                        type="button"
                        aria-label={`Confirm: withdraw invite for ${inv.email}`}
                        onClick={() => {
                          setConfirmingId(null);
                          void act(() => apiRevokeInvite(inv.id), `Invite for ${inv.email} withdrawn.`);
                        }}
                      >
                        Withdraw
                      </button>
                      <button
                        className="settings-member-cancel"
                        type="button"
                        aria-label={`Keep the invite for ${inv.email}`}
                        onClick={() => setConfirmingId(null)}
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      className="settings-member-remove"
                      type="button"
                      aria-label={`Withdraw invite for ${inv.email}`}
                      onClick={() => setConfirmingId(`invite:${inv.id}`)}
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <form className="settings-invite-form" onSubmit={invite}>
        <div>
          <h3>Invite people</h3>
          <p>Each person gets an email with a link that drops them straight into this workspace with the role you pick.</p>
        </div>
        <InviteRows rows={rows} onChange={setRows} errors={rowErrors} />
        <button type="submit" className="acct-primary settings-invite-submit" disabled={busy}>
          {busy ? "Sending…" : "Send invites"}
        </button>
      </form>
    </section>
  );
}

/** Settings → General: company name and the trade the workspace runs. */
function WorkspaceSettingsPanel({
  data,
  reload,
  onChangeBusinessType
}: {
  data: BootstrapPayload;
  reload: () => Promise<void>;
  onChangeBusinessType: (businessType: BusinessTypeId) => Promise<void>;
}) {
  const [orgName, setOrgName] = useState("");
  const [orgLoaded, setOrgLoaded] = useState(false);
  const [trade, setTrade] = useState<BusinessTypeId | "">(data.businessType ?? "");
  const [busy, setBusy] = useState<"name" | "trade" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetchSession()
      .then((session) => {
        setOrgName(session.org.name);
        setOrgLoaded(true);
      })
      .catch(() => setOrgLoaded(true));
  }, []);
  useEffect(() => {
    setTrade(data.businessType ?? "");
  }, [data.businessType]);

  const saveName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (orgName.trim().length < 2) {
      setError("Enter your company name.");
      return;
    }
    setBusy("name");
    setError("");
    try {
      await apiRenameOrg(orgName.trim());
      await showSaved();
      setNotice("Company name saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the name.");
    } finally {
      setBusy(null);
    }
  };

  const saveTrade = async () => {
    if (!isBusinessTypeId(trade) || trade === data.businessType) return;
    setBusy("trade");
    setError("");
    try {
      await onChangeBusinessType(trade);
      await reload();
      await showSaved();
      setNotice(`BuildFlow is now tuned for ${trade.toLowerCase()} work. Your projects and crews are untouched.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the trade.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="settings-team-section" aria-labelledby="settings-workspace-title">
      <div className="settings-team-heading">
        <div>
          <span className="settings-team-kicker">
            <Building2 size={18} />
            Workspace
          </span>
          <h2 id="settings-workspace-title">Company and trade</h2>
          <p>The name everyone sees, and the trade BuildFlow shapes its phases, checks and categories around.</p>
        </div>
      </div>
      {error && (
        <p className="acct-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="acct-success" role="status">
          {notice}
        </p>
      )}
      <form className="settings-inline-form" onSubmit={saveName}>
        <div className="acct-field">
          <label htmlFor="settings-org-name">Company name</label>
          <div className="acct-input-wrap">
            <input
              id="settings-org-name"
              className="acct-input"
              type="text"
              value={orgName}
              onChange={(event) => setOrgName(event.target.value)}
              placeholder={orgLoaded ? "Your company" : "Loading…"}
              {...wrong(Boolean(error) && orgLoaded && orgName.trim().length < 2)}
              autoComplete="organization"
            />
          </div>
        </div>
        <button
          type="submit"
          className="acct-primary settings-inline-submit"
          disabled={busy === "name" || !orgLoaded}
          {...saving(busy === "name")}
        >
          {busy === "name" ? "Saving…" : "Save name"}
        </button>
      </form>
      <div className="settings-inline-form">
        <div className="acct-field">
          <label htmlFor="settings-trade">Trade</label>
          <select
            id="settings-trade"
            className="acct-input acct-select"
            value={trade}
            onChange={(event) => setTrade(event.target.value as BusinessTypeId | "")}
          >
            <option value="">Choose a trade</option>
            {businessTypeOptions.map((option) => (
              <option key={option} value={option}>
                {option} — {tradeProfiles[option].tagline}
              </option>
            ))}
          </select>
          <p className="acct-hint">
            Changing it never touches your projects, crews or schedule. It re-tunes the copy, DelayIQ categories and material units.
          </p>
        </div>
        <button
          type="button"
          className="acct-primary settings-inline-submit"
          disabled={busy === "trade" || !isBusinessTypeId(trade) || trade === data.businessType}
          onClick={saveTrade}
          {...saving(busy === "trade")}
        >
          {busy === "trade" ? "Applying…" : "Apply trade"}
        </button>
      </div>
    </section>
  );
}

/** Settings → Billing: where the org stands with money, and the two ways out of a trial. */
function SettingsBillingPanel({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> }) {
  const currentPlan = (data.selectedPlan && isProductPlanId(data.selectedPlan) ? data.selectedPlan : "free") as ProductPlanId;
  const [plan, setPlan] = useState<ProductPlanId>(currentPlan);
  const [seats, setSeats] = useState(data.seats ?? DEFAULT_SEATS);
  const [busy, setBusy] = useState<"plan" | "checkout" | "portal" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setPlan(currentPlan);
    setSeats(data.seats ?? DEFAULT_SEATS);
  }, [currentPlan, data.seats]);

  const status = data.billingStatus ?? "free";
  const paid = currentPlan === "pro" || currentPlan === "business";
  const price = planById[plan]?.priceMonthly;
  const monthly = typeof price === "number" ? price * seats : null;
  const trialEnd = data.trialEndsAt ? new Date(data.trialEndsAt) : null;
  const daysLeft = trialEnd ? Math.max(0, Math.ceil((trialEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000))) : 0;
  const statusLabel =
    status === "active"
      ? "Subscribed"
      : status === "trial"
        ? `Trial · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`
        : status === "trial_expired"
          ? "Trial ended"
          : status === "enterprise"
            ? "Enterprise"
            : "Free";

  const applyPlan = async () => {
    if (!isBusinessTypeId(data.businessType ?? "")) {
      setError("Pick your trade under General first, then choose a plan.");
      return;
    }
    setBusy("plan");
    setError("");
    setNotice("");
    try {
      await applyBusinessProfile({ businessType: data.businessType as BusinessTypeId, selectedPlan: plan, seats });
      await reload();
      setNotice(
        plan === "free"
          ? "You're on Free. Nothing will be charged."
          : `Plan set to ${planById[plan].name} for ${seats} ${seats === 1 ? "seat" : "seats"}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the plan.");
    } finally {
      setBusy(null);
    }
  };

  const checkout = async () => {
    if (currentPlan !== "pro" && currentPlan !== "business") return;
    setBusy("checkout");
    setError("");
    setNotice("");
    try {
      const result = await apiStartCheckout({
        plan: currentPlan,
        period: "monthly",
        seats: data.seats ?? seats,
        email: data.account?.email,
        returnTo: "settings"
      });
      if (result.configured && result.url) {
        track(EVENTS.checkoutStarted, { plan: currentPlan, seats: data.seats ?? seats, source: "settings" });
        window.location.assign(result.url);
        return;
      }
      setError(result.message ?? "Billing isn't connected yet. Your plan is saved; nothing is charged until it is.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
    } finally {
      setBusy(null);
    }
  };

  const portal = async () => {
    setBusy("portal");
    setError("");
    try {
      const result = await apiOpenBillingPortal({ email: data.account?.email, returnTo: "settings" });
      if (result.configured && result.url) {
        window.location.assign(result.url);
        return;
      }
      setError(result.message ?? "Billing isn't connected yet.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open billing.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="settings-team-section settings-billing-panel" aria-labelledby="settings-billing-title" data-status={status}>
      <div className="settings-team-heading">
        <div>
          <span className="settings-team-kicker">
            <CreditCard size={18} />
            Plan &amp; billing
          </span>
          <h2 id="settings-billing-title">
            {planById[currentPlan]?.name ?? "Free"} plan
            <em className="settings-status-pill">{statusLabel}</em>
          </h2>
          <p>
            {status === "trial_expired"
              ? `Your ${planById[currentPlan]?.name ?? "paid"} trial ended${trialEnd ? ` on ${formatDate(trialEnd.toISOString())}` : ""}. Add a payment method to keep it, or switch to Free — your projects, crews and schedule stay either way.`
              : status === "trial"
                ? `Nothing is charged during the trial. It ends ${trialEnd ? formatDate(trialEnd.toISOString()) : "soon"}; add a payment method any time before then.`
                : status === "active"
                  ? "Your subscription is active. Invoices, payment method and cancellation live in the billing portal."
                  : status === "enterprise"
                    ? "Enterprise is priced by sales. Reach out to change seats or terms."
                    : "Free covers scheduling, projects, materials and field updates for the whole team. Upgrade for add-ons."}
          </p>
        </div>
        <span className="settings-owner-summary">
          {data.seats ?? "—"} {data.seats === 1 ? "seat" : "seats"}
          {typeof planById[currentPlan]?.priceMonthly === "number" && data.seats
            ? ` · $${(planById[currentPlan].priceMonthly as number) * data.seats}/mo`
            : ""}
        </span>
      </div>
      {error && (
        <p className="acct-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="acct-success" role="status">
          {notice}
        </p>
      )}

      {(status === "trial" || status === "trial_expired" || status === "active") && (
        <div className="settings-billing-actions">
          {status !== "active" && paid && (
            <button type="button" className="acct-primary settings-inline-submit" onClick={checkout} disabled={busy !== null}>
              {busy === "checkout" ? "Opening checkout…" : status === "trial_expired" ? "Add a payment method" : "Add a payment method now"}
            </button>
          )}
          {status === "active" && (
            <button type="button" className="acct-primary settings-inline-submit" onClick={portal} disabled={busy !== null}>
              {busy === "portal" ? "Opening…" : "Manage billing"}
            </button>
          )}
          {paid && status !== "active" && (
            <button
              type="button"
              className="acct-link-btn"
              onClick={() => {
                setPlan("free");
                setTimeout(() => void applyPlanWith("free"), 0);
              }}
              disabled={busy !== null}
            >
              Switch to Free instead
            </button>
          )}
        </div>
      )}

      <div className="settings-inline-form settings-inline-form-2">
        <div className="acct-field">
          <label htmlFor="settings-billing-plan">Plan</label>
          <select
            id="settings-billing-plan"
            className="acct-input acct-select"
            value={plan}
            onChange={(event) => setPlan(event.target.value as ProductPlanId)}
          >
            {productPlans.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name} — {option.price} {option.priceNote.toLowerCase()}
              </option>
            ))}
          </select>
        </div>
        <div className="acct-field">
          <label htmlFor="settings-billing-seats">Seats</label>
          <div className="acct-input-wrap">
            <input
              id="settings-billing-seats"
              className="acct-input"
              type="number"
              min={1}
              max={1000}
              value={seats}
              onChange={(event) => setSeats(Math.min(1000, Math.max(1, Math.round(Number(event.target.value) || 1))))}
            />
          </div>
        </div>
        <button
          type="button"
          className="acct-primary settings-inline-submit"
          onClick={applyPlan}
          disabled={busy !== null || (plan === currentPlan && seats === (data.seats ?? DEFAULT_SEATS))}
        >
          {busy === "plan" ? "Saving…" : "Update plan"}
        </button>
      </div>
      <p className="acct-hint">
        {monthly === 0
          ? "$0 / month."
          : monthly != null
            ? `$${monthly.toLocaleString("en-US")} / month for ${seats} ${seats === 1 ? "seat" : "seats"} on ${planById[plan].name}.`
            : "Custom pricing — sales will size Enterprise."}
        {plan !== "free" && plan !== "enterprise" && status !== "active"
          ? " Paid plans start with a 14-day trial; nothing is charged until a payment method is added."
          : ""}
      </p>
    </section>
  );

  // "Switch to Free" needs the fresh value, not the state that is still updating.
  async function applyPlanWith(next: ProductPlanId) {
    if (!isBusinessTypeId(data.businessType ?? "")) {
      setError("Pick your trade under General first, then choose a plan.");
      return;
    }
    setBusy("plan");
    setError("");
    setNotice("");
    try {
      await applyBusinessProfile({ businessType: data.businessType as BusinessTypeId, selectedPlan: next, seats });
      await reload();
      setNotice("You're on Free. Nothing will be charged.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the plan.");
    } finally {
      setBusy(null);
    }
  }
}

/** Settings → your name: login name and email. A new email has to be confirmed again. */
function AccountSettingsPanel({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> }) {
  const [name, setName] = useState(data.activeUser?.name ?? "");
  const [email, setEmail] = useState(data.account?.email ?? "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"name" | "email" | "proof", string>>>({});
  const [error, setError] = useState("");
  const [proof, setProof] = useState("");
  const otherEmail = EMAIL_PATTERN.test(email.trim()) && email.trim().toLowerCase() !== (data.account?.email ?? "");

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problems: typeof fieldErrors = {};
    if (!name.trim()) problems.name = "Enter your name.";
    if (!EMAIL_PATTERN.test(email.trim())) problems.email = "Enter a valid email address.";
    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) return;
    const patch: { name?: string; email?: string; proof?: string } = {};
    if (name.trim() !== (data.activeUser?.name ?? "")) patch.name = name.trim();
    if (email.trim().toLowerCase() !== (data.account?.email ?? "")) Object.assign(patch, { email: email.trim().toLowerCase(), proof });
    if (!patch.name && !patch.email) {
      setNotice("Nothing to save.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await apiUpdateAccount(patch);
      setProof("");
      await reload();
      await showSaved();
      setNotice(
        result.verificationSent
          ? `Saved. We sent a confirmation link to ${result.account.email} — open it to confirm the new address.`
          : "Saved."
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save.";
      if (err instanceof ApiError && (err.field === "name" || err.field === "email" || err.field === "proof"))
        setFieldErrors({ [err.field]: message });
      else setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="settings-team-section" aria-labelledby="settings-account-title">
      <div className="settings-team-heading">
        <div>
          <span className="settings-team-kicker">
            <Users size={18} />
            Your login
          </span>
          <h2 id="settings-account-title">Name and email</h2>
          <p>
            {data.account?.emailVerifiedAt
              ? `${data.account.email} is confirmed.`
              : data.account
                ? `${data.account.email} is not confirmed yet.`
                : "Signed in to the demo workspace."}
          </p>
        </div>
      </div>
      {error && (
        <p className="acct-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="acct-success" role="status">
          {notice}
        </p>
      )}
      <form className="settings-inline-form settings-inline-form-2" onSubmit={save}>
        <div className="acct-field">
          <label htmlFor="settings-account-name">Your name</label>
          <div className="acct-input-wrap">
            <input
              id="settings-account-name"
              className={fieldErrors.name ? "acct-input is-invalid" : "acct-input"}
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              {...wrong(Boolean(fieldErrors.name))}
            />
          </div>
          {fieldErrors.name && <p className="acct-field-error">{fieldErrors.name}</p>}
        </div>
        <div className="acct-field">
          <label htmlFor="settings-account-email">Email</label>
          <div className="acct-input-wrap">
            <input
              id="settings-account-email"
              className={fieldErrors.email ? "acct-input is-invalid" : "acct-input"}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              disabled={!data.account}
              {...wrong(Boolean(fieldErrors.email))}
            />
          </div>
          {fieldErrors.email ? (
            <p className="acct-field-error">{fieldErrors.email}</p>
          ) : (
            <p className="acct-hint">Changing it sends a confirmation link to the new address.</p>
          )}
        </div>
        {otherEmail && <EmailProof value={proof} onChange={setProof} problem={fieldErrors.proof} />}
        <button type="submit" className="acct-primary settings-inline-submit" disabled={busy || !data.account} {...saving(busy)}>
          {busy ? "Saving…" : "Save"}
        </button>
      </form>
    </section>
  );
}

/** The pages of Settings that live in this file. The others are listed in settings/panes.tsx, one per feature. */
type CoreSettingsView = "profile" | "preferences" | "devices" | "general" | "workCalendar" | "people" | "billing";
type SettingsView = CoreSettingsView | (string & {});

/** The appearance choices sit in the page there, so there is nothing for them to close. */
const noClose = () => undefined;

function SettingsPage({
  onClose,
  initialView,
  focusAddOn = null,
  selectedProductIds,
  selectedPlanId,
  onAddProduct,
  data,
  reload,
  onChangeBusinessType,
  appearance
}: {
  onClose: () => void;
  /** Colors, fonts, light and dark, and the layout: the same choices as behind the top bar's gear. */
  appearance: ReturnType<typeof usePreferences>;
  /** Open on a specific view (Billing when arriving from an add-on prompt). */
  initialView?: SettingsView;
  focusAddOn?: OnboardingProductId | null;
  selectedProductIds: OnboardingProductId[];
  selectedPlanId: ProductPlanId | "";
  onAddProduct: (productId: OnboardingProductId) => void;
  /** The live workspace, for the Team, Workspace and Account panels. */
  data: BootstrapPayload;
  reload: () => Promise<void>;
  /** Re-tunes the org around another trade (same call onboarding makes). */
  onChangeBusinessType: (businessType: BusinessTypeId) => Promise<void>;
}) {
  // The Account category is named after the signed-in person, not a fixed name.
  const profileLabel = (data.activeUser?.name ?? "Account").split(/\s+/)[0] || "Account";
  const panes = SETTINGS_PANES.filter((pane) => pane.show?.(data) ?? true);
  const coreNav: Array<{ id: CoreSettingsView; group: SettingsGroup; label: string; icon: LucideIcon }> = [
    { id: "profile", group: "Account", label: profileLabel, icon: Users },
    { id: "preferences", group: "Account", label: "Preferences", icon: SlidersHorizontal },
    { id: "devices", group: "Account", label: "Devices", icon: Laptop },
    { id: "general", group: "Workspace", label: "General", icon: Building2 },
    { id: "workCalendar", group: "Workspace", label: "Work calendar", icon: CalendarDays },
    { id: "people", group: "Workspace", label: "People", icon: Users },
    { id: "billing", group: "Admin", label: "Billing", icon: DollarSign }
  ];
  const settingsNav: Array<{ id: SettingsView; group: SettingsGroup; label: string; icon: LucideIcon }> = [...coreNav, ...panes];
  const settingsNavGroups = SETTINGS_GROUPS.map((title) => ({ title, items: settingsNav.filter((item) => item.group === title) })).filter(
    (group) => group.items.length > 0
  );
  // a link to a page this workspace doesn't have opens Preferences, never an empty window
  const known = (view: SettingsView | undefined) => settingsNav.some((item) => item.id === view);
  const [chosenView, setChosenView] = useState<SettingsView>(initialView ?? "preferences");
  const activeSettingsView = known(chosenView) ? chosenView : "preferences";
  const settingsRootRef = useRef<HTMLDivElement>(null);
  useHudMotion(settingsRootRef);

  const settingsContent: Record<CoreSettingsView, { eyebrow: string; title: string; description: string; feature: React.ReactNode }> = {
    profile: {
      eyebrow: "Account settings",
      title: profileLabel,
      description: "Manage the profile details that appear across BuildFlow workspaces and reports.",
      feature: <AccountSettingsPanel data={data} reload={reload} />
    },
    preferences: {
      eyebrow: "Account settings",
      title: "Preferences",
      description: "Choose how BuildFlow looks. It is kept with your login, so it is the same on every computer.",
      feature: (
        <PreferencesMenu
          preferences={appearance.preferences}
          onUpdate={appearance.update}
          onApplyColors={appearance.applyColors}
          onRestoreDefaults={appearance.restoreDefaults}
          isDefault={appearance.isDefault}
          onOpenSettings={noClose}
          onClose={noClose}
          inSettings
        />
      )
    },
    devices: {
      eyebrow: "Account settings",
      title: "Devices",
      description: "The Macs running BuildFlow for Mac as you. Disconnect one you no longer use, or have lost.",
      feature: <DevicesSettingsPanel />
    },
    general: {
      eyebrow: "Workspace settings",
      title: "General",
      description: "Your company, your trade, and the defaults BuildFlow plans around.",
      feature: <WorkspaceSettingsPanel data={data} reload={reload} onChangeBusinessType={onChangeBusinessType} />
    },
    workCalendar: {
      eyebrow: "Workspace settings",
      title: "Work calendar",
      description: "The days crews work and the days they do not. The schedule, its critical path and its KPIs all count with this.",
      feature: <WorkCalendarPanel data={data} reload={reload} />
    },
    people: {
      eyebrow: "Workspace settings",
      title: "People",
      description: "Add teammates, review members, and adjust workspace roles for BuildFlow access.",
      feature: <TeamSettingsPanel data={data} reload={reload} />
    },
    billing: {
      eyebrow: "Admin settings",
      title: "Billing",
      description: "Manage your plan and billing details.",
      feature: (
        <>
          <SettingsBillingPanel data={data} reload={reload} />
          <SettingsBillingPlans
            selectedProductIds={selectedProductIds}
            selectedPlanId={selectedPlanId}
            focusAddOn={focusAddOn}
            onAddProduct={onAddProduct}
          />
        </>
      )
    }
  };

  const activePane = panes.find((pane) => pane.id === activeSettingsView);
  const activeContent = activePane
    ? {
        eyebrow: activePane.group === "Features" ? "Feature settings" : `${activePane.group} settings`,
        title: activePane.title,
        description: activePane.description,
        feature: <activePane.Panel data={data} reload={reload} openView={setChosenView} />
      }
    : settingsContent[activeSettingsView as CoreSettingsView];
  const ActiveIcon = settingsNav.find((item) => item.id === activeSettingsView)?.icon ?? Settings;

  return (
    <div className="settings-rx" ref={settingsRootRef}>
      <div className="dx-bg" aria-hidden="true">
        <span className="dx-aurora dx-aurora-1" />
        <span className="dx-aurora dx-aurora-2" />
        <span className="dx-aurora dx-aurora-3" />
      </div>
      <div className="dx-cursor" aria-hidden="true" />

      <section className="settings-page" aria-labelledby="settings-title">
        <aside className="settings-rail" aria-label="Settings categories">
          <div className="settings-account-card">
            <span className="reports-avatar">{data.activeUser?.avatar ?? "?"}</span>
            <div>
              <strong>{data.activeUser?.name ?? "Your account"}</strong>
              <em>
                {data.activeUser?.permission ? permissionLevelLabels[data.activeUser.permission] : (data.activeUser?.title ?? "Teammate")}
              </em>
            </div>
          </div>
          <div className="settings-nav-groups">
            {settingsNavGroups.map((group) => (
              <section className="settings-nav-group" key={group.title}>
                <h2>{group.title}</h2>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      className={activeSettingsView === item.id ? "settings-nav-item active" : "settings-nav-item"}
                      type="button"
                      key={`${group.title}-${item.label}`}
                      aria-current={activeSettingsView === item.id ? "page" : undefined}
                      onClick={() => setChosenView(item.id)}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </section>
            ))}
          </div>
        </aside>

        <div className="settings-panel">
          <button className="settings-close-button" type="button" aria-label="Close settings" onClick={onClose}>
            <X size={22} />
          </button>
          <div className="settings-panel-inner" key={activeSettingsView}>
            <header className="settings-page-header">
              <span className="sx-eyebrow">
                <span className="sx-dot" aria-hidden="true" />
                {activeContent.eyebrow}
              </span>
              <div className="sx-header-head">
                <span className="sx-header-icon" aria-hidden="true">
                  <ActiveIcon size={24} />
                </span>
                <div>
                  <h1 id="settings-title">{activeContent.title}</h1>
                  <p>{activeContent.description}</p>
                </div>
              </div>
            </header>
            {activeContent.feature}
          </div>
        </div>
      </section>
    </div>
  );
}

const dashboardToday = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
})();
const dashboardLastWeekSameDay = shiftDate(dashboardToday, -7);

type DashboardFeedKey = "jobs" | "crews" | "equipment" | "delayIQs";

type DashboardFeedItem = {
  id: string;
  title: string;
  detail: string;
  badge: string;
};

type DashboardFeed = {
  title: string;
  summary: string;
  items: DashboardFeedItem[];
};

// Subtle cursor-driven 3D tilt, mirroring the welcome page's floating windows.

// Shared "Antigravity" HUD motion: cursor parallax (aurora + tint) and scroll
// reveals. Progressive enhancement — `dx-ready` turns on the hidden start state
// only once JS runs, so content is never stuck invisible without JS.
/* Modal dialog semantics (ARIA APG) for the reskinned `.pdx` dialogs: they claim
   aria-modal, so they also have to own the keyboard — move focus in on open, keep
   Tab inside, close on Escape, and hand focus back to whatever opened it.
   `isOpen` lets a page that renders more than one dialog call this once. */
function useModalDialog(dialogRef: React.RefObject<HTMLElement | null>, onClose: () => void, isOpen: boolean) {
  // Kept in a ref so the effect can run on open/close only. With `onClose` as a
  // dependency it re-ran on every parent render and its cleanup pulled focus
  // back out of the dialog.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const focusables = () => {
      const root = dialogRef.current;
      if (!root) return [] as HTMLElement[];
      return Array.from(
        root.querySelectorAll<HTMLElement>('input, select, textarea, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    };

    // Prefer the first form control over the close button, which precedes it in
    // the DOM: landing a data-entry dialog on "close" is a dead-end first stop.
    const firstField = dialogRef.current?.querySelector<HTMLElement>(".pdx-form input, .pdx-form select, .pdx-form textarea");
    (firstField ?? focusables()[0])?.focus();

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      // Wrap at both ends, and pull focus back if it has escaped the dialog.
      if (event.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialogRef.current?.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      opener?.focus?.();
    };
  }, [isOpen, dialogRef]);
}

type CcTone = "blue" | "green" | "amber" | "red" | "violet" | "orange";

// Lightweight inline SVG sparkline — colored via a `tone-*` class (currentColor).
function Sparkline({ data, tone = "blue" }: { data: number[]; tone?: CcTone }) {
  const w = 100;
  const h = 30;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const span = max - min || 1;
  const step = w / (data.length - 1);
  const points = data.map((value, index) => {
    const x = index * step;
    const y = h - ((value - min) / span) * (h - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M${points.join(" L")}`;
  const area = `${line} L${w},${h} L0,${h} Z`;
  return (
    <svg className={`cc-spark tone-${tone}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path className="cc-spark-fill" d={area} />
      <path className="cc-spark-line" d={line} />
    </svg>
  );
}

// ============================================================================
// Draggable dashboard layout — per-user, client-only persistence.
//
// Each user can rearrange their Command Center: drag any panel into any slot
// of any row (a row holds up to three side by side) or onto the seam between
// rows to give it a row of its own, and reorder the individual metric cards
// within the Performance and KPI rows (side to side). The layout is saved to
// localStorage keyed by the active user's id, so it lives only on that
// person's device and is NEVER written to the shared company backend — one
// user's layout can't affect anyone else's.
// ============================================================================
type DashScope = "section" | "stats" | "kpis";

const DASH_SECTION_TITLES: Record<string, string> = {
  quick: "Quick Actions",
  stats: "Performance",
  kpis: "Operational KPIs",
  apps: "BuildFlow Apps",
  readiness: "Material Readiness",
  weather: "WeatherIQ",
  conflicts: "Equipment Conflicts",
  inspections: "Upcoming Inspections",
  today: "Today's plan",
  meetings: "Meetings"
};
// Widget-header icons for the HubSpot Home layout. Every panel gets its header from
// DashSection (since 2026-09-15), so every panel has an entry here.
const DASH_SECTION_ICONS: Record<string, typeof Sparkles> = {
  alerts: AlertTriangle,
  approvals: ClipboardCheck,
  recommendations: Lightbulb,
  apps: Grid2X2,
  quick: SlidersHorizontal,
  stats: Gauge,
  kpis: HardHat,
  readiness: Boxes,
  weather: CloudSun,
  conflicts: Wrench,
  inspections: CalendarDays,
  today: CalendarClock,
  meetings: CalendarCheck
};
/* The picker's cards: where each section belongs on the page and one line on what it shows.
   Every id in DASH_LAYOUT_DEFAULT has an entry, and a guard test holds that. */
const DASH_SECTION_GROUPS: Record<string, string> = {
  today: "Planning",
  quick: "Planning",
  alerts: "Attention",
  approvals: "Attention",
  recommendations: "Attention",
  stats: "Performance",
  kpis: "Performance",
  apps: "Apps",
  readiness: "Readiness",
  weather: "Readiness",
  conflicts: "Readiness",
  inspections: "Readiness",
  meetings: "Meetings"
};
const DASH_SECTION_BLURBS: Record<string, string> = {
  today: "The jobs running today, who is on them, and what has no crew yet.",
  quick: "Update progress, look ahead, rebalance a crew, check the weather, build a report.",
  alerts: "DelayIQs, weather and deliveries trending against your projects.",
  approvals: "Field variances waiting on you, with their drift and severity.",
  recommendations: "Early warnings from DelayIQ on jobs trending behind.",
  stats: "Schedule performance, projects on track and labor utilization, week over week.",
  kpis: "Today's jobs, crews scheduled, equipment in use and DelayIQed projects.",
  apps: "The BuildFlow apps in this workspace, and the door to each.",
  readiness: "Materials by status — ready, ordered, waiting, missing — at a glance.",
  weather: "The week's forecast at every job site, and the scheduled work it puts at risk.",
  conflicts: "Equipment assigned to more than one place at once.",
  inspections: "Inspections coming up, by project and status.",
  meetings: "Google Calendar and Outlook meetings, with a live countdown to the next one."
};
const DASH_STAT_DEFAULT = ["st-sched", "st-ontrack", "st-labor"];
const DASH_KPI_DEFAULT = ["kpi-jobs", "kpi-crews", "kpi-equip", "kpi-delayIQs"];
/* ---------------------------------------------------------------------------
   Panel grid. Every panel has a position and a size on a six-column grid, the
   way HubSpot's dashboard editor works: drag one anywhere, resize it from its
   corner, and the rest push out of the way and pack back up. The engine is in
   dashGrid.ts; this is the default arrangement and the per-panel size limits.
   Heights are grid rows of DASH_ROW_UNIT px with DASH_GAP between them.
   ------------------------------------------------------------------------ */
// Two columns by default, the way the reference dashboard is laid out: the
// list panels sit side by side in half-width pairs, and only the two catalogue
// rows (Performance, Apps) run the full width.
const DASH_LAYOUT_DEFAULT: GridItem[] = [
  { id: "today", x: 0, y: 0, w: 3, h: 6 },
  { id: "alerts", x: 3, y: 0, w: 3, h: 4 },
  { id: "recommendations", x: 3, y: 4, w: 3, h: 5 },
  { id: "approvals", x: 0, y: 6, w: 3, h: 6 },
  { id: "quick", x: 0, y: 12, w: 3, h: 4 },
  { id: "stats", x: 0, y: 16, w: 6, h: 5 },
  { id: "kpis", x: 0, y: 21, w: 6, h: 5 },
  { id: "apps", x: 0, y: 26, w: 6, h: 6 },
  { id: "weather", x: 0, y: 32, w: 3, h: 5 },
  { id: "readiness", x: 3, y: 32, w: 3, h: 6 },
  { id: "conflicts", x: 0, y: 37, w: 3, h: 5 },
  { id: "inspections", x: 3, y: 38, w: 3, h: 5 },
  // Meetings takes the full width: its not-connected state is a pitch beside a preview, the
  // way the reference lays it out. A stored board gains it UNDERNEATH (reconcileLayout in
  // dashGrid.ts appends defaults it has not seen), so nobody's saved arrangement moves.
  { id: "meetings", x: 0, y: 43, w: 6, h: 6 }
];
const DASH_PANEL_IDS = DASH_LAYOUT_DEFAULT.map((item) => item.id);
/** Stacked for a phone, the panels read top-down in the order a superintendent needs them. */
const DASH_STACKED_ORDER = [
  "today",
  "quick",
  "kpis",
  "approvals",
  "alerts",
  "recommendations",
  "weather",
  "stats",
  "readiness",
  "conflicts",
  "inspections",
  "meetings",
  "apps"
];
/* "Reset layout" lays every section out full width, one under the next, the way the Schedule
   Status band already spans the page — asked for on 2026-09-15 — in the order a superintendent
   reads them (the phone order above). Heights start from the defaults and then FOLLOW THE
   CONTENT: a stored board normally keeps the heights the person set, but a three-column height
   on a six-column row is mostly air, so this board stays fitted until someone drags or resizes
   a section, at which point it is theirs. */
const DASH_LAYOUT_FULL_WIDTH: GridItem[] = (() => {
  // globalThis.Map: `Map` is the lucide icon in this file
  const heights = new globalThis.Map(DASH_LAYOUT_DEFAULT.map((item) => [item.id, item.h] as const));
  let y = 0;
  return DASH_STACKED_ORDER.filter((id) => heights.has(id)).map((id) => {
    const h = heights.get(id) ?? 4;
    const item: GridItem = { id, x: 0, y, w: DASH_COLS, h };
    y += h;
    return item;
  });
})();
const stackedRank = (id: string) => {
  const index = DASH_STACKED_ORDER.indexOf(id);
  return index === -1 ? DASH_STACKED_ORDER.length : index;
};
/** The metric rows and Quick Actions hold tiles that stop reading below half width. */
const dashPanelLimits = (id: string): GridLimits => ({
  minW: id === "stats" || id === "kpis" || id === "quick" ? 3 : 2,
  minH: 2,
  maxW: DASH_COLS
});

const DASH_RAIL_TITLES: Record<string, string> = {
  approvals: "Pending Approvals",
  alerts: "Project Alerts",
  recommendations: "Recommendations"
};

function readStoredOrder(key: string): string[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((entry) => typeof entry === "string") ? parsed : null;
  } catch {
    return null;
  }
}
function writeStoredOrder(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* ignore quota / private-mode write failures — layout just won't persist */
  }
}
// Merge a saved order with the current default set: keep saved positions for ids
// that still exist, drop any that no longer exist, and append new defaults at the
// end. This keeps a saved layout stable even as the dashboard's contents evolve.
function reconcileOrder(saved: string[] | null, defaults: string[]): string[] {
  if (!saved) return defaults.slice();
  const valid = saved.filter((id) => defaults.includes(id));
  const missing = defaults.filter((id) => !valid.includes(id));
  return [...valid, ...missing];
}
function moveId(ids: string[], dragId: string, overId: string): string[] {
  if (dragId === overId) return ids;
  const from = ids.indexOf(dragId);
  const to = ids.indexOf(overId);
  if (from === -1 || to === -1) return ids;
  const next = ids.slice();
  next.splice(from, 1);
  next.splice(to, 0, dragId);
  return next;
}

function usePersistentOrder(storageKey: string, defaults: string[]) {
  const [order, setOrder] = useState<string[]>(() => reconcileOrder(readStoredOrder(storageKey), defaults));
  // Re-read when the active user (storageKey) changes so each user sees their own layout.
  useEffect(() => {
    setOrder(reconcileOrder(readStoredOrder(storageKey), defaults));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);
  const update = useCallback(
    (next: string[]) => {
      setOrder(next);
      writeStoredOrder(storageKey, next);
    },
    [storageKey]
  );
  const reset = useCallback(() => {
    setOrder(defaults.slice());
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);
  return { order, update, reset };
}

// Only let a drag collide with drop targets in the SAME scope, so dragging a
// metric card never reorders sections (and vice-versa) even though the card
// droppables are nested inside the section droppables.
const dashCollisionDetection: CollisionDetection = (args) => {
  const scope = args.active?.data?.current?.scope as DashScope | undefined;
  const containers = scope
    ? args.droppableContainers.filter((container) => container.data.current?.scope === scope)
    : args.droppableContainers;
  // Pointer-first: a free slot is small next to the panel being dragged, and
  // closestCenter compares the dragged panel's centre, which would sail past it.
  // Fall back to closestCenter when the pointer is over no target at all.
  const scoped = { ...args, droppableContainers: containers };
  const under = pointerWithin(scoped);
  return under.length > 0 ? under : closestCenter(scoped);
};

/** `iso` moved by whole days, on the calendar rather than the clock. */
const shiftIsoDays = (iso: string, days: number) => {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * A Performance tile's week over week: today's value against last week's
 * reading, with the consecutive weekly readings before that as a line. A week
 * without a reading ends the line — nothing is interpolated — and without last
 * week's reading the tile shows its value alone.
 */
function weeklyTrend(
  history: ScheduleWeekReading[] | undefined,
  weekOf: string | undefined,
  measure: (reading: ScheduleWeekReading) => number | null,
  current: number
): { delta: number; spark: number[] } | null {
  if (!history || !weekOf) return null;
  const byWeek = new globalThis.Map(history.map((reading) => [reading.weekOf, measure(reading)]));
  const prior: number[] = [];
  for (let week = shiftIsoDays(weekOf, -7); prior.length < 8; week = shiftIsoDays(week, -7)) {
    const value = byWeek.get(week);
    if (typeof value !== "number") break;
    prior.unshift(value);
  }
  if (prior.length === 0) return null;
  return { delta: current - prior[prior.length - 1], spark: [...prior, current] };
}

/** The tile fields a trend fills in — none when there is nothing honest to compare against. */
function tileTrend(trend: { delta: number; spark: number[] } | null, unit: "pts" | ""): Pick<CcStatItem, "trend" | "delta" | "spark"> {
  if (!trend) return {};
  const { delta, spark } = trend;
  if (delta === 0) return { trend: "flat", delta: "Held vs last week", spark };
  return {
    trend: delta > 0 ? "up" : "down",
    delta: `${delta > 0 ? "+" : "−"}${Math.abs(delta)}${unit ? ` ${unit}` : ""} vs last week`,
    spark
  };
}

type CcStatItem = {
  id: string;
  icon: typeof Gauge;
  tone: CcTone;
  label: string;
  value: string;
  small: string;
  /* trend, delta and spark are optional: a tile with no history shows the value alone
     rather than a typed-in trend */
  trend?: "up" | "down" | "flag" | "flat";
  delta?: string;
  note?: string;
  spark?: number[];
};
type CcKpiItem = {
  id: string;
  icon: typeof HardHat;
  tone: string;
  label: string;
  value: number;
  delta: string;
  feed: DashboardFeedKey;
};

// A whole dashboard section (full-width block). Draggable only from its grip
// handle so the interactive content inside stays clickable; droppable anywhere.
// Smooth reorder motion shared by every draggable dashboard element: neighbours
// glide out of the way and dropped items settle with the same easeOut curve.
const DASH_SORT_TRANSITION = { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

// Drop settle for the floating ghost — same curve as the neighbours' reflow. Its distance is
// dnd-kit's, measured on screen and played inside the zoomed shell, so the keyframes divide it back.
const DASH_DROP_ANIMATION = { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)", keyframes: unzoomDropFlight };

// Inline style from a useSortable result. Because a DragOverlay hosts the
// lifted widget, the widget itself stays in the flow as a placeholder and
// (like its neighbours) glides to wherever it will land.
function dashSortableStyle(transform: Transform | null, transition: string | undefined): CSSProperties {
  return {
    transform: transform ? CSS.Transform.toString(transform) : undefined,
    transition
  };
}

// HubSpot dashboard-style drag: the lifted widget rides the pointer as a
// pixel-accurate ghost. The DragOverlay hosts a static DOM clone of the source
// widget (found by its data-dash-drag-id), so the real widget can remain in
// the layout as the dashed placeholder that marks the drop slot.
function DashDragGhost({ activeId }: { activeId: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const source = document.querySelector<HTMLElement>(`[data-dash-drag-id="${activeId}"]`);
    if (!source) return;
    const clone = source.cloneNode(true) as HTMLElement;
    clone.classList.remove("is-dragging");
    clone.removeAttribute("data-dash-drag-id");
    clone.removeAttribute("id");
    clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    clone.setAttribute("aria-hidden", "true");
    // the source may carry a mid-drag transform / a drop-animation opacity — the ghost never should
    clone.style.transform = "none";
    clone.style.transition = "none";
    clone.style.opacity = "1";
    clone.style.visibility = "visible";
    host.replaceChildren(clone);
    return () => host.replaceChildren();
  }, [activeId]);
  return <div ref={hostRef} className="dash-ghost" />;
}

// Lives inside the DndContext: hosts the ghost and mirrors the active drag onto
// the page (`is-rearranging`). Both read dnd-kit's own `active` state rather
// than the start/end callbacks — a drag cancelled before its start commits
// (e.g. the tab is hidden mid-pickup) resets dnd-kit without firing onDragEnd
// or onDragCancel, which would otherwise leave the page stuck in drag mode.
function DashDragLayer({ onActiveChange }: { onActiveChange: (id: string | null) => void }) {
  const { active, activeNodeRect } = useDndContext();
  const activeId = active ? String(active.id) : null;
  /* The widget's box as it was picked up, which is where the ghost is placed. dnd-kit's own
     `active.rect` is the OVERLAY's box once there is an overlay, which would move the ghost out
     from under the hand; and the placement itself is divided by the shell's zoom (dragZoom.ts). */
  const pickedUpFrom = useRef<ClientRect | null>(null);
  if (!activeId) pickedUpFrom.current = null;
  else if (activeNodeRect && !pickedUpFrom.current) pickedUpFrom.current = activeNodeRect;
  useEffect(() => {
    onActiveChange(activeId);
  }, [activeId, onActiveChange]);
  return (
    <DragOverlay dropAnimation={DASH_DROP_ANIMATION} style={unzoomOverlay(pickedUpFrom.current)}>
      {activeId ? <DashDragGhost activeId={activeId} /> : null}
    </DragOverlay>
  );
}

/**
 * One board panel. Every panel renders the SAME header — an icon, the title, and an optional
 * control on the right — because the ask of 2026-09-15 was that each box look exactly like the
 * others, on monday.com's card. Four panels (alerts, approvals, recommendations, apps) used to
 * draw their own heading row inside the body; their right-hand controls arrive as `action`
 * now and the heading itself is DashSection's, so there is one title row and not three.
 */
// A single Performance stat card — the whole card is draggable (side to side).
function DashStatCard({ stat, editable = true }: { stat: CcStatItem; editable?: boolean }) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: stat.id,
    data: { scope: "stats" },
    transition: DASH_SORT_TRANSITION,
    // a card moves only while the board is being customized, like the panels around it
    disabled: !editable
  });
  const Icon = stat.icon;
  const TrendIcon =
    stat.trend === "down" ? TrendingDown : stat.trend === "flag" ? AlertTriangle : stat.trend === "flat" ? Minus : TrendingUp;
  return (
    <article
      ref={setNodeRef}
      style={dashSortableStyle(transform, transition)}
      className={`cc-stat dash-card${isDragging ? " is-dragging" : ""}`}
      data-dash-drag-id={stat.id}
      {...listeners}
    >
      <div className="cc-stat-top">
        <span className={`cc-stat-ico tone-${stat.tone}`}>
          <Icon />
        </span>
        <span className="cc-stat-label">{stat.label}</span>
      </div>
      <div className="cc-stat-mid">
        <span className="cc-stat-value">
          <AnimatedFigure text={stat.value} />
          {stat.small && <small> {stat.small}</small>}
        </span>
        {stat.spark && stat.spark.length > 1 && <Sparkline data={stat.spark} tone={stat.tone} />}
      </div>
      {(stat.delta || stat.note) && (
        <div className="cc-stat-foot">
          {stat.delta && (
            <span className={`cc-trend ${stat.trend ?? "up"}`}>
              <TrendIcon />
              {stat.delta}
            </span>
          )}
          {stat.note && <span className="cc-stat-note">{stat.note}</span>}
        </div>
      )}
    </article>
  );
}

// A single Operational KPI card — the whole card is draggable (side to side);
// a click (no drag) still opens its detail feed.
function DashKpiCard({
  kpi,
  active,
  onOpen,
  editable = true
}: {
  kpi: CcKpiItem;
  active: boolean;
  onOpen: () => void;
  editable?: boolean;
}) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: kpi.id,
    data: { scope: "kpis" },
    transition: DASH_SORT_TRANSITION,
    disabled: !editable
  });
  return (
    <div
      ref={setNodeRef}
      style={dashSortableStyle(transform, transition)}
      className={`dash-card dash-kpi${isDragging ? " is-dragging" : ""}`}
      data-dash-drag-id={kpi.id}
      {...listeners}
    >
      <DxTilt>
        <KpiCard
          icon={kpi.icon}
          tone={kpi.tone}
          label={kpi.label}
          value={kpi.value}
          delta={kpi.delta}
          active={active}
          controlsId="dashboard-kpi-feed"
          onClick={onOpen}
        />
      </DxTilt>
    </div>
  );
}

/** The Dashboard's shape — greeting bar, status strip, the default two-column board — with nothing in it yet. */
function DashboardSkeleton() {
  return (
    <div className="dash-rx hs-home dash-skeleton" role="status" aria-label="Loading your dashboard" aria-busy="true">
      <div className="dx-inner">
        <div className="dash-skel-head">
          <span className="dash-skel-line w-40" />
          <span className="dash-skel-line w-64 tall" />
          <span className="dash-skel-line w-52" />
        </div>
        <div className="dash-skel-strip" />
        <div className="dash-skel-board">
          {DASH_LAYOUT_DEFAULT.map((item) => (
            <div
              key={item.id}
              className="dash-skel-block"
              style={{ gridColumn: `${item.x + 1} / span ${item.w}`, gridRow: `${item.y + 1} / span ${item.h}` }}
            >
              <span className="dash-skel-line w-40" />
              <span className="dash-skel-line w-80" />
              <span className="dash-skel-line w-64" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Dashboard({
  data,
  activeUser,
  setPage,
  reload,
  onOpenBilling,
  selectedBusinessType,
  selectedPlanId,
  selectedProductIds,
  panelFocus,
  workspaces = null,
  onSwitchWorkspace,
  onCreateWorkspace,
  workspaceBusy = false,
  workspaceError = null,
  onOpenSearch,
  news
}: {
  /** The new look's card with the newest updates (updates/WhatsNew.tsx). */
  news?: ReactNode;
  /** The ⌘K search, for the new look's big bar (look/Hero.tsx). */
  onOpenSearch?: () => void;
  /** Opens Settings › Billing; the dashboard shows the way there when a trial has ended. */
  onOpenBilling?: () => void;
  data: BootstrapPayload;
  activeUser: { id: string };
  setPage: (page: Page) => void;
  reload: () => Promise<void>;
  selectedBusinessType: BusinessTypeId | "";
  selectedPlanId: ProductPlanId | "";
  selectedProductIds: OnboardingProductId[];
  /** A notification pointed at a panel on this board (weather, inspections). */
  panelFocus?: { id: string; nonce: number } | null;
  /** The person's workspaces for the switcher (2026-09-15); null until loaded, or when the server has none to offer. */
  workspaces?: WorkspacesPayload | null;
  onSwitchWorkspace?: (id: string) => Promise<boolean | void> | boolean | void;
  onCreateWorkspace?: () => Promise<boolean | void> | boolean | void;
  workspaceBusy?: boolean;
  workspaceError?: string | null;
}) {
  const [activeFeed, setActiveFeed] = useState<DashboardFeedKey | null>(null);
  /* "Customize": the explicit mode for rearranging the board — drag by the grip, resize from
     the corner, hide from the corner, put hidden panels back from the chips. Removed 2026-09-14
     at the user's request; asked back 2026-09-15, this time as the button UNDER Reset layout. */
  const [customizing, setCustomizing] = useState(false);
  /* "+": the Add-a-section drawer. A section hidden from Customize waits there until it is
     wanted again; adding one puts it back on the board and lights it, so the eye lands on it. */
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addedFocus, setAddedFocus] = useState<{ id: string; nonce: number } | null>(null);
  const [approvalView, setApprovalView] = useState<"open" | "resolved">("open");
  // Accept / Reject go to the server; an unresolved variance is the safe failure.
  const [resolvingVarianceId, setResolvingVarianceId] = useState<string | null>(null);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  async function resolveApproval(id: string, decision: "accept" | "reject") {
    if (resolvingVarianceId) return;
    setResolvingVarianceId(id);
    setApprovalError(null);
    try {
      if (decision === "accept") await acceptVariance(id, data.activeUser.id);
      else await rejectVariance(id, data.activeUser.id);
      await reload();
    } catch (error) {
      setApprovalError(`Could not ${decision} it: ${error instanceof Error ? error.message : "the request failed"}. Nothing changed.`);
    } finally {
      setResolvingVarianceId(null);
    }
  }
  // Early warnings: jobs trending behind and what they push. Read-only on the server.
  const [earlyWarning, setEarlyWarning] = useState<EarlyWarningPayload | null>(null);
  const [earlyWarningState, setEarlyWarningState] = useState<"loading" | "ready" | "failed">("loading");
  const [earlyWarningTick, setEarlyWarningTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setEarlyWarningState("loading");
    fetchDelayEarlyWarning()
      .then((payload) => {
        if (cancelled) return;
        setEarlyWarning(payload);
        setEarlyWarningState("ready");
      })
      .catch(() => {
        if (!cancelled) setEarlyWarningState("failed");
      });
    return () => {
      cancelled = true;
    };
  }, [earlyWarningTick, data.jobs.length, data.assignments.length]);
  // This week's and earlier weeks' readings, for the Performance tiles' trends.
  // The endpoint writes this week's reading on its first request, so the tiles
  // and the status band share one measurement.
  const [scheduleStatus, setScheduleStatus] = useState<ScheduleStatusResponse | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchScheduleStatus()
      .then((payload) => {
        if (!cancelled) setScheduleStatus(payload);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [data.jobs.length, data.projects.length]);
  // the announcement stays dismissed on this device once it is closed
  const [promoOpen, setPromoOpen] = useState(() => {
    if (!announcementIsLive(dashboardToday)) return false;
    try {
      return localStorage.getItem("bf:home:promo:gantt") !== "dismissed";
    } catch {
      return true;
    }
  });
  const dismissPromo = () => {
    setPromoOpen(false);
    try {
      localStorage.setItem("bf:home:promo:gantt", "dismissed");
    } catch {
      /* private mode: it just comes back next visit */
    }
  };
  // Below tablet width the board stacks and cannot be rearranged, so the
  // Customize and Reset controls have nothing to do and are not shown.
  const [stackedBoard, setStackedBoard] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(max-width: 900px)");
    const apply = () => setStackedBoard(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  // id of the widget currently being dragged — mirrored from dnd-kit by DashDragLayer
  const [dashActiveId, setDashActiveId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const rises = useRises(".ss-band, .dash-board > *");

  // Per-user, drag-to-rearrange layout. Keyed by the active user's id so the
  // arrangement is saved only on this user's device (localStorage), never to the
  // shared company data.
  const panelLayout = usePersistentLayout(`bf:dash:layout:${activeUser.id}`, DASH_LAYOUT_DEFAULT, DASH_LAYOUT_FULL_WIDTH, {
    limits: dashPanelLimits,
    settingKey: "dash:layout"
  });
  // true while a panel is being moved or resized on the board
  const [boardEditing, setBoardEditing] = useState(false);
  const statLayout = usePersistentOrder(`bf:dash:stats:${activeUser.id}`, DASH_STAT_DEFAULT);
  const kpiLayout = usePersistentOrder(`bf:dash:kpis:${activeUser.id}`, DASH_KPI_DEFAULT);
  const dragSensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  // Cursor parallax for the aurora background + cursor tint (matches welcome page). The new look hides both, see useHudMotion.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || lookOn()) return;
    let raf = 0;
    const handleMove = (event: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const nx = event.clientX / window.innerWidth;
        const ny = event.clientY / window.innerHeight;
        root.style.setProperty("--mx", `${event.clientX}px`);
        root.style.setProperty("--my", `${event.clientY}px`);
        root.style.setProperty("--px", `${(nx - 0.5) * 2}`);
        root.style.setProperty("--py", `${(ny - 0.5) * 2}`);
      });
    };
    window.addEventListener("pointermove", handleMove);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Scroll reveals. Progressive enhancement: `dx-ready` turns on the hidden
  // start state only once JS runs, so content is never stuck invisible.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.classList.add("dx-ready");
    const targets = root.querySelectorAll("[data-reveal], [data-reveal-stagger]");
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Reduced motion, or no IntersectionObserver: nothing to wait for, so a target
    // shows the moment it is found — the ones here now and, through the watcher
    // below, the ones that mount later. (This path used to return before the
    // watcher, which left the status band invisible for reduced-motion readers.)
    const observer =
      reduce || typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries, io) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  entry.target.classList.add("in");
                  io.unobserve(entry.target);
                }
              });
            },
            { threshold: 0.12, rootMargin: "0px 0px -5% 0px" }
          );
    const reveal = (el: Element) => {
      if (observer) observer.observe(el);
      else el.classList.add("in");
    };
    targets.forEach(reveal);
    // Panels that mount after their own fetch resolves — the schedule status
    // band is one — miss that first query, and without this they stay at
    // opacity 0 for the life of the page. Reveal targets as they arrive.
    const watch = (node: Node) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.matches("[data-reveal], [data-reveal-stagger]")) reveal(node);
      node.querySelectorAll("[data-reveal], [data-reveal-stagger]").forEach(reveal);
    };
    const mutations = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach(watch)));
    mutations.observe(root, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer?.disconnect();
    };
  }, []);

  const todaysJobs = jobsActiveOnDate(data.jobs, dashboardToday);
  const lastWeekJobs = jobsActiveOnDate(data.jobs, dashboardLastWeekSameDay);
  const todaysAssignments = data.assignments.filter((assignment) => assignment.date === dashboardToday);
  const lastWeekAssignments = data.assignments.filter((assignment) => assignment.date === dashboardLastWeekSameDay);
  const todaysCrewIds = new Set(todaysAssignments.map((assignment) => assignment.crewId));
  const lastWeekCrewIds = new Set(lastWeekAssignments.map((assignment) => assignment.crewId));
  const todaysCrews = data.crews.filter((crew) => todaysCrewIds.has(crew.id));
  const todaysCrewNames = todaysCrews.map((crew) => crew.name);
  const equipmentInUse = data.equipment.filter((item) => item.status === "In Use");
  const delayIQedProjects = data.projects.filter((project) => project.status === "DelayIQed");
  const lastWeekDelayIQedProjectIds = new Set(
    data.delayIQs
      .filter(
        (delayIQ) =>
          delayIQ.status !== "Resolved" && delayIQ.reportedAt >= shiftDate(weekDays[0].date, -7) && delayIQ.reportedAt < weekDays[0].date
      )
      .map((delayIQ) => delayIQ.projectId)
  );
  const materialCounts = materialReadiness(data);
  const selectedPlanName = selectedPlanId ? planById[selectedPlanId].name : "";
  const selectedProductsText = selectedProductLabels(selectedProductIds).join(", ");
  const dashboardFeeds: Record<DashboardFeedKey, DashboardFeed> = {
    jobs: {
      title: "Today's Jobs",
      summary: `${todaysJobs.length} ${pluralizeDashboardLabel(todaysJobs.length, "job")} active on ${formatScheduleDate(dashboardToday)}. ${compareDashboardCounts(todaysJobs.length, lastWeekJobs.length, "last week")}.`,
      items: todaysJobs.map((job) => ({
        id: job.id,
        title: job.name,
        detail: [job.phase, `${job.startTime} - ${job.endTime}`, job.location].filter(isText).join(" · "),
        badge: job.status
      }))
    },
    crews: {
      title: "Crews Scheduled Today",
      summary: `${todaysCrewIds.size} ${pluralizeDashboardLabel(todaysCrewIds.size, "crew", "crews")} assigned today. ${compareDashboardCounts(todaysCrewIds.size, lastWeekCrewIds.size, "last week")}.`,
      items: todaysCrews.map((crew) => {
        const assignedJobNames = todaysAssignments
          .filter((assignment) => assignment.crewId === crew.id)
          .map((assignment) => data.jobs.find((job) => job.id === assignment.jobId)?.name)
          .filter(isText);

        return {
          id: crew.id,
          title: crew.name,
          detail: `${crew.lead} · ${summarizeDashboardFeed(assignedJobNames, "No assigned jobs listed")}`,
          badge: crew.status
        };
      })
    },
    equipment: {
      title: "Equipment In Use",
      summary: `${equipmentInUse.length} ${pluralizeDashboardLabel(equipmentInUse.length, "asset")} in use. ${fleetPercent(equipmentInUse.length, data.equipment.length)} of fleet committed.`,
      items: equipmentInUse.map((item) => {
        const assignedProject = item.assignedTo ? projectName(data, item.assignedTo) : "Unassigned";
        const currentJob = item.assignedTo ? activeJobForProject(data, item.assignedTo) : undefined;

        return {
          id: item.id,
          title: item.name,
          detail: [item.type, assignedProject, currentJob?.phase].filter(isText).join(" · "),
          badge: item.status
        };
      })
    },
    delayIQs: {
      title: "DelayIQed Projects",
      summary: `${delayIQedProjects.length} ${pluralizeDashboardLabel(delayIQedProjects.length, "project")} delayIQed. ${compareDashboardCounts(delayIQedProjects.length, lastWeekDelayIQedProjectIds.size, "last week")}.`,
      items: delayIQedProjects.map((project) => {
        const activeDelayIQ = data.delayIQs.find((delayIQ) => delayIQ.projectId === project.id && delayIQ.status !== "Resolved");
        const delayIQDetail = activeDelayIQ ? `${activeDelayIQ.title} · ${activeDelayIQ.impactDays} day impact` : project.scheduleHealth;

        return {
          id: project.id,
          title: project.name,
          detail: `${project.location} · ${delayIQDetail}`,
          badge: project.status
        };
      })
    }
  };
  const selectedFeed = activeFeed ? dashboardFeeds[activeFeed] : undefined;

  // ---- Command Center — reference-style panels, derived from live data ----
  const projectsTotal = data.projects.length;
  const onTrackCount = data.projects.filter(
    (project) => project.scheduleHealth === "On Track" || project.scheduleHealth === "Complete"
  ).length;
  const schedulePerf = projectsTotal ? Math.round((onTrackCount / projectsTotal) * 100) : 0;
  const avgUtilization = data.crews.length
    ? Math.round(data.crews.reduce((sum, crew) => sum + crew.utilization, 0) / data.crews.length)
    : 0;
  const openDelayIQs = data.delayIQs.filter((delayIQ) => delayIQ.status !== "Resolved");
  const shortMaterials = data.materials.filter((material) => material.status === "Missing" || material.status === "Waiting on Delivery");

  // Headline values are computed from today's data. The delta and the line on a
  // tile come from the weekly readings the status endpoint keeps, and only once
  // last week has one — a tile with no history shows its value alone.
  const trendOf = (measure: (reading: ScheduleWeekReading) => number | null, current: number, unit: "pts" | "") =>
    tileTrend(weeklyTrend(scheduleStatus?.history, scheduleStatus?.weekOf, measure, current), unit);
  const ccStats: CcStatItem[] = [
    {
      id: "st-sched",
      icon: Gauge,
      tone: "blue" as CcTone,
      label: "Schedule Performance",
      value: `${schedulePerf}%`,
      small: "",
      note: "of projects on track",
      ...trendOf(
        (reading) =>
          reading.onTrackProjects != null && reading.projects ? Math.round((reading.onTrackProjects / reading.projects) * 100) : null,
        schedulePerf,
        "pts"
      )
    },
    {
      id: "st-ontrack",
      icon: CheckCircle2,
      tone: "green" as CcTone,
      label: "Projects On Track",
      value: `${onTrackCount}`,
      small: `of ${projectsTotal}`,
      note: "by schedule health",
      ...trendOf((reading) => reading.onTrackProjects, onTrackCount, "")
    },
    {
      id: "st-labor",
      icon: HardHat,
      tone: "amber" as CcTone,
      label: "Labor Utilization",
      value: `${avgUtilization}%`,
      small: "",
      note: "average across crews",
      ...trendOf((reading) => reading.crewUtilization, avgUtilization, "pts")
    }
  ];

  const ccApps: Array<{ id: string; icon: typeof Gauge; tone: CcTone; name: string; desc: string; page: Page; view?: InventoryView }> = [
    {
      id: "app-schedule",
      icon: Gauge,
      tone: "blue",
      name: "Schedule Intelligence",
      desc: "Lookahead and risk detection.",
      page: "schedule"
    },
    { id: "app-crew", icon: Users, tone: "green", name: "Crew Planner", desc: "Optimize crew allocation and demand.", page: "crews" },
    {
      id: "app-material",
      icon: Boxes,
      tone: "amber",
      name: "Material Navigator",
      desc: "Every material line and where it stands.",
      page: "inventory",
      view: "materials"
    },
    {
      id: "app-field",
      icon: ImagePlus,
      tone: "violet",
      name: "Field Insights",
      desc: "Daily logs, photos, and field summaries.",
      page: "field"
    },
    { id: "app-cost", icon: DollarSign, tone: "orange", name: "Cost Analyzer", desc: "Monitor budgets and cost trends.", page: "reports" }
  ];

  const ccKpis: CcKpiItem[] = [
    {
      id: "kpi-jobs",
      icon: HardHat,
      tone: "orange",
      label: "Today's Jobs",
      value: todaysJobs.length,
      delta: `${summarizeDashboardFeed(
        todaysJobs.map((job) => job.name),
        "No jobs scheduled today"
      )} · ${compareDashboardCounts(todaysJobs.length, lastWeekJobs.length, "last week")}`,
      feed: "jobs"
    },
    {
      id: "kpi-crews",
      icon: Users,
      tone: "blue",
      label: "Crews Scheduled Today",
      value: todaysCrewIds.size,
      delta: `${summarizeDashboardFeed(todaysCrewNames, "No crews scheduled today")} · ${compareDashboardCounts(todaysCrewIds.size, lastWeekCrewIds.size, "last week")}`,
      feed: "crews"
    },
    {
      id: "kpi-equip",
      icon: Wrench,
      tone: "yellow",
      label: "Equipment In Use",
      value: equipmentInUse.length,
      delta: `${summarizeDashboardFeed(
        equipmentInUse.map((item) => item.name),
        "No equipment currently in use"
      )} · ${fleetPercent(equipmentInUse.length, data.equipment.length)} of fleet`,
      feed: "equipment"
    },
    {
      id: "kpi-delayIQs",
      icon: AlertTriangle,
      tone: "red",
      label: "DelayIQed Projects",
      value: delayIQedProjects.length,
      delta: `${summarizeDashboardFeed(
        delayIQedProjects.map((project) => project.name),
        "No delayIQed projects"
      )} · ${compareDashboardCounts(delayIQedProjects.length, lastWeekDelayIQedProjectIds.size, "last week")}`,
      feed: "delayIQs"
    }
  ];

  // Pending Approvals are the field variances a PM still has to decide on.
  const approvalRow = (variance: ScheduleVariance) => {
    const job = data.jobs.find((item) => item.id === variance.jobId);
    const drift = Math.abs(variance.varianceDays);
    const late = variance.varianceDays > 0;
    return {
      id: variance.id,
      title: job?.phase ?? job?.name ?? "Unknown job",
      meta: `${weatherApprovalPrefix(variance)}${projectName(data, variance.projectId)} · ${variance.severity} severity${
        variance.proposal.criticalPath ? " · critical path" : ""
      }`,
      side: drift === 0 ? "On plan" : `${late ? "+" : "−"}${drift} working day${drift === 1 ? "" : "s"}`,
      at: variance.status === "pending" ? variance.detectedAt : (variance.resolvedAt ?? variance.detectedAt),
      status: variance.status,
      severity: variance.severity
    };
  };
  const ccOpenApprovals = data.variances
    .filter((variance) => variance.status === "pending")
    .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
    .map(approvalRow);
  const ccResolvedApprovals = data.variances
    .filter((variance) => variance.status !== "pending")
    .sort((a, b) => (b.resolvedAt ?? b.detectedAt).localeCompare(a.resolvedAt ?? a.detectedAt))
    .slice(0, 12)
    .map(approvalRow);
  const ccApprovals = approvalView === "open" ? ccOpenApprovals : ccResolvedApprovals;

  // Recent activity: the latest field reports, newest first.
  const ccRecentActivity = [...data.fieldUpdates]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 4)
    .map((update) => {
      const author = data.users.find((user) => user.id === update.userId);
      return {
        id: update.id,
        initials: author?.avatar ?? (author?.name ?? "Field").slice(0, 2).toUpperCase(),
        text: `${author?.name ?? "Field crew"} · ${update.message}`,
        tag: update.status
      };
    });

  const ccAlerts: Array<{ id: string; icon: typeof AlertTriangle; tone: CcTone; title: string; meta: string; at: string }> = [];
  openDelayIQs.slice(0, 1).forEach((delayIQ) =>
    ccAlerts.push({
      id: `al-${delayIQ.id}`,
      icon: AlertTriangle,
      tone: "red",
      title: delayIQ.title,
      meta: `${projectName(data, delayIQ.projectId)} · ${delayIQ.impactDays} day impact`,
      at: delayIQ.reportedAt
    })
  );
  data.weatherAlerts.slice(0, 1).forEach((alert) =>
    ccAlerts.push({
      id: `al-${alert.id}`,
      icon: CloudSun,
      tone: "amber",
      title: "Weather delayIQ expected",
      meta: `${alert.projectId ? projectName(data, alert.projectId) : "All sites"} · ${alert.title}`,
      at: alert.startsAt
    })
  );
  shortMaterials.slice(0, 1).forEach((material) =>
    ccAlerts.push({
      id: `al-${material.id}`,
      icon: Truck,
      tone: "blue",
      title: "Material delivery delayIQed",
      meta: `${material.name} · ${projectName(data, material.projectId)}`,
      at: material.deliveryDate
    })
  );

  // Recommendations are the early warnings: jobs trending behind and the trades they push.
  const ccRecommendations = (earlyWarning?.risks ?? []).slice(0, 4).map((risk: DelayRisk) => {
    const pushes = risk.downstream.slice(0, 2).map((item) => item.jobName);
    const more = risk.downstream.length - pushes.length;
    const behind = `${risk.varianceDays} working day${risk.varianceDays === 1 ? "" : "s"} ${
      risk.kind === "overdue_start" ? "late to start" : "behind pace"
    }`;
    return {
      id: `rec-${risk.jobId}`,
      icon: risk.onCriticalPath ? AlertTriangle : TrendingUp,
      severity: risk.severity,
      title: risk.jobName === projectName(data, risk.projectId) ? risk.jobName : `${risk.jobName} — ${projectName(data, risk.projectId)}`,
      meta: pushes.length ? `${behind} · pushes ${pushes.join(", ")}${more > 0 ? ` +${more}` : ""}` : behind,
      page: "delayIQs" as Page
    };
  });

  const ccQuickActions: Array<{ id: string; icon: typeof RefreshCcw; label: string; page?: Page }> = [
    { id: "qa-progress", icon: RefreshCcw, label: "Update Progress", page: "field" },
    { id: "qa-lookahead", icon: TrendingUp, label: "Look Ahead", page: "schedule" },
    { id: "qa-rebalance", icon: Users, label: "Rebalance Crew", page: "crews" },
    { id: "qa-weather", icon: CloudSun, label: "Check Weather" },
    { id: "qa-report", icon: FileText, label: "Create Report", page: "reports" }
  ];

  const ccStatsById = Object.fromEntries(ccStats.map((stat) => [stat.id, stat])) as Record<string, CcStatItem>;
  const ccKpisById = Object.fromEntries(ccKpis.map((kpi) => [kpi.id, kpi])) as Record<string, CcKpiItem>;

  // Commit a reorder when a drag settles. Only reorders within the dragged item's
  // own scope (main section, stat card, kpi card, or side-rail panel); per-user.
  const handleDashDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const scope = active.data.current?.scope as DashScope | undefined;
    if (!scope || over.data.current?.scope !== scope) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (scope === "stats") statLayout.update(moveId(statLayout.order, activeId, overId));
    else if (scope === "kpis") kpiLayout.update(moveId(kpiLayout.order, activeId, overId));
  };
  /** Bring a section into view, back on the board first if it was removed. */
  const focusSection = (id: string) => {
    panelLayout.show(id);
    setAddedFocus({ id, nonce: Date.now() + Math.random() });
  };
  const resetDashLayout = () => {
    panelLayout.reset();
    statLayout.reset();
    kpiLayout.reset();
  };

  // Body JSX for each reorderable section, looked up by id when rendering the
  // (user-ordered) section list.
  const sectionBodies: Record<string, ReactNode> = {
    // Google Calendar / Outlook. The panel fetches its own status and events, so the
    // Dashboard hands it nothing — see MeetingsPanel.tsx for what has to be registered
    // with each provider before it can connect.
    meetings: <MeetingsPanel />,
    quick: (
      <div className="cc-quick" data-reveal>
        {ccQuickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              className="cc-quick-btn"
              onClick={() => {
                if (action.page) {
                  setPage(action.page);
                  return;
                }
                // the week's forecast is a section of this board: put it back if it was removed, then go to it
                if (action.id === "qa-weather") focusSection("weather");
              }}
            >
              <Icon size={16} />
              {action.label}
            </button>
          );
        })}
        {/* APPROVED: this control has no handler and never had one. It stays
            rendered, because removing it would remove the affordance's place in the
            layout, but it stops promising an action. */}
        <button type="button" className="cc-quick-btn" disabled aria-disabled="true" title="More quick actions are coming">
          <SlidersHorizontal size={16} />
          More
        </button>
      </div>
    ),
    stats: (
      <SortableContext items={statLayout.order} strategy={rectSortingStrategy}>
        <div className="cc-stat-grid" data-reveal-stagger>
          {statLayout.order.map((id) => {
            const stat = ccStatsById[id];
            return stat ? <DashStatCard key={id} stat={stat} editable={customizing} /> : null;
          })}
        </div>
      </SortableContext>
    ),
    kpis: (
      <>
        <SortableContext items={kpiLayout.order} strategy={rectSortingStrategy}>
          <div className="kpi-grid" data-reveal-stagger>
            {kpiLayout.order.map((id) => {
              const kpi = ccKpisById[id];
              return kpi ? (
                <DashKpiCard
                  key={id}
                  kpi={kpi}
                  editable={customizing}
                  active={activeFeed === kpi.feed}
                  onOpen={() => setActiveFeed((current) => (current === kpi.feed ? null : kpi.feed))}
                />
              ) : null;
            })}
          </div>
        </SortableContext>
        {selectedFeed && <DashboardFeedPanel feed={selectedFeed} onClose={() => setActiveFeed(null)} />}
      </>
    ),
    apps: (
      <section data-reveal>
        <div className="cc-apps-grid">
          {ccApps.map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                type="button"
                className="cc-app"
                onClick={() => {
                  if (app.view) requestInventoryView(app.view);
                  setPage(app.page);
                }}
              >
                <span className={`cc-app-ico tone-${app.tone}`}>
                  <Icon size={21} />
                </span>
                <h3>{app.name}</h3>
                <p>{app.desc}</p>
                <span className="cc-app-badge">Active</span>
              </button>
            );
          })}
          {/* APPROVED: no handler, same treatment as Quick Actions "More". */}
          <button type="button" className="cc-app add" disabled aria-disabled="true" title="Adding apps is coming">
            <Plus size={22} />
            <span>Add App</span>
          </button>
        </div>
      </section>
    ),
    readiness: (
      <div className="cc-legacy-panel">
        {materialCounts.length > 0 ? (
          <div className="chart-row">
            <Suspense fallback={<div style={{ width: "48%", height: 190 }} aria-hidden="true" />}>
              <DonutChart data={materialCounts} width="48%" height={190} innerRadius="44%" outerRadius="82%" paddingAngle={1} />
            </Suspense>
            <div className="legend-list">
              {materialCounts.map((item) => (
                <span key={item.name}>
                  <i style={{ backgroundColor: item.color }} />
                  {item.name}
                  <strong>{item.value}</strong>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <InlineEmptyState
            icon={Boxes}
            title="No materials added yet"
            detail="Add materials after creating a project to track readiness."
          />
        )}
        <button
          type="button"
          className="cc-link cc-legacy-more"
          aria-label="View all materials"
          onClick={() => {
            requestInventoryView("materials");
            setPage("inventory");
          }}
        >
          View all
        </button>
      </div>
    ),
    // WeatherIQ (2026-09-23): the week's forecast at every job site, read by the section itself
    // (weather/WeatherIQPanel.tsx), in the place of Weather Impact and under its id
    weather: <WeatherIQPanel data={data} today={dashboardToday} reload={reload} />,
    conflicts: (
      <div className="cc-legacy-panel">
        {data.equipment.filter((item) => item.status !== "Available").length > 0 ? (
          data.equipment
            .filter((item) => item.status !== "Available")
            .slice(0, 3)
            .map((item) => (
              <ResourceRow key={item.id} icon={Wrench} title={item.name} detail={`${item.type} assigned`} badge={item.status} />
            ))
        ) : (
          <InlineEmptyState
            icon={Wrench}
            title="No equipment conflicts yet"
            detail="Equipment assignments will appear after assets are added."
          />
        )}
        <button
          type="button"
          className="cc-link cc-legacy-more"
          aria-label="View all equipment"
          onClick={() => {
            requestInventoryView("equipment");
            setPage("inventory");
          }}
        >
          View all
        </button>
      </div>
    ),
    today: (() => {
      // every crew on today's board with its jobs in start-time order, then
      // the active jobs nobody is on yet
      // `Map` is the lucide icon in this file; the collection lives on globalThis
      const jobById = new globalThis.Map<string, Job>(data.jobs.map((job) => [job.id, job]));
      const groups = todaysCrews
        .map((crew) => ({
          crew,
          jobs: todaysAssignments
            .filter((assignment) => assignment.crewId === crew.id)
            .map((assignment) => jobById.get(assignment.jobId))
            .filter((job): job is Job => Boolean(job))
            .sort((a, b) => clockMinutes(a.startTime) - clockMinutes(b.startTime))
        }))
        .filter((group) => group.jobs.length > 0)
        .sort((a, b) => clockMinutes(a.jobs[0]?.startTime) - clockMinutes(b.jobs[0]?.startTime));
      const assignedJobIds = new Set(todaysAssignments.map((assignment) => assignment.jobId));
      const unassigned = todaysJobs
        .filter((job) => !assignedJobIds.has(job.id))
        .sort((a, b) => clockMinutes(a.startTime) - clockMinutes(b.startTime));
      const jobRow = (job: Job) => (
        <li key={job.id} className="cc-today-row">
          <time className="cc-today-time" dateTime={dashboardToday}>
            {job.startTime || "—"}
          </time>
          <span className="cc-today-job">
            <strong>{job.phase || job.name}</strong>
            <span>
              {[projectName(data, job.projectId), job.location].filter(isText).join(" · ")}
              {/* the hour stays with its word when the line wraps */}
              {job.endTime ? ` · ${`until ${job.endTime}`.replace(/ /g, "\u00a0")}` : ""}
            </span>
          </span>
        </li>
      );
      return (
        <div className="cc-legacy-panel cc-today">
          {groups.length === 0 && unassigned.length === 0 ? (
            <InlineEmptyState
              icon={CalendarClock}
              title="Nothing on the board today"
              detail="Book crews onto jobs from the Month calendar and the day shows up here."
            />
          ) : (
            <>
              {groups.map(({ crew, jobs }) => (
                <section key={crew.id} className="cc-today-group" aria-label={`${crew.name} today`}>
                  <h3>
                    {crew.name}
                    {crew.lead ? <span> · {crew.lead}</span> : null}
                  </h3>
                  <ul>{jobs.map(jobRow)}</ul>
                </section>
              ))}
              {unassigned.length > 0 && (
                <section className="cc-today-group is-unassigned" aria-label="Unassigned today">
                  <h3>
                    Unassigned today
                    <span>
                      {" "}
                      · {unassigned.length} active {unassigned.length === 1 ? "job" : "jobs"} with no crew
                    </span>
                  </h3>
                  <ul>{unassigned.map(jobRow)}</ul>
                </section>
              )}
            </>
          )}
          <button type="button" className="cc-link cc-legacy-more" aria-label="Open the Month calendar" onClick={() => setPage("month")}>
            Month calendar
          </button>
        </div>
      );
    })(),
    inspections: (
      <div className="cc-legacy-panel">
        {data.inspections.length > 0 ? (
          data.inspections
            .slice(0, 4)
            .map((inspection) => (
              <ResourceRow
                key={inspection.id}
                icon={CalendarDays}
                title={inspection.title}
                detail={projectName(data, inspection.projectId)}
                badge={inspection.status}
              />
            ))
        ) : (
          <InlineEmptyState
            icon={CalendarDays}
            title="No inspections scheduled yet"
            detail="Inspection dates will appear after projects are created."
          />
        )}
        <button
          type="button"
          className="cc-link cc-legacy-more"
          aria-label="View all inspections on the projects page"
          onClick={() => setPage("projects")}
        >
          View all
        </button>
      </div>
    )
  };

  // Body JSX for each reorderable side-rail panel, looked up by id when rendering
  // the (user-ordered) rail.
  const railBodies: Record<string, ReactNode> = {
    approvals: (
      <section className="cc-panel" data-reveal>
        <div className="cc-list">
          {approvalError && (
            <p className="cc-appr-error" role="alert">
              {approvalError}
            </p>
          )}
          {ccApprovals.length ? (
            ccApprovals.map((approval) => (
              <div key={approval.id} className="cc-approval">
                <div className="cc-appr-top">
                  <span className="cc-appr-dot" />
                  <div className="cc-appr-main">
                    <strong>{approval.title}</strong>
                    <span>{approval.meta}</span>
                  </div>
                  <div className="cc-appr-side">
                    <b>{approval.side}</b>
                    <time dateTime={approval.at}>{relativeTime(approval.at)}</time>
                  </div>
                </div>
                {approval.status === "pending" ? (
                  <div className="cc-appr-actions">
                    <button
                      type="button"
                      className="cc-btn ghost"
                      aria-label={`Reject the ${approval.title} variance`}
                      disabled={resolvingVarianceId === approval.id}
                      onClick={() => void resolveApproval(approval.id, "reject")}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="cc-btn primary"
                      aria-label={`Approve the ${approval.title} variance`}
                      disabled={resolvingVarianceId === approval.id}
                      onClick={() => void resolveApproval(approval.id, "accept")}
                    >
                      {resolvingVarianceId === approval.id ? "Saving…" : "Approve"}
                    </button>
                  </div>
                ) : (
                  <div className="cc-appr-actions">
                    <span className={`cc-sev cc-sev-${approval.status}`}>{approval.status}</span>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="hs-home-empty">
              <p className="cc-empty-line">{approvalView === "open" ? "No approvals waiting on you" : "Nothing has been resolved yet"}</p>
              <button
                type="button"
                className="hs-home-empty-btn"
                onClick={() => setApprovalView(approvalView === "open" ? "resolved" : "open")}
              >
                <ArrowRight size={15} />
                {approvalView === "open" ? "See resolved" : "Back to open"}
              </button>
            </div>
          )}
        </div>
      </section>
    ),
    alerts: (
      <section className="cc-panel" data-reveal>
        <div className="cc-list">
          {ccAlerts.length ? (
            ccAlerts.map((alert) => {
              const Icon = alert.icon;
              return (
                <div key={alert.id} className="cc-alert">
                  <span className={`cc-alert-ico tone-${alert.tone}`}>
                    <Icon />
                  </span>
                  <div className="cc-alert-body">
                    <strong>{alert.title}</strong>
                    <span>{alert.meta}</span>
                  </div>
                  <time className="cc-alert-time" dateTime={alert.at}>
                    {relativeTime(alert.at)}
                  </time>
                </div>
              );
            })
          ) : (
            <p className="cc-empty-line">No active alerts right now.</p>
          )}
        </div>
      </section>
    ),
    recommendations: (
      <section className="cc-panel" data-reveal>
        <div className="cc-list">
          {earlyWarningState === "loading" && !earlyWarning && <p className="cc-empty-line">Checking the schedule…</p>}
          {earlyWarningState === "failed" && (
            <div className="hs-home-empty">
              <p className="cc-empty-line">Couldn't check for early warnings.</p>
              <button type="button" className="hs-home-empty-btn" onClick={() => setEarlyWarningTick((tick) => tick + 1)}>
                <RefreshCcw size={15} />
                Try again
              </button>
            </div>
          )}
          {earlyWarningState === "ready" && ccRecommendations.length === 0 && (
            <p className="cc-empty-line">No jobs are trending behind. Nothing to recommend today.</p>
          )}
          {ccRecommendations.map((recommendation) => {
            const Icon = recommendation.icon;
            return (
              <div key={recommendation.id} className="cc-rec">
                <span className="cc-rec-ico">
                  <Icon />
                </span>
                <div className="cc-rec-body">
                  <strong>
                    <span className={`cc-sev cc-sev-${recommendation.severity.toLowerCase()}`}>{recommendation.severity}</span>{" "}
                    {recommendation.title}
                  </strong>
                  <span>{recommendation.meta}</span>
                </div>
                <button
                  type="button"
                  className="cc-rec-btn"
                  aria-label={`Review ${recommendation.title}`}
                  onClick={() => setPage(recommendation.page)}
                >
                  Review
                </button>
              </div>
            );
          })}
        </div>
      </section>
    )
  };

  // HubSpot Home-style header: the full date, a time-of-day greeting to the
  // signed-in account holder, and a Customize toggle for the drag-to-rearrange
  // layout (the existing reset stays alongside it).
  const hsHomeDate = new Date(`${dashboardToday}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });
  // one wording with the Mac's notch (@buildflow/shared greeting): "Working late" after 10 PM, and
  // "Welcome back" after three hours or more away
  const lastActiveAt = useLastActive(data.activeUser?.id);
  const hsGreeting = greetingFor({ name: data.activeUser?.name, now: Date.now(), lastActiveAt });

  const panelBodies: Record<string, ReactNode> = { ...sectionBodies, ...railBodies };
  const panelTitles: Record<string, string> = { ...DASH_SECTION_TITLES, ...DASH_RAIL_TITLES };
  // panels whose own body already renders a heading do not get one from DashSection
  /* The right-hand side of a panel's header. These four used to be drawn by the panel body's
     own heading row; they live here so the header itself is DashSection's and identical on
     every box. Every other panel's header carries just the icon and the title. */
  const panelActions: Record<string, ReactNode> = {
    alerts: (
      <button type="button" className="cc-link" aria-label="View all project alerts" onClick={() => setPage("delayIQs")}>
        View all
      </button>
    ),
    approvals: (
      <>
        <div className="hs-home-seg" role="group" aria-label="Approval view">
          <button
            type="button"
            className={approvalView === "open" ? "active" : ""}
            aria-pressed={approvalView === "open"}
            onClick={() => setApprovalView("open")}
          >
            Open
          </button>
          <button
            type="button"
            className={approvalView === "resolved" ? "active" : ""}
            aria-pressed={approvalView === "resolved"}
            onClick={() => setApprovalView("resolved")}
          >
            Resolved
          </button>
        </div>
        <button type="button" className="cc-link" aria-label="View all approvals on the schedule page" onClick={() => setPage("schedule")}>
          View all
        </button>
      </>
    ),
    recommendations: (
      <button type="button" className="cc-link" aria-label="View all early warnings" onClick={() => setPage("delayIQs")}>
        View all
      </button>
    ),
    apps: (
      <button type="button" className="cc-link" onClick={() => setPage("reports")}>
        Manage
      </button>
    )
  };
  const dashPanels: Record<string, DashPanel> = Object.fromEntries(
    DASH_PANEL_IDS.map((id) => [
      id,
      { id, title: panelTitles[id], icon: DASH_SECTION_ICONS[id], action: panelActions[id], body: panelBodies[id] }
    ])
  );

  // the banner's parts, shared by the present header and the new look's (look/Hero.tsx), so both say the same words
  const heroSwitcher = workspaces && onSwitchWorkspace && onCreateWorkspace && (
    <WorkspaceSwitcher
      workspaces={workspaces}
      onSwitch={onSwitchWorkspace}
      onCreate={onCreateWorkspace}
      busy={workspaceBusy}
      error={workspaceError}
    />
  );
  const heroControls = !stackedBoard && (
    <BoardLayoutControls
      customizing={customizing}
      pickerOpen={pickerOpen}
      onToggleCustomize={() => setCustomizing((current) => !current)}
      onReset={resetDashLayout}
      onAdd={() => setPickerOpen(true)}
    />
  );
  const heroMeta = (
    <p className="hs-home-meta" aria-label="Selected BuildFlow setup" data-tutorial-id="dashboard-setup-banner">
      {[
        selectedBusinessType ? `${selectedBusinessType} workspace` : "BuildFlow workspace",
        selectedPlanName ? `${selectedPlanName} plan` : "",
        data.seats ? `${data.seats} ${data.seats === 1 ? "seat" : "seats"}` : "",
        data.billingStatus === "trial" && data.trialEndsAt ? `Trial ends ${formatDate(data.trialEndsAt)}` : "",
        selectedProductsText ? `Selected products: ${selectedProductsText}` : ""
      ]
        .filter(Boolean)
        .map((fact, index) => (
          <span key={fact}>
            {index > 0 && <i aria-hidden="true"> · </i>}
            {fact}
          </span>
        ))}
    </p>
  );
  const heroExtras = (
    <>
      {customizing && <BoardCustomizeHint />}
      {customizing && panelLayout.hidden.length > 0 && (
        <HiddenPanelChips hidden={panelLayout.hidden} titles={panelTitles} onShow={panelLayout.show} />
      )}
      {promoOpen && data.billingStatus !== "trial_expired" && (
        <section className="hs-home-promo" aria-label="Product announcement">
          <h2>Try the new Gantt Chart</h2>
          <p>Every job on one timeline, grouped by project. Drag a bar to move a job or an edge to change its dates.</p>
          <button type="button" className="hs-home-promo-action" onClick={() => setPage("gantt")}>
            Open the Gantt Chart
            <ArrowRight size={15} />
          </button>
          <button type="button" className="hs-home-promo-close" aria-label="Dismiss this announcement" onClick={dismissPromo}>
            <X size={16} />
          </button>
        </section>
      )}
      {data.billingStatus === "trial_expired" && (
        <p className="business-context-verify is-billing" role="status">
          <CreditCard size={15} aria-hidden="true" />
          <span>
            Your {data.selectedPlan ? (planById[data.selectedPlan as ProductPlanId]?.name ?? "paid") : "paid"} trial has ended. Add a
            payment method or switch to Free to keep going.
          </span>
          {onOpenBilling && (
            <button type="button" onClick={onOpenBilling}>
              Choose a plan
            </button>
          )}
        </p>
      )}
    </>
  );

  return (
    <div
      className={`dash-rx hs-home${customizing ? " is-customizing" : ""}${dashActiveId || boardEditing ? " is-rearranging" : ""}`}
      ref={rootRef}
    >
      <div className="dx-bg" aria-hidden="true">
        <span className="dx-aurora dx-aurora-1" />
        <span className="dx-aurora dx-aurora-2" />
        <span className="dx-aurora dx-aurora-3" />
      </div>
      <div className="dx-cursor" aria-hidden="true" />
      {/* "Give feedback", pinned to the viewport's right edge the way the reference places it */}
      <FeedbackTab data={data} />
      <SectionPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        options={DASH_PANEL_IDS.map((id): SectionOption => ({
          id,
          title: panelTitles[id] ?? id,
          group: DASH_SECTION_GROUPS[id] ?? "Sections",
          blurb: DASH_SECTION_BLURBS[id] ?? "",
          icon: DASH_SECTION_ICONS[id],
          onBoard: !panelLayout.hidden.includes(id)
        }))}
        onAdd={focusSection}
      />

      <div className="dx-inner" ref={rises}>
        {/* two-column command center: main flow (left) + approvals / alerts / recs rail (right).
            One DndContext wraps both columns so panels reorder within either one. */}
        {lookOn() ? (
          <LookHero
            date={hsHomeDate}
            switcher={heroSwitcher}
            greeting={hsGreeting.text}
            sub="Your hub for construction scheduling, insights, and execution."
            news={news}
            meta={heroMeta}
            quote="“Plan the work, then work the plan.”"
            cta={{ label: "Open the Schedule", onClick: () => setPage("schedule") }}
            chips={ccQuickActions.slice(0, 4).map((action) => ({
              id: action.id,
              label: action.label,
              onClick: () => (action.page ? setPage(action.page) : focusSection("weather"))
            }))}
            controls={heroControls}
            onSearch={onOpenSearch ?? (() => undefined)}
          >
            {heroExtras}
          </LookHero>
        ) : (
          <header className="cc-hero hs-home-head" data-reveal>
            <div className="hs-home-topline">
              <span className="hs-home-date">
                <span className="dx-dot" />
                {hsHomeDate}
              </span>
              {/* The workspace switcher (2026-09-15): the person's BuildFlow programs, by trade. */}
              {heroSwitcher}
            </div>
            <h1 className="hs-home-greeting">
              {/* the title sharpens character by character — docs/motion-spec.md §2.4 */}
              <TextReveal text={hsGreeting.text} />
            </h1>
            <div className="hs-home-subline">
              <p className="hs-home-sub">Your hub for construction scheduling, insights, and execution.</p>
              {/* The layout controls, stacked: Reset layout on top — every section full width, one
                  under the next, removed ones back, saved to the account — then "+" and Customize
                  underneath. They sit beside the lede, level with its first line (moved down off the
                  date line on 2026-09-15). None show on a phone, where the board is already a column.
                  The same controls stand on the Schedule page (board/panelBoard.tsx). */}
              {heroControls}
            </div>
            {heroMeta}
            {/* the banner's button, still life and quote: a trial (2026-09-28, skin §87) */}
            <DashboardHeroArt onOpenSchedule={() => setPage("schedule")} />
            {heroExtras}
          </header>
        )}

        <ScheduleStatusBand onOpenProjects={() => setPage("projects")} projects={data.projects} />

        <DndContext
          sensors={dragSensors}
          collisionDetection={dashCollisionDetection}
          modifiers={dragModifiers}
          onDragEnd={handleDashDragEnd}
        >
          <div className="cc-grid">
            <div className="cc-main" data-tutorial-id="dashboard-production-context">
              {/* the panel board: move any panel anywhere, resize it from its corner; the
                metric cards inside Performance and KPIs still sort with dnd-kit */}
              <DashBoard
                layout={panelLayout.layout}
                panels={dashPanels}
                limits={dashPanelLimits}
                stackedRank={stackedRank}
                onChange={panelLayout.update}
                onFit={panelLayout.fit}
                fitToContent={!panelLayout.stored || panelLayout.fitting}
                onEditingChange={setBoardEditing}
                panelFocus={addedFocus ?? panelFocus}
                editable={customizing}
                onHide={customizing ? panelLayout.hide : undefined}
              />
            </div>
          </div>
          {/* the lifted metric card: a shadowed ghost that follows the pointer and settles into its slot on drop */}
          <DashDragLayer onActiveChange={setDashActiveId} />
        </DndContext>

        {/* Recent activity — copy and a call to action on the left, the live feed on the right */}
        <section data-reveal aria-label="Recent activity">
          <div className="cc-panel-head">
            <h2>
              <History size={16} />
              Recent activity
            </h2>
            <button type="button" className="cc-link" aria-label="View all field updates" onClick={() => setPage("field")}>
              View all
            </button>
          </div>
          <div className="hs-split">
            <div className="hs-split-copy">
              <h3>Never miss a field report</h3>
              <p>Every note, photo and percent your crews post from site lands here, newest first, so nothing waits for a phone call.</p>
              <button type="button" className="hs-home-empty-btn" onClick={() => setPage("field")}>
                <ClipboardList size={15} />
                Open field updates
              </button>
            </div>
            <div className="hs-split-list">
              {ccRecentActivity.length > 0 ? (
                ccRecentActivity.map((row) => (
                  <div key={row.id} className="hs-split-row">
                    <span className="hs-split-avatar" aria-hidden="true">
                      {row.initials}
                    </span>
                    <span className="hs-split-text" title={row.text}>
                      {row.text}
                    </span>
                    <span className="hs-split-tag">{row.tag}</span>
                  </div>
                ))
              ) : (
                <div className="hs-split-row">
                  <span className="hs-split-text">No field reports yet today.</span>
                </div>
              )}
            </div>
          </div>
        </section>

        <section data-reveal>
          <Suspense fallback={null}>
            <TimeCardDashboardCards
              data={data}
              onOpen={() => setPage("timecard")}
              locked={!isAddOnUnlocked("time-cards", selectedProductIds, selectedPlanId)}
            />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

function DashboardFeedPanel({ feed, onClose }: { feed: DashboardFeed; onClose: () => void }) {
  return (
    <section className="dashboard-feed-panel" id="dashboard-kpi-feed" role="region" aria-label={`${feed.title} live feed`}>
      <header>
        <div>
          <span>Live feed</span>
          <h2>{feed.title}</h2>
          <p>{feed.summary}</p>
        </div>
        <button className="icon-button" type="button" aria-label={`Close ${feed.title} live feed`} onClick={onClose}>
          <X size={18} />
        </button>
      </header>
      <div className="dashboard-feed-list">
        {feed.items.length > 0 ? (
          feed.items.map((item) => (
            <div className="dashboard-feed-row" key={item.id}>
              <span>
                <strong>{item.title}</strong>
                <em>{item.detail}</em>
              </span>
              <Badge status={item.badge} />
            </div>
          ))
        ) : (
          <div className="dashboard-feed-empty">
            <strong>No items to show</strong>
            <span>This category is clear right now.</span>
          </div>
        )}
      </div>
    </section>
  );
}

function jobsActiveOnDate(jobs: Job[], date: string) {
  return jobs.filter((job) => job.startDate <= date && job.endDate >= date);
}

function shiftDate(value: string, offsetDays: number) {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + offsetDays);
  return toLocalIsoDate(date);
}

function summarizeDashboardFeed(items: string[], emptyText: string) {
  if (items.length === 0) return emptyText;
  return items.length === 1 ? items[0] : `${items[0]} +${items.length - 1} more`;
}

function compareDashboardCounts(current: number, previous: number, label: string) {
  const difference = current - previous;
  if (difference === 0) return `same as ${label}`;
  return `${difference > 0 ? "+" : ""}${difference} vs ${label}`;
}

function fleetPercent(inUse: number, total: number) {
  if (total === 0) return "0%";
  return `${Math.round((inUse / total) * 100)}%`;
}

function pluralizeDashboardLabel(count: number, singular: string, plural = `${singular}s`) {
  return count === 1 ? singular : plural;
}

function Panel({
  title,
  action,
  onAction,
  actionPressed,
  children,
  className = "",
  reveal = false
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  actionPressed?: boolean;
  children: React.ReactNode;
  className?: string;
  reveal?: boolean;
}) {
  return (
    <section className={`panel ${className}`} data-reveal={reveal ? "" : undefined}>
      <header className="panel-header">
        <h2>{title}</h2>
        {action && (
          <button type="button" onClick={onAction} aria-pressed={actionPressed}>
            {action}
          </button>
        )}
      </header>
      {children}
    </section>
  );
}

function InlineEmptyState({ icon: Icon, title, detail }: { icon: typeof Building2; title: string; detail: string }) {
  return (
    <div className="inline-empty-state">
      <Icon size={28} />
      <span>
        <strong>{title}</strong>
        <em>{detail}</em>
      </span>
    </div>
  );
}

function ResourceRow({ icon: Icon, title, detail, badge }: { icon: typeof CalendarDays; title: string; detail: string; badge: string }) {
  return (
    <div className="resource-row">
      <Icon size={22} />
      <span>
        <strong>{title}</strong>
        <em>{detail}</em>
      </span>
      <Badge status={badge} />
    </div>
  );
}

/* ── Field variance review ──────────────────────────────────────────────────
   The PM half of the field-progress loop. Everything in this drawer is a
   *proposal*: the field said the plan is wrong, the server priced what it would
   cost to agree, and nothing has moved. Accept applies it to the master
   schedule; Reject keeps the plan and preserves the disagreement as history.

   The evidence (photo, note, who said it) sits next to the consequence
   (forecastIQ, ripple, project slip) on purpose — a PM can't judge one without
   the other, and making them navigate elsewhere for the photo is how a variance
   gets accepted without being read. */

function ProjectEditorDialog({
  mode,
  project,
  users,
  onClose,
  onSaved
}: {
  mode: ProjectEditorMode;
  project?: Project;
  users: User[];
  onClose: () => void;
  onSaved: (project?: Project) => Promise<void>;
}) {
  const projectInitialInput = useMemo(() => initialProjectInput(project, users), [project, users]);
  const [projectNameValue, setProjectNameValue] = useState(projectInitialInput.name);
  const [projectLocation, setProjectLocation] = useState(projectInitialInput.location);
  const [projectAddress, setProjectAddress] = useState(projectInitialInput.address);
  const [projectType, setProjectType] = useState(projectInitialInput.type);
  const [projectContractType, setProjectContractType] = useState(projectInitialInput.contractType);
  const [projectManagerId, setProjectManagerId] = useState(projectInitialInput.managerId);
  const [projectTargetCompletion, setProjectTargetCompletion] = useState(projectInitialInput.targetCompletion);
  const [projectPercentComplete, setProjectPercentComplete] = useState(`${projectInitialInput.percentComplete}`);
  // blank = not priced. Kept as a string so the field can be cleared back to
  // "unknown" rather than collapsing to 0.
  const [projectValue, setProjectValue] = useState(projectInitialInput.value == null ? "" : `${projectInitialInput.value}`);
  const [projectStatus, setProjectStatus] = useState<Status>(projectInitialInput.status);
  const [projectScheduleHealth, setProjectScheduleHealth] = useState<Project["scheduleHealth"]>(projectInitialInput.scheduleHealth);
  const [projectFormError, setProjectFormError] = useState("");
  const [isProjectSubmitting, setIsProjectSubmitting] = useState(false);
  const [projectView, setProjectView] = useState<ProjectView>("details");
  const dialogRef = useRef<HTMLElement | null>(null);
  useModalDialog(dialogRef, onClose, true);

  useEffect(() => {
    setProjectNameValue(projectInitialInput.name);
    setProjectLocation(projectInitialInput.location);
    setProjectAddress(projectInitialInput.address);
    setProjectType(projectInitialInput.type);
    setProjectContractType(projectInitialInput.contractType);
    setProjectManagerId(projectInitialInput.managerId);
    setProjectTargetCompletion(projectInitialInput.targetCompletion);
    setProjectPercentComplete(`${projectInitialInput.percentComplete}`);
    setProjectValue(projectInitialInput.value == null ? "" : `${projectInitialInput.value}`);
    setProjectStatus(projectInitialInput.status);
    setProjectScheduleHealth(projectInitialInput.scheduleHealth);
    setProjectFormError("");
    setIsProjectSubmitting(false);
  }, [projectInitialInput]);

  // Everyone on the roster. The job titles this used to filter on were removed on 2026-09-19;
  // answering for a project is an assignment, and the three levels that replaced them are about
  // access, so filtering by one here would refuse the field staff who actually run the work.
  const eligibleProjectManagers = users;

  const percentCompleteNumber = Number(projectPercentComplete);
  const isPercentCompleteValid =
    /^\d+$/.test(projectPercentComplete) &&
    Number.isInteger(percentCompleteNumber) &&
    percentCompleteNumber >= 0 &&
    percentCompleteNumber <= 100;
  const isTargetCompletionValid = /^\d{4}-\d{2}-\d{2}$/.test(projectTargetCompletion);
  const trimmedValue = projectValue.replace(/[^0-9]/g, "");
  const isValueValid = projectValue.trim() === "" || trimmedValue.length > 0;
  const currentProjectInput: CreateProjectInput = {
    name: projectNameValue.trim(),
    location: projectLocation.trim(),
    address: projectAddress.trim(),
    type: projectType.trim(),
    contractType: projectContractType.trim(),
    managerId: projectManagerId,
    targetCompletion: projectTargetCompletion,
    percentComplete: percentCompleteNumber,
    status: projectStatus,
    scheduleHealth: projectScheduleHealth,
    value: trimmedValue === "" ? undefined : Number(trimmedValue)
  };
  const canSubmitProject =
    currentProjectInput.name.length > 0 &&
    currentProjectInput.location.length > 0 &&
    currentProjectInput.address.length > 0 &&
    currentProjectInput.type.length > 0 &&
    currentProjectInput.contractType.length > 0 &&
    eligibleProjectManagers.some((manager) => manager.id === projectManagerId) &&
    isTargetCompletionValid &&
    isPercentCompleteValid &&
    isValueValid;

  async function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmitProject || isProjectSubmitting) return;

    setIsProjectSubmitting(true);
    setProjectFormError("");

    try {
      const savedProject =
        mode === "create" ? await createProject(currentProjectInput) : await updateProject(project!.id, currentProjectInput);
      await showSaved();
      await onSaved(savedProject);
      setIsProjectSubmitting(false);
      onClose();
    } catch (error) {
      setProjectFormError(error instanceof Error ? error.message : `Project could not be ${mode === "create" ? "created" : "updated"}.`);
      setIsProjectSubmitting(false);
    }
  }

  const dialogTitle = mode === "create" ? "New Project" : "Edit Project";
  const dialogDescription =
    mode === "create"
      ? "Create a project with ownership, target date, and starting schedule status."
      : "Update project details, ownership, target date, and schedule status.";
  const closeLabel = mode === "create" ? "Close New Project" : "Close Edit Project";
  const submitLabel = mode === "create" ? "Create Project" : "Save Changes";
  const submittingLabel = mode === "create" ? "Creating Project" : "Saving Changes";

  // Split the title so the trailing word can carry the gradient italic used by
  // the welcome page and dashboard heroes. The visible text is unchanged.
  const [titleLead, ...titleRestWords] = dialogTitle.split(" ");
  const titleRest = titleRestWords.join(" ");

  // Portalled to <body>: the pages that open this dialog (.proj-rx, .schedule-rx)
  // set `isolation: isolate`, which traps the backdrop's z-index inside the page's
  // stacking context and lets the sticky topbar paint over the modal.
  return createPortal(
    <div className="project-dialog-backdrop pdx" role="presentation">
      <section
        className="project-dialog pdx-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        aria-describedby="project-dialog-description"
        ref={dialogRef}
      >
        <div className="pdx-glow" aria-hidden="true">
          <span className="pdx-aurora pdx-aurora-1" />
          <span className="pdx-aurora pdx-aurora-2" />
        </div>
        <header className="project-dialog-header pdx-head">
          <div>
            <span className="pdx-eyebrow">
              <span className="pdx-dot" />
              Project details
            </span>
            <h2 id="project-dialog-title" className="pdx-title">
              {titleLead} <em>{titleRest}</em>
            </h2>
            <p className="pdx-sub" id="project-dialog-description">
              {dialogDescription}
            </p>
          </div>
          <button className="pdx-close" aria-label={closeLabel} type="button" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        {project && mode === "edit" && <ProjectTabs view={projectView} onView={setProjectView} />}
        {project && projectView === "history" && <ProjectHistory projectId={project.id} onUndone={() => onSaved(project)} />}
        <form className="project-form pdx-form" hidden={projectView === "history"} onSubmit={submitProject}>
          <label>
            <span>Project Name</span>
            <input value={projectNameValue} onChange={(event) => setProjectNameValue(event.target.value)} />
          </label>
          <label>
            <span>Location</span>
            <input value={projectLocation} onChange={(event) => setProjectLocation(event.target.value)} />
          </label>
          <label className="project-form-wide">
            <span>Address</span>
            <input value={projectAddress} onChange={(event) => setProjectAddress(event.target.value)} />
          </label>
          <label>
            <span>Type</span>
            <input value={projectType} onChange={(event) => setProjectType(event.target.value)} />
          </label>
          <label>
            <span>Contract Type</span>
            <input value={projectContractType} onChange={(event) => setProjectContractType(event.target.value)} />
          </label>
          <label>
            <span>Managed by</span>
            <select value={projectManagerId} onChange={(event) => setProjectManagerId(event.target.value)}>
              {eligibleProjectManagers.map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Target Completion</span>
            <input type="date" value={projectTargetCompletion} onChange={(event) => setProjectTargetCompletion(event.target.value)} />
          </label>
          <label>
            <span>% Complete</span>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={projectPercentComplete}
              onChange={(event) => setProjectPercentComplete(event.target.value)}
            />
          </label>
          <label>
            <span>
              Contract Value <span className="pdx-optional">(optional)</span>
            </span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="e.g. 4,200,000"
              aria-describedby="project-value-hint"
              value={projectValue === "" ? "" : Number(projectValue.replace(/[^0-9]/g, "") || 0).toLocaleString()}
              onChange={(event) => setProjectValue(event.target.value.replace(/[^0-9]/g, ""))}
            />
            <small id="project-value-hint" className="pdx-hint">
              Leave blank if it isn&rsquo;t priced yet — Reports counts backlog in days until then.
            </small>
          </label>
          <label>
            <span>Status</span>
            <select value={projectStatus} onChange={(event) => setProjectStatus(event.target.value as Status)}>
              {projectEditableStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Schedule Health</span>
            <select
              value={projectScheduleHealth}
              onChange={(event) => setProjectScheduleHealth(event.target.value as Project["scheduleHealth"])}
            >
              {projectScheduleHealthOptions.map((health) => (
                <option key={health} value={health}>
                  {health}
                </option>
              ))}
            </select>
          </label>
          {!isPercentCompleteValid && (
            <p className="form-error project-form-wide" role="alert">
              % Complete must be a whole number from 0 to 100.
            </p>
          )}
          {projectFormError && (
            <p className="form-error project-form-wide" role="alert">
              {projectFormError}
            </p>
          )}
          <div className="project-dialog-actions pdx-actions project-form-wide">
            <button className="pdx-cancel" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="pdx-save" disabled={!canSubmitProject || isProjectSubmitting} type="submit" {...saving(isProjectSubmitting)}>
              {isProjectSubmitting ? submittingLabel : submitLabel}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body
  );
}

function ProjectsPage({
  data,
  reload,
  setPage,
  selectedProjectId,
  setSelectedProjectId
}: {
  data: BootstrapPayload;
  reload: () => Promise<void>;
  setPage: (page: Page) => void;
  selectedProjectId: string;
  setSelectedProjectId: (id: string) => void;
}) {
  const [projectSearch, setProjectSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [managerFilter, setManagerFilter] = useState("all");
  // Forecast finish + days ahead/behind per project, keyed by id. Fetched once
  // for the page; a card renders its own row when one exists and simply omits
  // the forecast line when it doesn't (a project with no jobs has nothing to
  // forecast from).
  const [scheduleStatus, setScheduleStatus] = useState<Record<string, ScheduleStatusProject>>({});
  const [projectModalMode, setProjectModalMode] = useState<ProjectEditorMode | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [projectDeleteError, setProjectDeleteError] = useState("");
  const [scheduleImportOpen, setScheduleImportOpen] = useState(false);
  // HubSpot-style index controls: saved-view tabs, extra quick filters, column sort, paging, row selection.
  const [projectView, setProjectView] = useState<"all" | "active" | "at-risk" | "completed">("all");
  const [healthFilter, setHealthFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sortKey, setSortKey] = useState<"status" | "name" | "health" | "progress" | "target" | "manager" | "type" | "value">("status");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [projectPage, setProjectPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(() => new Set());
  const rootRef = useRef<HTMLDivElement>(null);
  const deleteProjectDialogRef = useRef<HTMLElement | null>(null);
  useHudMotion(rootRef);

  useEffect(() => {
    let cancelled = false;
    fetchScheduleStatus()
      .then((payload) => {
        if (cancelled) return;
        setScheduleStatus(Object.fromEntries(payload.projects.map((row) => [row.projectId, row])));
      })
      .catch(() => {
        /* forecast is additive — the cards still render everything else without it */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const projectStatuses = useMemo(() => Array.from(new Set(data.projects.map((project) => project.status))), [data.projects]);

  const projectManagers = useMemo(
    () => data.users.filter((user) => data.projects.some((project) => project.managerId === user.id)),
    [data.projects, data.users]
  );

  const editingProject = editingProjectId ? data.projects.find((project) => project.id === editingProjectId) : undefined;
  const deletingProject = deletingProjectId ? data.projects.find((project) => project.id === deletingProjectId) : undefined;

  const filteredProjects = useMemo(() => {
    const query = projectSearch.trim().toLowerCase();
    const isAtRisk = (project: Project) =>
      (project.scheduleHealth === "At Risk" || project.scheduleHealth === "Monitor" || project.status === "DelayIQed") &&
      project.scheduleHealth !== "Complete" &&
      project.status !== "Complete";
    const isCompleted = (project: Project) => project.scheduleHealth === "Complete" || project.status === "Complete";
    const managerName = (project: Project) => data.users.find((user) => user.id === project.managerId)?.name ?? "";
    const dir = sortDir === "asc" ? 1 : -1;

    return data.projects
      .filter((project) => {
        const searchableText = [project.name, project.location, project.type, project.status, project.scheduleHealth, managerName(project)]
          .join(" ")
          .toLowerCase();
        const inView =
          projectView === "all" ||
          (projectView === "active" && project.status === "In Progress") ||
          (projectView === "at-risk" && isAtRisk(project)) ||
          (projectView === "completed" && isCompleted(project));

        return (
          inView &&
          (!query || searchableText.includes(query)) &&
          (statusFilter === "all" || project.status === statusFilter) &&
          (managerFilter === "all" || project.managerId === managerFilter) &&
          (healthFilter === "all" || project.scheduleHealth === healthFilter) &&
          (typeFilter === "all" || project.type === typeFilter)
        );
      })
      .sort((a, b) => {
        switch (sortKey) {
          case "name":
            return dir * a.name.localeCompare(b.name);
          case "health":
            return dir * a.scheduleHealth.localeCompare(b.scheduleHealth);
          case "progress":
            return dir * (a.percentComplete - b.percentComplete);
          case "target":
            return dir * a.targetCompletion.localeCompare(b.targetCompletion);
          case "manager":
            return dir * managerName(a).localeCompare(managerName(b));
          case "type":
            return dir * a.type.localeCompare(b.type);
          case "value":
            return dir * ((a.value ?? -1) - (b.value ?? -1));
          case "status":
          default: {
            const statusDelta = (projectStatusOrder[a.status] ?? 9) - (projectStatusOrder[b.status] ?? 9);
            if (statusDelta !== 0) return dir * statusDelta;
            return dir * (b.percentComplete - a.percentComplete || a.name.localeCompare(b.name));
          }
        }
      });
  }, [data.projects, data.users, managerFilter, projectSearch, statusFilter, healthFilter, typeFilter, projectView, sortKey, sortDir]);

  // ---- Portfolio command-center metrics — derived from the same live payload,
  // matching the Dashboard/Schedule stat + rail language. ----
  const totalProjects = data.projects.length;
  const inProgressCount = data.projects.filter((project) => project.status === "In Progress").length;
  const completedCount = data.projects.filter((project) => project.scheduleHealth === "Complete" || project.status === "Complete").length;
  const atRiskCount = data.projects.filter(
    (project) =>
      (project.scheduleHealth === "At Risk" || project.scheduleHealth === "Monitor" || project.status === "DelayIQed") &&
      project.scheduleHealth !== "Complete" &&
      project.status !== "Complete"
  ).length;
  const onTrackCount = Math.max(0, totalProjects - completedCount - atRiskCount);
  const avgCompletion = totalProjects
    ? Math.round(data.projects.reduce((sum, project) => sum + project.percentComplete, 0) / totalProjects)
    : 0;

  const projStats: Array<{
    id: string;
    icon: typeof Building2;
    tone: CcTone;
    label: string;
    value: string;
    trend: "up" | "down" | "flag";
    delta: string;
    note: string;
    spark: number[];
  }> = [
    {
      id: "ps-active",
      icon: Building2,
      tone: "blue",
      label: "Active Projects",
      value: `${inProgressCount}`,
      trend: "up",
      delta: "+2",
      note: "vs last month",
      spark: [11, 12, 13, 13, 15, 16, 17, Math.max(inProgressCount, 1)]
    },
    {
      id: "ps-ontrack",
      icon: CheckCircle2,
      tone: "green",
      label: "On Track",
      value: `${onTrackCount}`,
      trend: "up",
      delta: "+3",
      note: "vs last month",
      spark: [7, 8, 8, 9, 10, 11, 11, Math.max(onTrackCount, 1)]
    },
    {
      id: "ps-atrisk",
      icon: AlertTriangle,
      tone: "amber",
      label: "At Risk",
      value: `${atRiskCount}`,
      trend: "down",
      delta: "-1",
      note: "vs last month",
      spark: [6, 5, 5, 4, 4, 3, 4, Math.max(atRiskCount, 0)]
    },
    {
      id: "ps-avg",
      icon: Gauge,
      tone: "violet",
      label: "Avg Completion",
      value: `${avgCompletion}%`,
      trend: "up",
      delta: "+6%",
      note: "vs last month",
      spark: [30, 33, 34, 37, 39, 40, 44, Math.max(avgCompletion, 12)]
    },
    {
      id: "ps-complete",
      icon: ClipboardCheck,
      tone: "orange",
      label: "Completed",
      value: `${completedCount}`,
      trend: "up",
      delta: "+2",
      note: "this quarter",
      spark: [2, 2, 3, 3, 4, 4, 5, Math.max(completedCount, 0)]
    }
  ];

  const openDelayIQs = data.delayIQs.filter((delayIQ) => delayIQ.status !== "Resolved");
  const shortMaterials = data.materials.filter((material) => material.status === "Missing" || material.status === "Waiting on Delivery");
  // Each row's age comes from its own record. All three used to carry a literal — "10m ago",
  // "45m ago", "2h ago" — so the column that exists to say how fresh a warning is read the same
  // on every load in every workspace. A record that carries no time now says nothing instead.
  const alertsNow = new Date();
  const projAlerts: Array<{ id: string; icon: typeof AlertTriangle; tone: CcTone; title: string; meta: string; when: string | null }> = [];
  openDelayIQs.slice(0, 2).forEach((delayIQ) =>
    projAlerts.push({
      id: `pa-${delayIQ.id}`,
      icon: AlertTriangle,
      tone: "red",
      title: delayIQ.title,
      meta: `${projectName(data, delayIQ.projectId)} · ${delayIQ.impactDays} day impact`,
      when: relativeAlertTime(delayIQ.reportedAt, alertsNow)
    })
  );
  data.weatherAlerts.slice(0, 1).forEach((alert) =>
    projAlerts.push({
      id: `pa-${alert.id}`,
      icon: CloudSun,
      tone: "amber",
      title: "Weather delayIQ expected",
      meta: `${alert.projectId ? projectName(data, alert.projectId) : "All sites"} · ${alert.title}`,
      // the useful fact about weather is when it arrives, which may still be ahead
      when: relativeAlertTime(alert.startsAt, alertsNow)
    })
  );
  shortMaterials.slice(0, 1).forEach((material) =>
    projAlerts.push({
      id: `pa-${material.id}`,
      icon: Truck,
      tone: "blue",
      title: "Material delivery delayIQed",
      meta: `${material.name} · ${projectName(data, material.projectId)}`,
      // a material records no moment for going short — only the day its delivery is due,
      // which is a different fact from how old this warning is
      when: null
    })
  );

  const upcomingMilestones = deriveScheduleMilestones(data)
    .filter((milestone) => milestone.date >= dashboardToday)
    .slice(0, 5);

  const healthPct = (count: number) => (totalProjects ? Math.round((count / totalProjects) * 100) : 0);
  const healthSlices = [
    // the Client Desk semantic set (2026-09-15): ok, bad, and the second ink for done — the same
    // three the table's health pills and the Gantt's group dots read
    { name: "On Track", value: onTrackCount, pct: healthPct(onTrackCount), color: "var(--bf-color-ok)" },
    { name: "At Risk", value: atRiskCount, pct: healthPct(atRiskCount), color: "var(--bf-color-bad)" },
    { name: "Completed", value: completedCount, pct: healthPct(completedCount), color: "var(--bf-ink-muted)" }
  ];
  const healthDonut = healthSlices.filter((slice) => slice.value > 0);

  function openEditProject(project: Project) {
    setSelectedProjectId(project.id);
    setProjectModalMode("edit");
    setEditingProjectId(project.id);
  }

  function openCreateProject() {
    setEditingProjectId(null);
    setProjectModalMode("create");
  }

  function closeProjectModal() {
    setProjectModalMode(null);
    setEditingProjectId(null);
  }

  useModalDialog(deleteProjectDialogRef, closeDeleteProject, deletingProject !== undefined);

  function openDeleteProject(project: Project) {
    setProjectDeleteError("");
    setDeletingProjectId(project.id);
  }

  function closeDeleteProject() {
    setProjectDeleteError("");
    setDeletingProjectId(null);
  }

  async function confirmDeleteProject() {
    if (!deletingProject || isDeletingProject) return;
    setIsDeletingProject(true);
    setProjectDeleteError("");
    try {
      await deleteProject(deletingProject.id);
      // The deleted project may have been the page's selection.
      if (selectedProjectId === deletingProject.id) setSelectedProjectId("");
      closeDeleteProject();
      await reload();
    } catch (error) {
      setProjectDeleteError(error instanceof Error ? error.message : "Project could not be deleted.");
    } finally {
      setIsDeletingProject(false);
    }
  }

  async function handleProjectSaved(project?: Project) {
    if (project) {
      setSelectedProjectId(project.id);
    }
    await reload();
  }

  // ---- HubSpot index helpers: saved views, paging, selection, sorting, export ----
  const projectTypes = useMemo(() => Array.from(new Set(data.projects.map((project) => project.type))), [data.projects]);
  const projectViews: Array<{ id: typeof projectView; label: string; icon: typeof Building2; count: number }> = [
    { id: "all", label: "All projects", icon: Building2, count: totalProjects },
    { id: "active", label: "Active", icon: CalendarDays, count: inProgressCount },
    { id: "at-risk", label: "At risk", icon: AlertTriangle, count: atRiskCount },
    { id: "completed", label: "Completed", icon: CheckCircle2, count: completedCount }
  ];
  const pageCount = Math.max(1, Math.ceil(filteredProjects.length / perPage));
  const currentPage = Math.min(projectPage, pageCount);
  const pagedProjects = filteredProjects.slice((currentPage - 1) * perPage, currentPage * perPage);
  const activeFilterCount = [statusFilter, managerFilter, healthFilter, typeFilter].filter((value) => value !== "all").length;
  const allPagedSelected = pagedProjects.length > 0 && pagedProjects.every((project) => selectedRows.has(project.id));
  const toggleRow = (id: string) =>
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllRows = () =>
    setSelectedRows((prev) => {
      const next = new Set(prev);
      pagedProjects.forEach((project) => (allPagedSelected ? next.delete(project.id) : next.add(project.id)));
      return next;
    });
  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  };
  const clearProjectFilters = () => {
    setStatusFilter("all");
    setManagerFilter("all");
    setHealthFilter("all");
    setTypeFilter("all");
    setProjectSearch("");
    setProjectPage(1);
  };
  const exportProjectsCsv = () => {
    const header = [
      "Name",
      "Status",
      "Schedule health",
      "Progress",
      "Target completion",
      "Forecast finish",
      "Project manager",
      "Type",
      "Contract",
      "Value",
      "Location",
      "Address"
    ];
    const rows = filteredProjects.map((project) => {
      const manager = data.users.find((user) => user.id === project.managerId);
      const forecast = scheduleStatus[project.id];
      return [
        project.name,
        project.status,
        project.scheduleHealth,
        `${project.percentComplete}%`,
        project.targetCompletion,
        forecast?.forecastFinish ?? "",
        manager?.name ?? "",
        project.type,
        project.contractType,
        project.value ?? "",
        project.location,
        project.address
      ];
    });
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "buildflow-projects.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const sortHeader = (key: typeof sortKey, label: string, className = "") => (
    <th className={`${className}${sortKey === key ? " sorted" : ""}`.trim()}>
      <button type="button" onClick={() => toggleSort(key)}>
        {label}
        <ChevronDown style={{ transform: sortKey === key && sortDir === "desc" ? "rotate(180deg)" : undefined }} />
      </button>
    </th>
  );

  // the new look opens the page the way Home opens: its search is the big bar and its views are the chips (look/Hero.tsx)
  const look = lookOn();
  // in the new look they stand in the big bar, as Month's do
  const quickFilters = (
    <>
      <label className={`hs-qf${statusFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setProjectPage(1);
          }}
          aria-label="Filter projects by status"
        >
          <option value="all">{look ? "All statuses" : "Status"}</option>
          {projectStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${managerFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={managerFilter}
          onChange={(event) => {
            setManagerFilter(event.target.value);
            setProjectPage(1);
          }}
          aria-label="Filter projects by manager"
        >
          <option value="all">{look ? "All managers" : "Project manager"}</option>
          {projectManagers.map((manager) => (
            <option key={manager.id} value={manager.id}>
              {manager.name}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${healthFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={healthFilter}
          onChange={(event) => {
            setHealthFilter(event.target.value);
            setProjectPage(1);
          }}
          aria-label="Filter projects by schedule health"
        >
          <option value="all">{look ? "All schedule health" : "Schedule health"}</option>
          {["On Track", "Monitor", "At Risk", "Complete"].map((health) => (
            <option key={health} value={health}>
              {health}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${typeFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={typeFilter}
          onChange={(event) => {
            setTypeFilter(event.target.value);
            setProjectPage(1);
          }}
          aria-label="Filter projects by type"
        >
          <option value="all">{look ? "All types" : "Type"}</option>
          {projectTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
    </>
  );
  return (
    <div className="page-stack projects-page proj-rx hs-index" ref={rootRef}>
      <div className="dx-bg" aria-hidden="true">
        <span className="dx-aurora dx-aurora-1" />
        <span className="dx-aurora dx-aurora-2" />
        <span className="dx-aurora dx-aurora-3" />
      </div>
      <div className="dx-cursor" aria-hidden="true" />
      {/* HubSpot-style index page: the title ⌄ + Add as the page's banner (skin §91), a
          compact KPI strip, then a white index card with saved-view tabs, a Search /
          Filter / Sort toolbar, quick-filter dropdowns, a checkbox table (every former
          card field is a column) and a pagination / count / Export footer. */}
      {look ? (
        <LookOpening
          page="projects"
          name="Projects"
          rest={`${projectViews.find((view) => view.id === "active")?.count ?? 0} active`}
          id="projects-index-title"
          top={
            <>
              Operations · {totalProjects} {totalProjects === 1 ? "project" : "projects"}
            </>
          }
          sub="Every project with its status, schedule health and progress."
          search={{
            label: "Search projects",
            value: projectSearch,
            onChange: (value) => {
              setProjectSearch(value);
              setProjectPage(1);
            },
            to: '[aria-labelledby="projects-index-title"]',
            filters: quickFilters,
            clear: activeFilterCount > 0 ? clearProjectFilters : undefined
          }}
          main={{ label: "Add project", icon: <Plus size={16} />, onClick: openCreateProject }}
          views={{
            label: "Project views",
            list: projectViews,
            current: projectView,
            onPick: (id) => {
              setProjectView(id as typeof projectView);
              setProjectPage(1);
            }
          }}
          chips={[{ id: "import", label: "Import schedule", icon: <FileUp size={16} />, onClick: () => setScheduleImportOpen(true) }]}
        />
      ) : (
        <div className="hs-index-head">
          <h1 className="hs-index-title" id="projects-index-title">
            <TextReveal text="Projects" nested />
            <button type="button" aria-label="Show all projects" title="All projects" onClick={() => setProjectView("all")}>
              <ChevronDown size={16} />
            </button>
          </h1>
          <div className="hs-index-actions">
            <button className="hs-btn" type="button" onClick={() => setScheduleImportOpen(true)}>
              <FileUp size={16} />
              Import schedule
            </button>
            <button className="hs-btn hs-btn-primary" type="button" onClick={openCreateProject}>
              <Plus size={16} />
              Add project
            </button>
          </div>
        </div>
      )}

      <div className="hs-kpis">
        {projStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.id} className="hs-kpi">
              <span className={`hs-kpi-ico cc-stat-ico tone-${stat.tone}`}>
                <Icon />
              </span>
              <div className="hs-kpi-body">
                <span className="hs-kpi-label">{stat.label}</span>
                <span className="hs-kpi-value">
                  <AnimatedFigure text={stat.value} />
                </span>
                <span className="hs-kpi-note">
                  <b className={`hs-kpi-delta ${stat.delta.startsWith("-") ? "is-down" : "is-up"}`}>{stat.delta}</b> {stat.note}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hs-index-grid">
        <div className="hs-index-main">
          <section className="hs-index-card" aria-labelledby="projects-index-title">
            {!look && (
              <div className="hs-views" role="tablist" aria-label="Project views">
                {projectViews.map((view) => {
                  const ViewIcon = view.icon;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      role="tab"
                      aria-selected={projectView === view.id}
                      className={`hs-view${projectView === view.id ? " active" : ""}`}
                      onClick={() => {
                        setProjectView(view.id);
                        setProjectPage(1);
                      }}
                    >
                      <ViewIcon />
                      {view.label}
                      <span className="hs-view-count">{view.count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {look ? (
              <>
                <p className="rc-how">Click a project to open it, a heading to sort by it, or tick projects to count them.</p>
                <BoardHead
                  stamp={["Projects", filteredProjects.length]}
                  title={projectViews.find((view) => view.id === projectView)?.label}
                  range={rangeOf({
                    page: currentPage,
                    perPage: perPage,
                    shown: filteredProjects.length,
                    total: totalProjects,
                    selected: selectedRows.size
                  })}
                >
                  <SortedBy by={sortKey} down={sortDir === "desc"} onTurn={() => toggleSort(sortKey)} />
                  <Pages page={currentPage} count={pageCount} onPick={setProjectPage} />
                </BoardHead>
              </>
            ) : (
              <>
                <div className="hs-toolbar">
                  <label className="hs-search">
                    <Search size={15} />
                    <input
                      value={projectSearch}
                      onChange={(event) => {
                        setProjectSearch(event.target.value);
                        setProjectPage(1);
                      }}
                      placeholder="Search projects"
                      aria-label="Search projects"
                    />
                  </label>
                  <button
                    type="button"
                    className={`hs-chip${activeFilterCount ? " active" : ""}`}
                    onClick={clearProjectFilters}
                    title={activeFilterCount ? "Clear filters" : "Use the filters below"}
                  >
                    <SlidersHorizontal />
                    Filter{activeFilterCount ? ` · ${activeFilterCount}` : ""}
                  </button>
                  <button type="button" className={`hs-chip${sortKey !== "status" ? " active" : ""}`} onClick={() => toggleSort("name")}>
                    <ChevronDown style={{ transform: sortKey === "name" && sortDir === "desc" ? "rotate(180deg)" : undefined }} />
                    Sort by {sortKey}
                  </button>
                  <div className="hs-toolbar-right">
                    <span className="hs-cell-muted">
                      {filteredProjects.length} of {totalProjects}
                    </span>
                  </div>
                </div>

                <div className="hs-quickfilters">
                  {quickFilters}
                  <button type="button" className="hs-qf-link" onClick={clearProjectFilters}>
                    <SlidersHorizontal />
                    {activeFilterCount ? "Clear filters" : "Advanced filters"}
                  </button>
                </div>
              </>
            )}

            {pagedProjects.length > 0 ? (
              <div className="hs-table-wrap">
                <table className="hs-table">
                  <thead>
                    <tr>
                      <th className="hs-cell-check">
                        <input
                          type="checkbox"
                          aria-label="Select all projects on this page"
                          checked={allPagedSelected}
                          onChange={toggleAllRows}
                        />
                      </th>
                      {sortHeader("name", "Name", "hs-cell-name")}
                      {sortHeader("status", "Status")}
                      {sortHeader("health", "Schedule health")}
                      {sortHeader("progress", "Progress")}
                      {sortHeader("target", look ? "Target · forecast" : "Target completion")}
                      {!look && <th>Forecast finish</th>}
                      {sortHeader("manager", "Project manager")}
                      {sortHeader("type", look ? "Type · contract" : "Type")}
                      {!look && <th>Contract</th>}
                      {sortHeader("value", "Value")}
                      {!look && <th>Location</th>}
                      <th className="hs-cell-actions" aria-label="Row actions" />
                    </tr>
                  </thead>
                  <Rows fills flies all={data.projects.map((project) => project.id)}>
                    {pagedProjects.map((project) => {
                      const manager = data.users.find((user) => user.id === project.managerId) ?? data.activeUser;
                      const forecast = scheduleStatus[project.id];
                      const healthTone =
                        project.scheduleHealth === "At Risk"
                          ? "red"
                          : project.scheduleHealth === "Monitor"
                            ? "amber"
                            : project.scheduleHealth === "Complete"
                              ? "blue"
                              : "green";
                      const isChecked = selectedRows.has(project.id);
                      const finish = forecast ? (
                        <>
                          <Sparkles size={12} /> {formatDate(forecast.forecastFinish)}
                        </>
                      ) : (
                        "—"
                      );
                      return (
                        <tr key={project.id} className={isChecked || project.id === selectedProjectId ? "is-selected" : undefined}>
                          <td className="hs-cell-check">
                            <input
                              type="checkbox"
                              aria-label={`Select ${project.name}`}
                              checked={isChecked}
                              onChange={() => toggleRow(project.id)}
                            />
                          </td>
                          <td className="hs-cell-name">
                            <div className="hs-row-name">
                              {look ? (
                                <Dot tone={healthTone} />
                              ) : (
                                <span
                                  className="hs-avatar"
                                  style={{ background: projectAvatarThemes[project.image] ?? projectAvatarThemes.default, color: "#fff" }}
                                >
                                  {projectInitials(project.name)}
                                </span>
                              )}
                              <div>
                                <button
                                  type="button"
                                  className="hs-link"
                                  aria-label={`Edit ${project.name}`}
                                  onClick={() => openEditProject(project)}
                                >
                                  {project.name}
                                </button>
                                <span className="hs-row-sub" title={project.location}>
                                  <MapPin size={11} /> {project.location}
                                </span>
                                {look && project.address && project.address !== project.location && (
                                  <span className="hs-row-sub">{project.address}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <Badge status={project.status} />
                          </td>
                          <td>
                            <span className={`hs-badge tone-${healthTone}`}>{project.scheduleHealth}</span>
                            {forecast && (
                              <>
                                {" "}
                                <span className={`hs-delta ${forecast.daysAhead >= 0 ? "ahead" : "behind"}`}>
                                  {forecast.daysAhead >= 0 ? "+" : "−"}
                                  {Math.abs(forecast.daysAhead)}d
                                </span>
                              </>
                            )}
                          </td>
                          <td>
                            <div className="hs-progress">
                              <span className={`hs-progress-track tone-${healthTone}`}>
                                <i style={{ width: `${project.percentComplete}%` }} />
                              </span>
                              <b>{project.percentComplete}%</b>
                            </div>
                          </td>
                          {look ? (
                            <td>
                              <Two first={formatDate(project.targetCompletion)} second={finish} />
                            </td>
                          ) : (
                            <>
                              <td className="hs-cell-muted">{formatDate(project.targetCompletion)}</td>
                              <td className="hs-cell-muted">{finish}</td>
                            </>
                          )}
                          <td className="hs-cell-muted">{manager.name}</td>
                          {look ? (
                            <td>
                              <Two first={project.type} second={project.contractType} />
                            </td>
                          ) : (
                            <>
                              <td className="hs-cell-muted">{project.type}</td>
                              <td className="hs-cell-muted">{project.contractType}</td>
                            </>
                          )}
                          <td className="hs-cell-num">
                            {project.value != null
                              ? project.value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
                              : "—"}
                          </td>
                          {!look && <td className="hs-cell-muted">{project.address || project.location}</td>}
                          <td className="hs-cell-actions">
                            <button
                              type="button"
                              className="hs-row-action"
                              aria-label={`Delete ${project.name}`}
                              title="Delete project"
                              onClick={() => openDeleteProject(project)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </Rows>
                </table>
              </div>
            ) : (
              <div className="hs-empty">
                <Building2 size={28} />
                <strong>{data.projects.length === 0 ? "No projects added yet" : "No projects found"}</strong>
                <span>
                  {data.projects.length === 0
                    ? "Create your first project to start building the schedule."
                    : "Adjust the search or filters to see more projects."}
                </span>
              </div>
            )}

            {look ? (
              <BoardFoot
                label="Schedule health"
                legend={[
                  ["green", "On track"],
                  ["amber", "Monitor"],
                  ["red", "At risk"],
                  ["blue", "Complete"]
                ]}
                perPage={{
                  value: perPage,
                  label: "Projects per page",
                  onPick: (size) => {
                    setPerPage(size);
                    setProjectPage(1);
                  }
                }}
                onExport={exportProjectsCsv}
              />
            ) : (
              <div className="hs-index-foot">
                <span className="hs-count-pill">
                  {filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"}
                  {selectedRows.size ? ` · ${selectedRows.size} selected` : ""}
                </span>
                <div className="hs-pagination">
                  <button type="button" className="hs-page-btn" disabled={currentPage <= 1} onClick={() => setProjectPage(currentPage - 1)}>
                    <ChevronLeft size={14} /> Prev
                  </button>
                  {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      className={`hs-page-btn${pageNumber === currentPage ? " active" : ""}`}
                      aria-current={pageNumber === currentPage ? "page" : undefined}
                      onClick={() => setProjectPage(pageNumber)}
                    >
                      {pageNumber}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="hs-page-btn"
                    disabled={currentPage >= pageCount}
                    onClick={() => setProjectPage(currentPage + 1)}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                  <label className="hs-qf hs-perpage">
                    <select
                      value={perPage}
                      onChange={(event) => {
                        setPerPage(Number(event.target.value));
                        setProjectPage(1);
                      }}
                      aria-label="Projects per page"
                    >
                      {[10, 25, 50].map((size) => (
                        <option key={size} value={size}>
                          {size} per page
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </label>
                </div>
                <div className="hs-foot-right">
                  <button type="button" className="hs-btn" onClick={exportProjectsCsv}>
                    <Download size={15} />
                    Export
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="hs-index-rail">
          <section className="hs-panel">
            <div className="hs-panel-head">
              <h2>Project Alerts</h2>
              <button type="button" className="hs-panel-link" onClick={() => setPage("delayIQs")}>
                View all
              </button>
            </div>
            <div className="cc-list">
              {projAlerts.length ? (
                projAlerts.map((alert) => {
                  const Icon = alert.icon;
                  return (
                    <div key={alert.id} className="cc-alert">
                      <span className={`cc-alert-ico tone-${alert.tone}`}>
                        <Icon />
                      </span>
                      <div className="cc-alert-body">
                        <strong>{alert.title}</strong>
                        <span>{alert.meta}</span>
                      </div>
                      {alert.when && <span className="cc-alert-time">{alert.when}</span>}
                    </div>
                  );
                })
              ) : (
                <p className="cc-empty-line">No active alerts right now.</p>
              )}
            </div>
          </section>

          <section className="hs-panel">
            <div className="hs-panel-head">
              <h2>Upcoming Milestones</h2>
              <button type="button" className="hs-panel-link" onClick={() => setPage("schedule")}>
                View all
              </button>
            </div>
            {upcomingMilestones.length ? (
              <div className="proj-miles-list">
                {upcomingMilestones.map((milestone) => (
                  <div key={milestone.id} className="proj-mile-row">
                    <span className="proj-mile-ico">
                      <CalendarDays size={16} />
                    </span>
                    <div className="proj-mile-body">
                      <strong>{milestone.title}</strong>
                      <span>{milestone.project}</span>
                    </div>
                    <span className="proj-mile-date">{formatScheduleDate(milestone.date)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="cc-empty-line">No upcoming milestones.</p>
            )}
          </section>

          <section className="hs-panel">
            <div className="hs-panel-head">
              <h2>Portfolio Health</h2>
              <button type="button" className="hs-panel-link" onClick={() => setPage("reports")}>
                Details
              </button>
            </div>
            <div className="proj-health">
              <div className="proj-health-ring">
                {healthDonut.length ? (
                  <Suspense fallback={<div style={{ height: 150 }} aria-hidden="true" />}>
                    <DonutChart data={healthDonut} height={150} innerRadius={48} outerRadius={68} paddingAngle={2} stroke="none" />
                  </Suspense>
                ) : (
                  <div className="proj-health-empty">No data</div>
                )}
                <div className="proj-health-center">
                  <strong>{totalProjects}</strong>
                  <span>Projects</span>
                </div>
              </div>
              <div className="proj-health-legend">
                {healthSlices.map((slice) => (
                  <div key={slice.name} className="proj-health-row">
                    <span className="proj-health-key">
                      <i style={{ background: slice.color }} />
                      {slice.name}
                    </span>
                    <span className="proj-health-bar">
                      <b style={{ width: `${slice.pct}%`, background: slice.color }} />
                    </span>
                    <span className="proj-health-pct">{slice.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </aside>
      </div>

      {projectModalMode === "create" && (
        <ProjectEditorDialog mode="create" users={data.users} onClose={closeProjectModal} onSaved={handleProjectSaved} />
      )}

      {projectModalMode === "edit" && editingProject && (
        <ProjectEditorDialog
          mode="edit"
          project={editingProject}
          users={data.users}
          onClose={closeProjectModal}
          onSaved={handleProjectSaved}
        />
      )}

      {scheduleImportOpen && <ScheduleImportDialog onClose={() => setScheduleImportOpen(false)} onImported={reload} />}

      {deletingProject &&
        createPortal(
          <div className="project-dialog-backdrop pdx" role="presentation">
            <section
              className="project-dialog pdx-dialog pdx-confirm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-delete-dialog-title"
              aria-describedby="project-delete-dialog-description"
              ref={deleteProjectDialogRef}
            >
              <div className="pdx-glow" aria-hidden="true">
                <span className="pdx-aurora pdx-aurora-1" />
                <span className="pdx-aurora pdx-aurora-2" />
              </div>
              <header className="pdx-head">
                <div>
                  <span className="pdx-eyebrow">
                    <span className="pdx-dot" />
                    Confirm delete
                  </span>
                  <h2 id="project-delete-dialog-title" className="pdx-title">
                    Delete <em>project</em>
                  </h2>
                  <p className="pdx-sub" id="project-delete-dialog-description">
                    This removes the project along with its jobs, phases, materials and schedule assignments. This cannot be undone.
                  </p>
                </div>
                <button className="pdx-close" aria-label="Close Delete Project" type="button" onClick={closeDeleteProject}>
                  <X size={18} />
                </button>
              </header>
              <div className="pdx-body">
                <div className="pdx-summary">
                  <span>{deletingProject.type}</span>
                  <strong>{deletingProject.name}</strong>
                </div>
                <p className="pdx-note">
                  {data.jobs.filter((job) => job.projectId === deletingProject.id).length} jobs · {deletingProject.percentComplete}%
                  complete · {deletingProject.location}
                </p>
                {projectDeleteError && (
                  <p className="form-error" role="alert">
                    {projectDeleteError}
                  </p>
                )}
                <div className="pdx-actions">
                  <button className="pdx-cancel" type="button" onClick={closeDeleteProject}>
                    Cancel
                  </button>
                  <button
                    className="pdx-danger"
                    disabled={isDeletingProject}
                    type="button"
                    aria-label={`Confirm delete ${deletingProject.name}`}
                    onClick={confirmDeleteProject}
                  >
                    <Trash2 size={17} /> {isDeletingProject ? "Deleting Project" : "Delete Project"}
                  </button>
                </div>
              </div>
            </section>
          </div>,
          document.body
        )}
    </div>
  );
}

/** "30.2672° N, 97.7431° W" — the coordinate line on a job site card. */
type CrewFormMixRow = CrewLaborMixItem & { id: string };
type CrewModalMode = "add" | "edit";

function createInitialCrewMix(): CrewFormMixRow[] {
  return [
    { id: "mix-labor-1", category: "Labor", role: "Laborers", count: 1 },
    { id: "mix-operator-1", category: "Operator", role: "Operators", count: 1 }
  ];
}

function createCrewMixRows(laborMix: CrewLaborMixItem[]): CrewFormMixRow[] {
  return laborMix.map((item, index) => ({ ...item, id: `mix-existing-${index}` }));
}

function crewFormInput(name: string, specialty: string, foreman: string, laborMix: CrewFormMixRow[], rate = "") {
  return {
    name: name.trim(),
    specialty: specialty.trim(),
    foreman: foreman.trim(),
    laborMix: laborMix.map(({ category, role, count }) => ({ category, role: role.trim(), count })),
    rate: rate.trim() ? Math.max(0, Number(rate)) : undefined
  };
}

function CrewsPage({ data, reload }: { data: BootstrapPayload; reload: () => Promise<void> }) {
  const rootRef = useRef<HTMLDivElement>(null);
  useHudMotion(rootRef);
  const crewDialogRef = useRef<HTMLElement | null>(null);
  const deleteDialogRef = useRef<HTMLElement | null>(null);
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [foreman, setForeman] = useState("");
  const [rate, setRate] = useState("");
  const [laborMix, setLaborMix] = useState<CrewFormMixRow[]>(createInitialCrewMix);
  const [nextMixId, setNextMixId] = useState(2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [modalMode, setModalMode] = useState<CrewModalMode | null>(null);
  const [selectedCrewId, setSelectedCrewId] = useState<string | null>(null);
  const [deletingCrewId, setDeletingCrewId] = useState<string | null>(null);
  const [isDeletingCrew, setIsDeletingCrew] = useState(false);
  const [crewDeleteError, setCrewDeleteError] = useState("");
  const [crewSearch, setCrewSearch] = useState("");
  // HubSpot-style index controls: saved-view tabs, quick filters, column sort, paging, row selection.
  const [crewView, setCrewView] = useState<"all" | "available" | "on-job" | "overbooked">("all");
  const [crewStatusFilter, setCrewStatusFilter] = useState("all");
  const [crewSpecialtyFilter, setCrewSpecialtyFilter] = useState("all");
  const [crewSortKey, setCrewSortKey] = useState<"name" | "status" | "utilization" | "size" | "foreman">("name");
  const [crewSortDir, setCrewSortDir] = useState<"asc" | "desc">("asc");
  const [crewPage, setCrewPage] = useState(1);
  const [crewPerPage, setCrewPerPage] = useState(25);
  const [crewSelected, setCrewSelected] = useState<Set<string>>(() => new Set());
  const selectedCrew = selectedCrewId ? data.crews.find((crew) => crew.id === selectedCrewId) : undefined;
  const deletingCrew = deletingCrewId ? data.crews.find((crew) => crew.id === deletingCrewId) : undefined;
  const computedSize = 1 + laborMix.reduce((total, item) => total + item.count, 0);
  const currentCrewInput = crewFormInput(name, specialty, foreman, laborMix, rate);
  const canSubmit =
    name.trim().length > 0 &&
    specialty.trim().length > 0 &&
    foreman.trim().length > 0 &&
    laborMix.length > 0 &&
    laborMix.every((item) => item.role.trim().length > 0 && item.count > 0);
  const crewDialogTitle = modalMode === "edit" ? "Edit Crew" : "Add Crew";
  const crewSubmitLabel = modalMode === "edit" ? (isSubmitting ? "Saving Crew" : "Save Crew") : isSubmitting ? "Adding Crew" : "Add Crew";
  const averageUtilization = data.crews.length
    ? Math.round(data.crews.reduce((total, crew) => total + crew.utilization, 0) / data.crews.length)
    : 0;
  const crewCards = data.crews.map((crew) => {
    const assignment = activeAssignmentForCrew(data, crew.id);
    const job = assignment ? data.jobs.find((item) => item.id === assignment.jobId) : undefined;
    const equipment = equipmentForCrewJob(data, job);
    return { crew, job, equipment };
  });
  const crewSpecialties = Array.from(new Set(data.crews.map((crew) => crew.specialty)));
  const crewStatusLabel = (crew: Crew) => (crew.status === "Scheduled" ? "On Job" : crew.status);
  const filteredCrewCards = crewCards
    .filter(({ crew, job, equipment }) => {
      const query = crewSearch.trim().toLowerCase();
      const inView =
        crewView === "all" ||
        (crewView === "available" && crew.status === "Available") ||
        (crewView === "on-job" && crew.status === "Scheduled") ||
        (crewView === "overbooked" && crew.status === "Overbooked");
      const matchesQuery =
        !query || [crew.name, crew.specialty, crew.lead, job?.name ?? "Unassigned", equipment].join(" ").toLowerCase().includes(query);
      return (
        inView &&
        matchesQuery &&
        (crewStatusFilter === "all" || crew.status === crewStatusFilter) &&
        (crewSpecialtyFilter === "all" || crew.specialty === crewSpecialtyFilter)
      );
    })
    .sort((a, b) => {
      const dir = crewSortDir === "asc" ? 1 : -1;
      switch (crewSortKey) {
        case "status":
          return dir * crewStatusLabel(a.crew).localeCompare(crewStatusLabel(b.crew));
        case "utilization":
          return dir * (a.crew.utilization - b.crew.utilization);
        case "size":
          return dir * (a.crew.size - b.crew.size);
        case "foreman":
          return dir * a.crew.lead.localeCompare(b.crew.lead);
        case "name":
        default:
          return dir * a.crew.name.localeCompare(b.crew.name);
      }
    });

  function resetCrewForm() {
    setName("");
    setSpecialty("");
    setForeman("");
    setRate("");
    setLaborMix(createInitialCrewMix());
    setNextMixId(2);
    setFormError("");
  }

  function openAddCrew() {
    resetCrewForm();
    setSelectedCrewId(null);
    setModalMode("add");
  }

  function openEditCrew(crew: Crew) {
    setName(crew.name);
    setSpecialty(crew.specialty);
    setForeman(crew.lead);
    setRate(crew.rate != null ? String(crew.rate) : "");
    setLaborMix(createCrewMixRows(crew.laborMix));
    setNextMixId(crew.laborMix.length);
    setFormError("");
    setSelectedCrewId(crew.id);
    setModalMode("edit");
  }

  function closeCrewModal() {
    resetCrewForm();
    setSelectedCrewId(null);
    setModalMode(null);
  }

  function openDeleteCrew(crew: Crew) {
    setCrewDeleteError("");
    setDeletingCrewId(crew.id);
  }

  function closeDeleteCrew() {
    setCrewDeleteError("");
    setDeletingCrewId(null);
  }

  async function confirmDeleteCrew() {
    if (!deletingCrew || isDeletingCrew) return;
    setIsDeletingCrew(true);
    setCrewDeleteError("");
    try {
      await deleteCrew(deletingCrew.id);
      closeDeleteCrew();
      await reload();
    } catch (error) {
      setCrewDeleteError(error instanceof Error ? error.message : "Crew could not be deleted.");
    } finally {
      setIsDeletingCrew(false);
    }
  }

  useModalDialog(crewDialogRef, closeCrewModal, modalMode !== null);
  useModalDialog(deleteDialogRef, closeDeleteCrew, deletingCrew !== undefined);

  function updateLaborMix(id: string, updates: Partial<CrewLaborMixItem>) {
    setLaborMix((items) => items.map((item) => (item.id === id ? { ...item, ...updates } : item)));
  }

  function addLaborMixRow() {
    setNextMixId((value) => value + 1);
    setLaborMix((items) => [...items, { id: `mix-${nextMixId + 1}`, category: "Labor", role: "Laborers", count: 1 }]);
  }

  function removeLaborMixRow(id: string) {
    setLaborMix((items) => (items.length > 1 ? items.filter((item) => item.id !== id) : items));
  }

  async function submitCrew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    setFormError("");

    try {
      if (modalMode === "edit") {
        if (!selectedCrew) throw new Error("Crew could not be found.");
        await updateCrew(selectedCrew.id, currentCrewInput);
      } else {
        await createCrew(currentCrewInput);
      }
      await showSaved();
      closeCrewModal();
      await reload();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Crew could not be saved.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // ---- HubSpot index helpers: saved views, paging, selection, sorting, export ----
  const crewViews: Array<{ id: typeof crewView; label: string; icon: typeof Users; count: number }> = [
    { id: "all", label: "All crews", icon: Users, count: data.crews.length },
    { id: "available", label: "Available", icon: CheckCircle2, count: data.crews.filter((crew) => crew.status === "Available").length },
    { id: "on-job", label: "On job", icon: CalendarDays, count: data.crews.filter((crew) => crew.status === "Scheduled").length },
    { id: "overbooked", label: "Overbooked", icon: AlertTriangle, count: data.crews.filter((crew) => crew.status === "Overbooked").length }
  ];
  const crewPageCount = Math.max(1, Math.ceil(filteredCrewCards.length / crewPerPage));
  const crewCurrentPage = Math.min(crewPage, crewPageCount);
  const pagedCrewCards = filteredCrewCards.slice((crewCurrentPage - 1) * crewPerPage, crewCurrentPage * crewPerPage);
  const crewActiveFilters = [crewStatusFilter, crewSpecialtyFilter].filter((value) => value !== "all").length;
  const allCrewRowsSelected = pagedCrewCards.length > 0 && pagedCrewCards.every(({ crew }) => crewSelected.has(crew.id));
  const toggleCrewRow = (id: string) =>
    setCrewSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllCrewRows = () =>
    setCrewSelected((prev) => {
      const next = new Set(prev);
      pagedCrewCards.forEach(({ crew }) => (allCrewRowsSelected ? next.delete(crew.id) : next.add(crew.id)));
      return next;
    });
  const toggleCrewSort = (key: typeof crewSortKey) => {
    if (crewSortKey === key) setCrewSortDir((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setCrewSortKey(key);
      setCrewSortDir("asc");
    }
  };
  const clearCrewFilters = () => {
    setCrewStatusFilter("all");
    setCrewSpecialtyFilter("all");
    setCrewSearch("");
    setCrewPage(1);
  };
  const crewSortHeader = (key: typeof crewSortKey, label: string, className = "") => (
    <th className={`${className}${crewSortKey === key ? " sorted" : ""}`.trim()}>
      <button type="button" onClick={() => toggleCrewSort(key)}>
        {label}
        <ChevronDown style={{ transform: crewSortKey === key && crewSortDir === "desc" ? "rotate(180deg)" : undefined }} />
      </button>
    </th>
  );
  const crewMixSummary = (crew: Crew) => crew.laborMix.map((item) => `${item.count} ${item.role}`).join(" · ");
  const exportCrewsCsv = () => {
    const header = ["Name", "Specialty", "Status", "Utilization", "Crew lead", "Size", "Capacity", "Equipment", "Current job", "Labor mix"];
    const rows = filteredCrewCards.map(({ crew, job, equipment }) => [
      crew.name,
      crew.specialty,
      crewStatusLabel(crew),
      `${crew.utilization}%`,
      crew.lead,
      crew.size,
      crew.capacity,
      equipment,
      job?.name ?? "Unassigned",
      crewMixSummary(crew)
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "buildflow-crews.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // the new look opens the page the way Home opens: its search is the big bar and its views are the chips (look/Hero.tsx)
  const look = lookOn();
  // in the new look they stand in the big bar, as Month's do
  const quickFilters = (
    <>
      <label className={`hs-qf${crewStatusFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={crewStatusFilter}
          onChange={(event) => {
            setCrewStatusFilter(event.target.value);
            setCrewPage(1);
          }}
          aria-label="Filter crews by status"
        >
          <option value="all">{look ? "All statuses" : "Status"}</option>
          <option value="Available">Available</option>
          <option value="Scheduled">On Job</option>
          <option value="Overbooked">Overbooked</option>
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${crewSpecialtyFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={crewSpecialtyFilter}
          onChange={(event) => {
            setCrewSpecialtyFilter(event.target.value);
            setCrewPage(1);
          }}
          aria-label="Filter crews by specialty"
        >
          <option value="all">{look ? "All specialties" : "Specialty"}</option>
          {crewSpecialties.map((specialty) => (
            <option key={specialty} value={specialty}>
              {specialty}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
    </>
  );
  return (
    <div className="page-stack crews-page crew-rx hs-index" ref={rootRef}>
      <div className="dx-bg" aria-hidden="true">
        <span className="dx-aurora dx-aurora-1" />
        <span className="dx-aurora dx-aurora-2" />
        <span className="dx-aurora dx-aurora-3" />
      </div>
      <div className="dx-cursor" aria-hidden="true" />

      {/* HubSpot-style index page: the title ⌄ + Add as the page's banner (skin §91), a
          compact KPI strip, then a white index card with saved-view tabs, Search / Filter /
          Sort, quick filters, a checkbox table carrying every former card field, and a footer. */}
      {look ? (
        <LookOpening
          page="crews"
          name="Crews"
          rest={`${data.crews.filter((crew) => crew.status === "Available").length} available now`}
          id="crews-index-title"
          tutorialId="crews-page-title"
          top={
            <>
              Operations · {data.crews.length} {data.crews.length === 1 ? "crew" : "crews"}
            </>
          }
          sub="Who is free, who is on a job, and how full each crew is."
          search={{
            label: "Search crews",
            value: crewSearch,
            onChange: (value) => {
              setCrewSearch(value);
              setCrewPage(1);
            },
            to: '[aria-labelledby="crews-index-title"]',
            filters: quickFilters,
            clear: crewActiveFilters > 0 ? clearCrewFilters : undefined
          }}
          main={{ label: "Add Crew", icon: <Plus size={16} />, onClick: openAddCrew, tutorialId: "crew-add-button" }}
          views={{
            label: "Crew views",
            list: crewViews,
            current: crewView,
            onPick: (id) => {
              setCrewView(id as typeof crewView);
              setCrewPage(1);
            }
          }}
        />
      ) : (
        <div className="hs-index-head">
          <h1 className="hs-index-title" id="crews-index-title" data-tutorial-id="crews-page-title">
            <TextReveal text="Crews" nested />
            <button type="button" aria-label="Show all crews" title="All crews" onClick={() => setCrewView("all")}>
              <ChevronDown size={16} />
            </button>
          </h1>
          <div className="hs-index-actions">
            <button className="hs-btn hs-btn-primary" type="button" data-tutorial-id="crew-add-button" onClick={openAddCrew}>
              <Plus size={16} /> Add Crew
            </button>
          </div>
        </div>
      )}

      <div className="hs-kpis">
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-blue">
            <Users />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Total Crews</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={data.crews.length} />
            </span>
            {look && (
              <span className="hs-kpi-note">
                {crewSpecialties.length} {crewSpecialties.length === 1 ? "specialty" : "specialties"}
              </span>
            )}
          </div>
        </div>
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-green">
            <CheckCircle2 />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Available Now</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={data.crews.filter((crew) => crew.status === "Available").length} />
            </span>
            {look && <span className="hs-kpi-note">of {data.crews.length} crews</span>}
          </div>
        </div>
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-violet">
            <HardHat />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Total Workers</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={data.crews.reduce((total, crew) => total + crew.size, 0)} />
            </span>
            {look && <span className="hs-kpi-note">across {data.crews.length} crews</span>}
          </div>
        </div>
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-amber">
            <Gauge />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Avg Utilization</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={`${averageUtilization}%`} />
            </span>
            {look && <span className="hs-kpi-note">{data.crews.filter((crew) => crew.utilization >= 85).length} at 85% or more</span>}
          </div>
        </div>
      </div>

      <div className="hs-index-main">
        <section className="hs-index-card" aria-labelledby="crews-index-title">
          {!look && (
            <div className="hs-views" role="tablist" aria-label="Crew views">
              {crewViews.map((view) => {
                const ViewIcon = view.icon;
                return (
                  <button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={crewView === view.id}
                    className={`hs-view${crewView === view.id ? " active" : ""}`}
                    onClick={() => {
                      setCrewView(view.id);
                      setCrewPage(1);
                    }}
                  >
                    <ViewIcon />
                    {view.label}
                    <span className="hs-view-count">{view.count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {look ? (
            <>
              <p className="rc-how">Click a crew to open it, a heading to sort by it, or tick crews to count them.</p>
              <BoardHead
                stamp={["Crews", filteredCrewCards.length]}
                title={crewViews.find((view) => view.id === crewView)?.label}
                range={rangeOf({
                  page: crewCurrentPage,
                  perPage: crewPerPage,
                  shown: filteredCrewCards.length,
                  total: data.crews.length,
                  selected: crewSelected.size
                })}
              >
                <SortedBy by={crewSortKey} down={crewSortDir === "desc"} onTurn={() => toggleCrewSort(crewSortKey)} />
                <Pages page={crewCurrentPage} count={crewPageCount} onPick={setCrewPage} />
              </BoardHead>
            </>
          ) : (
            <>
              <div className="hs-toolbar">
                <label className="hs-search">
                  <Search size={15} />
                  <input
                    aria-label="Search crews"
                    placeholder="Search crews"
                    value={crewSearch}
                    onChange={(event) => {
                      setCrewSearch(event.target.value);
                      setCrewPage(1);
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={`hs-chip${crewActiveFilters ? " active" : ""}`}
                  onClick={clearCrewFilters}
                  title={crewActiveFilters ? "Clear filters" : "Use the filters below"}
                >
                  <SlidersHorizontal />
                  Filter{crewActiveFilters ? ` · ${crewActiveFilters}` : ""}
                </button>
                <button
                  type="button"
                  className={`hs-chip${crewSortKey !== "name" ? " active" : ""}`}
                  onClick={() => toggleCrewSort("utilization")}
                >
                  <ChevronDown
                    style={{ transform: crewSortKey === "utilization" && crewSortDir === "desc" ? "rotate(180deg)" : undefined }}
                  />
                  Sort by {crewSortKey}
                </button>
                <div className="hs-toolbar-right">
                  <span className="hs-cell-muted">
                    {filteredCrewCards.length} of {data.crews.length}
                  </span>
                </div>
              </div>

              <div className="hs-quickfilters">
                {quickFilters}
                <button type="button" className="hs-qf-link" onClick={clearCrewFilters}>
                  <SlidersHorizontal />
                  {crewActiveFilters ? "Clear filters" : "Advanced filters"}
                </button>
              </div>
            </>
          )}

          {pagedCrewCards.length > 0 ? (
            <div className="hs-table-wrap">
              <table className="hs-table">
                <thead>
                  <tr>
                    <th className="hs-cell-check">
                      <input
                        type="checkbox"
                        aria-label="Select all crews on this page"
                        checked={allCrewRowsSelected}
                        onChange={toggleAllCrewRows}
                      />
                    </th>
                    {crewSortHeader("name", "Name", "hs-cell-name")}
                    {crewSortHeader("status", "Status")}
                    {crewSortHeader("utilization", "Utilization")}
                    {crewSortHeader("foreman", "Crew lead")}
                    {crewSortHeader("size", look ? "Size · capacity" : "Crew size")}
                    {!look && <th>Capacity</th>}
                    <th>Equipment</th>
                    <th>Current job</th>
                    <th>Labor mix</th>
                    <th className="hs-cell-actions" aria-label="Row actions" />
                  </tr>
                </thead>
                <Rows fills flies all={data.crews.map((crew) => crew.id)}>
                  {pagedCrewCards.map(({ crew, job, equipment }) => {
                    const statusLabel = crewStatusLabel(crew);
                    const crewTone = crew.status === "Available" ? "green" : crew.status === "Overbooked" ? "red" : "blue";
                    const utilizationTone = crew.utilization >= 85 ? "red" : crew.utilization >= 70 ? "amber" : "green";
                    const isChecked = crewSelected.has(crew.id);
                    return (
                      <tr key={crew.id} className={isChecked || selectedCrewId === crew.id ? "is-selected" : undefined}>
                        <td className="hs-cell-check">
                          <input
                            type="checkbox"
                            aria-label={`Select ${crew.name}`}
                            checked={isChecked}
                            onChange={() => toggleCrewRow(crew.id)}
                          />
                        </td>
                        <td className="hs-cell-name">
                          <div className="hs-row-name">
                            {look ? (
                              <Dot tone={CREW_TONE[crew.status] ?? "blue"} />
                            ) : (
                              <span className="hs-avatar">
                                <Users size={15} />
                              </span>
                            )}
                            <div>
                              <button type="button" className="hs-link" aria-label={`Edit ${crew.name}`} onClick={() => openEditCrew(crew)}>
                                {crew.name}
                              </button>
                              <span className="hs-row-sub">{crew.specialty}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`hs-badge tone-${crewTone}`}>{statusLabel}</span>
                        </td>
                        <td>
                          <div className="hs-progress">
                            <span className={`hs-progress-track tone-${utilizationTone}`}>
                              <i style={{ width: `${crew.utilization}%` }} />
                            </span>
                            <b>{crew.utilization}%</b>
                          </div>
                        </td>
                        <td className="hs-cell-muted">{crew.lead}</td>
                        {look ? (
                          <td>
                            <Two first={`${crew.size} workers`} second={`${crew.capacity} capacity`} />
                          </td>
                        ) : (
                          <>
                            <td className="hs-cell-num">{crew.size} workers</td>
                            <td className="hs-cell-num">{crew.capacity}</td>
                          </>
                        )}
                        <td className="hs-cell-muted">{equipment}</td>
                        <td className="hs-cell-muted">{job?.name ?? "Unassigned"}</td>
                        <td className="hs-cell-muted">{crewMixSummary(crew)}</td>
                        <td className="hs-cell-actions">
                          <button
                            type="button"
                            className="hs-row-action"
                            aria-label={`Delete ${crew.name}`}
                            title="Delete crew"
                            onClick={() => openDeleteCrew(crew)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </Rows>
              </table>
            </div>
          ) : (
            <div className="hs-empty">
              <Users size={28} />
              <strong>{data.crews.length === 0 ? "No crews added yet" : "No crews match that search"}</strong>
              <span>
                {data.crews.length === 0
                  ? "Add your first crew to start scheduling work."
                  : "Try a crew name, foreman, specialty, equipment, or job."}
              </span>
            </div>
          )}

          {look ? (
            <BoardFoot
              label="Crew statuses"
              legend={CREW_KEY}
              perPage={{
                value: crewPerPage,
                label: "Crews per page",
                onPick: (size) => {
                  setCrewPerPage(size);
                  setCrewPage(1);
                }
              }}
              onExport={exportCrewsCsv}
            />
          ) : (
            <div className="hs-index-foot">
              <span className="hs-count-pill">
                {filteredCrewCards.length} {filteredCrewCards.length === 1 ? "crew" : "crews"}
                {crewSelected.size ? ` · ${crewSelected.size} selected` : ""}
              </span>
              <div className="hs-pagination">
                <button
                  type="button"
                  className="hs-page-btn"
                  disabled={crewCurrentPage <= 1}
                  onClick={() => setCrewPage(crewCurrentPage - 1)}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                {Array.from({ length: crewPageCount }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    className={`hs-page-btn${pageNumber === crewCurrentPage ? " active" : ""}`}
                    aria-current={pageNumber === crewCurrentPage ? "page" : undefined}
                    onClick={() => setCrewPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button
                  type="button"
                  className="hs-page-btn"
                  disabled={crewCurrentPage >= crewPageCount}
                  onClick={() => setCrewPage(crewCurrentPage + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
                <label className="hs-qf hs-perpage">
                  <select
                    value={crewPerPage}
                    onChange={(event) => {
                      setCrewPerPage(Number(event.target.value));
                      setCrewPage(1);
                    }}
                    aria-label="Crews per page"
                  >
                    {[10, 25, 50].map((size) => (
                      <option key={size} value={size}>
                        {size} per page
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
              </div>
              <div className="hs-foot-right">
                <button type="button" className="hs-btn" onClick={exportCrewsCsv}>
                  <Download size={15} /> Export
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* in the new look the colours are explained in the card's own foot, as on Month */}
      {!look && <CrewStatusLegend />}

      {/* Portalled to <body>: .crew-rx sets `isolation: isolate`, which would trap
          the backdrop's z-index inside the page and let the topbar paint over it. */}
      {modalMode &&
        createPortal(
          <div className="crew-dialog-backdrop pdx" role="presentation">
            <section
              className="crew-dialog pdx-dialog pdx-crew"
              role="dialog"
              aria-modal="true"
              aria-labelledby="crew-dialog-title"
              aria-describedby="crew-dialog-description"
              data-tutorial-id="crew-dialog"
              ref={crewDialogRef}
            >
              <div className="pdx-glow" aria-hidden="true">
                <span className="pdx-aurora pdx-aurora-1" />
                <span className="pdx-aurora pdx-aurora-2" />
              </div>
              <header className="crew-dialog-header pdx-head">
                <div>
                  <span className="pdx-eyebrow">
                    <span className="pdx-dot" />
                    Crew setup
                  </span>
                  <h2 id="crew-dialog-title" className="pdx-title">
                    {crewDialogTitle.split(" ")[0]} <em>{crewDialogTitle.split(" ").slice(1).join(" ")}</em>
                  </h2>
                  <p className="pdx-sub" id="crew-dialog-description">
                    {modalMode === "edit"
                      ? "Update the crew profile, foreman, and labor/operator mix."
                      : "Create a crew with a foreman and labor/operator mix."}
                  </p>
                </div>
                <button className="pdx-close" aria-label={`Close ${crewDialogTitle}`} type="button" onClick={closeCrewModal}>
                  <X size={18} />
                </button>
              </header>
              <form className="crew-form pdx-form" onSubmit={submitCrew}>
                <label>
                  <span>Crew Name</span>
                  <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Example: Concrete Crew 5" />
                </label>
                <label>
                  <span>Specialty/Type</span>
                  <input value={specialty} onChange={(event) => setSpecialty(event.target.value)} placeholder="Example: Concrete" />
                </label>
                <label>
                  <span>Crew lead</span>
                  <input value={foreman} onChange={(event) => setForeman(event.target.value)} placeholder="Example: Dana Brooks" />
                </label>
                <label>
                  <span>Hourly rate ($ per worker)</span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={rate}
                    onChange={(event) => setRate(event.target.value)}
                    placeholder={`Default ${defaultCrewRate(specialty)}`}
                    title="What one worker on this crew costs per hour; the schedule's labour cost is hours × this rate"
                  />
                </label>
                <div className="crew-size-preview">
                  <span>Size</span>
                  <strong>{computedSize}</strong>
                </div>
                <div className="labor-mix-toolbar">
                  <strong>Labors &amp; Operators</strong>
                  <button className="pdx-add-role" type="button" onClick={addLaborMixRow}>
                    <Plus size={16} /> Add role
                  </button>
                </div>
                <div className="labor-mix-rows">
                  {laborMix.map((item, index) => (
                    <div className="labor-mix-row" key={item.id}>
                      <label>
                        <span>Category</span>
                        <select
                          aria-label={`Category for role ${index + 1}`}
                          value={item.category}
                          onChange={(event) => updateLaborMix(item.id, { category: event.target.value as CrewLaborMixItem["category"] })}
                        >
                          <option>Labor</option>
                          <option>Operator</option>
                        </select>
                      </label>
                      <label>
                        <span>Role</span>
                        <input
                          aria-label={`Role for role ${index + 1}`}
                          value={item.role}
                          onChange={(event) => updateLaborMix(item.id, { role: event.target.value })}
                        />
                      </label>
                      <label>
                        <span>Count</span>
                        <input
                          aria-label={`Count for role ${index + 1}`}
                          type="number"
                          min="1"
                          value={item.count}
                          onChange={(event) => updateLaborMix(item.id, { count: Math.max(1, Number(event.target.value) || 1) })}
                        />
                      </label>
                      <button
                        aria-label={`Remove role ${index + 1}`}
                        className="pdx-role-remove"
                        disabled={laborMix.length === 1}
                        title="Remove role"
                        type="button"
                        onClick={() => removeLaborMixRow(item.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}
                <div className="crew-dialog-actions pdx-actions">
                  <button className="pdx-cancel" type="button" onClick={closeCrewModal}>
                    Cancel
                  </button>
                  {/* Text-only, matching the Projects dialog's Save button. */}
                  <button className="pdx-save" disabled={!canSubmit || isSubmitting} type="submit" {...saving(isSubmitting)}>
                    {crewSubmitLabel}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body
        )}

      {deletingCrew &&
        createPortal(
          <div className="crew-dialog-backdrop pdx" role="presentation">
            <section
              className="crew-dialog pdx-dialog pdx-crew pdx-confirm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="crew-delete-dialog-title"
              aria-describedby="crew-delete-dialog-description"
              ref={deleteDialogRef}
            >
              <div className="pdx-glow" aria-hidden="true">
                <span className="pdx-aurora pdx-aurora-1" />
                <span className="pdx-aurora pdx-aurora-2" />
              </div>
              <header className="crew-dialog-header pdx-head">
                <div>
                  <span className="pdx-eyebrow">
                    <span className="pdx-dot" />
                    Confirm delete
                  </span>
                  <h2 id="crew-delete-dialog-title" className="pdx-title">
                    Delete <em>crew</em>
                  </h2>
                  <p className="pdx-sub" id="crew-delete-dialog-description">
                    This removes the crew and its schedule assignments.
                  </p>
                </div>
                <button className="pdx-close" aria-label="Close Delete Crew" type="button" onClick={closeDeleteCrew}>
                  <X size={18} />
                </button>
              </header>
              <div className="pdx-body">
                <div className="pdx-summary">
                  <span>{deletingCrew.specialty}</span>
                  <strong>{deletingCrew.name}</strong>
                </div>
                <p className="pdx-note">
                  Led by {deletingCrew.lead}, {deletingCrew.size} workers.
                </p>
                {crewDeleteError && (
                  <p className="form-error" role="alert">
                    {crewDeleteError}
                  </p>
                )}
                <div className="pdx-actions">
                  <button className="pdx-cancel" type="button" onClick={closeDeleteCrew}>
                    Cancel
                  </button>
                  <button
                    className="pdx-danger"
                    disabled={isDeletingCrew}
                    type="button"
                    aria-label={`Confirm delete ${deletingCrew.name}`}
                    onClick={confirmDeleteCrew}
                  >
                    <Trash2 size={17} /> {isDeletingCrew ? "Deleting Crew" : "Delete Crew"}
                  </button>
                </div>
              </div>
            </section>
          </div>,
          document.body
        )}
    </div>
  );
}

/** The same five in the new look's foot, and the dot before each crew's name in the colour it has there. */
const CREW_KEY: ReadonlyArray<readonly [BoardTone, string]> = [
  ["green", "Available"],
  ["blue", "On Job"],
  ["red", "Overbooked"],
  ["amber", "In Progress"],
  ["gray", "Unavailable"]
];
const CREW_TONE: Record<string, BoardTone> = { Available: "green", Scheduled: "blue", Overbooked: "red" };

function CrewStatusLegend() {
  return (
    <footer className="crew-legend-footer">
      <div className="crew-status-legend" aria-label="Crew statuses">
        <span>
          <i className="available" /> Available
        </span>
        <span>
          <i className="on-job" /> On Job
        </span>
        <span>
          <i className="overbooked" /> Overbooked
        </span>
        <span>
          <i className="in-progress" /> In Progress
        </span>
        <span>
          <i className="unavailable" /> Unavailable
        </span>
      </div>
    </footer>
  );
}

function activeAssignmentForCrew(data: BootstrapPayload, crewId: string) {
  const assignments = data.assignments.filter((assignment) => assignment.crewId === crewId);
  const activeAssignments = assignments.filter((assignment) => assignment.status !== "DelayIQed");
  return [...(activeAssignments.length > 0 ? activeAssignments : assignments)].sort((a, b) => a.date.localeCompare(b.date))[0];
}

function equipmentForCrewJob(data: BootstrapPayload, job?: Job) {
  if (!job) return "Unassigned";
  const required = job.requiredEquipment.toLowerCase();
  const matches = data.equipment.filter((equipment) => {
    const name = equipment.name.toLowerCase();
    const type = equipment.type.toLowerCase();
    return name.includes(required) || required.includes(type) || type.includes(required);
  });
  return matches.find((equipment) => equipment.assignedTo === job.projectId)?.name ?? matches[0]?.name ?? job.requiredEquipment;
}

function activeJobForProject(data: BootstrapPayload, projectId: string) {
  return (
    data.jobs.find((job) => job.projectId === projectId && job.status !== "Complete") ??
    data.jobs.find((job) => job.projectId === projectId)
  );
}

type FieldAttachment = {
  id: string;
  name: string;
  size: number;
  dataUrl: string;
  isImage: boolean;
};

const MAX_FIELD_ATTACHMENTS = 8;
const MAX_FIELD_ATTACHMENT_BYTES = 15 * 1024 * 1024;
const FIELD_IMAGE_MAX_DIMENSION = 1600;

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

// Downscale/re-encode camera photos so jobsite uploads stay small enough to store and send.
async function compressImageFile(file: File) {
  const originalDataUrl = await readFileAsDataUrl(file);
  if (typeof document === "undefined" || file.type === "image/gif" || file.type === "image/svg+xml") {
    return originalDataUrl;
  }
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not load image"));
      element.src = originalDataUrl;
    });
    const scale = Math.min(1, FIELD_IMAGE_MAX_DIMENSION / Math.max(image.width, image.height));
    if (scale >= 1 && originalDataUrl.length < 500_000) return originalDataUrl;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return originalDataUrl;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const compressed = canvas.toDataURL("image/jpeg", 0.72);
    return compressed.length < originalDataUrl.length ? compressed : originalDataUrl;
  } catch {
    return originalDataUrl;
  }
}

async function fileToFieldAttachment(file: File): Promise<FieldAttachment> {
  const isImage = file.type.startsWith("image/");
  const dataUrl = isImage ? await compressImageFile(file) : await readFileAsDataUrl(file);
  return {
    id: `attach-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name || (isImage ? "photo" : "file"),
    size: file.size,
    dataUrl,
    isImage
  };
}

// A stored photo can be a seed theme key, an uploaded image data URL, or a non-image file data URL.
function fieldPhotoKind(photo: string): "image" | "file" | "swatch" {
  if (/^data:image\//i.test(photo)) return "image";
  if (/^data:/i.test(photo)) return "file";
  if (/^(https?:|blob:|\/)/i.test(photo)) return "image";
  return "swatch";
}

function FieldPhotoThumb({ photo, swatchTheme = "office-building" }: { photo: string; swatchTheme?: string }) {
  const kind = fieldPhotoKind(photo);
  if (kind === "image") {
    return <img className="field-photo-image" src={photo} alt="Field update attachment" loading="lazy" />;
  }
  if (kind === "file") {
    return (
      <a className="field-photo-file" href={photo} target="_blank" rel="noreferrer" title="Open attachment" aria-label="Open attachment">
        <FileText size={18} />
      </a>
    );
  }
  return <span style={{ background: imageThemes[swatchTheme] ?? imageThemes["office-building"] }} />;
}

function FieldUpdatesPage({
  data,
  activeUser,
  reload,
  focus
}: {
  data: BootstrapPayload;
  activeUser: User;
  reload: () => Promise<void>;
  focus?: RecordFocusRequest;
}) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("On Site");
  const [fieldSearch, setFieldSearch] = useState("");
  // HubSpot-style index controls: saved-view tabs, quick filters, column sort, paging, row selection.
  const [fieldView, setFieldView] = useState<"all" | "on-site" | "ready" | "delayed" | "complete">("all");
  const [fieldProjectFilter, setFieldProjectFilter] = useState("all");
  const [fieldStatusFilter, setFieldStatusFilter] = useState("all");
  const [fieldReporterFilter, setFieldReporterFilter] = useState("all");
  const [fieldSortKey, setFieldSortKey] = useState<"posted" | "status" | "progress" | "project" | "reporter">("posted");
  const [fieldSortDir, setFieldSortDir] = useState<"asc" | "desc">("desc");
  const [fieldPage, setFieldPage] = useState(1);
  const [fieldPerPage, setFieldPerPage] = useState(25);
  const [fieldSelected, setFieldSelected] = useState<Set<string>>(() => new Set());
  const [fieldProjectId, setFieldProjectId] = useState(data.projects[0]?.id ?? "");
  const [fieldJobId, setFieldJobId] = useState(data.jobs.find((job) => job.projectId === (data.projects[0]?.id ?? ""))?.id ?? "");
  const [reportProgress, setReportProgress] = useState(false);
  const [percentComplete, setPercentComplete] = useState(0);
  const [lastVariance, setLastVariance] = useState<ScheduleVariance | null>(null);
  const [isSubmittingFieldUpdate, setIsSubmittingFieldUpdate] = useState(false);
  const [fieldUpdateError, setFieldUpdateError] = useState("");
  const [attachments, setAttachments] = useState<FieldAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState("");
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [isReadingFiles, setIsReadingFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Click-to-edit an existing report (the same dialog pattern Crews/Projects use)
  const [editingUpdateId, setEditingUpdateId] = useState<string | null>(null);
  const [editProjectId, setEditProjectId] = useState("");
  const [editJobId, setEditJobId] = useState("");
  const [editStatus, setEditStatus] = useState<Status>("On Site");
  const [editMessage, setEditMessage] = useState("");
  const [editReportProgress, setEditReportProgress] = useState(false);
  const [editPercentComplete, setEditPercentComplete] = useState(0);
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const editDialogRef = useRef<HTMLElement>(null);
  const updatesWithDetails = data.fieldUpdates.map((update) => {
    const user = data.users.find((item) => item.id === update.userId) ?? data.activeUser;
    const project = data.projects.find((item) => item.id === update.projectId);
    const job = update.jobId ? data.jobs.find((item) => item.id === update.jobId) : undefined;
    return { update, user, project, job };
  });
  const fieldReporters = Array.from(new Set(updatesWithDetails.map(({ user }) => user.id))).map(
    (id) => data.users.find((user) => user.id === id) ?? data.activeUser
  );
  const filteredUpdates = updatesWithDetails
    .filter(({ update, user, project, job }) => {
      const query = fieldSearch.trim().toLowerCase();
      const inView =
        fieldView === "all" ||
        (fieldView === "on-site" && update.status === "On Site") ||
        (fieldView === "ready" && update.status === "Ready to Start") ||
        (fieldView === "delayed" && update.status === "DelayIQed") ||
        (fieldView === "complete" && update.status === "Complete");
      const matchesQuery =
        !query ||
        [update.message, update.status, user.name, user.title, project?.name ?? "", job?.name ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return (
        inView &&
        matchesQuery &&
        (fieldProjectFilter === "all" || update.projectId === fieldProjectFilter) &&
        (fieldStatusFilter === "all" || update.status === fieldStatusFilter) &&
        (fieldReporterFilter === "all" || update.userId === fieldReporterFilter)
      );
    })
    .sort((a, b) => {
      const dir = fieldSortDir === "asc" ? 1 : -1;
      switch (fieldSortKey) {
        case "status":
          return dir * a.update.status.localeCompare(b.update.status);
        case "progress":
          return dir * (fieldUpdateProgress(a.update) - fieldUpdateProgress(b.update));
        case "project":
          return dir * (a.project?.name ?? "").localeCompare(b.project?.name ?? "");
        case "reporter":
          return dir * a.user.name.localeCompare(b.user.name);
        case "posted":
        default:
          return dir * a.update.createdAt.localeCompare(b.update.createdAt);
      }
    });
  const onSiteUpdates = data.fieldUpdates.filter((update) => update.status === "On Site").length;
  const delayIQedUpdates = data.fieldUpdates.filter((update) => update.status === "DelayIQed").length;
  const updatesWithPhotos = data.fieldUpdates.filter((update) => update.photos.length > 0).length;
  const fieldProjectJobs = data.jobs.filter((job) => job.projectId === fieldProjectId);
  const canSubmitFieldUpdate = fieldProjectId.trim().length > 0 && message.trim().length >= 3;
  // The drop zone doubles as the working state: the particle cloud
  // plays while chosen files are read and optimised, and again while a submit
  // carries them up to the server.
  const uploadingAttachments = isSubmittingFieldUpdate && attachments.length > 0;
  const attachmentNoun = attachments.every((item) => item.isImage) ? "photo" : "file";
  const dropzoneLabel = uploadingAttachments
    ? `Uploading ${attachments.length} ${attachmentNoun}${attachments.length === 1 ? "" : "s"}…`
    : isReadingFiles
      ? "Processing files…"
      : "Add jobsite photos or files";

  // Progress is reported against a job, so the control only makes sense once
  // one is linked. Same maths the server flags against — see shared/progress.ts.
  const progressJob = fieldJobId ? data.jobs.find((job) => job.id === fieldJobId) : undefined;
  const canReportProgress = Boolean(progressJob);
  const plannedToday = progressJob
    ? plannedPercentAt(
        progressJob,
        dashboardToday,
        scheduleCalendar(data.jobs.reduce((min, job) => (job.startDate < min ? job.startDate : min), progressJob.startDate))
      )
    : 0;
  const progressDrift = percentComplete - plannedToday;
  const editingUpdate = editingUpdateId ? data.fieldUpdates.find((item) => item.id === editingUpdateId) : undefined;
  const editProjectJobs = data.jobs.filter((job) => job.projectId === editProjectId);
  const rootRef = useRef<HTMLDivElement>(null);
  useHudMotion(rootRef);
  useModalDialog(editDialogRef, closeEditUpdate, editingUpdate !== undefined);

  function updateFieldProject(projectId: string) {
    setFieldProjectId(projectId);
    setFieldJobId(data.jobs.find((job) => job.projectId === projectId)?.id ?? "");
  }

  function openEditUpdate(update: FieldUpdate) {
    setEditingUpdateId(update.id);
    setEditProjectId(update.projectId);
    setEditJobId(update.jobId ?? "");
    setEditStatus(update.status);
    setEditMessage(update.message);
    setEditReportProgress(update.percentComplete != null);
    setEditPercentComplete(update.percentComplete ?? 0);
    setEditError("");
  }

  function closeEditUpdate() {
    setEditingUpdateId(null);
    setEditError("");
  }

  function changeEditProject(projectId: string) {
    setEditProjectId(projectId);
    // the linked job has to belong to the project it is filed under
    setEditJobId(data.jobs.find((job) => job.projectId === projectId)?.id ?? "");
  }

  async function saveEditUpdate(event: FormEvent) {
    event.preventDefault();
    if (!editingUpdate || isSavingEdit) return;
    if (editMessage.trim().length < 3) {
      setEditError("Add a note of at least 3 characters.");
      return;
    }
    setIsSavingEdit(true);
    setEditError("");
    try {
      const result = await updateFieldUpdate(editingUpdate.id, {
        projectId: editProjectId,
        jobId: editJobId || undefined,
        userId: editingUpdate.userId,
        message: editMessage.trim(),
        status: editStatus,
        photos: editingUpdate.photos,
        // progress needs a job to hang on; drop the number if the link was cleared
        percentComplete: editReportProgress && editJobId ? editPercentComplete : undefined
      });
      await showSaved();
      setLastVariance(result.variance);
      closeEditUpdate();
      await reload();
    } catch (error) {
      setEditError(error instanceof Error ? error.message : "Field update could not be saved.");
    } finally {
      setIsSavingEdit(false);
    }
  }

  function jumpToFieldUpdateForm() {
    document.getElementById("field-update-entry")?.scrollIntoView({ block: "start", behavior: "smooth" });
    document.getElementById("field-update-message")?.focus();
  }

  async function addFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setAttachmentError("");
    const incoming = Array.from(fileList);
    const remainingSlots = MAX_FIELD_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) {
      setAttachmentError(`You can attach up to ${MAX_FIELD_ATTACHMENTS} files per update.`);
      return;
    }

    const withinCount = incoming.slice(0, remainingSlots);
    const accepted = withinCount.filter((file) => {
      if (file.size > MAX_FIELD_ATTACHMENT_BYTES) {
        setAttachmentError(`"${file.name}" is larger than ${formatFileSize(MAX_FIELD_ATTACHMENT_BYTES)} and was skipped.`);
        return false;
      }
      return true;
    });
    if (incoming.length > remainingSlots) {
      setAttachmentError(`You can attach up to ${MAX_FIELD_ATTACHMENTS} files per update — extra files were skipped.`);
    }
    if (accepted.length === 0) return;

    setIsReadingFiles(true);
    try {
      const next = await Promise.all(accepted.map((file) => fileToFieldAttachment(file)));
      setAttachments((current) => [...current, ...next].slice(0, MAX_FIELD_ATTACHMENTS));
    } catch {
      setAttachmentError("One or more files could not be read. Please try again.");
    } finally {
      setIsReadingFiles(false);
    }
  }

  function removeAttachment(id: string) {
    setAttachments((current) => current.filter((item) => item.id !== id));
  }

  function onFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    void addFiles(event.target.files);
    event.target.value = "";
  }

  function onDropFiles(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDraggingFiles(false);
    void addFiles(event.dataTransfer.files);
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  async function submitUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmitFieldUpdate || isSubmittingFieldUpdate || isReadingFiles) return;

    setIsSubmittingFieldUpdate(true);
    setFieldUpdateError("");

    try {
      const result = await createFieldUpdate({
        projectId: fieldProjectId,
        jobId: fieldJobId || undefined,
        userId: activeUser.id,
        message: message.trim(),
        status,
        photos: attachments.map((item) => item.dataUrl),
        // Only send a number when the crew actually reported one — a note-only
        // update must stay a log entry and never touch the schedule.
        percentComplete: reportProgress && canReportProgress ? percentComplete : undefined
      });
      await showSaved();
      setMessage("");
      setAttachments([]);
      setAttachmentError("");
      // Tell the crew their number landed and whether it raised a question for
      // the PM — the report is never silently swallowed.
      setLastVariance(result.variance);
      await reload();
    } catch (error) {
      setFieldUpdateError(error instanceof Error ? error.message : "Field update could not be added.");
    } finally {
      setIsSubmittingFieldUpdate(false);
    }
  }

  // ---- HubSpot index helpers: saved views, paging, selection, sorting, export ----
  const readyUpdates = data.fieldUpdates.filter((update) => update.status === "Ready to Start").length;
  const completeUpdates = data.fieldUpdates.filter((update) => update.status === "Complete").length;
  const fieldViews: Array<{ id: typeof fieldView; label: string; icon: typeof ClipboardList; count: number }> = [
    { id: "all", label: "All updates", icon: ClipboardList, count: data.fieldUpdates.length },
    { id: "on-site", label: "On site", icon: MapPin, count: onSiteUpdates },
    { id: "ready", label: "Ready to start", icon: CalendarDays, count: readyUpdates },
    { id: "delayed", label: "DelayIQed", icon: AlertTriangle, count: delayIQedUpdates },
    { id: "complete", label: "Complete", icon: CheckCircle2, count: completeUpdates }
  ];
  const fieldPageCount = Math.max(1, Math.ceil(filteredUpdates.length / fieldPerPage));
  const fieldCurrentPage = Math.min(fieldPage, fieldPageCount);
  const pagedUpdates = filteredUpdates.slice((fieldCurrentPage - 1) * fieldPerPage, fieldCurrentPage * fieldPerPage);
  const fieldActiveFilters = [fieldProjectFilter, fieldStatusFilter, fieldReporterFilter].filter((value) => value !== "all").length;
  const allFieldRowsSelected = pagedUpdates.length > 0 && pagedUpdates.every(({ update }) => fieldSelected.has(update.id));
  const toggleFieldRow = (id: string) =>
    setFieldSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllFieldRows = () =>
    setFieldSelected((prev) => {
      const next = new Set(prev);
      pagedUpdates.forEach(({ update }) => (allFieldRowsSelected ? next.delete(update.id) : next.add(update.id)));
      return next;
    });
  const toggleFieldSort = (key: typeof fieldSortKey) => {
    if (fieldSortKey === key) setFieldSortDir((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setFieldSortKey(key);
      setFieldSortDir(key === "posted" || key === "progress" ? "desc" : "asc");
    }
  };
  const clearFieldFilters = () => {
    setFieldProjectFilter("all");
    setFieldStatusFilter("all");
    setFieldReporterFilter("all");
    setFieldSearch("");
    setFieldPage(1);
  };
  /* A notification pointed at one of these rows: clear the saved view and every filter that
     could hide it, turn to the page it lands on, and light it. */
  const focusedId = useRecordFocus(
    focus ?? null,
    filteredUpdates.map((row) => row.update.id),
    fieldPerPage,
    setFieldPage,
    () => {
      setFieldView("all");
      clearFieldFilters();
    }
  );
  const fieldSortHeader = (key: typeof fieldSortKey, label: string, className = "") => (
    <th className={`${className}${fieldSortKey === key ? " sorted" : ""}`.trim()}>
      <button type="button" onClick={() => toggleFieldSort(key)}>
        {label}
        <ChevronDown style={{ transform: fieldSortKey === key && fieldSortDir === "desc" ? "rotate(180deg)" : undefined }} />
      </button>
    </th>
  );
  const reporterInitials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  const exportFieldUpdatesCsv = () => {
    const header = ["Reported by", "Role", "Status", "Progress", "Update", "Project", "Job", "Photos", "Posted"];
    const rows = filteredUpdates.map(({ update, user, project, job }) => [
      user.name,
      user.title,
      update.status,
      `${fieldUpdateProgress(update)}%`,
      update.message,
      project?.name ?? "Unassigned",
      job?.name ?? "No job linked",
      update.photos.length,
      update.createdAt
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "buildflow-field-updates.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // the new look opens the page the way Home opens: its search is the big bar and its views are the chips (look/Hero.tsx)
  const look = lookOn();
  // in the new look they stand in the big bar, as Month's do
  const quickFilters = (
    <>
      <label className={`hs-qf${fieldProjectFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={fieldProjectFilter}
          onChange={(event) => {
            setFieldProjectFilter(event.target.value);
            setFieldPage(1);
          }}
          aria-label="Filter field updates by project"
        >
          <option value="all">{look ? "All projects" : "Project"}</option>
          {data.projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${fieldStatusFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={fieldStatusFilter}
          onChange={(event) => {
            setFieldStatusFilter(event.target.value);
            setFieldPage(1);
          }}
          aria-label="Filter field updates by status"
        >
          <option value="all">{look ? "All statuses" : "Status"}</option>
          <option value="On Site">On Site</option>
          <option value="Ready to Start">Ready to Start</option>
          <option value="DelayIQed">DelayIQed</option>
          <option value="Complete">Complete</option>
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${fieldReporterFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={fieldReporterFilter}
          onChange={(event) => {
            setFieldReporterFilter(event.target.value);
            setFieldPage(1);
          }}
          aria-label="Filter field updates by reporter"
        >
          <option value="all">{look ? "Everyone" : "Reported by"}</option>
          {fieldReporters.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
    </>
  );
  return (
    <div className="page-stack field-updates-page field-rx hs-index" ref={rootRef}>
      <div className="dx-bg" aria-hidden="true">
        <span className="dx-aurora dx-aurora-1" />
        <span className="dx-aurora dx-aurora-2" />
        <span className="dx-aurora dx-aurora-3" />
      </div>
      <div className="dx-cursor" aria-hidden="true" />
      {/* HubSpot-style index page: the title ⌄ + Add as the page's banner (skin §91), a
          compact KPI strip, then a white index card with saved-view tabs, Search / Filter /
          Sort, quick filters, a checkbox table carrying every former card field, and a
          footer. The composer below it (and the variance loop it drives) is unchanged. */}
      {look ? (
        <LookOpening
          page="field"
          name="Field Updates"
          rest={`${onSiteUpdates} on site`}
          id="field-index-title"
          tutorialId="field-page-title"
          top={
            <>
              Field · {data.fieldUpdates.length} {data.fieldUpdates.length === 1 ? "update" : "updates"}
            </>
          }
          sub="What the crews report from site: status, progress and photos."
          search={{
            label: "Search field updates",
            value: fieldSearch,
            onChange: (value) => {
              setFieldSearch(value);
              setFieldPage(1);
            },
            to: '[aria-labelledby="field-index-title"]',
            filters: quickFilters,
            clear: fieldActiveFilters > 0 ? clearFieldFilters : undefined
          }}
          main={{ label: "Add Field Update", icon: <Plus size={16} />, title: "Add Field Update", onClick: jumpToFieldUpdateForm }}
          views={{
            label: "Field update views",
            list: fieldViews,
            current: fieldView,
            onPick: (id) => {
              setFieldView(id as typeof fieldView);
              setFieldPage(1);
            }
          }}
        />
      ) : (
        <div className="hs-index-head">
          <h1 className="hs-index-title" id="field-index-title" data-tutorial-id="field-page-title">
            <TextReveal text="Field Updates" nested />
            <button type="button" aria-label="Show all field updates" title="All updates" onClick={() => setFieldView("all")}>
              <ChevronDown size={16} />
            </button>
          </h1>
          <div className="hs-index-actions">
            <button className="hs-btn hs-btn-primary" type="button" title="Add Field Update" onClick={jumpToFieldUpdateForm}>
              <Plus size={16} /> Add Field Update
            </button>
          </div>
        </div>
      )}

      <div className="hs-kpis">
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-blue">
            <ClipboardList />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Total Updates</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(data.fieldUpdates.length)} />
            </span>
            {look && (
              <span className="hs-kpi-note">
                from {fieldReporters.length} {fieldReporters.length === 1 ? "person" : "people"}
              </span>
            )}
          </div>
        </div>
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-green">
            <MapPin />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">On Site</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(onSiteUpdates)} />
            </span>
            {look && <span className="hs-kpi-note">of {data.fieldUpdates.length} updates</span>}
          </div>
        </div>
        <div className="hs-kpi">
          <span className={`hs-kpi-ico tone-${delayIQedUpdates > 0 ? "red" : "green"}`}>
            <AlertTriangle />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">DelayIQed</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(delayIQedUpdates)} />
            </span>
            {look && <span className="hs-kpi-note">of {data.fieldUpdates.length} updates</span>}
          </div>
        </div>
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-violet">
            <ImagePlus />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">With Photos</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(updatesWithPhotos)} />
            </span>
            {look && (
              <span className="hs-kpi-note">{data.fieldUpdates.reduce((sum, update) => sum + update.photos.length, 0)} photos in all</span>
            )}
          </div>
        </div>
      </div>

      <div className="hs-index-main">
        <section className="hs-index-card" aria-labelledby="field-index-title">
          {!look && (
            <div className="hs-views" role="tablist" aria-label="Field update views">
              {fieldViews.map((view) => {
                const ViewIcon = view.icon;
                return (
                  <button
                    key={view.id}
                    type="button"
                    role="tab"
                    aria-selected={fieldView === view.id}
                    className={`hs-view${fieldView === view.id ? " active" : ""}`}
                    onClick={() => {
                      setFieldView(view.id);
                      setFieldPage(1);
                    }}
                  >
                    <ViewIcon />
                    {view.label}
                    <span className="hs-view-count">{view.count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {look ? (
            <>
              <p className="rc-how">Click a report to correct it, a heading to sort by it, or tick reports to count them.</p>
              <BoardHead
                stamp={["Updates", filteredUpdates.length]}
                title={fieldViews.find((view) => view.id === fieldView)?.label}
                range={rangeOf({
                  page: fieldCurrentPage,
                  perPage: fieldPerPage,
                  shown: filteredUpdates.length,
                  total: data.fieldUpdates.length,
                  selected: fieldSelected.size
                })}
              >
                <SortedBy by={fieldSortKey} down={fieldSortDir === "desc"} onTurn={() => toggleFieldSort(fieldSortKey)} />
                <Pages page={fieldCurrentPage} count={fieldPageCount} onPick={setFieldPage} />
              </BoardHead>
            </>
          ) : (
            <>
              <div className="hs-toolbar">
                <label className="hs-search">
                  <Search size={15} />
                  <input
                    aria-label="Search field updates"
                    placeholder="Search field updates"
                    value={fieldSearch}
                    onChange={(event) => {
                      setFieldSearch(event.target.value);
                      setFieldPage(1);
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={`hs-chip${fieldActiveFilters ? " active" : ""}`}
                  onClick={clearFieldFilters}
                  title={fieldActiveFilters ? "Clear filters" : "Use the filters below"}
                >
                  <SlidersHorizontal />
                  Filter{fieldActiveFilters ? ` · ${fieldActiveFilters}` : ""}
                </button>
                <button
                  type="button"
                  className={`hs-chip${fieldSortKey !== "posted" ? " active" : ""}`}
                  onClick={() => toggleFieldSort("posted")}
                >
                  <ChevronDown style={{ transform: fieldSortKey === "posted" && fieldSortDir === "desc" ? "rotate(180deg)" : undefined }} />
                  Sort by {fieldSortKey}
                </button>
                <div className="hs-toolbar-right">
                  <span className="hs-cell-muted">
                    {filteredUpdates.length} of {data.fieldUpdates.length}
                  </span>
                </div>
              </div>

              <div className="hs-quickfilters">
                {quickFilters}
                <button type="button" className="hs-qf-link" onClick={clearFieldFilters}>
                  <SlidersHorizontal />
                  {fieldActiveFilters ? "Clear filters" : "Advanced filters"}
                </button>
              </div>
            </>
          )}

          {pagedUpdates.length > 0 ? (
            <div className="hs-table-wrap">
              <table className="hs-table">
                <thead>
                  <tr>
                    <th className="hs-cell-check">
                      <input
                        type="checkbox"
                        aria-label="Select all field updates on this page"
                        checked={allFieldRowsSelected}
                        onChange={toggleAllFieldRows}
                      />
                    </th>
                    {fieldSortHeader("reporter", "Reported by", "hs-cell-name")}
                    <th>Update</th>
                    {fieldSortHeader("status", "Status")}
                    {fieldSortHeader("progress", "Progress")}
                    {fieldSortHeader("project", look ? "Project · job" : "Project")}
                    {!look && <th>Job</th>}
                    <th>Photos</th>
                    {fieldSortHeader("posted", "Posted")}
                    <th className="hs-cell-actions" aria-label="Row actions" />
                  </tr>
                </thead>
                <Rows fills all={data.fieldUpdates.map((update) => update.id)}>
                  {pagedUpdates.map(({ update, user, project, job }) => {
                    const progress = fieldUpdateProgress(update);
                    const progressTone = update.status === "DelayIQed" ? "red" : update.status === "Ready to Start" ? "amber" : "green";
                    const updateTone =
                      update.status === "DelayIQed"
                        ? "red"
                        : update.status === "Ready to Start"
                          ? "amber"
                          : update.status === "Complete"
                            ? "green"
                            : "blue";
                    const photoCount = update.photos.length;
                    const isChecked = fieldSelected.has(update.id);
                    return (
                      <tr
                        key={update.id}
                        data-bf-focus={update.id}
                        className={indexRowClass(isChecked || editingUpdateId === update.id, focusedId === update.id)}
                      >
                        <td className="hs-cell-check">
                          <input
                            type="checkbox"
                            aria-label={`Select field update from ${user.name}`}
                            checked={isChecked}
                            onChange={() => toggleFieldRow(update.id)}
                          />
                        </td>
                        <td className="hs-cell-name">
                          <div className="hs-row-name">
                            {look ? (
                              <Dot tone={updateTone} />
                            ) : (
                              <span className={`hs-avatar tone-${updateTone}`}>{reporterInitials(user.name)}</span>
                            )}
                            <div>
                              <button
                                type="button"
                                className="hs-link"
                                aria-label={`Edit field update from ${user.name}`}
                                onClick={() => openEditUpdate(update)}
                              >
                                {user.name}
                              </button>
                              <span className="hs-row-sub">{user.title}</span>
                            </div>
                          </div>
                        </td>
                        <td className="hs-cell-muted hs-cell-wrap">{update.message}</td>
                        <td>
                          <span className={`hs-badge tone-${updateTone}`}>{update.status}</span>
                        </td>
                        <td>
                          <div className="hs-progress">
                            <span className={`hs-progress-track tone-${progressTone}`}>
                              <i style={{ width: `${progress}%` }} />
                            </span>
                            <b>{progress}%</b>
                          </div>
                        </td>
                        {look ? (
                          <td>
                            <Two first={project?.name ?? "Unassigned"} second={job?.name ?? "No job linked"} />
                          </td>
                        ) : (
                          <>
                            <td className="hs-cell-muted">{project?.name ?? "Unassigned"}</td>
                            <td className="hs-cell-muted">{job?.name ?? "No job linked"}</td>
                          </>
                        )}
                        <td className="hs-cell-muted">
                          {photoCount > 0 && (
                            <span className="hs-thumbs" aria-hidden="true">
                              {update.photos.slice(0, 3).map((photo, index) => (
                                <FieldPhotoThumb key={`${update.id}-${index}`} photo={photo} />
                              ))}
                            </span>
                          )}
                          {photoCount === 0 ? "No photos attached" : `${photoCount} photo${photoCount === 1 ? "" : "s"}`}
                        </td>
                        <td className="hs-cell-muted">{formatTime(update.createdAt)}</td>
                        <td className="hs-cell-actions">
                          <button
                            type="button"
                            className="hs-row-action edit"
                            aria-label={`Correct field update from ${user.name}`}
                            title="Correct this report"
                            onClick={() => openEditUpdate(update)}
                          >
                            <Pencil size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </Rows>
              </table>
            </div>
          ) : (
            <div className="hs-empty">
              <ClipboardList size={28} />
              <strong>{data.fieldUpdates.length === 0 ? "No field updates added yet" : "No field updates match that search"}</strong>
              <span>
                {data.fieldUpdates.length === 0
                  ? "Create a project before posting jobsite updates."
                  : "Try a crew lead, project, job, status, or update note."}
              </span>
            </div>
          )}

          {look ? (
            <BoardFoot
              label="Update statuses"
              legend={[
                ["blue", "On site"],
                ["amber", "Ready to start"],
                ["red", "DelayIQed"],
                ["green", "Complete"]
              ]}
              perPage={{
                value: fieldPerPage,
                label: "Field updates per page",
                onPick: (size) => {
                  setFieldPerPage(size);
                  setFieldPage(1);
                }
              }}
              onExport={exportFieldUpdatesCsv}
            />
          ) : (
            <div className="hs-index-foot">
              <span className="hs-count-pill">
                {filteredUpdates.length} {filteredUpdates.length === 1 ? "update" : "updates"}
                {fieldSelected.size ? ` · ${fieldSelected.size} selected` : ""}
              </span>
              <div className="hs-pagination">
                <button
                  type="button"
                  className="hs-page-btn"
                  disabled={fieldCurrentPage <= 1}
                  onClick={() => setFieldPage(fieldCurrentPage - 1)}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                {Array.from({ length: fieldPageCount }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    className={`hs-page-btn${pageNumber === fieldCurrentPage ? " active" : ""}`}
                    aria-current={pageNumber === fieldCurrentPage ? "page" : undefined}
                    onClick={() => setFieldPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button
                  type="button"
                  className="hs-page-btn"
                  disabled={fieldCurrentPage >= fieldPageCount}
                  onClick={() => setFieldPage(fieldCurrentPage + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
                <label className="hs-qf hs-perpage">
                  <select
                    value={fieldPerPage}
                    onChange={(event) => {
                      setFieldPerPage(Number(event.target.value));
                      setFieldPage(1);
                    }}
                    aria-label="Field updates per page"
                  >
                    {[10, 25, 50].map((size) => (
                      <option key={size} value={size}>
                        {size} per page
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
              </div>
              <div className="hs-foot-right">
                <button type="button" className="hs-btn" onClick={exportFieldUpdatesCsv}>
                  <Download size={15} /> Export
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="crew-directory-card field-entry-card" id="field-update-entry">
        <header className="crew-card-header">
          <span className="crew-card-icon field-card-icon">
            <ClipboardList size={26} />
          </span>
          <div>
            <h2>Add Field Update</h2>
            <p>Post a jobsite status, note, and field signal.</p>
          </div>
          <span className="crew-status-pill ready">Open</span>
        </header>

        <div className="field-entry-body">
          <form className="form-stack" onSubmit={submitUpdate}>
            <label>
              Project
              <select aria-label="Field update project" value={fieldProjectId} onChange={(event) => updateFieldProject(event.target.value)}>
                {data.projects.length === 0 && <option value="">Create a project first</option>}
                {data.projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Job
              <select aria-label="Field update job" value={fieldJobId} onChange={(event) => setFieldJobId(event.target.value)}>
                <option value="">No job linked</option>
                {fieldProjectJobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select value={status} onChange={(event) => setStatus(event.target.value as Status)}>
                <option>On Site</option>
                <option>Ready to Start</option>
                <option>DelayIQed</option>
                <option>Complete</option>
              </select>
            </label>

            {/* Percent complete — the field half of the schedule loop. Optional
                by design: reporting a number is a claim about the plan, and a
                crew with nothing to claim should be able to just leave a note. */}
            <div className="fp-progress" data-reporting={reportProgress && canReportProgress ? "on" : "off"}>
              <label className="fp-progress-toggle">
                <input
                  type="checkbox"
                  checked={reportProgress && canReportProgress}
                  disabled={!canReportProgress}
                  onChange={(event) => setReportProgress(event.target.checked)}
                />
                <span>
                  <Gauge size={16} /> Report percent complete
                </span>
              </label>

              {!canReportProgress && <p className="fp-progress-hint">Link a job above to report progress against it.</p>}

              {reportProgress && canReportProgress && (
                <div className="fp-progress-body">
                  <div className="fp-progress-readout">
                    <strong>{percentComplete}%</strong>
                    <span>complete</span>
                  </div>
                  <input
                    className="fp-progress-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={percentComplete}
                    aria-label="Percent complete"
                    aria-describedby="fp-progress-plan"
                    onChange={(event) => setPercentComplete(Number(event.target.value))}
                  />
                  <div className="fp-progress-scale" aria-hidden="true">
                    <span>0</span>
                    <span>50</span>
                    <span>100</span>
                  </div>
                  <p className="fp-progress-plan" id="fp-progress-plan">
                    Planned today: <strong>{plannedToday}%</strong>
                    {progressDrift <= -5 && <em className="fp-drift behind">{Math.abs(progressDrift)}% behind plan</em>}
                    {progressDrift >= 5 && <em className="fp-drift ahead">{progressDrift}% ahead of plan</em>}
                    {progressDrift > -5 && progressDrift < 5 && <em className="fp-drift on">on plan</em>}
                  </p>
                </div>
              )}
            </div>

            <label>
              Update
              <textarea
                id="field-update-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Crew progress, materials, safety notes..."
              />
            </label>

            <div className="field-upload">
              <span className="field-upload-title">
                <Paperclip size={16} /> Photos &amp; files
                <em>
                  {attachments.length}/{MAX_FIELD_ATTACHMENTS}
                </em>
              </span>
              <div
                className={`field-dropzone${isDraggingFiles ? " dragging" : ""}`}
                role="button"
                tabIndex={0}
                onClick={openFilePicker}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openFilePicker();
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDraggingFiles(true);
                }}
                onDragLeave={() => setIsDraggingFiles(false)}
                onDrop={onDropFiles}
              >
                <input
                  ref={fileInputRef}
                  className="field-file-input"
                  type="file"
                  multiple
                  onChange={onFileInputChange}
                  aria-label="Add photos or files to this field update"
                />
                {isReadingFiles || uploadingAttachments ? (
                  <CloudLoader compact className="field-dropzone-cloud" />
                ) : (
                  <span className="field-dropzone-icon">
                    <ImagePlus size={22} />
                  </span>
                )}
                <strong>{dropzoneLabel}</strong>
                <span className="field-dropzone-hint">
                  Drag &amp; drop or <em>browse</em> — images are optimized automatically.
                </span>
              </div>

              {attachmentError && (
                <p className="form-error field-attachment-error" role="alert">
                  {attachmentError}
                </p>
              )}

              {attachments.length > 0 && (
                <ul className="field-attachment-grid">
                  {attachments.map((item) => (
                    <li key={item.id} className={`field-attachment${item.isImage ? " is-image" : " is-file"}`}>
                      {item.isImage ? (
                        <img src={item.dataUrl} alt={item.name} />
                      ) : (
                        <span className="field-attachment-fileicon">
                          <FileText size={22} />
                        </span>
                      )}
                      <span className="field-attachment-meta">
                        <strong title={item.name}>{item.name}</strong>
                        <em>{formatFileSize(item.size)}</em>
                      </span>
                      <button
                        type="button"
                        className="field-attachment-remove"
                        onClick={() => removeAttachment(item.id)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {fieldUpdateError && (
              <p className="form-error" role="alert">
                {fieldUpdateError}
              </p>
            )}

            {/* Close the loop back to the crew: their number landed, and if it
                contradicted the plan, someone is now looking at it. Without
                this the field reports into a void and stops bothering. */}
            {lastVariance && (
              <div className="fp-raised" role="status">
                <ShieldAlert size={16} />
                <div>
                  <strong>Progress logged — and it flagged a schedule variance.</strong>
                  <p>
                    You reported {lastVariance.reportedPercent}% against a plan of {lastVariance.plannedPercent}%.
                    {lastVariance.proposal.projectSlipDays > 0
                      ? ` That forecastIQs the project ${lastVariance.proposal.projectSlipDays} day${lastVariance.proposal.projectSlipDays === 1 ? "" : "s"} late.`
                      : " The schedule has float to absorb it."}{" "}
                    The dates haven't changed — a project manager reviews it first.
                  </p>
                </div>
                <button type="button" className="fp-raised-dismiss" onClick={() => setLastVariance(null)} aria-label="Dismiss">
                  <X size={15} />
                </button>
              </div>
            )}

            <button
              className="primary-button"
              disabled={!canSubmitFieldUpdate || isSubmittingFieldUpdate || isReadingFiles}
              type="submit"
              {...saving(isSubmittingFieldUpdate)}
            >
              <Plus size={17} /> {isSubmittingFieldUpdate ? "Adding Field Update" : "Add Field Update"}
            </button>
          </form>
        </div>
      </section>

      {/* Edit dialog. Portalled to <body> because `.field-rx` sets
          `isolation: isolate`, which would trap a fixed backdrop inside the page
          stacking context. Same `.pdx` shell + useModalDialog a11y as Crews. */}
      {editingUpdate &&
        createPortal(
          <div className="crew-dialog-backdrop pdx" role="presentation">
            <section
              className="crew-dialog pdx-dialog pdx-field"
              role="dialog"
              aria-modal="true"
              aria-labelledby="field-edit-title"
              aria-describedby="field-edit-description"
              ref={editDialogRef}
            >
              <div className="pdx-glow" aria-hidden="true">
                <span className="pdx-aurora pdx-aurora-1" />
                <span className="pdx-aurora pdx-aurora-2" />
              </div>
              <header className="crew-dialog-header pdx-head">
                <div>
                  <span className="pdx-eyebrow">
                    <span className="pdx-dot" />
                    Field update
                  </span>
                  <h2 id="field-edit-title" className="pdx-title">
                    Correct <em>this report</em>
                  </h2>
                  <p className="pdx-sub" id="field-edit-description">
                    Filed by {data.users.find((item) => item.id === editingUpdate.userId)?.name ?? "the field"} on{" "}
                    {formatTime(editingUpdate.createdAt)}. The author and timestamp stay as filed.
                  </p>
                </div>
                <button className="pdx-close" aria-label="Close edit field update" type="button" onClick={closeEditUpdate}>
                  <X size={18} />
                </button>
              </header>

              <form className="crew-form pdx-form" onSubmit={saveEditUpdate}>
                <label>
                  <span>Project</span>
                  <select value={editProjectId} onChange={(event) => changeEditProject(event.target.value)}>
                    {data.projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Job</span>
                  <select value={editJobId} onChange={(event) => setEditJobId(event.target.value)}>
                    <option value="">No job linked</option>
                    {editProjectJobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  <span>Status</span>
                  {/* same four the entry form offers */}
                  <select value={editStatus} onChange={(event) => setEditStatus(event.target.value as Status)}>
                    <option>On Site</option>
                    <option>Ready to Start</option>
                    <option>DelayIQed</option>
                    <option>Complete</option>
                  </select>
                </label>

                <label>
                  <span>Percent complete{editReportProgress && editJobId ? `: ${editPercentComplete}%` : ""}</span>
                  {editReportProgress && editJobId ? (
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={editPercentComplete}
                      onChange={(event) => setEditPercentComplete(Number(event.target.value))}
                    />
                  ) : (
                    <button type="button" className="pdx-add-role" disabled={!editJobId} onClick={() => setEditReportProgress(true)}>
                      <Gauge size={16} /> {editJobId ? "Report progress" : "Link a job first"}
                    </button>
                  )}
                </label>

                <label className="project-form-wide">
                  <span>Update</span>
                  <textarea
                    rows={4}
                    value={editMessage}
                    onChange={(event) => setEditMessage(event.target.value)}
                    {...wrong(Boolean(editError) && editMessage.trim().length < 3)}
                    placeholder="Crew progress, materials, safety notes..."
                  />
                </label>

                {editingUpdate.photos.length > 0 && (
                  <p className="project-form-wide pdx-note">
                    {editingUpdate.photos.length}{" "}
                    {editingUpdate.photos.length === 1 ? "attached photo/file stays" : "attached photos/files stay"} with this update.
                  </p>
                )}

                {editError && (
                  <p className="project-form-wide form-error" role="alert">
                    {editError}
                  </p>
                )}

                <div className="pdx-actions">
                  <button type="button" className="outline-button" onClick={closeEditUpdate}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-button" disabled={isSavingEdit} {...saving(isSavingEdit)}>
                    {isSavingEdit ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body
        )}
    </div>
  );
}

function DelayIQsPage({
  data,
  activeUser,
  reload,
  focus
}: {
  data: BootstrapPayload;
  activeUser: User;
  reload: () => Promise<void>;
  focus?: RecordFocusRequest;
}) {
  // the trade this workspace runs — its own delayIQ categories replace the generic six
  const tradeProfile = useTradeProfile();
  // A Member gets the read-only crew view. This used to read `role !== "Crew Lead"` — a job
  // title that had nothing to do with the server's answer; `delayiq.log` is not in a Member's
  // grants, so the button and POST /api/delayIQs now agree for the first time.
  const canCreate = activeUser.permission !== "member" && data.projects.length > 0;
  const [title, setTitle] = useState("");
  const [delayIQProjectId, setDelayIQProjectId] = useState(data.projects[0]?.id ?? "");
  // HubSpot-style index controls: saved-view tabs, quick filters, search, column sort, paging, row selection.
  const [delayView, setDelayView] = useState<"all" | "open" | "monitoring" | "resolved">("all");
  const [delayProjectFilter, setDelayProjectFilter] = useState("all");
  const [delaySeverityFilter, setDelaySeverityFilter] = useState("all");
  const [delayCategoryFilter, setDelayCategoryFilter] = useState("all");
  const [delaySearch, setDelaySearch] = useState("");
  const [delaySortKey, setDelaySortKey] = useState<"reported" | "impact" | "severity" | "title" | "status">("reported");
  const [delaySortDir, setDelaySortDir] = useState<"asc" | "desc">("desc");
  const [delayPage, setDelayPage] = useState(1);
  const [delayPerPage, setDelayPerPage] = useState(25);
  const [delaySelected, setDelaySelected] = useState<Set<string>>(() => new Set());
  // KPI row figures, all read straight off the logged delayIQs
  const openDelayIQs = data.delayIQs.filter((delayIQ) => delayIQ.status === "Open").length;
  const highSeverityDelayIQs = data.delayIQs.filter((delayIQ) => delayIQ.severity === "High").length;
  const totalImpactDays = data.delayIQs.reduce((sum, delayIQ) => sum + delayIQ.impactDays, 0);
  const rootRef = useRef<HTMLDivElement>(null);
  useHudMotion(rootRef);

  useEffect(() => {
    if (delayIQProjectId && data.projects.some((project) => project.id === delayIQProjectId)) return;
    setDelayIQProjectId(data.projects[0]?.id ?? "");
  }, [data.projects, delayIQProjectId]);

  async function submitDelayIQ() {
    if (!title.trim() || !delayIQProjectId) return;
    await createDelayIQ({
      projectId: delayIQProjectId,
      // the trade's most common cause of lost days, not a one-size "site condition"
      category: tradeProfile?.delayIQCategories[0] ?? "Site condition",
      title,
      impactDays: 2,
      severity: "Medium",
      status: "Open",
      description: "Logged from the delayIQ management hub."
    });
    setTitle("");
    await reload();
  }

  // ---- HubSpot index: filtering, views, paging, selection, sorting, export ----
  const severityRank: Record<DelayIQ["severity"], number> = { High: 3, Medium: 2, Low: 1 };
  const delayCategories = Array.from(new Set(data.delayIQs.map((delayIQ) => delayIQ.category)));
  const filteredDelayIQs = data.delayIQs
    .filter((delayIQ) => {
      const query = delaySearch.trim().toLowerCase();
      const inView =
        delayView === "all" ||
        (delayView === "open" && delayIQ.status === "Open") ||
        (delayView === "monitoring" && delayIQ.status === "Monitoring") ||
        (delayView === "resolved" && delayIQ.status === "Resolved");
      const matchesQuery =
        !query ||
        [delayIQ.title, delayIQ.description, delayIQ.category, delayIQ.severity, delayIQ.status, projectName(data, delayIQ.projectId)]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return (
        inView &&
        matchesQuery &&
        (delayProjectFilter === "all" || delayIQ.projectId === delayProjectFilter) &&
        (delaySeverityFilter === "all" || delayIQ.severity === delaySeverityFilter) &&
        (delayCategoryFilter === "all" || delayIQ.category === delayCategoryFilter)
      );
    })
    .sort((a, b) => {
      const dir = delaySortDir === "asc" ? 1 : -1;
      switch (delaySortKey) {
        case "impact":
          return dir * (a.impactDays - b.impactDays);
        case "severity":
          return dir * (severityRank[a.severity] - severityRank[b.severity]);
        case "title":
          return dir * a.title.localeCompare(b.title);
        case "status":
          return dir * a.status.localeCompare(b.status);
        case "reported":
        default:
          return dir * a.reportedAt.localeCompare(b.reportedAt);
      }
    });
  const delayViews: Array<{ id: typeof delayView; label: string; icon: typeof ShieldAlert; count: number }> = [
    { id: "all", label: "All delayIQs", icon: ShieldAlert, count: data.delayIQs.length },
    { id: "open", label: "Open", icon: AlertTriangle, count: openDelayIQs },
    {
      id: "monitoring",
      label: "Monitoring",
      icon: Gauge,
      count: data.delayIQs.filter((delayIQ) => delayIQ.status === "Monitoring").length
    },
    {
      id: "resolved",
      label: "Resolved",
      icon: CheckCircle2,
      count: data.delayIQs.filter((delayIQ) => delayIQ.status === "Resolved").length
    }
  ];
  const delayPageCount = Math.max(1, Math.ceil(filteredDelayIQs.length / delayPerPage));
  const delayCurrentPage = Math.min(delayPage, delayPageCount);
  const pagedDelayIQs = filteredDelayIQs.slice((delayCurrentPage - 1) * delayPerPage, delayCurrentPage * delayPerPage);
  const delayActiveFilters = [delayProjectFilter, delaySeverityFilter, delayCategoryFilter].filter((value) => value !== "all").length;
  const allDelayRowsSelected = pagedDelayIQs.length > 0 && pagedDelayIQs.every((delayIQ) => delaySelected.has(delayIQ.id));
  const toggleDelayRow = (id: string) =>
    setDelaySelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllDelayRows = () =>
    setDelaySelected((prev) => {
      const next = new Set(prev);
      pagedDelayIQs.forEach((delayIQ) => (allDelayRowsSelected ? next.delete(delayIQ.id) : next.add(delayIQ.id)));
      return next;
    });
  const toggleDelaySort = (key: typeof delaySortKey) => {
    if (delaySortKey === key) setDelaySortDir((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setDelaySortKey(key);
      setDelaySortDir(key === "title" || key === "status" ? "asc" : "desc");
    }
  };
  const clearDelayFilters = () => {
    setDelayProjectFilter("all");
    setDelaySeverityFilter("all");
    setDelayCategoryFilter("all");
    setDelaySearch("");
    setDelayPage(1);
  };
  /* A notification pointed at one of these rows: clear the saved view and every filter that
     could hide it, turn to the page it lands on, and light it. */
  const focusedId = useRecordFocus(
    focus ?? null,
    filteredDelayIQs.map((delayIQ) => delayIQ.id),
    delayPerPage,
    setDelayPage,
    () => {
      setDelayView("all");
      clearDelayFilters();
    }
  );
  const delaySortHeader = (key: typeof delaySortKey, label: string, className = "") => (
    <th className={`${className}${delaySortKey === key ? " sorted" : ""}`.trim()}>
      <button type="button" onClick={() => toggleDelaySort(key)}>
        {label}
        <ChevronDown style={{ transform: delaySortKey === key && delaySortDir === "desc" ? "rotate(180deg)" : undefined }} />
      </button>
    </th>
  );
  const focusDelayIQForm = () => {
    document.getElementById("delayiq-title-input")?.scrollIntoView({ block: "center", behavior: "smooth" });
    document.getElementById("delayiq-title-input")?.focus();
  };
  const exportDelayIQsCsv = () => {
    const header = ["Title", "Description", "Project", "Category", "Severity", "Status", "Impact days", "Reported"];
    const rows = filteredDelayIQs.map((delayIQ) => [
      delayIQ.title,
      delayIQ.description,
      projectName(data, delayIQ.projectId),
      delayIQ.category,
      delayIQ.severity,
      delayIQ.status,
      delayIQ.impactDays,
      delayIQ.reportedAt
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "buildflow-delayiqs.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // the new look opens the page the way Home opens: its search is the big bar and its views are the chips (look/Hero.tsx)
  const look = lookOn();
  // in the new look they stand in the big bar, as Month's do
  const quickFilters = (
    <>
      <label className={`hs-qf${delayProjectFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={delayProjectFilter}
          onChange={(event) => {
            setDelayProjectFilter(event.target.value);
            setDelayPage(1);
          }}
          aria-label="Filter delayIQs by project"
        >
          <option value="all">{look ? "All projects" : "Project"}</option>
          {data.projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${delaySeverityFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={delaySeverityFilter}
          onChange={(event) => {
            setDelaySeverityFilter(event.target.value);
            setDelayPage(1);
          }}
          aria-label="Filter delayIQs by severity"
        >
          <option value="all">{look ? "Any severity" : "Severity"}</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <ChevronDown />
      </label>
      <label className={`hs-qf${delayCategoryFilter !== "all" ? " is-set" : ""}`}>
        <select
          value={delayCategoryFilter}
          onChange={(event) => {
            setDelayCategoryFilter(event.target.value);
            setDelayPage(1);
          }}
          aria-label="Filter delayIQs by category"
        >
          <option value="all">{look ? "All categories" : "Category"}</option>
          {delayCategories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
    </>
  );
  return (
    <div className="page-stack delayIQ-rx hs-index" ref={rootRef}>
      <div className="dx-bg" aria-hidden="true">
        <span className="dx-aurora dx-aurora-1" />
        <span className="dx-aurora dx-aurora-2" />
        <span className="dx-aurora dx-aurora-3" />
      </div>
      <div className="dx-cursor" aria-hidden="true" />
      {/* HubSpot-style index page: the title and its actions as the page's banner (skin
          §91), a compact KPI strip, then a white index card (the delayIQ log as a checkbox
          table with views / filters / paging) beside a rail carrying the early-warning card,
          the log form, the categories and the impact forecast — every panel the page had before. */}
      {look ? (
        <LookOpening
          page="delayIQs"
          name="DelayIQs"
          rest={`${openDelayIQs} open`}
          id="delayiqs-index-title"
          tutorialId="delayIQs-page-title"
          top={<>Field · {data.delayIQs.length} delayIQs</>}
          sub="What is holding work up, and the days it costs."
          search={{
            label: "Search delayIQs",
            value: delaySearch,
            onChange: (value) => {
              setDelaySearch(value);
              setDelayPage(1);
            },
            to: '[aria-labelledby="delayiqs-index-title"]',
            filters: quickFilters,
            clear: delayActiveFilters > 0 ? clearDelayFilters : undefined
          }}
          main={canCreate ? { label: "Log DelayIQ", icon: <Plus size={16} />, onClick: focusDelayIQForm } : undefined}
          views={{
            label: "DelayIQ views",
            list: delayViews,
            current: delayView,
            onPick: (id) => {
              setDelayView(id as typeof delayView);
              setDelayPage(1);
            }
          }}
        />
      ) : (
        <div className="hs-index-head">
          <h1 className="hs-index-title" id="delayiqs-index-title" data-tutorial-id="delayIQs-page-title">
            <TextReveal text="DelayIQs" nested />
            <button type="button" aria-label="Show all delayIQs" title="All delayIQs" onClick={() => setDelayView("all")}>
              <ChevronDown size={16} />
            </button>
          </h1>
          {canCreate && (
            <div className="hs-index-actions">
              <button className="hs-btn hs-btn-primary" type="button" onClick={focusDelayIQForm}>
                <Plus size={16} /> Log DelayIQ
              </button>
            </div>
          )}
        </div>
      )}

      <div className="hs-kpis">
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-blue">
            <ShieldAlert />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Total DelayIQs</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(data.delayIQs.length)} />
            </span>
            {look && <span className="hs-kpi-note">on {new Set(data.delayIQs.map((delayIQ) => delayIQ.projectId)).size} projects</span>}
          </div>
        </div>
        <div className="hs-kpi">
          <span className={`hs-kpi-ico tone-${openDelayIQs > 0 ? "red" : "green"}`}>
            <AlertTriangle />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Open</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(openDelayIQs)} />
            </span>
            {look && <span className="hs-kpi-note">of {data.delayIQs.length} delayIQs</span>}
          </div>
        </div>
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-violet">
            <TrendingUp />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">High Impact</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(highSeverityDelayIQs)} />
            </span>
            {look && <span className="hs-kpi-note">of {data.delayIQs.length} delayIQs</span>}
          </div>
        </div>
        <div className="hs-kpi">
          <span className="hs-kpi-ico tone-amber">
            <CalendarDays />
          </span>
          <div className="hs-kpi-body">
            <span className="hs-kpi-label">Days Lost</span>
            <span className="hs-kpi-value">
              <AnimatedFigure text={String(totalImpactDays)} />
            </span>
            {look && <span className="hs-kpi-note">over {data.delayIQs.length} delayIQs</span>}
          </div>
        </div>
      </div>

      <div className="hs-index-grid">
        <div className="hs-index-main">
          <section className="hs-index-card" aria-labelledby="delayiqs-index-title">
            {!look && (
              <div className="hs-views" role="tablist" aria-label="DelayIQ views">
                {delayViews.map((view) => {
                  const ViewIcon = view.icon;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      role="tab"
                      aria-selected={delayView === view.id}
                      className={`hs-view${delayView === view.id ? " active" : ""}`}
                      onClick={() => {
                        setDelayView(view.id);
                        setDelayPage(1);
                      }}
                    >
                      <ViewIcon />
                      {view.label}
                      <span className="hs-view-count">{view.count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {look ? (
              <>
                <p className="rc-how">Click a heading to sort by it, or tick delayIQs to count them. New ones are logged below the list.</p>
                <BoardHead
                  stamp={["DelayIQs", filteredDelayIQs.length]}
                  title={delayViews.find((view) => view.id === delayView)?.label}
                  range={rangeOf({
                    page: delayCurrentPage,
                    perPage: delayPerPage,
                    shown: filteredDelayIQs.length,
                    total: data.delayIQs.length,
                    selected: delaySelected.size
                  })}
                >
                  <SortedBy by={delaySortKey} down={delaySortDir === "desc"} onTurn={() => toggleDelaySort(delaySortKey)} />
                  <Pages page={delayCurrentPage} count={delayPageCount} onPick={setDelayPage} />
                </BoardHead>
              </>
            ) : (
              <>
                <div className="hs-toolbar">
                  <label className="hs-search">
                    <Search size={15} />
                    <input
                      aria-label="Search delayIQs"
                      placeholder="Search delayIQs"
                      value={delaySearch}
                      onChange={(event) => {
                        setDelaySearch(event.target.value);
                        setDelayPage(1);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className={`hs-chip${delayActiveFilters ? " active" : ""}`}
                    onClick={clearDelayFilters}
                    title={delayActiveFilters ? "Clear filters" : "Use the filters below"}
                  >
                    <SlidersHorizontal />
                    Filter{delayActiveFilters ? ` · ${delayActiveFilters}` : ""}
                  </button>
                  <button
                    type="button"
                    className={`hs-chip${delaySortKey !== "reported" ? " active" : ""}`}
                    onClick={() => toggleDelaySort("impact")}
                  >
                    <ChevronDown
                      style={{ transform: delaySortKey === "impact" && delaySortDir === "desc" ? "rotate(180deg)" : undefined }}
                    />
                    Sort by {delaySortKey}
                  </button>
                  <div className="hs-toolbar-right">
                    <span className="hs-cell-muted">
                      {filteredDelayIQs.length} of {data.delayIQs.length}
                    </span>
                  </div>
                </div>

                <div className="hs-quickfilters">
                  {quickFilters}
                  <button type="button" className="hs-qf-link" onClick={clearDelayFilters}>
                    <SlidersHorizontal />
                    {delayActiveFilters ? "Clear filters" : "Advanced filters"}
                  </button>
                </div>
              </>
            )}

            {pagedDelayIQs.length > 0 ? (
              <div className="hs-table-wrap">
                <table className="hs-table">
                  <thead>
                    <tr>
                      <th className="hs-cell-check">
                        <input
                          type="checkbox"
                          aria-label="Select all delayIQs on this page"
                          checked={allDelayRowsSelected}
                          onChange={toggleAllDelayRows}
                        />
                      </th>
                      {delaySortHeader("title", "DelayIQ", "hs-cell-name")}
                      <th>Project</th>
                      <th>Category</th>
                      {delaySortHeader("severity", "Severity")}
                      {delaySortHeader("status", "Status")}
                      {delaySortHeader("impact", "Impact")}
                      {delaySortHeader("reported", "Reported")}
                    </tr>
                  </thead>
                  <Rows all={data.delayIQs.map((delayIQ) => delayIQ.id)}>
                    {pagedDelayIQs.map((delayIQ) => {
                      const severityTone = delayIQ.severity === "High" ? "red" : delayIQ.severity === "Medium" ? "amber" : "green";
                      const delayStatusTone = delayIQ.status === "Open" ? "red" : delayIQ.status === "Monitoring" ? "amber" : "green";
                      const isChecked = delaySelected.has(delayIQ.id);
                      return (
                        <tr key={delayIQ.id} data-bf-focus={delayIQ.id} className={indexRowClass(isChecked, focusedId === delayIQ.id)}>
                          <td className="hs-cell-check">
                            <input
                              type="checkbox"
                              aria-label={`Select ${delayIQ.title}`}
                              checked={isChecked}
                              onChange={() => toggleDelayRow(delayIQ.id)}
                            />
                          </td>
                          <td className="hs-cell-name">
                            <div className="hs-row-name">
                              {look ? (
                                <Dot tone={severityTone} />
                              ) : (
                                <span className={`hs-avatar tone-${severityTone}`}>
                                  <AlertTriangle size={15} />
                                </span>
                              )}
                              <div>
                                <span className="hs-name">{delayIQ.title}</span>
                                <span className="hs-row-sub" title={delayIQ.description}>
                                  {delayIQ.description}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="hs-cell-muted">{projectName(data, delayIQ.projectId)}</td>
                          <td className="hs-cell-muted">{delayIQ.category}</td>
                          <td>
                            <span className={`hs-badge tone-${severityTone}`}>{delayIQ.severity}</span>
                          </td>
                          <td>
                            <span className={`hs-badge tone-${delayStatusTone}`}>{delayIQ.status}</span>
                          </td>
                          <td className="hs-cell-num">{delayIQ.impactDays} days</td>
                          <td className="hs-cell-muted">{formatDate(delayIQ.reportedAt)}</td>
                        </tr>
                      );
                    })}
                  </Rows>
                </table>
              </div>
            ) : (
              <div className="hs-empty">
                <AlertTriangle size={28} />
                <strong>{data.delayIQs.length === 0 ? "No delayIQs logged yet" : "No delayIQs match that search"}</strong>
                <span>
                  {data.delayIQs.length === 0
                    ? "DelayIQ records will appear after projects are created and reported."
                    : "Try a title, project, category, severity, or status."}
                </span>
              </div>
            )}

            {look ? (
              <BoardFoot
                label="Severity"
                legend={[
                  ["red", "High"],
                  ["amber", "Medium"],
                  ["green", "Low"]
                ]}
                perPage={{
                  value: delayPerPage,
                  label: "DelayIQs per page",
                  onPick: (size) => {
                    setDelayPerPage(size);
                    setDelayPage(1);
                  }
                }}
                onExport={exportDelayIQsCsv}
              />
            ) : (
              <div className="hs-index-foot">
                <span className="hs-count-pill">
                  {filteredDelayIQs.length} {filteredDelayIQs.length === 1 ? "delayIQ" : "delayIQs"}
                  {delaySelected.size ? ` · ${delaySelected.size} selected` : ""}
                </span>
                <div className="hs-pagination">
                  <button
                    type="button"
                    className="hs-page-btn"
                    disabled={delayCurrentPage <= 1}
                    onClick={() => setDelayPage(delayCurrentPage - 1)}
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  {Array.from({ length: delayPageCount }, (_, index) => index + 1).map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      className={`hs-page-btn${pageNumber === delayCurrentPage ? " active" : ""}`}
                      aria-current={pageNumber === delayCurrentPage ? "page" : undefined}
                      onClick={() => setDelayPage(pageNumber)}
                    >
                      {pageNumber}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="hs-page-btn"
                    disabled={delayCurrentPage >= delayPageCount}
                    onClick={() => setDelayPage(delayCurrentPage + 1)}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                  <label className="hs-qf hs-perpage">
                    <select
                      value={delayPerPage}
                      onChange={(event) => {
                        setDelayPerPage(Number(event.target.value));
                        setDelayPage(1);
                      }}
                      aria-label="DelayIQs per page"
                    >
                      {[10, 25, 50].map((size) => (
                        <option key={size} value={size}>
                          {size} per page
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </label>
                </div>
                <div className="hs-foot-right">
                  <button type="button" className="hs-btn" onClick={exportDelayIQsCsv}>
                    <Download size={15} /> Export
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="hs-index-rail">
          <DelayEarlyWarning />
          <Panel title={activeUser.permission === "member" ? "Crew View" : "Log DelayIQ"}>
            {canCreate ? (
              <div className="form-stack">
                <label>
                  Project
                  <select value={delayIQProjectId} onChange={(event) => setDelayIQProjectId(event.target.value)}>
                    {data.projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  DelayIQ title
                  <input
                    id="delayiq-title-input"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Example: Inspection moved to Friday"
                  />
                </label>
                <button className="primary-button" onClick={submitDelayIQ}>
                  <Plus size={17} /> Add DelayIQ
                </button>
              </div>
            ) : activeUser.permission !== "member" ? (
              <div className="empty-state">
                <AlertTriangle />
                <strong>Create a project first</strong>
                <p>DelayIQs need a project before they can be logged.</p>
              </div>
            ) : (
              <div className="empty-state">
                <ShieldAlert />
                <strong>Report delayIQs through field updates</strong>
                <p>Crew leads can flag status from the Field Updates page.</p>
              </div>
            )}
          </Panel>
          <Panel title="DelayIQ Categories">
            {(
              tradeProfile?.delayIQCategories ?? [
                "Weather",
                "Material shortage",
                "Labor shortage",
                "Equipment issue",
                "Inspection delayIQ",
                "Site condition"
              ]
            ).map((item) => (
              <ResourceRow key={item} icon={AlertTriangle} title={item} detail="Tracked impact category" badge="Monitor" />
            ))}
          </Panel>
          <Panel title="Impact ForecastIQ">
            {data.delayIQs.length > 0 ? (
              <div className={look ? "rc-chart" : undefined}>
                <Suspense fallback={<div style={{ height: 220 }} aria-hidden="true" />}>
                  <ImpactBarChart data={data.delayIQs.map((delayIQ) => ({ name: delayIQ.title, days: delayIQ.impactDays }))} />
                </Suspense>
              </div>
            ) : (
              <InlineEmptyState icon={LineChart} title="No delayIQ forecastIQ yet" detail="ForecastIQ starts once delayIQs are logged." />
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}

/** The marks on the six figures in the new look, in the order the page works them out. */
const REPORT_MARKS: ReadonlyArray<readonly [typeof CalendarDays, BoardTone]> = [
  [CheckCircle2, "green"],
  [CalendarDays, "amber"],
  [HardHat, "blue"],
  [Truck, "violet"],
  [Clock, "blue"],
  [TrendingUp, "violet"]
];
function ReportMark({ at }: { at: number }) {
  const [Icon, tone] = REPORT_MARKS[at % REPORT_MARKS.length];
  return (
    <span className={`hs-kpi-ico tone-${tone}`} aria-hidden="true">
      <Icon />
    </span>
  );
}

function ReportsPage({ data }: { data: BootstrapPayload }) {
  const crewBars = useFilled(".reports-efficiency-row > span > i");
  /* Every figure below is computed from the workspace's own records. Each one
     names what it counted in `basis`, so a number that reads oddly can be traced
     without opening the code — and an empty workspace says "no data yet" instead
     of a confident zero. */
  const reportMetrics = useMemo(() => {
    const calendar = scheduleCalendar(data.jobs.reduce((min, job) => (job.startDate < min ? job.startDate : min), dashboardToday));

    // 1. On-time completion: finished jobs that landed on or before their planned end.
    const finished = data.jobs.filter((job) => job.actualFinish);
    const onTime = finished.filter((job) => (job.actualFinish as string) <= job.endDate);
    // 2. Schedule variance: mean working days each unfinished job's forecast slips.
    const running = data.jobs.filter((job) => !job.actualFinish);
    const slips = running.map(
      (job) => calendar.toIndex(forecastIQFinish(job, job.percentComplete, dashboardToday, calendar)) - calendar.toIndex(job.endDate)
    );
    const avgSlip = slips.length ? slips.reduce((sum, n) => sum + n, 0) / slips.length : 0;
    // 3/4. Utilization straight off the crew and equipment records.
    const crewUtil = data.crews.length ? Math.round(data.crews.reduce((sum, crew) => sum + crew.utilization, 0) / data.crews.length) : 0;
    const inUse = data.equipment.filter((item) => item.status === "In Use").length;
    const equipUtil = data.equipment.length ? Math.round((inUse / data.equipment.length) * 100) : 0;
    // 5. Labor hours actually worked: for every job the field has reported starting, the
    //    working days from that report to its finish (or to today), times the job's own
    //    working window, times the crew it needs. This used to come from
    //    buildTimecardModel(data), which ignores its argument entirely and returns a fixed
    //    demo week -- so the figure was the same for every workspace, including an empty one,
    //    under a comment promising it came from the workspace's own records.
    const laborHours = laborHoursWorked(data.jobs, dashboardToday, calendar);
    const reportedJobs = data.jobs.filter((job) => job.actualStart).length;
    // 6. Backlog: the planned work still outstanding on unfinished jobs, measured
    //    against each job's OWN duration rather than the calendar ahead of it —
    //    an overdue job still carries its unfinished work, and counting remaining
    //    calendar days reported 0 for a whole seed of past-due jobs. BuildFlow
    //    holds no contract values, so this is a duration backlog, not a dollar one.
    const backlogDays = running.reduce((sum, job) => {
      const duration = Math.max(1, calendar.toIndex(job.endDate) - calendar.toIndex(job.startDate) + 1);
      return sum + Math.round(duration * ((100 - job.percentComplete) / 100));
    }, 0);
    // Priced projects report backlog in dollars: contract value × the share still
    // to build. Projects left unpriced are excluded rather than counted as $0, and
    // if none are priced the metric falls back to the duration figure.
    const priced = data.projects.filter((project) => typeof project.value === "number" && project.value > 0);
    const backlogValue = priced.reduce((sum, project) => sum + (project.value as number) * ((100 - project.percentComplete) / 100), 0);
    const money = (amount: number) =>
      amount >= 1_000_000
        ? `$${(amount / 1_000_000).toFixed(1)}M`
        : amount >= 1_000
          ? `$${Math.round(amount / 1_000)}K`
          : `$${Math.round(amount)}`;
    const backlog = priced.length
      ? {
          label: "Active Backlog",
          value: money(backlogValue),
          basis:
            priced.length === data.projects.length
              ? `Unbuilt value across ${priced.length} projects`
              : `Unbuilt value · ${priced.length} of ${data.projects.length} projects priced`
        }
      : {
          label: "Active Backlog",
          value: running.length ? `${backlogDays.toLocaleString()} days` : "—",
          basis: running.length ? `Remaining work on ${running.length} open jobs · add contract values for dollars` : "No open jobs"
        };

    return [
      {
        label: "On-Time Completion Rate",
        value: finished.length ? `${Math.round((onTime.length / finished.length) * 100)}%` : "—",
        basis: finished.length ? `${onTime.length} of ${finished.length} finished jobs` : "No finished jobs yet"
      },
      {
        label: "Avg. Schedule Variance",
        value: running.length ? `${Math.abs(avgSlip).toFixed(1)} days` : "—",
        basis: running.length
          ? `${avgSlip > 0 ? "behind" : avgSlip < 0 ? "ahead" : "on plan"} across ${running.length} running jobs`
          : "No running jobs"
      },
      {
        label: "Crew Utilization",
        value: data.crews.length ? `${crewUtil}%` : "—",
        basis: data.crews.length ? `Average across ${data.crews.length} crews` : "No crews yet"
      },
      {
        label: "Equipment Utilization",
        value: data.equipment.length ? `${equipUtil}%` : "—",
        basis: data.equipment.length ? `${inUse} of ${data.equipment.length} assets in use` : "No equipment yet"
      },
      {
        label: "Total Labor Hours",
        value: laborHours ? Math.round(laborHours).toLocaleString() : "—",
        basis: reportedJobs
          ? `Worked to date on ${reportedJobs} ${reportedJobs === 1 ? "job" : "jobs"} the field has started`
          : "No job has been reported started"
      },
      backlog
    ];
  }, [data]);
  /*
   * The three series the charts draw, from the workspace's own jobs and crews.
   *
   * All three were hardcoded until 2026-09-23: five months of planned-against-actual hours, six
   * months of backlog, and four crew names at 94/88/81/76 percent. They sat directly beneath a
   * comment promising every figure came from the workspace's own records, and they did not move
   * for an empty workspace, a seeded one or a real one. A reader had no way to tell.
   */
  /* The select used to be decoration: defaultValue, no onChange, three options that changed
     nothing. It drives both time-series charts now, and each heading states the window it is
     showing so the reader is never guessing which months are on the axis. */
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>("last-6-months");
  const reportSeries = useMemo(() => buildReportSeries(data, dashboardToday, reportPeriod), [data, reportPeriod]);

  const look = lookOn();
  const periodPicker = (
    <select value={reportPeriod} onChange={(event) => setReportPeriod(event.target.value as ReportPeriod)} aria-label="Report period">
      {(Object.keys(PERIOD_LABEL) as ReportPeriod[]).map((id) => (
        <option key={id} value={id}>
          {PERIOD_LABEL[id]}
        </option>
      ))}
    </select>
  );
  const exportReport = () =>
    downloadCsv(
      reportFilename(dashboardToday, reportPeriod),
      toCsv(
        reportCsvRows({ metrics: reportMetrics, series: reportSeries, period: reportPeriod, today: dashboardToday }),
        REPORT_CSV_COLUMNS
      )
    );

  const rises = useRises(".reports-kpi-card, .reports-card");
  return (
    <div className="page-stack reports-page" ref={rises}>
      {look ? (
        <LookOpening
          page="reports"
          name="Reports"
          rest={`the ${PERIOD_LABEL[reportPeriod].toLowerCase()}`}
          tutorialId="reports-page-title"
          top={<>Reporting · {PERIOD_LABEL[reportPeriod]}</>}
          sub="Production analytics, utilization, and backlog ForecastIQ."
          bar={
            <LookBar icon={<CalendarDays size={20} aria-hidden="true" />} to=".reports-chart-grid" go="Show the charts">
              {periodPicker}
            </LookBar>
          }
          main={{ label: "Export", icon: <Download size={16} />, onClick: exportReport }}
          chips={["Planned vs Actual Hours", "Backlog ForecastIQ", "Crew Efficiency"].map((label, i) => ({
            id: label,
            label,
            n: i + 1,
            title: `Go to ${label}`,
            onClick: () => goTo([".reports-chart-grid > :first-child", ".reports-chart-grid > :last-child", ".reports-efficiency-card"][i])
          }))}
        />
      ) : (
        <PageTitle
          title="Reports"
          subtitle="Production analytics, utilization, and backlog ForecastIQ."
          tutorialId="reports-page-title"
          actions={
            <div className="reports-actions">
              {periodPicker}
              <button type="button" onClick={exportReport}>
                <Download size={18} />
                Export
              </button>
            </div>
          }
        />
      )}

      <ScheduleStatusBand compact projects={data.projects} />

      <section className="reports-kpi-grid" aria-label="Report summary">
        {reportMetrics.map((metric, at) => (
          <article className="reports-kpi-card" key={metric.label}>
            {look && <ReportMark at={at} />}
            <span>{metric.label}</span>
            <strong>
              <AnimatedFigure text={String(metric.value)} />
            </strong>
            {/* what the figure counted, in place of the old hardcoded trend arrow —
                these metrics have no stored history to trend against yet */}
            <em className="reports-kpi-basis">{metric.basis}</em>
          </article>
        ))}
      </section>

      <section className="reports-chart-grid" aria-label="Report charts">
        <article className="reports-card reports-chart-card">
          <header>
            <h2>Planned vs Actual Hours</h2>
            <p className="reports-chart-window">{reportSeries.window.past}</p>
          </header>
          <div className="reports-chart-canvas">
            {reportSeries.plannedActual.length > 0 ? (
              <>
                <Suspense fallback={<div style={{ height: 260 }} aria-hidden="true" />}>
                  <PlannedActualChart data={reportSeries.plannedActual} />
                </Suspense>
                <div className="reports-legend" aria-hidden="true">
                  <span>
                    <i className="planned" />
                    Planned
                  </span>
                  <span>
                    <i className="actual" />
                    Actual
                  </span>
                </div>
              </>
            ) : (
              <InlineEmptyState
                icon={TrendingUp}
                title="No months to compare yet"
                detail="Planned hours come from the schedule; actual hours appear once the field reports a job started."
              />
            )}
          </div>
        </article>

        <article className="reports-card reports-chart-card">
          <header>
            <h2>Backlog ForecastIQ (Hours)</h2>
            <p className="reports-chart-window">{reportSeries.window.future}</p>
          </header>
          <div className="reports-chart-canvas">
            {reportSeries.backlog.length > 0 ? (
              <Suspense fallback={<div style={{ height: 260 }} aria-hidden="true" />}>
                <BacklogChart data={reportSeries.backlog} tooltip={<ReportsBacklogTooltip />} />
              </Suspense>
            ) : (
              <InlineEmptyState
                icon={LineChart}
                title="Nothing outstanding"
                detail="The hours still owed on unfinished jobs appear here, in the month the plan puts them."
              />
            )}
          </div>
        </article>
      </section>

      <section className="reports-card reports-efficiency-card" aria-label="Crew efficiency">
        <header>
          <h2>Crew Efficiency</h2>
          {/* a snapshot of utilization now: it answers to no period, and says so rather than
              looking as though the select above had filtered it */}
          <p className="reports-chart-window">current utilization</p>
        </header>
        <div className="reports-efficiency-list" ref={crewBars}>
          {reportSeries.crews.length === 0 && (
            <InlineEmptyState icon={Users} title="No crews yet" detail="Crew utilization appears once a crew exists." />
          )}
          {reportSeries.crews.map((crew) => (
            <div className="reports-efficiency-row" key={crew.name}>
              <strong>{crew.name}</strong>
              <span>
                <i style={{ "--crew-efficiency": `${crew.value}%` } as CSSProperties} />
              </span>
              <em>
                <AnimatedFigure text={`${crew.value}%`} />
              </em>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ReportsBacklogTooltip({
  active,
  label,
  payload
}: {
  active?: boolean;
  label?: string;
  payload?: Array<{ value?: number | string }>;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="reports-tooltip">
      <strong>{label}</strong>
      <span>Projected Backlog : {payload[0].value}</span>
    </div>
  );
}

function PageTitle({
  title,
  subtitle,
  actions,
  tutorialId
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  tutorialId?: TutorialTargetId;
}) {
  return (
    <div className="page-title" data-tutorial-id={tutorialId}>
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {actions}
    </div>
  );
}

function Badge({ status }: { status: string }) {
  return <span className={`badge ${statusTone(status)}`}>{status}</span>;
}

/**
 * Progress to show on a field update card.
 *
 * A reported percent always wins — that is the crew's own number. Updates filed
 * without one fall back to the position their status implies, so every card
 * carries the meter. The fallback is a reading of the status, not a measurement:
 * treat the bar as a coarse indicator unless the update reports a number.
 */
function fieldUpdateProgress(update: FieldUpdate) {
  if (update.percentComplete != null) return update.percentComplete;
  switch (update.status) {
    case "Complete":
      return 100;
    case "On Site":
    case "In Progress":
      return 55;
    case "DelayIQed":
    case "At Risk":
      return 35;
    case "Ready to Start":
    case "Ready":
    case "Confirmed":
      return 15;
    default:
      return 8;
  }
}

function materialReadiness(data: BootstrapPayload) {
  const totals = data.materials.reduce<Record<string, number>>((acc, material) => {
    acc[material.status] = (acc[material.status] ?? 0) + 1;
    return acc;
  }, {});

  return Object.entries(totals).map(([name, value]) => ({
    name,
    value,
    color: statusColors[name as keyof typeof statusColors] ?? "#64748b"
  }));
}

/** "3m ago", "2h ago", "in 4d" — from a real ISO timestamp or a YYYY-MM-DD date. */
/**
 * A cold API, a restarting server or a dropped packet should cost a moment, not
 * an error screen. Retries network failures and 5xx a few times with a short
 * backoff; never retries auth or other 4xx, which mean what they say.
 */
async function retryTransient<T>(run: () => Promise<T>, delaysMs: number[] = [400, 900, 1600]): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      return await run();
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
      const transient = status === undefined ? /could not reach/i.test(error instanceof Error ? error.message : "") : status >= 500;
      if (!transient || attempt >= delaysMs.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
      attempt += 1;
    }
  }
}

/** "7:00 AM" → 420; anything unparseable sorts last. */
function clockMinutes(time: string | undefined) {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i.exec((time ?? "").trim());
  if (!m) return Number.MAX_SAFE_INTEGER;
  let hours = Number(m[1]) % 12;
  if (m[3]?.toUpperCase() === "PM") hours += 12;
  return hours * 60 + Number(m[2] ?? 0);
}

function relativeTime(iso: string, now: Date = new Date()) {
  const at = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(at.getTime())) return "";
  const diffMs = at.getTime() - now.getTime();
  const mins = Math.round(Math.abs(diffMs) / 60000);
  if (mins < 1) return "just now";
  const hours = Math.round(mins / 60);
  const label = mins < 60 ? `${mins}m` : hours < 24 ? `${hours}h` : `${Math.round(mins / 1440)}d`;
  return diffMs < 0 ? `${label} ago` : `in ${label}`;
}

function projectName(data: BootstrapPayload, projectId: string) {
  return data.projects.find((project) => project.id === projectId)?.name ?? "Unassigned";
}

function projectInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const second = words[1]?.[0] ?? words[0]?.[1] ?? "";
  return `${first}${second}`.toUpperCase();
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

export default App;
