/** A workspace of its own with an Owner and teammates, and the things the tests of the history change in it. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import type { HistoryLine, HistoryPage, PermissionLevel } from "@buildflow/shared";
import { createApp } from "../../src/app.js";
import type { BuildFlowStore } from "../../src/database.js";
import { WATCHED } from "../../src/features/history/decided.js";
import type { StoreManager } from "../../src/stores.js";

export type Agent = ReturnType<typeof request.agent>;

export async function historyWorkspace(options: { setUp?: boolean } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "buildflow-history-"));
  const app = await createApp({ dataFile: path.join(dir, "test.sqlite"), reset: true });
  const owner = request.agent(app);
  await owner
    .post("/api/auth/signup")
    .send({ email: "dana@asphaltco.com", password: "Roller-Tack-2026", name: "Dana Brooks", orgName: "Asphalt Co", acceptTerms: true })
    .expect(201);
  if (options.setUp !== false) {
    await owner
      .post("/api/business-profile")
      .send({ businessType: "Asphalt", selectedPlan: "free", selectedProducts: [], seats: 3 })
      .expect(200);
  }
  const { org, account } = (await owner.get("/api/auth/me").expect(200)).body as { org: { id: string }; account: { id: string } };
  const manager = app.locals.storeManager as StoreManager;
  const main = manager.main;
  const own = (): Promise<BuildFlowStore> => manager.getOrgStore(org.id);

  const invite = async (email: string, permission: "admin" | "member") => {
    await owner
      .post("/api/team/invites")
      .send({ invites: [{ email, permission }] })
      .expect(201);
    return main.openInvites(org.id).find((one) => one.email === email)!;
  };
  const join = async (level: Exclude<PermissionLevel, "owner">, name: string) => {
    const email = `${name.split(" ")[0].toLowerCase()}@asphaltco.com`;
    const { token } = main.refreshInvite((await invite(email, level)).id, org.id, 60_000)!;
    const agent = request.agent(app);
    const joined = await agent
      .post("/api/auth/invite/accept")
      .send({ token, name, password: "Paver-Screed-2026", acceptTerms: true })
      .expect(201);
    return Object.assign(agent, { accountId: joined.body.account.id as string });
  };

  const history = async (who: Agent = owner, query = ""): Promise<HistoryPage> => (await who.get(`/api/history${query}`).expect(200)).body;
  const last = async (): Promise<HistoryLine> => (await history()).lines[0];
  const undo = (id: number, who: Agent = owner) => who.post(`/api/history/${id}/undo`).send({});

  return { app, dir, owner, ownerId: account.id, orgId: org.id, main, own, invite, join, history, last, undo };
}

/** Everything the history watches in a store, as it is now: for saying that an Undo put all of it back. */
export function everythingIn(store: BuildFlowStore): Record<string, string[]> {
  const all: Record<string, string[]> = {};
  for (const [table, { columns }] of Object.entries(WATCHED)) {
    const names = Object.entries(columns)
      .filter(([, column]) => column.is === "shown" || column.is === "kept")
      .map(([name]) => `"${name}"`);
    all[table] = store
      .all(`SELECT ${names.join(", ")} FROM ${table}`)
      .map((row) => JSON.stringify(row))
      .sort();
  }
  return all;
}
