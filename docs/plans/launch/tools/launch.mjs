// The launch plan's lists. tools/page.mjs makes PLAN.md and the page from them.
export const link = {
  sms: "https://www.twilio.com/en-us/phone-numbers/a2p-10dlc",
  smsTime: "https://help.gladly.com/docs/toll-free-number-verification-and-a2p-10dlc-registration-process.md",
  google: "https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification",
  googleCap: "https://support.google.com/cloud/answer/7454865",
  weather: "https://open-meteo.com/en/pricing",
  weatherPost: "https://openmeteo.substack.com/p/api-subscriptions-for-commercial",
  ftc: "https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials",
  tools: "https://connecteam.com/best-construction-scheduling-software/",
  tools2: "https://www.projectmanager.com/blog/best-construction-project-management-software"
};

/** New features with a clip. `star`: before launch. */
export const features = [
  {
    id: "send", star: true, size: "Large", where: "Schedule",
    name: "Send crews their day",
    does: "One press sends each crew lead a text: where, when, what to bring. They press Got it, and you see who has seen it and who hasn't.",
    today: "Crews have to open BuildFlow or a calendar link. A crew has no phone number in BuildFlow yet, only the name of its lead.",
    needs: "Phone numbers on crews, and a text service (set-up 5). Until that is approved it can go out by email or a link you copy."
  },
  {
    id: "share", star: true, size: "Medium", where: "Projects",
    name: "Share a job with the customer",
    does: "A page your customer opens from a link: how far it is, the dates, what comes next, and the photos you choose. No account, and nothing they can change.",
    today: "Settings has a Public schedules page with three controls. None of them does anything.",
    needs: "Nothing from outside."
  },
  {
    id: "lists", star: true, size: "Medium", where: "Crews, Projects, Inventory",
    name: "Bring in your lists",
    does: "Drop in an Excel or CSV file. BuildFlow matches the columns, tells you what is missing, and adds everything at once.",
    today: "Schedules from Primavera P6 and Microsoft Project can come in. Crews, projects and materials have to be typed one by one.",
    needs: "Nothing from outside."
  },
  {
    id: "week", star: true, size: "Small", where: "Month",
    name: "Copy a week",
    does: "Copies a week's jobs and crews to the next one, or to a week you pick. It warns you if a crew would be booked twice, and Undo takes it back.",
    today: "Every booking is made again by hand.",
    needs: "Nothing from outside."
  },
  {
    id: "notify", star: true, size: "Medium", where: "Settings, Notifications",
    name: "Choose what you hear about",
    does: "Email, phone or off for each kind of alert, and quiet hours at night. Every email gets a working link to stop it.",
    today: "Alerts go to everyone in the workspace. The three switches in Settings do nothing, and the emails have no way to stop them.",
    needs: "Email that really sends (set-up 2)."
  },
  {
    id: "history", star: true, size: "Medium", where: "Projects, and Security in Settings",
    name: "History of every change",
    does: "Who changed what and when, with the old and the new value, and Undo where that is possible.",
    today: "Settings has a View log button that does nothing. Changes aren't written down, so nothing from before this is built can ever be shown. That is why it belongs before launch.",
    needs: "Nothing from outside."
  },
  {
    id: "signin", star: true, size: "Medium", where: "Settings, Security",
    name: "Safer sign-in",
    does: "A second step with your phone, a way to change your password, and a list of your devices with a button to sign the others out.",
    today: "The switch for this stands on, and nothing is behind it. While signed in, nobody can change their password.",
    needs: "Nothing from outside."
  },
  {
    id: "trial", star: true, size: "Medium", where: "When the 14 days end",
    name: "A clear end to the free days",
    does: "On day 15 people can still read everything, and pick a plan to change it again. Paying, moving to Free, taking the data along or deleting it are all on one page.",
    today: "Nothing happens when the free days end: everything goes on working without paying. Plans can also be picked in Settings without paying, and their limits aren't checked.",
    needs: "Payments (set-up 3)."
  },
  {
    id: "log", star: false, size: "Medium", where: "Field Updates",
    name: "Daily log",
    does: "The day's log fills itself in from what the crews already sent: weather, people, hours, progress, hold-ups and photos. You add a line, sign it, and save it as a PDF.",
    today: "The pieces are all in BuildFlow, on four different pages.",
    needs: "A proper place for photos and files (set-up 7). Good first update after launch."
  },
  {
    id: "files", star: false, size: "Large", where: "Projects",
    name: "Files and people on a project",
    does: "Drawings, permits with their end dates, contracts only admins can see, and the phone numbers of the customer, the architect and the inspector.",
    today: "A project holds a name, an address and dates. No files and no contacts.",
    needs: "A proper place for photos and files (set-up 7). Good second update after launch."
  }
];

