/* Lernwerk widget streitfrage: Autoren auf einer Achse zwischen zwei Erklärungen, die eigene Position als Regler.
 *
 *   Oben die Achse mit zwei Polen. Jean ordnet jede Autorenkarte einem Bereich der Achse zu (Radiogruppe mit drei
 *   Segmenten) und setzt seine eigene Position mit dem Regler (44 pt, Pfeiltasten, VoiceOver-Wert). Nach dem Prüfen
 *   (oder lock/solve) stehen die Autoren an ihrer Stelle, und die Zeile darunter sagt, zwischen welchen beiden
 *   Autoren Jean steht und wem er näher ist. Die eigene Position wird nicht bewertet; das Urteil folgt in der Lektion
 *   als rubric-Schritt.
 *
 * params:
 *   question  Streitfrage (Text)
 *   poles     [{label, sub}, {label, sub}]   linker und rechter Pol
 *   zones     [{label, to, seg}, ...]  Bereiche von links nach rechts, "to" ist die obere Grenze (0 bis 100);
 *             "seg" ist die Beschriftung im Segment, darf weiche Trennstellen (\u00ad) tragen;
 *             Vorgabe: bis 35, bis 65, bis 100
 *   authors   [{name, short, book, lesson, lessonTitle, pos (0 bis 100), these (Markdown), bezug, hint}]
 *   start     Startwert des Reglers (Vorgabe 50);  scale  Wort für die Skala (Vorgabe "von 100")
 *
 * Prüfung: Jede Karte muss im richtigen Bereich liegen; "Prüfen" wird erst frei, wenn alle Karten eingeordnet sind
 * und Jean den Regler bewegt hat. check() ist ohne Nebenwirkung; solve() ordnet richtig ein und deckt auf.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  const CSS =
    ".lw-sf{--sf-2:color-mix(in srgb,var(--label) 72%,transparent)}" +
    ".lw-widget.lw-sf svg{touch-action:auto}" +
    ".lw-sf .sf-q{font-weight:700;font-size:1.08em;line-height:1.25;margin-bottom:6px}" +
    ".lw-sf .sf-axis{display:block;width:100%;height:auto;max-width:440px;margin:0 auto}" +
    ".sf-line{stroke:var(--label);stroke-opacity:.55;stroke-width:2;fill:none}" +
    ".sf-zone{stroke:var(--label);stroke-opacity:.35;stroke-width:1;stroke-dasharray:3 4}" +
    ".sf-zl{fill:var(--sf-2);font-size:12px;font-family:-apple-system,system-ui,sans-serif}" +
    ".sf-pole{fill:var(--label);font-size:14px;font-weight:700;font-family:-apple-system,system-ui,sans-serif}" +
    ".sf-dot{fill:var(--card-solid);stroke:var(--label);stroke-width:1.6;stroke-dasharray:3 2.5}" +
    ".sf-dot.real{fill:var(--label);stroke-dasharray:none}" +
    ".sf-ini{fill:var(--label);font-size:10px;font-weight:700;font-family:-apple-system,system-ui,sans-serif}" +
    ".sf-dot.real+.sf-ini{fill:var(--card-solid)}" +
    ".sf-name{fill:var(--label);font-size:12px;font-weight:600;font-family:-apple-system,system-ui,sans-serif}" +
    // a halo in the card colour keeps names and "du" readable where they cross a dashed zone line
    ".sf-name,.sf-youl{paint-order:stroke;stroke:var(--card-solid);stroke-width:4px;stroke-linejoin:round}" +
    ".sf-tick{stroke:var(--label);stroke-opacity:.45;stroke-width:1}" +
    ".sf-you{fill:var(--accent)}" +
    ".sf-youl{fill:var(--accent-text);font-size:12.5px;font-weight:750;font-family:-apple-system,system-ui,sans-serif}" +
    ".lw-sf .sf-poles{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;font-size:.82em;color:var(--sf-2);margin-top:2px}" +
    ".lw-sf .sf-poles div:last-child{text-align:right}" +
    ".lw-sf .sf-slider{display:flex;align-items:center;gap:12px;margin-top:12px}" +
    ".lw-sf .sf-slider label{font-weight:650;flex:none}" +
    ".lw-sf .sf-slider output{flex:none;min-width:3.2em;text-align:right;font-variant-numeric:tabular-nums;font-weight:650}" +
    ".lw-sf input[type=range]{flex:1;min-width:0;height:44px;margin:0;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer}" +
    ".lw-sf input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--accent) 0,var(--accent) var(--p,50%),var(--fill-2) var(--p,50%))}" +
    ".lw-sf input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:#fff;margin-top:-11px;box-shadow:0 0.5px 4px rgba(0,0,0,.3),0 0 0 .5px rgba(0,0,0,.08)}" +
    ".lw-sf input[type=range]::-moz-range-track{height:6px;border-radius:3px;background:var(--fill-2)}" +
    ".lw-sf input[type=range]::-moz-range-progress{height:6px;border-radius:3px;background:var(--accent)}" +
    ".lw-sf input[type=range]::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:#fff;border:0;box-shadow:0 0.5px 4px rgba(0,0,0,.3)}" +
    ".lw-sf input[type=range]:disabled{cursor:default;opacity:.6}" +
    ".lw-sf .sf-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px;margin-top:12px}" +
    ".lw-sf .sf-card{background:var(--card-solid);border:.5px solid var(--separator);border-radius:16px;padding:10px 12px 11px;font-size:.9em;line-height:1.36}" +
    ".lw-sf .sf-card .n{font-weight:700}" +
    ".lw-sf .sf-card .b{font-size:.86em;color:var(--sf-2)}" +
    ".lw-sf .sf-card .bz{display:inline-block;margin-top:4px;font-size:.78em;font-weight:650;padding:2px 8px;border-radius:999px;border:1px dashed var(--sf-2);color:var(--sf-2)}" +
    ".lw-sf .sf-card .m{margin-top:5px}" +
    ".lw-sf .sf-card .lk{margin-top:6px;font-size:.84em;color:var(--sf-2)}" +
    ".lw-sf .sf-seg{display:flex;gap:2px;margin-top:8px;padding:2px;border-radius:12px;background:var(--fill)}" +
    ".lw-sf .sf-seg button{appearance:none;flex:1;min-width:0;min-height:44px;border:0;border-radius:10px;background:transparent;font:inherit;font-size:.84em;font-weight:500;color:var(--label);cursor:pointer;padding:4px 6px;line-height:1.15;hyphens:manual;-webkit-hyphens:manual}" +
    ".lw-sf .sf-seg button[aria-checked=true]{background:var(--card-solid);font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,.14),0 0 0 .5px var(--separator)}" +
    ".lw-sf .sf-seg button[aria-checked=true]::before{content:'\\2713\\00a0'}" +
    ".lw-sf .sf-seg button:disabled{cursor:default}" +
    ".lw-sf .sf-res{margin-top:8px;font-weight:650}" +
    ".lw-sf .sf-res .you{font-weight:500;color:var(--sf-2)}" +
    ".lw-sf .sf-out{margin-top:12px;font-size:.92em;min-height:1.4em}" +
    ".lw-sf .sf-out b{font-weight:700}";

  function ensureStyle() {
    if (document.getElementById("lw-sf-style")) return;
    const st = document.createElement("style");
    st.id = "lw-sf-style";
    st.textContent = CSS;
    document.head.append(st);
  }

  const el = (tag, attrs, kids) => LW.el(tag, attrs, kids);
  const mdDiv = (cls, text) => el("div", { class: ("lw-md " + (cls || "")).trim(), html: LW.md(String(text || "")) });
  const initials = (s) => String(s).split(/[\s/]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  LW.widget("streitfrage", {
    mount(host, p, ctx) {
      ensureStyle();
      host.classList.add("lw-sf");
      const poles = p.poles || [{ label: "links" }, { label: "rechts" }];
      const zones = (p.zones && p.zones.length ? p.zones : [{ label: "eher " + poles[0].label, to: 35 }, { label: "beides", to: 65 }, { label: "eher " + poles[1].label, to: 100 }])
        .map((z, i, all) => ({ label: z.label, seg: z.seg || z.label, from: i ? all[i - 1].to : 0, to: z.to != null ? z.to : 100 }));
      const zoneOf = (v) => { const i = zones.findIndex((z) => v <= z.to); return i < 0 ? zones.length - 1 : i; };
      const mid = (i) => (zones[i].from + zones[i].to) / 2;
      const authors = (p.authors || []).filter((a) => a && a.name);
      const truth = authors.map((a) => zoneOf(a.pos));
      const picks = authors.map(() => -1);
      const short = (a) => a.short || a.name;
      // solved: solve() ran; the learner's own picks stay, so the reveal can show "deine Einordnung" next to the answer
      let pos = p.start != null ? +p.start : 50, moved = false, revealed = false, locked = false, solved = false;
      const scaleWord = p.scale || "von 100";
      const leaning = (v) => zones[zoneOf(v)].label;

      if (p.question) host.append(el("div", { class: "sf-q", text: p.question }));

      // ---------------------------------------------------------- axis (drawn per paint)
      const W = 320, H = 156, L0 = 20, R0 = W - 20, AY = 84;
      const sx = K.scale(0, 100, L0, R0);
      const svg = K.root(host, W, H, "");
      svg.setAttribute("class", "sf-axis");
      const gStatic = K.svg("g", null, svg), gDyn = K.svg("g", null, svg);
      K.text(gStatic, L0 - 6, 14, poles[0].label, "sf-pole", "start");
      K.text(gStatic, R0 + 6, 14, poles[1].label, "sf-pole", "end");
      K.svg("line", { x1: L0, x2: R0, y1: AY, y2: AY, class: "sf-line" }, gStatic);
      K.svg("path", { d: `M${L0 - 8},${AY} l9,-5 v10 Z M${R0 + 8},${AY} l-9,-5 v10 Z`, fill: "var(--label)", "fill-opacity": 0.55 }, gStatic);
      zones.forEach((z, i) => {
        if (i) K.svg("line", { x1: sx(z.from), x2: sx(z.from), y1: 28, y2: 124, class: "sf-zone" }, gStatic);
        // two lines below the axis: "eher" over "Wirtschaftskrise"
        const cut = z.label.indexOf(" ");
        const zl = cut > 0 && z.label.length > 12 ? [z.label.slice(0, cut), z.label.slice(cut + 1)] : [z.label];
        zl.forEach((t, k) => K.text(gStatic, sx((z.from + z.to) / 2), 136 + k * 14, t, "sf-zl", "middle"));
      });
      const polesTxt = el("div", { class: "sf-poles" });
      polesTxt.append(el("div", { text: poles[0].sub || "" }), el("div", { text: poles[1].sub || "" }));
      if (poles[0].sub || poles[1].sub) host.append(polesTxt);

      // ---------------------------------------------------------- own position: a native range, adjustable for VoiceOver
      const sl = el("div", { class: "sf-slider" });
      const inputId = "sf-" + Math.random().toString(36).slice(2, 8);
      const lab = el("label", { for: inputId, text: "Deine Position" });
      const input = el("input", { id: inputId, type: "range", min: 0, max: 100, step: 1, value: pos });
      const out = el("output", { for: inputId });
      sl.append(lab, input, out);
      host.append(sl);
      input.addEventListener("input", () => {
        if (locked) { input.value = pos; return; }
        pos = Math.round(+input.value);
        moved = true;
        paint();
        if (ready()) ctx.changed();
      });

      // ---------------------------------------------------------- author cards
      const cards = el("div", { class: "sf-cards" });
      host.append(cards);
      const result = el("div", { class: "sf-out", "aria-live": "polite" });
      host.append(result);

      const ready = () => moved && picks.every((x) => x >= 0);

      function choose(i, z) {
        if (locked || revealed) return;
        picks[i] = z;
        paint("z-" + i + "-" + z);
        if (ready()) ctx.changed();
      }

      function paintCards(focusKey) {
        cards.innerHTML = "";
        authors.forEach((a, i) => {
          const c = el("div", { class: "sf-card" });
          c.append(el("div", { class: "n", text: a.name }));
          if (a.book) c.append(el("div", { class: "b", text: a.book }));
          if (a.bezug) c.append(el("span", { class: "bz", text: a.bezug }));
          if (a.these) c.append(mdDiv("m", a.these));
          if (revealed) {
            const r = el("div", { class: "sf-res" });
            r.append(document.createTextNode("steht bei " + a.pos + " " + scaleWord + ": " + zones[truth[i]].label));
            if (picks[i] >= 0) r.append(el("span", { class: "you", text: picks[i] === truth[i] ? " · deine Einordnung stimmt" : " · deine Einordnung: " + zones[picks[i]].label }));
            c.append(r);
          } else {
            const g = el("div", { class: "sf-seg", role: "radiogroup", "aria-label": "Wo steht " + short(a) + "?" });
            zones.forEach((z, j) => {
              const on = picks[i] === j;
              const b = el("button", { type: "button", role: "radio", "aria-checked": String(on), "data-key": "z-" + i + "-" + j, "aria-label": z.label, text: z.seg,
                tabindex: (picks[i] >= 0 ? on : j === 0) ? "0" : "-1" });
              if (locked) b.disabled = true;
              b.addEventListener("click", () => choose(i, j));
              b.addEventListener("keydown", (e) => {
                const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!d) return;
                e.preventDefault();
                choose(i, (j + d + zones.length) % zones.length);
              });
              g.append(b);
            });
            c.append(g);
          }
          if (a.lessonTitle) c.append(el("div", { class: "lk", text: "Lektion: " + a.lessonTitle }));
          cards.append(c);
        });
        if (focusKey) {
          const n = cards.querySelector('[data-key="' + focusKey + '"]');
          if (n) n.focus({ preventScroll: true });
        }
      }

      function paintAxis() {
        K.clear(gDyn);
        // authors: dashed at the centre of the chosen range before the reveal, solid at their place afterwards
        const placed = authors.map((a, i) => ({ a, i, v: revealed ? a.pos : picks[i] >= 0 ? mid(picks[i]) : null })).filter((x) => x.v != null);
        placed.sort((x, y) => x.v - y.v || x.i - y.i);
        // rows above the axis: alternate, and stack markers that share a place
        const used = {};
        placed.forEach((x, k) => {
          const slot = Math.round(x.v);
          const stack = used[slot] = (used[slot] || 0) + 1;
          // markers that share a place sit side by side: 0, +20, -20, +40 ...
          const off = stack === 1 ? 0 : (stack % 2 === 0 ? 1 : -1) * 20 * Math.floor(stack / 2);
          const cx = sx(x.v) + off;
          const cy = AY - 22;
          const up = k % 2 === 0;
          K.svg("line", { x1: cx, x2: cx, y1: cy + 9, y2: AY, class: "sf-tick" }, gDyn);
          K.svg("circle", { cx, cy, r: 9, class: "sf-dot" + (revealed ? " real" : "") }, gDyn);
          K.text(gDyn, cx, cy + 0.5, initials(short(x.a)), "sf-ini", "middle");
          const anchor = cx < 50 ? "start" : cx > W - 50 ? "end" : "middle";
          K.text(gDyn, cx, up ? cy - 16 : cy - 30, short(x.a), "sf-name", anchor);
        });
        // own position below the axis
        const yx = sx(pos);
        K.svg("path", { d: `M${yx},${AY + 4} l-8,12 h16 Z`, class: "sf-you" }, gDyn);
        K.text(gDyn, yx, AY + 26, "du", "sf-youl", "middle");
        const desc = authors.map((a, i) => short(a) + (revealed ? " bei " + a.pos : picks[i] >= 0 ? ", eingeordnet: " + zones[picks[i]].label : ", noch nicht eingeordnet")).join("; ");
        svg.setAttribute("aria-label", "Achse von " + poles[0].label + " bis " + poles[1].label + ". Du bei " + pos + ". " + desc);
      }

      function neighbours() {
        const s = authors.map((a) => ({ a, v: a.pos })).sort((x, y) => x.v - y.v);
        if (!s.length) return "";
        const fmt = (x) => "<b>" + LW.esc(short(x.a)) + "</b> (" + x.v + ")";
        const same = s.filter((x) => x.v === pos);
        if (same.length) return "Du stehst genau bei " + same.map(fmt).join(" und ") + ".";
        if (pos < s[0].v) return "Du stehst noch links von " + fmt(s[0]) + ", näher am Pol „" + LW.esc(poles[0].label) + "“ als alle Autoren.";
        if (pos > s[s.length - 1].v) return "Du stehst noch rechts von " + fmt(s[s.length - 1]) + ", näher am Pol „" + LW.esc(poles[1].label) + "“ als alle Autoren.";
        let k = 0;
        while (s[k + 1].v < pos) k++;
        const a = s[k], b = s[k + 1];
        const near = pos - a.v <= b.v - pos ? a : b;
        return "Du stehst zwischen " + fmt(a) + " und " + fmt(b) + ", näher an " + fmt(near) + ".";
      }

      function paint(focusKey) {
        input.value = pos;
        input.style.setProperty("--p", pos + "%");
        input.disabled = locked;
        const vt = pos + " " + scaleWord + ", " + leaning(pos);
        input.setAttribute("aria-valuetext", vt);
        out.textContent = String(pos);
        paintAxis();
        paintCards(focusKey);
        const open = picks.filter((x) => x < 0).length;
        if (revealed) result.innerHTML = "Deine Position: <b>" + pos + "</b> " + LW.esc(scaleWord) + ". " + neighbours();
        else {
          const todo = [];
          if (!moved) todo.push("setze deine eigene Position mit dem Regler");
          if (open) todo.push("ordne " + (open === 1 ? "noch einen Autor" : "noch " + open + " Autoren") + " auf der Achse ein");
          result.innerHTML = "Deine Position: <b>" + pos + "</b> " + LW.esc(scaleWord) + " (" + LW.esc(leaning(pos)) + ")." +
            (todo.length ? " Als Nächstes: " + LW.esc(todo.join(", dann ")) + "." : " Prüfe jetzt, ob deine Einordnung der Autoren stimmt.");
        }
      }
      paint();

      return {
        // No side effects: the runtime may call check while the learner works.
        check() {
          if (solved) return { correct: true };
          const ok = authors.map((a, i) => picks[i] === truth[i]);
          const k = ok.filter(Boolean).length;
          if (k === authors.length) return { correct: true };
          const a = authors[ok.indexOf(false)];
          const tip = a.hint || "Lies die These von " + short(a) + " noch einmal: Welche Ursache steht bei ihr im Vordergrund?";
          return { correct: false, detail: k + " von " + authors.length + " Einordnungen stimmen. " + tip };
        },
        solve() {
          solved = true;
          revealed = true;
          paint();
        },
        lock() { locked = true; revealed = true; paint(); },
        shown() { paint(); },
      };
    },
  });
})();
