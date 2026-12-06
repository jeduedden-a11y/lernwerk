/* Culture map lab: societies of classic ethnography on a world map, coloured by subsistence, descent, residence, political
 * organisation or form of marriage, with filters, a profile and the comparison of two societies; a second layer shows the
 * large expansions of people and languages under a time slider. Data in kulturen-daten.js.
 *
 *   kulturkarte
 *     params: attr    colouring at the start: wirtschaft (default), abstammung, wohnfolge, politik, ehe
 *             view    welt (default), amerika, afrika, eurasien, pazifik
 *             layer   kulturen (default) or wege (expansions under a time slider)
 *             year    start of the time slider (default −70000)
 *             task    none (free: tap shows the profile, »Vergleichen« sets two side by side), pick (choose one), pair (choose
 *                     two), mark (mark any number), time (set the slider)
 *             target  [ids] for mark: the societies to find
 *             select  [ids] chosen at the start
 *     scope:  n (chosen), n_<attr>_<value> for every attribute and value, kontinent included; right, wrong, total (mark);
 *             year; active_<id> and done_<id> for every expansion
 *     solve:  goal.solve = {select: [ids]} or {year}
 *   The map uses Equal Earth; the views of America and the Pacific turn the map (lon0), so that no edge of the world shows
 *   and the Pacific is in one piece. Their boxes count longitudes from that central meridian.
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
  const COLORS = ["#0a84ff", "#ff9f0a", "#30b158", "#af52de", "#ff453a", "#30b0c7"];
  const ATTR = Object.fromEntries(D.ATTRS.map((a) => [a.id, a]));
  const CAT = {};
  D.ATTRS.forEach((a) => a.cats.forEach((c, i) => { CAT[a.id + ":" + c.id] = Object.assign({ color: COLORS[i % COLORS.length] }, c); }));
  const KONT = Object.fromEntries(D.KONT.map((k) => [k.id, k.name]));
  const BY_ID = Object.fromEntries(D.CULTURES.map((c) => [c.id, c]));
  const MIG = Object.fromEntries(D.MIGRATIONS.map((m) => [m.id, m]));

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
    return { id: viewId, v, W, H, sc, ox, oy, lon0: v.lon0, pu, px: (lon, lat) => pu(wrap(lon - v.lon0), lat) };
  }

  function drawBase(svg, F) {
    const clipId = "kmclip" + Math.random().toString(36).slice(2, 8);
    const defs = K.svg("defs", null, svg);
    K.svg("rect", { x: 0, y: 0, width: F.W, height: F.H, rx: 14 }, K.svg("clipPath", { id: clipId }, defs));
    const g = K.svg("g", { "clip-path": "url(#" + clipId + ")" }, svg);
    K.svg("rect", { x: 0, y: 0, width: F.W, height: F.H, class: "geo-sea-frame" }, g);
    let outline = "";
    for (let lat = -90; lat <= 90; lat += 3) { const [x, y] = F.pu(-180, lat); outline += (outline ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }
    for (let lat = 90; lat >= -90; lat -= 3) { const [x, y] = F.pu(180, lat); outline += "L" + x.toFixed(1) + "," + y.toFixed(1); }
    K.svg("path", { d: outline + "Z", class: "geo-sea" }, g);
    [[0, "geo-grat strong"], [23.44, "geo-grat"], [-23.44, "geo-grat"]].forEach(([lat, cls]) => {
      let d = "";
      for (let u = -180; u <= 180; u += 6) { const [x, y] = F.pu(u, lat); d += (d ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); }
      K.svg("path", { d, class: cls }, g);
    });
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

  LW.widget("kulturkarte", {
    mount(host, p, ctx) {
      const task = p.task || null;
      const layer = task === "time" ? "wege" : p.layer === "wege" ? "wege" : "kulturen";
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

      const root = LW.el("div", { class: "lw-km" });
      host.append(root);
      const viewSeg = LW.el("div", { class: "lw-km-seg" });
      root.append(viewSeg);
      K.segmented(viewSeg, VIEW_IDS.map((id) => ({ id, label: VIEWS[id].name })), viewId, (id) => { viewId = id; buildMap(); ctx.changed(); });
      const mapHost = LW.el("div", { class: "lw-km-map" });
      root.append(mapHost);

      let attrSeg = null, legend = null, filterRow = null, slider = null, migRow = null;
      if (layer === "kulturen") {
        attrSeg = LW.el("div", { class: "lw-km-seg" });
        root.append(attrSeg);
        K.segmented(attrSeg, D.ATTRS.map((a) => ({ id: a.id, label: a.short })), attr, (id) => { attr = id; paint(); ctx.changed(); });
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

      // ---------------------------------------------------------- map
      let F = null, svg = null, wayG = null, dotG = null, dots = [];
      function buildMap() {
        mapHost.innerHTML = "";
        F = makeFrame(viewId, W, HMAX);
        svg = K.root(mapHost, W, F.H, "Weltkarte der Kulturen, Ausschnitt " + VIEWS[viewId].name);
        svg.classList.add("geo", "lw-km-svg");
        svg.style.maxWidth = "640px";
        svg.style.margin = "0 auto";
        const g = drawBase(svg, F);
        wayG = K.svg("g", null, g);
        dotG = K.svg("g", null, g);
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
        K.clear(wayG);
        if (layer !== "wege") return;
        const year = yearAt(pos);
        D.MIGRATIONS.forEach((m) => {
          const state = year < m.start ? 0 : year <= m.end ? 1 : 2;
          if (!state) return;
          const g = K.svg("g", { class: "km-way" + (state === 2 ? " done" : "") + (migFocus === m.id ? " focus" : "") + (migFocus && migFocus !== m.id ? " faded" : "") }, wayG);
          m.paths.forEach((path) => {
            const pts = pathAt(m, path, year);
            if (!pts || pts.length < 2) return;
            const rs = runs(pts, F);
            rs.forEach((r) => { const e = K.svg("path", { d: smooth(r), class: "km-path" }, g); e.style.stroke = m.color; });
            const last = rs[rs.length - 1];
            if (!last) return;
            const tip = last[last.length - 1];
            let k = last.length - 2;
            while (k > 0 && Math.hypot(tip[0] - last[k][0], tip[1] - last[k][1]) < 3) k--;
            const from = last[k], len = Math.hypot(tip[0] - from[0], tip[1] - from[1]);
            if (len < 0.5) return;
            const ux = (tip[0] - from[0]) / len, uy = (tip[1] - from[1]) / len, s = state === 1 ? 6 : 4.5;
            const head = K.svg("path", { d: "M" + f1(tip) + "L" + f1([tip[0] - ux * s - uy * s * 0.6, tip[1] - uy * s + ux * s * 0.6]) + "L" + f1([tip[0] - ux * s + uy * s * 0.6, tip[1] - uy * s - ux * s * 0.6]) + "Z", class: "km-head" }, g);
            head.style.fill = m.color;
          });
        });
      }

      // ---------------------------------------------------------- legend, filters, expansions
      function paintLegend() {
        if (!legend) return;
        legend.innerHTML = "";
        const a = ATTR[attr];
        const shown = D.CULTURES.filter((c) => Object.keys(filters).every((k) => k === attr || !filters[k].size || filters[k].has(c[k])));
        a.cats.forEach((cat) => {
          const n = shown.filter((c) => c[attr] === cat.id).length;
          const on = filters[attr] && filters[attr].has(cat.id);
          const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : "") + (!n ? " off" : ""), "aria-pressed": on ? "true" : "false" }, [
            LW.el("i", { style: "background:" + CAT[attr + ":" + cat.id].color }), LW.el("span", { text: cat.name }), LW.el("span", { class: "c", text: String(n) }),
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
        if (!filterRow) return;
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
        const n = D.CULTURES.filter(visible).length;
        if (task === "pick") readout.set(LW.esc(sel.length ? "Gewählt: " + BY_ID[sel[0]].name + "." : "Tippe die gesuchte Gesellschaft an."));
        else if (task === "pair") readout.set(LW.esc(sel.length === 2 ? "Gewählt: " + sel.map((id) => shortName(BY_ID[id])).join(" und ") + "." : sel.length ? "Gewählt: " + shortName(BY_ID[sel[0]]) + ". Tippe eine zweite an." : "Tippe zwei Gesellschaften an."));
        else if (task === "mark") readout.set(LW.esc(sel.length ? sel.length + (sel.length === 1 ? " Gesellschaft" : " Gesellschaften") + " markiert. Erneutes Antippen hebt die Markierung auf." : "Tippe Gesellschaften an, um sie zu markieren."));
        else readout.set(LW.esc(n + " von " + D.CULTURES.length + " Gesellschaften sichtbar. " + (comparing ? "Tippe die zweite Gesellschaft für den Vergleich an." : "Tippe eine an, um ihren Steckbrief zu sehen.")));
      }

      function paint() {
        if (!svg) return;
        drawWays();
        drawDots();
        paintLegend();
        paintFilters();
        paintMigRow();
        paintPanel();
        paintReadout();
      }

      // ---------------------------------------------------------- taps: the nearest dot within reach
      mapHost.addEventListener("click", (e) => {
        if (locked || layer !== "kulturen" || !svg) return;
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
        const s = { n: sel.length, right: 0, wrong: 0, total: target.size, year: yearAt(pos) };
        D.ATTRS.forEach((a) => a.cats.forEach((c) => { s["n_" + a.id + "_" + c.id] = 0; }));
        D.KONT.forEach((k) => { s["n_kontinent_" + k.id] = 0; });
        sel.forEach((id) => {
          const c = BY_ID[id];
          D.KEYS.forEach((a) => { if (c[a]) s["n_" + a + "_" + c[a]] += 1; });
          s["n_kontinent_" + c.kontinent] += 1;
          if (target.has(id)) s.right += 1; else s.wrong += 1;
        });
        D.MIGRATIONS.forEach((m) => { s["active_" + m.id] = s.year >= m.start && s.year <= m.end ? 1 : 0; s["done_" + m.id] = s.year > m.end ? 1 : 0; });
        return s;
      }
      const holds = (when, s) => { try { return !!LW.expr(when)(s); } catch (err) { return false; } };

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

  LW.kulturkarte = { yearAt, posOf, posBetween, fmtYear, SLIDER_MAX, VIEWS };
})();
