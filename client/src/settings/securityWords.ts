import type { SignedInDevice } from "@buildflow/shared";
import { deviceName } from "@buildflow/shared";
import { formatDate } from "../formatDate";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** "Sunday, January 3 at 4:30 PM" */
export const dayAndTime = (iso: string) =>
  new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
    new Date(iso)
  );

/** "today", "3 days ago", "4 months ago", then the date. */
export function sinceWords(iso: string, now = Date.now()): string {
  const days = Math.floor((now - new Date(iso).getTime()) / DAY);
  if (days < 1) return "today";
  if (days < 60) return days === 1 ? "yesterday" : `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `on ${formatDate(iso)}`;
}

/** The server writes the last use down once an hour, so "now" would be a guess for any device but this one. */
export function lastUsedWords(device: SignedInDevice, now = Date.now()): string {
  if (device.thisOne) return "This device, in use now";
  if (!device.lastUsedAt) return `Signed in ${sinceWords(device.signedInAt, now)}`;
  const hours = Math.floor((now - new Date(device.lastUsedAt).getTime()) / HOUR);
  if (hours < 2) return "Used in the last 2 hours";
  if (hours < 24) return `Last used ${hours} hours ago`;
  return `Last used ${sinceWords(device.lastUsedAt, now)}`;
}

/** A sign-in from before the list existed has no name until it is used again. */
export const deviceWords = (device: SignedInDevice) =>
  device.browser || device.system ? deviceName(device) : "A device from before this list";
