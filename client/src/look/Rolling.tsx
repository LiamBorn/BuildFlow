/**
 * Recastable's RollingText on BuildFlow's figures: every digit that is new slides one step into place, 420 ms, 40 ms apart,
 * with a touch of blur half way; up when the number grows, down when it drops. When its shape changes too ("9" to "12") the
 * old number lifts away as the new one rises. One thing differs on purpose: a figure also rolls when its page opens, from
 * zeros, because that is where BuildFlow has always counted its figures up. With less motion the number is simply there.
 * The digits on their way out are drawn by the sheet (data-old), so the page's text is only ever the number itself.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { still } from "./motion";

const MS = 420;
const STAGGER = 40;
const isDigit = (ch: string | undefined) => ch !== undefined && ch >= "0" && ch <= "9";
const shapeOf = (text: string) => text.replace(/\d/g, "0");
const valueOf = (text: string) => Number(text.replace(/[^\d.]/g, "") || "0");

type Change = { text: string; from: string | null; n: number };

export function Rolling({ text }: { text: string }) {
  const [change, setChange] = useState<Change>(() => ({ text, from: still() ? null : shapeOf(text), n: 0 }));
  if (change.text !== text) setChange({ text, from: still() ? null : change.text, n: change.n + 1 });
  const { from } = change;
  const same = from !== null && shapeOf(from) === shapeOf(change.text);
  const moving = same ? [...change.text].filter((ch, i) => isDigit(ch) && ch !== from[i]).length : 1;

  // the slide over, only the number stays
  useEffect(() => {
    if (from === null) return undefined;
    const total = (same ? MS + Math.max(0, moving - 1) * STAGGER : 220) + 60;
    const timer = window.setTimeout(() => setChange((now) => (now.n === change.n ? { ...now, from: null } : now)), total);
    return () => window.clearTimeout(timer);
  }, [change.n, from, same, moving]);

  if (from === null || from === change.text) return <span className="rc-roll">{change.text}</span>;
  if (!same)
    return (
      <span className="rc-roll">
        <span key={`old${change.n}`} className="rc-roll-old" data-old={from} aria-hidden="true" />
        <span key={`new${change.n}`} className="rc-roll-new">
          {change.text}
        </span>
      </span>
    );
  const dir = valueOf(change.text) < valueOf(from) ? "down" : "up";
  let turn = 0;
  return (
    <span className="rc-roll">
      {[...change.text].map((ch, i) => {
        if (!isDigit(ch) || ch === from[i]) return ch;
        const delay: CSSProperties = { animationDelay: `${turn++ * STAGGER}ms` };
        return (
          <span key={`${change.n}:${i}`} className="rc-roll-col" data-dir={dir}>
            <span style={delay}>{ch}</span>
            <span style={delay} data-old={from[i]} aria-hidden="true" />
          </span>
        );
      })}
    </span>
  );
}
