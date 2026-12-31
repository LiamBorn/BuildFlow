/* Plans as a person meets them: the window of day 15, the line that says a change waits for a plan, Settings › Billing, and the way
   back from the payment page. What is refused is the server's (server/test/plan-*.test.ts); here is that the page says it first. */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PaymentReturn, PlanStanding } from "@buildflow/shared";
import App from "../App";
import { createProject } from "../api";
import { enterDashboard, installAppHarness, respondToBuildflowApi, state } from "../test/appHarness";
import { bootstrapFixture } from "../test/fixture";
import { locked, onFree, onPro, standing } from "../test/standing";
import { newsFrom, noticeFor, planFacts, whereItStands } from "./standing";

const OWNER = bootstrapFixture.users.find((user) => user.permission === "owner")!;
const MEMBER = { ...OWNER, id: "u-member", name: "Sam Rivera", permission: "member", avatar: "SR" } as const;
const has = (is: PlanStanding, member = false) => {
  state.bootstrapPayload = {
    ...bootstrapFixture,
    users: [OWNER, MEMBER],
    activeUser: member ? MEMBER : OWNER,
    standing: is
  };
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** Answers of the billing routes; everything else is the shared fake server. */
let billing: Record<string, () => Response>;
let asked: Array<{ what: string; body: Record<string, unknown> }>;
const serve = () => {
  asked = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const what = /\/api\/billing\/(\w+)$/.exec(String(input))?.[1];
      if (!what && String(input).endsWith("/api/team")) {
        const { users, standing: now } = state.bootstrapPayload;
        return json({ users, invites: [], emailVerified: true, canManage: true, people: now?.people });
      }
      if (!what) return respondToBuildflowApi(input);
      asked.push({ what, body: JSON.parse(String(init?.body ?? "{}")) });
      return billing[what]?.() ?? json({ configured: false, message: "Not in this test." });
    })
  );
};
const openBilling = async () => {
  fireEvent.click(document.querySelector<HTMLElement>('.hs-rail-btn[aria-label="Settings"]')!);
  const rail = await screen.findByLabelText("Settings categories");
  fireEvent.click(within(rail).getByRole("button", { name: "Billing" }));
  return document.querySelector<HTMLElement>(".bfplan")!;
};
const start = async () => {
  render(<App />);
  await enterDashboard();
  // the look before greets a login with its "What's new" window, over everything else
  const greeting = screen.queryByRole("button", { name: "Close what's new" });
  if (greeting) fireEvent.click(greeting);
};
const card = (name: string) => screen.getByRole("article", { name });

installAppHarness();
beforeEach(() => {
  window.sessionStorage.clear();
  billing = {};
  serve();
});

