/* The landing page hidden (landing/landingVisibility.ts): its address opens the program, and leaving
   the program reaches the login form. Nothing is deleted, so with the switch unset it still shows. */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { installAppHarness, state } from "../test/appHarness";
import { bootstrapFixture } from "../test/fixture";

const landing = () => screen.queryByRole("button", { name: /^Login from welcome navigation$/ });
const program = () => screen.findByLabelText("Search BuildFlow");

describe("the landing page, hidden", () => {
  installAppHarness();
  beforeEach(() => {
    vi.stubEnv("VITE_LANDING_PAGE", "off");
    state.bootstrapPayload = { ...bootstrapFixture, onboardingCompletedAt: "2026-06-01T00:00:00.000Z" };
    window.history.replaceState(null, "", "/");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    window.history.replaceState(null, "", "/");
  });

  it("opens the Dashboard and never shows the landing page on the way", async () => {
    render(<App />);
    expect(landing()).toBeNull();
    expect(screen.getByRole("status", { name: "Loading your dashboard" })).toBeInTheDocument();
    await program();
    expect(await screen.findByRole("heading", { name: "Pending Approvals" })).toBeInTheDocument();
    expect(landing()).toBeNull();
  });

  it("opens the page a schedule link names", async () => {
    window.history.replaceState(null, "", "/#schedule/month");
    render(<App />);
    await program();
    await waitFor(() => expect(window.location.hash).toMatch(/^#schedule\/month/));
    expect(screen.queryByRole("heading", { name: "Pending Approvals" })).toBeNull();
  });

  it("keeps sign-up at its own address, and going back from it opens the program", async () => {
    window.history.replaceState(null, "", "/#create-account");
    render(<App />);
    await screen.findByRole("heading", { name: "Let's start with you." });
    act(() => {
      window.history.replaceState(null, "", "/");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    await program();
  });

  it("sends a workspace that is not set up yet to its onboarding", async () => {
    state.bootstrapPayload = { ...bootstrapFixture, onboardingCompletedAt: undefined };
    render(<App />);
    await waitFor(() => expect(window.location.hash).toBe("#business-type"));
    await waitFor(() => expect(screen.queryByRole("status", { name: "Loading your dashboard" })).toBeNull());
    expect(landing()).toBeNull();
  });

  it("still shows the landing page with the switch unset", async () => {
    vi.stubEnv("VITE_LANDING_PAGE", "");
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: /^Login from welcome navigation$/ }));
    expect(await screen.findByRole("heading", { name: "Welcome back." })).toBeInTheDocument();
  });
});
