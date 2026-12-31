// What the clips add to the running program: panels and buttons that do not exist yet, in BuildFlow's own colours and sizes.
// It runs inside the page of a private copy. Nothing here is part of BuildFlow.
export const mock = () => {
  if (window.LP) return;
  const icon = (d, s = 18) =>
    `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h6"/>',
    up: '<path d="M12 3v12M17 8l-5-5-5 5M5 21h14"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
    crew: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    hammer: '<path d="m15 12-8.5 8.5a2.1 2.1 0 1 1-3-3L12 9"/><path d="M17.6 15 22 10.6l-6.7-6.7-1.9-.3L9 2l4 4v3Z"/>',
    alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.7 9.7 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
    log: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h4"/>'
  };
  const css = `
  .lp-host{position:relative}.schedule-dialog-backdrop .lp-host,.project-dialog.lp-host{position:relative}
  .lp-host>*:not(.mk){display:none!important}
  .mk{position:absolute;inset:0;display:flex;flex-direction:column;gap:14px;padding:22px 20px 18px;background:var(--rc-bg);color:var(--rc-ink);border-radius:20px;overflow:hidden;font:500 14px/1.4 "Inter Variable",Inter,sans-serif}
  .mk *,.lp-phone *,.lp-web *{box-sizing:border-box;margin:0}
  .mk h2{font-size:20px;line-height:1.3;font-weight:600}.mk small,.mk .m{color:var(--rc-muted);font-size:12px;font-weight:500}
  .mk .x{position:absolute;right:16px;top:16px;width:32px;height:32px;display:grid;place-items:center;border-radius:50%}
  .mk .r{display:flex;align-items:center;gap:12px;background:var(--rc-field);border-radius:14px;padding:11px 12px}.mk .r>div{flex:1;min-width:0}.mk .r b{display:block;font-weight:600;font-size:14px}
  .mk .l{display:flex;flex-direction:column;gap:8px}.mk .f{margin-top:auto;display:flex;gap:10px;justify-content:flex-end;border-top:1px solid var(--rc-line);padding-top:16px}
  .mk .av{flex:none!important;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--rc-select);color:var(--rc-select-ink);font-weight:600;font-size:13px}
  .mk .b,.lp-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 18px;border-radius:999px;background:var(--rc-field);color:var(--rc-ink);font:600 14px/1 "Inter Variable",Inter,sans-serif;border:0;white-space:nowrap}
  .mk .b.is,.lp-b.is{background:var(--rc-accent);color:#fff}.mk .b.ok,.lp-b.ok{background:var(--rc-ok-solid);color:#fff}
  .mk .p,.lp-p{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:4px 9px;font-size:12px;font-weight:600;background:var(--rc-control);color:var(--rc-ink-soft);white-space:nowrap}
  .mk .p.ok,.lp-p.ok{background:var(--rc-ok-bg);color:var(--rc-ok)}.mk .p.in,.lp-p.in{background:var(--rc-select);color:var(--rc-select-ink)}.mk .p.wa{background:var(--rc-warn-bg);color:var(--rc-warn)}.mk .p.er{background:var(--rc-err-bg);color:var(--rc-err)}
  .mk .sw{flex:none!important;width:42px;height:24px;border-radius:99px;background:var(--rc-switch-off,#c9c9cf);padding:3px;transition:background 180ms}.mk .sw::after{content:"";display:block;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform 180ms}
  .mk .sw.on{background:var(--rc-accent)}.mk .sw.on::after{transform:translateX(18px)}
  .mk .seg{display:flex;background:var(--rc-field);border-radius:999px;padding:4px;gap:2px}.mk .seg span{flex:1;text-align:center;padding:8px 6px;border-radius:999px;font-size:13px;font-weight:600;color:var(--rc-muted)}.mk .seg .on{background:var(--rc-card);color:var(--rc-ink)}
  .mk .ic{flex:none!important;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--rc-card);color:var(--rc-accent)}
  .lp-chip-new{position:relative}
  .lp-phone{position:fixed;left:432px;top:118px;width:316px;height:650px;z-index:2147483000;border-radius:46px;background:#0b0b0c;padding:9px;box-shadow:0 30px 80px rgb(0 0 0/.42),0 0 0 1.5px #3a3a40;font:500 15px/1.4 "Inter Variable",Inter,sans-serif}
  .lp-phone>div{height:100%;border-radius:38px;overflow:hidden;background:#f4f4f6;color:#18181b;position:relative;padding:46px 14px 14px;display:flex;flex-direction:column;gap:10px}
  .lp-phone>div::before{content:"9:12";position:absolute;left:28px;top:14px;font-size:13px;font-weight:600}.lp-phone>div::after{content:"";position:absolute;left:50%;top:11px;width:84px;height:22px;margin-left:-42px;border-radius:99px;background:#0b0b0c}
  .lp-phone h3{font-size:21px;font-weight:650;line-height:1.2}.lp-phone .c{background:#fff;border-radius:18px;padding:13px 14px}.lp-phone .m{color:#5c5c64;font-size:13px}
  .lp-phone .k{display:flex;gap:9px;align-items:center;font-size:14px;padding:5px 0}.lp-phone .k svg{color:#0064d2;flex:none}
  .lp-web{position:fixed;left:118px;top:92px;width:860px;height:690px;z-index:2147483000;border-radius:18px;background:#fff;color:#18181b;overflow:hidden;box-shadow:0 30px 90px rgb(0 0 0/.35),0 0 0 1px rgb(0 0 0/.08);font:500 14px/1.45 "Inter Variable",Inter,sans-serif}
  .lp-web .t{height:42px;background:#eeeff1;display:flex;align-items:center;gap:7px;padding:0 14px}.lp-web .t i{width:11px;height:11px;border-radius:50%;background:#cfcfd5}.lp-web .t span{margin:0 auto;background:#fff;border-radius:8px;padding:4px 60px;font-size:12.5px;color:#5c5c64}
  .lp-toast{position:fixed;left:50%;bottom:26px;z-index:2147483000;display:flex;align-items:center;gap:14px;background:#18181b;color:#fff;border-radius:999px;padding:9px 10px 9px 18px;font:600 14px/1 "Inter Variable",Inter,sans-serif;box-shadow:0 14px 40px rgb(0 0 0/.3)}.lp-toast u{text-decoration:none;background:#36363c;border-radius:99px;padding:9px 14px}
  `;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
  const el = (html) => {
    const d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstElementChild;
  };
  const here = () => document.querySelector(".bfm-page:not([inert])");
  let waiting = null;
  const fill = () => {
    if (!waiting) return;
    const host = [...document.querySelectorAll('[role="dialog"]')].find((d) => d.matches(".project-dialog,.schedule-dialog,.crew-dialog,.field-dialog,section,aside") && !d.closest(".rc-window"));
    if (!host) return;
    if (getComputedStyle(host).position !== "static") host.style.position = getComputedStyle(host).position;
    host.classList.add("lp-host");
    host.append(el(`<div class="mk">${waiting}</div>`));
    waiting = null;
  };
  new MutationObserver(fill).observe(document.body, { childList: true, subtree: true });
  window.LP = {
    I,
    icon,
    el,
    here,
    $: (s) => document.querySelector(s),
    /** A new button among the page's own, after the one with this text. */
    chip(after, name, pic, id) {
      const chips = [...here().querySelectorAll(".rc-chip")];
      const mate = chips.find((c) => c.textContent.includes(after)) ?? chips.at(-1);
      const c = el(`<button type="button" class="rc-chip is-bare" id="${id}">${icon(I[pic], 16)}${name}</button>`);
      (mate.closest(".rc-chips > *") ?? mate).after(c);
      return c;
    },
    /** Opens one of the program's own side panels and puts new content in it. */
    panel(opener, html) {
      waiting = html;
      (typeof opener === "string" ? here().querySelector(opener) : opener).click();
    },
    /** Movement in the look's own way: soft end, 180 to 420 ms. */
    in(e, { y = 14, x = 0, ms = 380, delay = 0, s = 1 } = {}) {
      e.animate(
        [
          { opacity: 0, transform: `translate(${x}px,${y}px) scale(${s})` },
          { opacity: 1, transform: "none" }
        ],
        { duration: ms, delay, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
      );
    },
    pop(e, html) {
      if (html !== undefined) e.innerHTML = html;
      e.animate([{ transform: "scale(.7)" }, { transform: "scale(1.08)", offset: 0.6 }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    }
  };
};
