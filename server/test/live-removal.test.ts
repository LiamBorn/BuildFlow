/**
 * Who stops hearing a workspace's live changes when somebody is taken off its team: that person, there, at once. Not the others, and
 * not the same person's feed of another workspace. Asked through the real routes, with real streams.
 */
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { SESSION_COOKIE } from "../src/auth.js";
import type { BuildFlowStore } from "../src/database.js";
import { liveHubFor } from "../src/schedule/live.js";

type App = Awaited<ReturnType<typeof createApp>>;
type Person = { cookie: string; accountId: string };
type Stream = { text: () => string; ended: () => boolean };

const PASSWORD = "Paver-Screed-2026";

let app: App;
let server: http.Server;
let owner: Person;
let shop = "";

const main = () => (app.locals.storeManager as { main: BuildFlowStore }).main;
const cookieOf = (res: request.Response) =>
  (res.headers["set-cookie"] as unknown as string[]).find((line) => line.startsWith(`${SESSION_COOKIE}=`))!.split(";")[0];
const as = (person: Pick<Person, "cookie">) => ({
  get: (url: string) => request(app).get(url).set("Cookie", person.cookie),
  post: (url: string, body: object = {}) => request(app).post(url).set("Cookie", person.cookie).send(body),
  patch: (url: string, body: object) => request(app).patch(url).set("Cookie", person.cookie).send(body),
  delete: (url: string) => request(app).delete(url).set("Cookie", person.cookie)
});

async function until(check: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (Date.now() < end && !check()) await new Promise((done) => setTimeout(done, 10));
  return check();
}

/** An open Schedule: its feed, from hello on. */
async function watch(person: Pick<Person, "cookie">): Promise<Stream> {
  const { port } = server.address() as { port: number };
  let text = "";
  let ended = false;
  http.get({ port, path: "/api/schedule/events", headers: { Cookie: person.cookie } }, (res) => {
    res.setEncoding("utf8");
    res.on("data", (part: string) => (text += part));
    res.on("end", () => (ended = true));
  });
  expect(await until(() => text.includes("event: hello"))).toBe(true);
  return { text: () => text, ended: () => ended };
}

/** Invites somebody into the shop and accepts, as the mail's link does. */
async function join(email: string, permission: "admin" | "member"): Promise<Person> {
  await as(owner)
    .post("/api/team/invites", { invites: [{ email, permission }] })
    .expect(201);
  const invite = main()
    .openInvites(shop)
    .find((row) => row.email === email)!;
  const { token } = main().refreshInvite(invite.id, shop, 60_000)!;
  const res = await request(app)
    .post("/api/auth/invite/accept")
    .send({ token, name: email.split("@")[0], password: PASSWORD, acceptTerms: true })
    .expect(201);
  return { cookie: cookieOf(res), accountId: res.body.account.id };
}
const rosterId = async (person: Person): Promise<string> =>
  (await as(owner).get("/api/team").expect(200)).body.users.find(
    (user: { accountId: string | null }) => user.accountId === person.accountId
  ).id;

const changes = (stream: Stream) => stream.text().split("event: schedule").length - 1;
/** The owner loads the sample jobs: a real change that every open Schedule of the shop is told about. */
const change = () => as(owner).post("/api/schedule/sample-data", { businessType: "Asphalt" }).expect(201);

beforeEach(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-live-removal-"));
  app = await createApp({ dataFile: path.join(dir, "test.sqlite"), reset: true });
  server = http.createServer(app);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const res = await request(app)
    .post("/api/auth/signup")
    .send({ email: "dana@asphalt.example", password: PASSWORD, name: "Dana Brooks", orgName: "Asphalt Co", acceptTerms: true })
    .expect(201);
  owner = { cookie: cookieOf(res), accountId: res.body.account.id };
  shop = res.body.org.id;
});
afterEach(async () => {
  liveHubFor(app).closeAll();
  await new Promise((done) => server.close(done));
});

