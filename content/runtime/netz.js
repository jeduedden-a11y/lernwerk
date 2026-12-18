/* Satz-Netz (course map): the foundations, terms, theorems and exercise tasks of a course as one graph, shown one
 * chapter at a time. A node sits one row below the lowest node it builds on, so a chapter reads from what it takes
 * from earlier chapters at the top, through its terms and theorems, to the tasks of the exercise sheets at the bottom.
 * A node with guided proofs (step type "gang") shows how far the learner got: offen (never led to the end), wackelt
 * (led, not yet on paper with every criterion), sicher (on paper with every criterion). Choosing a node lights the
 * chain it rests on and opens its card: the statement, what it builds on and what builds on it (in any chapter), the
 * parts of a task with several proofs, and the two ways in: the proof step by step, or the lesson. Nothing is locked.
 *
 * LW.start({ mode: "netz", course, progress: { gangs: {stepId: {status, best, durchgang, next, at}}, done: [lessonId] },
 *            focus: nodeId, kapitel: chapterId, theme, insets })
 * Reads courses/<course>/netz.json ({ titel, untertitel, knoten: [{ id, art: grundlage|begriff|satz|blatt, titel, md,
 * lektion, skript, auf: [id], gaenge: [{id, lektion, label, titel}] }] }, filled by tools/netz.py) and course.json; the
 * chapter of a node is the chapter of its lesson. Posts { type: "proof", courseId, lessonId, stepId } and
 * { type: "open", courseId, lessonId }. */
