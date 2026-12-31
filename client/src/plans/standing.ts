/**
 * Where a workspace stands with its plan, in words. The server decides (server/src/features/plans); nothing here works out a price, a
 * limit or a date of its own, and nothing here is what stops a change.
 */
import {
  ADD_ONS,
  PLANS,
  dollars,
  isPaidPlan,
  onboardingProductOptions,
  priceTotal,
  type BootstrapPayload,
  type OnboardingProductId,
  type PaidPlanId,
  type PaymentReturn,
  type PlanId,
  type PlanPeriod,
  type PlanStanding
} from "@buildflow/shared";

/** Everything open and nothing for sale: what counts until the server has said something else. */
const OPEN: PlanStanding = {
  state: "open",
  locked: false,
  plan: null,
  wish: null,
  freeUntil: null,
  daysLeft: 0,
  people: { used: 0, invited: 0, limit: null, room: null, full: false, why: null },
  addOns: onboardingProductOptions.map((option) => option.id),
  bought: null,
  boughtAddOns: {},
  ended: null,
  sells: { pro: false, business: false, "time-cards": false },
  test: false
};

type Workspace = Pick<BootstrapPayload, "standing">;
type WithPeople = Pick<BootstrapPayload, "standing" | "activeUser" | "users">;

export const standingOf = (data: Workspace | null | undefined): PlanStanding => data?.standing ?? OPEN;
export const isAddOnOpen = (data: Workspace | null | undefined, id: OnboardingProductId) => standingOf(data).addOns.includes(id);

/** Only the Owner picks, pays and ends. */
export const isOwner = (data: WithPeople) => data.activeUser?.permission === "owner";
const ownersName = (data: WithPeople) => data.users.find((user) => user.permission === "owner")?.name;
export const ownerOf = (data: WithPeople) => ownersName(data) ?? "the Owner";
/** For the middle of a sentence: "Ana Ruiz, the Owner," or only "the Owner" where nobody has that role, as in the demo. */
export const theOwner = (data: WithPeople) => {
  const name = ownersName(data);
  return name ? `${name}, the Owner,` : "the Owner";
};

export const nameOf = (id: PlanId | OnboardingProductId) =>
  id in ADD_ONS ? ADD_ONS[id as OnboardingProductId].name : PLANS[id as PlanId].name;
export const peopleWords = (count: number) => `${count} ${count === 1 ? "person" : "people"}`;
const daysWords = (count: number) => `${count} free ${count === 1 ? "day" : "days"} left`;

/** "January 14", and with the year when it isn't this one. */
export function day(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const thisYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", ...(thisYear ? {} : { year: "numeric" }) });
}

/** "$120 a month for 6 people" */
export function costWords(id: PaidPlanId | OnboardingProductId, period: PlanPeriod, people: number): string {
  return `${dollars(priceTotal(id, period, people) ?? 0)} ${period === "yearly" ? "a year" : "a month"} for ${peopleWords(people)}`;
}

export type Where = { title: string; text: string; tone: "plain" | "good" | "careful" };

/** The top of Settings › Billing. Who can't pick a plan or touch the card isn't told to. */
export function whereItStands(standing: PlanStanding, owner = true): Where {
  const { state, bought, ended } = standing;
  const after = ended
    ? ended.because === "unpaid"
      ? ` ${nameOf(ended.plan)} ended on ${day(ended.at)}, because the payment didn't go through.`
      : ` ${nameOf(ended.plan)} ended on ${day(ended.at)}.`
    : "";
  switch (state) {
    case "open":
      return { title: "Everything is open", text: "Paying isn't switched on yet. Nothing is charged, and nothing ends.", tone: "plain" };
    case "trial":
      return {
        title: daysWords(standing.daysLeft),
        text:
          standing.wish === "free" || ended
            ? `Everything is open until ${day(standing.freeUntil)}. After that this workspace goes on with Free.${after}`
            : `Everything is open until ${day(standing.freeUntil)}. After that ${owner ? "you pick" : "the Owner picks"} a plan to go on changing things. What you made stays either way.`,
        tone: "plain"
      };
    case "choose":
      return {
        title: "The free days are over",
        text: `Nothing is lost. You can still read and download everything${owner ? "; pick a plan to change it again" : ""}.`,
        tone: "careful"
      };
    case "free":
      return { title: "Free", text: `${PLANS.free.points.join(". ")}.${after}`, tone: "plain" };
    case "arranged":
      return { title: PLANS.enterprise.name, text: "The price and the number of people were agreed with you.", tone: "good" };
    case "past_due":
      return {
        title: `${nameOf(standing.plan ?? "pro")}: the last payment didn't go through`,
        text: `Nothing stops yet. It is tried again over the next days.${owner ? " Please check the card, or use another one." : ""}`,
        tone: "careful"
      };
    case "paid": {
      const title = nameOf(standing.plan ?? "pro");
      if (bought?.endsAt) {
        return {
          title,
          text: `It ends on ${day(bought.endsAt)}. Until then nothing changes. After that this workspace goes on with Free.`,
          tone: "careful"
        };
      }
      const cost =
        isPaidPlan(standing.plan) && bought?.period && bought.people ? `${costWords(standing.plan, bought.period, bought.people)}.` : "";
      const next =
        standing.daysLeft > 0
          ? ` Nothing is charged before ${day(standing.freeUntil)}.`
          : bought?.renewsAt
            ? ` The next payment is on ${day(bought.renewsAt)}.`
            : "";
      return { title, text: `${cost}${next}`.trim(), tone: "good" };
    }
  }
}

