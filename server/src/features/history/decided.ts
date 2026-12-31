/**
 * What the history writes down, decided for every table and every column.
 *
 * Nothing is written down unless it is named here: the triggers (catch.ts) are made from this list and read only the columns in it.
 * So a new table or column that nobody thought about stays out, and history.test.ts fails until somebody has decided. To decide:
 *
 * - a table a person works with: add it to WATCHED, with every column of it as one of the five below.
 * - any other table: add it to LEFT_OUT, with the reason.
 *
 * The five for a column:
 * - shown(label, how): written down and shown, with the value before and after.
 * - kept: written down so that Undo can put it back, and never shown.
 * - gone: written down only when the row is deleted, for the same purpose.
 * - quiet: not written down. The program keeps it for itself, or it follows from something else.
 * - never(why): must not be written down. A password, a code, a key, a link that opens something, a picture.
 */
import type { HistoryKind } from "@buildflow/shared";

/** How a value is put in words (words.ts). `person`, `crew`, `job` and `project` are ids that are shown as the name behind them. */
export type How =
  | "text"
  | "long" // written by a person, can be long: a note, a message
  | "date"
  | "clock"
  | "number"
  | "percent"
  | "money"
  | "rate" // dollars an hour
  | "days"
  | "minutes"
  | "yesno"
  | "level" // owner, admin, member
  | "plan"
  | "person"
  | "crew"
  | "job"
  | "project"
  | "mix" // how a crew is made up
  | "changed" // only that it changed, never the value
  | "count"; // how many there are, never what they are

export type Column =
  | { is: "shown"; label: string; how: How; money?: boolean }
  | { is: "kept"; how?: How }
  | { is: "gone" }
  | { is: "quiet" }
  | { is: "never"; why: string };

const shown = (label: string, how: How = "text", more: { money?: boolean } = {}): Column => ({ is: "shown", label, how, ...more });
const kept: Column = { is: "kept" };
const keptAs = (how: How): Column => ({ is: "kept", how });
const gone: Column = { is: "gone" };
const quiet: Column = { is: "quiet" };
const never = (why: string): Column => ({ is: "never", why });

export type Watched = {
  /** The column that names a row; "id" unless it says otherwise. */
  key?: string;
  /** What one of these is called, and several. */
  one: string;
  many: string;
  kind: HistoryKind;
  /** The column a row is known by. */
  name?: string;
  /** Where a row's project is: a column, or the job in a column. */
  project?: { column: string } | { job: string } | "self";
  /** Written along with every change to a row without a name of its own, so that it can still be told which one it was. */
  about?: string[];
  /** What the server does here by itself while somebody only looks at a page isn't worth a line. */
  ownWorkIsQuiet?: boolean;
  columns: Record<string, Column>;
};

