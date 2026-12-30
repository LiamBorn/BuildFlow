// The trial movements of the animation plan. The recorder puts this file into the running program from outside; BuildFlow itself does not contain it.
// Each T.<name>() switches one movement on. Only transform, opacity, clip and the like move, and always from where a thing was to where it now is.
(() => {
  const q = (s, r = document) => r.querySelector(s),
    qa = (s, r = document) => [...r.querySelectorAll(s)];
  // the look's own curves (client/src/look/tokens.css), so a new movement belongs to the ones already there
  const out = "cubic-bezier(.2,0,0,1)",
    power = "cubic-bezier(.17,.84,.44,1)",
    move = "cubic-bezier(.2,0,.2,1)";
  /** A spring that has come to rest at the end of its time. 1 = no swing at all; .6 swings 9 % past. */
  const spring = (z = 0.7) => {
    const w = 6.2 / z,
      d = w * Math.sqrt(Math.max(1e-6, 1 - z * z)),
      n = 48;
    return `linear(${Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return i === n ? 1 : (1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t))).toFixed(4);
    }).join(",")})`;
  };
  const css = (text) => document.head.append(Object.assign(document.createElement("style"), { textContent: text }));
  const make = (tag, style, html = "") => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.innerHTML = html;
    return e;
  };
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const seen = (e, by = 0.94) => {
    const b = e.getBoundingClientRect();
    return b.width > 0 && b.top + b.height * 0.75 < innerHeight * by && b.bottom > 60;
  };
  /** Runs once for every matching thing, the moment it comes into view. */
  const onSight = (sel, play, by) => {
    const done = new WeakSet();
    const look = () => {
      let i = 0;
      for (const e of qa(sel))
        if (!done.has(e) && seen(e, by)) {
          done.add(e);
          play(e, i++);
        }
      requestAnimationFrame(look);
    };
    look();
  };
  /** Where something stands in the layout, whatever is moving it at the moment. */
  const spot = (e) => {
    let x = 0,
      y = 0;
    for (let n = e; n; n = n.offsetParent) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    return { x, y };
  };
  const place = (e, stop) => {
    const a = spot(e),
      b = spot(stop);
    return { x: a.x - b.x, y: a.y - b.y };
  };
  /** Things that change place glide there. Each move is added on top of the one still running, so nothing ever jumps. */
  const glide = (sel, { within, key, ms = 320, ease = out, gap = 0, skip = () => false, enter = true }) => {
    let last = null;
    const look = () => {
      const stop = q(within);
      if (!stop) last = null;
      else {
        const now = new Map();
        let n = 0;
        for (const e of qa(sel, stop)) {
          const id = key(e),
            at = place(e, stop),
            was = last?.get(id);
          now.set(id, at);
          if (!last || skip(e)) continue;
          if (!was) {
            if (enter) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 80, easing: out, fill: "backwards" });
          } else if (Math.abs(was.x - at.x) + Math.abs(was.y - at.y) > 1.5)
            e.animate([{ transform: `translate(${was.x - at.x}px,${was.y - at.y}px)` }, { transform: "translate(0,0)" }], {
              duration: ms,
              delay: gap * n++,
              easing: ease,
              composite: "add",
              fill: "backwards"
            });
        }
        last = now;
      }
      requestAnimationFrame(look);
    };
    look();
  };
  /** A number that changes rolls: up when it grows, down when it shrinks. */
  const rollOn = (sel) => {
    const was = new WeakMap();
    const look = () => {
      for (const e of qa(sel)) {
        const v = e.textContent,
          o = was.get(e);
        was.set(e, v);
        if (o === undefined || o === v) continue;
        const up = parseFloat(v) > parseFloat(o) ? 1 : -1;
        e.animate(
          [
            { transform: `translateY(${up * 70}%)`, opacity: 0 },
            { transform: "none", opacity: 1 }
          ],
          { duration: 260, easing: power }
        );
      }
      requestAnimationFrame(look);
    };
    look();
  };
  const count = (e, to, ms, delay = 0, end = "") => {
    const t0 = performance.now() + delay;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (performance.now() - t0) / ms));
      e.textContent = Math.round(to * (1 - (1 - t) ** 3)) + end;
      if (t < 1) requestAnimationFrame(tick);
    };
    tick();
  };
  const check = (size, color, width = 2.6) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" style="display:block"><path d="M5 12.5l4.6 4.6L19 7.6" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/></svg>`;
  const draw = (path, ms, delay = 0, easing = out) =>
    path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: ms, delay, easing, fill: "both" });
  const pageColor = () => getComputedStyle(q(".rc-pill button.is-on, .rc-chip.is-main") ?? document.body).backgroundColor;

  const T = (window.T = { spring, wait });

  // 1. The Gantt builds up in date order, and stretches when you zoom.
  T.gantt = () => {
    css(`.gantt-frame,.gantt-feature,.gantt-links,.gantt-marker{animation:none!important}`);
    const drawLinks = (at) =>
      qa(".gantt-links > path").forEach((p, i) => {
        const len = p.getTotalLength(),
          d = at + i * 45;
        p.style.markerEnd = "none";
        setTimeout(() => (p.style.markerEnd = ""), d + 210);
        p.animate(
          [
            { strokeDasharray: `${len} ${len}`, strokeDashoffset: len },
            { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }
          ],
          { duration: 260, delay: d, easing: move, fill: "backwards" }
        );
      });
    const read = () =>
      new Map(
        [...qa(".gantt-feature"), ...qa(".gantt-group-summary")].map((e) => [
          e.dataset.featureId ?? "sum " + e.textContent,
          { x: e.getBoundingClientRect().left, w: e.offsetWidth }
        ])
      );
    let before = new Map();
    /** From the old size to the new one: every bar keeps its row and stretches to its new dates. */
    T.zoomGantt = () => {
      const old = before;
      for (const [id, now] of read()) {
        const e =
            qa(".gantt-feature").find((f) => f.dataset.featureId === id) ??
            qa(".gantt-group-summary").find((x) => "sum " + x.textContent === id),
          o = old.get(id);
        if (o)
          e.animate(
            [
              { transform: `translateX(${o.x - now.x}px)`, width: `${o.w}px` },
              { transform: "none", width: `${now.w}px` }
            ],
            { duration: 520, easing: power }
          );
      }
      for (const c of qa(".gantt-content-header, .gantt-columns, .gantt-marker"))
        c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 140, easing: out, fill: "backwards" });
      drawLinks(400);
    };
    T.drawGantt = () => {
      const bars = qa(".gantt-feature").sort(
        (a, b) => parseFloat(a.style.left) - parseFloat(b.style.left) || a.getBoundingClientRect().top - b.getBoundingClientRect().top
      );
      const start = 120,
        gap = 60,
        ms = 460;
      bars.forEach((f, i) => {
        const w = f.offsetWidth,
          at = start + i * gap,
          h = 22;
        f.animate(
          [
            { width: `${Math.min(h, w)}px`, opacity: 0 },
            { opacity: 1, offset: 0.12 },
            { width: `${w}px`, opacity: 1 }
          ],
          { duration: ms, delay: at, easing: out, fill: "backwards" }
        );
        for (const l of qa(".gantt-bar-label", f))
          l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: at + ms * 0.45, fill: "backwards" });
      });
      qa(".gantt-group-summary").forEach((s) => {
        const near = bars.findIndex((b) => s.closest(".gantt-feature-group").contains(b));
        s.animate([{ clipPath: "inset(-40px 100% -8px 0)" }, { clipPath: "inset(-40px -420px -8px 0)" }], {
          duration: 620,
          delay: start + Math.max(0, near) * gap - 40,
          easing: out,
          fill: "backwards"
        });
      });
      const end = start + (bars.length - 1) * gap + ms * 0.7;
      drawLinks(end - 120);
      qa(".gantt-marker").forEach((m, i) => {
        const today = m.classList.contains("is-today"),
          at = today ? 40 : end - 60 + i * 30;
        q(".gantt-marker-line", m)?.animate([{ clipPath: "inset(0 -4px 100% -4px)" }, { clipPath: "inset(0 -4px 0% -4px)" }], {
          duration: today ? 520 : 320,
          delay: at,
          easing: out,
          fill: "backwards"
        });
        q(".gantt-marker-pill", m)?.animate(
          [
            { opacity: 0, translate: "0 -8px" },
            { opacity: 1, translate: "0 0" }
          ],
          { duration: 200, delay: at, easing: out, fill: "backwards" }
        );
      });
    };
    let was = null;
    const look = () => {
      const zoom = q(".gantt-seg .active")?.textContent ?? null;
      if (zoom && zoom !== was && q(".gantt-feature") && (was !== null || seen(q(".gantt-frame"), 0.6))) {
        if (was === null) T.drawGantt();
        else T.zoomGantt();
        was = zoom;
      }
      before = read();
      requestAnimationFrame(look);
    };
    look();
  };

  // 2. A moved bar settles: the arrows bend along, rows change places by gliding, the Undo line opens instead of pushing.
  T.settle = () => {
    css(`.gantt-frame,.gantt-feature,.gantt-links,.gantt-marker{animation:none!important}`);
    let held = null;
    addEventListener("pointerdown", (e) => (held = e.target.closest?.(".gantt-feature")?.dataset.featureId ?? null), true);
    addEventListener("pointerup", () => setTimeout(() => (held = null), 60), true);
    glide(".gantt-feature", {
      within: ".gantt-feature-list",
      key: (e) => e.dataset.featureId,
      ms: 360,
      ease: spring(0.78),
      skip: () => Boolean(held),
      enter: false
    });
    glide(".gantt-sidebar-item, .gantt-sidebar-items > *", {
      within: ".gantt-sidebar",
      key: (e) => e.textContent.replace(/[A-Z][a-z]{2} \d.*$/, "").slice(0, 60),
      ms: 360,
      ease: spring(0.86),
      enter: false
    });
    glide(".schedule-board .gantt-frame", { within: ".gantt-page", key: () => "frame", ms: 260, enter: false });
    const paths = new Map();
    const look = () => {
      for (const p of qa(".gantt-links > path")) {
        const id = q("title", p)?.textContent,
          d = p.getAttribute("d"),
          o = paths.get(id);
        paths.set(id, d);
        if (o && o !== d && o.replace(/[-\d.]+/g, "") === d.replace(/[-\d.]+/g, ""))
          p.animate([{ d: `path("${o}")` }, { d: `path("${d}")` }], { duration: 360, easing: spring(0.86) });
      }
      requestAnimationFrame(look);
    };
    look();
  };

  // 3. The jobs behind it move along (today they stay where they are).
  T.ripple = ({ grab, follow, day }) => {
    const row = (id) => q(`.gantt-feature[data-feature-id="${id}"]`);
    const links = () => qa(".gantt-links > path");
    const base = new Map(links().map((p) => [p, p.getAttribute("d")]));
    const redraw = () => {
      // an arrow leaves one bar's end (or start) and reaches the next bar's; both ends follow their own bar
      for (const [p, d] of base) {
        const [, x1, y1, xm, y2, x2] = d.match(/M([\d.]+) ([\d.]+) H([\d.]+) V([\d.]+) H([\d.]+)/) ?? [];
        if (!x1) continue;
        const shift = (y) => {
          for (const [id, off] of now) if (Math.abs(mid.get(id) - y) < 6) return off;
          return 0;
        };
        const a = shift(+y1),
          b = shift(+y2);
        p.setAttribute(
          "d",
          `M${+x1 + a} ${y1} H${Math.max(+xm + a, +x2 + b + 12 - (+x2 + 12 - +xm > 0 ? +x2 + 12 - +xm : 0))} V${y2} H${+x2 + b}`
        );
      }
    };
    const now = new Map([[grab, 0], ...follow.flat().map((id) => [id, 0])]);
    const top = q(".gantt-links").getBoundingClientRect().top;
    const mid = new Map([...now.keys()].map((id) => [id, row(id).getBoundingClientRect().top + row(id).offsetHeight / 2 - top]));
    const left = new Map([...now.keys()].map((id) => [id, parseFloat(row(id).style.left)]));
    const put = (id, v) => {
      now.set(id, v);
      row(id).style.left = `${left.get(id) + v}px`;
    };
    const ghost = (id) => {
      const f = row(id),
        g = make(
          "div",
          `position:absolute;left:${left.get(id)}px;top:${q(".gantt-bar", f).offsetTop}px;width:${f.offsetWidth}px;height:${q(".gantt-bar", f).offsetHeight}px;border-radius:99px;border:1.5px dashed var(--rc-muted);opacity:0;pointer-events:none`
        );
      f.parentElement.append(g);
      g.animate([{ opacity: 0 }, { opacity: 0.75 }], { duration: 160, fill: "both" });
      return g;
    };
    const tag = (id, text) => {
      const f = row(id),
        t = make(
          "div",
          `position:absolute;left:50%;top:-15px;translate:-50% 0;padding:0 8px;border-radius:99px;background:var(--rc-ink);color:var(--rc-bg);font:600 11px/20px var(--rc-font);white-space:nowrap;pointer-events:none;z-index:6`,
          text
        );
      f.append(t);
      t.animate(
        [
          { opacity: 0, scale: 0.6, transform: "translateY(6px)" },
          { opacity: 1, scale: 1, transform: "none" }
        ],
        { duration: 300, easing: spring(0.65), fill: "both" }
      );
      return t;
    };
    const slide = (id, to, ms, ease) => {
      const from = now.get(id),
        t0 = performance.now();
      return new Promise((ok) => {
        const tick = () => {
          const t = Math.min(1, (performance.now() - t0) / ms);
          put(id, from + (to - from) * ease(t));
          redraw();
          if (t < 1) requestAnimationFrame(tick);
          else ok();
        };
        tick();
      });
    };
    const bounce = (t) => 1 - Math.exp(-6.2 * t) * (Math.cos(5.4 * t) + (6.2 / 5.4) * Math.sin(5.4 * t));
    let from = null,
      old = null,
      note = null;
    const label = (d) => `${d > 0 ? "+" : ""}${d} day${Math.abs(d) === 1 ? "" : "s"}`;
    addEventListener(
      "pointerdown",
      (e) => {
        if (e.target.closest?.(".gantt-feature") !== row(grab)) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        from = e.clientX;
        old = ghost(grab);
      },
      true
    );
    addEventListener(
      "pointermove",
      (e) => {
        if (from === null) return;
        e.stopImmediatePropagation();
        put(grab, e.clientX - from);
        const d = Math.round((e.clientX - from) / day);
        note ??= tag(grab, "");
        note.textContent = label(d);
        redraw();
      },
      true
    );
    addEventListener(
      "pointerup",
      async (e) => {
        if (from === null) return;
        e.stopImmediatePropagation();
        const d = Math.round((e.clientX - from) / day);
        from = null;
        const extra = [];
        slide(grab, d * day, 260, bounce);
        await wait(150);
        for (const wave of follow) {
          for (const id of wave) {
            extra.push(ghost(id), tag(id, label(d)));
            slide(id, d * day, 420, bounce);
            await wait(90);
          }
          await wait(130);
        }
        await wait(1100);
        for (const x of [old, note, ...extra])
          x.animate([{ opacity: getComputedStyle(x).opacity }, { opacity: 0 }], { duration: 260, fill: "both" });
      },
      true
    );
  };

  // 4. Cards make room, and the card lands where you let go. 6. A finished job gets its check.
  T.kanban = ({ finish = false } = {}) => {
    css(`.kan-landing{visibility:hidden}`);
    const flying = (e) => e.closest("[style*='position: fixed']");
    const isSlot = (e) => e.classList.contains("dragging");
    let holding = false;
    glide(".sched-kan-card", {
      within: ".sched-kanban",
      key: (e) => e.title,
      ms: 300,
      ease: spring(0.8),
      skip: (e) => holding || isSlot(e) || Boolean(flying(e)),
      enter: false
    });
    rollOn(".sched-kan-head b");
    let card = null;
    addEventListener("pointerdown", (e) => (card = e.target.closest?.(".sched-kan-card")?.title ?? null), true);
    addEventListener(
      "pointerup",
      () => {
        const board = q(".sched-kanban");
        const slot = card && qa(".sched-kan-card", board).find((c) => c.title === card && !flying(c));
        const air = qa(".sched-kan-card").find((c) => c.title === card && flying(c));
        if (!slot || !air) return;
        holding = true;
        // the board as it looks at this moment stays up until the program has saved and drawn the new one
        const a = air.getBoundingClientRect(),
          s = slot.getBoundingClientRect(),
          b = board.getBoundingClientRect(),
          copy = board.cloneNode(true);
        copy.style.cssText += `;position:fixed;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;margin:0;z-index:40;animation:none`;
        qa("*", copy).forEach((x) => (x.style.animation = "none"));
        const mine = qa(".sched-kan-card", copy)[qa(".sched-kan-card", board).indexOf(slot)];
        const solid = air.cloneNode(true);
        solid.classList.remove("dragging");
        solid.style.cssText = `${slot.getAttribute("style") ?? ""};animation:none;transition:none;transform:none;opacity:1;margin:0;visibility:visible`;
        mine.replaceWith(solid);
        board.after(copy);
        board.classList.add("kan-landing");
        air.closest("[style*='position: fixed']").style.opacity = 0;
        const dx = a.left + a.width / 2 - s.left - s.width / 2,
          dy = a.top + a.height / 2 - s.top - s.height / 2;
        solid.style.zIndex = 5;
        solid.style.position = "relative";
        solid.animate(
          [
            { transform: `translate(${dx}px,${dy}px) rotate(3deg) scale(1.03)`, boxShadow: "0 18px 40px rgb(0 0 0/.2)" },
            { transform: "none", boxShadow: "0 0 0 rgb(0 0 0/0)" }
          ],
          { duration: 420, easing: spring(0.68) }
        );
        const lane = solid.closest(".sched-kan-lane"),
          tone = getComputedStyle(q(".sched-kan-dot", lane)).backgroundColor;
        // the cards beside it feel the landing
        const row = qa(".sched-kan-card", lane),
          at = row.indexOf(solid);
        row.forEach((c, i) => {
          if (c !== solid)
            c.animate(
              [
                { transform: "none" },
                { transform: `translateY(${(i > at ? 5 : -5) / Math.abs(i - at)}px)`, offset: 0.35 },
                { transform: "none" }
              ],
              { duration: 380, delay: 110, easing: out }
            );
        });
        lane.animate(
          [
            { boxShadow: `inset 0 0 0 0 ${tone}` },
            { boxShadow: `inset 0 0 0 2px ${tone}`, offset: 0.25 },
            { boxShadow: `inset 0 0 0 0 ${tone}` }
          ],
          { duration: 700, delay: 120 }
        );
        if (finish) setTimeout(() => T.burst(solid, tone), 210);
        // the Undo line opens above and moves the board down: the copy glides along
        let down = 0;
        const follow = () => {
          if (!copy.isConnected) return;
          down += (board.getBoundingClientRect().top - b.top - down) * 0.2;
          copy.style.translate = `0 ${down.toFixed(2)}px`;
          requestAnimationFrame(follow);
        };
        follow();
        const clear = () => {
          const real = qa(".sched-kan-card", board).find((c) => c.title === card && !flying(c));
          const same = real && Math.abs(real.getBoundingClientRect().left - s.left) < 6;
          if (!same && performance.now() - t0 < 4000) return requestAnimationFrame(clear);
          board.classList.remove("kan-landing");
          copy.remove();
          setTimeout(() => (holding = false), 60);
        };
        const t0 = performance.now();
        setTimeout(clear, finish ? 1250 : 720);
      },
      true
    );
  };
  T.burst = (card, tone) => {
    const b = card.getBoundingClientRect(),
      size = 44,
      x = b.left + b.width / 2,
      y = b.top + b.height / 2;
    const disc = make(
      "div",
      `position:fixed;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:${tone};display:grid;place-items:center;z-index:60;pointer-events:none`,
      check(28, "#fff", 3)
    );
    document.body.append(disc);
    disc.animate([{ scale: 0 }, { scale: 1 }], { duration: 380, easing: spring(0.55), fill: "both" });
    draw(q("path", disc), 260, 140);
    disc.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.7)" }], { duration: 200, delay: 820, easing: out, fill: "forwards" });
    const ring = make(
      "div",
      `position:fixed;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:3px solid ${tone};z-index:59;pointer-events:none`
    );
    document.body.append(ring);
    ring.animate(
      [
        { scale: 0.5, opacity: 0.8 },
        { scale: 2.1, opacity: 0 }
      ],
      { duration: 620, easing: power, fill: "both" }
    );
    const colors = [tone, "#ffd45c", "#47a8fd", "#ff8a5c"];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2,
        r = 62 + ((i * 37) % 40),
        p = make(
          "div",
          `position:fixed;left:${x - 4}px;top:${y - 4}px;width:${i % 3 ? 7 : 9}px;height:${i % 3 ? 7 : 9}px;border-radius:${i % 2 ? "50%" : "2px"};background:${colors[i % 4]};z-index:58;pointer-events:none`
        );
      document.body.append(p);
      p.animate(
        [
          { transform: "translate(0,0) scale(.4) rotate(0)", opacity: 1 },
          {
            transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(1) rotate(${120 + i * 20}deg)`,
            opacity: 1,
            offset: 0.55
          },
          {
            transform: `translate(${Math.cos(a) * r * 1.12}px,${Math.sin(a) * r * 1.12 + 26}px) scale(.5) rotate(${200 + i * 30}deg)`,
            opacity: 0
          }
        ],
        { duration: 820, delay: 60, easing: power, fill: "both" }
      );
    }
    setTimeout(
      () =>
        qa("body > div").forEach(
          (d) => d.style.zIndex >= 58 && d.style.zIndex <= 60 && d.style.position === "fixed" && !d.id && d.remove()
        ),
      1500
    );
  };

  // 5. Months slide the way you go.
  T.month = () => {
    css(`.sched-cal-cell,.sched-cal-blank{animation:none!important}`);
    addEventListener(
      "click",
      (e) => {
        const b = e.target.closest?.(".sched-monthnav .sched-icon-btn");
        if (!b) return;
        const way = b === qa(".sched-monthnav .sched-icon-btn")[0] ? -1 : 1,
          grid = q(".sched-cal-grid"),
          title = q(".sched-month-title").textContent,
          old = grid.cloneNode(true),
          head = q(".sched-monthbar-heading").cloneNode(true),
          stamp = q(".sched-datestamp").cloneNode(true);
        const start = () => {
          if (q(".sched-month-title").textContent === title) return requestAnimationFrame(start);
          const g = q(".sched-cal-grid"),
            box = g.parentElement,
            w = g.offsetWidth + 14,
            time = { duration: 420, easing: power, fill: "both" };
          box.style.position = "relative";
          box.style.overflow = "clip";
          old.style.cssText += `;position:absolute;left:${g.offsetLeft}px;top:${g.offsetTop}px;width:${g.offsetWidth}px;margin:0`;
          box.append(old);
          old.animate([{ transform: "none" }, { transform: `translateX(${-way * w}px)` }], time).finished.then(() => {
            old.remove();
            box.style.overflow = "";
          });
          g.animate([{ transform: `translateX(${way * w}px)` }, { transform: "none" }], time);
          for (const [sel, was] of [
            [".sched-monthbar-heading", head],
            [".sched-datestamp", stamp]
          ]) {
            const n = q(sel);
            was.style.cssText += `;position:absolute;left:${n.offsetLeft}px;top:${n.offsetTop}px;margin:0`;
            n.after(was);
            was
              .animate(
                [
                  { transform: "none", opacity: 1 },
                  { transform: `translateX(${-way * 22}px)`, opacity: 0 }
                ],
                { duration: 160, easing: out, fill: "both" }
              )
              .finished.then(() => was.remove());
            n.animate(
              [
                { transform: `translateX(${way * 26}px)`, opacity: 0 },
                { transform: "none", opacity: 1 }
              ],
              { duration: 300, delay: 90, easing: power, fill: "backwards" }
            );
          }
        };
        requestAnimationFrame(start);
      },
      true
    );
  };

  // 7. Progress bars fill up to their number.
  T.fill = () =>
    onSight(".hs-progress-track > i", (bar, i) => {
      const w = bar.style.width,
        n = q("b", bar.closest(".hs-progress")),
        value = parseFloat(w) || 0;
      bar.animate([{ width: "0%" }, { width: w }], { duration: 760, delay: 90 + i * 55, easing: power, fill: "backwards" });
      if (n && value) {
        const html = n.innerHTML;
        count(n, value, 760, 90 + i * 55, "%");
        setTimeout(() => (n.innerHTML = html), 900 + i * 55);
      }
    });

  // 8. Charts draw themselves. 9. And change shape when the period changes.
  const chart = {
    bars: (w) => qa(".recharts-bar-rectangle path", w),
    line: (w) => q(".recharts-line-curve", w)
  };
  const grow = (p, delay, ms = 560) => {
    p.style.transformBox = "fill-box";
    p.style.transformOrigin = "50% 100%";
    p.animate([{ transform: "scaleY(0)" }, { transform: "none" }], { duration: ms, delay, easing: spring(0.82), fill: "backwards" });
  };
  T.charts = () => {
    css(`.recharts-responsive-container{animation:none!important}`);
    onSight(
      ".recharts-wrapper",
      (w) => {
        qa(".recharts-cartesian-grid line", w).forEach((l, i) =>
          l.animate([{ clipPath: "inset(-2px 100% -2px 0)" }, { clipPath: "inset(-2px 0 -2px 0)" }], {
            duration: 380,
            delay: i * 30,
            easing: out,
            fill: "backwards"
          })
        );
        const bars = chart.bars(w),
          half = bars.length / Math.max(1, qa(".recharts-bar", w).length);
        bars.forEach((p, i) => grow(p, 160 + (i % half) * 70 + (i >= half ? 45 : 0)));
        const line = chart.line(w);
        if (line) {
          const len = line.getTotalLength();
          line.animate(
            [
              { strokeDasharray: `${len} ${len}`, strokeDashoffset: len },
              { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }
            ],
            { duration: 900, delay: 200, easing: move, fill: "backwards" }
          );
          const dots = qa(".recharts-line-dot", w);
          dots.forEach((d, i) => {
            d.style.transformBox = "fill-box";
            d.style.transformOrigin = "center";
            d.animate([{ scale: 0 }, { scale: 1 }], {
              duration: 260,
              delay: 220 + (i / Math.max(1, dots.length - 1)) * 760,
              easing: spring(0.55),
              fill: "backwards"
            });
          });
        }
      },
      0.97
    );
    onSight(".reports-efficiency-row > span > i", (b, i) =>
      b.animate([{ clipPath: "inset(0 100% 0 0 round 99px)" }, { clipPath: "inset(0 0% 0 0 round 99px)" }], {
        duration: 760,
        delay: i * 60,
        easing: power,
        fill: "backwards"
      })
    );
  };
  T.morph = () => {
    /** The line bends from the shape it has now to the new one; if the chart hands over another shape meanwhile, it bends on to that. */
    const bend = (w, line) => {
      const st = (w.bend ??= { made: null, goal: null, pts: null, to: null, t0: 0 }),
        d = line.getAttribute("d");
      if (d !== st.made && d !== st.goal) {
        const len = line.getTotalLength(),
          to = Array.from({ length: 61 }, (_, i) => line.getPointAtLength((len * i) / 60)).map((p) => [p.x, p.y]);
        line.style.strokeDasharray = "none";
        line.style.transition = "none";
        const first = !st.pts,
          going = performance.now() - st.t0 < 460;
        Object.assign(st, { goal: d, to });
        if (first) Object.assign(st, { pts: to, from: to, made: d, t0: -1e9 });
        else if (!going) {
          Object.assign(st, { from: st.pts, t0: performance.now() });
          qa(".recharts-line-dot", w).forEach((o) =>
            o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 380, fill: "backwards" })
          );
          qa('[class*="xAxis"] text', w).forEach((t) =>
            t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 120, fill: "backwards" })
          );
        }
      }
      if (st.made === st.goal) return;
      const t = Math.min(1, (performance.now() - st.t0) / 460),
        k = 1 - (1 - t) ** 3;
      st.pts = st.to.map(([x, y], i) => [st.from[i][0] + (x - st.from[i][0]) * k, st.from[i][1] + (y - st.from[i][1]) * k]);
      st.made = t < 1 ? "M" + st.pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L") : st.goal;
      line.setAttribute("d", st.made);
    };
    /** Every month keeps its own column: it slides to its new place and size; months that come in grow from the ground. */
    const slide = (w) => {
      const at = w.getBoundingClientRect(),
        st = (w.months ??= new Map()),
        first = !st.size,
        now = performance.now();
      const ticks = qa('[class*="xAxis"] text', w).map((t) => {
        const b = t.getBoundingClientRect();
        return { name: t.textContent, x: b.left + b.width / 2 - at.left };
      });
      qa(".recharts-bar", w).forEach((series, n) => {
        const bars = chart.bars(w).filter((p) => series.contains(p));
        if (bars.length !== ticks.length) return;
        const seen = new Set();
        for (const p of bars) {
          const b = p.getBBox(),
            mid = b.x + b.width / 2,
            id = n + ticks.reduce((a, t) => (Math.abs(t.x - mid) < Math.abs(a.x - mid) ? t : a)).name,
            goal = [b.x, b.y, b.width, b.height];
          seen.add(id);
          let m = st.get(id);
          if (!m)
            st.set(id, (m = { goal, from: first ? goal : [b.x, b.y + b.height, b.width, 0], cur: goal, t0: first ? -1e9 : now + 90 }));
          else if (goal.some((v, k) => Math.abs(v - m.goal[k]) > 0.5)) Object.assign(m, { goal, from: m.cur, t0: now });
          const t = Math.min(1, Math.max(0, (now - m.t0) / 460)),
            k = 1 - (1 - t) ** 3;
          m.cur = m.goal.map((v, q) => m.from[q] + (v - m.from[q]) * k);
          p.style.transition = "none";
          p.style.transformOrigin = "0 0";
          p.style.transformBox = "view-box";
          p.style.transform =
            t < 1
              ? `translate(${m.cur[0]}px,${m.cur[1]}px) scale(${m.cur[2] / b.width},${m.cur[3] / b.height}) translate(${-b.x}px,${-b.y}px)`
              : "";
        }
        for (const id of [...st.keys()]) if (+id[0] === n && !seen.has(id)) st.delete(id);
      });
    };
    const look = () => {
      qa(".recharts-wrapper").forEach((w) => {
        const line = chart.line(w);
        if (line) bend(w, line);
        else slide(w);
      });
      requestAnimationFrame(look);
    };
    look();
  };

  // 10. Rows glide to their new place.
  const rowName = (r) => q(".hs-link, .hs-row-name", r)?.textContent ?? r.textContent.slice(0, 40);
  // the opening's own rise would start again on every row that changes place
  const still = () => css(`.hs-table-wrap tbody tr{animation:none!important}`);
  T.rows = ({ gap = 14 } = {}) => {
    still();
    glide("tbody tr", { within: ".hs-table-wrap table", key: rowName, ms: 380, ease: spring(0.86), gap });
  };

  // 11. The name you press flies into its panel.
  T.fly = () =>
    addEventListener(
      "click",
      (e) => {
        const link = e.target.closest?.("tbody .hs-link");
        if (!link) return;
        const a = link.getBoundingClientRect(),
          s = getComputedStyle(link),
          name = make(
            "div",
            `position:fixed;left:0;top:0;z-index:400;pointer-events:none;white-space:nowrap;font:${s.font};color:${s.color};transform-origin:0 50%`,
            link.textContent
          );
        const t0 = performance.now();
        let box = null,
          ink = "";
        const tick = () => {
          const t = Math.min(1, (performance.now() - t0) / 440);
          box ??= q(".project-dialog input");
          if (box && !name.isConnected) {
            document.body.append(name);
            ink = getComputedStyle(box).color;
            box.style.color = "transparent";
            link.style.opacity = 0.25;
          }
          if (box) {
            const b = box.getBoundingClientRect(),
              pad = parseFloat(getComputedStyle(box).paddingLeft) + 1,
              k = 1 - (1 - t) ** 4,
              x = a.left + (b.left + pad - a.left) * k,
              y = a.top + (b.top + b.height / 2 - a.height / 2 - a.top) * k - Math.sin(k * Math.PI) * 26,
              big = parseFloat(getComputedStyle(box).fontSize) / parseFloat(s.fontSize);
            name.style.transform = `translate(${x}px,${y}px) scale(${1 + (big - 1) * k + Math.sin(k * Math.PI) * 0.12})`;
            if (k > 0.6) name.style.color = ink;
          }
          if (t < 1) return requestAnimationFrame(tick);
          name.remove();
          if (box) box.style.color = "";
          link.style.opacity = "";
          link.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 200 });
        };
        requestAnimationFrame(tick);
      },
      true
    );

  // 12. A new row opens its place and glows once. 13. A deleted row closes.
  T.newRow = () => {
    let names = null;
    const look = () => {
      const rows = qa(".hs-table-wrap tbody tr");
      if (rows.length) {
        const now = new Set(rows.map(rowName));
        if (names && now.size > names.size)
          for (const r of rows)
            if (!names.has(rowName(r))) {
              const glow = getComputedStyle(q(".rc-chip.is-main")).backgroundColor;
              for (const c of r.children) {
                c.animate(
                  [
                    { boxShadow: `inset 0 0 0 60px color-mix(in srgb, ${glow} 26%, transparent)` },
                    { boxShadow: `inset 0 0 0 60px color-mix(in srgb, ${glow} 26%, transparent)`, offset: 0.3 },
                    { boxShadow: `inset 0 0 0 60px color-mix(in srgb, ${glow} 0%, transparent)` }
                  ],
                  { duration: 1700, delay: 180, easing: "ease-out", fill: "backwards" }
                );
                for (const k of c.children)
                  k.animate(
                    [
                      { opacity: 0, transform: "translateY(-10px)" },
                      { opacity: 1, transform: "none" }
                    ],
                    { duration: 300, delay: 200, easing: out, fill: "backwards" }
                  );
              }
            }
        names = now;
      }
      requestAnimationFrame(look);
    };
    look();
    T.rows({ gap: 0 });
  };
  T.goneRow = () => {
    still();
    let last = new Map();
    const look = () => {
      const table = q(".hs-table-wrap table"),
        rows = qa("tbody tr", table ?? document.createElement("i")),
        now = new Map(
          rows.map((r) => [
            rowName(r),
            { html: r.outerHTML, y: place(r, table).y, h: r.offsetHeight, cells: [...r.children].map((c) => c.offsetWidth) }
          ])
        );
      if (rows.length && last.size > now.size)
        for (const [k, o] of last)
          if (!now.has(k)) {
            const ghost = make(
              "table",
              `position:absolute;left:0;top:${o.y}px;width:${table.offsetWidth}px;table-layout:fixed;border-collapse:collapse;transform-origin:50% 0;pointer-events:none`,
              `<tbody>${o.html}</tbody>`
            );
            ghost.className = table.className;
            [...q("tr", ghost).children].forEach((c, i) => (c.style.width = `${o.cells[i]}px`));
            table.parentElement.style.position = "relative";
            table.after(ghost);
            ghost
              .animate(
                [
                  { transform: "none", opacity: 1, clipPath: "inset(0)" },
                  { transform: "translateX(-28px)", opacity: 0, clipPath: "inset(0)" }
                ],
                { duration: 220, easing: "cubic-bezier(.4,0,1,1)", fill: "both" }
              )
              .finished.then(() => ghost.remove());
          }
      if (rows.length) last = now;
      requestAnimationFrame(look);
    };
    look();
    glide("tbody tr", { within: ".hs-table-wrap table", key: rowName, ms: 420, ease: move, enter: false });
  };

  // 14. One highlight that glides from row to row.
  T.highlight = () => {
    css(
      `.hs-table-wrap tbody tr,.hs-table-wrap tbody tr>td{background-color:transparent!important}.hs-table-wrap{isolation:isolate}#hl{position:absolute;left:0;top:0;z-index:-1;border-radius:12px;background:var(--rc-wash);opacity:0;pointer-events:none}`
    );
    const hl = make("div", "");
    hl.id = "hl";
    let on = null;
    addEventListener(
      "pointermove",
      (e) => {
        const r = e.target.closest?.(".hs-table-wrap tbody tr") ?? null;
        if (r === on) return;
        const wrap = q(".hs-table-wrap");
        if (!hl.isConnected) {
          wrap.style.position = "relative";
          wrap.append(hl);
        }
        const from = getComputedStyle(hl);
        if (r) {
          const at = place(r, wrap),
            to = {
              transform: `translate(${Math.max(0, at.x)}px,${at.y}px)`,
              height: `${r.offsetHeight}px`,
              width: `${Math.min(r.offsetWidth, wrap.clientWidth)}px`,
              opacity: 1
            };
          if (on)
            hl.animate(
              [
                { transform: from.transform, height: from.height },
                { transform: to.transform, height: to.height }
              ],
              { duration: 180, easing: out }
            );
          else hl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
          Object.assign(hl.style, to);
        } else {
          hl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
          hl.style.opacity = 0;
        }
        on = r;
      },
      true
    );
  };

  // 15. The save button answers: a ring while it saves, then a check.
  T.save = () => {
    let face = null,
      btn = null;
    T.saving = () => {
      btn = qa(".project-dialog-actions button").at(-1);
      const c = getComputedStyle(btn).color;
      btn.style.position = "relative";
      face = make(
        "span",
        "position:absolute;inset:0;display:grid;place-items:center",
        `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" style="display:block"><circle cx="12" cy="12" r="9" stroke="${c}" stroke-opacity=".28" stroke-width="2.6"/><path d="M12 3a9 9 0 0 1 9 9" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/></svg>`
      );
      css(`.t-saving{color:transparent!important;opacity:1!important}.t-saving>:not(span:last-child){opacity:0!important}`);
      btn.append(face);
      const keep = () => {
        if (!btn.isConnected) return;
        btn.classList.add("t-saving");
        if (!face.isConnected) btn.append(face);
        requestAnimationFrame(keep);
      };
      keep();
      face.animate(
        [
          { opacity: 0, scale: 0.5 },
          { opacity: 1, scale: 1 }
        ],
        { duration: 160, easing: out }
      );
      q("svg", face).animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 760, iterations: Infinity });
      T.saved = () => {
        const ring = q("svg", face);
        ring.animate(
          [
            { opacity: 1, scale: 1 },
            { opacity: 0, scale: 0.6 }
          ],
          { duration: 120, fill: "both" }
        );
        const ok = make("span", "position:absolute;inset:0;display:grid;place-items:center", check(22, c, 3));
        face.append(ok);
        draw(q("path", ok), 240, 60);
        btn.animate([{ scale: 1 }, { scale: 1.045, offset: 0.4 }, { scale: 1 }], { duration: 320, easing: out });
      };
    };
    addEventListener("click", (e) => e.target.closest?.(".project-dialog-actions button:last-child") && T.saving(), true);
  };

  // 16. The box that is wrong shakes its head once.
  T.shake = (sel) => {
    for (const e of qa(sel)) {
      e.animate(
        [0, -7, 6, -4, 3, -1, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 380, easing: "ease-out" }
      );
      e.animate(
        [
          { boxShadow: "0 0 0 2px var(--rc-red,#e5484d)" },
          { boxShadow: "0 0 0 2px var(--rc-red,#e5484d)", offset: 0.6 },
          { boxShadow: "0 0 0 0 transparent" }
        ],
        { duration: 1500 }
      );
    }
  };

  // 17. The bell rings when something new arrives (today it only swings under the mouse).
  T.bell = () => {
    const b = q('.topbar-actions .icon-button[aria-label^="Notifications"], .topbar-actions [aria-label*="otification"]'),
      i = q("svg", b);
    i.style.transformOrigin = "50% 12%";
    i.animate(
      [0, 16, -13, 10, -7, 4, -2, 0].map((d) => ({ transform: `rotate(${d}deg)` })),
      { duration: 900, easing: "ease-out" }
    );
    const c =
      q("[data-t-count]", b) ??
      make(
        "span",
        "position:absolute;right:2px;top:2px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#e5484d;color:#fff;font:600 10px/16px var(--rc-font);text-align:center;box-sizing:border-box"
      );
    c.dataset.tCount = 1;
    c.textContent = Number(c.textContent || 0) + 1;
    b.style.position = "relative";
    if (!c.isConnected && !q(".badge, [class*=count], [class*=dot]", b)) b.append(c);
    c.animate([{ scale: 0 }, { scale: 1 }], { duration: 320, delay: 80, easing: spring(0.5), fill: "backwards" });
  };

  // 18. The picture of a page does one small thing.
  /** A drawing's own turn sits on its group; the movement goes on a group around it, so the two never mix. */
  const around = (e) => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    e.before(g);
    g.append(e);
    return g;
  };
  const parts = {
    clock: (s) => {
      const p = qa("path", s),
        hands = p.filter((x) => /^M130 106L/.test(x.getAttribute("d"))),
        second = p.find((x) => /^M130 106V146/.test(x.getAttribute("d")));
      const turn = (e, deg, ms, d = 0) => {
        e.style.transformOrigin = "130px 106px";
        e.animate([{ transform: `rotate(${-deg}deg)` }, { transform: "none" }], {
          duration: ms,
          delay: d,
          easing: spring(0.8),
          fill: "backwards"
        });
      };
      turn(hands[0], 60, 1200, 150);
      turn(hands[1], 720, 1200, 150);
      if (second) turn(second, 360, 1200, 150);
      const g = around(q("svg > g", s.parentElement) ?? q("g", s));
      g.style.transformBox = "fill-box";
      g.style.transformOrigin = "50% 90%";
      g.animate(
        [0, 0, 5, -5, 4, -3, 1, 0].map((r) => ({ rotate: `${r}deg` })),
        { duration: 900, delay: 900 }
      );
    },
    calendar: (s) => {
      const tick = q('path[stroke="#7a4300"]', s),
        tile = tick.previousElementSibling,
        len = tick.getTotalLength();
      qa("rect", s)
        .filter((r) => /^#(dfe6ee|eef2f6)/.test(r.getAttribute("fill")))
        .forEach((r, i) => {
          r.style.transformBox = "fill-box";
          r.style.transformOrigin = "center";
          r.animate([{ scale: 0 }, { scale: 1 }], { duration: 280, delay: 180 + i * 28, easing: spring(0.65), fill: "backwards" });
        });
      tile.style.transformBox = "fill-box";
      tile.style.transformOrigin = "center";
      tile.animate([{ scale: 0 }, { scale: 1 }], { duration: 420, delay: 680, easing: spring(0.45), fill: "backwards" });
      tick.animate(
        [
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDasharray: len, strokeDashoffset: 0 }
        ],
        { duration: 260, delay: 940, easing: out, fill: "backwards" }
      );
    },
    cards: (s) =>
      qa("g > g", s)
        .map(around)
        .forEach((g, i) => {
          g.style.transformOrigin = "130px 190px";
          const back = [24, -22, 0][i] ?? 0;
          g.animate(
            [
              { rotate: `${back}deg`, translate: i === 2 ? "0 0" : "0 6px" },
              { rotate: "0deg", translate: "0 0" }
            ],
            { duration: 700, delay: 200 + i * 50, easing: spring(0.55), fill: "backwards" }
          );
        }),
    bars: (s) => {
      const p = qa("g > path", s),
        cols = [p.slice(2, 5), p.slice(5, 8), p.slice(8, 11)];
      cols.forEach((c, i) =>
        c.forEach((e) => {
          e.style.transformOrigin = "130px 180px";
          e.animate([{ transform: "scaleY(.06)" }, { transform: "none" }], {
            duration: 560,
            delay: 160 + i * 130,
            easing: spring(0.62),
            fill: "backwards"
          });
        })
      );
      const len = 200;
      p.slice(11, 13).forEach((a) =>
        a.animate(
          [
            { strokeDasharray: len, strokeDashoffset: len },
            { strokeDasharray: len, strokeDashoffset: 0 }
          ],
          { duration: 480, delay: 620, easing: move, fill: "backwards" }
        )
      );
      p.slice(13).forEach((h) => {
        h.style.transformBox = "fill-box";
        h.style.transformOrigin = "30% 70%";
        h.animate([{ scale: 0 }, { scale: 1 }], { duration: 340, delay: 1000, easing: spring(0.5), fill: "backwards" });
      });
      qa("ellipse", s).forEach((e) => e.animate([{ opacity: 0 }, { opacity: 0.5 }], { duration: 200, delay: 900, fill: "backwards" }));
    },
    tower: (s) => {
      const cable = q('path[d^="M106 43"]', s),
        load = cable?.nextElementSibling;
      for (const e of [cable, load]) {
        if (!e) continue;
        e.style.transformOrigin = "106px 38px";
        e.animate(
          [0, 16, -12, 8, -5, 2, 0].map((d) => ({ transform: `rotate(${d}deg)` })),
          { duration: 1500, delay: 200, easing: "ease-in-out" }
        );
      }
      qa("rect", s)
        .filter((r) => /^#(dff1ff|ffe9a6)/.test(r.getAttribute("fill")))
        .forEach((r, i) =>
          r.animate([{ fill: "#2b5f9e" }, { fill: "#fff3b8", offset: 0.4 }, { fill: r.getAttribute("fill") }], {
            duration: 520,
            delay: 250 + ((i * 7) % 9) * 95,
            fill: "backwards"
          })
        );
    },
    toolbox: (s) =>
      qa("g > g", s)
        .slice(0, 2)
        .map(around)
        .forEach((g, i) => {
          g.style.transformBox = "fill-box";
          g.style.transformOrigin = "50% 100%";
          g.animate(
            [
              { translate: "0 62px", rotate: `${i ? -14 : 12}deg` },
              { translate: "0 0", rotate: "0deg" }
            ],
            { duration: 640, delay: 180 + i * 130, easing: spring(0.5), fill: "backwards" }
          );
        }),
    blueprint: (s) => {
      const g = q("g", s),
        kids = [...g.children],
        right = kids.filter(
          (k) => /translate|^M212/.test(k.getAttribute("d") ?? "") || +k.getAttribute("x") === 204 || +k.getAttribute("cx") === 219
        );
      kids
        .filter((k) => !right.includes(k))
        .slice(0, 4)
        .forEach((k) =>
          k.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], {
            duration: 720,
            delay: 160,
            easing: out,
            fill: "backwards"
          })
        );
      right.forEach((k) =>
        k.animate([{ translate: "-162px 0" }, { translate: "0 0" }], { duration: 720, delay: 160, easing: out, fill: "backwards" })
      );
      qa("g g path", s).forEach((p) => {
        const n = p.getTotalLength();
        p.animate(
          [
            { strokeDasharray: n, strokeDashoffset: n },
            { strokeDasharray: n, strokeDashoffset: 0 }
          ],
          { duration: 900, delay: 520, easing: move, fill: "backwards" }
        );
      });
    },
    radio: (s) => {
      const w = qa("g > g:first-child path", s);
      w.forEach((p, i) =>
        p.animate(
          [
            { opacity: 0, transform: "translate(8px,6px)" },
            { opacity: 1, transform: "none", offset: 0.35 },
            { opacity: 0.2, transform: "translate(-3px,-2px)" },
            { opacity: 1, transform: "none", offset: 0.8 },
            { opacity: +(p.getAttribute("opacity") ?? 1) }
          ],
          { duration: 1300, delay: 200 + i * 140, fill: "backwards" }
        )
      );
      const g = around(q("g", s));
      g.style.transformBox = "fill-box";
      g.style.transformOrigin = "50% 100%";
      g.animate(
        [0, 3, -3, 3, -2, 0].map((d) => ({ rotate: `${d}deg` })),
        { duration: 420, delay: 180 }
      );
    },
    vest: (s) => {
      const g = around(q("g", s));
      g.style.transformBox = "fill-box";
      g.style.transformOrigin = "50% 0";
      g.animate(
        [0, 9, -7, 5, -3, 1, 0].map((d) => ({ rotate: `${d}deg` })),
        { duration: 1400, delay: 160, easing: "ease-in-out" }
      );
    }
  };
  T.pictures = () => {
    const now = new WeakMap();
    const look = () => {
      for (const img of qa('.rc-sky img[src^="/look/"], .rc-hero img[src^="/look/"]')) {
        const name = img.getAttribute("src").match(/look\/(\w+)\.svg/)?.[1],
          was = now.get(img);
        if (was?.name === name) continue;
        was?.svg.remove();
        img.style.display = "";
        if (!T.svg?.[name] || !img.complete || !img.offsetHeight) continue;
        const own = T.svg[name].replace(/id="(\w+)"/g, `id="${name}-$1"`).replace(/url\(#(\w+)\)/g, `url(#${name}-$1)`), // so no two pictures share a colour's name
          svg = q("svg", make("span", "", own));
        svg.style.cssText = `display:block;overflow:visible;width:${img.offsetWidth}px;height:${img.offsetHeight}px`;
        img.style.display = "none";
        img.after(svg);
        now.set(img, { name, svg });
        parts[name]?.(svg);
      }
      requestAnimationFrame(look);
    };
    look();
  };

  // 19. Cards come up as you reach them.
  T.rise = (sel) => {
    const done = new WeakSet(qa(sel).filter((e) => seen(e, 1)));
    const look = () => {
      let i = 0;
      for (const e of qa(sel))
        if (!done.has(e) && e.getBoundingClientRect().top < innerHeight - 40) {
          done.add(e);
          e.animate(
            [
              { opacity: 0, transform: "translateY(34px)" },
              { opacity: 1, transform: "none" }
            ],
            { duration: 420, delay: 45 * i++, easing: power, fill: "backwards" }
          );
        } else if (!done.has(e)) e.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 40 });
      requestAnimationFrame(look);
    };
    look();
  };

  // 20. The sky has depth: near stars move more than far ones, the picture leans the other way.
  T.sky = () => {
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0;
    addEventListener("pointermove", (e) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = Math.min(1, e.clientY / 380) - 0.5;
    });
    const look = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      for (const s of qa(".rc-sky-stars svg")) {
        const near = (parseFloat(s.style.width) - 8) / 10;
        s.style.translate = `${(-x * 60 * near).toFixed(2)}px ${(-y * 34 * near).toFixed(2)}px`;
      }
      const pic = q('img[src^="/look/"]')?.parentElement;
      if (pic) {
        pic.style.translate = `${(x * 22).toFixed(2)}px ${(y * 10).toFixed(2)}px`;
        pic.style.rotate = `${(x * 5).toFixed(2)}deg`;
      }
      requestAnimationFrame(look);
    };
    look();
  };

  // 21. Dark opens from the switch as a circle.
  T.circle = () => {
    css(
      `::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}::view-transition-old(root){z-index:0}::view-transition-new(root){z-index:1}`
    );
    let own = false;
    addEventListener(
      "click",
      (e) => {
        const b = e.target.closest?.("button.pref-seg, .pref-seg button, button");
        if (own || !b || !/^(Light|Dark)$/.test(b.textContent.trim())) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        const at = b.getBoundingClientRect(),
          x = at.left + at.width / 2,
          y = at.top + at.height / 2,
          r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        const go = document.startViewTransition(() => {
          own = true;
          b.click();
          own = false;
        });
        go.ready.then(() =>
          document.documentElement.animate([{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], {
            duration: 620,
            easing: move,
            pseudoElement: "::view-transition-new(root)",
            fill: "both"
          })
        );
      },
      true
    );
  };
})();
