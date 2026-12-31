/**
 * The history of changes: that nothing is missed, that nothing secret gets into it, that it stays small, and who may see what.
 *
 * The first block fails when somebody adds a table, a column or a setting without deciding what the history does with it. That is on
 * purpose, and server/src/features/history/decided.ts says how to decide.
 */
import fs from "node:fs";
import path from "node:path";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HISTORY_LIMITS } from "@buildflow/shared";
import type { BuildFlowStore } from "../src/database.js";
import { cleanText } from "../src/features/history/clean.js";
import { IN_THE_MAIN_FILE, LEFT_OUT, SETTINGS, WATCHED } from "../src/features/history/decided.js";
import { noteInHistory } from "../src/features/history/write.js";
import { historyWorkspace } from "./support/historyWorkspace.js";

const tablesOf = (store: BuildFlowStore) =>
  store
    .all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .map(({ name }) => name);
const columnsOf = (store: BuildFlowStore, table: string) =>
  store.all<{ name: string }>("SELECT name FROM pragma_table_info(?)", [table]).map(({ name }) => name);
const written = (store: BuildFlowStore) => JSON.stringify([store.all("SELECT * FROM history"), store.all("SELECT * FROM history_raw")]);

/** Sample data lies around today, so a day is taken from what is there and never from a calendar. */
const later = (date: string, days: number) =>
  new Date(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const daysAgo = (days: number) => later(new Date().toISOString(), -days);

afterEach(() => vi.unstubAllEnvs());

describe("somebody has decided about", () => {
  it("every table, every column and every setting", async () => {
    const { own, main } = await historyWorkspace();
    for (const store of [await own(), main]) {
      const undecidedTables = tablesOf(store).filter((table) => !(table in WATCHED) && !(table in LEFT_OUT));
      expect(undecidedTables, "add these to WATCHED or LEFT_OUT in server/src/features/history/decided.ts").toEqual([]);
      const undecidedColumns = Object.entries(WATCHED).flatMap(([table, { columns }]) =>
        columnsOf(store, table)
          .filter((name) => !(name in columns))
          .map((name) => `${table}.${name}`)
      );
      expect(undecidedColumns, "decide about these in WATCHED, in server/src/features/history/decided.ts").toEqual([]);
    }
    // the settings share one column, so they are looked up where the program writes them
    const source = path.join(import.meta.dirname, "../src");
    const files = (fs.readdirSync(source, { recursive: true }) as string[]).filter((file) => file.endsWith(".ts"));
    const keys = files.flatMap((file) =>
      [...fs.readFileSync(path.join(source, file), "utf8").matchAll(/setWorkspaceSetting\(\s*"([^"]+)"/g)].map((match) => match[1])
    );
    expect(keys.length).toBeGreaterThan(5);
    expect(
      keys.filter((key) => !(key in SETTINGS)),
      "add these to SETTINGS in server/src/features/history/decided.ts"
    ).toEqual([]);
  });

  it("no table twice, and none that is gone", async () => {
    const { own } = await historyWorkspace();
    const tables = tablesOf(await own());
    expect(Object.keys(WATCHED).filter((table) => table in LEFT_OUT)).toEqual([]);
    expect([...Object.keys(WATCHED), ...Object.keys(LEFT_OUT)].filter((table) => !tables.includes(table))).toEqual([]);
    expect(Object.keys(IN_THE_MAIN_FILE).every((table) => table in WATCHED)).toBe(true);
  });

  it("whatever sounds like a secret, and then only with never", () => {
    const sounds = /password|secret|token|hash|apikey|key$|cookie|image|avatar|photo/i;
    const written = Object.entries(WATCHED).flatMap(([table, { columns }]) =>
      Object.entries(columns)
        .filter(([name, column]) => sounds.test(name) && ["shown", "kept", "gone"].includes(column.is))
        // how many photos there are is written down, what is on them isn't
        .filter(([, column]) => !(column.is === "shown" && column.how === "count"))
        .map(([name]) => `${table}.${name}`)
    );
    // the name a setting has, not a key to anything
    expect(written).toEqual(["workspace_settings.key"]);
  });
});

describe("a change is caught", () => {
  it("wherever it comes from, also from a route nobody has written yet", async () => {
    const { own, last } = await historyWorkspace();
    const store = await own();
    const [job] = store.jobs();
    store.transaction(() => store.run("UPDATE jobs SET notes = 'By a new route' WHERE id = ?", [job.id]));
    const line = await last();
    expect(line.title).toBe(`Changed the notes of ${job.name}`);
    expect(line.changes).toEqual([{ label: "Notes", before: job.notes, after: "By a new route" }]);
    // nobody was signed in: the program's own doing is called that
    expect(line.by).toBeNull();
    expect(line.undo).toMatchObject({ state: "cannot" });
  });

  it("as one line for one thing somebody did, however much hangs on it", async () => {
    const { owner, own, history } = await historyWorkspace();
    const store = await own();
    const assignment = store.assignments().find((one) => one.jobId)!;
    const job = store.job(assignment.jobId)!;
    const before = (await history()).lines.length;
    await owner.delete(`/api/jobs/${job.id}`).expect(204);
    const { lines } = await history();
    expect(lines).toHaveLength(before + 1);
    expect(lines[0]).toMatchObject({ title: `Deleted the job ${job.name}`, by: { name: "Dana Brooks" }, project: { id: job.projectId } });
    expect(lines[0].also[0]).toMatch(/booking.* went with it$/);
  });

  it("and isn't when nothing changed or a page was only read", async () => {
    const { owner, own, history } = await historyWorkspace();
    const [job] = (await own()).jobs();
    const before = (await history()).lines[0].id;
    await owner.get("/api/bootstrap").expect(200);
    await owner.get("/api/schedule/feeds").expect(200);
    await owner.patch(`/api/jobs/${job.id}`).send({ status: job.status }).expect(200);
    expect((await history()).lines[0].id).toBe(before);
  });

  it("not when it is called off halfway", async () => {
    const { own, history } = await historyWorkspace();
    const store = await own();
    const before = (await history()).lines[0].id;
    expect(() =>
      store.transaction(() => {
        store.run("UPDATE jobs SET notes = 'never happened'");
        throw new Error("called off");
      })
    ).toThrow("called off");
    store.flush();
    expect((await history()).lines[0].id).toBe(before);
    expect(written(store)).not.toContain("never happened");
  });

  it("and brought over when it happened in the main file, where the logins are", async () => {
    const { owner, main, orgId, history } = await historyWorkspace();
    await owner.patch("/api/org").send({ name: "Asphalt & Sons" }).expect(200);
    const { lines } = await history();
    expect(lines[0]).toMatchObject({
      title: "Renamed the workspace from Asphalt Co to Asphalt & Sons",
      by: { name: "Dana Brooks" },
      kinds: ["settings"]
    });
    expect(main.all("SELECT id FROM history WHERE org = ?", [orgId])).toEqual([]);
    // read again, it isn't there twice
    expect((await history()).lines.filter((line) => line.title.startsWith("Renamed the workspace"))).toHaveLength(1);
  });

  it("in words, never with the name of a column or an id", async () => {
    const { owner, own, join, history } = await historyWorkspace();
    const member = await join("member", "Carlos Vega");
    const store = await own();
    const [job] = store.jobs();
    const [crew] = store.crews();
    const booked = (
      await owner
        .post("/api/schedule/assign")
        .send({ jobId: job.id, crewId: crew.id, date: later(job.endDate, 200), force: true })
        .expect(201)
    ).body;
    await owner.delete(`/api/schedule/${booked.id}`).expect(204);
    await owner
      .patch(`/api/jobs/${job.id}`)
      .send({ startDate: later(job.startDate, 7), endDate: later(job.endDate, 7) })
      .expect(200);
    await member
      .post("/api/time-entries")
      .send({ date: daysAgo(2), clockIn: "07:00", clockOut: "15:30", breakMinutes: 30, projectId: job.projectId, notes: "" })
      .expect(201);
    const { lines } = await history();
    const text = lines.map((line) => JSON.stringify([line.title, line.also, line.changes, line.undo, line.project?.name])).join("\n");
    const names = Object.values(WATCHED).flatMap(({ columns }) => Object.keys(columns).filter((name) => /[a-z][A-Z]/.test(name)));
    for (const name of names) expect(text).not.toContain(name);
    const ids = ["jobs", "crews", "projects", "users", "assignments"].flatMap((table) =>
      store.all<{ id: string }>(`SELECT id FROM ${table}`).map(({ id }) => id)
    );
    for (const id of ids) expect(text).not.toContain(id);
    expect(lines.map((line) => line.title)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(new RegExp(`^Moved ${job.name} from \\w{3}, \\w{3} \\d+ to \\w{3}, \\w{3} \\d+$`)),
        expect.stringMatching(/^Put in their time for /)
      ])
    );
  });
});

