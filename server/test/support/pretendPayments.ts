/**
 * A PRETEND payment service for this computer. No real money, no cards, nothing leaves the machine.
 *
 * It answers the few questions billing.ts asks of the real one, shows a page with buttons instead of a card form, and calls the server
 * back with signed news, as the real one does. The tests use it, and so can a person who wants to try the whole way by hand:
 *
 *   PORT=15222 HOOK=http://127.0.0.1:4342/api/billing/webhook npx tsx test/support/pretendPayments.ts      (in server/)
 *
 * and start BuildFlow's server with STRIPE_API_BASE=http://127.0.0.1:15222 and the settings `pretendSettings` lists below. /control on its
 * own address has the buttons for what happens later: a payment that fails, a month that ends, the same news twice, old news late.
 */
import crypto from "node:crypto";
import type { AddressInfo } from "node:net";
import express from "express";

export const PRETEND_SECRET = "whsec_pretend_only";
const PRICES: Record<string, { product: string; name: string; dollars: number; interval: "month" | "year" }> = {
  price_pretend_pro_monthly: { product: "prod_pro", name: "Pro", dollars: 20, interval: "month" },
  price_pretend_pro_yearly: { product: "prod_pro", name: "Pro", dollars: 192, interval: "year" },
  price_pretend_business_monthly: { product: "prod_business", name: "Business", dollars: 48, interval: "month" },
  price_pretend_business_yearly: { product: "prod_business", name: "Business", dollars: 460.8, interval: "year" },
  price_pretend_timecard_monthly: { product: "prod_timecard", name: "TimeCard", dollars: 8, interval: "month" },
  price_pretend_timecard_yearly: { product: "prod_timecard", name: "TimeCard", dollars: 76.8, interval: "year" }
};

/** What BuildFlow's server needs to be set to, to use the pretend service at `address`. The key is a made-up word, not a key. */
export const pretendSettings = (address: string): Record<string, string> => ({
  STRIPE_API_BASE: address,
  STRIPE_SECRET_KEY: "sk_test_pretend",
  STRIPE_WEBHOOK_SECRET: PRETEND_SECRET,
  STRIPE_PRICE_PRO_MONTHLY: "price_pretend_pro_monthly",
  STRIPE_PRICE_PRO_YEARLY: "price_pretend_pro_yearly",
  STRIPE_PRICE_BUSINESS_MONTHLY: "price_pretend_business_monthly",
  STRIPE_PRICE_BUSINESS_YEARLY: "price_pretend_business_yearly",
  STRIPE_PRICE_TIMECARD_MONTHLY: "price_pretend_timecard_monthly",
  STRIPE_PRICE_TIMECARD_YEARLY: "price_pretend_timecard_yearly"
});

type Session = {
  id: string;
  object: "checkout.session";
  status: "open" | "complete" | "expired";
  payment_status: "paid" | "unpaid" | "no_payment_required";
  url: string;
  success_url: string;
  cancel_url: string;
  customer: string | null;
  customer_email: string | null;
  customer_details: { email: string } | null;
  client_reference_id: string | null;
  subscription: string | null;
  livemode: false;
  metadata: Record<string, string>;
  line: { price: string; quantity: number; least: number };
  later: { metadata: Record<string, string>; trial_end: number | null };
};
type Item = { id: string; quantity: number; price: { id: string; product: string }; current_period_end: number };
export type PretendSubscription = {
  id: string;
  object: "subscription";
  customer: string;
  status: string;
  livemode: boolean;
  created: number;
  metadata: Record<string, string>;
  cancel_at: number | null;
  cancel_at_period_end: boolean;
  canceled_at: number | null;
  ended_at: number | null;
  trial_end: number | null;
  cancellation_details: { reason: string | null };
  items: { object: "list"; data: Item[] };
};
export type PretendEvent = { id: string; type: string; created: number; data: { object: unknown } };
type Visit = {
  id: string;
  customer: string;
  return_url: string;
  done_url: string;
  flow: null | { type: string; subscription: string; item?: { id: string; price: string; quantity: number } };
};

const seconds = () => Math.floor(Date.now() / 1000);
const id = (kind: string) => `${kind}_pretend_${crypto.randomBytes(6).toString("hex")}`;

export function signed(body: string, secret = PRETEND_SECRET, at = seconds()): string {
  return `t=${at},v1=${crypto.createHmac("sha256", secret).update(`${at}.${body}`).digest("hex")}`;
}

