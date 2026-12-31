/**
 * Settings › Security: what it asks before it changes something, what it shows once, and what it never offers. The server's side of
 * every button is server/test/sign-in.test.ts.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { squareCodePath, type SecurityStatus } from "@buildflow/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../api";
import { SecurityPane } from "./SecurityPane";
import * as securityApi from "./securityApi";

vi.mock("./securityApi", () => ({
  fetchSecurity: vi.fn(),
  startTwoStep: vi.fn(),
  confirmTwoStep: vi.fn(),
  stopTwoStep: vi.fn(),
  newSpareCodes: vi.fn(),
  changePassword: vi.fn(),
  stopLostPhone: vi.fn(),
  signOutDevice: vi.fn(),
  signOutOthers: vi.fn()
}));
const server = vi.mocked(securityApi);

// the clock stands at 2026-06-16 12:00 (test/setup.ts)
const thisMac = {
  id: "d1",
  thisOne: true,
  browser: "Safari",
  system: "Mac",
  kind: "computer" as const,
  signedInAt: "2026-06-10T09:00:00.000Z",
  lastUsedAt: "2026-06-16T09:00:00.000Z"
};
const phone = {
  id: "d2",
  thisOne: false,
  browser: "Safari",
  system: "iPhone",
  kind: "phone" as const,
  signedInAt: "2026-06-01T09:00:00.000Z",
  lastUsedAt: "2026-06-13T09:00:00.000Z"
};
const status = (over: Partial<SecurityStatus> = {}, twoStep: Partial<SecurityStatus["twoStep"]> = {}): SecurityStatus => ({
  demo: false,
  email: "sam@test.example",
  proof: "password",
  provider: null,
  password: { has: true, changedAt: "2026-02-01T09:00:00.000Z" },
  twoStep: { on: false, since: null, backupCodesLeft: 0, keyLocked: true, lostPhoneReadyAt: null, ...twoStep },
  devices: [thisMac, phone],
  macs: 0,
  ...over
});
const on = { on: true, since: "2026-06-16T10:00:00.000Z", backupCodesLeft: 8 };
const CODES = ["AAAAA-11111", "BBBBB-22222", "CCCCC-33333", "DDDDD-44444", "EEEEE-55555", "FFFFF-66666", "GGGGG-77777", "HHHHH-88888"];
const URI = "otpauth://totp/BuildFlow:sam%40test.example?secret=JBSWY3DPEHPK3PXP&issuer=BuildFlow";

const openPane = async (first: SecurityStatus) => {
  server.fetchSecurity.mockResolvedValue(first);
  const openView = vi.fn();
  const page = render(<SecurityPane openView={openView} />);
  await screen.findByText("Two-step sign-in");
  return { ...page, openView };
};
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const theSwitch = () => screen.getByRole("switch", { name: "Two-step sign-in" });
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

describe("two-step sign-in", () => {
  it("asks for the password, shows the square and the key, and counts only once a code is right", async () => {
    const { container } = await openPane(status());
    expect(theSwitch()).toHaveAttribute("aria-checked", "false");
    fireEvent.click(theSwitch());
    expect(screen.getByLabelText("Your password")).toHaveFocus();
    press("Continue");
    expect(screen.getByRole("alert")).toHaveTextContent("Type your password.");
    expect(server.startTwoStep).not.toHaveBeenCalled();

    server.startTwoStep.mockResolvedValue({ key: "JBSWY3DPEHPK3PXP", uri: URI });
    type("Your password", "Paver-Street-19");
    press("Continue");
    const square = await screen.findByRole("img", { name: "Square code for your phone app" });
    expect(server.startTwoStep).toHaveBeenCalledWith("Paver-Street-19");
    expect(square.querySelector("path")).toHaveAttribute("d", squareCodePath(URI).path);
    expect(screen.getByText("JBSW Y3DP EHPK 3PXP")).toBeInTheDocument();
    expect(theSwitch(), "scanning alone turns nothing on").toHaveAttribute("aria-checked", "false");

    server.confirmTwoStep.mockRejectedValueOnce(new ApiError("That code isn't right.", 400, "code", "wrong_code"));
    type("Then type the 6 numbers it shows.", "111111");
    press("Turn it on");
    expect(await screen.findByRole("alert")).toHaveTextContent("That code isn't right.");
    expect(theSwitch()).toHaveAttribute("aria-checked", "false");

    server.confirmTwoStep.mockResolvedValueOnce({ backupCodes: CODES, status: status({}, on) });
    type("Then type the 6 numbers it shows.", "123456");
    press("Turn it on");
    expect(await screen.findByText(/You see them only now/)).toBeInTheDocument();
    expect(theSwitch()).toHaveAttribute("aria-checked", "true");
    expect([...container.querySelectorAll(".sec-codes li")].map((li) => li.textContent)).toEqual(CODES);
    expect(screen.queryByText("JBSW Y3DP EHPK 3PXP"), "the key is gone with the square").toBeNull();

    press("I've kept them");
    expect(container.textContent).not.toContain(CODES[0]);
    expect(screen.getByText(/^8 left/)).toBeInTheDocument();
  });

  it("asks before turning off, and a wrong password changes nothing", async () => {
    await openPane(status({}, on));
    fireEvent.click(theSwitch());
    expect(server.stopTwoStep).not.toHaveBeenCalled();
    server.stopTwoStep.mockRejectedValueOnce(new ApiError("That password isn't right.", 400, "proof", "wrong_password"));
    type("Your password", "wrong");
    press("Turn it off");
    expect(await screen.findByRole("alert")).toHaveTextContent("That password isn't right.");
    expect(theSwitch()).toHaveAttribute("aria-checked", "true");
    server.stopTwoStep.mockResolvedValueOnce({ status: status() });
    type("Your password", "Paver-Street-19");
    press("Turn it off");
    expect(await screen.findByText("Two-step sign-in is off.")).toBeInTheDocument();
    expect(theSwitch()).toHaveAttribute("aria-checked", "false");
  });

  it("makes new spare codes, after saying the old ones stop", async () => {
    await openPane(status({}, { ...on, backupCodesLeft: 1 }));
    press("Make new ones");
    const form = screen.getByRole("form", { name: "Make 8 new spare codes?" });
    expect(form).toHaveTextContent("The ones you have now stop working.");
    server.newSpareCodes.mockResolvedValue({ backupCodes: CODES, status: status({}, on) });
    type("Your password", "Paver-Street-19");
    fireEvent.click(within(form).getByRole("button", { name: "Make new ones" }));
    expect(await screen.findByText(CODES[7])).toBeInTheDocument();
  });

  it("asks somebody without a password for a code, or to sign in with Google again", async () => {
    const google = { provider: "google" as const, password: { has: false, changedAt: null } };
    await openPane(status({ ...google, proof: "code" }, on));
    expect(screen.getByText("You sign in with Google, so you have none.")).toBeInTheDocument();
    fireEvent.click(theSwitch());
    expect(screen.getByLabelText("A code from your phone, or a spare code")).toBeInTheDocument();
    cleanup();
    await openPane(status({ ...google, proof: "sign-in-again" }));
    fireEvent.click(theSwitch());
    expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Your password")).toBeNull();
  });

  it("says when the server can't lock the key, and only then", async () => {
    await openPane(status({}, on));
    expect(screen.queryByText(/without a lock/)).toBeNull();
    cleanup();
    await openPane(status({}, { ...on, keyLocked: false }));
    expect(screen.getByText(/without a lock/)).toBeInTheDocument();
  });

  it("shows that somebody started the slow way in, and stops it", async () => {
    await openPane(status({}, { ...on, lostPhoneReadyAt: "2026-06-19T12:00:00.000Z" }));
    expect(screen.getByText("Somebody said they lost your phone")).toBeInTheDocument();
    server.stopLostPhone.mockResolvedValue({ status: status({}, on) });
    press("Stop it");
    await waitFor(() => expect(screen.queryByText("Somebody said they lost your phone")).toBeNull());
  });
});

describe("the password", () => {
  it("wants the old one and a good new one, and says what else happens", async () => {
    await openPane(status());
    expect(screen.getByText("Changed 4 months ago")).toBeInTheDocument();
    press("Change");
    const form = screen.getByRole("form", { name: "Change password" });
    expect(form).toHaveTextContent("Your other devices are signed out");
    press("Change password");
    expect(screen.getAllByRole("alert").map((el) => el.textContent)).toEqual([
      "Type your password.",
      expect.stringContaining("at least 8 characters")
    ]);
    expect(server.changePassword).not.toHaveBeenCalled();
    type("Your password", "Paver-Street-19");
    type("New password", "Harborview-Deck-Pour");
    server.changePassword.mockResolvedValue({ status: status({ devices: [thisMac] }) });
    press("Change password");
    expect(await screen.findByText(/Your password is changed/)).toBeInTheDocument();
    expect(server.changePassword).toHaveBeenCalledWith("Paver-Street-19", "Harborview-Deck-Pour");
    expect(screen.getByRole("heading", { name: "Signed in on 1 device" })).toBeInTheDocument();
  });
});

describe("the devices", () => {
  it("are named in plain words, with no sign-out for the one in use", async () => {
    await openPane(status());
    expect(screen.getByRole("heading", { name: "Signed in on 2 devices" })).toBeInTheDocument();
    expect(screen.getByText("Safari on a Mac")).toBeInTheDocument();
    expect(screen.getByText("This one")).toBeInTheDocument();
    expect(screen.getByText(/^Last used 3 days ago/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Sign out Safari/ })).toHaveLength(1);
  });

  it("can be signed out one at a time, or all the others at once", async () => {
    await openPane(status());
    server.signOutDevice.mockResolvedValue({ signedOut: 1, status: status({ devices: [thisMac] }) });
    press("Sign out Safari on an iPhone");
    expect(await screen.findByText("That device is signed out.")).toBeInTheDocument();
    expect(server.signOutDevice).toHaveBeenCalledWith("d2");
    expect(screen.queryByRole("button", { name: "Sign out the others" }), "nobody left to sign out").toBeNull();
    cleanup();
    await openPane(status({ devices: [thisMac, phone, { ...phone, id: "d3" }] }));
    server.signOutOthers.mockResolvedValue({ signedOut: 2, status: status({ devices: [thisMac] }) });
    press("Sign out the others");
    expect(await screen.findByText("2 devices are signed out.")).toBeInTheDocument();
  });

  it("send you to Devices for the Macs", async () => {
    const { openView } = await openPane(status({ macs: 1 }));
    expect(screen.getByText(/^1 Mac is connected/)).toBeInTheDocument();
    press("Open Devices");
    expect(openView).toHaveBeenCalledWith("devices");
  });
});

describe("the shared demo login", () => {
  it("shows the page and lets nobody change anything", async () => {
    await openPane(status({ demo: true, devices: [thisMac] }));
    expect(screen.getByText(/This is the shared demo login/)).toBeInTheDocument();
    expect(theSwitch()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Change" })).toBeDisabled();
    expect(screen.queryByText(/Signed in on/), "other visitors' devices are nobody's business").toBeNull();
  });
});

it("says so when the page can't be loaded, and tries again", async () => {
  server.fetchSecurity.mockRejectedValueOnce(new Error("Could not reach the BuildFlow API."));
  render(<SecurityPane openView={vi.fn()} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach");
  server.fetchSecurity.mockResolvedValue(status());
  press("Try again");
  expect(await screen.findByText("Two-step sign-in")).toBeInTheDocument();
});