/** The plan in the few words Home and the Upgrade menu have room for. Nothing when there is nothing true to say. */
export function planFacts(standing: PlanStanding): string[] {
  if (standing.state === "trial") return [daysWords(standing.daysLeft)];
  if (!standing.plan) return [];
  const { people, period } = standing.bought ?? {};
  return [`${nameOf(standing.plan)} plan`, people ? peopleWords(people) : "", period === "yearly" ? "paid by the year" : ""].filter(
    Boolean
  );
}

export type Notice = { title: string; text: string; action: string | null; about: "plan" | "add-on" | "payment" };

/** What a page has to say before anybody types, or null. `addOn`: the add-on the page belongs to. */
export function noticeFor(data: WithPeople, addOn?: OnboardingProductId | null): Notice | null {
  const standing = standingOf(data);
  const owner = isOwner(data);
  if (standing.locked) {
    return {
      about: "plan",
      title: "The free days are over.",
      text: owner
        ? "You can read everything. Pick a plan to change it again."
        : `You can read everything. It can be changed again once ${ownerOf(data)} has picked a plan.`,
      action: owner ? "Pick a plan" : null
    };
  }
  if (addOn && !standing.addOns.includes(addOn)) {
    const name = nameOf(addOn);
    return {
      about: "add-on",
      title: `${name} isn't part of ${standing.plan ? nameOf(standing.plan) : "your plan"}.`,
      text: owner
        ? "What was logged stays here to read. Add it to log and approve hours."
        : `What was logged stays here to read. Ask ${ownerOf(data)} to add it.`,
      action: owner ? `Add ${name}` : null
    };
  }
  if (standing.state === "past_due" && owner) {
    return {
      about: "payment",
      title: "The last payment didn't go through.",
      text: "Nothing stops yet. Please check the card.",
      action: "Check the card"
    };
  }
  return null;
}

export type News = { tone: "good" | "wait" | "plain"; title: string; text: string };

/** What to say to somebody who comes back from the payment page. */
export function newsFrom({ outcome, about, standing }: PaymentReturn): News | null {
  const name = about ? nameOf(about) : "Your plan";
  const has = about && about in ADD_ONS ? standing.boughtAddOns[about as OnboardingProductId] : standing.bought;
  switch (outcome) {
    case "bought":
      return standing.daysLeft > 0
        ? {
            tone: "good",
            title: `${name} is picked`,
            text: `Nothing is charged before ${day(standing.freeUntil)}. Until then everything stays open.`
          }
        : { tone: "good", title: `Thank you. ${name} is on`, text: "Everything that belongs to it is open now." };
    case "waiting":
      return {
        tone: "wait",
        title: "The bank hasn't answered yet",
        text: `${name} switches on by itself as soon as it does. That can take a few minutes.`
      };
    case "changed":
      return {
        tone: "good",
        title: `${name} was changed`,
        text: has?.people
          ? `It is paid for ${peopleWords(has.people)}, ${has.period === "yearly" ? "by the year" : "by the month"}.`
          : "The change is on."
      };
    case "ending":
      return has?.endsAt
        ? {
            tone: "plain",
            title: `${name} ends on ${day(has.endsAt)}`,
            text: "Until then nothing changes. If you change your mind, you can keep it here."
          }
        : { tone: "plain", title: `${name} has ended`, text: "Everything you made is still here." };
    case "nothing":
      return {
        tone: "plain",
        title: "Nothing was changed",
        text: "Nothing was paid. If the card didn't go through, try again or use another one."
      };
    case "looked":
      return null;
  }
}

/** Picking Free, and keeping a plan after all, need no payment page. */
export const newsOf = (did: "free" | "kept", standing: PlanStanding): News =>
  did === "kept"
    ? { tone: "good", title: "It goes on", text: "Nothing ends, and nothing changed." }
    : standing.daysLeft > 0
      ? {
          tone: "good",
          title: "Free is picked",
          text: `Everything stays open until ${day(standing.freeUntil)}. After that this workspace goes on with Free.`
        }
      : { tone: "good", title: "You're on Free", text: "Everything can be changed again." };
