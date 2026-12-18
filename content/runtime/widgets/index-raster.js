/* index-raster: the indices 1..bis as columns, one row per index set, so that indices common to several rows line up
 * vertically. Figure of the guided proofs of Blatt 7, Aufgabe 4, and the only figure that can be tapped: in a move with
 * "tippen" every column becomes a toggle button laid over the drawing. All motion comes from the driver (gangFigure in
 * lw.js); the widget draws none of its own and calls ctx.changed() only for a real tap.
 *
 * params     bis        last index (default 12, rounded, clamped to 4..24); the columns fill the width, cw = 360 / bis
 *            reihen     1 to 4 rows {titel, art, liste, m, r}; art "gerade" (i even), "ungerade" (i odd), "drei"
 *                       (3 divides i), "alle", "liste" (the listed indices: sorted, unique, at most bis), "mod"
 *                       (i mod m = r, r taken modulo m); any other art gives an empty row. A missing titel falls back
 *                       to a name of the art. Rows beyond the fourth are dropped. Default: gerade, ungerade, durch 3
 *            mark, ab0, ab1, ab2, ab3, abAlle   initial values of the variables below
 * variables  mark       marked indices: sorted unique integers in 1..bis (anything but an array becomes [])
 *            ab0..ab3   N = threshold of row i, 0 = off. A "liste" row counts positions: its band starts at the column
 *                       of the N-th listed index n_N, none if the list is shorter. Any other row: at column N
 *            abAlle     N = threshold of every row (always an index), plus a line across all rows; 0 = off
 *            Thresholds are rounded to whole numbers, so a tween steps from column to column.
 * act        tippen {ziel, reihen}: tapping on (one button per column, rows outside reihen dimmed; ziel is ignored, the
 *            figure never shows the answer); tippen null: tapping off
 * check      {tippen: {ziel, reihen}}: {invalid} without marks, {correct} when the marks are the set ziel, otherwise
 *            {correct: false, detail}: a row of reihen that refutes the first wrong mark, or how many are missing
 * lock       tapping off for good */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  // geometry in viewBox units (width 360). Each row: a title line, a cell line, for "liste" a line of positions, a gap.
  const W = 360, TOP = 2, TITLE_H = 16, CELL_H = 26, POS_H = 14, GAP = 8;
  const BAND_FILL = "color-mix(in srgb, var(--green) 16%, transparent)";
  const DEFAULT_ROWS = [
    { titel: "gerade", art: "gerade" },
    { titel: "ungerade", art: "ungerade" },
    { titel: "durch 3", art: "drei" },
  ];

  // subscript digits for SVG text (n with subscript 5); aria-labels get plain characters instead (n5)
  const SUB = "₀₁₂₃₄₅₆₇₈₉";
  const sub = (n) => String(n).replace(/[0-9]/g, (d) => SUB.charAt(+d));
  const SUB_FROM = SUB + "ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ";
  const SUB_TO = "0123456789aeoxhklmnpstijruv";
  const plain = (s) => String(s).replace(/[₀-ₜᵢ-ᵥⱼ]/g, (c) => {
    const k = SUB_FROM.indexOf(c);
    return k >= 0 ? SUB_TO.charAt(k) : c;
  });

  /** Numbers and numeric strings; anything else is NaN (so null, true or [] never count as an index). */
  const num = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

  /** Sorted unique integers in 1..hi; anything but an array gives []. */
  function indexList(v, hi) {
    if (!Array.isArray(v)) return [];
    const out = [];
    v.forEach((x) => {
      const n = num(x);
      if (Number.isInteger(n) && n >= 1 && n <= hi && out.indexOf(n) < 0) out.push(n);
    });
    return out.sort((a, b) => a - b);
  }

  /** A threshold: a whole number >= 1, or 0 = off. A fractional tween value rounds to the nearest column. */
  function threshold(v) {
    const n = Math.round(num(v));
    return Number.isFinite(n) && n > 0 ? Math.min(n, 999) : 0;
  }

  /** "a", "a und b", "a, b und c" */
  const joinDe = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " und " + a[a.length - 1]);

  /** The rows with their members (has[i] for i in 1..bis). A row that is no object stays as an empty row, so the row
   *  numbers of a "tippen" move keep pointing at the right rows. */
  function makeRows(src, bis) {
    const list = Array.isArray(src) && src.length ? src.slice(0, 4) : DEFAULT_ROWS;
    return list.map((r0, idx) => {
      const r = r0 && typeof r0 === "object" ? r0 : {};
      const art = typeof r.art === "string" ? r.art : "";
      let test = () => false, liste = [], name = "Reihe " + (idx + 1);
      if (art === "gerade") { test = (i) => i % 2 === 0; name = "gerade"; }
      else if (art === "ungerade") { test = (i) => i % 2 === 1; name = "ungerade"; }
      else if (art === "drei") { test = (i) => i % 3 === 0; name = "durch 3"; }
      else if (art === "alle") { test = () => true; name = "alle n"; }
      else if (art === "liste") { liste = indexList(r.liste, bis); test = (i) => liste.indexOf(i) >= 0; name = "Liste"; }
      else if (art === "mod") {
        const m = Math.round(num(r.m)), r1 = Math.round(num(r.r));
        if (Number.isFinite(m) && m >= 1) {
          const rest = (((Number.isFinite(r1) ? r1 : 0) % m) + m) % m;
          test = (i) => i % m === rest;
          name = "n mod " + m + " = " + rest;
        }
      }
      const has = [false], members = [];
      for (let i = 1; i <= bis; i++) {
        const on = !!test(i);
        has.push(on);
        if (on) members.push(i);
      }
      const own = typeof r.titel === "string" || typeof r.titel === "number" ? String(r.titel).trim() : "";
      return { titel: own || name, art, liste, has, members, top: 0, cellTop: 0 };
    });
  }

  LW.widget("index-raster", {
    mount(host, p, ctx) {
      const P = p && typeof p === "object" ? p : {};
      const b0 = Math.round(num(P.bis));
      const bis = Number.isFinite(b0) ? K.clamp(b0, 4, 24) : 12;
      const cw = W / bis;
      // 24 wide up to bis = 12 (cw = 30); narrower columns shrink the cell so that a mark's outline still encloses it
      const cellW = Math.min(24, cw - 6);
      const rows = makeRows(P.reihen, bis);
      let y = TOP;
      rows.forEach((row) => {
        row.top = y;
        row.cellTop = y + TITLE_H;
        y = row.cellTop + CELL_H + (row.art === "liste" ? POS_H : 0) + GAP;
      });
      const H = y + 2;   // the rows plus 2 above and 2 below: 154 for three plain rows
      const first = rows[0], last = rows[rows.length - 1];
      const cellsTop = first.cellTop, cellsBottom = last.cellTop + CELL_H;

      let mark = indexList(P.mark, bis);
      const ab = [threshold(P.ab0), threshold(P.ab1), threshold(P.ab2), threshold(P.ab3)];
      let abAlle = threshold(P.abAlle);
      let tap = null;      // {reihen} while a move is answered in the figure
      let locked = false;
      let hits = null;     // div.lw-raster-hits, only while tapping is on

      const wrap = LW.el("div", { class: "lw-raster-wrap" });
      host.appendChild(wrap);
      const svg = K.root(wrap, W, H, "");
      const g = K.svg("g", null, svg);

      /** First column of the band of row ri, from ab<ri> or abAlle (the smaller one if both are set); 0 = no band. */
      function bandStart(ri) {
        const row = rows[ri], n = ab[ri] || 0;
        let c = 0;
        if (n > 0) c = row.art === "liste" ? (row.liste[n - 1] || 0) : (n <= bis ? n : 0);
        if (abAlle > 0 && abAlle <= bis && (!c || abAlle < c)) c = abAlle;
        return c;
      }

      function describe() {
        const parts = ["Indizes 1 bis " + bis + "."];
        rows.forEach((row) => parts.push(plain(row.titel) + ": " + (row.members.length ? row.members.join(", ") : "keine") + "."));
        rows.forEach((row, ri) => {
          const c = bandStart(ri);
          if (c) parts.push(plain(row.titel) + " ab " + c + ".");
        });
        if (abAlle > 0 && abAlle <= bis) parts.push("Ab " + abAlle + " alle Reihen.");
        if (mark.length) parts.push("Markiert: " + mark.join(", ") + ".");
        return parts.join(" ");
      }

      function paint() {
        K.clear(g);
        // bands, behind everything: from the start column to bis, 2 inset from the column edges, 32 high around the
        // cell line, and a green line on the left edge over the cell height
        rows.forEach((row, ri) => {
          const c = bandStart(ri);
          if (!c) return;
          const x0 = (c - 1) * cw + 2;
          K.svg("rect", { x: x0, y: row.cellTop - 3, width: bis * cw - 2 - x0, height: CELL_H + 6, rx: 10, fill: BAND_FILL }, g);
          K.svg("line", { x1: x0, y1: row.cellTop, x2: x0, y2: row.cellTop + CELL_H, stroke: "var(--green-text)", "stroke-width": 2 }, g);
        });
        // abAlle: a line at the left edge of its column, from the top of the first title line to the bottom of the last cells
        if (abAlle > 0 && abAlle <= bis) {
          const xa = (abAlle - 1) * cw + 1;
          K.svg("line", { x1: xa, y1: first.top, x2: xa, y2: cellsBottom, stroke: "var(--green-text)", "stroke-width": 2 }, g);
        }
        // marks: one capsule per marked column through all rows, above the bands and below the cells
        mark.forEach((i) => {
          K.svg("rect", {
            x: (i - 1) * cw + 2, y: cellsTop - 4, width: cw - 4, height: cellsBottom - cellsTop + 8, rx: 10,
            fill: "var(--accent-soft)", stroke: "var(--accent-text)", "stroke-width": 2,
          }, g);
        });
        // rows: title, cells (a member is a rounded cell with its index, any other column a small dot), list positions
        const chosen = tap ? tap.reihen : [];
        rows.forEach((row, ri) => {
          const on = chosen.indexOf(ri) >= 0;
          const rg = K.svg("g", chosen.length && !on ? { opacity: 0.4 } : null, g);
          K.text(rg, 4, row.top + TITLE_H / 2, row.titel, on ? "lw-fig-strong" : "lw-fig-text", "start");
          const cy = row.cellTop + CELL_H / 2;
          for (let i = 1; i <= bis; i++) {
            const cx = (i - 0.5) * cw;
            if (row.has[i]) {
              K.svg("rect", { x: cx - cellW / 2, y: row.cellTop, width: cellW, height: CELL_H, rx: 7, fill: "var(--fill-2)" }, rg);
              K.text(rg, cx, cy, String(i), "lw-fig-strong", "middle");
            } else {
              K.svg("circle", { cx, cy, r: 1.6, fill: "var(--label-2)" }, rg);
            }
          }
          if (row.art === "liste") {
            row.liste.forEach((i, k) => K.text(rg, (i - 0.5) * cw, row.cellTop + CELL_H + POS_H / 2, "n" + sub(k + 1), "lw-fig-text", "middle"));
          }
        });
        svg.setAttribute("aria-label", describe());
        if (hits) Array.prototype.forEach.call(hits.children, (b, j) => b.setAttribute("aria-pressed", mark.indexOf(j + 1) >= 0 ? "true" : "false"));
      }

      // ---- tapping: one toggle button per column over the drawing, only while a move is answered in the figure

      function hitLabel(i) {
        const ins = rows.filter((row) => row.has[i]).map((row) => plain(row.titel));
        return "Index " + i + ", " + (ins.length ? "in " + joinDe(ins) : "in keiner Reihe");
      }
      function toggle(i) {
        if (locked) return;
        mark = mark.indexOf(i) >= 0 ? mark.filter((x) => x !== i) : mark.concat([i]).sort((a, b) => a - b);
        paint();
        if (ctx && typeof ctx.changed === "function") ctx.changed();
      }
      function openHits() {
        hits = LW.el("div", { class: "lw-raster-hits" });
        for (let i = 1; i <= bis; i++) {
          const b = LW.el("button", { type: "button", class: "lw-raster-hit", "aria-pressed": mark.indexOf(i) >= 0 ? "true" : "false", "aria-label": hitLabel(i) });
          b.style.left = ((i - 1) / bis) * 100 + "%";
          b.style.width = 100 / bis + "%";
          b.addEventListener("click", () => toggle(i));
          hits.appendChild(b);
        }
        wrap.appendChild(hits);
      }
      function closeHits() {
        if (hits && hits.parentNode) hits.parentNode.removeChild(hits);
        hits = null;
      }
      /** Row numbers: integers 0..rows-1, unique, in the given order (the order decides which row a detail names). */
      function rowList(v) {
        const out = [];
        (Array.isArray(v) ? v : []).forEach((x) => {
          const n = num(x);
          if (Number.isInteger(n) && n >= 0 && n < rows.length && out.indexOf(n) < 0) out.push(n);
        });
        return out;
      }

      function act(name, arg) {
        if (name !== "tippen") return;
        if (arg && typeof arg === "object" && !locked) {
          tap = { reihen: rowList(arg.reihen) };
          if (!hits) openHits();
        } else {
          tap = null;
          closeHits();
        }
        paint();
      }

      function check(goal) {
        const t = goal && typeof goal === "object" && goal.tippen && typeof goal.tippen === "object" ? goal.tippen : {};
        const ziel = indexList(t.ziel, bis);
        const reihen = rowList(t.reihen);
        if (!mark.length) return { invalid: true };
        const wrong = mark.filter((i) => ziel.indexOf(i) < 0);
        if (!wrong.length && mark.length === ziel.length) return { correct: true };
        if (wrong.length) {
          const i = wrong[0];
          const ri = reihen.find((r) => !rows[r].has[i]);
          if (ri == null) return { correct: false, detail: "Prüfe jede Markierung einzeln." };
          return { correct: false, detail: "»" + rows[ri].titel + "« enthält " + i + " nicht." };
        }
        const miss = ziel.length - mark.length;
        const where = joinDe(reihen.map((r) => "»" + rows[r].titel + "«"));
        const detail = miss === 1
          ? "Es fehlt noch ein Index" + (where ? ", der in " + where + " liegt." : ".")
          : "Es fehlen noch " + miss + " Indizes" + (where ? ", die in " + where + " liegen." : ".");
        return { correct: false, detail };
      }

      function lock() {
        locked = true;
        if (hits) Array.prototype.forEach.call(hits.children, (b) => { b.disabled = true; });
      }

      function getVar(name) {
        if (name === "mark") return mark.slice();
        if (name === "abAlle") return abAlle;
        if (typeof name === "string" && /^ab[0-3]$/.test(name)) return ab[+name.charAt(2)];
        return undefined;
      }
      function setVar(name, v) {
        if (name === "mark") mark = indexList(v, bis);
        else if (name === "abAlle") abAlle = threshold(v);
        else if (typeof name === "string" && /^ab[0-3]$/.test(name)) ab[+name.charAt(2)] = threshold(v);
        else return;
        paint();
      }

      paint();
      return { getVar, setVar, act, check, lock };
    },
  });
})();
