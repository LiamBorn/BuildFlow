/**
 * Every picture's one small gesture, played once as its page opens (docs/plans/animations/PLAN.md, 18). The drawing in
 * public/look/ is laid over the page's <img> as itself, so its parts can move; it ends exactly as drawn, and with less motion,
 * or when it can't be read, the picture simply stays the picture.
 */
import { EASE, play } from "./motion";
import { moving, spring } from "./moves";

const SVG = "http://www.w3.org/2000/svg";
const all = <T extends SVGElement = SVGGraphicsElement>(svg: Element, css: string) => [...svg.querySelectorAll<T>(css)];
const has = (el: Element, name: string, what: RegExp) => what.test(el.getAttribute(name) ?? "");

/** A drawing's own turn sits on its group; the movement goes on a group around it, so the two never mix. */
function around(...parts: Element[]): SVGGElement {
  const g = document.createElementNS(SVG, "g");
  parts[0]?.before(g);
  g.append(...parts);
  return g;
}
const own = (svg: Element) => svg.querySelector(":scope > g") ?? svg;

/** Moves around a point of the drawing ("130px 106px"), or of the part's own box ("50% 100%"). It rests as drawn, before and after. */
function go(el: SVGElement | undefined, frames: Keyframe[], duration: number, delay: number, easing: string = "linear", from?: string) {
  if (!el) return;
  if (from) {
    if (from.includes("%")) el.style.transformBox = "fill-box";
    el.style.transformOrigin = from;
  }
  play(el, frames, { duration, delay, easing, fill: "backwards" });
}
const turns = (...degrees: number[]) => degrees.map((d) => ({ rotate: `${d}deg` }));
const drawn = (length: number) => [
  { strokeDasharray: length, strokeDashoffset: length },
  { strokeDasharray: length, strokeDashoffset: 0 }
];
const shine = (el: SVGElement | undefined, delay: number) => go(el, [{ opacity: 0 }, {}], 280, delay);
const SWAY = "ease-in-out";