export const WATCHED: Record<string, Watched> = {
  projects: {
    one: "project",
    many: "projects",
    kind: "schedule",
    name: "name",
    project: "self",
    columns: {
      id: quiet,
      name: shown("name"),
      slug: kept,
      location: shown("city"),
      address: shown("address"),
      type: shown("type"),
      contractType: shown("contract type"),
      managerId: shown("project manager", "person"),
      targetCompletion: shown("target finish", "date"),
      percentComplete: shown("progress", "percent"),
      scheduleHealth: shown("schedule health"),
      status: shown("status"),
      value: shown("contract value", "money", { money: true }),
      image: never("a picture"),
      latitude: kept,
      longitude: kept,
      number: shown("project number"),
      dataDate: quiet,
      defaultCalendarId: quiet,
      createdAt: quiet,
      updatedAt: quiet
    }
  },
  phases: {
    one: "phase",
    many: "phases",
    kind: "schedule",
    name: "name",
    project: { column: "projectId" },
    columns: {
      id: quiet,
      projectId: kept,
      name: shown("name"),
      status: shown("status"),
      percentComplete: shown("progress", "percent"),
      startDate: shown("start", "date"),
      endDate: shown("finish", "date"),
      color: gone,
      sequence: gone
    }
  },
  jobs: {
    one: "job",
    many: "jobs",
    kind: "schedule",
    name: "name",
    project: { column: "projectId" },
    columns: {
      id: quiet,
      projectId: shown("project", "project"),
      name: shown("name"),
      phase: shown("phase"),
      location: shown("location"),
      startDate: shown("start", "date"),
      endDate: shown("finish", "date"),
      startTime: shown("start time", "clock"),
      endTime: shown("end time", "clock"),
      requiredLabor: shown("people needed", "number"),
      requiredEquipment: shown("equipment needed"),
      materialsStatus: shown("materials"),
      status: shown("status"),
      priority: shown("priority"),
      notes: shown("notes", "long"),
      constraintType: shown("date rule"),
      constraintDate: shown("date for the rule", "date"),
      baselineStart: kept,
      baselineEnd: kept,
      percentComplete: shown("progress", "percent"),
      actualStart: shown("actual start", "date"),
      actualFinish: shown("actual finish", "date"),
      version: gone
    }
  },
  assignments: {
    one: "booking",
    many: "bookings",
    kind: "schedule",
    project: { job: "jobId" },
    about: ["jobId", "crewId", "date"],
    columns: {
      id: quiet,
      jobId: shown("job", "job"),
      crewId: shown("crew", "crew"),
      date: shown("day", "date"),
      status: gone, // the job's own
      conflicts: gone, // worked out again whenever something on that day changes
      version: gone
    }
  },
  job_dependencies: {
    one: "link between jobs",
    many: "links between jobs",
    kind: "schedule",
    project: { job: "successorId" },
    about: ["predecessorId", "successorId", "type"],
    columns: {
      id: quiet,
      predecessorId: shown("first job", "job"),
      successorId: shown("next job", "job"),
      type: shown("kind of link"),
      lagDays: shown("days in between", "days")
    }
  },
  crews: {
    one: "crew",
    many: "crews",
    kind: "crews",
    name: "name",
    columns: {
      id: quiet,
      name: shown("name"),
      specialty: shown("specialty"),
      lead: shown("foreman"),
      size: shown("size", "number"),
      capacity: shown("hours a week", "number"),
      utilization: gone,
      icon: gone,
      status: gone,
      rate: shown("hourly rate", "rate", { money: true }),
      color: gone,
      defaultProductionRate: shown("usual output a day", "number"),
      defaultUnit: shown("unit")
    }
  },
  // told as a change to the crew ("size, make-up"): catch.ts adds the rows up
  crew_role_counts: {
    one: "crew make-up",
    many: "crew make-ups",
    kind: "crews",
    columns: { id: quiet, crewId: kept, category: kept, role: kept, count: kept }
  },
  equipment: {
    one: "machine",
    many: "machines",
    kind: "crews",
    name: "name",
    project: { column: "assignedTo" },
    columns: {
      id: quiet,
      name: shown("name"),
      type: shown("type"),
      status: shown("status"),
      assignedTo: shown("project", "project")
    }
  },
  materials: {
    one: "material",
    many: "materials",
    kind: "crews",
    name: "name",
    project: { column: "projectId" },
    columns: {
      id: quiet,
      projectId: shown("project", "project"),
      name: shown("name"),
      status: shown("status"),
      deliveryDate: shown("delivery", "date"),
      quantity: shown("quantity")
    }
  },
  field_updates: {
    one: "field report",
    many: "field reports",
    kind: "schedule",
    project: { column: "projectId" },
    about: ["jobId", "userId"],
    columns: {
      id: quiet,
      projectId: shown("project", "project"),
      jobId: shown("job", "job"),
      userId: keptAs("person"),
      message: shown("what it says", "long"),
      status: shown("status"),
      createdAt: gone,
      photos: shown("photos", "count"),
      percentComplete: shown("progress", "percent")
    }
  },
  delayIQs: {
    one: "delay",
    many: "delays",
    kind: "schedule",
    name: "title",
    project: { column: "projectId" },
    columns: {
      id: quiet,
      projectId: kept,
      category: shown("cause"),
      title: shown("title"),
      impactDays: shown("days lost", "days"),
      severity: shown("how bad"),
      status: shown("status"),
      reportedAt: gone,
      description: shown("what happened", "long")
    }
  },
  schedule_variances: {
    one: "suggestion for new dates",
    many: "suggestions for new dates",
    kind: "schedule",
    project: { column: "projectId" },
    about: ["jobId", "kind"],
    columns: {
      id: quiet,
      projectId: kept,
      jobId: keptAs("job"),
      fieldUpdateId: gone,
      kind: kept,
      severity: gone,
      status: kept,
      reportedPercent: gone,
      plannedPercent: gone,
      varianceDays: kept,
      detectedAt: gone,
      proposal: gone,
      resolvedAt: gone,
      resolvedBy: gone,
      resolutionNote: shown("note", "long")
    }
  },
  weather_conflicts: {
    one: "bad-weather day",
    many: "bad-weather days",
    kind: "schedule",
    project: { column: "projectId" },
    about: ["jobId", "date", "cause"],
    columns: {
      id: quiet,
      jobId: keptAs("job"),
      projectId: kept,
      date: kept,
      cause: kept,
      severity: gone,
      startsAt: gone,
      endsAt: gone,
      reason: gone,
      assigneeId: gone,
      status: kept,
      detectedAt: gone,
      updatedAt: gone,
      decidedAt: gone,
      decidedBy: gone,
      varianceId: gone,
      delayIQId: gone
    }
  },
  weather_locations: {
    key: "projectId",
    one: "forecast place",
    many: "forecast places",
    kind: "schedule",
    project: { column: "projectId" },
    columns: {
      projectId: kept,
      searchText: kept,
      place: shown("forecast place"),
      latitude: kept,
      longitude: kept,
      updatedAt: quiet,
      updatedBy: quiet
    }
  },
  readiness: {
    one: "checklist item",
    many: "checklist items",
    kind: "schedule",
    name: "label",
    project: { column: "projectId" },
    columns: { id: quiet, projectId: kept, label: shown("name"), complete: shown("done", "yesno"), dueDate: shown("due", "date") }
  },
  inspections: {
    one: "inspection",
    many: "inspections",
    kind: "schedule",
    name: "title",
    project: { column: "projectId" },
    columns: { id: quiet, projectId: kept, title: shown("name"), scheduledAt: shown("day", "date"), status: shown("status") }
  },
  time_entries: {
    one: "time entry",
    many: "time entries",
    kind: "time",
    project: { column: "projectId" },
    about: ["userId", "accountId", "date"],
    columns: {
      id: quiet,
      accountId: kept,
      userId: keptAs("person"),
      date: shown("day", "date"),
      clockIn: shown("from", "clock"),
      clockOut: shown("to", "clock"),
      breakMinutes: shown("break", "minutes"),
      projectId: shown("project", "project"),
      notes: shown("notes", "long"),
      status: shown("status"),
      createdAt: gone,
      approvedBy: quiet,
      approvedAt: quiet
    }
  },
  users: {
    one: "person",
    many: "people",
    kind: "people",
    name: "name",
    about: ["accountId"],
    columns: {
      id: quiet,
      name: shown("name"),
      title: shown("job title"),
      avatar: never("a picture"),
      accountId: kept,
      isSample: kept,
      removedAt: kept
    }
  },
  workspace_settings: {
    key: "key",
    one: "setting",
    many: "settings",
    kind: "settings",
    // the value is decided for every setting on its own: SETTINGS below
    columns: { key: kept, value: kept }
  },
  /* The schedule builder has no page of its own since the calendar took over, but its routes are there. What a person changes with
     them is written down; what the server works out for itself while a page is read isn't. */
  schedule_activities: {
    one: "activity",
    many: "activities",
    kind: "schedule",
    name: "name",
    project: { column: "projectId" },
    ownWorkIsQuiet: true,
    columns: {
      id: quiet,
      projectId: kept,
      code: shown("code"),
      name: shown("name"),
      wbsId: quiet,
      durationMode: quiet,
      fixedDuration: shown("length", "days"),
      quantity: shown("quantity", "number"),
      unit: shown("unit"),
      productionRate: shown("output a day", "number"),
      crewCount: shown("crews", "number"),
      calendarId: quiet,
      crewId: shown("crew", "crew"),
      constraintType: shown("date rule"),
      constraintDate: shown("date for the rule", "date"),
      percentComplete: shown("progress", "percent"),
      actualStart: shown("actual start", "date"),
      actualFinish: shown("actual finish", "date"),
      stationStart: shown("from station", "number"),
      stationEnd: shown("to station", "number"),
      earlyStart: quiet,
      earlyFinish: quiet,
      lateStart: quiet,
      lateFinish: quiet,
      totalFloat: quiet,
      freeFloat: quiet,
      isCritical: quiet,
      notes: shown("notes", "long"),
      sortOrder: quiet,
      sourceJobId: kept
    }
  },
  schedule_relationships: {
    one: "link between activities",
    many: "links between activities",
    kind: "schedule",
    project: { column: "projectId" },
    ownWorkIsQuiet: true,
    columns: {
      id: quiet,
      projectId: kept,
      predecessorId: kept,
      successorId: kept,
      type: shown("kind of link"),
      lag: shown("days in between", "days")
    }
  },
  schedule_wbs: {
    one: "group of activities",
    many: "groups of activities",
    kind: "schedule",
    name: "name",
    project: { column: "projectId" },
    ownWorkIsQuiet: true,
    columns: { id: quiet, projectId: kept, parentId: quiet, code: shown("code"), name: shown("name"), sortOrder: quiet }
  },
  schedule_calendars: {
    one: "project calendar",
    many: "project calendars",
    kind: "schedule",
    name: "name",
    project: { column: "projectId" },
    ownWorkIsQuiet: true,
    columns: {
      id: quiet,
      projectId: kept,
      name: shown("name"),
      workdays: shown("working days", "changed"),
      hoursPerDay: shown("hours a day", "number"),
      holidays: shown("holidays", "changed"),
      exceptions: shown("special days", "changed"),
      blackoutRanges: shown("days off", "changed")
    }
  },
  schedule_baselines: {
    one: "baseline",
    many: "baselines",
    kind: "schedule",
    name: "name",
    project: { column: "projectId" },
    ownWorkIsQuiet: true,
    columns: { id: quiet, projectId: kept, name: shown("name"), capturedAt: quiet, snapshot: quiet }
  },
  /* The three below are in the main file, which holds the logins of every workspace. write.ts sends each line to the workspace it is
     about. */
  accounts: {
    one: "sign-in",
    many: "sign-ins",
    kind: "people",
    name: "name",
    columns: {
      id: quiet,
      orgId: kept,
      email: shown("email address", "changed"),
      passwordHash: never("a password"),
      name: shown("name"),
      role: shown("access", "level"),
      createdAt: quiet,
      acceptedTermsAt: quiet,
      acceptedTermsVersion: quiet,
      emailVerifiedAt: quiet,
      authProvider: quiet,
      providerSubject: never("who somebody is at Google or Microsoft")
    }
  },
  invites: {
    one: "invite",
    many: "invites",
    kind: "people",
    name: "email",
    columns: {
      id: quiet,
      orgId: kept,
      email: shown("email address"),
      invitedBy: quiet,
      tokenHash: never("the code in the link"),
      expiresAt: quiet,
      sentAt: { is: "kept", how: "changed" },
      acceptedAt: { is: "kept", how: "changed" },
      createdAt: quiet,
      permission: shown("access", "level")
    }
  },
  orgs: {
    one: "workspace",
    many: "workspaces",
    kind: "settings",
    name: "name",
    columns: { id: quiet, name: shown("company name"), plan: shown("plan", "plan", { money: true }), createdAt: quiet }
  }
};