/** Ideas without a clip, for after launch. */
export const later = [
  ["Works without a signal", "Field updates are kept on the phone and sent when the signal is back. BuildFlow can also be put on the home screen.", "Large"],
  ["Spanish for the crews", "The page a crew gets by text, in English or Spanish.", "Medium"],
  ["Job templates", "Save a job with its phases once, use it for the next one.", "Medium"],
  ["Hours for QuickBooks", "The approved hours as a file QuickBooks can read.", "Medium"],
  ["Change orders and costs", "What was agreed, what was added, and what the job costs so far.", "Large"],
  ["Safety papers", "Certificates with their end dates, and a sign-off for safety talks.", "Medium"],
  ["Punch list", "What is left to fix before a job is done, with photos.", "Medium"],
  ["Live map of vehicles", "Needs trackers in the vehicles. It is sold as an add-on today and doesn't exist, so it comes off the pages first.", "Large"]
];

/** What the public pages and the help still need to talk about. */
export const topics = [
  ["Your first week", "Crew, project, job, booking: four steps with pictures."],
  ["For crews on a phone", "How to read the day and send an update."],
  ["Prices in plain words", "What is free, what is paid, and how to stop."],
  ["Your data", "Where it is, who can see it, how to take it along or delete it."],
  ["What works with BuildFlow", "Only what really works: P6 and Microsoft Project files, crew calendar links, Google and Microsoft calendars, weather."],
  ["Getting help", "One address that somebody reads, and how fast you answer."]
];

/** Untrue or finished things. `live`: also on the public site, checked 30 December 2026. */
export const untrue = [
  { pic: "waitlist", live: true, name: "The waitlist", is: "Says 2,137 builders are in line, that BuildFlow launches September 21st, and that it is already live.", so: "The 2,137 is typed into the code. The public site's own count is 0, and September 21st is over.", fix: "Show no number, and a new date or none." },
  { pic: "customers", live: true, name: "Customers and reviews", is: "12 companies, quotes with names, and numbers such as 12,000+ crews a week and 38% faster.", so: "BuildFlow hasn't launched, and I found nothing behind any of it. The US has a rule against made-up reviews, with fines.", fix: "Take the pages away until real customers say something.", src: "ftc" },
  { pic: "startups", live: true, name: "Investors and partners", is: "“Alongside top VCs”, with techstars, Sequoia, Stripe, AWS and four more. Two more pages show Microsoft, Oracle, Procore, QuickBooks and others the same way.", so: "They have no tie to BuildFlow that I could find.", fix: "Take the names away." },
  { pic: "integrations", live: true, name: "Integrations", is: "“Real-time, two-way sync” with QuickBooks, Procore, Slack and more.", so: "What exists: P6 and Microsoft Project files, crew calendar links, weather, and reading Google and Microsoft calendars once they are set up.", fix: "List only those." },
  { pic: "", live: true, name: "Security", is: "A SOC 2 audit “in progress” and single sign-on with Okta.", so: "I found neither in the program or the notes.", fix: "Say only what is there: scrambled passwords, rights for each role, limits on sign-in tries." },
  { pic: "", live: true, name: "Features that aren't there", is: "Pages for a live map (sold for $12), route optimization, tonnage tracking, and suggestions made by AI.", so: "None of them is in the program.", fix: "Take the pages and the add-on away." },
  { pic: "", live: true, name: "Careers", is: "80+ people in 20+ states, a 4.8 team rating, and open jobs.", so: "I found nothing behind this either.", fix: "Take the page away." }
];