describe("never written down", () => {
  it("a password, a code, a key, a link that opens something, a picture", async () => {
    const { app, owner, own, main, orgId, invite, join, history } = await historyWorkspace();
    const store = await own();
    const [job] = store.jobs();
    const picture = `data:image/png;base64,${"iVBORw0KGgoAAAANSUhEUgAA".repeat(4)}`;
    const codes = ["Roller-Tack-2026", "Paver-Screed-2026", "Second-Lane-2027"];

    const member = await join("member", "Carlos Vega");
    await invite("new@asphaltco.com", "member");
    await owner.patch("/api/auth/account").send({ currentPassword: codes[0], newPassword: codes[2] });
    await request(app).post("/api/auth/reset/request").send({ email: "carlos@asphaltco.com" });
    await request(app).post("/api/auth/login").send({ email: "dana@asphaltco.com", password: "wrong-Password-1" });
    await owner.get("/api/schedule/feeds").expect(200);
    await member
      .post("/api/field-updates")
      .send({
        projectId: job.projectId,
        jobId: job.id,
        userId: store.users()[0].id,
        message: "Base is down",
        status: "In Progress",
        photos: [picture]
      })
      .expect(201);
    await owner
      .patch(`/api/jobs/${job.id}`)
      .send({ notes: `Gate code 4471, wifi password: tar-and-feather, plans at https://drive.example.com/file/d/abc?key=xyz ${picture}` })
      .expect(200);
    await owner.delete(`/api/jobs/${job.id}`).expect(204);
    expect((await history()).lines.length).toBeGreaterThan(4);

    // every value the program itself keeps as a secret, out of both files
    const secrets = new Set<string>([
      ...codes,
      "wrong-Password-1",
      "4471",
      "tar-and-feather",
      "drive.example.com",
      "iVBORw0KGgo",
      "data:image"
    ]);
    for (const file of [store, main]) {
      const secret = [
        ...["sessions", "auth_tokens", "desktop_connect_codes", "desktop_devices", "calendar_connections"].flatMap((table) =>
          columnsOf(file, table)
            .filter((name) => /token|hash|code|secret|key|^id$/i.test(name))
            .map((name) => [table, name])
        ),
        ...Object.entries(WATCHED).flatMap(([table, { columns }]) =>
          Object.keys(columns)
            .filter((name) => columns[name].is === "never")
            .map((name) => [table, name])
        )
      ];
      for (const [table, name] of secret)
        for (const row of file.all<{ value: unknown }>(`SELECT "${name}" AS value FROM ${table}`))
          if (typeof row.value === "string" && row.value.length >= 8) secrets.add(row.value);
      const feed = file.get<{ value: string }>("SELECT value FROM workspace_settings WHERE key = 'calendarFeedKey'");
      if (feed) secrets.add(feed.value);
    }
    expect(secrets.size).toBeGreaterThan(14);
    for (const file of [store, main]) {
      const text = written(file);
      expect([...secrets].filter((secret) => text.includes(secret))).toEqual([]);
    }
    expect(written(store)).toContain("Gate code •••");
    expect(main.all("SELECT * FROM history WHERE org = ?", [orgId])).toEqual([]);
  });

  it("what somebody typed keeps its sense without them", () => {
    const clean = (text: string) => cleanText(text).text;
    expect(clean("Gate code 4471. Bring cones")).toBe("Gate code •••. Bring cones");
    expect(clean("Lockbox combo 12-34-56 by the trailer")).toBe("Lockbox combo ••• by the trailer");
    expect(clean("see https://zoom.us/j/123?pwd=abc today")).toBe("see (link) today");
    expect(clean("Password: hunter2, ask Ana")).toBe("Password: •••, ask Ana");
    expect(clean("Pave 1200 feet of lane 2 at 7:00 AM, 40 tons")).toBe("Pave 1200 feet of lane 2 at 7:00 AM, 40 tons");
    expect(clean("Zip code changes nothing here")).toBe("Zip code changes nothing here");
    expect(cleanText("a".repeat(30).concat(" b").repeat(40)).whole).toBe(false);
  });
});

