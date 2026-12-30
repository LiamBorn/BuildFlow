/**
 * What is replaced slides out the way you go while the new one slides in (docs/plans/animations/PLAN.md, 5: the months).
 * Stands next to the thing it follows. The old one is a copy without a voice or a hand: only the new one is the page.
 */
import { Component, createRef } from "react";
import { EASE, play } from "./motion";
import { MS, moving } from "./moves";

type Props = {
  /** The neighbour that is replaced. */
  of: string;
  /** What it shows, in an order that tells forward from back: "2026-12". */
  at: string;
  /** Out over its whole width; otherwise it only leans that way as it fades: a line of text. */
  far?: boolean;
};
type Was = { old: HTMLElement; way: 1 | -1; x: number };
const shift = (el: Element) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
/** Out, and then gone; one that is stopped goes on in another movement. */
function leave(el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const move = play(el, frames, options);
  if (!move) return el.remove();
  move.finished.then(
    () => el.remove(),
    () => undefined
  );
}

export class SlidingOut extends Component<Props> {
  private holder = createRef<HTMLSpanElement>();
  private thing() {
    const holder = this.holder.current;
    return holder
      ? ([...(holder.parentElement?.children ?? [])].find((el) => el.matches(this.props.of)) as HTMLElement | undefined)
      : undefined;
  }

  getSnapshotBeforeUpdate(before: Props): Was | null {
    const el = before.at === this.props.at || !moving() ? undefined : this.thing();
    if (!el) return null;
    const old = el.cloneNode(true) as HTMLElement;
    old.style.cssText += `;position:absolute;left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;margin:0`;
    for (const one of [old, ...old.querySelectorAll("[id]")]) one.removeAttribute("id");
    return { old, way: this.props.at > before.at ? 1 : -1, x: shift(el) };
  }

  componentDidUpdate(_: Props, __: unknown, was: Was | null) {
    const el = this.thing(),
      holder = this.holder.current;
    if (!was || !el || !holder) return;
    const { old, way, x } = was;
    if (el.parentElement) el.parentElement.dataset.slid = ""; // its own way of coming in was for the first time
    if (!this.props.far) {
      holder.replaceChildren(old);
      leave(old, [{ opacity: 1 }, { opacity: 0, transform: `translateX(${-way * 22}px)` }], {
        duration: 160,
        easing: EASE.out,
        fill: "forwards"
      });
      play(el, [{ opacity: 0, transform: `translateX(${way * 26}px)` }, {}], {
        duration: 300,
        delay: 90,
        easing: EASE.power,
        fill: "backwards"
      });
      return;
    }
    const time: KeyframeAnimationOptions = { duration: MS.month, easing: EASE.power, fill: "forwards" };
    const wide = (el.offsetWidth + 14) * way;
    // somebody quicker than the slide: whatever is still leaving goes on from where it is
    const leaving = [...holder.children].map((one) => ({ one, from: shift(one) }));
    holder.append(old);
    for (const { one, from } of [...leaving, { one: old, from: x }]) {
      for (const running of one.getAnimations()) running.cancel();
      leave(one, [{ transform: `translateX(${from}px)` }, { transform: `translateX(${from - x - wide}px)` }], time);
    }
    for (const running of el.getAnimations()) if (running.id === "rc-slide") running.cancel();
    play(el, [{ transform: `translateX(${x + wide}px)` }, { transform: "none" }], { ...time, fill: "none", id: "rc-slide" });
  }

  render() {
    return <span className="rc-slid" ref={this.holder} aria-hidden="true" inert />;
  }
}
