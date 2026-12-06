/* Ideology map lab: currents of political thought on two axes chosen out of six (economy, rule, equality, change,
 * community, image of man), coloured by family, with a profile that shows all six axes and the reasons, lines of
 * descent and of dispute, and the comparison of two currents. Data in ideologien-daten.js.
 *
 *   ideologiekarte
 *     params: x, y      axes (dimension ids), default wirtschaft and herrschaft
 *             lines     true: draw the lines of descent and dispute from the start
 *             task      none (free: tap shows the profile, »Vergleichen« sets two side by side), pick (choose one),
 *                       place (put the dot of target in its place; the axes are fixed), axes (choose the axes for the pair
 *                       in target), mark (mark any number)
 *             target    id (pick, place), [a, b] (axes), [ids] (mark)
 *             start     [x, y] where the dot to place starts (place)
 *             select    [ids] chosen at the start
 *             thesen    true (free mode only): theses above the map; the answers give one's own place »Du« on all six
 *                       axes and the currents nearest to it
 *             raum      true (free mode only): a switch between this map and the space of ideas (labor-ideenraum.js,
 *                       15 axes); the map asks the theses with a map axis (dim), the space all theses with an axis of
 *                       the space (ax); an answer counts in both, and in the space it sets one's own star
 *     scope:  n (chosen), is_<id> (1 if chosen); right, wrong, total (mark); moved, off_x, off_y (place: distance to the
 *             true place on each axis); d (distance of the pair on the current axes), same (1 if both axes are equal)
 *     solve:  goal.solve = {select: [ids]}, {place: [x, y]} or {axes: [x, y]}
 *   Shares the chip, panel and comparison styles of the culture map (lw-km-*). */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;
  const D = LW.ideologien;
  const DIM = Object.fromEntries(D.DIMS.map((d) => [d.id, d]));
  const FAM = Object.fromEntries(D.FAMS.map((f) => [f.id, f]));
  const BY_ID = Object.fromEntries(D.CURRENTS.map((c) => [c.id, c]));

  // ------------------------------------------------------------ plot area: values from −2 to 2 with a margin
  const W = 360, H = 326;
  const X0 = 24, X1 = 352, Y0 = 6, Y1 = 300, LIM = 2.45;
  const sx = (v) => X0 + ((v + LIM) / (2 * LIM)) * (X1 - X0);
  const sy = (v) => Y1 - ((v + LIM) / (2 * LIM)) * (Y1 - Y0);
  const vx = (px) => ((px - X0) / (X1 - X0)) * 2 * LIM - LIM;
  const vy = (py) => ((Y1 - py) / (Y1 - Y0)) * 2 * LIM - LIM;
  const snap = (v) => K.clamp(Math.round(v * 2) / 2, -2, 2);
  const fmtV = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + K.fmt(Math.abs(v), 1);
  const f1 = (n) => n.toFixed(1);

  // label spots around a dot [dx, dy, anchor, extra cost]: next to it first, farther out (with a leader line) where it is crowded
  const SPOTS = [
    [8, 0, "start", 0], [-8, 0, "end", 0], [0, -12, "middle", 0], [0, 12, "middle", 0],
    [5, -10, "start", 1], [5, 10, "start", 1], [-5, -10, "end", 1], [-5, 10, "end", 1],
    [0, -23, "middle", 8], [0, 23, "middle", 8], [7, -20, "start", 9], [7, 20, "start", 9], [-7, -20, "end", 9], [-7, 20, "end", 9],
    [0, -34, "middle", 16], [0, 34, "middle", 16], [9, -31, "start", 17], [9, 31, "start", 17], [-9, -31, "end", 17], [-9, 31, "end", 17],
  ];
  const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  /** places all labels together. Each label goes to the spot that covers the least of the other labels and dots, then
   *  three more passes let every label move once the others stand; this runs for a few orders of the labels and the
   *  layout with the least overlap wins. reqs: {parent, x, y, text, cls}; the widths are measured. */
  function placeLabels(reqs, dots) {
    const LH = 11;
    const items = reqs.map((r) => {
      const t = K.text(r.parent, r.x, r.y, r.text, r.cls, "start");
      let w = 0;
      try { w = t.getComputedTextLength(); } catch (err) { w = 0; }
      return { r, t, w: (w || r.text.length * 9.5 * 0.56) + 2, box: null, own: 0 };
    });
    items.forEach((it) => {
      const weight = / strong/.test(it.r.cls) ? 2 : 1; // chosen ones stay close to their dot where possible
      it.cands = SPOTS.map((s) => {
        const tx = it.r.x + s[0], ty = it.r.y + s[1];
        const x0 = s[2] === "start" ? tx : s[2] === "end" ? tx - it.w : tx - it.w / 2;
        const b = { tx, ty, anchor: s[2], far: s[3] >= 8, x0, y0: ty - LH / 2, x1: x0 + it.w, y1: ty + LH / 2 };
        let c = s[3] * weight;
        dots.forEach((d) => { if (d.x !== it.r.x || d.y !== it.r.y) c += overlap(b, { x0: d.x - 6.5, y0: d.y - 6.5, x1: d.x + 6.5, y1: d.y + 6.5 }) * 4; });
        if (b.x0 < X0 - 2 || b.x1 > W - 2 || b.y0 < 1 || b.y1 > Y1 + 4) c += 5000;
        return { b, c };
      });
    });
    function place(it) {
      let best = null;
      it.cands.forEach((k) => {
        let c = k.c;
        items.forEach((o) => { if (o !== it && o.box) c += overlap(k.b, o.box) * 3; });
        if (!best || c < best.c) best = { c, k };
      });
      it.box = best.k.b;
      it.own = best.k.c;
    }
    function total() {
      let c = 0;
      items.forEach((it, i) => {
        c += it.own;
        for (let j = i + 1; j < items.length; j++) c += overlap(it.box, items[j].box) * 3;
      });
      return c;
    }
    const orders = [
      items.slice(),
      items.slice().sort((a, b) => b.w - a.w),
      items.slice().sort((a, b) => a.r.y - b.r.y || a.r.x - b.r.x),
      items.slice().sort((a, b) => a.r.x - b.r.x || a.r.y - b.r.y),
    ];
    let bestRun = null;
    orders.forEach((order) => {
      items.forEach((it) => { it.box = null; });
      order.forEach(place);
      for (let pass = 0; pass < 3; pass++) order.forEach((it) => { it.box = null; place(it); });
      const c = total();
      if (!bestRun || c < bestRun.c) bestRun = { c, boxes: items.map((it) => it.box) };
    });
    items.forEach((it, i) => { it.box = bestRun.boxes[i]; });
    items.forEach((it) => {
      const b = it.box;
      it.t.setAttribute("x", f1(b.tx));
      it.t.setAttribute("y", f1(b.ty));
      it.t.setAttribute("text-anchor", b.anchor);
      if (!b.far) return;
      // leader line from the edge of the dot to the nearest point of the label
      const nx = K.clamp(it.r.x, b.x0, b.x1), ny = K.clamp(it.r.y, b.y0, b.y1);
      const len = Math.hypot(nx - it.r.x, ny - it.r.y);
      if (len < 9) return;
      const ux = (nx - it.r.x) / len, uy = (ny - it.r.y) / len;
      const line = K.svg("line", { x1: f1(it.r.x + ux * 6.5), y1: f1(it.r.y + uy * 6.5), x2: f1(nx - ux * 1.5), y2: f1(ny - uy * 1.5), class: "ik-lead" }, it.r.parent);
      it.r.parent.insertBefore(line, it.t);
    });
  }

  LW.widget("ideologiekarte", {
    mount(host, p, ctx) {
      const task = p.task || null;
      let xd = DIM[p.x] ? p.x : "wirtschaft", yd = DIM[p.y] ? p.y : "herrschaft";
      let lines = !!p.lines;
      const target = new Set(task === "mark" ? p.target || [] : []);
      const pair = task === "axes" ? (p.target || []).filter((id) => BY_ID[id]).slice(0, 2) : [];
      const placeId = task === "place" && BY_ID[p.target] ? p.target : null;
      const start = Array.isArray(p.start) ? p.start : [0, 0];
      const place = placeId ? { x: snap(+start[0] || 0), y: snap(+start[1] || 0), moved: false } : null;
      let sel = (p.select || []).filter((id) => BY_ID[id]);
      let focus = sel.length ? sel[sel.length - 1] : null; // the profile shown
      let compareA = null, comparing = false; // free mode: »Vergleichen«
      const shown = new Set(); // families picked in the legend; empty: all
      let judged = false; // a real check was made
      let judgedOk = false;
      let solved = false;
      let locked = false;
      const thesen = !task && p.thesen ? D.THESEN : null;
      const answers = thesen ? thesen.map(() => null) : null; // +2 (stimme zu) to −2 (lehne ab), null: open or skipped
      let ti = 0; // the thesis shown, counted in the list of the current mode
      let meCompare = false; // free mode with theses: a current side by side with one's own place
      // the space of ideas next to the map: switched on with raum, built at the first switch
      const RAUM = LW.ideenraum && LW.ideenraumView ? LW.ideenraum : null;
      const RAX = RAUM ? Object.fromEntries(RAUM.AXES.map((a) => [a.id, a])) : {};
      const raumOk = !task && !!p.raum && !!RAUM;
      let mode = "karte";
      let raumView = null;
      /** the theses of the current mode as indexes into thesen */
      const list = () => (thesen ? thesen.map((_, i) => i).filter((i) => (mode === "raum" ? RAX[thesen[i].ax] : DIM[thesen[i].dim])) : []);

      const root = LW.el("div", { class: "lw-ik" });
      host.append(root);
      let modeSeg = null;
      if (raumOk) {
        const row = LW.el("div", { class: "lw-ir-mode" });
        root.append(row);
        modeSeg = K.segmented(row, [
          { id: "karte", label: "Karte · " + D.DIMS.length + " Achsen" },
          { id: "raum", label: "Ideenraum · " + RAUM.AXES.length + " Achsen" },
        ], mode, (m) => {
          if (locked || m === mode) { modeSeg.set(mode); return; }
          mode = m;
          // the list changes: go on with the first thesis of the new list that is still open
          if (thesen) { const L = list(), k = L.findIndex((i) => answers[i] == null); ti = k < 0 ? L.length : k; }
          paint();
        });
      }
      const thesisBox = thesen ? LW.el("div", { class: "lw-ik-thesis" }) : null;
      if (thesisBox) root.append(thesisBox);

      // ---------------------------------------------------------- axis pickers
      const axRow = LW.el("div", { class: "lw-ik-axes" });
      root.append(axRow);
      function axisSelect(label, value, onChange) {
        const s = LW.el("select", { class: "lw-select", "aria-label": label + " Achse" }, D.DIMS.map((d) => LW.el("option", { value: d.id, text: d.name })));
        s.value = value;
        s.disabled = task === "place";
        s.addEventListener("change", () => {
          if (locked || task === "place") { s.value = label === "waagrecht" ? xd : yd; return; }
          onChange(s.value);
          paint();
          ctx.changed();
        });
        axRow.append(LW.el("label", { class: "lw-ik-ax" }, [LW.el("span", { text: label }), s]));
        return s;
      }
      const selX = axisSelect("waagrecht", xd, (v) => { xd = v; });
      const selY = axisSelect("senkrecht", yd, (v) => { yd = v; });

      // ---------------------------------------------------------- map
      const mapHost = LW.el("div", { class: "lw-ik-map" + (place ? " placing" : "") });
      root.append(mapHost);
      const svg = K.root(mapHost, W, H, "Ideologie-Karte");
      svg.classList.add("ik");
      const gGrid = K.svg("g", null, svg), gLines = K.svg("g", null, svg), gDots = K.svg("g", null, svg), gTop = K.svg("g", null, svg);

      const legend = LW.el("div", { class: "lw-km-legend" });
      const tools = LW.el("div", { class: "lw-ik-tools" });
      const lineBtn = LW.el("button", { type: "button", class: "lw-km-chip" }, [LW.el("span", { text: "Linien: Herkunft und Streit" })]);
      lineBtn.addEventListener("click", () => { lines = !lines; paint(); });
      tools.append(lineBtn);
      const panel = LW.el("div", { class: "lw-km-panel" });
      root.append(legend, tools, panel);
      const readout = K.readout(root);
      const raumHost = raumOk ? LW.el("div", { class: "lw-ir-host" }) : null;
      if (raumHost) root.append(raumHost);
      const karteParts = [axRow, mapHost, legend, tools, panel, readout.el];

      // ---------------------------------------------------------- positions: equal places become a small ring
      let dots = [];
      function layout() {
        const groups = new Map();
        D.CURRENTS.forEach((c) => {
          if (c.id === placeId) return; // its place is the question
          const k = c.pos[xd] + "|" + c.pos[yd];
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k).push(c);
        });
        const out = [];
        groups.forEach((g) => {
          const cx = sx(g[0].pos[xd]), cy = sy(g[0].pos[yd]);
          if (g.length === 1) { out.push({ c: g[0], x: cx, y: cy, cx, cy, r: 0 }); return; }
          const r = 6.5 + 1.6 * g.length;
          g.forEach((c, i) => {
            const a = -Math.PI / 2 + (2 * Math.PI * i) / g.length;
            out.push({ c, x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), cx, cy, r });
          });
        });
        return out;
      }
      const visible = (c) => !shown.size || shown.has(c.fam);
      const at = (id) => dots.find((d) => d.c.id === id);

      function drawGrid() {
        K.clear(gGrid);
        K.svg("rect", { x: X0, y: Y0, width: X1 - X0, height: Y1 - Y0, rx: 10, class: "ik-bg" }, gGrid);
        for (let v = -2; v <= 2; v++) {
          K.svg("line", { x1: sx(v), y1: Y0, x2: sx(v), y2: Y1, class: v ? "ik-grid" : "ik-axis" }, gGrid);
          K.svg("line", { x1: X0, y1: sy(v), x2: X1, y2: sy(v), class: v ? "ik-grid" : "ik-axis" }, gGrid);
        }
        const dx = DIM[xd], dy = DIM[yd];
        K.text(gGrid, X0 + 2, H - 12, "← " + dx.poles[0], "ik-pole", "start");
        K.text(gGrid, X1 - 2, H - 12, dx.poles[1] + " →", "ik-pole", "end");
        K.text(gGrid, (X0 + X1) / 2, H - 12, dx.name, "ik-axname", "middle");
        const rot = (t, x, y) => { t.setAttribute("transform", "rotate(-90 " + x + " " + y + ")"); return t; };
        rot(K.text(gGrid, 11, Y1 - 2, "← " + dy.poles[0], "ik-pole", "start"), 11, Y1 - 2);
        rot(K.text(gGrid, 11, Y0 + 2, dy.poles[1] + " →", "ik-pole", "end"), 11, Y0 + 2);
        rot(K.text(gGrid, 11, (Y0 + Y1) / 2, dy.name, "ik-axname", "middle"), 11, (Y0 + Y1) / 2);
      }

      function arrowHead(parent, from, to, back, cls) {
        const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
        if (len < back + 4) return;
        const ux = (to[0] - from[0]) / len, uy = (to[1] - from[1]) / len;
        const tip = [to[0] - ux * back, to[1] - uy * back], s = 5;
        K.svg("path", { d: "M" + f1(tip[0]) + "," + f1(tip[1]) + "L" + f1(tip[0] - ux * s - uy * s * 0.55) + "," + f1(tip[1] - uy * s + ux * s * 0.55) + "L" + f1(tip[0] - ux * s + uy * s * 0.55) + "," + f1(tip[1] - uy * s - ux * s * 0.55) + "Z", class: cls }, parent);
      }

      function drawLines() {
        K.clear(gLines);
        lineBtn.classList.toggle("on", lines);
        lineBtn.setAttribute("aria-pressed", lines ? "true" : "false");
        if (lines) {
          D.LINKS.forEach((l) => {
            const a = at(l.a), b = at(l.b);
            if (!a || !b) return;
            const hot = focus && (l.a === focus || l.b === focus);
            const g = K.svg("g", { class: "ik-line" + (focus && !hot ? " faded" : "") + (hot ? " hot" : "") }, gLines);
            K.svg("line", { x1: f1(a.x), y1: f1(a.y), x2: f1(b.x), y2: f1(b.y), class: l.kind === "streit" ? "ik-feud" : "ik-link" }, g);
            if (l.kind === "herkunft") arrowHead(g, [a.x, a.y], [b.x, b.y], 8, "ik-head");
          });
        }
        if (pair.length === 2) {
          const a = at(pair[0]), b = at(pair[1]);
          if (a && b) {
            K.svg("line", { x1: f1(a.cx), y1: f1(a.cy), x2: f1(b.cx), y2: f1(b.cy), class: "ik-pair" }, gLines);
            const d = dist();
            K.text(gLines, (a.cx + b.cx) / 2, (a.cy + b.cy) / 2 - 7, "Abstand " + K.fmt(d, 1), "ik-dist", "middle");
          }
        }
      }

      function drawDots() {
        K.clear(gDots);
        K.clear(gTop);
        const labelled = [];
        const seenRing = new Set();
        dots.forEach((d) => {
          if (d.r && !seenRing.has(d.cx + "|" + d.cy)) {
            seenRing.add(d.cx + "|" + d.cy);
            K.svg("circle", { cx: f1(d.cx), cy: f1(d.cy), r: f1(d.r + 8.5), class: "ik-cluster" }, gDots);
          }
        });
        dots.forEach((d) => {
          const c = d.c, on = visible(c), chosen = sel.includes(c.id), inPair = pair.includes(c.id);
          const dot = K.svg("circle", { cx: f1(d.x), cy: f1(d.y), r: inPair ? 7 : 5.6, class: "ik-dot" + (on ? "" : " dim") }, gDots);
          dot.style.fill = FAM[c.fam].color;
          if (chosen) {
            const ring = K.svg("circle", { cx: f1(d.x), cy: f1(d.y), r: 8.8, class: "ik-ring" }, gDots);
            if (task === "mark" && judged) ring.classList.add(target.has(c.id) ? "ok" : "no");
          }
          if (focus === c.id || compareA === c.id) K.svg("circle", { cx: f1(d.x), cy: f1(d.y), r: 11.5, class: "ik-focus" }, gDots);
          if (on || chosen || inPair || focus === c.id) labelled.push(d);
        });
        const strong = (d) => sel.includes(d.c.id) || pair.includes(d.c.id) || focus === d.c.id;
        labelled.sort((a, b) => (strong(b) ? 1 : 0) - (strong(a) ? 1 : 0));
        const obst = dots.map((d) => ({ x: d.x, y: d.y }));
        const reqs = [];
        if (place) {
          const c = BY_ID[placeId], px = sx(place.x), py = sy(place.y);
          obst.push({ x: px, y: py });
          if ((judged && judgedOk) || solved) {
            K.svg("circle", { cx: f1(sx(c.pos[xd])), cy: f1(sy(c.pos[yd])), r: 11, class: "ik-truth" }, gTop);
          }
          K.svg("circle", { cx: f1(px), cy: f1(py), r: 14, class: "ik-place-halo" }, gTop);
          const dot = K.svg("circle", { cx: f1(px), cy: f1(py), r: 7.5, class: "ik-place" }, gTop);
          dot.style.fill = FAM[c.fam].color;
          reqs.push({ parent: gTop, x: px, y: py, text: c.short + (place.moved ? "" : " ?"), cls: "ik-label strong acc" });
        }
        const me = mePoint();
        if (me) {
          obst.push(me);
          K.svg("path", { d: "M" + f1(me.x) + "," + f1(me.y - 8.5) + "L" + f1(me.x + 8.5) + "," + f1(me.y) + "L" + f1(me.x) + "," + f1(me.y + 8.5) + "L" + f1(me.x - 8.5) + "," + f1(me.y) + "Z", class: "ik-me" }, gTop);
          reqs.push({ parent: gTop, x: me.x, y: me.y, text: "Du", cls: "ik-label strong acc" });
        }
        labelled.forEach((d) => reqs.push({ parent: gDots, x: d.x, y: d.y, text: d.c.short, cls: "ik-label" + (strong(d) ? " strong" : "") }));
        placeLabels(reqs, obst);
      }

      // ---------------------------------------------------------- one's own place from the theses
      /** the mean of answer times direction on every axis; null where no thesis of the axis is answered */
      function youPos() {
        if (!thesen) return null;
        const sum = {}, n = {};
        thesen.forEach((t, i) => {
          if (answers[i] == null || !DIM[t.dim]) return;
          sum[t.dim] = (sum[t.dim] || 0) + answers[i] * t.dir;
          n[t.dim] = (n[t.dim] || 0) + 1;
        });
        return Object.fromEntries(D.DIMS.map((d) => [d.id, n[d.id] ? K.clamp(sum[d.id] / n[d.id], -2, 2) : null]));
      }
      /** one's own place in the space: on every axis 5 plus 2.5 times the mean of answer times direction (adir where the
       *  space counts the other way round than the map), from 0 to 10; null where no thesis of the axis is answered */
      function youRaum() {
        const sum = {}, n = {};
        thesen.forEach((t, i) => {
          if (answers[i] == null || !RAX[t.ax]) return;
          sum[t.ax] = (sum[t.ax] || 0) + answers[i] * (t.adir != null ? t.adir : t.dir);
          n[t.ax] = (n[t.ax] || 0) + 1;
        });
        return RAUM.AXES.map((a) => (n[a.id] ? K.clamp(5 + (2.5 * sum[a.id]) / n[a.id], 0, 10) : null));
      }
      function mePoint() {
        const me = youPos();
        return me && me[xd] != null && me[yd] != null ? { x: sx(me[xd]), y: sy(me[yd]) } : null;
      }
      const SCALE = [[2, "stimme zu"], [1, "eher ja"], [0, "neutral"], [-1, "eher nein"], [-2, "lehne ab"]];
      function paintThesis() {
        if (!thesisBox) return;
        thesisBox.innerHTML = "";
        const btn = (text, fn) => { const b = LW.el("button", { type: "button", class: "w-btn", text }); b.addEventListener("click", () => { if (!locked) fn(); }); return b; };
        const L = list(), raum = mode === "raum";
        if (ti >= L.length) {
          const done = L.filter((i) => answers[i] != null).length;
          thesisBox.append(
            LW.el("div", { class: "lw-ik-th-head", text: "Alle " + L.length + " Thesen durchgegangen, " + done + " beantwortet" }),
            LW.el("div", { class: "lw-ik-th-text plain", text: raum
              ? "Dein Stern steht im Raum, sobald du zu mindestens drei Achsen geantwortet hast. Tippe ihn an: Dann siehst du deine Lage auf allen Achsen und die Strömungen, die dir am nächsten liegen."
              : "Dein Punkt »Du« steht auf der Karte, darunter die Strömungen, die dir über alle Achsen am nächsten liegen. Wechsle die Achsen und öffne die Steckbriefe." }),
            LW.el("div", { class: "w-btns" }, [btn("Zurück", () => { ti = L.length - 1; paint(); }), btn("Neu beginnen", () => { answers.fill(null); ti = 0; focus = null; meCompare = false; paint(); })]),
          );
          return;
        }
        const k = L[ti], t = thesen[k];
        thesisBox.append(
          LW.el("div", { class: "lw-ik-th-head", text: "These " + (ti + 1) + " von " + L.length + " · " + (raum ? RAX[t.ax].name : DIM[t.dim].name) }),
          LW.el("div", { class: "lw-ik-th-text", text: "»" + t.text + "«" }),
        );
        const scale = LW.el("div", { class: "lw-ik-th-scale" });
        SCALE.forEach(([v, label]) => {
          const on = answers[k] === v;
          const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", text: label });
          b.addEventListener("click", () => { if (locked) return; answers[k] = v; ti += 1; paint(); });
          scale.append(b);
        });
        thesisBox.append(scale);
        const nav = [];
        if (ti > 0) nav.push(btn("Zurück", () => { ti -= 1; paint(); }));
        nav.push(btn(answers[k] == null ? "Überspringen" : "Weiter", () => { ti += 1; paint(); }));
        thesisBox.append(LW.el("div", { class: "w-btns" }, nav));
      }
      function standort() {
        const me = youPos();
        const box = LW.el("div", { class: "lw-ik-prof" });
        box.append(LW.el("div", { class: "lw-km-name", text: "Dein Standort" }));
        const k = D.DIMS.filter((d) => me[d.id] != null).length;
        if (!k) {
          box.append(LW.el("div", { class: "lw-km-sub", text: "Beantworte die Thesen über der Karte, dann erscheint hier deine Lage auf den sechs Achsen." }));
          return box;
        }
        const dims = LW.el("div", { class: "lw-ik-dims" });
        D.DIMS.forEach((d) => {
          const v = me[d.id];
          dims.append(LW.el("div", { class: "lw-ik-dim" + (d.id === xd || d.id === yd ? " cur" : "") }, [
            LW.el("span", { class: "n", text: d.name }),
            LW.el("span", { class: "t" }, [
              LW.el("span", { class: "lw-ik-track" }, v == null ? [] : [LW.el("i", { class: "me", style: "left:" + ((v + 2) / 4) * 100 + "%" })]),
              LW.el("span", { class: "lw-ik-poles" }, [LW.el("span", { text: d.poles[0] }), LW.el("span", { text: d.poles[1] })]),
            ]),
            LW.el("span", { class: "v", text: v == null ? "–" : fmtV(Math.round(v * 10) / 10) }),
          ]));
        });
        box.append(dims);
        // the nearest currents: mean squared distance over the axes answered so far
        const near = D.CURRENTS.map((c) => {
          let s = 0;
          D.DIMS.forEach((d) => { if (me[d.id] != null) s += (me[d.id] - c.pos[d.id]) ** 2; });
          return { c, d: Math.sqrt(s / k) };
        }).sort((a, b) => a.d - b.d).slice(0, 3);
        box.append(LW.el("div", { class: "lw-ik-near-h", text: "Am nächsten" + (k < D.DIMS.length ? ", nach " + k + " von " + D.DIMS.length + " Achsen" : "") }));
        const list = LW.el("div", { class: "lw-ik-near" });
        near.forEach(({ c }) => {
          const b = LW.el("button", { type: "button", class: "lw-ik-near-it" }, [
            LW.el("i", { style: "background:" + FAM[c.fam].color }),
            LW.el("span", { class: "nm", text: c.name }),
            LW.el("span", { class: "who", text: c.who.join(", ") }),
          ]);
          b.addEventListener("click", () => { focus = c.id; comparing = false; compareA = null; meCompare = false; paint(); });
          list.append(b);
        });
        box.append(list, LW.el("div", { class: "lw-km-src", text: "Die Thesen sind grob, und ein Ort auf sechs Achsen ist kein Etikett: Lies die Steckbriefe, oft trennt die Begründung mehr als der Abstand auf der Karte." }));
        return box;
      }

      // ---------------------------------------------------------- legend, panel, readout
      function paintLegend() {
        legend.innerHTML = "";
        D.FAMS.forEach((f) => {
          const n = D.CURRENTS.filter((c) => c.fam === f.id && c.id !== placeId).length;
          if (!n) return;
          const on = shown.has(f.id);
          const b = LW.el("button", { type: "button", class: "lw-km-chip" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false" }, [
            LW.el("i", { style: "background:" + f.color }), LW.el("span", { text: f.name }), LW.el("span", { class: "c", text: String(n) }),
          ]);
          b.addEventListener("click", () => {
            if (locked) return;
            if (shown.has(f.id)) shown.delete(f.id); else shown.add(f.id);
            paint();
          });
          legend.append(b);
        });
      }

      const track = (c, dim) => LW.el("span", { class: "lw-ik-track" }, [LW.el("i", { style: "left:" + ((c.pos[dim] + 2) / 4) * 100 + "%;background:" + FAM[c.fam].color })]);
      /** brief: only name, family and the six axes, so that a task cannot be solved by reading the profile */
      function profile(c, brief) {
        const box = LW.el("div", { class: "lw-ik-prof" });
        box.append(LW.el("div", { class: "lw-km-name", text: c.name }), LW.el("div", { class: "lw-km-sub", text: FAM[c.fam].name + (brief ? "" : " · " + c.era + " · " + c.who.join(", ")) }));
        if (!brief) box.append(LW.el("div", { class: "lw-md lw-ik-kern", html: ctx.md(c.kern) }));
        const dims = LW.el("div", { class: "lw-ik-dims" });
        D.DIMS.forEach((d) => {
          dims.append(LW.el("div", { class: "lw-ik-dim" + (d.id === xd || d.id === yd ? " cur" : "") }, [
            LW.el("span", { class: "n", text: d.name }),
            LW.el("span", { class: "t" }, [track(c, d.id), LW.el("span", { class: "lw-ik-poles" }, [LW.el("span", { text: d.poles[0] }), LW.el("span", { text: d.poles[1] })])]),
            LW.el("span", { class: "v", text: fmtV(c.pos[d.id]) }),
          ]));
        });
        box.append(dims);
        if (brief) {
          box.append(LW.el("div", { class: "lw-km-src", text: "Vordenker, Kernthesen und Begründungen erscheinen nach der Aufgabe." }));
          return box;
        }
        const cur = [xd].concat(yd !== xd ? [yd] : []);
        box.append(LW.el("div", { class: "lw-ik-why" }, cur.map((id) => LW.el("p", { html: "<b>" + LW.esc(DIM[id].name) + ":</b> " + LW.esc(c.why[id]) }))));
        const rest = D.DIMS.filter((d) => !cur.includes(d.id));
        const more = LW.el("details", { class: "lw-ik-more" }, [LW.el("summary", { text: "Begründungen für die übrigen Achsen" })].concat(rest.map((d) => LW.el("p", { html: "<b>" + LW.esc(d.name) + ":</b> " + LW.esc(c.why[d.id]) }))));
        box.append(more);
        const rel = [];
        D.LINKS.forEach((l) => {
          if (l.a !== c.id && l.b !== c.id) return;
          const other = BY_ID[l.a === c.id ? l.b : l.a];
          const head = l.kind === "streit" ? "Streit mit " + other.short : l.b === c.id ? "Hervorgegangen aus " + other.short : "Daraus entstand " + other.short;
          rel.push(LW.el("li", { html: "<b>" + LW.esc(head) + ":</b> " + LW.esc(l.text) }));
        });
        if (rel.length) box.append(LW.el("ul", { class: "lw-ik-rel" }, rel));
        box.append(LW.el("div", { class: "lw-ik-streit", html: "<b>Umstritten:</b> " + LW.esc(c.streit) }));
        box.append(LW.el("div", { class: "lw-km-src", text: c.works.map((w) => w[0] + ": " + w[1] + " (" + w[2] + ")").join(" · ") }));
        return box;
      }
      function comparison(a, b) {
        const box = LW.el("div", { class: "lw-ik-prof" });
        const t = LW.el("table", { class: "lw-km-cmp" });
        t.append(LW.el("tr", null, [LW.el("th"), LW.el("th", { text: a.short }), LW.el("th", { text: b.short })]));
        let near = 0;
        const val = (v) => (v == null ? "–" : fmtV(Math.round(v * 10) / 10));
        D.DIMS.forEach((d) => {
          const va = a.pos[d.id], vb = b.pos[d.id], known = va != null && vb != null; // one's own place may miss axes
          const diff = known ? Math.abs(va - vb) : 0;
          if (known && diff <= 0.5) near += 1;
          t.append(LW.el("tr", { class: known && diff >= 1 ? "diff" : "same" }, [LW.el("td", { text: d.name }), LW.el("td", { text: val(va) }), LW.el("td", { text: val(vb) })]));
        });
        box.append(LW.el("div", { class: "lw-km-name", text: "Vergleich" }), t,
          LW.el("div", { class: "lw-km-sub", text: "Nah beieinander (höchstens eine halbe Stufe) auf " + near + " von " + D.DIMS.length + " Achsen; Unterschiede ab einer Stufe sind hervorgehoben." }));
        return box;
      }
      function paintPanel() {
        panel.innerHTML = "";
        panel.style.display = "";
        if (!task && comparing && compareA && focus && focus !== compareA) {
          panel.append(comparison(BY_ID[compareA], BY_ID[focus]));
          const b = LW.el("button", { type: "button", class: "w-btn", text: "Vergleich beenden" });
          b.addEventListener("click", () => { comparing = false; compareA = null; paint(); });
          panel.append(LW.el("div", { class: "w-btns" }, [b]));
          return;
        }
        if (task === "axes" && pair.length === 2 && !focus) { panel.append(comparison(BY_ID[pair[0]], BY_ID[pair[1]])); return; }
        const c = focus ? BY_ID[focus] : null;
        const button = (text, fn, on) => { const b = LW.el("button", { type: "button", class: "w-btn" + (on ? " on" : ""), text }); b.addEventListener("click", fn); return b; };
        const toMe = () => button("Dein Standort", () => { focus = null; comparing = false; compareA = null; meCompare = false; paint(); });
        if (thesen && c && meCompare) {
          panel.append(comparison({ short: "Du", pos: youPos() }, c), LW.el("div", { class: "w-btns" }, [button("Vergleich beenden", () => { meCompare = false; paint(); }), toMe()]));
          return;
        }
        if (!c) {
          if (thesen) { panel.append(standort()); return; }
          panel.style.display = "none";
          return;
        }
        panel.append(profile(c, (task === "pick" || task === "mark") && !solved));
        if (!task) {
          const btns = [button(comparing ? "Zweite Strömung antippen" : "Vergleichen", () => { comparing = !comparing; compareA = comparing ? c.id : null; paint(); }, comparing)];
          if (thesen && answers.some((a) => a != null)) btns.push(button("Mit mir vergleichen", () => { meCompare = true; comparing = false; compareA = null; paint(); }));
          if (thesen) btns.push(toMe());
          panel.append(LW.el("div", { class: "w-btns" }, btns));
        }
      }

      function dist() {
        if (pair.length !== 2) return 0;
        const a = BY_ID[pair[0]].pos, b = BY_ID[pair[1]].pos;
        return Math.round(Math.hypot(a[xd] - b[xd], a[yd] - b[yd]) * 100) / 100;
      }
      function paintReadout() {
        const n = D.CURRENTS.filter(visible).length;
        if (task === "pick") readout.set(LW.esc(sel.length ? "Gewählt: " + BY_ID[sel[0]].name + "." : "Tippe die gesuchte Strömung an."));
        else if (task === "mark") readout.set(LW.esc(sel.length ? sel.length + (sel.length === 1 ? " Strömung" : " Strömungen") + " markiert. Erneutes Antippen hebt die Markierung auf." : "Tippe Strömungen an, um sie zu markieren."));
        else if (task === "place") readout.set(LW.esc(place.moved ? "Gesetzt: " + DIM[xd].name + " " + fmtV(place.x) + ", " + DIM[yd].name + " " + fmtV(place.y) + "." : "Ziehe den Punkt an seinen Platz oder tippe auf die Stelle."));
        else if (task === "axes") readout.set(LW.esc(xd === yd ? "Wähle zwei verschiedene Achsen." : "Abstand von " + BY_ID[pair[0]].short + " und " + BY_ID[pair[1]].short + " auf diesen Achsen: " + K.fmt(dist(), 2) + " Stufen."));
        else {
          const me = youPos();
          const missing = me ? [xd, yd].filter((k, i) => me[k] == null && (i === 0 || yd !== xd)).map((k) => DIM[k].name) : [];
          readout.set(LW.esc((shown.size ? n + " von " + D.CURRENTS.length + " Strömungen sichtbar. " : D.CURRENTS.length + " Strömungen. ") + (comparing ? "Tippe die zweite Strömung für den Vergleich an." : "Tippe eine an, um ihren Steckbrief zu sehen.")
            + (missing.length ? " Dein Punkt erscheint, sobald du eine These zu " + missing.join(" und zu ") + " beantwortet hast." : "")));
        }
      }

      function paint() {
        paintThesis();
        const raum = mode === "raum";
        karteParts.forEach((el) => { el.style.display = raum ? "none" : ""; });
        if (raumHost) raumHost.style.display = raum ? "" : "none";
        if (raum) {
          if (!raumView) raumView = LW.ideenraumView(raumHost, { view: "stern" });
          raumView.setMe(thesen ? youRaum() : null);
          return;
        }
        dots = layout();
        drawGrid();
        drawLines();
        drawDots();
        paintLegend();
        paintPanel();
        paintReadout();
      }

      // ---------------------------------------------------------- taps: the nearest dot within reach; placing: the spot
      if (place) {
        K.drag(svg, svg, (pt) => {
          if (locked) return;
          const x = snap(vx(pt.x)), y = snap(vy(pt.y));
          if (place.moved && x === place.x && y === place.y) return;
          place.x = x; place.y = y; place.moved = true;
          judged = false; judgedOk = false; solved = false;
          drawDots();
          paintReadout();
          ctx.changed();
        });
      } else {
        mapHost.addEventListener("click", (e) => {
          if (locked) return;
          const pt = K.point(svg, e);
          let best = null;
          dots.forEach((d) => {
            if (!visible(d.c) && !sel.includes(d.c.id)) return;
            const dd = Math.hypot(d.x - pt.x, d.y - pt.y);
            if (dd < 16 && (!best || dd < best.dd)) best = { d, dd };
          });
          // one's own point (drawn on top, so it wins a tie) brings back one's own place
          const me = mePoint();
          if (me && Math.hypot(me.x - pt.x, me.y - pt.y) <= Math.min(16, best ? best.dd : 16)) {
            focus = null; comparing = false; compareA = null; meCompare = false;
            paint();
            return;
          }
          if (best) tap(best.d.c.id);
        });
      }
      function tap(id) {
        judged = false;
        meCompare = false;
        if (task === "pick") sel = sel[0] === id ? [] : [id];
        else if (task === "mark") sel = sel.includes(id) ? sel.filter((x) => x !== id) : sel.concat([id]);
        focus = sel.includes(id) || !task || task === "axes" ? (task === "axes" && focus === id ? null : id) : sel.length ? sel[sel.length - 1] : null;
        if (!task && comparing && compareA === id) { comparing = false; compareA = null; }
        paint();
        ctx.changed();
      }

      // ---------------------------------------------------------- state for the goals
      function scope() {
        const s = { n: sel.length, right: 0, wrong: 0, total: target.size, moved: 0, off_x: 9, off_y: 9, d: dist(), same: xd === yd ? 1 : 0 };
        D.CURRENTS.forEach((c) => { s["is_" + c.id] = 0; });
        sel.forEach((id) => {
          s["is_" + id] = 1;
          if (target.has(id)) s.right += 1; else s.wrong += 1;
        });
        if (place) {
          const c = BY_ID[placeId];
          s.moved = place.moved ? 1 : 0;
          s.off_x = Math.abs(place.x - c.pos[xd]);
          s.off_y = Math.abs(place.y - c.pos[yd]);
        }
        return s;
      }
      const holds = (when, s) => { try { return !!LW.expr(when)(s); } catch (err) { return false; } };

      paint();
      return {
        check(goal) {
          const g = goal || {};
          // the live goal list asks with {when} only; a real check carries the whole goal
          const real = !g.when || Array.isArray(g.list) || g.message != null;
          const s = scope();
          const ok = g.when ? holds(g.when, s) : true;
          if (real && (task === "mark" || task === "place")) { judged = true; judgedOk = ok; }
          if (real && ok) solved = true; // the full profile may show now
          if (real && (ok || task === "mark" || task === "place")) paint();
          if (ok) return { correct: true };
          if (!real) return { correct: false };
          if (task === "place") {
            if (!place.moved) return { correct: false, detail: "Setze den Punkt zuerst auf die Karte." };
            const off = [s.off_x > 0.5 ? DIM[xd].name : null, s.off_y > 0.5 ? DIM[yd].name : null].filter(Boolean);
            return { correct: false, detail: "Auf der Achse " + off.join(" und auf der Achse ") + " liegt der Punkt noch daneben" + (off.length === 1 ? "; die andere passt." : ".") };
          }
          if (task === "mark" && s.n) {
            // how many are missing and how many are wrong, without saying which are missing
            const miss = s.total - s.right, parts = [];
            if (miss) parts.push(miss === 1 ? "eine fehlt noch" : miss + " fehlen noch");
            if (s.wrong) parts.push(s.wrong === 1 ? "eine Markierung gehört nicht dazu (rot)" : s.wrong + " Markierungen gehören nicht dazu (rot)");
            const t = parts.join("; ") + ".";
            return { correct: false, detail: t.charAt(0).toUpperCase() + t.slice(1) };
          }
          if (g.message) return { correct: false, detail: g.message };
          const open = (g.list || []).filter((it) => !holds(it.when, s)).map((it) => it.show || it.when);
          return { correct: false, detail: open.length ? "Noch nicht erfüllt: " + open.join("; ") + "." : null };
        },
        solve(goal) {
          const so = (goal && goal.solve) || {};
          if (so.select) { sel = so.select.filter((id) => BY_ID[id]); focus = sel[sel.length - 1] || null; }
          if (so.place && place) { place.x = snap(so.place[0]); place.y = snap(so.place[1]); place.moved = true; }
          if (so.axes && DIM[so.axes[0]] && DIM[so.axes[1]]) { xd = so.axes[0]; yd = so.axes[1]; selX.value = xd; selY.value = yd; }
          judged = task === "mark" || task === "place";
          judgedOk = true;
          solved = true;
          paint();
        },
        lock() { locked = true; selX.disabled = true; selY.disabled = true; if (raumView) raumView.lock(); },
        getVar(name) { return scope()[name]; },
      };
    },
  });
})();
