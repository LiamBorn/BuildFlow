/* =========================================================================
   The connection to Claude behind BuildFlow for Mac's voice (desktopAsk.ts).

   Uses the official Anthropic SDK (claude-opus-5). Mirrors email.ts: without a
   Claude credential (see aiConnection) it runs in "DEMO MODE" and the voice
   answers from the person's own inbox (desktopVoice.ts), so the whole flow works
   before any credential is added. The SDK is imported lazily so the server runs
   fine even if the package isn't installed until you go live.

   The website's own assistant ("Ask BuildFlow AI", and reading a schedule out of a
   photo) stood on this too until 2026-12-28; 09c9827 is the last commit that has it.
   ========================================================================= */
import { tradeProfileFor, type BusinessTypeId, type BootstrapPayload } from "@buildflow/shared";
import type Anthropic from "@anthropic-ai/sdk";

/* Claude Opus 5 — the current generation, and the same price per token as the Opus 4.8 this
   asked for before ($5/$25 per MTok). ANTHROPIC_MODEL still overrides it, so an operator can
   pin an older one or move to a cheaper tier without a deploy.

   Note for anyone changing this: the `thinking: { type: "adaptive" }` the voice sends is NOT
   optional decoration. On Opus 4.8 and 4.7, omitting `thinking` runs the request with thinking OFF;
   Opus 5 has it on by default. Setting it explicitly is what makes this behave the same
   whichever of the two the env var names. `budget_tokens` is rejected outright on both. */
const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5";
/** The model the Mac's voice asks. */
export const AI_MODEL = MODEL;

/**
 * How many questions a person may ask the Mac's voice (desktopAsk.ts) in an hour. Each one is a paid
 * call once credit is on the account. The bucket is per person and not per Mac, so a second way of
 * asking counts against the same allowance.
 */
export const AI_QUESTION_LIMIT = { bucket: "ai-ask", max: 40, windowMs: 60 * 60 * 1000 } as const;

/**
 * Where the calls go, read from the environment. There are two ways in:
 *
 * - The operator's own Anthropic credential (ANTHROPIC_API_KEY or ANTHROPIC_AUTH_TOKEN). The SDK
 *   reads it itself and calls Anthropic directly. It wins when present, because setting it is
 *   a deliberate choice to use that account.
 * - Replit AI Integrations ("Anthropic, Replit managed"). Replit hands the app
 *   AI_INTEGRATIONS_ANTHROPIC_API_KEY and AI_INTEGRATIONS_ANTHROPIC_BASE_URL — a key for
 *   Replit's endpoint and that endpoint's address — and bills the calls to the Replit
 *   account's credits. Both are needed: the key without its address would go to Anthropic,
 *   which does not know it.
 *
 * null when neither is configured, which is demo mode.
 */
export function aiConnection(
  env: NodeJS.ProcessEnv = process.env
): { via: "anthropic" | "replit"; options: { apiKey?: string; baseURL?: string } } | null {
  if (env.ANTHROPIC_API_KEY?.trim() || env.ANTHROPIC_AUTH_TOKEN?.trim()) return { via: "anthropic", options: {} };
  const apiKey = env.AI_INTEGRATIONS_ANTHROPIC_API_KEY?.trim();
  /* Replit's address ends in /v1, for clients that append only the endpoint. The Anthropic SDK
     appends /v1/messages itself, so with it left in, every request went to …/v1/v1/messages and
     came back 404 — on the published app, 2026-09-24, until this. */
  const baseURL = env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL?.trim().replace(/\/+$/, "").replace(/\/v1$/, "");
  if (apiKey && baseURL) return { via: "replit", options: { apiKey, baseURL } };
  return null;
}

/** The SDK's client class. A type only: the module itself is imported lazily, in aiClient. */
type AnthropicSdk = typeof Anthropic;

/**
 * A client on whichever connection aiConnection found, with the SDK it came from (for its error
 * classes), or null in demo mode. The SDK is imported here, lazily, so the server runs without it.
 */
