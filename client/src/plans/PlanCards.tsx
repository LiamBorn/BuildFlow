/** Free, Pro and Business beside each other: what they cost for these people, what they hold, and the one button each has. */
import { Check } from "lucide-react";
import { PLANS, dollars, isPaidPlan, pricePerPerson, planPeriods, type PlanPeriod, type PlanStanding } from "@buildflow/shared";
import { costWords, day, nameOf, peopleWords } from "./standing";
import type { Plans } from "./usePlans";

const SHOWN = ["free", "pro", "business"] as const;
type Shown = (typeof SHOWN)[number];

/** What a card offers: a button, or a word where there is nothing to press. */
function choice(
  id: Shown,
  standing: PlanStanding,
  period: PlanPeriod,
  people: number,
  inWindow: boolean
): { button?: string; word?: string } {
  const { state, plan, bought } = standing;
  if (state === "open" || state === "arranged") return {};
  if (id === plan) {
    if (bought?.endsAt) return { word: `Until ${day(bought.endsAt)}` };
    if (id === "free" || state === "past_due") return { word: "Your plan" };
    const otherPeople = bought?.people !== people;
    const otherPeriod = bought?.period !== period;
    if (otherPeople && otherPeriod) return { button: "Change to this" };
    if (otherPeople) return { button: `Change to ${peopleWords(people)}` };
    if (otherPeriod) return { button: period === "yearly" ? "Pay by the year" : "Pay by the month" };
    return { word: "Your plan" };
  }
  // A failed payment is put right first, and a plan that ends is kept first.
  if (state === "past_due" || bought?.endsAt) return {};
  if (id === "free") {
    if (bought) return { button: "Go to Free" };
    return state === "trial" && standing.wish === "free" ? { word: `From ${day(standing.freeUntil)}` } : { button: "Choose Free" };
  }
  if (!standing.sells[id]) return {};
  if (bought) return { button: `Change to ${nameOf(id)}` };
  return { button: inWindow && id === "pro" ? "Go on with Pro" : `Choose ${nameOf(id)}` };
}

export function PlanCards({
  standing,
  period,
  people,
  plans,
  mayPick,
  inWindow = false
}: {
  standing: PlanStanding;
  period: PlanPeriod;
  people: number;
  plans: Plans;
  mayPick: boolean;
  inWindow?: boolean;
}) {
  const lit: Shown = isPaidPlan(standing.plan) ? standing.plan : standing.state === "free" ? "free" : "pro";
  const tooMany = PLANS.free.people as number;
  return (
    <div className="bfplan-cards">
      {SHOWN.map((id) => {
        const { button, word } = mayPick
          ? choice(id, standing, period, people, inWindow)
          : id === standing.plan
            ? { word: "Your plan" }
            : {};
        const isLit = id === lit && standing.state !== "open";
        return (
          <article key={id} className={`bfplan-card${isLit ? " is-lit" : ""}`} aria-label={nameOf(id)}>
            <h3>{nameOf(id)}</h3>
            <p className="bfplan-price">
              <strong>{dollars(pricePerPerson(id, period) ?? 0)}</strong>
              {id !== "free" && <span>a month each</span>}
            </p>
            <p className="bfplan-sum">{id === "free" ? "Nothing to pay" : costWords(id, period, people)}</p>
            <ul>
              {PLANS[id].points.map((point) => (
                <li key={point}>
                  <Check size={16} aria-hidden="true" /> {point}
                </li>
              ))}
            </ul>
            {id === "free" && standing.people.used > tooMany && (
              <p className="bfplan-aside">
                {peopleWords(standing.people.used)} are in here. Nobody has to leave, but nobody new can join until there are fewer than{" "}
                {tooMany}.
              </p>
            )}
            {button && (
              <button
                type="button"
                className={`hs-btn bfplan-btn${isLit ? " hs-btn-primary" : ""}`}
                disabled={plans.busy !== null}
                onClick={() => void plans.pick(id, { period, people })}
              >
                {plans.busy === id ? (id === "free" && !standing.bought ? "One moment…" : "Opening the payment page…") : button}
              </button>
            )}
            {word && <p className="bfplan-word">{word}</p>}
          </article>
        );
      })}
    </div>
  );
}

export function PeriodSwitch({ period, onChange }: { period: PlanPeriod; onChange: (period: PlanPeriod) => void }) {
  return (
    <div className="bfplan-seg" role="group" aria-label="How often it is paid">
      {planPeriods.map((id) => (
        <button key={id} type="button" aria-pressed={period === id} onClick={() => onChange(id)}>
          {id === "monthly" ? "Monthly" : "Yearly −20%"}
        </button>
      ))}
    </div>
  );
}
