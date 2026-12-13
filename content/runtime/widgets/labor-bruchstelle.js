/* Bruchstellen-Labor: echte Daten über einem Modell, das nur einen Teil der Daten kennt.
 *
 *   bruchstelle   Die Modellgerade reißt dort, wo der Lernende den Riss hinsetzt: Griff auf der Zeitachse ziehen oder
 *                 antippen, Früher/Später, mit VoiceOver der Regler „Riss“. Die echte Bruchstelle bestimmt das Widget
 *                 selbst über eine Residuenschwelle, damit jede weitere Linse reiner Inhalt bleibt und keinen Code braucht.
 *     params: labels [..], values [..] (positiv bei log), log (true: Modell exponentiell, Achse in Zehnerpotenzen),
 *             fit {from, to} (Indizes, an die das Modell angepasst wird), threshold (|Residuum|, bei log in Zehnerpotenzen),
 *             unit, source, assumptions [Text, ...], assumptionsLabel, start (Startindex des Risses), xTicks [Index, ...],
 *             modelLabel (Beschriftung entlang der Modellgeraden), legend {data, runaway},
 *             bookColor (ersetzt die Farbe der davonlaufenden Punkte in beiden Erscheinungsbildern)
 *     scope:  bruch (markierter Index), auto (berechnete Bruchstelle, -1 wenn keine), annahme (gewählte Annahme, -1 keine),
 *             faktor (Daten geteilt durch Modell an der Markierung), q (Wachstumsfaktor des Modells je Schritt)
 *
 * Goals are expressions over the scope: goal.when; goal.hints [{when, text}] and goal.message with {expr} or {expr|digits}
 * placeholders, as in graph.js; goal.solve {annahme}. With assumptions, the step can be checked only once one is chosen.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;

  // Colors live in CSS, so the widget follows a change of appearance while the lesson is open.
  // The chart lets vertical swipes scroll the lesson; only the time axis and the mark take a drag (see the hit areas).
  const CSS =
    ".lw-bruch{--bruch-run:#7B6248}" +
    "@media (prefers-color-scheme: dark){.lw-bruch{--bruch-run:#9E7E5C}}" +
    ".lw-widget.lw-bruch svg{touch-action:pan-y}" +
    ".lw-widget.lw-bruch .w-btn{min-height:44px;min-width:44px}" +
    ".lw-widget.lw-bruch .w-btn:disabled:not(.on){opacity:.45;cursor:default}" +
    ".lw-bruch-legend{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin:2px 0 8px;font-size:0.82em;color:var(--label-2)}" +
    ".lw-bruch-legend .k{display:inline-flex;align-items:center;gap:6px}" +
    ".lw-bruch-legend [hidden]{display:none}" +
    ".lw-bruch-legend .d{flex:none;width:7px;height:7px;border-radius:50%;background:var(--label)}" +
    ".lw-bruch-legend .d.run{width:9px;height:9px;background:var(--bruch-run);box-shadow:0 0 0 3px color-mix(in srgb, var(--bruch-run) 22%, transparent)}" +
    ".lw-bruch-legend .axis{margin-left:auto}" +
    ".lw-bruch-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}";
  function ensureStyle() {
    if (document.getElementById("lw-bruch-style")) return;
    const st = document.createElement("style");
    st.id = "lw-bruch-style";
    st.textContent = CSS;
    document.head.append(st);
  }

  const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  const pow10 = (e) => "10" + String(e).split("").map((c) => SUP[c] || c).join("");

  /** Kompakte deutsche Zahl: 353.412, 4,6 Mio., 25,3 Mrd., 2,2 Bio. */
  function big(v) {
    const a = Math.abs(v);
    if (a >= 1e12) return K.fmt(v / 1e12, 1) + " Bio.";
    if (a >= 1e9) return K.fmt(v / 1e9, 1) + " Mrd.";
    if (a >= 1e6) return K.fmt(v / 1e6, 1) + " Mio.";
    return K.fmt(v, a < 10 ? 2 : 0);
  }

  function fit(xs, ys) {
    const n = xs.length;
    const mx = xs.reduce((s, x) => s + x, 0) / n, my = ys.reduce((s, y) => s + y, 0) / n;
    let sxy = 0, sxx = 0;
    for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
    const b = sxx ? sxy / sxx : 0;
    return { a: my - b * mx, b };
  }

  /** Fills {expr} and {expr|digits} outside formulas with formatted values from the scope (same syntax as graph.js). */
  function fillText(text, scope) {
    return String(text || "").split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/).map((part, i) => (i % 2 ? part
      : part.replace(/\{([^{}|]+)(?:\|(\d))?\}/g, (m, e, d) => {
        let v;
        try { v = LW.expr(e)(scope); } catch (err) { return m; }
        if (typeof v !== "number") return m;
        return isFinite(v) ? K.fmt(v, d != null ? +d : 2) : "–";
      }))).join("");
  }

  function checkGoal(goal, scope) {
    if (!goal || !goal.when) return { correct: true };
    let ok = false;
    try { ok = !!LW.expr(goal.when)(scope); } catch (e) { ok = false; }
    if (ok) return { correct: true };
    for (const h of goal.hints || []) {
      try { if (LW.expr(h.when)(scope)) return { correct: false, detail: fillText(h.text, scope) }; } catch (e) { /* ignore */ }
    }
    return { correct: false, detail: goal.message ? fillText(goal.message, scope) : null };
  }

  LW.widget("bruchstelle", {
    mount(host, p, ctx) {
      ensureStyle();
      host.classList.add("lw-bruch");
      if (p.bookColor) host.style.setProperty("--bruch-run", p.bookColor);

      const labels = p.labels || [];
      const values = p.values || [];
      const n = Math.min(labels.length, values.length);
      if (n < 4) throw new Error("Zu wenige Datenpunkte");
      const useLog = p.log !== false;
      const Y = values.slice(0, n).map((v) => (useLog ? Math.log10(v) : v));
      const f0 = (p.fit && p.fit.from) || 0, f1 = Math.min(n - 2, (p.fit && p.fit.to != null) ? p.fit.to : Math.floor(n / 2));
      const xsFit = [], ysFit = [];
      for (let i = f0; i <= f1; i++) { xsFit.push(i); ysFit.push(Y[i]); }
      const M = fit(xsFit, ysFit);
      const model = (i) => M.a + M.b * i;
      const thr = p.threshold != null ? p.threshold : 0.5;
      let auto = -1;
      for (let i = f1 + 1; i < n; i++) if (Math.abs(Y[i] - model(i)) > thr) { auto = i; break; }

      let bruch = K.clamp(p.start != null ? p.start : f1 + 1, f1 + 1, n - 1);
      let annahme = -1, revealed = false, locked = false;
      const RUN = "var(--bruch-run)";

      // ---------------------------------------------------------- geometry
      // The handle rides on the bottom grid line like a scrubber on a time axis, so it never covers the model line.
      const W = 360, H = 258, L0 = 38, R0 = W - 10, T0 = 30, B0 = 220;
      const ys = Y.concat([model(0), model(n - 1)]);
      let yMin = Math.floor(Math.min(...ys)), yMax = Math.ceil(Math.max(...ys));
      if (!useLog) { yMin = Math.min(...ys); yMax = Math.max(...ys); }
      const sx = K.scale(0, n - 1, L0, R0);
      const sy = K.scale(yMin, yMax, B0, T0);
      const svgLabel = (p.unit || "Daten") + ", " + (p.modelLabel || "Modell") + " und markierte Bruchstelle";
      const svg = K.root(host, W, H, svgLabel);
      const gGrid = K.svg("g", null, svg), gFit = K.svg("g", null, svg), gModel = K.svg("g", null, svg);
      const gPts = K.svg("g", null, svg), gMark = K.svg("g", null, svg);
      // Hit areas: a band along the time axis, where the handle sits, and a strip around the mark. 52 units stay
      // at least 44 pt where the chart is narrowest (about 308 pt for 360 units on an iPhone).
      const BAND = 26, STRIP = 52;
      const gHit = K.svg("g", { style: "cursor:ew-resize" }, svg);
      K.svg("rect", { x: L0 - 6, y: B0 - BAND, width: R0 - L0 + 12, height: 2 * BAND, fill: "transparent" }, gHit);
      const hitLine = K.svg("rect", { x: 0, y: 0, width: STRIP, height: B0 - BAND, fill: "transparent" }, gHit);

      // grid and axes (drawn once)
      const span = yMax - yMin;
      const step = useLog ? Math.max(1, Math.ceil(span / 4)) : null;
      const ticks = useLog ? [] : K.ticks(yMin, yMax, 4);
      if (useLog) for (let e = yMin; e <= yMax; e += step) ticks.push(e);
      ticks.forEach((t) => {
        K.svg("line", { x1: L0, x2: R0, y1: sy(t), y2: sy(t), class: "s-grid" }, gGrid);
        K.text(gGrid, L0 - 6, sy(t), useLog ? pow10(t) : K.fmt(t, 1), "s-text", "end");
      });
      (p.xTicks || [0, Math.floor((n - 1) / 2), n - 1]).forEach((i) => {
        if (i < 0 || i >= n) return;
        const anchor = i === 0 ? "start" : i === n - 1 ? "end" : "middle";
        K.text(gGrid, sx(i), B0 + 28, labels[i], "s-text", anchor);
      });
      // fit range band, and the model named along its own line inside the band, where the mark never goes
      K.svg("rect", { x: sx(f0) - 6, y: T0 - 4, width: sx(f1) - sx(f0) + 12, height: B0 - T0 + 8, rx: 10, fill: "var(--fill)" }, gFit);
      K.text(gFit, (sx(f0) + sx(f1)) / 2, T0 + 8, "angepasst", "s-text", "middle");
      if (p.modelLabel) {
        const lm = (f0 + f1) / 2;
        const ang = (Math.atan2(sy(model(lm + 1)) - sy(model(lm)), sx(lm + 1) - sx(lm)) * 180) / Math.PI;
        const lx = sx(lm), ly = sy(model(lm)) - 11;
        const ml = K.text(gFit, lx, ly, p.modelLabel, "s-text-strong", "middle");
        ml.setAttribute("transform", "rotate(" + ang.toFixed(2) + " " + lx.toFixed(1) + " " + ly.toFixed(1) + ")");
        // Text in the course color: the runtime's text variant stays readable in light and dark.
        ml.style.fill = "var(--accent-text, var(--accent))";
      }

      // VoiceOver: the chart is an image; this slider is the adjustable stand-in for the handle.
      // Keyboard users have Früher/Später, so the slider stays out of the tab order.
      const range = LW.el("input", { type: "range", class: "lw-bruch-sr", min: f1 + 1, max: n - 1, step: 1, value: bruch, tabindex: "-1", "aria-label": "Riss" });
      host.append(range);

      const lg = p.legend || {};
      const legend = LW.el("div", { class: "lw-bruch-legend" });
      const keyData = LW.el("span", { class: "k" });
      keyData.append(LW.el("span", { class: "d", "aria-hidden": "true" }), document.createTextNode(lg.data || "Daten"));
      const keyRun = LW.el("span", { class: "k" });
      keyRun.append(LW.el("span", { class: "d run", "aria-hidden": "true" }), document.createTextNode(lg.runaway || "läuft davon"));
      const axisNote = LW.el("span", { class: "axis", text: [p.unit, useLog ? "log. Achse" : ""].filter(Boolean).join(", ") });
      legend.append(keyData, keyRun, axisNote);
      host.append(legend);

      const ui = LW.el("div", { class: "w-row" });
      host.append(ui);
      const earlier = K.button(ui, "Früher", () => move(-1));
      const later = K.button(ui, "Später", () => move(1));
      earlier.setAttribute("aria-label", "Riss einen Monat früher");
      later.setAttribute("aria-label", "Riss einen Monat später");
      const out = K.readout(host);

      // The assumptions are one choice, so they are a radio group: VoiceOver announces the chosen one.
      const assumptions = p.assumptions || [];
      let radios = [];
      if (assumptions.length) {
        const title = p.assumptionsLabel || "Welche Annahme bricht dort?";
        const chipsHost = LW.el("div", { class: "lw-bruch-annahmen" });
        chipsHost.append(LW.el("div", { class: "lw-subtitle", style: "margin-top:12px;font-weight:600;color:var(--label)", "aria-hidden": "true", text: title }));
        const group = LW.el("div", { class: "w-btns", role: "radiogroup", "aria-label": title });
        radios = assumptions.map((t, i) => {
          const b = LW.el("button", { class: "w-btn", type: "button", role: "radio", "aria-checked": "false", text: t });
          b.addEventListener("click", () => choose(i));
          b.addEventListener("keydown", (e) => {
            const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
            if (!d || locked) return;
            e.preventDefault();
            const j = (i + d + assumptions.length) % assumptions.length;
            choose(j);
            radios[j].focus();
          });
          group.append(b);
          return b;
        });
        chipsHost.append(group);
        host.append(chipsHost);
      }
      if (p.source) host.append(LW.el("div", { class: "lw-subtitle", style: "margin-top:10px;font-size:0.82em", text: "Quelle: " + p.source }));

      // Checking needs both parts of the answer: the button stays off until an assumption is chosen,
      // so an unfinished answer never costs an attempt.
      const changed = () => { if (annahme >= 0 || !radios.length) ctx.changed(); };
      function choose(i) {
        if (locked || i === annahme) return;
        annahme = i;
        paint();
        ctx.changed();
      }
      function setBruch(i) {
        if (locked) return;
        const nb = K.clamp(i, f1 + 1, n - 1);
        if (nb !== bruch) { bruch = nb; paint(); changed(); }
      }
      const move = (d) => setBruch(bruch + d);
      range.addEventListener("input", () => {
        if (locked) { range.value = bruch; return; }
        setBruch(Math.round(+range.value));
      });

      // Pointer: a tap marks the month under the finger; a drag starts only once it is clearly sideways,
      // so a vertical swipe scrolls the lesson (the browser cancels the pointer) and leaves the mark where it is.
      let gesture = null;
      const monthAt = (e) => Math.round(sx.inv(K.point(svg, e).x));
      gHit.addEventListener("pointerdown", (e) => {
        if (locked || (e.pointerType === "mouse" && e.button !== 0)) return;
        gesture = { id: e.pointerId, x: e.clientX, dragging: false };
      });
      gHit.addEventListener("pointermove", (e) => {
        if (!gesture || e.pointerId !== gesture.id) return;
        if (!gesture.dragging) {
          if (Math.abs(e.clientX - gesture.x) < 6) return;
          gesture.dragging = true;
          try { gHit.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
        e.preventDefault();
        setBruch(monthAt(e));
      });
      gHit.addEventListener("pointerup", (e) => {
        if (gesture && e.pointerId === gesture.id) setBruch(monthAt(e));
        gesture = null;
      });
      gHit.addEventListener("pointercancel", () => { gesture = null; });

      function scope() {
        const faktor = useLog ? Math.pow(10, Y[bruch] - model(bruch)) : values[bruch] / (model(bruch) || 1);
        return { bruch, auto, annahme, faktor, q: useLog ? Math.pow(10, M.b) : M.b };
      }

      // ---------------------------------------------------------- paint
      function paint() {
        K.clear(gModel); K.clear(gPts); K.clear(gMark);
        const accent = "var(--accent)";
        const at = (i) => [sx(i), sy(model(i))];
        // The mark sits between the last trusted month and the marked one; where it crosses the model, the line cracks.
        const im = bruch - 0.5;
        const xm = sx(im), ym = sy(model(im));
        const [x0, y0] = at(0), [xa, ya] = at(im - 0.22);
        K.svg("line", { x1: x0, y1: y0, x2: xa, y2: ya, stroke: accent, "stroke-width": 3, "stroke-linecap": "round" }, gModel);
        const crack = [[1, -12], [-3, -6.5], [2.5, -2], [-2.5, 3], [2, 7.5], [-0.5, 12]];
        K.svg("polyline", { points: crack.map(([dx, dy]) => (xm + dx).toFixed(1) + "," + (ym + dy).toFixed(1)).join(" "),
          fill: "none", stroke: accent, "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }, gModel);
        if (im + 0.45 < n - 1) {
          const [xb, yb] = at(im + 0.45), [xe, ye] = at(n - 1);
          K.svg("line", { x1: xb, y1: yb, x2: xe, y2: ye, stroke: accent, "stroke-width": 2, "stroke-dasharray": "3 5", opacity: 0.5 }, gModel);
        }
        for (let i = 0; i < n; i++) {
          const runaway = revealed && auto >= 0 && i >= auto;
          if (runaway) K.svg("circle", { cx: sx(i), cy: sy(Y[i]), r: 9, fill: RUN, opacity: 0.18 }, gPts);
          K.svg("circle", { cx: sx(i), cy: sy(Y[i]), r: runaway ? 4.6 : 3.2, fill: runaway ? RUN : "var(--label)" }, gPts);
        }
        // mark: label pill on top, dashed line interrupted by the crack, handle on the time axis
        const dash = { stroke: "var(--label)", "stroke-width": 1.4, "stroke-dasharray": "4 4" };
        K.svg("line", Object.assign({ x1: xm, x2: xm, y1: T0 - 2, y2: ym - 16 }, dash), gMark);
        K.svg("line", Object.assign({ x1: xm, x2: xm, y1: ym + 16, y2: B0 }, dash), gMark);
        const lab = labels[bruch];
        const w = Math.max(52, lab.length * 8 + 20);
        const px = K.clamp(xm, w / 2 + 1, W - w / 2 - 1);
        K.svg("rect", { x: px - w / 2, y: 1, width: w, height: 22, rx: 11, fill: "var(--label)" }, gMark);
        const t = K.text(gMark, px, 12, lab, "s-text-strong");
        t.style.fill = "var(--card-solid)";
        const hy = B0 + 1;
        K.svg("circle", { cx: xm, cy: hy, r: 13, fill: "var(--card-solid)", stroke: "var(--label)", "stroke-width": 1.4 }, gMark);
        K.svg("path", { d: `M${xm - 3},${hy - 4} l-4,4 l4,4 M${xm + 3},${hy - 4} l4,4 l-4,4`, fill: "none", stroke: "var(--label)", "stroke-width": 1.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, gMark);
        hitLine.setAttribute("x", (xm - STRIP / 2).toFixed(1));

        const S = scope();
        const fk = S.faktor < 10 ? K.fmt(S.faktor, 1) : S.faktor < 1000 ? K.fmt(S.faktor, 0) : big(S.faktor);
        const shownAuto = revealed && auto >= 0;
        out.set("Riss bei <b>" + LW.esc(lab) + "</b>: Daten " + big(values[bruch]) + ", Modell " + big(useLog ? Math.pow(10, model(bruch)) : model(bruch)) +
          ", Faktor <b>" + fk + "</b>" + (shownAuto ? " · Bruch laut Schwelle: <b>" + LW.esc(labels[auto]) + "</b>" : ""));
        svg.setAttribute("aria-label", svgLabel + ": Riss bei " + lab + ", Faktor " + fk + (shownAuto ? ", Bruch laut Schwelle bei " + labels[auto] : ""));
        range.value = bruch;
        range.setAttribute("aria-valuetext", lab + ", Faktor " + fk);
        range.disabled = locked;
        keyRun.hidden = !shownAuto;
        radios.forEach((b, i) => {
          const on = i === annahme;
          b.classList.toggle("on", on);
          b.setAttribute("aria-checked", String(on));
          b.disabled = locked;
          b.tabIndex = (annahme < 0 ? i === 0 : on) ? 0 : -1;
        });
        earlier.disabled = locked || bruch <= f1 + 1;
        later.disabled = locked || bruch >= n - 1;
        return S;
      }
      paint();

      return {
        // No side effects: the runtime may evaluate goals while the learner works; lock() uncovers the break.
        check(goal) { return checkGoal(goal, scope()); },
        solve(goal) {
          if (auto >= 0) bruch = auto;
          annahme = goal && goal.solve && goal.solve.annahme != null ? goal.solve.annahme : annahme;
          revealed = true;
          paint();
        },
        lock() { locked = true; revealed = true; gesture = null; paint(); },
        shown() { paint(); },
      };
    },
  });
})();
