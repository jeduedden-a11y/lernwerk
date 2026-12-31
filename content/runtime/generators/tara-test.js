/* TARA at test level (level 3), above it (level 4) and well above it (level 5, "Meister"). Replaces the short tasks of
   tara.js on these levels. Further passages, forms and templates stand in tara-mehr.js.
   Critical Thinking: the long passages of tara-texte.js, a guard against meeting a passage twice in a short time,
   and arguments matched by their logical form. Problem Solving: templates with new numbers every time; every answer
   is computed or found by going through all cases, stems of the length used in the test, with tables, charts and
   drawings. Options with numbers stand in ascending order, as in the test. */
(function () {
  "use strict";
  const LW = window.LW;

  Object.assign(LW.glossary, {
    "saplings": "junge Bäume", "hearths": "Feuerstellen", "reservoir": "Stausee", "reservoirs": "Stauseen", "allotment": "Schrebergarten",
    "lease": "Mietvertrag", "sleeper": "Nachtzug", "dissent": "Widerspruch", "unanimous": "einstimmig",
    "unanimously": "einstimmig", "unanimity": "Einstimmigkeit", "deposit": "Kaution, Anzahlung", "strandings": "Strandungen",
    "stranded": "gestrandet", "hops": "Hopfen", "breweries": "Brauereien", "oddity": "Kuriosität", "anaesthetic": "Narkose",
    "tills": "Kassen", "cashiers": "Kassenkräfte", "burglaries": "Einbrüche", "burglars": "Einbrecher", "lots": "Lose",
    "exemptions": "Ausnahmen, Befreiungen", "punctual": "pünktlich", "plague": "Pest", "ore": "Erz", "net": "Netz (einer Figur)",
    "icing": "Zuckerguss", "ice": "Eis; (Kuchen) glasieren", "crossing": "Überfahrt", "standing charge": "Grundpreis",
    "puncture": "Reifenpanne", "counters": "Spielmarken", "verdict": "Urteil", "jury": "Geschworene",
  });

  // ================================================================ Critical Thinking
  const STEM = {
    c: "Which one of the following best expresses the main conclusion of the above argument?",
    d: "Which one of the following can be drawn as a conclusion from the above passage?",
    a: "Which one of the following is an underlying assumption of the above argument?",
    w: "Which one of the following, if true, most weakens the above argument?",
    s: "Which one of the following, if true, most strengthens the above argument?",
    f: "Which one of the following best expresses the flaw in the above argument?",
    m: "Which one of the following most closely parallels the reasoning used in the above argument?",
    r: "Which one of the following best illustrates the principle used in the above argument?",
  };
  const LABEL = {
    c: "Main Conclusion", d: "Drawing a Conclusion", a: "Assumption", w: "Additional Evidence", s: "Additional Evidence",
    f: "Reasoning Errors", m: "Matching Arguments", r: "Applying Principles",
    relevant: "Relevant Selection", procedures: "Finding Procedures", similarity: "Identifying Similarity",
  };

  // the passages met last, so that a text does not come back with another question a day later
  const KEY = "lw.tara.texte", KEEP = 36;
  let met = null;
  function metList() {
    if (met) return met;
    try { met = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { met = []; }
    if (!Array.isArray(met)) met = [];
    return met;
  }
  function meet(id) {
    met = metList().filter((x) => x !== id).concat(id).slice(-KEEP);
    try { localStorage.setItem(KEY, JSON.stringify(met)); } catch (e) { /* memory only */ }
  }
  const idOf = (t) => LW.hash(t.p);

  function text(kinds) {
    return (level, G, params) => {
      const only = params && params.art ? [params.art] : kinds;
      const all = [];
      for (const t of LW.taraTexte) for (const k of only) if (t[k]) all.push({ t, k, x: t[k], l: t[k].l || 3 });
      // the test level takes its own passages; the levels above mostly theirs, one in four from the level below
      const top = Math.max(3, Math.min(level, Math.max(...all.map((q) => q.l))));
      let pool = all.filter((q) => q.l === top);
      const old = metList();
      const fresh = (list) => list.filter((q) => !old.includes(idOf(q.t)));
      if (top >= 4 && (G.chance(0.25) || !fresh(pool).length)) pool = all.filter((q) => q.l === top - 1);
      if (fresh(pool).length) pool = fresh(pool);
      else pool = pool.slice().sort((p, q) => old.indexOf(idOf(p.t)) - old.indexOf(idOf(q.t))).slice(0, 3); // the ones met longest ago
      const q = G.pick(pool);
      meet(idOf(q.t));
      return {
        type: "choice", lang: "en", label: LABEL[q.k], vorlage: "text." + idOf(q.t),
        md: "> " + q.t.p + "\n\n**" + STEM[q.k] + "**",
        options: q.x.o.map((o, i) => ({ md: o, correct: i === 0 })),
        explain: q.x.e,
      };
    };
  }

  function matching(level, G) {
    const F = LW.taraFormen, keys = Object.keys(F);
    // the four conditional forms are the ones that are easily confused: every second task is about one of them
    const cond = keys.filter((k) => F[k].fam === "wenn");
    const k = G.chance(level >= 5 ? 0.75 : level >= 4 ? 0.65 : 0.45) ? G.pick(cond) : G.pick(keys.filter((x) => !cond.includes(x)));
    const say = (key, avoid) => {
      const tricky = F[key].t || [];
      const from = level >= 4 && tricky.length && G.chance(level >= 5 ? 0.85 : 0.6) ? tricky : F[key].n;
      const free = from.filter((x) => !avoid.includes(x));
      return G.pick(free.length ? free : F[key].n.filter((x) => !avoid.includes(x)));
    };
    const stem = say(k, []);
    const right = say(k, [stem]);
    const rest = G.shuffle(keys.filter((x) => x !== k));
    const near = rest.filter((x) => F[x].fam === "wenn");
    // at least two options look like conditionals, so that the wording alone gives nothing away
    const others = near.slice(0, F[k].fam === "wenn" ? 3 : 2).concat(rest.filter((x) => F[x].fam !== "wenn")).slice(0, 4);
    return {
      type: "choice", lang: "en", label: LABEL.m, vorlage: "form." + k,
      md: "> " + stem + "\n\n**" + STEM.m + "**",
      options: [{ md: right, correct: true }].concat(others.map((x) => ({ md: say(x, []), why: "Form: " + F[x].de + "." }))),
      explain: "Ersetze die Sätze durch Buchstaben: **" + F[k].de + "**. Nur eine Option hat denselben Aufbau. Thema und Stimmigkeit des Inhalts spielen keine Rolle; auch ein Fehlschluss muss mit demselben Fehlschluss verglichen werden.",
    };
  }

  // ---------------------------------------------------------------- Drawing a Conclusion with numbers
  function schnittmenge(level, G) {
    const S = G.pick([
      { who: "members", where: "The Riverside leisure centre", a: "use the pool", b: "take part in a class", x: "a new café", intro: "has asked every one of its members how they use the building" },
      { who: "households", where: "The village of Compton Dean", a: "have solar panels on the roof", b: "own an electric car", x: "a faster internet connection", intro: "has asked every one of its households about energy and travel" },
      { who: "students", where: "Larkfield College", a: "come to college by bus", b: "eat in the canteen", x: "longer opening hours of the library", intro: "has asked every one of its students about their daily routine" },
    ]);
    const n = G.pick([200, 300, 400, 500]);
    const pa = G.pick([60, 65, 70, 75, 80]), pb = G.pick([45, 50, 55, 60, 65]);
    const both = pa + pb - 100;
    if (both < 10 || pa === pb) return schnittmenge(level, G);
    const pc = G.pick([20, 30, 40]);
    const min = (n * both) / 100;
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    return {
      type: "choice", lang: "en", label: LABEL.d,
      md: "> " + S.where + " " + S.intro + ". All " + n + " of them answered. Of the " + S.who + ", " + pa + " per cent " + S.a + " and " + pb + " per cent " + S.b + ". " +
        "The two groups were asked about separately, and the report does not say how far they overlap; its author regrets this, because the question has come up several times since. " +
        cap(String(pc)) + " per cent of the " + S.who + " would like to have " + S.x + ", and most of these would even pay something for it. " +
        "The figures have hardly changed since the last survey three years ago, when only about half of the " + S.who + " answered. The next survey is planned for the year after next.\n\n**" + STEM.d + "**",
      options: [
        { md: "At least " + min + " of the " + S.who + " " + S.a + " and also " + S.b + ".", correct: true },
        { md: "Exactly " + Math.round((n * pa * pb) / 10000) + " of the " + S.who + " " + S.a + " and also " + S.b + ".", why: "Multiplizieren dürfte man die Anteile nur, wenn beides unabhängig voneinander wäre, und auch dann nicht mit »exactly«." },
        { md: "Some of the " + S.who + " neither " + S.a + " nor " + S.b + ".", why: "Möglich, aber nicht sicher: Zusammen sind es mehr als 100 Prozent, es könnte also jeder in mindestens einer Gruppe sein." },
        { md: "Most of the " + S.who + " who " + S.a + " would like to have " + S.x + ".", why: "Wie sich die Wünsche auf die Gruppen verteilen, steht nicht im Text." },
        { md: "The share of the " + S.who + " who " + S.b + " has risen since the last survey.", why: "Im Text steht, dass sich die Zahlen kaum geändert haben." },
      ],
      explain: "Beide Gruppen zusammen ergeben " + pa + " % + " + pb + " % = " + (pa + pb) + " %. Was über 100 % hinausgeht, muss doppelt gezählt sein: mindestens **" + both + " %**, also " + min + " von " + n + ". Genau kennt man die Überschneidung nicht, nur ihre Untergrenze.",
    };
  }

  function anteile(level, G) {
    const S = G.pick([
      { thing: "tea", unit: "cups of tea", place: "The railway café at Holme Junction", other: "coffee" },
      { thing: "paperbacks", unit: "paperbacks", place: "The bookshop in Quay Street", other: "hardbacks" },
      { thing: "rye bread", unit: "loaves of rye bread", place: "The bakery on Station Road", other: "white bread" },
    ]);
    for (let i = 0; i < 200; i++) {
      const a = G.pick([20, 25, 30, 40, 50]), b = G.pick([15, 20, 24, 25, 30, 40]), g = G.pick([20, 25, 50, 60, 100]);
      if (b >= a) continue;
      const now = (b * (100 + g)) / 100; // against a base of 100
      if (Math.abs(now - a) < 2 || Math.abs(now - a) / a < 0.08) continue;
      const more = now > a;
      const pct = (v) => v + " per cent";
      const rest0 = 100 - a, rest1 = ((100 - b) * (100 + g)) / 100;
      return {
        type: "choice", lang: "en", label: LABEL.d,
        md: "> " + S.place + " has compared its sales in the past year with those of five years ago. At that time, " + S.thing + " made up " + pct(a) + " of all the items that were sold; now the figure is only " + pct(b) + ". " +
          "The manager blames the weather, whereas the staff blame the price, which has gone up twice. In the same five years, however, the total number of items sold has risen by " + pct(g) + (g === 100 ? ", in other words it has doubled" : "") + ". " +
          "Most of the new customers come in the morning, when there is little time to choose. A second shop is to be opened next spring, and the manager is thinking of leaving " + S.thing + " off the list there.\n\n**" + STEM.d + "**",
        options: [
          { md: (more ? "More " : "Fewer ") + S.unit + " were sold in the past year than five years ago.", correct: true },
          { md: (more ? "Fewer " : "More ") + S.unit + " were sold in the past year than five years ago.", why: "Rechne mit 100 verkauften Artikeln vor fünf Jahren: " + a + " damals, " + String(now).replace(".", ",") + " heute." },
          { md: "Sales of " + S.thing + " have changed because the price has gone up twice.", why: "Das ist die Vermutung der Belegschaft, kein Schluss aus den Zahlen." },
          { md: "Most of the new customers do not buy any " + S.thing + ".", why: "Über die Einkäufe der neuen Kundschaft sagt der Text nichts." },
          { md: "The second shop will sell more items than the first if it leaves " + S.thing + " off the list.", why: "Über den künftigen Absatz lässt sich nichts folgern." },
        ],
        explain: "Anteil und Anzahl trennen: Setze die frühere Gesamtzahl auf 100. Damals waren es **" + a + "**, heute sind es " + b + " % von " + (100 + g) + ", also **" + String(now).replace(".", ",") + "**. Der Anteil ist gesunken, die Anzahl ist " + (more ? "trotzdem gestiegen" : "ebenfalls gesunken") + ". (Alles Übrige stieg von " + rest0 + " auf " + String(rest1).replace(".", ",") + ".)",
      };
    }
    return schnittmenge(level, G);
  }

  // ================================================================ Problem Solving: helpers
  const money = (p) => { const r = Math.round(p); return r > 0 && r < 100 ? r + "p" : "£" + (r % 100 ? (r / 100).toFixed(2) : String(r / 100)); };
  const clock = (t) => { const m = ((Math.round(t) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const dur = (m) => (m < 60 ? m + " minutes" : Math.floor(m / 60) + (m < 120 ? " hour" : " hours") + (m % 60 ? " " + (m % 60) + " minutes" : ""));
  const de = (x) => String(x).replace(".", ",");
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const uniq = (a) => a.filter((x, i) => a.indexOf(x) === i);
  const table = (head, rows) => "| " + head.join(" | ") + " |\n|" + head.map(() => "---").join("|") + "|\n" + rows.map((r) => "| " + r.join(" | ") + " |").join("\n");
  const PEOPLE = [["Asha", "she", "her"], ["Ben", "he", "his"], ["Carla", "she", "her"], ["Dev", "he", "his"], ["Elif", "she", "her"], ["Finn", "he", "his"], ["Grace", "she", "her"], ["Hugo", "he", "his"], ["Ines", "she", "her"], ["Jonas", "he", "his"], ["Kemi", "she", "her"], ["Leo", "he", "his"], ["Maya", "she", "her"], ["Omar", "he", "his"], ["Priya", "she", "her"], ["Sami", "he", "his"]];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map((r) => [x].concat(r))));

  /** Repeats a draw until it returns a task; the random numbers go on, so every try is a new one. */
  const until = (f, n) => (level, G, params) => {
    for (let i = 0; i < (n || 400); i++) { const r = f(level, G, params); if (r) return r; }
    throw new Error("Vorlage findet keine Aufgabe: " + f.name);
  };

  /** Options with numbers in ascending order: the right value, the mistakes that suggest themselves, then neighbours. */
  function num(type, md, right, traps, fmt, step, explain, G, extra) {
    const o = Object.assign({ min: 1 }, extra && extra.range);
    const ok = (v) => typeof v === "number" && isFinite(v) && v >= o.min && (o.max == null || v <= o.max) && Math.abs(v - Math.round(v)) < 1e-9 && fmt(v) !== fmt(right);
    const t = uniq(traps.map((v) => Math.round(v * 1000) / 1000)).filter(ok);
    // in ascending order the place of the right answer would give it away if the traps all lay on one side:
    // draw its rank first, then fill both sides, the most tempting mistake always being among the options
    const side = (low) => {
      const own = t.filter((v) => (low ? v < right : v > right)), first = own.filter((v) => v === t[0] || v === t[1]);
      const more = G.shuffle(own.filter((v) => !first.includes(v))), near = [];
      for (let k = 1; k < 9; k++) near.push(right + (low ? -k : k) * step);
      const list = [];
      for (const v of first.concat(more, G.shuffle(near.slice(0, 4)), near.slice(4))) if (ok(v) && !list.some((w) => fmt(w) === fmt(v))) list.push(v);
      return list;
    };
    const lower = side(true), upper = side(false);
    const from = t.length && t[0] < right ? 1 : 0, to = t.length && t[0] > right ? 3 : 4;
    const ranks = []; for (let r = from; r <= to; r++) if (lower.length >= r && upper.length >= 4 - r) ranks.push(r);
    if (!ranks.length) return null;
    const rank = G.pick(ranks), out = lower.slice(0, rank).concat(upper.slice(0, 4 - rank));
    const all = [right].concat(out).sort((a, b) => a - b);
    const x = Object.assign({}, extra); delete x.range;
    return Object.assign({
      type: "choice", lang: "en", label: LABEL[type], md, shuffle: false,
      options: all.map((v) => ({ md: fmt(v), correct: v === right })), explain,
    }, x);
  }
  /** Options as words or drawings: { md, svg? } or strings, the first one is right. keep: leave the order as it is. */
  function pickOne(type, md, right, wrong, explain, extra) {
    const s = (x) => (typeof x === "string" ? { md: x } : x);
    const list = [Object.assign({ correct: true }, s(right))].concat(wrong.map(s));
    if (list.length !== 5 || new Set(list.map((x) => x.md)).size !== 5) return null;
    return Object.assign({ type: "choice", lang: "en", label: LABEL[type], md, options: list, explain }, extra || {});
  }
  function inOrder(type, md, names, right, explain, extra) {
    return Object.assign({ type: "choice", lang: "en", label: LABEL[type], md, shuffle: false, options: names.map((n) => ({ md: n, correct: n === right })), explain }, extra || {});
  }

  // drawings: currentColor follows light and dark mode
  const svg = (w, h, body, width, label) => '<svg viewBox="0 0 ' + w + " " + h + '" style="display:block;width:100%;max-width:' + (width || w) + 'px;height:auto;margin:4px auto" role="img" aria-label="' + (label || "") + '">' + body + "</svg>";
  const FILL = ["var(--accent)", "var(--orange)", "var(--green)", "var(--blue)"];

  // ================================================================ Relevant Selection
  const DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  function hotel(level, G) {
    const wd = 100 * G.pick([60, 70, 80, 90, 100]), we = wd + 100 * G.pick([20, 30, 40]);
    const bf = 100 * G.pick([8, 9, 11, 12]);
    const nights = level >= 4 ? G.int(6, 9) : G.int(4, 6);
    const start = G.int(0, 6);
    const early = G.chance(0.6), long = G.pick([15, 20]), min = G.pick([5, 6, 7]);
    const days = Array.from({ length: nights }, (_, i) => (start + i) % 7);
    const cheap = days.filter((d) => d !== 4 && d !== 5).length;
    const base = sum(days.map((d) => (d === 4 || d === 5 ? we : wd)));
    const offers = [{ n: "no offer", c: base, t: "ohne Angebot" }];
    if (cheap >= 4) offers.push({ n: "mid", c: base - wd, t: "Midweek (eine Nacht frei)" });
    if (nights >= min) offers.push({ n: "long", c: (base * (100 - long)) / 100, t: "Long stay (−" + long + " %)" });
    if (early) offers.push({ n: "early", c: base * 0.9, t: "Early bird (−10 %)" });
    if (offers.length < (level >= 4 ? 4 : 3)) return null;
    const costs = offers.map((o) => o.c), best = Math.min(...costs);
    if (costs.filter((c) => c === best).length > 1 || best === base) return null;
    const bfs = 2 * nights * bf, right = best + bfs;
    const [n, , his] = G.pick(PEOPLE);
    const weeks = early ? G.pick([5, 6, 8]) : G.pick([2, 3]);
    const combo = offers.slice(1).reduce((c, o) => c - (base - o.c), base);
    const md = "The Harbour Hotel charges " + money(wd) + " per night for a double room from Sunday to Thursday and " + money(we) + " on Fridays and Saturdays. Breakfast costs " + money(bf) + " per person per day. There are three special offers for the price of the room, but only one of them can be used for each booking:\n\n" +
      "- **Midweek:** one of the cheaper nights is free if at least four of the nights are from Sunday to Thursday\n- **Long stay:** " + long + "% off for stays of " + min + " nights or more\n- **Early bird:** 10% off for bookings made at least 30 days in advance\n\n" +
      n + " and " + his + " mother want to share a double room for " + nights + " nights. They are going to arrive on a " + DAY[start] + " in " + weeks + " weeks' time and want to have breakfast after every night.\n\n**What is the least they will have to pay?**";
    return num("relevant", md, right, offers.filter((o) => o.c !== best).map((o) => o.c + bfs).concat([best + bfs / 2, best, combo + bfs, ((base + bfs) * 0.9)]), money, 500,
      "Nächte: " + cheap + " × " + money(wd) + " + " + (nights - cheap) + " × " + money(we) + " = " + money(base) + ". Angebote: " + offers.slice(1).map((o) => o.t + " → " + money(o.c)).join("; ") + ". Am günstigsten " + money(best) + ". Dazu Frühstück 2 × " + nights + " × " + money(bf) + " = " + money(bfs) + " (kein Rabatt). Zusammen **" + money(right) + "**.", G);
  }

  function regal(level, G) {
    const NAMES = ["Alba", "Brio", "Cora", "Dune", "Etna", "Faro", "Gala"], COL = ["white", "grey", "blue"];
    const boxes = NAMES.map((n) => ({ n, w: G.pick([28, 32, 35, 38, 40, 42, 45, 48]), h: G.pick([26, 28, 30, 32, 36, 38]), max: G.int(5, 14), c: G.pick(COL), p: 50 * G.int(9, 30) }));
    const W = G.pick([74, 78, 80, 84]), H = 34, load = G.pick([16, 18, 20]);
    const pairs = [];
    for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
      const a = boxes[i], b = boxes[j], bad = [];
      if (a.w + b.w > W) bad.push("zu breit");
      if (a.h > H || b.h > H) bad.push("zu hoch");
      if (a.max + b.max < load) bad.push("trägt zu wenig");
      if (level >= 4 && a.c !== b.c) bad.push("verschiedene Farben");
      pairs.push({ a, b, bad, p: a.p + b.p });
    }
    pairs.sort((x, y) => x.p - y.p);
    const ok = pairs.filter((x) => !x.bad.length);
    if (!ok.length || (ok[1] && ok[1].p === ok[0].p)) return null;
    const best = ok[0], before = pairs.filter((x) => x.p < best.p);
    if (before.length < 4 || before.length > 14 || uniq(before.flatMap((x) => x.bad)).length < (level >= 4 ? 4 : 3) || !before.some((x) => x.bad.length === 1)) return null;
    const [n, she, her] = G.pick(PEOPLE);
    const single = before.filter((x) => x.bad.length === 1).slice(-3);
    const md = n + " wants to put two different storage boxes side by side on a shelf that is " + W + " cm wide. The space above the shelf is " + H + " cm high. Together the two boxes must be able to hold at least " + load + " kg of " + her + " books." +
      (level >= 4 ? " " + cap(she) + " would also like them to have the same colour." : " " + cap(she) + " does not mind which colours they have.") + " The shop has seven models:\n\n" +
      table(["Model", "Width (cm)", "Height (cm)", "Holds up to (kg)", "Colour", "Price"], boxes.map((b) => [b.n, b.w, b.h, b.max, b.c, money(b.p)])) +
      "\n\n**What is the lowest price for which " + she + " can get two suitable boxes?**";
    return num("relevant", md, best.p, single.map((x) => x.p).reverse().concat(ok.slice(1, 4).map((x) => x.p), before.slice(0, 2).map((x) => x.p)), money, 50,
      "Zuerst aussortieren: höher als " + H + " cm " + (boxes.filter((b) => b.h > H).length ? "sind " + boxes.filter((b) => b.h > H).map((b) => b.n).join(", ") : "ist kein Modell") + ". Unter den übrigen Paaren zählen Breite (höchstens " + W + " cm) und Tragkraft (mindestens " + load + " kg)" + (level >= 4 ? " und gleiche Farbe" : "") +
      ". Am günstigsten passt **" + best.a.n + " + " + best.b.n + "**: " + (best.a.w + best.b.w) + " cm, " + (best.a.max + best.b.max) + " kg, **" + money(best.p) + "**. Billiger, aber ungeeignet ist etwa " + single.slice(-1).map((x) => x.a.n + " + " + x.b.n + " für " + money(x.p) + " (" + x.bad[0] + ")").join("") + ".", G);
  }

  function packungen(level, G) {
    const S = G.pick([
      { one: "exercise book", many: "exercise books", who: "A teacher" }, { one: "candle", many: "candles", who: "The owner of a restaurant" }, { one: "name badge", many: "name badges", who: "The organiser of a conference" },
    ]);
    const one = G.pick([80, 90, 100, 110, 120]);
    const s2 = G.pick([10, 12]), s3 = G.pick([25, 30]), s4 = 50;
    const p2 = Math.round((one * s2 * G.pick([0.8, 0.85])) / 10) * 10, p3 = Math.round((one * s3 * G.pick([0.68, 0.72])) / 10) * 10, p4 = Math.round((one * s4 * G.pick([0.6, 0.64])) / 10) * 10;
    const need = level >= 4 ? G.int(58, 96) : G.int(31, 72);
    const post = 100 * G.pick([4, 5, 6]), free = 100 * G.pick([40, 50, 60]);
    const goods = (a, b, c, d) => a * one + b * p2 + c * p3 + d * p4;
    let best = null, exact = null;
    for (let d = 0; d <= 3; d++) for (let c = 0; c <= 5; c++) for (let b = 0; b <= 10; b++) for (let a = 0; a <= 24; a++) {
      const n = a + b * s2 + c * s3 + d * s4;
      if (n < need) continue;
      const g = goods(a, b, c, d), cost = g + (level >= 4 && g < free ? post : 0);
      const r = { a, b, c, d, n, cost, g };
      if (!best || cost < best.cost || (cost === best.cost && n < best.n)) best = r;
      if (n === need && (!exact || cost < exact.cost)) exact = r;
    }
    if (!exact || best.n === need || exact.cost === best.cost) return null;
    const left = need % s4, greedy = (() => { let r = need, c = 0; for (const [s, p] of [[s4, p4], [s3, p3], [s2, p2], [1, one]]) { c += Math.floor(r / s) * p; r %= s; } return c; })();
    const say = (r) => [[r.d, s4], [r.c, s3], [r.b, s2]].filter(([k]) => k).map(([k, s]) => k + " × " + s + "er").concat(r.a ? [r.a + " einzeln"] : []).join(" + ");
    const md = S.who + " needs " + need + " " + S.many + ". A supplier offers them singly or in packs, and packs cannot be opened:\n\n" +
      table(["", "Price"], [["Single " + S.one, money(one)], ["Pack of " + s2, money(p2)], ["Pack of " + s3, money(p3)], ["Pack of " + s4, money(p4)]]) +
      (level >= 4 ? "\n\nDelivery costs " + money(post) + ", but it is free if the goods in an order cost " + money(free) + " or more." : "\n\nDelivery is free, and it does not matter if some " + S.many + " are left over.") +
      (level >= 4 ? " It does not matter if some " + S.many + " are left over." : "") + "\n\n**What is the least that has to be paid" + (level >= 4 ? ", including delivery" : "") + "?**";
    return num("relevant", md, best.cost, [exact.cost, greedy + (level >= 4 && greedy < free ? post : 0), level >= 4 ? best.g + (best.g < free ? 0 : post) : need * one, Math.ceil(need / s4) * p4, Math.ceil(need / s3) * p3, p4 + Math.ceil(left / s2) * p2], money, 20,
      "Mehr zu nehmen als nötig kann billiger sein. Genau " + need + " Stück kosten mindestens " + money(exact.cost) + " (" + say(exact) + "). Günstiger ist **" + say(best) + "** mit " + best.n + " Stück: " + money(best.g) + (level >= 4 ? (best.g < free ? " + " + money(post) + " Lieferung" : ", Lieferung frei") : "") + ", zu zahlen **" + money(best.cost) + "**. Preis je Stück: " +
      [[1, one], [s2, p2], [s3, p3], [s4, p4]].map(([s, p]) => de((p / s).toFixed(0)) + "p").join(", ") + ".", G);
  }

  function verleih(level, G) {
    const first = { "City bike": 100 * G.pick([5, 6]), "Electric bike": 100 * G.pick([9, 10, 12]), "Child's bike": 100 * G.pick([3, 4]) };
    const half = { "City bike": G.pick([150, 200]), "Electric bike": G.pick([350, 400, 450]), "Child's bike": G.pick([100, 120]) };
    const max = { "City bike": 100 * G.pick([16, 18]), "Electric bike": 100 * G.pick([26, 28, 30]), "Child's bike": 100 * G.pick([8, 9]) };
    const start = 9 * 60 + 5 * G.int(6, 20), stay = level >= 4 ? G.pick([215, 250, 275, 290, 305, 335]) : G.pick([130, 145, 160, 190, 200, 220]);
    const steps = Math.ceil((stay - 60) / 30), kinds = Object.keys(first);
    const need = { "City bike": G.int(0, 1), "Electric bike": G.int(1, 2), "Child's bike": G.int(1, 2) };
    const people = sum(Object.values(need)), adults = need["City bike"] + need["Electric bike"];
    if (adults < 1 || people > 4 || people < 3) return null;
    const helm = 100 * G.pick([2, 3]), dep = 5000;
    const cost = (k, s, capIt) => { const raw = first[k] + s * half[k]; return capIt ? Math.min(raw, max[k]) : raw; };
    const total = (s, capIt) => sum(kinds.map((k) => need[k] * cost(k, s, capIt)));
    const right = total(steps, true) + adults * helm;
    if (level >= 4 && total(steps, true) === total(steps, false)) return null;
    const words = ["no", "one", "two"], say = kinds.filter((k) => need[k]).map((k) => words[need[k]] + " " + (need[k] > 1 ? { "City bike": "city bikes", "Electric bike": "electric bikes", "Child's bike": "children's bikes" }[k] : { "City bike": "city bike", "Electric bike": "electric bike", "Child's bike": "child's bike" }[k]));
    const md = "**Lakeside bike hire**\n\n" + table(["", "First hour", "Each further 30 minutes or part of them", "Maximum per day"], kinds.map((k) => [k, money(first[k]), money(half[k]), money(max[k])])) +
      "\n\nA helmet costs " + money(helm) + " for adults and is free for children. A deposit of £50 has to be left for each bike and is returned when the bike is brought back.\n\nA family hires " + say.slice(0, -1).join(", ") + " and " + say.slice(-1) + " at " + clock(start) + ". The adults ride the larger bikes, and everybody takes a helmet. They bring all the bikes back undamaged at " + clock(start + stay) + ".\n\n**How much does the hire cost them altogether?**";
    return num("relevant", md, right, [total(steps, false) + adults * helm, total(steps, true) + people * helm, total(steps - 1, true) + adults * helm, total(steps, true), right + people * dep, total(steps + 2, true) + adults * helm], money, 100,
      "Mietdauer " + Math.floor(stay / 60) + " h " + (stay % 60) + " min: erste Stunde und **" + steps + " angefangene halbe Stunden**. " + kinds.filter((k) => need[k]).map((k) => need[k] + " × " + k + ": " + money(first[k]) + " + " + steps + " × " + money(half[k]) + " = " + money(cost(k, steps, false)) + (cost(k, steps, false) > max[k] ? ", gedeckelt auf " + money(max[k]) : "")).join("; ") + ". Helme " + adults + " × " + money(helm) + ". Zusammen **" + money(right) + "**. Die Kaution kommt zurück und zählt nicht.", G);
  }

  function personal(level, G) {
    const per = G.pick([20, 25, 30]), pay = 100 * G.pick([11, 12, 13, 14]);
    const slots = [["08:00–10:00", 2], ["10:00–12:00", 2], ["12:00–14:00", 2], ["14:00–17:00", 3], ["17:00–20:00", 3]];
    const day = () => slots.map(() => G.int(1, 7) * 10 + G.int(1, 9));
    const fri = day(), sat = day();
    const staff = (v, m) => v.map((c) => Math.max(m, Math.ceil(c / per)));
    const st = staff(sat, 2), late = level >= 4;
    const wage = (s, x) => sum(s.map((n, i) => n * slots[i][1] * pay * (x && i === 4 ? 1.5 : 1)));
    const right = wage(st, late);
    if (!sat.some((c) => c <= per) || st.some((n) => n > 4) || uniq(st).length < 2) return null;
    const md = "A café plans its staff by the number of customers it expects. For every " + per + " customers or part of " + per + " there has to be one member of staff, but there are never fewer than two. Everybody who works during a period is paid for the whole of it, at " + money(pay) + " an hour" +
      (late ? "; after 17:00 the rate is one and a half times as high" : "") + ". These are the numbers of customers expected at the end of next week:\n\n" + table(["Period", "Friday", "Saturday"], slots.map((s, i) => [s[0], fri[i], sat[i]])) +
      "\n\nThe café has the same opening hours on both days. The manager works in the office and is paid separately.\n\n**How much will the café have to pay its staff for next Saturday?**";
    return num("relevant", md, right, [wage(staff(sat, 1), late), wage(staff(fri, 2), late), late ? wage(st, false) : right + slots[0][1] * pay, sum(st) * 2 * pay, Math.ceil(sum(sat) / per) * 12 * pay / 5], money, 2 * pay,
      "Nur die Samstagsspalte zählt. Personal je Abschnitt (aufrunden, mindestens 2): " + st.join(", ") + ". Arbeitsstunden: " + st.map((n, i) => n + " × " + slots[i][1]).join(" + ") + " = " + sum(st.map((n, i) => n * slots[i][1])) + ". " +
      (late ? "Die Stunden nach 17:00 zählen anderthalbfach. " : "") + "Lohn: **" + money(right) + "**.", G);
  }

  function umfrage(level, G) {
    const S = G.pick([
      { v: "cycle to work", nv: "do not cycle to work", w: "would like to start doing so", col: "Cycle to work", col2: "Would like to start" },
      { v: "have a library card", nv: "do not have a library card", w: "would like to have one", col: "Have a library card", col2: "Would like to have one" },
      { v: "sing in a choir", nv: "do not sing in a choir", w: "would like to join one", col: "Sing in a choir", col2: "Would like to join one" },
    ]);
    const groups = ["18–29", "30–49", "50–64", "65 and over"];
    const n = groups.map(() => 50 * G.int(1, 8)), p = groups.map(() => 10 * G.int(1, 6)), q = groups.map(() => 10 * G.int(1, 6));
    if (uniq(n).length < 4 || uniq(p).length < 3) return null;
    const N = sum(n), yes = n.map((x, i) => (x * p[i]) / 100), wish = n.map((x, i) => ((x - yes[i]) * q[i]) / 100);
    const T = table(["Age group", "People asked", S.col, "Of the others: " + S.col2.toLowerCase()], groups.map((g, i) => [g, n[i], p[i] + "%", q[i] + "%"]));
    const intro = "A town has asked some of its inhabitants whether they " + S.v + ". Those who " + S.nv + " were then asked whether they " + S.w + ". The table shows the answers by age group; the percentages in the last column refer only to those who were asked the second question.\n\n" + T + "\n\n";
    if (level >= 4) {
      const right = sum(wish);
      if (!wish.every(Number.isInteger)) return null;
      return num("relevant", intro + "**How many of the people who were asked " + S.w + "?**", right, [sum(n.map((x, i) => (x * q[i]) / 100)), sum(n.map((x, i) => (yes[i] * q[i]) / 100)), Math.round((N - sum(yes)) * sum(q) / 400), sum(yes), N - sum(yes)], String, 5,
        "Die letzte Spalte bezieht sich nur auf den **Rest** ohne »ja« bei der ersten Frage. Je Gruppe: " + n.map((x, i) => (x - yes[i]) + " × " + q[i] + " % = " + wish[i]).join("; ") + ". Summe **" + right + "**.", G);
    }
    const right = (sum(yes) * 100) / N;
    const mean = sum(p) / 4;
    if (!Number.isInteger(right) || Math.abs(right - mean) < 2) return null;
    return num("relevant", intro + "**What percentage of all the people who were asked " + S.v + "?**", right, [Math.round(mean), Math.round((sum(wish) * 100) / N), Math.round(sum(q) / 4), p[n.indexOf(Math.max(...n))]], (v) => v + "%", 2,
      "Die Gruppen sind verschieden groß, deshalb darf man die Prozentsätze nicht einfach mitteln (das ergäbe " + de(mean) + " %). Personen: " + n.map((x, i) => p[i] + " % von " + x + " = " + yes[i]).join("; ") + ". Zusammen " + sum(yes) + " von " + N + " = **" + right + " %**. Die letzte Spalte wird nicht gebraucht.", G);
  }

  function anschluss(level, G) {
    const from = G.pick(["Ashby", "Harlow", "Millbrook", "Easton"]), isle = G.pick(["Skerra", "Inish More", "Hallow Island"]);
    const walk = G.pick([12, 14, 17]), board = G.pick([10, 15]), sail = G.pick([35, 40, 50]);
    let t = 7 * 60 + G.int(0, 20);
    const trains = Array.from({ length: 5 }, () => { const d = G.pick([44, 51, 58, 66, 73]); const r = { dep: t, arr: t + d }; t += G.pick([22, 27, 31, 38]); return r; });
    let f = trains[0].arr + G.int(5, 30);
    const ferries = Array.from({ length: 5 }, () => { const r = f; f += G.pick([30, 40, 45, 55]); return r; });
    const [n, she] = G.pick(PEOPLE);
    const get = (tr) => ferries.find((x) => x - board >= tr.arr + walk);
    const T = table(["Train leaves " + from, "Train arrives at the coast"], trains.map((x) => [clock(x.dep), clock(x.arr)]));
    const intro = n + " wants to travel from " + from + " to the island of " + isle + ". " + cap(she) + " first takes a train to the coast. From the station it is a walk of " + walk + " minutes to the harbour, and passengers have to be on board " + board + " minutes before the ferry leaves. The crossing takes " + sail + " minutes.\n\n" + T + "\n\nFerries leave at " + ferries.slice(0, -1).map(clock).join(", ") + " and " + clock(ferries[4]) + ".\n\n";
    if (level >= 4) {
      const all = trains.map((x) => ({ x, f: get(x) })).filter((r) => r.f).map((r) => Object.assign(r, { d: r.f + sail - r.x.dep }));
      if (all.length < 4) return null;
      const best = Math.min(...all.map((r) => r.d)), b = all.find((r) => r.d === best);
      if (all.filter((r) => r.d === best).length > 1) return null;
      const loose = trains.map((x) => { const g = ferries.find((y) => y >= x.arr + walk); return g ? g + sail - x.dep : null; }).filter(Boolean);
      return num("relevant", intro + "**What is the shortest possible time between leaving " + from + " and arriving on the island?**", best, [Math.min(...loose), best - sail, Math.min(...trains.map((x) => x.arr - x.dep)) + walk + board + sail].concat(all.map((r) => r.d)), dur, 5,
        "Zu jedem Zug die erste erreichbare Fähre suchen (Ankunft + " + walk + " min Fußweg + " + board + " min vorher an Bord): " + all.map((r) => clock(r.x.dep) + " → " + clock(r.f) + ", " + r.d + " min").join("; ") + ". Am kürzesten ist der Zug um " + clock(b.x.dep) + ": **" + dur(best) + "**.", G);
    }
    const goal = G.pick(ferries.slice(1, 4)) + sail + G.int(3, 25);
    const last = ferries.filter((x) => x + sail <= goal).pop();
    const ok = trains.filter((x) => x.arr + walk + board <= last);
    if (!ok.length || ok.length > 4) return null;
    const right = ok[ok.length - 1], next = trains[ok.length];
    if (next.arr > last) return null; // the next train has to look possible
    return inOrder("relevant", intro + cap(she) + " has to be on the island by " + clock(goal) + ".\n\n**Which is the latest train that " + she + " can take from " + from + "?**", trains.map((x) => clock(x.dep)), clock(right.dep),
      "Rückwärts rechnen: Spätestens " + clock(goal) + " auf der Insel heißt Fähre um " + clock(last) + " (Ankunft " + clock(last + sail) + "). An Bord sein um " + clock(last - board) + ", am Bahnhof also spätestens um " + clock(last - board - walk) + ". Der Zug um **" + clock(right.dep) + "** kommt um " + clock(right.arr) + " an; der nächste erst um " + clock(next.arr) + ".");
  }

  function eintritt(level, G) {
    const a = 100 * G.pick([12, 14, 15, 16, 18]), c = 100 * G.pick([7, 8, 9]);
    const kidsMax = G.pick([2, 3]);
    const fam = 2 * a + kidsMax * c - 100 * G.pick([6, 8, 9, 11]);
    const group = level >= 4 ? a - 100 * G.pick([3, 4, 5]) : null; // per person from ten people
    const ages = Array.from({ length: level >= 4 ? G.int(5, 7) : G.int(3, 5) }, () => G.int(2, 17)).sort((x, y) => x - y);
    const adults = level >= 4 ? G.int(4, 5) : G.int(2, 4);
    const free = ages.filter((x) => x < 5).length, kids = ages.filter((x) => x >= 5 && x < 16).length, old = ages.filter((x) => x >= 16).length;
    if (!free || !old || kids < 2) return null;
    const A = adults + old;
    const one = (A0, k0) => { let best = Infinity, f = 0; for (let k = 0; k <= 4; k++) { const v = k * fam + Math.max(0, A0 - 2 * k) * a + Math.max(0, k0 - kidsMax * k) * c; if (v < best) { best = v; f = k; } } return { best, f }; };
    const r = one(A, kids), plain = A * a + kids * c;
    let right = r.best, how = r.f + " × Familienkarte und der Rest einzeln";
    const paying = A + kids;
    if (level >= 4) {
      if (paying < 10) return null;
      // a group ticket covers everyone, or ten or more of them while the rest buy other tickets
      for (let ga = 0; ga <= A; ga++) for (let gk = 0; gk <= kids; gk++) if (ga + gk >= 10) {
        const v = (ga + gk) * group + one(A - ga, kids - gk).best;
        if (v < right) { right = v; how = "Gruppenpreis für " + (ga + gk) + " Personen" + (paying > ga + gk ? ", der Rest einzeln oder als Familie" : ""); }
      }
    }
    if (r.f < 1 || right === plain) return null;
    const all = one(adults, kids + old + free).best, noFree = one(A, kids + free).best;
    const md = "**Castle and gardens: admission**\n\n" + table(["Ticket", "Price"], [["Adult (16 and over)", money(a)], ["Child (5 to 15)", money(c)], ["Child under 5", "free"], ["Family ticket (2 adults and up to " + kidsMax + " children aged 5 to 15)", money(fam)]].concat(level >= 4 ? [["Group rate (10 or more people)", money(group) + " per person"]] : [])) +
      "\n\nTwo families are visiting the castle together. There are " + adults + " parents and " + ages.length + " young people, who are " + ages.slice(0, -1).join(", ") + " and " + ages.slice(-1) + " years old. A guidebook costs " + money(450) + ", but they have borrowed one from the library. They may buy any combination of tickets.\n\n**What is the least they have to pay for admission?**";
    return num("relevant", md, right, [plain, r.best, all, noFree, right + 450, r.best - fam + 2 * a, Math.ceil(paying / (2 + kidsMax)) * fam], money, 100,
      "Zuerst nach Alter einteilen: " + free + " unter 5 (frei), " + kids + " zwischen 5 und 15, " + old + " ab 16 (zahlen als Erwachsene). Also **" + A + " Erwachsene und " + kids + " Kinder**. Einzeln wären das " + money(plain) + ". Am günstigsten: " + how + ", zusammen **" + money(right) + "**.", G);
  }

  const bars = (labels, series, titles, o) => {
    const opt = Object.assign({ values: true, w: 320, h: 170 }, o);
    const W = opt.w, H = opt.h, B = labels ? 22 : 8, T0 = opt.values ? 16 : 8, max = Math.max(...series.flat());
    const n = series[0].length, slot = (W - 12) / n, bw = Math.min(30, (slot * 0.76) / series.length);
    let b = "";
    for (let i = 0; i < n; i++) {
      series.forEach((s, k) => {
        const h = ((H - T0 - B) * s[i]) / max, x = 6 + slot * (i + 0.5) - (series.length * bw) / 2 + k * bw;
        b += '<rect x="' + x.toFixed(1) + '" y="' + (H - B - h).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" style="fill:' + FILL[k] + '"/>';
        if (opt.values) b += '<text x="' + (x + bw / 2 - 1).toFixed(1) + '" y="' + (H - B - h - 4).toFixed(1) + '" text-anchor="middle" font-size="10" fill="currentColor">' + s[i] + "</text>";
      });
      if (labels) b += '<text x="' + (6 + slot * (i + 0.5)).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="11" fill="currentColor">' + labels[i] + "</text>";
    }
    b += '<line x1="4" x2="' + (W - 4) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="currentColor" stroke-width="1"/>';
    if (titles) b = titles.map((t, k) => '<rect x="' + (8 + k * 90) + '" y="' + (H + 3) + '" width="10" height="10" rx="2" style="fill:' + FILL[k] + '"/><text x="' + (22 + k * 90) + '" y="' + (H + 12) + '" font-size="11" fill="currentColor">' + t + "</text>").join("") + b;
    return svg(W, titles ? H + 18 : H, b, opt.width || W, opt.label);
  };

  function zuwachs(level, G) {
    const names = G.pick([["Ash St", "Bell Rd", "Cook Ln", "Dock St", "East Rd"], ["Apples", "Pears", "Plums", "Grapes", "Kiwis"]]);
    const fruit = names[0] === "Apples";
    const u = names.map(() => 5 * G.int(4, 24)), v = u.map((x) => 5 * Math.round((x * G.pick([0.8, 1.1, 1.2, 1.25, 1.3, 1.4, 1.5, 1.6])) / 5));
    if (Math.max(...v) > 150) return null;
    const pct = u.map((x, i) => v[i] / x), abs = u.map((x, i) => v[i] - x);
    const best = (a) => { const m = Math.max(...a), s = a.slice().sort((x, y) => y - x); return s[0] - s[1] < (m > 5 ? 5 : 0.04) ? -1 : a.indexOf(m); };
    const U = sum(u), V = sum(v), share = u.map((x, i) => v[i] / V - x / U);
    let k, q, ex;
    if (level >= 4) {
      const s = share.slice().sort((x, y) => y - x);
      k = share.indexOf(s[0]);
      if (s[0] - s[1] < 0.008 || k === best(abs) || k === v.indexOf(Math.max(...v))) return null;
      q = "**" + (fruit ? "Which kind of fruit" : "Which branch") + " increased its share of the total by the largest number of percentage points?**";
      ex = "Gefragt ist der **Anteil an der Gesamtzahl**: früher " + U + ", heute " + V + ". Anteile: " + names.map((n, i) => n + " " + de(((100 * u[i]) / U).toFixed(1)) + " → " + de(((100 * v[i]) / V).toFixed(1)) + " %").join("; ") + ". Am stärksten gewinnt **" + names[k] + "**.";
    } else {
      k = best(pct);
      if (k < 0 || k === abs.indexOf(Math.max(...abs)) || k === v.indexOf(Math.max(...v))) return null;
      q = "**" + (fruit ? "For which kind of fruit" : "At which branch") + " was the percentage increase the greatest?**";
      ex = "Der Zuwachs zählt **im Verhältnis zum Ausgangswert**: " + names.map((n, i) => n + " " + u[i] + " → " + v[i] + " (" + (pct[i] >= 1 ? "+" : "−") + Math.abs(Math.round(100 * (pct[i] - 1))) + " %)").join("; ") + ". Den größten absoluten Zuwachs hat " + names[abs.indexOf(Math.max(...abs))] + ", den größten prozentualen **" + names[k] + "**.";
    }
    const md = (fruit ? "A greengrocer has written down how many kilograms of five kinds of fruit were sold in the first week of June last year and in the same week this year. The prices were the same in both years, and the shop was open on six days in each of the two weeks. The figures are shown in the chart below." :
      "A chain of cafés has five branches in the town, which are named after their streets. The chart below shows how many customers each of them had on average per hour last year and this year. No branch has changed its opening hours, and the menu is the same in all five.") + "\n\n" + q;
    return inOrder("relevant", md, names, names[k], ex, { svg: bars(names, [u, v], ["last year", "this year"], { label: names.map((n, i) => n + " " + u[i] + ", " + v[i]).join("; ") }) });
  }

  function strom(level, G) {
    const N = ["Fixed", "Night Saver", "Green", "Online"];
    const plans = N.map((n) => ({ n, s: G.pick([20, 30, 40, 50, 60]), d: G.int(22, 34), q: n === "Fixed" ? 0 : G.int(12, 30) })).map((p) => Object.assign(p, { q: p.q && p.q < p.d ? p.q : p.d }));
    const day = 10 * G.int(12, 30), night = 10 * G.int(6, 26), days = 30;
    const cost = (p) => p.s * days + p.d * day + p.q * night;
    const all = plans.map(cost), best = Math.min(...all), now = G.pick([0, 1, 2, 3]);
    const srt = all.slice().sort((x, y) => x - y);
    if (all[now] === best || srt[1] - srt[0] < 100 || plans.filter((p) => p.q < p.d).length < 2) return null;
    const b = plans[all.indexOf(best)], right = all[now] - best;
    if (right > 6000 || right < 200) return null;
    const flat = (p) => p.d * (day + night) + p.s * days;
    const [n, she, her] = G.pick(PEOPLE);
    const extra = level >= 4 ? 100 * G.pick([3, 4, 5]) : 0; // monthly discount of one tariff for paperless bills
    const on = plans[3];
    const cost4 = (p) => cost(p) - (p === on ? extra : 0);
    const all4 = plans.map(cost4), best4 = Math.min(...all4), r4 = all4[now] - best4;
    if (level >= 4 && (all4.filter((x) => x === best4).length > 1 || all4.indexOf(best4) === all.indexOf(best) || all4[now] === best4)) return null;
    const R = level >= 4 ? r4 : right, B = level >= 4 ? plans[all4.indexOf(best4)] : b, C = level >= 4 ? all4 : all;
    const md = n + " pays for electricity on the " + plans[now].n + " tariff. In a month of 30 days " + she + " uses " + (day + night) + " units, " + night + " of them at night. " + cap(her) + " supplier offers four tariffs:\n\n" +
      table(["Tariff", "Standing charge per day", "Day unit", "Night unit"], plans.map((p) => [p.n, p.s + "p", p.d + "p", p.q + "p"])) + (level >= 4 ? "\n\nCustomers on the Online tariff receive their bills by email and get " + money(extra) + " off each monthly bill." : "\n\nAll the tariffs can be ended at the end of any month, and changing from one to another is free.") +
      "\n\n**How much would " + she + " save in a month of 30 days by changing to the tariff that is cheapest for " + (she === "she" ? "her" : "him") + "?**";
    return num("relevant", md, R, [Math.abs(flat(plans[now]) - flat(B)), Math.abs(C[now] - srt[1]), level >= 4 ? right : Math.abs(plans[now].d - B.d) * day, Math.abs((plans[now].d - B.d) * day + (plans[now].q - B.q) * night)], money, 50,
      "Tagsüber " + day + " Einheiten, nachts " + night + ". Monatskosten = 30 × Grundpreis + Tag + Nacht: " + plans.map((p, i) => p.n + " " + money(p.s * 30) + " + " + money(p.d * day) + " + " + money(p.q * night) + (level >= 4 && p === on ? " − " + money(extra) : "") + " = " + money(C[i])).join("; ") + ". Ersparnis: " + money(C[now]) + " − " + money(C[now] - R) + " = **" + money(R) + "**.", G);
  }

  function termin(level, G) {
    const C = [["London", 0], ["Berlin", 1], ["Athens", 2], ["Dubai", 4]];
    const len = G.pick([60, 90]);
    const ppl = G.pickN(PEOPLE, 4).map((p, i) => {
      const s = 9 * 60 + 30 * G.int(0, 5), e = s + 30 * G.int(1, 4), s2 = 14 * 60 + 30 * G.int(0, 4), e2 = s2 + 30 * G.int(1, 3);
      return { n: p[0], c: C[i][0], z: C[i][1] * 60, busy: [[s, e], [s2, e2]] };
    });
    const ok = [];
    for (let t = 6 * 60; t <= 20 * 60; t += 30) if (ppl.every((p) => { const a = t + p.z, b = a + len; return a >= 540 && b <= 1080 && p.busy.every(([s, e]) => b <= s || a >= e); })) ok.push(t);
    if (ok.length !== 1) return null;
    const loose = [];
    for (let t = 9 * 60; t <= 17 * 60; t += 30) if (t !== ok[0]) loose.push(t);
    const same = loose.filter((t) => ppl.every((p) => p.busy.every(([s, e]) => t + len <= s || t >= e)));
    const md = "Four colleagues want to hold a video call that lasts " + (len === 60 ? "one hour" : "one and a half hours") + ". It has to begin on the hour or at half past, and for each of them it has to lie entirely between 09:00 and 18:00 local time. When it is 12:00 in London, it is 13:00 in Berlin, 14:00 in Athens and 16:00 in Dubai. The table shows when the four are busy, each in local time:\n\n" +
      table(["", "City", "Busy"], ppl.map((p) => [p.n, p.c, p.busy.map(([s, e]) => clock(s) + "–" + clock(e)).join(" and ")])) + "\n\n**At what time in London does the call have to begin?**";
    return num("relevant", md, ok[0], same.concat([ok[0] + 60, ok[0] - 60]), clock, 30,
      "Alle Zeiten in Londoner Zeit umrechnen: " + ppl.map((p) => p.n + " (" + p.c + (p.z ? ", −" + p.z / 60 + " h" : "") + ") frei zwischen " + clock(540 - p.z) + " und " + clock(1080 - p.z) + " außer " + p.busy.map(([s, e]) => clock(s - p.z) + "–" + clock(e - p.z)).join(" und ")).join("; ") + ". Gemeinsam bleibt nur **" + clock(ok[0]) + "–" + clock(ok[0] + len) + "**.", G, { range: { min: 360, max: 1080 } });
  }

  // ================================================================ Finding Procedures
  const POS = ["first", "second", "third", "fourth"];
  function zahlencode(level, G) {
    const all = [];
    for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) for (let c = 1; c < 10; c++) for (let d = 1; d < 10; d++) if (new Set([a, b, c, d]).size === 4) all.push([a, b, c, d]);
    const x = G.pick(all), cl = [];
    const add = (t, f, w) => { if (f(x)) cl.push({ t, f, w }); };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j) {
      const k = x[i] - x[j];
      if (k > 1 && k < 6) add("The " + POS[i] + " digit is " + k + " more than the " + POS[j] + " digit.", (y) => y[i] - y[j] === k, "diff");
      if (x[i] === 2 * x[j]) add("The " + POS[i] + " digit is twice the " + POS[j] + " digit.", (y) => y[i] === 2 * y[j], "twice");
      for (let m = i + 1; m < 4; m++) if (m !== j) add("The " + POS[j] + " digit is the sum of the " + POS[i] + " and the " + POS[m] + " digit.", (y) => y[j] === y[i] + y[m], "sum3");
    }
    const S = sum(x);
    add("The four digits add up to " + S + ".", (y) => sum(y) === S, "all");
    const M = Math.max(...x), mi = x.indexOf(M);
    add("The " + POS[mi] + " digit is the largest.", (y) => y.indexOf(Math.max(...y)) === mi, "max");
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 4; j++) { const p = x[i] * x[j]; if (p > 9) add("The product of the " + POS[i] + " and the " + POS[j] + " digit is " + p + ".", (y) => y[i] * y[j] === p, "prod"); }
    const want = level >= 4 ? 4 : 3;
    const pick = [];
    for (const c of G.shuffle(cl)) if (pick.length < want && pick.filter((p) => p.w === c.w).length < 1) pick.push(c);
    if (pick.length < want) return null;
    const sol = (cs) => all.filter((y) => cs.every((c) => c.f(y)));
    if (sol(pick).length !== 1) return null;
    if (pick.some((c, i) => sol(pick.filter((_, k) => k !== i)).length < 2)) return null; // every hint is needed
    const [n, she, her] = G.pick(PEOPLE), i = G.int(0, 3);
    const story = G.pick([n + " has forgotten the four-digit code of " + her + " bicycle lock. " + cap(she) + " remembers that all the digits are different and that none of them is zero. On a piece of paper " + she + " finds some further hints that " + she + " wrote down when " + she + " bought the lock:",
      "The museum keeps its oldest coins in a safe with a four-digit code. The four digits are all different, and zero is not one of them. For the new caretaker, " + n + ", the director has written down some hints instead of the code itself:"]);
    const few = pick.map((c) => ({ c, k: all.filter((y) => c.f(y)).length })).sort((p, q) => p.k - q.k)[0].c;
    return num("procedures", story + "\n\n" + pick.map((c) => "- " + c.t).join("\n") + "\n\n**What is the " + POS[i] + " digit of the code?**", x[i], x.filter((v) => v !== x[i]), String, 1,
      "Beginne mit der Angabe, die am wenigsten zulässt: »" + few.t + "« Gehe die Möglichkeiten dafür durch und prüfe die übrigen Angaben. Es bleibt nur **" + x.join("") + "**; gefragt ist die " + ["erste", "zweite", "dritte", "vierte"][i] + " Ziffer, also **" + x[i] + "**.", G, { range: { min: 1, max: 9 } });
  }

  function begegnung(level, G) {
    const u = G.pick([4, 5, 6]), v = G.pick([12, 15, 16, 18, 20]), off = G.pick([30, 45, 60, 90]);
    const t = G.pick([0.5, 0.75, 1, 1.25, 1.5]), rest = level >= 4 ? G.pick([15, 20, 30]) : 0;
    const go = off / 60 + t - rest / 60, da = u * go, D = da + v * t;
    if (go <= 0.4 || !Number.isInteger(D) || (level < 4 && !Number.isInteger(da * 2))) return null;
    const [[a], [b]] = G.pickN(PEOPLE, 2), s = 8 * 60 + 15 * G.int(0, 8);
    const meet = s + off + t * 60;
    const none = s + off + ((D - (u * off) / 60) / (u + v)) * 60, same = s + (D / (u + v)) * 60;
    const md = "Two villages are joined by a road that is " + D + " km long. At " + clock(s) + " " + a + " sets out on foot from one of them and walks towards the other at " + u + " km an hour. At " + clock(s + off) + " " + b + " leaves the other village by bicycle and rides towards " + a + " along the same road at " + v + " km an hour." +
      (rest ? " " + a + " stops for a rest of " + rest + " minutes on the way, before the two have met; " + b + " does not stop at all." : " Neither of them stops on the way, and both keep to the same speed all the time.") + "\n\n**At what time do they meet?**";
    return num("procedures", md, meet, [rest ? none : meet - off, same, meet + (rest || 15), meet - 15, s + off + (D / v) * 60].map(Math.round), clock, 5,
      "Bis " + clock(s + off) + " ist nur " + a + " unterwegs. Danach verkürzen beide den Abstand um " + u + " + " + v + " = " + (u + v) + " km je Stunde. " + (rest ? "Die Pause kostet " + de((u * rest) / 60) + " km Fußweg. Ohne sie wären bis " + clock(s + off) + " " + de((u * off) / 60) + " km gegangen; Rest " + D + " − " + de((u * off) / 60) + " + " + de((u * rest) / 60) + " = " + de(D - (u * off) / 60 + (u * rest) / 60) + " km. " : "Bis dahin sind " + de((u * off) / 60) + " km gegangen, es bleiben " + de(D - (u * off) / 60) + " km. ") +
      "Geteilt durch " + (u + v) + " km/h sind das " + t * 60 + " Minuten: **" + clock(meet) + "**.", G);
  }

  function wuerfelschnitt(level, G) {
    const [a, b, c] = [G.int(3, 6), G.int(3, 6), G.int(3, 5)], floor = level >= 4;
    const cnt = [0, 0, 0, 0, 0, 0, 0];
    const cntAll = [0, 0, 0, 0, 0, 0, 0];
    for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) {
      const f = (x === 0) + (x === a - 1) + (y === 0) + (y === b - 1) + (z === c - 1), g = z === 0 ? 1 : 0;
      cnt[f + (floor ? 0 : g)]++; cntAll[f + g]++;
    }
    const k = G.pick(level >= 4 ? [0, 1, 2] : [0, 1, 2]), N = a * b * c;
    const what = ["no paint on them at all", "paint on exactly one face", "paint on exactly two faces"][k];
    const S = G.pick(["A sculptor has a solid wooden block", "A toy maker has a solid block of wood"]);
    const md = S + " that is " + a + " cm long, " + b + " cm wide and " + c + " cm high. " + (floor ? "The block stands on a table and is painted red on the top and on all four sides. The face on which it stands is not painted." : "The block is painted red on all six faces.") + " When the paint is dry, the block is sawn into cubes with edges of exactly 1 cm. No wood is lost, and nothing is painted after the sawing. The cubes are then sorted by the number of their red faces.\n\n**How many of the small cubes have " + what + "?**";
    const inner = (a - 2) * (b - 2);
    const how = floor
      ? ["ohne Farbe: innen in den unteren " + (c - 1) + " Schichten, " + (a - 2) + " × " + (b - 2) + " × " + (c - 1), "eine Fläche: das Innere der oberen Seite (" + inner + ") und die Seitenflächen ohne Kanten in den unteren " + (c - 1) + " Schichten (2 × " + (a - 2) + " + 2 × " + (b - 2) + " je Schicht)", "zwei Flächen: die vier oberen Kanten ohne Ecken (2 × " + (a - 2) + " + 2 × " + (b - 2) + ") und die vier senkrechten Kanten in den unteren " + (c - 1) + " Schichten (4 × " + (c - 1) + ")"][k]
      : ["ohne Farbe: das Innere, " + (a - 2) + " × " + (b - 2) + " × " + (c - 2), "eine Fläche: das Innere jeder Seite, 2 × (" + (a - 2) + "·" + (b - 2) + " + " + (a - 2) + "·" + (c - 2) + " + " + (b - 2) + "·" + (c - 2) + ")", "zwei Flächen: die zwölf Kanten ohne Ecken, 4 × (" + (a - 2) + " + " + (b - 2) + " + " + (c - 2) + ")"][k];
    if (cnt[k] < 3) return null;
    return num("procedures", md, cnt[k], [floor ? cntAll[k] : N - cnt[k], [(a - 1) * (b - 1) * (c - 1), 2 * (a * b + a * c + b * c), 4 * (a + b + c)][k], cnt[(k + 1) % 3], cnt[(k + 2) % 3], [(a - 2) * (b - 2) * c, cnt[1] + 4, cnt[2] + 8][k]], String, 2,
      "Nach Lage sortieren statt einzeln zählen. Gesucht: " + how + " = **" + cnt[k] + "**. Probe: " + cnt.map((n, i) => (n ? n + " mit " + i : "")).filter(Boolean).join(", ") + " roten Flächen, zusammen " + N + " = " + a + " × " + b + " × " + c + ".", G);
  }

  function maschine(level, G) {
    const S = G.pick([["bottles", "fills"], ["jars", "fills"], ["envelopes", "prints"]]);
    const r1 = G.pick([8, 10, 12, 15]), run1 = G.pick([30, 40, 45, 50]), off1 = G.pick([10, 15, 20]);
    const r2 = G.pick([6, 9, 14, 20]), run2 = G.pick([25, 35, 60]), off2 = G.pick([5, 10]);
    const two = level >= 4, s = 8 * 60;
    const make = (m, r, run, off) => (m % (run + off) < run ? r : 0);
    const N = two ? 100 * G.int(12, 30) : r1 * (run1 * G.int(2, 4) + 5 * G.int(1, Math.floor(run1 / 5) - 1));
    let t = 0, k = 0;
    while (k < N) { k += make(t, r1, run1, off1) + (two ? make(t, r2, run2, off2) : 0); t++; }
    if (two && (k !== N || t < 60)) return null;
    const plain = Math.ceil(N / (r1 + (two ? r2 : 0))), breaks = Math.floor((t - 1) / (run1 + off1));
    const md = "A machine " + S[1] + " " + r1 + " " + S[0] + " a minute. After every " + run1 + " minutes of work it has to be cleaned, which takes " + off1 + " minutes, and then it starts again at once." +
      (two ? " An older machine next to it " + S[1] + " " + r2 + " " + S[0] + " a minute; it can work for " + run2 + " minutes at a time and then has to cool down for " + off2 + " minutes. Both machines start at 08:00 with an order for " + N + " " + S[0] + ", which they share." : " It starts work at 08:00 on an order for " + N + " " + S[0] + ". The factory opens at 07:30 and closes at 18:00, but the machine is not used for anything else on that day.") +
      "\n\n**At what time will the order be finished?**";
    const ex = two
      ? "Beide Takte nebeneinanderlegen: Maschine 1 arbeitet " + run1 + " und ruht " + off1 + " min, Maschine 2 arbeitet " + run2 + " und ruht " + off2 + " min. Schritt für Schritt aufsummieren, bis " + N + " erreicht sind: In " + t + " Minuten läuft Maschine 1 " + sumRun(t, run1, off1) + " min (" + sumRun(t, run1, off1) * r1 + ") und Maschine 2 " + sumRun(t, run2, off2) + " min (" + sumRun(t, run2, off2) * r2 + "), zusammen " + N + ". Ende **" + clock(s + t) + "**."
      : N + " : " + r1 + " = " + plain + " Minuten reine Laufzeit. Das sind " + breaks + " volle Abschnitte zu " + run1 + " min und ein Rest von " + (plain - breaks * run1) + " min; dazwischen liegen **" + breaks + " Reinigungen** zu " + off1 + " min. Also " + plain + " + " + breaks * off1 + " = " + t + " Minuten nach 08:00: **" + clock(s + t) + "**.";
    return num("procedures", md, s + t, [s + plain, s + plain + (breaks + 1) * off1, s + plain + (breaks - 1) * off1, s + t + 5, s + t + (two ? off2 : 10)], clock, 5, ex, G);
  }
  function sumRun(t, run, off) { let k = 0; for (let m = 0; m < t; m++) if (m % (run + off) < run) k++; return k; }

  function karten(level, G) {
    const pa = 50 * G.pick([16, 18, 20, 24]), pc = 50 * G.pick([7, 8, 9]), ps = 50 * G.pick([11, 12, 13]);
    const k = G.pick([2, 3, 4]), s = G.int(8, 30), a = G.int(20, 90), more = level >= 4 ? G.int(4, 15) : 0;
    const c = k * s + more, N = a + c + s, X = a * pa + c * pc + s * ps;
    let hits = 0;
    for (let i = 0; i <= N; i++) { const cc = k * i + more, aa = N - i - cc; if (aa >= 0 && aa * pa + cc * pc + i * ps === X) hits++; }
    if (hits !== 1 || ps === pc) return null;
    const ask = G.pick(level >= 4 ? ["c", "a"] : ["a", "s"]), right = { a, c, s }[ask];
    const wer = { a: "adults", c: "children", s: "pensioners" }[ask];
    const md = "At the summer concert of a music school, adults paid " + money(pa) + ", children " + money(pc) + " and pensioners " + money(ps) + ". The programme was free, and the drinks were paid for separately. The person at the door counted " + N + " visitors and took " + money(X) + " in ticket money. Somebody else noticed that there were " +
      (more ? more + " more than " : "") + (more ? ["", "", "twice", "three times", "four times"][k] + " as many children as pensioners" : "exactly " + ["", "", "twice", "three times", "four times"][k] + " as many children as pensioners") + ".\n\n**How many " + wer + " were at the concert?**";
    const md2 = more ? md.replace(more + " more than " + ["", "", "twice", "three times", "four times"][k] + " as many children as pensioners", more + " more children than " + ["", "", "twice", "three times", "four times"][k] + " the number of pensioners") : md;
    const unit = k * pc + ps;
    return num("procedures", md2, right, [a, c, s, k * s, s + c, Math.round(N / (k + 2)), right + k + 1].filter((v) => v !== right), String, ask === "s" ? 1 : 3,
      "Fasse zusammen: Zu jeder Person im Rentenalter gehören " + k + " Kinder; eine solche Gruppe hat " + (k + 1) + " Personen und zahlt " + money(unit) + (more ? "; " + more + " Kinder extra zahlen " + money(more * pc) + " und werden vorher abgezogen" : "") + ". Wären alle " + (N - more) + (more ? " übrigen" : "") + " Erwachsene, kämen " + money((N - more) * pa) + " zusammen; jede Gruppe senkt das um " + money((k + 1) * pa - unit) + ". Differenz " + money((N - more) * pa - (X - more * pc)) + " : " + money((k + 1) * pa - unit) + " = " + s + " Gruppen. Also " + s + " im Rentenalter, " + c + " Kinder, " + a + " Erwachsene; gefragt: **" + right + "**.", G);
  }

  function uhren(level, G) {
    const f = G.pick([2, 3, 4, 5, 6]), l = G.pick([1, 2, 3, 4]), h = level >= 4 ? G.pick([10, 15, 20, 25, 30]) : G.pick([5, 6, 8, 9, 10, 12]);
    if (f === l || (f + l) * h > 230 || h > 23) return null;
    const s = 60 * G.int(6, 12), fast = s + 60 * h + f * h, slow = s + 60 * h - l * h, right = s + 60 * h;
    if (fast >= 1440 + 600) return null;
    const md = "There are two old clocks in the hall of a country house. The one by the door gains " + f + " minutes every hour; the one by the stairs loses " + l + (l === 1 ? " minute" : " minutes") + " every hour. This morning at " + clock(s) + " the housekeeper set both of them to the right time. When she passes them " + (right >= 1440 ? "during the night" : "later in the day") + ", the clock by the door shows " + clock(fast) + " and the clock by the stairs shows " + clock(slow) + ". Nobody has touched either of them in the meantime.\n\n**What is the right time at this moment?**";
    const mid = Math.round((fast + slow) / 2);
    return num("procedures", md, right, [mid, slow + f * h, fast - (f + l) * Math.round(h / 2), right + 60, right - 60, right + (f + l) * 2], clock, 5,
      "Beide Uhren entfernen sich je Stunde um " + f + " + " + l + " = " + (f + l) + " Minuten voneinander. Der Abstand beträgt jetzt " + (fast - slow) + " Minuten, also sind " + (fast - slow) + " : " + (f + l) + " = **" + h + " Stunden** vergangen: " + clock(s) + " + " + h + " h = **" + clock(right) + "**. Die Mitte zwischen beiden Anzeigen (" + clock(mid) + ") ist falsch, weil die Fehler verschieden groß sind.", G, { range: { min: 1, max: 3000 } });
  }

  function waage(level, G) {
    const R = G.pick([50, 100]), n1 = level >= 4 ? G.pick([3, 4]) : 1, n2 = level >= 4 ? G.pick([7, 9, 10]) : G.pick([5, 6]);
    const w = G.int(4, 18) * R + G.int(-R / 2 + 3, R / 2 - 3);
    const show1 = Math.round(w / R) * R, showM = Math.round((n1 * w) / R) * R;
    // possible weights: strictly inside the ranges, so that rounding of exact halves never matters
    const lo = Math.max(show1 - R / 2, n1 > 1 ? (showM - R / 2) / n1 : 0), hi = Math.min(show1 + R / 2, n1 > 1 ? (showM + R / 2) / n1 : 1e9);
    const inside = [];
    for (let d = 0; d < 400; d++) { const D = d * R, a = (D - R / 2) / n2, b = (D + R / 2) / n2; if (Math.max(a, lo) < Math.min(b, hi) - 0.05) inside.push(D); }
    if (inside.length < 4) return null;
    const top = G.chance(0.5), right = top ? inside[inside.length - 1] : inside[0];
    // leave out cases that depend on how exact halves are rounded
    if ([lo * n2, hi * n2].some((v) => Math.abs((((v + R / 2) % R) + R) % R) < 0.5 || Math.abs((((v + R / 2) % R) + R) % R) > R - 0.5)) return null;
    const kg = (g) => (g / 1000).toFixed(R === 50 ? 2 : 1) + " kg";
    const thing = G.pick(["a tin of paint", "a dictionary", "a bag of cement mix"]), pl = { "a tin of paint": "tins", "a dictionary": "dictionaries", "a bag of cement mix": "bags" }[thing];
    const md = "The scales in a parcel office round every weight to the nearest " + R + " g before they display it. When " + thing + " is put on the scales, the display shows " + kg(show1) + "." + (n1 > 1 ? " When " + n1 + " of the same " + pl + " are put on the scales together, the display shows " + kg(showM) + "." : "") + " All the " + pl + " have exactly the same weight, and the scales are in perfect order. The clerk now puts " + n2 + " of the " + pl + " on the scales together.\n\n**What is the " + (top ? "greatest" : "smallest") + " weight that the display could show?**";
    return num("procedures", md, right, [n2 * show1, n2 * show1 + (top ? R / 2 : -R / 2) + (R / 2), n2 * (show1 + (top ? R : -R)), n1 > 1 ? Math.round((n2 * showM) / n1 / R) * R : n2 * show1 + (top ? R : -R), top ? inside[0] : inside[inside.length - 1]].map((v) => Math.round(v / R) * R), kg, R,
      "Die Anzeige " + kg(show1) + " heißt: zwischen " + (show1 - R / 2) + " g und " + (show1 + R / 2) + " g." + (n1 > 1 ? " Aus " + kg(showM) + " für " + n1 + " Stück folgt: zwischen " + de(Math.round((10 * (showM - R / 2)) / n1) / 10) + " g und " + de(Math.round((10 * (showM + R / 2)) / n1) / 10) + " g je Stück; beide Angaben müssen gelten. Also" : " Also") +
        " wiegen " + n2 + " Stück zwischen " + de(Math.round(lo * n2)) + " g und " + de(Math.round(hi * n2)) + " g. Gerundet zeigt die Waage " + kg(inside[0]) + " bis " + kg(inside[inside.length - 1]) + ", " + (top ? "höchstens" : "mindestens") + " also **" + kg(right) + "**. Der Rundungsfehler wächst mit der Stückzahl.", G);
  }

  function reihe(level, G) {
    const n = level >= 4 ? 6 : 5, names = G.pickN(PEOPLE, n).map((p) => p[0]);
    const sol = G.shuffle(names), at = (o, x) => o.indexOf(x), all = perms(names), cl = [];
    const ORD = ["first", "second", "third", "fourth", "fifth", "sixth"];
    const add = (t, f, w) => { if (f(sol)) cl.push({ t, f, w }); };
    for (const a of names) for (const b of names) if (a !== b) {
      add(a + " finished immediately before " + b + ".", (o) => at(o, b) - at(o, a) === 1, 2);
      add(a + " finished some time before " + b + ", but not immediately before.", (o) => at(o, b) - at(o, a) > 1, 3);
      if (a < b) for (const k of [2, 3]) add("There were exactly " + (k === 2 ? "two" : "three") + " runners between " + a + " and " + b + ".", (o) => Math.abs(at(o, a) - at(o, b)) === k + 1, 3);
      if (a < b) add("There was exactly one runner between " + a + " and " + b + ".", (o) => Math.abs(at(o, a) - at(o, b)) === 2, 3);
    }
    for (const a of names) { add(a + " finished neither first nor last.", (o) => at(o, a) > 0 && at(o, a) < n - 1, 2); }
    const want = level >= 4 ? 5 : 4, pick = [];
    let left = all;
    for (const c of G.shuffle(cl)) {
      if (pick.length >= want) break;
      const next = left.filter(c.f);
      if (next.length < left.length && !(pick.length < want - 1 && next.length === 1)) { pick.push(c); left = next; }
    }
    if (left.length !== 1 || pick.length !== want) return null;
    if (pick.some((c, i) => all.filter((o) => pick.every((d, k) => k === i || d.f(o))).length < 2)) return null;
    const p = G.int(0, n - 1), right = sol[p];
    const opts = [right].concat(G.shuffle(names.filter((x) => x !== right)).slice(0, 4)).sort();
    const md = (n === 6 ? "Six" : "Five") + " friends, " + names.slice(0, -1).join(", ") + " and " + names[n - 1] + ", took part in a run through the park. No two of them reached the finishing line at the same time, and nobody else took part. Afterwards the following is known about the order in which they finished:\n\n" + pick.map((c) => "- " + c.t).join("\n") + "\n\n**Who finished " + (p === n - 1 ? "last" : ORD[p]) + "?**";
    return inOrder("procedures", md, opts, right, "Zeichne " + n + " leere Plätze und beginne mit den Angaben, die einen festen Abstand nennen; danach schließen die übrigen Angaben Plätze aus. Es bleibt nur eine Reihenfolge: **" + sol.join(" – ") + "**. Auf dem " + ["ersten", "zweiten", "dritten", "vierten", "fünften", "sechsten"][p] + " Platz: **" + right + "**.");
  }

  function sicher(level, G) {
    const C = ["red", "blue", "green", "yellow"], n = [G.int(3, 12), G.int(3, 12), G.int(2, 9), G.int(2, 8)];
    if (uniq(n).length < 3) return null;
    const kind = G.pick(level >= 4 ? ["zwei", "farben", "paare"] : ["gleich", "jede"]);
    const k = G.pick([3, 4, 5]);
    const goal = {
      gleich: { t: "at least " + ["", "", "", "three", "four", "five"][k] + " counters of the same colour", f: (y) => y.some((v) => v >= k) },
      jede: { t: "at least one counter of every colour", f: (y) => y.every((v) => v >= 1) },
      zwei: { t: "at least two red counters and at least two blue ones", f: (y) => y[0] >= 2 && y[1] >= 2 },
      farben: { t: "at least three counters of one colour and at least three of another", f: (y) => y.filter((v) => v >= 3).length >= 2 },
      paare: { t: "at least two counters of every colour", f: (y) => y.every((v) => v >= 2) },
    }[kind];
    let worst = -1, bad = null, min = 99;
    for (let a = 0; a <= n[0]; a++) for (let b = 0; b <= n[1]; b++) for (let c = 0; c <= n[2]; c++) for (let d = 0; d <= n[3]; d++) {
      const y = [a, b, c, d], s = a + b + c + d;
      if (!goal.f(y)) { if (s > worst) { worst = s; bad = y; } } else if (s < min) min = s;
    }
    const right = worst + 1, N = sum(n);
    if (right > N || min > N) return null;
    const [who, she] = G.pick(PEOPLE);
    const md = "A cloth bag contains " + N + " wooden counters for a board game: " + n.map((v, i) => v + " " + C[i]).slice(0, 3).join(", ") + " and " + n[3] + " yellow. Apart from their colour, the counters are exactly the same in size and shape. The light has gone out, and " + who + " takes counters out of the bag one after the other without being able to see their colours and without putting any of them back.\n\n**What is the smallest number of counters that " + she + " has to take out in order to be certain of having " + goal.t + "?**";
    return num("procedures", md, right, [min, right - 1, right + 1, N - Math.min(...n) + 1, 4 * (k - 1), Math.max(...n) + 1], String, 2,
      "»Certain« verlangt den **ungünstigsten Fall**: Wie viele kann man höchstens ziehen, ohne das Ziel zu erreichen? Das sind " + worst + " Stück, etwa " + bad.map((v, i) => v + " " + ["rote", "blaue", "grüne", "gelbe"][i]).join(", ") + ". Eine weitere erzwingt das Ziel: " + worst + " + 1 = **" + right + "**. Mit Glück genügten schon " + min + ", aber das ist nicht gefragt.", G, { range: { min: 1, max: N } });
  }

  const PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  function liga(level, G) {
    const T = G.pickN(["Ashford", "Barton", "Clifton", "Denby", "Elmsley", "Fenwick"], 4);
    const play = () => PAIRS.map(() => G.pick([0, 0, 1, 1, 2]));
    const stat = (r) => { const s = T.map(() => ({ w: 0, d: 0, l: 0, p: 0 })); r.forEach((x, i) => { const [a, b] = PAIRS[i]; if (x === 2) { s[a].d++; s[b].d++; s[a].p++; s[b].p++; } else { const [g, v] = x === 0 ? [a, b] : [b, a]; s[g].w++; s[g].p += 3; s[v].l++; } }); return s; };
    const s = stat(play()), pts = s.map((x) => x.p), draws = sum(s.map((x) => x.d)) / 2;
    if (!draws) return null;
    const order = [0, 1, 2, 3].sort((a, b) => pts[b] - pts[a]);
    const tab = table(["Team", "Points"], order.map((i) => [T[i], pts[i]]));
    const intro = "Four village teams played in a football tournament. Each team played each of the others exactly once. A team was given three points for a win and one point for a draw; there were no points for a defeat. The person who kept the records has lost the results, and only the final table has survived:\n\n" + tab + "\n\n";
    if (level < 4) return num("procedures", intro + "**How many of the matches ended in a draw?**", draws, [18 - sum(pts) + 1, 6 - draws, sum(pts) - 12, draws * 2, draws - 1], String, 1,
      "Es gab 4 × 3 : 2 = **6 Spiele**. Ein Sieg bringt zusammen 3 Punkte in die Tabelle, ein Unentschieden nur 2. Ohne Unentschieden wären es 18 Punkte; tatsächlich sind es " + sum(pts) + ". Jedes Unentschieden kostet einen Punkt: 18 − " + sum(pts) + " = **" + draws + "**.", G, { range: { min: 0, max: 6 } });
    // Meister: the record of one team follows from the points of all four, although its own points leave it open
    const i = G.int(0, 3), key = G.pick(["w", "d", "l"]);
    const vals = new Set();
    for (let m = 0; m < 729; m++) { const r = []; let q = m; for (let k = 0; k < 6; k++) { r.push(q % 3); q = Math.floor(q / 3); } const t = stat(r); if (t.every((x, k) => x.p === pts[k])) vals.add(t[i].w + "," + t[i].d + "," + t[i].l); }
    const own = [];
    for (let w = 0; w <= 3; w++) for (let d = 0; d + w <= 3; d++) if (3 * w + d === pts[i]) own.push([w, d, 3 - w - d]);
    if (own.length < 2 || vals.size !== 1) return null;
    const word = { w: "win", d: "draw", l: "lose" }[key];
    const right = s[i][key];
    const wege = own.map(([w, d, l]) => w + "–" + d + "–" + l).join(" oder ");
    return { type: "choice", lang: "en", label: LABEL.procedures, shuffle: false,
      md: intro + "**How many of its three matches did " + T[i] + " " + word + "?**",
      options: [0, 1, 2, 3].map((v) => ({ md: String(v), correct: v === right })).concat({ md: "The table does not say.", correct: false }),
      explain: pts[i] + " Punkte allein lassen zwei Bilanzen offen (Siege–Unentschieden–Niederlagen: " + wege + "). Zähle alle Punkte: " + sum(pts) + " statt 18 heißt **" + draws + " Unentschieden** im Turnier. Verteilt man sie so, dass alle vier Punktzahlen stimmen, hat " + T[i] + " die Bilanz " + s[i].w + "–" + s[i].d + "–" + s[i].l + ", also **" + right + "**." };
  }

  function mengen(level, G) {
    if (level >= 4) {
      const N = G.pick([80, 100, 120, 150, 200]), f = [0, 0, 0, 0].map(() => Math.round((N * G.pick([0.72, 0.76, 0.78, 0.8, 0.84, 0.85, 0.88, 0.9])) / 1));
      const right = sum(f) - 3 * N;
      if (right < 4 || uniq(f).length < 4) return null;
      const md = "A travel agency has asked its customers about their last holiday. All " + N + " of those who took part answered every question. " + f[0] + " of them were satisfied with the journey, " + f[1] + " with the hotel, " + f[2] + " with the food and " + f[3] + " with the excursions. The agency would like to write in its advertisement how many customers were satisfied with all four, but nobody has recorded which answers came from the same person. The owner wants to print only a number that is certain to be correct.\n\n**What is the greatest number for which the advertisement can truthfully say “At least … customers were satisfied with everything”?**";
      return num("procedures", md, right, [Math.min(...f), f[0] + f[1] - N, sum(f.slice(0, 3)) - 2 * N, Math.round(N * f.reduce((p, x) => (p * x) / N, 1)), 4 * N - sum(f)], String, 2,
        "Zähle die Unzufriedenen: " + f.map((x) => N - x).join(" + ") + " = " + (4 * N - sum(f)) + ". Im ungünstigsten Fall sind das lauter **verschiedene** Personen. Dann bleiben " + N + " − " + (4 * N - sum(f)) + " = **" + right + "**, die mit allem zufrieden waren. Mehr kann man nicht versprechen.", G);
    }
    const t = G.int(3, 9), ab = G.int(4, 14), bc = G.int(3, 12), ac = G.int(3, 12), a = G.int(6, 20), b = G.int(5, 18), c = G.int(4, 16), z = G.int(4, 15);
    const A = a + ab + ac + t, B = b + ab + bc + t, C = c + ac + bc + t, two = ab + bc + ac, N = a + b + c + two + t + z;
    const S = G.pick([["members of a sports club", "tennis", "badminton", "squash", "play"], ["pupils in the sixth form", "French", "Spanish", "German", "study"]]);
    const md = "All the " + N + " " + S[0] + " have been asked about their activities. " + A + " of them " + S[4] + " " + S[1] + ", " + B + " " + S[4] + " " + S[2] + " and " + C + " " + S[4] + " " + S[3] + ". There are " + t + " who " + S[4] + " all three, and " + z + " who " + S[4] + " none of them. The secretary wants to write to those who " + S[4] + " exactly two of the three, but the lists do not show how many there are.\n\n**How many letters will be needed?**";
    return num("procedures", md, two, [A + B + C - (N - z), A + B + C - N - 2 * t, two + 3 * t, A + B + C - (N - z) - 3 * t, N - z - t, two + t], String, 3,
      "Mindestens eins machen " + N + " − " + z + " = " + (N - z) + ". Die drei Zahlen addiert ergeben " + (A + B + C) + ", also " + (A + B + C - N + z) + " zu viel. Wer alle drei macht, ist dreimal statt einmal gezählt (" + t + " × 2 = " + 2 * t + " zu viel), wer genau zwei macht, einmal zu viel: " + (A + B + C - N + z) + " − " + 2 * t + " = **" + two + "**.", G);
  }

  function ofen(level, G) {
    const names = G.pickN(["the apple tart", "the carrot cake", "the lemon loaf", "the brownies", "the cheesecake", "the muffins"], level >= 4 ? 5 : 4);
    const jobs = names.map((n) => ({ n, b: 5 * G.int(4, 13), i: 5 * G.int(2, 11) }));
    const run = (o) => { let x = 0, y = 0; for (const j of o) { x += j.b; y = Math.max(x, y) + j.i; } return y; };
    const all = perms(jobs).map((o) => ({ o, t: run(o) })), right = Math.min(...all.map((r) => r.t)), given = run(jobs), worst = Math.max(...all.map((r) => r.t));
    if (given === right || all.filter((r) => r.t === right).length > all.length / 4) return null;
    const B = sum(jobs.map((j) => j.b)), I = sum(jobs.map((j) => j.i)), best = all.find((r) => r.t === right).o;
    const md = "For a school fair, two friends are going to make " + names.slice(0, -1).join(", ") + " and " + names.slice(-1) + ". Everything has been mixed and is ready. One of them looks after the oven, which holds only one thing at a time; the other decorates each thing as soon as it is out of the oven, also one at a time. Changing over takes no time. The table shows how many minutes are needed:\n\n" +
      table(["", "Baking", "Decorating"], jobs.map((j) => [j.n.replace("the ", ""), j.b, j.i])) + "\n\nThey can choose the order freely.\n\n**What is the shortest time in which everything can be baked and decorated?**";
    return num("procedures", md, right, [given, B + Math.min(...jobs.map((j) => j.i)), B, worst, I + Math.min(...jobs.map((j) => j.b)), B + I].filter((v) => v !== right), (v) => v + " minutes", 5,
      "Ziel: Weder am Ofen noch beim Verzieren unnötig warten. Zuerst kommt, was kurz bäckt, zuletzt, was schnell verziert ist. Eine beste Reihenfolge: **" + best.map((j) => j.n.replace("the ", "")).join(" – ") + "**, fertig nach **" + right + " Minuten**. In der Reihenfolge der Tabelle dauert es " + given + ". Kürzer als Backzeit plus kürzestes Verzieren (" + B + " + " + Math.min(...jobs.map((j) => j.i)) + ") geht es nie.", G);
  }

  function kurstage(level, G) {
    const M = [["January", 31], ["March", 31], ["April", 30], ["May", 31], ["June", 30], ["September", 30], ["October", 31]], NX = { January: "February", March: "April", April: "May", May: "June", June: "July", September: "October", October: "November" };
    const [m, len] = G.pick(M), start = G.int(3, 14), wd = G.int(0, 6), two = G.pickN([0, 1, 2, 3, 4], 2).sort((x, y) => x - y);
    const total = len - start + G.int(12, 26), end = start + total - len;
    const h1 = G.int(12, total - 16), hol = level >= 4 ? 7 : 1;
    const price = 50 * G.int(9, 20), reg = 100 * G.pick([5, 8, 10]);
    const days = [];
    for (let i = 0; i <= total; i++) { const d = (wd + i) % 7; if (two.includes(d)) days.push({ i, off: i >= h1 && i < h1 + hol }); }
    const n = days.filter((d) => !d.off).length, all = days.length;
    if (all === n || total < 25) return null;
    const date = (i) => (start + i <= len ? start + i + " " + m : start + i - len + " " + NX[m]);
    const off10 = level >= 4 ? G.pick([10, 20]) : 0, right = reg + n * price * (100 - off10) / 100;
    const [who, she] = G.pick(PEOPLE);
    const md = "A swimming course takes place on every " + DAY[two[0]] + " and " + DAY[two[1]] + " from " + DAY[wd] + ", " + date(0) + ", up to and including " + date(total) + ". " + (hol === 1 ? "There is no session on " + date(h1) + ", which is a public holiday." : "There are no sessions in the seven days from " + date(h1) + " to " + date(h1 + 6) + ", because the pool is being cleaned.") +
      " Every session costs " + money(price) + ", and there is a single registration fee of " + money(reg) + ". " + (off10 ? "Students pay " + off10 + "% less for the sessions, but not for the registration. " + who + " is a student" : who + " has " + (she === "she" ? "her" : "his") + " own towel and does not need to hire one for 80p") + " and is going to take part in every session. (" + m + " has " + len + " days.)\n\n**How much does " + she + " have to pay altogether?**";
    return num("procedures", md, right, [reg + (all * price * (100 - off10)) / 100, reg + ((n - 1) * price * (100 - off10)) / 100, (n * price * (100 - off10)) / 100, off10 ? ((reg + n * price) * (100 - off10)) / 100 : right + 80 * n, reg + ((n + 1) * price * (100 - off10)) / 100, off10 ? reg + n * price : reg + 2 * n * price], money, 50,
      "Vom ersten bis zum letzten Tag sind es " + (total + 1) + " Tage, also " + Math.floor((total + 1) / 7) + " volle Wochen und " + ((total + 1) % 7) + " Tage. Termine: " + days.map((d) => date(d.i) + (d.off ? " (entfällt)" : "")).join(", ") + ". Das sind **" + n + " Termine**. " + n + " × " + money(price) + (off10 ? " × " + (100 - off10) + " %" : "") + " + " + money(reg) + " = **" + money(right) + "**.", G);
  }

  // ================================================================ Identifying Similarity
  const RULES = [
    { t: "a · b − a", f: (a, b) => a * b - a }, { t: "a · b + b", f: (a, b) => a * b + b }, { t: "2 · a + 3 · b", f: (a, b) => 2 * a + 3 * b }, { t: "3 · a + 2 · b", f: (a, b) => 3 * a + 2 * b },
    { t: "a · a − b", f: (a, b) => a * a - b }, { t: "a + b · b", f: (a, b) => a + b * b }, { t: "2 · (a + b)", f: (a, b) => 2 * (a + b) }, { t: "a · b − (a + b)", f: (a, b) => a * b - a - b },
    { t: "4 · a − b", f: (a, b) => 4 * a - b }, { t: "a · a + b", f: (a, b) => a * a + b }, { t: "(a − b) · a", f: (a, b) => (a - b) * a }, { t: "a · (b + 2)", f: (a, b) => a * (b + 2) },
  ];
  function regel(level, G) {
    const r = G.pick(level >= 4 ? RULES : RULES.slice(0, 9));
    const pair = () => { const b = G.int(2, 7); return [G.int(b + 1, b + 6), b]; };
    const ex = Array.from({ length: 4 }, pair);
    if (new Set(ex.map(String)).size < 4) return null;
    if (RULES.filter((q) => ex.every(([a, b]) => q.f(a, b) === r.f(a, b))).length !== 1) return null;
    const row = ([a, b], v) => a + ", " + b + ", " + v;
    const p = Array.from({ length: 5 }, pair);
    if (new Set(p.concat(ex).map(String)).size < 9) return null;
    // no second linear rule with small whole numbers may fit all four lines
    let fits = 0;
    for (let u = -6; u <= 9; u++) for (let v = -6; v <= 9; v++) { const c = r.f(...ex[0]) - u * ex[0][0] - v * ex[0][1]; if (ex.every(([a, b]) => u * a + v * b + c === r.f(a, b))) fits++; }
    if (fits > (/[ab] · [ab(]|\) · a/.test(r.t) ? 0 : 1)) return null;
    const right = row(p[0], r.f(...p[0])), wrong = [];
    const others = G.shuffle(RULES.filter((q) => q !== r && ex.some(([a, b]) => q.f(a, b) === r.f(a, b)))).concat(G.shuffle(RULES.filter((q) => q !== r)));
    for (let i = 1; i < 5; i++) { const q = others.find((o) => !o.u && o.f(...p[i]) !== r.f(...p[i]) && o.f(...p[i]) > 0); if (!q) return null; others.splice(others.indexOf(q), 1); wrong.push(Object.assign({ md: row(p[i], q.f(...p[i])) }, { why: "Nach derselben Regel müsste hier " + r.f(...p[i]) + " stehen." })); }
    return pickOne("similarity", "A machine is fed with two whole numbers and prints a third. It always works in the same way: the first number and the second number are combined by means of simple arithmetic, and the order of the two matters. These are the first four lines that it has printed (first number, second number, result):\n\n" + table(["First", "Second", "Result"], ex.map((e) => [e[0], e[1], r.f(...e)])) +
      "\n\n**Which one of the following lines could have been printed by the same machine?**", right, wrong,
      "Mit a für die erste und b für die zweite Zahl passt auf alle vier Zeilen nur **" + r.t + "**: " + ex.map((e) => row(e, r.f(...e))).join("; ") + ". Probiere die Regel an jeder Zeile aus, denn eine einzelne Zeile passt zu vielen Regeln. Richtig ist **" + right + "**.");
  }

  function pie(v, rot, width, label) {
    const S = sum(v); let a = rot || 0, b = "";
    v.forEach((x, i) => {
      const e = a + (2 * Math.PI * x) / S, P = (t) => (60 + 54 * Math.sin(t)).toFixed(2) + " " + (60 - 54 * Math.cos(t)).toFixed(2);
      b += '<path d="M60 60 L' + P(a) + " A54 54 0 " + (e - a > Math.PI ? 1 : 0) + " 1 " + P(e) + ' Z" style="fill:currentColor;fill-opacity:' + [0.75, 0.5, 0.28, 0.1][i % 4] + ';stroke:currentColor;stroke-width:1.2"/>';
      a = e;
    });
    return svg(120, 120, b, width || 110, label);
  }
  function diagramm(level, G) {
    const asPie = G.chance(0.5), n = asPie ? 4 : 5, mixed = level >= 4;
    const things = G.pick([["Fiction", "History", "Travel", "Science", "Cookery"], ["Tea", "Coffee", "Juice", "Water", "Soup"], ["Bus", "Train", "Bicycle", "Car", "On foot"]]).slice(0, n);
    const v = things.map(() => 4 * G.int(2, 14)), T = sum(v);
    const norm = (x) => { const m = asPie ? sum(x) : Math.max(...x); return x.map((y) => y / m); };
    const eps = asPie ? 0.09 : 0.16;
    const key = (x) => { const y = norm(x); return mixed ? y.sort((p, q) => q - p) : y; };
    // round tables and cyclic shifts look alike in a pie: compare all turns and both directions unless the order is free
    const diff = (x, y) => { const p = key(x), q = key(y); return Math.max(...p.map((a, i) => Math.abs(a - q[i]))); };
    const s = v.slice().sort((a, b) => a - b);
    for (let i = 1; i < n; i++) if ((s[i] - s[i - 1]) / (asPie ? T : s[n - 1]) < eps * 0.75) return null;
    const wrong = [];
    for (let k = 0; k < 400 && wrong.length < 4; k++) {
      let w = v.slice(); const i = G.int(0, n - 1), j = G.int(0, n - 1);
      if (i === j) continue;
      if (!mixed && G.chance(0.4)) [w[i], w[j]] = [w[j], w[i]];
      else if (G.chance(0.5)) { const d = 4 * G.int(3, 7); w[i] += d; w[j] -= d; }
      else w[i] = 4 * G.int(2, 14);
      if (Math.min(...w) < 8) continue;
      if (diff(w, v) < eps || wrong.some((o) => diff(o, w) < eps)) continue;
      wrong.push(w);
    }
    if (wrong.length < 4) return null;
    const draw = (x, k) => {
      const y = mixed ? G.shuffle(x) : x;
      return { md: "Chart with the proportions " + y.join(" : "), svg: asPie ? pie(y, mixed ? G.r() * 6 : 0) : bars(null, [y], null, { values: false, w: 150, h: 96, width: 150 }) };
    };
    const kind = asPie ? "pie chart" : "bar chart";
    const md = "The table shows how the " + T + " " + ({ Fiction: "books borrowed from a small library", Tea: "drinks sold at a kiosk", Bus: "journeys made by the employees of a firm" })[things[0]] + " on one day were divided among " + (n === 4 ? "four" : "five") + " groups.\n\n" + table(things, [v]) + "\n\nA student has turned the figures into a " + kind + " but has forgotten to label it. " +
      (mixed ? "The groups in the chart are not in the same order as in the table." : asPie ? "The groups are in the same order as in the table, clockwise from the top, and the darkest part comes first." : "The groups are in the same order as in the table, from left to right.") + "\n\n**Which one of the following is the student's chart?**";
    const big = Math.max(...v), sm = Math.min(...v);
    return pickOne("similarity", md, draw(v), wrong.map(draw), "Vergleiche **Verhältnisse**, nicht Zahlen: " + (asPie ? "Der Anteil am Ganzen ist " + v.map((x, i) => things[i] + " " + Math.round((100 * x) / T) + " %").join(", ") + "." : "Der höchste Balken gehört zu " + big + ", der niedrigste zu " + sm + ", das sind " + Math.round((100 * sm) / big) + " % davon. Alle in Prozent des höchsten: " + v.map((x) => Math.round((100 * x) / big)).join(", ") + ".") + (mixed ? " Weil die Reihenfolge frei ist, ordne die Werte zuerst der Größe nach und suche dieselbe Abstufung." : " Prüfe zuerst Größtes und Kleinstes, dann die übrigen."), { columns: 2 });
  }

  // tiles made of squares: the same tile turned round, not turned over
  const normT = (c) => { const x = Math.min(...c.map((p) => p[0])), y = Math.min(...c.map((p) => p[1])); return c.map((p) => [p[0] - x, p[1] - y]).sort((p, q) => p[0] - q[0] || p[1] - q[1]); };
  const turn = (c) => normT(c.map(([x, y]) => [-y, x])), flip = (c) => normT(c.map(([x, y]) => [-x, y]));
  const turns = (c) => { const r = [normT(c)]; for (let i = 0; i < 3; i++) r.push(turn(r[i])); return r; };
  const classT = (c) => turns(c).map(String).sort()[0];
  function grow(G, n) {
    const c = [[0, 0]];
    while (c.length < n) { const [x, y] = G.pick(c), [a, b] = G.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); if (!c.some((p) => p[0] === x + a && p[1] === y + b)) c.push([x + a, y + b]); }
    return normT(c);
  }
  const linked = (c) => { const seen = [c[0]]; for (let i = 0; i < seen.length; i++) for (const p of c) if (!seen.includes(p) && Math.abs(p[0] - seen[i][0]) + Math.abs(p[1] - seen[i][1]) === 1) seen.push(p); return seen.length === c.length; };
  function tileSvg(c, width, label) {
    const w = Math.max(...c.map((p) => p[0])) + 1, h = Math.max(...c.map((p) => p[1])) + 1, m = Math.max(w, h, 4) * 20 + 8, ox = (m - 20 * w) / 2, oy = (m - 20 * h) / 2;
    return svg(m, m, c.map(([x, y]) => '<rect x="' + (ox + 20 * x) + '" y="' + (oy + 20 * y) + '" width="20" height="20" style="fill:var(--accent);fill-opacity:0.35;stroke:currentColor;stroke-width:1.4"/>').join(""), width || 104, label);
  }
  function kachel(level, G) {
    const t = grow(G, level >= 4 ? 7 : 5);
    const own = classT(t), mir = flip(t);
    if (classT(mir) === own || new Set(turns(t).map(String)).size < 4) return null;
    if (Math.max(...t.flat()) > 4) return null;
    const show = turns(t)[0], right = G.pick(turns(t).slice(1)), wrong = G.shuffle(turns(mir)).slice(0, 2);
    for (let k = 0; k < 300 && wrong.length < 4; k++) {
      const c = G.pick([t, mir]).slice(), i = G.int(0, c.length - 1); c.splice(i, 1);
      const [x, y] = G.pick(c), [a, b] = G.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      if (c.some((p) => p[0] === x + a && p[1] === y + b)) continue;
      const d = c.concat([[x + a, y + b]]);
      if (!linked(d)) continue;
      const e = G.pick(turns(d));
      if (classT(e) === own || classT(e) === classT(mir) || wrong.some((w) => classT(w) === classT(e)) || Math.max(...e.flat()) > 4) continue;
      wrong.push(e);
    }
    if (wrong.length < 4) return null;
    const o = (c, why) => ({ md: "Tile with squares at " + c.map((p) => p.join("/")).join(", "), svg: tileSvg(c), why });
    const pic = G.shuffle(wrong.map((c) => o(c, classT(c) === classT(mir) ? "Das ist das Spiegelbild: Man müsste das Teil umdrehen." : "Hier liegt ein Quadrat an einer anderen Stelle.")));
    return pickOne("similarity", "A tile for a mosaic consists of " + t.length + " equal squares that are joined along their edges. The upper side of the tile is glazed and the lower side is rough, so it has to be laid with the glazed side facing upwards. The drawing shows the tile from above. It may be turned round on the floor in any direction, but it must not be turned over.\n\n**Which one of the following shows the same tile from above after it has been turned round?**",
      o(right), pic, "Suche ein auffälliges Merkmal (die längste Reihe und was an ihr hängt) und gehe von dort in derselben Drehrichtung weiter. Beim **Spiegelbild** stimmt alles bis auf die Seite: Was links lag, liegt rechts. Drehen allein ändert die Umlaufrichtung nie.", { columns: 2, svg: tileSvg(show, 130, "The tile") });
  }

  // nets of a cube, folded by rolling a cube over them
  const NETS = ["1000,1111,1000", "1000,1111,0100", "1000,1111,0010", "1000,1111,0001", "0100,1111,0100", "0100,1111,0010", "11000,01110,00010", "1100,0111,0100", "1100,0111,0010", "11000,01100,00110", "11100,00111"]
    .map((s) => s.split(",").flatMap((r, y) => r.split("").map((c, x) => (c === "1" ? [x, y] : null)).filter(Boolean)));
  function fold(net) {
    // state: which face lies [down, up, north, south, east, west]
    const start = [0, 5, 1, 4, 2, 3], face = {}, todo = [[net[0], start]];
    const roll = { "1,0": ([d, u, n, s, e, w]) => [e, w, n, s, u, d], "-1,0": ([d, u, n, s, e, w]) => [w, e, n, s, d, u], "0,1": ([d, u, n, s, e, w]) => [s, n, d, u, e, w], "0,-1": ([d, u, n, s, e, w]) => [n, s, u, d, e, w] };
    while (todo.length) {
      const [c, st] = todo.pop(); if (face[c] != null) continue;
      face[c] = st[0];
      for (const k of Object.keys(roll)) { const [a, b] = k.split(",").map(Number), q = net.find((p) => p[0] === c[0] + a && p[1] === c[1] + b); if (q && face[q] == null) todo.push([q, roll[k](st)]); }
    }
    return net.map((c) => face[c]); // opposite faces add up to five
  }
  // the 24 turns of a cube as permutations of its faces, generated from two quarter turns
  const TURNS = (() => {
    const gen = [([d, u, n, s, e, w]) => [d, u, e, w, s, n], ([d, u, n, s, e, w]) => [e, w, n, s, u, d]];
    const at = (o) => [o[0], o[2], o[4], o[5], o[3], o[1]]; // back to face numbers 0 d, 1 n, 2 e, 3 w, 4 s, 5 u
    const list = [[0, 5, 1, 4, 2, 3]], seen = new Set([String(list[0])]);
    for (let i = 0; i < list.length; i++) for (const g of gen) { const x = g(list[i]); if (!seen.has(String(x))) { seen.add(String(x)); list.push(x); } }
    return list.map(at);
  })();
  function netSvg(net, val, width, label) {
    const c = normT(net.map((p, i) => [p[0], p[1], i])), at = net.map((p) => { const x = Math.min(...net.map((q) => q[0])), y = Math.min(...net.map((q) => q[1])); return [p[0] - x, p[1] - y]; });
    const w = Math.max(...at.map((p) => p[0])) + 1, h = Math.max(...at.map((p) => p[1])) + 1;
    return svg(w * 26 + 6, h * 26 + 6, at.map(([x, y], i) => '<rect x="' + (3 + 26 * x) + '" y="' + (3 + 26 * y) + '" width="26" height="26" style="fill:var(--accent);fill-opacity:0.14;stroke:currentColor;stroke-width:1.3"/><text x="' + (16 + 26 * x) + '" y="' + (21 + 26 * y) + '" text-anchor="middle" font-size="14" fill="currentColor">' + val[i] + "</text>").join(""), width || w * 28 + 6, label);
  }
  function wuerfelnetz(level, G) {
    const spin = (n) => { let c = n.slice(); const k = G.int(0, 3), m = G.chance(0.5); for (let i = 0; i < k; i++) c = c.map(([x, y]) => [-y, x]); if (m) c = c.map(([x, y]) => [-x, y]); return c; };
    const o = (net, val, why) => ({ md: "Net " + net.map((p, i) => p.join("/") + " = " + val[i]).join(", "), svg: netSvg(net, val), why });
    if (level < 4) {
      const nets = G.pickN(NETS, 5).map(spin), sums = (net, val) => { const f = fold(net); let bad = 0; for (let i = 0; i < 6; i++) if (val[i] + val[f.indexOf(5 - f[i])] !== 7) bad++; return bad; };
      const die = (net) => { const f = fold(net), num = {}; const three = G.shuffle([1, 2, 3]); [[0, 5], [1, 4], [2, 3]].forEach(([a, b], i) => { const s = G.chance(0.5); num[a] = s ? three[i] : 7 - three[i]; num[b] = 7 - num[a]; }); return f.map((x) => num[x]); };
      const right = die(nets[0]); if (sums(nets[0], right)) return null;
      const wrong = nets.slice(1).map((net) => { const v = die(net); for (let k = 0; k < 40; k++) { const w = v.slice(), i = G.int(0, 5), j = G.int(0, 5); [w[i], w[j]] = [w[j], w[i]]; if (sums(net, w)) { const f = fold(net); const x = w.findIndex((n, q) => n + w[f.indexOf(5 - f[q])] !== 7); return o(net, w, "Hier liegen " + Math.min(w[x], w[f.indexOf(5 - f[x])]) + " und " + Math.max(w[x], w[f.indexOf(5 - f[x])]) + " einander gegenüber."); } } return null; });
      if (wrong.some((w) => !w)) return null;
      return pickOne("similarity", "On an ordinary dice, the numbers on opposite faces always add up to seven: 1 lies opposite 6, 2 opposite 5 and 3 opposite 4. A teacher has drawn five different nets on cardboard and written the numbers from 1 to 6 on each of them. Every one of the nets can be cut out and folded into a cube, but only one of the cubes has its numbers arranged like those of an ordinary dice.\n\n**Which one is it?**", o(nets[0], right), wrong,
        "Liegen im Netz drei Felder in einer geraden Reihe, so liegen das erste und das dritte nach dem Falten **gegenüber** (immer eins dazwischen). Um die Ecke herum gilt dasselbe für die Enden eines Z. Prüfe so die drei Paare 1–6, 2–5 und 3–4.", { columns: 2 });
    }
    // Meister: the same cube from another net; mirror images do not count
    const L = G.shuffle(["K", "L", "M", "N", "P", "R"]), nets = G.pickN(NETS, 6).map(spin);
    const cube = []; L.forEach((x, i) => { cube[i] = x; });
    const paint = (net, cb) => fold(net).map((f) => cb[f]);
    const same = (a, b) => TURNS.some((p) => p.every((q, i) => a[i] === b[q]));
    const mirror = cube.slice(); [mirror[2], mirror[3]] = [mirror[3], mirror[2]];
    const swap = (i, j) => { const c = cube.slice(); [c[i], c[j]] = [c[j], c[i]]; return c; };
    const bad = [mirror, swap(0, 1), swap(1, 2), swap(4, 2)];
    if (bad.some((b) => same(b, cube))) return null;
    const pick = TURNS[G.int(0, 23)], right = pick.map((q) => cube[q]);
    if (!same(right, cube)) return null;
    const wrong = bad.map((b, i) => o(nets[i + 2], paint(nets[i + 2], G.pick(TURNS).map((q) => b[q])), i === 0 ? "Gegenüberliegende Felder stimmen, aber die Umlaufrichtung ist gespiegelt." : "Hier liegen andere Buchstaben einander gegenüber."));
    const opp = [[0, 5], [1, 4], [2, 3]].map(([a, b]) => cube[a] + "–" + cube[b]).join(", ");
    return pickOne("similarity", "The drawing shows a net that has been printed with six letters. It is folded into a cube in such a way that the letters are on the outside. The same cube can also be made from other nets. All the nets below are folded in the same way, again with the letters on the outside. It does not matter which way up the letters are.\n\n**Which one of the following nets makes the same cube as the one in the drawing?**", o(nets[1], paint(nets[1], right)), wrong,
      "Erster Schritt: gegenüberliegende Paare bestimmen (immer ein Feld dazwischen): " + opp + ". Damit scheiden drei Netze aus. Zweiter Schritt: die **Umlaufrichtung** an einer Ecke, an der drei Felder zusammenstoßen. Ist sie umgekehrt, hat man das Spiegelbild und nicht denselben Würfel.", { columns: 2, svg: netSvg(nets[0], paint(nets[0], cube), null, "Net of a cube") });
  }

  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
  const segSvg = (digits) => {
    const S = { a: [6, 2, 22, 2], b: [24, 4, 24, 22], c: [24, 26, 24, 44], d: [6, 46, 22, 46], e: [4, 26, 4, 44], f: [4, 4, 4, 22], g: [6, 24, 22, 24] };
    let b = "";
    digits.forEach((on, i) => { const x = 8 + i * 36 + (i > 1 ? 14 : 0); for (const k of "abcdefg") { const [x1, y1, x2, y2] = S[k]; b += '<line x1="' + (x + x1) + '" y1="' + (8 + y1) + '" x2="' + (x + x2) + '" y2="' + (8 + y2) + '" stroke="currentColor" stroke-width="' + (on.includes(k) ? 4.5 : 1) + '" stroke-linecap="round" stroke-opacity="' + (on.includes(k) ? 1 : 0.13) + '"/>'; } });
    b += '<circle cx="86" cy="24" r="2.6" fill="currentColor"/><circle cx="86" cy="42" r="2.6" fill="currentColor"/>';
    return svg(172, 64, b, 240, "Digital display");
  };
  function anzeige(level, G) {
    const k = level >= 4 ? 2 : 1, off = G.pickN("abcdefg".split(""), k);
    const T = (m) => clock(m).replace(":", "").split("").map(Number);
    const cut = (d, o) => SEG[d].split("").filter((s) => !o.includes(s)).sort().join("");
    const sets = []; const A = "abcdefg";
    for (let i = 0; i < 7; i++) { if (k === 1) sets.push([A[i]]); else for (let j = i + 1; j < 7; j++) sets.push([A[i], A[j]]); }
    const t = G.int(0, 1439), shown = T(t).map((d) => cut(d, off));
    if (T(t).filter((d, i) => shown[i] !== cut(d, [])).length < 2 || shown.some((s) => !s)) return null;
    const could = (m) => sets.some((o) => T(m).every((d, i) => cut(d, o) === shown[i]));
    const near = [];
    for (let m = 0; m < 1440; m++) if (!could(m)) { const x = sum(T(m).map((d, i) => { const a = cut(d, []), b = shown[i]; return A.split("").filter((s) => a.includes(s) !== b.includes(s)).length; })); near.push({ m, x: x + (T(m).filter((d, i) => d === T(t)[i]).length === 3 ? -2 : 0) }); }
    near.sort((a, b) => a.x - b.x);
    const wrong = G.shuffle(near.slice(0, 12)).slice(0, 4).map((x) => x.m);
    const NAME = { a: "oben", b: "rechts oben", c: "rechts unten", d: "unten", e: "links unten", f: "links oben", g: "Mitte" };
    const list = [t].concat(wrong).sort((a, b) => a - b);
    return { type: "choice", lang: "en", label: LABEL.similarity, shuffle: false, svg: segSvg(shown),
      md: "The digits of a digital clock are made up of seven short bars each. The clock shows the time from 00:00 to 23:59, but it is faulty: in each of the four digits, the same " + (k === 1 ? "bar never lights up" : "two bars never light up") + ". All the other bars work as they should. The drawing shows the clock at a certain moment; bars that are not lit are drawn faintly.\n\n**Which one of the following could be the time at this moment?**",
      options: list.map((m) => ({ md: clock(m), correct: m === t })),
      explain: "Lege jede Uhrzeit über die Anzeige: In allen vier Ziffern darf nur **" + (k === 1 ? "derselbe Balken" : "dasselbe Paar von Balken") + "** fehlen, und nirgends darf einer zu viel leuchten. Bei **" + clock(t) + "** fehlt überall " + off.map((s) => "»" + NAME[s] + "«").join(" und ") + ". Bei den anderen Zeiten leuchtet ein Balken, den die Ziffer nicht hat, oder es fehlen verschiedene." };
  }

  const WORDS = ["LETTER", "COFFEE", "BALLOON", "TOMORROW", "BANANA", "PEPPER", "SUCCESS", "ADDRESS", "COMMITTEE", "POSSESS", "ASSESS", "INITIAL", "BUTTER", "BOTTOM", "TATTOO", "COTTON", "MAMMAL", "EXCELLENT", "NONSENSE", "SENTENCE", "PARALLEL", "VACANCY", "STATISTICS", "ANTENNA"];
  const PHRASES = ["MEET ME", "TEN TENTS", "NOON TRAIN", "SEND TEA", "RED DOOR", "LAST STREET", "SEVEN EVES", "OPERA ROOF", "STATION TEN", "GREEN GATE", "ROSE GARDEN", "MARKET TREE"];
  const pattern = (w) => { const m = {}; let k = 0; return w.split("").map((c) => (c === " " ? " " : (m[c] = m[c] || ++k))).join("."); };
  function geheimwort(level, G) {
    const w = G.pick(level >= 4 ? PHRASES : WORDS), AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const code = (p) => { const key = {}, sh = G.shuffle(AB); let i = 0; return p.split("").map((c) => (c === " " ? " " : (key[c] = key[c] || (() => { while (w.includes(sh[i]) && G.chance(0.7)) i++; return sh[i++]; })()))).join(""); };
    const right = code(w), wrong = [], pats = [pattern(w)];
    for (let k = 0; k < 300 && wrong.length < 4; k++) {
      const c = w.split(""), i = G.int(0, c.length - 1), j = G.int(0, c.length - 1);
      if (c[i] === " " || c[j] === " " || i === j) continue;
      if (G.chance(0.5)) c[i] = c[j]; else if (G.chance(0.5)) [c[i], c[j]] = [c[j], c[i]]; else c[i] = "1";
      const p = c.join("");
      if (pats.includes(pattern(p))) continue;
      pats.push(pattern(p)); wrong.push(code(p));
    }
    if ([right].concat(wrong).some((x) => x.split("").some((c, i) => c !== " " && c === w[i]))) return null;
    if (wrong.length < 4 || right.length !== w.length || wrong.some((x) => x.length !== w.length || pattern(x) === pattern(w)) || pattern(right) !== pattern(w)) return null;
    const rep = uniq(w.replace(" ", "").split("")).filter((c) => w.split(c).length > 2).map((c) => c + " an den Stellen " + w.replace(" ", "").split("").map((x, i) => (x === c ? i + 1 : 0)).filter(Boolean).join(", "));
    return pickOne("similarity", "Two friends send each other messages in a simple code. Each letter of the alphabet is replaced by another letter. The same letter is always replaced by the same letter, and two different letters are never replaced by the same one." + (level >= 4 ? " Spaces between words are left as they are." : "") + " For every message they agree on a new code, so it is of no use to know an old message. In today's message one of them has written down " + (level >= 4 ? "the words" : "the word") + " **" + w + "**.\n\n**Which one of the following could be the coded version?**",
      right, wrong, "Nicht die Buchstaben zählen, sondern das **Muster der Wiederholungen**: " + (rep.length ? rep.join("; ") + ". " : "") + "An genau diesen Stellen, und nur dort, muss auch im Code derselbe Buchstabe stehen. Das leistet nur **" + right + "**.");
  }

  function angebote(level, G) {
    const p = G.pick([40, 48, 50, 60, 64, 80]); // pence per 100 g
    const S = G.pick([["cheese", "The delicatessen in the market hall sells mountain cheese"], ["coffee", "The roasting house by the harbour sells ground coffee"], ["nuts", "The health food shop at the station sells mixed nuts"]]);
    const F = [
      (q) => { const g = G.pick([350, 450, 550, 650, 850]); return { md: g + " g for " + money((q * g) / 100), g, c: (q * g) / 100, n: [], w: g + " g kosten " + money((q * g) / 100) }; },
      (q) => { const g = G.pick([300, 400, 500, 600]), full = (q * g * 3) / 200; return { md: "three packs of " + g + " g for the price of two, at " + money(full) + " a pack", g: 3 * g, c: 2 * full, n: [full], w: 3 * g + " g kosten 2 × " + money(full) + " = " + money(2 * full) }; },
      (q) => { const g = G.pick([400, 600, 800]), full = (q * g) / 75; return { md: "a pack of " + g + " g, normally " + money(full) + ", with 25% off", g, c: full * 0.75, n: [full], w: g + " g kosten 75 % von " + money(full) + " = " + money(full * 0.75) }; },
      (q) => { const g = G.pick([400, 600, 800]), all = g * 1.25; return { md: "a pack of " + g + " g with an extra 25% free, for " + money((q * all) / 100), g: all, c: (q * all) / 100, w: "125 % von " + g + " g = " + all + " g kosten " + money((q * all) / 100) }; },
      (q) => { const g = G.pick([250, 300, 350]), one = Math.round((q * g * 2) / 100 / 1.5); return { md: "two packs of " + g + " g, the first for " + money(one) + " and the second for half of that", g: 2 * g, c: one * 1.5, n: [one / 2], w: 2 * g + " g kosten " + money(one) + " + " + money(one / 2) + " = " + money(one * 1.5) }; },
    ];
    const base = level >= 4 ? F[G.pick([1, 2, 3])](p) : F[0](p);
    const fs = G.shuffle(F), pr = G.shuffle([-0.2, -0.125, 0.125, 0.2, 0.25, -0.1]).slice(0, 4).map((d) => Math.round(p * (1 + d)));
    const opts = fs.map((f, i) => f(i ? pr[i - 1] : p));
    const ok = (o) => [o.c].concat(o.n || []).every((v) => Math.abs(v - Math.round(v)) < 1e-6);
    if (!ok(base) || !opts.every(ok) || opts[0].md === base.md) return null;
    const per = (o) => (o.c * 100) / o.g;
    if (Math.abs(per(opts[0]) - per(base)) > 1e-9 || opts.slice(1).some((o) => Math.abs(per(o) - per(base)) < 0.03 * p)) return null;
    if (/\.\d*[1-9]\d{2,}/.test(opts.map((o) => o.md).join())) return null;
    const say = (o) => de(Math.round(per(o) * 10) / 10) + "p je 100 g";
    return pickOne("similarity", S[1] + ". Today's offer is **" + base.md + "**. A customer who often buys " + S[0] + " there has collected the offers of five other shops. The quality is the same everywhere, and all five shops are equally close. In one of them, " + S[0] + " costs exactly the same per 100 g as in today's offer; in the others it is either dearer or cheaper.\n\n**Which one of the following offers is it?**", cap(opts[0].md), opts.slice(1).map((o) => ({ md: cap(o.md), why: o.w + ": " + say(o) + "." })),
      "Alles auf **Pence je 100 g** bringen. Vorgabe: " + base.w + ", also " + say(base) + ". Richtig: " + opts[0].w + ", ebenfalls " + say(opts[0]) + ". Bei »25 % extra« wächst die Menge, bei »25 % off« sinkt der Preis; das ist nicht dasselbe.");
  }

  function lineSvg(pts, label) {
    const X = Math.max(...pts.map((p) => p[0])), Y = Math.max(...pts.map((p) => p[1]));
    const P = pts.map(([x, y]) => (14 + (120 * x) / X).toFixed(1) + "," + (78 - (66 * y) / Y).toFixed(1)).join(" ");
    return svg(146, 94, '<path d="M14 6 V78 H140" fill="none" stroke="currentColor" stroke-width="1.2"/><polyline points="' + P + '" style="fill:none;stroke:var(--accent);stroke-width:2.4;stroke-linejoin:round"/><text x="140" y="90" text-anchor="end" font-size="9" fill="currentColor">time</text><text x="18" y="12" font-size="9" fill="currentColor">distance</text>', 170, label);
  }
  function wegzeit(level, G) {
    // flags: first part fast?, stop on the way?, second part fast?, stay at the goal?, way back fast?
    const f = { eins: G.chance(0.5), halt: G.chance(0.6), zwei: G.chance(0.5), bleib: G.chance(0.6), rück: G.chance(0.5) };
    if (f.eins === f.zwei && !f.halt && level >= 4) return null;
    const path = (g, total) => {
      let t = 0, d = 0; const p = [[0, 0]];
      const go = (dt, dd) => { t += dt; d += dd; p.push([t, d]); };
      go(g.eins ? 1.1 : 3, 5); if (g.halt) go(1.8, 0); go(g.zwei ? 1.1 : 3, 5); if (g.bleib) go(2, 0);
      if (total) go(g.rück ? 2 : 5.4, 10); else go(g.rück ? 2 : 5.4, -10);
      return p;
    };
    const [n, she] = G.pick(PEOPLE);
    const word = (b) => (b ? "fast, by bicycle" : "slowly, on foot");
    const st = n + " visits a friend who lives at the other end of a straight road. " + cap(she) + " covers the first half of the way " + word(f.eins) + ". " +
      (f.halt ? "Halfway there, " + she + " stops at a café for some time. " : "Halfway there, " + she + " does not lose any time. ") +
      "The second half " + she + " covers " + (f.zwei === f.eins ? "in the same way and at the same speed. " : word(f.zwei) + ". ") +
      (f.bleib ? cap(she) + " stays with the friend for a while. " : "The friend is not at home, and " + n + " turns round at once. ") +
      (f.rück ? "The whole of the way back " + she + " travels fast, in a car, and does not stop." : "The whole of the way back " + she + " walks slowly and does not stop.");
    const flips = G.shuffle(["eins", "halt", "zwei", "bleib", "rück"]).slice(0, level >= 4 ? 4 : 3).map((k) => Object.assign({}, f, { [k]: !f[k] }));
    const draws = [path(f)].concat(flips.map((g) => path(g)), level >= 4 ? [] : [path(f, true)]);
    const W = { eins: "die erste Hälfte", halt: "den Halt auf halbem Weg", zwei: "die zweite Hälfte", bleib: "den Aufenthalt am Ziel", rück: "den Rückweg" };
    const why = flips.map((g) => "Diese Kurve zeigt " + W[Object.keys(f).find((k) => g[k] !== f[k])] + " anders als der Text.").concat(level >= 4 ? [] : ["Hier wächst die Entfernung auch auf dem Rückweg; gezeigt ist die insgesamt zurückgelegte Strecke."]);
    const o = draws.map((p, i) => ({ md: "Graph through " + p.map((q) => q.map((x) => +x.toFixed(1)).join("/")).join(", "), svg: lineSvg(p), why: i ? why[i - 1] : undefined }));
    return pickOne("similarity", st + " The graphs below are meant to show how far " + n + " is from home at each moment of the visit, from setting out to coming home. The scales are not the same in all of them.\n\n**Which one of the following graphs fits the description?**", o[0], o.slice(1),
      "Übersetze jeden Satz in ein Stück der Kurve: **schnell = steil, langsam = flach, Halt = waagerecht, Rückweg = fallend** bis zur Entfernung null. Dann die Stücke der Reihe nach vergleichen: erste Hälfte " + (f.eins ? "steil" : "flach") + ", " + (f.halt ? "waagerechtes Stück" : "kein Halt") + ", zweite Hälfte " + (f.zwei ? "steil" : "flach") + ", am Ziel " + (f.bleib ? "waagerecht" : "sofort Umkehr") + ", Rückweg " + (f.rück ? "steil" : "flach") + " fallend.", { columns: 2 });
  }

  function graphSvg(n, edges, G) {
    const P = Array.from({ length: n }, (_, i) => [70 + 52 * Math.sin((2 * Math.PI * i) / n), 64 - 52 * Math.cos((2 * Math.PI * i) / n)]);
    return svg(140, 126, edges.map(([a, b]) => '<line x1="' + P[a][0].toFixed(1) + '" y1="' + P[a][1].toFixed(1) + '" x2="' + P[b][0].toFixed(1) + '" y2="' + P[b][1].toFixed(1) + '" stroke="currentColor" stroke-width="1.8"/>').join("") + P.map(([x, y]) => '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6.5" style="fill:var(--accent);stroke:currentColor;stroke-width:1.2"/>').join(""), 150);
  }
  const PERM = { 5: perms([0, 1, 2, 3, 4]), 6: null };
  function wegenetz(level, G) {
    const n = level >= 4 ? 6 : 5, m = level >= 4 ? 8 : 6, V = ["Arden", "Birch", "Coley", "Dale", "Eastry", "Farley"].slice(0, n);
    if (!PERM[6] && n === 6) PERM[6] = perms([0, 1, 2, 3, 4, 5]);
    const all = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) all.push([i, j]);
    const key = (e) => e.map(([a, b]) => (a < b ? a + "" + b : b + "" + a)).sort().join(" ");
    const deg = (e) => { const d = Array(n).fill(0); e.forEach(([a, b]) => { d[a]++; d[b]++; }); return d; };
    const whole = (e) => { const s = [0]; for (let i = 0; i < s.length; i++) for (const [a, b] of e) { if (a === s[i] && !s.includes(b)) s.push(b); if (b === s[i] && !s.includes(a)) s.push(a); } return s.length === n; };
    const canon = (e) => { let best = null; for (const p of PERM[n]) { const k = key(e.map(([a, b]) => [p[a], p[b]])); if (best === null || k < best) best = k; } return best; };
    const e = G.pickN(all, m);
    if (!whole(e)) return null;
    const seen = [canon(e)], wrong = [];
    for (let k = 0; k < 80 && wrong.length < 4; k++) { const f = e.slice(); f.splice(G.int(0, m - 1), 1); if (level >= 4 && G.chance(0.4)) f.splice(G.int(0, m - 2), 1); while (f.length < m) { const x = G.pick(all); if (!f.some((y) => y[0] === x[0] && y[1] === x[1])) f.push(x); } if (!whole(f)) continue; const c = canon(f); if (seen.includes(c)) continue; seen.push(c); wrong.push(f); }
    if (wrong.length < 4) return null;
    const mix = (x) => { const p = G.shuffle(Array.from({ length: n }, (_, i) => i)); return x.map(([a, b]) => [p[a], p[b]]); };
    const o = (x) => { const y = mix(x); return { md: "Map with the roads " + key(y), svg: graphSvg(n, y, G), why: x === e ? undefined : "Hier haben die Dörfer " + deg(x).sort((a, b) => b - a).join(", ") + " Straßen" + (String(deg(x).sort()) === String(deg(e).sort()) ? "; die Zahlen stimmen, aber andere Dörfer sind verbunden." : ".") }; };
    const nb = V.map((v, i) => [v, e.filter((x) => x.includes(i)).map((x) => V[x[0] === i ? x[1] : x[0]]).join(", ")]);
    return pickOne("similarity", (n === 6 ? "Six" : "Five") + " villages on a plain are connected by " + (m === 8 ? "eight" : "six") + " roads. Each road joins two villages directly, without passing through a third. The table shows for each village which others can be reached directly from it.\n\n" + table(["Village", "Direct roads to"], nb) + "\n\nA cartographer has drawn a map in which every village is a dot and every road is a straight line. The positions of the dots have nothing to do with the real positions, and the names are missing. Where lines cross outside the dots, there is no junction.\n\n**Which one of the following could be the map?**", o(e), wrong.map(o),
      "Zähle, wie viele Straßen von jedem Dorf ausgehen: " + V.map((v, i) => v + " " + deg(e)[i]).join(", ") + ". Dieselben Anzahlen müssen an den Punkten der Karte stehen. Stimmen sie bei mehreren Karten überein, prüfe, **welche** Dörfer verbunden sind, etwa ob die beiden mit den meisten Straßen Nachbarn sind.", { columns: 2 });
  }

  // ================================================================ register
  // Levels 3 to 5 are replaced; level 2 mixes the new tasks at test level with the shorter ones, level 1 stays short.
  const add = (name, list) => {
    const at = (lv) => list.map((f) => (level, G, params) => f(lv, G, params));
    LW.extend(name, { 2: [(level, G, params) => G.pick(list)(3, G, params)], 3: at(3), 4: at(4), 5: at(5) }, { replace: [3, 4, 5] });
  };
  add("tara-ct-conclusion", [text(["c"])]);
  add("tara-ct-assumption", [text(["a"])]);
  add("tara-ct-evidence", [text(["w", "s"])]);
  add("tara-ct-errors", [text(["f"])]);
  add("tara-ct-principles", [text(["r"])]);
  add("tara-ct-matching", [matching]);
  // the two forms with numbers come back only after a dozen other passages
  const seldom = (f) => (level, G, params) => {
    const id = LW.hash("form " + f.name);
    if (metList().slice(-12).includes(id)) return text(["d"])(level, G, params);
    meet(id);
    return until(f)(level, G, params);
  };
  add("tara-ct-drawing", [text(["d"]), text(["d"]), text(["d"]), seldom(schnittmenge), seldom(anteile)]);

  const PS = {
    relevant: { hotel, regal, packungen, verleih, personal, umfrage, anschluss, eintritt, zuwachs, strom, termin },
    procedures: { zahlencode, begegnung, wuerfelschnitt, maschine, karten, uhren, waage, reihe, sicher, liga, mengen, ofen, kurstage },
    similarity: { regel, diagramm, kachel, wuerfelnetz, anzeige, geheimwort, angebote, wegzeit, wegenetz },
  };
  LW.taraVorlagen = PS;
  // Meister: three in four come from the templates that get truly harder there (names per type, filled in tara-mehr.js)
  LW.taraMeister = LW.taraMeister || { relevant: [], procedures: [], similarity: [] };
  // One template per generator draws among the forms: params.von narrows them, and no form comes twice in a row.
  const last = {};
  for (const type of Object.keys(PS)) {
    const wrap = (lv) => (level, G, params) => {
      let names = Object.keys(PS[type]).filter((k) => (!params || !params.von || params.von.includes(k)) && !(lv < 4 && k === "termin"));
      const hard = names.filter((k) => LW.taraMeister[type].includes(k));
      if (lv === 5 && hard.length && G.chance(0.75)) names = hard;
      const recent = last[type] || (last[type] = []);
      const free = names.filter((k) => !recent.includes(k));
      const k = G.pick(free.length ? free : names);
      last[type] = recent.concat(k).slice(-Math.max(1, Object.keys(PS[type]).length - 2));
      return Object.assign(until(PS[type][k], 4000)(lv, G), { vorlage: "ps." + k });
    };
    LW.extend("tara-ps-" + type, { 2: [wrap(3)], 3: [wrap(3)], 4: [wrap(4)], 5: [wrap(5)] }, { replace: [3, 4, 5] });
  }
})();
