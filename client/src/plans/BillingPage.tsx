/** Settings › Billing: where the workspace stands, the plans, TimeCard, and the way to the bills. Paying itself is the payment service's page. */
import { useEffect, useRef, useState } from "react";
import {
  ADD_ONS,
  MAX_PEOPLE,
  PLANS,
  dollars,
  pricePerPerson,
  type BootstrapPayload,
  type OnboardingProductId,
  type PlanPeriod
} from "@buildflow/shared";
import { Leaving } from "./Leaving";
import { PeriodSwitch, PlanCards } from "./PlanCards";
import { costWords, day, isOwner, nameOf, ownerOf, peopleWords, standingOf, whereItStands } from "./standing";
import type { Plans } from "./usePlans";

export function BillingPage({
  data,
  plans,
  focusAddOn
}: {
  data: BootstrapPayload;
  plans: Plans;
  focusAddOn?: OnboardingProductId | null;
}) {
  const standing = standingOf(data);
  const owner = isOwner(data);
  const where = whereItStands(standing, owner);
  const { bought, people: room, state } = standing;
  const fewest = Math.max(1, room.used);
  const [period, setPeriod] = useState<PlanPeriod>(bought?.period ?? "monthly");
  const [people, setPeople] = useState(Math.max(fewest, bought?.people ?? 0));
  // back from the payment page, or changed somewhere else: start from what is bought now
  useEffect(() => {
    setPeriod(bought?.period ?? "monthly");
    setPeople(Math.max(fewest, bought?.people ?? 0));
  }, [bought?.period, bought?.people, fewest]);
  const { forget, busy } = plans;
  const forgetRef = useRef(forget);
  forgetRef.current = forget;
  useEffect(() => () => forgetRef.current(), []);

  const hasBills = Boolean(bought || standing.ended || Object.keys(standing.boughtAddOns).length > 0) && state !== "open";
  return (
    <div className="bfplan">
      {plans.news && (
        <div className={`bfplan-news is-${plans.news.tone}`} role="status">
          <strong>{plans.news.title}</strong>
          <span>{plans.news.text}</span>
          {plans.news.tone === "wait" && busy === null && (
            <button type="button" className="hs-btn bfplan-btn" onClick={() => void plans.cameBack()}>
              Look again
            </button>
          )}
        </div>
      )}
      {plans.error && (
        <p className="bfplan-error" role="alert">
          {plans.error}
        </p>
      )}

      <section className={`bfplan-now is-${where.tone}`} aria-labelledby="bfplan-now-title">
        <h2 id="bfplan-now-title">{where.title}</h2>
        <p>{where.text}</p>
        {room.limit !== null && (
          <p>
            {room.used} of {peopleWords(room.limit)} {room.invited > 0 ? `in, and ${room.invited} invited.` : "in."}
          </p>
        )}
        {standing.test && <p className="bfplan-word">Payments are being tried out: nothing real is charged.</p>}
        {owner && hasBills && (
          <div className="bfplan-row">
            {bought?.endsAt && (
              <button
                type="button"
                className="hs-btn hs-btn-primary bfplan-btn"
                disabled={busy !== null}
                onClick={() => void plans.keep("plan")}
              >
                {busy === "keep plan" ? "One moment…" : `Keep ${nameOf(standing.plan ?? "pro")}`}
              </button>
            )}
            <button
              type="button"
              className={`hs-btn bfplan-btn${state === "past_due" ? " hs-btn-primary" : ""}`}
              disabled={busy !== null}
              onClick={() => void plans.bills()}
            >
              {busy === "bills" ? "Opening the payment page…" : state === "past_due" ? "Check the card" : "Bills and card"}
            </button>
          </div>
        )}
        {!owner && <p className="bfplan-word">Only {ownerOf(data)}, the Owner, can pick a plan and see the bills.</p>}
      </section>

      <section aria-labelledby="bfplan-plans-title">
        <div className="bfplan-head">
          <h2 id="bfplan-plans-title">Plans</h2>
          <label className="bfplan-people" htmlFor="bfplan-people">
            People
            <PeopleField least={fewest} value={people} onChange={setPeople} />
          </label>
          <PeriodSwitch period={period} onChange={setPeriod} />
        </div>
        <PlanCards standing={standing} period={period} people={people} plans={plans} mayPick={owner} />
        <p className="bfplan-foot">
          {PLANS.enterprise.name}: {PLANS.enterprise.points.join(". ").replace("Price", "The price")}.{" "}
          <a href="/#contact-sales" target="_blank" rel="noreferrer">
            Write to us
          </a>
        </p>
      </section>

      <section aria-labelledby="bfplan-extras-title">
        <div className="bfplan-head">
          <h2 id="bfplan-extras-title">Extras</h2>
        </div>
        {(Object.keys(ADD_ONS) as OnboardingProductId[]).map((id) => (
          <Extra key={id} id={id} data={data} plans={plans} period={period} people={people} focused={focusAddOn === id} />
        ))}
      </section>
      <Leaving />
    </div>
  );
}

