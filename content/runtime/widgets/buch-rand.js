/* Lernwerk widget buchrand: das Kernthema eines Kapitels mit seinen Rändern.
 *
 *   Mitte    Kernthema als Abbildung (Schaubild, Zeitleiste oder Vergleich) mit kurzer Erläuterung, darunter der Fuß.
 *   Innen    Fachlektionen, die das Werkzeug zum Kapitel liefern (Fachfarbe plus Fachname als Text), dazu optional
 *            ein Pro-und-Contra-Paar.
 *   Außen    andere Bücher mit ihrer Haltung zum Kernthema: stützt, widerspricht, erweitert (Symbol, Strichart, Wort).
 *   Fuß      Vault-Notiz (falls params.note) und Lesegedanke; nichts hängt zwingend vom Vault ab.
 *
 * Ist neben der Lektionsspalte genug Platz (iPad quer), stehen die Ränder als echte Spalten links und rechts neben
 * dem Kapitel; ist der Behälter selbst mindestens etwa 700 px breit, als drei Spalten in der Karte. Sonst erscheinen
 * die Marken als Zeile, ein Tipp öffnet den Rand als Sheet in mittlerer Höhe (Grabber, Segmente Innen, Außen, Fuß).
 *
 * params:
 *   chapter   Kicker über dem Titel, etwa "Themenblock 4"
 *   title     Kernthema in wenigen Worten;  lead  Erläuterung (Markdown);  caption  Hinweis unter der Abbildung
 *   figure    Panel oder Liste von Panels:
 *             {type: "graph", w, h, alt, center, centerY (0 bis 1), nodes: [{id, label, sub, x, y, accent}],
 *              edges: [{from, to, label, bend, style: "solid"|"dashed", arrow: "end"|"both"|"none", accent, beside}]}
 *               (x, y von 0 bis 1; ohne x, y liegen die Knoten auf einem Kreis; Zeilenumbruch mit \n;
 *                beside: true setzt die Beschriftung neben die Linie, nach außen in Richtung der Biegung, statt darauf)
 *             {type: "timeline", title, events: [{date, label, key}]}
 *             {type: "compare", title, rowHead, columns: [links, rechts], rows: [{label, cells: [links, rechts]}]}
 *   inner     [{fach, color, lesson, title, md, chip}]   Fachlektion: lesson = Lektions-ID, title = ihr Titel;
 *             chip = Kurzwort für die Randmarke, damit zwei Marken desselben Fachs unterscheidbar bleiben
 *   debate    {question, tags: [{fach, color, lesson, title}], pro, contra}
 *   outer     [{author, short, book, lesson, lessonTitle, haltung: "stuetzt"|"widerspricht"|"erweitert", label, these, hint}]
 *   note      {title, path}   Vault-Notiz für den Fuß;  thought  Lesegedanke (Markdown)
 *   task      false schaltet die Zuordnung ab (reine Abbildung)
 *
 * Prüfung: Jean ordnet jeder Marke im Außenrand ihre Haltung zu. check() ist ohne Nebenwirkung, solve() setzt die
 * richtigen Haltungen und deckt auf, lock() deckt auf. "Prüfen" wird erst frei, wenn jede Marke eine Haltung hat.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  const HALTUNG = {
    stuetzt: { word: "stützt" },
    widerspricht: { word: "widerspricht" },
    erweitert: { word: "erweitert" },
  };
  const ORDER = ["stuetzt", "widerspricht", "erweitert"];

  // Symbols carry the meaning together with the word and the line style of the card; colour only adds to it.
  const ICON = {
    stuetzt: '<circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 5.8v8.4M5.8 10h8.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    widerspricht: '<circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.8 10h8.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    erweitert: '<circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.6 10h8M10.8 6.9l3.1 3.1-3.1 3.1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    offen: '<circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.6 2.4"/><circle cx="10" cy="10" r="1.7" fill="currentColor"/>',
    pro: '<path d="M10 4.5v11M4.5 10h11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    contra: '<path d="M4.5 10h11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    close: '<path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    note: '<path d="M5.5 2.8h6.2l3.8 3.8v10.6H5.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.2 10.2h4.6M8.2 13.2h4.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  };
  const icon = (name) => '<svg class="br-ic" viewBox="0 0 20 20" aria-hidden="true" focusable="false">' + ICON[name] + "</svg>";

  // Secondary text mixes the label colour instead of --label-2, so small text keeps at least 4.5:1 in both appearances.
  const CSS =
    ".lw-br{--br-2:color-mix(in srgb,var(--label) 72%,transparent);--brw:0px;--brg:0px}" +
    ".lw-widget.lw-br svg{touch-action:auto}" +
    ".lw-br .br-grid{display:block}" +
    ".lw-br.is-wide .br-grid{display:grid;grid-template-columns:var(--brw) minmax(0,1fr) var(--brw);column-gap:var(--brg);align-items:start}" +
    ".lw-br.is-out{margin-left:calc(-1*(var(--brw) + var(--brg)));margin-right:calc(-1*(var(--brw) + var(--brg)))}" +
    ".lw-br .br-side{display:none}" +
    ".lw-br.is-wide .br-side{display:flex;flex-direction:column;gap:10px}" +
    ".lw-br.is-wide .br-left{grid-column:1;grid-row:1}.lw-br.is-wide .br-mid{grid-column:2;grid-row:1}.lw-br.is-wide .br-right{grid-column:3;grid-row:1}" +
    ".lw-br .br-colhead{font-size:.72em;font-weight:650;letter-spacing:.05em;text-transform:uppercase;color:var(--br-2);margin:2px 2px 0}" +
    ".lw-br .br-kicker{font-size:.74em;font-weight:650;letter-spacing:.05em;text-transform:uppercase;color:var(--accent-text)}" +
    ".lw-br .br-title{font-size:1.14em;font-weight:700;line-height:1.22;margin:2px 0 8px}" +
    ".lw-br .br-fig{display:block;width:100%;max-width:480px;margin:4px auto 0;height:auto}" +
    ".lw-br .br-panel+.br-panel{margin-top:12px}" +
    ".lw-br .br-ptitle{font-size:.8em;font-weight:650;color:var(--br-2);margin:0 0 6px}" +
    ".lw-br .br-lead{margin-top:10px}" +
    ".lw-br .br-caption{margin-top:8px;font-size:.8em;color:var(--br-2)}" +
    ".br-node{fill:var(--card-solid);stroke:var(--label);stroke-opacity:.38;stroke-width:1}" +
    ".br-node.acc{stroke:var(--accent);stroke-opacity:1;stroke-width:1.8}" +
    ".br-nlab{fill:var(--label);font-size:14px;font-weight:650;font-family:-apple-system,system-ui,sans-serif}" +
    ".br-nsub{fill:var(--br-2);font-size:12px;font-family:-apple-system,system-ui,sans-serif}" +
    ".br-edge{fill:none;stroke:var(--label);stroke-opacity:.62;stroke-width:1.6}" +
    ".br-edge.acc{stroke:var(--accent);stroke-opacity:1;stroke-width:2.2}" +
    ".br-head{fill:var(--label);fill-opacity:.75}.br-head.acc{fill:var(--accent);fill-opacity:1}" +
    ".br-epill{fill:var(--card-solid)}" +
    ".br-elab{fill:var(--label);font-size:12px;font-weight:600;font-family:-apple-system,system-ui,sans-serif}" +
    ".br-center{fill:var(--br-2);font-size:12.5px;font-style:italic;font-family:-apple-system,system-ui,sans-serif}" +
    // timeline (HTML, so Dynamic Type and VoiceOver treat it as text)
    ".lw-br .br-tl{list-style:none;margin:0;padding:0 0 0 4px;position:relative}" +
    ".lw-br .br-tl li{position:relative;display:grid;grid-template-columns:5.6em minmax(0,1fr);gap:2px 10px;padding:5px 0 5px 20px}" +
    ".lw-br .br-tl li::before{content:'';position:absolute;left:5px;top:0;bottom:0;width:2px;background:var(--separator)}" +
    ".lw-br .br-tl li:first-child::before{top:calc(5px + .72em)}.lw-br .br-tl li:last-child::before{bottom:auto;height:calc(5px + .72em)}" +
    ".lw-br .br-tl li::after{content:'';position:absolute;left:1px;top:calc(5px + .72em - 5px);width:10px;height:10px;border-radius:50%;background:var(--card-solid);border:2px solid var(--label);box-sizing:border-box}" +
    ".lw-br .br-tl li.key::after{background:var(--accent);border-color:var(--accent);transform:scale(1.25)}" +
    ".lw-br .br-tl .d{font-weight:700;font-variant-numeric:tabular-nums;font-size:.88em;line-height:1.65}" +
    ".lw-br .br-tl .l{font-size:.92em;line-height:1.42}" +
    ".lw-br .br-tl li.key .l{font-weight:600}" +
    // comparison
    ".lw-br .br-cmp{width:100%;border-collapse:collapse;table-layout:fixed;font-size:.86em;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:break-word}" +
    ".lw-br .br-cmp th,.lw-br .br-cmp td{text-align:left;vertical-align:top;padding:7px 6px;border-top:1px solid var(--separator)}" +
    ".lw-br .br-cmp thead th{border-top:0;font-size:.9em;color:var(--br-2);font-weight:650}" +
    ".lw-br .br-cmp tbody th{font-weight:650;width:27%}" +
    // cards in the margins
    ".lw-br .br-card{background:var(--card-solid);border:.5px solid var(--separator);border-radius:16px;padding:10px 12px 11px;font-size:.9em;line-height:1.36}" +
    ".lw-br.is-out .br-card{box-shadow:var(--shadow)}" +
    ".lw-br .br-card .t{font-weight:700;margin-top:2px}" +
    ".lw-br .br-card .m{margin-top:4px}" +
    ".lw-br .br-card .lk{margin-top:6px;font-size:.84em;color:var(--br-2)}" +
    ".lw-br .br-in{border-left:4px solid var(--fc)}" +
    ".lw-br .br-fach{display:inline-flex;align-items:center;gap:6px;font-size:.84em;font-weight:700;color:var(--fc-l)}" +
    ".lw-br .br-fach .dot{width:9px;height:9px;border-radius:50%;background:var(--fc);flex:none}" +
    "@media (prefers-color-scheme: dark){.lw-br .br-fach{color:var(--fc-d)}}" +
    ":root[data-theme=dark] .lw-br .br-fach{color:var(--fc-d)}:root[data-theme=light] .lw-br .br-fach{color:var(--fc-l)}" +
    ".lw-br .br-tags{display:flex;flex-wrap:wrap;gap:4px 12px}" +
    ".lw-br .br-debate .q{font-weight:700;margin-top:4px}" +
    ".lw-br .br-pc{display:flex;flex-direction:column;gap:2px;margin-top:6px}" +
    ".lw-br .br-pc .w{display:inline-flex;align-items:center;gap:5px;font-weight:700;font-size:.86em;margin-top:6px}" +
    ".lw-br .br-out{border-left:4px solid var(--separator)}" +
    ".lw-br .br-out .a{font-weight:700}" +
    ".lw-br .br-out .b{font-size:.84em;color:var(--br-2)}" +
    ".lw-br .br-out.p-stuetzt{border-left:4px solid var(--green)}" +
    ".lw-br .br-out.p-widerspricht{border-left:4px dashed var(--red)}" +
    ".lw-br .br-out.p-erweitert{border-left:4px dotted var(--blue)}" +
    ".lw-br .br-ic,.lw-br-sheet .br-ic{width:1.15em;height:1.15em;flex:none;display:inline-block;vertical-align:-.2em}" +
    ".lw-br .h-stuetzt{color:var(--green-text)}.lw-br .h-widerspricht{color:var(--red)}.lw-br .h-erweitert{color:var(--blue)}.lw-br .h-offen{color:var(--br-2)}" +
    ".lw-br .br-hgroup{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}" +
    ".lw-br .br-h{appearance:none;font:inherit;font-size:.9em;font-weight:600;min-height:44px;min-width:44px;padding:6px 11px;border-radius:12px;border:1px solid var(--separator);background:var(--fill);color:var(--label);display:inline-flex;align-items:center;gap:6px;cursor:pointer}" +
    ".lw-br .br-h[aria-checked=true]{background:var(--card-solid);border:2px solid var(--label);padding:5px 10px}" +
    ".lw-br .br-h:disabled{cursor:default}" +
    ".lw-br .br-res{margin-top:8px;font-weight:650}.lw-br .br-res .br-ic{margin-right:5px}" +
    ".lw-br .br-res .you{display:block;font-weight:500;font-size:.88em;color:var(--br-2)}" +
    // foot
    ".lw-br .br-foot{margin-top:14px;padding-top:10px;border-top:1px solid var(--separator);font-size:.92em}" +
    ".lw-br .br-foot .row{margin-top:6px}" +
    ".lw-br .br-foot .br-open{margin-top:8px}" +
    ".lw-br .br-quiet{color:var(--br-2)}" +
    // narrow: the marks as a row under the core theme
    ".lw-br .br-marks{display:none}" +
    ".lw-br:not(.is-wide) .br-marks{display:block;margin-top:12px;padding-top:10px;border-top:1px solid var(--separator)}" +
    ".lw-br .br-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}" +
    ".lw-br .br-chip{appearance:none;font:inherit;font-size:.86em;font-weight:600;min-height:44px;padding:6px 12px;border-radius:999px;border:1px solid var(--separator);background:var(--fill);color:var(--label);display:inline-flex;align-items:center;gap:7px;cursor:pointer}" +
    ".lw-br .br-chip .dot{width:9px;height:9px;border-radius:50%;background:var(--fc);flex:none}" +
    ".lw-br .br-status{margin-top:10px;font-size:.88em;color:var(--br-2)}" +
    ".lw-br .br-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}" +
    // sheet: content layer with a solid surface (no glass); medium detent, grabber, segments
    ".lw-br-scrim{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.28);opacity:0;transition:opacity .25s}" +
    ".lw-br-scrim.open{opacity:1}" +
    ".lw-br-sheet{position:fixed;left:0;right:0;bottom:0;z-index:61;max-width:720px;margin:0 auto;height:min(56vh,600px);display:flex;flex-direction:column;background:var(--card-solid);color:var(--label);border-radius:26px 26px 0 0;box-shadow:0 -8px 40px rgba(0,0,0,.28);transform:translateY(105%);transition:transform .32s cubic-bezier(.2,.9,.3,1),height .28s cubic-bezier(.2,.9,.3,1)}" +
    ".lw-br-sheet.open{transform:none}" +
    ".lw-br-sheet.dragging{transition:none}" +
    ".lw-br-sheet .grabzone{touch-action:none;cursor:grab;padding:4px 16px 0;flex:none}" +
    ".lw-br-sheet .grabber{display:block;appearance:none;border:0;background:transparent;width:100%;height:24px;padding:0;cursor:grab}" +
    ".lw-br-sheet .grabber span{display:block;width:36px;height:5px;border-radius:3px;background:var(--label-3);margin:6px auto 0}" +
    ".lw-br-sheet .shead{display:flex;align-items:flex-start;gap:8px}" +
    ".lw-br-sheet .shead .tt{flex:1;min-width:0}" +
    ".lw-br-sheet .shead .t1{font-size:1.2em;font-weight:750;line-height:1.2}" +
    ".lw-br-sheet .shead .t2{font-size:.84em;color:color-mix(in srgb,var(--label) 72%,transparent)}" +
    ".lw-br-sheet .sx{appearance:none;flex:none;width:44px;height:44px;border-radius:50%;border:0;background:var(--fill);color:var(--label);display:grid;place-items:center;cursor:pointer;margin-top:-4px}" +
    ".lw-br-sheet .sx svg{width:18px;height:18px}" +
    ".lw-br-sheet .seg{display:flex;gap:2px;margin:10px 0 4px;padding:2px;border-radius:12px;background:var(--fill)}" +
    ".lw-br-sheet .seg button{appearance:none;flex:1;min-height:44px;border:0;border-radius:10px;background:transparent;font:inherit;font-size:.92em;font-weight:500;color:var(--label);cursor:pointer}" +
    ".lw-br-sheet .seg button[aria-selected=true]{background:var(--card-solid);font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,.14),0 0 0 .5px var(--separator)}" +
    ".lw-br-sheet .sbody{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:8px 16px calc(var(--inset-bottom,16px) + 12px);display:flex;flex-direction:column;gap:10px}" +
    ".lw-br-sheet .br-card{box-shadow:none}" +
    ".lw-br-sheet .br-foot{border-top:0;margin-top:0;padding-top:0}" +
    ".lw-br-sheet [data-key]:focus{outline:none}.lw-br-sheet [data-key]:focus-visible{outline:2px solid var(--accent);outline-offset:2px}" +
    "@media (prefers-reduced-motion: reduce){.lw-br-sheet,.lw-br-scrim{transition:none}}" +
    ".lw-reduce-motion .lw-br-sheet,.lw-reduce-motion .lw-br-scrim{transition:none}";

  function ensureStyle() {
    if (document.getElementById("lw-br-style")) return;
    const st = document.createElement("style");
    st.id = "lw-br-style";
    st.textContent = CSS;
    document.head.append(st);
  }

  const el = (tag, attrs, kids) => LW.el(tag, attrs, kids);
  const mdDiv = (cls, text) => el("div", { class: ("lw-md " + (cls || "")).trim(), html: LW.md(String(text || "")) });
  const fachStyle = (color) => {
    const c = color || "#7B6248";
    return "--fc:" + c + ";--fc-l:" + LW.accentText(c, "light") + ";--fc-d:" + LW.accentText(c, "dark");
  };
  const fachTag = (f) => {
    const d = el("span", { class: "br-fach", style: fachStyle(f.color) });
    d.append(el("span", { class: "dot", "aria-hidden": "true" }), document.createTextNode(f.fach || "Fach"));
    return d;
  };
  const reduceMotion = () => document.documentElement.classList.contains("lw-reduce-motion") ||
    !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ------------------------------------------------------------------ figures
  /** Rough text width at the given font size; good enough to size boxes and pills. */
  const textW = (s, size, bold) => String(s).length * size * (bold ? 0.6 : 0.54);

  function drawGraph(panel, wrap) {
    const W = panel.w || 360, H = panel.h || 250, pad = 8;
    const svg = K.root(wrap, W, H, panel.alt || panel.center || "Schaubild");
    svg.setAttribute("class", "br-fig");
    const gE = K.svg("g", null, svg), gN = K.svg("g", null, svg), gL = K.svg("g", null, svg);
    const list = panel.nodes || [];
    const N = {};
    list.forEach((n, i) => {
      let x = n.x, y = n.y;
      if (x == null || y == null) {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / list.length;
        x = 0.5 + 0.34 * Math.cos(a);
        y = 0.5 + 0.36 * Math.sin(a);
      }
      const lines = String(n.label || "").split("\n");
      const subs = n.sub ? String(n.sub).split("\n") : [];
      const w = Math.max(48, ...lines.map((l) => textW(l, 14, true)), ...subs.map((l) => textW(l, 12))) + 18;
      const h = lines.length * 17 + subs.length * 14.5 + 12;
      const cx = K.clamp(pad + x * (W - 2 * pad), w / 2 + 1, W - w / 2 - 1);
      const cy = K.clamp(pad + y * (H - 2 * pad), h / 2 + 1, H - h / 2 - 1);
      N[n.id] = { cx, cy, hw: w / 2, hh: h / 2, n, lines, subs };
    });
    if (panel.center) {
      const cl = String(panel.center).split("\n");
      const cy = H * (panel.centerY != null ? panel.centerY : 0.5);
      cl.forEach((l, k) => K.text(gN, W / 2, cy + (k - (cl.length - 1) / 2) * 16, l, "br-center", "middle"));
    }
    // a point on the border of a node box, seen towards (tx, ty), plus a small gap
    const clip = (c, tx, ty, gap) => {
      const ux = tx - c.cx, uy = ty - c.cy, L = Math.hypot(ux, uy) || 1;
      const t = Math.min(c.hw / Math.max(Math.abs(ux), 1e-6), c.hh / Math.max(Math.abs(uy), 1e-6));
      return [c.cx + ux * t + (ux / L) * gap, c.cy + uy * t + (uy / L) * gap];
    };
    (panel.edges || []).forEach((e) => {
      const a = N[e.from], b = N[e.to];
      if (!a || !b) return;
      const dx = b.cx - a.cx, dy = b.cy - a.cy, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len, bend = e.bend || 0;
      const mx = (a.cx + b.cx) / 2 + nx * bend * len, my = (a.cy + b.cy) / 2 + ny * bend * len;
      const p0 = clip(a, mx, my, 4), p1 = clip(b, mx, my, 5);
      const acc = e.accent ? " acc" : "";
      const f = (v) => v.toFixed(1);
      // arrow heads: at the end (default), at both ends ("both") or none ("none", a plain relation)
      const head = (tip) => {
        const ux = tip[0] - mx, uy = tip[1] - my, ul = Math.hypot(ux, uy) || 1;
        const hx = ux / ul, hy = uy / ul;
        const base = [tip[0] - hx * 9, tip[1] - hy * 9];
        K.svg("path", { d: "M" + f(tip[0]) + "," + f(tip[1]) + " L" + f(base[0] + hy * 4.6) + "," + f(base[1] - hx * 4.6) + " L" + f(base[0] - hy * 4.6) + "," + f(base[1] + hx * 4.6) + " Z",
          class: "br-head" + acc }, gE);
        return base;
      };
      const q1 = e.arrow === "none" ? p1 : head(p1);
      const q0 = e.arrow === "both" ? head(p0) : p0;
      K.svg("path", { d: "M" + f(q0[0]) + "," + f(q0[1]) + " Q" + f(mx) + "," + f(my) + " " + f(q1[0]) + "," + f(q1[1]),
        class: "br-edge" + acc, "stroke-dasharray": e.style === "dashed" ? "5 4" : null }, gE);
      if (e.label) {
        let lx = 0.25 * p0[0] + 0.5 * mx + 0.25 * p1[0], ly = 0.25 * p0[1] + 0.5 * my + 0.25 * p1[1];
        const ll = String(e.label).split("\n");
        const w = Math.max(...ll.map((l) => textW(l, 12, true))) + 12, h = ll.length * 14.5 + 6;
        if (e.beside) {
          // next to the curve instead of on it, so that a short edge stays visible under its label
          const s = bend < 0 ? -1 : 1, d = Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2 + 4;
          lx += s * nx * d;
          ly += s * ny * d;
        }
        K.svg("rect", { x: lx - w / 2, y: ly - h / 2, width: w, height: h, rx: Math.min(9, h / 2), class: "br-epill" }, gL);
        ll.forEach((l, k) => K.text(gL, lx, ly + (k - (ll.length - 1) / 2) * 14.5, l, "br-elab", "middle"));
      }
    });
    Object.values(N).forEach((c) => {
      K.svg("rect", { x: c.cx - c.hw, y: c.cy - c.hh, width: 2 * c.hw, height: 2 * c.hh, rx: 12, class: "br-node" + (c.n.accent ? " acc" : "") }, gN);
      const total = c.lines.length * 17 + c.subs.length * 14.5;
      let y = c.cy - total / 2 + 8.5;
      c.lines.forEach((l) => { K.text(gN, c.cx, y, l, "br-nlab", "middle"); y += 17; });
      y -= 1.5;
      c.subs.forEach((l) => { K.text(gN, c.cx, y, l, "br-nsub", "middle"); y += 14.5; });
    });
    // VoiceOver reads the drawing as a list of connections
    const name = (id) => (N[id] ? String(N[id].n.label).replace(/\n/g, " ") : id);
    const sr = el("ul", { class: "br-sr" });
    (panel.edges || []).forEach((e) => {
      const rel = e.arrow === "both" || e.arrow === "none" ? name(e.from) + " und " + name(e.to) : name(e.from) + " führt zu " + name(e.to);
      sr.append(el("li", { text: rel + (e.label ? ": " + String(e.label).replace(/-\n/g, "").replace(/\n/g, " ") : "") }));
    });
    wrap.append(sr);
  }

  function drawTimeline(panel, wrap) {
    const ol = el("ol", { class: "br-tl" });
    (panel.events || []).forEach((ev) => {
      const li = el("li", { class: ev.key ? "key" : null });
      li.append(el("span", { class: "d", text: ev.date || "" }), mdDiv("l", ev.label || ""));
      ol.append(li);
    });
    wrap.append(ol);
  }

  function drawCompare(panel, wrap) {
    const t = el("table", { class: "br-cmp" });
    const hr = el("tr");
    hr.append(el("th", { scope: "col", text: panel.rowHead || "" }));
    (panel.columns || []).forEach((c) => hr.append(el("th", { scope: "col", text: c })));
    const body = el("tbody");
    (panel.rows || []).forEach((r) => {
      const tr = el("tr");
      tr.append(el("th", { scope: "row", text: r.label || "" }));
      (r.cells || []).forEach((c) => { const td = el("td"); td.append(mdDiv("", c)); tr.append(td); });
      body.append(tr);
    });
    t.append(el("thead", null, [hr]), body);
    wrap.append(t);
  }

  function drawFigure(fig, mid) {
    [].concat(fig || []).forEach((panel) => {
      if (!panel) return;
      const wrap = el("div", { class: "br-panel" });
      if (panel.title) wrap.append(el("div", { class: "br-ptitle", text: panel.title }));
      if (panel.type === "timeline") drawTimeline(panel, wrap);
      else if (panel.type === "compare") drawCompare(panel, wrap);
      else drawGraph(panel, wrap);
      mid.append(wrap);
    });
  }

  // ------------------------------------------------------------------ widget
  LW.widget("buchrand", {
    mount(host, p, ctx) {
      ensureStyle();
      host.classList.add("lw-br");
      const inner = p.inner || [];
      const debate = p.debate || null;
      const outer = (p.outer || []).filter((o) => o && o.author);
      const task = p.task !== false && outer.length > 0 && outer.every((o) => HALTUNG[o.haltung]);
      const picks = outer.map(() => null);
      // solved: solve() ran; the learner's own picks stay, so the reveal can show "deine Wahl" next to the answer
      let revealed = !task, locked = false, solved = false, mode = "narrow";
      const shortName = (o) => o.short || o.author;

      const grid = el("div", { class: "br-grid" });
      const left = el("div", { class: "br-side br-left" });
      const mid = el("div", { class: "br-mid" });
      const right = el("div", { class: "br-side br-right" });
      grid.append(left, mid, right);
      host.append(grid);

      // centre: the core theme, drawn once (colours come from CSS variables and follow the appearance)
      mid.append(el("div", { class: "br-kicker", text: [p.chapter, "Kernthema"].filter(Boolean).join(" · ") }));
      if (p.title) mid.append(el("div", { class: "br-title", text: p.title }));
      drawFigure(p.figure, mid);
      if (p.lead) mid.append(mdDiv("br-lead", p.lead));
      if (p.caption) mid.append(el("div", { class: "br-caption", text: p.caption }));
      const midFoot = el("div");
      const marks = el("div", { class: "br-marks" });
      mid.append(midFoot, marks);
      const status = el("div", { class: "br-status", "aria-live": "polite" });
      mid.append(status);

      // ---------------------------------------------------------- parts shared by the columns and the sheet
      function innerCards(where) {
        const out = [];
        inner.forEach((f, i) => {
          const c = el("div", { class: "br-card br-in", style: fachStyle(f.color), tabindex: "-1", "data-key": where + "-in-" + i });
          c.append(fachTag(f));
          if (f.title) c.append(el("div", { class: "t", text: f.title }));
          if (f.md) c.append(mdDiv("m", f.md));
          if (f.lesson) c.append(el("div", { class: "lk", text: "Lektion im Kurs " + (f.fach || "") }));
          out.push(c);
        });
        if (debate) {
          const c = el("div", { class: "br-card br-debate", tabindex: "-1", "data-key": where + "-debate" });
          const tags = el("div", { class: "br-tags" });
          (debate.tags || []).forEach((f) => tags.append(fachTag(f)));
          c.append(el("div", { class: "br-colhead", style: "margin:0 0 4px", text: "Pro und Contra" }), tags);
          if (debate.question) c.append(mdDiv("q", debate.question));
          const pc = el("div", { class: "br-pc" });
          pc.append(el("span", { class: "w", html: icon("pro") + "Pro" }), mdDiv("", debate.pro || ""));
          pc.append(el("span", { class: "w", html: icon("contra") + "Contra" }), mdDiv("", debate.contra || ""));
          c.append(pc);
          const lessons = (debate.tags || []).filter((f) => f.title);
          if (lessons.length) c.append(el("div", { class: "lk", text: "Lektion: " + lessons.map((f) => f.title + " (" + f.fach + ")").join(", ") }));
          out.push(c);
        }
        if (!out.length) out.push(el("div", { class: "br-quiet", text: "Zu diesem Kapitel ist noch keine Fachlektion verknüpft." }));
        return out;
      }

      function outerCard(o, i, where) {
        const shown = revealed ? o.haltung : picks[i];
        const c = el("div", { class: "br-card br-out" + (shown ? " p-" + shown : ""), tabindex: "-1", "data-key": where + "-out-" + i });
        c.append(el("div", { class: "a", text: o.author }));
        if (o.book) c.append(el("div", { class: "b", text: o.book }));
        if (o.these) c.append(mdDiv("m", o.these));
        if (revealed) {
          const res = el("div", { class: "br-res" });
          res.append(el("span", { class: "h-" + o.haltung, html: icon(o.haltung) }), el("span", { text: HALTUNG[o.haltung].word + (o.label ? " · " + o.label : "") }));
          if (task && picks[i]) res.append(el("span", { class: "you", text: picks[i] === o.haltung ? "deine Wahl stimmt" : "deine Wahl: " + HALTUNG[picks[i]].word }));
          c.append(res);
        } else {
          const group = el("div", { class: "br-hgroup", role: "radiogroup", "aria-label": "Haltung von " + shortName(o) + " zum Kernthema" });
          ORDER.forEach((k, j) => {
            const on = picks[i] === k;
            const b = el("button", { class: "br-h", type: "button", role: "radio", "aria-checked": String(on), "data-key": where + "-h-" + i + "-" + k,
              tabindex: (picks[i] ? on : j === 0) ? "0" : "-1", html: '<span class="h-' + k + '">' + icon(k) + "</span>" + HALTUNG[k].word });
            if (locked) b.disabled = true;
            b.addEventListener("click", () => choose(i, k, where));
            b.addEventListener("keydown", (e) => {
              const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              choose(i, ORDER[(j + d + ORDER.length) % ORDER.length], where);
            });
            group.append(b);
          });
          c.append(group);
        }
        if (o.lessonTitle) c.append(el("div", { class: "lk", text: "Lektion: " + o.lessonTitle }));
        return c;
      }

      function footBlock(where) {
        const f = el("div", { class: "br-foot", tabindex: "-1", "data-key": where + "-foot" });
        f.append(el("div", { class: "br-colhead", style: "margin:0", text: "Fuß · Notiz und Lesegedanke" }));
        if (p.note && p.note.title) {
          const r = el("div", { class: "row" });
          r.append(el("b", { text: "Vault-Notiz: " }), document.createTextNode(p.note.title));
          f.append(r);
          // the app opens the note in its sheet (LW.start vaultLinks); without that, the hint stays text
          if (LW.vaultLinks && p.note.path) {
            const b = el("button", { class: "br-chip br-open", type: "button", "data-key": where + "-note", html: icon("note") + "Notiz öffnen" });
            b.addEventListener("click", () => LW.post({ type: "vault", path: p.note.path, title: p.note.title }));
            f.append(b);
          } else f.append(el("div", { class: "row br-quiet", text: "Du findest sie bei den Notizen dieser Lektion, sobald der Vault verbunden ist." }));
        } else {
          f.append(el("div", { class: "row br-quiet", text: "Zu diesem Kapitel gibt es keine verknüpfte Notiz. Deine Lesegedanken haben trotzdem hier Platz." }));
        }
        if (p.thought) f.append(el("div", { class: "row lw-md", html: "<b>Lesegedanke:</b> " + LW.md(String(p.thought)).replace(/^<p>|<\/p>$/g, "") }));
        return f;
      }

      function choose(i, k, where) {
        if (locked || revealed) return;
        picks[i] = k;
        paint(where + "-h-" + i + "-" + k);
        // "Prüfen" only once every mark has a stance, so an unfinished answer never costs an attempt
        if (picks.every(Boolean)) ctx.changed();
      }

      // ---------------------------------------------------------- the sheet (narrow widths)
      // Lives on <body>: the lesson card has a backdrop filter, which would turn position:fixed into card coordinates.
      let sheet = null;
      function buildSheet() {
        const scrim = el("div", { class: "lw-br-scrim" });
        const box = el("div", { class: "lw-br-sheet", role: "dialog", "aria-modal": "true", "aria-label": "Rand: " + (p.title || "Kernthema") });
        const zone = el("div", { class: "grabzone" });
        const grab = el("button", { class: "grabber", type: "button", "aria-label": "Sheet vergrößern" });
        grab.append(el("span"));
        const head = el("div", { class: "shead" });
        const tt = el("div", { class: "tt" });
        tt.append(el("div", { class: "t1", text: "Rand" }), el("div", { class: "t2", text: p.title || "" }));
        const x = el("button", { class: "sx", type: "button", "aria-label": "Schließen", html: '<svg viewBox="0 0 20 20" aria-hidden="true">' + ICON.close + "</svg>" });
        head.append(tt, x);
        const seg = el("div", { class: "seg", role: "tablist", "aria-label": "Rand wählen" });
        const SEGS = [["innen", "Innen"], ["aussen", "Außen"], ["fuss", "Fuß"]];
        const S = { scrim, box, body: null, tabs: [], seg: "aussen", large: false, opener: null, moved: false };
        S.tabs = SEGS.map(([id, label], j) => {
          const b = el("button", { type: "button", role: "tab", "aria-selected": "false", "data-seg": id, text: label });
          b.addEventListener("click", () => { S.seg = id; S.body.scrollTop = 0; paintSheet(); });
          b.addEventListener("keydown", (e) => {
            const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            S.seg = SEGS[(j + d + SEGS.length) % SEGS.length][0];
            S.body.scrollTop = 0;
            paintSheet();
            S.tabs.find((t) => t.dataset.seg === S.seg).focus();
          });
          seg.append(b);
          return b;
        });
        zone.append(grab, head, seg);
        S.body = el("div", { class: "sbody", role: "tabpanel" });
        box.append(zone, S.body);
        scrim.addEventListener("click", closeSheet);
        x.addEventListener("click", closeSheet);
        grab.addEventListener("click", () => { if (!S.moved) setDetent(!S.large); });
        box.addEventListener("keydown", (e) => {
          if (e.key === "Escape") { e.preventDefault(); closeSheet(); return; }
          if (e.key !== "Tab") return;
          // keep focus inside the dialog
          const f = [...box.querySelectorAll("button:not([disabled])")].filter((n) => n.tabIndex >= 0 && n.offsetParent !== null);
          if (!f.length) return;
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
        // drag on grabber and header: up opens the large detent, down goes back to medium or closes
        let drag = null;
        zone.addEventListener("pointerdown", (e) => {
          if (e.target.closest(".sx,.seg")) return;
          drag = { id: e.pointerId, y: e.clientY, h: box.getBoundingClientRect().height };
          S.moved = false;
        });
        zone.addEventListener("pointermove", (e) => {
          if (!drag || e.pointerId !== drag.id) return;
          const dy = e.clientY - drag.y;
          if (!S.moved && Math.abs(dy) < 6) return;
          if (!S.moved) { S.moved = true; box.classList.add("dragging"); try { zone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
          box.style.height = Math.max(120, drag.h - dy) + "px";
        });
        const end = (e) => {
          if (!drag || e.pointerId !== drag.id) return;
          const dy = e.clientY - drag.y;
          drag = null;
          box.classList.remove("dragging");
          if (!S.moved) return;
          if (dy < -50) setDetent(true);
          else if (dy > 70) { if (S.large) setDetent(false); else closeSheet(); }
          else setDetent(S.large);
          setTimeout(() => { S.moved = false; }, 0);
        };
        zone.addEventListener("pointerup", end);
        zone.addEventListener("pointercancel", end);
        function setDetent(large) {
          S.large = large;
          box.style.height = large ? "calc(100vh - var(--inset-top, 16px) - 8px)" : "";
          grab.setAttribute("aria-label", large ? "Sheet verkleinern" : "Sheet vergrößern");
        }
        S.setDetent = setDetent;
        return S;
      }

      function paintSheet(focusKey) {
        if (!sheet) return;
        sheet.tabs.forEach((t) => {
          const on = t.dataset.seg === sheet.seg;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
        });
        const b = sheet.body;
        const keep = b.scrollTop;
        b.innerHTML = "";
        // the sheet carries the widget class, so the card styles apply there as well
        const wrap = el("div", { class: "lw-br", style: "display:flex;flex-direction:column;gap:10px" });
        if (sheet.seg === "innen") innerCards("s").forEach((c) => wrap.append(c));
        else if (sheet.seg === "aussen") {
          if (task && !revealed) wrap.append(el("div", { class: "br-quiet", style: "font-size:.9em", text: "Ordne jeder These ihre Haltung zum Kernthema zu: stützt, widerspricht oder erweitert." }));
          outer.forEach((o, i) => wrap.append(outerCard(o, i, "s")));
          if (!outer.length) wrap.append(el("div", { class: "br-quiet", text: "Zu diesem Kapitel ist noch kein anderes Buch verknüpft." }));
        } else wrap.append(footBlock("s"));
        b.append(wrap);
        b.scrollTop = keep;
        if (focusKey) {
          const n = b.querySelector('[data-key="' + focusKey + '"]');
          if (n) { n.scrollIntoView({ block: "nearest" }); n.focus({ preventScroll: true }); }
        }
      }

      // The sheet sits on <body>, outside the step: it closes as soon as the step is left ("Weiter" marks the card
      // done) or the lesson is rebuilt, so it never covers the next step.
      let watch = null;
      function watchStep() {
        if (watch || !window.MutationObserver) return;
        const card = host.closest(".lw-step") || host.parentElement;
        // a finished step can still be opened again from further up; only the change to "done" closes the sheet
        const wasDone = !!(card && card.classList.contains("done"));
        const gone = () => !host.isConnected || (!wasDone && card && card.classList.contains("done"));
        watch = new MutationObserver(() => { if (gone()) closeSheet(); });
        if (card) watch.observe(card, { attributes: true, attributeFilter: ["class"] });
        if (host.ownerDocument.body) watch.observe(host.ownerDocument.body, { childList: true, subtree: true });
      }

      function openSheet(seg, focusKey, opener) {
        if (!sheet) sheet = buildSheet();
        sheet.seg = seg;
        sheet.opener = opener && opener.dataset ? opener.dataset.key : null;
        sheet.setDetent(false);
        watchStep();
        if (!sheet.box.isConnected) document.body.append(sheet.scrim, sheet.box);
        sheet.body.scrollTop = 0;
        paintSheet();
        // next frame, so that the slide-in runs; then the chosen mark gets focus
        sheet.want = true;
        requestAnimationFrame(() => {
          if (!sheet.want) return;
          sheet.scrim.classList.add("open");
          sheet.box.classList.add("open");
          const n = focusKey && sheet.body.querySelector('[data-key="' + focusKey + '"]');
          if (n) { n.scrollIntoView({ block: "nearest" }); n.focus({ preventScroll: true }); }
          else sheet.tabs.find((t) => t.dataset.seg === seg).focus({ preventScroll: true });
        });
      }

      function closeSheet() {
        if (!sheet || !sheet.box.isConnected) return;
        const S = sheet;
        S.want = false;
        S.box.classList.remove("open");
        S.scrim.classList.remove("open");
        const gone = () => { if (!S.box.classList.contains("open")) { S.box.remove(); S.scrim.remove(); } };
        if (reduceMotion()) gone(); else setTimeout(gone, 340);
        if (watch) { watch.disconnect(); watch = null; }
        // the chips are repainted after every choice, so the opener is found again by its key
        const o = S.opener && host.isConnected ? marks.querySelector('[data-key="' + S.opener + '"]') : null;
        if (o && o.offsetParent !== null) o.focus({ preventScroll: true });
      }

      // ---------------------------------------------------------- paint
      function paintMarks() {
        marks.innerHTML = "";
        marks.append(el("div", { class: "br-colhead", style: "margin:0", text: "Ränder" }));
        const row = el("div", { class: "br-chips" });
        inner.forEach((f, i) => {
          const b = el("button", { class: "br-chip", type: "button", style: fachStyle(f.color), "data-key": "chip-in-" + i,
            "aria-label": "Innenrand, " + (f.fach || "") + (f.title ? ": " + f.title : "") });
          b.append(el("span", { class: "dot", "aria-hidden": "true" }), document.createTextNode((f.fach || "Fach") + (f.chip ? ": " + f.chip : "")));
          b.addEventListener("click", () => openSheet("innen", "s-in-" + i, b));
          row.append(b);
        });
        if (debate) {
          const b = el("button", { class: "br-chip", type: "button", "data-key": "chip-debate", "aria-label": "Innenrand, Pro und Contra", html: icon("pro") + "Pro und Contra" });
          b.addEventListener("click", () => openSheet("innen", "s-debate", b));
          row.append(b);
        }
        outer.forEach((o, i) => {
          const h = revealed ? o.haltung : picks[i] || "offen";
          const word = h === "offen" ? "Haltung offen" : HALTUNG[h].word;
          const b = el("button", { class: "br-chip", type: "button", "data-key": "chip-out-" + i, "aria-label": "Außenrand, " + o.author + ": " + word,
            html: '<span class="h-' + h + '">' + icon(h) + "</span>" + LW.esc(shortName(o)) });
          b.addEventListener("click", () => openSheet("aussen", "s-out-" + i, b));
          row.append(b);
        });
        const fb = el("button", { class: "br-chip", type: "button", "data-key": "chip-foot", "aria-label": "Fuß: Notiz und Lesegedanke", text: "Fuß" });
        fb.addEventListener("click", () => openSheet("fuss", "s-foot", fb));
        row.append(fb);
        marks.append(row);
      }

      function paint(focusKey) {
        const active = document.activeElement;
        const key = focusKey || (active && active.dataset ? active.dataset.key : null);
        left.innerHTML = ""; right.innerHTML = ""; midFoot.innerHTML = "";
        if (mode !== "narrow") {
          left.append(el("div", { class: "br-colhead", text: "Innenrand · Fächer" }));
          innerCards("w").forEach((c) => left.append(c));
          right.append(el("div", { class: "br-colhead", text: "Außenrand · andere Bücher" }));
          outer.forEach((o, i) => right.append(outerCard(o, i, "w")));
          midFoot.append(footBlock("w"));
        }
        paintMarks();
        if (sheet && sheet.box.isConnected) paintSheet();
        const done = picks.filter(Boolean).length;
        status.textContent = !task ? "" : revealed ? "Aufgedeckt: Die Haltungen stehen jetzt an den Marken."
          : (mode === "narrow" ? "Tippe auf eine Randmarke. " : "") + "Ordne im Außenrand jeder These ihre Haltung zu: " + done + " von " + outer.length + ".";
        if (key) {
          const n = (sheet && sheet.box.isConnected && sheet.box.querySelector('[data-key="' + key + '"]')) || host.querySelector('[data-key="' + key + '"]');
          if (n && n !== document.activeElement) n.focus({ preventScroll: true });
        }
      }

      // ---------------------------------------------------------- layout: margins beside the lesson, inside the card, or as a sheet
      function layout() {
        if (!host.isConnected) return;
        const card = host.parentElement;
        const cs = getComputedStyle(card);
        const r = card.getBoundingClientRect();
        if (!r.width) return;
        const padL = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
        const padR = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth);
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const side = Math.min(r.left + padL, vw - (r.right - padR)) - 10;
        const width = r.width - padL - padR;
        let next = "narrow", brw = 0, brg = 0;
        if (side - 22 >= 176) { next = "out"; brg = 22; brw = Math.min(250, Math.floor(side - brg)); }
        else if (width >= 700) { next = "in"; brg = 18; brw = Math.round(K.clamp(width * 0.25, 170, 230)); }
        host.style.setProperty("--brw", brw + "px");
        host.style.setProperty("--brg", brg + "px");
        if (next === mode) return;
        mode = next;
        host.classList.toggle("is-wide", mode !== "narrow");
        host.classList.toggle("is-out", mode === "out");
        if (mode !== "narrow") closeSheet();
        paint();
      }
      let seen = false;
      const onResize = () => {
        if (host.isConnected) { seen = true; layout(); }
        else if (seen) window.removeEventListener("resize", onResize);
      };
      window.addEventListener("resize", onResize);
      if (window.ResizeObserver) new ResizeObserver(() => { if (host.isConnected) { seen = true; layout(); } }).observe(host.parentElement || host);
      requestAnimationFrame(layout);
      paint();

      return {
        // No side effects: the runtime may call check while the learner works; lock() and solve() uncover the stances.
        check() {
          if (!task || solved) return { correct: true };
          const ok = outer.map((o, i) => picks[i] === o.haltung);
          const k = ok.filter(Boolean).length;
          if (k === outer.length) return { correct: true };
          const o = outer[ok.indexOf(false)];
          const tip = o.hint || "Lies die These von " + shortName(o) + " noch einmal: Bestätigt sie das Kernthema, setzt sie ein Gegenbild oder führt sie es weiter?";
          return { correct: false, detail: k + " von " + outer.length + " Haltungen stimmen. " + tip };
        },
        solve() {
          solved = true;
          revealed = true;
          paint();
        },
        lock() { locked = true; revealed = true; paint(); },
        shown() { layout(); },
      };
    },
  });
})();