export class PretendPayments {
  readonly sessions = new Map<string, Session>();
  readonly subscriptions = new Map<string, PretendSubscription>();
  readonly visits = new Map<string, Visit>();
  /** Every piece of news, in the order it happened. */
  readonly news: PretendEvent[] = [];
  /** What was asked, newest last: "POST /v1/checkout/sessions". */
  readonly asked: string[] = [];
  /** False keeps news back, as when it comes late. Tests send it themselves then. */
  sends = true;
  /** True answers every question with an error, as when the service is down. */
  down = false;
  address = "";

  /** `hook`: where the server hears news. A function gets the body and its signature instead (tests without a port). */
  constructor(private hook: string | ((body: string, signature: string) => Promise<number>) | null = null) {}

  hearsAt(hook: string | ((body: string, signature: string) => Promise<number>)) {
    this.hook = hook;
  }

  async deliver(event: PretendEvent): Promise<number> {
    const body = JSON.stringify(event);
    if (typeof this.hook === "function") return this.hook(body, signed(body));
    if (!this.hook) return 0;
    const res = await fetch(this.hook, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Stripe-Signature": signed(body) },
      body
    });
    return res.status;
  }

  /** Something happened: written down, and sent unless news is being kept back. */
  async happened(type: string, object: unknown, created = seconds()): Promise<PretendEvent> {
    const event = { id: id("evt"), type, created, data: { object: structuredClone(object) } };
    this.news.push(event);
    if (this.sends) await this.deliver(event).catch((error: unknown) => console.error("[pretend] news didn't arrive:", error));
    return event;
  }

  private length(price: string) {
    return PRICES[price].interval === "year" ? 365 * 86_400 : 30 * 86_400;
  }

  /** Somebody pays on the payment page with a card that works. */
  async pay(sessionId: string, options: { email?: string; bankIsSlow?: boolean } = {}): Promise<PretendSubscription> {
    const session = this.sessions.get(sessionId)!;
    if (session.status !== "open") throw new Error(`That payment page is ${session.status}.`);
    const waits = session.later.trial_end;
    const sub: PretendSubscription = {
      id: id("sub"),
      object: "subscription",
      customer: session.customer ?? id("cus"),
      status: options.bankIsSlow ? "incomplete" : waits ? "trialing" : "active",
      livemode: false,
      created: seconds(),
      metadata: session.later.metadata,
      cancel_at: null,
      cancel_at_period_end: false,
      canceled_at: null,
      ended_at: null,
      trial_end: waits,
      cancellation_details: { reason: null },
      items: {
        object: "list",
        data: [
          {
            id: id("si"),
            quantity: session.line.quantity,
            price: { id: session.line.price, product: PRICES[session.line.price].product },
            current_period_end: waits ?? seconds() + this.length(session.line.price)
          }
        ]
      }
    };
    this.subscriptions.set(sub.id, sub);
    session.status = "complete";
    session.payment_status = options.bankIsSlow ? "unpaid" : waits ? "no_payment_required" : "paid";
    session.subscription = sub.id;
    session.customer = sub.customer;
    session.customer_details = { email: options.email ?? session.customer_email ?? "buyer@example.com" };
    await this.happened("customer.subscription.created", sub);
    await this.happened("checkout.session.completed", session);
    return sub;
  }

  /** Changes a purchase and tells about it. */
  async change(subscriptionId: string, how: (sub: PretendSubscription) => void, type = "customer.subscription.updated", at?: number) {
    const sub = this.subscriptions.get(subscriptionId)!;
    how(sub);
    return this.happened(type, sub, at);
  }

  paymentFails = (subscriptionId: string) => this.change(subscriptionId, (sub) => void (sub.status = "past_due"));
  paymentWorks = (subscriptionId: string) => this.change(subscriptionId, (sub) => void (sub.status = "active"));
  endsLater = (subscriptionId: string) =>
    this.change(subscriptionId, (sub) => {
      sub.cancel_at_period_end = true;
      sub.cancel_at = sub.items.data[0].current_period_end;
      sub.canceled_at = seconds();
      sub.cancellation_details.reason = "cancellation_requested";
    });
  over = (subscriptionId: string, reason: "cancellation_requested" | "payment_failed" = "cancellation_requested") =>
    this.change(
      subscriptionId,
      (sub) => {
        sub.status = "canceled";
        sub.ended_at = seconds();
        sub.canceled_at ??= seconds();
        sub.cancellation_details.reason = reason;
      },
      "customer.subscription.deleted"
    );
  /** The month (or the free days) is over: it is paid again, or it ends when it was told to. */
  async periodPasses(subscriptionId: string) {
    const sub = this.subscriptions.get(subscriptionId)!;
    if (sub.cancel_at_period_end) return this.over(subscriptionId);
    return this.change(subscriptionId, (now) => {
      now.status = "active";
      now.trial_end = null;
      now.items.data[0].current_period_end = seconds() + this.length(now.items.data[0].price.id);
    });
  }

  /* ── the questions billing.ts asks, and the pages ───────────────────────── */

  app(): express.Express {
    const app = express();
    app.use(express.urlencoded({ extended: true }));
    app.use("/v1", (req, res, next) => {
      this.asked.push(`${req.method} /v1${req.path}`);
      if (this.down) return void res.status(500).json({ error: { type: "api_error", message: "The pretend service is down." } });
      if (req.headers.authorization !== "Bearer sk_test_pretend") {
        return void res.status(401).json({ error: { type: "invalid_request_error", message: "Not the pretend key." } });
      }
      next();
    });
    const missing = (res: express.Response) =>
      void res.status(404).json({ error: { type: "invalid_request_error", message: "No such thing." } });

    app.get("/v1/prices/:id", (req, res) => {
      const price = PRICES[req.params.id];
      if (!price) return missing(res);
      res.json({ id: req.params.id, object: "price", product: price.product });
    });

    app.post("/v1/checkout/sessions", (req, res) => {
      const { body } = req;
      const line = body.line_items[0];
      if (!PRICES[line.price]) return missing(res);
      const trialEnd = Number(body.subscription_data?.trial_end) || null;
      if (trialEnd && trialEnd - seconds() < 48 * 3600) {
        return void res
          .status(400)
          .json({ error: { type: "invalid_request_error", message: "trial_end has to be at least 2 days away." } });
      }
      const sessionId = id("cs");
      const session: Session = {
        id: sessionId,
        object: "checkout.session",
        status: "open",
        payment_status: "unpaid",
        url: `${this.address}/pay/${sessionId}`,
        success_url: body.success_url,
        cancel_url: body.cancel_url,
        customer: body.customer ?? null,
        customer_email: body.customer_email ?? null,
        customer_details: null,
        client_reference_id: body.client_reference_id ?? null,
        subscription: null,
        livemode: false,
        metadata: body.metadata ?? {},
        line: { price: line.price, quantity: Number(line.quantity), least: Number(line.adjustable_quantity?.minimum ?? 1) },
        later: { metadata: body.subscription_data?.metadata ?? {}, trial_end: trialEnd }
      };
      this.sessions.set(sessionId, session);
      res.json(session);
    });
    app.get("/v1/checkout/sessions/:id", (req, res) => {
      const session = this.sessions.get(req.params.id);
      if (!session) return missing(res);
      res.json(session);
    });
    app.post("/v1/checkout/sessions/:id/expire", (req, res) => {
      const session = this.sessions.get(req.params.id);
      if (!session) return missing(res);
      if (session.status !== "open") return void res.status(400).json({ error: { type: "invalid_request_error", message: "Not open." } });
      session.status = "expired";
      res.json(session);
    });

    app.get("/v1/subscriptions/:id", (req, res) => {
      const sub = this.subscriptions.get(req.params.id);
      if (!sub) return missing(res);
      res.json(sub);
    });
    app.post("/v1/subscriptions/:id", async (req, res) => {
      if (!this.subscriptions.has(req.params.id)) return missing(res);
      const { body } = req;
      if ("cancel_at" in body && "cancel_at_period_end" in body) {
        return void res.status(400).json({ error: { type: "invalid_request_error", message: "Only one of the two." } });
      }
      await this.change(req.params.id, (sub) => {
        if (body.cancel_at_period_end === "false" || body.cancel_at === "") {
          Object.assign(sub, { cancel_at: null, cancel_at_period_end: false, canceled_at: null, cancellation_details: { reason: null } });
        }
      });
      res.json(this.subscriptions.get(req.params.id));
    });
    app.delete("/v1/subscriptions/:id", async (req, res) => {
      if (!this.subscriptions.has(req.params.id)) return missing(res);
      await this.over(req.params.id);
      res.json(this.subscriptions.get(req.params.id));
    });

    app.post("/v1/billing_portal/configurations", (_req, res) => res.json({ id: id("bpc"), object: "billing_portal.configuration" }));
    app.post("/v1/billing_portal/sessions", (req, res) => {
      const { body } = req;
      const flow = body.flow_data;
      const about = flow?.[flow?.type];
      const visit: Visit = {
        id: id("bps"),
        customer: body.customer,
        return_url: body.return_url,
        done_url: flow?.after_completion?.redirect?.return_url ?? body.return_url,
        flow: flow
          ? {
              type: flow.type,
              subscription: about.subscription,
              ...(about.items ? { item: { ...about.items[0], quantity: Number(about.items[0].quantity) } } : {})
            }
          : null
      };
      this.visits.set(visit.id, visit);
      res.json({ id: visit.id, object: "billing_portal.session", url: `${this.address}/portal/${visit.id}` });
    });

    this.pages(app);
    return app;
  }

  /** Somebody confirms the change they came for. */
  async confirm(visit: Visit) {
    const flow = visit.flow;
    if (flow?.type === "subscription_cancel") return this.endsLater(flow.subscription);
    if (flow?.type === "subscription_update_confirm" && flow.item) {
      const { price, quantity } = flow.item;
      return this.change(flow.subscription, (sub) => {
        const item = sub.items.data[0];
        if (PRICES[item.price.id].interval !== PRICES[price].interval && !sub.trial_end)
          item.current_period_end = seconds() + this.length(price);
        item.price = { id: price, product: PRICES[price].product };
        item.quantity = quantity;
      });
    }
    return undefined;
  }

  private pages(app: express.Express) {
    const page = (title: string, body: string) =>
      `<!doctype html><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{font:16px/1.5 system-ui;max-width:560px;margin:40px auto;padding:0 20px}
      .b{background:#fff3cd;border:2px solid #d9a400;border-radius:12px;padding:12px 16px}button{font:inherit;padding:10px 16px;margin:4px 8px 4px 0;border-radius:10px;border:1px solid #888;cursor:pointer}</style>
      <p class="b"><b>Pretend payment service.</b> It runs on this computer only. No card, no money.</p><h1>${title}</h1>${body}`;
    const button = (to: string, label: string) =>
      `<form method="post" action="${to}" style="display:inline"><button>${label}</button></form>`;
    const line = (price: string, people: number) => {
      const { name, dollars, interval } = PRICES[price];
      return `${name} for ${people} ${people === 1 ? "person" : "people"}: $${(dollars * people).toFixed(2)} a ${interval}`;
    };
    const wrap =
      (work: (req: express.Request, res: express.Response) => Promise<void>): express.RequestHandler =>
      (req, res, next) =>
        void work(req, res).catch(next);

    app.get("/pay/:id", (req, res) => {
      const session = this.sessions.get(req.params.id);
      if (!session || session.status !== "open") return void res.status(410).send(page("This payment page is closed", ""));
      const later = session.later.trial_end
        ? `<p>Nothing today. The first payment is on ${new Date(session.later.trial_end * 1000).toDateString()}.</p>`
        : "";
      const refused = req.query.refused ? `<p role="alert"><b>Your card was refused. Try another one.</b></p>` : "";
      const base = `/pay/${session.id}`;
      res.send(
        page(
          "Pay",
          `<p>${line(session.line.price, session.line.quantity)}</p>${later}${refused}${button(`${base}/less`, "One person less")}${button(`${base}/more`, "One more")}<hr>
          ${button(`${base}/good`, "Pay with a card that works")}${button(`${base}/refused`, "Try a card that is refused")}${button(`${base}/slow`, "Pay, but the bank is slow")}<p><a href="${session.cancel_url}">Go back without paying</a></p>`
        )
      );
    });
    app.post(
      "/pay/:id/:what",
      wrap(async (req, res) => {
        const session = this.sessions.get(String(req.params.id))!;
        const back = `/pay/${session.id}`;
        if (req.params.what === "more") session.line.quantity += 1;
        if (req.params.what === "less") session.line.quantity = Math.max(session.line.least, session.line.quantity - 1);
        if (req.params.what === "more" || req.params.what === "less") return res.redirect(303, back);
        if (req.params.what === "refused") return res.redirect(303, `${back}?refused=1`);
        await this.pay(session.id, { bankIsSlow: req.params.what === "slow" });
        res.redirect(303, session.success_url);
      })
    );

    app.get("/portal/:id", (req, res) => {
      const visit = this.visits.get(req.params.id);
      if (!visit) return void res.status(404).send(page("Not found", ""));
      const base = `/portal/${visit.id}`;
      const refused = req.query.refused ? `<p role="alert"><b>Your card was refused. Nothing changed.</b></p>` : "";
      const now = (subscription: string) => {
        const item = this.subscriptions.get(subscription)!.items.data[0];
        return line(item.price.id, item.quantity);
      };
      let body: string;
      if (visit.flow?.item) {
        body = `<p>Now: ${now(visit.flow.subscription)}</p><p>Then: <b>${line(visit.flow.item.price, visit.flow.item.quantity)}</b></p>${refused}${button(`${base}/confirm`, "Confirm")}${button(`${base}/refused`, "Confirm with a card that is refused")}`;
      } else if (visit.flow) {
        body = `<p>${now(visit.flow.subscription)}</p><p>It goes on until the end of what is paid.</p>${button(`${base}/confirm`, "End it")}`;
      } else {
        const mine = [...this.subscriptions.values()].filter((sub) => sub.customer === visit.customer && sub.status !== "canceled");
        body = mine
          .map(
            (sub) =>
              `<p>${now(sub.id)} (${sub.status})</p>${sub.status === "past_due" ? button(`${base}/settle`, "Pay the open bill with another card") : ""}`
          )
          .join("");
      }
      res.send(page(visit.flow ? "Please confirm" : "Bills and card", `${body}<p><a href="${visit.return_url}">Go back</a></p>`));
    });
    app.post(
      "/portal/:id/:what",
      wrap(async (req, res) => {
        const visit = this.visits.get(String(req.params.id))!;
        if (req.params.what === "refused") return res.redirect(303, `/portal/${visit.id}?refused=1`);
        if (req.params.what === "settle") {
          for (const sub of this.subscriptions.values())
            if (sub.customer === visit.customer && sub.status === "past_due") await this.paymentWorks(sub.id);
          return res.redirect(303, `/portal/${visit.id}`);
        }
        await this.confirm(visit);
        res.redirect(303, visit.done_url);
      })
    );

    app.get("/control", (_req, res) => {
      const rows = [...this.subscriptions.values()].map((sub) => {
        const item = sub.items.data[0];
        const to = (what: string) => `/control/${sub.id}/${what}`;
        return `<h2>${line(item.price.id, item.quantity)}</h2><p>${sub.id}: ${sub.status}${sub.cancel_at_period_end ? ", ends at the end of the period" : ""}</p>${button(to("fails"), "The next payment fails")}${button(to("works"), "It is paid after all")}${button(to("gives-up"), "The service gives up")}${button(to("passes"), "The period passes")}${button(to("again"), "Send the last news twice more")}${button(to("late"), "Send its first news again, late")}`;
      });
      res.send(page("What happens next", rows.join("") || "<p>Nobody has bought anything yet.</p>"));
    });
    app.post(
      "/control/:id/:what",
      wrap(async (req, res) => {
        const sub = String(req.params.id);
        const about = this.news.filter((event) => (event.data.object as { id: string }).id === sub);
        const { what } = req.params;
        if (what === "fails") await this.paymentFails(sub);
        if (what === "works") await this.paymentWorks(sub);
        if (what === "gives-up") await this.over(sub, "payment_failed");
        if (what === "passes") await this.periodPasses(sub);
        if (what === "again") for (let i = 0; i < 2; i += 1) await this.deliver(about[about.length - 1]);
        if (what === "late") await this.deliver({ ...about[0], id: id("evt") });
        res.redirect(303, "/control");
      })
    );
  }

  /** Listens on this computer only. */
  async start(port = 0): Promise<{ stop: () => Promise<void> }> {
    const server = this.app().listen(port, "127.0.0.1");
    await new Promise<void>((resolve, reject) => server.once("listening", resolve).once("error", reject));
    this.address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    return {
      stop: () =>
        new Promise((resolve) => {
          server.closeAllConnections();
          server.close(() => resolve());
        })
    };
  }
}

if (process.argv[1]?.endsWith("pretendPayments.ts")) {
  const service = new PretendPayments(process.env.HOOK ?? null);
  await service.start(Number(process.env.PORT ?? 15222));
  console.log(
    `Pretend payment service at ${service.address} (what happens next: ${service.address}/control). Settings for BuildFlow's server:`
  );
  for (const [name, value] of Object.entries(pretendSettings(service.address))) console.log(`${name}=${value}`);
}
