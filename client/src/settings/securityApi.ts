import type { SecondStepWaiting, SecurityStatus } from "@buildflow/shared";
import { apiRequest, type AuthSession } from "../api";

const send = <T>(url: string, body: object = {}) => apiRequest<T>(url, { method: "POST", body: JSON.stringify(body) });
const remove = <T>(url: string) => apiRequest<T>(url, { method: "DELETE" });
type After = { status: SecurityStatus };

/* Settings › Security. `proof` is the password, or a code for a login without one. */
export const fetchSecurity = () => apiRequest<SecurityStatus>("/api/me/security");
export const startTwoStep = (proof: string) => send<{ key: string; uri: string }>("/api/me/security/two-step/start", { proof });
export const confirmTwoStep = (code: string) => send<After & { backupCodes: string[] }>("/api/me/security/two-step/confirm", { code });
export const stopTwoStep = (proof: string) => send<After>("/api/me/security/two-step/off", { proof });
export const newSpareCodes = (proof: string) => send<After & { backupCodes: string[] }>("/api/me/security/backup-codes", { proof });
export const changePassword = (proof: string, password: string) => send<After>("/api/me/security/password", { proof, password });
export const stopLostPhone = () => send<After>("/api/me/security/lost-phone/stop");
export const signOutDevice = (id: string) => remove<After & { signedOut: number }>(`/api/me/security/devices/${encodeURIComponent(id)}`);
export const signOutOthers = () => remove<After & { signedOut: number }>("/api/me/security/devices");

/* Between the first step and the second: no session yet. */
export const fetchSecondStep = () => apiRequest<SecondStepWaiting>("/api/auth/second-step");
export const sendSecondStep = (code: string) => send<AuthSession>("/api/auth/second-step", { code });
export const askLostPhone = () => send<SecondStepWaiting>("/api/auth/second-step/lost");

/* From the mails about a lost phone. */
export const startLostPhone = (token: string) => send<{ lostPhoneReadyAt: string }>("/api/auth/lost-phone/start", { token });
export const stopLostPhoneByMail = (token: string) => send<{ ok: true }>("/api/auth/lost-phone/stop", { token });