describe("it stays small", () => {
  it("lets the oldest lines go, by number and by age", async () => {
    const { own, owner, history } = await historyWorkspace();
    const store = await own();
    const [job] = store.jobs();
    const what = JSON.stringify({ p: [], n: {}, e: { kind: "people", said: "An old line" } });
    const day = 86_400_000;
    store.transaction(() => {
      store.run("DELETE FROM history");
      for (let id = 1; id <= HISTORY_LIMITS.lines + 50; id += 1) {
        // the first five are older than a year
        const at = Date.now() - (id <= 5 ? HISTORY_LIMITS.days + 1 : 2) * day;
        store.run("INSERT INTO history (id, act, org, at, byId, byName, via, what) VALUES (?, ?, '', ?, '', '', '', ?)", [
          id,
          `a${id}`,
          at,
          what
        ]);
      }
    });
    await owner.patch(`/api/jobs/${job.id}`).send({ notes: "One more" }).expect(200);
    const kept = store.get<{ many: number; oldest: number }>("SELECT COUNT(*) AS many, MIN(at) AS oldest FROM history")!;
    expect(kept.many).toBeLessThanOrEqual(HISTORY_LIMITS.lines);
    expect(kept.many).toBeGreaterThan(HISTORY_LIMITS.lines - 60);
    expect(kept.oldest).toBeGreaterThan(Date.now() - HISTORY_LIMITS.days * day);
    // and what is left can be read to the end, page by page, each line once
    const seen = new Set<number>();
    for (let before: number | null = null, pages = 0; pages < 3; pages += 1) {
      const page = await history(owner, before ? `?before=${before}` : "");
      for (const line of page.lines) {
        expect(seen.has(line.id)).toBe(false);
        seen.add(line.id);
      }
      before = page.next;
    }
    expect(seen.size).toBe(120);
  });

  it("counts what is too much to list, and cuts what is too long", async () => {
    const { own, owner, history } = await historyWorkspace();
    const store = await own();
    const [job] = store.jobs();
    store.transaction(() => {
      for (let i = 0; i < 300; i += 1)
        store.run(
          "INSERT INTO assignments (id, jobId, crewId, date, status, conflicts) SELECT ?, jobId, crewId, date, status, conflicts FROM assignments LIMIT 1",
          [`many-${i}`]
        );
    });
    await owner
      .patch(`/api/jobs/${job.id}`)
      .send({ notes: "Long. ".repeat(4000) })
      .expect(200);
    for (const { what } of store.all<{ what: string }>("SELECT what FROM history")) expect(what.length).toBeLessThan(10_000);
    const [long, many] = (await history()).lines;
    expect(long.title).toBe(`${job.notes ? "Changed" : "Added"} the notes of ${job.name}`);
    expect(many).toMatchObject({ title: "Added 300 bookings", undo: { state: "cannot" } });
  });

  it("says sample data in one line", async () => {
    const setUp = await historyWorkspace();
    expect((await setUp.history()).lines.map((line) => line.title)).toEqual(["Set up the workspace", "Created the workspace Asphalt Co"]);
    for (const line of (await setUp.history()).lines)
      expect(line.undo).toEqual({ state: "cannot", why: "This is where the workspace began." });

    const { history, owner } = await historyWorkspace({ setUp: false });
    await owner.post("/api/schedule/sample-data").send({ businessType: "Asphalt" }).expect(201);
    const [filled, ...rest] = (await history()).lines;
    expect(rest.map((line) => line.title)).toEqual(["Created the workspace Asphalt Co"]);
    expect(filled).toMatchObject({
      title: "Filled the workspace with sample data",
      by: { name: "Dana Brooks" },
      undo: { state: "cannot" }
    });
    expect(filled.also[0]).toMatch(/^With 3 projects, /);
    await owner.delete("/api/schedule/sample-data").expect(200);
    expect((await history()).lines.map((line) => line.title)).toEqual([
      "Took the sample data out again",
      "Filled the workspace with sample data",
      "Created the workspace Asphalt Co"
    ]);
  });
});

