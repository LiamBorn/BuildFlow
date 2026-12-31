/** The mails about somebody's sign-in. Each says what happened, where, and what to do if it wasn't them. */
import { LOST_PHONE_DAYS } from "@buildflow/shared";
import { accountEmailShell } from "../../email.js";

const NOT_YOU = "If it wasn't you, somebody else is in your account: choose a new password now. That signs out every device.";
/** The sign-in page, open on "Forgot password?" (client: onboarding/arrival.ts). */
const newPassword = (origin: string) => `${origin}/#create-account?forgot`;

export const passwordChangedMail = (origin: string, device: string) => ({
  subject: "Your BuildFlow password was changed",
  ...accountEmailShell(
    "Your password was changed.",
    `It was changed in ${device}. Your other devices were signed out, and Macs connected with BuildFlow for Mac have to be connected again.`,
    "It wasn't me",
    newPassword(origin),
    "If it was you, there is nothing to do. If not, the button sends you a link to choose a new password."
  )
});

/** To the address the login had. "Forgot password?" no longer works from there, so the button is another one. */
export const emailChangedMail = (origin: string, device: string) => ({
  subject: "Your BuildFlow email was changed",
  ...accountEmailShell(
    "Your email was changed.",
    `It was changed in ${device}. BuildFlow writes to the new address from now on, and this one no longer signs you in.`,
    "It wasn't me",
    `${origin}/#contact-sales`,
    "If it was you, there is nothing to do. If not, write to us with the button."
  )
});

export const secondStepOnMail = (origin: string, device: string) => ({
  subject: "Two-step sign-in is on",
  ...accountEmailShell(
    "Two-step sign-in is on.",
    `It was turned on in ${device}. From now on BuildFlow asks for a code from your phone each time you sign in. Keep your spare codes somewhere safe.`,
    "It wasn't me",
    newPassword(origin),
    NOT_YOU
  )
});

export const secondStepOffMail = (origin: string, how: string) => ({
  subject: "Two-step sign-in is off",
  ...accountEmailShell(
    "Two-step sign-in is off.",
    `${how} Signing in takes one step again. You can turn it on again in Settings, Security.`,
    "It wasn't me",
    newPassword(origin),
    NOT_YOU
  )
});

export const newBackupCodesMail = (origin: string, device: string) => ({
  subject: "New BuildFlow spare codes",
  ...accountEmailShell(
    "You have new spare codes.",
    `They were made in ${device}. The old ones no longer work.`,
    "It wasn't me",
    newPassword(origin),
    NOT_YOU
  )
});

export const wrongCodesMail = (origin: string, device: string) => ({
  subject: "Somebody tried to sign in to your BuildFlow account",
  ...accountEmailShell(
    "Several wrong codes in a row.",
    `Somebody got past the first step of your sign-in, in ${device}, and then typed a wrong code five times. They didn't get in. We stopped it for 15 minutes.`,
    "Choose a new password",
    newPassword(origin),
    "If it was you, wait 15 minutes and try again. If not, somebody knows your password: choose a new one with the button above."
  )
});

export const lostPhoneAskMail = (link: string, device: string) => ({
  subject: "Signing in without your phone",
  ...accountEmailShell(
    "No phone and no spare codes?",
    `Somebody asked for this in ${device}. If it was you, press the button. ${LOST_PHONE_DAYS} days later you can sign in without a code, and two-step sign-in is turned off.`,
    `Start the ${LOST_PHONE_DAYS} days`,
    link,
    "This link works for one hour. If you didn't ask for this, don't press it: somebody knows your password, so choose a new one."
  )
});

export const lostPhoneStartedMail = (link: string) => ({
  subject: `In ${LOST_PHONE_DAYS} days you can sign in without your phone`,
  ...accountEmailShell(
    `The ${LOST_PHONE_DAYS} days have started.`,
    `${LOST_PHONE_DAYS * 24} hours after this mail you can sign in to BuildFlow without a code. You then have a week to do it. If you find your phone or a spare code before that, sign in with it as always and this stops by itself.`,
    "Stop this",
    link,
    "If you didn't ask for this, press Stop and choose a new password: somebody knows yours and can read your mail."
  )
});
