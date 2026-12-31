/**
 * The second step on the way in: after a password, after Google or Microsoft, after a new password, and for somebody who has lost
 * the phone. What the server lets through is server/test/sign-in.test.ts; here it is what the page asks and says.
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../api";
import * as securityApi from "../settings/securityApi";
import { LoginPage } from "./LoginPage";
import { LostPhonePage } from "./LostPhonePage";
import { ResetPasswordPage } from "./ResetPasswordPage";

vi.mock("../api", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  fetchOauthStatus: vi.fn(async () => ({ providers: { google: false, microsoft: false } }))
}));
vi.mock("../settings/securityApi", () => ({
  fetchSecondStep: vi.fn(),
  sendSecondStep: vi.fn(),
  askLostPhone: vi.fn(),
  startLostPhone: vi.fn(),
  stopLostPhoneByMail: vi.fn()
}));
const server = vi.mocked(securityApi);
const needsCode = () => new ApiError("One more step.", 401, undefined, "second_step");
const over = () => new ApiError("That took too long. Sign in again.", 401, undefined, "second_step_over");
const wrong = () => new ApiError("That code isn't right.", 400, "code", "wrong_code");
const at = (url: string) => window.history.replaceState(null, "", url);
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  at("/#create-account");
  server.fetchSecondStep.mockResolvedValue({ lostPhoneReadyAt: null });
  server.sendSecondStep.mockResolvedValue({} as never);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  at("/");
});

const login = (over: Partial<Parameters<typeof LoginPage>[0]> = {}) => {
  const props = {
    onBack: vi.fn(),
    onLoginSubmit: vi.fn(async () => Promise.reject(needsCode())),
    onSecondStep: vi.fn(async () => undefined),
    onSwitchToSignup: vi.fn(),
    ...over
  };
  render(<LoginPage {...props} />);
  return props;
};
const withPassword = async () => {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "sam@test.example" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Paver-Street-19" } });
  press("Sign in");
  return screen.findByLabelText("Code from your phone");
};

describe("the second step", () => {
  it("comes after the password, takes six numbers and opens the workspace", async () => {
    const { onSecondStep } = login();
    const field = await withPassword();
    expect(screen.getByRole("heading", { name: "One more step." })).toBeInTheDocument();
    expect(field).toHaveAttribute("autocomplete", "one-time-code");
    expect(field).toHaveFocus();
    press("Sign in");
    expect(screen.getByRole("alert")).toHaveTextContent("Type all 6 numbers.");
    expect(server.sendSecondStep).not.toHaveBeenCalled();
    // pasted out of an app that writes a space in the middle
    fireEvent.change(field, { target: { value: "123 456" } });
    expect(field).toHaveValue("123456");
    press("Sign in");
    await waitFor(() => expect(onSecondStep).toHaveBeenCalledTimes(1));
    expect(server.sendSecondStep).toHaveBeenCalledWith("123456");
  });

  it("empties the boxes after a wrong code and opens nothing", async () => {
    server.sendSecondStep.mockRejectedValueOnce(wrong());
    const { onSecondStep } = login();
    const field = await withPassword();
    fireEvent.change(field, { target: { value: "111111" } });
    press("Sign in");
    expect(await screen.findByRole("alert")).toHaveTextContent("That code isn't right.");
    expect(field).toHaveValue("");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(onSecondStep).not.toHaveBeenCalled();
  });

  it("takes a spare code instead, with its letters", async () => {
    login();
    await withPassword();
    press("Use a spare code");
    fireEvent.change(screen.getByLabelText("Spare code"), { target: { value: "ABCDE-FGHJK" } });
    press("Sign in");
    await waitFor(() => expect(server.sendSecondStep).toHaveBeenCalledWith("ABCDE-FGHJK"));
  });

  it("goes back to the password when it took too long, and says why", async () => {
    server.sendSecondStep.mockRejectedValueOnce(over());
    login();
    fireEvent.change(await withPassword(), { target: { value: "123456" } });
    press("Sign in");
    expect(await screen.findByRole("heading", { name: "Welcome back." })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("That took too long. Sign in again.");
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("is there at once on the way back from Google, and a reload is an ordinary visit", async () => {
    at("/?oauth=second-step#create-account");
    login();
    expect(screen.getByLabelText("Code from your phone")).toBeInTheDocument();
    await waitFor(() => expect(window.location.search).toBe(""));
    expect(window.location.hash).toBe("#create-account");
  });

  it("comes after choosing a new password too", async () => {
    at("/#reset-password?token=tok-1");
    const onSecondStep = vi.fn(async () => undefined);
    render(<ResetPasswordPage onBack={vi.fn()} onReset={vi.fn(async () => Promise.reject(needsCode()))} onSecondStep={onSecondStep} />);
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "Paver-Street-19" } });
    press("Save password and sign in");
    fireEvent.change(await screen.findByLabelText("Code from your phone"), { target: { value: "123456" } });
    press("Sign in");
    await waitFor(() => expect(onSecondStep).toHaveBeenCalled());
  });

  it("sends the link of the slow way in only when asked, and says what it does", async () => {
    server.askLostPhone.mockResolvedValue({ lostPhoneReadyAt: null });
    login();
    await withPassword();
    press("I have neither");
    expect(screen.getByText(/That starts 3 days/)).toBeInTheDocument();
    expect(server.askLostPhone).not.toHaveBeenCalled();
    press("Send me the link");
    expect(await screen.findByText(/The link is on its way/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send me the link" })).toBeNull();
  });

  it("says when the three days are over instead of sending another link", async () => {
    server.fetchSecondStep.mockResolvedValue({ lostPhoneReadyAt: "2026-06-19T12:00:00.000Z" });
    login();
    await withPassword();
    press("I have neither");
    expect(await screen.findByText(/The 3 days are running/)).toHaveTextContent("Friday, June 19");
    expect(screen.queryByRole("button", { name: "Send me the link" })).toBeNull();
  });
});

describe("arriving at the sign-in page", () => {
  it("says so to somebody who was signed out from another device", async () => {
    at("/?signed-out=1#create-account");
    login();
    expect(screen.getByRole("alert")).toHaveTextContent("You were signed out");
    await waitFor(() => expect(window.location.search).toBe(""));
  });

  it("opens on a new password from the button in the mails", () => {
    at("/#create-account?forgot");
    login();
    expect(screen.getByRole("heading", { name: "Reset your password." })).toBeInTheDocument();
  });
});

describe("the links in the mails about a lost phone", () => {
  it("start the three days only when the button is pressed", async () => {
    at("/#lost-phone?do=start&token=tok-7");
    server.startLostPhone.mockResolvedValue({ lostPhoneReadyAt: "2026-06-19T12:00:00.000Z" });
    render(<LostPhonePage onLogin={vi.fn()} />);
    expect(server.startLostPhone, "some mail programs open every link by themselves").not.toHaveBeenCalled();
    press("Start the 3 days");
    expect(await screen.findByRole("heading", { name: "The 3 days have started." })).toBeInTheDocument();
    expect(server.startLostPhone).toHaveBeenCalledWith("tok-7");
    expect(screen.getByRole("status")).toHaveTextContent("Friday, June 19");
  });

  it("stop them, and say what else to do", async () => {
    at("/#lost-phone?do=stop&token=tok-8");
    server.stopLostPhoneByMail.mockResolvedValue({ ok: true });
    render(<LostPhonePage onLogin={vi.fn()} />);
    press("Stop it");
    expect(await screen.findByRole("heading", { name: "Stopped." })).toBeInTheDocument();
    expect(server.stopLostPhoneByMail).toHaveBeenCalledWith("tok-8");
    expect(screen.getByRole("status")).toHaveTextContent("Choose a new password");
  });

  it("say so when the link is used up or came without its key", async () => {
    at("/#lost-phone?do=start&token=old");
    server.startLostPhone.mockRejectedValue(new ApiError("That link has been used or has expired.", 400, undefined, "token_invalid"));
    const page = render(<LostPhonePage onLogin={vi.fn()} />);
    press("Start the 3 days");
    expect(await screen.findByRole("heading", { name: "That link didn't work." })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("used or has expired");
    page.unmount();
    at("/#lost-phone");
    render(<LostPhonePage onLogin={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Start the 3 days" })).toBeNull();
  });
});
