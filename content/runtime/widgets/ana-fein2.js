/* Drawing style »fein«, part 2: sequences, bounds, nested intervals, sets, mappings, Cantor, complex plane, unit balls,
 * induction. Kit and style live in ana-fein.js. Params, variables, acts and checks are those of the plain widgets in
 * analysis.js and analysis2.js; extra params (all optional):
 *   sequence          op: expression in n and the variables, opacity of term n
 *                     ziele [{ y, label, op }]      further dashed heights with a ring on the axis of values
 *                     vars[].hidden                 a variable without a slider
 *   sequence, epsilon-band   On the right stands the axis of values: every term leaves its mark there, so a
 *                            limit or an accumulation point is where the marks crowd. N and n0 may be fractional while
 *                            they glide.
 *   numberline        lupe { x (default "s"), bei: [fx, fy], n }  magnifier, variable zoom (1 = hidden)
 *                     luecke { x, label }          a number missing in the set, shown as a ring under the magnifier
 *   nested-intervals  ziel { x, label, ab }        the point in every interval, shown from step ab on
 *                     punkt { f, label }           expression in n: a point each interval avoids
 *                     folge { f, n }               terms of a sequence as marks on the axis
 *   venn              variables px, py (in the sheet, 360 wide) and po (opacity): one element; feld: the shaded regions
 *   mapping           variable r (0 to 1): reads every arrow backwards
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit, F = LW.fein, r1 = F.r1, pfad = F.pfad;
  const C = { a: "var(--fa)", o: "var(--fo)", g: "var(--fg)", r: "var(--fr)", t: "var(--ft)", n: "var(--fn)", l: "var(--label)" };
  const tief = (n) => String(n).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[+d]);
  const vorlage = (s, scope) => LW.graphTemplate(s, scope).replace(/^<p>|<\/p>\s*$/g, "");
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmt = K.fmt;

  // ------------------------------------------------------------------ sheet for sequences

  function folgenblatt(host, p, nMax, titel) {
    const W = 360, H = p.height ? Math.max(p.height, 204) : 240;
    const A = { W, H, L: 36, R: W - 50, T: 20, B: H - 26, XE: W - 25 };
    const svg = (A.svg = F.blatt(host, W, H, titel));
    A.x = K.scale(0.2, nMax + 0.8, A.L, A.R);
    svg.__defs = K.svg("defs", null, svg);
    const id = F.id("s"), cp = K.svg("clipPath", { id }, svg.__defs);
    A.rev = K.svg("rect", { x: 0, y: A.T - 9, width: W, height: A.B - A.T + 14 }, cp);
    const G = (A.G = {});
    G.achse = K.svg("g", null, svg);
    G.band = K.svg("g", null, svg);
    const c = K.svg("g", { "clip-path": "url(#" + id + ")" }, svg);
    ["hilf", "treppe", "punkt"].forEach((n) => { G[n] = K.svg("g", null, c); });
    G.leiste = K.svg("g", null, svg);
    G.text = K.svg("g", null, svg);
    A.N = F.knoten();
    A.mem = new Map();
    let key = "";
    A.skala = function (lo, hi) {
      if (key === lo + "|" + hi) return;
      key = lo + "|" + hi;
      A.lo = lo; A.hi = hi;
      const y = (A.y = K.scale(lo, hi, A.B, A.T)), g = G.achse;
      K.clear(g);
      K.ticks(lo, hi, 5).forEach((t) => {
        K.svg("path", { d: "M" + A.L + "," + r1(y(t)) + "H" + A.R, class: "grid" }, g);
        K.text(g, A.L - 6, y(t) + 0.5, fmt(t, 2), "ft-tick", "end");
      });
      if (lo < 0 && hi > 0) K.svg("path", { d: "M" + A.L + "," + r1(y(0)) + "H" + A.R, class: "achse", opacity: 0.55 }, g);
      F.achse(g, A.L, A.B, A.R + 9, A.B);
      F.satz(g, A.R + 5, A.B + 12, "n", { size: 14, halo: false });
      K.ticks(1, nMax, 6).filter((t) => Number.isInteger(t) && t < nMax * 0.97 + 0.1).forEach((t) => {
        K.svg("path", { d: "M" + r1(A.x(t)) + "," + A.B + "v4", class: "achse" }, g);
        K.text(g, A.x(t), A.B + 13, String(t), "ft-tick");
      });
      K.svg("path", { d: "M" + A.XE + "," + (A.T - 6) + "V" + (A.B + 4), class: "achse" }, g);
    };
    A.sieht = (v) => isFinite(v) && v >= A.lo - 1e-9 && v <= A.hi + 1e-9;
    /** Label of the horizontal line at height v, at the free end of the line. */
    A.linientext = function (key2, v, str, farbe, hind) {
      const w = F.breite(str, 15), b = A.R - A.L, py = A.y(v);
      const cands = [[-3, -12, "end"], [-3, 13, "end"], [6 - b, -12, "start"], [6 - b, 13, "start"], [-b / 2, -12, "middle"], [-b / 2, 13, "middle"], [-3, -22, "end"], [-3, 23, "end"]];
      const o = F.platz(A.mem, key2, A.R, py, w, 17, cands, hind, [], [A.L, 2, A.R + 6, A.B - 2]);
      A.N.text(key2, G.text, o.x, o.y, str, { anchor: o.anchor, size: 15, color: farbe });
    };
    A.auftritt = () => F.auftritt(svg, 900, (q) => A.rev.setAttribute("width", q >= 1 ? W : r1(A.L + (A.R - A.L + 6) * q)));
    return A;
  }

  const wert = (v, scope) => F.zahl(v)(scope);

  // ------------------------------------------------------------------ sequences and partial sums

  F.fuer("sequence", function (host, p, ctx) {
    const nMax = p.nMax || 30, mode = p.mode || "terms";
    const A = folgenblatt(host, p, nMax, p.aria || (mode === "terms" ? "Glieder einer Folge" : "Teilsummen einer Reihe"));
    const { x, G, L, R, B, XE, N: M } = A;
    const scope = {}, ui = {};
    let Nf = p.n || nMax;
    const out = F.ablesen(host);
    (p.vars || []).forEach((v) => {
      scope[v.name] = v.value;
      if (v.hidden) return;
      ui[v.name] = K.slider(host, { label: v.label || v.name, min: v.min, max: v.max, step: v.step || 0.01, value: v.value, format: (t) => fmt(t, v.digits != null ? v.digits : 2),
        onInput: (t) => { scope[v.name] = t; paint(); ctx.changed(); } });
    });
    let sN = null;
    if (p.nSlider !== false) sN = K.slider(host, { label: "n", min: 1, max: nMax, step: 1, value: Nf, format: (t) => fmt(t, 0), onInput: (t) => { Nf = t; paint(); ctx.changed(); } });
    const opF = p.op ? LW.expr(p.op) : null, deck = (n) => (opF ? K.clamp(opF(Object.assign({}, scope, { n })), 0, 1) : 1);
    const termF = p.term ? LW.expr(p.term) : null, nextF = p.rec ? LW.expr(p.rec.next) : null;

    function werte() {
      const a = [], s = [], sc = Object.assign({}, scope);
      let prev = p.rec ? wert(p.rec.a1, scope) : NaN, sum = 0;
      for (let n = 1; n <= nMax; n++) {
        let v;
        if (termF) { sc.n = n; try { v = termF(sc); } catch (e) { v = NaN; } }
        else { if (n > 1) { sc.a = prev; sc.n = n - 1; try { prev = nextF(sc); } catch (e) { prev = NaN; } } v = prev; }
        a.push(v);
        sum += v;
        s.push(sum);
      }
      return { a, s };
    }
    const rad = nMax > 60 ? 2.6 : nMax > 36 ? 3.3 : 4.1, dicht = nMax > 60;
    const tz = (v) => fmt(v, 5).replace(/\./g, "").replace(",", "{,}").replace("−", "-");

    function paint() {
      const { a, s } = werte(), Lv = p.limit != null ? wert(p.limit, scope) : NaN, voll = Math.floor(Nf + 1e-9), rest = Nf - voll;
      if (p.yRange) A.skala(p.yRange[0], p.yRange[1]);
      else {
        const alle = (mode !== "sums" ? a : []).concat(mode !== "terms" ? s : [], isFinite(Lv) ? [Lv] : []).filter(isFinite);
        const lo = Math.min(0, ...alle), hi = Math.max(...alle, lo + 1), pad = (hi - lo) * 0.08;
        A.skala(lo - (lo < 0 ? pad : 0), hi + pad);
      }
      const y = A.y, hind = [];
      const klemm = (v) => y(K.clamp(v, A.lo - 0.05 * (A.hi - A.lo), A.hi + 0.05 * (A.hi - A.lo)));
      M.beginn();
      if (isFinite(Lv) && p.eps) {
        const e = wert(p.eps, scope), o = y(Math.min(A.hi, Lv + e)), u = y(Math.max(A.lo, Lv - e));
        if (u > o) {
          M.setz("band", "rect", G.band, { x: L, y: r1(o), width: R - L, height: r1(u - o), fill: C.a, "fill-opacity": 0.13 });
          M.setz("bandr", "path", G.band, { d: "M" + L + "," + r1(o) + "H" + R + "M" + L + "," + r1(u) + "H" + R, fill: "none", stroke: C.a, "stroke-width": 1.3, "stroke-dasharray": "4 4", opacity: 0.85 });
          M.setz("bandl", "path", G.leiste, { d: "M" + XE + "," + r1(o) + "V" + r1(u), stroke: C.a, "stroke-width": 11, "stroke-linecap": "butt", opacity: 0.22 });
        }
      }
      if (A.sieht(Lv)) {
        M.setz("lim", "path", G.hilf, { d: "M" + L + "," + r1(y(Lv)) + "H" + (XE + 7), fill: "none", stroke: C.g, "stroke-width": 1.9, "stroke-dasharray": "6 4" });
        M.setz("liml", "circle", G.leiste, { cx: XE, cy: r1(y(Lv)), r: 7.5, fill: "none", stroke: C.g, "stroke-width": 2 });
      }
      const ziele = (p.ziele || []).map((z) => ({ y: wert(z.y, scope), op: z.op != null ? K.clamp(wert(z.op, scope), 0, 1) : 1, label: z.label }));
      ziele.forEach((z, i) => {
        if (!A.sieht(z.y) || z.op <= 0.01) return;
        M.setz("zi" + i, "path", G.hilf, { d: "M" + L + "," + r1(y(z.y)) + "H" + (XE + 7), fill: "none", stroke: C.g, "stroke-width": 1.9, "stroke-dasharray": "6 4", opacity: z.op });
        M.setz("zr" + i, "circle", G.leiste, { cx: XE, cy: r1(y(z.y)), r: 7.5, fill: "none", stroke: C.g, "stroke-width": 2, opacity: z.op });
      });
      const farbeA = (n) => (p.highlight === "parity" && n % 2 === 0 ? C.o : C.a);
      const marke = (key, v, farbe, op) => { if (A.sieht(v)) M.setz(key, "path", G.leiste, { d: "M" + (XE - 6) + "," + r1(y(v)) + "h12", stroke: farbe, "stroke-width": 2.6, "stroke-linecap": "round", opacity: op }); };
      let letzt = null;
      const punkt = (key, n, v, farbe, op, s1) => {
        if (!A.sieht(v)) return;
        M.setz(key, "circle", G.punkt, { cx: r1(x(n)), cy: r1(y(v)), r: r1(rad * s1), fill: farbe, opacity: op });
        hind.push([x(n), y(v), 2.5]);
      };
      const bis = Math.min(nMax, rest > 0.001 ? voll + 1 : voll);
      if (mode !== "sums") {
        for (let n = 1; n <= bis; n++) {
          const q = n <= voll ? 1 : rest, v = a[n - 1], c = farbeA(n);
          if (mode === "both") M.setz("st" + n, "path", G.hilf, { d: "M" + r1(x(n)) + "," + r1(klemm(0)) + "V" + r1(klemm(v * q)), stroke: c, "stroke-width": dicht ? 1.2 : 2.6, "stroke-linecap": "round", opacity: 0.55 });
          else if (A.sieht(Lv) && !dicht && p.highlight !== "parity") M.setz("st" + n, "path", G.hilf, { d: "M" + r1(x(n)) + "," + r1(y(Lv)) + "V" + r1(klemm(v)), stroke: c, "stroke-width": 1.5, opacity: r1(3 * q) / 10 });
          const dk = deck(n);
          punkt("a" + n, n, v, c, dk, F.feder(q));
          if (mode === "terms") { marke("la" + n, v, c, r1(3.4 * q * dk) / 10); if (dk > 0.5) letzt = [n, v, c]; }
        }
      }
      if (mode !== "terms") {
        let stufe = "", hub = "";
        for (let n = 1; n <= bis; n++) {
          const q = n <= voll ? 1 : rest, vor = n > 1 ? s[n - 2] : 0, v = lerp(vor, s[n - 1], q), xn = x(n), xv = n > 1 ? x(n - 1) : L;
          stufe += "M" + r1(xv) + "," + r1(klemm(vor)) + "H" + r1(xn);
          hub += "M" + r1(xn) + "," + r1(klemm(vor)) + "V" + r1(klemm(v));
          punkt("s" + n, n, v, C.o, Math.min(1, q * 4), 1);
          marke("ls" + n, v, C.o, n <= voll ? 0.34 : 0.34 * q);
          letzt = [n, v, C.o];
        }
        M.setz("stufe", "path", G.treppe, { d: stufe, fill: "none", stroke: C.o, "stroke-width": 1.2, opacity: 0.4 });
        M.setz("hub", "path", G.treppe, { d: hub, fill: "none", stroke: C.a, "stroke-width": dicht ? 1.4 : 2.6, "stroke-linecap": "round", opacity: 0.5 });
      }
      if (letzt && A.sieht(letzt[1])) {
        const py = r1(y(letzt[1]));
        M.setz("proj", "path", G.hilf, { d: "M" + r1(x(letzt[0]) + rad + 2) + "," + py + "H" + (XE - 8), fill: "none", stroke: letzt[2], "stroke-width": 1.3, "stroke-dasharray": "2 4", opacity: 0.8 });
        M.setz("projp", "circle", G.leiste, { cx: XE, cy: py, r: 4.2, fill: letzt[2], stroke: "var(--blatt)", "stroke-width": 1.5 });
      }
      if (A.sieht(Lv)) A.linientext("limt", Lv, p.limitLabel || "Grenzwert " + fmt(Lv, 4), C.g, hind);
      ziele.forEach((z, i) => { if (z.label && A.sieht(z.y) && z.op > 0.3) A.linientext("zt" + i, z.y, z.label, C.g, hind); });
      M.ende();
      const N = K.clamp(Math.round(Nf), 1, nMax);
      const sc = Object.assign({}, scope, { N, a: a[N - 1], s: s[N - 1], L: Lv });
      out.set(p.readout ? vorlage(p.readout, sc) : LW.md("$n = " + N + "$: " + (mode !== "sums" ? "$a_n = " + tz(a[N - 1]) + "$" : "") + (mode === "both" ? ", " : "") + (mode !== "terms" ? "$s_n = " + tz(s[N - 1]) + "$" : "")).replace(/^<p>|<\/p>\s*$/g, ""));
      return sc;
    }
    paint();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { A.mem.clear(); paint(); });
    A.auftritt();
    const neu = F.buendel(ctx, paint);
    return {
      check: (goal) => F.ziel(goal, paint()),
      solve(goal) {
        const s = goal && goal.solve;
        if (!s) return;
        Object.keys(s).forEach((k) => { if (k === "N") { Nf = s[k]; if (sN) sN.set(Nf); } else { scope[k] = s[k]; if (ui[k]) ui[k].set(s[k]); } });
        paint();
      },
      getVar: (k) => (k === "N" ? Nf : scope[k]),
      setVar(k, v) {
        if (k === "N") { Nf = K.clamp(v, 1, nMax); if (sN) sN.set(Math.round(Nf)); } else { scope[k] = v; if (ui[k]) ui[k].set(v); }
        neu();
      },
      lock() { Object.values(ui).forEach((s) => s.disable(true)); if (sN) sN.disable(true); },
    };
  });

  // ------------------------------------------------------------------ epsilon band

  F.fuer("epsilon-band", function (host, p, ctx) {
    const nMax = p.nMax || 40, f = LW.expr(p.f), limit = p.limit != null ? p.limit : 0, vals = [];
    for (let n = 1; n <= nMax; n++) vals.push(f({ n }));
    const A = folgenblatt(host, p, nMax, "Folge mit Epsilon-Streifen um den Grenzwert");
    const { x, G, L, R, T, B, XE, N: M } = A;
    const yr = p.yRange || [Math.min(limit - 1, ...vals), Math.max(limit + 1, ...vals)];
    A.skala(yr[0], yr[1]);
    const y = A.y, mitN0 = p.showN0 !== false, fix = p.fixedEps != null ? p.fixedEps : null;
    let eps = fix != null ? fix : p.eps || 0.25, n0f = p.n0 || Math.ceil(nMax / 3), locked = false;
    const n0 = () => K.clamp(Math.round(n0f), 1, nMax);
    const out = F.ablesen(host), controls = LW.el("div");
    host.append(controls);
    const sE = K.slider(controls, { labelHtml: LW.math("\\varepsilon"), aria: "Epsilon", min: p.epsMin || 0.01, max: p.epsMax || 1, step: 0.01, value: eps, format: (v) => fmt(v, 2), onInput: (v) => { eps = v; paint(); ctx.changed(); } });
    if (fix != null) sE.disable(true);
    const sN = K.slider(controls, { labelHtml: LW.math("n_0"), aria: "n null", min: 1, max: nMax, step: 1, value: n0(), format: (v) => String(Math.round(v)), onInput: (v) => { n0f = v; paint(); ctx.changed(); } });
    if (!mitN0) sN.el.style.display = "none";
    let gr = null;
    if (mitN0 && !ctx.anim) {
      gr = F.griff(A.svg, C.a, "x");
      K.drag(A.svg, gr.hit, (q) => {
        if (locked) return;
        gr.benutzt();
        n0f = K.clamp(Math.round(x.inv(q.x) + 0.5), 1, nMax);
        sN.set(n0f);
        paint();
        ctx.changed();
      });
    }
    const draussen = (i) => Math.abs(vals[i] - limit) >= eps - 1e-12;
    function kleinstes() { for (let k = nMax; k >= 1; k--) if (draussen(k - 1)) return k + 1 <= nMax ? k + 1 : null; return 1; }
    const rad = nMax > 40 ? 3.2 : 4;

    function paint() {
      const m0 = n0(), hind = [], o = y(Math.min(yr[1], limit + eps)), u = y(Math.max(yr[0], limit - eps)), xn = x(n0f - 0.5);
      let schlecht = null;
      if (mitN0) vals.forEach((v, i) => { if (i + 1 >= m0 && draussen(i) && !schlecht) schlecht = i + 1; });
      const ton = schlecht ? C.r : C.g;
      M.beginn();
      M.setz("band", "rect", G.band, { x: L, y: r1(o), width: r1(mitN0 ? Math.max(0, xn - L) : R - L), height: r1(Math.max(0, u - o)), fill: C.a, "fill-opacity": 0.12 });
      if (mitN0) M.setz("ende", "rect", G.band, { x: r1(xn), y: r1(o), width: r1(Math.max(0, R - xn)), height: r1(Math.max(0, u - o)), fill: ton, "fill-opacity": 0.17 });
      M.setz("rand", "path", G.band, { d: "M" + L + "," + r1(o) + "H" + R + "M" + L + "," + r1(u) + "H" + R, fill: "none", stroke: C.a, "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      M.setz("lim", "path", G.hilf, { d: "M" + L + "," + r1(y(limit)) + "H" + (XE + 7), fill: "none", stroke: C.g, "stroke-width": 1.9 });
      // the band seen on the axis of values
      M.setz("kl", "path", G.leiste, { d: "M" + XE + "," + r1(o) + "V" + r1(u), stroke: C.a, "stroke-width": 11, "stroke-linecap": "butt", opacity: 0.24 });
      M.setz("klr", "path", G.leiste, { d: "M" + (XE - 7) + "," + r1(o) + "h14M" + (XE - 7) + "," + r1(u) + "h14", stroke: C.a, "stroke-width": 1.8, "stroke-linecap": "round" });
      if ((u - o) / 2 > 15) {
        M.text("ep", G.text, XE + 9, (o + y(limit)) / 2, "ε", { size: 14, color: C.a });
        M.text("em", G.text, XE + 9, (u + y(limit)) / 2, "ε", { size: 14, color: C.a });
      }
      vals.forEach((v, i) => {
        const n = i + 1, aus = draussen(i), vorher = mitN0 && n < m0;
        if (!A.sieht(v)) return;
        const px = r1(x(n)), py = r1(y(v)), rot = aus && !vorher, c = rot ? (mitN0 ? C.r : C.o) : C.a;
        M.setz("st" + n, "path", G.hilf, { d: "M" + px + "," + r1(y(limit)) + "V" + py, stroke: vorher ? C.n : rot ? c : C.g, "stroke-width": 1.6, opacity: vorher ? 0.2 : 0.5 });
        M.setz("p" + n, "circle", G.punkt, { cx: px, cy: py, r: rot ? rad + 0.8 : rad, fill: rot ? "var(--blatt)" : c, stroke: rot ? c : null, "stroke-width": rot ? 2.3 : null, opacity: vorher ? 0.38 : 1 });
        M.setz("l" + n, "path", G.leiste, { d: "M" + (XE - 6) + "," + py + "h12", stroke: c, "stroke-width": 2.6, "stroke-linecap": "round", opacity: vorher ? 0.1 : 0.4 });
        hind.push([x(n), y(v), 2.5]);
      });
      for (let q = L; q <= R; q += 7) hind.push([q, o, 0.5], [q, u, 0.5]);
      A.linientext("limt", limit, p.limitLabel || "a = " + fmt(limit, 3), C.g, hind);
      if (mitN0) {
        M.setz("n0", "path", G.text, { d: "M" + r1(xn) + "," + (T - 2) + "V" + B, stroke: C.l, "stroke-width": 1.8, "stroke-linecap": "round", opacity: 0.8 });
        const breit = F.breite("n₀ = 88", 15) / 2;
        M.text("n0t", G.text, K.clamp(xn, L + breit, R + 20 - breit), T - 10, "n₀ = " + m0, { anchor: "middle", size: 15 });
        if (gr) gr.setz(xn, B);
      }
      M.ende();
      let html = LW.math("\\varepsilon = " + fmt(eps, 2).replace(",", "{,}")) + " &nbsp; ";
      if (mitN0) {
        html += schlecht ? K.pill(false, "a" + tief(schlecht) + " liegt außerhalb") : K.pill(true, "ab n₀ = " + m0 + " alle im Streifen");
        const gut = kleinstes();
        if (p.showMinimal && gut) html += "<br>kleinstes passendes " + LW.math("n_0") + " hier: " + gut;
      } else {
        html += vals.filter((v, i) => draussen(i)).length + " von " + nMax + " gezeigten Folgengliedern liegen außerhalb";
      }
      out.set(html);
    }
    paint();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { A.mem.clear(); paint(); });
    A.auftritt();
    const neu = F.buendel(ctx, paint);
    return {
      check(goal) {
        const m0 = n0();
        if (goal.eps != null && Math.abs(goal.eps - eps) > 1e-9) return { correct: false, detail: "Stelle zuerst ε = " + fmt(goal.eps, 2) + " ein." };
        for (let i = m0 - 1; i < nMax; i++) if (draussen(i)) return { correct: false, detail: "Für n = " + (i + 1) + " ist |aₙ − a| = " + fmt(Math.abs(vals[i] - limit), 4) + " ≥ ε. Wähle n₀ größer." };
        if (goal.minimal) {
          const best = kleinstes();
          if (best != null && m0 > best) return { correct: false, detail: "Das funktioniert, aber es geht kleiner: Schon ab n₀ = " + best + " liegen alle Glieder im Band." };
        }
        return { correct: true };
      },
      solve(goal) {
        if (goal.eps != null) { eps = goal.eps; sE.set(eps); }
        const best = kleinstes();
        if (best) { n0f = best; sN.set(best); }
        paint();
      },
      getVar: (k) => (k === "eps" ? eps : k === "n0" ? n0f : NaN),
      setVar(k, v) {
        if (k === "eps") { eps = Math.max(0.001, v); sE.set(eps); }
        if (k === "n0") { n0f = K.clamp(v, 1, nMax); sN.set(Math.round(n0f)); }
        neu();
      },
      lock() { locked = true; sE.disable(true); sN.disable(true); },
    };
  });

  // ------------------------------------------------------------------ number line with a bound

  F.fuer("numberline", function (host, p, ctx) {
    const W = 360, H = p.lupe ? 206 : 138, yA = H - 40, range = p.range || [-1, 2], dir = p.target === "inf" ? -1 : 1;
    const desc = LW.analysis.describeSet(p.set), x = K.scale(range[0], range[1], 24, W - 24);
    const svg = F.blatt(host, W, H, "Zahlengerade mit einer Menge und dem Schieber s");
    svg.__defs = K.svg("defs", null, svg);
    const G = {};
    ["zone", "achse", "menge", "marke", "text", "lupe"].forEach((n) => { G[n] = K.svg("g", null, svg); });
    F.achse(G.achse, 8, yA, W - 8, yA);
    K.ticks(range[0], range[1], 6).forEach((t) => { K.svg("path", { d: "M" + r1(x(t)) + "," + (yA - 5) + "v10", class: "achse" }, G.achse); K.text(G.achse, x(t), yA + 21, fmt(t, 2), "ft-tick"); });
    if (p.setLabel) F.satz(G.text, 14, 19, p.setLabel, { anchor: "start", size: 15, color: C.a });
    const M = F.knoten(), snap = p.snap || 0.01, out = F.ablesen(host);
    let s = p.start != null ? p.start : range[1] - (range[1] - range[0]) * 0.15, zoom = 1, locked = false;
    const verletzt = () => {
      const eps = 1e-9;
      for (const q of desc.points) if (dir * (q.v - s) > eps) return q;
      for (const iv of desc.intervals) { if (dir > 0 && iv.b - s > eps) return { v: iv.b }; if (dir < 0 && s - iv.a > eps) return { v: iv.a }; }
      return null;
    };
    const intervalle = (N, g, X, yy, w) => desc.intervals.forEach((iv, i) => {
      N.setz("is" + i, "path", g, { d: "M" + r1(X(iv.a)) + "," + r1(yy) + "H" + r1(X(iv.b)), stroke: C.a, "stroke-width": w + 7, opacity: 0.14 });
      N.setz("i" + i, "path", g, { d: "M" + r1(X(iv.a)) + "," + r1(yy) + "H" + r1(X(iv.b)), stroke: C.a, "stroke-width": w });
      [[iv.a, iv.openA], [iv.b, iv.openB]].forEach(([v, offen], k) => { if (isFinite(v)) F.punkt(N, "ie" + i + k, g, X(v), yy, C.a, { hohl: offen, hof: false, r: 5.4 }); });
    });

    let LG = null;
    if (p.lupe) {
      const r = 46, bei = p.lupe.bei || [0.3, 0.27], m = [W * bei[0], H * bei[1] + 2], id = F.id("l");
      G.lupe.setAttribute("class", "weich");
      K.svg("circle", { cx: r1(m[0]), cy: r1(m[1]), r }, K.svg("clipPath", { id }, svg.__defs));
      const kegel = K.svg("path", { fill: "var(--label)", opacity: 0.07 }, G.lupe), quell = K.svg("circle", { fill: "none", stroke: "var(--label)", "stroke-width": 1.4, opacity: 0.6 }, G.lupe);
      K.svg("circle", { cx: r1(m[0]), cy: r1(m[1]), r, fill: "var(--blatt)", filter: "drop-shadow(0 4px 10px rgba(0,0,0,.22))" }, G.lupe);
      const innen = K.svg("g", { "clip-path": "url(#" + id + ")" }, G.lupe);
      K.svg("circle", { cx: r1(m[0]), cy: r1(m[1]), r, fill: "none", stroke: "var(--label)", "stroke-width": 2.4, opacity: 0.62 }, G.lupe);
      const pille = K.svg("rect", { height: 19, rx: 9.5, fill: "var(--label)", opacity: 0.86 }, G.lupe), txt = K.svg("text", { "text-anchor": "middle", "font-size": 11.5, "font-weight": 650, style: "fill:var(--blatt)" }, G.lupe);
      LG = { r, m, kegel, quell, innen, pille, txt, N: F.knoten() };
    }
    const seq = p.set && p.set.kind === "sequence" ? LW.expr(p.set.f) : null;
    function lupe() {
      if (!LG) return;
      const an = zoom > 1.04;
      G.lupe.style.opacity = an ? Math.min(1, (zoom - 1) / 0.8) : 0;
      if (!an) return;
      const { r, m, N: Q, innen } = LG, fx = p.lupe.x != null ? wert(p.lupe.x, { s }) : s, X = (v) => m[0] + (x(v) - x(fx)) * zoom, yy = m[1] + 6, rq = Math.max(3.4, r / zoom);
      LG.quell.setAttribute("cx", r1(x(fx))); LG.quell.setAttribute("cy", yA); LG.quell.setAttribute("r", r1(rq));
      const dx = m[0] - x(fx), dy = m[1] - yA, D = Math.hypot(dx, dy), al = Math.atan2(dy, dx), be = Math.acos(K.clamp((rq - r) / D, -1, 1));
      const pt = (cx, cy, q, a) => r1(cx + q * Math.cos(a)) + "," + r1(cy + q * Math.sin(a));
      LG.kegel.setAttribute("d", "M" + pt(x(fx), yA, rq, al + be) + "L" + pt(m[0], m[1], r, al + be) + "L" + pt(m[0], m[1], r, al - be) + "L" + pt(x(fx), yA, rq, al - be) + "Z");
      const t = "× " + fmt(zoom < 10 ? Math.round(zoom * 2) / 2 : Math.round(zoom), 1), bw = 14 + t.length * 6.6;
      LG.txt.textContent = t;
      LG.txt.setAttribute("x", r1(m[0])); LG.txt.setAttribute("y", r1(m[1] + r + 4));
      LG.pille.setAttribute("x", r1(m[0] - bw / 2)); LG.pille.setAttribute("y", r1(m[1] + r - 9.5)); LG.pille.setAttribute("width", r1(bw));
      Q.beginn();
      const frei = dir > 0 ? [Math.max(m[0] - r, X(s)), m[0] + r] : [m[0] - r, Math.min(m[0] + r, X(s))];
      if (frei[1] > frei[0]) Q.setz("z", "rect", innen, { x: r1(frei[0]), y: r1(m[1] - r), width: r1(frei[1] - frei[0]), height: 2 * r, fill: verletzt() ? C.r : C.g, "fill-opacity": 0.14 });
      Q.setz("ax", "path", innen, { d: "M" + r1(m[0] - r) + "," + r1(yy) + "h" + 2 * r, class: "achse" });
      intervalle(Q, innen, X, yy, 7);
      if (seq) {
        let px = -99, k = 0;
        for (let n = p.set.from || 1; n <= (p.lupe.n || 600); n++) {
          let v; try { v = seq({ n }); } catch (e) { v = NaN; }
          const q = X(v);
          if (!isFinite(q) || Math.abs(q - m[0]) > r + 6 || Math.abs(q - px) < 1.6) continue;
          px = q;
          Q.setz("p" + k++, "circle", innen, { cx: r1(q), cy: r1(yy), r: 4, fill: dir * (v - s) > 1e-9 ? C.r : C.a, opacity: 0.8 });
          if (k > 60) break;
        }
      }
      Q.setz("s", "path", innen, { d: "M" + r1(X(s)) + "," + r1(m[1] - r) + "V" + r1(m[1] + r), stroke: C.l, "stroke-width": 2.2 });
      if (p.luecke) {
        const q = X(wert(p.luecke.x, { s }));
        if (Math.abs(q - m[0]) < r) {
          Q.setz("lu", "circle", innen, { cx: r1(q), cy: r1(yy), r: 5, fill: "var(--blatt)", stroke: C.g, "stroke-width": 2.4 });
          Q.text("lut", innen, q, yy - 17, p.luecke.label, { anchor: "middle", size: 14, color: C.g });
        }
      }
      Q.ende();
    }

    const gr = F.griff(svg, C.a, "x");
    if (ctx.anim) { gr.benutzt(); svg.__box.classList.remove("zieht"); gr.hit.style.display = "none"; }
    const yG = yA - 36;
    function paint() {
      const px = x(s), bad = verletzt();
      M.beginn();
      const z = dir > 0 ? [px, W - 8] : [8, px], ton = bad ? C.r : C.g;
      M.setz("zone", "rect", G.zone, { x: r1(z[0]), y: yA - 18, width: r1(Math.max(0, z[1] - z[0])), height: 36, rx: 9, fill: ton, "fill-opacity": 0.13 });
      if (!bad && z[1] - z[0] > 62) M.text("zt", G.text, (z[0] + z[1]) / 2 + 3, yA - 28, "frei", { anchor: "middle", size: 15, color: C.g });
      intervalle(M, G.menge, x, yA, 7);
      desc.points.forEach((q, i) => {
        const aus = dir * (q.v - s) > 1e-9;
        M.setz("p" + i, "circle", G.menge, { cx: r1(x(q.v)), cy: yA, r: aus ? 5.4 : 4.6, fill: aus ? "var(--blatt)" : C.a, stroke: aus ? C.r : "var(--blatt)", "stroke-width": aus ? 2.3 : 0.8, opacity: aus ? 1 : 0.85 });
      });
      M.setz("s", "path", G.marke, { d: "M" + r1(px) + "," + yG + "V" + (yA + 9), stroke: C.l, "stroke-width": 2.2, "stroke-linecap": "round" });
      M.text("st", G.text, px, yG - 21, "s", { anchor: "middle", size: 17 });
      M.ende();
      gr.setz(px, yG);
      lupe();
      const wort = dir > 0 ? "obere" : "untere";
      let html = LW.math("s = " + fmt(s, 3).replace(",", "{,}").replace("−", "-")) + " &nbsp; ";
      if (bad) {
        html += K.pill(false, "keine " + wort + " Schranke") + "<br>";
        html += bad.n != null ? "Zum Beispiel ist " + LW.math("a_{" + bad.n + "} = " + fmt(bad.v, 4).replace(",", "{,}").replace("−", "-") + (dir > 0 ? " > s" : " < s")) + "." : "Elemente der Menge liegen " + (dir > 0 ? "rechts" : "links") + " von " + LW.math("s") + ".";
      } else {
        html += K.pill(true, wort + " Schranke");
        if (p.hintSmaller !== false) html += "<br>Geht es noch " + (dir > 0 ? "kleiner" : "größer") + "?";
      }
      out.set(html);
    }
    K.drag(svg, gr.hit, (q) => {
      if (locked) return;
      gr.benutzt();
      s = K.clamp(K.snap(x.inv(q.x), snap), range[0], range[1]);
      paint();
      ctx.changed();
    });
    paint();
    const neu = F.buendel(ctx, paint);
    return {
      check(goal) {
        if (verletzt()) return { correct: false, detail: "s ist noch keine " + (dir > 0 ? "obere" : "untere") + " Schranke: Es gibt Elemente " + (dir > 0 ? "rechts" : "links") + " von s." };
        const tol = goal.tolerance != null ? goal.tolerance : snap / 2 + 1e-9;
        if (Math.abs(s - goal.value) <= tol) return { correct: true };
        return { correct: false, detail: "s ist eine " + (dir > 0 ? "obere" : "untere") + " Schranke, aber nicht die " + (dir > 0 ? "kleinste" : "größte") + ". Schiebe s weiter " + (dir > 0 ? "nach links" : "nach rechts") + "." };
      },
      solve(goal) { s = goal.value; paint(); },
      getVar: (k) => (k === "s" ? s : k === "zoom" ? zoom : NaN),
      setVar(k, v) { if (k === "s") s = K.clamp(v, range[0], range[1]); if (k === "zoom") zoom = Math.max(1, v); neu(); },
      lock() { locked = true; },
    };
  });

  // ------------------------------------------------------------------ nested intervals

  F.fuer("nested-intervals", function (host, p, ctx) {
    const W = 360, H = 252, yA = 156, a = LW.expr(p.a), b = LW.expr(p.b), steps = p.steps || 8, range = p.range || [0, 2];
    const x = K.scale(range[0], range[1], 34, W - 20), svg = F.blatt(host, W, H, "Intervallschachtelung, das letzte Intervall vergrößert");
    const G = {};
    ["achse", "trichter", "balken", "marke", "text"].forEach((n) => { G[n] = K.svg("g", null, svg); });
    F.achse(G.achse, 10, yA, W - 8, yA);
    K.ticks(range[0], range[1], 5).forEach((t) => { K.svg("path", { d: "M" + r1(x(t)) + "," + (yA - 4) + "v8", class: "achse" }, G.achse); K.text(G.achse, x(t), yA + 15, fmt(t, 2), "ft-tick"); });
    const M = F.knoten(), out = F.ablesen(host), gleite = F.gleiter();
    let nf = 1;
    const row = LW.el("div", { class: "w-btns" });
    if (!ctx.anim) host.append(row); // in a film or a proof the scenes move the figure
    const zu = (z) => { const von = nf; gleite(620, (q) => { nf = lerp(von, z, q); paint(); }); };
    K.button(row, "Nächstes Intervall", () => { const z = Math.min(steps, Math.round(nf) + 1); if (z > nf) { zu(z); ctx.changed(); } });
    K.button(row, "Zurücksetzen", () => { zu(1); ctx.changed(); });
    const zh = Math.min(20, (yA - 24) / steps), bh = Math.min(11, zh - 3), PL = 34, PR = W - 34, PY = 200, PH = 24;
    const punktF = p.punkt ? LW.expr(p.punkt.f) : null, folgeF = p.folge ? LW.expr(p.folge.f) : null, folge = [];
    if (folgeF) for (let n = 1; n <= (p.folge.n || 40); n++) folge.push(folgeF({ n }));
    const Yr = (n) => 13 + (n - 1) * zh;
    function paint() {
      const v = Math.floor(nf + 1e-9), t = nf - v, I = (n) => [a({ n }), b({ n })];
      const alt = I(v), neu = v < steps ? I(v + 1) : alt, akt = [lerp(alt[0], neu[0], t), lerp(alt[1], neu[1], t)], ya = lerp(Yr(v), Yr(Math.min(steps, v + 1)), t);
      const hind = [];
      M.beginn();
      const reihen = [];
      for (let n = 1; n <= v; n++) reihen.push([n, I(n), Yr(n), n === v && t < 0.001]);
      if (t >= 0.001) reihen.push([v + 1, akt, ya, true]);
      reihen.forEach(([n, iv, yy, letzt], i) => {
        const xl = x(iv[0]), xr = Math.max(x(iv[1]), xl + 2.4);
        if (i) {
          const w = reihen[i - 1], wl = x(w[1][0]), wr = Math.max(x(w[1][1]), wl + 2.4);
          M.setz("tr" + n, "path", G.trichter, { d: "M" + r1(wl) + "," + r1(w[2] + bh) + "L" + r1(wr) + "," + r1(w[2] + bh) + "L" + r1(xr) + "," + r1(yy) + "L" + r1(xl) + "," + r1(yy) + "Z", fill: C.a, "fill-opacity": 0.1 });
        }
        M.setz("b" + n, "rect", G.balken, { x: r1(xl), y: r1(yy), width: r1(xr - xl), height: bh, rx: Math.min(bh / 2, (xr - xl) / 2), fill: C.a, "fill-opacity": letzt ? 1 : 0.34 });
        const li = xl - 7 > 26;
        M.text("t" + n, G.text, li ? xl - 7 : xr + 7, yy + bh / 2, "I" + tief(n), { anchor: li ? "end" : "start", size: 13, color: letzt ? C.a : "var(--label-2)", halo: false });
      });
      const L = reihen[reihen.length - 1], xl = x(L[1][0]), xr = Math.max(x(L[1][1]), xl + 2.4), lang = Math.max(1e-12, akt[1] - akt[0]);
      M.setz("fall", "path", G.trichter, { d: "M" + r1(xl) + "," + r1(L[2] + bh) + "V" + yA + "M" + r1(xr) + "," + r1(L[2] + bh) + "V" + yA, stroke: C.a, "stroke-width": 1.2, "stroke-dasharray": "2 4", opacity: 0.8 });
      folge.forEach((w, i) => { const drin = w >= akt[0] - 1e-9 && w <= akt[1] + 1e-9; M.setz("f" + i, "circle", G.marke, { cx: r1(x(w)), cy: yA, r: 3.6, fill: drin ? C.o : "var(--blatt)", stroke: drin ? "var(--blatt)" : C.n, "stroke-width": drin ? 0.8 : 1.4, opacity: drin ? 0.85 : 0.5 }); });
      M.setz("seg", "path", G.achse, { d: "M" + r1(xl) + "," + yA + "H" + r1(xr), stroke: C.a, "stroke-width": 5.5, "stroke-linecap": "round", opacity: folge.length ? 0.4 : 1 });
      // the last interval, stretched to the full width
      const P = K.scale(akt[0], akt[0] + lang, PL, PR);
      M.setz("keg", "path", G.trichter, { d: "M" + r1(xl) + "," + (yA + 3) + "L" + r1(xr) + "," + (yA + 3) + "L" + PR + "," + PY + "L" + PL + "," + PY + "Z", fill: "var(--label)", "fill-opacity": 0.06 });
      M.setz("pan", "rect", G.balken, { x: PL, y: PY, width: PR - PL, height: PH, rx: 8, fill: C.a, "fill-opacity": 0.2, stroke: C.a, "stroke-width": 1.8 });
      M.setz("mit", "path", G.balken, { d: "M" + r1((PL + PR) / 2) + "," + (PY + 5) + "v" + (PH - 10), stroke: C.a, "stroke-width": 1.4, "stroke-dasharray": "3 3", opacity: 0.8 });
      const zahl = (q) => fmt(q, 6);
      M.text("pa", G.text, PL, PY + PH + 13, zahl(akt[0]), { anchor: "start", size: 14, color: C.a, halo: false });
      M.text("pb", G.text, PR, PY + PH + 13, zahl(akt[1]), { anchor: "end", size: 14, color: C.a, halo: false });
      const fak = (PR - PL) / Math.max(1e-9, x(akt[1]) - x(akt[0])), ft = "× " + fmt(fak < 10 ? Math.round(fak * 10) / 10 : Math.round(fak), 1);
      M.setz("fp", "rect", G.text, { x: r1((PL + PR) / 2 - 7 - ft.length * 3.4), y: PY + PH + 3.5, width: r1(14 + ft.length * 6.8), height: 19, rx: 9.5, fill: "var(--label)", "fill-opacity": 0.86 });
      const fn = M.setz("ft", "text", G.text, { x: r1((PL + PR) / 2), y: PY + PH + 17, "text-anchor": "middle", "font-size": 11.5, "font-weight": 650 });
      fn.style.fill = "var(--blatt)";
      if (fn.__str !== ft) { fn.__str = ft; fn.textContent = ft; }
      const inPan = (w) => w >= akt[0] - 1e-9 * lang && w <= akt[1] + 1e-9 * lang;
      folge.forEach((w, i) => { if (inPan(w)) M.setz("pf" + i, "circle", G.marke, { cx: r1(P(w)), cy: PY + PH / 2, r: 4, fill: C.o, opacity: 0.75 }); });
      if (p.ziel && nf >= (p.ziel.ab || 1) - 0.4) {
        const w = wert(p.ziel.x, {});
        M.setz("za", "path", G.marke, { d: "M" + r1(x(w)) + "," + (yA - 8) + "v16", stroke: C.g, "stroke-width": 2.6, "stroke-linecap": "round" });
        if (inPan(w)) {
          M.setz("zp", "path", G.marke, { d: "M" + r1(P(w)) + "," + (PY - 4) + "v" + (PH + 8), stroke: C.g, "stroke-width": 2.6, "stroke-linecap": "round" });
          M.text("zt", G.text, K.clamp(P(w), PL + 12, PR - 12), PY - 13, p.ziel.label, { anchor: "middle", size: 15, color: C.g });
        }
      }
      if (punktF) reihen.forEach(([n]) => {
        const w = punktF({ n }), frisch = n === Math.round(nf), px = x(w);
        F.punkt(M, "xp" + n, G.marke, px, yA, C.o, { r: frisch ? 4.6 : 3.4, hof: frisch });
        if (n <= 3) M.text("xt" + n, G.text, px + (n > 1 ? (n - 2) * 4 : 0), yA - 13, p.punkt.label + tief(n), { anchor: "middle", size: 13, color: C.o, op: frisch || n === 1 ? 1 : 0.8 });
      });
      M.ende();
      const m = Math.round(nf), iv = I(m), tz = (q) => fmt(q, 6).replace(",", "{,}").replace("−", "-");
      out.set(LW.math("I_{" + m + "} = [" + tz(iv[0]) + ";\\ " + tz(iv[1]) + "]") + " &nbsp; Länge " + LW.math(tz(iv[1] - iv[0])));
    }
    paint();
    return {
      getVar: (k) => (k === "n" ? nf : NaN),
      setVar(k, v) { if (k === "n") { nf = K.clamp(v, 1, steps); paint(); } },
      act(name) { if (name === "next") zu(Math.min(steps, Math.round(nf) + 1)); if (name === "reset") zu(1); },
    };
  });

  // ------------------------------------------------------------------ Venn diagrams

  F.fuer("venn", function (host, p, ctx) {
    const drei = p.sets === 3, k = drei ? 3 : 2, W = 360, H = drei ? 262 : 226, labels = p.labels || ["A", "B", "C"];
    const Z = drei ? [[146, 104, 66], [214, 104, 66], [180, 163, 66]] : [[142, 122, 76], [218, 122, 76]];
    const svg = F.blatt(host, W, H, "Mengendiagramm mit " + (drei ? "drei" : "zwei") + " Mengen"), id = F.id("v");
    const defs = (svg.__defs = K.svg("defs", null, svg));
    Z.forEach((c, i) => {
      K.svg("circle", { cx: c[0], cy: c[1], r: c[2] }, K.svg("clipPath", { id: id + "c" + i }, defs));
      const m = K.svg("mask", { id: id + "m" + i }, defs);
      K.svg("rect", { x: 0, y: 0, width: W, height: H, fill: "white" }, m);
      K.svg("circle", { cx: c[0], cy: c[1], r: c[2], fill: "black" }, m);
    });
    const codes = Array.from({ length: 1 << k }, (_, b) => Array.from({ length: k }, (_, i) => String((b >> (k - 1 - i)) & 1)).join(""));
    const sel = new Set(p.show || []), target = new Set(p.target || []);
    let locked = false;
    const boden = K.svg("g", null, svg), flaeche = K.svg("g", null, svg), rand = K.svg("g", null, svg), marke = K.svg("g", null, svg);
    Z.forEach((c, i) => K.svg("circle", { cx: c[0], cy: c[1], r: c[2], fill: "var(--label)", "fill-opacity": 0.045 }, boden));
    const muster = F.id("p"), pt = K.svg("pattern", { id: muster, width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    K.svg("rect", { width: 1.5, height: 7, fill: "var(--blatt)", opacity: 0.42 }, pt);
    const feld = {};
    codes.forEach((code) => {
      const g = (feld[code] = K.svg("g", { class: "weich" }, flaeche));
      let node = g;
      code.split("").forEach((bit, i) => { node = K.svg("g", bit === "1" ? { "clip-path": "url(#" + id + "c" + i + ")" } : { mask: "url(#" + id + "m" + i + ")" }, node); });
      K.svg("rect", { x: 0, y: 0, width: W, height: H, fill: F.verlauf(svg, C.a, 0.8, 0.58, 20, H - 10) }, node);
      K.svg("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#" + muster + ")" }, node);
      g.style.opacity = 0;
    });
    Z.forEach((c, i) => {
      K.svg("circle", { cx: c[0], cy: c[1], r: c[2], fill: "none", stroke: "var(--label)", "stroke-width": 2.2, opacity: 0.72 }, rand);
      const o = drei ? [[c[0] - 58, c[1] - 58, "end"], [c[0] + 58, c[1] - 58, "start"], [c[0] + 64, c[1] + 44, "start"]][i] : i ? [c[0] + 40, 28, "start"] : [c[0] - 40, 28, "end"];
      F.satz(rand, o[0], o[1], labels[i], { anchor: o[2], size: 18 });
    });
    F.satz(rand, 15, H - 18, "Ω", { anchor: "start", size: 17 });
    const kugel = { px: NaN, py: NaN, po: 1 };
    const M = F.knoten();
    const hit = K.svg("rect", { x: 0, y: 0, width: W, height: H, fill: "transparent" }, svg);
    hit.style.cursor = p.select ? "pointer" : "default";
    if (!p.select) hit.style.pointerEvents = "none";
    hit.addEventListener("click", (e) => {
      if (!p.select || locked) return;
      const q = K.point(svg, e), code = Z.map((c) => (Math.hypot(q.x - c[0], q.y - c[1]) <= c[2] ? "1" : "0")).join("");
      if (sel.has(code)) sel.delete(code); else sel.add(code);
      paint();
      ctx.changed();
    });
    const out = F.ablesen(host);
    if (!p.targetText && !p.select) out.el.style.display = "none";
    function paint() {
      codes.forEach((c) => { feld[c].style.opacity = sel.has(c) ? 1 : 0; });
      M.beginn();
      if (isFinite(kugel.px) && isFinite(kugel.py) && kugel.po > 0.01) {
        M.setz("kh", "circle", marke, { cx: r1(kugel.px), cy: r1(kugel.py), r: 13, fill: C.o, opacity: r1(2.5 * kugel.po) / 10 });
        M.setz("k", "circle", marke, { cx: r1(kugel.px), cy: r1(kugel.py), r: 6.6, fill: C.o, stroke: "var(--blatt)", "stroke-width": 2.2, opacity: kugel.po });
      }
      M.ende();
      const ok = target.size && codes.every((c) => sel.has(c) === target.has(c));
      out.set((p.targetText ? "Gesucht: <b>" + LW.esc(p.targetText) + "</b>. " : "") + (p.select ? (sel.size ? sel.size + (sel.size === 1 ? " Bereich" : " Bereiche") + " markiert." : "Tippe Bereiche an, um sie zu markieren.") : ""));
      return { correct: ok ? 1 : 0, count: sel.size };
    }
    paint();
    const neu = F.buendel(ctx, paint);
    return {
      check() {
        if (paint().correct) return { correct: true };
        const fehlt = [...target].filter((c) => !sel.has(c)).length, zuviel = [...sel].filter((c) => !target.has(c)).length;
        return { correct: false, detail: (zuviel ? zuviel + (zuviel === 1 ? " markierter Bereich gehört" : " markierte Bereiche gehören") + " nicht dazu. " : "") + (fehlt ? "Es fehlen noch " + fehlt + "." : "") };
      },
      solve() { sel.clear(); target.forEach((c) => sel.add(c)); paint(); },
      act(name, arg) {
        if (name === "show") { sel.clear(); (arg || []).forEach((c) => sel.add(c)); paint(); }
        if (name === "toggle") { if (sel.has(arg)) sel.delete(arg); else sel.add(arg); paint(); }
      },
      getVar: (n) => (n === "feld" ? [...sel] : n in kugel ? kugel[n] : NaN),
      setVar(n, v) {
        if (n === "feld") { sel.clear(); (Array.isArray(v) ? v : []).forEach((c) => sel.add(c)); neu(); }
        if (n in kugel) { kugel[n] = v; neu(); }
      },
      lock() { locked = true; },
    };
  });

  // ------------------------------------------------------------------ mappings

  F.fuer("mapping", function (host, p, ctx) {
    const left = p.left || ["1", "2", "3"], right = p.right || ["a", "b", "c"], W = 360, m = Math.max(left.length, right.length), IH = Math.max(84, m * 44), H = IH + 50;
    let map = (p.map || left.map(() => -1)).slice(), pick = -1, locked = false, r = 0;
    const svg = F.blatt(host, W, H, "Abbildung zwischen zwei Mengen"), lx = 78, rx = 282, T0 = 36;
    const yy = (i, n) => T0 + ((i + 0.5) * IH) / n;
    const G = {};
    ["menge", "pfeil", "knoten"].forEach((n) => { G[n] = K.svg("g", null, svg); });
    svg.__defs = K.svg("defs", null, svg);
    [[lx, p.leftName || "A", C.a], [rx, p.rightName || "B", C.t]].forEach(([cx, name, c]) => {
      K.svg("rect", { x: cx - 44, y: T0, width: 88, height: IH, rx: 44, fill: F.verlauf(svg, c, 0.15, 0.06, T0, T0 + IH), stroke: c, "stroke-width": 1.4, "stroke-opacity": 0.5 }, G.menge);
      F.satz(G.menge, cx, 20, name, { size: 18 });
    });
    const M = F.knoten(), out = F.ablesen(host), gleite = F.gleiter();
    // drawn state of every arrow: target height and drawn share
    const zust = left.map((_, i) => ({ y: map[i] >= 0 ? yy(map[i], right.length) : NaN, l: map[i] >= 0 ? 1 : 0 }));
    const info = () => {
      const total = map.every((j) => j >= 0) ? 1 : 0, im = map.filter((j) => j >= 0), injective = total && new Set(im).size === im.length ? 1 : 0, surjective = total && right.every((_, j) => im.includes(j)) ? 1 : 0;
      return { total, injective, surjective, bijective: injective && surjective ? 1 : 0 };
    };
    function setzeMap(neu, dauer) {
      const von = zust.map((z) => Object.assign({}, z));
      map = neu.slice();
      const nach = left.map((_, i) => ({ y: map[i] >= 0 ? yy(map[i], right.length) : von[i].y, l: map[i] >= 0 ? 1 : 0 }));
      gleite(dauer, (q) => {
        zust.forEach((z, i) => { z.y = isFinite(von[i].y) ? lerp(von[i].y, nach[i].y, q) : nach[i].y; z.l = lerp(von[i].l, nach[i].l, q); });
        paint();
      });
    }
    function paint() {
      const im = map.filter((j) => j >= 0);
      M.beginn();
      left.forEach((_, i) => {
        const z = zust[i];
        if (!isFinite(z.y) || z.l < 0.01) return;
        const x1 = lx + 18, y1 = yy(i, left.length), x2 = rx - 20, y2 = z.y, B = (t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * x1 + b * (x1 + 74) + c * (x2 - 74) + d * x2, a * y1 + b * y1 + c * y2 + d * y2]; };
        const pts = [];
        for (let q = 0; q <= 26; q++) pts.push(B((z.l * q) / 26));
        M.setz("ps" + i, "path", G.pfeil, { d: pfad(pts), fill: "none", stroke: C.a, "stroke-width": 8, "stroke-linecap": "round", opacity: 0.12 });
        M.setz("p" + i, "path", G.pfeil, { d: pfad(pts), fill: "none", stroke: C.a, "stroke-width": 2.6, "stroke-linecap": "round" });
        const spitze = (key, e, w, op) => { const s = Math.sin(w), c = Math.cos(w), q = (u, v) => r1(e[0] + u * c - v * s) + "," + r1(e[1] + u * s + v * c); M.setz(key, "path", G.pfeil, { d: "M" + q(5, 0) + "L" + q(-6, -5.6) + "L" + q(-3.4, 0) + "L" + q(-6, 5.6) + "Z", fill: C.a, opacity: op }); };
        const e = pts[26], v = pts[24];
        if (r < 0.99) spitze("sp" + i, e, Math.atan2(e[1] - v[1], e[0] - v[0]), 1 - r);
        if (r > 0.01) spitze("sr" + i, pts[0], Math.PI, r);
        if (r > 0.02 && r < 0.98) { const b = B(1 - r); M.setz("lb" + i, "circle", G.pfeil, { cx: r1(b[0]), cy: r1(b[1]), r: 4.6, fill: C.o }); }
      });
      const kn = (key, x, y, lab, rand, voll, breit) => {
        M.setz(key, "circle", G.knoten, { cx: x, cy: r1(y), r: 16, fill: voll ? C.a : "var(--fknopf)", stroke: rand, "stroke-width": breit || 2.2 });
        const t = M.text(key + "t", G.knoten, x, y, lab, { anchor: "middle", size: 16, halo: false, color: voll ? "var(--fknopf)" : "#1c1c1e" });
        return t;
      };
      left.forEach((lab, i) => kn("l" + i, lx, yy(i, left.length), lab, C.a, i === pick));
      right.forEach((lab, j) => {
        const n = im.filter((q) => q === j).length, y = yy(j, right.length);
        kn("r" + j, rx, y, lab, n > 1 ? C.r : n ? C.g : C.n, false, n > 1 ? 3.2 : 2.2);
        if (im.length && n !== 1) M.text("rn" + j, G.knoten, rx + 20, y, n + "×", { size: 13, halo: false, color: n > 1 ? C.r : C.n });
      });
      M.ende();
      const I = info();
      if (p.marken === false) out.el.style.display = "none";
      else out.set(!I.total ? "Noch nicht jedem Element ist ein Bild zugeordnet. " + (p.editable ? "Tippe links ein Element an, dann rechts sein Bild." : "")
        : K.pill(!!I.injective, I.injective ? "injektiv" : "nicht injektiv") + " " + K.pill(!!I.surjective, I.surjective ? "surjektiv" : "nicht surjektiv") + (I.bijective ? " " + K.pill(true, "bijektiv") : "") +
          (I.bijective ? "" : "<br>Rechts steht, wie oft ein Element getroffen wird, wenn nicht genau einmal."));
      return I;
    }
    if (p.editable) {
      const flaeche = (cx, y, on, name) => { const h = K.svg("circle", { cx, cy: y, r: 22, fill: "transparent", style: "cursor:pointer", role: "button", "aria-label": name }, svg); h.addEventListener("click", on); };
      left.forEach((lab, i) => flaeche(lx, yy(i, left.length), () => { if (locked) return; pick = pick === i ? -1 : i; paint(); }, "Element " + lab + " links"));
      right.forEach((lab, j) => flaeche(rx, yy(j, right.length), () => { if (locked || pick < 0) return; const neu = map.slice(); neu[pick] = j; pick = -1; setzeMap(neu, 420); ctx.changed(); }, "Element " + lab + " rechts"));
    }
    paint();
    return {
      check: (goal) => F.ziel(goal, paint()),
      solve(goal) { if (goal && goal.solve && goal.solve.map) setzeMap(goal.solve.map, 420); },
      act(name, arg) { if (name === "map" && arg) setzeMap(arg, 700); if (name === "set" && arg) { const neu = map.slice(); neu[arg[0]] = arg[1]; setzeMap(neu, 700); } },
      getVar: (k) => (k === "r" ? r : k === "map" ? map.slice() : NaN),
      setVar(k, v) { if (k === "r") { r = K.clamp(v, 0, 1); paint(); } if (k === "map" && Array.isArray(v)) setzeMap(v, 700); },
      lock() { locked = true; },
    };
  });

  // ------------------------------------------------------------------ Cantor

  F.fuer("cantor", function (host, p, ctx) {
    const zick = (p.mode || "zigzag") === "zigzag", size = p.size || 6, W = 360;
    const cs = Math.min(50, (W - 52) / size), ox = zick ? (W - size * cs) / 2 + 12 : 62, oy = zick ? 32 : 18, H = zick ? Math.round(oy + size * cs + 12) : 236;
    const svg = F.blatt(host, W, H, zick ? "Abzählung der Brüche im Zickzack" : "Diagonalargument");
    const G = {};
    ["feld", "weg", "zelle", "text"].forEach((n) => { G[n] = K.svg("g", null, svg); });
    const M = F.knoten(), row = LW.el("div", { class: "w-btns" }), out = F.ablesen(host), gleite = F.gleiter();
    let k = p.k || 0, kf = k;
    const max = zick ? size * size : 8;
    const zu = (z, ms) => { k = z; const von = kf, nach = Math.min(z, max); gleite(ms, (q) => { kf = lerp(von, nach, q); paint(); }); };
    if (!ctx.anim) host.append(row); // in a film or a proof the scenes move the figure
    K.button(row, "Weiter", () => { zu(k + 1, zick ? 360 : 760); ctx.changed(); });
    K.button(row, "Von vorn", () => { zu(0, 0); ctx.changed(); });
    const gcd = (a, b) => (b ? gcd(b, a % b) : a), order = [];
    for (let s = 2; s <= 2 * size; s++) {
      const z = [];
      for (let q = 1; q < s; q++) if (s - q <= size && q <= size) z.push([s - q, q]);
      if (s % 2) z.reverse();
      order.push(...z);
    }
    const rand = LW.rng(LW.hash(ctx.seed + "|cantor")), rows = Array.from({ length: 8 }, () => Array.from({ length: 12 }, () => (rand() < 0.5 ? 0 : 1)));
    const mitte = ([a, q]) => [ox + (q - 0.5) * cs, oy + (a - 0.5) * cs];
    if (zick) for (let i = 1; i <= size; i++) {
      F.satz(G.feld, ox + (i - 0.5) * cs, 18, i === 1 ? "q = 1" : String(i), { size: 13, color: "var(--label-2)", halo: false });
      F.satz(G.feld, ox - 8, oy + (i - 0.5) * cs, i === 1 ? "p = 1" : String(i), { size: 13, color: "var(--label-2)", halo: false, anchor: "end" });
    }
    function zickzack() {
      const v = Math.floor(kf + 1e-6), t = kf - v;
      let nr = 0;
      const weg = [];
      order.forEach((z, i) => {
        const [cx, cy] = mitte(z), dop = gcd(z[0], z[1]) > 1, q = i < v ? 1 : i === v ? K.clamp(t * 1.6 - 0.6, 0, 1) : 0, an = q > 0, f = z[0] + "/" + z[1], rr = cs * 0.37;
        if (an && !dop) nr++;
        if (i < v) weg.push([cx, cy]);
        M.setz("z" + i, "circle", G.feld, { cx: r1(cx), cy: r1(cy), r: r1(rr), fill: "var(--label)", "fill-opacity": 0.06 });
        if (an) M.setz("v" + i, "circle", G.zelle, { cx: r1(cx), cy: r1(cy), r: r1(rr * F.feder(q)), fill: dop ? "var(--blatt)" : C.a, stroke: dop ? C.n : "none", "stroke-width": dop ? 1.6 : 0, "stroke-dasharray": dop ? "3 3" : null });
        M.text("t" + i, G.text, cx, cy, f, { anchor: "middle", size: cs > 44 ? 15 : 13, halo: false, color: an && !dop ? "var(--fknopf)" : an ? C.n : "var(--label-2)" });
        if (an && dop) M.setz("d" + i, "path", G.text, { d: "M" + r1(cx - rr * 0.62) + "," + r1(cy + 5) + "L" + r1(cx + rr * 0.62) + "," + r1(cy - 5), stroke: C.n, "stroke-width": 1.6, "stroke-linecap": "round" });
        if (an && !dop) {
          M.setz("nb" + i, "circle", G.text, { cx: r1(cx + rr * 0.78), cy: r1(cy - rr * 0.78), r: 7.6, fill: C.o, stroke: "var(--blatt)", "stroke-width": 1.4, opacity: q });
          const n = M.setz("nt" + i, "text", G.text, { x: r1(cx + rr * 0.78), y: r1(cy - rr * 0.78 + 3.4), "text-anchor": "middle", "font-size": 9.5, "font-weight": 700, opacity: q });
          n.style.fill = "var(--blatt)";
          if (n.__str !== nr) { n.__str = nr; n.textContent = nr; }
        }
      });
      if (v >= 1 && v < order.length && t > 0) { const a = mitte(order[v - 1]), b = mitte(order[v]); weg.push([lerp(a[0], b[0], Math.min(1, t * 1.4)), lerp(a[1], b[1], Math.min(1, t * 1.4))]); }
      if (weg.length > 1) M.setz("weg", "path", G.weg, { d: pfad(weg), fill: "none", stroke: C.o, "stroke-width": 4, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.6 });
      const m = Math.min(Math.round(kf), order.length), l = order[m - 1];
      if (!m) { out.set("Alle positiven Brüche " + LW.math("\\tfrac pq") + " im Gitter."); return; }
      const g = gcd(l[0], l[1]), num = order.slice(0, m).filter((z) => gcd(z[0], z[1]) === 1).length, fr = (a, b) => LW.math("\\tfrac{" + a + "}{" + b + "}");
      out.set("Schritt " + m + ": " + fr(l[0], l[1]) + (g > 1 ? " wird übersprungen, gleich " + fr(l[0] / g, l[1] / g) + "." : " bekommt die Nummer " + num + "."));
    }
    function diagonal() {
      const cw = 23, ch = 21, v = Math.floor(kf + 1e-6), t = kf - v, yN = oy + 8 * ch + 16;
      rows.forEach((z, i) => {
        M.text("x" + i, G.text, ox - 9, oy + i * ch + 9.5, "x" + tief(i + 1), { anchor: "end", size: 15, halo: false, color: i < v ? C.o : "var(--label)" });
        z.forEach((b, j) => {
          const d = i === j && (i < v || (i === v && t > 0));
          M.setz("c" + i + "." + j, "rect", G.feld, { x: ox + j * cw, y: oy + i * ch, width: cw - 3, height: ch - 3, rx: 5, fill: d ? C.o : "var(--label)", "fill-opacity": d ? 1 : i === j ? 0.13 : 0.06 });
          M.text("b" + i + "." + j, G.text, ox + j * cw + 10, oy + i * ch + 9, String(b), { anchor: "middle", size: 14, halo: false, color: d ? "var(--blatt)" : "var(--label-2)" });
        });
      });
      M.text("neu", G.text, ox - 9, yN + 9.5, "x", { anchor: "end", size: 16, halo: false, color: C.a });
      for (let j = 0; j < 12; j++) {
        M.setz("n" + j, "rect", G.feld, { x: ox + j * cw, y: yN, width: cw - 3, height: ch - 3, rx: 5, fill: "none", stroke: C.a, "stroke-width": 1.3, "stroke-dasharray": j < v ? null : "3 3", opacity: 0.6 });
        if (j >= 8 || j > v || (j === v && t <= 0)) continue;
        // the chip leaves the diagonal, turns over on its way and lands in the new row
        const q = j < v ? 1 : t, y = lerp(oy + j * ch, yN, F.sanft(q)), kipp = q < 0.5 ? 1 - q * 2 : q * 2 - 1, w = Math.max(1.5, (cw - 3) * (j < v ? 1 : kipp)), alt = q < 0.5, cx = ox + j * cw + (cw - 3) / 2;
        M.setz("k" + j, "rect", G.zelle, { x: r1(cx - w / 2), y: r1(y), width: r1(w), height: ch - 3, rx: Math.min(5, w / 2), fill: alt ? C.o : C.a });
        M.text("kt" + j, G.text, cx, y + 9, String(alt ? rows[j][j] : 1 - rows[j][j]), { anchor: "middle", size: 14, halo: false, color: "var(--blatt)", op: j < v ? 1 : r1(kipp * 10) / 10 });
      }
      const n = Math.min(Math.round(kf), 8), m = LW.math;
      out.set(!n ? "Angenommen, die Liste " + m("x_1, x_2, \\dots") + " enthielte alle 0-1-Folgen. Wir bauen eine Folge " + m("x") + ", die in keiner Zeile steht."
        : "Stelle " + n + ": " + (1 - rows[n - 1][n - 1]) + " statt " + rows[n - 1][n - 1] + ". Damit ist " + m("x \\ne x_{" + n + "}") + ".");
    }
    function paint() { M.beginn(); if (zick) zickzack(); else diagonal(); M.ende(); }
    paint();
    return {
      check: (goal) => F.ziel(goal, { k }),
      solve(goal) { const s = goal && goal.solve; if (s && s.k != null) zu(s.k, 900); },
      getVar: (n) => (n === "k" ? kf : NaN),
      setVar(n, v) { if (n === "k") { kf = K.clamp(v, 0, max); k = Math.round(v); paint(); } },
      act(name, arg) { if (name === "next") zu(k + (arg || 1), 500); if (name === "reset") zu(0, 0); },
    };
  });

  // ------------------------------------------------------------------ complex plane

  function pfeil(M, key, g, x1, y1, x2, y2, farbe, w, o) {
    const l = Math.hypot(x2 - x1, y2 - y1), op = o || {};
    if (l < 1) return;
    const ux = (x2 - x1) / l, uy = (y2 - y1) / l, h = Math.min(12, l * 0.5), bx = x2 - ux * h * 0.8, by = y2 - uy * h * 0.8;
    M.setz(key, "path", g, { d: "M" + r1(x1) + "," + r1(y1) + "L" + r1(bx) + "," + r1(by), stroke: farbe, "stroke-width": w, "stroke-linecap": "round", "stroke-dasharray": op.dashed ? "5 5" : null, opacity: op.op });
    M.setz(key + "s", "path", g, { d: "M" + r1(x2) + "," + r1(y2) + "L" + r1(x2 - ux * h - uy * h * 0.46) + "," + r1(y2 - uy * h + ux * h * 0.46) + "L" + r1(bx) + "," + r1(by) + "L" + r1(x2 - ux * h + uy * h * 0.46) + "," + r1(y2 - uy * h - ux * h * 0.46) + "Z", fill: farbe, stroke: farbe, "stroke-width": 1, "stroke-linejoin": "round", opacity: op.op });
  }

  F.fuer("complex", function (host, p, ctx) {
    const S = 360, Rg = p.range || 3, svg = F.blatt(host, S, S, "Komplexe Zahlenebene", 440), x = K.scale(-Rg, Rg, 14, S - 14), y = K.scale(-Rg, Rg, S - 14, 14), e1 = x(1) - x(0);
    const G = {};
    ["achse", "flaeche", "winkel", "pfeil", "text"].forEach((n) => { G[n] = K.svg("g", null, svg); });
    for (let t = Math.ceil(-Rg); t <= Rg; t++) {
      if (!t) continue;
      K.svg("path", { d: "M" + r1(x(t)) + "," + 10 + "V" + (S - 10) + "M10," + r1(y(t)) + "H" + (S - 10), class: "grid" }, G.achse);
      if (Math.abs(t) < Rg - 0.2) {
        K.text(G.achse, x(t), y(0) + 13, fmt(t, 0), "ft-tick");
        F.satz(G.achse, x(0) - 6, y(t), t === 1 ? "i" : t === -1 ? "−i" : fmt(t, 0) + "i", { size: 12, anchor: "end", halo: false, color: "var(--label-2)" });
      }
    }
    F.achse(G.achse, 8, y(0), S - 8, y(0));
    F.achse(G.achse, x(0), S - 8, x(0), 8);
    F.satz(G.achse, S - 12, y(0) - 12, "Re", { size: 14, anchor: "end", color: "var(--label-2)" });
    F.satz(G.achse, x(0) + 9, 16, "Im", { size: 14, anchor: "start", color: "var(--label-2)" });
    K.svg("circle", { cx: x(0), cy: y(0), r: r1(e1), fill: "none", stroke: "var(--fachse)", "stroke-width": 1.2, "stroke-dasharray": "3 5" }, G.achse);
    let z = (p.z || [1, 1]).slice(), w = (p.w || [1, -0.5]).slice(), n = p.n || 3, mode = p.mode || "sum", locked = false;
    const M = F.knoten(), mem = new Map(), out = F.ablesen(host);
    const mitW = () => mode === "sum" || mode === "product";
    const gz = F.griff(svg, C.a, "xy"), gw = F.griff(svg, C.o, "xy");
    if (ctx.anim) { [gz, gw].forEach((g) => { g.benutzt(); g.zeig(false); }); svg.__box.classList.remove("zieht"); }
    const fang = (q) => [K.clamp(K.snap(x.inv(q.x), 0.25), -Rg, Rg), K.clamp(K.snap(y.inv(q.y), 0.25), -Rg, Rg)];
    K.drag(svg, gz.hit, (q) => { if (locked) return; gz.benutzt(); z = fang(q); paint(); ctx.changed(); });
    if (p.dragW !== false) K.drag(svg, gw.hit, (q) => { if (locked) return; gw.benutzt(); w = fang(q); paint(); ctx.changed(); });
    let sN = null;
    if (mode === "roots" && p.nSlider !== false) sN = K.slider(host, { label: "n", min: 2, max: 8, step: 1, value: n, format: (t) => fmt(t, 0), onInput: (t) => { n = t; paint(); ctx.changed(); } });
    const abs = (c) => Math.hypot(c[0], c[1]), arg = (c) => Math.atan2(c[1], c[0]), deg = (a) => { const d = (a * 180) / Math.PI; return d < -1e-9 ? d + 360 : d; };
    const cs = (c) => {
      const zz = (v) => fmt(Math.abs(v), 2).replace(",", "{,}"), re = Math.abs(c[0]) >= 0.005, im = Math.abs(c[1]) >= 0.005, bi = zz(c[1]) === "1" ? "i" : zz(c[1]) + "i";
      if (!re && !im) return "0";
      return (re ? (c[0] < 0 ? "-" : "") + zz(c[0]) : "") + (im ? (re ? (c[1] < 0 ? " - " : " + ") : c[1] < 0 ? "-" : "") + bi : "");
    };
    const ergebnis = () => (mode === "sum" ? [z[0] + w[0], z[1] + w[1]] : mode === "product" ? [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]] : mode === "conj" ? [z[0], -z[1]] : null);
    const P = (c) => [x(c[0]), y(c[1])];
    function sektor(key, r, a0, a1, farbe) {
      if (Math.abs(a1 - a0) < 0.02) return;
      const pts = [];
      for (let i = 0; i <= 36; i++) { const a = a0 + ((a1 - a0) * i) / 36; pts.push([x(0) + r * Math.cos(a), y(0) - r * Math.sin(a)]); }
      M.setz(key, "path", G.winkel, { d: "M" + x(0) + "," + y(0) + "L" + pfad(pts).slice(1) + "Z", fill: farbe, "fill-opacity": 0.2 });
      M.setz(key + "r", "path", G.winkel, { d: pfad(pts), fill: "none", stroke: farbe, "stroke-width": 2.4, "stroke-linecap": "round" });
    }
    function paint() {
      const res = ergebnis(), hind = [], belegt = [], O = P([0, 0]);
      const da = res && Math.max(Math.abs(res[0]), Math.abs(res[1])) <= Rg * 1.02;
      const strich = (a, b, g) => { const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let i = 0; i <= m; i++) hind.push([lerp(a[0], b[0], i / m), lerp(a[1], b[1], i / m), g]); };
      strich([14, O[1]], [S - 14, O[1]], 0.6); strich([O[0], 14], [O[0], S - 14], 0.6);
      M.beginn();
      if (mode === "sum") {
        M.setz("para", "path", G.flaeche, { d: pfad([O, P(z), P(res), P(w)]) + "Z", fill: C.g, "fill-opacity": 0.1 });
        pfeil(M, "w2", G.flaeche, ...P(z), ...P(res), C.o, 2, { dashed: true, op: 0.75 });
        pfeil(M, "z2", G.flaeche, ...P(w), ...P(res), C.a, 2, { dashed: true, op: 0.6 });
        strich(P(z), P(res), 1); strich(P(w), P(res), 1);
      }
      if (mode === "product") {
        // similar triangles: (0, 1, z) turned and stretched by w becomes (0, w, z w)
        M.setz("d1", "path", G.flaeche, { d: pfad([O, P([1, 0]), P(z)]) + "Z", fill: C.a, "fill-opacity": 0.13, stroke: C.a, "stroke-width": 1.2, "stroke-opacity": 0.55, "stroke-linejoin": "round" });
        M.setz("d2", "path", G.flaeche, { d: pfad([O, P(w), P(res)]) + "Z", fill: C.g, "fill-opacity": 0.13, stroke: C.g, "stroke-width": 1.2, "stroke-opacity": 0.6, "stroke-linejoin": "round" });
        const E = Math.min(40, e1 * 0.62);
        sektor("wp", E + 20, arg(w), arg(w) + arg(z), C.a);
        sektor("wz", E, 0, arg(z), C.a);
        sektor("ww", E + 10, 0, arg(w), C.o);
      }
      if (mode === "conj") {
        M.setz("kreis", "circle", G.flaeche, { cx: O[0], cy: O[1], r: r1(abs(z) * e1), fill: "none", stroke: C.n, "stroke-width": 1.4, "stroke-dasharray": "3 5" });
        M.setz("spieg", "path", G.flaeche, { d: pfad([P(z), P(res)]), stroke: C.n, "stroke-width": 1.8, "stroke-dasharray": "5 5" });
        sektor("wz", 34, 0, arg(z), C.a);
        sektor("wk", 34, 0, -arg(z), C.g);
      }
      if (mode === "roots") {
        const r = Math.pow(abs(z), 1 / n), a = arg(z), pts = [];
        for (let k = 0; k < n; k++) { const t = (a + 2 * Math.PI * k) / n; pts.push(P([r * Math.cos(t), r * Math.sin(t)])); }
        M.setz("rk", "circle", G.flaeche, { cx: O[0], cy: O[1], r: r1(r * e1), fill: "none", stroke: C.g, "stroke-width": 1.4, "stroke-dasharray": "3 4" });
        M.setz("rp", "path", G.flaeche, { d: pfad(pts) + "Z", fill: C.g, "fill-opacity": 0.12, stroke: C.g, "stroke-width": 1.8, "stroke-linejoin": "round" });
        sektor("rw", 40, a / n, (a + 2 * Math.PI) / n, C.o);
        const mid = (a + Math.PI) / n;
        M.text("rwt", G.text, O[0] + 58 * Math.cos(mid), O[1] - 58 * Math.sin(mid), fmt(360 / n, 1) + "°", { anchor: "middle", size: 14, color: C.o });
        pts.forEach((q, k) => { pfeil(M, "rs" + k, G.pfeil, O[0], O[1], q[0], q[1], C.g, 1.4, { op: 0.55 }); F.punkt(M, "rq" + k, G.pfeil, q[0], q[1], C.g, { r: 5 }); });
      }
      const zeig = [];
      if (mitW()) { pfeil(M, "w", G.pfeil, ...O, ...P(w), C.o, 3.2); zeig.push(["w", w, C.o]); strich(O, P(w), 1); }
      if (da) { pfeil(M, "r", G.pfeil, ...O, ...P(res), C.g, 3.8); zeig.push([mode === "sum" ? "z + w" : mode === "product" ? "z·w" : "z̄", res, C.g]); strich(O, P(res), 1); }
      if (mode === "roots") F.punkt(M, "zp", G.pfeil, ...P(z), C.a, { r: 5 }); else { pfeil(M, "z", G.pfeil, ...O, ...P(z), C.a, 3.2); strich(O, P(z), 1); }
      zeig.push(["z", z, C.a]);
      zeig.forEach((q) => { const c = P(q[1]); hind.push([c[0], c[1], 5]); });
      zeig.reverse().forEach(([str, c, farbe]) => {
        const q = P(c), l = Math.max(1, Math.hypot(q[0] - O[0], q[1] - O[1])), ux = (q[0] - O[0]) / l, uy = (q[1] - O[1]) / l, d = ctx.anim ? 18 : 25, cands = [];
        [0, 0.6, -0.6, 1.2, -1.2, 2, -2].forEach((wk) => { const vx = ux * Math.cos(wk) - uy * Math.sin(wk), vy = ux * Math.sin(wk) + uy * Math.cos(wk); cands.push([vx * d, vy * d, vx > 0.35 ? "start" : vx < -0.35 ? "end" : "middle"]); });
        const o = F.platz(mem, str, q[0], q[1], F.breite(str, 18), 20, cands, hind, belegt, [6, 6, S - 6, S - 6]);
        M.text("t" + str, G.text, o.x, o.y, str, { anchor: o.anchor, size: 18, color: farbe });
      });
      M.ende();
      if (!ctx.anim) { gz.setz(...P(z)); gw.setz(...P(w)); gw.zeig(mitW()); }
      const m = LW.math, f2 = (v, d) => fmt(v, d).replace(",", "{,}");
      let html = m("z = " + cs(z)) + ", " + m("|z| = " + f2(abs(z), 3)) + ", Winkel " + fmt(deg(arg(z)), 1) + "°";
      if (mode === "sum") html += "<br>" + m("z + w = " + cs(res)) + ": komponentenweise, wie Vektoren";
      if (mode === "product") html += "<br>" + m("w = " + cs(w)) + ", " + m("|w| = " + f2(abs(w), 3)) + ", Winkel " + fmt(deg(arg(w)), 1) + "°<br>" + m("z \\cdot w = " + cs(res)) + ": Betrag " + m(f2(abs(z), 2) + " \\cdot " + f2(abs(w), 2) + " = " + f2(abs(res), 2)) + ", Winkel " + fmt(deg(arg(res)), 1) + "°";
      if (mode === "conj") html += "<br>" + m("\\bar z = " + cs(res)) + ", " + m("z \\cdot \\bar z = |z|^2 = " + f2(abs(z) * abs(z), 3));
      if (mode === "roots") html += "<br>Die " + n + " Lösungen von " + m("x^{" + n + "} = z") + " liegen auf dem Kreis mit Radius " + fmt(Math.pow(abs(z), 1 / n), 3) + (n > 2 ? " und bilden ein regelmäßiges " + n + "-Eck." : ".");
      out.set(html);
      return { zx: z[0], zy: z[1], wx: w[0], wy: w[1], r: abs(z), phi: deg(arg(z)), rx: res ? res[0] : NaN, ry: res ? res[1] : NaN, n };
    }
    paint();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { mem.clear(); paint(); });
    const neu = F.buendel(ctx, paint);
    return {
      check: (goal) => F.ziel(goal, paint()),
      solve(goal) { const s = goal && goal.solve; if (s) { if (s.z) z = s.z.slice(); if (s.w) w = s.w.slice(); if (s.n) { n = s.n; if (sN) sN.set(n); } paint(); } },
      getVar: (k) => ({ zx: z[0], zy: z[1], wx: w[0], wy: w[1], n })[k],
      setVar(k, v) { if (k === "zx") z[0] = v; if (k === "zy") z[1] = v; if (k === "wx") w[0] = v; if (k === "wy") w[1] = v; if (k === "n") { n = Math.round(v); if (sN) sN.set(n); } neu(); },
      act(name, a) { if (name === "mode") { mode = a; paint(); } },
      lock() { locked = true; if (sN) sN.disable(true); },
    };
  });

  // ------------------------------------------------------------------ unit balls

  F.fuer("unitball", function (host, p, ctx) {
    const S = 340, Rg = 1.6, svg = F.blatt(host, S, S, "Einheitskugeln verschiedener Normen", 420), x = K.scale(-Rg, Rg, 12, S - 12), y = K.scale(-Rg, Rg, S - 12, 12);
    const G = {};
    ["achse", "kugel", "strahl", "text"].forEach((n) => { G[n] = K.svg("g", null, svg); });
    [-1, 1].forEach((t) => {
      K.svg("path", { d: "M" + r1(x(t)) + ",10V" + (S - 10) + "M10," + r1(y(t)) + "H" + (S - 10), class: "grid" }, G.achse);
      K.text(G.achse, x(t) + (t > 0 ? 9 : -10), y(0) + 13, fmt(t, 0), "ft-tick");
      K.text(G.achse, x(0) + 11, y(t) + (t > 0 ? -9 : 10), fmt(t, 0), "ft-tick");
    });
    F.achse(G.achse, 8, y(0), S - 8, y(0));
    F.achse(G.achse, x(0), S - 8, x(0), 8);
    let v = (p.point || [0.6, 0.5]).slice(), pp = p.p || 3, locked = false;
    const arten = (p.norms || ["1", "2", "inf"]).slice(), FARBE = { 1: C.o, 2: C.a, inf: C.g, p: C.t };
    const M = F.knoten(), mem = new Map(), out = F.ablesen(host);
    let sP = null;
    if (p.pSlider) sP = K.slider(host, { label: "p", min: 1, max: 10, step: 0.1, value: pp, format: (t) => fmt(t, 1), onInput: (t) => { pp = t; paint(); ctx.changed(); } });
    const gr = F.griff(svg, C.l, "xy");
    if (ctx.anim) { gr.benutzt(); gr.hit.style.display = "none"; svg.__box.classList.remove("zieht"); }
    K.drag(svg, gr.hit, (q) => { if (locked) return; gr.benutzt(); v = [K.clamp(K.snap(x.inv(q.x), 0.02), -Rg, Rg), K.clamp(K.snap(y.inv(q.y), 0.02), -Rg, Rg)]; paint(); ctx.changed(); });
    const norm = (u, q) => (q === "inf" ? Math.max(Math.abs(u[0]), Math.abs(u[1])) : Math.pow(Math.pow(Math.abs(u[0]), q) + Math.pow(Math.abs(u[1]), q), 1 / q));
    const rand = (q) => { const pts = []; for (let i = 0; i < 200; i++) { const t = (i / 200) * 2 * Math.PI, d = [Math.cos(t), Math.sin(t)], r = 1 / norm(d, q); pts.push([x(d[0] * r), y(d[1] * r)]); } return pfad(pts) + "Z"; };
    const RAND = {};
    arten.forEach((q) => { RAND[q] = rand(q === "inf" ? "inf" : +q); });
    const TEXT = { inf: ["∥v∥_∞ = 1", -0.98, -1.13, "start"], 2: ["∥v∥₂", -0.86, 0.87, "middle"], 1: ["∥v∥₁", -0.34, -0.3, "middle"] };
    function paint() {
      M.beginn();
      const liste = arten.slice().sort((a, b) => (a === "inf" ? -1 : b === "inf" ? 1 : b - a));
      liste.forEach((q) => {
        M.setz("f" + q, "path", G.kugel, { d: RAND[q], fill: FARBE[q], "fill-opacity": 0.09 });
        M.setz("k" + q, "path", G.kugel, { d: RAND[q], fill: "none", stroke: FARBE[q], "stroke-width": 2.6, "stroke-linejoin": "round" });
        const t = TEXT[q];
        if (t) M.text("t" + q, G.text, x(t[1]), y(t[2]), t[0], { anchor: t[3], size: 15, color: FARBE[q] });
      });
      if (p.pSlider) M.setz("kp", "path", G.kugel, { d: rand(pp), fill: "none", stroke: FARBE.p, "stroke-width": 3.4, "stroke-linejoin": "round", "stroke-dasharray": "9 5" });
      const l = Math.hypot(v[0], v[1]);
      if (l > 0.02) {
        const f = Rg / norm(v, "inf");
        M.setz("fern", "path", G.strahl, { d: pfad([[x(v[0]), y(v[1])], [x(v[0] * f), y(v[1] * f)]]), stroke: C.n, "stroke-width": 1.4, "stroke-dasharray": "3 5" });
        pfeil(M, "v", G.strahl, x(0), y(0), x(v[0]), y(v[1]), C.l, 2.8);
        // where the ray leaves each ball: the norm says how far beyond (or before) that point v lies
        liste.concat(p.pSlider ? ["p"] : []).forEach((q) => { const e = 1 / norm(v, q === "inf" ? "inf" : q === "p" ? pp : +q); F.punkt(M, "s" + q, G.strahl, x(v[0] * e), y(v[1] * e), FARBE[q], { r: 4, hof: false, hohl: true }); });
      }
      const o = F.platz(mem, "v", x(v[0]), y(v[1]), 12, 18, [[18, -14, "start"], [18, 16, "start"], [-18, -14, "end"], [-18, 16, "end"], [0, -24, "middle"]], [], [], [6, 6, S - 6, S - 6]);
      M.text("vt", G.text, o.x, o.y, "v", { anchor: o.anchor, size: 18 });
      M.ende();
      gr.setz(x(v[0]), y(v[1]));
      const n1 = norm(v, 1), n2 = norm(v, 2), ni = norm(v, "inf"), np = norm(v, pp), z = (t) => fmt(t, 2).replace(",", "{,}").replace("−", "-");
      const teil = (tex, w, c) => '<span style="color:' + c + ';white-space:nowrap" class="fein-farbe">' + LW.math(tex + " = " + z(w)) + "</span>";
      out.set(LW.math("v = (" + z(v[0]) + " \\mid " + z(v[1]) + ")") + " &nbsp; " + [["\\|v\\|_1", n1, 1], ["\\|v\\|_2", n2, 2], ["\\|v\\|_\\infty", ni, "inf"]].map(([t, w, q]) => teil(t, w, FARBE[q])).join(" &nbsp; ") + (p.pSlider ? " &nbsp; " + teil("\\|v\\|_p", np, FARBE.p) : ""));
      return { x: v[0], y: v[1], n1, n2, ninf: ni, np, p: pp };
    }
    paint();
    const neu = F.buendel(ctx, paint);
    return {
      check: (goal) => F.ziel(goal, paint()),
      solve(goal) { const s = goal && goal.solve; if (s && s.point) { v = s.point.slice(); paint(); } },
      getVar: (k) => ({ px: v[0], py: v[1], p: pp })[k],
      setVar(k, w) { if (k === "px") v[0] = w; if (k === "py") v[1] = w; if (k === "p") { pp = w; if (sP) sP.set(w); } neu(); },
      lock() { locked = true; if (sP) sP.disable(true); },
    };
  });

  // ------------------------------------------------------------------ induction: dominoes that touch

  F.fuer("induction", function (host, p, ctx) {
    const N = p.n || 8, mehr = 3, W = 360, H = 176, yB = 128, d = 10, h = 62, gap = (W - 62) / N, svg = F.blatt(host, W, H, "Reihe von Dominosteinen, jeder steht für eine Aussage");
    svg.__defs = K.svg("defs", null, svg);
    const blende = F.id("b"), lg = K.svg("linearGradient", { id: blende + "v", x1: 0, x2: 1, y1: 0, y2: 0 }, svg.__defs);
    [[0, 1], [0.9, 1], [1, 0]].forEach(([o, s]) => K.svg("stop", { offset: o, "stop-color": "white", "stop-opacity": s }, lg));
    K.svg("rect", { x: 0, y: 0, width: W, height: H, fill: "url(#" + blende + "v)" }, K.svg("mask", { id: blende }, svg.__defs));
    const buehne = K.svg("g", { mask: "url(#" + blende + ")" }, svg);
    K.svg("path", { d: "M0," + yB + "H" + W, class: "achse" }, buehne);
    K.svg("rect", { x: 0, y: yB, width: W, height: 12, fill: F.verlauf(svg, "var(--label)", 0.09, 0, yB, yB + 12) }, buehne);
    const hand = K.svg("g", { class: "weich" }, svg), wand = K.svg("g", { class: "weich" }, buehne);
    K.svg("path", { d: "M4," + (yB - h + 8) + "h15m-6,-5.5l6.5,5.5l-6.5,5.5", fill: "none", stroke: C.o, "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }, hand);
    const wandP = K.svg("path", { stroke: C.r, "stroke-width": 3, "stroke-linecap": "round", "stroke-dasharray": "5 5" }, wand);
    const steine = [];
    for (let k = 0; k < N + mehr; k++) {
      const g = K.svg("g", null, buehne), cx = 36 + k * gap;
      // drawn around the corner it turns on: front, top edge, light
      K.svg("rect", { x: -d, y: -h, width: d, height: h, rx: 2.4, fill: C.a }, g);
      K.svg("rect", { x: -d, y: -h, width: 3.2, height: h, rx: 1.6, fill: "#fff", opacity: 0.28 }, g);
      K.svg("path", { d: "M" + (-d + 2) + "," + -h / 2 + "h" + (d - 4), stroke: "var(--blatt)", "stroke-width": 1.4, opacity: 0.7 }, g);
      let text = null, haken = null;
      if (k < N) {
        text = F.satz(svg, cx - d / 2, yB + 22, "A(" + (k + 1) + ")", { size: 13, halo: false, color: "var(--label-2)" });
        haken = K.svg("path", { d: "M" + r1(cx - d / 2 - 4.5) + "," + (yB + 37) + "l3.4,3.6l6,-7", fill: "none", stroke: C.g, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", class: "weich" }, svg);
        haken.style.opacity = 0;
      }
      steine.push({ g, cx, w: 0, text, haken });
    }
    let ia = p.ia !== false, bruch = p.breakAt || 0;
    const controls = LW.el("div", { class: "w-btns" });
    if (!ctx.anim) host.append(controls);
    const iaB = K.button(controls, "", () => { ia = !ia; reset(); ctx.changed(); }), isB = K.button(controls, "", () => { bruch = bruch ? 0 : Math.max(2, Math.floor(N / 2)); reset(); ctx.changed(); });
    K.button(controls, "Anstoßen", () => { run(); ctx.changed(); }).classList.add("on");
    const out = F.ablesen(host);
    let raf = 0, uhr = 0;
    const RAD = Math.PI / 180;
    /** Largest angle at which stone k still rests against what stands in front of it. */
    function anschlag(k) {
      const s = steine[k], n = steine[k + 1];
      if (bruch && k === bruch - 1) return Math.asin(K.clamp((wandX() - s.cx) / h, 0, 1)) / RAD;
      if (!n) return 90;
      const px = n.cx - s.cx, a = n.w * RAD, lx = px - d * Math.cos(a), ly = d * Math.sin(a);
      // left face of the next stone: through (lx, ly) in direction (sin a, cos a), heights upwards
      for (let g = 0; g <= 90; g += 0.5) { const q = g * RAD, ex = h * Math.sin(q), ey = h * Math.cos(q); if ((ex - lx) * Math.cos(a) - (ey - ly) * Math.sin(a) > 0 && (ex - lx) * Math.sin(a) + (ey - ly) * Math.cos(a) > 0) return Math.max(0, g - 0.5); }
      return 90;
    }
    const wandX = () => (bruch ? (steine[bruch - 1].cx + steine[bruch].cx - d) / 2 + 3 : 0);
    const faellt = (k) => ia && (!bruch || k < bruch);
    const TR = Math.asin((gap - d) / h) / RAD, MS = 175; // angle and time until a stone meets the next one
    function lage(t) {
      for (let k = steine.length - 1; k >= 0; k--) {
        const q = t - k * MS;
        steine[k].w = !faellt(k) || q <= 0 ? 0 : Math.min(anschlag(k), TR * Math.pow(q / MS, 2));
      }
      zeichne();
    }
    function zeichne() {
      steine.forEach((s, k) => {
        s.g.setAttribute("transform", "translate(" + r1(s.cx) + "," + yB + ") rotate(" + r1(s.w) + ")");
        if (s.haken) s.haken.style.opacity = s.w > 8 ? 1 : 0;
      });
    }
    function reset() {
      cancelAnimationFrame(raf); clearTimeout(uhr); raf = uhr = 0;
      steine.forEach((s) => { s.w = 0; });
      iaB.textContent = ia ? "Induktionsanfang: gilt" : "Induktionsanfang: fehlt";
      isB.textContent = bruch ? "Induktionsschritt: bricht bei " + bruch + " → " + (bruch + 1) : "Induktionsschritt: gilt immer";
      hand.style.opacity = ia ? 1 : 0;
      wand.style.opacity = bruch ? 1 : 0;
      if (bruch) wandP.setAttribute("d", "M" + r1(wandX()) + "," + (yB - h - 16) + "V" + yB);
      zeichne();
      out.set(ia ? (bruch ? "Der Schritt von A(" + bruch + ") nach A(" + (bruch + 1) + ") fehlt." : "Anfang und Schritt gelten.") : "Ohne Anfang fällt kein Stein, egal wie gut der Schritt ist.");
    }
    function run() {
      reset();
      if (!ia) { out.set("Ohne Induktionsanfang fällt der erste Stein nicht. Die Aussage ist für kein n bewiesen."); return; }
      const letzte = bruch || steine.length, dauer = (letzte + 3) * MS;
      let fertig = false;
      const schluss = () => {
        if (fertig) return;
        fertig = true;
        cancelAnimationFrame(raf); clearTimeout(uhr);
        lage(1e6);
        out.set(!bruch ? "<b>Alle Steine fallen.</b> Für jedes n gilt A(n), auch weit über die gezeigten hinaus." : "<b>Nur A(1) bis A(" + bruch + ") fallen.</b> Ab A(" + (bruch + 1) + ") ist nichts bewiesen.");
      };
      if (LW.reduceMotion()) { schluss(); return; }
      const t0 = performance.now();
      const bild = (now) => { if (fertig) return; const t = now - t0; if (t >= dauer) { schluss(); return; } lage(Math.max(0, t)); raf = requestAnimationFrame(bild); };
      raf = requestAnimationFrame(bild);
      uhr = setTimeout(schluss, dauer + 500);
    }
    reset();
    return {
      act(name, arg) {
        if (name === "ia") { ia = !!arg; reset(); }
        if (name === "break") { bruch = arg ? Math.max(1, Math.min(N - 1, arg)) : 0; reset(); }
        if (name === "run") run();
        if (name === "reset") reset();
      },
    };
  });

  // ------------------------------------------------------------------ figures that keep their own drawing and get the sheet

  ["index-raster", "metrik-folgen", "rekursion"].forEach((name) => {
    const alt = LW.widgets[name];
    if (!alt) return;
    F.fuer(name, function (host, p, ctx) {
      F.stil();
      const inst = alt.mount(host, p, ctx) || {}, box = LW.el("div", { class: "fein fein-huelle" }), bild = host.firstElementChild;
      if (bild) { host.insertBefore(box, bild); box.append(bild); }
      if (name !== "index-raster" || !inst.setVar) return inst;
      // a newly marked column fades in
      const setVar = inst.setVar;
      return Object.assign({}, inst, {
        setVar(k, v) {
          const vor = k === "mark" ? (inst.getVar("mark") || []).slice() : [];
          setVar(k, v);
          if (k !== "mark") return;
          const marken = box.querySelectorAll('rect[stroke="var(--accent-text)"]');
          (inst.getVar("mark") || []).forEach((i, j) => { if (vor.indexOf(i) < 0 && marken[j]) marken[j].classList.add("fein-neu"); });
        },
      });
    });
  });
})();
