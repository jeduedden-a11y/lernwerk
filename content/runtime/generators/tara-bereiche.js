/* TARA, Problem Solving: the areas of the official specification (Appendix 1) beside the three kinds of question.
   Raum und Form (space and spatial reasoning), Tabellen und Diagramme (tables and graphs), Zeit, Geld und Maße (quantities),
   Zahlen und Rechnen (number concepts, numerical operations). Each area has its own generator; every template also belongs
   to one of the three official kinds and comes up in tara-ps-relevant, tara-ps-procedures or tara-ps-similarity.

     LW.taraKit      tools: options, tables, charts, solids, nets
     LW.taraBereich  template name -> area ("raum", "daten", "groessen", "zahlen")
     K.eintragen(area, kind, { name: (level, G) => step | null, … }, { meister: [names] })

   The templates themselves are in tara-raum.js, tara-daten.js and tara-groessen.js. They exist on all five levels:
   1 one step, 2 two steps, 3 as in the test, 4 above it, 5 Meister. A template returns null when the drawn numbers are
   no good; it is then drawn again. All tasks are our own; from published papers only the way of thinking is taken. */
(function () {
  "use strict";
  const K = LW.taraKit, { svg, line, word } = K;

  // ================================================================ charts
  // colours that stay apart in light and dark mode; hatch() adds a pattern for prints and colour-blind readers
  const FARBE = ["var(--accent)", "var(--blue)", "var(--green)", "var(--orange)", "var(--teal)", "var(--label-2)"];
  const f1 = (v) => (+v).toFixed(1);
  const rect = (x, y, w, h, style) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(Math.max(0, w)) + '" height="' + f1(Math.max(0, h)) + '" style="' + (style || "fill:var(--accent)") + '"/>';
  const poly = (pts, style) => '<polygon points="' + pts.map((p) => f1(p[0]) + "," + f1(p[1])).join(" ") + '" style="' + style + '"/>';
  const path = (pts, style) => '<polyline points="' + pts.map((p) => f1(p[0]) + "," + f1(p[1])).join(" ") + '" style="fill:none;' + style + '"/>';
  const dot = (x, y, r, style) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" style="' + (style || "fill:currentColor") + '"/>';
  const font = (size, anchor, weight) => 'font-size="' + size + '" text-anchor="' + (anchor || "middle") + '"' + (weight ? ' font-weight="' + weight + '"' : "");

  /** The frame of a chart: grid lines with their numbers and the categories below.
      o: { w, h, max, min, step, cats, left, right, top, bottom, fs, fmt, title, point }
      point: true puts category i on a point of the axis (lines), otherwise in the middle of a column (bars).
      Returns { w, h, y(v), x(i), bw, x0, x1, body }. */
  function achsen(o) {
    const w = o.w, h = o.h, min = o.min || 0, fs = o.fs || 10, left = o.left == null ? 28 : o.left, right = o.right == null ? 6 : o.right;
    const top = o.top == null ? (o.title ? 20 : 12) : o.top, bottom = o.bottom == null ? (o.cats ? 17 : 8) : o.bottom, cats = o.cats || [], n = Math.max(1, o.n || cats.length);
    const x0 = left, x1 = w - right, y = (v) => h - bottom - ((h - bottom - top) * (v - min)) / (o.max - min), bw = (x1 - x0) / (o.point ? Math.max(1, n - 1) : n), x = (i) => (o.point ? x0 + bw * i : x0 + bw * (i + 0.5));
    let body = o.title ? word(2, 9, o.title, font(fs, "start", 600)) : "";
    for (let v = min; v <= o.max + 1e-9; v += o.step) body += line(x0, y(v), x1, y(v), Math.abs(v) < 1e-9 ? 'stroke-width="1"' : 'stroke-width="0.6" opacity="0.3"') + word(x0 - 4, y(v) + fs * 0.35, o.fmt ? o.fmt(v) : Math.round(v * 100) / 100, font(fs, "end"));
    cats.forEach((c, i) => { body += word(x(i), h - bottom + fs + 2, c, font(fs)); });
    return { w, h, y, x, bw, x0, x1, body, fs };
  }
  /** One row of bars. o: { fill, wide (0 … 1), show: true | (v) => text } */
  const saeulen = (A, values, o) => { o = o || {}; const b = A.bw * (o.wide || 0.62); return values.map((v, i) => rect(A.x(i) - b / 2, Math.min(A.y(v), A.y(0)), b, Math.abs(A.y(0) - A.y(v)), "fill:" + (o.fill || FARBE[0])) + (o.show ? word(A.x(i), A.y(v) - 3, typeof o.show === "function" ? o.show(v) : v, font(A.fs)) : "")).join(""); };
  /** Several bars side by side in each category. rows: one list of values per series */
  const gruppen = (A, rows, o) => { o = o || {}; const b = (A.bw * 0.78) / rows.length; return rows.map((r, k) => r.map((v, i) => rect(A.x(i) - (b * rows.length) / 2 + b * k + 0.5, Math.min(A.y(v), A.y(0)), b - 1, Math.abs(A.y(0) - A.y(v)), "fill:" + ((o.fills || FARBE)[k])) + (o.show ? word(A.x(i) - (b * rows.length) / 2 + b * (k + 0.5), A.y(v) - 3, v, font(A.fs - 1)) : "")).join("")).join(""); };
  /** Bars stacked on each other in each category. */
  const stapel = (A, rows, o) => { o = o || {}; const b = A.bw * (o.wide || 0.62), n = rows[0].length; let s = ""; for (let i = 0; i < n; i++) { let at = 0; rows.forEach((r, k) => { s += rect(A.x(i) - b / 2, A.y(at + r[i]), b, A.y(at) - A.y(at + r[i]), "fill:" + ((o.fills || FARBE)[k]) + ";stroke:var(--card-solid);stroke-width:0.6"); at += r[i]; }); } return s; };
  const STRICH = ["", "5 3", "1.5 3", "8 3 2 3", "12 4"];
  /** A line through the values. k chooses colour and dashes. */
  const linie = (A, values, k, o) => { o = o || {}; const p = values.map((v, i) => [A.x(i), A.y(v)]), c = o.fill || FARBE[k || 0]; return path(p, "stroke:" + c + ";stroke-width:" + (o.width || 2) + ";stroke-linejoin:round" + (o.dash === false || !STRICH[k || 0] ? "" : ";stroke-dasharray:" + STRICH[k])) + (o.dots === false ? "" : p.map((q) => dot(q[0], q[1], o.r || 2.6, "fill:" + c)).join("")); };
  /** Legend in one row: [[text, colour index], …] from (x, y) on. gap: width per letter. */
  const legende = (items, x, y, o) => { o = o || {}; const fs = o.fs || 10; let at = x, s = ""; for (const [t, k] of items) { s += (o.line ? line(at, y - 3.5, at + 16, y - 3.5, 'style="stroke:' + FARBE[k] + ';stroke-width:2.2' + (STRICH[k] ? ";stroke-dasharray:" + STRICH[k] : "") + '"') : rect(at, y - 8, 9, 9, "fill:" + FARBE[k])) + word(at + (o.line ? 20 : 13), y, t, font(fs, "start")); at += (o.line ? 30 : 24) + String(t).length * fs * 0.55; } return s; };
  /** A pie. parts: values; o: { fills, labels, from (part of a turn), r2 (radius of the labels), fs }. Starts at the top, clockwise. */
  function kreis(cx, cy, r, parts, o) {
    o = o || {}; const total = parts.reduce((a, b) => a + b, 0); let a = (o.from || 0) * 2 * Math.PI, s = "";
    const at = (t, q) => [cx + q * Math.sin(t), cy - q * Math.cos(t)];
    parts.forEach((v, i) => {
      const b = a + (2 * Math.PI * v) / total, p = at(a, r), q = at(b, r), c = (o.fills || [])[i] || FARBE[i % FARBE.length];
      if (v > 0) s += '<path d="M' + f1(cx) + " " + f1(cy) + "L" + f1(p[0]) + " " + f1(p[1]) + "A" + r + " " + r + " 0 " + (b - a > Math.PI ? 1 : 0) + " 1 " + f1(q[0]) + " " + f1(q[1]) + 'Z" style="fill:' + c + (o.pale ? ";fill-opacity:" + o.pale : "") + ';stroke:var(--card-solid);stroke-width:1.2"/>';
      if (o.labels && v > 0) { const m = at((a + b) / 2, o.r2 || r + 11); s += word(m[0], m[1] + 3.5, o.labels[i], font(o.fs || 10)); }
      a = b;
    });
    return s;
  }
  /** Rounds a largest value up to a scale with 3 to 5 clean steps: { max, step } */
  const skala = (v, steps) => { for (let p = 1; ; p *= 10) for (const q of [1, 2, 2.5, 5]) { const s = q * p; if (Math.abs(s - Math.round(s)) < 1e-9 && s * (steps || 5) >= v) return { max: s * Math.ceil(v / s - 1e-9), step: s }; } };

  // ================================================================ solids
  // axes: x runs to the lower right, y to the lower left, z up; seen are the top, the side x+ (right) and the side y+ (left)
  const COS = Math.cos(Math.PI / 6);
  const iso = (x, y, z, s) => [(x - y) * COS * s, (x + y) * 0.5 * s - z * s];
  const TON = { oben: "color-mix(in srgb, var(--accent) 16%, var(--card-solid))", rechts: "color-mix(in srgb, var(--accent) 52%, var(--card-solid))", links: "color-mix(in srgb, var(--accent) 33%, var(--card-solid))" };
  const KANTE = "stroke:currentColor;stroke-width:1.1;stroke-linejoin:round";
  /** Unit cubes [x, y, z], hidden faces left out. Returns { body, box: [x, y, w, h] } around the origin; s: length of an edge.
      ton(cube, side) may return another fill for a face. */
  function wuerfelbau(cubes, s, o) {
    o = o || {}; const has = new Set(cubes.map((c) => c.join())), P = (x, y, z) => iso(x, y, z, s), all = []; let body = "";
    const face = (pts, c, side) => { pts.forEach((p) => all.push(p)); body += poly(pts, "fill:" + ((o.ton && o.ton(c, side)) || TON[side]) + ";" + KANTE); };
    for (const c of cubes.slice().sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2] || a[2] - b[2])) {
      const [x, y, z] = c;
      if (!has.has([x, y, z + 1].join())) face([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], c, "oben");
      if (!has.has([x + 1, y, z].join())) face([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], c, "rechts");
      if (!has.has([x, y + 1, z].join())) face([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], c, "links");
    }
    const X = all.map((p) => p[0]), Y = all.map((p) => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y);
    return { body, box: [x0, y0, Math.max(...X) - x0, Math.max(...Y) - y0] };
  }
  /** Puts a drawing made around the origin into a picture of its own. */
  const inBild = (b, pad, width, label) => { const p = pad == null ? 4 : pad, [x, y, w, h] = b.box; return svg(Math.ceil(w + 2 * p), Math.ceil(h + 2 * p), '<g transform="translate(' + f1(p - x) + " " + f1(p - y) + ')">' + b.body + "</g>", width, label); };
  /** A cuboid a (x) by b (y) by c (z), edges only from outside. */
  function quader(a, b, c, s, o) {
    const P = (x, y, z) => iso(x, y, z, s), t = (o && o.ton) || TON, f = [[[0, 0, c], [a, 0, c], [a, b, c], [0, b, c], t.oben], [[a, 0, 0], [a, b, 0], [a, b, c], [a, 0, c], t.rechts], [[0, b, 0], [a, b, 0], [a, b, c], [0, b, c], t.links]];
    const all = f.flatMap((q) => q.slice(0, 4).map((p) => P(...p))), X = all.map((p) => p[0]), Y = all.map((p) => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y);
    return { body: f.map((q) => poly(q.slice(0, 4).map((p) => P(...p)), "fill:" + q[4] + ";" + KANTE)).join(""), box: [x0, y0, Math.max(...X) - x0, Math.max(...Y) - y0] };
  }

  // signs for the faces of cubes, drawn in a square of side 1 around (0.5, 0.5); arrow and letters have a direction
  const ZEICHEN = {
    circle: '<circle cx="0.5" cy="0.5" r="0.27" style="fill:currentColor"/>',
    ring: '<circle cx="0.5" cy="0.5" r="0.24" style="fill:none;stroke:currentColor;stroke-width:0.1"/>',
    square: '<rect x="0.26" y="0.26" width="0.48" height="0.48" style="fill:none;stroke:currentColor;stroke-width:0.09"/>',
    cross: '<path d="M0.26 0.26L0.74 0.74M0.74 0.26L0.26 0.74" style="stroke:currentColor;stroke-width:0.12;fill:none"/>',
    star: '<path d="' + Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.14 : 0.34, t = (Math.PI * i) / 5; return (i ? "L" : "M") + (0.5 + r * Math.sin(t)).toFixed(3) + " " + (0.52 - r * Math.cos(t)).toFixed(3); }).join("") + 'Z" style="fill:currentColor"/>',
    diamond: '<path d="M0.5 0.18L0.76 0.5L0.5 0.82L0.24 0.5Z" style="fill:currentColor"/>',
    triangle: '<path d="M0.5 0.2L0.8 0.76H0.2Z" style="fill:currentColor"/>',
    arrow: '<path d="M0.5 0.84V0.2M0.27 0.44L0.5 0.18L0.73 0.44" style="stroke:currentColor;stroke-width:0.11;fill:none"/>',
    heart: '<path d="M0.5 0.8C0.1 0.52 0.2 0.24 0.36 0.24C0.45 0.24 0.5 0.32 0.5 0.37C0.5 0.32 0.55 0.24 0.64 0.24C0.8 0.24 0.9 0.52 0.5 0.8Z" style="fill:currentColor"/>',
    stripe: '<path d="M0.12 0.88L0.88 0.12" style="stroke:currentColor;stroke-width:0.1;fill:none"/>',
  };
  const AUGEN = { 1: [[0.5, 0.5]], 2: [[0.27, 0.27], [0.73, 0.73]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.28, 0.22], [0.28, 0.5], [0.28, 0.78], [0.72, 0.22], [0.72, 0.5], [0.72, 0.78]] };
  /** A sign as SVG in the unit square: a name from ZEICHEN, a number 1 to 6 as spots ("d3" for three spots), or a letter or digit. */
  const zeichen = (z) => (z == null || z === "" ? "" : ZEICHEN[z] || (/^d[1-6]$/.test(z) ? AUGEN[z[1]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="0.1" style="fill:currentColor"/>').join("") : '<text x="0.5" y="0.75" fill="currentColor" font-size="0.7" font-weight="600" text-anchor="middle">' + z + "</text>"));
  const viertel = (z, turn) => (turn ? '<g transform="rotate(' + 90 * turn + ' 0.5 0.5)">' + zeichen(z) + "</g>" : zeichen(z));
  /** One cube in space with signs. faces: { oben, rechts, links } each a sign or [sign, quarter turns clockwise].
      Up on the two sides is up; up on the top points to the back right (away from the left side). */
  function wuerfel(faces, s) {
    const b = quader(1, 1, 1, s), P = (x, y, z) => iso(x, y, z, s), part = (v) => (Array.isArray(v) ? v : [v, 0]);
    // origin of the face (its upper left corner), its direction to the right, its direction down
    const F = { oben: [[0, 0, 1], [1, 0, 1], [0, 1, 1]], links: [[0, 1, 1], [1, 1, 1], [0, 1, 0]], rechts: [[1, 1, 1], [1, 0, 1], [1, 1, 0]] };
    for (const k of Object.keys(F)) { if (faces[k] == null) continue; const [z, t] = part(faces[k]), o = P(...F[k][0]), r = P(...F[k][1]), d = P(...F[k][2]); b.body += '<g transform="matrix(' + [r[0] - o[0], r[1] - o[1], d[0] - o[0], d[1] - o[1], o[0], o[1]].map((v) => v.toFixed(3)).join(" ") + ')">' + viertel(z, t) + "</g>"; }
    return b;
  }
  /** Folds squares of a net [[x, y], …] (x to the right, y down) into a cube. Returns for each square the normal n and the
      directions r (right) and d (down) of its picture, seen from outside; null when two squares meet or the net falls apart. */
  function falte(cells) {
    const at = new Map(cells.map((c, i) => [c.join(), i])), neg = (v) => v.map((a) => -a || 0), out = []; out[0] = { n: [0, 0, 1], r: [1, 0, 0], d: [0, -1, 0] };
    const q = [0];
    while (q.length) {
      const i = q.pop(), [x, y] = cells[i], { n, r, d } = out[i];
      for (const [dx, dy, f] of [[1, 0, { n: r, r: neg(n), d }], [-1, 0, { n: neg(r), r: n, d }], [0, 1, { n: d, r, d: neg(n) }], [0, -1, { n: neg(d), r, d: n }]]) { const j = at.get([x + dx, y + dy].join()); if (j != null && !out[j]) { out[j] = f; q.push(j); } }
    }
    if (out.filter(Boolean).length !== cells.length || new Set(out.map((f) => f.n.join())).size !== cells.length) return null;
    return out;
  }
  /** The cube made from a net, seen from above and in front: square i on top with its picture turned t quarters clockwise.
      F: result of falte(). Returns the faces for wuerfel() and in idx which square is where. */
  function blick(F, signs, i, t) {
    const neg = (v) => v.map((a) => -a || 0), same = (a, b) => a.join() === b.join(), f = F[i], U = f.n;
    const R = [f.r, neg(f.d), neg(f.r), f.d][(t || 0) % 4], L = [f.d, f.r, neg(f.d), neg(f.r)][(t || 0) % 4];
    const side = (n, right) => { const j = F.findIndex((q) => same(q.n, n)); if (j < 0) return [null, 0, -1]; const r = F[j].r; return [signs[j], same(r, right) ? 0 : same(r, neg(U)) ? 1 : same(r, neg(right)) ? 2 : 3, j]; };
    const a = side(R, neg(L)), b = side(L, R);
    return { oben: [signs[i], (t || 0) % 4], rechts: a.slice(0, 2), links: b.slice(0, 2), idx: { oben: i, rechts: a[2], links: b[2] } };
  }
  /** Only while testing (LW.tmuaProbe): data and a second way to the answer. nach(step) returns a text when it does not agree. */
  const mitProbe = (step, nach, daten) => { if (step && LW.tmuaProbe) step.probe = Object.assign({}, daten, { nach }); return step; };
  /** A net as a picture: cells [[x, y], …], signs in the same order (sign or [sign, quarter turns]), u: side of a square. */
  function netz(cells, signs, u, pad) {
    const X = cells.map((c) => c[0]), Y = cells.map((c) => c[1]), x0 = Math.min(...X), y0 = Math.min(...Y), p = pad == null ? 3 : pad;
    return { w: (Math.max(...X) - x0 + 1) * u + 2 * p, h: (Math.max(...Y) - y0 + 1) * u + 2 * p,
      body: cells.map((c, i) => { const [z, t] = Array.isArray(signs && signs[i]) ? signs[i] : [signs && signs[i], 0], x = p + (c[0] - x0) * u, y = p + (c[1] - y0) * u; return rect(x, y, u, u, "fill:" + TON.oben + ";" + KANTE) + (z == null || z === "" ? "" : '<g transform="translate(' + f1(x) + " " + f1(y) + ") scale(" + u + ')">' + viertel(z, t) + "</g>"); }).join("") };
  }
  /** A field of squares: rows of values; o: { u, fill(v, x, y) -> style, text(v, x, y) -> text } */
  const feld = (rows, o) => { const u = o.u || 20, p = o.pad == null ? 2 : o.pad; return { w: rows[0].length * u + 2 * p, h: rows.length * u + 2 * p, body: rows.map((r, y) => r.map((v, x) => { const t = o.text && o.text(v, x, y); return rect(p + x * u, p + y * u, u, u, ((o.fill && o.fill(v, x, y)) || "fill:none") + ";stroke:currentColor;stroke-width:1") + (t == null || t === "" ? "" : word(p + (x + 0.5) * u, p + (y + 0.5) * u + u * 0.2, t, font(Math.round(u * 0.56), "middle", 600))); }).join("")).join("") }; };
  const bild = (b, width, label) => svg(Math.ceil(b.w), Math.ceil(b.h), b.body, width, label);
  /** The face of a clock with its hands: minutes since midnight. o: { r, mirror, numbers } */
  function uhr(cx, cy, r, min, o) {
    o = o || {}; const hand = (t, q, w) => { const a = 2 * Math.PI * t * (o.mirror ? -1 : 1); return line(cx, cy, cx + q * Math.sin(a), cy - q * Math.cos(a), 'stroke-width="' + w + '" stroke-linecap="round"'); };
    let s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" style="fill:none;stroke:currentColor;stroke-width:1.4"/>';
    for (let i = 0; i < 12; i++) { const a = (2 * Math.PI * i) / 12; s += line(cx + r * 0.98 * Math.sin(a), cy - r * 0.98 * Math.cos(a), cx + r * (i % 3 ? 0.88 : 0.8) * Math.sin(a), cy - r * (i % 3 ? 0.88 : 0.8) * Math.cos(a), 'stroke-width="' + (i % 3 ? 0.9 : 1.6) + '"'); if (o.numbers) s += word(cx + r * 0.7 * Math.sin(a), cy - r * 0.7 * Math.cos(a) + r * 0.09, i || 12, font(Math.round(r * 0.24))); }
    return s + hand((min % 720) / 720, r * 0.5, 2.8) + hand((min % 60) / 60, r * (o.numbers ? 0.6 : 0.78), 1.7) + dot(cx, cy, 2);
  }

  // ================================================================ registration and generators
  LW.taraBereich = LW.taraBereich || {};
  const NEU = new Set(); // templates that also exist on the levels 1 and 2
  const KINDS = ["relevant", "procedures", "similarity"];
  K.eintragen = function (area, kind, templates, o) {
    for (const k of Object.keys(templates)) {
      if (LW.taraVorlagen[kind][k]) throw new Error("TARA-Vorlage doppelt: " + k);
      LW.taraVorlagen[kind][k] = (level, G, params) => { const s = templates[k](level, G, params); return s ? Object.assign(s, { md: s.md.replace(/ +\n/g, "\n").replace(/\n{3,}/g, "\n\n"), vorlage: k }) : null; };
      LW.taraBereich[k] = area; NEU.add(k);
    }
    LW.taraMeister[kind].push(...((o && o.meister) || Object.keys(templates)));
  };
  // the areas of the templates from tara-test.js and tara-mehr.js
  const ALT = {
    raum: ["wuerfelschnitt", "kachel", "wuerfelnetz", "faltung", "tuerme", "wegbeschreibung", "wegenetz", "farbe"],
    daten: ["diagramm", "zweidiagramme", "summenkurve", "gefaess", "wegzeit", "paesse", "wohnung", "tore", "liga", "umfrage", "zuwachs"],
    groessen: ["anschluss", "fluege", "termin", "strom", "eintritt", "verleih", "route", "begegnung", "uhren", "takte", "muenzen", "pruefungsplan", "kurstage", "ofen", "hotel", "becken", "zusammen"],
    zahlen: ["packungen", "regal", "personal", "pakete", "zutaten", "zahlencode", "maschine", "karten", "waage", "reihe", "sicher", "mengen", "wurf", "sitzordnung", "regel", "anzeige", "geheimwort", "angebote", "verschiebung", "mischung", "rabatt"],
  };
  for (const a of Object.keys(ALT)) for (const k of ALT[a]) LW.taraBereich[k] = a;

  const last = {};
  /** Draws a template of an area (all kinds) or of a kind (all areas). new kinds of task first, the last ones not again.
      params: von (template names), typ (kind), bereich (area) */
  function ziehe(area, kind, level, G, params) {
    params = params || {};
    const kinds = kind ? [kind] : params.typ ? [params.typ] : KINDS, all = [];
    for (const t of kinds) for (const k of Object.keys(LW.taraVorlagen[t])) {
      if (params.von && !params.von.includes(k)) continue;
      if (area && LW.taraBereich[k] !== area) continue;
      if (params.bereich && LW.taraBereich[k] !== params.bereich) continue;
      if (level < 3 && !NEU.has(k)) continue;
      if (level < 4 && k === "termin") continue;
      all.push([t, k]);
    }
    let from = all;
    if (level === 5) { const hard = all.filter(([t, k]) => LW.taraMeister[t].includes(k)); if (hard.length && G.chance(0.75)) from = hard; }
    const id = (area || kind) + "." + (params.typ || params.bereich || ""), recent = last[id] || (last[id] = []);
    const free = from.filter(([, k]) => !recent.includes(k)), [t, k] = G.pick(free.length ? free : from);
    last[id] = recent.concat(k).slice(-Math.max(1, Math.floor(from.length * 0.7)));
    for (let i = 0; i < 4000; i++) { const s = LW.taraVorlagen[t][k](level, G, params); if (s) return Object.assign(s, { vorlage: "ps." + k }); }
    throw new Error("Vorlage findet keine Aufgabe: " + k + ", Stufe " + level);
  }
  const bereich = (area, title) => ({ title, meister: true, make: (level, G, params) => ziehe(area, null, level, G, params) });
  LW.generator("tara-ps-raum", bereich("raum", "Raum und Form"));
  LW.generator("tara-ps-daten", bereich("daten", "Tabellen und Diagramme"));
  LW.generator("tara-ps-groessen", bereich("groessen", "Zeit, Geld und Maße"));
  LW.generator("tara-ps-zahlen", bereich("zahlen", "Zahlen und Rechnen"));
  // On the levels 1 and 2 the three official kinds had only short texts; two in three now come with a picture, chart or table.
  for (const kind of KINDS) { const f = (level, G, params) => ziehe(null, kind, level, G, params); LW.extend("tara-ps-" + kind, { 1: [f, f], 2: [f, f] }); }

  Object.assign(K, { FARBE, STRICH, TON, KANTE, ZEICHEN, f1, rect, poly, path, dot, font, achsen, saeulen, gruppen, stapel, linie, legende, kreis, skala, iso, wuerfelbau, inBild, quader, zeichen, viertel, wuerfel, falte, blick, mitProbe, netz, feld, bild, uhr, NEU });
})();
