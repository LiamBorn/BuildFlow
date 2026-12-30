/**
 * Puts BuildFlow's present style sheets into one cascade layer, so the new look (src/look/, unlayered) wins every tie
 * without having to out-shout 73 older sheets. The order the sheets have among themselves stays as it is, so with the
 * look off nothing changes.
 *
 * "look-over" comes first on purpose: among !important rules the FIRST layer wins, and a few old ones have to be answered.
 */
const ORDER = "@layer look-over, legacy;";
const HEAD = /^\s*@(?:import|charset)[^;]+;/gm;

/**
 * The new look writes nothing smaller than 12 px, as Recastable does. The old sheets have some 480 smaller sizes: each gets a
 * floor that only exists while the look is on (tokens.css sets --rc-least), so its own rule keeps deciding everything else.
 */
const LEAST = 12;
const floor = (size: string) => (Number(size) < LEAST ? `max(${size}px, var(--rc-least, 0px))` : `${size}px`);
export const floorText = (code: string) =>
  code
    .replace(/(font-size:\s*)([\d.]+)px(?=\s*(?:!important\s*)?[;}])/g, (_, head: string, size: string) => head + floor(size))
    .replace(/(\sfont:\s[^;{}]*?)(?<![\d.\w-])([\d.]+)px(?=\s*\/|\s)/g, (_, head: string, size: string) => head + floor(size));

/**
 * Some 300 old rules reach the dialogs, which stand outside the shell, with `body:has(.app-shell.hs-shell.bf-shell…)`. With that in
 * a sheet, the browser goes through the style of every element of the page whenever anything is added anywhere: 0.13 s on the
 * Gantt, in the middle of a movement. The shell writes the same marks on the body instead (look/BodyMarks.tsx), and the rule
 * reads them there: the same elements, with the same weight.
 */
const FROM_BODY = /body:has\(\s*\.app-shell\.hs-shell\.bf-shell((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g;
export const readBody = (code: string) =>
  code.replace(FROM_BODY, (_, marks: string) => `body:is(.shell-on.shell-on.shell-on${marks.trimEnd().replace(/data-bf-/g, "data-on-")})`);

export const wrapSheet = (code: string, isLook: boolean) =>
  isLook
    ? `${ORDER}\n${readBody(code)}`
    : `${(code.match(HEAD) ?? []).join("\n")}\n${ORDER}\n@layer legacy {\n${floorText(readBody(code.replace(HEAD, "")))}\n}\n`;

/** Paths with forward slashes, the way Vite writes a module's id. */
const slashes = (path: string) => path.replace(/\\/g, "/");

export function lookLayers(clientRoot: string) {
  const src = `${slashes(clientRoot).replace(/\/$/, "")}/src/`;
  return {
    name: "buildflow-look-layers",
    enforce: "pre" as const,
    transform(code: string, id: string) {
      const file = slashes(id.split("?")[0]);
      if (!file.endsWith(".css") || !file.startsWith(src)) return null;
      return { code: wrapSheet(code, file.startsWith(`${src}look/`)), map: null };
    }
  };
}
