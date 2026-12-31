/**
 * What somebody typed, made fit for the history: short, and without anything that opens something.
 *
 * The columns that hold passwords, codes, keys and pictures are never read at all (decided.ts). This is for the rest: a crew writes
 * "gate code 4471" into a note, or pastes the link of a meeting. The note itself keeps it, for the people who can read the note; the
 * history doesn't, because it would still say it long after somebody took it out of the note.
 */

/** A longer text is cut here. Undo then says it can't put the old text back. */
export const MAX_TEXT = 600;

const HIDDEN = "•••";

const RULES: ReadonlyArray<[RegExp, string]> = [
  // a picture or file written into the text itself
  [/data:[a-z0-9.+-]+\/[^\s"'<>)]*/gi, "(picture)"],
  // a link, with or without https in front
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s<>"']+/gi, "(link)"],
  [/\bwww\.[^\s<>"']+/gi, "(link)"],
  [/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<>"']+/gi, "(link)"],
  // "password: hunter2", "passcode is 1234"
  [/\b(pass ?word|pass ?code|pwd)\b(\s*(?:is|was|:|=|-)?\s*)[^\s,;]+/gi, `$1$2${HIDDEN}`],
  // "gate code 4471", "PIN: 0042", "lockbox combo 12-34-56", "key #A1234"
  [
    /\b(code|combo|combination|pin|key|login)\b(\s*(?:is|was|:|=|#|no\.?)?\s*)(?=[a-z0-9*#-]*\d[a-z0-9*#-]*\d[a-z0-9*#-]*\d)[a-z0-9*#-]+/gi,
    `$1$2${HIDDEN}`
  ],
  // a long run of letters and digits is a key, whatever is written in front of it
  [/\b(?=[A-Za-z_-]*\d)(?=[\d_-]*[A-Za-z])[A-Za-z0-9_-]{24,}/g, HIDDEN]
];

/** The text as the history keeps it, and whether that is all of it. */
export function cleanText(text: string, max = MAX_TEXT): { text: string; whole: boolean } {
  let clean = text;
  for (const [pattern, instead] of RULES) clean = clean.replace(pattern, instead);
  if (clean.length > max) clean = `${clean.slice(0, max - 1).trimEnd()}…`;
  return { text: clean, whole: clean === text };
}
