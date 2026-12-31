/**
 * The few things about the public pages that change at launch, each in one place.
 */

/**
 * The main button of every public page: its words, and where it goes.
 *
 * At launch, when anybody can make an account:
 *   export const MAIN_CTA = { label: "Start free", hash: "#create-account" };
 * That one line changes the button everywhere.
 */
export const MAIN_CTA: { label: string; hash: string } = { label: "Join the waitlist", hash: "#waitlist" };

/**
 * BuildFlow for Mac stays out of the launch: Apple hasn't signed the app yet, so a Mac warns people
 * not to open it. The page and its code are kept (MacDownloadPage.tsx). `true` brings back the page
 * at #mac and every link to it.
 */
export const MAC_PAGE_SHOWN: boolean = false;

/**
 * Reading a person's own Google or Outlook calendar. The program can do it, but it has to be set up
 * with Google and Microsoft first. Until then the public pages say that it isn't switched on.
 */
export const ACCOUNT_CALENDARS_ON: boolean = false;

/**
 * The one address for questions, once there is a mailbox somebody reads, and how fast they answer,
 * for example "within one working day". While they are empty, the pages point to the contact form.
 */
export const HELP_EMAIL: string = "";
export const HELP_REPLY_TIME: string = "";
