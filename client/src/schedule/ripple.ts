/**
 * The jobs that wait for the one that was just moved on the Gantt go along with it (docs/plans/animations/PLAN.md, 3).
 *
 * The rule is the one a field report's late finish already follows (server/src/variance.ts): the plan's links say what has to
 * wait, a job with room to spare takes up the delay, and nothing is ever pulled earlier. The moved job itself is where it was put,
 * finished work stays, and so does a job that must start on its own day. Everything goes in one re-book with the moved job, so one
 * question about a double-booked crew and one Undo cover all of it. Pure functions.
 */
import type { Job, JobDependency, RebookMove, ScheduleAssignment, WorkCalendarSetting } from "@buildflow/shared";
import { buildScheduleCpm } from "./cpm";
import { daysBetween, jobMove, type JobMove } from "./rebook";
import { shiftScheduleDate } from "./scheduleUtils";

/** One request carries at most this many steps (rebookSchema in server/src/app.ts). */
export const REBOOK_LIMIT = 200;

export type Along = {
  job: Job;
  startDate: string;
  endDate: string;
  /** How many days later it starts, as the calendar shows them. */
  days: number;
  /** How many links away from the moved job it is. */
  step: number;
};
export type Linked = { jobs: Along[]; moves: RebookMove[]; inverse: RebookMove[] };

type Plan = { jobs: Job[]; dependencies: JobDependency[]; assignments: ScheduleAssignment[]; calendar: WorkCalendarSetting };

/** What has to go along when `job` is put on other dates, or null when nothing does. */
export function linkedMove(job: Job, to: { startDate: string; endDate: string }, plan: Plan): Linked | null {
  const byId = new Map(plan.jobs.filter((one) => one.startDate && one.endDate).map((one) => [one.id, one]));
  // everything behind it, link by link; only those links count, so an older overlap elsewhere in the plan is left as it is
  const step = new Map([[job.id, 0]]);
  const links: JobDependency[] = [];
  for (let reached = new Set([job.id]), n = 1; reached.size; n += 1) {
    const next = new Set<string>();
    for (const link of plan.dependencies) {
      const waits = byId.get(link.successorId);
      if (!reached.has(link.predecessorId) || !waits || waits.id === job.id || waits.status === "Complete") continue;
      links.push(link);
      if (step.has(waits.id)) continue;
      step.set(waits.id, n);
      next.add(waits.id);
    }
    reached = next;
  }
  if (links.length === 0) return null;

  const behind = [...step.keys()].filter((id) => id !== job.id).map((id) => byId.get(id)!);
  const network = (at: { startDate: string; endDate: string }) =>
    buildScheduleCpm(
      [{ ...job, startDate: at.startDate, endDate: at.endDate, constraintType: undefined, constraintDate: undefined }, ...behind],
      links,
      plan.calendar
    );
  const before = network(job);
  const after = network(to);
  if (!before || !after || before.result.cycle || after.result.cycle) return null; // links in a circle say nothing about who waits

  const { calendar, epoch } = before;
  const jobs: Along[] = [];
  const moves: RebookMove[] = [];
  const inverse: RebookMove[] = [];
  behind.sort((a, b) => step.get(a.id)! - step.get(b.id)! || a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name));
  for (const one of behind) {
    // the two networks may count from different days, so they are compared by date
    const now = after.calendar.fromIndex(after.result.tasks[one.id].earlyStart);
    const shift = calendar.toIndex(now) - before.result.tasks[one.id].earlyStart;
    if (shift <= 0) continue;
    const later = (iso: string, extra = 0) => calendar.fromIndex(calendar.toIndex(iso) + shift + extra);
    const startDate = later(one.startDate);
    // planned to start on a day off: that day counts, so the job does not come out shorter
    const endDate = later(one.endDate, one.startDate < one.endDate && !calendar.isWorkingDay(one.startDate) ? 1 : 0);
    const days = daysBetween(one.startDate, startDate);
    jobs.push({ job: one, startDate, endDate, days, step: step.get(one.id)! });
    moves.push({ op: "job", id: one.id, startDate, endDate, version: one.version });
    inverse.push({ op: "job", id: one.id, startDate: one.startDate, endDate: one.endDate });
    for (const booking of plan.assignments) {
      if (booking.jobId !== one.id) continue;
      const date = booking.date.slice(0, 10);
      // a crew booked on a day off, or before the plan's first day, keeps its distance to the job instead
      const counted = date >= epoch && calendar.isWorkingDay(date);
      moves.push({ op: "move", id: booking.id, date: counted ? later(date) : shiftScheduleDate(date, days), version: booking.version });
      inverse.push({ op: "move", id: booking.id, date });
    }
  }
  return jobs.length ? { jobs, moves, inverse } : null;
}

/** The moved job's own steps, its bookings along with it when it kept its length, and everything behind it: one request, one way back. */
export function withLinked(job: Job, assignments: ScheduleAssignment[], changes: Partial<Job>, linked: Linked): JobMove {
  const own = jobMove(job, assignments, changes) ?? {
    delta: 0,
    moves: [
      {
        op: "job",
        id: job.id,
        startDate: changes.startDate ?? job.startDate,
        endDate: changes.endDate ?? job.endDate,
        version: job.version
      }
    ] satisfies RebookMove[],
    inverse: [{ op: "job", id: job.id, startDate: job.startDate, endDate: job.endDate }] satisfies RebookMove[]
  };
  return { delta: own.delta, moves: [...own.moves, ...linked.moves], inverse: [...own.inverse, ...linked.inverse] };
}
