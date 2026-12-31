/**
 * What one person has seen of the updates, on this device: the id of the newest update when they last opened the Updates page (the
 * dot on the megaphone, the page's New marks) and when they last closed the card on Home. Reading the page counts for the card too;
 * closing the card leaves the dot, because the page has not been read.
 */
import { useSyncExternalStore } from "react";
import { UPDATES, unseenCount } from "./updates";

export type Kept = "page" | "card";
const KEY: Record<Kept, string> = { page: "bf:updates:page:", card: "bf:updates:card:" };
const CHANGED = "bf:updates-seen";
/** Without storage (a private window) it is remembered until the page is closed. */
const here = new Map<string, string>();

export function readSeen(kept: Kept, userId: string): string | null {
  const key = KEY[kept] + userId;
  try {
    return window.localStorage.getItem(key) ?? here.get(key) ?? null;
  } catch {
    return here.get(key) ?? null;
  }
}

export function markSeen(kept: Kept, userId: string, id: string | undefined = UPDATES[0]?.id) {
  if (!id || readSeen(kept, userId) === id) return;
  const key = KEY[kept] + userId;
  try {
    window.localStorage.setItem(key, id);
  } catch {
    here.set(key, id);
  }
  window.dispatchEvent(new Event(CHANGED));
}

function watch(tell: () => void) {
  window.addEventListener("storage", tell);
  window.addEventListener(CHANGED, tell);
  return () => {
    window.removeEventListener("storage", tell);
    window.removeEventListener(CHANGED, tell);
  };
}

/** What is kept, as it changes: in this tab at once, in the others when the browser tells them. */
export const useSeen = (kept: Kept, userId: string) => useSyncExternalStore(watch, () => readSeen(kept, userId));

/** How many updates this person hasn't seen. */
export const useUnseenUpdates = (userId: string) => unseenCount(useSeen("page", userId));
