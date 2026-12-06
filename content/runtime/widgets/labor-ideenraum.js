/* Space of ideas (Ideenraum) for the ideology map lab: currents and thinkers on 15 weighted axes (ideenraum-daten.js). The distance of two currents is the weighted Euclidean distance over all axes, scaled from 0 to
 * 100; six views show it:
 *   stern     map of all axes (metric MDS with SMACOF): territories, frontiers between families, threads to the true
 *             nearest neighbours, lineage arcs, colour by one axis, thinkers, history played back, how faithful it is
 *   sicht     one current in the centre, all others at their true distance, in the direction they have on the map
 *   speichen  star coordinates: the axes as spokes; pulling a spoke longer gives its axis more weight
 *   drehen    the three strongest directions (principal components) as a cloud to turn with a finger
 *   pfad      the way in small steps between two currents (nearest-neighbour graph) next to the way of descent
 *   wellen    Andrews curves: every current as a wave; how far two waves part is exactly their distance
 * Weightings (the lenses of the data) and switching axes on and off change the distance in every view; on the map the
 * points glide to their new places.
 *
 *   LW.ideenraumView(host, opts) -> { setMe(values or null), lock() }
 *     opts: view, views (the views offered), select (current id), compare (a second id, compared with select), lens,
 *           color (axis id the map is coloured by), thinkers (true: shown), from, to (ids, pfad)
 *     setMe: one value per axis (0 to 10, null where unknown), from the theses of the ideology map
 *   ideenraum (widget, free exploration)
 *     params: the same as opts */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;
  const R = LW.ideenraum;
  if (!R) return;

  const AX = R.AXES, NA = AX.length;
  const AXI = Object.fromEntries(AX.map((a, j) => [a.id, j]));
  const FAM = Object.fromEntries(R.FAMS.map((f) => [f.id, f]));
  const CUR = R.IDEO, N = CUR.length;
  const BY = Object.fromEntries(CUR.map((c, i) => [c.id, i]));
  const ROOT = Object.fromEntries(R.ROOTS.map((r) => [r.id, r]));
  const LENS = Object.fromEntries(R.LENSES.map((l) => [l.id, l]));
  const DEN = R.DENKER.filter((d) => d.c in BY).map((d) => Object.assign({}, d, {
    ci: BY[d.c], v: CUR[BY[d.c]].v.map((x, j) => K.clamp(x + (d.x[AX[j].id] || 0), 0, 10)),
  }));
  const ND = DEN.length;
  const KIDS = CUR.map(() => []);
  CUR.forEach((c, i) => (c.par || []).forEach((p) => { if (p in BY) KIDS[BY[p]].push(i); }));
  const DOM = R.DOMAINS;
  const short = (i) => CUR[i].k || CUR[i].n;
  /** soft hyphens for narrow table heads: between the parts of a compound and before the "mus" of "-ismus" */
  const hy = (s) => s
    .replace(/(^|[\s-])(National|Anarcho|Öko|Neo|Rechts|Links|Räte|Ordo|Austro|Christ|Sozial|Markt|Pan|Volks|Techno)(?!is|ität)(?=[a-zäöüß]{3})/g, "$1$2­")
    .replace(/ismus\b/g, "is­mus");
  /** thinkers on the map: the family name, a few by the name they are known by */
  const denShort = (n) => (/^Thomas von/.test(n) ? "Thomas" : /Las Casas$/.test(n) ? "Las Casas" : /\s[IVX]+\.$/.test(n) ? n : n.split(" ").slice(-1)[0]);
  const yearText = (y) => (y < 0 ? -y + " v. Chr." : String(y));
  const r0 = (v) => String(Math.round(v));
  const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
  const fmt1 = (v) => K.fmt(v, 1);
  const RAD = Math.PI / 180;
  const VIEWS = [
    { id: "stern", label: "Sternbild" }, { id: "sicht", label: "Aus Sicht von" }, { id: "speichen", label: "Achsen ziehen" },
    { id: "drehen", label: "Drehen" }, { id: "pfad", label: "Brückenpfad" }, { id: "wellen", label: "Wellen" },
  ];
  const YMIN = -550, YMAX = 2025;

  // ------------------------------------------------------------------ distances
  const scaleOf = (w) => { const s = w.reduce((a, b) => a + b, 0); return s > 0 ? 100 / Math.sqrt(s * 100) : 0; };
  const rowsOf = (vals, w) => { const f = scaleOf(w); return vals.map((v) => v.map((x, j) => x * Math.sqrt(w[j]) * f)); };
  function dist(a, b) { let s = 0; for (let j = 0; j < a.length; j++) { const d = a[j] - b[j]; s += d * d; } return Math.sqrt(s); }
  /** distance where a may miss values (null): only the axes known in a count, scaled to 0 to 100 again */
  function partDist(a, b, w) {
    const ws = w.map((x, j) => (a[j] == null || b[j] == null ? 0 : x));
    const f = scaleOf(ws);
    let s = 0;
    for (let j = 0; j < NA; j++) if (ws[j]) s += ws[j] * (a[j] - b[j]) * (a[j] - b[j]);
    return Math.sqrt(s) * f;
  }

  // ------------------------------------------------------------------ linear algebra: eigenvectors, principal components
  function eigSym(A0) {
    const n = A0.length, A = A0.map((r) => r.slice()), V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
      if (off < 1e-14) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-15) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
      }
    }
    const order = A.map((_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
    return { vals: order.map((i) => Math.max(0, A[i][i])), vecs: order.map((i) => V.map((r) => r[i])) };
  }
  function pca(rows) {
    const n = rows.length, d = rows[0].length;
    const mean = new Array(d).fill(0);
    rows.forEach((r) => r.forEach((x, j) => { mean[j] += x / n; }));
    const C = Array.from({ length: d }, () => new Array(d).fill(0));
    rows.forEach((r) => {
      for (let a = 0; a < d; a++) { const da = r[a] - mean[a]; for (let b = a; b < d; b++) C[a][b] += (da * (r[b] - mean[b])) / n; }
    });
    for (let a = 0; a < d; a++) for (let b = 0; b < a; b++) C[a][b] = C[b][a];
    const e = eigSym(C);
    const total = e.vals.reduce((s, v) => s + v, 0) || 1;
    return { mean, vecs: e.vecs, vals: e.vals, total, proj: (r, u) => r.reduce((s, x, j) => s + (x - mean[j]) * u[j], 0) };
  }
  /** turns a plane so that one-party rule points up and the free market to the right */
  function orientPlane(u, v) {
    const p = AXI.plu, m = AXI.mkt;
    const th = Math.atan2(-u[p], v[p]), c = Math.cos(th), s = Math.sin(th);
    let ux = u.map((a, j) => c * a + s * v[j]);
    const uy = u.map((a, j) => -s * a + c * v[j]);
    if (ux[m] < 0) ux = ux.map((x) => -x);
    return [ux, uy];
  }

  // ------------------------------------------------------------------ the map: SMACOF, orientation, faithfulness
  function smacof(D, Z0, iters) {
    const n = D.length;
    let Z = Z0.map((p) => [p[0], p[1]]);
    for (let it = 0; it < iters; it++) {
      const Zn = new Array(n);
      for (let i = 0; i < n; i++) {
        let bii = 0, sx = 0, sy = 0;
        const zi = Z[i], Di = D[i];
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const dx = zi[0] - Z[j][0], dy = zi[1] - Z[j][1], dz = Math.sqrt(dx * dx + dy * dy);
          const b = dz > 1e-9 ? -Di[j] / dz : 0;
          bii -= b; sx += b * Z[j][0]; sy += b * Z[j][1];
        }
        Zn[i] = [(sx + bii * zi[0]) / n, (sy + bii * zi[1]) / n];
      }
      Z = Zn;
    }
    let mx = 0, my = 0;
    Z.forEach((p) => { mx += p[0] / n; my += p[1] / n; });
    return Z.map((p) => [p[0] - mx, p[1] - my]);
  }
  /** for every axis the plane v = a + b·x + c·y fitted to the map, with the share R² of the axis it explains */
  function grads(Z, vals) {
    const n = Z.length;
    let mx = 0, my = 0;
    Z.forEach((p) => { mx += p[0] / n; my += p[1] / n; });
    let sxx = 0, sxy = 0, syy = 0;
    Z.forEach((p) => { const x = p[0] - mx, y = p[1] - my; sxx += x * x; sxy += x * y; syy += y * y; });
    const det = sxx * syy - sxy * sxy || 1;
    return AX.map((_, j) => {
      let mv = 0;
      vals.forEach((v) => { mv += v[j] / n; });
      let sxv = 0, syv = 0, svv = 0;
      Z.forEach((p, i) => { const x = p[0] - mx, y = p[1] - my, d = vals[i][j] - mv; sxv += x * d; syv += y * d; svv += d * d; });
      const b = (syy * sxv - sxy * syv) / det, c = (sxx * syv - sxy * sxv) / det;
      return { b, c, r2: svv > 0 ? Math.max(0, Math.min(1, (b * sxv + c * syv) / svv)) : 0 };
    });
  }
  function orientMap(Z) {
    const vals = CUR.map((c) => c.v);
    let g = grads(Z, vals)[AXI.plu];
    const th = Math.PI / 2 - Math.atan2(g.c, g.b), c = Math.cos(th), s = Math.sin(th);
    let out = Z.map((p) => [c * p[0] - s * p[1], s * p[0] + c * p[1]]);
    g = grads(out, vals)[AXI.mkt];
    if (g.b < 0) out = out.map((p) => [-p[0], p[1]]);
    return out;
  }
  /** a point that is not part of the map (a thinker, one's own place): weighted majorisation against the fixed
   *  currents, the near ones counting most */
  function placeOut(d, Z) {
    const order = d.map((_, i) => i).sort((a, b) => d[a] - d[b]);
    let wx = 0, wy = 0, ws = 0;
    order.slice(0, 3).forEach((i) => { const w = 1 / (d[i] * d[i] + 1); wx += w * Z[i][0]; wy += w * Z[i][1]; ws += w; });
    let p = [wx / ws, wy / ws];
    const near = order.slice(0, 24);
    for (let it = 0; it < 40; it++) {
      let sx = 0, sy = 0, sw = 0;
      near.forEach((i) => {
        const w = 1 / (d[i] * d[i] + 4);
        const dx = p[0] - Z[i][0], dy = p[1] - Z[i][1], dz = Math.sqrt(dx * dx + dy * dy) || 1e-9;
        sx += w * (Z[i][0] + (d[i] * dx) / dz); sy += w * (Z[i][1] + (d[i] * dy) / dz); sw += w;
      });
      p = [sx / sw, sy / sw];
    }
    return p;
  }
  function fidelity(Z, D, k) {
    const n = Z.length, md = Z.map((a) => Z.map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])));
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, m = 0, worst = null;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = D[i][j], b = md[i][j];
      sa += a; sb += b; saa += a * a; sbb += b * b; sab += a * b; m++;
      if (!worst || a - b > worst.gap) worst = { i, j, gap: a - b };
    }
    const r = (sab - (sa * sb) / m) / Math.sqrt((saa - (sa * sa) / m) * (sbb - (sb * sb) / m));
    let kept = 0;
    for (let i = 0; i < n; i++) {
      const byD = D[i].map((_, j) => j).filter((j) => j !== i).sort((a, b) => D[i][a] - D[i][b]).slice(0, k);
      const byM = new Set(md[i].map((_, j) => j).filter((j) => j !== i).sort((a, b) => md[i][a] - md[i][b]).slice(0, k));
      kept += byD.filter((j) => byM.has(j)).length;
    }
    return { r, kept: kept / n, worst, md };
  }

  /** everything that depends on the weights; prev gives the start for a smooth change */
  function makeModel(w, prev) {
    const X = rowsOf(CUR.map((c) => c.v), w);
    const D = X.map((a) => X.map((b) => dist(a, b)));
    const P = pca(X);
    let Z;
    if (prev) Z = orientMap(smacof(D, prev.Z, 140));
    else {
      const [ux, uy] = orientPlane(P.vecs[0], P.vecs[1]);
      Z = orientMap(smacof(D, X.map((r) => [P.proj(r, ux), P.proj(r, uy)]), 320));
    }
    const XD = rowsOf(DEN.map((d) => d.v), w);
    const DD = XD.map((a) => X.map((b) => dist(a, b)));
    const ZD = DD.map((row) => placeOut(row, Z));
    const near = D.map((row, i) => row.map((_, j) => j).filter((j) => j !== i).sort((a, b) => row[a] - row[b]));
    return { w, X, D, P, Z, XD, DD, ZD, near, fid: null };
  }

  // ------------------------------------------------------------------ geometry for the territories
  function clipHalf(poly, nx, ny, c, tag) {
    // keeps the part with nx·x + ny·y <= c; every vertex carries the tag of the edge that starts at it
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const A = poly[k], B = poly[(k + 1) % poly.length];
      const fa = nx * A.x + ny * A.y - c, fb = nx * B.x + ny * B.y - c;
      if (fa <= 0) out.push(A);
      if ((fa <= 0) !== (fb <= 0)) {
        const t = fa / (fa - fb);
        out.push({ x: A.x + t * (B.x - A.x), y: A.y + t * (B.y - A.y), t: fa <= 0 ? tag : A.t });
      }
    }
    return out;
  }
  /** territory of each visible point: the part of a disc of radius rin that is nearer to it than to any other point */
  function territories(P, idx, rin, box) {
    const cells = new Map();
    idx.forEach((i) => {
      const [cx, cy] = P[i];
      let poly = [];
      for (let k = 0; k < 36; k++) { const a = (2 * Math.PI * k) / 36; poly.push({ x: cx + rin * Math.cos(a), y: cy + rin * Math.sin(a), t: -1 }); }
      poly = clipHalf(poly, -1, 0, -box[0], -2); poly = clipHalf(poly, 1, 0, box[2], -2);
      poly = clipHalf(poly, 0, -1, -box[1], -2); poly = clipHalf(poly, 0, 1, box[3], -2);
      for (const j of idx) {
        if (j === i || poly.length < 3) continue;
        const dx = P[j][0] - cx, dy = P[j][1] - cy;
        if (dx * dx + dy * dy > 4 * rin * rin) continue;
        if (dx === 0 && dy === 0) continue;
        poly = clipHalf(poly, dx, dy, dx * (cx + dx / 2) + dy * (cy + dy / 2), j);
      }
      if (poly.length >= 3) cells.set(i, poly);
    });
    return cells;
  }

  // ------------------------------------------------------------------ drawing helpers
  const S = (tag, attrs, parent) => K.svg(tag, attrs, parent);
  function T(parent, x, y, text, cls, anchor) {
    const t = S("text", { x: f1(x), y: f1(y), class: cls, "text-anchor": anchor || "start" }, parent);
    t.textContent = text;
    return t;
  }
  let mctx = null;
  function textW(t, fs, weight) {
    if (mctx === null) { try { mctx = document.createElement("canvas").getContext("2d") || false; } catch (e) { mctx = false; } }
    if (!mctx) return t.length * fs * 0.56;
    mctx.font = (weight || 600) + " " + fs + "px -apple-system, system-ui, sans-serif";
    return mctx.measureText(t).width;
  }
  /** the box [x0, y0, x1, y1] of a text with its baseline at y */
  function textBox(x, y, text, anchor, fs, weight) {
    const w = textW(text, fs, weight), x0 = anchor === "middle" ? x - w / 2 : anchor === "start" ? x : x - w;
    return [x0 - 1, y - fs * 0.82, x0 + w + 1, y + fs * 0.26];
  }
  /** places labels next to their points without overlapping each other, other points or the boxes in fixed (texts that
   *  stand already); strong ones always get a place, the others only where there is room.
   *  items: {x, y, r, text, fs, weight, strong} */
  function placeLabels(items, obst, bounds, fixed) {
    const placed = (fixed || []).slice();
    const hitRect = (b) => placed.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    const hitDot = (b, it) => obst.some((o) => {
      if (o.x === it.x && o.y === it.y) return false;
      const nx = K.clamp(o.x, b[0], b[2]), ny = K.clamp(o.y, b[1], b[3]);
      return (nx - o.x) * (nx - o.x) + (ny - o.y) * (ny - o.y) < o.r * o.r;
    });
    const inside = (b) => b[0] >= bounds[0] && b[1] >= bounds[1] && b[2] <= bounds[2] && b[3] <= bounds[3];
    return items.map((it) => {
      const w = textW(it.text, it.fs, it.weight), h = it.fs, g = (it.r || 3) + 2.5;
      const cands = [
        [it.x + g, it.y + h * 0.35, "start"], [it.x - g, it.y + h * 0.35, "end"], [it.x, it.y - g - 1, "middle"], [it.x, it.y + g + h * 0.8, "middle"],
        [it.x + g * 0.8, it.y - g * 0.8, "start"], [it.x - g * 0.8, it.y - g * 0.8, "end"], [it.x + g * 0.8, it.y + g * 0.8 + h * 0.6, "start"], [it.x - g * 0.8, it.y + g * 0.8 + h * 0.6, "end"],
        [it.x, it.y - g - h - 2, "middle"], [it.x, it.y + g + 2 * h + 1, "middle"],
      ];
      const box = ([x, y, a]) => { const x0 = a === "middle" ? x - w / 2 : a === "start" ? x : x - w; return [x0 - 1, y - h * 0.82, x0 + w + 1, y + h * 0.26]; };
      let pick = null;
      for (const c of cands) { const b = box(c); if (inside(b) && !hitRect(b) && !hitDot(b, it)) { pick = c; break; } }
      if (!pick && it.strong) pick = cands.find((c) => inside(box(c)) && !hitRect(box(c))) || cands.find((c) => inside(box(c))) || cands[0];
      if (!pick) return null;
      placed.push(box(pick));
      return { x: pick[0], y: pick[1], anchor: pick[2] };
    });
  }
  function starPath(x, y, r, n, inner) {
    let d = "";
    for (let k = 0; k < 2 * n; k++) {
      const a = -Math.PI / 2 + (Math.PI * k) / n, rr = k % 2 ? r * inner : r;
      d += (k ? "L" : "M") + f1(x + rr * Math.cos(a)) + "," + f1(y + rr * Math.sin(a));
    }
    return d + "Z";
  }
  /** colour for a value from 0 to 10: teal over a light grey to violet, without a judgment in it */
  function divColor(v) {
    const t = K.clamp(v / 10, 0, 1);
    const A = [42, 157, 143], M = [214, 214, 222], B = [142, 68, 173];
    const mix = (p, q, u) => p.map((x, k) => Math.round(x + (q[k] - x) * u));
    const c = t < 0.5 ? mix(A, M, t * 2) : mix(M, B, (t - 0.5) * 2);
    return "rgb(" + c.join(",") + ")";
  }
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const reduceMotion = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };

  // ================================================================== the view
  LW.ideenraumView = function (host, opts) {
    opts = opts || {};
    const offered = (opts.views || VIEWS.map((v) => v.id)).filter((id) => VIEWS.some((v) => v.id === id));
    const st = {
      view: offered.includes(opts.view) ? opts.view : offered[0],
      lens: LENS[opts.lens] ? opts.lens : "impact",
      on: AX.map(() => true),
      focus: opts.select in BY ? { t: "c", i: BY[opts.select] } : null,
      cmp: opts.select in BY && opts.compare in BY && opts.compare !== opts.select ? { t: "c", i: BY[opts.compare] } : null,
      comparing: false,
      thinkers: !!opts.thinkers,
      color: opts.color in AXI ? opts.color : "fam",
      year: YMAX, playing: false,
      fams: new Set(),
      center: opts.select in BY ? BY[opts.select] : BY.classlib,
      from: opts.from in BY ? BY[opts.from] : BY.marxism,
      to: opts.to in BY ? BY[opts.to] : BY.fascism,
      L: AX.map(() => 1),
      yaw: -0.35, pitch: 0.3,
      me: null,
      axesOpen: false,
    };
    let locked = false;
    const weights = () => LENS[st.lens].w.map((x, j) => (st.on[j] ? x : 0));
    let M = makeModel(weights());
    let anim = null; // the glide from one map to the next: {from, to, t0}

    const root = LW.el("div", { class: "lw-ir" });
    host.append(root);
    const viewRow = LW.el("div", { class: "lw-ir-views" });
    const lensRow = LW.el("div", { class: "lw-ir-lens" });
    const axesBox = LW.el("div", { class: "lw-ir-axes" });
    const tools = LW.el("div", { class: "lw-ir-tools" });
    const stage = LW.el("div", { class: "lw-ir-stage" });
    const legend = LW.el("div", { class: "lw-km-legend" });
    const extra = LW.el("div", { class: "lw-ir-extra" });
    const panel = LW.el("div", { class: "lw-km-panel lw-ir-panel" });
    if (offered.length > 1) root.append(viewRow);
    root.append(lensRow, axesBox, tools, stage, legend, extra, panel);
    const readout = K.readout(root);

    // ---------------------------------------------------------------- items: currents, thinkers, one's own place
    const valsOf = (it) => (it.t === "c" ? CUR[it.i].v : it.t === "d" ? DEN[it.i].v : st.me);
    const nameOf = (it) => (it.t === "c" ? CUR[it.i].n : it.t === "d" ? DEN[it.i].n : "Du");
    const shortOf = (it) => (it.t === "c" ? short(it.i) : it.t === "d" ? DEN[it.i].n : "Du");
    const colorOf = (it) => (it.t === "c" ? FAM[CUR[it.i].f].color : it.t === "d" ? FAM[CUR[DEN[it.i].ci].f].color : "var(--accent)");
    const same = (a, b) => !!a && !!b && a.t === b.t && a.i === b.i;
    const itemDist = (a, b) => partDist(valsOf(a), valsOf(b), M.w);
    const hasMe = () => !!st.me && st.me.some((v) => v != null);
    const meCount = () => (st.me ? st.me.filter((v) => v != null).length : 0);
    function meDists() { return CUR.map((c) => partDist(st.me, c.v, M.w)); }
    function mePos() { return hasMe() && meCount() >= 3 ? placeOut(meDists(), M.Z) : null; }
    const visibleCur = (i) => CUR[i].y <= st.year;
    const visibleDen = (k) => DEN[k].y <= st.year;
    const famOn = (i) => !st.fams.size || st.fams.has(CUR[i].f);

    // ---------------------------------------------------------------- controls
    function paintViews() {
      viewRow.innerHTML = "";
      VIEWS.filter((v) => offered.includes(v.id)).forEach((v) => {
        const on = st.view === v.id;
        const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", text: v.label });
        b.addEventListener("click", () => { if (locked || st.view === v.id) return; stopPlay(); st.view = v.id; if (v.id === "sicht" && st.focus && st.focus.t === "c") st.center = st.focus.i; paint(); });
        viewRow.append(b);
      });
    }
    function paintLens() {
      lensRow.innerHTML = "";
      const sel = LW.el("select", { class: "lw-select", "aria-label": "Gewichtung der Achsen" }, R.LENSES.map((l) => LW.el("option", { value: l.id, text: l.name })));
      sel.value = st.lens;
      sel.addEventListener("change", () => { if (locked) { sel.value = st.lens; return; } st.lens = sel.value; reweigh(); });
      const nOff = st.on.filter((x) => !x).length;
      const axBtn = LW.el("button", { type: "button", class: "lw-km-chip" + (st.axesOpen ? " on" : ""), "aria-expanded": st.axesOpen ? "true" : "false", text: nOff ? "Achsen: " + (NA - nOff) + " von " + NA : "Achsen" });
      axBtn.addEventListener("click", () => { st.axesOpen = !st.axesOpen; paintLens(); });
      lensRow.append(LW.el("label", { class: "lw-ir-lab" }, [LW.el("span", { text: "Gewichtung" }), sel]), axBtn);
      axesBox.innerHTML = "";
      axesBox.style.display = st.axesOpen ? "" : "none";
      if (!st.axesOpen) return;
      axesBox.append(LW.el("div", { class: "lw-ir-note", text: LENS[st.lens].text + " Schalte Achsen aus, dann zählt der Abstand nur noch auf den übrigen." }));
      DOM.forEach((d) => {
        const row = LW.el("div", { class: "lw-ir-dom" }, [LW.el("span", { class: "d", text: d.name })]);
        AX.forEach((a, j) => {
          if (a.d !== d.id) return;
          const on = st.on[j], w = LENS[st.lens].w[j];
          const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : " off"), "aria-pressed": on ? "true" : "false" }, [
            LW.el("span", { text: a.name }), LW.el("span", { class: "c", text: "×" + K.fmt(w, 2) }),
          ]);
          b.addEventListener("click", () => {
            if (locked) return;
            if (on && st.on.filter(Boolean).length <= 2) { readout.set(LW.esc("Mindestens zwei Achsen müssen zählen.")); return; }
            st.on[j] = !on;
            reweigh();
          });
          row.append(b);
        });
        axesBox.append(row);
      });
      const all = LW.el("button", { type: "button", class: "w-btn", text: "Alle Achsen" });
      all.addEventListener("click", () => { if (locked) return; st.on = AX.map(() => true); reweigh(); });
      axesBox.append(LW.el("div", { class: "w-btns" }, [all]));
    }
    function reweigh() {
      const old = M;
      M = makeModel(weights(), old);
      if (st.view === "stern" && !reduceMotion()) {
        anim = { from: old, to: M, t0: performance.now() };
        requestAnimationFrame(frame);
      }
      paint();
    }
    function frame(now) {
      if (!anim) return;
      const t = Math.min(1, (now - anim.t0) / 750);
      if (t >= 1) { anim = null; paintStage(); return; }
      paintStage(ease(t));
      requestAnimationFrame(frame);
    }

    function paintLegend() {
      legend.innerHTML = "";
      legend.style.display = st.view === "wellen" || st.view === "pfad" ? "none" : "";
      R.FAMS.forEach((f) => {
        const n = CUR.filter((c) => c.f === f.id).length;
        if (!n) return;
        const on = st.fams.has(f.id);
        const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false" }, [
          LW.el("i", { style: "background:" + f.color }), LW.el("span", { text: f.name }), LW.el("span", { class: "c", text: String(n) }),
        ]);
        b.addEventListener("click", () => { if (locked) return; if (on) st.fams.delete(f.id); else st.fams.add(f.id); paintStage(); paintLegend(); });
        legend.append(b);
      });
    }

    // ---------------------------------------------------------------- selection
    function pick(it) {
      if (locked) return;
      if (st.comparing && st.focus && !same(it, st.focus)) { st.cmp = it; st.comparing = false; }
      else if (st.view === "wellen" && st.focus && !same(it, st.focus) && it.t !== "me") { st.cmp = st.focus; st.focus = it; }
      else { st.focus = it; st.cmp = null; st.comparing = false; }
      // a tap that only chooses a partner for the comparison moves nothing
      if (!st.cmp && st.view === "sicht" && (it.t === "c" || it.t === "me")) moveCenter(it.t === "c" ? it.i : "me");
      if (!st.cmp && st.view === "pfad" && it.t === "c") st.to = it.i;
      paint();
    }
    /** the nearest drawn point within reach of a tap */
    function hit(pt, pts) {
      let best = null;
      pts.forEach((p) => {
        const d = Math.hypot(p.x - pt.x, p.y - pt.y);
        if (d < (p.reach || 16) && (!best || d < best.d)) best = { d, it: p.it };
      });
      return best ? best.it : null;
    }

    // ---------------------------------------------------------------- tools of each view
    let yearSlider = null;
    function paintTools() {
      tools.innerHTML = "";
      yearSlider = null;
      const chip = (label, on, fn) => {
        const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", text: label });
        b.addEventListener("click", () => { if (!locked) fn(); });
        return b;
      };
      if (st.view === "stern" || st.view === "sicht") {
        const row = LW.el("div", { class: "lw-ir-row" });
        row.append(chip("Denker", st.thinkers, () => { st.thinkers = !st.thinkers; paint(); }));
        if (st.view === "stern") {
          const sel = LW.el("select", { class: "lw-select", "aria-label": "Färben nach" }, [LW.el("option", { value: "fam", text: "Familien" })].concat(AX.map((a) => LW.el("option", { value: a.id, text: a.name }))));
          sel.value = st.color;
          sel.addEventListener("change", () => { if (locked) { sel.value = st.color; return; } st.color = sel.value; paintStage(); paintExtra(); });
          row.append(LW.el("label", { class: "lw-ir-lab inline" }, [LW.el("span", { text: "Färben" }), sel]));
        }
        tools.append(row);
        if (st.view === "stern") {
          const trow = LW.el("div", { class: "lw-ir-time" });
          const play = LW.el("button", { type: "button", class: "w-btn", text: st.playing ? "Anhalten" : "Geschichte abspielen" });
          play.addEventListener("click", () => { if (locked) return; if (st.playing) stopPlay(); else startPlay(); });
          yearSlider = K.slider(trow, {
            label: "Bis", min: 0, max: 1000, step: 1, value: yToT(st.year), aria: "Jahr",
            format: (v) => (tToY(v) >= YMAX ? "heute" : yearText(tToY(v))),
            onInput: (v) => { if (locked) return; stopPlay(true); st.year = tToY(v); paintStage(); paintReadout(); },
          });
          trow.append(play);
          tools.append(trow);
        }
      } else if (st.view === "speichen") {
        const row = LW.el("div", { class: "w-btns" });
        const b1 = LW.el("button", { type: "button", class: "w-btn", text: "Alle gleich lang" });
        b1.addEventListener("click", () => { if (locked) return; st.L = AX.map(() => 1); paintStage(); paintPanel(); });
        const b2 = LW.el("button", { type: "button", class: "w-btn", text: "Nach der Gewichtung" });
        b2.addEventListener("click", () => {
          if (locked) return;
          const w = weights(), m = w.reduce((a, b) => a + b, 0) / NA || 1;
          st.L = w.map((x) => Math.sqrt(x / m));
          paintStage(); paintPanel();
        });
        row.append(b1, b2);
        tools.append(row);
      } else if (st.view === "pfad") {
        const opt = (i) => LW.el("option", { value: CUR[i].id, text: CUR[i].n });
        const sorted = CUR.map((_, i) => i).sort((a, b) => CUR[a].n.localeCompare(CUR[b].n, "de"));
        const mk = (label, val, fn) => {
          const s = LW.el("select", { class: "lw-select", "aria-label": label }, sorted.map(opt));
          s.value = CUR[val].id;
          s.addEventListener("change", () => { if (locked) { s.value = CUR[val].id; return; } fn(BY[s.value]); paint(); });
          return LW.el("label", { class: "lw-ir-lab" }, [LW.el("span", { text: label }), s]);
        };
        const swap = LW.el("button", { type: "button", class: "lw-km-chip", text: "Tauschen" });
        swap.addEventListener("click", () => { if (locked) return; const a = st.from; st.from = st.to; st.to = a; paint(); });
        tools.append(LW.el("div", { class: "lw-ir-pair" }, [mk("Von", st.from, (i) => { st.from = i; }), mk("Nach", st.to, (i) => { st.to = i; }), swap]));
      }
    }
    // the time line runs faster through the early centuries: the first fifth of the slider covers 550 v. Chr. to 1500
    const tToY = (t) => (t <= 200 ? Math.round(YMIN + ((1500 - YMIN) * t) / 200) : Math.round(1500 + ((YMAX - 1500) * (t - 200)) / 800));
    const yToT = (y) => (y <= 1500 ? ((y - YMIN) / (1500 - YMIN)) * 200 : 200 + ((y - 1500) / (YMAX - 1500)) * 800);
    let playTimer = null;
    function startPlay() {
      st.playing = true;
      if (st.year >= YMAX) st.year = YMIN;
      const t0 = performance.now(), from = yToT(st.year);
      let last = 0;
      const step = (now) => {
        if (!st.playing) return;
        const t = Math.min(1000, from + (now - t0) / 18);
        // about twenty pictures a second are enough and spare slower devices
        if (now - last < 45 && t < 1000) { playTimer = requestAnimationFrame(step); return; }
        last = now;
        st.year = tToY(t);
        if (yearSlider) yearSlider.set(t);
        paintStage();
        paintReadout();
        if (t >= 1000) { st.playing = false; st.year = YMAX; paintTools(); paintReadout(); return; }
        playTimer = requestAnimationFrame(step);
      };
      playTimer = requestAnimationFrame(step);
      paintTools();
    }
    function stopPlay(keep) {
      if (!st.playing) return;
      st.playing = false;
      if (playTimer) cancelAnimationFrame(playTimer);
      if (!keep) paintTools();
      else { const b = tools.querySelector(".lw-ir-time .w-btn"); if (b) b.textContent = "Geschichte abspielen"; }
    }

    // ================================================================ A: Sternbild
    const SW = 360, SH = 392;
    function sternPositions(model) {
      const pts = model.Z.concat(model.ZD);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      pts.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      const pad = 22, s = Math.min((SW - 2 * pad) / (x1 - x0 || 1), (SH - 2 * pad - 14) / (y1 - y0 || 1));
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const fn = (p) => [SW / 2 + (p[0] - cx) * s, SH / 2 - 4 - (p[1] - cy) * s];
      return { s, fn, P: model.Z.map(fn), PD: model.ZD.map(fn) };
    }
    function drawStern(svg, t) {
      // while the weights change, the points glide from the old map to the new one (territories and labels follow at the end)
      let pos;
      const moving = !!anim;
      if (moving) {
        const u = t == null ? 0 : t, a = sternPositions(anim.from), b = sternPositions(anim.to);
        const mix = (p, q) => p.map((x, k) => [x[0] + (q[k][0] - x[0]) * u, x[1] + (q[k][1] - x[1]) * u]);
        pos = { s: a.s + (b.s - a.s) * u, P: mix(a.P, b.P), PD: mix(a.PD, b.PD), fn: b.fn };
      } else pos = sternPositions(M);
      const { P, PD } = pos;
      S("rect", { x: 0, y: 0, width: SW, height: SH, rx: 12, class: "ir-sea" }, svg);
      const gCells = S("g", null, svg), gLines = S("g", null, svg), gDots = S("g", null, svg), gLab = S("g", null, svg);
      const vis = CUR.map((_, i) => i).filter(visibleCur);
      const byAxis = st.color !== "fam" ? AXI[st.color] : null;
      if (!moving) {
        const rin = 8.5 * pos.s;
        const cells = territories(P, vis, rin, [3, 3, SW - 3, SH - 3]);
        cells.forEach((poly, i) => {
          const d = "M" + poly.map((p) => f1(p.x) + "," + f1(p.y)).join("L") + "Z";
          const fill = byAxis != null ? divColor(CUR[i].v[byAxis]) : FAM[CUR[i].f].color;
          S("path", { d, fill, class: "ir-cell" + (famOn(i) ? "" : " dim") + (byAxis != null ? " ax" : "") }, gCells);
        });
        // coasts, frontiers between families, faint borders inside a family
        let coast = "", front = "", inner = "";
        cells.forEach((poly, i) => {
          poly.forEach((A, k) => {
            const B = poly[(k + 1) % poly.length], seg = "M" + f1(A.x) + "," + f1(A.y) + "L" + f1(B.x) + "," + f1(B.y);
            if (A.t === -1) coast += seg;
            else if (A.t >= 0 && A.t > i) { if (CUR[A.t].f !== CUR[i].f) front += seg; else inner += seg; }
          });
        });
        S("path", { d: inner, class: "ir-inner" }, gCells);
        S("path", { d: front, class: "ir-front" }, gCells);
        S("path", { d: coast, class: "ir-coast" }, gCells);
      }
      const fc = st.focus && st.focus.t === "c" ? st.focus.i : null;
      const fd = st.focus && st.focus.t === "d" ? st.focus.i : null;
      const me = moving ? null : mePos();
      const meP = me ? pos.fn(me) : null;
      // threads to the five nearest in the full space, lineage arcs over two generations
      if (!moving && (fc != null || fd != null || (st.focus && st.focus.t === "me" && meP))) {
        const from = fc != null ? P[fc] : fd != null ? PD[fd] : meP;
        const near = fc != null ? M.near[fc].slice(0, 5) : (fd != null ? M.DD[fd] : meDists()).map((d, i) => [d, i]).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]);
        near.forEach((j) => {
          if (!visibleCur(j)) return;
          S("line", { x1: f1(from[0]), y1: f1(from[1]), x2: f1(P[j][0]), y2: f1(P[j][1]), class: "ir-thread" }, gLines);
        });
        if (fc != null) {
          const arcs = [];
          const up = (i, g) => (CUR[i].par || []).forEach((p) => { if (p in BY && visibleCur(BY[p])) { arcs.push([BY[p], i, g]); if (g < 2) up(BY[p], g + 1); } });
          const down = (i, g) => KIDS[i].forEach((k) => { if (visibleCur(k)) { arcs.push([i, k, g]); if (g < 2) down(k, g + 1); } });
          up(fc, 1); down(fc, 1);
          arcs.forEach(([a, b, g]) => arc(gLines, P[a], P[b], g));
        }
        if (fd != null) S("line", { x1: f1(PD[fd][0]), y1: f1(PD[fd][1]), x2: f1(P[DEN[fd].ci][0]), y2: f1(P[DEN[fd].ci][1]), class: "ir-dline hot" }, gLines);
      }
      // thinkers: a thin line to their current, a small star
      const dVis = st.thinkers ? DEN.map((_, k) => k).filter(visibleDen) : [];
      if (st.thinkers) {
        dVis.forEach((k) => {
          if (k === fd) return;
          S("line", { x1: f1(PD[k][0]), y1: f1(PD[k][1]), x2: f1(P[DEN[k].ci][0]), y2: f1(P[DEN[k].ci][1]), class: "ir-dline" }, gLines);
        });
      }
      const tapPts = [];
      vis.forEach((i) => {
        const on = famOn(i);
        const c = S("circle", { cx: f1(P[i][0]), cy: f1(P[i][1]), r: fc === i ? 5.6 : 3.9, class: "ir-dot" + (on ? "" : " dim") }, gDots);
        c.style.fill = FAM[CUR[i].f].color;
        if (fc === i) S("circle", { cx: f1(P[i][0]), cy: f1(P[i][1]), r: 9, class: "ir-focus" }, gDots);
        if (st.cmp && st.cmp.t === "c" && st.cmp.i === i) S("circle", { cx: f1(P[i][0]), cy: f1(P[i][1]), r: 8, class: "ir-cmp" }, gDots);
        tapPts.push({ x: P[i][0], y: P[i][1], it: { t: "c", i } });
      });
      const dShow = st.thinkers ? dVis : fd != null ? [fd] : [];
      dShow.forEach((k) => {
        const p = S("path", { d: starPath(PD[k][0], PD[k][1], k === fd ? 6.5 : 4.6, 4, 0.42), class: "ir-den" + (famOn(DEN[k].ci) ? "" : " dim") }, gDots);
        p.style.fill = FAM[CUR[DEN[k].ci].f].color;
        if (k === fd) S("circle", { cx: f1(PD[k][0]), cy: f1(PD[k][1]), r: 9.5, class: "ir-focus" }, gDots);
        tapPts.push({ x: PD[k][0], y: PD[k][1], it: { t: "d", i: k }, reach: 13 });
      });
      if (meP) {
        S("path", { d: starPath(meP[0], meP[1], 8, 5, 0.45), class: "ir-me" }, gDots);
        tapPts.push({ x: meP[0], y: meP[1], it: { t: "me" }, reach: 18 });
      }
      if (!moving) {
        // labels: what is chosen first, then the main currents and, with thinkers shown, the thinkers
        const items = [], obst = tapPts.map((p) => ({ x: p.x, y: p.y, r: 4.5 }));
        if (meP) items.push({ x: meP[0], y: meP[1], r: 8, text: "Du", fs: 11, weight: 800, strong: true, cls: "ir-label me" });
        if (fc != null && visibleCur(fc)) items.push({ x: P[fc][0], y: P[fc][1], r: 6, text: short(fc), fs: 10.5, weight: 800, strong: true, cls: "ir-label strong" });
        if (fd != null) items.push({ x: PD[fd][0], y: PD[fd][1], r: 6, text: DEN[fd].n, fs: 10.5, weight: 800, strong: true, cls: "ir-label strong" });
        if (st.cmp && st.cmp.t === "c" && visibleCur(st.cmp.i)) items.push({ x: P[st.cmp.i][0], y: P[st.cmp.i][1], r: 6, text: short(st.cmp.i), fs: 10, weight: 750, strong: true, cls: "ir-label strong" });
        if (fc != null) M.near[fc].slice(0, 5).forEach((j) => { if (visibleCur(j)) items.push({ x: P[j][0], y: P[j][1], r: 4, text: short(j), fs: 9.5, weight: 600, cls: "ir-label" }); });
        vis.forEach((i) => { if (CUR[i].m && famOn(i) && i !== fc) items.push({ x: P[i][0], y: P[i][1], r: 4, text: short(i), fs: 9.5, weight: 600, cls: "ir-label" }); });
        if (st.fams.size) vis.forEach((i) => { if (famOn(i) && !CUR[i].m && i !== fc) items.push({ x: P[i][0], y: P[i][1], r: 4, text: short(i), fs: 9, weight: 600, cls: "ir-label" }); });
        if (st.thinkers) dVis.forEach((k) => { if (k !== fd) items.push({ x: PD[k][0], y: PD[k][1], r: 4.6, text: denShort(DEN[k].n), fs: 8.5, weight: 600, cls: "ir-label den" }); });
        const seen = new Set(), uniq = items.filter((it) => { const k = it.text + "|" + Math.round(it.x) + "|" + Math.round(it.y); if (seen.has(k)) return false; seen.add(k); return true; });
        // compass words, scale and year stand first; the labels of the currents keep clear of them
        const poles = [
          [SW / 2, 13, "↑ " + AX[AXI.plu].r, "middle"], [SW / 2, SH - 6, "↓ " + AX[AXI.plu].l, "middle"],
          [SW - 6, SH / 2 - 8, AX[AXI.mkt].r + " →", "end"], [6, SH / 2 - 8, "← " + AX[AXI.mkt].l, "start"],
        ];
        const bar = 10 * pos.s;
        const fixed = poles.map(([x, y, t, a]) => textBox(x, y, t, a, 8.5, 600));
        fixed.push([8, SH - 35, Math.max(10 + bar, 58), SH - 19]);
        const ev = st.year < YMAX ? R.EVENTS.filter((e) => e.y <= st.year).slice(-1)[0] : null;
        const evShown = ev && st.year - (ev.y2 || ev.y) < 40 ? ev.name : null;
        if (st.year < YMAX) {
          fixed.push(textBox(SW - 8, 30, yearText(st.year), "end", 15, 800));
          if (evShown) fixed.push(textBox(SW - 8, 44, evShown, "end", 8.5, 600));
        }
        placeLabels(uniq, obst, [2, 2, SW - 2, SH - 2], fixed).forEach((L, k) => { if (L) T(gLab, L.x, L.y, uniq[k].text, uniq[k].cls, L.anchor).style.fontSize = uniq[k].fs + "px"; });
        poles.forEach(([x, y, t, a]) => T(svg, x, y, t, "ir-pole", a));
        S("line", { x1: 10, y1: SH - 22, x2: f1(10 + bar), y2: SH - 22, class: "ir-scale" }, svg);
        T(svg, 10, SH - 26, "10 Punkte", "ir-pole", "start");
        if (st.year < YMAX) {
          T(svg, SW - 8, 30, yearText(st.year), "ir-year", "end");
          if (evShown) T(svg, SW - 8, 44, evShown, "ir-pole", "end");
        }
      }
      svg.onclick = (e) => { if (locked || anim) return; const it = hit(K.point(svg, e), tapPts); if (it) pick(it); };
    }
    function arc(g, a, b, gen) {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < 6) return;
      const mx = (a[0] + b[0]) / 2 - dy * 0.22, my = (a[1] + b[1]) / 2 + dx * 0.22;
      S("path", { d: "M" + f1(a[0]) + "," + f1(a[1]) + "Q" + f1(mx) + "," + f1(my) + " " + f1(b[0]) + "," + f1(b[1]), class: "ir-arc" + (gen > 1 ? " far" : "") }, g);
      // arrowhead at b along the tangent of the curve
      const tx = b[0] - mx, ty = b[1] - my, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
      const tip = [b[0] - ux * 5, b[1] - uy * 5], s = 4.2;
      S("path", { d: "M" + f1(tip[0]) + "," + f1(tip[1]) + "L" + f1(tip[0] - ux * s - uy * s * 0.6) + "," + f1(tip[1] - uy * s + ux * s * 0.6) + "L" + f1(tip[0] - ux * s + uy * s * 0.6) + "," + f1(tip[1] - uy * s - ux * s * 0.6) + "Z", class: "ir-arrow" + (gen > 1 ? " far" : "") }, g);
    }

    // ================================================================ B: Aus Sicht von
    const BW = 360, BH = 380, BCX = BW / 2, BCY = BH / 2 + 4, SR = Math.min(BW, BH) / 2 - 22;
    let sichtAnim = null; // a new centre glides into the middle: {from: layout of the old centre, t0}
    /** every point at its true distance from the centre c (a current or "me"), in the direction it has on the map */
    function sichtLayout(c) {
      const meOk = hasMe() && meCount() >= 3;
      const dc = c === "me" ? meDists() : M.D[c];
      const zc = c === "me" ? placeOut(meDists(), M.Z) : M.Z[c];
      const far = Math.max(...dc.filter((_, i) => c === "me" || i !== c));
      const top = Math.max(10, Math.ceil(far / 10) * 10), sc = SR / top;
      const at = (d, z) => { const a = Math.atan2(-(z[1] - zc[1]), z[0] - zc[0]); return [BCX + d * sc * Math.cos(a), BCY + d * sc * Math.sin(a)]; };
      const P = CUR.map((_, i) => (i === c ? [BCX, BCY] : at(dc[i], M.Z[i])));
      const PD = DEN.map((d, k) => at(c === "me" ? partDist(st.me, d.v, M.w) : partDist(d.v, CUR[c].v, M.w), M.ZD[k]));
      const me = !meOk ? null : c === "me" ? [BCX, BCY] : at(partDist(st.me, CUR[c].v, M.w), placeOut(meDists(), M.Z));
      return { c, dc, top, sc, P, PD, me };
    }
    function moveCenter(c) {
      if (c === st.center) return;
      if (st.view === "sicht" && !reduceMotion()) {
        sichtAnim = { from: sichtLayout(st.center), t0: performance.now() };
        st.center = c;
        requestAnimationFrame(sichtFrame);
      } else st.center = c;
    }
    function sichtFrame(now) {
      if (!sichtAnim) return;
      const u = Math.min(1, (now - sichtAnim.t0) / 650);
      if (u >= 1) { sichtAnim = null; paintStage(); return; }
      paintStage(ease(u));
      requestAnimationFrame(sichtFrame);
    }
    function drawSicht(svg, t) {
      if (st.center === "me" && !(hasMe() && meCount() >= 3)) st.center = BY.classlib;
      const c = st.center, L1 = sichtLayout(c), moving = !!sichtAnim;
      let L = L1;
      if (moving) {
        const u = t == null ? 0 : t, L0 = sichtAnim.from;
        const mix = (p, q) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
        L = Object.assign({}, L1, {
          sc: L0.sc + (L1.sc - L0.sc) * u, P: L1.P.map((q, i) => mix(L0.P[i], q)), PD: L1.PD.map((q, k) => mix(L0.PD[k], q)),
          me: L1.me && L0.me ? mix(L0.me, L1.me) : null,
        });
      }
      S("rect", { x: 0, y: 0, width: BW, height: BH, rx: 12, class: "ir-sea" }, svg);
      for (let r = 10; r <= L1.top; r += 10) {
        S("circle", { cx: BCX, cy: BCY, r: f1(r * L.sc), class: "ir-ring" + (r % 20 ? "" : " even") }, svg);
        if (!moving) T(svg, BCX + 3, BCY - r * L.sc + 9, String(r), "ir-ringlab", "start");
      }
      const gD = S("g", null, svg), gL = S("g", null, svg), tapPts = [];
      if (st.thinkers) DEN.forEach((d, k) => {
        const [x, y] = L.PD[k];
        const p = S("path", { d: starPath(x, y, 4.2, 4, 0.42), class: "ir-den" + (famOn(d.ci) ? "" : " dim") }, gD);
        p.style.fill = FAM[CUR[d.ci].f].color;
        tapPts.push({ x, y, it: { t: "d", i: k }, reach: 12 });
      });
      CUR.forEach((cur, i) => {
        if (i === c) return;
        const [x, y] = L.P[i];
        const dot = S("circle", { cx: f1(x), cy: f1(y), r: 3.8, class: "ir-dot" + (famOn(i) ? "" : " dim") }, gD);
        dot.style.fill = FAM[cur.f].color;
        if (st.cmp && st.cmp.t === "c" && st.cmp.i === i) S("circle", { cx: f1(x), cy: f1(y), r: 8, class: "ir-cmp" }, gD);
        tapPts.push({ x, y, it: { t: "c", i } });
      });
      if (L.me && c !== "me") {
        S("path", { d: starPath(L.me[0], L.me[1], 7.5, 5, 0.45), class: "ir-me" }, gD);
        tapPts.push({ x: L.me[0], y: L.me[1], it: { t: "me" }, reach: 18 });
      }
      if (c === "me") S("path", { d: starPath(BCX, BCY, 10, 5, 0.45), class: "ir-me" }, gD);
      else {
        const [x, y] = L.P[c];
        const dot = S("circle", { cx: f1(x), cy: f1(y), r: 7, class: "ir-dot" }, gD);
        dot.style.fill = FAM[CUR[c].f].color;
        S("circle", { cx: f1(x), cy: f1(y), r: 11, class: "ir-focus" }, gD);
        tapPts.push({ x, y, it: { t: "c", i: c }, reach: 14 });
      }
      if (!moving) {
        // labels: the centre, one's own star, the eight nearest, then the main currents where there is room
        const order = CUR.map((_, i) => i).filter((i) => i !== c).sort((a, b) => L1.dc[a] - L1.dc[b]);
        const items = [{ x: BCX, y: BCY, r: 9, text: c === "me" ? "Du" : short(c), fs: 11, weight: 800, strong: true, cls: "ir-label strong" + (c === "me" ? " me" : "") }];
        if (L.me && c !== "me") items.push({ x: L.me[0], y: L.me[1], r: 8, text: "Du", fs: 11, weight: 800, strong: true, cls: "ir-label strong me" });
        order.slice(0, 8).forEach((i, k) => items.push({ x: L.P[i][0], y: L.P[i][1], r: 4, text: short(i), fs: 9.5, weight: k < 3 ? 700 : 600, strong: k < 3, cls: "ir-label" }));
        order.slice(8).forEach((i) => { if (CUR[i].m && famOn(i)) items.push({ x: L.P[i][0], y: L.P[i][1], r: 4, text: short(i), fs: 9, weight: 600, cls: "ir-label" }); });
        placeLabels(items, tapPts.map((p) => ({ x: p.x, y: p.y, r: 4.5 })), [2, 2, BW - 2, BH - 16]).forEach((Lb, k) => {
          if (Lb) T(gL, Lb.x, Lb.y, items[k].text, items[k].cls, Lb.anchor).style.fontSize = items[k].fs + "px";
        });
        T(svg, 8, BH - 8, "Ringe: Abstand in Punkten von 100", "ir-pole", "start");
      }
      svg.onclick = (e) => { if (locked || sichtAnim) return; const it = hit(K.point(svg, e), tapPts); if (it) pick(it); };
    }

    // ================================================================ G: Achsen ziehen (star coordinates)
    const GW = 360, GH = 360, GCX = GW / 2, GCY = GH / 2, RL = 128, RS = RL * 0.42;
    const means = AX.map((_, j) => CUR.reduce((s, c) => s + c.v[j], 0) / N);
    const dirs = AX.map((_, j) => -Math.PI / 2 + (2 * Math.PI * j) / NA);
    function starProj(L) {
      return CUR.map((c) => {
        let x = 0, y = 0;
        c.v.forEach((v, j) => { const t = ((v - means[j]) / 5) * L[j]; x += t * Math.cos(dirs[j]); y += t * Math.sin(dirs[j]); });
        return [x, y];
      });
    }
    const baseR = (() => { const P0 = starProj(AX.map(() => 1)); return Math.max(...P0.map((p) => Math.hypot(p[0], p[1]))); })();
    let spoke = null, fromGrip = false; // the spoke being pulled; the tap that ends a pull chooses nothing
    function setSpoke(j, len) {
      st.L[j] = K.clamp(len, 0, 2.6);
      paintStage();
      paintPanel();
    }
    function drawSpeichen(svg) {
      const cx = GCX, cy = GCY, Rh = (RL - 26) / baseR;
      S("rect", { x: 0, y: 0, width: GW, height: GH, rx: 12, class: "ir-sea" }, svg);
      S("circle", { cx, cy, r: RL, class: "ir-ring" }, svg);
      S("circle", { cx, cy, r: f1(RS), class: "ir-ring" }, svg);
      const P = starProj(st.L).map(([x, y]) => [cx + x * Rh, cy + y * Rh]);
      const gS = S("g", null, svg), gD = S("g", null, svg), gH = S("g", null, svg), gL = S("g", null, svg);
      const spokeBoxes = []; // the axis names at the rim; the labels of the currents keep clear of them
      AX.forEach((a, j) => {
        const ca = Math.cos(dirs[j]), sa = Math.sin(dirs[j]), L = Math.min(st.L[j] * RS, RL + 18), long = st.L[j] > 1.05, zero = st.L[j] < 0.05;
        S("line", { x1: cx, y1: cy, x2: f1(cx + ca * RL), y2: f1(cy + sa * RL), class: "ir-spoke" }, gS);
        S("line", { x1: cx, y1: cy, x2: f1(cx + ca * L), y2: f1(cy + sa * L), class: "ir-spoke on" + (long ? " long" : "") }, gS);
        const tx = cx + ca * (RL + 6), ty = cy + sa * (RL + 6) + 3.5, anchor = ca > 0.3 ? "start" : ca < -0.3 ? "end" : "middle";
        T(gS, tx, ty, a.name, "ir-spokelab" + (long ? " long" : zero ? " zero" : ""), anchor).style.fontSize = "9px";
        spokeBoxes.push(textBox(tx, ty, a.name, anchor, 9, long ? 800 : 650));
      });
      const tapPts = [];
      CUR.forEach((c, i) => {
        const dot = S("circle", { cx: f1(P[i][0]), cy: f1(P[i][1]), r: 3.2, class: "ir-dot" + (famOn(i) ? "" : " dim") }, gD);
        dot.style.fill = FAM[c.f].color;
        tapPts.push({ x: P[i][0], y: P[i][1], it: { t: "c", i } });
      });
      const fc = st.focus && st.focus.t === "c" ? st.focus.i : null;
      if (fc != null) S("circle", { cx: f1(P[fc][0]), cy: f1(P[fc][1]), r: 8, class: "ir-focus" }, gD);
      // grips: a wide invisible ring for the finger and the visible handle on top, pulled along the spoke
      AX.forEach((a, j) => {
        const L = Math.min(st.L[j] * RS, RL + 18), hx = cx + Math.cos(dirs[j]) * L, hy = cy + Math.sin(dirs[j]) * L;
        S("circle", { cx: f1(hx), cy: f1(hy), r: 15, class: "ir-grip", "data-j": j }, gH);
        S("circle", {
          cx: f1(hx), cy: f1(hy), r: 6.5, class: "ir-handle" + (st.L[j] > 1.05 ? " long" : ""), "data-j": j, tabindex: "0", role: "slider",
          "aria-label": a.name + ": Länge der Speiche", "aria-valuemin": "0", "aria-valuemax": "2.6", "aria-valuenow": st.L[j].toFixed(1),
        }, gH);
      });
      const items = [];
      if (fc != null) items.push({ x: P[fc][0], y: P[fc][1], r: 6, text: short(fc), fs: 10.5, weight: 800, strong: true, cls: "ir-label strong" });
      ["classlib", "marxism", "nazism", "stalinism", "anarch", "green", "chrdem", "conf"].forEach((id) => {
        const i = BY[id];
        if (i != null && i !== fc) items.push({ x: P[i][0], y: P[i][1], r: 3.5, text: short(i), fs: 9.5, weight: 600, cls: "ir-label" });
      });
      placeLabels(items, tapPts.map((p) => ({ x: p.x, y: p.y, r: 3.6 })), [2, 2, GW - 2, GH - 2], spokeBoxes).forEach((L, k) => {
        if (L) T(gL, L.x, L.y, items[k].text, items[k].cls, L.anchor).style.fontSize = items[k].fs + "px";
      });
      // the svg stays while its content is redrawn, so a pull keeps its pointer
      const jOf = (e) => { const v = e.target && e.target.getAttribute ? e.target.getAttribute("data-j") : null; return v == null ? null : +v; };
      svg.onpointerdown = (e) => {
        const j = jOf(e);
        if (locked || j == null) return;
        spoke = j;
        fromGrip = true;
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* older engines */ }
        e.preventDefault();
      };
      svg.onpointermove = (e) => {
        if (spoke == null) return;
        e.preventDefault();
        const pt = K.point(svg, e);
        setSpoke(spoke, ((pt.x - cx) * Math.cos(dirs[spoke]) + (pt.y - cy) * Math.sin(dirs[spoke])) / RS);
      };
      svg.onpointerup = svg.onpointercancel = () => { spoke = null; };
      svg.onclick = (e) => {
        if (fromGrip) { fromGrip = false; return; }
        if (locked) return;
        const it = hit(K.point(svg, e), tapPts);
        if (it) pick(it);
      };
      svg.onkeydown = (e) => {
        const j = jOf(e), d = { ArrowUp: 0.1, ArrowRight: 0.1, ArrowDown: -0.1, ArrowLeft: -0.1 }[e.key];
        if (locked || j == null || !d) return;
        e.preventDefault();
        setSpoke(j, st.L[j] + d);
        const h = svg.querySelector('.ir-handle[data-j="' + j + '"]');
        if (h) h.focus();
      };
    }
    function speichenNear(i, k) {
      const P = starProj(st.L);
      return CUR.map((_, j) => j).filter((j) => j !== i).sort((a, b) => Math.hypot(P[a][0] - P[i][0], P[a][1] - P[i][1]) - Math.hypot(P[b][0] - P[i][0], P[b][1] - P[i][1])).slice(0, k);
    }

    // ================================================================ H: Drehen (three principal components)
    const HW = 360, HH = 350;
    let turn = null; // a finger turning the cloud
    function threeD() {
      if (M.three) return M.three;
      const P = M.P, [ux, uy] = orientPlane(P.vecs[0], P.vecs[1]);
      let uz = P.vecs[2].slice();
      if (uz[AXI.wor] < 0) uz = uz.map((x) => -x);
      const C = M.X.map((r) => [P.proj(r, ux), P.proj(r, uy), P.proj(r, uz)]);
      const CD = M.XD.map((r) => [P.proj(r, ux), P.proj(r, uy), P.proj(r, uz)]);
      const E = Math.max(...C.flat().map(Math.abs)) || 1;
      M.three = { C, CD, E, uz, share2: (P.vals[0] + P.vals[1]) / P.total, share3: (P.vals[0] + P.vals[1] + P.vals[2]) / P.total };
      return M.three;
    }
    function drawDrehen(svg) {
      const D3 = threeD(), E = D3.E;
      S("rect", { x: 0, y: 0, width: HW, height: HH, rx: 12, class: "ir-sea" }, svg);
      const ps = st.yaw, ph = st.pitch, Dc = 4.2 * E, Ksc = (HH / 2 - 18) / (1.3 * E);
      const pr = ([x, y, z]) => {
        const x1 = x * Math.cos(ps) + z * Math.sin(ps), z1 = -x * Math.sin(ps) + z * Math.cos(ps);
        const y2 = y * Math.cos(ph) - z1 * Math.sin(ph), z2 = y * Math.sin(ph) + z1 * Math.cos(ph), s = Dc / (Dc - z2);
        return [HW / 2 + x1 * s * Ksc, HH / 2 - y2 * s * Ksc, z2, s];
      };
      const yf = -1.1 * E;
      for (let k = -2; k <= 2; k++) {
        const a = pr([(k * E) / 2, yf, -E]), b = pr([(k * E) / 2, yf, E]), c = pr([-E, yf, (k * E) / 2]), d = pr([E, yf, (k * E) / 2]);
        S("line", { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), class: "ir-floor" }, svg);
        S("line", { x1: f1(c[0]), y1: f1(c[1]), x2: f1(d[0]), y2: f1(d[1]), class: "ir-floor" }, svg);
      }
      const items3 = CUR.map((c, i) => ({ it: { t: "c", i }, p: D3.C[i], color: FAM[c.f].color, on: famOn(i) }));
      if (st.thinkers) DEN.forEach((d, k) => items3.push({ it: { t: "d", i: k }, p: D3.CD[k], color: FAM[CUR[d.ci].f].color, on: famOn(d.ci), den: true }));
      const proj = items3.map((o) => ({ o, q: pr(o.p), fl: pr([o.p[0], yf, o.p[2]]) }));
      proj.sort((a, b) => a.q[2] - b.q[2]); // far ones first
      const gD = S("g", null, svg), gL = S("g", null, svg), tapPts = [];
      proj.forEach(({ o, q, fl }) => {
        const stem = S("line", { x1: f1(q[0]), y1: f1(q[1]), x2: f1(fl[0]), y2: f1(fl[1]), class: "ir-stem" + (o.on ? "" : " dim") }, gD);
        stem.style.stroke = o.color;
        S("ellipse", { cx: f1(fl[0]), cy: f1(fl[1]), rx: 1.8, ry: 0.8, class: "ir-foot" }, gD);
        let el;
        if (o.den) el = S("path", { d: starPath(q[0], q[1], 4.2 * q[3], 4, 0.42), class: "ir-den" + (o.on ? "" : " dim") }, gD);
        else el = S("circle", { cx: f1(q[0]), cy: f1(q[1]), r: f1(3.6 * q[3]), class: "ir-dot" + (o.on ? "" : " dim") }, gD);
        el.style.fill = o.color;
        if (same(o.it, st.focus)) S("circle", { cx: f1(q[0]), cy: f1(q[1]), r: f1(8 * q[3]), class: "ir-focus" }, gD);
        tapPts.push({ x: q[0], y: q[1], it: o.it, reach: 14 });
      });
      const items = [], fc = st.focus && st.focus.t === "c" ? st.focus.i : null;
      if (st.focus && st.focus.t !== "me") {
        const f = proj.find((x) => same(x.o.it, st.focus));
        if (f) items.push({ x: f.q[0], y: f.q[1], r: 6, text: shortOf(st.focus), fs: 10.5, weight: 800, strong: true, cls: "ir-label strong" });
      }
      proj.slice().reverse().forEach(({ o, q }) => {
        if (o.it.t === "c" && CUR[o.it.i].m && o.it.i !== fc && o.on) items.push({ x: q[0], y: q[1], r: 3.6 * q[3], text: short(o.it.i), fs: 9.5, weight: 600, cls: "ir-label" });
      });
      placeLabels(items, tapPts.map((p) => ({ x: p.x, y: p.y, r: 4 })), [2, 2, HW - 2, HH - 18]).forEach((L, k) => {
        if (L) T(gL, L.x, L.y, items[k].text, items[k].cls, L.anchor).style.fontSize = items[k].fs + "px";
      });
      T(svg, 8, HH - 8, "Mit dem Finger drehen", "ir-pole", "start");
      // turning: a drag turns (the svg stays while it is redrawn), a tap without movement chooses
      svg.setAttribute("tabindex", "0");
      svg.onpointerdown = (e) => {
        if (locked) return;
        turn = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, moved: false };
        try { svg.setPointerCapture(e.pointerId); } catch (err) { /* older engines */ }
      };
      svg.onpointermove = (e) => {
        if (!turn) return;
        const dx = e.clientX - turn.x, dy = e.clientY - turn.y;
        if (!turn.moved && Math.hypot(dx, dy) < 6) return;
        turn.moved = true;
        e.preventDefault();
        st.yaw = turn.yaw + dx * 0.012;
        st.pitch = K.clamp(turn.pitch + dy * 0.01, -1.2, 1.2);
        paintStage();
      };
      svg.onpointerup = (e) => {
        if (!turn) return;
        const moved = turn.moved;
        turn = null;
        if (!moved) { const it = hit(K.point(svg, e), tapPts); if (it) pick(it); }
      };
      svg.onpointercancel = () => { turn = null; };
      svg.onkeydown = (e) => {
        const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
        if (locked || !k) return;
        e.preventDefault();
        st.yaw += k[0];
        st.pitch = K.clamp(st.pitch + k[1], -1.2, 1.2);
        paintStage();
      };
    }

    // ================================================================ I: Brückenpfad
    function graphs() {
      if (M.graph) return M.graph;
      const k = 4, adj = CUR.map(() => new Map());
      CUR.forEach((_, i) => M.near[i].slice(0, k).forEach((j) => { adj[i].set(j, M.D[i][j]); adj[j].set(i, M.D[i][j]); }));
      const lin = CUR.map(() => new Map());
      CUR.forEach((c, i) => (c.par || []).forEach((p) => { if (p in BY) { const j = BY[p]; lin[i].set(j, M.D[i][j]); lin[j].set(i, M.D[i][j]); } }));
      M.graph = { adj, lin };
      return M.graph;
    }
    function route(G, cost, s, t) {
      const dist0 = CUR.map(() => Infinity), prev = CUR.map(() => -1), done = CUR.map(() => false);
      dist0[s] = 0;
      for (;;) {
        let u = -1;
        for (let i = 0; i < N; i++) if (!done[i] && dist0[i] < Infinity && (u < 0 || dist0[i] < dist0[u])) u = i;
        if (u < 0 || u === t) break;
        done[u] = true;
        G[u].forEach((d, v) => { const nd = dist0[u] + cost(d); if (nd < dist0[v]) { dist0[v] = nd; prev[v] = u; } });
      }
      if (dist0[t] === Infinity) return null;
      const path = [];
      for (let v = t; v >= 0; v = prev[v]) path.unshift(v);
      return path;
    }
    function mainAxis(a, b) {
      let best = 0, bj = 0;
      AX.forEach((_, j) => { const d = M.w[j] * (CUR[b].v[j] - CUR[a].v[j]) ** 2; if (d > best) { best = d; bj = j; } });
      return bj;
    }
    function drawPfad(svg) {
      const pos = sternPositions(M), P = pos.P;
      const G = graphs();
      const sim = route(G.adj, (d) => d * d, st.from, st.to);
      const lin = route(G.lin, (d) => d, st.from, st.to);
      S("rect", { x: 0, y: 0, width: SW, height: SH, rx: 12, class: "ir-sea" }, svg);
      let net = "";
      G.adj.forEach((m, i) => m.forEach((_, j) => { if (j > i) net += "M" + f1(P[i][0]) + "," + f1(P[i][1]) + "L" + f1(P[j][0]) + "," + f1(P[j][1]); }));
      S("path", { d: net, class: "ir-net" }, svg);
      const a = P[st.from], b = P[st.to];
      S("line", { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), class: "ir-crow" }, svg);
      const poly = (path, cls) => { if (path && path.length > 1) S("path", { d: "M" + path.map((i) => f1(P[i][0]) + "," + f1(P[i][1])).join("L"), class: cls }, svg); };
      poly(lin, "ir-lin");
      poly(sim, "ir-sim");
      const tapPts = [], gD = S("g", null, svg), gL = S("g", null, svg);
      const onPath = new Set((sim || []).concat(lin || []));
      CUR.forEach((c, i) => {
        const dot = S("circle", { cx: f1(P[i][0]), cy: f1(P[i][1]), r: onPath.has(i) ? 4.6 : 2.8, class: "ir-dot" + (onPath.has(i) ? "" : " faint") }, gD);
        dot.style.fill = FAM[c.f].color;
        tapPts.push({ x: P[i][0], y: P[i][1], it: { t: "c", i } });
      });
      [st.from, st.to].forEach((i) => S("circle", { cx: f1(P[i][0]), cy: f1(P[i][1]), r: 8.5, class: "ir-focus" }, gD));
      const items = [];
      [st.from, st.to].forEach((i) => items.push({ x: P[i][0], y: P[i][1], r: 7, text: short(i), fs: 10.5, weight: 800, strong: true, cls: "ir-label strong" }));
      onPath.forEach((i) => { if (i !== st.from && i !== st.to) items.push({ x: P[i][0], y: P[i][1], r: 5, text: short(i), fs: 9.5, weight: 650, strong: true, cls: "ir-label" }); });
      placeLabels(items, tapPts.map((p) => ({ x: p.x, y: p.y, r: 4 })), [2, 2, SW - 2, SH - 2]).forEach((L, k) => { if (L) T(gL, L.x, L.y, items[k].text, items[k].cls, L.anchor).style.fontSize = items[k].fs + "px"; });
      svg.onclick = (e) => { if (locked) return; const it = hit(K.point(svg, e), tapPts); if (it) pick(it); };
      return { sim, lin };
    }

    // ================================================================ K: Wellen (Andrews curves)
    const KW = 360, KH = 300, TS = 160;
    function waves() {
      if (M.waves) return M.waves;
      const P = M.P, scores = M.X.map((r) => P.vecs.map((u) => P.proj(r, u)));
      const ts = Array.from({ length: TS + 1 }, (_, k) => -Math.PI + (2 * Math.PI * k) / TS);
      const wave = (s, t) => s.reduce((acc, x, k) => acc + (k === 0 ? x / Math.SQRT2 : x * (k % 2 ? Math.sin(Math.ceil(k / 2) * t) : Math.cos((k / 2) * t))), 0);
      const Y = scores.map((s) => ts.map((t) => wave(s, t)));
      const E = Math.max(...Y.flat().map(Math.abs)) || 1;
      M.waves = { scores, ts, Y, E, wave };
      return M.waves;
    }
    /** the distance read off the waves: the root of the mean squared gap, times the square root of two */
    function gapOf(a, b) {
      const Wv = waves(), n = 720;
      let s = 0;
      for (let k = 0; k < n; k++) { const t = -Math.PI + (2 * Math.PI * (k + 0.5)) / n, d = Wv.wave(Wv.scores[a], t) - Wv.wave(Wv.scores[b], t); s += d * d; }
      return Math.sqrt((s / n) * 2);
    }
    function drawWellen(svg) {
      const Wv = waves();
      const x0 = 8, x1 = KW - 92, ym = KH / 2 - 6, ys = (KH / 2 - 22) / Wv.E;
      const X = (k) => x0 + ((x1 - x0) * k) / TS, Yp = (v) => ym - v * ys;
      S("rect", { x: 0, y: 0, width: KW, height: KH, rx: 12, class: "ir-sea" }, svg);
      S("line", { x1: x0, y1: ym, x2: x1, y2: ym, class: "ir-floor" }, svg);
      const fc = st.focus && st.focus.t === "c" ? st.focus.i : null, cc = st.cmp && st.cmp.t === "c" ? st.cmp.i : null;
      if (fc != null && cc != null) {
        const top = Wv.Y[fc].map((v, k) => f1(X(k)) + "," + f1(Yp(v))).join("L");
        const bot = Wv.Y[cc].map((v, k) => f1(X(k)) + "," + f1(Yp(v))).reverse().join("L");
        S("path", { d: "M" + top + "L" + bot + "Z", class: "ir-gap" }, svg);
      }
      const line = (i, cls) => { const p = S("path", { d: "M" + Wv.Y[i].map((v, k) => f1(X(k)) + "," + f1(Yp(v))).join("L"), class: cls }, svg); p.style.stroke = FAM[CUR[i].f].color; return p; };
      CUR.forEach((c, i) => { if (i !== fc && i !== cc) line(i, "ir-wave" + (famOn(i) ? "" : " dim")); });
      const ends = [];
      [cc, fc].forEach((i) => { if (i != null) { line(i, "ir-wave on"); ends.push({ i, y: Yp(Wv.Y[i][TS]) }); } });
      ends.sort((a, b) => a.y - b.y);
      for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 13) ends[k].y = ends[k - 1].y + 13;
      ends.forEach((e) => T(svg, x1 + 6, e.y + 3.5, short(e.i), "ir-label strong", "start").style.fontSize = "10px");
      T(svg, x0, KH - 8, "−π", "ir-pole", "start");
      T(svg, (x0 + x1) / 2, KH - 8, "0", "ir-pole", "middle");
      T(svg, x1, KH - 8, "π", "ir-pole", "end");
      svg.onclick = (e) => {
        if (locked) return;
        const pt = K.point(svg, e), k = Math.round(((pt.x - x0) / (x1 - x0)) * TS);
        if (k < 0 || k > TS) return;
        let best = null;
        CUR.forEach((_, i) => { const d = Math.abs(Yp(Wv.Y[i][k]) - pt.y); if (d < 14 && (!best || d < best.d)) best = { d, i }; });
        if (best) pick({ t: "c", i: best.i });
      };
    }

    // ---------------------------------------------------------------- the stage: one drawing per view, kept while the view stays
    let lastPfad = null, stageSvg = null, stageView = null;
    const SIZE = { stern: [SW, SH], sicht: [BW, BH], speichen: [GW, GH], drehen: [HW, HH], pfad: [SW, SH], wellen: [KW, KH] };
    function paintStage(t) {
      if (!stageSvg || stageView !== st.view) {
        stage.innerHTML = "";
        stageSvg = K.root(stage, SIZE[st.view][0], SIZE[st.view][1], VIEWS.find((v) => v.id === st.view).label);
        stageSvg.classList.add("ir");
        stageView = st.view;
        stage.classList.toggle("turn", st.view === "drehen");
        spoke = null;
        turn = null;
      } else K.clear(stageSvg);
      if (st.view === "stern") drawStern(stageSvg, t);
      else if (st.view === "sicht") drawSicht(stageSvg, t);
      else if (st.view === "speichen") drawSpeichen(stageSvg);
      else if (st.view === "drehen") drawDrehen(stageSvg);
      else if (st.view === "pfad") lastPfad = drawPfad(stageSvg);
      else drawWellen(stageSvg);
    }

    // ---------------------------------------------------------------- below the stage: faithfulness, route, captions
    function paintExtra() {
      extra.innerHTML = "";
      if (st.view === "stern") {
        if (st.color !== "fam") {
          const a = AX[AXI[st.color]];
          extra.append(LW.el("div", { class: "lw-ir-scale" }, [
            LW.el("span", { text: a.l }), LW.el("i", { class: "bar" }), LW.el("span", { text: a.r }),
          ]));
        }
        const det = LW.el("details", { class: "lw-ir-more" }, [LW.el("summary", { text: "Wie treu ist die Karte?" })]);
        det.addEventListener("toggle", () => { if (det.open && det.children.length === 1) det.append(faithful()); });
        extra.append(det);
      } else if (st.view === "pfad" && lastPfad) extra.append(itinerary(lastPfad));
      else if (st.view === "drehen") {
        const D3 = threeD();
        const top = AX.map((a, j) => [Math.abs(D3.uz[j]), j]).sort((x, y) => y[0] - x[0]).slice(0, 3).map(([, j]) => AX[j].name);
        extra.append(LW.el("div", { class: "lw-ir-note", text: "Die flache Karte der beiden stärksten Richtungen zeigt " + pct(D3.share2) + " der Unterschiede, mit der Tiefe sind es " + pct(D3.share3) + ". Die Tiefe trennt vor allem nach " + and(top) + "." }));
      } else if (st.view === "wellen") {
        extra.append(LW.el("div", { class: "lw-ir-note", text: "Jede Welle setzt sich aus den Werten einer Strömung zusammen, die wichtigsten Richtungen zuerst (Andrews-Kurven). Wie weit zwei Wellen im Mittel auseinanderliegen (die Wurzel aus dem doppelten Mittel der quadrierten Lücke), ist genau ihr Abstand im vollen Raum. Tippe zwei Wellen an, um sie zu vergleichen." }));
        const fc = st.focus && st.focus.t === "c" ? st.focus.i : null, cc = st.cmp && st.cmp.t === "c" ? st.cmp.i : null;
        if (fc != null && cc != null) {
          extra.append(LW.el("div", { class: "lw-ir-check" }, [
            LW.el("div", null, [LW.el("b", { text: fmt1(gapOf(fc, cc)) }), LW.el("span", { text: "aus den Wellen gemessen" })]),
            LW.el("div", null, [LW.el("b", { text: fmt1(M.D[fc][cc]) }), LW.el("span", { text: "Abstand von " + short(fc) + " und " + short(cc) + " über alle Achsen" })]),
          ]));
        }
      } else if (st.view === "speichen") {
        extra.append(LW.el("div", { class: "lw-ir-note", text: "Jede Strömung liegt dort, wohin ihre Werte sie entlang der Speichen schieben (Star Coordinates). Ziehe an den Griffen: Eine lange Speiche gibt ihrer Achse mehr Gewicht, eine Speiche in der Mitte schaltet sie ab." }));
      } else if (st.view === "sicht") {
        extra.append(LW.el("div", { class: "lw-ir-note", text: "Der Abstand zur Mitte ist der echte Abstand über alle gewichteten Achsen; die Richtung kommt von der Karte. Tippe eine andere Strömung an, um sie in die Mitte zu holen." }));
      }
    }
    const pct = (x) => Math.round(x * 100) + " %";
    const and = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " und " + xs[xs.length - 1]);
    function faithful() {
      if (!M.fid) M.fid = fidelity(M.Z, M.D, 5);
      const F = M.fid, g = grads(M.Z, CUR.map((c) => c.v));
      const box = LW.el("div", { class: "lw-ir-faith" });
      // rose: where each axis rises on the map; the length is the share of the axis the map carries
      const rw = 320, rh = 214, svg = K.root(box, rw, rh, "Kompassrose der Achsen");
      svg.classList.add("ir");
      const cx = rw / 2, cy = rh / 2, rr = 70;
      S("circle", { cx, cy, r: rr, class: "ir-ring" }, svg);
      S("circle", { cx, cy, r: rr / 2, class: "ir-ring" }, svg);
      const order = g.map((x, j) => [x.r2, j]).sort((a, b) => b[0] - a[0]);
      // the names stand in two columns beside the rose, each joined to the point where its direction meets the ring
      const cols = [[], []];
      order.forEach(([r2, j]) => {
        const len = Math.hypot(g[j].b, g[j].c) || 1, ux = g[j].b / len, uy = -g[j].c / len;
        S("line", { x1: cx, y1: cy, x2: f1(cx + ux * rr), y2: f1(cy + uy * rr), class: "ir-rose-dir" }, svg);
        S("line", { x1: cx, y1: cy, x2: f1(cx + ux * rr * r2), y2: f1(cy + uy * rr * r2), class: "ir-rose " + AX[j].d }, svg);
        cols[ux >= 0 ? 1 : 0].push({ j, rx: cx + ux * rr, ry: cy + uy * rr, ly: cy + uy * (rr + 6) });
      });
      const gap = 12.5, lo = 10, hi = rh - 6;
      cols.forEach((col, side) => {
        col.sort((a, b) => a.ly - b.ly);
        let y = lo;
        col.forEach((o) => { o.ly = Math.max(o.ly, y); y = o.ly + gap; });
        let yMax = hi;
        for (let k = col.length - 1; k >= 0; k--) { col[k].ly = Math.min(col[k].ly, yMax); yMax = col[k].ly - gap; }
        const sx = side ? 1 : -1, lx = cx + sx * (rr + 22);
        col.forEach((o) => {
          S("path", { d: "M" + f1(o.rx) + "," + f1(o.ry) + "L" + f1(cx + sx * (rr + 14)) + "," + f1(o.ly - 3) + "H" + f1(lx - sx * 3), class: "ir-lead" }, svg);
          T(svg, lx, o.ly, AX[o.j].name, "ir-label", side ? "start" : "end").style.fontSize = "9px";
        });
      });
      const list = LW.el("div", { class: "lw-ir-r2" });
      order.forEach(([r2, j]) => list.append(LW.el("div", { class: "it" }, [
        LW.el("span", { class: "n", text: AX[j].name }), LW.el("span", { class: "b" }, [LW.el("i", { class: AX[j].d, style: "width:" + Math.round(r2 * 100) + "%" })]), LW.el("span", { class: "v", text: pct(r2) }),
      ])));
      const doms = LW.el("div", { class: "lw-ir-doms" }, DOM.map((d) => LW.el("span", null, [LW.el("i", { class: d.id }), LW.el("span", { text: d.name })])));
      box.append(LW.el("div", { class: "lw-ir-note", text: "Kompassrose: In diese Richtung steigt jede Achse auf der Karte; die Länge ist der Anteil der Achse, den die flache Karte trägt." }), doms, list);
      // Shepard diagram: true distance against distance on the map
      const sw = 300, sh = 200, sv = K.root(box, sw, sh, "Wahre Abstände gegen Abstände auf der Karte");
      sv.classList.add("ir");
      const mx = Math.max(...M.D.flat()), my = Math.max(...F.md.flat()), m = Math.max(mx, my);
      const px = (v) => 30 + (v / m) * (sw - 40), py = (v) => sh - 26 - (v / m) * (sh - 36);
      S("line", { x1: 30, y1: sh - 26, x2: sw - 10, y2: sh - 26, class: "ir-floor" }, sv);
      S("line", { x1: 30, y1: sh - 26, x2: 30, y2: 10, class: "ir-floor" }, sv);
      S("line", { x1: f1(px(0)), y1: f1(py(0)), x2: f1(px(m)), y2: f1(py(m)), class: "ir-diag" }, sv);
      let d = "";
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) d += "M" + f1(px(M.D[i][j])) + "," + f1(py(F.md[i][j])) + "h1.2v1.2h-1.2z";
      S("path", { d, class: "ir-pairs" }, sv);
      const w0 = F.worst;
      S("circle", { cx: f1(px(M.D[w0.i][w0.j])), cy: f1(py(F.md[w0.i][w0.j])), r: 5, class: "ir-worst" }, sv);
      T(sv, (30 + sw - 10) / 2, sh - 8, "wahrer Abstand über alle Achsen", "ir-pole", "middle");
      const yl = T(sv, 12, (sh - 26 + 10) / 2, "Abstand auf der Karte", "ir-pole", "middle");
      yl.setAttribute("transform", "rotate(-90 12 " + f1((sh - 26 + 10) / 2) + ")");
      box.append(LW.el("div", { class: "lw-ir-stats" }, [
        LW.el("div", null, [LW.el("b", { text: K.fmt(F.r, 2) }), LW.el("span", { text: "Korrelation der Abstände" })]),
        LW.el("div", null, [LW.el("b", { text: K.fmt(F.kept, 1) + " von 5" }), LW.el("span", { text: "echte nächste Nachbarn liegen auch auf der Karte am nächsten" })]),
        LW.el("div", null, [LW.el("b", { text: short(w0.i) + " und " + short(w0.j) }), LW.el("span", { text: "am stärksten zusammengedrückt (rot): wahr " + r0(M.D[w0.i][w0.j]) + ", auf der Karte " + r0(F.md[w0.i][w0.j]) })]),
      ]));
      return box;
    }
    function itinerary(rt) {
      const box = LW.el("div", { class: "lw-ir-route" });
      const a = st.from, b = st.to;
      if (a === b) { box.append(LW.el("div", { class: "lw-ir-note", text: "Wähle zwei verschiedene Strömungen." })); return box; }
      const steps = (path) => path.slice(1).map((i, k) => M.D[path[k]][i]);
      const sim = rt.sim, lin = rt.lin;
      box.append(LW.el("div", { class: "lw-ir-h", text: "Kleinste Schritte von " + short(a) + " zu " + short(b) }));
      if (!sim) box.append(LW.el("div", { class: "lw-ir-note", text: "Über die nächsten Nachbarn gibt es keine Verbindung." }));
      else {
        const ol = LW.el("ol", { class: "lw-ir-steps" });
        sim.forEach((i, k) => {
          const li = LW.el("li", null, [LW.el("i", { style: "background:" + FAM[CUR[i].f].color }), LW.el("span", { class: "nm", text: CUR[i].n })]);
          if (k) {
            const j = mainAxis(sim[k - 1], i), up = CUR[i].v[j] > CUR[sim[k - 1]].v[j];
            li.append(LW.el("span", { class: "st", text: r0(M.D[sim[k - 1]][i]) + " · " + AX[j].name + ": " + (up ? AX[j].r : AX[j].l) }));
          }
          li.addEventListener("click", () => pick({ t: "c", i }));
          ol.append(li);
        });
        box.append(ol);
      }
      const parts = ["Luftlinie (rot gepunktet) " + r0(M.D[a][b]) + "."];
      if (sim) { const s = steps(sim); parts.push("Der Weg der kleinsten Schritte braucht " + s.length + (s.length === 1 ? " Schritt" : " Schritte") + ", keinen größer als " + r0(Math.max(...s)) + "."); }
      if (lin) parts.push("Der Weg der Abstammung (gestrichelt): " + lin.map((i, k) => short(i) + (k ? " (" + r0(M.D[lin[k - 1]][i]) + ")" : "")).join(" → ") + ".");
      else parts.push("Über die Abstammung sind die beiden nicht verbunden.");
      box.append(LW.el("div", { class: "lw-ir-note", text: parts.join(" ") + " Ähnlichkeit und Herkunft sind zwei verschiedene Fragen." }));
      return box;
    }

    // ---------------------------------------------------------------- panel: profile, comparison, own place
    /** the 15 axes as tracks: vals as a dot in color, other (if given) behind it; the colour "me" draws the diamond of
     *  one's own place; axes that do not count under the weighting are pale */
    function tracks(vals, color, other, otherColor) {
      const box = LW.el("div", { class: "lw-ik-dims lw-ir-dims" });
      const dot = (v, c, cls) => (c === "me" ? LW.el("i", { class: "me", style: "left:" + v * 10 + "%" }) : LW.el("i", { class: cls, style: "left:" + v * 10 + "%;background:" + c }));
      AX.forEach((a, j) => {
        const v = vals[j], o = other ? other[j] : null, wOn = st.on[j] && M.w[j] > 0;
        const dots = [];
        if (o != null) dots.push(dot(o, otherColor, "o"));
        if (v != null) dots.push(dot(v, color, null));
        box.append(LW.el("div", { class: "lw-ik-dim" + (wOn ? "" : " off") }, [
          LW.el("span", { class: "n", text: a.name }),
          LW.el("span", { class: "t" }, [LW.el("span", { class: "lw-ik-track" }, dots), LW.el("span", { class: "lw-ik-poles" }, [LW.el("span", { text: a.l }), LW.el("span", { text: a.r })])]),
          LW.el("span", { class: "v", text: v == null ? "–" : K.fmt(v, 1) }),
        ]));
      });
      return box;
    }
    function nearList(fromVals, exclude, k, label) {
      const ds = CUR.map((c, i) => ({ i, d: partDist(fromVals, c.v, M.w) })).filter((x) => !exclude.includes(x.i)).sort((a, b) => a.d - b.d).slice(0, k);
      const list = LW.el("div", { class: "lw-ir-near" });
      ds.forEach(({ i, d }) => {
        const b = LW.el("button", { type: "button", class: "lw-ir-near-it" }, [LW.el("i", { style: "background:" + FAM[CUR[i].f].color }), LW.el("span", { class: "nm", text: CUR[i].n }), LW.el("span", { class: "d", text: r0(d) })]);
        b.addEventListener("click", () => pick({ t: "c", i }));
        list.append(b);
      });
      return [LW.el("div", { class: "lw-ir-h", text: label }), list];
    }
    function comparison(a, b) {
      const va = valsOf(a), vb = valsOf(b), w = M.w;
      const parts = AX.map((_, j) => (va[j] == null || vb[j] == null ? 0 : w[j] * (va[j] - vb[j]) ** 2));
      const tot = parts.reduce((s, x) => s + x, 0) || 1;
      const t = LW.el("table", { class: "lw-km-cmp lw-ir-cmp" });
      t.append(LW.el("tr", null, [LW.el("th"), LW.el("th", { text: hy(shortOf(a)) }), LW.el("th", { text: hy(shortOf(b)) }), LW.el("th", { text: "Anteil" })]));
      AX.map((_, j) => j).sort((x, y) => parts[y] - parts[x]).forEach((j) => {
        const share = parts[j] / tot;
        t.append(LW.el("tr", { class: share >= 0.12 ? "diff" : "" }, [
          LW.el("td", { text: AX[j].name }),
          LW.el("td", { text: va[j] == null ? "–" : K.fmt(va[j], 1) }), LW.el("td", { text: vb[j] == null ? "–" : K.fmt(vb[j], 1) }),
          LW.el("td", null, [LW.el("span", { class: "lw-ir-share" }, [LW.el("i", { style: "width:" + Math.round(share * 100) + "%" })]), LW.el("span", { class: "p", text: pct(share) })]),
        ]));
      });
      const box = LW.el("div", { class: "lw-ir-prof" });
      box.append(LW.el("div", { class: "lw-km-name", text: "Vergleich: " + shortOf(a) + " und " + shortOf(b) }),
        LW.el("div", { class: "lw-km-sub", text: "Abstand " + r0(itemDist(a, b)) + " von 100 unter der Gewichtung »" + LENS[st.lens].name + "«. Die letzte Spalte zeigt, wie viel jede Achse zum Abstand beiträgt." }), t);
      return box;
    }
    function profile(it) {
      const box = LW.el("div", { class: "lw-ir-prof" });
      if (it.t === "c") {
        const c = CUR[it.i];
        box.append(LW.el("div", { class: "lw-km-name", text: c.n }), LW.el("div", { class: "lw-km-sub", text: FAM[c.f].name + " · seit " + yearText(c.y) + " · " + c.p }), LW.el("p", { class: "lw-ir-s", text: c.s }));
        box.append(tracks(c.v, FAM[c.f].color, hasMe() ? st.me : null, "me"));
        if (hasMe()) box.append(LW.el("div", { class: "lw-km-src", text: "Die Raute zeigt deinen Standort aus den Thesen." }));
        const parents = (c.par || []).map((p) => (p in BY ? CUR[BY[p]].n : ROOT[p] ? ROOT[p].n : null)).filter(Boolean);
        const kids = KIDS[it.i].map((k) => CUR[k].n);
        if (parents.length || kids.length) box.append(LW.el("div", { class: "lw-ir-lin" }, [
          parents.length ? LW.el("div", { text: "Herkunft: " + and(parents) }) : null, kids.length ? LW.el("div", { text: "Daraus entstand: " + and(kids) }) : null,
        ]));
        const thinkers = DEN.filter((d) => d.ci === it.i);
        if (thinkers.length) {
          const row = LW.el("div", { class: "lw-ir-den" }, [LW.el("span", { text: "Denker:" })]);
          thinkers.forEach((d) => {
            const b = LW.el("button", { type: "button", class: "lw-km-chip" }, [LW.el("span", { text: d.n }), LW.el("span", { class: "c", text: String(d.y < 0 ? -d.y + " v. Chr." : d.y) })]);
            b.addEventListener("click", () => pick({ t: "d", i: DEN.indexOf(d) }));
            row.append(b);
          });
          box.append(row);
        }
        box.append(...nearList(c.v, [it.i], 5, "Am nächsten im vollen Raum"));
      } else if (it.t === "d") {
        const d = DEN[it.i];
        box.append(LW.el("div", { class: "lw-km-name", text: d.n }), LW.el("div", { class: "lw-km-sub", text: d.l + " · " + d.w }), LW.el("p", { class: "lw-ir-s", text: d.s }));
        const back = LW.el("button", { type: "button", class: "lw-ir-link", text: CUR[d.ci].n });
        back.addEventListener("click", () => pick({ t: "c", i: d.ci }));
        box.append(LW.el("div", { class: "lw-ir-den" }, [LW.el("span", { text: "Strömung:" }), back, LW.el("span", { text: "Abstand " + r0(partDist(d.v, CUR[d.ci].v, M.w)) })]));
        box.append(tracks(d.v, "var(--label)", CUR[d.ci].v, FAM[CUR[d.ci].f].color));
        box.append(LW.el("div", { class: "lw-km-src", text: "Der blasse Punkt zeigt die Strömung; der Denker weicht dort ab, wo die Punkte auseinanderliegen." }));
        box.append(...nearList(d.v, [], 4, "Am nächsten im vollen Raum"));
      } else {
        const k = meCount();
        box.append(LW.el("div", { class: "lw-km-name", text: "Dein Standort" }));
        if (!k) { box.append(LW.el("div", { class: "lw-km-sub", text: "Beantworte die Thesen, dann erscheint hier deine Lage auf den 15 Achsen." })); return box; }
        box.append(LW.el("div", { class: "lw-km-sub", text: "Aus deinen Antworten zu " + k + " von " + NA + " Achsen" + (k < 3 ? "; dein Stern erscheint ab drei Achsen." : ".") }));
        box.append(tracks(st.me, "me"));
        box.append(...nearList(st.me, [], 5, "Am nächsten" + (k < NA ? ", nach " + k + " von " + NA + " Achsen" : "")));
        box.append(LW.el("div", { class: "lw-km-src", text: "Ein Ort auf 15 Achsen ist kein Etikett: Lies die Steckbriefe, oft trennt die Begründung mehr als der Abstand." }));
      }
      return box;
    }
    function paintPanel() {
      panel.innerHTML = "";
      panel.style.display = "";
      const btn = (text, fn, on) => { const b = LW.el("button", { type: "button", class: "w-btn" + (on ? " on" : ""), text }); b.addEventListener("click", () => { if (!locked) fn(); }); return b; };
      if (st.focus && st.cmp) {
        panel.append(comparison(st.focus, st.cmp), LW.el("div", { class: "w-btns" }, [btn("Vergleich beenden", () => { st.cmp = null; paint(); })]));
        return;
      }
      const it = st.focus || (hasMe() ? { t: "me" } : null);
      if (!it) {
        if (st.view === "speichen") panel.append(LW.el("div", { class: "lw-km-sub", text: "Tippe eine Strömung an: Dann siehst du, ob ihre Nachbarn in diesem Bild dieselben sind wie im vollen Raum." }));
        else panel.style.display = "none";
        return;
      }
      const prof = profile(it);
      if (st.view === "speichen" && it.t === "c") {
        // the spokes are a projection: compare the neighbours in this picture with those in the full space
        const a = speichenNear(it.i, 5), b = M.near[it.i].slice(0, 5), same = a.filter((x) => b.includes(x)).length;
        const note = LW.el("div", { class: "lw-ir-spk" }, [
          LW.el("div", null, [LW.el("b", { text: "In diesem Bild am nächsten: " }), LW.el("span", { text: and(a.map(short)) })]),
          LW.el("div", null, [LW.el("b", { text: "Im vollen Raum am nächsten: " }), LW.el("span", { text: and(b.map(short)) })]),
          LW.el("div", { class: "c", text: same + " von 5 stimmen überein." }),
        ]);
        const anchor = prof.querySelector(".lw-ir-s") || prof.querySelector(".lw-km-sub");
        if (anchor) anchor.after(note);
      }
      panel.append(prof);
      const btns = [];
      if (it.t !== "me" || hasMe()) btns.push(btn(st.comparing ? "Zweite antippen" : "Vergleichen", () => { st.comparing = !st.comparing; paint(); }, st.comparing));
      if (it.t === "c" && st.view !== "sicht" && offered.includes("sicht")) btns.push(btn("Aus Sicht von " + short(it.i), () => { st.view = "sicht"; st.center = it.i; paint(); }));
      if (it.t === "me" && meCount() >= 3 && st.view !== "sicht" && offered.includes("sicht")) btns.push(btn("Aus deiner Sicht", () => { st.view = "sicht"; st.center = "me"; paint(); }));
      if (hasMe() && it.t !== "me") btns.push(btn("Mit mir vergleichen", () => { st.cmp = { t: "me" }; st.comparing = false; paint(); }));
      if (st.focus) btns.push(btn("Schließen", () => { st.focus = null; st.cmp = null; st.comparing = false; paint(); }));
      if (btns.length) panel.append(LW.el("div", { class: "w-btns" }, btns));
    }
    function paintReadout() {
      const lens = "Gewichtung »" + LENS[st.lens].name + "«" + (st.on.every(Boolean) ? "" : ", " + st.on.filter(Boolean).length + " von " + NA + " Achsen");
      let t;
      if (st.comparing) t = "Tippe die zweite Strömung für den Vergleich an.";
      else if (st.view === "stern") t = (st.year < YMAX ? CUR.filter((c) => c.y <= st.year).length + " Strömungen bis " + yearText(st.year) + ". " : N + " Strömungen" + (st.thinkers ? " und " + ND + " Denker. " : ". ")) + "Tippe eine an für Steckbrief, nächste Nachbarn und Herkunft.";
      else if (st.view === "sicht") t = "Abstände von " + (st.center === "me" ? "deinem Standort" : short(st.center)) + " aus.";
      else if (st.view === "speichen") t = "Ziehe an den Griffen der Speichen.";
      else if (st.view === "drehen") t = "Drehe die Wolke mit dem Finger; ein Tipp wählt eine Strömung.";
      else if (st.view === "pfad") t = "Wähle zwei Strömungen oder tippe auf der Karte ein Ziel an.";
      else t = "Tippe zwei Wellen an.";
      readout.set(LW.esc(t + " " + lens + "."));
    }
    function paint() {
      if (offered.length > 1) paintViews();
      paintLens();
      paintTools();
      paintStage();
      paintLegend();
      paintExtra();
      paintPanel();
      paintReadout();
    }
    paint();
    return {
      setMe(vals) {
        st.me = vals && vals.some((v) => v != null) ? vals.slice() : null;
        if (!st.me && st.focus && st.focus.t === "me") st.focus = null;
        if (!st.me && st.center === "me") st.center = BY.classlib;
        if (!st.me && st.cmp && st.cmp.t === "me") st.cmp = null;
        paint();
      },
      lock() { locked = true; stopPlay(); },
    };
  };

  LW.widget("ideenraum", {
    mount(host, p) {
      const v = LW.ideenraumView(host, {
        view: p.view, views: p.views, select: p.select, compare: p.compare, lens: p.lens, color: p.color, thinkers: p.thinkers, from: p.from, to: p.to,
      });
      return {
        check() { return { correct: true }; },
        solve() {},
        lock() { v.lock(); },
        getVar() { return 0; },
      };
    },
  });
})();
