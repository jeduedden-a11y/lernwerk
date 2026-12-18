/* Figure of the guided proofs: the recursion a_{n+1} = f(a_n) as a cobweb staircase between the graph of f and the
 * diagonal y = x, with a column of the reached terms beside the plot (Aufgabe 7.3 (i), Heron).
 * No controls and no motion of its own: the proof driver (gangFigure in lw.js) jumps or tweens the variables, and every
 * setVar repaints the scene from values computed once at mount (terms, graph, fixed point).
 *
 * params:    f (expression in x), x0 (a1, default 1), xmin, xmax, ymin, ymax (window, default 0, 3, 0, 3),
 *            k (initial number of steps, default 0), kMax (default 12), name (symbol of the terms, default "a"),
 *            schranke (initial bound, default 0 = off), schrankeText (label of the bound, default the number),
 *            fix (initial flag, default 0), fixText (label of the fixed point, default "a")
 * variables: k (steps drawn, fractional, clamped to 0..kMax; the fraction t of the next step draws its vertical part
 *            while t <= 0.5, then its horizontal part), schranke (height of the bound; 0 or non-finite = off),
 *            fix (fixed point marked when >= 0.5)
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;
  let uid = 0;

  // layout in viewBox units: square plot at the left, column of the terms at the right
  const W = 360, H = 180;
  const PL = 36, PR = 188, PT = 10, PB = 162;
  const COL_X = 212, ROW_Y0 = 22, ROW_DY = 17, ROWS_MAX = 7, LEGEND_Y = 156;
  const SAMPLES = 160;

  /** Unicode subscript digits for SVG text: sub(12) = "₁₂". */
  const sub = (n) => String(n).replace(/[0-9]/g, (d) => String.fromCharCode(0x2080 + Number(d)));
  /** Subscript digits back to plain digits, for the aria-label. */
  const plain = (s) => String(s).replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
  /** A coordinate for an attribute: two decimals, far values pulled in (the plot is clipped, its segments are
   *  axis-parallel or short, so pulling in changes nothing visible). */
  const q = (u) => Math.round(K.clamp(u, -2000, 2000) * 100) / 100;

  /** A number from a param or a setVar value: number, boolean, numeric string or expression ("sqrt(2)"); else NaN. */
  function toNum(v) {
    if (typeof v === "number") return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v);
      if (isFinite(n)) return n;
      try { const e = LW.expr(v)({}); return typeof e === "number" ? e : NaN; } catch (err) { return NaN; }
    }
    return NaN;
  }
  const num = (v, d) => { const n = toNum(v); return isFinite(n) ? n : d; };
  const strOf = (v) => (typeof v === "string" && v.trim() !== "" ? v : typeof v === "number" && isFinite(v) ? String(v) : null);
  /** A usable window [a, b]: finite, increasing and not degenerate (K.ticks has to be able to step through it). */
  const okRange = (a, b) => b > a && isFinite(b - a) && b - a >= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

  LW.widget("rekursion", {
    mount(host, p, ctx) {
      const P = p && typeof p === "object" ? p : {};
      const compile = ctx && typeof ctx.expr === "function" ? ctx.expr : LW.expr;

      // ---- params, read once (p is the lesson's object and stays untouched)
      let xmin = num(P.xmin, 0), xmax = num(P.xmax, 3);
      if (!okRange(xmin, xmax)) { xmin = 0; xmax = 3; }
      let ymin = num(P.ymin, 0), ymax = num(P.ymax, 3);
      if (!okRange(ymin, ymax)) { ymin = 0; ymax = 3; }
      const x0 = num(P.x0, 1);
      const kMax = K.clamp(Math.round(num(P.kMax, 12)), 0, 100);
      const name = strOf(P.name) || "a";
      const sText = strOf(P.schrankeText);
      const fixText = strOf(P.fixText) || "a";

      let F = null;
      if ((typeof P.f === "string" && P.f.trim() !== "") || (typeof P.f === "number" && isFinite(P.f))) {
        try { F = compile(String(P.f)); } catch (e) { F = null; }
        if (typeof F !== "function") F = null;
      }
      /** f(x), or undefined where f is not defined (error, division by zero, overflow). */
      function fv(x) {
        if (!F || !isFinite(x)) return undefined;
        let y;
        try { y = F({ x: x }); } catch (e) { return undefined; }
        return typeof y === "number" && isFinite(y) ? y : undefined;
      }

      const sx = K.scale(xmin, xmax, PL, PR);
      const sy = K.scale(ymin, ymax, PB, PT);

      // ---- terms a_1 = x0, a_(j+1) = f(a_j), up to a_(kMax+1); they stop at the first undefined one
      const T = [x0];
      while (T.length <= kMax) {
        const b = fv(T[T.length - 1]);
        if (b === undefined) break;
        T.push(b);
      }

      // ---- graph of f: samples over [xmin, xmax], broken where f is undefined or leaves [ymin - span, ymax + span]
      const ySpan = ymax - ymin;
      const gx = [], gy = [];
      let graphD = "";
      if (F) {
        let pen = false;
        for (let i = 0; i <= SAMPLES; i++) {
          const xv = xmin + ((xmax - xmin) * i) / SAMPLES;
          let yv = fv(xv);
          if (yv !== undefined && (yv < ymin - ySpan || yv > ymax + ySpan)) yv = undefined;
          gx.push(xv);
          gy.push(yv);
          if (yv === undefined) { pen = false; continue; }
          graphD += (pen ? "L" : "M") + q(sx(xv)) + "," + q(sy(yv));
          pen = true;
        }
      }
      // label "f" where the graph first comes into the window (top left for Heron), on the free side of the graph:
      // above a falling graph (slope > 0 in screen coordinates), below a rising one
      let fLabel = null;
      for (let i = 0; i < gy.length && !fLabel; i++) {
        const yv = gy[i];
        if (yv === undefined || yv < ymin || yv > ymax) continue;
        const ex = sx(gx[i]), ey = sy(yv), yn = gy[i + 1];
        const slope = yn === undefined ? 0 : (sy(yn) - ey) / (sx(gx[i + 1]) - ex);
        fLabel = { x: Math.min(ex + 9, PR - 8), y: K.clamp(slope > 0 ? ey - 13 : ey + 13, PT + 8, PB - 8) };
      }

      // ---- diagonal y = x inside the window; its label sits above it, near the upper end
      const dLo = Math.max(xmin, ymin), dHi = Math.min(xmax, ymax);
      let diag = null, diagLabel = null;
      if (dHi > dLo) {
        diag = { x1: sx(dLo), y1: sy(dLo), x2: sx(dHi), y2: sy(dHi) };
        const len = Math.hypot(diag.x2 - diag.x1, diag.y2 - diag.y1);
        if (len >= 60) {
          const ux = (diag.x2 - diag.x1) / len, uy = (diag.y2 - diag.y1) / len; // towards the upper end
          const nx = uy, ny = -ux; // normal pointing to the upper left
          diagLabel = {
            x: K.clamp(diag.x2 - 30 * ux + 9 * nx, PL + 30, PR - 2),
            y: K.clamp(diag.y2 - 30 * uy + 9 * ny, PT + 8, PB - 8),
          };
        }
      }

      // ---- fixed point a* = f(a*): iterate from x0; failing that, a sign change of f(x) - x on [xmin, xmax], bisected
      const aStar = (function () {
        if (!F) return undefined;
        const lo = Math.min(xmin, ymin), hi = Math.max(xmax, ymax), wide = 100 * (hi - lo);
        const inWide = (v) => v >= lo - wide && v <= hi + wide;
        let v = x0, ok = inWide(v);
        for (let i = 0; ok && i < 200; i++) {
          const w = fv(v);
          if (w === undefined || !inWide(w)) ok = false;
          else v = w;
        }
        if (ok) { const w = fv(v); if (w !== undefined && Math.abs(w - v) < 1e-6) return v; }
        const gf = (x) => { const y = fv(x); return y === undefined ? undefined : y - x; };
        const N = 400;
        let xa = xmin, ga = gf(xa);
        if (ga !== undefined && Math.abs(ga) < 1e-6) return xa;
        for (let i = 1; i <= N; i++) {
          const xb = xmin + ((xmax - xmin) * i) / N, gb = gf(xb);
          if (gb !== undefined && Math.abs(gb) < 1e-6) return xb;
          if (ga !== undefined && gb !== undefined && (ga < 0) !== (gb < 0)) {
            let a = xa, b = xb, fa = ga;
            for (let it = 0; it < 80; it++) {
              const mid = (a + b) / 2, gm = gf(mid);
              if (gm === undefined) break;
              if (Math.abs(gm) < 1e-12) { a = mid; b = mid; break; }
              if ((gm < 0) === (fa < 0)) { a = mid; fa = gm; } else b = mid;
            }
            // a jump across zero (a pole) is no root: f(r) - r stays large there
            const r = (a + b) / 2, gr = gf(r);
            if (gr !== undefined && Math.abs(gr) < 1e-6) return r;
          }
          xa = xb;
          ga = gb;
        }
        return undefined;
      })();
      const fixIn = aStar !== undefined && aStar >= xmin && aStar <= xmax && aStar >= ymin && aStar <= ymax;

      const yTicks = K.ticks(ymin, ymax, 4);

      // ---- state: the driver's variables
      let k = K.clamp(num(P.k, 0), 0, kMax);
      let sch = num(P.schranke, 0);
      let fixV = K.clamp(num(P.fix, 0), 0, 1);

      const svg = K.root(host, W, H, "");
      uid += 1;
      const clipId = "lw-rekursion-clip-" + uid;
      const clip = K.svg("clipPath", { id: clipId }, K.svg("defs", null, svg));
      K.svg("rect", { x: PL, y: PT, width: PR - PL, height: PB - PT }, clip);
      const g = K.svg("g", null, svg);
      let ariaNow = null;

      const stroke = (color, width, dash) => ({ fill: "none", stroke: color, "stroke-width": width, "stroke-dasharray": dash || null });

      function paint() {
        K.clear(g);
        const m = Math.floor(k), t = k - m;
        const reached = Math.min(1 + m, T.length); // terms a_1 .. a_reached are reached
        const sOn = sch !== 0;
        const sY = sy(sch);
        const sIn = sOn && sch >= ymin && sch <= ymax;
        const sLabel = sText != null ? sText : K.fmt(sch, 2);
        const fixOn = fixV >= 0.5 && fixIn;

        // axes along the left and bottom edges, short ticks on the y axis
        K.svg("line", { x1: PL, y1: PT, x2: PL, y2: PB, class: "s-axis" }, g);
        K.svg("line", { x1: PL, y1: PB, x2: PR, y2: PB, class: "s-axis" }, g);
        yTicks.forEach((v) => K.svg("line", { x1: PL - 4, y1: q(sy(v)), x2: PL, y2: q(sy(v)), class: "s-axis" }, g));

        // ---- inside the plot, clipped: drop line, diagonal, bound, graph, staircase, dots, fixed point
        const plot = K.svg("g", { "clip-path": "url(#" + clipId + ")" }, g);
        const ax = q(sx(T[0])), ay = q(sy(T[0]));
        K.svg("line", Object.assign({ x1: ax, y1: ay, x2: ax, y2: PB }, stroke("var(--label-2)", 2, "2 3")), plot);
        if (diag) K.svg("line", Object.assign({ x1: q(diag.x1), y1: q(diag.y1), x2: q(diag.x2), y2: q(diag.y2) }, stroke("var(--label-2)", 2, "5 4")), plot);
        if (sOn) K.svg("line", Object.assign({ x1: PL, y1: q(sY), x2: PR, y2: q(sY) }, stroke("var(--green-text)", 2, "6 4")), plot);
        if (graphD) K.svg("path", Object.assign({ d: graphD, "stroke-linejoin": "round", "stroke-linecap": "round" }, stroke("var(--label)", 2)), plot);

        // staircase: step i runs from (a_i, a_i) up or down to (a_i, a_(i+1)) on the graph, then across to the diagonal
        const pts = [[T[0], T[0]]];
        for (let i = 1; i <= m && i < T.length; i++) pts.push([T[i - 1], T[i]], [T[i], T[i]]);
        if (t > 0 && m + 1 < T.length) {
          const a = T[m], b = T[m + 1];
          if (t <= 0.5) pts.push([a, a + 2 * t * (b - a)]);
          else pts.push([a, b], [a + (2 * t - 1) * (b - a), b]);
        }
        if (pts.length > 1) {
          const d = pts.map((pt, i) => (i ? "L" : "M") + q(sx(pt[0])) + "," + q(sy(pt[1]))).join("");
          K.svg("path", Object.assign({ d: d, "stroke-linejoin": "round", "stroke-linecap": "round" }, stroke("var(--accent-text)", 2)), plot);
        }
        for (let j = 1; j <= reached; j++) K.svg("circle", { cx: q(sx(T[j - 1])), cy: q(sy(T[j - 1])), r: 3, fill: "var(--accent-text)" }, plot);
        if (fixOn) {
          const fx = q(sx(aStar)), fy = q(sy(aStar));
          K.svg("circle", Object.assign({ cx: fx, cy: fy, r: 6.5 }, stroke("var(--accent-text)", 2)), plot);
          K.svg("circle", { cx: fx, cy: fy, r: 2.4, fill: "var(--accent-text)" }, plot);
        }

        // ---- labels, outside the clip
        // y ticks; a tick label closer than 12 units to the label of the bound gives way
        yTicks.forEach((v) => {
          const Y = sy(v);
          if (sIn && Math.abs(Y - sY) < 12) return;
          K.text(g, 30, q(Y), K.fmt(v, 2), "lw-fig-text", "end");
        });
        if (sIn) K.text(g, 30, q(sY), sLabel, "lw-fig-green", "end");

        // terms on the x axis: tick and label for a_1 .. a_3 once reached; a label too close to an earlier one is left out
        const placed = [];
        for (let j = 1; j <= Math.min(3, reached); j++) {
          const v = T[j - 1];
          if (v < xmin || v > xmax) continue;
          const X = q(sx(v));
          K.svg("line", { x1: X, y1: PB, x2: X, y2: PB + 5, stroke: "var(--label-2)", "stroke-width": 2 }, g);
          if (placed.some((u) => Math.abs(u - X) < 16)) continue;
          placed.push(X);
          K.text(g, X, 173, name + sub(j), "lw-fig-text", "middle");
        }

        if (diagLabel) K.text(g, q(diagLabel.x), q(diagLabel.y), "y = x", "lw-fig-text", "end");
        if (fLabel) K.text(g, q(fLabel.x), q(fLabel.y), "f", "lw-fig-strong", "start");
        if (fixOn) {
          // 10 right and 14 below the glyph; turned to the left or upwards only where it would run into the column or
          // under the plot
          const fx = sx(aStar), fy = sy(aStar);
          const left = fx + 10 + 7 * fixText.length > COL_X - 6;
          const ly = fy + 14 > PB - 4 ? fy - 14 : fy + 14;
          K.text(g, q(left ? fx - 10 : fx + 10), q(ly), fixText, "lw-fig-accent", left ? "end" : "start");
        }

        // ---- column of the reached terms; more than 7: a_1, a_2, a_3, a vertical ellipsis, the last three
        const rows = [];
        if (reached <= ROWS_MAX) for (let j = 1; j <= reached; j++) rows.push(j);
        else rows.push(1, 2, 3, 0, reached - 2, reached - 1, reached);
        rows.forEach((j, r) => {
          const y = ROW_Y0 + ROW_DY * r;
          if (!j) K.text(g, COL_X + 4, y, "⋮", "lw-fig-text", "middle");
          else K.text(g, COL_X, y, name + sub(j) + " = " + K.fmt(T[j - 1], 4), j === reached ? "lw-fig-strong" : "lw-fig-text", "start");
        });
        if (sOn) {
          K.svg("line", Object.assign({ x1: COL_X, y1: LEGEND_Y, x2: COL_X + 16, y2: LEGEND_Y }, stroke("var(--green-text)", 2, "6 4")), g);
          K.text(g, COL_X + 22, LEGEND_Y, (sText != null ? sText + " = " : "") + K.fmt(sch, 4), "lw-fig-green", "start");
        }

        // ---- aria-label: plain German, no subscript digits
        const nm = plain(name);
        const item = (j) => nm + j + " = " + K.fmt(T[j - 1], 4);
        let list = item(1);
        if (reached === 2) list += ", " + item(2);
        else if (reached === 3) list += ", " + item(2) + ", " + item(3);
        else if (reached > 3) list += ", " + item(2) + " und so weiter bis " + item(reached);
        let aria = "Treppe der Rekursion " + nm + " n plus 1 gleich f von " + nm + " n zwischen dem Graphen von f und der Diagonale." +
          " Erreicht: " + list + ".";
        if (sOn) aria += " Schranke " + plain(sLabel) + ".";
        if (fixOn) aria += " Fixpunkt " + plain(fixText) + ".";
        if (aria !== ariaNow) { svg.setAttribute("aria-label", aria); ariaNow = aria; }
      }

      /** setVar and mount never throw into the driver. */
      function repaint() {
        try { paint(); } catch (e) { /* the figure stays as far as it got */ }
      }
      repaint();

      return {
        getVar(key) {
          if (key === "k") return k;
          if (key === "schranke") return sch;
          if (key === "fix") return fixV;
          return undefined;
        },
        setVar(key, v) {
          if (key === "k") {
            const n = toNum(v);
            if (!isFinite(n)) return;
            k = K.clamp(n, 0, kMax);
          } else if (key === "schranke") {
            sch = num(v, 0);
          } else if (key === "fix") {
            fixV = K.clamp(num(v, 0), 0, 1);
          } else return;
          repaint();
        },
        act() {},
        lock() {},
      };
    },
  });
})();