export async function aiClient(): Promise<{ client: InstanceType<AnthropicSdk>; sdk: AnthropicSdk; via: "anthropic" | "replit" } | null> {
  const connection = aiConnection();
  if (!connection) return null;
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  return { client: new Anthropic(connection.options), sdk: Anthropic, via: connection.via };
}

/**
 * The refusal fallback, for a request that can take it, or null.
 *
 * Claude Opus 5 runs safety classifiers, and one can decline a request: HTTP 200 with
 * `stop_reason: "refusal"`, not an error. Anthropic's recommendation for this model is to opt into
 * server-side fallbacks, and `"default"` lets Anthropic pick the substitute by the refusal's category
 * (a cyber-category one goes to Claude Opus 4.8) instead of this code pinning a model that will one
 * day be retired. A declined request is then answered by the fallback inside the same call and the
 * same stream; a refusal that still comes back means the whole chain declined.
 *
 * Only on Anthropic's own API, and only for the models that have the classifiers. Fallbacks are a
 * Claude API feature: the Replit AI Integrations endpoint is a proxy that nothing here has seen pass
 * the beta through, and a 400 there would silence every voice answer. An ANTHROPIC_MODEL that names
 * an older model gets nothing to fall back from.
 */
export function refusalFallback(via: "anthropic" | "replit", model: string = MODEL): { betas: string[]; fallbacks: "default" } | null {
  if (via !== "anthropic") return null;
  if (!/^claude-(opus-5|fable-5|mythos-5)/.test(model)) return null;
  return { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
}

/**
 * What a failed call means for the person asking.
 *
 * - "not-connected": retrying will not help until the operator does something. The key is wrong or
 *   revoked (401), not allowed (403), the model is not available to the account (404; Replit's
 *   production endpoint answered exactly that for claude-opus-5 on 2026-09-25), or the account cannot
 *   pay (a 402 billing_error, or the 400 "Your credit balance is too low" this account answered the
 *   same day -- a plain invalid_request_error, whose message is the only thing that says so).
 *   This is demo mode, as much as having no key is.
 * - "aborted": we stopped it ourselves, because the person hung up.
 * - "unavailable": anything else -- overloaded, rate limited, a network failure. Worth another try.
 */
export function aiFailure(error: unknown, sdk: AnthropicSdk): "not-connected" | "aborted" | "unavailable" {
  if (error instanceof sdk.APIUserAbortError) return "aborted";
  if (error instanceof sdk.AuthenticationError || error instanceof sdk.PermissionDeniedError || error instanceof sdk.NotFoundError) {
    return "not-connected";
  }
  if (error instanceof sdk.APIError && (error.status === 402 || error.type === "billing_error")) return "not-connected";
  if (error instanceof sdk.BadRequestError && /credit balance/i.test(error.message)) return "not-connected";
  return "unavailable";
}

/**
 * A job's priority in the words the screen uses. The job panel names the stored High, Medium and
 * Normal as Mandatory, Medium and Low (2026-09-23), so an answer says "Mandatory" where the person
 * sees it.
 */
const PRIORITY_WORD: Record<string, string> = { High: "Mandatory", Medium: "Medium", Normal: "Low" };

/** Compact, model-friendly summary of the workspace the question is about. */
export function buildAiContext(data: BootstrapPayload): string {
  const lines: string[] = [];
  const cap = <T>(arr: T[] | undefined, n: number): T[] => (arr ?? []).slice(0, n);
  lines.push(`WORKSPACE SNAPSHOT (as of ${new Date().toISOString().slice(0, 10)})`);

  const projects = data.projects ?? [];
  lines.push(`\nProjects (${projects.length}):`);
  for (const p of cap(projects, 12)) {
    lines.push(
      `- ${p.name} — ${p.type}, ${p.percentComplete}% complete, ${p.scheduleHealth}, status ${p.status}, target ${p.targetCompletion}`
    );
  }

  const crews = data.crews ?? [];
  lines.push(`\nCrews (${crews.length}):`);
  for (const c of cap(crews, 12)) {
    lines.push(`- ${c.name} — ${c.specialty}, lead ${c.lead}, size ${c.size}, utilization ${c.utilization}%, status ${c.status}`);
  }

  const jobs = data.jobs ?? [];
  const atRisk = jobs.filter((j) => ["At Risk", "DelayIQed", "On Site"].includes(j.status) || j.materialsStatus === "Missing");
  lines.push(`\nJobs: ${jobs.length} total; ${atRisk.length} at-risk/delayIQed/waiting-on-materials.`);
  for (const j of cap(atRisk, 10)) {
    lines.push(
      `- ${j.name} (${j.phase}) — status ${j.status}, priority ${PRIORITY_WORD[j.priority] ?? j.priority}, materials ${j.materialsStatus}, ${j.startDate}→${j.endDate}`
    );
  }

  const delayIQs = data.delayIQs ?? [];
  if (delayIQs.length) {
    lines.push(`\nOpen delayIQs (${delayIQs.length}):`);
    for (const d of cap(delayIQs, 8)) {
      lines.push(
        `- ${(d as { title?: string; reason?: string }).title ?? (d as { reason?: string }).reason ?? "DelayIQ"} — ${(d as { days?: number }).days ?? "?"} day(s), ${(d as { severity?: string }).severity ?? ""} ${(d as { description?: string }).description ?? ""}`.trim()
      );
    }
  }

  const materials = data.materials ?? [];
  const needMaterials = materials.filter((m) => {
    const status = (m as { status?: string; readiness?: number }).status;
    return status && status !== "Ready" && status !== "Delivered";
  });
  if (needMaterials.length) {
    lines.push(`\nMaterials needing attention (${needMaterials.length}):`);
    for (const m of cap(needMaterials, 8)) {
      lines.push(`- ${(m as { name?: string }).name ?? "Material"} — ${(m as { status?: string }).status ?? ""}`.trim());
    }
  }

  const weather = data.weatherAlerts ?? [];
  if (weather.length) {
    lines.push(`\nWeather alerts (${weather.length}):`);
    for (const w of cap(weather, 5)) {
      lines.push(`- ${(w as { title?: string; summary?: string }).title ?? (w as { summary?: string }).summary ?? "Weather alert"}`);
    }
  }

  return lines.join("\n");
}

/**
 * The trade the customer runs, as a paragraph for a system prompt, so answers use the trade's own
 * vocabulary and constraints (plant slots for asphalt, pour cards for concrete, dry-in windows for
 * roofing) instead of generic construction talk. Empty when the workspace has no trade.
 */
export function tradeContext(businessType: BusinessTypeId | "" | undefined): string {
  const profile = tradeProfileFor(businessType ?? "");
  if (!profile) return "";
  return `TRADE: ${profile.aiContext}
The crews this business fields: ${profile.crewTypes.join(", ")}. Its production phases run: ${profile.phases.join(" → ")}. The ways it typically loses days: ${profile.delayIQCategories.join("; ")}. Weather rule it plans around: ${profile.weather.rule} Use this trade's units (${profile.materialUnits.join(", ")}) and terms when they fit the question.`;
}

/* Boot-time status line, logged once at startup (like reportMailStatus). */
export function reportAiStatus(): void {
  const connection = aiConnection();
  if (connection?.via === "replit") {
    console.log(
      `🎙️  BuildFlow for Mac's voice: LIVE — questions go to Claude (${MODEL}) through Replit AI Integrations, billed to the Replit account's credits.`
    );
  } else if (connection) {
    console.log(`🎙️  BuildFlow for Mac's voice: LIVE — questions go to Claude (${MODEL}) on this server's own Anthropic credential.`);
  } else {
    console.warn(
      "🎙️  BuildFlow for Mac's voice: DEMO MODE — no Claude credential, so it answers from the person's own inbox. On Replit, enable AI Integrations for Anthropic; elsewhere, set ANTHROPIC_API_KEY in server/.env."
    );
  }
}