const GESTURES: Record<string, (svg: SVGSVGElement) => void> = {
  // Home: the hat is tipped
  hat: (svg) =>
    go(
      around(own(svg)),
      [
        { rotate: "0deg", translate: "0 0", easing: EASE.out },
        { rotate: "-13deg", translate: "-4px -14px", offset: 0.34, easing: SWAY },
        { rotate: "-11deg", translate: "-4px -13px", offset: 0.5, easing: spring(0.6) },
        { rotate: "0deg", translate: "0 0" }
      ],
      1300,
      380,
      "linear",
      "18% 78%"
    ),
  // TimeCard: the hands run to the time, and the bell shakes
  clock: (svg) => {
    const paths = all(svg, "path");
    const [hour, minute] = paths.filter((p) => has(p, "d", /^M130 106L/));
    const second = paths.find((p) => has(p, "d", /^M130 106V146/));
    const wound = (el: SVGElement | undefined, by: number) => go(el, turns(-by, 0), 1200, 150, spring(0.8), "130px 106px");
    wound(hour, 60);
    wound(minute, 720);
    wound(second, 360);
    go(around(own(svg)), turns(0, 0, 5, -5, 4, -3, 1, 0), 900, 900, "linear", "50% 90%");
  },
  // Month: the days fill in, and the last one gets its check
  calendar: (svg) => {
    all(svg, "rect")
      .filter((r) => has(r, "fill", /^#(dfe6ee|eef2f6)/))
      .forEach((r, i) => go(r, [{ scale: 0 }, { scale: 1 }], 280, 180 + i * 28, spring(0.65), "50% 50%"));
    const tick = svg.querySelector<SVGPathElement>('path[stroke="#7a4300"]');
    if (!tick) return;
    go(tick.previousElementSibling as SVGElement, [{ scale: 0 }, { scale: 1 }], 420, 680, spring(0.45), "50% 50%");
    go(tick, drawn(tick.getTotalLength()), 260, 940, EASE.out);
  },
  // Kanban: the cards fan out
  cards: (svg) =>
    all(svg, "g > g")
      .map((g) => around(g))
      .forEach((g, i) =>
        go(
          g,
          [
            { rotate: `${[24, -22, 0][i] ?? 0}deg`, translate: i === 2 ? "0 0" : "0 6px" },
            { rotate: "0deg", translate: "0 0" }
          ],
          700,
          200 + i * 50,
          spring(0.55),
          "130px 190px"
        )
      ),
  // Reports: the columns grow, and the arrow climbs over them
  bars: (svg) => {
    const paths = all<SVGPathElement>(svg, "g > path");
    [paths.slice(2, 5), paths.slice(5, 8), paths.slice(8, 11)].forEach((column, i) =>
      column.forEach((p) => go(p, [{ transform: "scaleY(.06)" }, { transform: "none" }], 560, 160 + i * 130, spring(0.62), "130px 180px"))
    );
    paths.slice(11, 13).forEach((p) => go(p, drawn(200), 480, 620, EASE.move));
    paths.slice(13).forEach((p) => go(p, [{ scale: 0 }, { scale: 1 }], 340, 1000, spring(0.5), "30% 70%"));
    all(svg, "ellipse").forEach((e, i) => shine(e, 480 + i * 130));
  },
  // Projects: the crane swings its load, and the windows light up
  tower: (svg) => {
    const cable = svg.querySelector<SVGPathElement>('path[d^="M106 43"]');
    const swing = [0, 16, -12, 8, -5, 2, 0].map((d) => ({ transform: `rotate(${d}deg)` }));
    if (cable) go(cable, swing, 1500, 200, SWAY, "106px 38px");
    if (cable?.nextElementSibling) go(cable.nextElementSibling as SVGElement, swing, 1500, 200, SWAY, "106px 38px");
    all(svg, "rect")
      .filter((r) => has(r, "fill", /^#(dff1ff|ffe9a6)/))
      .forEach((r, i) =>
        go(
          r,
          [{ fill: "#2b5f9e" }, { fill: "#fff3b8", offset: 0.4 }, { fill: r.getAttribute("fill") ?? "" }],
          520,
          250 + ((i * 7) % 9) * 95
        )
      );
  },
  // Inventory: the tools come up out of the box
  toolbox: (svg) =>
    all(svg, "g > g")
      .slice(0, 2)
      .map((g) => around(g))
      .forEach((g, i) =>
        go(
          g,
          [
            { translate: "0 62px", rotate: `${i ? -14 : 12}deg` },
            { translate: "0 0", rotate: "0deg" }
          ],
          640,
          180 + i * 130,
          spring(0.5),
          "50% 100%"
        )
      ),
  // Schedule: the plan rolls open, and its lines are drawn
  blueprint: (svg) => {
    const parts = [...own(svg).children] as SVGElement[];
    const roll = parts.filter((p) => has(p, "d", /^M212/) || p.getAttribute("x") === "204" || p.getAttribute("cx") === "219");
    parts
      .filter((p) => !roll.includes(p))
      .slice(0, 4)
      .forEach((p) => go(p, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], 720, 160, EASE.out));
    shine(parts.at(-1), 520); // once there is paper under it
    roll.forEach((p) => go(around(p), [{ translate: "-162px 0" }, { translate: "0 0" }], 720, 160, EASE.out));
    all<SVGPathElement>(svg, "g g path").forEach((p) => go(p, drawn(p.getTotalLength()), 900, 520, EASE.move));
  },
  // Field: the radio calls
  radio: (svg) => {
    all(svg, "g > g:first-child path").forEach((p, i) =>
      go(
        p,
        [
          { opacity: 0, transform: "translate(8px,6px)" },
          { opacity: 1, transform: "none", offset: 0.35 },
          { opacity: 0.2, transform: "translate(-3px,-2px)" },
          { opacity: 1, transform: "none", offset: 0.8 },
          { opacity: Number(p.getAttribute("opacity") ?? 1), transform: "none" }
        ],
        1300,
        200 + i * 140
      )
    );
    go(around(own(svg)), turns(0, 3, -3, 3, -2, 0), 420, 180, "linear", "50% 100%");
  },
  // Crews: the vest sways from its shoulders
  vest: (svg) => go(around(own(svg)), turns(0, 9, -7, 5, -3, 1, 0), 1400, 160, SWAY, "50% 0%"),
  // Gantt: the tape runs out of its case, and the dial counts along
  tape: (svg) => {
    const parts = [...own(svg).children] as SVGElement[];
    go(around(...parts.slice(0, 4)), [{ translate: "-76px 0" }, { translate: "0 0" }], 900, 260, spring(0.6));
    go(
      parts.find((p) => has(p, "d", /^M93 76/)),
      turns(-540, 0),
      900,
      260,
      spring(0.85),
      "93px 93px"
    );
  },
  // DelayIQs: somebody bumped the cone, and it rocks on its edges until it stands
  cone: (svg) => {
    const parts = [...own(svg).children];
    const left = around(...parts); // over its left edge
    go(left, turns(0, -13, 0, 0, 0, -5, 0, 0, 0), 1300, 260, SWAY, "40px 184px");
    go(around(...left.children), turns(0, 0, 0, 9, 0, 0, 0, 2, 0), 1300, 260, SWAY, "220px 184px");
  },
  // Bookmarks: the star turns into place and glints
  star: (svg) => {
    go(around(own(svg)), turns(-144, 0), 900, 120, spring(0.6), "130px 104px");
    const glint = document.createElementNS(SVG, "path");
    glint.setAttribute("d", "M190 8C192 32 198 38 222 40C198 42 192 48 190 72C188 48 182 42 158 40C182 38 188 32 190 8Z");
    glint.setAttribute("fill", "#fff");
    glint.style.opacity = "0";
    svg.append(glint);
    go(
      glint,
      [
        { opacity: 0, scale: 0, rotate: "-30deg" },
        { opacity: 1, scale: 1, rotate: "10deg", offset: 0.45 },
        { opacity: 0, scale: 0, rotate: "40deg" }
      ],
      620,
      760,
      SWAY,
      "50% 50%"
    );
  }
};

const read = new Map<string, Promise<string>>();
const drawing = (src: string) => {
  const known = read.get(src);
  if (known) return known;
  const text = fetch(src).then((answer) => (answer.ok ? answer.text() : Promise.reject(new Error(src))));
  read.set(src, text);
  text.catch(() => read.delete(src));
  return text;
};

/** Lays the drawing over its picture and plays it once. Returns what takes it away again. */
export function comeAlive(img: HTMLImageElement, src: string): () => void {
  const name = /(\w+)\.svg$/.exec(src)?.[1] ?? "";
  const gesture = GESTURES[name];
  let svg: SVGSVGElement | null = null;
  let gone = false;
  if (gesture && moving())
    drawing(src)
      .then((text) => {
        if (gone || !img.isConnected) return;
        // so no two pictures share a colour's name
        const named = text.replace(/id="(\w+)"/g, `id="${name}-$1"`).replace(/url\(#(\w+)\)/g, `url(#${name}-$1)`);
        const root = new DOMParser().parseFromString(named, "image/svg+xml").documentElement;
        if (root.nodeName !== "svg") return;
        svg = document.importNode(root, true) as unknown as SVGSVGElement;
        img.after(svg);
        img.style.display = "none";
        gesture(svg);
      })
      .catch(() => undefined); // it stays the picture
  return () => {
    gone = true;
    svg?.remove();
    img.style.display = "";
  };
}
