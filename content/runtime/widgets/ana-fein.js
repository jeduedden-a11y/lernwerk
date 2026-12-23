/* Drawing style »fein« for the figures of Analysis I. A figure asks for it with "stil": "fein" in its params; without it
 * the widgets of analysis.js, analysis2.js and graph.js draw as before, so no other course changes.
 *
 *   LW.fein.fuer(name, mount)   registers the fine version of an existing widget (same params, vars, act, check)
 *
 * What the style adds everywhere: a tinted sheet, curves with a soft glow, labels set like formulas that keep clear of the
 * curves, elements that fade in and out instead of jumping, one entrance when the figure first comes into view.
 * Every motion is a function of the variables or happens once; with reduced motion everything stands still.
 *
 * This file: the kit and the fine version of »plot«. Extra params of the fine plot (all optional, values may be expressions):
 *   lupe      { x, y, zoom, r, bei: [fx, fy] }   magnifier around (x, y); zoom 1 = hidden; bei = centre as a fraction of the sheet
 *   streifen  { f, x, d, eps }                   epsilon-delta: the piece of the graph over (x-d, x+d) and its values on the
 *                                                y-axis, green inside f(x) ± eps, red outside
 *   dreiecke  [{ a: [x, y], b: [x, y], dx, dy, color }]   slope triangle with labels at its legs
 *   stapel    { t, x }                           gaps of upper and lower sum slide into one tower at x (t from 0 to 1)
 *   functions[].ahnen   { var, werte: [...] }    earlier curves of the family stay as faint traces
 *   functions[].enden   "[]" "[)" "(]" "()"      filled or open ends of the domain, "-" for an end without a mark
 *   lines[].enden       the same for a segment;  points[].spur { var, von }  earlier positions as small dots
 *   points[].hohl       open point;  hlines[].label, vlines[].label;  any element: op = opacity
 *   lines[].pfeil       arrow head at "to"
 *   points[].seite      side tried first for the label: u o l r lo ro;  functions[].seite "o" | "u"  side of the curve
 *   labels[].op         opacity of a free label;  readoutOp   the line below the figure stays empty while this is 0
 *   achsen: false       no axes at all (a plane picture: sets, distances, vectors);  skala: false   axes without numbers
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;
  const F = (LW.fein = {});

  // ------------------------------------------------------------------ style

  const DARK =
    "--fa:var(--accent-text);--fo:#ffb03b;--fot:#ffb03b;--fg:#40d873;--ft:#54d0e4;--fb:#6db1ff;--fr:#ff6f66;--fy:#ffd84d;--fn:rgba(235,235,245,.66);" +
    "--blatt1:color-mix(in srgb,var(--accent) 15%,#201f25);--blatt2:color-mix(in srgb,var(--accent) 6%,#151418);--blatt:color-mix(in srgb,var(--accent) 11%,#1b1a1f);" +
    "--fgrid:rgba(235,235,245,.09);--fachse:rgba(235,235,245,.42);--fknopf:#f4f2f3;";
  const LIGHT =
    "--fa:var(--accent-text);--fo:#d06f00;--fot:#a05200;--fg:#147336;--ft:#08707f;--fb:#1b63c8;--fr:#c8241a;--fy:#a87900;--fn:rgba(60,60,67,.72);" +
    "--blatt1:color-mix(in srgb,var(--accent) 2.5%,#fffefc);--blatt2:color-mix(in srgb,var(--accent) 7%,#fbf9f7);--blatt:color-mix(in srgb,var(--accent) 4.5%,#fdfcfa);" +
    "--fgrid:rgba(60,60,67,.10);--fachse:rgba(60,60,67,.46);--fknopf:#ffffff;";
  const CSS =
    ".fein{" + LIGHT + "position:relative;overflow:hidden;border-radius:20px;margin:0 auto;background:linear-gradient(180deg,var(--blatt1),var(--blatt2));box-shadow:inset 0 0 0 .5px var(--separator)}" +
    "@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .fein{" + DARK + "}}:root[data-theme=dark] .fein{" + DARK + "}" +
    ".lw-widget .fein svg{overflow:hidden;touch-action:pan-y}" +
    ".fein.zieht svg{touch-action:none}" +
    ".fein.fein-huelle{padding:12px 12px 10px}.lw-widget .fein.fein-huelle svg{overflow:visible}" +
    ".fein text{font-family:-apple-system,system-ui,sans-serif;-webkit-user-select:none;user-select:none;pointer-events:none}" +
    ".fein .ft-tick{fill:var(--label-2);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums}" +
    ".fein .ft-ui{font-size:12.5px;font-weight:600;fill:var(--label)}" +
    ".fein .halo{paint-order:stroke;stroke:var(--blatt);stroke-width:4px;stroke-linejoin:round}" +
    ".fein .m{font-family:KaTeX_Math,'Times New Roman',serif;font-style:italic;font-weight:400}" +
    ".fein .r{font-family:KaTeX_Main,'Times New Roman',serif;font-style:normal;font-weight:400}" +
    ".fein .bb{font-family:KaTeX_AMS,serif;font-style:normal;font-weight:400}" +
    ".fein .w{font-weight:600}" +
    ".fein .grid{stroke:var(--fgrid);stroke-width:1;fill:none}" +
    ".fein .achse{stroke:var(--fachse);stroke-width:1.3;fill:none;stroke-linecap:round;stroke-linejoin:round}" +
    ".fein .fein-neu{animation:fein-ein .38s ease both}" +
    "@keyframes fein-ein{from{opacity:0}}" +
    ".fein .weich{transition:opacity .3s ease}" +
    ".fein .fein-aus{opacity:0!important;pointer-events:none}" +
    ".fein .knopf{fill:var(--fknopf);filter:drop-shadow(0 1.5px 3px rgba(0,0,0,.28));cursor:grab}" +
    ".fein .griff{fill:transparent;cursor:grab}" +
    ".fein .winke{animation:fein-wink 1.5s ease-in-out 3 both}" +
    "@keyframes fein-wink{0%,100%{opacity:.25}50%{opacity:1}}" +
    ".lw-widget .fein-ab{margin-top:10px;font-size:.92em;line-height:1.5;color:color-mix(in srgb,var(--label) 74%,transparent);font-variant-numeric:tabular-nums}" +
    ".lw-widget .fein-ab .katex{font-size:1.04em;color:var(--label)}" +
    ".lw-widget .fein-ab .fein-farbe{" + LIGHT + "}@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .lw-widget .fein-ab .fein-farbe{" + DARK + "}}:root[data-theme=dark] .lw-widget .fein-ab .fein-farbe{" + DARK + "}" +
    ".lw-widget .fein-ab .fein-farbe .katex{color:inherit}" +
    ".lw-widget .fein-ab p{margin:0}" +
    ".lw-widget .fein-ab .w-pill.ok{color:var(--green-text)}" +
    ".lw-widget .fein-ab .w-pill.no{color:color-mix(in srgb,var(--red) 82%,var(--label))}" +
    "@media (prefers-contrast:more){.fein{--fgrid:var(--separator);--fachse:var(--label);--fn:var(--label)}.fein .ft-tick{fill:var(--label)}}" +
    "@media (prefers-reduced-motion:reduce){.fein .fein-neu,.fein .winke{animation:none}.fein .weich{transition:none}}" +
    ".lw-reduce-motion .fein .fein-neu,.lw-reduce-motion .fein .winke{animation:none}.lw-reduce-motion .fein .weich{transition:none}";

  F.stil = function () {
    if (document.getElementById("lw-fein-stil")) return;
    const st = document.createElement("style");
    st.id = "lw-fein-stil";
    st.textContent = CSS;
    document.head.append(st);
  };

  const COL = { accent: "var(--fa)", orange: "var(--fo)", green: "var(--fg)", red: "var(--fr)", teal: "var(--ft)", blue: "var(--fb)", yellow: "var(--fy)", label: "var(--label)", gray: "var(--fn)" };
  F.farbe = (c) => COL[c] || c || COL.accent;
  const schrift = (c) => (c === COL.orange ? "var(--fot)" : c); // orange letters need a darker tone than orange lines

  /** The fine version of a widget: used when params.stil is "fein", otherwise the widget as it was. */
  F.fuer = function (name, mount) {
    const alt = LW.widgets[name];
    LW.widget(name, {
      mount(host, p, ctx) {
        if (p && p.stil === "fein") return mount(host, p, ctx);
        if (alt) return alt.mount(host, p, ctx);
        return mount(host, p || {}, ctx);
      },
    });
  };

  let uid = 0;
  F.id = (s) => "fn" + (s || "") + ++uid;

  F.blatt = function (host, W, H, label, max) {
    F.stil();
    const box = LW.el("div", { class: "fein" });
    box.style.maxWidth = (max || 560) + "px";
    host.append(box);
    const svg = K.root(box, W, H, label);
    svg.__box = box;
    return svg;
  };

  /** Vertical gradient of one colour, once per svg and pair of opacities. */
  F.verlauf = function (svg, farbe, o1, o2, y1, y2) {
    const c = (svg.__verl = svg.__verl || {}), key = [farbe, o1, o2, y1, y2].join("|");
    if (!c[key]) {
      svg.__defs = svg.__defs || K.svg("defs", null, svg);
      const id = F.id("v");
      const g = K.svg("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1, y2 }, svg.__defs);
      K.svg("stop", { offset: 0, style: "stop-color:" + farbe + ";stop-opacity:" + o1 }, g);
      K.svg("stop", { offset: 1, style: "stop-color:" + farbe + ";stop-opacity:" + o2 }, g);
      c[key] = "url(#" + id + ")";
    }
    return c[key];
  };

  // ------------------------------------------------------------------ nodes that stay: only changes touch the page

  F.knoten = function () {
    const m = new Map(), used = new Set();
    let erstes = true;
    return {
      beginn() { used.clear(); },
      setz(key, tag, parent, attrs, cls) {
        let n = m.get(key);
        if (!n) {
          n = K.svg(tag, null, parent);
          n.__a = {};
          n.setAttribute("class", "weich" + (cls ? " " + cls : "") + (erstes ? "" : " fein-neu"));
          m.set(key, n);
        }
        used.add(key);
        if (n.__aus) { n.__aus = false; n.classList.remove("fein-aus"); }
        for (const k in attrs) {
          const v = attrs[k];
          if (n.__a[k] === v) continue;
          n.__a[k] = v;
          if (v == null) n.removeAttribute(k); else n.setAttribute(k, v);
        }
        return n;
      },
      text(key, parent, x, y, str, o) {
        const op = Object.assign({ size: 15, color: "var(--label)", anchor: "start", halo: true }, o || {});
        const n = this.setz(key, "text", parent, { x: r1(x), y: r1(y + op.size * 0.34), "text-anchor": op.anchor, "font-size": op.size, opacity: op.op == null ? null : op.op }, op.halo ? "halo" : "");
        if (n.__farbe !== op.color) { n.__farbe = op.color; n.style.fill = schrift(op.color); }
        if (n.__str !== str) { n.__str = str; K.clear(n); setze(n, str, op.size); }
        return n;
      },
      ende() {
        m.forEach((n, k) => { if (!used.has(k) && !n.__aus) { n.__aus = true; n.classList.add("fein-aus"); } });
        erstes = false;
      },
      get: (k) => m.get(k),
    };
  };

  // ------------------------------------------------------------------ labels set like formulas

  const SUB = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₙ": "n", "ₖ": "k", "ₘ": "m", "ₚ": "p", "ₓ": "x", "ᵢ": "i", "ⱼ": "j", "₊": "+", "₋": "−" };
  const SUP = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "ⁿ": "n", "ˣ": "x", "ᵗ": "t", "ᵏ": "k", "⁻": "−", "⁺": "+" };
  const WORT = /^(exp|ln|sin|cos|tan|sup|inf|lim|max|min|arg|log|dist|Re|Im)$/;
  const BB = { "ℝ": "R", "ℚ": "Q", "ℕ": "N", "ℤ": "Z", "ℂ": "C" };
  /** Splits "f(x₀)" into runs [text, class, shift]. A run in »…« or a longer word is set in the system font. */
  function teile(str) {
    const out = [];
    const add = (t, c, s) => { const l = out[out.length - 1]; if (l && l[1] === c && l[2] === s) l[0] += t; else out.push([t, c, s]); };
    let i = 0;
    str = String(str).replace(/-/g, "−").replace(/·/g, "⋅").replace(/‖/g, "∥");
    while (i < str.length) {
      const ch = str[i];
      if ((ch === "^" || ch === "_") && str[i + 1] === "{") {
        const zu = str.indexOf("}", i), innen = str.slice(i + 2, zu < 0 ? str.length : zu);
        teile(innen).forEach(([q, c]) => add(q, c, ch === "^" ? -1 : 1));
        i += innen.length + 3;
        continue;
      }
      if (ch === "_" && i + 1 < str.length) { add(str[i + 1], /[a-z]/.test(str[i + 1]) ? "m" : "r", 1); i += 2; continue; }
      if (SUB[ch]) { add(SUB[ch], /[a-z]/.test(SUB[ch]) ? "m" : "r", 1); i++; continue; }
      if (SUP[ch]) { add(SUP[ch], /[a-z]/.test(SUP[ch]) ? "m" : "r", -1); i++; continue; }
      if (BB[ch]) { add(BB[ch], "bb", 0); i++; continue; }
      const w = /^[A-Za-zÄÖÜäöüß]+/.exec(str.slice(i));
      if (w) {
        const t = w[0];
        add(t, WORT.test(t) ? "r" : t.length <= 2 ? "m" : "w", 0);
        i += t.length;
        continue;
      }
      if (/[α-ωϑϕ]/.test(ch)) { add(ch, "m", 0); i++; continue; }
      if (ch === " ") { const l = out[out.length - 1]; if (l) l[0] += "\u00a0"; else out.push(["\u00a0", "r", 0]); i++; continue; }
      add(ch, "r", 0);
      i++;
    }
    return out;
  }
  function setze(node, str, size) {
    let lage = 0;
    teile(str).forEach(([t, c, s]) => {
      const klein = c === "w" ? size * 0.84 : s ? size * 0.7 : size;
      const y = s * size * (s > 0 ? 0.2 : 0.38);
      const dy = y - lage;
      lage = y;
      const n = K.svg("tspan", { class: c, "font-size": r1(klein), dy: dy ? r1(dy) : null }, node);
      n.textContent = t;
    });
  }
  let mctx = null;
  const FONT = { m: "italic 400 ", r: "400 ", bb: "400 ", w: "600 " }, FAM = { m: "KaTeX_Math, 'Times New Roman', serif", r: "KaTeX_Main, 'Times New Roman', serif", bb: "KaTeX_AMS, serif", w: "-apple-system, system-ui, sans-serif" };
  const breiten = new Map();
  F.breite = function (str, size) {
    const key = str + "|" + size;
    if (breiten.has(key)) return breiten.get(key);
    mctx = mctx || document.createElement("canvas").getContext("2d");
    let w = 0;
    teile(str).forEach(([t, c, s]) => {
      mctx.font = FONT[c] + (c === "w" ? size * 0.84 : s ? size * 0.7 : size) + "px " + FAM[c];
      w += mctx.measureText(t).width;
    });
    breiten.set(key, w);
    return w;
  };
  /** One label drawn once (for figures that rebuild themselves). */
  F.satz = function (parent, x, y, str, o) {
    const op = Object.assign({ size: 15, color: "var(--label)", anchor: "middle", halo: true }, o || {});
    const n = K.svg("text", { x: r1(x), y: r1(y + op.size * 0.34), "text-anchor": op.anchor, "font-size": op.size, class: op.halo ? "halo" : null, opacity: op.op == null ? null : op.op }, parent);
    n.style.fill = schrift(op.color);
    setze(n, str, op.size);
    return n;
  };

  const r1 = (v) => Math.round(v * 10) / 10;
  F.r1 = r1;

  /** Finds a free place for a label. hind: obstacles [x, y, weight]; cands: [dx, dy, anchor]; remembers its choice. */
  F.platz = function (mem, key, x, y, w, h, cands, hind, belegt, rahmen) {
    let best = 0, bestS = Infinity, bestB = null;
    const alt = mem.get(key);
    cands.forEach((c, i) => {
      const lx = c[2] === "end" ? x + c[0] - w : c[2] === "middle" ? x + c[0] - w / 2 : x + c[0];
      const box = [lx - 2, y + c[1] - h / 2, lx + w + 2, y + c[1] + h / 2];
      let s = i * 0.35 - (i === alt ? 2.4 : 0);
      if (box[0] < rahmen[0]) s += (rahmen[0] - box[0]) * 2 + 8;
      if (box[2] > rahmen[2]) s += (box[2] - rahmen[2]) * 2 + 8;
      if (box[1] < rahmen[1]) s += (rahmen[1] - box[1]) * 2 + 8;
      if (box[3] > rahmen[3]) s += (box[3] - rahmen[3]) * 2 + 8;
      for (const q of hind) if (q[0] > box[0] && q[0] < box[2] && q[1] > box[1] && q[1] < box[3]) s += q[2] || 1;
      for (const b of belegt) if (b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1]) s += 14;
      if (s < bestS) { bestS = s; best = i; bestB = box; }
    });
    mem.set(key, best);
    belegt.push(bestB);
    const c = cands[best];
    return { x: x + c[0], y: y + c[1], anchor: c[2], strafe: bestS };
  };

  // ------------------------------------------------------------------ motion

  F.sanft = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  F.feder = (t) => { if (t <= 0) return 0; if (t >= 1) return 1; const c = 1.55, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

  /** The one entrance of a figure: cb runs from 0 to 1 when it first comes into view. */
  F.auftritt = function (svg, dauer, cb) {
    if (LW.reduceMotion() || !window.IntersectionObserver) { cb(1); return; }
    cb(0);
    let begonnen = false, fertig = false, io = null;
    const schluss = () => { if (!fertig) { fertig = true; cb(1); } };
    const start = () => {
      if (begonnen) return;
      begonnen = true;
      if (io) io.disconnect();
      const t0 = performance.now();
      const bild = (now) => {
        if (fertig) return;
        const q = Math.min(1, Math.max(0, (now - t0) / dauer));
        if (q >= 1) schluss(); else { cb(F.sanft(q)); requestAnimationFrame(bild); }
      };
      requestAnimationFrame(bild);
      setTimeout(schluss, dauer + 500); // a page that draws no frames still gets the finished picture
    };
    io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) start(); }, { threshold: 0.25 });
    io.observe(svg);
    setTimeout(() => { if (!begonnen) { begonnen = true; io.disconnect(); schluss(); } }, 6000);
  };

  /** A value that glides to its target on its own (for act, which jumps). cb gets the eased share 0..1. */
  F.gleiter = function () {
    let raf = 0, uhr = 0, ziel = null;
    const stop = () => { cancelAnimationFrame(raf); clearTimeout(uhr); raf = 0; uhr = 0; };
    return function (dauer, cb, ende) {
      if (ziel) { const z = ziel; ziel = null; stop(); z(); }
      const schluss = () => { stop(); ziel = null; cb(1); if (ende) ende(); };
      if (LW.reduceMotion() || !dauer) { schluss(); return; }
      ziel = schluss;
      const t0 = performance.now();
      const bild = (now) => {
        const q = Math.min(1, Math.max(0, (now - t0) / dauer));
        if (q >= 1) { schluss(); return; }
        cb(F.sanft(q));
        raf = requestAnimationFrame(bild);
      };
      cb(0);
      raf = requestAnimationFrame(bild);
      uhr = setTimeout(() => { if (ziel === schluss) schluss(); }, dauer + 500);
    };
  };

  /** Line of values under the figure. During a glide it is written at most every 60 ms, the last state always. */
  F.ablesen = function (host) {
    const out = K.readout(host);
    out.el.classList.add("fein-ab");
    let zuletzt = 0, uhr = 0, offen = null;
    const jetzt = () => { uhr = 0; zuletzt = performance.now(); if (offen != null && out.el.__h !== offen) { out.el.__h = offen; out.el.innerHTML = offen; } };
    return {
      el: out.el,
      set(html) {
        offen = html;
        if (uhr) return;
        const seit = performance.now() - zuletzt;
        if (seit > 60) jetzt(); else uhr = setTimeout(jetzt, 60 - seit);
      },
    };
  };

  // ------------------------------------------------------------------ parts

  /** Ball for a point: soft halo, paper rim, core. */
  F.punkt = function (N, key, g, x, y, farbe, o) {
    const op = o || {}, r = op.r || 5.2, s = op.s == null ? 1 : op.s;
    if (op.hof !== false) N.setz(key + "h", "circle", g, { cx: r1(x), cy: r1(y), r: r1((r + 5) * s), fill: farbe, opacity: 0.16 * (op.op == null ? 1 : op.op) });
    N.setz(key, "circle", g, op.hohl
      ? { cx: r1(x), cy: r1(y), r: r1(r * s), fill: "var(--blatt)", stroke: farbe, "stroke-width": 2.2, opacity: op.op }
      : { cx: r1(x), cy: r1(y), r: r1((r + 0.8) * s), fill: farbe, stroke: "var(--blatt)", "stroke-width": 1.6, opacity: op.op });
  };

  /** Handle to drag, with two small arrows that wave until it is first used. */
  F.griff = function (svg, farbe, achse) {
    svg.__box.classList.add("zieht");
    const g = K.svg("g", null, svg);
    const w = K.svg("g", { class: "winke", fill: "none", stroke: farbe, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    if (achse !== "y") { K.svg("path", { d: "M-17,-4 L-21,0 L-17,4" }, w); K.svg("path", { d: "M17,-4 L21,0 L17,4" }, w); }
    if (achse !== "x") { K.svg("path", { d: "M-4,-17 L0,-21 L4,-17" }, w); K.svg("path", { d: "M-4,17 L0,21 L4,17" }, w); }
    K.svg("circle", { r: 10, class: "knopf" }, g);
    K.svg("circle", { r: 5.4, fill: farbe }, g);
    const hit = K.svg("circle", { r: 24, class: "griff" }, g);
    return {
      g, hit,
      setz(x, y) { g.setAttribute("transform", "translate(" + r1(x) + "," + r1(y) + ")"); },
      benutzt() { w.style.display = "none"; },
      zeig(an) { g.style.display = an ? "" : "none"; },
    };
  };

  /** Axis with an open arrow head. */
  F.achse = function (g, x1, y1, x2, y2) {
    const a = Math.atan2(y2 - y1, x2 - x1), h = 5.5;
    K.svg("path", { d: "M" + x1 + "," + y1 + " L" + x2 + "," + y2 + " M" + r1(x2 - h * Math.cos(a - 0.5)) + "," + r1(y2 - h * Math.sin(a - 0.5)) + " L" + x2 + "," + y2 + " L" + r1(x2 - h * Math.cos(a + 0.5)) + "," + r1(y2 - h * Math.sin(a + 0.5)), class: "achse" }, g);
  };

  const pfad = (pts) => { let d = ""; pts.forEach((q, i) => { d += (i ? "L" : "M") + r1(q[0]) + "," + r1(q[1]); }); return d; };
  F.pfad = pfad;

  // ------------------------------------------------------------------ plot

  const zahl = (v) => {
    if (typeof v === "number") return () => v;
    if (v == null) return () => NaN;
    const f = LW.expr(String(v));
    return (scope) => { try { return f(scope); } catch (e) { return NaN; } };
  };
  F.zahl = zahl;
  const vorlage = (s, scope) => LW.graphTemplate(s, scope);
  /** In a film several variables move in one frame: draw once at the end of the turn instead of once per variable. */
  F.buendel = function (ctx, paint) {
    if (!ctx.anim) return paint;
    let wartet = false;
    return () => { if (wartet) return; wartet = true; Promise.resolve().then(() => { wartet = false; paint(); }); };
  };
  F.ziel = function (goal, scope) {
    if (!goal || !goal.when) return { correct: true };
    let ok = false;
    try { ok = !!LW.expr(goal.when)(scope); } catch (e) { ok = false; }
    if (ok) return { correct: true };
    const text = (t) => vorlage(t, scope).replace(/^<p>|<\/p>\s*$/g, "");
    for (const h of goal.hints || []) { try { if (LW.expr(h.when)(scope)) return { correct: false, detail: text(h.text) }; } catch (e) { /* ignore */ } }
    return { correct: false, detail: goal.message ? text(goal.message) : null };
  };

  F.fuer("plot", function (host, p, ctx) {
    const W = 360, xr = p.x || [-5, 5], yr = p.y || [-5, 5];
    // a flat plot without grid around y = 0 is a number line
    const gerade = p.grid === false && Math.abs(yr[0] + yr[1]) < 1e-9 && yr[1] <= 0.6;
    const H = gerade ? Math.min(p.height || 150, 132) : p.height || 260;
    const ebene = p.achsen === false && !gerade, zahlen = p.skala !== false;
    // room for the longest number at the vertical axis
    const stellen = gerade || ebene || !zahlen ? 0 : Math.max(...K.ticks(yr[0], yr[1], 5).map((t) => K.fmt(t, 2).length));
    const L = gerade ? 16 : ebene ? 14 : 32 + Math.max(0, stellen - 4) * 6, R = W - 14, T = gerade ? 10 : ebene ? 14 : 16, B = H - (gerade ? 10 : ebene ? 14 : 24);
    const svg = F.blatt(host, W, H, p.aria || "Funktionsgraph", p.maxWidth || 560);
    const x = K.scale(xr[0], xr[1], L, R);
    const y = gerade ? K.scale(-1, 1, H - 6, 6) : K.scale(yr[0], yr[1], B, T);
    const y0px = gerade ? H * 0.52 : 0;
    const Y = gerade ? () => y0px : y;

    svg.__defs = K.svg("defs", null, svg);
    const clipId = F.id("c"), revId = F.id("r");
    const cp = K.svg("clipPath", { id: clipId }, svg.__defs);
    K.svg("rect", { x: L - 1, y: 0, width: R - L + 8, height: gerade ? H : B + 1 }, cp);
    const rp = K.svg("clipPath", { id: revId }, svg.__defs);
    const rev = K.svg("rect", { x: 0, y: 0, width: W, height: H }, rp);

    // axes
    const ax = K.svg("g", null, svg);
    const nullX = K.clamp(0, xr[0], xr[1]), nullY = K.clamp(0, yr[0], yr[1]);
    if (gerade) {
      F.achse(ax, 6, y0px, W - 6, y0px);
      if (zahlen) K.ticks(xr[0], xr[1], 6).forEach((t) => {
        K.svg("path", { d: "M" + r1(x(t)) + "," + (y0px - 4) + "v8", class: "achse" }, ax);
        K.text(ax, x(t), H - 13, K.fmt(t, 2), "ft-tick");
      });
    } else if (!ebene) {
      const tx = K.ticks(xr[0], xr[1], 6), ty = K.ticks(yr[0], yr[1], 5);
      if (p.grid !== false) {
        ty.forEach((t) => K.svg("path", { d: "M" + L + "," + r1(y(t)) + "H" + R, class: "grid" }, ax));
        tx.forEach((t) => K.svg("path", { d: "M" + r1(x(t)) + "," + T + "V" + B, class: "grid" }, ax));
      }
      F.achse(ax, L, y(nullY), R + 8, y(nullY));
      F.achse(ax, x(nullX), B, x(nullX), T - 9);
      if (zahlen) ty.forEach((t) => { if (y(t) > T + 2 || x(nullX) > L + 24) K.text(ax, L - 6, y(t) + 0.5, K.fmt(t, 2), "ft-tick", "end"); });
      if (zahlen) tx.forEach((t) => K.text(ax, x(t), B + 13, K.fmt(t, 2), "ft-tick"));
      if (p.xLabel) F.satz(ax, R + 4, y(nullY) - 11, p.xLabel, { anchor: "end", size: 13 });
      if (p.yLabel) F.satz(ax, x(nullX) + 7, T - 5, p.yLabel, { anchor: "start", size: 13 });
    }

    // layers, from back to front
    const klipp = { "clip-path": "url(#" + clipId + ")" };
    const G = {};
    const plot = K.svg("g", klipp, svg);
    ["band", "flaeche", "treppe", "hilf"].forEach((n) => { G[n] = K.svg("g", null, plot); });
    const kurven = K.svg("g", { "clip-path": "url(#" + revId + ")" }, plot);
    ["ahnen", "schein", "kurve"].forEach((n) => { G[n] = K.svg("g", null, kurven); });
    G.gerade = K.svg("g", null, plot);
    G.rand = K.svg("g", null, svg);
    const spaet = K.svg("g", { class: "weich" }, svg);
    ["punkt", "text"].forEach((n) => { G[n] = K.svg("g", null, spaet); });
    const linse = p.lupe ? K.svg("g", { class: "weich" }, svg) : null;

    // variables, functions
    const scope = { __f: {} };
    let locked = false;
    const out = F.ablesen(host);
    if (!p.readout) out.el.style.display = "none";
    const ctrl = LW.el("div");
    const ui = {};
    (p.vars || []).forEach((d) => {
      scope[d.name] = d.value != null ? d.value : (d.min + d.max) / 2;
      if (d.hidden) return;
      ui[d.name] = K.slider(ctrl, {
        labelHtml: d.label ? LW.md(d.label).replace(/^<p>|<\/p>\s*$/g, "") : LW.esc(d.name), min: d.min, max: d.max, step: d.step || 0.1, value: scope[d.name],
        format: (v) => (d.format ? d.format.replace("{v}", K.fmt(v, d.digits != null ? d.digits : 2)) : K.fmt(v, d.digits != null ? d.digits : 2)),
        onInput: (v) => { scope[d.name] = v; paint(); ctx.changed(); },
      });
    });
    host.append(ctrl);
    const fns = (p.functions || []).map((f, i) => Object.assign({ name: f.name || "f" + (i ? i + 1 : ""), fn: LW.expr(f.expr) }, f));
    fns.forEach((f) => {
      const kind = Object.create(scope); // sees every variable, holds its own x
      scope.__f[f.name] = (t) => { kind.x = t; try { return f.fn(kind); } catch (e) { return NaN; } };
      scope.__f[f.name + "'"] = (t) => { const h = 1e-5; return (scope.__f[f.name](t + h) - scope.__f[f.name](t - h)) / (2 * h); };
    });
    const E = (v, dflt) => { const r = v == null ? (dflt == null ? NaN : dflt) : zahl(v)(scope); return r; };

    const N = F.knoten(), mem = new Map();

    // draggable points
    const griffe = [];
    (p.points || []).forEach((pt) => {
      if (!pt.drag) return;
      const gr = F.griff(svg, F.farbe(pt.color || "accent"), pt.drag === "x" ? "x" : pt.drag === "y" ? "y" : "");
      griffe.push({ pt, gr });
      K.drag(svg, gr.hit, (q) => {
        if (locked) return;
        gr.benutzt();
        const snap = pt.snap || 0.05;
        const setz = (name, v, r) => {
          const d = (p.vars || []).find((z) => z.name === name) || {};
          scope[name] = K.clamp(K.snap(v, snap), d.min != null ? d.min : r[0], d.max != null ? d.max : r[1]);
          if (ui[name]) ui[name].set(scope[name]);
        };
        if (typeof pt.x === "string" && (pt.drag === "x" || pt.drag === "xy")) setz(pt.x, x.inv(q.x), xr);
        if (typeof pt.y === "string" && pt.drag === "xy") setz(pt.y, y.inv(q.y), yr);
        paint();
        ctx.changed();
      });
    });

    /** Polyline of a function as runs of screen points; a jump ends a run and is reported with both limits. */
    function laufe(f, a, b, n, X, Yy) {
      const runs = [], spr = [], g = scope.__f[f.name];
      let run = [], pt = NaN, pv = NaN;
      const hoehe = Math.abs(Yy(1) - Yy(0)) || 1, weit = 8 / hoehe;
      const zu = () => { if (run.length > 1) runs.push(run); run = []; };
      for (let i = 0; i <= n; i++) {
        const t = a + ((b - a) * i) / n, v = g(t);
        if (!isFinite(v) || Math.abs(v) > 1e6) { zu(); pv = NaN; pt = t; continue; }
        if (isFinite(pv) && Math.abs(v - pv) > weit) {
          // steep or broken? halve the gap: a jump keeps its height
          let l = pt, r = t, vl = pv, vr = v;
          for (let k = 0; k < 22; k++) { const m = (l + r) / 2, vm = g(m); if (!isFinite(vm)) break; if (Math.abs(vm - vl) < Math.abs(vm - vr)) { l = m; vl = vm; } else { r = m; vr = vm; } }
          if (Math.abs(vr - vl) > 0.6 * Math.abs(v - pv)) {
            run.push([X(l), Yy(vl)]);
            zu();
            spr.push({ x: (l + r) / 2, l: vl, r: vr });
            run.push([X(r), Yy(vr)]);
          }
        }
        run.push([X(t), Yy(K.clamp(v, yr[0] - 4 * (yr[1] - yr[0]), yr[1] + 4 * (yr[1] - yr[0])))]);
        pt = t; pv = v;
      }
      zu();
      return { runs, spr };
    }
    const dVon = (runs) => runs.map(pfad).join("");
    const drin = (px, py) => isFinite(px) && isFinite(py) && px >= xr[0] - 1e-9 && px <= xr[1] + 1e-9 && (gerade || (py >= yr[0] - 1e-9 && py <= yr[1] + 1e-9));

    let hind = [];
    const merke = (runs, w) => runs.forEach((run) => { let lx = -99, ly = -99; run.forEach((q) => { if (Math.hypot(q[0] - lx, q[1] - ly) > 5) { hind.push([q[0], q[1], w]); lx = q[0]; ly = q[1]; } }); });
    const strich = (x1, y1, x2, y2, w) => { const n = Math.min(80, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 6)); for (let i = 0; i <= n; i++) hind.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, w]); };

    function baender() {
      (p.vbands || []).forEach((b, i) => {
        const c = E(b.x), d = E(b.d), f = F.farbe(b.color || "orange");
        if (!isFinite(c) || !isFinite(d) || c + d < xr[0] || c - d > xr[1] || d <= 0) return;
        const l = x(c - d), r = x(c + d);
        if (gerade) {
          N.setz("vb" + i, "rect", G.band, { x: r1(l), y: r1(y0px - 27), width: r1(r - l), height: 54, rx: Math.min(12, (r - l) / 2), fill: f, "fill-opacity": 0.13 });
          N.setz("vbl" + i, "path", G.rand, { d: klammer(l, 1) + klammer(r, -1), fill: "none", stroke: f, "stroke-width": 2.2, "stroke-linecap": "round" });
          strich(l, y0px - 20, l, y0px + 20, 1.2); strich(r, y0px - 20, r, y0px + 20, 1.2);
        } else {
          N.setz("vb" + i, "rect", G.band, { x: r1(l), y: T, width: r1(r - l), height: B - T, fill: F.verlauf(svg, f, 0.09, 0.2, T, B) });
          N.setz("vbl" + i, "path", G.band, { d: "M" + r1(l) + "," + T + "V" + B + "M" + r1(r) + "," + T + "V" + B, fill: "none", stroke: f, "stroke-width": 1.3, "stroke-dasharray": "4 4", opacity: 0.85 });
          N.setz("vbx" + i, "path", G.rand, { d: "M" + r1(K.clamp(l, L, R)) + "," + r1(y(nullY)) + "H" + r1(K.clamp(r, L, R)), stroke: f, "stroke-width": 4.5, "stroke-linecap": "round", opacity: 0.9 });
          strich(l, T, l, B, 0.7); strich(r, T, r, B, 0.7);
        }
      });
      (p.hbands || []).forEach((b, i) => {
        const c = E(b.y), e = E(b.eps), f = F.farbe(b.color || "accent");
        if (!isFinite(c) || !isFinite(e) || c - e > yr[1] || c + e < yr[0] || e <= 0) return;
        const o = y(c + e), u = y(c - e);
        N.setz("hb" + i, "rect", G.band, { x: L, y: r1(o), width: R - L, height: r1(Math.max(0, u - o)), fill: f, "fill-opacity": 0.13 });
        N.setz("hbl" + i, "path", G.band, { d: "M" + L + "," + r1(o) + "H" + R + "M" + L + "," + r1(u) + "H" + R, fill: "none", stroke: f, "stroke-width": 1.3, "stroke-dasharray": "4 4", opacity: 0.85 });
        strich(L, o, R, o, 0.7); strich(L, u, R, u, 0.7);
      });
    }
    const klammer = (px, dir) => "M" + r1(px + 5 * dir) + "," + r1(y0px - 15) + "Q" + r1(px - 3 * dir) + "," + r1(y0px) + " " + r1(px + 5 * dir) + "," + r1(y0px + 15);

    function flaechen() {
      (p.areas || []).forEach((a, i) => {
        const f = scope.__f[a.f], base = a.base ? scope.__f[a.base] : null, von = E(a.from), bis = E(a.to), op = E(a.op, 1);
        if (!f || !isFinite(von) || !isFinite(bis) || Math.abs(bis - von) < 1e-9 || op <= 0) return;
        const n = 120, pts = [];
        for (let k = 0; k <= n; k++) { const t = von + ((bis - von) * k) / n; pts.push([x(t), y(K.clamp(f(t), yr[0] - 50, yr[1] + 50))]); }
        for (let k = n; k >= 0; k--) { const t = von + ((bis - von) * k) / n; pts.push([x(t), y(base ? K.clamp(base(t), yr[0] - 50, yr[1] + 50) : 0)]); }
        const c = F.farbe(a.color || "accent"), o = a.opacity || 0.24;
        N.setz("fl" + i, "path", G.flaeche, { d: pfad(pts) + "Z", fill: F.verlauf(svg, c, Math.min(0.55, o * 1.5), o * 0.55, T, B), opacity: op });
      });
    }

    function treppen() {
      const lagen = {};
      (p.riemann || []).forEach((r, i) => {
        const f = scope.__f[r.f], von = E(r.from), bis = E(r.to), n = Math.max(1, Math.round(E(r.n)));
        const kind = /^(lower|upper|left|right|mid)$/.test(r.kind) ? r.kind : ["lower", "upper", "left", "right", "mid"][Math.round(E(r.kind))] || "left";
        const w = (bis - von) / n, h = [];
        let sum = 0;
        for (let k = 0; k < n; k++) {
          const a = von + k * w;
          let v;
          if (kind === "left") v = f(a); else if (kind === "right") v = f(a + w); else if (kind === "mid") v = f(a + w / 2);
          else { let lo = Infinity, hi = -Infinity; for (let j = 0; j <= 24; j++) { const z = f(a + (w * j) / 24); lo = Math.min(lo, z); hi = Math.max(hi, z); } v = kind === "lower" ? lo : hi; }
          h.push(v);
          sum += v * w;
        }
        scope[r.name || "S"] = sum;
        lagen[kind] = { i, von, bis, n, w, h, op: E(r.op, 1), farbe: F.farbe(r.color || "accent") };
      });
      const st = p.stapel ? K.clamp(E(p.stapel.t), 0, 1) : 0;
      Object.keys(lagen).forEach((kind) => {
        const g = lagen[kind], innen = kind === "mid" && (lagen.lower || lagen.upper);
        if (Math.abs(g.bis - g.von) < 1e-9 || g.op <= 0.01) return;
        const luecke = kind === "upper" && lagen.lower && lagen.lower.op > 0.01;
        let d = "";
        for (let k = 0; k < g.n; k++) {
          const a = g.von + k * g.w, xl = x(a), xr2 = x(a + g.w), top = y(g.h[k]), fuss = luecke ? y(lagen.lower.h[k]) : y(0);
          d += (k ? "L" : "M") + r1(xl) + "," + r1(top) + "H" + r1(xr2);
          if (innen) continue;
          if (luecke && st > 0) { // the gaps slide side by side into one tower
            const zx = x(E(p.stapel.x)), q = F.sanft(K.clamp(st * 1.9 - (0.9 * (g.n - 1 - k)) / Math.max(1, g.n - 1), 0, 1));
            const dx = (zx - xl) * q;
            N.setz("tr" + kind + k, "rect", G.treppe, { x: r1(xl + dx), y: r1(top), width: r1(Math.max(0.6, xr2 - xl)), height: r1(Math.max(0, fuss - top)), fill: g.farbe, "fill-opacity": r1(10 * (0.42 + 0.33 * q)) / 10, stroke: g.farbe, "stroke-width": 0.5, opacity: g.op });
          } else {
            N.setz("tr" + kind + k, "rect", G.treppe, { x: r1(xl), y: r1(Math.min(top, fuss)), width: r1(Math.max(0.6, xr2 - xl)), height: r1(Math.abs(fuss - top)), fill: g.farbe, "fill-opacity": luecke ? 0.42 : 0.24, stroke: g.farbe, "stroke-width": g.n > 30 ? 0.25 : 0.7, "stroke-opacity": 0.6, opacity: g.op });
          }
        }
        N.setz("tl" + kind, "path", G.treppe, { d, fill: "none", stroke: g.farbe, "stroke-width": g.n > 40 ? 1.1 : 1.8, "stroke-linejoin": "round", opacity: g.op * (st > 0 && kind === "upper" ? 1 - st * 0.75 : 1) });
      });
    }

    function kurvenBild() {
      fns.forEach((f, i) => {
        if (f.hidden) return;
        const op = E(f.op, 1);
        if (op <= 0.01) return;
        const c = F.farbe(f.color), dom = f.domain ? [E(f.domain[0]), E(f.domain[1])] : xr;
        const breite = f.width ? Math.min(f.width, 4.5) : 3, matt = f.color === "gray";
        if (f.ahnen) {
          const v = f.ahnen.var, jetzt = scope[v], werte = f.ahnen.werte;
          werte.forEach((w, k) => {
            if (w >= Math.round(jetzt) - 1e-9) return;
            scope[v] = w;
            const a = laufe(f, dom[0], dom[1], 130, x, y);
            const alter = werte.filter((z) => z > w && z < jetzt - 1e-9).length;
            N.setz("ah" + i + "." + k, "path", G.ahnen, { d: dVon(a.runs), fill: "none", stroke: c, "stroke-width": 1.7, opacity: Math.max(0.1, 0.36 - alter * 0.07) });
          });
          scope[v] = jetzt;
        }
        if (!(dom[1] > xr[0]) || !(dom[0] < xr[1])) return;
        const a = Math.max(dom[0], xr[0]), b = Math.min(dom[1], xr[1]);
        const z = laufe(f, a, b, f.samples || 240, x, y);
        if (!z.runs.length) return;
        const d = dVon(z.runs);
        if (!matt && !f.dashed) N.setz("ks" + i, "path", G.schein, { d, fill: "none", stroke: c, "stroke-width": breite + 7, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.13 * op });
        N.setz("k" + i, "path", G.kurve, { d, fill: "none", stroke: c, "stroke-width": breite, "stroke-dasharray": f.dashed ? "7 5" : null, "stroke-linecap": f.dashed ? "butt" : "round", "stroke-linejoin": "round", opacity: (matt ? 0.62 : 1) * op });
        merke(z.runs, 1.6);
        z.spr.forEach((s, k) => {
          if (f.spruenge === false || !drin(s.x, s.l) || !drin(s.x, s.r)) return;
          const offenL = f.spruenge === "links";
          F.punkt(N, "sl" + i + "." + k, G.punkt, x(s.x), y(s.l), c, { hohl: offenL, hof: false, r: 4.4 });
          F.punkt(N, "sr" + i + "." + k, G.punkt, x(s.x), y(s.r), c, { hohl: !offenL, hof: false, r: 4.4 });
        });
        if (f.enden) [[dom[0], f.enden[0] === "(", 1], [dom[1], f.enden[1] === ")", -1]].forEach(([t, offen, r], k) => {
          if (f.enden[k] === "-") return;
          const v = scope.__f[f.name](offen ? t + r * 1e-7 : t);
          if (drin(t, v)) F.punkt(N, "en" + i + "." + k, G.punkt, x(t), y(v), c, { hohl: offen, hof: false, r: 4.4 });
        });
      });
    }

    function linien() {
      const ziehe = (key, x1, y1, x2, y2, l, g) => {
        if (![x1, y1, x2, y2].every(isFinite)) return false;
        const op = E(l.op, 1);
        if (op <= 0.01) return false;
        const c = F.farbe(l.color || "orange"), w = l.width || 2.2;
        const a = [x(x1), Y(y1)], b = [x(x2), Y(y2)];
        if (w >= 5) N.setz(key + "s", "path", g || G.gerade, { d: pfad([a, b]), stroke: c, "stroke-width": w + 6, "stroke-linecap": "butt", opacity: 0.14 * op });
        N.setz(key, "path", g || G.gerade, { d: pfad([a, b]), fill: "none", stroke: c, "stroke-width": w, "stroke-dasharray": l.dashed ? "6 5" : null, "stroke-linecap": w >= 5 || l.dashed ? "butt" : "round", opacity: op });
        if (!gerade || w < 5) strich(a[0], a[1], b[0], b[1], 1);
        return true;
      };
      (p.tangents || []).forEach((t, i) => {
        const f = scope.__f[t.f], at = E(t.at), m = scope.__f[t.f + "'"](at), v = f(at), l = t.length || xr[1] - xr[0];
        scope[t.slopeName || "m"] = m;
        if (at + l < xr[0] || at - l > xr[1]) return;
        ziehe("ta" + i, at - l, v - m * l, at + l, v + m * l, Object.assign({ color: "orange" }, t));
      });
      (p.secants || []).forEach((s, i) => {
        const f = scope.__f[s.f], a = E(s.from), b = E(s.to), m = (f(b) - f(a)) / (b - a), l = xr[1] - xr[0];
        scope[s.slopeName || "ms"] = m;
        ziehe("se" + i, a - l, f(a) - m * l, a + l, f(a) + m * l, Object.assign({ color: "green" }, s));
      });
      (p.lines || []).forEach((l, i) => {
        const a = [E(l.from[0]), E(l.from[1])], b = [E(l.to[0]), E(l.to[1])];
        if (!drin(a[0], a[1]) && !drin(b[0], b[1])) return;
        const ok = ziehe("li" + i, a[0], a[1], b[0], b[1], l);
        if (ok && l.pfeil) {
          const px = x(b[0]), py = Y(b[1]), dx = px - x(a[0]), dy = py - Y(a[1]), n = Math.hypot(dx, dy), h = Math.min(12, n * 0.5);
          if (n > 3) { const ux = dx / n, uy = dy / n, q = (u, v) => r1(px + ux * u - uy * v) + "," + r1(py + uy * u + ux * v); N.setz("lp" + i, "path", G.gerade, { d: "M" + q(1.5, 0) + "L" + q(-h, -h * 0.46) + "L" + q(-h * 0.72, 0) + "L" + q(-h, h * 0.46) + "Z", fill: F.farbe(l.color || "orange"), opacity: E(l.op, 1) }); }
        }
        if (ok && l.enden) [[a, l.enden[0] === "("], [b, l.enden[1] === ")"]].forEach(([q, offen], k) => l.enden[k] !== "-" && F.punkt(N, "le" + i + "." + k, G.punkt, x(q[0]), Y(q[1]), F.farbe(l.color || "orange"), { hohl: offen, hof: false, r: 5 }));
      });
      (p.hlines || []).forEach((l, i) => {
        const v = E(l.y);
        if (!isFinite(v) || v < yr[0] || v > yr[1]) return;
        const ok = ziehe("hl" + i, xr[0], v, xr[1], v, Object.assign({ dashed: true, color: "gray", width: 1.5 }, l), G.hilf);
        if (ok && l.label) N.text("hlt" + i, G.text, l.links ? L + 6 : R - 2, y(v) - 11, l.label, { anchor: l.links ? "start" : "end", size: 14, color: F.farbe(l.color || "gray"), op: E(l.op, 1) });
      });
      (p.vlines || []).forEach((l, i) => {
        const v = E(l.x);
        if (!isFinite(v) || v < xr[0] || v > xr[1]) return;
        const ok = ziehe("vl" + i, v, yr[0], v, yr[1], Object.assign({ dashed: true, color: "gray", width: 1.5 }, l), G.hilf);
        if (ok && l.label) N.text("vlt" + i, G.text, x(v) + (l.links ? -6 : 6), l.unten ? B - 12 : T + 8, l.label, { anchor: l.links ? "end" : "start", size: 14, color: F.farbe(l.color || "gray"), op: E(l.op, 1) });
      });
      (p.dreiecke || []).forEach((t, i) => {
        const a = [E(t.a[0]), E(t.a[1])], b = [E(t.b[0]), E(t.b[1])], op = E(t.op, 1);
        if (![a[0], a[1], b[0], b[1]].every(isFinite) || op <= 0.01) return;
        const c = F.farbe(t.color || "gray"), P = [x(a[0]), y(a[1])], Q = [x(b[0]), y(a[1])], S = [x(b[0]), y(b[1])];
        N.setz("dr" + i, "path", G.hilf, { d: pfad([P, Q, S]) + "Z", fill: c, "fill-opacity": 0.1 * op });
        N.setz("drl" + i, "path", G.gerade, { d: pfad([P, Q, S]), fill: "none", stroke: c, "stroke-width": 2, "stroke-linejoin": "round", opacity: op });
        strich(P[0], P[1], Q[0], Q[1], 1); strich(Q[0], Q[1], S[0], S[1], 1);
        const auf = S[1] < Q[1], rechts = Q[0] > P[0];
        if (t.dx && Math.abs(Q[0] - P[0]) > 13) N.text("drx" + i, G.text, (P[0] + Q[0]) / 2, Q[1] + (auf ? 12 : -12), t.dx, { anchor: "middle", size: 14, color: c, op });
        if (t.dy && Math.abs(S[1] - Q[1]) > 13) N.text("dry" + i, G.text, Q[0] + (rechts ? 7 : -7), (Q[1] + S[1]) / 2, t.dy, { anchor: rechts ? "start" : "end", size: 14, color: c, op });
      });
    }

    /** Epsilon-delta: where the graph over the delta interval goes, on the curve and on the y-axis. */
    function streifen() {
      const s = p.streifen;
      if (!s) return;
      const f = scope.__f[s.f], c = E(s.x), d = E(s.d), e = E(s.eps), m = s.y != null ? E(s.y) : f(c);
      if (![c, d, e, m].every(isFinite) || d <= 0) return;
      const n = 90, teileD = { g: "", r: "" }, quer = { g: "", r: "" }, bar = { g: "", r: "" };
      let run = [], art = null, pv = NaN;
      const zu = () => {
        if (run.length > 1) {
          teileD[art] += pfad(run);
          const ys = run.map((q) => q[1]), o = Math.min(...ys), u = Math.max(...ys);
          quer[art] += "M" + L + "," + r1(run[0][1]) + "L" + run.map((q) => r1(q[0]) + "," + r1(q[1])).join("L") + "L" + L + "," + r1(run[run.length - 1][1]) + "Z";
          bar[art] += "M" + (L + 1) + "," + r1(o) + "V" + r1(Math.max(u, o + 0.1));
        }
        run = [];
      };
      for (let i = 0; i <= n; i++) {
        const t = K.clamp(c - d + (2 * d * i) / n, xr[0], xr[1]), v = f(t);
        if (!isFinite(v)) { zu(); pv = NaN; continue; }
        const a = Math.abs(v - m) < e + 1e-9 ? "g" : "r";
        const sprung = isFinite(pv) && Math.abs(v - pv) * Math.abs(y(1) - y(0)) > 40 && 2 * d / n < 0.02;
        if (a !== art || sprung) { const letzt = run[run.length - 1]; zu(); if (letzt && !sprung) run.push(letzt); art = a; }
        run.push([x(t), y(K.clamp(v, yr[0] - 5, yr[1] + 5))]);
        pv = v;
      }
      zu();
      ["g", "r"].forEach((a) => {
        if (!teileD[a]) return;
        const col = a === "g" ? "var(--fg)" : "var(--fr)";
        N.setz("sq" + a, "path", G.flaeche, { d: quer[a], fill: col, "fill-opacity": 0.09 });
        N.setz("sk" + a, "path", G.kurve, { d: teileD[a], fill: "none", stroke: col, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" });
        N.setz("sb" + a, "path", G.rand, { d: bar[a], fill: "none", stroke: col, "stroke-width": 6, "stroke-linecap": "round" });
      });
    }

    const RICHT = [[11, -13, "start"], [-11, -13, "end"], [11, 14, "start"], [-11, 14, "end"], [0, -19, "middle"], [0, 20, "middle"], [14, 0, "start"], [-14, 0, "end"], [20, -24, "start"], [-20, -24, "end"], [20, 26, "start"], [-20, 26, "end"]];
    // where a label is tried first when the figure asks for a side: "seite": "u" below, "o" above, "l" left, "r" right, "lo" and "ro" above to the left or right
    const SEITE = { u: [[0, 20, "middle"], [11, 14, "start"], [-11, 14, "end"]], o: [[0, -19, "middle"], [11, -13, "start"], [-11, -13, "end"]], l: [[-14, 0, "end"], [-11, -13, "end"], [-11, 14, "end"]], r: [[14, 0, "start"], [11, -13, "start"], [11, 14, "start"]], lo: [[-11, -13, "end"]], ro: [[11, -13, "start"]] };
    function punkte() {
      const texte = [];
      (p.points || []).forEach((pt, i) => {
        const px = E(pt.x), py = pt.on ? scope.__f[pt.on](px) : E(pt.y);
        if (pt.as) { scope[pt.as + "_x"] = px; scope[pt.as + "_y"] = py; }
        const gr = griffe.find((z) => z.pt === pt), op = E(pt.op, 1);
        const sichtbar = drin(px, py) && op > 0.01;
        if (gr) gr.gr.zeig(sichtbar);
        if (!sichtbar) return;
        const X = x(px), Yp = Y(py), c = F.farbe(pt.color || (pt.drag ? "accent" : "label"));
        if (pt.guides) N.setz("gu" + i, "path", G.hilf, { d: "M" + r1(X) + "," + r1(Yp) + "V" + r1(y(Math.max(yr[0], 0))) + "M" + r1(X) + "," + r1(Yp) + "H" + r1(x(Math.max(xr[0], 0))), fill: "none", stroke: c, "stroke-width": 1.4, "stroke-dasharray": "2 4", opacity: 0.8 });
        if (pt.spur) {
          const v = pt.spur.var, jetzt = scope[v];
          for (let w = pt.spur.von == null ? 1 : pt.spur.von, k = 0; w < jetzt - 0.5 && k < 40; w++, k++) {
            scope[v] = w;
            const sx = E(pt.x), sy = pt.on ? scope.__f[pt.on](sx) : E(pt.y);
            if (drin(sx, sy)) N.setz("sp" + i + "." + k, "circle", G.punkt, { cx: r1(x(sx)), cy: r1(Y(sy)), r: 2.6, fill: c, opacity: 0.42 });
          }
          scope[v] = jetzt;
        }
        if (gr) gr.gr.setz(X, Yp); else F.punkt(N, "p" + i, G.punkt, X, Yp, c, { hohl: pt.hohl, r: pt.r, op, hof: !(pt.r < 4) });
        hind.push([X, Yp, 6], [X - 4, Yp, 3], [X + 4, Yp, 3], [X, Yp - 4, 3], [X, Yp + 4, 3]);
        if (pt.label) texte.push({ key: "pt" + i, x: X, y: Yp, str: pt.label, c: pt.color ? c : "var(--label)", size: 15, cands: (SEITE[pt.seite] || []).concat(RICHT).map((q) => (gr ? [q[0] * 1.35, q[1] * 1.35, q[2]] : q)), op });
      });
      return texte;
    }

    const belegtFix = [];
    function beschriften(texte) {
      const belegt = belegtFix.slice(), rahmen = [L + 1, 2, W - 3, H - (gerade ? 26 : 22)];
      (p.labels || []).forEach((l, i) => {
        const lx = E(l.x), ly = E(l.y);
        const op = E(l.op, 1);
        if (!isFinite(lx) || !isFinite(ly) || !drin(lx, gerade ? 0 : ly) || op <= 0.01) return;
        N.text("la" + i, G.text, x(lx), gerade ? y0px - 40 : y(ly), l.text, { anchor: l.anchor || "middle", size: 15, color: F.farbe(l.color || "label"), op });
      });
      texte.forEach((t) => {
        const w = F.breite(t.str, t.size), o = F.platz(mem, t.key, t.x, t.y, w, t.size * 1.15, t.cands, hind, belegt, rahmen);
        N.text(t.key, G.text, o.x, o.y, t.str, { anchor: o.anchor, size: t.size, color: t.c, op: t.op });
      });
      fns.forEach((f, i) => {
        if (f.hidden || !f.label || E(f.op, 1) <= 0.01) return;
        const dom = f.domain ? [E(f.domain[0]), E(f.domain[1])] : xr;
        const lx = f.labelAt != null ? E(f.labelAt) : dom[0] + (dom[1] - dom[0]) * 0.86;
        let v = scope.__f[f.name](lx), at = lx;
        if (!isFinite(v) || lx < xr[0] || lx > xr[1]) return;
        // slide along the curve until the anchor lies inside the sheet
        for (let k = 0; k < 40 && (v > yr[1] - 0.05 * (yr[1] - yr[0]) || v < yr[0] + 0.05 * (yr[1] - yr[0])); k++) { at += (nullX - at) * 0.06; v = scope.__f[f.name](at); }
        if (!drin(at, v)) return;
        const h = (xr[1] - xr[0]) / 400, s = Math.atan2(y(scope.__f[f.name](at + h)) - y(v), x(at + h) - x(at)), nx = Math.sin(s), ny = -Math.cos(s);
        const size = 16, w = F.breite(f.label, size), cands = [];
        [[1, 15], [-1, 15], [1, 21], [-1, 21], [1, 28], [-1, 28]].filter((q) => !f.seite || (f.seite === "o") === (q[0] > 0)).forEach(([sg, r]) => {
          const dx = nx * r * sg, dy = ny * r * sg;
          cands.push([dx, dy, Math.abs(dx) < 6 ? "middle" : dx > 0 ? "start" : "end"]);
        });
        const o = F.platz(mem, "kt" + i, x(at), y(v), w, size * 1.1, cands, hind, belegt, rahmen);
        N.text("kt" + i, G.text, o.x, o.y, f.label, { anchor: o.anchor, size, color: F.farbe(f.color), op: E(f.op, 1) });
      });
    }

    // ---- the magnifier: the same drawing, seen through a second pair of scales
    let LG = null;
    if (linse) {
      const id = F.id("l"), rad = p.lupe.r || 56;
      const mitte = [L + (R - L) * (p.lupe.bei ? p.lupe.bei[0] : 0.24), T + (B - T) * (p.lupe.bei ? p.lupe.bei[1] : 0.26)];
      const cl = K.svg("clipPath", { id }, svg.__defs);
      K.svg("circle", { cx: r1(mitte[0]), cy: r1(mitte[1]), r: rad }, cl);
      const kegel = K.svg("path", { fill: "var(--label)", opacity: 0.07 }, linse);
      const quell = K.svg("circle", { fill: "none", stroke: "var(--label)", "stroke-width": 1.4, opacity: 0.6 }, linse);
      K.svg("circle", { cx: r1(mitte[0]), cy: r1(mitte[1]), r: rad, fill: "var(--blatt)", filter: "drop-shadow(0 4px 10px rgba(0,0,0,.22))" }, linse);
      const innen = K.svg("g", { "clip-path": "url(#" + id + ")" }, linse);
      K.svg("circle", { cx: r1(mitte[0]), cy: r1(mitte[1]), r: rad, fill: "none", stroke: "var(--label)", "stroke-width": 2.4, opacity: 0.62 }, linse);
      const pille = K.svg("rect", { height: 19, rx: 9.5, fill: "var(--label)", opacity: 0.86 }, linse);
      const faktor = K.svg("text", { "text-anchor": "middle", "font-size": 11.5, "font-weight": 650, style: "fill:var(--blatt)" }, linse);
      LG = { rad, mitte, kegel, quell, innen, pille, faktor, N: F.knoten() };
    }
    function lupe() {
      if (!LG) return;
      const zoom = E(p.lupe.zoom), px = E(p.lupe.x), py = E(p.lupe.y), an = isFinite(zoom) && zoom > 1.04 && isFinite(px) && isFinite(py);
      linse.style.opacity = an ? Math.min(1, (zoom - 1) / 0.8) : 0;
      if (!an) return;
      const { rad, mitte, innen } = LG, M = LG.N, qx = x(px), qy = Y(py);
      const lx = (v) => mitte[0] + (x(v) - qx) * zoom, ly = (v) => mitte[1] + (Y(v) - qy) * zoom;
      const rq = Math.max(3.4, rad / zoom);
      LG.quell.setAttribute("cx", r1(qx)); LG.quell.setAttribute("cy", r1(qy)); LG.quell.setAttribute("r", r1(rq));
      const dx = mitte[0] - qx, dy = mitte[1] - qy, D = Math.hypot(dx, dy), al = Math.atan2(dy, dx), be = Math.acos(K.clamp((rq - rad) / D, -1, 1));
      const pt = (cx, cy, r, a) => r1(cx + r * Math.cos(a)) + "," + r1(cy + r * Math.sin(a));
      LG.kegel.setAttribute("d", D > rad ? "M" + pt(qx, qy, rq, al + be) + "L" + pt(mitte[0], mitte[1], rad, al + be) + "L" + pt(mitte[0], mitte[1], rad, al - be) + "L" + pt(qx, qy, rq, al - be) + "Z" : "");
      const txt = "× " + K.fmt(zoom < 10 ? Math.round(zoom * 2) / 2 : Math.round(zoom), 1), bw = 14 + txt.length * 6.6;
      LG.faktor.textContent = txt;
      LG.faktor.setAttribute("x", r1(mitte[0])); LG.faktor.setAttribute("y", r1(mitte[1] + rad + 4));
      LG.pille.setAttribute("x", r1(mitte[0] - bw / 2)); LG.pille.setAttribute("y", r1(mitte[1] + rad - 9.5)); LG.pille.setAttribute("width", r1(bw));

      const xa = px - rad / zoom / Math.abs(x(1) - x(0)), xb = px + rad / zoom / Math.abs(x(1) - x(0));
      const oben = mitte[1] - rad, unten = mitte[1] + rad, li = mitte[0] - rad, re = mitte[0] + rad;
      M.beginn();
      K.ticks(xa, xb, 4).forEach((t, k) => M.setz("gx" + k, "path", innen, { d: "M" + r1(lx(t)) + "," + r1(oben) + "V" + r1(unten), class: "grid" }));
      (p.vbands || []).forEach((b, i) => {
        const c = E(b.x), d = E(b.d), f = F.farbe(b.color || "orange"), l = K.clamp(lx(c - d), li, re), r = K.clamp(lx(c + d), li, re);
        if (r - l > 0.5) M.setz("v" + i, "rect", innen, { x: r1(l), y: r1(oben), width: r1(r - l), height: 2 * rad, fill: f, "fill-opacity": 0.16 });
      });
      (p.hbands || []).forEach((b, i) => {
        const c = E(b.y), e = E(b.eps), f = F.farbe(b.color || "accent"), o = K.clamp(ly(c + e), oben, unten), u = K.clamp(ly(c - e), oben, unten);
        if (u - o > 0.5) M.setz("h" + i, "rect", innen, { x: r1(li), y: r1(o), width: 2 * rad, height: r1(u - o), fill: f, "fill-opacity": 0.16 });
      });
      (p.areas || []).forEach((a, i) => {
        const f = scope.__f[a.f], base = a.base ? scope.__f[a.base] : null, von = Math.max(E(a.from), xa), bis = Math.min(E(a.to), xb);
        if (!f || !(bis > von)) return;
        const pts = [];
        for (let k = 0; k <= 40; k++) { const t = von + ((bis - von) * k) / 40; pts.push([lx(t), K.clamp(ly(f(t)), oben - 50, unten + 50)]); }
        for (let k = 40; k >= 0; k--) { const t = von + ((bis - von) * k) / 40; pts.push([lx(t), K.clamp(ly(base ? base(t) : 0), oben - 50, unten + 50)]); }
        M.setz("a" + i, "path", innen, { d: pfad(pts) + "Z", fill: F.farbe(a.color || "accent"), "fill-opacity": 0.24 });
      });
      const gerade2 = (key, x1, y1, x2, y2, l) => { if ([x1, y1, x2, y2].every(isFinite)) M.setz(key, "path", innen, { d: pfad([[lx(x1), ly(y1)], [lx(x2), ly(y2)]]), stroke: F.farbe(l.color || "orange"), "stroke-width": l.width >= 5 ? l.width : 2.4, "stroke-dasharray": l.dashed ? "6 5" : null, opacity: E(l.op, 1) }); };
      fns.forEach((f, i) => {
        if (f.hidden || E(f.op, 1) <= 0.01) return;
        const dom = f.domain ? [E(f.domain[0]), E(f.domain[1])] : xr, a = Math.max(dom[0], xa), b = Math.min(dom[1], xb);
        if (!(b > a)) return;
        const z = laufe(f, a, b, 100, lx, ly);
        z.runs = z.runs.map((run) => run.map((q) => [q[0], K.clamp(q[1], oben - 60, unten + 60)]));
        const c = F.farbe(f.color);
        if (f.color !== "gray") M.setz("ks" + i, "path", innen, { d: dVon(z.runs), fill: "none", stroke: c, "stroke-width": 9, opacity: 0.13 });
        M.setz("k" + i, "path", innen, { d: dVon(z.runs), fill: "none", stroke: c, "stroke-width": 3, "stroke-dasharray": f.dashed ? "7 5" : null, "stroke-linecap": "round", opacity: f.color === "gray" ? 0.62 : 1 });
      });
      const l = 2 * (xb - xa);
      (p.tangents || []).forEach((t, i) => { const at = E(t.at), m = scope.__f[t.f + "'"](at), v = scope.__f[t.f](at), q = Math.max(l, Math.abs(at - px) * 2); gerade2("t" + i, at - q, v - m * q, at + q, v + m * q, Object.assign({ color: "orange" }, t)); });
      (p.secants || []).forEach((s, i) => { const f = scope.__f[s.f], a = E(s.from), b = E(s.to), m = (f(b) - f(a)) / (b - a); gerade2("s" + i, a - l, f(a) - m * l, a + l, f(a) + m * l, Object.assign({ color: "green" }, s)); });
      (p.lines || []).forEach((g, i) => gerade2("l" + i, E(g.from[0]), E(g.from[1]), E(g.to[0]), E(g.to[1]), g));
      (p.hlines || []).forEach((g, i) => { const v = E(g.y); if (isFinite(v) && ly(v) > oben && ly(v) < unten) gerade2("hl" + i, xa, v, xb, v, Object.assign({ dashed: true, color: "gray" }, g)); });
      (p.points || []).forEach((q, i) => {
        const X = E(q.x), v = q.on ? scope.__f[q.on](X) : E(q.y);
        if (!isFinite(X) || !isFinite(v) || Math.hypot(lx(X) - mitte[0], ly(v) - mitte[1]) > rad + 8 || E(q.op, 1) <= 0.01) return;
        F.punkt(M, "p" + i, innen, lx(X), ly(v), F.farbe(q.color || "label"), { hohl: q.hohl, r: 5 });
      });
      M.ende();
    }
    if (LG) belegtFix.push([LG.mitte[0] - LG.rad, LG.mitte[1] - LG.rad, LG.mitte[0] + LG.rad, LG.mitte[1] + LG.rad + 8]);

    function paint() {
      hind = [];
      if (ebene) { /* nothing to keep clear of */ } else if (!gerade) { strich(L, y(nullY), R, y(nullY), 0.35); strich(x(nullX), T, x(nullX), B, 0.35); } else strich(L, y0px, R, y0px, 1);
      N.beginn();
      baender();
      flaechen();
      treppen();
      kurvenBild();
      streifen();
      linien();
      beschriften(punkte());
      N.ende();
      lupe();
      if (p.readout) out.set(p.readoutOp != null && E(p.readoutOp) <= 0.01 ? "\u00a0" : vorlage(p.readout, scope));
    }
    paint();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { breiten.clear(); mem.clear(); paint(); });
    const neu = F.buendel(ctx, paint);
    F.auftritt(svg, 900, (q) => {
      rev.setAttribute("width", q >= 1 ? W : r1(L + (R - L + 10) * q));
      spaet.style.opacity = q >= 1 ? "" : K.clamp((q - 0.55) / 0.45, 0, 1);
    });

    return {
      check: (goal) => F.ziel(goal, scope),
      solve(goal) {
        if (goal && goal.solve) Object.keys(goal.solve).forEach((k) => { scope[k] = goal.solve[k]; if (ui[k]) ui[k].set(scope[k]); });
        paint();
      },
      getVar: (k) => scope[k],
      setVar(k, v) { scope[k] = v; if (ui[k]) ui[k].set(v); neu(); },
      lock() { locked = true; Object.values(ui).forEach((s) => s.disable(true)); },
    };
  });
})();
