/**
 * Undo in the history: that it puts back exactly what was there, with the same rights as the change, and that it says no, with the
 * reason, wherever something newer would be lost.
 */
import request from "supertest";
import { describe, expect, it } from "vitest";
import { everythingIn, historyWorkspace, type Agent } from "./support/historyWorkspace.js";

const later = (date: string, days: number) =>
  new Date(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const daysAgo = (days: number) => later(new Date().toISOString(), -days);

type Workspace = Awaited<ReturnType<typeof historyWorkspace>>;
type Things = Workspace & {
  store: Awaited<ReturnType<Workspace["own"]>>;
  admin: Agent & { accountId: string };
  member: Agent & { accountId: string };
};

async function withPeople(): Promise<Things> {
  const made = await historyWorkspace();
  const admin = await made.join("admin", "Ana Ruiz");
  const member = await made.join("member", "Carlos Vega");
  return { ...made, store: await made.own(), admin, member };
}

const ok = async (sent: request.Test) => {
  const answer = await sent;
  expect(answer.status, JSON.stringify(answer.body)).toBeLessThan(300);
  return answer.body;
};

const newJob = (projectId: string, over: object = {}) => ({
  projectId,
  name: "Curb repair",
  phase: "Paving",
  location: "Lot B",
  startDate: daysAgo(-300),
  endDate: daysAgo(-303),
  startTime: "7:00 AM",
  endTime: "3:30 PM",
  requiredLabor: 3,
  requiredEquipment: "Paver",
  materialsStatus: "Ordered",
  status: "Planned",
  priority: "Normal",
  notes: "",
  ...over
});
const newCrew = (over: object = {}) => ({
  name: "Night crew",
  specialty: "Paving",
  foreman: "Ana Ruiz",
  laborMix: [{ category: "Labor", role: "Rakers", count: 3 }],
  rate: 58,
  ...over
});

/** What is changed, by whom, and how the line about it begins. `first` makes what the change needs. */
type Case = {
  name: string;
  said: RegExp;
  first?: (w: Things) => Promise<unknown>;
  change: (w: Things, had: any) => Promise<unknown>;
  by?: "member";
};

const CASES: Case[] = [
  {
    name: "the dates of a job",
    said: /^Moved /,
    change: ({ owner, store }) => {
      const [job] = store.jobs();
      return ok(owner.patch(`/api/jobs/${job.id}`).send({ startDate: later(job.startDate, 7), endDate: later(job.endDate, 7) }));
    }
  },
  {
    name: "a job moved together with its bookings",
    said: /^Moved /,
    change: ({ owner, store }) => {
      const booked = store.assignments().find((one) => one.jobId)!;
      const job = store.job(booked.jobId)!;
      const moves = [
        { op: "job", id: job.id, startDate: later(job.startDate, 210), endDate: later(job.endDate, 210) },
        ...store
          .assignments()
          .filter((one) => one.jobId === job.id)
          .map((one) => ({ op: "move", id: one.id, date: later(one.date, 210) }))
      ];
      return ok(owner.post("/api/schedule/rebook").send({ force: true, moves }));
    }
  },
  {
    name: "the status, priority and notes of a job",
    said: /^Changed /,
    change: ({ owner, store }) =>
      ok(owner.patch(`/api/jobs/${store.jobs()[0].id}`).send({ status: "At Risk", priority: "High", notes: "Wait for the sub" }))
  },
  {
    name: "a new job",
    said: /^Added the job /,
    change: ({ owner, store }) => ok(owner.post("/api/jobs").send(newJob(store.projects()[0].id)))
  },
  {
    name: "a deleted job with everything on it",
    said: /^Deleted the job /,
    first: async ({ owner, store }) => {
      const [project] = store.projects();
      const job = await ok(owner.post("/api/jobs").send(newJob(project.id)));
      for (const day of [300, 301]) {
        await ok(owner.post("/api/schedule/assign").send({ jobId: job.id, crewId: store.crews()[0].id, date: daysAgo(-day) }));
      }
      const [other] = store.jobs().filter((one) => one.id !== job.id);
      await ok(owner.post("/api/schedule/dependencies").send({ predecessorId: other.id, successorId: job.id, type: "FS", lagDays: 1 }));
      await ok(
        owner
          .post("/api/field-updates")
          .send({ projectId: project.id, jobId: job.id, userId: store.users()[0].id, message: "Forms are in", status: "In Progress" })
      );
      return job;
    },
    change: ({ owner }, job) => ok(owner.delete(`/api/jobs/${job.id}`))
  },
  {
    name: "a booking",
    said: /^Booked /,
    change: ({ owner, store }) =>
      ok(owner.post("/api/schedule/assign").send({ jobId: store.jobs()[0].id, crewId: store.crews()[0].id, date: daysAgo(-250) }))
  },
  {
    name: "a booking on another day",
    said: /^Moved /,
    change: ({ owner, store }) => ok(owner.patch(`/api/schedule/${store.assignments()[0].id}`).send({ date: daysAgo(-250) }))
  },
  {
    name: "a booking taken off",
    said: /^Took .* off /,
    change: ({ owner, store }) => ok(owner.delete(`/api/schedule/${store.assignments()[0].id}`))
  },
  {
    name: "a link between two jobs",
    said: /^Linked /,
    first: async ({ owner, store }) => ok(owner.post("/api/jobs").send(newJob(store.projects()[0].id))),
    change: ({ owner, store }, job) =>
      ok(
        owner
          .post("/api/schedule/dependencies")
          .send({ predecessorId: store.jobs().find((one) => one.id !== job.id)!.id, successorId: job.id, type: "SS", lagDays: 2 })
      )
  },
  {
    name: "a link taken out",
    said: /^Removed the link /,
    first: async ({ owner, store }) => {
      const job = await ok(owner.post("/api/jobs").send(newJob(store.projects()[0].id)));
      return ok(
        owner
          .post("/api/schedule/dependencies")
          .send({ predecessorId: store.jobs().find((one) => one.id !== job.id)!.id, successorId: job.id, type: "SS", lagDays: 2 })
      );
    },
    change: ({ owner }, link) => ok(owner.delete(`/api/schedule/dependencies/${link.id}`))
  },
  {
    name: "a project",
    said: /^Changed 5 things about |^Changed the /,
    change: ({ owner, store }) => {
      const [project] = store.projects();
      return ok(
        owner
          .patch(`/api/projects/${project.id}`)
          .send({ ...project, value: 1_350_000, location: "Round Rock", targetCompletion: later(project.targetCompletion, 9) })
      );
    }
  },
  {
    name: "a new project",
    said: /^Added the project /,
    change: ({ owner, store }) => ok(owner.post("/api/projects").send({ ...store.projects()[0], name: "Mill Road" }))
  },
  {
    name: "the finish of a phase",
    said: /^Moved the finish of /,
    change: ({ owner, store }) => {
      const [phase] = store.phases();
      return ok(owner.patch(`/api/phases/${phase.id}`).send({ endDate: later(phase.endDate, 3) }));
    }
  },
  {
    name: "a crew: its rate and who is in it",
    said: /^Changed /,
    change: ({ owner, store }) => {
      const [crew] = store.crews();
      return ok(owner.patch(`/api/crews/${crew.id}`).send({ ...newCrew(), name: crew.name, rate: 71 }));
    }
  },
  { name: "a new crew", said: /^Added the crew /, change: ({ owner }) => ok(owner.post("/api/crews").send(newCrew())) },
  {
    name: "a deleted crew",
    said: /^Deleted the crew /,
    first: ({ owner }) => ok(owner.post("/api/crews").send(newCrew())),
    change: ({ owner }, crew) => ok(owner.delete(`/api/crews/${crew.id}`))
  },
  {
    name: "a machine sent to a project",
    said: /^Changed the /,
    first: ({ owner }) => ok(owner.post("/api/equipment").send({ name: "Roller 4", type: "Roller", status: "Available" })),
    change: ({ owner, store }, machine) =>
      ok(
        owner
          .patch(`/api/equipment/${machine.id}`)
          .send({ name: "Roller 4", type: "Roller", status: "In Use", assignedTo: store.projects()[0].id })
      )
  },
  {
    name: "a deleted machine",
    said: /^Deleted the machine /,
    change: ({ owner, store }) => ok(owner.delete(`/api/equipment/${store.equipment()[0].id}`))
  },
  {
    name: "a material that came",
    said: /^Changed the /,
    change: ({ owner, store }) => {
      const { projectId, name } = store.materials()[0];
      return ok(
        owner
          .patch(`/api/materials/${store.materials()[0].id}`)
          .send({ projectId, name, status: "Ready", deliveryDate: daysAgo(1), quantity: "41 tons" })
      );
    }
  },
  {
    name: "a deleted material",
    said: /^Deleted the material /,
    change: ({ owner, store }) => ok(owner.delete(`/api/materials/${store.materials()[0].id}`))
  },
  {
    name: "the words of a field report",
    said: /^Changed a field report/,
    change: ({ owner, store }) => {
      const [report] = store.fieldUpdates();
      return ok(
        owner.patch(`/api/field-updates/${report.id}`).send({
          projectId: report.projectId,
          jobId: report.jobId ?? undefined,
          userId: report.userId,
          message: "Base is down, all of it",
          status: report.status
        })
      );
    }
  },
  {
    name: "the working days, the first time",
    said: /^Changed the working days from Mon–Sat to Mon–Fri$|^Changed the working days/,
    change: async ({ owner }) => {
      const { holidays } = await ok(owner.get("/api/schedule/work-calendar"));
      return ok(owner.put("/api/schedule/work-calendar").send({ workingDays: [1, 2, 3, 4], holidays }));
    }
  },
  {
    name: "a day off",
    said: /^Added a day off: Good Friday /,
    first: async ({ owner }) => {
      const { holidays } = await ok(owner.get("/api/schedule/work-calendar"));
      await ok(owner.put("/api/schedule/work-calendar").send({ workingDays: [1, 2, 3, 4], holidays }));
      return holidays;
    },
    change: ({ owner }, holidays) =>
      ok(
        owner
          .put("/api/schedule/work-calendar")
          .send({ workingDays: [1, 2, 3, 4], holidays: [...holidays, { date: "2027-03-26", name: "Good Friday" }] })
      )
  },
  {
    name: "the name of the workspace",
    said: /^Renamed the workspace /,
    change: ({ owner }) => ok(owner.patch("/api/org").send({ name: "Asphalt & Sons" }))
  },
  { name: "an invite", said: /^Invited /, change: ({ invite }) => invite("new@asphaltco.com", "member") },
  {
    name: "what somebody may do",
    said: /^Made Carlos Vega an Admin$/,
    change: ({ owner, store, member }) =>
      ok(
        owner
          .patch(`/api/team/users/${store.users().find((user) => user.accountId === member.accountId)!.id}`)
          .send({ permission: "admin" })
      )
  },
  {
    name: "time that was put in",
    said: /^Put in their time /,
    by: "member",
    change: ({ member }) =>
      ok(
        member
          .post("/api/time-entries")
          .send({ date: daysAgo(2), clockIn: "07:00", clockOut: "15:30", breakMinutes: 30, projectId: null, notes: "" })
      )
  },
  {
    name: "time that was approved",
    said: /^Approved Carlos Vega's time /,
    first: ({ member }) =>
      ok(
        member
          .post("/api/time-entries")
          .send({ date: daysAgo(2), clockIn: "07:00", clockOut: "15:30", breakMinutes: 30, projectId: null, notes: "" })
      ),
    change: ({ owner }, entry) => ok(owner.post("/api/time-entries/approve").send({ ids: [entry.id] }))
  }
];

describe("Undo puts back exactly what was there, and Undo of the Undo does it again:", () => {
  it.each(CASES)("$name", async ({ said, first, change, by }) => {
    const w = await withPeople();
    const had = await first?.(w);
    const everything = () => ({ own: everythingIn(w.store), main: everythingIn(w.main) });
    const before = everything();
    await change(w, had);
    const after = everything();
    expect(after).not.toEqual(before);

    const who: Agent = by === "member" ? w.member : w.owner;
    const line = await w.last();
    expect(line.title).toMatch(said);
    if (by !== "member") expect(line.undo).toEqual({ state: "can" });
    const undone = await w.undo(line.id, who);
    expect(undone.status, JSON.stringify(undone.body)).toBe(200);
    expect(everything()).toEqual(before);

    const [undo, original] = (await w.history()).lines;
    expect(undo.title).toBe(`Undid "${line.title}"`);
    expect(original).toMatchObject({ id: line.id, undo: { state: "done" } });
    // a second click on the same line does nothing
    expect((await w.undo(line.id, who)).status).toBe(409);
    expect(everything()).toEqual(before);

    const again = await w.undo(undo.id, who);
    // a withdrawn invite can't come back, its link is dead; neither can a deleted project
    if (/^(Invited|Added the project) /.test(line.title)) return void expect(again.status).toBe(409);
    expect(again.status, JSON.stringify(again.body)).toBe(200);
    expect(everything()).toEqual(after);
    const lines = (await w.history()).lines;
    expect(lines[0].title).toBe(`Did "${line.title}" again`);
    // and now the change itself counts again
    expect(lines.find((one) => one.id === line.id)!.undo.state).not.toBe("done");
  });
});

describe("Undo says no, and why,", () => {
  const why = async (w: Things, id: number, who: Agent = w.owner) => {
    const before = everythingIn(w.store);
    const answer = await w.undo(id, who);
    expect(answer.status).toBeGreaterThanOrEqual(400);
    expect(everythingIn(w.store)).toEqual(before);
    return answer.body.error as string;
  };

  it("when the same thing was changed again later, and yes when something else was", async () => {
    const w = await withPeople();
    const [job] = w.store.jobs();
    await ok(w.owner.patch(`/api/jobs/${job.id}`).send({ notes: "First" }));
    const first = await w.last();
    await ok(w.admin.patch(`/api/jobs/${job.id}`).send({ notes: "Second" }));
    const second = await w.last();
    expect(await why(w, first.id)).toMatch(/was changed again later, by Ana Ruiz on .*Undoing this would lose that\.$/);
    // another field of the same job is no reason
    await ok(w.owner.patch(`/api/jobs/${job.id}`).send({ priority: "High" }));
    expect((await w.undo(second.id)).status).toBe(200);
    expect(w.store.job(job.id)).toMatchObject({ notes: "First", priority: "High" });
    // with the later one undone, the first can be undone as well
    expect((await w.undo(first.id)).status).toBe(200);
    expect(w.store.job(job.id)!.notes).toBe(job.notes);
  });

  it("when it was changed without a line about it", async () => {
    const w = await withPeople();
    const [job] = w.store.jobs();
    await ok(w.owner.patch(`/api/jobs/${job.id}`).send({ notes: "First" }));
    const line = await w.last();
    w.store.run("DELETE FROM history WHERE id > ?", [line.id]);
    w.store.transaction(() => w.store.run("UPDATE jobs SET notes = 'By hand' WHERE id = ?", [job.id]));
    w.store.run("DELETE FROM history WHERE id > ?", [line.id]);
    expect(await why(w, line.id)).toMatch(/is different by now/);
  });

  it("when something has been built on what would go", async () => {
    const w = await withPeople();
    const job = await ok(w.owner.post("/api/jobs").send(newJob(w.store.projects()[0].id)));
    const line = await w.last();
    await ok(w.owner.post("/api/schedule/assign").send({ jobId: job.id, crewId: w.store.crews()[0].id, date: daysAgo(-300) }));
    expect(await why(w, line.id)).toBe("Curb repair has a booking by now. Undoing this would lose that.");
  });

  it("when the crew is somewhere else that day by now", async () => {
    const w = await withPeople();
    const [booked] = w.store.assignments();
    const other = w.store.jobs().find((job) => job.id !== booked.jobId)!;
    await ok(w.owner.delete(`/api/schedule/${booked.id}`));
    const line = await w.last();
    for (const left of w.store
      .assignments()
      .filter((one) => one.crewId === booked.crewId && one.date.slice(0, 10) === booked.date.slice(0, 10)))
      await ok(w.owner.delete(`/api/schedule/${left.id}`));
    await ok(w.owner.post("/api/schedule/assign").send({ jobId: other.id, crewId: booked.crewId, date: booked.date.slice(0, 10) }));
    expect(await why(w, line.id)).toContain(`is on ${other.name} on `);
  });

  it("when a link would make jobs wait for each other", async () => {
    const w = await withPeople();
    const [a, b] = [
      await ok(w.owner.post("/api/jobs").send(newJob(w.store.projects()[0].id, { name: "Base" }))),
      await ok(w.owner.post("/api/jobs").send(newJob(w.store.projects()[0].id, { name: "Top" })))
    ];
    const link = await ok(
      w.owner.post("/api/schedule/dependencies").send({ predecessorId: a.id, successorId: b.id, type: "FS", lagDays: 0 })
    );
    await ok(w.owner.delete(`/api/schedule/dependencies/${link.id}`));
    const line = await w.last();
    await ok(w.owner.post("/api/schedule/dependencies").send({ predecessorId: b.id, successorId: a.id, type: "FS", lagDays: 0 }));
    expect(await why(w, line.id)).toMatch(/wait for each other/);
  });

  it("when the old text had something in it that the history doesn't keep", async () => {
    const w = await withPeople();
    const [job] = w.store.jobs();
    await ok(w.owner.patch(`/api/jobs/${job.id}`).send({ notes: "Gate code 4471" }));
    await ok(w.owner.patch(`/api/jobs/${job.id}`).send({ notes: "No gate any more" }));
    const line = await w.last();
    expect(line.undo).toMatchObject({ state: "cannot", why: expect.stringContaining("The history doesn't keep those") });
    expect(await why(w, line.id)).toContain("The old notes had a link, a code or a very long text");
    expect(w.store.job(job.id)!.notes).toBe("No gate any more");
  });

  it("for a deleted project, somebody who left, an answer that was given and a report", async () => {
    const w = await withPeople();
    const project = await ok(w.owner.post("/api/projects").send({ ...w.store.projects()[0], name: "Mill Road" }));
    await ok(w.owner.delete(`/api/projects/${project.id}`));
    expect((await w.last()).undo).toMatchObject({ why: expect.stringMatching(/^A deleted project can't be put back/) });
    await ok(w.owner.delete(`/api/team/users/${w.store.users().find((user) => user.accountId === w.member.accountId)!.id}`));
    expect(await w.last()).toMatchObject({
      title: "Removed Carlos Vega from the workspace",
      undo: { why: "Their sign-in is gone. Invite them again instead." }
    });
    await ok(
      w.owner
        .post("/api/field-updates")
        .send({ projectId: w.store.projects()[0].id, userId: w.store.users()[0].id, message: "All done", status: "In Progress" })
    );
    expect((await w.last()).undo).toMatchObject({ why: expect.stringMatching(/stays\.$/) });
  });
});

describe("Undo asks for the same rights as the change", () => {
  it("a Member can't undo what a Member can't do", async () => {
    const w = await withPeople();
    const [job] = w.store.jobs();
    await ok(w.owner.patch(`/api/jobs/${job.id}`).send({ notes: "First" }));
    const line = await w.last();
    const answer = await w.undo(line.id, w.member);
    expect(answer.status).toBe(403);
    expect(answer.body.error).toBe("Only the Workspace Owner or an Admin can undo this.");
    expect(w.store.job(job.id)!.notes).toBe("First");
    expect((await request(w.app).post(`/api/history/${line.id}/undo`).send({})).status).toBe(401);
    // an Admin can: they may change a job
    expect((await w.undo(line.id, w.admin)).status).toBe(200);
    expect((await w.last()).by?.name).toBe("Ana Ruiz");
  });

  it("nobody undoes somebody else's time, and an approved entry stays", async () => {
    const w = await withPeople();
    const shift = { date: daysAgo(2), clockIn: "07:00", clockOut: "15:30", breakMinutes: 30, projectId: null, notes: "" };
    const entry = await ok(w.member.post("/api/time-entries").send(shift));
    const line = await w.last();
    expect((await w.undo(line.id)).status).toBe(403);
    await ok(w.owner.post("/api/time-entries/approve").send({ ids: [entry.id] }));
    expect((await w.undo(line.id, w.member)).status).toBe(409);
    expect((await w.undo((await w.last()).id, w.member)).status).toBe(403);
    expect(w.store.all("SELECT id FROM time_entries")).toHaveLength(1);
  });

  it("an Admin can't change back what only the Owner may, nor their own access", async () => {
    const w = await withPeople();
    const adminUser = w.store.users().find((user) => user.accountId === w.admin.accountId)!;
    await ok(w.owner.patch(`/api/team/users/${adminUser.id}`).send({ permission: "member" }));
    const line = await w.last();
    // the one who lost it asks for it back
    expect((await w.undo(line.id, w.admin)).status).toBe(403);
    expect((await w.undo(line.id)).status).toBe(200);
    expect(w.main.accountsForOrg(w.orgId).find((one) => one.id === w.admin.accountId)!.role).toBe("admin");
  });
});