describe("taken off the team", () => {
  it("ends that person's open feeds at once, on every device, and nobody else's", async () => {
    const sam = await join("sam@asphalt.example", "member");
    const kim = await join("kim@asphalt.example", "member");
    const login = await request(app).post("/api/auth/login").send({ email: "sam@asphalt.example", password: PASSWORD }).expect(200);
    const samsPhone = await watch({ cookie: cookieOf(login) });
    const [samsDesk, kims, owners] = [await watch(sam), await watch(kim), await watch(owner)];
    expect(liveHubFor(app).size(shop)).toBe(4);

    await as(owner)
      .delete(`/api/team/users/${await rosterId(sam)}`)
      .expect(200);

    expect(await until(() => samsDesk.ended() && samsPhone.ended()), "both of Sam's feeds ended").toBe(true);
    expect(samsDesk.text()).toContain("event: removed");
    expect(samsPhone.text()).toContain("event: removed");
    expect(liveHubFor(app).size(shop)).toBe(2);

    // the others go on, and only they hear the next change
    await change();
    expect(await until(() => changes(kims) === 1 && changes(owners) === 1)).toBe(true);
    expect([kims.ended(), owners.ended()]).toEqual([false, false]);
    expect(kims.text() + owners.text()).not.toContain("event: removed");
    expect(changes(samsDesk) + changes(samsPhone)).toBe(0);
    // and the page that lost its feed can't open it again
    await as(sam).get("/api/schedule/events").expect(401);
  });

  it("leaves the feed of a workspace of their own alone, also in the same browser", async () => {
    const sam = await join("sam@asphalt.example", "member");
    const inTheShop = await watch(sam);
    // the same cookie: a second tab makes a workspace and is in it from then on
    const own: string = (await as(sam).post("/api/workspaces").expect(201)).body.activeId;
    expect(own).not.toBe(shop);
    const inTheirOwn = await watch(sam);

    await as(owner)
      .delete(`/api/team/users/${await rosterId(sam)}`)
      .expect(200);

    expect(await until(() => inTheShop.ended())).toBe(true);
    expect(liveHubFor(app).size(own)).toBe(1);
    liveHubFor(app).publish(own, {
      kind: "jobs",
      op: "job",
      ids: ["j-1"],
      by: { id: "u-1", name: "Sam" },
      client: null,
      at: new Date().toISOString()
    });
    expect(await until(() => changes(inTheirOwn) === 1)).toBe(true);
    expect(inTheirOwn.ended()).toBe(false);
    expect(inTheirOwn.text()).not.toContain("event: removed");
  });

  it("ends nothing when the removal is refused", async () => {
    const sam = await join("sam@asphalt.example", "admin");
    const kim = await join("kim@asphalt.example", "admin");
    const kims = await watch(kim);
    await as(sam)
      .delete(`/api/team/users/${await rosterId(kim)}`)
      .expect(403);
    await change();
    expect(await until(() => changes(kims) === 1)).toBe(true);
    expect(kims.ended()).toBe(false);
  });
});

describe("given a lower permission level", () => {
  it("keeps the feed, because every level may read the schedule, and can't change anything from then on", async () => {
    const sam = await join("sam@asphalt.example", "admin");
    const feed = await watch(sam);
    const id = await rosterId(sam);
    await as(owner).patch(`/api/team/users/${id}`, { permission: "member" }).expect(200);

    const refused = await as(sam).post("/api/schedule/sample-data", { businessType: "Asphalt" }).expect(403);
    expect(refused.body.need).toBe("sampledata.write");
    await change();
    expect(await until(() => changes(feed) === 1)).toBe(true);
    expect(feed.ended()).toBe(false);
    // what the page reloads on that change says the new level
    expect((await as(sam).get("/api/bootstrap").expect(200)).body.activeUser.permission).toBe("member");
  });
});