describe("who may see it", () => {
  it("the whole list is for the Owner and Admins, a project's own for everybody", async () => {
    const { app, owner, own, join, history } = await historyWorkspace();
    const member = await join("member", "Carlos Vega");
    const admin = await join("admin", "Ana Ruiz");
    const store = await own();
    const [job] = store.jobs();
    const other = store.jobs().find((one) => one.projectId !== job.projectId)!;
    await owner.patch(`/api/jobs/${job.id}`).send({ notes: "Here" }).expect(200);
    await owner.patch(`/api/jobs/${other.id}`).send({ notes: "Elsewhere" }).expect(200);

    await member.get("/api/history").expect(403);
    await request(app).get("/api/history").expect(401);
    await request(app).get(`/api/history/projects/${job.projectId}`).expect(401);
    expect((await history(admin)).lines[0].project?.id).toBe(other.projectId);

    const page = (await member.get(`/api/history/projects/${job.projectId}`).expect(200)).body;
    expect(page.lines.map((line: { title: string }) => line.title)).toEqual([
      expect.stringContaining(job.name),
      "Filled the workspace with sample data"
    ]);
    expect(page.lines[0].project.id).toBe(job.projectId);
    expect(page.lines[0].undo).toMatchObject({ state: "cannot", rights: true });
    // who else is in the workspace isn't told along the way
    expect(page.people).toEqual([]);
    expect(page.mayUndo).toBe(false);
    await member.get("/api/history/projects/none").expect(404);
  });

  it("the filter calls people what they are called today, a line what they were called then", async () => {
    const { owner, history } = await historyWorkspace();
    await owner.patch("/api/auth/account").send({ name: "Dana Brooks-Hill" }).expect(200);
    const page = await history();
    expect(page.lines[0].by?.name).toBe("Dana Brooks");
    expect(page.people.map((person) => person.name)).toEqual(["Dana Brooks-Hill"]);
  });

  it("nobody sees another workspace's", async () => {
    const [here, there] = [await historyWorkspace(), await historyWorkspace()];
    const [job] = (await there.own()).jobs();
    await there.owner.patch(`/api/jobs/${job.id}`).send({ notes: "Theirs" }).expect(200);
    const line = await there.last();
    expect(JSON.stringify(await here.history())).not.toContain("Theirs");
    expect((await here.undo(line.id + 1000)).status).toBe(404);
  });

  it("a Member sees their own time on a project and nobody else's", async () => {
    const { own, owner, join, history } = await historyWorkspace();
    const [carlos, priya] = [await join("member", "Carlos Vega"), await join("member", "Priya Shah")];
    const { projectId } = (await own()).jobs()[0];
    const shift = { date: daysAgo(2), clockIn: "07:00", clockOut: "15:30", breakMinutes: 30, projectId, notes: "" };
    await carlos.post("/api/time-entries").send(shift).expect(201);
    const titles = async (who: typeof carlos) =>
      (await who.get(`/api/history/projects/${projectId}`).expect(200)).body.lines.map((line: { title: string }) => line.title);
    expect(await titles(carlos)).toEqual([expect.stringMatching(/^Put in their time for /), "Filled the workspace with sample data"]);
    expect(await titles(priya)).toEqual(["Filled the workspace with sample data"]);
    expect((await history(owner, "?kind=time")).lines).toHaveLength(1);
  });

  it("the demo on a public address can be looked at, and nothing undone in it", async () => {
    vi.stubEnv("DEMO_READ_ONLY", "on");
    const { app, main } = await historyWorkspace();
    const demo = request.agent(app);
    await demo.post("/api/auth/demo").expect(200);
    main.transaction(() => main.run("UPDATE jobs SET notes = 'By the program itself'"));
    const page = (await demo.get("/api/history").expect(200)).body;
    expect(page.lines[0].undo).toEqual({ state: "cannot", why: "This is the demo. It can be looked at, not changed." });
    await demo.post(`/api/history/${page.lines[0].id}/undo`).send({}).expect(403);
  });

  it("the page is told the login's level, which is all it has to go by in the demo", async () => {
    const { app, owner, join } = await historyWorkspace();
    const demo = request.agent(app);
    await demo.post("/api/auth/demo").expect(200);
    const told = async (who: typeof demo) => {
      const { account, activeUser } = (await who.get("/api/bootstrap").expect(200)).body;
      return [account.level, activeUser.permission];
    };
    expect(await told(demo)).toEqual(["owner", null]);
    expect(await told(owner)).toEqual(["owner", "owner"]);
    expect(await told(await join("member", "Sam Rivera"))).toEqual(["member", "member"]);
  });
});