/** What crew_role_counts is told as: one more column of the crew. */
export const CREW_MIX = "mix";
const CREW_MIX_COLUMN: Column = { is: "shown", label: "make-up", how: "mix" };

export const columnOf = (table: string, name: string): Column | undefined =>
  table === "crews" && name === CREW_MIX ? CREW_MIX_COLUMN : WATCHED[table]?.columns[name];

/** In the main file, about one workspace. The column says which. */
export const IN_THE_MAIN_FILE: Record<string, string> = { accounts: "orgId", invites: "orgId", orgs: "id" };

/** Tables the history doesn't watch, and why. */
export const LEFT_OUT: Record<string, string> = {
  history: "the history itself",
  history_raw: "the history itself",
  feature_tables: "which tables a file already has",
  sessions: "who is signed in: codes, and nobody's work. Signing in is an event, told by features/sign-in/history.ts",
  account_security: "the phone app's key. Turning the second step on or off is an event, features/sign-in/history.ts",
  backup_codes: "codes. Making and using them is an event, features/sign-in/history.ts",
  second_step_tickets: "codes, for the minutes between the first and the second step",
  auth_tokens: "codes in links that open something",
  desktop_connect_codes: "codes",
  desktop_devices: "keys of connected Macs. Connecting one is an event, noteInHistory (write.ts)",
  calendar_connections: "keys to somebody's own Google or Outlook calendar",
  workspace_members: "a copy of who may do what; the original is in accounts",
  subscriptions: "what the payment company says; the plan a workspace is on is in orgs and in its settings",
  plan_facts: "what BuildFlow notes for itself about payments: since when they are on, who is on the way to the payment page",
  plan_news: "which news of the payment company was used already",
  user_settings: "a person's own screen: which tour they saw, how they arranged Home",
  schedule_snapshots: "numbers the program keeps for its own charts",
  schedule_plan_snapshots: "numbers the program keeps for its own charts",
  weather_alerts: "only in the sample data; nothing changes them",
  sales_activities: "BuildFlow's own customers, not a workspace's work",
  sales_companies: "BuildFlow's own customers, not a workspace's work",
  sales_deals: "BuildFlow's own customers, not a workspace's work",
  sales_leads: "BuildFlow's own customers, not a workspace's work",
  sales_meetings: "BuildFlow's own customers, not a workspace's work",
  sales_tasks: "BuildFlow's own customers, not a workspace's work",
  support_agents: "BuildFlow's own help desk, not a workspace's work",
  support_conversations: "BuildFlow's own help desk, not a workspace's work",
  support_messages: "BuildFlow's own help desk, not a workspace's work",
  update_subscribers: "who wants news about BuildFlow",
  waitlist: "who wants news about BuildFlow"
};