/** The settings that do nothing: [page, names, what happens]. 34 in all. */
export const dead = [
  ["Security", ["Two-factor authentication", "Session timeout", "Audit log"], "Two become real, one goes"],
  ["Notifications", ["Desktop digest", "Field push alerts", "Weekly summary"], "Become real"],
  ["Import", ["Schedule spreadsheet", "Project list", "Material catalog"], "Become real"],
  ["Public schedules", ["Links", "End date", "Visible details"], "Become real"],
  ["General", ["Time zone", "Production week"], "Time zone becomes real, the other goes"],
  ["People", ["Seat management", "Invite approvals", "Default role"], "Seats become real, the others go"],
  ["Preferences", ["Theme", "Language", "Number format", "Text direction", "Enter for a new line", "Week starts on Monday", "Schedule alert summaries", "Default landing page"], "Alert summaries move to Notifications, the others go"],
  ["Mail & Calendar", ["Calendar sync", "Reminder window", "Email replies"], "Go for now"],
  ["Connections", ["Maps provider", "Accounting export", "Document storage"], "Go for now"],
  ["Teams", ["Default team", "Team directory", "Crew visibility"], "Go for now"]
];

export const fixes = [
  ["Money", [
    "Check the limits of each plan. Nothing checks them today.",
    "Picking a plan in Settings must go through the payment page.",
    "TimeCard costs $8 on the page, and has no price in the payment system.",
    "The free days are 14 everywhere, but 7 for a second workspace. Make them 14.",
    "“Free” is a plan and also a 14-day trial. Pick one (decision 3)."
  ]],
  ["Accounts and data", [
    "Download everything in one file, and delete the account or the workspace. The privacy page already says people can ask for both.",
    "Make “today” follow the workspace's time zone. The server uses its own clock, so in the evening it can already be tomorrow.",
    "Feedback goes to a personal address unless one is set. Set one, and take the personal one out of the code."
  ]],
  ["Front page", [
    "“Join the waitlist” becomes “Start free” on launch day.",
    "Three product films still show the AI that was taken out. Film them again.",
    "Fill or remove the empty quote cards and the slides that say “Image placeholder”.",
    "The help pages describe an older BuildFlow. Write them again for the new design."
  ]],
  ["Law", [
    "Every legal page says “Draft, not yet in effect”. They need a lawyer, then I take the note off."
  ]],
  ["Small things", [
    "Texts like “0.3days” and “1 entries this week”.",
    "TimeCard's sample week is from January 2026.",
    "The font you pick is forgotten after a reload.",
    "Two small finished fixes for dates wait on branches of their own.",
    "Check Safari, Firefox, a real iPhone and a real Android phone. Only Chrome is checked."
  ]]
];

