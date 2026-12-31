import type { OnboardingProductId, PaidPlanId, PaymentReturn, PlanPeriod, PlanStanding } from "@buildflow/shared";
import { apiRequest } from "../api";

/** The payment page's address, or done without one, or why it can't be bought. */
export type PlanAnswer = { url?: string; configured?: boolean; message?: string; done?: boolean; standing?: PlanStanding };

const post = <T>(what: string, body: object) =>
  apiRequest<T>(`/api/billing/${what}`, { method: "POST", body: JSON.stringify({ ...body, origin: window.location.origin }) });

export const pickPlan = (want: "free" | PaidPlanId | OnboardingProductId, how: { period?: PlanPeriod; people?: number } = {}) =>
  post<PlanAnswer>("pick", { want, ...how });
export const endPlan = (what: "plan" | OnboardingProductId) => post<PlanAnswer>("end", { what });
export const keepPlan = (what: "plan" | OnboardingProductId) => post<PlanAnswer>("keep", { what });
export const openBills = () => post<PlanAnswer>("portal", {});
export const askWhatHappened = () => post<PaymentReturn>("return", {});