/** A number that can be emptied while it is typed; it counts once it is one, and is never fewer than are in. */
function PeopleField({ least, value, onChange }: { least: number; value: number; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      id="bfplan-people"
      type="number"
      inputMode="numeric"
      min={least}
      max={MAX_PEOPLE}
      value={typed ?? value}
      onChange={(event) => {
        setTyped(event.target.value);
        const count = Math.round(Number(event.target.value));
        if (count >= least && count <= MAX_PEOPLE) onChange(count);
      }}
      onBlur={() => setTyped(null)}
    />
  );
}

function Extra({
  id,
  data,
  plans,
  period,
  people,
  focused
}: {
  id: OnboardingProductId;
  data: BootstrapPayload;
  plans: Plans;
  period: PlanPeriod;
  people: number;
  focused: boolean;
}) {
  const row = ADD_ONS[id];
  const standing = standingOf(data);
  const has = standing.boughtAddOns[id];
  const included = standing.plan !== null && PLANS[standing.plan].includes.includes(id);
  const owner = isOwner(data);
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!focused) return;
    const timer = window.setTimeout(() => card.current?.scrollIntoView?.({ block: "center", behavior: "smooth" }), 120);
    return () => window.clearTimeout(timer);
  }, [focused]);

  // It is an extra to a plan, so a plan comes first; Free is one.
  const hasPlan = standing.plan !== null || standing.ended !== null || standing.wish === "free";
  let word = "";
  if (included) word = `Part of ${nameOf(standing.plan!)}`;
  else if (has?.endsAt) word = `Ends on ${day(has.endsAt)}`;
  else if (has?.failed) word = "The last payment didn't go through. Please check the card.";
  else if (has) word = has.period && has.people ? `Added: ${costWords(id, has.period, has.people)}` : "Added";
  else if (standing.state === "open") word = "Open";
  else if (standing.daysLeft > 0) word = `Open until ${day(standing.freeUntil)}`;
  const mayAdd = owner && !included && !has && standing.sells[id];

  const act = has?.endsAt ? "keep" : "end";
  return (
    <article className={`bfplan-extra${focused ? " is-lit" : ""}`} ref={card} aria-label={row.name}>
      <div>
        <h3>{row.name}</h3>
        <p>{row.does}</p>
        {word && <p className="bfplan-word">{word}</p>}
        {mayAdd && !hasPlan && <p className="bfplan-word">Pick a plan first. Free works too.</p>}
      </div>
      <p className="bfplan-price">
        <strong>{dollars(pricePerPerson(id, period) ?? 0)}</strong>
        <span>a month each</span>
      </p>
      {mayAdd && hasPlan && (
        <button
          type="button"
          className="hs-btn hs-btn-primary bfplan-btn"
          disabled={plans.busy !== null}
          onClick={() => void plans.pick(id, { period, people })}
        >
          {plans.busy === id ? "Opening the payment page…" : `Add ${row.name}`}
        </button>
      )}
      {owner && has && !included && (
        <button type="button" className="hs-btn bfplan-btn" disabled={plans.busy !== null} onClick={() => void plans[act](id)}>
          {plans.busy === `${act} ${id}` ? "One moment…" : act === "keep" ? `Keep ${row.name}` : `End ${row.name}`}
        </button>
      )}
    </article>
  );
}