/** Outside things. who: you, me, both. */
export const setup = [
  { name: "Your web address", who: "You", what: "BuildFlow writes buildflow.com everywhere, in links and in emails. If it isn't yours, pick another and I change it in one go.", wait: "Same day, if the address is free" },
  { name: "Email", who: "Both", what: "A service that sends BuildFlow's emails from your own address, and mailboxes that someone reads: hello, sales, support, privacy, security, legal. Without it, nobody can confirm an email, reset a password or get an invite.", wait: "A few days, so the mail doesn't land in spam" },
  { name: "Payments", who: "Both", what: "A Stripe account with your bank details, and five prices: Pro and Business by month and by year, and TimeCard. The code for it is ready. An accountant should say where you owe sales tax.", wait: "Depends on Stripe's check of your company" },
  { name: "Google and Microsoft", who: "Both", what: "Keys for “Sign in with Google” and for reading calendars. Google checks programs that read calendars. Until then only 100 new people can connect, and they see a warning.", wait: "Google says 3 to 5 working days on one page, and up to several months on another", src: ["google", "googleCap"] },
  { name: "Text messages", who: "You", what: "A Twilio account, and a registration that US phone companies ask for. One-time fees of about $19 to $59, then about $1.50 to $10 a month, plus a little for each text.", wait: "Up to about 4 weeks", src: ["sms", "smsTime"] },
  { name: "Weather", who: "You", what: "The weather service is free only for programs that don't earn money. The paid plan was announced at $29 a month; look at today's price.", wait: "Same day", src: ["weather", "weatherPost"] },
  { name: "The server", who: "Both", what: "Publish the new version (the public one is from September). Set the secret keys. Move photos out of the database to a place for files. Keep backups somewhere else, and once really bring one back to see that it works.", wait: "No waiting" },
  { name: "Someone who watches", who: "Me", what: "A note to you when BuildFlow is down or a page breaks, an error page instead of a white screen, and visitor counts without cookies.", wait: "No waiting" },
  { name: "Lawyer and company", who: "You", what: "Privacy, terms, security and data texts read by a lawyer. A company, a bank account and insurance, if you don't have them. Ask whether the name BuildFlow is free to use.", wait: "Depends on the lawyer. Start early" },
  { name: "The Mac app", who: "You", what: "It isn't signed by Apple, so a Mac warns people not to open it, and it still uses the AI. I would leave it out of the launch and hide its page.", wait: "None, if it stays out" }
];

export const steps = [
  { name: "Make it honest", who: "Me, then you publish", what: "Take out the claims nothing backs up, hide the settings that do nothing, turn the false security switch off. This is online now, so it goes first." },
  { name: "Start what takes time", who: "You", what: "Web address, email, Stripe, lawyer, the Google check and the text messages. These can run while I build." },
  { name: "Make it safe", who: "Me", what: "Plans and limits, download and delete, backups that were tried, a note when something breaks." },
  { name: "Add the 8 starred features", who: "Me", what: "One after the other, each tested and shown to you before the next." },
  { name: "Try it with 3 to 5 real companies", who: "You, with my help", what: "Two real work weeks each. Fix what stops them. Ask if you may quote them." },
  { name: "Open the doors", who: "Both", what: "Go through the last check, change the button to “Start free”, publish, and write to the waitlist." }
];

export const decisions = [
  ["Which features?", "The 8 with a star, then Daily log and Files as the first two updates.", "All 10 before launch. It takes longer, and photos and files need their new place first."],
  ["Is buildflow.com yours?", "If yes, use it. If not, pick a name before anything is printed or registered.", ""],
  ["What is free?", "14 days of everything, then Free for up to 5 people. This is what most of the pages already say.", "Only 14 days, and then paid."],
  ["Who may come in first?", "3 to 5 companies you know, then everyone.", "Everyone at once."],
  ["Where does it run?", "Stay where it is for the first customers. It is one machine, so look again when there are many.", "Move before launch."]
];

export const check = [
  "A stranger can sign up, confirm the email, and book a first week without help",
  "An invited teammate gets the email and sees only what their role may see",
  "Paying works with a real card, and so do stopping and getting money back",
  "Day 15 does what the page says",
  "A crew lead gets the text on a real phone and can press Got it",
  "A deleted account is really gone, and the download has everything in it",
  "Yesterday's backup was brought back on another machine",
  "You got a note when the server was stopped on purpose",
  "No page says anything that isn't true",
  "The legal pages are read by a lawyer and no longer say Draft",
  "It works in Safari, Chrome, Firefox, on an iPhone and on an Android phone",
  "Someone reads the support mailbox every day"
];
