import { describe, expect, it } from "vitest";
import { defaultWorkCalendar, type Job, type JobDependency, type ScheduleAssignment } from "@buildflow/shared";
import { linkedMove, withLinked } from "./ripple";

// September 2026: the 7th is a Monday, the crews' week is Monday to Saturday
const day = (n: number) => `2026-09-${String(n).padStart(2, "0")}`;
const job = (id: string, start: number, end: number, extra: Partial<Job> = {}): Job =>
  ({ id, name: id, startDate: day(start), endDate: day(end), projectId: "p-1", status: "Planned", version: 3, ...extra }) as Job;
const link = (predecessorId: string, successorId: string, type = "FS", lagDays = 0): JobDependency =>
  ({ id: `${predecessorId}-${successorId}`, predecessorId, successorId, type, lagDays }) as JobDependency;
const booking = (id: string, jobId: string, date: string): ScheduleAssignment =>
  ({ id, jobId, crewId: "c-1", date, status: "Planned", conflicts: [], version: 5 }) as unknown as ScheduleAssignment;
const calendar = { ...defaultWorkCalendar(), holidays: [] };
const move = (jobs: Job[], dependencies: JobDependency[], to: [number, number], assignments: ScheduleAssignment[] = []) =>
  linkedMove(jobs[0], { startDate: day(to[0]), endDate: day(to[1]) }, { jobs, dependencies, assignments, calendar });
const said = (linked: ReturnType<typeof move>) =>
  linked?.jobs.map((one) => `${one.job.id} ${one.startDate.slice(8)}-${one.endDate.slice(8)} +${one.days} step ${one.step}`) ?? null;

describe("jobs that wait for the one that moved", () => {
  const slab = job("slab", 7, 8);

  it("go along as far as their links need, link by link", () => {
    const jobs = [slab, job("walls", 9, 10), job("roof", 11, 11), job("paint", 9, 9)];
    expect(said(move(jobs, [link("slab", "walls"), link("walls", "roof")], [9, 10]))).toEqual([
      "walls 11-12 +2 step 1",
      "roof 14-14 +3 step 2" // the 13th is a Sunday, so two working days are three on the calendar
    ]);
  });

  it("stay put while they have room to spare, and take up only what is missing", () => {
    const jobs = [slab, job("walls", 11, 12)];
    expect(move(jobs, [link("slab", "walls")], [9, 10])).toBeNull();
    expect(said(move(jobs, [link("slab", "walls")], [10, 11]))).toEqual(["walls 12-14 +1 step 1"]);
  });

  it("follow a finish that was pulled later, and a start only where the link is one of starts", () => {
    const jobs = [slab, job("walls", 9, 10), job("survey", 8, 8)];
    const links = [link("slab", "walls"), link("slab", "survey", "SS", 1)];
    expect(said(move(jobs, links, [7, 10]))).toEqual(["walls 11-12 +2 step 1"]);
    expect(said(move(jobs, links, [8, 8]))).toEqual(["survey 09-09 +1 step 1"]);
  });

  it("are never pulled earlier", () => {
    expect(move([job("slab", 9, 10), job("walls", 11, 12)], [link("slab", "walls")], [7, 8])).toBeNull();
  });

  it("stay where they are when they are finished or must start on their day, and so does what waits only for those", () => {
    const done = job("walls", 9, 10, { status: "Complete" });
    const pinned = job("walls", 9, 10, { constraintType: "MSO", constraintDate: day(9) });
    for (const walls of [done, pinned])
      expect(move([slab, walls, job("roof", 11, 11)], [link("slab", "walls"), link("walls", "roof")], [9, 10])).toBeNull();
  });

  it("go by where the moved job was put, not by its own links or its pin", () => {
    const pinned = job("slab", 7, 8, { constraintType: "MSO", constraintDate: day(7) });
    const jobs = [pinned, job("walls", 9, 10), job("dig", 7, 12)];
    expect(said(move(jobs, [link("dig", "slab"), link("slab", "walls")], [8, 9]))).toEqual(["walls 10-11 +1 step 1"]);
  });

  it("keep an overlap the plan already had, and move by as much as the job before them", () => {
    expect(said(move([slab, job("walls", 8, 9)], [link("slab", "walls")], [8, 9]))).toEqual(["walls 09-10 +1 step 1"]);
  });

  it("come out no shorter where a day off was planned in", () => {
    // Saturday and Sunday, on to Monday and Tuesday
    expect(said(move([job("slab", 10, 11), job("walls", 12, 13)], [link("slab", "walls")], [11, 12]))).toEqual(["walls 14-15 +2 step 1"]);
    // Sunday to Tuesday, on to Tuesday to Thursday
    expect(said(move([job("slab", 11, 12), job("walls", 13, 15)], [link("slab", "walls")], [12, 14]))).toEqual(["walls 15-17 +2 step 1"]);
  });

  it("say nothing when the links go in a circle", () => {
    const jobs = [slab, job("walls", 9, 10), job("roof", 11, 11)];
    expect(move(jobs, [link("slab", "walls"), link("walls", "roof"), link("roof", "walls")], [9, 10])).toBeNull();
  });

  it("take their crews along, each step against the row it was read from, with a way back that has none", () => {
    const jobs = [slab, job("walls", 11, 12), job("other", 9, 9)];
    const assignments = [
      booking("b-slab", "slab", day(7)),
      booking("b-1", "walls", `${day(11)}T00:00:00.000Z`),
      booking("b-2", "walls", day(12)),
      booking("b-sunday", "walls", day(13)),
      booking("b-early", "walls", day(4)),
      booking("b-other", "other", day(9))
    ];
    const linked = move(jobs, [link("slab", "walls")], [10, 11], assignments)!;
    expect(linked.moves).toEqual([
      { op: "job", id: "walls", startDate: day(12), endDate: day(14), version: 3 },
      { op: "move", id: "b-1", date: day(12), version: 5 },
      { op: "move", id: "b-2", date: day(14), version: 5 },
      { op: "move", id: "b-sunday", date: day(14), version: 5 }, // a day off keeps its distance to the job
      { op: "move", id: "b-early", date: day(5), version: 5 }
    ]);
    const whole = withLinked(slab, assignments, { startDate: day(10), endDate: day(11) }, linked);
    expect(whole.moves.slice(0, 2)).toEqual([
      { op: "job", id: "slab", startDate: day(10), endDate: day(11), version: 3 },
      { op: "move", id: "b-slab", date: day(10), version: 5 }
    ]);
    expect(whole.moves.slice(2)).toEqual(linked.moves);
    expect(whole.inverse).toEqual([
      { op: "job", id: "slab", startDate: day(7), endDate: day(8) },
      { op: "move", id: "b-slab", date: day(7) },
      { op: "job", id: "walls", startDate: day(11), endDate: day(12) },
      { op: "move", id: "b-1", date: day(11) },
      { op: "move", id: "b-2", date: day(12) },
      { op: "move", id: "b-sunday", date: day(13) },
      { op: "move", id: "b-early", date: day(4) }
    ]);
  });

  it("leave a longer job's own bookings where they are", () => {
    const jobs = [slab, job("walls", 9, 10)];
    const assignments = [booking("b-slab", "slab", day(7))];
    const linked = move(jobs, [link("slab", "walls")], [7, 9], assignments)!;
    expect(withLinked(slab, assignments, { endDate: day(9) }, linked).moves).toEqual([
      { op: "job", id: "slab", startDate: day(7), endDate: day(9), version: 3 },
      { op: "job", id: "walls", startDate: day(10), endDate: day(11), version: 3 }
    ]);
  });
});
