/* Culture map lab: societies of classic ethnography on a world map, coloured by subsistence, descent, residence, political
 * organisation or form of marriage, with filters, a profile and the comparison of two societies; a second layer shows the
 * large expansions of people and languages under a time slider; a third the culture areas of the Ethnographic Atlas. Data
 * in kulturen-daten.js (the lab's societies and expansions) and kulturen-atlas.js (the Atlas, its cells and the coasts).
 *
 *   kulturkarte
 *     params: attr    colouring at the start: wirtschaft (default), abstammung, wohnfolge, politik, ehe
 *             view    welt (default), amerika, afrika, eurasien, pazifik
 *             layer   kulturen (default), wege (expansions under a time slider) or areale (culture areas of the Atlas:
 *                     large regions on the world map, Murdock's areas in the other views and after zooming in; a tap
 *                     flies to the area and opens its profile; pinch, drag and the zoom buttons move the map)
 *             year    start of the time slider (default −70000)
 *             area    areale: code of an area chosen at the start (as Ab, Nd1)
 *             task    none (free: tap shows the profile, »Vergleichen« sets two side by side), pick (choose one), pair (choose
 *                     two), mark (mark any number), time (set the slider)
 *             target  [ids] for mark: the societies to find
 *             select  [ids] chosen at the start
 *     scope:  n (chosen), n_<attr>_<value> for every attribute and value, kontinent included; right, wrong, total (mark);
 *             year; active_<id> and done_<id> for every expansion; area and group (areale: the chosen area's code and
 *             the index of its large region, else "" and −1)
 *     solve:  goal.solve = {select: [ids]} or {year}
 *   The map uses Equal Earth; the views of America and the Pacific turn the map (lon0), so that no edge of the world shows
 *   and the Pacific is in one piece. Their boxes count longitudes from that central meridian.
 *
 *   Colours are tokens of lw.css (--km-<token>, Apple system hues in light and dark). Per feature they are chosen so that
 *   the values occurring on the area map stay apart for colour-blind readers too (all pairs, both appearances, checked
 *   with a palette validator); political organisation is ordered and takes one hue from light to dark. Bilateral descent,
 *   the absence of descent groups, stays uncoloured on the area map. Areas are translucent and blurred into each other
 *   (culture areas have no sharp borders), clipped at the coasts.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;
  const D = LW.kulturen;

  const VIEWS = {
    welt: { name: "Welt", lon0: 0, box: [-180, -56, 180, 84], labels: false },
    amerika: { name: "Amerika", lon0: -95, box: [-75, -56, 65, 80], labels: true },
    afrika: { name: "Afrika", lon0: 0, box: [-20, -36, 55, 38], labels: true },
    eurasien: { name: "Eurasien", lon0: 0, box: [-12, -12, 125, 62], labels: true },
    pazifik: { name: "Pazifik", lon0: 165, box: [-70, -48, 95, 28], labels: true },
  };
  const VIEW_IDS = Object.keys(VIEWS);
  const TOKEN = {
    wirtschaft: { wildbeuter: "indigo", gartenbau: "mint", hirten: "pink", ackerbau: "yellow", industrie: "gray" },
    abstammung: { patrilinear: "blue", matrilinear: "pink", doppelt: "yellow", ambilinear: "mint", bilateral: "gray" },
    wohnfolge: { patrilokal: "blue", matrilokal: "pink", avunkulokal: "yellow", bilokal: "mint", neolokal: "gray", natolokal: "orange" },
    politik: { band: "pol0", stamm: "pol1", haeuptling: "pol2", staat: "pol3" },
    ehe: { monogamie: "blue", polygynie: "orange", polyandrie: "purple", besuchsehe: "mint" },
  };
  const NEUTRAL = { "abstammung:bilateral": true };
  const LEVEL = { band: 0, stamm: 1, haeuptling: 2, staat: 3 };
  const ATTR = Object.fromEntries(D.ATTRS.map((a) => [a.id, a]));
  const CAT = {};
  D.ATTRS.forEach((a) => a.cats.forEach((c) => {
    const tok = (TOKEN[a.id] && TOKEN[a.id][c.id]) || "gray";
    CAT[a.id + ":" + c.id] = Object.assign({ tok, color: "var(--km-" + tok + ")", neutral: !!NEUTRAL[a.id + ":" + c.id] }, c);
  }));
  const KONT = Object.fromEntries(D.KONT.map((k) => [k.id, k.name]));
  const BY_ID = Object.fromEntries(D.CULTURES.map((c) => [c.id, c]));
  const MIG = Object.fromEntries(D.MIGRATIONS.map((m) => [m.id, m]));
  const SOURCE = "Ethnographic Atlas: Murdock et al. 1999, D-PLACE, CC BY-NC 4.0 · Küsten: Natural Earth";
  const OCEANS = [
    ["Pazifik", [[-150, 6], [175, 12], [-125, -28], [160, -30]]],
    ["Atlantik", [[-38, 24], [-22, -22], [-45, 38]]],
    ["Indischer Ozean", [[78, -22], [70, -8]]],
  ];
  const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** A colour mixed over the land, as a translucent layer would look; p = 1 is the full colour. */
  const tint = (col, p) => (p >= 0.995 ? col : "color-mix(in oklab, " + col + " " + (p * 100).toFixed(1) + "%, var(--km-land))");
  const tok = (t) => "var(--km-" + t + ")";

  // ------------------------------------------------------------ time slider: three linear pieces, exact years
  const SEG = [[0, 300, -70000, -10000], [300, 700, -10000, 0], [700, 1100, 0, 2000]];
  const SLIDER_MAX = 1100;
  function yearAt(pos) {
    const s = SEG.find((g) => pos <= g[1]) || SEG[SEG.length - 1];
    return Math.round(s[2] + ((pos - s[0]) / (s[1] - s[0])) * (s[3] - s[2]));
  }
  function posOf(year) {
    const s = SEG.find((g) => year <= g[3]) || SEG[SEG.length - 1];
    return Math.round(s[0] + ((year - s[2]) / (s[3] - s[2])) * (s[1] - s[0]));
  }
  function fmtYear(y) {
    if (y < -10000) return "vor etwa " + K.fmt(Math.round((2000 - y) / 500) * 500, 0) + " Jahren";
    if (y < 0) return -y + " v. Chr.";
    if (y === 0) return "Zeitenwende";
    return y + " n. Chr.";
  }
  /** The slider position whose year lies in [lo, hi) and is nearest to the middle, or null. */
  function posBetween(lo, hi) {
    let best = null;
    for (let p = 0; p <= SLIDER_MAX; p++) {
      const y = yearAt(p);
      if (y < lo || y >= hi) continue;
      const d = Math.abs(y - (lo + hi) / 2);
      if (!best || d < best.d) best = { p, d };
    }
    return best ? best.p : null;
  }

  // ------------------------------------------------------------ projection with a central meridian
  const wrap = (u) => ((((u + 180) % 360) + 360) % 360) - 180;
  let LAND = null;
  function land() {
    if (LAND) return LAND;
    const g = LW.geoData || { land: {}, water: {} };
    const dec = (s) => s.trim().split(/\s+/).map((pt) => { const [x, y] = pt.split(",").map(Number); return LW.geo.unproject(x / 1000, y / 1000); });
    LAND = [];
    Object.keys(g.land).forEach((k) => LAND.push({ water: false, raw: g.land[k], pts: null, dec }));
    Object.keys(g.water).forEach((k) => LAND.push({ water: true, raw: g.water[k], pts: null, dec }));
    return LAND;
  }
  /** Sutherland-Hodgman against the line u = e: side −1 keeps u ≤ e, side 1 keeps u ≥ e. */
  function clip(ring, e, side) {
    const inside = (p) => (side < 0 ? p[0] <= e : p[0] >= e);
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], pi = inside(p), qi = inside(q);
      if (pi) out.push(p);
      if (pi !== qi) { const t = (e - p[0]) / (q[0] - p[0]); out.push([e, p[1] + t * (q[1] - p[1])]); }
    }
    return out;
  }
  /** A ring in lon/lat as rings in turned longitudes u within [−180, 180], cut where it crosses the edge of the map. */
  function turnRing(pts, lon0) {
    let prev = null;
    const un = pts.map(([lon, lat]) => {
      let u = wrap(lon - lon0);
      if (prev != null) { while (u - prev > 180) u -= 360; while (u - prev < -180) u += 360; }
      prev = u;
      return [u, lat];
    });
    let min = Infinity, max = -Infinity;
    un.forEach((p) => { min = Math.min(min, p[0]); max = Math.max(max, p[0]); });
    if (min >= -180 && max <= 180) return [un];
    const e = max > 180 ? 180 : -180, keep = max > 180 ? -1 : 1;
    return [clip(un, e, keep), clip(un, e, -keep).map(([u, lat]) => [u - 2 * e, lat])].filter((r) => r.length > 2);
  }

  /** Screen frame of a view: projection, scale and offset so the view's box fills the width (or the height limit). */
  function makeFrame(viewId, W, Hmax) {
    const v = VIEWS[viewId] || VIEWS.welt, b = v.box;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      for (const [u, lat] of [[b[0] + t * (b[2] - b[0]), b[1]], [b[0] + t * (b[2] - b[0]), b[3]], [b[0], b[1] + t * (b[3] - b[1])], [b[2], b[1] + t * (b[3] - b[1])]]) {
        const [x, y] = LW.geo.project(u, lat);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
    const pad = viewId === "welt" ? 0.02 : 0.05;
    const sx = (x1 - x0) * (1 + 2 * pad), sy = (y1 - y0) * (1 + 2 * pad);
    let sc = W / sx, H = Math.round(sy * sc);
    if (H > Hmax) { sc = Hmax / sy; H = Hmax; }
    const ox = (x0 + x1) / 2 - W / 2 / sc, oy = (y0 + y1) / 2 - H / 2 / sc;
    const pu = (u, lat) => { const [x, y] = LW.geo.project(u, lat); return [(x - ox) * sc, (y - oy) * sc]; };
    const toLonLat = (x, y) => { const [u, lat] = LW.geo.unproject(x / sc + ox, y / sc + oy); return [wrap(u + v.lon0), lat]; };
    return { id: viewId, v, W, H, sc, ox, oy, lon0: v.lon0, pu, px: (lon, lat) => pu(wrap(lon - v.lon0), lat), toLonLat };
  }

  // ------------------------------------------------------------ the Atlas: societies, their cells, areas and coasts
  const RAD = Math.PI / 180;
  const unitVec = (lon, lat) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Polyline encoding (0.01 degree) to [[lon, lat]]. */
  function dec(s) {
    const out = [];
    let i = 0, x = 0, y = 0;
    while (i < s.length) {
      let b, sh = 0, r = 0;
      do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
      x += r & 1 ? ~(r >> 1) : r >> 1;
      sh = 0; r = 0;
      do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32);
      y += r & 1 ? ~(r >> 1) : r >> 1;
      out.push([x / 100, y / 100]);
    }
    return out;
  }
  let ATL;
  function atlas() {
    if (ATL !== undefined) return ATL;
    const A = LW.kulturenAtlas;
    if (!A || !LW.geo) { ATL = null; return ATL; }
    const soc = A.soc.map((s, i) => {
      const o = { i, id: s[0], name: s[1], lon: s[2], lat: s[3], area: s[4], v: unitVec(s[2], s[3]) };
      A.attrs.forEach((a, k) => { const ch = s[5][k]; o[a] = ch === "-" || !ATTR[a] ? null : ATTR[a].cats[+ch].id; });
      return o;
    });
    const areas = A.areas.map(([code, name, g], k) => ({ k, code, name, g, soc: [] }));
    soc.forEach((s) => areas[s.area].soc.push(s.i));
    const groups = A.groups.map((name, k) => ({ k, name, areas: [], soc: [] }));
    areas.forEach((a) => { groups[a.g].areas.push(a.k); groups[a.g].soc.push(...a.soc); });
    // where a label goes: the member closest to the mean direction of all members
    const labelOf = (ids) => {
      const m = [0, 0, 0];
      ids.forEach((i) => { m[0] += soc[i].v[0]; m[1] += soc[i].v[1]; m[2] += soc[i].v[2]; });
      return ids.reduce((b, i) => (dot3(soc[i].v, m) > dot3(soc[b].v, m) ? i : b), ids[0]);
    };
    areas.forEach((a) => { a.lab = labelOf(a.soc); });
    groups.forEach((g) => { g.lab = labelOf(g.soc); });
    // the lab's classic societies lie in the area of the nearest society of the Atlas
    const classic = areas.map(() => []);
    D.CULTURES.forEach((c) => {
      const v = unitVec(c.lon, c.lat);
      let b = 0;
      soc.forEach((s) => { if (dot3(s.v, v) > dot3(soc[b].v, v)) b = s.i; });
      classic[soc[b].area].push(c);
    });
    areas.forEach((a) => { a.classic = classic[a.k]; });
    groups.forEach((g) => { g.classic = g.areas.flatMap((k) => classic[k]); });
    ATL = {
      soc, areas, groups,
      cells: A.cells.map((s) => (s ? s.split(" ").map(dec) : [])),
      halo: Object.fromEntries(Object.keys(A.halo).map((k) => [k, dec(A.halo[k])])),
      borders: A.borders.map(([i, j, s]) => ({ i, j, lines: s.split(" ").map(dec) })),
      coast: A.coast ? A.coast.split(" ").map(dec) : [],
    };
    return ATL;
  }
  const fx = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
  /** Chaikin's corner cutting: every pass replaces each corner by two points a quarter along its sides. */
  function chaikin(pts, closed, passes) {
    let p = pts;
    for (let it = 0; it < passes && p.length > 2; it++) {
      const q = closed ? [] : [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1];
        q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      q.push(closed ? q[0] : p[p.length - 1]);
      p = q;
    }
    return p;
  }
  function ringsD(F, rings) {
    let d = "";
    rings.forEach((pts) => turnRing(pts, F.lon0).forEach((r) => { d += "M" + r.map(([u, lat]) => fx(F.pu(u, lat))).join("L") + "Z"; }));
    return d;
  }
  /** Path data of a frame, made once: land, every area and large region, their zones in the sea. */
  function atlasPaths(F) {
    if (F.atlas) return F.atlas;
    const T = atlas();
    const cellD = T.cells.map((rings) => ringsD(F, rings));
    const haloD = T.soc.map((s) => (T.halo[s.i] ? ringsD(F, [T.halo[s.i]]) : ""));
    const join = (ids, arr) => ids.map((i) => arr[i]).join("");
    // the coast as open lines, split where a ring crosses the edge of the frame (no closing edges along the cut)
    const coast = T.coast.map((r) => runs(r.concat([r[0]]), F).map((q) => (q.length > 1 ? "M" + q.map(fx).join("L") : "")).join("")).join("");
    // land from the coast rings, not from the cells: neighbouring cells overlap by a hair, and even-odd would cut a slit there
    const land = T.coast.length ? T.coast.map((r) => ringsD(F, [r])).join("") : cellD.join("");
    F.atlas = {
      land, coast,
      area: T.areas.map((a) => ({ d: join(a.soc, cellD), h: join(a.soc, haloD) })),
      group: T.groups.map((g) => ({ d: join(g.soc, cellD), h: join(g.soc, haloD) })),
    };
    return F.atlas;
  }
  /** Even-odd test of a point against rings in lon/lat (rings may run past ±180). */
  function inRings(rings, lon, lat) {
    let inside = false;
    rings.forEach((r) => {
      let x = lon;
      while (x - r[0][0] > 180) x -= 360;
      while (x - r[0][0] < -180) x += 360;
      for (let k = 0, n = r.length; k < n; k++) {
        const [x1, y1] = r[k], [x2, y2] = r[(k + 1) % n];
        if ((y1 > lat) !== (y2 > lat) && x < x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1)) inside = !inside;
      }
    });
    return inside;
  }

  /** Sea, graticule and land of a frame, muted so the culture layers stand out. */
  function drawBase(svg, F) {
    const uid = Math.random().toString(36).slice(2, 8);
    const defs = K.svg("defs", null, svg);
    K.svg("rect", { x: 0, y: 0, width: F.W, height: F.H, rx: 14 }, K.svg("clipPath", { id: "kmclip" + uid }, defs));
    const g = K.svg("g", { "clip-path": "url(#kmclip" + uid + ")" }, svg);
    K.svg("rect", { x: 0, y: 0, width: F.W, height: F.H, class: "geo-sea-frame" }, g);
    let outline = "";
    for (let lat = -90; lat <= 90; lat += 3) { const [x, y] = F.pu(-180, lat); outline += (outline ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }
    for (let lat = 90; lat >= -90; lat -= 3) { const [x, y] = F.pu(180, lat); outline += "L" + x.toFixed(1) + "," + y.toFixed(1); }
    K.svg("path", { d: outline + "Z", class: "geo-sea" }, g);
    // graticule every 30 degrees, the equator a little stronger
    let grat = "";
    for (let m = -150; m <= 180; m += 30) {
      const u = wrap(m - F.lon0);
      if (Math.abs(u) > 179.5) continue;
      for (let lat = -84; lat <= 84; lat += 4) { const [x, y] = F.pu(u, lat); grat += (lat === -84 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1); }
    }
    [-60, -30, 30, 60].forEach((lat) => { for (let u = -180; u <= 180; u += 6) { const [x, y] = F.pu(u, lat); grat += (u === -180 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1); } });
    K.svg("path", { d: grat, class: "km-grat", "vector-effect": "non-scaling-stroke" }, g);
    let eq = "";
    for (let u = -180; u <= 180; u += 6) { const [x, y] = F.pu(u, 0); eq += (eq ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }
    K.svg("path", { d: eq, class: "km-grat eq", "vector-effect": "non-scaling-stroke" }, g);
    if (atlas()) {
      // the coasts of Natural Earth: all cells of the Atlas together, lakes are holes
      K.svg("path", { d: atlasPaths(F).land, class: "km-land", "fill-rule": "evenodd" }, g);
      return g;
    }
    const L = land();
    if (!F.lon0) {
      const lg = K.svg("g", { transform: "translate(" + (-F.ox * F.sc).toFixed(2) + "," + (-F.oy * F.sc).toFixed(2) + ") scale(" + (F.sc / 1000).toFixed(6) + ")" }, g);
      L.forEach((r) => K.svg("path", { d: "M" + r.raw.trim().split(/\s+/).join("L") + "Z", class: r.water ? "geo-water" : "geo-land", "vector-effect": "non-scaling-stroke" }, lg));
    } else {
      L.forEach((r) => {
        if (!r.pts) r.pts = r.dec(r.raw);
        turnRing(r.pts, F.lon0).forEach((ring) => {
          const d = ring.map(([u, lat], i) => { const [x, y] = F.pu(u, lat); return (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }).join("") + "Z";
          K.svg("path", { d, class: r.water ? "geo-water" : "geo-land" }, g);
        });
      });
    }
    return g;
  }

  /** Pushes dots apart that would cover each other; each keeps its true position in x0, y0. */
  function relax(list, minD) {
    for (let it = 0; it < 60; it++) {
      let moved = false;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d >= minD) continue;
          if (d < 0.01) { dx = Math.cos(i + 2 * j); dy = Math.sin(i + 2 * j); d = 1; }
          const push = (minD - d) / 2 + 0.05;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push; b.x += (dx / d) * push; b.y += (dy / d) * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }

  // labels at the first spot that covers neither an earlier label nor a dot (as in geo.js)
  const POS = {
    right: (x, y) => [x + 7, y, "start"], left: (x, y) => [x - 7, y, "end"],
    above: (x, y) => [x, y - 10, "middle"], below: (x, y) => [x, y + 11, "middle"],
    upright: (x, y) => [x + 4, y - 9, "start"], downright: (x, y) => [x + 4, y + 10, "start"],
    upleft: (x, y) => [x - 4, y - 9, "end"], downleft: (x, y) => [x - 4, y + 10, "end"],
  };
  const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  function placeLabel(parent, x, y, text, cls, taken, dots, W, H) {
    const size = 9;
    let best = null;
    for (const name of Object.keys(POS)) {
      const [tx, ty, anchor] = POS[name](x, y);
      const w = text.length * size * 0.56 + 2, h = size + 2;
      const bx = anchor === "start" ? tx : anchor === "end" ? tx - w : tx - w / 2;
      const box = { x0: bx, y0: ty - h / 2, x1: bx + w, y1: ty + h / 2 };
      let cost = taken.reduce((s, b) => s + overlap(box, b), 0) + dots.reduce((s, d) => s + (d.x === x && d.y === y ? 0 : overlap(box, { x0: d.x - 4, y0: d.y - 4, x1: d.x + 4, y1: d.y + 4 }) * 2), 0);
      if (box.x0 < 2 || box.x1 > W - 2 || box.y0 < 1 || box.y1 > H - 1) cost += 400;
      if (!best || cost < best.cost) best = { tx, ty, anchor, box, cost };
      if (cost === 0) break;
    }
    taken.push(best.box);
    return K.text(parent, best.tx, best.ty, text, cls, best.anchor);
  }
  /** Names of the oceans, one place per ocean inside the camera; fs is the font size in map units. */
  function drawOceans(parent, F, cam, fs, taken) {
    OCEANS.forEach(([name, spots]) => {
      for (const [lon, lat] of spots) {
        const [x, y] = F.px(lon, lat);
        const w = name.length * fs * 0.6, h = fs * 1.3;
        const box = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 };
        if (box.x0 < cam.x + fs || box.x1 > cam.x + cam.w - fs || box.y0 < cam.y + fs * 0.5 || box.y1 > cam.y + cam.h - fs * 0.5) continue;
        if (taken.some((b) => overlap(box, b) > 0)) continue;
        taken.push(box);
        const t = K.text(parent, x, y, name, "km-ocean", "middle");
        t.style.fontSize = fs.toFixed(3) + "px";
        break;
      }
    });
  }

  /** Waypoints reached by the year: the path up to the moving front, or null before it starts. */
  function pathAt(m, path, year) {
    if (year < path[0][2]) return null;
    if (m.steady) return path.map((w) => [w[0], w[1]]);
    const out = [[path[0][0], path[0][1]]];
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1], q = path[i];
      if (year >= q[2]) { out.push([q[0], q[1]]); continue; }
      const f = (year - p[2]) / (q[2] - p[2]);
      let dl = q[0] - p[0];
      if (dl > 180) dl -= 360;
      if (dl < -180) dl += 360;
      out.push([wrap(p[0] + f * dl), p[1] + f * (q[1] - p[1])]);
      break;
    }
    return out;
  }
  /** Screen points in runs, cut where the path crosses the edge of the map. */
  function runs(pts, F) {
    const out = [[]];
    let prev = null;
    pts.forEach(([lon, lat]) => {
      const u = wrap(lon - F.lon0);
      if (prev && Math.abs(u - prev[0]) > 180) {
        const uu = u - prev[0] > 0 ? u - 360 : u + 360;
        const e = uu > prev[0] ? 180 : -180;
        const t = (e - prev[0]) / (uu - prev[0]);
        const latE = prev[1] + t * (lat - prev[1]);
        out[out.length - 1].push(F.pu(e, latE));
        out.push([F.pu(-e, latE)]);
      }
      out[out.length - 1].push(F.pu(u, lat));
      prev = [u, lat];
    });
    return out.filter((r) => r.length > 1);
  }
  const f1 = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
  /** A smooth curve through the points (Catmull-Rom as cubic Bézier). */
  function smooth(pts) {
    let d = "M" + f1(pts[0]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += "C" + f1([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) + " " + f1([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) + " " + f1(p2);
    }
    return d;
  }
  const pct = (x) => Math.round(x * 100) + " %";
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  /** A name in one or two lines, broken at the space nearest the middle. */
  function lines(name, max) {
    if (name.length <= max) return [name];
    const mid = name.length / 2;
    let best = -1;
    for (let i = 0; i < name.length; i++) if (name[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return best < 0 ? [name] : [name.slice(0, best), name.slice(best + 1)];
  }
  const CHEVRON = '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  LW.widget("kulturkarte", {
    mount(host, p, ctx) {
      const task = p.task || null;
      const T = p.layer === "areale" ? atlas() : null;
      const layer = task === "time" ? "wege" : p.layer === "wege" ? "wege" : T ? "areale" : "kulturen";
      let attr = ATTR[p.attr] ? p.attr : "wirtschaft";
      let viewId = VIEWS[p.view] ? p.view : "welt";
      const W = 360, HMAX = 300;
      const target = new Set(p.target || []);
      let sel = (p.select || []).filter((id) => BY_ID[id]);
      let focus = sel.length ? sel[sel.length - 1] : null; // the profile shown
      let compareA = null, comparing = false; // free mode: »Vergleichen«
      const filters = {}; // attr -> Set of values; within an attribute »or«, between attributes »and«
      let pos = posOf(p.year != null ? p.year : -70000);
      let migFocus = null;
      let judged = false; // a real check marked wrong choices
      let locked = false;

      const root = LW.el("div", { class: "lw-km" + (layer === "areale" ? " lw-km-areale" : "") });
      host.append(root);
      const viewSeg = LW.el("div", { class: "lw-km-seg" });
      root.append(viewSeg);
      K.segmented(viewSeg, VIEW_IDS.map((id) => ({ id, label: VIEWS[id].name })), viewId, (id) => { viewId = id; aSel = null; aShowSoc = null; buildMap(); ctx.changed(); });
      const mapHost = LW.el("div", { class: "lw-km-map" });
      root.append(mapHost);

      let attrSeg = null, legend = null, filterRow = null, slider = null, migRow = null;
      if (layer !== "wege") {
        const segHost = LW.el("div", { class: "lw-km-seg" });
        root.append(segHost);
        attrSeg = K.segmented(segHost, D.ATTRS.map((a) => ({ id: a.id, label: a.seg || a.short })), attr, (id) => setAttr(id));
        legend = LW.el("div", { class: "lw-km-legend" });
        filterRow = LW.el("div", { class: "lw-km-filters" });
        root.append(legend, filterRow);
      } else {
        slider = K.slider(root, { label: "Zeit", min: 0, max: SLIDER_MAX, step: 1, value: pos, format: (v) => fmtYear(yearAt(v)),
          onInput: (v) => { if (locked) { slider.set(pos); return; } pos = v; drawWays(); paintMigRow(); paintPanel(); ctx.changed(); } });
        slider.el.classList.add("lw-km-time");
        migRow = LW.el("div", { class: "lw-km-legend" });
        root.append(migRow);
      }
      const panel = LW.el("div", { class: "lw-km-panel" });
      root.append(panel);
      const readout = K.readout(root);
      function setAttr(id) {
        if (id === attr) return;
        attr = id;
        if (attrSeg) attrSeg.set(id);
        if (layer === "areale") { facet = null; paintAreas(true); drawAreaLabels(); paintAreaLegend(); paintPanel(); paintReadout(); } else paint();
        ctx.changed();
      }

      // ---------------------------------------------------------- map
      let F = null, svg = null, stage = null, wayG = null, dotG = null, dots = [];
      function buildMap() {
        mapHost.innerHTML = "";
        cancelAnimationFrame(flyRaf);
        ctl = null;
        F = makeFrame(viewId, W, HMAX);
        stage = LW.el("div", { class: "lw-km-stage" });
        mapHost.append(stage);
        svg = K.root(stage, W, F.H, "Weltkarte der Kulturen, Ausschnitt " + VIEWS[viewId].name);
        svg.classList.add("geo", "lw-km-svg");
        const g = drawBase(svg, F);
        if (layer === "areale") { buildAreas(g); return; }
        if (atlas()) K.svg("path", { d: atlasPaths(F).coast, class: "km-coast", "vector-effect": "non-scaling-stroke" }, g);
        const shadowId = "kmshadow" + Math.random().toString(36).slice(2, 8);
        const flt = K.svg("filter", { id: shadowId, x: "-50%", y: "-50%", width: "200%", height: "200%" }, svg.querySelector("defs"));
        K.svg("feDropShadow", { dx: 0, dy: 0.6, stdDeviation: 0.9, "flood-color": "#000", "flood-opacity": 0.28 }, flt);
        drawOceans(K.svg("g", null, g), F, { x: 0, y: 0, w: F.W, h: F.H }, 8.5, []);
        wayG = K.svg("g", null, g);
        dotG = K.svg("g", { filter: "url(#" + shadowId + ")" }, g);
        // dots of the societies inside the frame, pushed apart where they would cover each other
        dots = D.CULTURES.map((c) => { const [x, y] = F.px(c.lon, c.lat); return { c, x, y, x0: x, y0: y }; })
          .filter((d) => d.x > -6 && d.x < W + 6 && d.y > -6 && d.y < F.H + 6);
        relax(dots, layer === "wege" ? 5 : 11);
        paint();
      }

      function visible(c) {
        return Object.keys(filters).every((a) => !filters[a].size || filters[a].has(c[a]));
      }

      function drawDots() {
        K.clear(dotG);
        if (layer === "wege") {
          dots.forEach((d) => K.svg("circle", { cx: d.x, cy: d.y, r: 2.2, class: "km-ctx" }, dotG));
          return;
        }
        const taken = [], obst = dots.map((d) => ({ x: d.x, y: d.y }));
        const showLabels = VIEWS[viewId].labels;
        const labelled = [];
        dots.forEach((d) => {
          const c = d.c, on = visible(c), chosen = sel.includes(c.id);
          if (Math.hypot(d.x - d.x0, d.y - d.y0) > 2) K.svg("line", { x1: d.x0, y1: d.y0, x2: d.x, y2: d.y, class: "km-leader" }, dotG);
          const v = c[attr];
          const dot = K.svg("circle", { cx: d.x, cy: d.y, r: 4.6, class: "km-dot" + (on ? "" : " dim") }, dotG);
          dot.style.fill = v ? CAT[attr + ":" + v].color : "var(--label-3)";
          if (chosen) {
            const ring = K.svg("circle", { cx: d.x, cy: d.y, r: 7.6, class: "km-ring" + (task === "mark" && judged && !target.has(c.id) ? " no" : "") }, dotG);
            if (task === "mark" && judged && target.has(c.id)) ring.classList.add("ok");
          }
          if (focus === c.id || compareA === c.id) K.svg("circle", { cx: d.x, cy: d.y, r: 10.5, class: "km-focus" }, dotG);
          if ((showLabels && on) || chosen || focus === c.id) labelled.push(d);
        });
        labelled.sort((a, b) => (sel.includes(b.c.id) || focus === b.c.id ? 1 : 0) - (sel.includes(a.c.id) || focus === a.c.id ? 1 : 0));
        labelled.forEach((d) => placeLabel(dotG, d.x, d.y, shortName(d.c), "geo-label km-label" + (sel.includes(d.c.id) ? " strong" : ""), taken, obst, W, F.H));
      }
      const shortName = (c) => c.name.replace(/\s*\(.*\)$/, "");

      function drawWays() {
        if (!wayG) return;
        K.clear(wayG);
        if (layer !== "wege") return;
        const year = yearAt(pos);
        D.MIGRATIONS.forEach((m) => {
          const state = year < m.start ? 0 : year <= m.end ? 1 : 2;
          if (!state) return;
          const g = K.svg("g", { class: "km-way" + (state === 1 ? " on" : " done") + (migFocus === m.id ? " focus" : "") + (migFocus && migFocus !== m.id ? " faded" : "") }, wayG);
          g.style.setProperty("--c", m.color);
          m.paths.forEach((path) => {
            const pts = pathAt(m, path, year);
            if (!pts || pts.length < 2) return;
            const rs = runs(pts, F);
            rs.forEach((r) => {
              const d = smooth(r);
              K.svg("path", { d, class: "km-glow" }, g);
              K.svg("path", { d, class: "km-path" }, g);
              if (state === 1) K.svg("path", { d, class: "km-flow" }, g);
            });
            const last = rs[rs.length - 1];
            if (!last) return;
            const tip = last[last.length - 1];
            let k = last.length - 2;
            while (k > 0 && Math.hypot(tip[0] - last[k][0], tip[1] - last[k][1]) < 3) k--;
            const from = last[k], len = Math.hypot(tip[0] - from[0], tip[1] - from[1]);
            if (len < 0.5) return;
            const ux = (tip[0] - from[0]) / len, uy = (tip[1] - from[1]) / len, s = state === 1 ? 6 : 4.5;
            K.svg("path", { d: "M" + f1(tip) + "L" + f1([tip[0] - ux * s - uy * s * 0.6, tip[1] - uy * s + ux * s * 0.6]) + "L" + f1([tip[0] - ux * s + uy * s * 0.6, tip[1] - uy * s - ux * s * 0.6]) + "Z", class: "km-head" }, g);
            if (state === 1) K.svg("circle", { cx: tip[0].toFixed(1), cy: tip[1].toFixed(1), r: 3.4, class: "km-front" }, g);
          });
        });
      }

      // ---------------------------------------------------------- legend, filters, expansions
      function swatch(a, v) {
        const c = CAT[a + ":" + v];
        return LW.el("i", { class: c.neutral && layer === "areale" ? "hollow" : null, style: "background:" + c.color });
      }
      function paintLegend() {
        if (!legend || layer !== "kulturen") return;
        legend.innerHTML = "";
        const a = ATTR[attr];
        const shown = D.CULTURES.filter((c) => Object.keys(filters).every((k) => k === attr || !filters[k].size || filters[k].has(c[k])));
        a.cats.forEach((cat) => {
          const n = shown.filter((c) => c[attr] === cat.id).length;
          const on = filters[attr] && filters[attr].has(cat.id);
          const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : "") + (!n ? " off" : ""), "aria-pressed": on ? "true" : "false" }, [
            swatch(attr, cat.id), LW.el("span", { text: cat.name }), LW.el("span", { class: "c", text: String(n) }),
          ]);
          b.addEventListener("click", () => {
            if (locked) return;
            const f = filters[attr] || (filters[attr] = new Set());
            if (f.has(cat.id)) f.delete(cat.id); else f.add(cat.id);
            paint();
            ctx.changed();
          });
          legend.append(b);
        });
        const none = shown.filter((c) => !c[attr]).length;
        if (none) legend.append(LW.el("span", { class: "lw-km-none" }, [LW.el("i"), LW.el("span", { text: "nicht angegeben " + none })]));
      }

      function paintFilters() {
        if (!filterRow || layer !== "kulturen") return;
        filterRow.innerHTML = "";
        const active = D.ATTRS.filter((a) => filters[a.id] && filters[a.id].size);
        const n = D.CULTURES.filter(visible).length;
        // what the chosen value means, for the values of the current colouring that are filtered
        const f = filters[attr];
        if (f && f.size) filterRow.append(LW.el("div", { class: "lw-km-def", text: [...f].map((v) => CAT[attr + ":" + v].name + ": " + CAT[attr + ":" + v].text).join(" · ") }));
        if (!active.length) return;
        const line = LW.el("div", { class: "lw-km-fline" }, [LW.el("span", { text: n + " von " + D.CULTURES.length + " sichtbar. Filter: " })]);
        active.forEach((a) => {
          const b = LW.el("button", { type: "button", class: "lw-km-x", text: a.short + ": " + [...filters[a.id]].map((v) => CAT[a.id + ":" + v].name).join(" oder ") + " ×" });
          b.addEventListener("click", () => { if (locked) return; delete filters[a.id]; paint(); ctx.changed(); });
          line.append(b);
        });
        filterRow.append(line);
      }

      function migState(m, year) { return year < m.start ? "wait" : year <= m.end ? "on" : "done"; }
      function paintMigRow() {
        if (!migRow) return;
        migRow.innerHTML = "";
        const year = yearAt(pos);
        D.MIGRATIONS.forEach((m) => {
          const st = migState(m, year);
          const b = LW.el("button", { type: "button", class: "lw-km-chip" + (migFocus === m.id ? " on" : "") + (st === "wait" ? " off" : ""), "aria-pressed": migFocus === m.id ? "true" : "false" }, [
            LW.el("i", { style: "background:" + m.color }), LW.el("span", { text: m.short }), LW.el("span", { class: "c", text: st === "on" ? "unterwegs" : st === "done" ? "vorbei" : "später" }),
          ]);
          b.addEventListener("click", () => { migFocus = migFocus === m.id ? null : m.id; drawWays(); paintMigRow(); paintPanel(); });
          migRow.append(b);
        });
      }

      // ---------------------------------------------------------- profile and comparison
      function valueName(c, a) {
        if (a === "kontinent") return KONT[c.kontinent];
        return c[a] ? CAT[a + ":" + c[a]].name : "nicht angegeben";
      }
      function profile(c) {
        const box = LW.el("div", { class: "lw-km-prof" });
        box.append(LW.el("div", { class: "lw-km-name", text: c.name }), LW.el("div", { class: "lw-km-sub", text: c.region + " · " + c.who }));
        const dl = LW.el("dl", { class: "lw-km-attrs" });
        D.ATTRS.forEach((a) => {
          const dd = LW.el("dd", null, [c[a.id] ? LW.el("i", { style: "background:" + CAT[a.id + ":" + c[a.id]].color }) : null, LW.el("span", { text: valueName(c, a.id) })].filter(Boolean));
          if (a.id === attr && layer === "kulturen") dd.classList.add("cur");
          dl.append(LW.el("dt", { text: a.short }), dd);
        });
        if (c.gabe) dl.append(LW.el("dt", { text: "Heiratsgabe" }), LW.el("dd", { text: c.gabe }));
        if (c.term) dl.append(LW.el("dt", { text: "Terminologie" }), LW.el("dd", { text: c.term + "-Typ" }));
        box.append(dl, LW.el("div", { class: "lw-md", html: ctx.md(c.note) }), LW.el("div", { class: "lw-km-src", text: c.werk }));
        return box;
      }
      function comparison(a, b) {
        const box = LW.el("div", { class: "lw-km-prof" });
        const rows = D.ATTRS.map((x) => x.id).concat(["kontinent"]);
        const same = rows.filter((x) => a[x] && a[x] === b[x]).length;
        const t = LW.el("table", { class: "lw-km-cmp" });
        t.append(LW.el("tr", null, [LW.el("th"), LW.el("th", { text: shortName(a) }), LW.el("th", { text: shortName(b) })]));
        rows.forEach((x) => {
          const diff = !(a[x] && a[x] === b[x]);
          t.append(LW.el("tr", { class: diff ? "diff" : "same" }, [LW.el("td", { text: x === "kontinent" ? "Kontinent" : ATTR[x].short }), LW.el("td", { text: valueName(a, x) }), LW.el("td", { text: valueName(b, x) })]));
        });
        box.append(LW.el("div", { class: "lw-km-name", text: "Vergleich" }), t, LW.el("div", { class: "lw-km-sub", text: "Gleich in " + same + " von " + rows.length + " Merkmalen; Unterschiede sind hervorgehoben." }));
        return box;
      }
      function paintPanel() {
        if (layer === "areale") { paintAreaPanel(); return; }
        panel.innerHTML = "";
        panel.style.display = "";
        if (layer === "wege") {
          const year = yearAt(pos);
          const m = migFocus ? MIG[migFocus] : null;
          if (!m) {
            const on = D.MIGRATIONS.filter((x) => migState(x, year) === "on").map((x) => x.short);
            panel.append(LW.el("div", { class: "lw-km-sub", text: fmtYear(year) + ": " + (on.length ? "unterwegs sind " + on.join(", ") + "." : "keine der eingezeichneten Ausbreitungen ist gerade unterwegs.") + " Tippe eine Ausbreitung an, um mehr zu erfahren." }));
            return;
          }
          const evs = D.EVENTS.filter((e) => e.migration === m.id).sort((a, b) => a.year - b.year).map((e) => fmtYear(e.year) + ": " + e.text);
          panel.append(LW.el("div", { class: "lw-km-name", text: m.name }),
            LW.el("div", { class: "lw-km-sub", text: (m.steady ? "ab dem frühen 16. Jahrhundert bis " + m.end : "von " + fmtYear(m.start) + " bis " + fmtYear(m.end)) }),
            LW.el("div", { class: "lw-md", html: ctx.md(m.note) }));
          if (evs.length) panel.append(LW.el("ul", { class: "lw-km-events" }, evs.map((t) => LW.el("li", { text: t }))));
          return;
        }
        if (task === "pair" && sel.length === 2) { panel.append(comparison(BY_ID[sel[0]], BY_ID[sel[1]])); return; }
        if (!task && comparing && compareA && focus && focus !== compareA) {
          panel.append(comparison(BY_ID[compareA], BY_ID[focus]));
          const b = LW.el("button", { type: "button", class: "w-btn", text: "Vergleich beenden" });
          b.addEventListener("click", () => { comparing = false; compareA = null; paint(); });
          panel.append(LW.el("div", { class: "w-btns" }, [b]));
          return;
        }
        const c = focus ? BY_ID[focus] : null;
        if (!c) { panel.style.display = "none"; return; }
        panel.style.display = "";
        panel.append(profile(c));
        if (!task) {
          const b = LW.el("button", { type: "button", class: "w-btn" + (comparing ? " on" : ""), text: comparing ? "Zweite Gesellschaft antippen" : "Vergleichen" });
          b.addEventListener("click", () => { comparing = !comparing; compareA = comparing ? c.id : null; paint(); });
          panel.append(LW.el("div", { class: "w-btns" }, [b]));
        }
      }

      function paintReadout() {
        if (layer === "wege") { readout.el.style.display = "none"; return; }
        if (layer === "areale") {
          const fine = aLevel === "fine";
          readout.set(LW.esc((fine ? T.areas.length + " Areale nach Murdock" : T.groups.length + " Großregionen") + " aus " + K.fmt(T.soc.length, 0) +
            " Gesellschaften des Ethnographic Atlas. " + (aSel ? "Ziehen und Zusammenziehen bewegen die Karte." : "Tippe ein Gebiet an.")));
          return;
        }
        const n = D.CULTURES.filter(visible).length;
        if (task === "pick") readout.set(LW.esc(sel.length ? "Gewählt: " + BY_ID[sel[0]].name + "." : "Tippe die gesuchte Gesellschaft an."));
        else if (task === "pair") readout.set(LW.esc(sel.length === 2 ? "Gewählt: " + sel.map((id) => shortName(BY_ID[id])).join(" und ") + "." : sel.length ? "Gewählt: " + shortName(BY_ID[sel[0]]) + ". Tippe eine zweite an." : "Tippe zwei Gesellschaften an."));
        else if (task === "mark") readout.set(LW.esc(sel.length ? sel.length + (sel.length === 1 ? " Gesellschaft" : " Gesellschaften") + " markiert. Erneutes Antippen hebt die Markierung auf." : "Tippe Gesellschaften an, um sie zu markieren."));
        else readout.set(LW.esc(n + " von " + D.CULTURES.length + " Gesellschaften sichtbar. " + (comparing ? "Tippe die zweite Gesellschaft für den Vergleich an." : "Tippe eine an, um ihren Steckbrief zu sehen.")));
      }

      function paint() {
        if (!svg) return;
        if (layer === "areale") { paintAreas(false); paintAreaLegend(); paintPanel(); paintReadout(); return; }
        drawWays();
        drawDots();
        paintLegend();
        paintFilters();
        paintMigRow();
        paintPanel();
        paintReadout();
      }

      // ---------------------------------------------------------- culture areas of the Atlas (layer areale)
      // the world view shows the large regions, the other views and a zoomed-in camera Murdock's areas
      let aLevel = "coarse", aSel = null, cam = null, flyRaf = 0, origin = null, aShowSoc = null, aAllSoc = false, facet = null;
      let aEls = null, labelG = null, outlineG = null, hoverG = null, blurEl = null, softF = null, bleedG = null, ctl = null, tip = null;
      let slowFlights = 0, hoverKey = null;
      const statCache = {};
      function statsOf(kind, k, a) {
        const key = kind + k + ":" + a;
        if (statCache[key]) return statCache[key];
        const ids = kind === "g" ? T.groups[k].soc : T.areas[k].soc;
        const counts = {};
        let none = 0;
        ids.forEach((i) => { const v = T.soc[i][a]; if (v) counts[v] = (counts[v] || 0) + 1; else none += 1; });
        const n = ids.length - none;
        let top = null;
        ATTR[a].cats.forEach((c) => { if ((counts[c.id] || 0) > (top ? counts[top] : 0)) top = c.id; });
        let level = null;
        if (a === "politik" && n) level = Object.keys(counts).reduce((s, v) => s + LEVEL[v] * counts[v], 0) / n;
        return (statCache[key] = { n, none, total: ids.length, counts, top, share: top && n ? counts[top] / n : 0, level });
      }
      const itemObj = (kind, k) => (kind === "g" ? T.groups[k] : T.areas[k]);
      const zoomOf = (c) => F.W / c.w;
      const levelFor = (c) => (viewId !== "welt" || zoomOf(c) >= 1.6 ? "fine" : "coarse");
      const MINW = () => F.W / 14;
      const fullCam = () => ({ x: 0, y: 0, w: F.W, h: F.H });
      const zoomed = () => !!cam && cam.w < F.W - 0.5;

      /** The colour of an area: the most frequent value, the stronger the clearer the majority; for political
       *  organisation the mean level on the ramp; with a value picked in the legend its share. Null leaves it uncoloured. */
      function areaColor(kind, k) {
        const st = statsOf(kind, k, attr);
        if (!st.n) return null;
        if (facet) {
          const s = (st.counts[facet] || 0) / st.n;
          return { c: tok(CAT[attr + ":" + facet].tok), p: 0.08 + 0.87 * s };
        }
        if (attr === "politik") {
          const m = Math.min(2.999, st.level), i = Math.floor(m), f = m - i;
          return { c: "color-mix(in oklab, " + tok("pol" + i) + " " + ((1 - f) * 100).toFixed(1) + "%, " + tok("pol" + (i + 1)) + ")", p: 1 };
        }
        if (!st.top || CAT[attr + ":" + st.top].neutral) return null;
        return { c: CAT[attr + ":" + st.top].color, p: st.share >= 0.6 ? 0.82 : st.share >= 0.4 ? 0.6 : 0.4 };
      }

      function buildAreas(g) {
        const P = atlasPaths(F);
        const defs = svg.querySelector("defs"), uid = Math.random().toString(36).slice(2, 8);
        // soft transitions: the fills are blurred together and cut at the coasts; the blur only runs inside the camera
        softF = K.svg("filter", { id: "kmsoft" + uid, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" }, defs);
        blurEl = K.svg("feGaussianBlur", { stdDeviation: 1.5 }, softF);
        K.svg("path", { d: P.land, "clip-rule": "evenodd" }, K.svg("clipPath", { id: "kmland" + uid }, defs));
        const haloG = K.svg("g", { class: "km-halos", filter: "url(#kmsoft" + uid + ")" }, g);
        const fillG = K.svg("g", { class: "km-fills", filter: "url(#kmsoft" + uid + ")" }, K.svg("g", { "clip-path": "url(#kmland" + uid + ")" }, g));
        // a stroke in the fill's own colour reaches past the coast, so the blur does not pale the coastal strip
        bleedG = K.svg("g", { class: "km-bleed" }, fillG);
        // the fills themselves, each with a hairline in its own colour that closes the seams between neighbouring cells
        const solidG = K.svg("g", { class: "km-solid" }, fillG);
        aEls = { g: [], a: [], gb: [], ab: [], gh: [], ah: [] };
        [["g", T.groups, P.group], ["a", T.areas, P.area]].forEach(([kind, list, paths]) => {
          list.forEach((it) => {
            aEls[kind + "h"][it.k] = paths[it.k].h ? K.svg("path", { d: paths[it.k].h, class: "km-halo " + kind }, haloG) : null;
            aEls[kind + "b"][it.k] = K.svg("path", { d: paths[it.k].d, class: "km-area " + kind }, bleedG);
            aEls[kind][it.k] = K.svg("path", { d: paths[it.k].d, class: "km-area " + kind, "fill-rule": "evenodd" }, solidG);
          });
        });
        // a fine coast above the colours: they are blurred into each other, the land's edge stays clear
        K.svg("path", { d: P.coast, class: "km-coast", "vector-effect": "non-scaling-stroke" }, g);
        outlineG = K.svg("g", null, g);
        hoverG = K.svg("g", null, g);
        labelG = K.svg("g", { class: "km-alabels" }, g);
        setCam(aSel ? camBox(aSel) : fullCam());
        aLevel = levelFor(cam);
        svg.classList.toggle("fine", aLevel === "fine");
        buildControls();
        bindGestures();
        paint();
        drawAreaLabels();
      }

      /** The camera as the svg's viewBox; the blur follows the zoom and works only on what is in view. */
      function setCam(c) {
        cam = c;
        svg.setAttribute("viewBox", c.x.toFixed(2) + " " + c.y.toFixed(2) + " " + c.w.toFixed(2) + " " + c.h.toFixed(2));
        const sigma = 1.5 / Math.pow(zoomOf(c), 0.6);
        blurEl.setAttribute("stdDeviation", sigma.toFixed(3));
        bleedG.setAttribute("stroke-width", (4.2 * sigma).toFixed(3));
        const pad = 4 * sigma;
        softF.setAttribute("x", (c.x - pad).toFixed(2));
        softF.setAttribute("y", (c.y - pad).toFixed(2));
        softF.setAttribute("width", (c.w + 2 * pad).toFixed(2));
        softF.setAttribute("height", (c.h + 2 * pad).toFixed(2));
      }
      const clampCam = (c) => {
        const w = K.clamp(c.w, MINW(), F.W), h = (w * F.H) / F.W;
        return { x: K.clamp(c.x, 0, F.W - w), y: K.clamp(c.y, 0, F.H - h), w, h };
      };
      /** The camera for an area or region: the box of its societies with room around, in the map's proportions. */
      function camBox(s) {
        if (!s) return fullCam();
        let pts = itemObj(s.kind, s.k).soc.map((i) => F.px(T.soc[i].lon, T.soc[i].lat));
        const xs = pts.map((q) => q[0]);
        if (Math.max(...xs) - Math.min(...xs) > F.W * 0.6) {
          const l = pts.filter((q) => q[0] < F.W / 2), r = pts.filter((q) => q[0] >= F.W / 2);
          pts = l.length >= r.length ? l : r;
        }
        let x0 = Math.min(...pts.map((q) => q[0])), x1 = Math.max(...pts.map((q) => q[0]));
        let y0 = Math.min(...pts.map((q) => q[1])), y1 = Math.max(...pts.map((q) => q[1]));
        const px = (x1 - x0) * 0.2 + 9, py = (y1 - y0) * 0.2 + 9;
        x0 -= px; x1 += px; y0 -= py; y1 += py;
        let w = x1 - x0, h = y1 - y0;
        const ar = F.W / F.H;
        if (w / h < ar) { const nw = h * ar; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / ar; y0 -= (nh - h) / 2; h = nh; }
        const minW = F.W / 7;
        if (w < minW) { x0 -= (minW - w) / 2; y0 -= (minW / ar - h) / 2; w = minW; h = minW / ar; }
        if (w >= F.W) return fullCam();
        return clampCam({ x: x0, y: y0, w, h });
      }
      /** Camera flight: the zoom changes evenly in the logarithm, labels wait until the camera rests. A device that
       *  cannot keep up drops the blur while the map moves. */
      function fly(to, ms) {
        cancelAnimationFrame(flyRaf);
        const from = Object.assign({}, cam);
        if (reduceMotion() || (Math.abs(from.w - to.w) < 0.5 && Math.abs(from.x - to.x) < 0.5 && Math.abs(from.y - to.y) < 0.5)) { setCam(to); settle(); return; }
        begin();
        const dur = ms || 720;
        const fc = [from.x + from.w / 2, from.y + from.h / 2], tc = [to.x + to.w / 2, to.y + to.h / 2];
        // the clock starts with the first frame: a frame's time can lie before the tap, and a negative progress would zoom the wrong way
        let t0 = null, last = 0, frames = 0, slow = 0;
        const step = (now) => {
          if (t0 === null) { t0 = now; last = now; }
          frames += 1;
          if (now - last > 34) slow += 1;
          last = now;
          const u = K.clamp((now - t0) / dur, 0, 1), e = ease(u);
          const w = from.w * Math.pow(to.w / from.w, e), h = (w * F.H) / F.W;
          setCam({ x: fc[0] + (tc[0] - fc[0]) * e - w / 2, y: fc[1] + (tc[1] - fc[1]) * e - h / 2, w, h });
          if (u < 1) { flyRaf = requestAnimationFrame(step); return; }
          setCam(to);
          if (frames > 6 && slow / frames > 0.4) slowFlights += 1;
          if (slowFlights >= 1) svg.classList.add("lite");
          settle();
        };
        flyRaf = requestAnimationFrame(step);
      }
      function begin() {
        cancelAnimationFrame(flyRaf);
        labelG.classList.add("hide");
        hoverClear();
        svg.classList.add("moving");
      }
      /** After the camera rests: level of detail, colours, labels, controls. */
      function settle() {
        svg.classList.remove("moving");
        const lv = levelFor(cam);
        const changed = lv !== aLevel;
        aLevel = lv;
        svg.classList.toggle("fine", aLevel === "fine");
        paintAreas(false);
        drawAreaLabels();
        labelG.classList.remove("hide");
        if (changed) paintAreaLegend();
        paintControls();
        paintReadout();
      }
      const inSel = (kind, k) => {
        if (!aSel) return true;
        if (aSel.kind === kind) return aSel.k === k;
        if (aSel.kind === "g" && kind === "a") return T.areas[k].g === aSel.k;
        return T.areas[aSel.k].g === k; // a region holding the chosen area
      };
      /** Colours of all areas; on a change of feature a wave runs out from the last tap. */
      function paintAreas(wave) {
        if (!aEls) return;
        const o = origin || [cam.x + cam.w / 2, cam.y + cam.h / 2];
        const span = Math.hypot(cam.w, cam.h) || 1;
        const slow = wave && !reduceMotion();
        [["g", T.groups], ["a", T.areas]].forEach(([kind, list]) => {
          list.forEach((it) => {
            const col = areaColor(kind, it.k);
            const fill = col ? tint(col.c, inSel(kind, it.k) ? col.p : col.p * 0.3) : null;
            const s = T.soc[it.lab], q = F.px(s.lon, s.lat);
            const delay = slow ? Math.round(Math.min(1, Math.hypot(q[0] - o[0], q[1] - o[1]) / span) * 650) + "ms" : "0ms";
            [aEls[kind][it.k], aEls[kind + "b"][it.k], aEls[kind + "h"][it.k]].forEach((el, n) => {
              if (!el) return;
              el.style.transitionDelay = delay;
              // without a colour: the land on land, nothing in the sea
              if (n === 2) { el.style.fill = fill || "transparent"; return; }
              el.style.stroke = fill || "var(--km-land)";
              if (n === 0) el.style.fill = fill || "var(--km-land)";
            });
          });
        });
        // the chosen area or region: an outline where it meets the others, the rest of the map recedes
        K.clear(outlineG);
        if (aSel) {
          const d = outlineD(aSel);
          if (d) {
            K.svg("path", { d, class: "km-sel-shade", "vector-effect": "non-scaling-stroke" }, outlineG);
            K.svg("path", { d, class: "km-sel", "vector-effect": "non-scaling-stroke" }, outlineG);
          }
        }
        if (aShowSoc != null) {
          const s = T.soc[aShowSoc], q = F.px(s.lon, s.lat);
          K.svg("circle", { cx: q[0].toFixed(2), cy: q[1].toFixed(2), r: (4.5 / zoomOf(cam)).toFixed(3), class: "km-socpin" }, outlineG);
        }
      }
      /** Where the chosen area meets the others: the border pieces chained into lines and rounded off, so the edge of a
       *  selection is as soft as the colours (the borders of the Atlas follow the cells around single societies). */
      function outlineD(s) {
        const side = (i) => (s.kind === "g" ? T.areas[T.soc[i].area].g === s.k : T.soc[i].area === s.k);
        const segs = [];
        T.borders.forEach((b) => {
          if (side(b.i) === side(b.j)) return;
          b.lines.forEach((ln) => runs(ln, F).forEach((r) => { if (r.length > 1) segs.push(r); }));
        });
        const key = (q) => q[0].toFixed(1) + "," + q[1].toFixed(1);
        const ends = new Map();
        segs.forEach((sg, n) => [key(sg[0]), key(sg[sg.length - 1])].forEach((k) => { if (!ends.has(k)) ends.set(k, []); ends.get(k).push(n); }));
        const used = new Set();
        let d = "";
        segs.forEach((sg, n) => {
          if (used.has(n)) return;
          used.add(n);
          let chain = sg.slice();
          // grow at either end as long as exactly one unused piece goes on from there
          [true, false].forEach((atEnd) => {
            for (;;) {
              const k = key(atEnd ? chain[chain.length - 1] : chain[0]);
              const next = (ends.get(k) || []).filter((m) => !used.has(m));
              if (next.length !== 1) return;
              used.add(next[0]);
              const pts = segs[next[0]].slice();
              if (atEnd) { if (key(pts[0]) !== k) pts.reverse(); chain = chain.concat(pts.slice(1)); }
              else { if (key(pts[pts.length - 1]) !== k) pts.reverse(); chain = pts.slice(0, -1).concat(chain); }
            }
          });
          const closed = chain.length > 3 && key(chain[0]) === key(chain[chain.length - 1]);
          d += "M" + chaikin(chain, closed, 3).map(fx).join("L") + (closed ? "Z" : "");
        });
        return d;
      }
      /** Names that fit, at a constant size on screen; oceans first, then the largest regions. */
      // how wide the societies of an area spread on the map (the larger side, once per frame)
      const extCache = new Map();
      let extF = null;
      function extentOf(kind, k) {
        if (extF !== F) { extCache.clear(); extF = F; }
        const key = kind + k;
        if (!extCache.has(key)) {
          let pts = itemObj(kind, k).soc.map((i) => F.px(T.soc[i].lon, T.soc[i].lat));
          const xs = pts.map((q) => q[0]);
          if (Math.max(...xs) - Math.min(...xs) > F.W * 0.6) {
            const l = pts.filter((q) => q[0] < F.W / 2), r = pts.filter((q) => q[0] >= F.W / 2);
            pts = l.length >= r.length ? l : r;
          }
          extCache.set(key, Math.max(...pts.map((q) => q[0])) - Math.min(...pts.map((q) => q[0])));
        }
        return extCache.get(key);
      }
      function drawAreaLabels() {
        if (!labelG) return;
        K.clear(labelG);
        const z = zoomOf(cam), taken = [];
        drawOceans(labelG, F, cam, 8.5 / z, taken);
        const kind = aLevel === "fine" ? "a" : "g";
        const big = kind === "g";
        const fs = (big ? 7.6 : 9) / z, pad = 2.5 / z;
        const list = (kind === "a" ? T.areas : T.groups).slice().sort((a, b) => {
          const sa = aSel && inSel(kind, a.k) ? 1 : 0, sb = aSel && inSel(kind, b.k) ? 1 : 0;
          return sb - sa || b.soc.length - a.soc.length;
        });
        list.forEach((it) => {
          if (aSel && !inSel(kind, it.k)) return;
          const strong = aSel && aSel.kind === kind && aSel.k === it.k;
          const s = T.soc[it.lab], [x, y] = F.px(s.lon, s.lat);
          const name = big ? it.name.toLocaleUpperCase("de-DE") : it.name;
          const ls = lines(name, big ? 14 : 18);
          const cw = big ? 0.7 : 0.57;
          const w = Math.max(...ls.map((l) => l.length)) * fs * cw, h = fs * 1.25 * ls.length;
          // a name only where it fits its area (the spread of its societies and about one cell around them)
          if (!strong && w > extentOf(kind, it.k) + 26 / z) return;
          const box = { x0: x - w / 2 - pad, y0: y - h / 2 - pad, x1: x + w / 2 + pad, y1: y + h / 2 + pad };
          if (box.x0 < cam.x + 2 / z || box.x1 > cam.x + cam.w - 2 / z || box.y0 < cam.y + 1 / z || box.y1 > cam.y + cam.h - 1 / z) return;
          if (taken.some((b) => overlap(box, b) > 0)) return;
          taken.push(box);
          const t = K.svg("text", { x: x.toFixed(2), y: (y - (h - fs * 1.25) / 2).toFixed(2), class: "km-alabel" + (big ? " big" : "") + (strong ? " strong" : ""), "text-anchor": "middle", "dominant-baseline": "middle" }, labelG);
          ls.forEach((l, i) => { const sp = K.svg("tspan", { x: x.toFixed(2), dy: i ? (fs * 1.25).toFixed(3) : 0 }, t); sp.textContent = l; });
          t.style.fontSize = fs.toFixed(3) + "px";
          t.style.strokeWidth = (2.8 / z).toFixed(3) + "px";
        });
      }
      function selectArea(s) {
        aSel = s;
        aShowSoc = null;
        aAllSoc = false;
        fly(s ? camBox(s) : fullCam());
        paintAreas(false);
        paintPanel();
        paintReadout();
        ctx.changed();
      }
      /** The society whose cell holds the point, if the point is on land or in its zone in the sea. */
      function socAt(pt) {
        const [lon, lat] = F.toLonLat(pt.x, pt.y);
        if (!isFinite(lon) || !isFinite(lat) || Math.abs(lat) > 85) return null;
        const v = unitVec(lon, lat);
        let best = -2, bi = -1;
        T.soc.forEach((s) => { const d = dot3(v, s.v); if (d > best) { best = d; bi = s.i; } });
        if (bi < 0) return null;
        if (inRings(T.cells[bi], lon, lat)) return T.soc[bi];
        if (T.halo[bi] && Math.acos(Math.min(1, best)) < 2.4 * RAD) return T.soc[bi];
        return null;
      }
      const itemAt = (s) => (aLevel === "fine" ? { kind: "a", k: s.area } : { kind: "g", k: T.areas[s.area].g });
      function tapAreas(e) {
        const pt = K.point(svg, e);
        const s = socAt(pt);
        if (!s) return;
        origin = [pt.x, pt.y];
        const it = itemAt(s);
        if (aSel && aSel.kind === it.kind && aSel.k === it.k) return;
        selectArea(it);
      }

      // glass controls on the map: back to the whole map, zoom in and out (the functional layer above the map)
      function buildControls() {
        ctl = LW.el("div", { class: "lw-km-ctl" });
        const back = LW.el("button", { type: "button", class: "lw-km-glass lw-km-back", "aria-label": "Zurück zur ganzen Karte", html: CHEVRON + "<span>Übersicht</span>" });
        back.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!locked) { aSel = null; aShowSoc = null; }
          origin = null;
          fly(fullCam());
          paintAreas(false);
          paintPanel();
          paintReadout();
          ctx.changed();
        });
        const zin = LW.el("button", { type: "button", class: "zin", "aria-label": "Vergrößern", text: "+" });
        const zout = LW.el("button", { type: "button", class: "zout", "aria-label": "Verkleinern", text: "−" });
        zin.addEventListener("click", (e) => { e.stopPropagation(); zoomBy(1 / 1.8); });
        zout.addEventListener("click", (e) => { e.stopPropagation(); zoomBy(1.8); });
        const zoom = LW.el("div", { class: "lw-km-glass lw-km-zoom" }, [zout, LW.el("i"), zin]);
        tip = LW.el("div", { class: "lw-km-tip", "aria-hidden": "true" });
        ctl.append(back, zoom);
        stage.append(ctl, tip);
        paintControls();
      }
      function paintControls() {
        if (!ctl) return;
        ctl.querySelector(".lw-km-back").classList.toggle("show", !!aSel || zoomed());
        ctl.querySelector(".zin").disabled = cam.w <= MINW() + 0.5;
        ctl.querySelector(".zout").disabled = !zoomed();
        svg.style.touchAction = zoomed() ? "none" : "pan-y";
      }
      function zoomBy(f) {
        const w = K.clamp(cam.w * f, MINW(), F.W), h = (w * F.H) / F.W;
        fly(clampCam({ x: cam.x + cam.w / 2 - w / 2, y: cam.y + cam.h / 2 - h / 2, w, h }), 380);
      }

      // gestures: drag moves a zoomed map, two fingers or a trackpad pinch zoom around their middle
      let suppressClick = false;
      function bindGestures() {
        const ptrs = new Map();
        let g = null;
        const rect = () => svg.getBoundingClientRect();
        const userAt = (c, cx, cy) => { const r = rect(); return [c.x + ((cx - r.left) / r.width) * c.w, c.y + ((cy - r.top) / r.height) * c.h]; };
        const start = () => {
          const pts = [...ptrs.values()];
          if (pts.length === 1) g = { type: "pan", sx: pts[0].x, sy: pts[0].y, cam0: Object.assign({}, cam), moved: g ? g.moved : false };
          else if (pts.length >= 2) {
            const [a, b] = pts, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            g = { type: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, u0: userAt(cam, mx, my), cam0: Object.assign({}, cam), moved: true };
          }
        };
        svg.addEventListener("pointerdown", (e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (ptrs.size === 1) g = null;
          start();
        });
        svg.addEventListener("pointermove", (e) => {
          if (!ptrs.has(e.pointerId)) { if (e.pointerType !== "touch") hoverAt(e); return; }
          ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (!g) return;
          const r = rect();
          if (g.type === "pan") {
            const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
            if (!g.moved && Math.hypot(dx, dy) < 6) return;
            if (g.cam0.w >= F.W - 0.5) return; // the whole map does not move; the page scrolls instead
            if (!g.moved) { g.moved = true; if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId); begin(); }
            setCam(clampCam({ x: g.cam0.x - (dx / r.width) * g.cam0.w, y: g.cam0.y - (dy / r.height) * g.cam0.h, w: g.cam0.w, h: g.cam0.h }));
          } else {
            const [a, b] = [...ptrs.values()];
            if (!b) return;
            if (!g.began) { g.began = true; begin(); }
            const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            const w = K.clamp((g.cam0.w * g.d0) / d, MINW(), F.W), h = (w * F.H) / F.W;
            setCam(clampCam({ x: g.u0[0] - ((mx - r.left) / r.width) * w, y: g.u0[1] - ((my - r.top) / r.height) * h, w, h }));
          }
        });
        const end = (e) => {
          if (!ptrs.has(e.pointerId)) return;
          ptrs.delete(e.pointerId);
          const was = g && g.moved;
          if (ptrs.size) { start(); if (g) g.moved = true; return; }
          g = null;
          if (was) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); settle(); }
        };
        svg.addEventListener("pointerup", end);
        svg.addEventListener("pointercancel", end);
        svg.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") hoverClear(); });
        let wheelT = 0;
        svg.addEventListener("wheel", (e) => {
          if (!e.ctrlKey) return; // a trackpad pinch; plain scrolling stays with the page
          e.preventDefault();
          begin();
          const [ux, uy] = userAt(cam, e.clientX, e.clientY), r = rect();
          const w = K.clamp(cam.w * Math.exp(e.deltaY * 0.012), MINW(), F.W), h = (w * F.H) / F.W;
          setCam(clampCam({ x: ux - ((e.clientX - r.left) / r.width) * w, y: uy - ((e.clientY - r.top) / r.height) * h, w, h }));
          clearTimeout(wheelT);
          wheelT = setTimeout(settle, 160);
        }, { passive: false });
      }
      // hover with a pointer: the area under it is outlined and named
      let hoverRaf = 0;
      function hoverAt(e) {
        if (!tip || svg.classList.contains("moving")) return;
        cancelAnimationFrame(hoverRaf);
        const cx = e.clientX, cy = e.clientY;
        hoverRaf = requestAnimationFrame(() => {
          const s = socAt(K.point(svg, { clientX: cx, clientY: cy }));
          if (!s) { hoverClear(); return; }
          const it = itemAt(s), key = it.kind + it.k;
          const r = stage.getBoundingClientRect();
          // below right of the pointer; above it near the lower edge, so the stage does not cut the name off
          const place = () => {
            const th = tip.offsetHeight || 40, below = cy - r.top + 14;
            const y = below + th > r.height - 4 ? cy - r.top - th - 10 : below;
            tip.style.transform = "translate(" + Math.round(Math.max(4, Math.min(cx - r.left + 12, r.width - 170))) + "px," + Math.round(Math.max(4, y)) + "px)";
          };
          svg.style.cursor = "pointer";
          if (key === hoverKey) { place(); return; }
          hoverKey = key;
          K.clear(hoverG);
          if (!(aSel && aSel.kind === it.kind && aSel.k === it.k)) {
            const d = outlineD(it);
            if (d) K.svg("path", { d, class: "km-hover", "vector-effect": "non-scaling-stroke" }, hoverG);
          }
          const st = statsOf(it.kind, it.k, attr), obj = itemObj(it.kind, it.k);
          const val = facet ? CAT[attr + ":" + facet].name + " " + pct(st.n ? (st.counts[facet] || 0) / st.n : 0)
            : st.top ? CAT[attr + ":" + st.top].name + " " + pct(st.share) : "ohne Angabe";
          tip.innerHTML = "<b>" + LW.esc(obj.name) + "</b><span>" + LW.esc(val) + "</span>";
          place();
          tip.classList.add("show");
        });
      }
      function hoverClear() {
        cancelAnimationFrame(hoverRaf);
        hoverKey = null;
        if (hoverG) K.clear(hoverG);
        if (tip) tip.classList.remove("show");
        if (svg) svg.style.cursor = "";
      }

      function paintAreaLegend() {
        if (!legend) return;
        legend.innerHTML = "";
        filterRow.innerHTML = "";
        const kind = aLevel === "fine" ? "a" : "g";
        const list = kind === "a" ? T.areas : T.groups;
        const tops = list.map((it) => statsOf(kind, it.k, attr).top);
        ATTR[attr].cats.forEach((cat) => {
          const n = tops.filter((t) => t === cat.id).length;
          const on = facet === cat.id;
          const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : "") + (!n && !on ? " off" : ""), "aria-pressed": on ? "true" : "false" }, [
            swatch(attr, cat.id), LW.el("span", { text: cat.name }), LW.el("span", { class: "c", text: String(n) }),
          ]);
          b.addEventListener("click", () => {
            facet = facet === cat.id ? null : cat.id;
            paintAreas(true);
            paintAreaLegend();
            paintReadout();
          });
          legend.append(b);
        });
        // the key: share of the picked value, the ramp of political organisation, or the strength of the majority
        const key = LW.el("div", { class: "lw-km-key" });
        if (facet) {
          const c = tok(CAT[attr + ":" + facet].tok);
          key.append(LW.el("span", { class: "ramp", style: "background:linear-gradient(90deg," + tint(c, 0.08) + "," + tint(c, 0.95) + ")" }),
            LW.el("span", { class: "ends" }, [LW.el("span", { text: "0 %" }), LW.el("span", { text: "100 %" })]),
            LW.el("span", { class: "cap", text: "Anteil der Gesellschaften mit " + CAT[attr + ":" + facet].name + ". Noch einmal tippen zeigt wieder die Mehrheit." }));
        } else if (attr === "politik") {
          key.append(LW.el("span", { class: "ramp", style: "background:linear-gradient(90deg," + [0, 1, 2, 3].map((i) => tok("pol" + i)).join(",") + ")" }),
            LW.el("span", { class: "ends" }, ATTR.politik.cats.map((c) => LW.el("span", { text: c.name }))),
            LW.el("span", { class: "cap", text: "Mittlere Stufe der Gesellschaften jedes Gebiets. Tippe eine Stufe an, um ihren Anteil zu sehen." }));
        } else {
          key.append(LW.el("span", { class: "tiers" }, [[0.82, "klare Mehrheit"], [0.6, "knapp"], [0.4, "keine klare Mehrheit"]].map(([p, t]) =>
            LW.el("span", null, [LW.el("i", { style: "background:" + tint("var(--label-2)", p) }), LW.el("span", { text: t })]))),
            LW.el("span", { class: "cap", text: "Farbe: häufigster Wert jedes Gebiets" + (attr === "abstammung" ? "; bilateral (keine Abstammungsgruppen) bleibt ohne Farbe" : "") +
              ". Zahl: Gebiete mit diesem Wert als Mehrheit. Tippe einen Wert an, um seinen Anteil zu sehen." }));
        }
        filterRow.append(key);
      }

      function paintAreaPanel() {
        panel.innerHTML = "";
        panel.style.display = "";
        if (!aSel) {
          panel.append(LW.el("div", { class: "lw-km-sub", text: "Tippe ein Gebiet an: Die Karte fliegt hin, und der Steckbrief zeigt, wie häufig jeder Wert unter den Gesellschaften des Atlas ist." }),
            LW.el("div", { class: "lw-km-src", text: SOURCE }));
          return;
        }
        const it = itemObj(aSel.kind, aSel.k);
        const box = LW.el("div", { class: "lw-km-prof lw-km-rise" });
        const sub = aSel.kind === "g"
          ? (it.areas.length === 1 ? "Großregion aus einem Areal" : "Großregion aus " + it.areas.length + " Arealen") + " · " + it.soc.length + " Gesellschaften"
          : (T.groups[it.g].name !== it.name ? T.groups[it.g].name + " · " : "") + it.soc.length + " Gesellschaften";
        const head = LW.el("div", { class: "lw-km-head" }, [LW.el("div", { class: "lw-km-name", text: it.name })]);
        if (aSel.kind === "a") head.append(LW.el("span", { class: "lw-km-code", text: "Murdock " + it.code.slice(0, 2) }));
        box.append(head, LW.el("div", { class: "lw-km-sub", text: sub }));
        // shares of every value, one bar per feature; a tap on a bar colours the map by that feature
        const bars = LW.el("div", { class: "lw-km-bars" });
        D.ATTRS.forEach((a) => {
          const st = statsOf(aSel.kind, aSel.k, a.id);
          const present = a.cats.filter((c) => st.counts[c.id]);
          const bar = LW.el("span", { class: "bar" }, present.map((c) => LW.el("i", { style: "flex:" + st.counts[c.id] + ";background:" + CAT[a.id + ":" + c.id].color })));
          if (st.none) bar.append(LW.el("i", { class: "none", style: "flex:" + st.none }));
          const parts = present.slice().sort((x, y) => st.counts[y.id] - st.counts[x.id]).slice(0, 2).map((c) => c.name + " " + pct(st.counts[c.id] / st.n));
          const row = LW.el("button", { type: "button", class: "row" + (a.id === attr ? " cur" : ""), "aria-pressed": a.id === attr ? "true" : "false" }, [
            LW.el("span", { class: "k", text: a.short }), bar, LW.el("span", { class: "t", text: (parts.join(" · ") || "ohne Angabe") + (st.none && st.n ? " · " + st.none + " ohne Angabe" : "") }),
          ]);
          row.addEventListener("click", () => setAttr(a.id));
          bars.append(row);
        });
        box.append(bars);
        if (aSel.kind === "g" && it.areas.length > 1) {
          const row = LW.el("div", { class: "lw-km-alist" }, [LW.el("span", { class: "h", text: "Areale" })]);
          it.areas.forEach((k) => {
            const b = LW.el("button", { type: "button", class: "lw-km-chip" }, [LW.el("span", { text: T.areas[k].name }), LW.el("span", { class: "c", text: String(T.areas[k].soc.length) })]);
            b.addEventListener("click", () => { const s = T.soc[T.areas[k].lab]; origin = F.px(s.lon, s.lat); selectArea({ kind: "a", k }); });
            row.append(b);
          });
          box.append(row);
        }
        // the societies of the Atlas; a tap shows where one lives and its values
        const names = it.soc.slice().sort((x, y) => T.soc[x].name.localeCompare(T.soc[y].name, "de"));
        const shown = aAllSoc ? names : names.slice(0, 12);
        const socRow = LW.el("div", { class: "lw-km-alist" }, [LW.el("span", { class: "h", text: "Gesellschaften" })]);
        shown.forEach((i) => {
          const b = LW.el("button", { type: "button", class: "lw-km-soc" + (aShowSoc === i ? " on" : ""), "aria-pressed": aShowSoc === i ? "true" : "false", text: T.soc[i].name });
          b.addEventListener("click", () => { aShowSoc = aShowSoc === i ? null : i; paintAreas(false); paintAreaPanel(); });
          socRow.append(b);
        });
        if (names.length > shown.length) {
          const more = LW.el("button", { type: "button", class: "lw-km-soc more", text: "+ " + (names.length - shown.length) + " weitere" });
          more.addEventListener("click", () => { aAllSoc = true; paintAreaPanel(); });
          socRow.append(more);
        }
        box.append(socRow);
        if (aShowSoc != null) {
          const s = T.soc[aShowSoc];
          box.append(LW.el("div", { class: "lw-km-socline" }, [LW.el("b", { text: s.name + ": " }), LW.el("span", { text: D.ATTRS.map((a) => (s[a.id] ? CAT[a.id + ":" + s[a.id]].name : a.short + " ohne Angabe")).join(", ") + "." })]));
        }
        if (it.classic.length) {
          box.append(LW.el("div", { class: "lw-km-classic" }, [LW.el("span", { class: "h", text: "Klassische Ethnographien" })].concat(it.classic.map((c) => LW.el("div", null, [
            LW.el("b", { text: shortName(c) }), LW.el("span", { text: ": " + c.werk + (c.lesson && D.LESSONS && D.LESSONS[c.lesson] ? ". Lektion »" + D.LESSONS[c.lesson] + "«" : "") }),
          ])))));
        }
        box.append(LW.el("div", { class: "lw-km-src", text: SOURCE }));
        panel.append(box);
      }

      // ---------------------------------------------------------- taps: the nearest dot within reach
      mapHost.addEventListener("click", (e) => {
        if (suppressClick || locked || !svg) return;
        if (e.target.closest && e.target.closest(".lw-km-ctl")) return;
        if (layer === "areale") { tapAreas(e); return; }
        if (layer !== "kulturen") return;
        const pt = K.point(svg, e);
        let best = null;
        dots.forEach((d) => {
          if (!visible(d.c)) return;
          const dist = Math.hypot(d.x - pt.x, d.y - pt.y);
          if (dist < 15 && (!best || dist < best.dist)) best = { d, dist };
        });
        if (!best) return;
        tap(best.d.c.id);
      });
      function tap(id) {
        judged = false;
        if (task === "pick") sel = sel[0] === id ? [] : [id];
        else if (task === "pair") sel = sel.includes(id) ? sel.filter((x) => x !== id) : sel.concat([id]).slice(-2);
        else if (task === "mark") sel = sel.includes(id) ? sel.filter((x) => x !== id) : sel.concat([id]);
        focus = sel.includes(id) || !task ? id : sel.length ? sel[sel.length - 1] : null;
        if (!task && comparing && compareA === id) { comparing = false; compareA = null; }
        paint();
        ctx.changed();
      }

      // ---------------------------------------------------------- state for the goals
      function scope() {
        const s = { n: sel.length, right: 0, wrong: 0, total: target.size, year: yearAt(pos), area: "", group: -1 };
        D.ATTRS.forEach((a) => a.cats.forEach((c) => { s["n_" + a.id + "_" + c.id] = 0; }));
        D.KONT.forEach((k) => { s["n_kontinent_" + k.id] = 0; });
        sel.forEach((id) => {
          const c = BY_ID[id];
          D.KEYS.forEach((a) => { if (c[a]) s["n_" + a + "_" + c[a]] += 1; });
          s["n_kontinent_" + c.kontinent] += 1;
          if (target.has(id)) s.right += 1; else s.wrong += 1;
        });
        D.MIGRATIONS.forEach((m) => { s["active_" + m.id] = s.year >= m.start && s.year <= m.end ? 1 : 0; s["done_" + m.id] = s.year > m.end ? 1 : 0; });
        if (layer === "areale" && aSel) {
          s.group = aSel.kind === "g" ? aSel.k : T.areas[aSel.k].g;
          s.area = aSel.kind === "a" ? T.areas[aSel.k].code : "";
        }
        return s;
      }
      const holds = (when, s) => { try { return !!LW.expr(when)(s); } catch (err) { return false; } };

      if (layer === "areale" && p.area) {
        const a = T.areas.find((x) => x.code === p.area);
        if (a) aSel = { kind: "a", k: a.k };
      }
      buildMap();
      return {
        check(goal) {
          const g = goal || {};
          // the live goal list asks with {when} only; a real check carries the whole goal
          const real = !g.when || Array.isArray(g.list) || g.message != null;
          const s = scope();
          const ok = g.when ? holds(g.when, s) : true;
          if (real && task === "mark") { judged = !ok; paint(); }
          if (ok) return { correct: true };
          if (!real) return { correct: false };
          if (g.message) return { correct: false, detail: g.message };
          const open = (g.list || []).filter((it) => !holds(it.when, s)).map((it) => it.show || it.when);
          return { correct: false, detail: open.length ? "Noch nicht erfüllt: " + open.join("; ") + "." : null };
        },
        solve(goal) {
          const so = (goal && goal.solve) || {};
          if (so.select) { sel = so.select.filter((id) => BY_ID[id]); focus = sel[sel.length - 1] || null; }
          if (so.year != null && layer === "wege") { pos = posOf(so.year); if (slider) slider.set(pos); }
          judged = task === "mark";
          paint();
        },
        lock() { locked = true; },
        getVar(name) { return scope()[name]; },
      };
    },
  });

  LW.kulturkarte = { yearAt, posOf, posBetween, fmtYear, SLIDER_MAX, VIEWS, atlas };
})();