describe("day 15", () => {
  it("opens a window that can be closed, once, and leaves a line on the page", async () => {
    has(locked());
    await start();
    const dialog = await screen.findByRole("dialog", { name: "Your 14 days are over" });
    expect(dialog).toHaveTextContent("Nothing is lost. You can still read everything; pick a plan to change it again.");
    for (const name of ["Free", "Pro", "Business"]) expect(within(dialog).getByRole("article", { name })).toBeInTheDocument();
    expect(within(dialog).getByRole("article", { name: "Pro" })).toHaveTextContent("$40 a month for 2 people");
    // no way to take data along or delete yet, so nothing about it
    expect(dialog).not.toHaveTextContent(/download all|delete/i);

    fireEvent.click(within(dialog).getByRole("button", { name: "Just look around" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Your 14 days are over" })).toBeNull());
    expect(screen.getByText("The free days are over.").closest("p")).toHaveTextContent("Pick a plan to change it again.");
    // asked for, it comes again
    fireEvent.click(screen.getByRole("button", { name: "Pick a plan" }));
    expect(await screen.findByRole("dialog", { name: "Your 14 days are over" })).toBeInTheDocument();
  });

  it("prices by the year when asked, and picks Free without a payment page", async () => {
    has(locked());
    await start();
    const dialog = await screen.findByRole("dialog", { name: "Your 14 days are over" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Yearly −20%" }));
    expect(within(dialog).getByRole("article", { name: "Pro" })).toHaveTextContent("$16");
    billing.pick = () => {
      has(onFree());
      return json({ done: true, standing: onFree() });
    };
    fireEvent.click(within(dialog).getByRole("button", { name: "Choose Free" }));
    expect(await screen.findByRole("dialog", { name: "You're on Free" })).toHaveTextContent("Everything can be changed again.");
    expect(asked).toEqual([{ what: "pick", body: { want: "free", origin: window.location.origin } }]);
    expect(screen.queryByText("The free days are over.")).toBeNull();
  });

  it("says who has to pick to somebody who can't", async () => {
    has(locked(), true);
    await start();
    const dialog = await screen.findByRole("dialog", { name: "Your 14 days are over" });
    expect(dialog).toHaveTextContent(`once ${OWNER.name}, the Owner, has picked a plan`);
    expect(within(dialog).queryByRole("article")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Just look around" }));
    expect(screen.queryByRole("button", { name: "Pick a plan" })).toBeNull();
  });

  it("says it inside every window that edits, before anything is typed", async () => {
    has(locked());
    await start();
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Just look around" }));
    // a window nobody told about plans, made of the frame they are all made of
    const later = document.createElement("div");
    later.className = "pdx-dialog";
    later.innerHTML = "<header>Something new</header><form><input></form>";
    document.body.append(later);
    await waitFor(() => expect(later).toHaveTextContent("The free days are over."));
    expect(later.querySelector("header")!.nextElementSibling).toHaveTextContent("Pick a plan");
    later.remove();
  });

  it("reads the workspace again and says why when the server refuses a change", async () => {
    has(standing({ daysLeft: 1 }));
    await start();
    expect(screen.queryByRole("dialog")).toBeNull();
    // the days run out while the page is open
    has(locked());
    vi.mocked(fetch).mockResolvedValueOnce(json({ error: "The free days are over.", code: "plan_needed" }, 402));
    await expect(createProject({} as Parameters<typeof createProject>[0])).rejects.toThrow("The free days are over.");
    expect(await screen.findByRole("dialog", { name: "Your 14 days are over" })).toBeInTheDocument();
  });

  it("threatens nothing while payments aren't set up", async () => {
    has(standing({ state: "open", freeUntil: null, daysLeft: 0, sells: { pro: false, business: false, "time-cards": false } }));
    await start();
    expect(screen.queryByRole("dialog")).toBeNull();
    const page = await openBilling();
    expect(page).toHaveTextContent("Everything is open");
    expect(page).toHaveTextContent("Nothing is charged, and nothing ends.");
    expect(page).not.toHaveTextContent(/free days?|14|over/i);
    expect(within(page).queryByRole("button", { name: /Choose|Go on|Add/ })).toBeNull();
  });
});

describe("Settings › Billing", () => {
  it("counts the free days down without a window or a line on the page", async () => {
    has(standing());
    await start();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector(".bfplan-notice")).toBeNull();
    const page = await openBilling();
    expect(within(page).getByRole("heading", { name: "9 free days left" })).toBeInTheDocument();
    expect(page).toHaveTextContent("Everything is open until June 25.");
    expect(within(page).getByRole("article", { name: "TimeCard" })).toHaveTextContent("Pick a plan first. Free works too.");
  });

  it("sends the plan, the period and the people to the payment page", async () => {
    has(standing());
    await start();
    const page = await openBilling();
    // never fewer than are in
    const people = within(page).getByLabelText("People");
    fireEvent.change(people, { target: { value: "1" } });
    fireEvent.blur(people);
    expect(people).toHaveValue(2);
    fireEvent.change(people, { target: { value: "8" } });
    fireEvent.click(within(page).getByRole("button", { name: "Yearly −20%" }));
    expect(card("Pro")).toHaveTextContent("$1,536 a year for 8 people");
    billing.pick = () => json({ configured: true, url: "#payment-page" });
    fireEvent.click(within(card("Pro")).getByRole("button", { name: "Choose Pro" }));
    expect(await within(card("Pro")).findByRole("button", { name: "Opening the payment page…" })).toBeDisabled();
    expect(asked).toEqual([{ what: "pick", body: { want: "pro", period: "yearly", people: 8, origin: window.location.origin } }]);
  });

  it("says in words why the payment page didn't open", async () => {
    has(standing());
    await start();
    const page = await openBilling();
    billing.pick = () => json({ error: "The payment page can't be reached right now." }, 502);
    fireEvent.click(within(card("Pro")).getByRole("button", { name: "Choose Pro" }));
    expect(await within(page).findByRole("alert")).toHaveTextContent("The payment page can't be reached right now.");
    expect(within(card("Pro")).getByRole("button", { name: "Choose Pro" })).toBeEnabled();
  });

  it("changes, ends and keeps a plan", async () => {
    has(onPro());
    await start();
    const page = await openBilling();
    expect(page).toHaveTextContent("$120 a month for 6 people. The next payment is on July 16.");
    expect(page).toHaveTextContent("2 of 6 people in.");
    expect(card("Pro")).toHaveTextContent("Your plan");
    expect(within(card("Business")).getByRole("button", { name: "Change to Business" })).toBeEnabled();
    fireEvent.change(within(page).getByLabelText("People"), { target: { value: "7" } });
    expect(within(card("Pro")).getByRole("button", { name: "Change to 7 people" })).toBeEnabled();

    billing.pick = () => {
      has(onPro({ bought: { period: "monthly", people: 6, failed: false, renewsAt: null, endsAt: "2026-07-16T09:00:00.000Z" } }));
      return json({ done: true, standing: state.bootstrapPayload.standing });
    };
    fireEvent.click(within(card("Free")).getByRole("button", { name: "Go to Free" }));
    expect(await within(page).findByText(/It ends on July 16\. Until then nothing changes/)).toBeInTheDocument();
    billing.keep = () => {
      has(onPro());
      return json({ done: true, standing: onPro() });
    };
    fireEvent.click(within(page).getByRole("button", { name: "Keep Pro" }));
    expect(await within(page).findByText("It goes on")).toBeInTheDocument();
    expect(asked.at(-1)).toEqual({ what: "keep", body: { what: "plan", origin: window.location.origin } });
  });

  it("asks for the card first when a payment failed", async () => {
    has(onPro({ state: "past_due" }));
    await start();
    expect(screen.getByRole("button", { name: "Check the card" })).toBeInTheDocument();
    const page = await openBilling();
    expect(page).toHaveTextContent("Nothing stops yet.");
    expect(within(card("Business")).queryByRole("button")).toBeNull();
  });

  it("shows prices and no buttons to a Member", async () => {
    has(onFree(), true);
    await start();
    const page = await openBilling();
    expect(page).toHaveTextContent(`Only ${OWNER.name}, the Owner, can pick a plan and see the bills.`);
    expect(within(page).queryByRole("button", { name: /Choose|Bills|Add/ })).toBeNull();
  });

  it.each([
    ["the free days", standing({ daysLeft: 3 }), "the Owner picks a plan"],
    ["the end of them", locked(), "You can still read and download everything."],
    ["a failed payment", onPro({ state: "past_due" }), "It is tried again over the next days."]
  ])("doesn't tell a Member to do what only the Owner can, in %s", async (_when, is, says) => {
    has(is, true);
    await start();
    const look = screen.queryByRole("button", { name: "Just look around" });
    if (look) fireEvent.click(look);
    const page = await openBilling();
    expect(page).toHaveTextContent(says);
    expect(page).not.toHaveTextContent(/you pick|; pick a plan|check the card/i);
  });

  it("says nobody has to leave when more people are in than Free holds", async () => {
    has(locked({ people: { used: 7, invited: 0, limit: null, room: 0, full: true, why: "x" } }));
    await start();
    expect(within(await screen.findByRole("dialog")).getByRole("article", { name: "Free" })).toHaveTextContent(
      "7 people are in here. Nobody has to leave, but nobody new can join until there are fewer than 5."
    );
  });
});

describe("back from the payment page", () => {
  const cameBack = async (answer: Partial<PaymentReturn>) => {
    has(answer.standing ?? onPro());
    billing.return = () => json({ outcome: "nothing", about: null, standing: state.bootstrapPayload.standing, ...answer });
    window.history.replaceState(null, "", "/?payment=back&from=settings");
    render(<App />);
    return screen.findByText(newsFrom({ about: null, standing: onPro(), outcome: "nothing", ...answer } as PaymentReturn)!.title);
  };

  it("opens Billing, says what happened, and cleans the address", async () => {
    expect((await cameBack({ outcome: "bought", about: "pro" })).textContent).toBe("Thank you. Pro is on");
    expect(screen.getByRole("heading", { level: 1, name: "Billing" })).toBeInTheDocument();
    expect(window.location.search).toBe("");
    expect(asked.filter((ask) => ask.what === "return")).toHaveLength(1);
  });

  it("says that nothing was paid after a cancel or a card that didn't go through", async () => {
    await cameBack({ outcome: "nothing", about: "pro", standing: locked() });
    expect(screen.getByText("Nothing was paid. If the card didn't go through, try again or use another one.")).toBeInTheDocument();
    // Billing is where they are; the window of day 15 doesn't come over it
    expect(screen.queryByRole("dialog", { name: "Your 14 days are over" })).toBeNull();
  });

  it("lets them look again while the bank hasn't answered", async () => {
    await cameBack({ outcome: "waiting", about: "business", standing: standing() });
    billing.return = () => json({ outcome: "bought", about: "business", standing: onPro({ plan: "business" }) });
    fireEvent.click(await screen.findByRole("button", { name: "Look again" }));
    expect(await screen.findByText("Thank you. Business is on")).toBeInTheDocument();
  });
});

describe("TimeCard without the extra", () => {
  it("can still be opened to read, and says before typing that logging needs it", async () => {
    has(onFree());
    await start();
    fireEvent.click(within(screen.getByRole("navigation", { name: "Hubs" })).getByRole("button", { name: /^TimeCard/ }));
    fireEvent.click(within(await screen.findByRole("dialog", { name: /^Get / })).getByRole("button", { name: "Read what was logged" }));
    expect(await screen.findByText("TimeCard isn't part of Free.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add TimeCard" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Billing" })).toBeInTheDocument();
  });
});

describe("the People page", () => {
  it("says that the workspace is full instead of asking for an address", async () => {
    const why = "Free is for up to 5 people, and 5 are in.";
    has(onFree({ people: { used: 5, invited: 0, limit: 5, room: 0, full: true, why } }));
    await start();
    fireEvent.click(document.querySelector<HTMLElement>('.hs-rail-btn[aria-label="Settings"]')!);
    fireEvent.click(within(await screen.findByLabelText("Settings categories")).getByRole("button", { name: "People" }));
    const team = await screen.findByRole("region", { name: "Team" });
    // the roster has arrived, with what the server says about room
    expect(await within(team).findByRole("heading", { name: "Members (2)" })).toBeInTheDocument();
    expect(within(team).getByText(why)).toBeInTheDocument();
    expect(screen.queryByLabelText("Email 1")).toBeNull();
  });
});

describe("the words", () => {
  const says = (is: PlanStanding) => {
    const { title, text } = whereItStands(is);
    return `${title} | ${text}`;
  };
  it("are true in every state", () => {
    expect(says(standing({ daysLeft: 1 }))).toMatch(/^1 free day left \| Everything is open until June 25\. After that you pick a plan/);
    expect(says(standing({ wish: "free" }))).toMatch(/After that this workspace goes on with Free\.$/);
    expect(says(onPro({ daysLeft: 9, freeUntil: "2026-06-25T09:00:00.000Z" }))).toMatch(/Nothing is charged before June 25\.$/);
    expect(says(onFree({ ended: { plan: "pro", at: "2026-06-10T09:00:00.000Z", because: "unpaid" } }))).toMatch(
      /Pro ended on June 10, because the payment didn't go through\.$/
    );
    expect(planFacts(onPro())).toEqual(["Pro plan", "6 people"]);
    expect(planFacts(standing({ state: "open" }))).toEqual([]);
  });
  it("name what a page needs, and nothing when nothing is needed", () => {
    const data = { users: [OWNER, MEMBER], activeUser: OWNER } as unknown as Parameters<typeof noticeFor>[0];
    expect(noticeFor({ ...data, standing: onPro({ addOns: ["time-cards"] }) }, "time-cards")).toBeNull();
    expect(noticeFor({ ...data, standing: onFree() }, "time-cards")?.about).toBe("add-on");
    // the plan comes first: with it missing, the extra isn't what is needed
    expect(noticeFor({ ...data, standing: locked() }, "time-cards")?.about).toBe("plan");
    expect(noticeFor({ ...data, activeUser: MEMBER, standing: onPro({ state: "past_due" }) } as typeof data)).toBeNull();
  });
});
