// Made-up data for the pictures that the demo workspace has nothing to show for: a report that disagrees with the plan, a week
// in which something changed, and a schedule file to import. The program itself draws all of it.

/** Two weeks later than the demo's own dates, so a picture of the month isn't half Christmas and half New Year. */
const DAYS = 14;
const later = (json) =>
  json.replace(/\b20\d\d-\d\d-\d\d(?=[T"\s-])/g, (day) =>
    new Date(Date.parse(`${day}T00:00:00Z`) + DAYS * 864e5).toISOString().slice(0, 10)
  );
/** 9:12 this morning, two weeks later: what the server says about "today" then fits the picture. */
export const morning = () => {
  const at = new Date();
  at.setDate(at.getDate() + DAYS);
  at.setHours(9, 12, 0, 0);
  return at.getTime();
};
const day = (from, days) => new Date(Date.parse(`${from}T00:00:00Z`) + days * 864e5).toISOString().slice(0, 10);

/** So many days before today, at this time where the Mac stands: the demo's own reports are "posted" at four in the morning. */
const ago = (days, hour, minute) => {
  const at = new Date();
  at.setDate(at.getDate() - days);
  at.setHours(hour, minute, 0, 0);
  return at.toISOString();
};

/** Adds a report of 25 % on the slab pour, and what the program would then propose. */
function withReport(data) {
  const job = data.jobs.find((j) => j.id === "j-riverside-concrete");
  if (!job || data.variances.length) return;
  for (const [id, ...when] of [
    ["fu-1", 0, 8, 41],
    ["fu-2", 1, 16, 5],
    ["fu-3", 1, 7, 20]
  ]) {
    const update = data.fieldUpdates.find((u) => u.id === id);
    if (update) update.createdAt = ago(...when);
  }
  const posted = ago(1, 15, 20);
  job.percentComplete = 25;
  job.actualStart = job.startDate;
  data.fieldUpdates.unshift({
    id: "fu-sample",
    projectId: job.projectId,
    jobId: job.id,
    userId: "u-carlos",
    message: "Pump showed up late, only the first pour is in. Rest of the slab tomorrow.",
    status: "On Site",
    createdAt: posted,
    photos: [],
    percentComplete: 25
  });
  const move = (id) => {
    const other = data.jobs.find((j) => j.id === id);
    return {
      jobId: id,
      jobName: other.phase,
      currentStart: other.startDate,
      currentEnd: other.endDate,
      proposedStart: day(other.startDate, 1),
      proposedEnd: day(other.endDate, 1),
      shiftDays: 1,
      critical: false
    };
  };
  data.variances.push({
    id: "sv-sample",
    projectId: job.projectId,
    jobId: job.id,
    fieldUpdateId: "fu-sample",
    kind: "slip",
    severity: "Medium",
    status: "pending",
    reportedPercent: 25,
    plannedPercent: 67,
    varianceDays: 1,
    detectedAt: posted,
    proposal: {
      currentStart: job.startDate,
      currentEnd: job.endDate,
      proposedStart: job.startDate,
      proposedEnd: day(job.endDate, 1),
      ripple: ["j-logistics-site", "j-techridge-paving"].map(move),
      projectSlipDays: 0,
      criticalPath: false,
      totalFloatDays: 2
    }
  });
}

/** "What changed this week", for a week in which something did. */
function changedWeek(digest) {
  const w = digest.weekOf;
  return {
    ...digest,
    previousWeekOf: day(w, -7),
    movedJobs: [
      {
        id: "j-harborview-framing",
        name: "Framing - Levels 2-4",
        project: "Harborview Apartments",
        from: { startDate: day(w, 0), endDate: day(w, 4) },
        to: { startDate: day(w, 1), endDate: day(w, 5) },
        days: 1
      },
      {
        id: "j-pinecrest-foundation",
        name: "Concrete - Foundation",
        project: "Pinecrest Medical Center",
        from: { startDate: day(w, 0), endDate: day(w, 1) },
        to: { startDate: day(w, 2), endDate: day(w, 3) },
        days: 2
      },
      {
        id: "j-downtown-retail",
        name: "Interior Finishes",
        project: "Riverside Office Building",
        from: { startDate: day(w, 2), endDate: day(w, 3) },
        to: { startDate: day(w, 1), endDate: day(w, 2) },
        days: -1
      }
    ],
    newConflicts: [
      { crewId: "c1", crewName: "Concrete Crew 1", date: day(w, 4), jobs: ["Concrete - Level 3 Slab", "Concrete - Foundation"] }
    ],
    totals: { ...digest.totals, conflicts: 1 },
    clearedConflicts: 2,
    slippedMilestones: [
      { id: "m1", title: "Foundation Complete", project: "Riverside Office Building", from: day(w, 25), to: day(w, 28), days: 3 }
    ]
  };
}

/** A week of hours four people put in on their own TimeCards. Dates as the picture has them, so this one isn't moved. */
function teamWeek(from, projects) {
  const people = ["Luis Ortega", "Dana Brooks", "Sam Whitaker", "Rosa Medina"].map((name, i) => ({
    id: `u-crew-${i}`,
    name,
    title: "Teammate",
    avatar: name.replace(/[^A-Z]/g, ""),
    accountId: `acct-crew-${i}`,
    isSample: false,
    removedAt: null,
    permission: "member"
  }));
  const [slab, frame] = ["p-riverside", "p-harborview"].map((id) => projects.find((p) => p.id === id)?.id ?? null);
  const entry = (who, d, clockIn, clockOut, projectId, notes) => ({
    id: `te-${who}-${d}`,
    accountId: people[who].accountId,
    userId: people[who].id,
    date: day(from, d),
    clockIn,
    clockOut,
    breakMinutes: 30,
    projectId,
    notes,
    status: d < 2 ? "Approved" : "Submitted",
    approvedBy: d < 2 ? "acct-owner" : null,
    approvedAt: d < 2 ? `${day(from, 2)}T14:00:00.000Z` : null,
    createdAt: `${day(from, d)}T22:10:00.000Z`
  });
  const entries = [
    [0, 0, "07:00", "15:30", slab, "Forms, bay 2"],
    [0, 1, "07:00", "15:30", slab, "Rebar and forms"],
    [0, 2, "07:00", "16:45", slab, "Pour, bay 2"],
    [1, 0, "07:00", "15:30", slab, "Forms, bay 2"],
    [1, 1, "07:15", "15:30", slab, "Rebar"],
    [1, 2, "07:00", "16:45", slab, "Pour, bay 2"],
    [2, 0, "07:00", "15:00", frame, "Level 2 walls"],
    [2, 1, "07:00", "15:30", frame, "Level 3 deck"],
    [2, 2, "07:00", "15:30", frame, "Level 3 walls"],
    [3, 1, "08:00", "15:30", frame, "Level 3 deck"],
    [3, 2, "07:00", "15:30", frame, "Level 3 walls"]
  ].map((e) => entry(...e));
  return { entries, people };
}

/**
 * What the program gets when it asks for its data: the demo's own answers, two weeks later, with the made-up parts in them.
 * Nothing is written: a job moved in a film is remembered here, for that film only. `as` is "member" for a picture of what somebody on a crew sees; `own` leaves a workspace as it is.
 */
export function answers({ as = "owner", own = false } = {}) {
  let projects = [],
    jobs = [],
    bookings = [];
  const changed = new Map(); // what a film changed, by the id of the job or the booking
  const now = (list, id) => ({ ...list.find((row) => row.id === id), ...changed.get(id) });
  return async (route) => {
    const url = new URL(route.request().url());
    const [, id] = /^\/api\/jobs\/([^/]+)$/.exec(url.pathname) ?? [];
    if (!own && id && route.request().method() === "PATCH") {
      const { version = 1, ...input } = route.request().postDataJSON();
      changed.set(id, { ...changed.get(id), ...input, version: version + 1 });
      return route.fulfill({ json: now(jobs, id) });
    }
    if (!own && url.pathname === "/api/schedule/rebook") {
      const { moves } = route.request().postDataJSON();
      for (const { op, id: row, version = 1, ...input } of moves) if (op !== "book") changed.set(row, { ...input, version: version + 1 });
      const moved = (op, list) => moves.filter((move) => move.op === op).map((move) => now(list, move.id));
      return route.fulfill({ json: { assignments: moved("move", bookings), removed: [], jobs: moved("job", jobs), clashes: [] } });
    }
    if (route.request().method() !== "GET" || url.pathname === "/api/schedule/events") return route.continue();
    const from = url.searchParams.get("from");
    if (!own && url.pathname === "/api/time-entries/team" && from) return route.fulfill({ json: teamWeek(from, projects) });
    const res = await route.fetch();
    const text = await res.text();
    let j;
    try {
      j = JSON.parse(text);
    } catch {
      return route.fulfill({ response: res, body: text });
    }
    if (url.pathname === "/api/bootstrap" && res.ok()) {
      const d = j.data ?? j;
      projects = d.projects ?? [];
      if (Array.isArray(d.selectedProducts) && !d.selectedProducts.includes("time-cards")) d.selectedProducts.push("time-cards");
      if (d.account) d.account.emailVerifiedAt = "2026-12-01T09:00:00.000Z"; // no "Confirm email" button on a picture
      if (!own && d.activeUser) d.activeUser.permission = as; // the demo's own person may only look
      if (!own) {
        withReport(d);
        // the bell reads "with delayiqed status" for these; until the program says it better, the pictures do without
        for (const booking of d.assignments) if (booking.status === "DelayIQed") booking.status = "Confirmed";
        for (const holiday of d.workCalendar?.holidays ?? []) holiday.date = day(holiday.date, -DAYS); // these stay where they are
      }
      d.userSettings = {
        ...(d.userSettings ?? {}),
        "app:preferences": JSON.stringify({ colors: "default", font: "inter", mode: "light", layout: "centered", sidebar: "sidebar" })
      };
    }
    if (own) return route.fulfill({ response: res, json: j });
    if (url.pathname === "/api/schedule/digest" && res.ok()) j = changedWeek(j);
    const body = later(JSON.stringify(j));
    if (url.pathname !== "/api/bootstrap" || !res.ok()) return route.fulfill({ response: res, body });
    const all = JSON.parse(body);
    const d = all.data ?? all;
    for (const row of [...d.jobs, ...d.assignments]) Object.assign(row, changed.get(row.id));
    jobs = d.jobs;
    bookings = d.assignments;
    return route.fulfill({ response: res, json: all });
  };
}

/** A small Primavera P6 file, as P6 writes one. */
export const XER = (() => {
  const t = (...cells) => cells.join("\t");
  const work = [
    ["A1000", "Excavate footings", "01", "05", 100],
    ["A1010", "Form and pour footings", "08", "14", 45],
    ["A1020", "Foundation walls", "15", "21", 0],
    ["A1030", "Backfill", "22", "23", 0],
    ["B1000", "Slab on grade", "24", "26", 0],
    ["B1010", "Steel erection", "27", "28", 0]
  ];
  return [
    t("ERMHDR", "19.12", "2027-01-11", "Project", "admin", "Planner", "dbxDatabaseNoName", "Project Management", "USD"),
    t("%T", "PROJECT"),
    t("%F", "proj_id", "proj_short_name", "plan_start_date", "plan_end_date"),
    t("%R", "77", "CEDAR", "2027-02-01 08:00", "2027-02-28 17:00"),
    t("%T", "PROJWBS"),
    t("%F", "wbs_id", "proj_id", "seq_num", "wbs_short_name", "wbs_name", "parent_wbs_id", "proj_node_flag"),
    t("%R", "900", "77", "1", "CEDAR", "Cedar Street Clinic", "", "Y"),
    t("%R", "901", "77", "2", "SUB", "Foundations", "900", "N"),
    t("%R", "902", "77", "3", "SUP", "Structure", "900", "N"),
    t("%T", "TASK"),
    t(
      "%F",
      "task_id",
      "proj_id",
      "wbs_id",
      "task_code",
      "task_name",
      "task_type",
      "status_code",
      "phys_complete_pct",
      "target_start_date",
      "target_end_date",
      "act_start_date",
      "act_end_date",
      "target_drtn_hr_cnt"
    ),
    ...work.map(([code, name, from, to, done], i) =>
      t(
        "%R",
        1001 + i,
        "77",
        code[0] === "A" ? "901" : "902",
        code,
        name,
        "TT_Task",
        done === 100 ? "TK_Complete" : done ? "TK_Active" : "TK_NotStart",
        done,
        `2027-02-${from} 08:00`,
        `2027-02-${to} 17:00`,
        done ? `2027-02-${from} 08:00` : "",
        done === 100 ? `2027-02-${to} 17:00` : "",
        40
      )
    ),
    t("%T", "TASKPRED"),
    t("%F", "task_pred_id", "task_id", "pred_task_id", "pred_type", "lag_hr_cnt"),
    ...work.slice(1).map((_, i) => t("%R", i + 1, 1002 + i, 1001 + i, "PR_FS", "0")),
    t("%E")
  ].join("\n");
})();
