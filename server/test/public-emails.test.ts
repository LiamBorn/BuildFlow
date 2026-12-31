/**
 * The emails somebody gets who only filled in a form on the public site: joining the waitlist, the
 * day BuildFlow opens, the updates list, and a message to us. They may promise only what happens.
 */
import { describe, expect, it } from "vitest";
import { contactSalesThankYouEmail, updatesSubscriptionEmail, waitlistConfirmationEmail, waitlistLaunchEmail } from "../src/email.js";

const SITE = "https://site.test";
const lead = {
  name: "Dana <b>Brooks</b>",
  email: "dana@crew.test",
  company: "Brooks & Sons",
  teamSize: "6 – 15",
  interest: "A question about BuildFlow",
  message: "Do you do <i>paving</i>?"
};
const emails = {
  "joining the waitlist": waitlistConfirmationEmail(SITE),
  "the day it opens": waitlistLaunchEmail(SITE),
  "the updates list": updatesSubscriptionEmail(SITE),
  "a message to us": contactSalesThankYouEmail(lead as Parameters<typeof contactSalesThankYouEmail>[0])
};

/** What these emails used to say, and nothing in BuildFlow does. */
const INVENTED =
  /early access|founding|pricing|specialist|business day|within (?:one|\d+)|unsubscribe from any|AI-powered|real.?time|command center|🎉|🚀/i;

describe("the emails of the public site", () => {
  it.each(Object.entries(emails))("%s: promises nothing that isn't there", (_, email) => {
    for (const part of [email.subject, email.text, email.html]) expect(part).not.toMatch(INVENTED);
  });

  it.each(Object.entries(emails))("%s: says the same with and without pictures, at the site's own address", (_, email) => {
    expect(`${email.text}${email.html}`).not.toContain("buildflow.com");
    const links = [...email.html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
    for (const link of links) {
      expect(link.startsWith(SITE)).toBe(true);
      expect(email.text).toContain(link);
    }
  });

  it("says before the launch that it isn't open yet, and names no day", () => {
    const { text } = emails["joining the waitlist"];
    expect(text).toContain("It isn't open yet");
    expect(text).not.toMatch(/\b20\d\d\b|January|February|March|April|May |June|July|August|September|October|November|December/);
  });

  it("shows what somebody wrote as text, not as a page", () => {
    const { html } = emails["a message to us"];
    expect(html).toContain("&lt;i&gt;paving");
    expect(html).not.toMatch(/<b>Brooks|<i>paving/);
  });
});
