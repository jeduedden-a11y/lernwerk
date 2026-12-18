/* metrik-folgen: sequences in a metric space drawn in the plane, a limit point and its epsilon ball. The figure of the
 * guided proofs to Blatt 7, Aufgabe 1 (mode "paare") and Aufgabe 4 (v) => (i) (mode "ausreisser"). It has no controls:
 * every change arrives through setVar from the scenes of the proof, every motion from the driver's tweens.
 *
 *   paare       x_n -> x and a second sequence y_n with d(x_n, y_n) -> 0: filled points x_k, rings y_k, the pair
 *               segments, the detour y_n -> x_n -> x of the triangle inequality, the balls of radius eps and eps/2.
 *   ausreisser  a sequence z_n around the point z whose outliers keep leaving B_eps(z) and form a subsequence.
 *
 * params: modus       "paare" (default) | "ausreisser"
 *         spur        number of terms drawn, 3..16 (default 7 in paare, 12 in ausreisser)
 *         n           current index (default spur)
 *         eps         radius of the ball in units of the metric, 0..1.3 (default 0 in paare, 1 in ausreisser)
 *         ausreisser  outlier indices for mode ausreisser (default [2, 5, 9, 12]; indices above spur are dropped)
 *         paare (default 1), pfad, halb, dreieck, gesucht, zeige, teilfolge (default 0): initial flags
 *         N1, N2      initial thresholds (default 0 = off)
 * vars:   n           current index; fractional values are fine, the pair shown is round(n), clamped to 1..spur
 *         eps         radius of the ball; fractional, the ball grows with it
 *         paare       pair segments x_k y_k
 *         pfad        path x_1, x_2, ..., x_spur, x
 *         halb        inner ball of radius eps/2 (both modes)
 *         dreieck     the legs y_n x_n and x_n x of the current pair
 *         gesucht     the sought distance from y_n to x, dashed
 *         N1, N2      thresholds, rounded, 0 = off: x_k with k >= N1 and the pair segments with k >= N2 turn green,
 *                     the rings y_k with k >= max(N1, N2) once both are set and n has reached max(N1, N2)
 *         zeige       outliers red and named, the other terms smaller and grey (ausreisser)
 *         teilfolge   path through the outliers in index order (ausreisser)
 *         Flags are on at >= 0.5. Mode ausreisser shows only eps, halb, zeige and teilfolge; mode paare ignores zeige
 *         and teilfolge. getVar of an unknown name returns undefined, setVar ignores it.
 * act, check and lock are no-ops: nobody taps this figure.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  const W = 360, H = 176;
  const DEG = Math.PI / 180;
  const EPS_MAX = 1.3;
  const INK = "var(--label)", INK2 = "var(--label-2)", ACC = "var(--accent-text)", SOFT = "var(--accent-soft)";
  const GREEN = "var(--green-text)", RED = "var(--gang-red, var(--red))", PAPER = "var(--card-solid)";
  const FLAGS = ["paare", "pfad", "halb", "dreieck", "gesucht", "zeige", "teilfolge"];
  const VARS = ["n", "eps", "N1", "N2"].concat(FLAGS);

  // Mode paare, k = 1..7: r = d(x_k, x) and s = d(y_k, x_k) in units of the metric, the angle of x_k around x in
  // degrees (SVG coordinates, y pointing down). The thresholds of the proof rest on these numbers:
  // r_3 >= 1/2 > r_4 (N1 = 4 is sharp), s_4 >= 1/2 > s_5 (N2 = 5 is sharp), d(y_3, x) = 1.117 > 1.
  const PAARE = [[2.30, 1.15, 200], [1.45, 0.95, 206], [0.78, 0.80, 212], [0.44, 0.62, 218], [0.27, 0.38, 224],
    [0.16, 0.22, 230], [0.10, 0.13, 236]];
  // Mode ausreisser: distances of the ordinary terms from z; offsets and angles of the outliers around their point w.
  const NAH = [0.86, 0.66, 0.50, 0.38, 0.28, 0.20, 0.14, 0.10];
  const FERN = [0.62, 0.40, 0.24, 0.13];
  const FERN_WINKEL = [200, 115, 20, -80];

  const SUBS = "₀₁₂₃₄₅₆₇₈₉";
  const sub = (n) => String(n).replace(/[0-9]/g, (d) => SUBS[+d]);

  /** Numbers, numeric strings and booleans as a number; anything else NaN. */
  function num(v) {
    if (typeof v === "number") return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    if (typeof v === "string" && v.trim() !== "") return Number(v);
    return NaN;
  }
  const pick = (v, lo, hi, def) => { const x = num(v); return Number.isFinite(x) ? K.clamp(x, lo, hi) : def; };
  const on = (v) => v >= 0.5;

  /** Always two decimals, German comma and true minus as in K.fmt: 0.8 gives "0,80". */
  function f2(v) {
    const s = K.fmt(v, 2);
    if (!Number.isFinite(v)) return s;
    const i = s.indexOf(",");
    return i < 0 ? s + ",00" : s.length - i === 2 ? s + "0" : s;
  }
  const polyPoints = (list) => list.map((q) => q[0].toFixed(2) + "," + q[1].toFixed(2)).join(" ");
  function seg(g, a, b, color, width, dash) {
    return K.svg("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: color, "stroke-width": width, "stroke-dasharray": dash || null }, g);
  }

  LW.widget("metrik-folgen", {
    mount(host, params) {
      const p = params || {};
      const aus = p.modus === "ausreisser";
      const R = aus ? 58 : 60;
      const C = aus ? [160, 90] : [232, 88];
      const spur = Math.round(pick(p.spur, 3, 16, aus ? 12 : 7));
      const st = {
        n: pick(p.n, 1, spur, spur),
        eps: pick(p.eps, 0, EPS_MAX, aus ? 1 : 0),
        N1: Math.round(pick(p.N1, 0, 999, 0)),
        N2: Math.round(pick(p.N2, 0, 999, 0)),
      };
      FLAGS.forEach((f) => { st[f] = pick(p[f], 0, 1, f === "paare" ? 1 : 0); });
      const outl = [];
      (Array.isArray(p.ausreisser) ? p.ausreisser : [2, 5, 9, 12]).forEach((v) => {
        const i = Math.round(num(v));
        if (i >= 1 && i <= spur && outl.indexOf(i) < 0) outl.push(i);
      });
      outl.sort((a, b) => a - b);

      // mode paare: x_k = C + R r_k (cos t, sin t), y_k = x_k + R s_k (sin t, -cos t), so d(y_k, x) = sqrt(r_k² + s_k²)
      const pairs = [];
      if (!aus) {
        for (let k = 1; k <= spur; k++) {
          const row = k <= 7 ? PAARE[k - 1] : [0.10 * Math.pow(0.62, k - 7), 0.13 * Math.pow(0.6, k - 7), 236 + 6 * (k - 7)];
          const r = row[0], s = row[1], t = row[2] * DEG, c = Math.cos(t), sn = Math.sin(t);
          const x = [C[0] + R * r * c, C[1] + R * r * sn];
          pairs.push({ k, r, s, d: Math.hypot(r, s), x, y: [x[0] + R * s * sn, x[1] - R * s * c] });
        }
      }
      // mode ausreisser: the j-th ordinary term spirals into z, the j-th outlier gathers around w, at least 1.2 R from z
      const terms = [];
      if (aus) {
        const w = [C[0] + R * 1.70, C[1] - R * 0.42];
        let jn = 0, jo = 0;
        for (let i = 1; i <= spur; i++) {
          if (outl.indexOf(i) >= 0) {
            jo += 1;
            const rho = jo <= 4 ? FERN[jo - 1] : 0.13 * Math.pow(0.6, jo - 4);
            const a = (jo <= 4 ? FERN_WINKEL[jo - 1] : -80 - 95 * (jo - 4)) * DEG;
            terms.push({ i, out: true, z: [w[0] + R * rho * Math.cos(a), w[1] + R * rho * Math.sin(a)] });
          } else {
            jn += 1;
            const r = jn <= 8 ? NAH[jn - 1] : 0.10 * Math.pow(0.7, jn - 8);
            const a = (160 + 70 * (jn - 1)) * DEG;
            terms.push({ i, out: false, z: [C[0] + R * r * Math.cos(a), C[1] + R * r * Math.sin(a)] });
          }
        }
      }

      const svg = K.root(host, W, H, aus ? "Folge und Kugel" : "Zwei Folgen");
      const g = K.svg("g", null, svg);
      const out = K.readout(host);
      out.el.removeAttribute("aria-live");
      out.el.classList.add("lw-fig-readout");

      /** The open ball of radius eps (dashed rim) and the inner ball of radius eps/2; true when the ball is drawn. */
      function balls() {
        const rad = st.eps * R;
        const labels = [];
        if (rad > 1) {
          const ux = Math.cos(-40 * DEG), uy = Math.sin(-40 * DEG);
          K.svg("circle", { cx: C[0], cy: C[1], r: rad, fill: SOFT, stroke: ACC, "stroke-width": 2, "stroke-dasharray": "6 5" }, g);
          seg(g, C, [C[0] + rad * ux, C[1] + rad * uy], ACC, 2);
          // 9 units beside the middle of the radius, on the free side: upper left in mode paare (on the lower right the
          // label would cross the name x while the ball grows), lower right in mode ausreisser (the upper left holds z_4)
          const side = aus ? 1 : -1;
          if (rad >= 18) labels.push([C[0] + (rad / 2) * ux - side * 9 * uy, C[1] + (rad / 2) * uy + side * 9 * ux, "ε", "middle"]);
        }
        if (on(st.halb) && st.eps > 0) {
          const h = rad / 2, vx = Math.cos(40 * DEG), vy = Math.sin(40 * DEG);
          K.svg("circle", { cx: C[0], cy: C[1], r: h, fill: SOFT, stroke: ACC, "stroke-width": 2, "stroke-dasharray": "2 4" }, g);
          seg(g, C, [C[0] + h * vx, C[1] + h * vy], ACC, 2);
          labels.push([C[0] + (h + 5) * vx, C[1] + (h + 5) * vy, "ε/2", "start"]);
        }
        // labels after both rims: at eps = 1 the label of eps sits on the inner rim and has to stay readable
        labels.forEach((l) => K.text(g, l[0], l[1], l[2], "lw-fig-accent", l[3]));
        return rad > 1;
      }
      /** The target glyph of the proof chain at the limit point, with its name. */
      function target(name) {
        K.svg("circle", { cx: C[0], cy: C[1], r: 6.5, fill: "none", stroke: ACC, "stroke-width": 2 }, g);
        K.svg("circle", { cx: C[0], cy: C[1], r: 2.4, fill: ACC }, g);
        K.text(g, C[0] + 11, C[1] + 1, name, "lw-fig-strong", "start");
      }

      function paintPaare(cur) {
        const N1 = st.N1, N2 = st.N2, top = Math.max(N1, N2);
        const allIn = N1 > 0 && N2 > 0 && cur >= top;
        const P = pairs[cur - 1];
        const ball = balls();
        if (on(st.pfad)) {
          K.svg("polyline", { points: polyPoints(pairs.map((q) => q.x).concat([C])), fill: "none", stroke: INK2, "stroke-width": 2, "stroke-linejoin": "round" }, g);
        }
        if (on(st.paare)) pairs.forEach((q) => { if (q.k !== cur) seg(g, q.x, q.y, N2 > 0 && q.k >= N2 ? GREEN : INK2, 2); });
        const nearCol = N2 > 0 && cur >= N2 ? GREEN : INK;
        if (on(st.dreieck)) {
          seg(g, P.y, P.x, nearCol, 2.5);
          seg(g, P.x, C, N1 > 0 && cur >= N1 ? GREEN : INK, 2.5);
        } else if (on(st.paare)) seg(g, P.x, P.y, nearCol, 2.5);
        if (on(st.gesucht)) seg(g, P.y, C, ACC, 2, "5 4");
        const pair = (q, now) => {
          const r = now ? 5.5 : 4;
          K.svg("circle", { cx: q.x[0], cy: q.x[1], r, fill: N1 > 0 && q.k >= N1 ? GREEN : now ? INK : INK2 }, g);
          K.svg("circle", { cx: q.y[0], cy: q.y[1], r, fill: PAPER, stroke: allIn && q.k >= top ? GREEN : now ? INK : INK2, "stroke-width": 2 }, g);
        };
        pairs.forEach((q) => { if (q.k !== cur) pair(q, false); });
        pair(P, true);
        target("x");
        K.text(g, P.x[0], P.x[1] - 11, "x" + sub(cur), "lw-fig-strong", "middle");
        K.text(g, P.y[0], P.y[1] + 15, "y" + sub(cur), "lw-fig-strong", "middle");

        const parts = ["n = <b>" + cur + "</b>"];
        if (st.eps > 0) parts.push("ε = <b>" + K.fmt(st.eps, 2) + "</b>");
        if (on(st.dreieck)) parts.push("d(y<sub>" + cur + "</sub>, x) = <b>" + f2(P.d) + "</b> ≤ <b>" + f2(P.s) + "</b> + <b>" + f2(P.r) + "</b>");
        else if (on(st.gesucht)) parts.push("d(y<sub>" + cur + "</sub>, x) = <b>" + f2(P.d) + "</b>");
        else if (on(st.paare)) parts.push("d(x<sub>" + cur + "</sub>, y<sub>" + cur + "</sub>) = <b>" + f2(P.s) + "</b>");
        if (N1 > 0) parts.push("N<sub>1</sub> = <b>" + N1 + "</b>");
        if (N2 > 0) parts.push("N<sub>2</sub> = <b>" + N2 + "</b>");
        out.set(parts.join(" · "));

        let a = "Zwei Folgen in der Ebene: x1 bis x" + spur + " als Punkte, y1 bis y" + spur + " als Ringe, Grenzwert x. Aktuell n = " + cur;
        if (on(st.dreieck)) a += ", Abstand y" + cur + " zu x: " + f2(P.d) + ", höchstens " + f2(P.s) + " plus " + f2(P.r) + ".";
        else if (on(st.gesucht)) a += ", Abstand y" + cur + " zu x: " + f2(P.d) + ".";
        else if (on(st.paare)) a += ", Abstand x" + cur + " zu y" + cur + ": " + f2(P.s) + ".";
        else a += ".";
        if (ball) a += " Kugel um x mit Radius epsilon = " + K.fmt(st.eps, 2) + "." + (on(st.halb) ? " Darin die Kugel mit Radius epsilon halbe." : "");
        const ns = [];
        if (N1 > 0) ns.push("N1 = " + N1);
        if (N2 > 0) ns.push("N2 = " + N2);
        if (ns.length) a += " " + ns.join(", ") + ".";
        if (allIn) a += " Ab n = " + top + " liegt jedes y n in der Kugel.";
        svg.setAttribute("aria-label", a);
      }

      function paintAus() {
        const show = on(st.zeige), chain = on(st.teilfolge);
        const ball = balls();
        const outs = terms.filter((t) => t.out);
        if (chain && outs.length > 1) {
          K.svg("polyline", { points: polyPoints(outs.map((t) => t.z)), fill: "none", stroke: RED, "stroke-width": 2, "stroke-linejoin": "round" }, g);
        }
        terms.forEach((t) => {
          if (show && t.out) K.svg("circle", { cx: t.z[0], cy: t.z[1], r: 5, fill: RED }, g);
          else K.svg("circle", { cx: t.z[0], cy: t.z[1], r: show ? 3.5 : 4, fill: show ? INK2 : INK }, g);
        });
        target("z");
        if (show) outs.forEach((t) => K.text(g, t.z[0], t.z[1] - 11, "z" + sub(t.i), "lw-fig-red", "middle"));

        const cnt = outl.length;
        const weit = " · Abstand zu z jeweils ≥ ε";
        let rest;
        if (chain) rest = "Teilfolge n<sub>k</sub>: " + (cnt ? "<b>" + outl.join(", ") + "</b>" + weit : "keine");
        else if (show) rest = "außerhalb von B<sub>ε</sub>(z): " + (cnt ? "<b>" + outl.map((i) => "z<sub>" + i + "</sub>").join(", ") + "</b>" + weit : "keines");
        else rest = "<b>" + cnt + "</b> von <b>" + spur + "</b> Gliedern " + (cnt === 1 ? "liegt" : "liegen") + " außerhalb von B<sub>ε</sub>(z)";
        out.set("ε = <b>" + K.fmt(st.eps, 2) + "</b> · " + rest);

        let a = "Folge z1 bis z" + spur + (ball ? " und Kugel um z mit Radius epsilon." : " und Grenzpunkt z.");
        if (show || chain) a += cnt ? " Außerhalb: " + outl.map((i) => "z" + i).join(", ") + "." : " Kein Glied liegt außerhalb.";
        else a += " " + cnt + " von " + spur + " Gliedern " + (cnt === 1 ? "liegt" : "liegen") + " außerhalb.";
        if (chain && cnt > 1) a += " Sie bilden eine Teilfolge.";
        svg.setAttribute("aria-label", a);
      }

      let drawn = "";
      function paint() {
        const cur = K.clamp(Math.round(st.n), 1, spur);
        // a tween of n repaints only when the current pair changes
        const key = [aus ? 0 : cur, st.eps, st.N1, st.N2].concat(FLAGS.map((f) => (on(st[f]) ? 1 : 0))).join("|");
        if (key === drawn) return;
        drawn = "";
        K.clear(g);
        if (aus) paintAus();
        else paintPaare(cur);
        drawn = key;
      }

      paint();
      return {
        getVar: (name) => (VARS.indexOf(name) >= 0 ? st[name] : undefined),
        setVar(name, value) {
          if (VARS.indexOf(name) < 0) return;
          const v = num(value);
          if (!Number.isFinite(v)) return;
          if (name === "n") st.n = K.clamp(v, 1, spur);
          else if (name === "eps") st.eps = K.clamp(v, 0, EPS_MAX);
          else if (name === "N1" || name === "N2") st[name] = K.clamp(Math.round(v), 0, 999);
          else st[name] = K.clamp(v, 0, 1);
          // a frame that cannot be drawn must not stop the proof; the next call draws again
          try { paint(); } catch (e) { drawn = ""; }
        },
        act() {},
        check: () => ({ correct: true }),
        lock() {},
      };
    },
  });
})();