/**
 * The settings of a workspace, each decided on its own because they share one column.
 * - value: written down, with the value before and after.
 * - only that it changed: "changed". A setting nobody has decided about is told like that too, never with its value.
 * - "never": not even that. A key.
 */
export type SettingDecision =
  { is: "value"; label: string; how: How | "calendar" | "list" } | { is: "changed" } | { is: "never"; why: string };
export const SETTINGS: Record<string, SettingDecision> = {
  workCalendar: { is: "value", label: "working days", how: "calendar" },
  businessType: { is: "value", label: "trade", how: "text" },
  selectedPlan: { is: "value", label: "plan", how: "plan" },
  selectedProducts: { is: "value", label: "add-ons", how: "list" },
  seats: { is: "value", label: "seats", how: "number" },
  trialEndsAt: { is: "value", label: "free days until", how: "date" },
  sampleData: { is: "changed" },
  onboardingCompletedAt: { is: "changed" },
  "digest:lastSentWeek": { is: "value", label: "weekly summary", how: "date" },
  workspaceTrial: { is: "never", why: "goes with the free days, which are told" },
  calendarFeedKey: { is: "never", why: "the key in the calendar links" }
};

/** The settings about money. */
export const MONEY_SETTINGS = new Set(["selectedPlan", "selectedProducts", "seats", "trialEndsAt"]);
