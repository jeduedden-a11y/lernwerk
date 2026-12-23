/* Lernwerk widget gestaltenweg: the way of consciousness through Hegel's Phenomenology as a path that climbs from
 * row to row. Every lesson of the book shows where it stands; tapping a station tells what counts as true there, what
 * it fails at and what comes out of it.
 *
 * params: hier  station of the lesson (1 to 18, 0 = none)
 *         weg   true: only the stations up to k are lit (for a film along the whole way)
 * values: k     number of the station the light stands on;   act: zeige (number: opens that station)
 * goal:   { "tippen": 7 } asks for a station by its number, with "hints": { "5": "…" } and "message".
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  // row (from below), short sign, name, w = what counts as true, s = what it fails at (dative, after "an"), z = result
  const ST = [
    { r: 0, n: "Vorr.", b: "knospe", l: "Vorrede", frei: "Das Programm, nach dem Buch geschrieben: Wahrheit ist kein fertiger Satz, sondern das Ganze einer Entwicklung." },
    { r: 0, n: "Einl.", b: "kompass", l: "Einleitung", frei: "Die Methode: Das Bewusstsein trägt seinen Maßstab in sich, prüft sich daran und macht so Erfahrungen." },
    { r: 1, n: "I", b: "auge", l: "Sinnliche Gewissheit", w: "das unmittelbare Einzelne: dieses, hier, jetzt", s: "der Sprache, die nur Allgemeines sagen kann", z: "Wahrnehmung" },
    { r: 1, n: "II", b: "kristall", l: "Wahrnehmung", w: "das Ding mit seinen Eigenschaften", s: "dem Widerspruch, dass das Ding Eins und Vieles zugleich ist", z: "Verstand" },
    { r: 1, n: "III", b: "magnet", l: "Kraft und Verstand", w: "das Innere hinter der Erscheinung: Kraft und Gesetz", s: "der Entdeckung, dass hinter dem Vorhang nur er selbst steht", z: "Selbstbewusstsein" },
    { r: 2, n: "IV", b: "apfel", l: "Begierde", w: "das Ich, das alles Fremde verzehrt", s: "dem Gegenstand, der immer wieder nachkommt", z: "Suche nach Anerkennung" },
    { r: 2, n: "IV A", b: "kette", l: "Herr und Knecht", w: "die eigene Selbständigkeit, die der andere anerkennen soll", s: "der Einseitigkeit dieser Anerkennung", z: "Freiheit des Denkens" },
    { r: 2, n: "IV B", b: "kelch", l: "Unglückliches Bewusstsein", w: "die Freiheit im Denken", s: "der Spaltung in ein wandelbares Ich und ein unwandelbares Jenseits", z: "Vernunft" },
    { r: 3, n: "V A", b: "schaedel", l: "Beobachtende Vernunft", w: "die Vernunft, die sie in den Dingen findet", s: "dem Unsinn, der Geist sei ein Knochen", z: "handelnde Vernunft" },
    { r: 3, n: "V B", b: "herz", l: "Lust, Herz, Tugend", w: "das eigene Glück, das eigene Herz, die eigene Tugend", s: "einer Welt, in der schon andere leben und handeln", z: "Werk und Sache selbst" },
    { r: 3, n: "V C", b: "hammer", l: "Die Sache selbst", w: "das eigene Werk, dann das selbst gegebene Gesetz", s: "der leeren Form, die jeden Inhalt zulässt", z: "Sittlichkeit" },
    { r: 4, n: "VI A", b: "waage", l: "Sittlichkeit", w: "die gelebte Sitte von Familie und Staat", s: "dem Zusammenstoß beider Gesetze in einer Tat", z: "Rechtszustand und Bildung" },
    { r: 4, n: "VI B 1", b: "maske", l: "Bildung", w: "Staatsmacht und Reichtum", s: "der Verkehrung aller Werte ineinander", z: "Glaube und reine Einsicht" },
    { r: 4, n: "VI B 2", b: "beil", l: "Aufklärung, Schrecken", w: "der Nutzen, dann der allgemeine Wille", s: "einer Freiheit, die kein bestimmtes Werk duldet", z: "Moralität" },
    { r: 4, n: "VI C", b: "hand", l: "Moralität, Gewissen", w: "die reine Pflicht, dann die eigene Überzeugung", s: "der Härte des Urteils über den anderen", z: "Verzeihung und Religion" },
    { r: 5, n: "VII A/B", b: "tempel", l: "Natur- und Kunstreligion", w: "das Göttliche in Licht, Bauwerk und schöner Gestalt", s: "der Komödie, in der nur das Selbst übrig bleibt", z: "offenbare Religion" },
    { r: 5, n: "VII C", b: "kreuz", l: "Offenbare Religion", w: "Gott als Mensch und als Geist der Gemeinde", s: "ihrer Form: Sie stellt vor, statt zu begreifen", z: "absolutes Wissen" },
    { r: 6, n: "VIII", b: "stern", l: "Absolutes Wissen", frei: "Keine neue Gestalt, sondern der ganze Weg, begriffen: Der Geist erinnert alle früheren Gestalten als seine eigenen Stufen." },
  ];
  const ROWS = ["Vor dem Weg", "Bewusstsein", "Selbstbewusstsein", "Vernunft", "Geist", "Religion", "Wissen"];
  LW.hegelWeg = { stationen: ST, reihen: ROWS };

  const CSS =
    ".gw-stage{position:relative;overflow:hidden;border-radius:22px;isolation:isolate;max-width:520px;margin:0 auto;box-shadow:inset 0 0 0 .5px var(--separator);" +
    "--gw-gold:#b57a12;--gw-glow:#ffc53d;background:linear-gradient(180deg,#fff3d6,#fbe3c4 26%,#ecd9d3 55%,#cfd3e6)}" +
    "@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .gw-stage{--gw-gold:#f2c464;--gw-glow:#ffd77a;background:linear-gradient(180deg,#5a4224,#39303a 30%,#1c1f38 62%,#0d1022)}}" +
    ":root[data-theme=dark] .gw-stage{--gw-gold:#f2c464;--gw-glow:#ffd77a;background:linear-gradient(180deg,#5a4224,#39303a 30%,#1c1f38 62%,#0d1022)}" +
    ".gw{display:block;width:100%}" +
    ".gw text{font-family:-apple-system,system-ui,sans-serif;paint-order:stroke;stroke-linejoin:round;stroke:color-mix(in srgb,var(--card-solid) 70%,transparent);stroke-width:3px}" +
    ".gw .gw-row{fill:color-mix(in srgb,var(--label) 82%,transparent);font-size:11.5px;font-weight:600}" +
    ".gw .gw-n{fill:var(--label);font-size:11px;font-weight:650}" +
    ".gw .gw-here .gw-n{font-weight:800}" +
    ".gw .gw-st{cursor:pointer;outline:none}" +
    ".gw .gw-m{transition:transform .45s cubic-bezier(.2,1.5,.4,1);transform-box:fill-box;transform-origin:center}" +
    ".gw .gw-here .gw-m{transform:scale(1.3)}.gw .gw-sel:not(.gw-here) .gw-m{transform:scale(1.14)}.gw .gw-st:active .gw-m{transform:scale(.94)}" +
    ".gw .gw-dot{transition:stroke-width .2s}" +
    ".gw .gw-st:focus-visible .gw-dot{stroke-width:4}" +
    ".gw .gw-later .gw-sy{opacity:.55}.gw .gw-sy{transition:opacity .4s}" +
    ".gw .gw-hit{fill:transparent}" +
    ".lw-reduce-motion .gw .gw-m,.lw-reduce-motion .gw .gw-dot,.lw-reduce-motion .gw .gw-sy{transition:none}";

  function style() {
    LW.schaubildStyle();
    if (document.getElementById("lw-gw-style")) return;
    const st = document.createElement("style");
    st.id = "lw-gw-style";
    st.textContent = CSS;
    document.head.append(st);
  }
  let uid = 0;

  LW.widget("gestaltenweg", {
    mount(host, p, ctx) {
      style();
      const W = 360, H = 424, bottom = 388, step = 56, id = "gw" + ++uid;
      const hier = p.hier || 0, film = !!p.weg;
      let k = p.k != null ? p.k : film ? 1 : hier || ST.length;
      let open = hier || null, locked = false, touched = false;
      const stage = LW.el("div", { class: "gw-stage" });
      host.append(stage);
      const svg = K.root(stage, W, H, "Karte der Phänomenologie: ein Weg den Berg hinauf, achtzehn Stationen in sieben Höhen, von der Vorrede bis zum absoluten Wissen");
      svg.setAttribute("class", "gw");
      const defs = K.svg("defs", null, svg);
      const glow = K.svg("radialGradient", { id: id + "g" }, defs);
      [[0, 0.95], [0.35, 0.4], [1, 0]].forEach(([o, a]) => K.svg("stop", { offset: o, style: "stop-color:var(--gw-glow);stop-opacity:" + a }, glow));
      // night at the foot, light at the top
      for (let i = 0; i < 34; i++) { const a = Math.sin(i * 91.7) * 0.5 + 0.5, b = Math.sin(i * 47.3 + 2) * 0.5 + 0.5; K.svg("circle", { cx: (a * W).toFixed(1), cy: (150 + b * 250).toFixed(1), r: 0.6 + ((i * 7) % 5) / 6, fill: "#fff", opacity: 0.6 }, svg); }
      const sun = K.svg("circle", { cx: 232, cy: 40, r: 120, fill: "url(#" + id + "g)" }, svg);
      const pos = ST.map((s, i) => {
        const row = ST.map((t, j) => j).filter((j) => ST[j].r === s.r), m = row.indexOf(i), n = row.length;
        const x0 = 128, x1 = 332, f = n === 1 ? 0.5 : m / (n - 1), g = s.r % 2 ? 1 - f : f;
        return { x: x0 + (x1 - x0) * g, y: bottom - s.r * step - 4 - (n === 1 ? 3 : f * 9) };
      });
      // seven ridges, the far ones pale
      for (let r = 6; r >= 0; r--) {
        const y = bottom - r * step + 6;
        let d = "M-10," + (H + 10) + " L-10," + y;
        for (let x = 0; x <= W + 10; x += 12) d += " L" + x + "," + (y - Math.sin(x / 64 + r * 1.7) * 6 - Math.sin(x / 23 + r) * 2.4 - (r % 2 ? W - x : x) * 0.03).toFixed(1);
        K.svg("path", { d: d + " L" + (W + 10) + "," + (H + 10) + " Z", fill: "color-mix(in srgb,var(--accent) " + (34 - r * 4) + "%,var(--card-solid))", opacity: 0.62 }, svg);
      }
      ROWS.forEach((name, r) => {
        const y = bottom - r * step + 2, parts = name === "Selbstbewusstsein" ? ["Selbst-", "bewusstsein"] : [name];
        parts.forEach((t, i) => K.text(svg, 14, y + (i - (parts.length - 1) / 2) * 13, t, "gw-row", "start"));
      });
      let d = "M" + pos[0].x + "," + pos[0].y;
      for (let i = 1; i < pos.length; i++) {
        const a = pos[i - 1], b = pos[i];
        if (ST[i].r === ST[i - 1].r) d += " Q" + (a.x + b.x) / 2 + "," + ((a.y + b.y) / 2 + 6) + " " + b.x + "," + b.y;
        else { const out = ST[i - 1].r % 2 ? -30 : 30; d += " C" + (a.x + out) + "," + (a.y - 14) + " " + (b.x + out) + "," + (b.y + 16) + " " + b.x + "," + b.y; }
      }
      K.svg("path", { d, fill: "none", stroke: "var(--label-2)", "stroke-opacity": 0.6, "stroke-width": 2, "stroke-dasharray": "1.5 6", "stroke-linecap": "round" }, svg);
      const lit = [[11, 0.16], [5.5, 0.34], [2.6, 1]].map(([w, o]) => K.svg("path", { d, fill: "none", stroke: "var(--gw-gold)", "stroke-width": w, "stroke-opacity": o, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg));
      const line = lit[2], total = line.getTotalLength ? line.getTotalLength() : 1000;
      const head = K.svg("circle", { r: 26, fill: "url(#" + id + "g)" }, svg);
      // arc length at every station, so the light walks from medallion to medallion
      const at = pos.map(() => 0);
      if (line.getPointAtLength) {
        let i = 1;
        for (let s = 0; s <= total && i < pos.length; s += 1) {
          const q = line.getPointAtLength(s);
          if (Math.hypot(q.x - pos[i].x, q.y - pos[i].y) < 1.2) { at[i] = s; i += 1; }
        }
        for (; i < pos.length; i++) at[i] = total;
      }
      const dots = ST.map((s, i) => {
        const g = K.svg("g", { class: "gw-st", role: "button", tabindex: 0, "aria-label": s.n + " " + s.l }, svg);
        K.svg("circle", { class: "gw-hit", cx: pos[i].x, cy: pos[i].y, r: 23 }, g);
        const m = K.svg("g", { class: "gw-m" }, g);
        K.svg("circle", { cx: pos[i].x, cy: pos[i].y + 2, r: 13, fill: "#000", opacity: 0.14 }, m);
        const c = K.svg("circle", { class: "gw-dot", cx: pos[i].x, cy: pos[i].y, r: 13 }, m);
        K.svg("g", { class: "gw-sy" }, m).append(LW.formen.zeichne(m, s.b, pos[i].x, pos[i].y, 17, "var(--accent)"));
        K.text(g, pos[i].x, pos[i].y + 23, s.n, "gw-n", "middle");
        const choose = () => { if (locked) return; open = i + 1; touched = true; paint(); ctx.changed(); };
        g.addEventListener("click", choose);
        g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); choose(); } });
        return { g, c };
      });
      const info = LW.el("div", { class: "sb-info lw-md", "aria-live": "polite" });
      host.append(info);

      function story(i) {
        const s = ST[i - 1];
        const headline = "**" + s.n.replace("Vorr.", "Vorrede").replace("Einl.", "Einleitung") + (s.frei && i < 3 ? "" : " · " + s.l) + "**";
        if (s.frei) return headline + "  \n" + s.frei;
        return headline + "  \n**Als wahr gilt** " + s.w + ".  \n**Scheitert an** " + s.s + ".  \n**Daraus wird:** " + s.z + ".";
      }
      let draw = 1, beat = 0;
      function paint() {
        const goalK = K.clamp(k, 1, ST.length), kk = 1 + (goalK - 1) * draw, i0 = Math.floor(kk) - 1, f = kk - 1 - i0;
        const len = at[i0] + ((at[i0 + 1] != null ? at[i0 + 1] : at[i0]) - at[i0]) * f;
        lit.forEach((q) => { q.setAttribute("stroke-dasharray", len.toFixed(1) + " " + (total + 10)); q.setAttribute("visibility", len < 1 ? "hidden" : "visible"); });
        const q = line.getPointAtLength ? line.getPointAtLength(len) : pos[i0];
        head.setAttribute("transform", "translate(" + q.x.toFixed(1) + "," + q.y.toFixed(1) + ") scale(" + (1 + beat).toFixed(3) + ")");
        sun.setAttribute("opacity", (0.2 + 0.8 * ((kk - 1) / (ST.length - 1))).toFixed(2));
        dots.forEach((n, i) => {
          const here = i + 1 === (film ? Math.round(kk) : hier), sel = i + 1 === open, past = i + 1 <= Math.round(kk);
          n.g.classList.toggle("gw-here", here); n.g.classList.toggle("gw-sel", sel); n.g.classList.toggle("gw-later", !past);
          n.c.setAttribute("fill", past ? "color-mix(in srgb,var(--gw-glow) " + (here ? 40 : 16) + "%,var(--card-solid))" : "var(--card-solid)");
          n.c.setAttribute("stroke", sel ? "var(--label)" : past ? "var(--gw-gold)" : "var(--label-2)");
          n.c.setAttribute("stroke-width", sel ? 2.6 : past ? 2 : 1.2);
          n.g.setAttribute("aria-pressed", sel ? "true" : "false");
        });
        const show = film && !touched ? Math.round(kk) : open, txt = show ? story(show) : "Tippe eine Station an.";
        if (info.dataset.t !== txt) { info.dataset.t = txt; info.innerHTML = LW.md(txt); }
      }
      paint();
      // once in view the thread runs up to the station, its light beats a few times and rests
      const calm = () => !!(LW.reduceMotion && LW.reduceMotion());
      if (!film && window.IntersectionObserver && !calm()) {
        let raf = 0;
        const io = new IntersectionObserver((es) => {
          if (!es[es.length - 1].isIntersecting || raf) return;
          io.disconnect();
          const t0 = performance.now(), dur = 700 + 90 * k;
          const tick = (now) => {
            if (!svg.isConnected) return;
            const u = K.clamp((now - t0) / dur, 0, 1), v = (now - t0 - dur) / 1000;
            draw = 1 - Math.pow(1 - u, 3);
            beat = v > 0 ? Math.sin(v * 4) * 0.16 * Math.max(0, 1 - v / 5) : 0;
            paint();
            if (v < 5) raf = requestAnimationFrame(tick); else { beat = 0; paint(); }
          };
          raf = requestAnimationFrame(tick);
        }, { threshold: 0.35 });
        io.observe(stage);
      }
      return {
        check(goal) {
          if (!goal || !goal.tippen) return { correct: false };
          if (!touched) return { correct: false, invalid: true, detail: "Tippe zuerst eine Station an." };
          if (open === goal.tippen) return { correct: true };
          return { correct: false, detail: (goal.hints || {})[open] || goal.message || null };
        },
        solve(goal) { if (goal && goal.tippen) { open = goal.tippen; touched = true; paint(); } },
        getVar: (n) => (n === "k" ? k : NaN),
        setVar(n, v) { if (n === "k") { k = v; touched = false; paint(); } },
        act(n, v) { if (n === "zeige") { open = v; touched = true; paint(); } },
        lock() { locked = true; },
      };
    },
  });
})();
