/* Controversy map: the positions of a scholarly debate and the evidence for and against them.
 *
 *   kontroverse: positions side by side at the top, evidence cards below. A card can support (+) or speak against (−) a
 *     position, or say nothing about it. Each position shows its balance.
 *     free mode: the cards show their relations; tap a card for the reason.
 *     task mode (params.task): the learner marks the relations. A position chip on a card cycles + (stützt), − (spricht
 *     dagegen) and empty. After checking, right cards turn green, wrong ones red, and the reasons open.
 *     params: title, positions [{id, name, short, who, md}], evidence [{id, md, kind, rel: {positionId: 1 | -1}, why}],
 *             task, show (evidence ids to use), marks {cardId: {positionId: 1 | -1}} (start marks in task mode)
 *     scope:  right (cards marked exactly as their relations), total, marked (cards with a mark), done (1 if all right)
 *   kind is one of sprache, archaeologie, genetik, datierung, texte, theorie, daten, experiment, or free text.
 */
(function () {
  "use strict";
  const LW = window.LW;
  const K = LW.kit;
  const KIND = { sprache: "Sprache", archaeologie: "Archäologie", genetik: "Genetik", datierung: "Datierung", texte: "Texte",
    theorie: "Theorie", daten: "Daten", experiment: "Experiment", isotope: "Isotope" };
  const COLORS = ["var(--blue)", "var(--orange)", "var(--green)", "var(--red)", "var(--teal)"];

  LW.widget("kontroverse", {
    mount(host, p, ctx) {
      const pos = p.positions || [];
      const ev = (p.evidence || []).filter((e) => !p.show || p.show.includes(e.id));
      const task = !!p.task;
      const marks = new Map(ev.map((e) => [e.id, {}]));
      if (task && p.marks) Object.keys(p.marks).forEach((k) => { if (marks.has(k)) marks.set(k, Object.assign({}, p.marks[k])); });
      let open = null, judged = false, locked = false;
      host.classList.add("lw-kv");
      if (p.title) host.append(LW.el("div", { class: "lw-kv-title", text: p.title }));
      const head = LW.el("div", { class: "lw-kv-pos" });
      host.append(head);
      const bal = pos.map((q, i) => {
        const card = LW.el("div", { class: "lw-kv-p" });
        card.style.setProperty("--pc", COLORS[i % COLORS.length]);
        card.append(LW.el("div", { class: "lw-kv-pname", text: q.name }));
        if (q.who) card.append(LW.el("div", { class: "lw-kv-pwho", text: q.who }));
        if (q.md) card.append(LW.el("div", { class: "lw-kv-pmd lw-md", html: LW.md(q.md) }));
        const b = LW.el("div", { class: "lw-kv-bal" });
        card.append(b);
        head.append(card);
        return b;
      });
      if (task) host.append(LW.el("div", { class: "lw-kv-help", text: "Tippe bei jedem Beleg auf eine Position: einmal für »stützt«, zweimal für »spricht dagegen«, dreimal zum Löschen." }));
      const list = LW.el("div", { class: "lw-kv-list" });
      host.append(list);
      const relOf = (e) => (task ? marks.get(e.id) : e.rel || {});
      const exact = (e) => {
        const m = marks.get(e.id), r = e.rel || {};
        return pos.every((q) => (m[q.id] || 0) === (r[q.id] || 0));
      };
      function scope() {
        let right = 0, marked = 0;
        ev.forEach((e) => { if (exact(e)) right++; if (Object.keys(marks.get(e.id)).length) marked++; });
        return { right, total: ev.length, marked, done: right === ev.length ? 1 : 0 };
      }
      function paint() {
        list.innerHTML = "";
        ev.forEach((e) => {
          const r = relOf(e);
          const state = task && judged ? (exact(e) ? " ok" : " no") : "";
          const c = LW.el("div", { class: "lw-kv-card" + state + (open === e.id ? " open" : "") });
          const top = LW.el("button", { type: "button", class: "lw-kv-text", "aria-expanded": String(open === e.id) });
          if (e.kind) top.append(LW.el("span", { class: "lw-kv-kind", text: KIND[e.kind] || e.kind }));
          top.append(LW.el("span", { class: "lw-kv-md lw-md", html: LW.md(e.md) }));
          top.addEventListener("click", () => { open = open === e.id ? null : e.id; paint(); });
          c.append(top);
          const row = LW.el("div", { class: "lw-kv-marks" });
          pos.forEach((q, i) => {
            const v = r[q.id] || 0;
            const b = LW.el("button", { type: "button", class: "lw-kv-m" + (v > 0 ? " plus" : v < 0 ? " minus" : ""),
              "aria-label": (q.short || q.name) + ": " + (v > 0 ? "stützt" : v < 0 ? "spricht dagegen" : "keine Aussage") });
            b.style.setProperty("--pc", COLORS[i % COLORS.length]);
            b.append(LW.el("span", { class: "sym", text: v > 0 ? "+" : v < 0 ? "−" : "·" }), LW.el("span", { class: "nm", text: q.short || q.name }));
            if (task && !locked) {
              b.addEventListener("click", () => {
                const m = marks.get(e.id), nv = v === 0 ? 1 : v === 1 ? -1 : 0;
                if (nv) m[q.id] = nv; else delete m[q.id];
                judged = false;
                paint();
                ctx.changed();
              });
            } else b.disabled = true;
            row.append(b);
          });
          c.append(row);
          // reasons: always in free mode, in task mode only after checking
          if (open === e.id && e.why && (!task || judged || locked)) c.append(LW.el("div", { class: "lw-kv-why lw-md", html: LW.md(e.why) }));
          list.append(c);
        });
        pos.forEach((q, i) => {
          let plus = 0, minus = 0;
          ev.forEach((e) => { const v = relOf(e)[q.id] || 0; if (v > 0) plus++; if (v < 0) minus++; });
          bal[i].innerHTML = '<span class="plus">+' + plus + '</span> <span class="minus">−' + minus + "</span>";
        });
      }
      paint();
      return {
        check(goal) {
          const sc = scope();
          // the live goal list asks with single conditions; only the real check (the whole goal) marks the cards
          const real = !goal || !goal.when || Array.isArray(goal.list) || goal.message != null;
          if (task && real) { judged = true; paint(); }
          if (goal && goal.when) {
            let ok = false;
            try { ok = !!LW.expr(goal.when)(sc); } catch (err) { ok = false; }
            return ok ? { correct: true } : { correct: false, detail: goal.message || (sc.total - sc.right) + (sc.total - sc.right === 1 ? " Beleg ist" : " Belege sind") + " noch nicht richtig markiert. Tippe auf einen rot umrandeten Beleg für die Begründung." };
          }
          return { correct: sc.done === 1 };
        },
        solve() { ev.forEach((e) => marks.set(e.id, Object.assign({}, e.rel || {}))); judged = true; paint(); },
        getVar: (k) => scope()[k],
        lock() { locked = true; paint(); },
      };
    },
  });
})();