(function () {
  "use strict";
  const LW = window.LW;
  const el = LW.el;
  const NS = "http://www.w3.org/2000/svg";
  const sv = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const ART = { grundlage: "Grundlage", begriff: "Begriff", satz: "Satz", blatt: "Blattaufgabe" };
  const RANK = { offen: 0, wackelt: 1, sicher: 2 };
  const STATUS_LINE = {
    offen: "Noch nicht geführt.",
    wackelt: "Geführt, auf Papier noch nicht mit allen Kriterien.",
    sicher: "Auf Papier mit allen Kriterien.",
  };
  // from this width the card stands beside the graph; below, the graph takes the whole width and the card comes up
  // from below (netz.css uses the same breakpoint)
  const WIDE = 1000;

  async function fetchJSON(url) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Nicht gefunden: " + url);
    return res.json();
  }

  /** Rows of one chapter: what comes from earlier chapters in the first row, then each node one row below the lowest
   *  node it builds on, the tasks of the sheets together in the last row. Within a row the nodes follow the mean
   *  position of their neighbours, a few sweeps down and up, so that fewer lines cross. */
  function rowsOf(nodes, byId) {
    const depth = new Map();
    const hasImports = nodes.some((n) => n.imported);
    const visit = (n, trail) => {
      if (depth.has(n.id)) return depth.get(n.id);
      if (n.imported) { depth.set(n.id, 0); return 0; }
      if (trail.has(n.id)) return hasImports ? 1 : 0;
      trail.add(n.id);
      let d = hasImports ? 1 : 0;
      n.auf.forEach((p) => { const q = byId.get(p); if (q && q.art !== "blatt") d = Math.max(d, visit(q, trail) + 1); });
      trail.delete(n.id);
      depth.set(n.id, d);
      return d;
    };
    nodes.forEach((n) => visit(n, new Set()));
    const inner = nodes.filter((n) => n.art !== "blatt");
    const last = inner.length ? Math.max(...inner.map((n) => depth.get(n.id))) + 1 : 0;
    nodes.forEach((n) => { if (n.art === "blatt" && !n.imported) depth.set(n.id, last); });
    const rows = [];
    nodes.forEach((n) => { const d = depth.get(n.id); (rows[d] = rows[d] || []).push(n); });
    const list = rows.filter(Boolean);
    const pos = new Map();
    const index = () => list.forEach((r) => r.forEach((n, i) => pos.set(n.id, (i + 0.5) / r.length)));
    index();
    const sortBy = (r, near) => {
      const key = new Map(r.map((n) => {
        const ns = near(n).filter((id) => pos.has(id));
        return [n.id, ns.length ? ns.reduce((s, id) => s + pos.get(id), 0) / ns.length : pos.get(n.id)];
      }));
      r.sort((a, b) => key.get(a.id) - key.get(b.id));
      index();
    };
    for (let sweep = 0; sweep < 4; sweep++) {
      for (let k = 1; k < list.length; k++) sortBy(list[k], (n) => n.auf);
      for (let k = list.length - 2; k >= 0; k--) sortBy(list[k], (n) => n.kids.map((c) => c.id));
    }
    return list;
  }

  LW.netz = async function (o) {
    o = o || {};
    LW.setTheme(o.theme || {});
    LW.setInsets(o.insets || {});
    document.body.innerHTML = "";
    const root = el("main", { class: "lw-lesson nz" });
    document.body.append(root);
    const P = o.progress || {};
    if (LW.adoptGangs) LW.adoptGangs(P.gangs);
    const done = new Set(P.done || []);
    const base = o.contentBase || "../courses/";
    const reduced = () => document.documentElement.classList.contains("lw-reduce-motion") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    try {
      if (!o.course) throw new Error("Kein Kurs für das Satz-Netz angegeben.");
      const [course, netz] = await Promise.all([fetchJSON(base + o.course + "/course.json"), fetchJSON(base + o.course + "/netz.json")]);
      const lessons = new Map(), chapterOf = new Map();
      (course.chapters || []).forEach((ch) => (ch.lessons || []).forEach((l) => { lessons.set(l.id, l); chapterOf.set(l.id, ch); }));
      const ready = (id) => lessons.has(id) && lessons.get(id).status !== "soon";
      const store = (LW.gangState && LW.gangState()) || {};
      const gangStatus = (id) => (store[id] && RANK.hasOwnProperty(store[id].best) ? store[id].best : "offen");

      // every node of the course, with its supports and what it carries across all chapters
      const all = (netz.knoten || []).map((k) => Object.assign({}, k, { auf: (k.auf || []).slice(), gaenge: (k.gaenge || []).slice(), kids: [] }));
      const allById = new Map(all.map((n) => [n.id, n]));
      all.forEach((n) => { n.auf = n.auf.filter((p) => allById.has(p)); n.auf.forEach((p) => allById.get(p).kids.push(n)); });
      all.forEach((n) => {
        const ch = chapterOf.get(n.lektion);
        n.kap = ch ? ch.id : n.kapitel || "";
        if (!n.gaenge.length) { n.status = null; return; }
        const s = n.gaenge.map((g) => gangStatus(g.id));
        n.status = s.every((x) => x === "sicher") ? "sicher" : s.some((x) => x !== "offen") ? "wackelt" : "offen";
        n.safeParts = s.filter((x) => x === "sicher").length;
      });
      const chapters = (course.chapters || []).filter((ch) => all.some((n) => n.kap === ch.id));
      if (!chapters.length) throw new Error("Das Satz-Netz hat noch keine Knoten.");
      const sheetName = (n) => {
        const label = (n.gaenge[0] && n.gaenge[0].label) || "";
        return /^Blatt \d+/.test(label) ? label.split(" · ")[0] : "Übungsblatt";
      };

      // the next proof: the first one not yet safe whose lesson is done, else the first one not yet led, in the order
      // of the chapters
      const courseOrder = [];
      chapters.forEach((ch) => all.filter((n) => n.kap === ch.id).forEach((n) => courseOrder.push(n)));
      const ahead = courseOrder.find((n) => n.status && n.status !== "sicher" && done.has(n.lektion)) || courseOrder.find((n) => n.status === "offen");

      const KEY = "lw.netz.kapitel." + course.id;
      let saved = null;
      try { saved = localStorage.getItem(KEY); } catch (e) { saved = null; }
      const focusNode = o.focus && allById.get(o.focus);
      let kap = (o.kapitel && chapters.some((c) => c.id === o.kapitel) && o.kapitel) || (focusNode && focusNode.kap) ||
        (saved && chapters.some((c) => c.id === saved) && saved) || (ahead && ahead.kap) || chapters[0].id;

      // ---------------------------------------------------------------- header, chapters, legend
      const subtitle = el("div", { class: "lw-subtitle" });
      root.append(el("header", { class: "lw-head" }, [
        el("div", { class: "lw-kicker", text: course.title }),
        el("h1", { class: "lw-title", text: netz.titel || "Satz-Netz" }),
        subtitle,
      ]));
      const tabs = el("div", { class: "nz-kapitel", role: "tablist", "aria-label": "Kapitel" });
      const tabFor = new Map();
      chapters.forEach((ch) => {
        const t = el("button", { class: "nz-tab", type: "button", role: "tab", "data-kap": ch.id, "aria-controls": "nz-graph" }, [
          ch.ref ? el("span", { class: "nz-tab-ref", text: ch.ref }) : null,
          el("span", { class: "nz-tab-title", text: ch.title }),
        ].filter(Boolean));
        t.addEventListener("click", () => showChapter(ch.id, true));
        tabFor.set(ch.id, t);
        tabs.append(t);
      });
      // arrow keys move between the chapters, as in any tab bar
      tabs.addEventListener("keydown", (ev) => {
        const i = chapters.findIndex((c) => c.id === kap);
        const to = ev.key === "ArrowRight" ? i + 1 : ev.key === "ArrowLeft" ? i - 1 : ev.key === "Home" ? 0 : ev.key === "End" ? chapters.length - 1 : null;
        if (to == null || to < 0 || to >= chapters.length) return;
        ev.preventDefault();
        showChapter(chapters[to].id, true);
        tabFor.get(chapters[to].id).focus();
      });
      root.append(tabs);
      root.append(el("div", { class: "nz-legend", "aria-hidden": "true" }, [
        el("span", { class: "nz-key offen" }, [el("i"), el("span", { text: "offen" })]),
        el("span", { class: "nz-key wackelt" }, [el("i"), el("span", { text: "wackelt" })]),
        el("span", { class: "nz-key sicher" }, [el("i"), el("span", { text: "sicher" })]),
        el("span", { class: "nz-key blatt" }, [el("i"), el("span", { text: "Blattaufgabe" })]),
        el("span", { class: "nz-key import" }, [el("i"), el("span", { text: "aus früheren Kapiteln" })]),
        el("span", { class: "nz-key line" }, [el("i"), el("span", { text: "Beweis geführt" })]),
        el("span", { class: "nz-key line open" }, [el("i"), el("span", { text: "noch offen" })]),
      ]));
      const statusWord = (n) => (n.status ? (n.gaenge.length > 1 && n.status !== "sicher" && n.safeParts ? n.safeParts + " von " + n.gaenge.length + " sicher" : n.status) : "");
      if (ahead) {
        // narrow and medium widths: a row above the graph (wide: in the card beside it, netz.css hides this one)
        const row = el("button", { class: "nz-ahead", type: "button", "aria-label": "Als Nächstes: " + ahead.titel + ", " + statusWord(ahead) }, [
          el("span", { class: "nz-ahead-label", text: "Als Nächstes" }),
          el("span", { class: "nz-ahead-title", text: ahead.titel }),
          el("span", { class: "nz-ahead-status " + ahead.status, text: statusWord(ahead) }),
        ]);
        row.addEventListener("click", () => goTo(ahead));
        root.append(row);
      }

      // ---------------------------------------------------------------- graph, task types and card
      const body = el("div", { class: "nz-body" });
      const main = el("div", { class: "nz-main", id: "nz-graph", role: "tabpanel" });
      const graph = el("div", { class: "nz-graph" });
      const svg = sv("svg", { class: "nz-edges", "aria-hidden": "true" });
      // the kinds of task of the chapter (course.json "aufgabentypen"), below the graph
      const typen = el("section", { class: "nz-typen", "aria-label": "Aufgabentypen" });
      const sheet = el("aside", { class: "nz-sheet", "aria-label": "Knoten" });
      main.append(graph, typen);
      body.append(main, sheet);
      root.append(body);

      // the chapter on screen: its own nodes and, as a first row, the nodes of earlier chapters they build on
      let V = { nodes: [], byId: new Map(), rows: [], rowOf: new Map(), implied: new Set(), labels: {} };
      let focusId = null;
      const edges = [];

      function buildView(id) {
        const own = all.filter((n) => n.kap === id);
        const ownIds = new Set(own.map((n) => n.id));
        const importIds = [];
        own.forEach((n) => n.auf.forEach((p) => { if (!ownIds.has(p) && !importIds.includes(p)) importIds.push(p); }));
        const wrap = (n, imported) => ({ id: n.id, art: n.art, titel: n.titel, n, imported, auf: [], kids: [] });
        const nodes = own.map((n) => wrap(n, false)).concat(importIds.map((p) => wrap(allById.get(p), true)));
        const byId = new Map(nodes.map((v) => [v.id, v]));
        nodes.forEach((v) => { if (!v.imported) v.auf = v.n.auf.filter((p) => byId.has(p)); });
        nodes.forEach((v) => v.auf.forEach((p) => byId.get(p).kids.push(v)));
        const rows = rowsOf(nodes, byId);
        const rowOf = new Map();
        rows.forEach((r, i) => r.forEach((v) => rowOf.set(v.id, i)));
        const ancestorsIn = (v) => {
          const seen = new Set();
          const walk = (m) => m.auf.forEach((p) => { if (!seen.has(p)) { seen.add(p); walk(byId.get(p)); } });
          walk(v);
          return seen;
        };
        // a line p -> c that another path already carries is drawn only when the chain of a chosen node lights it;
        // the card still names every support
        const implied = new Set();
        nodes.forEach((c) => {
          const viaOthers = new Set();
          c.auf.forEach((q) => ancestorsIn(byId.get(q)).forEach((a) => viaOthers.add(a)));
          c.auf.forEach((p) => { if (viaOthers.has(p)) implied.add(p + ">" + c.id); });
        });
        return { nodes, byId, rows, rowOf, implied, ancestors: ancestorsIn };
      }

      function rowLabelText(r) {
        if (r.every((v) => v.imported)) return "Aus früheren Kapiteln";
        if (r.every((v) => v.art === "grundlage")) return "Grundlagen";
        if (r.every((v) => v.art === "blatt")) {
          const names = [...new Set(r.map((v) => sheetName(v.n)))];
          return names.length === 1 ? names[0] : "Übungsblätter";
        }
        return null;
      }

      function showChapter(id, fromUser) {
        kap = id;
        try { localStorage.setItem(KEY, id); } catch (e) { /* private mode */ }
        tabFor.forEach((t, k) => {
          t.setAttribute("aria-selected", k === id ? "true" : "false");
          t.tabIndex = k === id ? 0 : -1;
        });
        if (fromUser) tabFor.get(id).scrollIntoView({ block: "nearest", inline: "center", behavior: reduced() ? "auto" : "smooth" });
        const ch = chapters.find((c) => c.id === id);
        const own = all.filter((n) => n.kap === id);
        const provable = own.filter((n) => n.status);
        const safe = provable.filter((n) => n.status === "sicher").length;
        const shaky = provable.filter((n) => n.status === "wackelt").length;
        subtitle.textContent = ch.title + (provable.length ? " · " + safe + " von " + provable.length + " sicher" +
          (shaky ? " · " + shaky + (shaky === 1 ? " wackelt" : " wackeln") : "") : "");
        graph.setAttribute("role", "group");
        graph.setAttribute("aria-label", ch.title + ", " + own.length + " Knoten");
        renderTypen(ch);
        V = buildView(id);
        focusId = null;
        graph.innerHTML = "";
        graph.append(svg);
        V.labels = new Map();
        V.rows.forEach((r, i) => {
          const text = rowLabelText(r);
          if (text) { const l = el("div", { class: "nz-row-label", "aria-hidden": "true", text }); graph.append(l); V.labels.set(i, l); }
        });
        V.rows.forEach((r) => r.forEach((v) => {
          const n = v.n;
          const from = v.imported ? (chapterOf.get(n.lektion) || {}).ref || "früheres Kapitel" : "";
          const b = el("button", { class: "nz-node " + n.art + (v.imported ? " import" : n.status ? " " + n.status : ""), type: "button", "data-id": n.id,
            "aria-label": ART[n.art] + ": " + n.titel + (v.imported ? ", aus " + from : n.status ? ", " + statusWord(n) : "") }, [
            el("span", { class: "nz-node-title", text: n.titel }),
            v.imported ? el("span", { class: "nz-node-status", text: from }) : n.status ? el("span", { class: "nz-node-status", text: statusWord(n) }) : null,
          ].filter(Boolean));
          b.addEventListener("click", () => choose(v, true));
          v.btn = b;
          graph.append(b);
        }));
        layout();
        showIntro();
      }

      /** Places the rows: as many columns as fit, every node the same width, a row wider than that in several lines,
       *  each line centred; then the lines between the nodes, from the bottom of a node to the top of the next. */
      function layout() {
        const width = graph.clientWidth;
        if (!width) return;
        const fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fs")) || 1;
        const GAP = 10, MINW = 118 * Math.min(fs, 1.5), MAXW = 196 * Math.min(fs, 1.5);
        const cols = Math.max(2, Math.min(6, Math.floor((width + GAP) / (MINW + GAP))));
        const w = Math.min(MAXW, (width - (cols - 1) * GAP) / cols);
        V.nodes.forEach((v) => { v.btn.style.width = w + "px"; });
        let y = 4;
        V.rows.forEach((r, ri) => {
          const label = V.labels.get(ri);
          if (label) { label.style.top = y + "px"; y += label.offsetHeight + 6; }
          const lines = Math.ceil(r.length / cols), each = Math.floor(r.length / lines), extra = r.length % lines;
          let k = 0;
          for (let l = 0; l < lines; l++) {
            const part = r.slice(k, (k += each + (l < extra ? 1 : 0)));
            const total = part.length * w + (part.length - 1) * GAP;
            const h = Math.max(...part.map((v) => v.btn.offsetHeight));
            part.forEach((v, i) => {
              v.x = (width - total) / 2 + i * (w + GAP);
              v.y = y + (h - v.btn.offsetHeight) / 2;
              v.w = w;
              v.h = v.btn.offsetHeight;
              v.btn.style.transform = "translate(" + v.x + "px," + v.y + "px)";
            });
            y += h + (l < lines - 1 ? GAP : 0);
          }
          y += ri < V.rows.length - 1 ? 34 : 4;
        });
        graph.style.height = y + "px";
        svg.setAttribute("width", width);
        svg.setAttribute("height", y);
        svg.setAttribute("viewBox", "0 0 " + width + " " + y);
        drawEdges();
      }

      /** Lines leave a node at the bottom and enter at the top, spread over the middle of the edge in the order of
       *  their other ends, so that the lines of one node do not lie on top of each other. */
      function drawEdges() {
        svg.innerHTML = "";
        edges.length = 0;
        const port = (v, list, x) => {
          const sorted = list.slice().sort((a, b) => a.x - b.x);
          const i = sorted.indexOf(x);
          return v.x + v.w * (0.2 + (0.6 * (i + 1)) / (sorted.length + 1));
        };
        V.nodes.forEach((c) => c.auf.forEach((pid) => {
          const p = V.byId.get(pid);
          const x1 = port(p, p.kids, c), y1 = p.y + p.h;
          const x2 = port(c, c.auf.map((id) => V.byId.get(id)), p), y2 = c.y;
          const dy = Math.max(26, (y2 - y1) * 0.55);
          const proved = !c.n.status || c.n.status !== "offen";
          const path = sv("path", { class: "nz-edge" + (proved ? "" : " open") + (V.implied.has(pid + ">" + c.id) ? " implied" : ""),
            d: "M" + x1.toFixed(1) + " " + y1.toFixed(1) + " C" + x1.toFixed(1) + " " + (y1 + dy).toFixed(1) + " " + x2.toFixed(1) + " " + (y2 - dy).toFixed(1) + " " + x2.toFixed(1) + " " + y2.toFixed(1) }, svg);
          edges.push({ p, c, path });
        }));
        paintFocus(false);
      }

      /** The chain of the chosen node: everything it rests on in this chapter, lit from the top down; the nodes that
       *  build on it directly a little; the rest steps back. */
      function paintFocus(animate) {
        const f = focusId && V.byId.get(focusId);
        const chain = f ? V.ancestors(f) : new Set();
        graph.classList.toggle("focused", !!f);
        V.nodes.forEach((v) => {
          v.btn.classList.toggle("focus", !!f && v === f);
          v.btn.classList.toggle("chain", !!f && chain.has(v.id));
          v.btn.classList.toggle("next", !!f && v.auf.includes(f.id));
          v.btn.setAttribute("aria-current", f && v === f ? "true" : "false");
        });
        const top = f ? Math.min(...[...chain].map((id) => V.rowOf.get(id)).concat([V.rowOf.get(f.id)])) : 0;
        edges.forEach((e) => {
          const lit = !!f && (e.c === f || chain.has(e.c.id)) && chain.has(e.p.id);
          const next = !!f && e.p === f;
          e.path.classList.toggle("chain", lit);
          e.path.classList.toggle("next", next);
          e.path.classList.remove("draw");
          if (lit) {
            e.path.style.setProperty("--d", (V.rowOf.get(e.p.id) - top) * 90 + "ms");
            // lit lines come last in the drawing order, so they lie on top of the others
            svg.appendChild(e.path);
          }
        });
        if (f && animate && !reduced()) {
          // restart the drawing: the class comes off and back on in the next frame
          requestAnimationFrame(() => edges.forEach((e) => { if (e.path.classList.contains("chain")) e.path.classList.add("draw"); }));
        }
      }

      // the same breakpoint as the media query in netz.css
      const wide = () => window.innerWidth >= WIDE;

      /** A node of any chapter, as a chip on the card; one of another chapter switches the chapter. */
      function chip(n) {
        const other = n.kap !== kap;
        const from = other ? (chapterOf.get(n.lektion) || {}).ref : "";
        const b = el("button", { class: "nz-chip " + n.art + (n.status ? " " + n.status : "") + (other ? " other" : ""), type: "button",
          "aria-label": ART[n.art] + ": " + n.titel + (n.status ? ", " + statusWord(n) : "") + (other ? ", " + from : "") }, [
          el("span", { text: n.titel }),
          other && from ? el("span", { class: "nz-chip-from", text: from }) : null,
        ].filter(Boolean));
        b.addEventListener("click", () => goTo(n));
        return b;
      }

      const lessonTitle = (id) => (lessons.get(id) || {}).title || "";
      const firstOpenPart = (n) => n.gaenge.find((g) => gangStatus(g.id) !== "sicher") || n.gaenge[0];
      const openProof = (g) => LW.post({ type: "proof", courseId: course.id, lessonId: g.lektion, stepId: g.id });
      const openLesson = (id) => LW.post({ type: "open", courseId: course.id, lessonId: id });

      /** The card of a node. On a wide screen it stands beside the graph; on a narrow one it comes up from below. */
      function showCard(v) {
        const n = v.n;
        sheet.innerHTML = "";
        sheet.classList.add("node");
        const close = el("button", { class: "nz-close", type: "button", "aria-label": wide() ? "Zur Übersicht" : "Schließen", text: "×" });
        close.addEventListener("click", () => choose(null));
        const where = n.lektion ? lessonTitle(n.lektion) : "";
        // the number in the lecture notes names the kind as well (»Satz 9.21«, »Definition 9.3«)
        const kicker = (n.art === "blatt" ? sheetName(n) : n.skript || ART[n.art]) + (where ? " · " + where : "");
        const title = el("h2", { class: "nz-card-title", text: n.titel, tabindex: "-1" });
        sheet.append(close, el("div", { class: "nz-card-kicker", text: kicker }), title);
        if (v.imported) {
          sheet.append(el("p", { class: "nz-card-from", text: "Aus " + ((chapterOf.get(n.lektion) || {}).ref || "einem früheren Kapitel") + ": " + ((chapterOf.get(n.lektion) || {}).title || "") }));
        }
        if (n.status) {
          const multi = n.gaenge.length > 1;
          sheet.append(el("div", { class: "nz-card-status " + n.status }, [
            el("span", { class: "nz-dot", "aria-hidden": "true" }),
            el("span", { text: (multi ? n.safeParts + " von " + n.gaenge.length + " Teilen sicher. " : n.status.charAt(0).toUpperCase() + n.status.slice(1) + ": ") +
              (multi ? (n.status === "offen" ? "Noch kein Teil geführt." : "") : STATUS_LINE[n.status]) }),
          ]));
        }
        if (n.md) sheet.append(el("div", { class: "lw-md nz-card-md", html: LW.md(n.md) }));
        const row = (label, list) => {
          if (!list.length) return;
          sheet.append(el("div", { class: "nz-card-label", text: label }), el("div", { class: "nz-chips" }, list.map(chip)));
        };
        row("Stützt sich auf", n.auf.map((id) => allById.get(id)));
        row("Trägt", n.kids);
        if (n.gaenge.length > 1) {
          sheet.append(el("div", { class: "nz-card-label", text: "Teile" }));
          const list = el("div", { class: "nz-parts" });
          n.gaenge.forEach((g) => {
            const st = gangStatus(g.id);
            const part = (g.label || "").split(" · ").slice(2).join(" · ") || g.label || "";
            const b = el("button", { class: "nz-part " + st, type: "button", "aria-label": (part ? part + ": " : "") + g.titel + ", " + st }, [
              el("span", { class: "nz-part-text" }, [
                part ? el("span", { class: "nz-part-label", text: part }) : null,
                el("span", { class: "nz-part-title", text: g.titel }),
              ].filter(Boolean)),
              el("span", { class: "nz-part-status", text: st }),
            ]);
            b.addEventListener("click", () => openProof(g));
            list.append(b);
          });
          sheet.append(list);
        }
        const actions = el("div", { class: "nz-actions" });
        if (v.imported) {
          const go = el("button", { class: "nz-btn", type: "button", text: "Im Kapitel zeigen" });
          go.addEventListener("click", () => goTo(n));
          actions.append(go);
        }
        if (n.gaenge.length) {
          const g = firstOpenPart(n);
          const go = el("button", { class: "nz-btn primary", type: "button", text: "Beweis Schritt für Schritt" });
          go.addEventListener("click", () => openProof(g));
          actions.append(go);
        }
        if (n.lektion && ready(n.lektion)) {
          const ls = el("button", { class: "nz-btn" + (n.gaenge.length ? "" : " primary"), type: "button", text: "Zur Lektion" });
          ls.addEventListener("click", () => openLesson(n.lektion));
          actions.append(ls);
        }
        if (actions.childNodes.length) sheet.append(actions);
        sheet.classList.add("open");
        sheet.setAttribute("role", wide() ? "region" : "dialog");
        sheet.scrollTop = 0;
        requestAnimationFrame(() => title.focus({ preventScroll: true }));
      }

      /** One line of Markdown with $…$, without the paragraph around it. */
      const mdLine = (s) => LW.md(String(s || "")).replace(/^<p>/, "").replace(/<\/p>$/, "");

      /** The kinds of task of a chapter: what Jean has to be able to do in exercise and exam, each with its guided
       *  proof (status as on the nodes) or, for a kind that only computes, the lesson where it is practised. */
      function renderTypen(ch) {
        typen.innerHTML = "";
        const list = (ch.aufgabentypen || []).filter((t) => t && t.titel && (t.gang || ready(t.lektion)));
        typen.hidden = !list.length;
        if (!list.length) return;
        typen.append(
          el("h2", { class: "nz-typen-title", text: "Aufgabentypen" }),
          el("p", { class: "nz-typen-sub", text: "Was du in Übung und Klausur zu diesem Kapitel können musst." }));
        const box = el("div", { class: "nz-typen-list" });
        list.forEach((t) => {
          const st = t.gang ? gangStatus(t.gang) : null;
          const src = (t.quelle || []).join(" · ");
          const b = el("button", { class: "nz-typ" + (st ? " " + st : " ueben"), type: "button" }, [
            el("span", { class: "nz-typ-text" }, [
              el("span", { class: "nz-typ-title", html: mdLine(t.titel) }),
              el("span", { class: "nz-typ-src", text: src || lessonTitle(t.lektion) }),
            ]),
            el("span", { class: "nz-typ-status", text: st || "üben" }),
          ]);
          b.setAttribute("aria-label", t.titel.replace(/\$/g, "") + ", " + (src || lessonTitle(t.lektion)) + ", " + (st ? st : "Übung in der Lektion"));
          b.addEventListener("click", () => (t.gang ? openProof({ id: t.gang, lektion: t.lektion }) : openLesson(t.lektion)));
          box.append(b);
        });
        typen.append(box);
      }

      /** Without a chosen node the card says what the map shows and suggests the next proof. */
      function showIntro() {
        sheet.innerHTML = "";
        sheet.classList.remove("node");
        sheet.setAttribute("role", "region");
        sheet.append(
          el("div", { class: "nz-card-kicker", text: "So liest du das Netz" }),
          el("p", { class: "nz-intro", text: "Oben steht, was das Kapitel aus früheren mitbringt, darunter seine Begriffe und Sätze, unten die Blattaufgaben. Wähle einen Knoten: Das Netz zeigt, worauf er sich stützt." }),
          el("p", { class: "nz-intro", text: "Offen, wackelt, sicher: Sicher ist ein Beweis, wenn du ihn auf Papier geschrieben und alle Kriterien abgehakt hast." }));
        if (ahead) {
          const card = el("button", { class: "nz-next", type: "button", "aria-label": "Als Nächstes: " + ahead.titel + ", " + statusWord(ahead) }, [
            el("span", { class: "nz-card-label", text: "Als Nächstes" }),
            el("span", { class: "nz-next-title", text: ahead.titel }),
            el("span", { class: "nz-next-sub", text: ART[ahead.art] + " · " + statusWord(ahead) + (ahead.kap !== kap ? " · " + ((chapterOf.get(ahead.lektion) || {}).ref || "") : "") }),
          ]);
          card.addEventListener("click", () => goTo(ahead));
          sheet.append(card);
        }
        sheet.classList.toggle("open", wide());
      }

      let lastButton = null;
      function choose(v, animate, scroll) {
        if (!v) {
          focusId = null;
          paintFocus(false);
          if (wide()) showIntro(); else sheet.classList.remove("open");
          if (lastButton && lastButton.isConnected) lastButton.focus({ preventScroll: true });
          return;
        }
        focusId = v.id;
        lastButton = v.btn;
        paintFocus(animate);
        showCard(v);
        if (scroll) v.btn.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "center" });
      }

      /** Any node of the course: its chapter comes up, then the node is chosen there. */
      function goTo(n) {
        if (n.kap !== kap) showChapter(n.kap, true);
        const v = V.byId.get(n.id);
        if (v) choose(v, true, true);
      }

      document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && focusId) choose(null); });
      let pending = 0;
      window.addEventListener("resize", () => {
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          layout();
          if (!focusId) showIntro();
        });
      });
      showChapter(kap, false);
      // fonts and KaTeX can change the heights once they are ready
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
      if (focusNode) goTo(focusNode);
      setTimeout(() => root.classList.add("nz-settled"), 900);
      LW.post({ type: "ready", steps: 0 });
    } catch (e) {
      root.append(el("div", { class: "lw-step" }, [el("div", { class: "lw-error", text: String(e.message || e) })]));
      LW.post({ type: "error", message: String(e.message || e) });
    }
  };

  const start = LW.start;
  LW.start = function (o) { return o && o.mode === "netz" ? LW.netz(o) : start(o); };
})();
