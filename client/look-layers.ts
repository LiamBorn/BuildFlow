import { join, sep } from "node:path";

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

export const wrapSheet = (code: string, isLook: boolean) =>
  isLook
    ? `${ORDER}\n${code}`
    : `${(code.match(HEAD) ?? []).join("\n")}\n${ORDER}\n@layer legacy {\n${floorText(code.replace(HEAD, ""))}\n}\n`;

export function lookLayers(clientRoot: string) {
  const src = join(clientRoot, "src") + sep;
  const look = join(src, "look") + sep;
  return {
    name: "buildflow-look-layers",
    enforce: "pre" as const,
    transform(code: string, id: string) {
      const file = id.split("?")[0].split("/").join(sep);
      if (!file.endsWith(".css") || !file.startsWith(src)) return null;
      return { code: wrapSheet(code, file.startsWith(look)), map: null };
    }
  };
}
