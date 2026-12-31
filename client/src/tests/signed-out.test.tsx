/**
 * Signed out from another device while the program is open: the sign-in page, not somebody else's workspace. Until 2026-12-31 the
 * program opened the shared demo by itself then, which looks like all your work is gone.
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type * as Visibility from "../landing/landingVisibility";

vi.mock("../landing/landingVisibility", async (original) => {
  const real = await original<typeof Visibility>();
  return { ...real, landingHidden: vi.fn(real.landingHidden) };
});
import App from "../App";
import { landingHidden } from "../landing/landingVisibility";
import { ASK_EVERY_MS, askNowAndThen, forgetSignedIn, noteSignedOut, onSignedOut, rememberSignedIn, signedOutPage } from "../signedOut";
import { bootstrapFixture } from "../test/fixture";
import { enterDashboard, installAppHarness, respondToBuildflowApi, state } from "../test/appHarness";

describe("signed out from another device", () => {
  installAppHarness();
  afterEach(() => {
    vi.mocked(landingHidden).mockReset().mockReturnValue(false);
    vi.restoreAllMocks();
  });

  const signedInAs = (account: { email: string; emailVerifiedAt: string | null } | null) => {
    state.bootstrapPayload = { ...bootstrapFixture, account } as typeof bootstrapFixture;
  };
  const withSession = (alive: () => boolean) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes("/api/auth/me") && !alive()
          ? new Response(JSON.stringify({ error: "Not authenticated." }), { status: 401 })
          : respondToBuildflowApi(input)
      )
    );

  it("goes to the sign-in page, once the server confirms it", async () => {
    signedInAs({ email: "sam@test.example", emailVerifiedAt: null });
    let alive = true;
    withSession(() => alive);
    const open = vi.spyOn(signedOutPage, "open").mockImplementation(() => undefined);
    render(<App />);
    await enterDashboard();
    // a single refusal with a session that still holds sends nobody away
    act(noteSignedOut);
    await act(async () => new Promise((done) => setTimeout(done, 50)));
    expect(open).not.toHaveBeenCalled();
    alive = false;
    act(noteSignedOut);
    act(noteSignedOut);
    await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
  });

  it("is asked every half minute, and on coming back to the window, but not while nobody can see it", () => {
    vi.useFakeTimers();
    const asked = vi.fn();
    const stopHearing = onSignedOut(asked);
    const stop = askNowAndThen();
    const hidden = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    vi.advanceTimersByTime(ASK_EVERY_MS * 3);
    expect(asked).not.toHaveBeenCalled();
    hidden.mockReturnValue("visible");
    // both say that somebody is back: one question
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
    expect(asked).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(ASK_EVERY_MS);
    expect(asked).toHaveBeenCalledTimes(2);
    stop();
    vi.advanceTimersByTime(ASK_EVERY_MS * 2);
    expect(asked).toHaveBeenCalledTimes(2);
    stopHearing();
    vi.useRealTimers();
  });

  /** No session until the demo's is made, as for anybody who opens the address without a cookie. */
  const withoutSession = () => {
    let demo = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/auth/demo")) demo = true;
        if (url.includes("/api/bootstrap") && !demo)
          return new Response(JSON.stringify({ error: "Please sign in to continue." }), { status: 401 });
        return respondToBuildflowApi(input);
      })
    );
  };

  it("shows the sign-in page after a reload too, once", async () => {
    vi.mocked(landingHidden).mockReturnValue(true);
    rememberSignedIn();
    withoutSession();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Welcome back." })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("You were signed out");
    expect(forgetSignedIn(), "the next visit is an ordinary one").toBe(false);
  });

  it("doesn't put the demo's failure over a sign-in that overtook it", async () => {
    signedInAs({ email: "sam@test.example", emailVerifiedAt: null });
    let refuseFirst = () => {};
    const first = new Promise<Response>((answer) => {
      refuseFirst = () => answer(new Response(JSON.stringify({ error: "Something about the demo" }), { status: 403 }));
    });
    let asked = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes("/api/bootstrap") && ++asked === 1 ? first : respondToBuildflowApi(input)
      )
    );
    window.history.replaceState(null, "", "/?signed-out=1#create-account");
    render(<App />);
    fireEvent.change(await screen.findByLabelText("Email"), { target: { value: "sam@test.example" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Road-Base-Course-9" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByLabelText("Search BuildFlow")).toBeInTheDocument();
    refuseFirst();
    await act(async () => new Promise((done) => setTimeout(done, 50)));
    expect(screen.queryByText("Something about the demo")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Search BuildFlow")).toBeInTheDocument();
  });

  it("still opens the demo for somebody who never signed in here", async () => {
    vi.mocked(landingHidden).mockReturnValue(true);
    withoutSession();
    render(<App />);
    expect(await screen.findByLabelText("Search BuildFlow")).toBeInTheDocument();
  });

  it("leaves a link from a mail alone", async () => {
    vi.mocked(landingHidden).mockReturnValue(true);
    window.history.replaceState(null, "", "/#reset-password?token=tok-1");
    rememberSignedIn();
    withoutSession();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Choose a new password." })).toBeInTheDocument();
    expect(window.location.hash).toBe("#reset-password?token=tok-1");
  });

  it("opens the lost-phone page from the mail's link, signed in or not", async () => {
    window.history.replaceState(null, "", "/#lost-phone?do=stop&token=tok-9");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Stop this?" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Welcome" }), "the site's own bar would lie over it").not.toBeInTheDocument();
  });
});
