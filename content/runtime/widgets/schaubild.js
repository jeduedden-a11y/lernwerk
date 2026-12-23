/* Lernwerk widget schaubild: small illustrated stages for book lessons, described by a list of elements.
 *
 *   A scene number k drives the picture: an element appears in scene "at" (default 0 = from the start) and leaves
 *   after scene "bis". Elements that name the current scene in "on" are emphasised, the others step back; without "on"
 *   an element counts as named in the scene it appears in. Everything between two scenes is a function of k, so the
 *   picture can be scrubbed and played backwards.
 *
 *   { "type": "anim", "widget": "schaubild", "params": { "w": 360, "h": 250, "alt": "…", "himmel": "morgen", "el": [ … ] },
 *     "timeline": [{ "caption": "…", "to": { "k": 1 }, "dur": 1300 }, … ] }
 *
 * Stage:
 *   w, h    size (360 wide fits an iPhone one to one);  alt  description for VoiceOver
 *   himmel  papier (default) morgen tag abend daemmer stein fruehling sommer herbst winter glut meer, or a list
 *           [[k, name], …] that fades from one to the next. "nacht" is dark in both appearances and
 *           turns the colours of the stage with it.
 *   boden   height of the ground line;  kulisse  sterne berge saeulen stadt wolken strahlen (string or list)
 *   kamera  [[k, x, y, zoom], …] centre and zoom of the view from scene k on
 *   k       scene at the start (default: the last one, so a plain widget step shows the finished picture)
 *   prompt  line under the picture while nothing is picked (only with tappable elements)
 *
 * Elements (el), drawn in this order. Positions are centres. Colours c: a accent, b blue, o orange, g green, r red,
 * t teal, y gold, n neutral, s night black. Common keys: id, at, bis, on: [scenes], i (Markdown shown when tapped),
 * keys: [[k, dx, dy, scale, turn], …] place from scene k on, leben: schweben atmen puls, ein: fall links rechts blende.
 *     box     x y w h l s c r dash leer sym     l title, s small text; "|" forces a new line; sym draws a symbol left
 *     kreis   x y r l s c dash leer
 *     text    x y l c size b anchor w
 *     rede    x y w h l zu: [x, y]              speech bubble with its tail towards zu
 *     sym     n x y g c l s                     symbol n of schaubild-formen.js, g wide; l and s stand below it
 *     figur   x y h c pose dreh hut haelt l s   y is the ground; pose is a name or [[k, name], …]; dreh -1 looks left
 *     menge   x y w h n c                       a crowd
 *     pfeil   a b l c bug dash beide prall fluss lx ly lw    a and b are ids or [x, y]; prall: light bounces back
 *     weg     d c breit dash fuell zug          SVG path; zug draws the line while its scene glides in
 *     faden   d hp: [[k, f], …]                 the golden thread: a lit path with a light at its end
 *     licht   x y r c      kegel  x y b h c     glow; cone of light from above
 *     punkt   x y r c
 *
 * Motion always says something: light runs along the arrows the scene speaks about, in their direction; rejected light
 * bounces back; what is spoken about breathes. It fades out after a few seconds and is off with reduced motion.
 *
 * Question: "goal": { "tippen": "id" or ["id", …], "hints": { "id": "why this one is wrong" }, "message": "…" }.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;
  const F = LW.formen;

  const COL = { a: "var(--accent)", b: "var(--blue)", o: "var(--orange)", g: "var(--green)", r: "var(--red)", t: "var(--teal)", y: "var(--sb-gold)", n: "var(--label-2)", s: "#0f1016" };
  const FONT = "-apple-system, system-ui, sans-serif";
  const LIFE = 7600, REST = 1600; // the picture moves for this long after a change, then settles

  const sky = (name, l1, l2, d1, d2) =>
    ".sb-sky." + name + "{background:linear-gradient(180deg," + l1 + "," + l2 + ")}" +
    "@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .sb-sky." + name + "{background:linear-gradient(180deg," + d1 + "," + d2 + ")}}" +
    ":root[data-theme=dark] .sb-sky." + name + "{background:linear-gradient(180deg," + d1 + "," + d2 + ")}";

  const CSS =
    ".sb-stage{--sb-gold:#b57a12;--sb-glow:#ffc53d;position:relative;overflow:hidden;border-radius:22px;isolation:isolate;max-width:560px;margin:0 auto;box-shadow:inset 0 0 0 .5px var(--separator)}" +
    "@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .sb-stage{--sb-gold:#f2c464;--sb-glow:#ffd77a}}" +
    ":root[data-theme=dark] .sb-stage,.sb-stage.sb-dunkel{--sb-gold:#f2c464;--sb-glow:#ffd77a}" +
    ".sb-stage.sb-dunkel{--label:#fff;--label-2:rgba(235,235,245,.66);--label-3:rgba(235,235,245,.32);--card-solid:#1a1d33;--separator:rgba(255,255,255,.14);--green:#30d158;--red:#ff6961;--orange:#ff9f0a;--blue:#5aa9ff;--teal:#40c8e0}" +
    ".sb-sky{position:absolute;inset:0;z-index:-1}" +
    sky("papier", "color-mix(in srgb,var(--accent) 5%,#fffdf9)", "color-mix(in srgb,var(--accent) 13%,#f8f4ec)", "color-mix(in srgb,var(--accent) 16%,#1d1c21)", "#141418") +
    sky("morgen", "#ffe2c4", "#fdf4ea", "#46302b", "#191820") + sky("tag", "#d5e7fa", "#f3f9ff", "#1f3148", "#14181f") +
    sky("abend", "#f6cfb9", "#f4e8ec", "#4b2930", "#1b1723") + sky("daemmer", "#cdd5ec", "#eef0f8", "#1b2140", "#12131d") +
    sky("stein", "#e6e3dd", "#f3f1ec", "#2b2a2e", "#17171a") + sky("fruehling", "#d9f0d4", "#f7fbf0", "#1f3526", "#141a16") +
    sky("sommer", "#cfe9f7", "#f2f8df", "#1c3a42", "#17201a") + sky("herbst", "#f8dcae", "#fbf1e2", "#48331a", "#1d1815") +
    sky("winter", "#d8e2ee", "#f4f7fa", "#26303d", "#14171c") + sky("glut", "#f9c9b0", "#fbe9dd", "#52231c", "#1c1416") +
    sky("meer", "#c5e6ea", "#eef8f8", "#143840", "#101a1d") +
    ".sb-sky.nacht{background:linear-gradient(180deg,#0b0e20,#232a50)}" +
    ".sb{display:block;width:100%}" +
    ".sb text{font-family:-apple-system,system-ui,sans-serif;fill:var(--label)}" +
    ".sb .sb-s{fill:color-mix(in srgb,var(--label) 80%,transparent)}" +
    ".sb .sb-halo{paint-order:stroke;stroke:color-mix(in srgb,var(--card-solid) 78%,transparent);stroke-width:3.6px;stroke-linejoin:round}" +
    ".sb .sb-schwarz text{fill:#fff}" +
    ".sb .sb-el{transition:opacity .35s ease}" +
    ".sb .sb-tap{cursor:pointer;outline:none}" +
    ".sb .sb-tap .sb-press{transition:transform .28s cubic-bezier(.2,1.5,.4,1);transform-box:fill-box;transform-origin:center}" +
    ".sb .sb-tap:active .sb-press{transform:scale(.965)}" +
    ".sb .sb-tap:focus-visible .sb-shape{stroke-width:3.4}" +
    ".sb .sb-shape{transition:stroke-width .25s}" +
    ".sb .sb-aura{opacity:0;transition:opacity .4s}" +
    ".sb .sb-on .sb-aura{opacity:1}" +
    ".sb .sb-pick .sb-aura{opacity:1}" +
    ".sb .sb-pick .sb-shape{stroke-width:3;stroke:var(--accent)}" +
    ".sb-info{margin-top:10px;padding:11px 14px;border-radius:var(--radius-s);background:var(--fill);font-size:.94em;line-height:1.42;min-height:2.9em}" +
    ".sb-info.leer{color:color-mix(in srgb,var(--label) 72%,transparent)}" +
    "@media (prefers-contrast:more){.sb .sb-s{fill:var(--label)}.sb .sb-el{opacity:1!important}.sb .sb-shape{stroke-width:2.4}}" +
    ".lw-reduce-motion .sb .sb-el,.lw-reduce-motion .sb .sb-shape,.lw-reduce-motion .sb .sb-aura,.lw-reduce-motion .sb .sb-press{transition:none}";

  LW.schaubildStyle = function () {
    if (document.getElementById("lw-sb-style")) return;
    const st = document.createElement("style");
    st.id = "lw-sb-style";
    st.textContent = CSS;
    document.head.append(st);
  };

  let mctx = null, uid = 0;
  function width(str, size, bold) {
    mctx = mctx || document.createElement("canvas").getContext("2d");
    mctx.font = (bold ? "650 " : "400 ") + size + "px " + FONT;
    return mctx.measureText(str).width;
  }
  /** Breaks a text into lines of at most max units; "|" forces a break. */
  function wrap(str, size, bold, max) {
    const out = [];
    String(str).split("|").forEach((part) => {
      let line = "";
      part.trim().split(/\s+/).forEach((w) => {
        const t = line ? line + " " + w : w;
        if (line && max && width(t, size, bold) > max) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  }
  LW.schaubildWrap = wrap;

  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);
  const back = (t) => { const c = 1.25, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
  const r1 = (v) => Math.round(v * 10) / 10;

  /** State of a list [[k, …], …]: entry i holds from its k on, the change glides in during the scene before. */
  function state(listK, k) {
    let i = 0;
    while (i + 1 < listK.length && listK[i + 1][0] <= k) i++;
    const next = listK[i + 1];
    if (next && k > next[0] - 1) return [listK[i], next, smooth(K.clamp(k - next[0] + 1, 0, 1))];
    return [listK[i], listK[i], 0];
  }
  LW.schaubildZustand = state;

  /** Title and small text as one centred block around (x, y). */
  function label(g, x, y, l, s, max, size, halo) {
    const ts = size || 13, ss = 11.5;
    const a = l ? wrap(l, ts, true, max) : [], b = s ? wrap(s, ss, false, max) : [];
    const lh = ts * 1.18, sh = ss * 1.22, gap = a.length && b.length ? 2 : 0;
    let top = y - (a.length * lh + gap + b.length * sh) / 2;
    a.forEach((line) => {
      const t = K.text(g, x, top + lh / 2, line, "sb-l" + (halo ? " sb-halo" : ""), "middle");
      t.setAttribute("font-size", ts); t.setAttribute("font-weight", 650);
      top += lh;
    });
    top += gap;
    b.forEach((line) => {
      const t = K.text(g, x, top + sh / 2, line, "sb-s" + (halo ? " sb-halo" : ""), "middle");
      t.setAttribute("font-size", ss);
      top += sh;
    });
    return top;
  }

  /** The outline of an element for arrows: centre and half sizes. */
  function bounds(e) {
    if (e.t === "figur") return { x: e.x, y: e.y - (e.h || 90) * 0.46, w: (e.h || 90) * 0.42, h: (e.h || 90) * 0.98, r: 0 };
    if (e.t === "sym") return { x: e.x, y: e.y, r: (e.g || 48) * 0.52 };
    if (e.t === "box" || e.t === "rede" || e.t === "menge") return { x: e.x, y: e.y, w: e.w, h: e.h || 40, r: 0 };
    return { x: e.x, y: e.y, r: e.r || 4 };
  }
  function edge(q, tx, ty, gap) {
    const dx = tx - q.x, dy = ty - q.y, len = Math.hypot(dx, dy) || 1;
    if (q.w) {
      const sx = dx ? (q.w / 2 + gap) / Math.abs(dx) : Infinity, sy = dy ? (q.h / 2 + gap) / Math.abs(dy) : Infinity, s = Math.min(sx, sy);
      return [q.x + dx * s, q.y + dy * s];
    }
    return [q.x + (dx / len) * (q.r + gap), q.y + (dy / len) * (q.r + gap)];
  }

  LW.widget("schaubild", {
    mount(host, p, ctx) {
      LW.schaubildStyle();
      const W = p.w || 360, H = p.h || 230, id = "sb" + ++uid;
      const list = p.el || [];
      const last = Math.max(0, ...list.map((e) => Math.max(e.at || 0, ...(e.on || [0]))));
      let k = p.k != null ? p.k : ctx.anim ? 0 : last;
      let picked = null, locked = false;

      const skies = Array.isArray(p.himmel) ? p.himmel : [[0, p.himmel || "papier"]];
      const stage = LW.el("div", { class: "sb-stage" + (skies[0][1] === "nacht" ? " sb-dunkel" : "") });
      const skyEls = skies.map((s) => { const d = LW.el("div", { class: "sb-sky " + s[1] }); stage.append(d); return d; });
      host.append(stage);
      const svg = K.root(stage, W, H, p.alt || "Schaubild");
      svg.setAttribute("class", "sb");
      const defs = K.svg("defs", null, svg);
      const made = {};
      /** Gradients of a colour, made once per picture: f fill from above, k ball, l glow. */
      function paintOf(c, kind) {
        const key = c + kind;
        if (made[key]) return made[key];
        const col = COL[c] || COL.n, weak = !c || c === "n";
        if (c === "s" && kind !== "l") {
          const n = K.svg("linearGradient", { id: id + key, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
          K.svg("stop", { offset: 0, style: "stop-color:#1b1f36" }, n); K.svg("stop", { offset: 1, style: "stop-color:#090a12" }, n);
          return (made[key] = "url(#" + id + key + ")");
        }
        const stop = (g, o, v, a) => K.svg("stop", { offset: o, style: "stop-color:" + v + (a != null ? ";stop-opacity:" + a : "") }, g);
        const m = (pc) => "color-mix(in srgb," + col + " " + pc + "%,var(--card-solid))";
        let g;
        if (kind === "f") { g = K.svg("linearGradient", { id: id + key, x1: 0, y1: 0, x2: 0, y2: 1 }, defs); stop(g, 0, m(weak ? 5 : 11)); stop(g, 1, m(weak ? 16 : 28)); }
        else if (kind === "k") { g = K.svg("radialGradient", { id: id + key, cx: 0.38, cy: 0.3, r: 0.8 }, defs); stop(g, 0, m(weak ? 3 : 6)); stop(g, 1, m(weak ? 20 : 34)); }
        else if (kind === "r") { g = K.svg("linearGradient", { id: id + key, x1: 0, y1: 0, x2: 1, y2: 1 }, defs); stop(g, 0, m(weak ? 24 : 46)); stop(g, 1, m(weak ? 46 : 74)); }
        else { const gl = c === "y" ? "var(--sb-glow)" : col; g = K.svg("radialGradient", { id: id + key }, defs); stop(g, 0, gl, 0.7); stop(g, 0.45, gl, 0.24); stop(g, 1, gl, 0); }
        return (made[key] = "url(#" + id + key + ")");
      }

      // ------------------------------------------------------------- backdrop
      const far = K.svg("g", { "aria-hidden": "true" }, svg);
      const twinkle = [];
      const rnd = LW.rng ? LW.rng(LW.hash ? LW.hash(p.alt || "x") : 7) : Math.random;
      [].concat(p.kulisse || []).forEach((name) => {
        const g = K.svg("g", null, far);
        if (name === "sterne") for (let i = 0; i < 46; i++) {
          const c = K.svg("circle", { cx: r1(rnd() * W * 1.1 - W * 0.05), cy: r1(rnd() * H * 0.78), r: r1(0.5 + rnd() * 1.2), fill: "#fff", opacity: 0.6 }, g);
          if (i % 3 === 0) twinkle.push([c, rnd() * 6]);
        }
        if (name === "berge") [[0.62, 9, 5], [0.74, 13, 8], [0.86, 20, 13]].forEach(([b, amp, pc], j) => {
          let d = "M-20," + H;
          for (let x = -20; x <= W + 20; x += 12) d += " L" + x + "," + r1(H * b - Math.sin(x / (38 + j * 17) + j * 2.1) * amp - Math.sin(x / 17 + j) * amp * 0.28);
          K.svg("path", { d: d + " L" + (W + 20) + "," + H + " Z", fill: "color-mix(in srgb,var(--label) " + pc + "%,transparent)" }, g);
        });
        if (name === "saeulen") for (let i = 0; i < 6; i++) {
          const x = (W / 6) * (i + 0.5), y = (p.boden || H - 20);
          K.svg("path", { d: "M" + (x - 9) + "," + y + " V22 H" + (x + 9) + " V" + y + " Z M" + (x - 14) + ",22 H" + (x + 14) + " V14 H" + (x - 14) + " Z", fill: "color-mix(in srgb,var(--label) 5%,transparent)" }, g);
          K.svg("path", { d: "M" + (x - 3) + "," + y + " V24 M" + (x + 3) + "," + y + " V24", stroke: "color-mix(in srgb,var(--label) 6%,transparent)", fill: "none" }, g);
        }
        if (name === "stadt") { let x = -10; const y = p.boden || H - 16; while (x < W + 10) { const w = 14 + rnd() * 20, h = 24 + rnd() * 76; K.svg("rect", { x: r1(x), y: r1(y - h), width: r1(w), height: r1(h), fill: "color-mix(in srgb,var(--label) " + (5 + Math.round(rnd() * 4)) + "%,transparent)" }, g); x += w + 2; } }
        if (name === "wolken") [[70, 34, 1], [230, 24, 1.3], [320, 58, 0.8]].forEach(([x, y, s]) => K.svg("path", { d: "M-26,9 C-42,9 -42,-7 -27,-8 C-26,-22 -4,-25 4,-13 C16,-20 32,-11 28,1 C40,3 38,9 26,9 Z", transform: "translate(" + x + "," + y + ") scale(" + s + ")", fill: "color-mix(in srgb,var(--card-solid) 60%,transparent)" }, g));
        if (name === "strahlen") for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, b = a + 0.12; K.svg("path", { d: "M" + W / 2 + "," + H / 2 + " L" + r1(W / 2 + Math.cos(a) * W) + "," + r1(H / 2 + Math.sin(a) * W) + " L" + r1(W / 2 + Math.cos(b) * W) + "," + r1(H / 2 + Math.sin(b) * W) + " Z", fill: "color-mix(in srgb,var(--accent) 5%,transparent)" }, g); }
      });
      const world = K.svg("g", null, svg);
      if (p.boden) {
        const g = K.svg("linearGradient", { id: id + "bo", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        K.svg("stop", { offset: 0, style: "stop-color:var(--label);stop-opacity:.1" }, g); K.svg("stop", { offset: 1, style: "stop-color:var(--label);stop-opacity:.015" }, g);
        K.svg("rect", { x: -W, y: p.boden, width: W * 3, height: H, fill: "url(#" + id + "bo)" }, world);
        K.svg("line", { x1: -W, x2: W * 2, y1: p.boden, y2: p.boden, stroke: "var(--label)", "stroke-opacity": 0.22, "stroke-width": 1 }, world);
      }

      // ------------------------------------------------------------- elements
      const byId = {};
      list.forEach((e) => { if (e.id) byId[e.id] = e; });
      const taps = list.some((e) => e.i) || !!p.tippen;
      // elements that arrive in the same scene come one after the other
      const nth = {};
      const order = list.map((e) => { const a = e.at || 0; nth[a] = (nth[a] || 0) + 1; return nth[a] - 1; });

      function symbol(parent, name, x, y, size, c, live) {
        const g = K.svg("g", { transform: "translate(" + x + "," + y + ") scale(" + size / 48 + ")" }, parent), col = COL[c] || COL.n;
        (F.sym[name] || F.sym.frage).forEach(([d, tone, sw, extra]) => {
          const fill = c === "s" ? (tone === 0 ? "none" : "#0a0b14") : tone === 0 ? "none" : tone === 5 ? "var(--card-solid)" : tone === 4 ? "color-mix(in srgb," + col + " 88%,var(--label))" : tone === 3 ? paintOf(c, "r") : tone === 2 ? "color-mix(in srgb," + col + " 27%,var(--card-solid))" : "color-mix(in srgb," + col + " 12%,var(--card-solid))";
          const q = K.svg("path", { d, fill, stroke: sw === 0 ? "none" : c === "s" ? "#363c60" : "color-mix(in srgb," + col + " 74%,var(--label))", "stroke-width": sw || 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
          if (extra && live) live.push({ q, extra, c: name === "muehle" ? [0, -6] : name === "dom" ? [0, -1.4] : name === "uhr" ? [0, 0] : [0, 0] });
        });
        return g;
      }

      const nodes = list.map((e, idx) => {
        const g = K.svg("g", { class: "sb-el" + (e.c === "s" ? " sb-schwarz" : "") }, world);
        const move = K.svg("g", null, g), inn = K.svg("g", { class: "sb-press" }, move);
        const col = COL[e.c] || COL.n, n = { e, g, move, inn, live: [], delay: Math.min(0.42, order[idx] * 0.065), cx: e.x || 0, cy: e.y || 0 };
        const strokeCol = "color-mix(in srgb," + col + " 82%,var(--label))";
        if (e.t === "box") {
          const x = e.x - e.w / 2, y = e.y - e.h / 2, rx = e.r != null ? e.r : Math.min(13, e.h / 2.6);
          if (!e.leer) {
            K.svg("rect", { x: x + 1, y: y + 4, width: Math.max(0, e.w - 2), height: e.h, rx, fill: "#000", opacity: 0.07 }, inn);
            K.svg("rect", { x, y: y + 1.5, width: e.w, height: e.h, rx, fill: "#000", opacity: 0.08 }, inn);
          }
          K.svg("rect", { class: "sb-aura", x: x - 5, y: y - 5, width: e.w + 10, height: e.h + 10, rx: rx + 5, fill: "none", stroke: col, "stroke-width": 6, "stroke-opacity": 0.2 }, inn);
          K.svg("rect", { class: "sb-shape", x, y, width: e.w, height: e.h, rx, fill: e.leer ? "none" : paintOf(e.c, "f"), stroke: strokeCol, "stroke-width": 1.4, "stroke-dasharray": e.dash ? "5 4" : null }, inn);
          if (!e.leer) K.svg("path", { d: "M" + (x + rx) + "," + (y + 1.6) + " H" + (x + e.w - rx), stroke: "#fff", "stroke-opacity": 0.35, "stroke-width": 1, fill: "none" }, inn);
          const ic = e.sym ? Math.min(30, e.h - 12) : 0;
          if (ic) symbol(inn, e.sym, x + 10 + ic / 2, e.y, ic, e.c, n.live);
          label(inn, e.x + (ic ? (ic + 6) / 2 : 0), e.y, e.l, e.s, e.w - 12 - (ic ? ic + 6 : 0), e.size);
        } else if (e.t === "kreis") {
          if (!e.leer) K.svg("circle", { cx: e.x, cy: e.y + 3, r: e.r, fill: "#000", opacity: 0.09 }, inn);
          K.svg("circle", { class: "sb-aura", cx: e.x, cy: e.y, r: e.r + 5, fill: "none", stroke: col, "stroke-width": 6, "stroke-opacity": 0.2 }, inn);
          K.svg("circle", { class: "sb-shape", cx: e.x, cy: e.y, r: e.r, fill: e.leer ? "none" : paintOf(e.c, "k"), stroke: strokeCol, "stroke-width": 1.4, "stroke-dasharray": e.dash ? "5 4" : null }, inn);
          if (e.l || e.s) label(inn, e.x, e.y, e.l, e.s, e.r * 1.72, e.size);
        } else if (e.t === "text") {
          const size = e.size || 12.5, lines = wrap(e.l, size, e.b, e.w || 0), lh = size * 1.24;
          lines.forEach((ln, i) => {
            const t = K.text(inn, e.x, e.y + (i - (lines.length - 1) / 2) * lh, ln, e.b ? "sb-halo" : "sb-s sb-halo", e.anchor || "middle");
            t.setAttribute("font-size", size);
            if (e.b) t.setAttribute("font-weight", 650);
            if (e.c) t.style.fill = "color-mix(in srgb, " + col + " 55%, var(--label))";
          });
        } else if (e.t === "rede") {
          const x0 = e.x - e.w / 2, x1 = e.x + e.w / 2, h = e.h || 34, y0 = e.y - h / 2, y1 = e.y + h / 2, r = Math.min(13, h / 2), [zx, zy] = e.zu || [e.x, y1 + 12];
          let tail = "";
          if (zy > y1) { const b = K.clamp(zx, x0 + 18, x1 - 18); tail = "M" + (b - 7) + "," + (y1 - 1) + " Q" + (b - 1) + "," + (y1 + 5) + " " + zx + "," + zy + " Q" + (b + 6) + "," + (y1 + 7) + " " + (b + 8) + "," + (y1 - 1); }
          else if (zy < y0) { const b = K.clamp(zx, x0 + 18, x1 - 18); tail = "M" + (b - 7) + "," + (y0 + 1) + " Q" + (b - 1) + "," + (y0 - 5) + " " + zx + "," + zy + " Q" + (b + 6) + "," + (y0 - 7) + " " + (b + 8) + "," + (y0 + 1); }
          else { const s = zx > e.x ? 1 : -1, ex = s > 0 ? x1 - 1 : x0 + 1; tail = "M" + ex + "," + (e.y - 6) + " Q" + (ex + s * 6) + "," + e.y + " " + zx + "," + zy + " Q" + (ex + s * 7) + "," + (e.y + 7) + " " + ex + "," + (e.y + 8); }
          K.svg("rect", { x: x0, y: y0 + 2, width: e.w, height: h, rx: r, fill: "#000", opacity: 0.08 }, inn);
          K.svg("path", { d: tail, fill: "var(--card-solid)", stroke: strokeCol, "stroke-width": 1.2, "stroke-linejoin": "round" }, inn);
          K.svg("rect", { class: "sb-shape", x: x0, y: y0, width: e.w, height: h, rx: r, fill: "var(--card-solid)", stroke: strokeCol, "stroke-width": 1.2 }, inn);
          K.svg("path", { d: tail + " Z", fill: "var(--card-solid)", stroke: "none" }, inn);
          label(inn, e.x, e.y, null, e.l, e.w - 14);
        } else if (e.t === "sym") {
          const G = e.g || 48;
          K.svg("circle", { class: "sb-aura", cx: e.x, cy: e.y, r: G * 0.68, fill: paintOf(e.c || "n", "l"), stroke: "none" }, inn);
          if (e.schatten !== false && G >= 40 && e.boden !== false) K.svg("ellipse", { cx: e.x, cy: e.y + G * 0.48, rx: G * 0.36, ry: G * 0.05, fill: "#000", opacity: 0.1 }, inn);
          const sg = symbol(inn, e.n, e.x, e.y, G, e.c, n.live);
          sg.classList.add("sb-sym");
          if (e.l || e.s) label(inn, e.x, e.y + G * 0.52 + (e.l && e.s ? 19 : 12), e.l, e.s, e.lw || 0, e.size || 12.5, true);
        } else if (e.t === "figur") {
          const h = e.h || 90, z = h / 100, dir = e.dreh === -1 ? -1 : 1;
          n.cy = e.y - h * 0.45;
          K.svg("circle", { class: "sb-aura", cx: e.x, cy: e.y - h * 0.5, r: h * 0.58, fill: paintOf(e.c || "n", "l"), stroke: "none" }, inn);
          K.svg("ellipse", { cx: e.x, cy: e.y + 1, rx: h * 0.23, ry: h * 0.035, fill: "#000", opacity: 0.16 }, inn);
          const f = K.svg("g", { transform: "translate(" + e.x + "," + e.y + ") scale(" + z * dir + "," + z + ")" }, inn);
          const st = "color-mix(in srgb," + col + " 72%,var(--label))", mk = (a) => K.svg("path", Object.assign({ fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, a), f);
          const arm = "color-mix(in srgb," + col + " " + (e.c && e.c !== "n" ? 66 : 42) + "%,var(--card-solid))";
          n.fig = {
            armL: mk({ stroke: arm, "stroke-width": 7 }),
            robe: mk({ class: "sb-shape", fill: paintOf(e.c || "n", "r"), stroke: st, "stroke-width": 1.7 }),
            falten: mk({ stroke: st, "stroke-width": 1.2, "stroke-opacity": 0.5 }),
            armR: mk({ stroke: arm, "stroke-width": 7.4 }),
            kopf: K.svg("circle", { r: 9.6, fill: "color-mix(in srgb," + col + " 16%,var(--card-solid))", stroke: st, "stroke-width": 1.7 }, f),
          };
          if (e.hut) { n.fig.hut = K.svg("g", null, f); symbolHat(n.fig.hut, e.hut, col, st); }
          if (e.haelt) { n.fig.haelt = K.svg("g", null, f); symbol(n.fig.haelt, e.haelt, 0, 0, e.haeltG || 26, e.haeltC || "y", n.live); }
          n.posen = Array.isArray(e.pose) ? e.pose : [[0, e.pose || "steht"]];
          if (e.l || e.s) label(inn, e.x, e.y + (e.l && e.s ? 21 : 13), e.l, e.s, e.lw || 0, e.size || 12.5, true);
        } else if (e.t === "menge") {
          const num = e.n || 24, rows = Math.max(1, Math.round(Math.sqrt((num * e.h) / e.w) * 1.4)), per = Math.ceil(num / rows);
          for (let r = 0, c = 0; r < rows; r++) for (let q = 0; q < per && c < num; q++, c++) {
            const s = 0.13 + 0.05 * (r / Math.max(1, rows - 1)), x = e.x - e.w / 2 + ((q + 0.5 + (r % 2 ? 0.4 : 0)) / (per + 0.4)) * e.w, y = e.y - e.h / 2 + ((r + 1) / rows) * e.h, o = F.mixPose("steht", "steht", 0), q2 = F.figurPfade(o);
            const m = K.svg("g", { transform: "translate(" + r1(x) + "," + r1(y) + ") scale(" + s.toFixed(3) + ")" }, inn);
            K.svg("path", { d: q2.robe, fill: paintOf(e.c || "n", "r"), stroke: strokeCol, "stroke-width": 4 }, m);
            K.svg("circle", { cx: 0, cy: -88, r: 11, fill: "color-mix(in srgb," + col + " 40%,var(--card-solid))", stroke: strokeCol, "stroke-width": 4 }, m);
          }
          if (e.l) label(inn, e.x, e.y + e.h / 2 + 12, e.l, null, 0, 12.5, true);
        } else if (e.t === "pfeil") {
          const A = Array.isArray(e.a) ? null : byId[e.a] && bounds(byId[e.a]), B = Array.isArray(e.b) ? null : byId[e.b] && bounds(byId[e.b]);
          const ca = A ? [A.x, A.y] : e.a, cb = B ? [B.x, B.y] : e.b;
          if (Array.isArray(ca) && Array.isArray(cb)) {
            const dx = cb[0] - ca[0], dy = cb[1] - ca[1], len = Math.hypot(dx, dy) || 1, bend = e.bug || 0;
            const q0 = [(ca[0] + cb[0]) / 2 - (dy / len) * bend * 2, (ca[1] + cb[1]) / 2 + (dx / len) * bend * 2];
            const s = A ? edge(A, q0[0], q0[1], 4) : ca, t = B ? edge(B, q0[0], q0[1], 5) : cb;
            const q = bend ? q0 : [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2];
            const gr = K.svg("linearGradient", { id: id + "p" + idx, gradientUnits: "userSpaceOnUse", x1: s[0], y1: s[1], x2: t[0], y2: t[1] + 0.01 }, defs);
            K.svg("stop", { offset: 0, style: "stop-color:" + strokeCol + ";stop-opacity:" + (e.beide ? 1 : 0.3) }, gr); K.svg("stop", { offset: 0.6, style: "stop-color:" + strokeCol }, gr);
            n.arrow = { s, q, t, line: K.svg("path", { class: "sb-shape", fill: "none", stroke: "url(#" + id + "p" + idx + ")", "stroke-width": e.breit || 2.3, "stroke-linecap": "round", "stroke-dasharray": e.dash ? "5 5.5" : null }, inn), heads: [] };
            const hd = () => K.svg("path", { d: "M1,0 L-9.5,-5 Q-6.8,0 -9.5,5 Z", fill: strokeCol, stroke: strokeCol, "stroke-width": 1, "stroke-linejoin": "round" }, inn);
            n.arrow.heads.push(hd()); if (e.beide) n.arrow.heads.push(hd());
            if (e.fluss !== false) n.pulse = [0, 1, 2].map((j) => { const u = K.svg("g", { opacity: 0 }, inn); K.svg("circle", { r: 6.5, fill: paintOf(e.c || "n", "l") }, u); K.svg("circle", { r: 2.3, fill: "color-mix(in srgb," + col + " 60%,#fff)" }, u); return { u, j }; });
            if (e.l) {
              const x = (s[0] + t[0]) / 2 - (dy / len) * bend + (e.lx || 0), y = (s[1] + t[1]) / 2 + (dx / len) * bend + (e.ly || 0), lines = wrap(e.l, 11.5, false, e.lw || 0);
              n.lab = K.svg("g", null, inn);
              lines.forEach((ln, i) => { K.text(n.lab, x, y + (i - (lines.length - 1) / 2) * 13.8, ln, "sb-s sb-halo", e.anchor || "middle").setAttribute("font-size", 11.5); });
            }
          }
        } else if (e.t === "weg") {
          const line = K.svg("path", { class: "sb-shape", d: e.d, fill: e.fuell ? "color-mix(in srgb, " + col + " " + (e.fuell === true ? 18 : e.fuell) + "%, transparent)" : "none", stroke: e.breit === 0 ? "none" : strokeCol, "stroke-width": e.breit || 2, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": e.dash ? "5 5" : null }, inn);
          if (e.zug && !e.dash) { line.setAttribute("pathLength", 1); line.setAttribute("stroke-dasharray", "1 1"); n.draw = line; }
          n.still = true;
        } else if (e.t === "faden") {
          const mk = (sw, o, c) => K.svg("path", { d: e.d, pathLength: 1, "stroke-dasharray": "0 1", fill: "none", stroke: c || "var(--sb-gold)", "stroke-width": sw, "stroke-opacity": o, "stroke-linecap": "round", "stroke-linejoin": "round" }, inn);
          n.thread = { all: [mk(10, 0.13), mk(5, 0.28), mk(2.2, 1)], ref: null, head: K.svg("g", null, inn) };
          n.thread.ref = n.thread.all[2];
          K.svg("circle", { r: 15, fill: paintOf("y", "l") }, n.thread.head); K.svg("circle", { r: 3.6, fill: "color-mix(in srgb,var(--sb-gold) 40%,#fff)", stroke: "var(--sb-gold)", "stroke-width": 1.2 }, n.thread.head);
          n.thread.hp = e.hp || [[(e.at || 0) - 1, 0], [e.at || 0, 1]];
          n.still = true;
        } else if (e.t === "licht") {
          n.glow = K.svg("circle", { cx: e.x, cy: e.y, r: e.r, fill: paintOf(e.c || "y", "l") }, inn);
        } else if (e.t === "kegel") {
          const gr = K.svg("linearGradient", { id: id + "c" + idx, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
          K.svg("stop", { offset: 0, style: "stop-color:" + (e.c && e.c !== "y" ? COL[e.c] : "var(--sb-glow)") + ";stop-opacity:.5" }, gr); K.svg("stop", { offset: 1, style: "stop-color:" + (e.c && e.c !== "y" ? COL[e.c] : "var(--sb-glow)") + ";stop-opacity:.05" }, gr);
          const y0 = e.y0 || -6;
          n.glow = K.svg("path", { d: "M" + (e.x - 7) + "," + y0 + " L" + (e.x + 7) + "," + y0 + " L" + (e.x + e.b / 2) + "," + e.y + " L" + (e.x - e.b / 2) + "," + e.y + " Z", fill: "url(#" + id + "c" + idx + ")" }, inn);
          K.svg("ellipse", { cx: e.x, cy: e.y, rx: e.b / 2, ry: Math.min(9, e.b / 9), fill: COL[e.c] || COL.y, opacity: 0.14 }, inn);
          n.still = true;
        } else if (e.t === "punkt") {
          K.svg("circle", { class: "sb-shape", cx: e.x, cy: e.y, r: e.r || 4, fill: col, stroke: "var(--card-solid)", "stroke-width": 1.4 }, inn);
        }
        const tappable = !!e.i || (Array.isArray(p.tippen) && p.tippen.indexOf(e.id) >= 0);
        if (tappable) {
          const b = bounds(e), hw = Math.max(22, (b.w ? b.w / 2 : b.r)), hh = Math.max(22, (b.h ? b.h / 2 : b.r));
          K.svg("rect", { x: b.x - hw, y: b.y - hh, width: hw * 2, height: hh * 2, fill: "transparent" }, inn);
          g.classList.add("sb-tap");
          g.setAttribute("role", "button");
          g.setAttribute("tabindex", "0");
          g.setAttribute("aria-label", String(e.l || e.name || e.id || "").replace(/\|/g, " "));
          const choose = () => { if (!locked && shown(e) > 0.5) { picked = picked === e ? null : e; wake(); paint(); ctx.changed(); } };
          g.addEventListener("click", choose);
          g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); choose(); } });
        }
        return n;
      });

      function symbolHat(g, name, col, st) {
        const mk = (d, fill) => K.svg("path", { d, fill, stroke: st, "stroke-width": 1.4, "stroke-linejoin": "round" }, g);
        if (name === "krone") mk("M-9.4,-6 L-11,-17 L-5,-11 L0,-19 L5,-11 L11,-17 L9.4,-6 Z", "var(--sb-gold)");
        if (name === "kapuze") mk("M-12,8 C-15,-12 -4,-17 3,-15 C10,-12 11,-4 9,-2 C5,-8 -4,-8 -6,0 C-7,4 -8,7 -12,8 Z", "color-mix(in srgb," + col + " 60%,var(--card-solid))");
        if (name === "lorbeer") mk("M-10,-2 C-11,-10 -5,-13 0,-11.5 C5,-13 11,-10 10,-2 C8,-7 4,-8.6 0,-8.4 C-4,-8.6 -8,-7 -10,-2 Z", "var(--green)");
        if (name === "helm") mk("M-11,2 C-13,-12 -4,-15 2,-14 C10,-13 12,-5 11,2 L6,2 L5,-3 L-4,-3 L-5,3 Z M0,-14 C-7,-20 -15,-15 -16,-6", "color-mix(in srgb," + col + " 45%,var(--card-solid))");
        if (name === "zylinder") mk("M-13,-6 H13 V-9 H8 V-23 H-8 V-9 H-13 Z", "color-mix(in srgb,var(--label) 78%,var(--card-solid))");
        if (name === "zopf") mk("M-9,-3 C-13,8 -13,18 -9,24 C-6,20 -6,8 -4,2 C-6,-4 2,-8 9,-3 C9,-12 -8,-14 -9,-3 Z", "color-mix(in srgb," + col + " 50%,var(--label))");
        if (name === "schein") K.svg("circle", { r: 15, fill: "none", stroke: "var(--sb-gold)", "stroke-width": 2 }, g);
      }

      const info = taps && list.some((e) => e.i) ? LW.el("div", { class: "sb-info lw-md", "aria-live": "polite" }) : null;
      if (info) host.append(info);

      // ------------------------------------------------------------- one frame
      const calm = () => !!(LW.reduceMotion && LW.reduceMotion());
      let intro = calm() ? 1 : 0, amp = 0, clock = 0;

      /** 0 to 1: how far an element is in; the second number is how far it has left. */
      function phase(e, delay) {
        const at = e.at || 0;
        const raw = at <= 0 ? intro : K.clamp(k - at + 1, 0, 1);
        const span = 1 - Math.min(0.42, 0.42);
        const f = K.clamp((raw - (delay || 0)) / span, 0, 1);
        const out = e.bis != null ? K.clamp((k - e.bis) * 1.7, 0, 1) : 0;
        return [raw >= 1 ? 1 : f, out];
      }
      function shown(e) { const at = e.at || 0; return (at <= 0 ? 1 : K.clamp(k - at + 1, 0, 1)) * (e.bis != null ? K.clamp(e.bis + 1 - k, 0, 1) : 1); }
      const quad = (a, f) => { const u = 1 - f; return [u * u * a.s[0] + 2 * u * f * a.q[0] + f * f * a.t[0], u * u * a.s[1] + 2 * u * f * a.q[1] + f * f * a.t[1]]; };

      function paint() {
        const scene = Math.round(k), t = clock, A = amp;
        if (skies.length > 1) { const o = skies.map((q, i) => (i === 0 ? 1 : smooth(K.clamp(k - q[0] + 1, 0, 1)))); skyEls.forEach((d, i) => { d.style.opacity = o[i + 1] >= 1 ? 0 : o[i]; }); let top = 0; o.forEach((v, i) => { if (v > 0.5) top = i; }); stage.classList.toggle("sb-dunkel", skies[top][1] === "nacht"); }
        const cam = p.kamera ? state(p.kamera, k) : null;
        if (cam) {
          const [a, b, f] = cam, x = mix(a[1], b[1], f), y = mix(a[2], b[2], f), z = mix(a[3] || 1, b[3] || 1, f);
          world.setAttribute("transform", "translate(" + W / 2 + "," + H / 2 + ") scale(" + z.toFixed(4) + ") translate(" + (-x).toFixed(2) + "," + (-y).toFixed(2) + ")");
          const z2 = 1 + (z - 1) * 0.3;
          far.setAttribute("transform", "translate(" + W / 2 + "," + H / 2 + ") scale(" + z2.toFixed(4) + ") translate(" + (-W / 2 - (x - W / 2) * 0.3).toFixed(2) + "," + (-H / 2 - (y - H / 2) * 0.3).toFixed(2) + ")");
        }
        twinkle.forEach(([c, o]) => c.setAttribute("opacity", (0.6 + 0.4 * A * Math.sin(t / 700 + o)).toFixed(2)));
        const focus = list.some((e) => e.on && e.on.indexOf(scene) >= 0);
        const near = picked && picked.id ? picked.id : null;
        nodes.forEach((n) => {
          const e = n.e, [fi, fo] = phase(e, n.delay), g = n.g;
          const vis = K.clamp(fi * 1.7, 0, 1) * (1 - fo), on = e.on ? e.on.indexOf(scene) >= 0 : scene > 0 && e.at === scene;
          const joins = near && e.t === "pfeil" && (e.a === near || e.b === near);
          let dim = 1;
          if (near) dim = picked === e || joins || e.t === "text" || e.t === "licht" || e.t === "weg" ? 1 : e.t === "pfeil" ? 0.35 : 0.66;
          else if (focus && !on && e.t !== "licht" && e.t !== "kegel" && e.t !== "faden") dim = 0.55;
          const o = vis * dim;
          g.style.opacity = o.toFixed(3);
          g.style.visibility = vis < 0.01 ? "hidden" : "visible";
          g.classList.toggle("sb-on", on && !!e.on);
          g.classList.toggle("sb-pick", picked === e);
          if (g.hasAttribute("role")) g.setAttribute("aria-pressed", picked === e ? "true" : "false");
          if (vis < 0.01) return;
          // place, entrance, breath
          let dx = 0, dy = 0, sc = 1, rot = 0;
          if (e.keys) { const [a, b, f] = state(e.keys, k); dx = mix(a[1] || 0, b[1] || 0, f); dy = mix(a[2] || 0, b[2] || 0, f); sc = mix(a[3] == null ? 1 : a[3], b[3] == null ? 1 : b[3], f); rot = mix(a[4] || 0, b[4] || 0, f); }
          if (!n.still && !n.arrow) {
            const q = back(fi);
            if (e.ein === "fall") dy -= (1 - q) * 90; else if (e.ein === "links") dx -= (1 - q) * 90; else if (e.ein === "rechts") dx += (1 - q) * 90;
            else if (e.t === "text") dy += (1 - fi) * 7; else if (e.ein !== "blende") { sc *= 0.8 + 0.2 * q; dy += (1 - q) * 9; }
            if (fo) { sc *= 1 - 0.1 * fo; dy -= 6 * fo; }
            const w = t / 1000 + n.delay * 9;
            if (e.leben === "schweben") dy += Math.sin(w * 1.7) * 2.6 * A;
            if (e.leben === "atmen" || (on && e.on && (e.t === "kreis" || e.t === "sym"))) sc *= 1 + Math.sin(w * 2.1) * 0.014 * A;
            if (e.leben === "puls") sc *= 1 + Math.max(0, Math.sin(w * 3.4)) * 0.06 * A;
          }
          if (dx || dy || sc !== 1 || rot || n.moved) {
            n.moved = true;
            n.move.setAttribute("transform", "translate(" + (dx + n.cx).toFixed(2) + "," + (dy + n.cy).toFixed(2) + ")" + (rot ? " rotate(" + rot.toFixed(2) + ")" : "") + " scale(" + sc.toFixed(4) + ") translate(" + -n.cx + "," + -n.cy + ")");
          }
          if (n.fig) {
            const [a, b, f] = state(n.posen, k), pose = F.mixPose(a[1], b[1], f), w = t / 1000 + n.delay * 11;
            const works = b[1] === "arbeitet" || b[1] === "kaempft";
            const q = F.figurPfade(pose, Math.sin(w * 1.3) * 0.9 * A, works ? Math.sin(w * (b[1] === "kaempft" ? 5 : 3.2)) * 6 * A : Math.sin(w * 1.3 + 1) * 1.1 * A);
            n.fig.robe.setAttribute("d", q.robe); n.fig.falten.setAttribute("d", q.falten); n.fig.armL.setAttribute("d", q.armL); n.fig.armR.setAttribute("d", q.armR);
            n.fig.kopf.setAttribute("cx", q.kopf[0]); n.fig.kopf.setAttribute("cy", q.kopf[1]);
            if (n.fig.hut) n.fig.hut.setAttribute("transform", "translate(" + q.kopf + ")");
            if (n.fig.haelt) n.fig.haelt.setAttribute("transform", "translate(" + q.hand + ")");
          }
          n.live.forEach(({ q, extra, c }) => {
            if (extra === "dreh") q.setAttribute("transform", "rotate(" + ((t / 60) % 360).toFixed(1) + " " + c + ")");
            else if (extra === "weh") q.setAttribute("transform", "rotate(" + (Math.sin(t / 900 + n.delay * 9) * 2.4 * A).toFixed(2) + " 0 20)");
            else if (extra === "blick") q.setAttribute("opacity", (1 - 0.28 * A * (0.5 + 0.5 * Math.sin(t / 130 + Math.sin(t / 370) * 3))).toFixed(2));
          });
          if (n.arrow) {
            const a = n.arrow, f = Math.max(0.02, smooth(fi)), qx = mix(a.s[0], a.q[0], f), qy = mix(a.s[1], a.q[1], f), end = quad(a, f);
            const ang = Math.atan2(end[1] - qy, end[0] - qx), e1 = [end[0] - Math.cos(ang) * 6, end[1] - Math.sin(ang) * 6];
            const ba = Math.atan2(a.s[1] - qy, a.s[0] - qx), s1 = e.beide ? [a.s[0] - Math.cos(ba) * 6, a.s[1] - Math.sin(ba) * 6] : a.s;
            a.line.setAttribute("d", "M" + s1.map(r1) + " Q" + r1(qx) + "," + r1(qy) + " " + e1.map(r1));
            a.heads[0].setAttribute("transform", "translate(" + end.map(r1) + ") rotate(" + (ang * 57.2958).toFixed(1) + ")");
            if (a.heads[1]) a.heads[1].setAttribute("transform", "translate(" + a.s.map(r1) + ") rotate(" + (ba * 57.2958).toFixed(1) + ")");
            if (n.lab) n.lab.setAttribute("opacity", K.clamp(fi * 2 - 0.9, 0, 1).toFixed(2));
            if (n.pulse) {
              const run = fi >= 1 && A > 0.02 && (joins || on || (!focus && !near)) ? A : 0;
              n.pulse.forEach(({ u, j }) => {
                if (!run) { u.setAttribute("opacity", 0); return; }
                let v = (t / 1900 + j / 3) % 1, op = Math.sin(v * Math.PI);
                if (e.prall) { op = 1 - v; v = v < 0.62 ? v / 0.62 * 0.93 : 0.93 - (v - 0.62) * 0.9; } else if (e.beide && j % 2) v = 1 - v;
                u.setAttribute("transform", "translate(" + quad(a, v).map(r1) + ")");
                u.setAttribute("opacity", (op * run).toFixed(2));
              });
            }
          }
          if (n.draw) n.draw.setAttribute("stroke-dashoffset", (1 - smooth(fi)).toFixed(4));
          if (n.thread) {
            const [a, b, f] = state(n.thread.hp, k), v = K.clamp(mix(a[1], b[1], f) * ((e.at || 0) <= 0 ? smooth(intro) : 1), 0, 1);
            n.thread.all.forEach((q) => q.setAttribute("stroke-dasharray", v.toFixed(4) + " 2"));
            if (!n.thread.len) n.thread.len = n.thread.ref.getTotalLength ? n.thread.ref.getTotalLength() : 0;
            if (n.thread.len) { const q = n.thread.ref.getPointAtLength(v * n.thread.len); n.thread.head.setAttribute("transform", "translate(" + r1(q.x) + "," + r1(q.y) + ") scale(" + (1 + Math.sin(t / 420) * 0.1 * A).toFixed(3) + ")"); }
          }
          if (n.glow) n.glow.setAttribute("opacity", (0.86 + 0.14 * A * Math.sin(t / 800 + n.delay * 9)).toFixed(3));
        });
        if (info) {
          info.classList.toggle("leer", !picked);
          const txt = picked && picked.i ? picked.i : p.prompt || "Tippe ein Feld an, dann steht hier die Erklärung.";
          if (info.dataset.t !== txt) { info.dataset.t = txt; info.innerHTML = LW.md(txt); }
        }
      }

      // ------------------------------------------------------------- the clock: runs after a change, then rests
      let raf = 0, visible = false, until = 0, t0 = 0, introAt = 0;
      function tick(now) {
        raf = 0;
        if (!svg.isConnected || !visible || calm()) { amp = 0; t0 = 0; paint(); return; }
        if (t0) clock += Math.min(50, now - t0);
        t0 = now;
        if (intro < 1) { if (!introAt) introAt = now; intro = K.clamp((now - introAt) / 1150, 0, 1); }
        const left = until - now, goal = left > REST ? 1 : Math.max(0, left / REST);
        amp += (goal - amp) * 0.06;
        paint();
        if (left > 0 || intro < 1) raf = requestAnimationFrame(tick); else { amp = 0; t0 = 0; paint(); }
      }
      function wake() { until = performance.now() + LIFE; if (!raf && visible && !calm()) raf = requestAnimationFrame(tick); }
      if (window.IntersectionObserver) {
        const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }, { threshold: 0.2 });
        io.observe(stage);
      } else visible = true;
      // without a visible page (or if the observer stays silent) the finished picture stands there
      setTimeout(() => { if (intro === 0 && !visible) { intro = 1; paint(); } }, 1400);
      paint();

      const want = (goal) => (Array.isArray(goal.tippen) ? goal.tippen : [goal.tippen]);
      return {
        check(goal) {
          if (!goal || !goal.tippen) return { correct: false };
          if (!picked) return { correct: false, invalid: true, detail: "Tippe zuerst eine Stelle im Schaubild an." };
          if (want(goal).indexOf(picked.id) >= 0) return { correct: true };
          return { correct: false, detail: (goal.hints || {})[picked.id] || goal.message || null };
        },
        solve(goal) {
          if (goal && goal.tippen) { picked = byId[want(goal)[0]] || null; k = Math.max(k, (picked && picked.at) || 0); }
          if (goal && goal.solve && goal.solve.k != null) k = goal.solve.k;
          wake(); paint();
        },
        getVar: (n) => (n === "k" ? k : NaN),
        setVar(n, v) { if (n === "k") { k = v; wake(); paint(); } },
        act(n) { if (n === "reset") { picked = null; paint(); } if (n === "fertig") { intro = 1; paint(); } },
        lock() { locked = true; },
      };
    },
  });
})();