describe("finding something", () => {
  it("by what is written, by person and by kind", async () => {
    const { own, owner, ownerId, join, history } = await historyWorkspace();
    const admin = await join("admin", "Ana Ruiz");
    const store = await own();
    const [job] = store.jobs();
    const [crew] = store.crews();
    await owner.patch(`/api/jobs/${job.id}`).send({ notes: "Bring forty cones" }).expect(200);
    await admin
      .patch(`/api/crews/${crew.id}`)
      .send({ name: crew.name, specialty: crew.specialty, foreman: "Nina Patel", laborMix: crew.laborMix })
      .expect(200);

    const titles = async (query: string) => (await history(owner, query)).lines.map((line) => line.title);
    expect(await titles("?search=cones%20FORTY")).toEqual([expect.stringContaining(job.name)]);
    expect(await titles("?search=nina")).toEqual([expect.stringContaining(crew.name)]);
    expect(await titles("?search=nothing%20like%20this")).toEqual([]);
    expect(await titles("?kind=crews")).toEqual([expect.stringContaining(crew.name)]);
    const { lines, people } = await history(owner, `?person=${admin.accountId}`);
    expect(lines.every((line) => line.by?.id === admin.accountId)).toBe(true);
    expect(lines).toHaveLength(2);
    // everybody stays in the list to choose from, whoever is chosen
    expect(people.map(({ id }) => id)).toEqual(expect.arrayContaining([admin.accountId, ownerId]));
  });
});

describe("things that aren't a row in a table", () => {
  it("are told with one call, from anywhere", async () => {
    const { main, own, orgId, ownerId, history } = await historyWorkspace();
    const store = await own();
    const [project] = store.projects();
    noteInHistory(main, {
      kind: "people",
      said: "Signed in on a new computer",
      detail: "Chrome on a Mac, code 123456",
      orgId,
      who: { id: ownerId, name: "Dana Brooks" }
    });
    noteInHistory(store, { kind: "schedule", said: "Texted 4 people about tomorrow", projectId: project.id });
    const { lines } = await history();
    expect(lines.find((line) => line.title === "Signed in on a new computer")).toMatchObject({
      by: { id: ownerId, name: "Dana Brooks" },
      also: ["Chrome on a Mac, code •••"],
      kinds: ["people"],
      undo: { state: "cannot" }
    });
    expect(lines.find((line) => line.title === "Texted 4 people about tomorrow")).toMatchObject({
      by: null,
      project: { id: project.id, name: project.name }
    });
  });
});
