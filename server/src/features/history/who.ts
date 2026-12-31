/**
 * Who is doing what is being written down: one for each request, wherever in the program the write happens.
 *
 * app.ts puts this right behind the place where a request finds its login, so that no route has to say who it is.
 */
import { randomBytes } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import type express from "express";

export type Who = {
  /** One for everything that belongs together: what one request changes is one line, however many times it saves. */
  act: string;
  /** The login, "" when there is none. */
  id: string;
  name: string;
  /** BuildFlow by itself: a page was only read, or nobody asked at all. */
  itself: boolean;
  fromMac: boolean;
  /** The workspace they are in. */
  org: string;
  /** This is an Undo: of which line, and how that line is called. */
  undo?: { of: number; said: string; again: boolean };
};

const acting = new AsyncLocalStorage<Who>();

export const newAct = () => randomBytes(8).toString("base64url");

export const NOBODY_KNOWN = "Someone with a link";

/** The payment company calls this one; nobody clicked anything. */
const CALLED_BY_MACHINES = new Set(["/api/billing/webhook"]);

export const whoIsActing: express.RequestHandler = (req, _res, next) => {
  const onlyReads = req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS";
  const itself = onlyReads || CALLED_BY_MACHINES.has(req.path);
  acting.run(
    {
      act: newAct(),
      id: req.account?.id ?? "",
      name: req.account?.name ?? NOBODY_KNOWN,
      itself,
      fromMac: Boolean(req.device),
      org: req.org?.id ?? ""
    },
    () => next()
  );
};

/** Outside a request it is BuildFlow itself. */
export const whoActs = (): Who => acting.getStore() ?? { act: newAct(), id: "", name: "", itself: true, fromMac: false, org: "" };

/**
 * For a page that is opened with a link instead of a login (a customer saying yes, a crew answering a text): say who it is, before
 * anything is saved. `id` is something that stays the same for that person, so that the filter can find all of it.
 */
export function thisIs(person: { id?: string; name: string }): void {
  const who = acting.getStore();
  if (!who) return;
  who.id = person.id ?? who.id;
  who.name = person.name;
  who.itself = false;
}

/** From here on what is saved is the Undo of that line. */
export function thisIsAnUndo(undo: NonNullable<Who["undo"]>): void {
  const who = acting.getStore();
  if (who) who.undo = undo;
}
