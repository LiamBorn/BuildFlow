/**
 * What happens on the Kanban when a carried card is let go: its neighbours give a little as it lands, and a job dropped in
 * Complete gets its moment, once: a check that draws itself and one small burst. All of it lies over the board and lets every
 * click through.
 */
import { EASE, play } from "./motion";
import { MS, moving, spring } from "./moves";

const wait = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms));
const cardOf = (jobId: string) =>
  [...document.querySelectorAll<HTMLElement>(".sched-kanban .sched-kan-card")].find((card) => card.dataset.job === jobId);

/** Done when the card lies in its place (parts/carry.tsx flies it there). Whoever moves the board after that moves it with the card on it. */
export async function landed(jobId: string): Promise<void> {
  if (!moving()) return;
  await wait(MS.land * 0.3);
  const card = cardOf(jobId);
  const lane = [...(card?.closest(".sched-kan-cards")?.querySelectorAll(".sched-kan-card") ?? [])];
  const at = card ? lane.indexOf(card) : -1;
  lane.forEach((other, i) => {
    if (i === at || Math.abs(i - at) > 4) return;
    play(
      other,
      [{ translate: "none" }, { translate: `0 ${(i > at ? 5 : -5) / Math.abs(i - at)}px`, offset: 0.35 }, { translate: "none" }],
      { duration: 380, easing: EASE.out }
    );
  });
  await wait(MS.land * 0.7);
}

const DOTS = 14;
/** The check and the burst, on a card that has landed in Complete. */
export function finished(jobId: string) {
  const card = moving() ? cardOf(jobId) : undefined;
  const board = card?.closest<HTMLElement>(".sched-kanban");
  const lane = card?.closest(".sched-kan-lane");
  if (!card || !board || !lane) return;
  const tone = getComputedStyle(lane.querySelector(".sched-kan-dot") ?? lane).backgroundColor;
  const a = card.getBoundingClientRect(),
    b = board.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "rc-finish";
  layer.setAttribute("aria-hidden", "true");
  layer.style.left = `${a.left - b.left + board.scrollLeft + a.width / 2}px`;
  layer.style.top = `${a.top - b.top + a.height / 2}px`;
  layer.style.color = tone;
  layer.innerHTML = `${"<i></i>".repeat(DOTS)}<span></span><b><svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.6 4.6L19 7.6" pathLength="1"/></svg></b>`;
  board.append(layer);
  const ring = layer.querySelector("span"),
    disc = layer.querySelector("b");
  play(
    ring,
    [
      { scale: 0.5, opacity: 0.8 },
      { scale: 2.1, opacity: 0 }
    ],
    { duration: 620, easing: EASE.power, fill: "both" }
  );
  layer.querySelectorAll("i").forEach((dot, i) => {
    const turn = (i / DOTS) * Math.PI * 2 + (i % 2) * 0.2,
      far = 62 + ((i * 37) % 40);
    const at = (k: number, down: number, size: number, spin: number) =>
      `translate(${(Math.cos(turn) * far * k).toFixed(1)}px,${(Math.sin(turn) * far * k + down).toFixed(1)}px) scale(${size}) rotate(${spin}deg)`;
    play(
      dot,
      [
        { transform: at(0, 0, 0.4, 0), opacity: 1 },
        { transform: at(1, 0, 1, 120 + i * 20), opacity: 1, offset: 0.55 },
        { transform: at(1.12, 26, 0.5, 200 + i * 30), opacity: 0 }
      ],
      { duration: 820, delay: 60, easing: EASE.power, fill: "both" }
    );
  });
  play(disc, [{ scale: 0 }, { scale: 1 }], { duration: 380, easing: spring(0.55), fill: "backwards" });
  play(layer.querySelector("path"), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
    duration: 260,
    delay: 140,
    easing: EASE.out,
    fill: "backwards"
  });
  const gone = play(disc, [{ opacity: 1 }, { opacity: 0, transform: "scale(.7)" }], {
    duration: 200,
    delay: 820,
    easing: EASE.out,
    fill: "forwards"
  });
  const away = () => layer.remove();
  if (gone) gone.finished.then(away, away);
  else away();
}
