/* TARA, Problem Solving: quantities (time, calendar, money, measures) and numbers, always with a picture, plan or table.
   Tools and registration in tara-bereiche.js. Every template works on the levels 1 to 5; mitProbe() carries a second,
   different way to the answer for the tests. */
(function () {
  "use strict";
  const K = LW.taraKit, { NUMW, PEOPLE, money, clock, dur, durDe, de, sum, uniq, cap, table, list, subsets, num, pickOne, inOrder, svg, line, word, rect, poly, path, dot, font, mitProbe, uhr } = K;

  const richtig = (m) => m.options.find((o) => o.correct).md;
  /** The answer once more by another way f(); fmt turns it into the text of an option. */
  const nachweis = (step, f, fmt) => mitProbe(step, (m) => { const v = f(), e = v == null ? "keine eindeutige Lösung" : fmt ? fmt(v) : String(v); return e === richtig(m) ? null : "erwartet " + e + " statt " + richtig(m); });
  /** For questions of the kind "which one": exactly the right option may fit. */
  const nureine = (step, passt) => mitProbe(step, (m) => { const g = m.options.filter((o) => passt(o.md)); return g.length === 1 && g[0].correct ? null : "passend: " + (g.map((o) => o.md).join(" | ") || "keine"); });
  const HELL = "fill:color-mix(in srgb, var(--accent) 20%, var(--card-solid))", VOLL = "fill:color-mix(in srgb, var(--accent) 45%, var(--card-solid))";
  const rand = (s, w) => s + ";stroke:currentColor;stroke-width:" + (w || 1);
  const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], WOCHE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
  const ORD = ["first", "second", "third", "fourth"], ORDDE = ["ersten", "zweiten", "dritten", "vierten"];
  const minus = (v) => String(v).replace("-", "−");
  const t12 = (m) => { const v = ((m % 720) + 720) % 720; return (Math.floor(v / 60) || 12) + ":" + String(v % 60).padStart(2, "0"); };

  // ================================================================ calendar
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MDE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"], MLEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  /** One month as a leaf of a calendar. marks: day -> "voll" (coloured) or "ring". first: weekday of the 1st, 0 is Monday. */
  function blatt(month, first, marks) {
    const n = MLEN[month], rows = Math.ceil((first + n) / 7), u = 41, h = 24, top = 38; let s = word(7 * u / 2 + 3, 13, MON[month], font(13, "middle", 700));
    WEEK.forEach((w, i) => { s += word(3 + (i + 0.5) * u, 31, w.slice(0, 3), font(10.5, "middle", 600)); });
    for (let d = 1; d <= n; d++) {
      const k = first + d - 1, x = 3 + (k % 7) * u, y = top + Math.floor(k / 7) * h, m = marks[d];
      s += rect(x, y, u, h, rand(m === "voll" ? VOLL : "fill:none", 0.7)) + (m === "ring" ? '<ellipse cx="' + (x + u / 2) + '" cy="' + (y + h / 2) + '" rx="13" ry="9.5" style="fill:none;stroke:var(--accent);stroke-width:2.2"/>' : "") + word(x + u / 2, y + 16.5, d, font(12));
    }
    return svg(7 * u + 6, top + rows * h + 4, s, 330, MON[month] + ", the 1st is a " + WEEK[first] + (Object.keys(marks).length ? "; " + ["voll", "ring"].map((t) => [t, Object.keys(marks).filter((d) => marks[d] === t)]).filter((q) => q[1].length).map((q) => (q[0] === "voll" ? "coloured: " : "ringed: ") + q[1].join(", ")).join("; ") : ""));
  }
  /** Reading and going on with a calendar: weeks, opening days, sailings, meetings by the rule "third Wednesday of the month". */
  function kalenderblatt(level, G) {
    const year = G.int(2025, 2040), mon = G.int(2, 8), n = MLEN[mon], first = (new Date(Date.UTC(year, mon, 1)).getUTCDay() + 6) % 7, wd = (d) => (first + d - 1) % 7;
    const day = (m, d) => (first + sum(MLEN.slice(mon, m)) + d - 1) % 7, real = (m, d) => (new Date(Date.UTC(year, m, d)).getUTCDay() + 6) % 7, [who, she, her] = G.pick(PEOPLE);
    if (level === 1) {
      const d = G.int(1, 12), pic = { svg: blatt(mon, first, { [d]: "voll" }) }, what = G.pick(["a dentist's appointment", "a driving lesson", "a piano lesson", "an eye test"]);
      if (G.chance(0.5)) {
        const k = d + 21 <= n ? G.pick([2, 3]) : 2, v = d + 7 * k;
        if (v > n) return null;
        return nachweis(num("relevant", who + " has " + what + " on the coloured day. The next one is exactly " + NUMW[k] + " weeks later.\n\n**On what date is the next one?**", v, [v - 7, v - k, v + 1, v - 1, v + 7], (x) => x + " " + MON[mon], 1,
          "Eine Woche später steht im Kalender **genau eine Zeile tiefer**. " + cap(k === 2 ? "zwei" : "drei") + " Zeilen unter dem " + d + ". steht der **" + v + ".** (" + d + " + " + 7 * k + ").", G, Object.assign({ range: { max: n } }, pic)), () => { for (let x = d + 1, c = 0; x <= n; x++) if (real(mon, x) === real(mon, d) && ++c === k) return x; return null; }, (x) => x + " " + MON[mon]);
      }
      const k = G.int(8, 13), w = wd(d + k), test = G.pick(["an eye test", "a language test", "a blood test", "a piano exam", "a maths exam"]), near = uniq([wd(d), wd(d + k - 1), wd(d + k + 1), (w + 2) % 7, (w + 5) % 7, (w + 3) % 7]).filter((x) => x !== w).slice(0, 4);
      return nachweis(inOrder("relevant", who + " has " + test + " on the coloured day. " + cap(she) + " gets the result " + k + " days later.\n\n**On what day of the week does " + she + " get the result?**", [w].concat(near).sort((a, b) => a - b).map((x) => WEEK[x]), WEEK[w],
        "Sieben Tage ändern den Wochentag nicht. **Zähle nur den Rest:** " + k + " = 7 + " + (k - 7) + ", also " + (k - 7) + " Tag" + (k > 8 ? "e" : "") + " nach " + WOCHE[wd(d)] + ". Das ist **" + WOCHE[w] + "**, der " + (d + k) + ".", pic), () => real(mon, d + k), (x) => WEEK[x]);
    }
    if (level === 2) {
      const open = G.pickN([0, 1, 2, 3, 4, 5, 6], 2).sort((a, b) => a - b), days = Array.from({ length: n }, (_, i) => i + 1), on = days.filter((d) => open.includes(wd(d))), off = days.filter((d) => !open.includes(wd(d)));
      const k = G.int(1, 2), hol = G.pickN(on, k).concat(G.pickN(off, G.int(1, 2))), v = on.length - k, marks = {}; hol.forEach((d) => { marks[d] = "ring"; });
      const place = G.pick(["A small museum", "The village library", "A swimming pool", "A second-hand shop"]);
      return nachweis(num("relevant", place + " is open every " + WEEK[open[0]] + " and every " + WEEK[open[1]] + ". It is closed on public holidays. In the calendar they have a ring.\n\n**On how many days in " + MON[mon] + " is it open?**", v, [on.length, on.length - hol.length, v + 1, v - 1], (x) => x + " days", 1,
        "Zähle die beiden Spalten: " + open.map((w) => on.filter((d) => wd(d) === w).length + " × " + WOCHE[w]).join(" und ") + ", zusammen " + on.length + ". **Nur Feiertage, die auf einen Öffnungstag fallen, zählen ab:** " + (k > 1 ? "das sind " + k : "das ist einer") + ". Es bleiben **" + v + "** Tage. Die übrigen Ringe sind belanglos.", G, { svg: blatt(mon, first, marks) }),
        () => { let c = 0; for (let d = 1; d <= n; d++) if (open.includes(real(mon, d)) && marks[d] !== "ring") c++; return c; }, (x) => x + " days");
    }
    if (level === 3) {
      const days = Array.from({ length: n }, (_, i) => i + 1), week = days.filter((d) => wd(d) < 5), hol = G.pickN(week, G.int(1, 3)), marks = {}; hol.forEach((d) => { marks[d] = "ring"; });
      const a = week.length - hol.length, b = n - a, nA = G.int(4, 7), nB = nA + G.int(2, 5), t0 = 60 * G.int(8, 10) + G.pick([0, 15, 30]), iv = G.pick([40, 45, 50, 60, 75, 80]), v = a * nA + b * nB;
      const [boat] = G.pick([["A boat on a lake"], ["A cable car"], ["A small train in a nature park"], ["A ferry to an island"]]);
      return nachweis(num("relevant", boat + " follows this plan: From Monday to Friday the first trip begins at " + clock(t0) + " and then one every " + iv + " minutes. The last trip begins at " + clock(t0 + iv * (nA - 1)) + ". On Saturdays, on Sundays and on public holidays there are " + nB + " trips. In the calendar the public holidays have a ring.\n\n**How many trips are there in " + MON[mon] + " altogether?**", v,
        [week.length * nA + (n - week.length) * nB, a * (nA - 1) + b * nB, a * nB + b * nA, (a + 4) * nA + (b - 4) * nB], String, nB - nA,
        "**Erst die Tage sortieren, dann rechnen.** " + MDE[mon] + " hat " + week.length + " Tage von Montag bis Freitag; " + hol.length + " davon " + (hol.length > 1 ? "sind Feiertage" : "ist ein Feiertag") + ", also " + a + " Werktage und " + b + " andere. Von " + clock(t0) + " bis " + clock(t0 + iv * (nA - 1)) + " sind es " + (nA - 1) + " Abstände, aber **" + nA + " Fahrten**. Zusammen " + a + " × " + nA + " + " + b + " × " + nB + " = " + a * nA + " + " + b * nB + " = **" + v + "**.", G, { svg: blatt(mon, first, marks) }),
        () => { let c = 0; for (let d = 1; d <= n; d++) { if (real(mon, d) > 4 || marks[d]) c += nB; else for (let t = t0; t <= t0 + iv * (nA - 1); t += iv) c++; } return c; });
    }
    const nth = (m, w, k) => { let d = 1; while (day(m, d) !== w) d++; return d + 7 * k; }, lastOf = (m, w) => { let d = MLEN[m]; while (day(m, d) !== w) d--; return d; };
    const club = G.pick(["A chess club", "A book club", "A choir", "The parents' council", "A running group"]);
    if (level === 4) {
      const w = G.int(0, 6), k = G.int(0, 3), m2 = mon + 2, d0 = nth(mon, w, k), v = nth(m2, w, k), f = (x) => x + " " + MON[m2];
      if (v === d0) return null;
      return nachweis(num("relevant", club + " meets on the " + ORD[k] + " " + WEEK[w] + " of every month. The calendar shows " + MON[mon] + "; the coloured day was this month's meeting.\n\n**On what date is the meeting in " + MON[m2] + "?**", v, [d0, v + 7 > 28 ? v - 7 : v + 7, v + 1, v - 1, 2 * d0 - v], f, 1,
        "**Der Wochentag wandert mit der Monatslänge:** 28 Tage sind volle Wochen, " + MDE[mon] + " (" + n + ") verschiebt um " + (n - 28) + " und " + MDE[mon + 1] + " (" + MLEN[mon + 1] + ") um " + (MLEN[mon + 1] - 28) + " Tage. Der 1. " + MDE[mon] + " ist ein " + WOCHE[first] + ", der 1. " + MDE[m2] + " also ein " + WOCHE[day(m2, 1)] + ". Der erste " + WOCHE[w] + " ist dann der " + nth(m2, w, 0) + "., " + (k ? "der " + ["", "zweite", "dritte", "vierte"][k] + " der " : "gesucht ist also der ") + "**" + v + ". " + MDE[m2] + "**.", G, { range: { max: 31 }, svg: blatt(mon, first, { [d0]: "voll" }) }),
        () => { let c = 0; for (let d = 1; d <= MLEN[m2]; d++) if (real(m2, d) === w && c++ === k) return d; return null; }, f);
    }
    const [w1, w2] = G.pickN([0, 1, 2, 3, 4, 5], 2), k = G.int(0, 1), a = lastOf(mon + 1, w2), b = nth(mon + 2, w1, k), v = MLEN[mon + 1] - a + b, shown = n - lastOf(mon, w2) + nth(mon + 1, w1, k);
    return nachweis(num("relevant", club + " meets twice a month: on the " + ORD[k] + " " + WEEK[w1] + " and on the last " + WEEK[w2] + ". The calendar shows " + MON[mon] + ". The question is about the two months after it.\n\n**How many days after the last meeting in " + MON[mon + 1] + " is the first meeting in " + MON[mon + 2] + "?**", v, [shown === v ? v + 7 : shown, v < 8 ? v + 7 : v - 7, v + 1, v - 1, v + 7], (x) => x + (x === 1 ? " day" : " days"), 1,
      "Schreibe nur die Monatsanfänge fort: 1. " + MDE[mon] + " " + WOCHE[first] + ", 1. " + MDE[mon + 1] + " " + WOCHE[day(mon + 1, 1)] + ", 1. " + MDE[mon + 2] + " " + WOCHE[day(mon + 2, 1)] + ". Der letzte " + WOCHE[w2] + " im " + MDE[mon + 1] + " ist der " + a + "., der " + ["erste", "zweite"][k] + " " + WOCHE[w1] + " im " + MDE[mon + 2] + " der " + b + ". Abstand: " + (MLEN[mon + 1] - a) + " + " + b + " = **" + v + "**. **Probe:** Von " + WOCHE[w2] + " bis " + WOCHE[w1] + " sind es immer " + ((w1 - w2 + 7) % 7) + " Tage und dazu volle Wochen.", G, { svg: blatt(mon, first, {}) }),
      () => { let from = null, c = 0; for (let t = Date.UTC(year, mon + 1, 1); t < Date.UTC(year, mon + 3, 1); t += 864e5) { const D = new Date(t), w = (D.getUTCDay() + 6) % 7; if (D.getUTCMonth() === mon + 1) { if (w === w2) from = t; } else if (w === w1 && c++ === k) return (t - from) / 864e5; } return null; }, (x) => x + (x === 1 ? " day" : " days"));
  }

  // ================================================================ timetables
  /** A bus, a walk, a train: which one still works, which one is best. */
  function fahrplan(level, G) {
    const [A, B, C] = G.pick([["Hill Road", "Market Street", "Harbour Square"], ["School Lane", "Old Bridge", "Castle Hill"], ["Mill Lane", "Queen Square", "North Park"], ["Park Gate", "Church Street", "West End"]]), [who, she] = G.pick(PEOPLE);
    const row = (t, lo, hi) => { const a = [t]; while (a.length < 5) a.push(a[a.length - 1] + G.int(lo, hi)); return a; };
    if (level < 3) {
      const d = row(60 * G.int(7, 15) + G.int(0, 40), 12, 29), r1 = G.int(6, 14), r2 = G.int(7, 18), b = d.map((t) => t + r1), c = b.map((t) => t + r2), i = G.int(1, 3), w = level === 2 ? G.int(6, 14) : 0;
      const lo = c[i] + w, hi = c[i + 1] + w - 1, T = 5 * Math.ceil(Math.max(lo, level === 2 ? c[i + 1] : lo) / 5);
      if (T > hi || T < lo) return null;
      const md = "The table shows the bus from " + A + " to " + C + ".\n\n" + table([A, B, C], d.map((t, k) => [clock(t), clock(b[k]), clock(c[k])])) + "\n\n" + (w ? who + " wants to see a film at " + clock(T) + ". The walk from the stop " + C + " to the cinema takes " + w + " minutes." : who + " has to be at " + C + " by " + clock(T) + ".") + "\n\n**Which is the last bus " + she + " can take from " + A + "?**";
      return nachweis(inOrder("relevant", md, d.map(clock), clock(d[i]), (w ? "**Den Fußweg zuerst abziehen:** " + clock(T) + " minus " + w + " Minuten ist " + clock(T - w) + ". " : "Suche in der **Ankunftsspalte**, nicht bei den Abfahrten. ") + "Die letzte Ankunft in " + C + " bis dahin ist " + clock(c[i]) + ", der nächste Bus kommt erst um " + clock(c[i + 1]) + (w ? " und wäre damit " + (c[i + 1] + w - T) + " Minuten zu spät" : "") + ". In derselben Zeile steht die Abfahrt **" + clock(d[i]) + "**."),
        () => { let best = null; for (let t = 0; t < 1440; t++) { const k = d.indexOf(t); if (k < 0) continue; let now = t, left = r1 + r2 + w; while (left-- > 0) now++; if (now <= T) best = t; } return best; }, clock);
    }
    const w = G.int(5, 9), t0 = 60 * G.int(7, 14) + G.int(0, 30), d = row(t0, 14, 27), rb = d.map(() => G.int(17, 24)), b = d.map((t, i) => t + rb[i]), td = row(b[0] + G.int(2, 12), 13, 26), rt = td.map(() => (level === 5 ? G.int(18, 34) : 25)), c = td.map((t, i) => t + rt[i]);
    if (c.some((x, i) => i && x <= c[i - 1]) || b.some((x, i) => i && x <= b[i - 1])) return null;
    const next = (t, ok) => td.findIndex((x, j) => x >= t && (!ok || ok[j]));
    const pic = (sat) => {
      const half = (x, name, a, z, rows) => rect(x, 1, 148, 154 + (sat ? 16 : 0), "fill:none;stroke:currentColor;stroke-width:1") + rect(x, 1, 148, 22, rand(HELL)) + word(x + 74, 16.5, name, font(12.5, "middle", 700)) + word(x + 37, 39, a, font(10.5, "middle", 600)) + word(x + 111, 39, z, font(10.5, "middle", 600)) + line(x, 46, x + 148, 46) + rows.map((q, i) => word(x + 37, 63 + 20.5 * i, q[0], font(13)) + word(x + 111, 63 + 20.5 * i, q[1], font(13)) + (q[2] ? word(x + 64, 63 + 20.5 * i, "x", font(12, "middle", 700)) : "")).join("");
      return { svg: svg(306, 172, half(1, "Bus", A, B, d.map((t, i) => [clock(t), clock(b[i])])) + half(157, "Train", B, C, td.map((t, i) => [clock(t), clock(c[i]), sat && !sat[i]])) + (sat ? word(231, 165, "x: not on Saturdays", font(11)) : ""), 340, "Timetables. Bus from " + A + " to " + B + ": " + d.map((t, i) => clock(t) + " arrives " + clock(b[i])).join(", ") + ". Train from " + B + " to " + C + ": " + td.map((t, i) => clock(t) + (sat && !sat[i] ? " (not on Saturdays)" : "") + " arrives " + clock(c[i])).join(", ")) };
    };
    const walk = "The walk from the bus stop to the platform at " + B + " takes " + w + " minutes.";
    if (level === 3) {
      const j = G.int(1, 4), i = d.reduce((m, _, k) => (b[k] + w <= td[j] ? k : m), -1), T = 5 * Math.ceil(c[j] / 5);
      if (i < 0 || i > 3 || b[i + 1] > td[j] || (j < 4 && T >= c[j + 1])) return null;
      return nachweis(inOrder("relevant", who + " travels from " + A + " to " + C + ", first by bus and then by train. " + walk + " " + cap(she) + " has to be at " + C + " by " + clock(T) + ".\n\n**Which is the last bus " + she + " can take?**", d.map(clock), clock(d[i]),
        "**Rechne vom Ziel rückwärts.** Bis " + clock(T) + " schafft es der Zug um " + clock(td[j]) + " (Ankunft " + clock(c[j]) + "). Minus " + w + " Minuten Fußweg muss der Bus spätestens um " + clock(td[j] - w) + " in " + B + " sein. Der Bus um " + clock(d[i + 1]) + " kommt erst um " + clock(b[i + 1]) + " an, das reicht nur ohne den Fußweg. Also **" + clock(d[i]) + "**.", pic()),
        () => { let best = null; d.forEach((t, k) => { let now = b[k] + w; while (now < 1500 && !td.includes(now)) now++; if (now < 1500 && c[td.indexOf(now)] <= T) best = t; }); return best; }, clock);
    }
    const sat = td.map(() => G.chance(0.62));
    if (!sat[4] || sat.every(Boolean)) return null;
    if (level === 4) {
      const h = G.int(6, 13), i = G.int(0, 2), X = d[i] - h - G.int(0, 4), first = d.findIndex((t) => t >= X + h), j = next(b[first] + w, sat), wrong = [next(b[first] + w), next(b[first], sat), next(b[d.findIndex((t) => t >= X)] + w, sat)];
      if (first !== i || j < 0 || wrong[0] === j || wrong[1] === j || (i && d[i - 1] < X)) return null;
      return nachweis(inOrder("relevant", "It is Saturday. " + who + " leaves home at " + clock(X) + " and walks " + h + " minutes to the bus stop " + A + ". From there " + she + " travels to " + C + ", first by bus and then by train. " + walk + "\n\n**When can " + she + " be at " + C + " at the earliest?**", c.map(clock), clock(c[j]),
        "Gehe die Kette Schritt für Schritt und **prüfe jedes Mal die Zusatzangabe:** um " + clock(X + h) + " an der Haltestelle, Bus um " + clock(d[i]) + ", in " + B + " um " + clock(b[i]) + ", am Bahnsteig um " + clock(b[i] + w) + ". Der nächste Zug um " + clock(td[wrong[0]]) + " fährt samstags nicht. Der erste mögliche geht um " + clock(td[j]) + " und ist um **" + clock(c[j]) + "** da.", pic(sat)),
        () => { let now = X, k = -1; for (let s = 0; s < h; s++) now++; while (k < 0 && now < 1500) { k = d.indexOf(now); if (k < 0) now++; } now = b[k] + w; for (; now < 1500; now++) { const q = td.indexOf(now); if (q >= 0 && sat[q]) return c[q]; } return null; }, clock);
    }
    const trip = d.map((t, i) => { const j = next(b[i] + w, sat); return j < 0 ? null : { i, j, m: c[j] - t }; }), T = 5 * Math.ceil(c[G.int(2, 4)] / 5), ok = trip.filter((q) => q && c[q.j] <= T).sort((x, y) => x.m - y.m);
    if (ok.length < 3 || ok[1].m - ok[0].m < 2 || new Set(ok.map((q) => q.j)).size < 2 || ok[0].i === Math.max(...ok.map((q) => q.i))) return null;
    if (ok[0].i < 2 && G.chance(0.75)) return null;
    const naive = d.map((t, i) => { const j = next(b[i] + w); return j < 0 ? 999 : c[j] - t; }), late = trip.filter(Boolean).sort((x, y) => x.m - y.m)[0];
    if (naive.indexOf(Math.min(...naive)) === ok[0].i || (late.i === ok[0].i && G.chance(0.6))) return null;
    return nachweis(inOrder("relevant", "It is Saturday. " + who + " travels from " + A + " to " + C + ", first by bus and then by train, and has to be there by " + clock(T) + ". " + walk + " " + who + " wants the whole journey, with the walk and the waiting, to be as short as possible.\n\n**Which bus should " + she + " take?**", d.map(clock), clock(d[ok[0].i]),
      "Schreibe zu **jedem** Bus den ersten möglichen Zug auf (nach " + w + " Minuten Fußweg, samstags ohne die Züge mit x) und die Gesamtdauer: " + d.map((t, i) => clock(t) + " " + (trip[i] ? "→ " + clock(c[trip[i].j]) + ", " + trip[i].m + " min" + (c[trip[i].j] > T ? " (zu spät)" : "") : "→ kein Zug mehr")).join("; ") + ". Am kürzesten unter den rechtzeitigen ist **" + clock(d[ok[0].i]) + "**.", pic(sat)),
      () => { let best = null, len = 1e9; for (const t of d) { let now = b[d.indexOf(t)]; now += w; let q; while (now < 1600 && !((q = td.indexOf(now)) >= 0 && sat[q])) now++; if (now < 1600 && c[q] <= T && c[q] - t < len) { len = c[q] - t; best = t; } } return best; }, clock);
  }

  // ================================================================ clocks
  const HOURW = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"], MINW = { 5: "five", 10: "ten", 15: "a quarter", 20: "twenty", 25: "twenty-five" };
  const spoken = (t) => { const h = Math.floor(t / 60) % 12, m = t % 60; return !m ? HOURW[h] + " o'clock" : m === 30 ? "half past " + HOURW[h] : m < 30 ? MINW[m] + " past " + HOURW[h] : MINW[60 - m] + " to " + HOURW[(h + 1) % 12]; };
  const zifferblatt = (t) => ({ md: "Clock showing " + t12(t), svg: svg(100, 100, uhr(50, 50, 43, t, {}), 104) });
  const gezeigt = (md) => { const [h, m] = md.match(/(\d+):(\d+)/).slice(1).map(Number); return (h % 12) * 60 + m; };
  /** Hands and the time they stand for: reading, mirror, a series of pictures, clocks that go wrong at a steady rate. */
  function uhrenbild(level, G) {
    if (level === 1) {
      const t = 5 * G.int(12, 143), h = Math.floor(t / 60), m = t % 60, swap = (Math.round(m / 5) % 12) * 60 + (h % 12) * 5, o = [t - 60, t + 60, swap, h * 60 + ((60 - m) % 60), t + 10, t - 10].map((x) => ((x % 720) + 720) % 720).filter((x) => x !== t % 720 && Math.abs(x - t) > 5);
      if (!m || new Set(o.slice(0, 4)).size < 4) return null;
      return nureine(pickOne("similarity", "**Which clock shows " + spoken(t) + "?**", zifferblatt(t), uniq(o).slice(0, 4).map((x) => Object.assign(zifferblatt(x), { why: "Diese Uhr zeigt " + t12(x) + "." })),
        cap(spoken(t)) + " ist **" + t12(t) + "**. Der lange Zeiger steht auf der " + (m / 5) + ", der kurze " + (m < 30 ? "etwas hinter der " + (h % 12 || 12) : m === 30 ? "genau zwischen " + (h % 12 || 12) + " und " + ((h + 1) % 12 || 12) : "kurz vor der " + ((h + 1) % 12 || 12)) + ". **Beide Zeiger müssen zusammenpassen:** Der Stundenzeiger wandert mit.", { columns: 2 }), (md) => spoken(gezeigt(md)) === spoken(t));
    }
    if (level === 2) {
      const t = 5 * G.int(13, 143), m = t % 60, read = 720 - t;
      if (!m || m === 30 || read < 60 || Math.abs(read - t) < 20) return null;
      const w = G.pick(["at the hairdresser's", "in a café", "in a dance studio"]);
      return nachweis(num("similarity", G.pick(PEOPLE)[0] + " is sitting " + w + " and sees the wall clock in a mirror. The picture shows what the mirror shows. The clock has no numbers.\n\n**What time is it?**", t, [read, t - 60, t + 60, 60 * Math.floor(t / 60) + (60 - m), read + 60], t12, 5,
        "Im Spiegel laufen die Zeiger **rückwärts**. Gelesen wird " + t12(read) + ", gesucht ist die Zeit, die auf 12:00 ergänzt: 12:00 − " + t12(read) + " = **" + t12(t) + "**. Zum Prüfen: Der lange Zeiger steht im Spiegel auf der " + ((60 - m) / 5) + ", in Wirklichkeit also auf der " + m / 5 + ".", G, { range: { min: 60, max: 719 }, svg: svg(130, 130, uhr(65, 65, 58, t, { mirror: true }), 150, "Clock in a mirror; it looks like " + t12(read)) }),
        () => { for (let x = 60; x < 720; x++) { const a = (2 * Math.PI * (x % 60)) / 60, b = (2 * Math.PI * x) / 720, p = (2 * Math.PI * (read % 60)) / 60, q = (2 * Math.PI * read) / 720; if (Math.abs(-Math.sin(a) - Math.sin(p)) + Math.abs(Math.cos(a) - Math.cos(p)) + Math.abs(-Math.sin(b) - Math.sin(q)) + Math.abs(Math.cos(b) - Math.cos(q)) < 1e-6) return x; } return null; }, t12);
    }
    if (level === 3) {
      const d = G.pick([25, 35, 40, 50, 55, 65, 70, 80]), t0 = 720 + 5 * G.int(12, 60), T = [0, 1, 2, 3, 4].map((i) => t0 + i * d), i = G.int(0, 4), x = T[i] + G.pick([-20, -15, -10, 10, 15, 20, 30, -30]);
      const fits = (l) => l.some((b) => { const s = l.map((t) => (((t - b) % 720) + 720) % 720); return new Set(s).size === l.length && s.every((v) => v % d === 0 && v <= 4 * d); }), S = T.map((t, k) => (k === i ? x : t));
      if (T.includes(x) || S.some((_, k) => fits(S.filter((_2, q) => q !== k)) !== (k === i)) || fits(S)) return null;
      const rest = S.filter((_, k) => k !== i), near = rest.slice().sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0], g = Math.abs(near - x);
      return nureine(pickOne("similarity", "A camera in a waiting room took five pictures of the clock on one afternoon, one every " + d + " minutes. Later one of the five was replaced by a picture from another day. The pictures are not in the right order.\n\n**Which picture is from another day?**", zifferblatt(x), rest.map(zifferblatt),
        "Lies die fünf Zeiten und ordne sie: " + S.slice().sort((a, b) => a - b).map(t12).join(", ") + ". Im Abstand von " + d + " Minuten liegen " + rest.map(t12).join(", ") + (i > 0 && i < 4 ? "; dazwischen fehlt " + t12(T[i]) : "") + ". **" + t12(x) + "** passt nicht: Der Abstand zu " + t12(near) + " beträgt " + g + " Minuten, und das ist **kein Vielfaches von " + d + "**.", { columns: 2 }),
        (md) => { const t = gezeigt(md), o = S.map((q) => q % 720).filter((q) => q !== t).sort((a, b) => a - b); return o.length === 4 && o.every((q, k) => !k || (q - o[k - 1]) % d === 0) && o[3] - o[0] <= 4 * d; });
    }
    const pair = (p, q, a, b) => svg(290, 128, uhr(74, 62, 48, p, {}) + uhr(216, 62, 48, q, {}) + word(74, 124, a, font(11)) + word(216, 124, b, font(11)), 330, a + ": " + t12(p) + "; " + b + ": " + t12(q));
    if (level === 4) {
      const m = G.pick([4, 5, 6, 8, 10, 12]), h1 = G.int(2, 5), h2 = G.int(h1 + 1, 10), T0 = 60 * G.int(6, 9) + G.pick([0, 0, 30]), p = T0 + h1 * (60 - m), q = T0 + h2 * (60 - m), v = T0 + 60 * h2;
      if (p % 5 || q % 5 || h2 === 2 * h1) return null;
      return nachweis(num("similarity", "An old clock loses time steadily. At " + clock(T0) + " this morning it was put right. The left picture shows the clock when the right time was " + clock(T0 + 60 * h1) + ". The right picture shows it now, later on the same day.\n\n**What is the right time now?**", v, [q + h1 * m, q, q + Math.round(((q - T0) / 60)) * m, v + m, v - 60], clock, 5,
        "Nach " + h1 + " Stunden zeigt die Uhr " + t12(p) + " statt " + t12(T0 + 60 * h1) + ": Sie verliert " + h1 * m + " Minuten in " + h1 + " Stunden, also " + m + " pro Stunde. **In einer wahren Stunde geht sie nur " + (60 - m) + " Minuten weiter.** Von " + t12(T0) + " bis " + t12(q) + " sind es auf dem Zifferblatt " + (q - T0) + " Minuten, " + (q - T0) + " : " + (60 - m) + " = " + h2 + " Stunden. Richtig ist **" + clock(v) + "**.", G, { range: { min: q - 120, max: 1439 }, svg: pair(p, q, "at " + clock(T0 + 60 * h1), "now") }),
        () => { for (let t = T0 + 60 * h1 + 1; t < T0 + 720; t++) if (Math.abs(T0 + ((t - T0) * (p - T0)) / (60 * h1) - q) < 1e-9) return t; return null; }, clock);
    }
    const a = G.int(2, 8), b = G.int(2, 8), h = G.int(3, 10), T0 = 5 * G.int(66, 102), p = T0 + h * (60 - a), q = T0 + h * (60 + b), v = T0 + 60 * h;
    if (a === b || p % 5 || q % 5 || h * (a + b) > 110 || v > 1290) return null;
    return nachweis(num("similarity", "Two old clocks were put right at the same moment this morning. The left one loses " + a + " minutes every hour, the right one gains " + b + " minutes every hour. The pictures show both clocks now, later on the same day, at the same moment. Nobody remembers when they were put right.\n\n**What is the right time now?**", v, [(p + q) / 2, p + a, p + h * b, q - b, p + h * (a + b)], clock, 5,
      "Die Uhren laufen in jeder Stunde um " + a + " + " + b + " = " + (a + b) + " Minuten auseinander. **Der Abstand verrät die Stunden:** " + t12(q) + " − " + t12(p) + " sind " + (q - p) + " Minuten, " + (q - p) + " : " + (a + b) + " = " + h + " Stunden. Die linke hat in dieser Zeit " + h + " × " + a + " = " + h * a + " Minuten verloren, also ist es " + t12(p) + " + " + h * a + " min = **" + clock(v) + "**. Die Mitte zwischen beiden wäre nur richtig, wenn sie gleich falsch gingen.", G, { range: { min: p + 1, max: q - 1 }, svg: pair(p, q, "loses " + a + " min an hour", "gains " + b + " min an hour") }),
      () => { for (let n = 1; n < 720; n++) { const s = p - n + (n * a) / 60; if (Math.abs(s + n + (n * b) / 60 - q) < 1e-9) return Math.round(s + n); } return null; }, clock);
  }

  const CITY = [["London", 0], ["Cairo", 2], ["Nairobi", 3], ["Dubai", 4], ["Karachi", 5], ["Dhaka", 6], ["Bangkok", 7], ["Singapore", 8], ["Tokyo", 9], ["Rio", -3], ["Halifax", -4], ["Lima", -5], ["Denver", -7]];
  /** Clocks of several cities at one moment; the time differences have to be read from them. */
  function weltuhren(level, G) {
    const nC = level < 4 ? 2 : level === 4 ? 3 : 4, C = G.pickN(CITY, nC), off = C.map((c) => 60 * c[1]), spread = Math.max(...off) - Math.min(...off);
    if (spread > (level === 5 ? 600 : 660) || new Set(off).size < nC) return null;
    const now = 10 * G.int(0, 143), loc = off.map((o) => now + o);
    if (Math.min(...loc) < 5 || Math.max(...loc) > 1435) return null;
    const cw = nC > 3 ? 74 : 96, r = nC > 3 ? 31 : 37, pic = { svg: svg(cw * nC + 4, 2 * r + 42, C.map((c, i) => word(2 + cw * (i + 0.5), 11, c[0], font(11.5, "middle", 600)) + uhr(2 + cw * (i + 0.5), 20 + r, r, loc[i], { numbers: r > 34 }) + word(2 + cw * (i + 0.5), 2 * r + 36, loc[i] < 720 ? "am" : "pm", font(11))).join(""), nC > 2 ? 340 : 250, "Clocks at the same moment: " + C.map((c, i) => c[0] + " " + t12(loc[i]) + (loc[i] < 720 ? " am" : " pm")).join(", ")) };
    const [X, Y] = [C[0][0], C[1][0]], D = off[1] - off[0], hd = (x) => Math.abs(x) / 60 + " Stunde" + (Math.abs(x) === 60 ? "" : "n") + (x > 0 ? " voraus" : " zurück"), same = "The clocks show the local times in " + list(C.map((c) => c[0])) + " at the same moment of the same day.";
    const read = X + " " + clock(loc[0]) + ", " + Y + " " + clock(loc[1]) + ": " + Y + " ist **" + hd(D) + "**. ", R = { min: 0, max: 1439 };
    if (level === 1) {
      const t = 30 * G.int(12, 44), v = t + D;
      if (v < 0 || v > 1439 || (t - loc[0]) % 720 === 0) return null;
      return nachweis(num("procedures", same + "\n\n**What time is it in " + Y + " when it is " + clock(t) + " in " + X + "?**", v, [t - D, v + 60, v - 60, t], clock, 60, read + "Also " + clock(t) + (D > 0 ? " + " : " − ") + Math.abs(D) / 60 + " h = **" + clock(v) + "**.", G, Object.assign({ range: R }, pic)), () => { let a = loc[0], b = loc[1]; while (a !== t) { const s = a < t ? 10 : -10; a += s; b += s; } return b; }, clock);
    }
    if (level === 2) {
      const t = 5 * G.int(72, 200), F = 5 * G.int(24, 130), v = t + F + D;
      if (v < 0 || v > 1439) return null;
      return nachweis(num("procedures", same + "\n\nA plane leaves " + X + " at " + clock(t) + " local time. The flight to " + Y + " takes " + dur(F) + ".\n\n**What is the local time in " + Y + " when it lands?**", v, [t + F - D, t + F, v + 60, v - 60], clock, 30, read + "**Erst die Flugzeit, dann die Zeitzone:** " + clock(t) + " + " + durDe(F) + " = " + clock(t + F) + " nach der Uhr von " + X + (t + F > 1439 ? " (am nächsten Tag)" : "") + ", " + (D > 0 ? "plus " : "minus ") + Math.abs(D) / 60 + " h sind es **" + clock(v) + "** in " + Y + ".", G, Object.assign({ range: R }, pic)),
        () => { let a = t, b = t + (loc[1] - loc[0]); for (let k = 0; k < F; k++) { a++; b++; } return b; }, clock);
    }
    if (level === 3) {
      const a = 5 * G.int(72, 190), F = 5 * G.int(36, 130), b = a + F + D, e = 5 * G.int(5, 15), c = 5 * G.int(72, 220), v = c + F + e - D;
      if (b < 0 || b > 1439 || v < 0 || v > 1439) return null;
      return nachweis(num("procedures", same + "\n\nA plane leaves " + X + " at " + clock(a) + " and lands in " + Y + " at " + clock(b) + ". On another day it leaves " + Y + " at " + clock(c) + " for the flight back. Because of the wind this flight takes " + e + " minutes longer. All times are local times.\n\n**When does it land in " + X + "?**", v, [c + (b - a) + e, c + F + e + D, c + F + e, v - e, c + F - D], clock, 30,
        read + "Hinflug: " + clock(a) + " in " + X + " ist " + clock(a + D) + " in " + Y + ", bis " + clock(b) + " sind das **" + durDe(F) + " wahre Flugzeit**. Rückflug: " + durDe(F + e) + ". Start " + clock(c) + " in " + Y + " ist " + clock(c - D) + " in " + X + ", dazu " + durDe(F + e) + ": **" + clock(v) + "**.", G, Object.assign({ range: R }, pic)),
        () => { let f = 0, t = a, u = a + D; while (u !== b && f < 1440) { t++; u++; f++; } let x = c - D; for (let k = 0; k < f + e; k++) x++; return x; }, clock);
    }
    const names = G.pickN(PEOPLE, nC).map((p) => p[0]);
    if (level === 4) {
      const W = C.map(() => { const s = 30 * G.int(14, 20); return [s, s + 30 * G.int(14, 20)]; }), s = W.map((w, i) => w[0] - off[i]), e = W.map((w, i) => w[1] - off[i]), v = Math.min(...e) - Math.max(...s);
      if (v < 60 || v > 330) return null;
      const two = (i, j) => Math.min(e[i], e[j]) - Math.max(s[i], s[j]), opp = Math.min(...W.map((w, i) => w[1] + off[i])) - Math.max(...W.map((w, i) => w[0] + off[i])), a = s.indexOf(Math.max(...s)), b = e.indexOf(Math.min(...e));
      if (a === b) return null;
      return nachweis(num("procedures", same + "\n\nThree friends want to talk on the phone together. The table shows between which local times each of them is free, every day.\n\n" + table(["Name", "City", "Free"], names.map((x, i) => [x, C[i][0], clock(W[i][0]) + " to " + clock(W[i][1])])) + "\n\n**How long can the call last at most?**", v, [Math.min(...W.map((w) => w[1])) - Math.max(...W.map((w) => w[0])), two(0, 1), two(1, 2), two(0, 2), opp], dur, 30,
        "**Rechne alles auf eine Uhr um,** hier auf die von " + C[0][0] + ": " + names.map((x, i) => x + " " + clock(s[i] + off[0]) + " bis " + clock(e[i] + off[0])).join(", ") + ". Gemeinsam frei ist erst ab dem **spätesten** Anfang (" + names[a] + ") und nur bis zum **frühesten** Ende (" + names[b] + "): " + clock(s[a] + off[0]) + " bis " + clock(e[b] + off[0]) + ", also **" + durDe(v) + "**.", G, Object.assign({ range: { min: 30 } }, pic)),
        () => { let best = 0, run = 0; for (let t = -1440; t < 2880; t++) { run = W.every((w, i) => t + off[i] >= w[0] && t + off[i] < w[1]) ? run + 1 : 0; best = Math.max(best, run); } return best; }, dur);
    }
    // four cities, two windows each: exactly one hour a day is left
    const S = 30 * G.int(0, 47), L = off.map((o) => S + o);
    if (Math.min(...L) < 390 || Math.max(...L) > 1290) return null;
    const lead = G.pickN([0, 1, 2, 3], 2), W = L.map((l, i) => { const w = [i === lead[0] ? l : l - 30 * G.int(1, 5), i === lead[1] ? l + 60 : l + 60 + 30 * G.int(1, 5)], len = 30 * G.int(3, 7), q = 30 * G.int(13, 40); return [w, [q, q + len]].sort((x, y) => x[0] - y[0]); });
    if (W.some((w) => w[0][0] < 360 || w[1][1] > 1380 || w[1][0] - w[0][1] < 60)) return null;
    const free = (t, i) => { const x = (((t + off[i]) % 1440) + 1440) % 1440; return W[i].some((w) => x >= w[0] && x < w[1]); }, common = Array.from({ length: 48 }, (_, k) => 30 * k).filter((t) => off.every((_, i) => free(t, i))), s0 = ((S % 1440) + 1440) % 1440;
    if (common.length !== 2 || !common.includes(s0) || !common.includes((s0 + 30) % 1440)) return null;
    const y = G.int(0, 3), v = L[y], three = Array.from({ length: 48 }, (_, k) => 30 * k).filter((t) => off.filter((_, i) => free(t, i) && free((t + 30) % 1440, i)).length === 3).map((t) => (((t + off[y]) % 1440) + 1440) % 1440);
    return nachweis(num("procedures", same + "\n\nFour partners need one hour for a call every day. The table shows when each of them is free, in local time.\n\n" + table(["City", "Free", "and"], C.map((c, i) => [c[0]].concat(W[i].map((w) => clock(w[0]) + " to " + clock(w[1]))))) + "\n\n**At what local time in " + C[y][0] + " must the call begin?**", v, G.shuffle(three.filter((t) => t !== v)).slice(0, 2).concat([s0, W[y][0][0], W[y][1][0], v + 60, v - 60].filter((t) => t !== v)), clock, 30,
      "Rechne die freien Zeiten auf **eine** Uhr um, am besten auf " + C[y][0] + ": " + C.map((c, i) => c[0] + " " + W[i].map((w) => clock(w[0] - off[i] + off[y]) + " bis " + clock(w[1] - off[i] + off[y])).join(" und ")).join("; ") + ". **Beginne mit den kürzesten Fenstern** und streiche, was die anderen nicht zulassen. Übrig bleibt nur " + clock(v) + " bis " + clock(v + 60) + ", also **" + clock(v) + "**.", G, Object.assign({ range: { min: 0, max: 1410 } }, pic)),
      () => { const hit = []; for (let t = 0; t < 1440; t++) if (Array.from({ length: 60 }, (_, k) => t + k).every((x) => W.every((w, i) => { const l = (x + off[i] - off[y] + 2880) % 1440; return w.some((q) => l >= q[0] && l < q[1]); }))) hit.push(t); return hit.length === 1 ? hit[0] : null; }, clock);
  }

  // ================================================================ money
  const GROSS = { 1: 11, 2: 14, 5: 11, 10: 13, 20: 13.5, 50: 15.5, 100: 14, 200: 16.5 };
  const muenze = (v, x, y) => { const r = GROSS[v], gold = v >= 100 || v < 5, f = gold ? "fill:color-mix(in srgb, var(--orange) 38%, var(--card-solid))" : "fill:color-mix(in srgb, currentColor 12%, var(--card-solid))"; return (v === 20 || v === 50 ? poly(Array.from({ length: 7 }, (_, i) => [x + r * Math.sin((2 * Math.PI * i) / 7), y - r * Math.cos((2 * Math.PI * i) / 7)]), rand(f, 1.2)) : dot(x, y, r, rand(f, 1.2))) + word(x, y + 4, v < 100 ? v + "p" : "£" + v / 100, font(v < 5 ? 10 : 11, "middle", 600)); };
  const beutel = (coins, y, title) => (title ? word(4, y + 11, title, font(11, "start", 600)) : "") + coins.map((v, i) => muenze(v, 22 + 38 * (i % 7), y + (title ? 34 : 19) + 36 * Math.floor(i / 7))).join("");
  const sagen = (l) => "coins " + l.map((v) => (v < 100 ? v + "p" : "£" + v / 100)).join(", ");
  const paare = (l) => list(l.map((v) => (v < 100 ? v + "p" : "£" + v / 100)), "und");
  /** Coins in a purse: total, amounts that can be paid exactly, the fewest coins that change hands. */
  function geldboerse(level, G) {
    const [who, she, her] = G.pick(PEOPLE), purse = (n, set) => G.shuffle(Array.from({ length: n }, () => G.pick(set))), S = subsets, sums = (c) => new Set(S(c.length).map((s) => sum(s.map((i) => c[i])))), pic = (c) => ({ svg: svg(38 * Math.min(7, c.length) + 8, c.length > 7 ? 76 : 40, beutel(c, 0), 40 * Math.min(7, c.length) + 20, cap(sagen(c))) });
    const reach = (c) => { const r = [true]; for (const v of c) for (let t = 2000; t >= v; t--) if (r[t - v]) r[t] = true; return r; }, pence = (md) => (md.startsWith("£") ? Math.round(100 * Number(md.slice(1))) : parseInt(md, 10));
    if (level === 1) {
      const c = purse(G.int(4, 6), [2, 5, 10, 20, 20, 50, 50, 100, 200]), v = sum(c);
      if (new Set(c).size < 3 || v < 60) return null;
      return nachweis(num("procedures", "The picture shows all the coins in " + who + "'s pocket.\n\n**How much money is it?**", v, [v - c[0], v + 10, v - 10, v + 20, v - c[c.length - 1]], money, 5, "**Große Münzen zuerst:** " + c.slice().sort((a, b) => b - a).map((x) => (x < 100 ? x + "p" : "£" + x / 100)).join(" + ") + " = **" + money(v) + "**.", G, pic(c)), () => sum([200, 100, 50, 20, 10, 5, 2, 1].map((x) => x * c.filter((y) => y === x).length)), money);
    }
    if (level < 4) {
      const no = level === 3, c = purse(no ? G.int(6, 7) : G.int(4, 5), [5, 10, 10, 20, 20, 50, 50, 100, 200]), all = sums(c), total = sum(c), step = 5, can = [], not = [];
      for (let t = 25; t < total; t += step) (all.has(t) ? can : not).push(t);
      const right = G.pick(no ? not : can), pool = (no ? can : not).filter((t) => t !== right).sort((a, b) => Math.abs(a - right) - Math.abs(b - right));
      if (right == null || pool.length < 7 || new Set(c).size < 3) return null;
      const o = G.pickN(pool.slice(0, no ? 9 : 8), 4).concat(right).sort((a, b) => a - b), way = (t) => { const s = S(c.length).filter((x) => sum(x.map((i) => c[i])) === t).sort((a, b) => a.length - b.length)[0]; return s.map((i) => c[i]).sort((a, b) => b - a); };
      if (!no && way(right).length < 3) return null;
      const say = (l) => l.map((x) => (x < 100 ? x + "p" : "£" + x / 100)).join(" + ");
      return nureine(inOrder("procedures", who + " has only these coins. The machine gives no change.\n\n**Which of the following amounts can " + she + (no ? " not" : "") + " pay exactly?**", o.map(money), money(right), no ? "Baue jeden Betrag **von der größten Münze abwärts** auf: " + o.filter((t) => t !== right).map((t) => money(t) + " = " + say(way(t))).join("; ") + ". Für **" + money(right) + "** findet sich keine Auswahl: Was nach den großen Münzen übrig bleibt, lässt sich mit den kleinen nicht legen." : "**" + money(right) + "** = " + say(way(right)) + ". Bei den anderen Beträgen bleibt immer ein Rest, für den die passende Münze fehlt. **Beginne mit der größten Münze**, die in den Betrag passt, und prüfe den Rest.", pic(c)),
        (md) => !!reach(c)[pence(md)] !== no);
    }
    if (level === 4) {
      const c = purse(5, [5, 10, 10, 20, 20, 50, 100]), v = sums(c).size - 1;
      if (new Set(c).size < 3 || v > 26 || v < 9) return null;
      const g = c.slice().sort((a, b) => a - b), steps = g.map((_, i) => sums(g.slice(0, i + 1)).size - 1);
      return nachweis(num("procedures", who + " has only these five coins. The machine gives no change, so " + she + " has to pay exactly.\n\n**How many different amounts can " + she + " pay?**", v, [31, v + 1, sums(uniq(c)).size - 1, v - 1, v + 2, v - 2], String, 1,
        "Jede Münze ist dabei oder nicht, das gibt 31 Auswahlen. **Gleiche Summen zählen nur einmal.** Nimm die Münzen der Reihe nach dazu und notiere nur neue Beträge: " + g.map((x, i) => "mit " + (x < 100 ? x + "p" : "£" + x / 100) + " sind es " + steps[i]).join(", ") + ". Zusammen **" + v + "** Beträge von " + money(g[0]) + " bis " + money(sum(c)) + ".", G, pic(c)), () => reach(c).filter(Boolean).length - 1);
    }
    const c = purse(G.int(5, 6), [5, 10, 20, 20, 50, 50, 100]), d = purse(G.int(3, 4), [5, 5, 10, 10, 20, 50]), p = 5 * G.int(7, 38), A = S(c.length), B = S(d.length); let best = null, only = null;
    for (const x of A) { const a = sum(x.map((i) => c[i])); if (a < p) continue; for (const y of B) { const b = sum(y.map((i) => d[i])); if (a - b !== p) continue; const q = { n: x.length + y.length, x: x.map((i) => c[i]), y: y.map((i) => d[i]) }; if (!best || q.n < best.n) best = q; if (!y.length && (!only || q.n < only)) only = q.n; } }
    if (!best || !best.y.length || best.n < 3 || best.n > 5 || (only && only <= best.n) || new Set(c).size < 3) return null;
    return nachweis(num("procedures", who + " buys a newspaper for " + money(p) + ". The upper row shows all " + her + " coins, the lower row all the coins in the till. " + cap(she) + " pays, and the shopkeeper gives change if necessary. In the end exactly " + money(p) + " must have been paid.\n\n**What is the smallest number of coins that change hands?**", best.n, [only || best.n + 2, best.n - 1, best.n + 1, best.x.length, best.n + 2], String, 1,
      "**Mehr geben und etwas zurückbekommen kann Münzen sparen.** " + who + " gibt " + paare(best.x.slice().sort((a, b) => b - a)) + " (" + money(sum(best.x)) + ") und bekommt " + paare(best.y) + " zurück: " + best.x.length + " + " + best.y.length + " = **" + best.n + "** Münzen. " + (only ? "Genau passend zu zahlen kostet mindestens " + only + " Münzen. " : "Genau passend zu zahlen ist hier gar nicht möglich. ") + "Mit weniger Münzen lässt sich der Unterschied " + money(p) + " nicht herstellen.", G, { svg: svg(38 * 7 + 8, 110, beutel(c, 0, who) + beutel(d, 55, "Till"), 300, who + ": " + sagen(c) + "; till: " + sagen(d)) }),
      () => { let now = new Map([[0, 0]]); for (const [v, s] of c.map((x) => [x, 1]).concat(d.map((x) => [x, -1]))) { const next = new Map(now); for (const [t, n] of now) { const u = t + s * v; if (!next.has(u) || next.get(u) > n + 1) next.set(u, n + 1); } now = next; } return now.get(p); });
  }

  // ================================================================ balances
  const FORM = { circle: ["Kreis", "Kreise"], square: ["Quadrat", "Quadrate"], triangle: ["Dreieck", "Dreiecke"], diamond: ["Raute", "Rauten"] };
  const ton = (i, p) => "fill:color-mix(in srgb, " + K.FARBE[i] + " " + (p || 45) + "%, var(--card-solid))";
  const form = (n, x, y, r) => (n === "circle" ? dot(x, y, r, rand(ton(0), 1.2)) : n === "square" ? rect(x - r * 0.9, y - r * 0.9, 1.8 * r, 1.8 * r, rand(ton(1), 1.2)) : n === "triangle" ? poly([[x, y - r], [x + 1.08 * r, y + 0.85 * r], [x - 1.08 * r, y + 0.85 * r]], rand(ton(2), 1.2)) : n === "diamond" ? poly([[x, y - 1.1 * r], [x + r, y], [x, y + 1.1 * r], [x - r, y]], rand(ton(3), 1.2)) : poly([[x - 0.8 * r, y - 0.8 * r], [x + 0.8 * r, y - 0.8 * r], [x + 1.15 * r, y + r], [x - 1.15 * r, y + r]], rand("fill:color-mix(in srgb, currentColor 14%, var(--card-solid))", 1.2)) + word(x, y + 5, n, font(11.5, "middle", 700)));
  const zaehl = (l) => { const c = {}; l.forEach((x) => { c[x] = (c[x] || 0) + 1; }); return c; };
  const inWorten = (l) => { const c = zaehl(l); return Object.keys(c).map((k) => (FORM[k] ? NUMW[c[k]] + " " + k + (c[k] > 1 ? "s" : "") : "a weight of " + k + " kg")).join(" and "); };
  const aufDeutsch = (l) => { const c = zaehl(l); return Object.keys(c).map((k) => (FORM[k] ? c[k] + " " + FORM[k][c[k] > 1 ? 1 : 0] : k + " kg")).join(" + "); };
  /** Things standing on a pan, at most four in a row, their feet on the line y. */
  const stehen = (l, cx, y) => { const n = Math.min(4, l.length > 4 ? Math.ceil(l.length / 2) : l.length), r = 9.5; return l.map((k, i) => { const row = Math.floor(i / n), m = Math.min(n, l.length - row * n); return form(k, cx + ((i % n) - (m - 1) / 2) * 23, y - 11 - row * 22, r); }).join(""); };
  function balken(l, r, y, name) {
    return line(60, y, 240, y, 'stroke-width="3" stroke-linecap="round"') + poly([[150, y], [159, y + 20], [141, y + 20]], rand(HELL)) + [[l, 78], [r, 222]].map((q) => line(q[1] - 48, y - 6, q[1] + 48, y - 6, 'stroke-width="2"') + line(q[1], y - 6, q[1], y, 'stroke-width="2"') + stehen(q[0], q[1], y - 7)).join("") + (name ? word(4, y + 4, name, font(12, "start", 700)) : "");
  }
  const waagen = (list_) => { const H = list_.map((q) => (Math.max(q[0].length, q[1].length) > 4 ? 82 : 62)); let y = 0; const body = list_.map((q, i) => { y += H[i]; return balken(q[0], q[1], y - 20, list_.length > 1 ? String(i + 1) : ""); }).join(""); return { svg: svg(300, y + 4, body, 310, list_.map((q, i) => "Balance " + (i + 1) + " is level: left " + inWorten(q[0]) + ", right " + inWorten(q[1])).join(". ")) }; };
  /** Scales with a number: things on top, the display below. */
  const anzeigen = (l, unit) => { const cols = l.length > 4 ? 3 : l.length, cw = 300 / cols, h = 82; let s = ""; l.forEach((q, i) => { const row = Math.floor(i / cols), n = row ? l.length - cols : cols, cx = 150 + ((i % cols) - (n - 1) / 2) * cw, y = row * (h + 10) + 40; s += stehen(q.on, cx, y) + line(cx - 42, y, cx + 42, y, 'stroke-width="2.5"') + rect(cx - 31, y + 1, 62, 24, rand(HELL)) + word(cx, y + 18, q.n + (unit || " kg"), font(13, "middle", 700)) + (q.name ? word(cx, y + 39, q.name, font(12, "middle", 700)) : ""); }); return { svg: svg(300, Math.ceil(l.length / cols) * (h + 10) - 6, s, 320, l.map((q) => (q.name ? "Scale " + q.name + ": " : "") + inWorten(q.on) + ", display " + q.n + (unit || " kg")).join("; ")) }; };
  const OFT = ["", "einmal", "zweimal", "dreimal"], viele = (n, k) => Array.from({ length: n }, () => k), kg = (v) => v + " kg";
  /** Weights from balances and scales; at the top one of five displays is wrong. */
  function waagenbild(level, G) {
    const [P, Q, R] = G.pickN(["circle", "square", "triangle", "diamond"], 3), pl = (k) => k + "s", D = (k) => FORM[k][0], das = (k) => (k === "circle" ? "der " : k === "diamond" ? "die " : "das ") + D(k);
    if (level === 1) {
      const n = G.int(2, 4), x = G.int(3, 15), W = n * x;
      return nachweis(num("procedures", "The balance is level.\n\n**How heavy is one " + P + "?**", x, [W - n, x + 1, x - 1, 2 * x], kg, 1, n + " gleiche Formen wiegen zusammen " + W + " kg. **Teile gleichmäßig auf:** " + W + " : " + n + " = **" + x + " kg**.", G, waagen([G.chance(0.5) ? [viele(n, P), [String(W)]] : [[String(W)], viele(n, P)]])), () => { for (let v = 1; v < 99; v++) if (viele(n, v).reduce((a, b) => a + b, 0) === W) return v; return null; }, kg);
    }
    if (level === 2) {
      const n = G.int(2, 3), m = G.int(1, 2), a = G.int(3, 14), b = G.int(2, 15), k = G.int(1, 2), W1 = n * a, W2 = k * a + m * b;
      if (a === b || (m === 1 && k === 1 && G.chance(0.5))) return null;
      return nachweis(num("procedures", "Both balances are level.\n\n**How heavy is one " + Q + "?**", b, [a, W2 - a, (W2 - k * a), b + 1, b - 1, a + b], kg, 1, "**Beginne mit der Waage, auf der nur eine Sorte liegt.** Waage 1: " + n + " " + FORM[P][1] + " = " + W1 + " kg, also 1 " + D(P) + " = " + a + " kg. Waage 2: " + W2 + " − " + k * a + " = " + m * b + " kg" + (m > 1 ? " für " + m + " " + FORM[Q][1] : "") + ". Ein" + (Q === "diamond" ? "e " : " ") + D(Q) + " wiegt **" + b + " kg**.", G, waagen([[viele(n, P), [String(W1)]], [viele(k, P).concat(viele(m, Q)), [String(W2)]]])),
        () => { const s = []; for (let x = 1; x < 60; x++) for (let y = 1; y < 90; y++) if (n * x === W1 && k * x + m * y === W2) s.push(y); return s.length === 1 ? s[0] : null; }, kg);
    }
    if (level === 3) {
      const [p, q] = G.pick([[2, 3], [3, 2], [3, 4], [4, 3], [1, 2], [2, 1], [1, 3], [3, 1]]), t = G.int(2, 6), r = G.int(1, 3), s = G.int(1, 3), a = q * t, b = p * t, W = r * a + s * b;
      if (W > 60 || (r === p && s === q)) return null;
      return nachweis(num("procedures", "Both balances are level.\n\n**How heavy is one " + P + "?**", a, [b, Math.round(W / (r + s)), W - s * a, a + t, a + 1, a - 1], kg, 1,
        "**Ersetze eine Sorte durch die andere.** Waage 1: " + aufDeutsch(viele(p, P)) + " = " + aufDeutsch(viele(q, Q)) + ". Denke in Teilen: " + das(P) + " hat " + q + ", " + das(Q) + " " + p + " Teil" + (p > 1 ? "e" : "") + ". Waage 2: " + r + " × " + q + " + " + s + " × " + p + " = " + (r * q + s * p) + " Teile = " + W + " kg, ein Teil ist " + t + " kg. " + cap(das(P)) + " wiegt " + q + " × " + t + " = **" + a + " kg**.", G, waagen([[viele(p, P), viele(q, Q)], [viele(r, P).concat(viele(s, Q)), [String(W)]]])),
        () => { const h = []; for (let x = 1; x < 90; x++) for (let y = 1; y < 90; y++) if (p * x === q * y && r * x + s * y === W) h.push(x); return h.length === 1 ? h[0] : null; }, kg);
    }
    if (level === 4) {
      const a = G.int(2, 6), b = G.int(2, 6), i = G.int(1, 2), j = G.int(1, 3), k = G.int(1, 2), l = G.int(1, 2), u = j * b - i * a, v = k * a + l * b, det = i * l + j * k, n = G.int(1, 2), ask = n * a;
      if (a === b || u < 1 || u > 4 || v > 8 || i + u > 4 || !det || ask < 3 || ask > 11 || ask === v) return null;
      return nachweis(num("procedures", "Both balances are level.\n\n**How many " + pl(R) + " are as heavy as " + (n > 1 ? "two " + pl(P) : "one " + P) + " together?**".replace(n > 1 ? "" : " together", ""), ask, [n * b, u + v, v - 1, ask + 1, ask - 1, ask + 2], String, 1,
        "**Nimm " + das(R).replace("der ", "den ") + " als Maß und setze ein.** Waage 1: " + aufDeutsch(viele(i, P)) + " + " + aufDeutsch(viele(u, R)) + " = " + aufDeutsch(viele(j, Q)) + ". Waage 2: " + aufDeutsch(viele(k, P)) + " + " + aufDeutsch(viele(l, Q)) + " = " + aufDeutsch(viele(v, R)) + ". " + (l % j === 0 ? "" : "Lege Waage 2 " + OFT[j] + " und Waage 1 " + OFT[l] + " hin, dann stehen überall gleich viele " + FORM[Q][1] + ". ") + "Tauschst du die " + FORM[Q][1] + " aus, bleiben " + (i * l + j * k) + " " + FORM[P][i * l + j * k > 1 ? 1 : 0] + " = " + (j * v - l * u) + " " + FORM[R][1] + ". Eine Form der Sorte " + D(P) + " wiegt also so viel wie " + a + " " + FORM[R][1] + (n > 1 ? ", zwei zusammen wie **" + ask + "**" : ", die Antwort ist **" + ask + "**") + ". Probe: " + D(Q) + " = " + b + " " + FORM[R][1] + ".", G, waagen([[viele(i, P).concat(viele(u, R)), viele(j, Q)], [viele(k, P).concat(viele(l, Q)), viele(v, R)]])),
        () => { const h = []; for (let x = 1; x <= 60; x++) for (let y = 1; y <= 60; y++) if (i * x + 6 * u === j * y && k * x + l * y === 6 * v) h.push((n * x) / 6); return h.length === 1 ? h[0] : null; });
    }
    const w = { [P]: G.int(3, 14), [Q]: G.int(3, 14), [R]: G.int(3, 14) }, S3 = [P, Q, R], all = [[P, Q], [Q, R], [P, R], [P, Q, R], [P, P, Q], [Q, Q, R], [R, R, P], [P, P, R], [Q, R, R]], pickd = G.pickN(all, 5), bad = G.int(0, 4), off = G.pick([-3, -2, -1, 1, 2, 3]);
    if (new Set(S3.map((k) => w[k])).size < 3) return null;
    const sc = pickd.map((on, i) => ({ on, n: sum(on.map((k) => w[k])) + (i === bad ? off : 0), name: "ABCDE"[i] })), solve = (skip) => { const h = [], m = (q, k) => q.on.filter((e) => e === k).length, e = sc.find((q, i) => i !== skip && m(q, R)); for (let x = 1; x < 45; x++) for (let y = 1; y < 45; y++) { const z = (e.n - x * m(e, P) - y * m(e, Q)) / m(e, R), g = { [P]: x, [Q]: y, [R]: z }; if (z > 0 && z === Math.round(z) && sc.every((q, i) => i === skip || sum(q.on.map((k) => g[k])) === q.n)) h.push(g); } return h; };
    // exactly one display can be the wrong one, and then the weights are certain
    if ([0, 1, 2, 3, 4].some((i) => (i === bad) !== solve(i).length > 0) || solve(bad).length !== 1) return null;
    const alle = "Der Satz „eine Anzeige ist falsch“ heißt: **Die anderen vier müssen zusammenpassen.** Mit " + S3.map((k) => D(k) + " = " + w[k]).join(", ") + " stimmen " + sc.filter((_, i) => i !== bad).map((q) => q.name + " (" + q.on.map((k) => w[k]).join(" + ") + " = " + q.n + ")").join(", ") + ". Auf " + sc[bad].name + " müssten " + sc[bad].on.map((k) => w[k]).join(" + ") + " = " + (sc[bad].n - off) + " kg stehen, nicht " + sc[bad].n + ". Suche Waagen, deren Beladung sich nur um eine Form unterscheidet: Ihre Differenz ist ein Gewicht, und dieses muss überall passen.";
    const intro = "There are five scales. One of them is broken and shows a wrong number. The other four are right. Things with the same shape have the same weight, always a whole number of kilograms.";
    if (G.chance(0.6)) return nachweis(inOrder("procedures", intro + "\n\n**Which scale is broken?**", ["A", "B", "C", "D", "E"].map((x) => "Scale " + x), "Scale " + sc[bad].name, alle + " Kaputt ist **" + sc[bad].name + "**.", anzeigen(sc)), () => { const g = [0, 1, 2, 3, 4].filter((i) => solve(i).length); return g.length === 1 ? "Scale " + "ABCDE"[g[0]] : null; });
    const z = G.pick(S3);
    return nachweis(num("procedures", intro + "\n\n**How heavy is one " + z + "?**", w[z], [w[z] + off, w[z] - off, w[S3.find((k) => k !== z)], w[z] + 1, w[z] - 1], kg, 1, alle + " Ein" + (z === "diamond" ? "e " : " ") + D(z) + " wiegt **" + w[z] + " kg**.", G, anzeigen(sc)), () => { const g = [0, 1, 2, 3, 4].flatMap((i) => solve(i)); return g.length === 1 ? g[0][z] : null; }, kg);
  }

  // ================================================================ bars on a time line
  /** rows: [{ name, bars: [[from, to, text?, colour?]] }] on an axis from a to b; tick every k, labels every m ticks. */
  function zeitplan(rows, a, b, k, o) {
    const left = o.left || 54, w = 300 - left - (o.days ? 6 : 16), x = (t) => left + ((t - a) * w) / (b - a), h = 23, top = 20, H = top + rows.length * h; let s = "";
    for (let t = a, i = 0; t <= b + 1e-9; t += k, i++) s += line(x(t), top - 3, x(t), H, i % o.every ? 'stroke-width="0.6" opacity="0.35"' : 'stroke-width="0.8" opacity="0.7"') + (i % o.every || o.days ? "" : word(x(t), 12, o.fmt(t), font(10.5)));
    if (o.days) for (let t = a; t < b; t++) s += word(x(t + 0.5), 12, t + 1, font(b - a > 16 ? 9 : 10));
    rows.forEach((r, i) => { const y = top + i * h; s += line(0, y, 300, y, 'stroke-width="0.5" opacity="0.4"') + word(left - 5, y + 15.5, r.name, font(11.5, "end", 600)); r.bars.forEach((q) => { s += rect(x(q[0]), y + 4, x(q[1]) - x(q[0]), h - 8, rand(ton(q[3] == null ? 0 : q[3], 50))) + (q[2] ? word((x(q[0]) + x(q[1])) / 2, y + 15.5, q[2], font(10.5, "middle", 600)) : ""); }); });
    return svg(300, H + 3, s + line(0, H, 300, H, 'stroke-width="0.5" opacity="0.4"'), 340, o.label + ": " + rows.map((r) => r.name + " " + r.bars.map((q) => (o.days ? "day " + (q[0] + 1) + " to day " + q[1] : o.fmt(q[0]) + " to " + o.fmt(q[1]))).join(" and ")).join("; "));
  }
  const tage = (v) => v + (v === 1 ? " day" : " days");
  /** Shifts and projects as bars: who is there, common free time, too few people, one job late, the critical path. */
  function balkenplan(level, G) {
    const N = G.pickN(PEOPLE, 5).map((p) => p[0]), a = 60 * G.int(7, 9), z = a + 600, half = (lo, hi) => 30 * G.int(lo, hi), o = { fmt: clock, every: 4, label: "Plan of the shifts" }, at = (l, t) => l.some((q) => t >= q[0] && t < q[1]), slots = Array.from({ length: 20 }, (_, i) => a + 30 * i);
    if (level === 1) {
      const S = N.map(() => { const f = a + half(0, 10); return [f, f + half(5, 14)]; });
      if (S.some((q) => q[1] > z)) return null;
      if (G.chance(0.5)) {
        const T = a + 60 * G.int(1, 8) + 30, v = S.filter((q) => q[0] < T && q[1] > T).length;
        if (v < 2 || S.some((q) => q[0] === T || q[1] === T)) return null;
        return nachweis(num("relevant", "The plan shows who works in a shop today, and when.\n\n**How many people are at work at " + clock(T) + "?**", v, [v - 1, v + 1, v + 2], String, 1, "Gehe bei " + clock(T) + " **senkrecht nach unten** und zähle die Balken, die du triffst: " + N.filter((_, i) => S[i][0] < T && S[i][1] > T).join(", ") + ". Das sind **" + v + "**.", G, { range: { min: 0, max: 6 }, svg: zeitplan(N.map((n, i) => ({ name: n, bars: [S[i]] })), a, z, 30, o) }), () => N.filter((_, i) => at([S[i]], T)).length);
      }
      const len = S.map((q) => q[1] - q[0]), best = len.indexOf(Math.max(...len));
      if (len.filter((x) => x === len[best]).length > 1) return null;
      return nureine(inOrder("relevant", "The plan shows who works in a shop today, and when.\n\n**Who has the longest shift?**", N, N[best], "Gefragt ist die **Länge** des Balkens, nicht, wer zuletzt geht. " + N.map((n, i) => n + " " + de(len[i] / 60) + " h").join(", ") + ". Am längsten arbeitet **" + N[best] + "**.", { svg: zeitplan(N.map((n, i) => ({ name: n, bars: [S[i]] })), a, z, 30, o) }), (md) => N.every((n, i) => n === md || slots.filter((t) => at([S[i]], t)).length < slots.filter((t) => at([S[N.indexOf(md)]], t)).length));
    }
    if (level === 2) {
      const R = [0, 1].map(() => { const c = [a + half(0, 3)]; while (c.length < 6) c.push(c[c.length - 1] + half(1, 4)); return [[c[0], c[1]], [c[2], c[3]], [c[4], c[5]]]; });
      if (R.some((r) => r[2][1] > z)) return null;
      const free = R.map((r) => slots.filter((t) => !at(r, t)).length * 30), both = slots.filter((t) => !at(R[0], t) && !at(R[1], t)), v = both.length * 30, busy = slots.filter((t) => at(R[0], t) && at(R[1], t)).length * 30;
      if (v < 60 || v > 330) return null;
      const runs = []; both.forEach((t) => { const l = runs[runs.length - 1]; if (l && l[1] === t) l[1] = t + 30; else runs.push([t, t + 30]); });
      return nachweis(num("relevant", "The bars show the lessons that " + N[0] + " and " + N[1] + " give at a music school today. The school is open from " + clock(a) + " to " + clock(z) + ".\n\n**How long are both of them free at the same time, all together?**", v, [free[0], free[1], busy, v + 30, v - 30, Math.max(...runs.map((r) => r[1] - r[0]))], dur, 30,
        "Suche die Stellen, an denen **in beiden Zeilen eine Lücke** ist: " + runs.map((r) => clock(r[0]) + " bis " + clock(r[1])).join(", ") + ". Zusammen **" + durDe(v) + "**. Ein Kästchen ist eine halbe Stunde. Der Anfang und das Ende des Tages zählen mit.", G, { range: { min: 30 }, svg: zeitplan([0, 1].map((i) => ({ name: N[i], bars: R[i].map((q) => [q[0], q[1], "", i]) })), a, z, 30, o) }),
        () => { let c = 0; for (let t = a; t < z; t++) if (!R.some((r) => at(r, t))) c++; return c; }, dur);
    }
    if (level === 3) {
      const S = N.map((_, i) => { const f = i === 0 ? a : i === 1 ? z - half(8, 13) : a + half(0, 11); return [f, i === 1 ? z : f + half(7, 13)]; }), b0 = a + 60 * G.int(3, 5), b1 = b0 + 60 * G.int(2, 3), hi = 3, lo = 2;
      if (S.some((q) => q[1] > z)) return null;
      const n = (t) => S.filter((q) => t >= q[0] && t < q[1]).length, need = (t) => (t >= b0 && t < b1 ? hi : lo), bad = slots.filter((t) => n(t) < need(t)), v = bad.length * 30;
      if (v < 60 || v > 240 || !bad.some((t) => need(t) === hi) || !bad.some((t) => need(t) === lo)) return null;
      const runs = []; bad.forEach((t) => { const l = runs[runs.length - 1]; if (l && l[1] === t) l[1] = t + 30; else runs.push([t, t + 30]); });
      return nachweis(num("relevant", "The plan shows who works in a café today. The café is open from " + clock(a) + " to " + clock(z) + ". At least " + NUMW[lo] + " people have to be there all the time, and from " + clock(b0) + " to " + clock(b1) + " at least " + NUMW[hi] + ".\n\n**For how long are there too few people today?**", v, [slots.filter((t) => n(t) < lo).length * 30, slots.filter((t) => n(t) < hi).length * 30, slots.filter((t) => n(t) <= need(t)).length * 30, v + 30, v - 30, bad.filter((t) => need(t) === hi).length * 30], dur, 30,
        "Zähle für jede halbe Stunde die Balken und **vergleiche mit der jeweils gültigen Regel**: von " + clock(b0) + " bis " + clock(b1) + " mindestens " + hi + ", sonst " + lo + ". Zu wenige sind es " + runs.map((r) => clock(r[0]) + " bis " + clock(r[1])).join(", ") + ". Zusammen **" + durDe(v) + "**.", G, { range: { min: 30 }, svg: zeitplan(N.map((x, i) => ({ name: x, bars: [S[i]] })), a, z, 30, o) }),
        () => { let c = 0; for (let t = a; t < z; t++) if (n(t) < (t >= b0 && t < b1 ? hi : lo)) c++; return c; }, dur);
    }
    // a project: every job begins as soon as the jobs before it are finished
    const J = "ABCDEFG".slice(0, level === 4 ? 6 : 7).split(""), pre = J.map((_, i) => (i < 2 ? [] : G.pickN(Array.from({ length: i }, (_2, k) => k), i > 2 && G.chance(0.55) ? 2 : 1).sort((x, y) => x - y))), len = J.map(() => G.int(2, 5));
    const run = (l) => { const s = []; l.forEach((d, i) => { s.push(Math.max(0, ...pre[i].map((k) => s[k] + l[k]))); }); return s; }, end = (l) => { const s = run(l); return Math.max(...l.map((d, i) => s[i] + d)); }, S = run(len), E = end(len);
    if (E > 17 || E < 10 || pre.some((p, i) => p.length === 2 && pre[p[1]].includes(p[0]))) return null;
    const rows = J.map((n, i) => ({ name: n, bars: [[S[i], S[i] + len[i], "", i % 5]] })), pic = { svg: zeitplan(rows, 0, Math.max(E, 14), 1, { days: true, every: 1, left: 22, fmt: String, label: "Plan with the jobs" }) };
    const rule = "| Job | begins after |\n|---|---|\n" + J.map((n, i) => (pre[i].length ? "| " + n + " | " + list(pre[i].map((k) => J[k])) + " |" : "")).filter(Boolean).join("\n"), what = G.pick(["A garden is being built", "A flat is being renovated", "A school play is being prepared", "A bridge is being repaired"]);
    const intro = what + ". The plan shows on which days each job is done. A job begins on the first day after all the jobs that it needs are finished. " + list(J.filter((_, i) => !pre[i].length)) + " begin on day 1.\n\n" + rule + "\n\n";
    const kette = (l) => { const s = run(l), e = end(l); let i = l.findIndex((d, k) => s[k] + d === e); const c = [i]; while (pre[i].length) { i = pre[i].find((k) => s[k] + l[k] === s[i]); c.unshift(i); } return c.map((k) => J[k]).join(" → "); };
    if (level === 4) {
      const i = G.int(0, J.length - 2), k = G.int(2, 4), l2 = len.map((d, x) => (x === i ? d + k : d)), v = end(l2), sim = (l) => { const done = {}; let day = 0; while (Object.keys(done).length < l.length && day < 99) { day++; l.forEach((d, x) => { if (done[x]) return; const st = Math.max(0, ...pre[x].map((p) => done[p] || 1e9)); if (st < 1e8 && day === st + d) done[x] = day; }); } return day; };
      if (v === E || v === E + k) return null;
      return nachweis(num("relevant", intro + "Now job " + J[i] + " takes " + tage(k) + " longer than planned.\n\n**On which day is everything finished now?**", v, [E + k, E, S[i] + len[i] + k, v + 1, v - 1], (x) => "day " + x, 1,
        "**Nicht jede Verspätung verschiebt das Ende.** " + J[i] + " endet jetzt am Tag " + (S[i] + len[i] + k) + " statt am Tag " + (S[i] + len[i]) + ". Verschiebe nur die Aufgaben, die darauf warten. Einen Teil fängt die freie Zeit auf. Die längste Kette ist jetzt " + kette(l2) + ", das Ende liegt am **Tag " + v + "**, also " + (v - E) + " statt " + k + " Tage später.", G, Object.assign({ range: { min: 5 } }, pic)), () => sim(l2), (x) => "day " + x);
    }
    const k = 2, ends = J.map((_, i) => end(len.map((d, x) => (x === i ? Math.max(1, d - k) : d)))), m = Math.min(...ends), best = ends.indexOf(m);
    if (m >= E || ends.filter((x) => x === m).length > 1 || len.some((d) => d < 2) || len[best] < 3) return null;
    const second = J.map((_, i) => i).filter((i) => i !== best), show = G.pickN(second.slice().sort((x, y) => ends[x] - ends[y] || len[y] - len[x]).slice(0, 5), 4).concat(best).sort((x, y) => x - y);
    if (!second.some((i) => ends[i] < E)) return null;
    return nureine(inOrder("relevant", intro + "More people come to help. They can make exactly one job shorter, by " + tage(k) + " (but never shorter than one day). Then everything should be finished as early as possible.\n\n**Which job should they help with?**", show.map((i) => "Job " + J[i]), "Job " + J[best],
      "Helfen kann nur eine Aufgabe auf der **längsten Kette**: " + kette(len) + " (Ende Tag " + E + "). Prüfe dann, ob nach dem Kürzen **eine andere Kette** das Ende bestimmt: " + J.map((n, i) => n + " → Tag " + ends[i]).join(", ") + ". Am besten ist **" + J[best] + "** mit dem Ende am Tag " + m + ".", pic),
      (md) => { const i = J.indexOf(md.slice(4)), sim = (q) => { const l = len.map((d, x) => (x === q ? Math.max(1, d - k) : d)), memo = {}, f = (x) => (memo[x] = memo[x] || l[x] + (pre[x].length ? Math.max(...pre[x].map(f)) : 0)); return Math.max(...J.map((_, x) => f(x))); }; return J.every((_, q) => q === i || sim(q) > sim(i)); });
  }

  // ================================================================ scales
  /** A jug with a scale: max at the top, a long mark with a number every big, a short mark every small. */
  function krug(x, y, w, h, max, big, small, v, name, fmt) {
    const Y = (t) => y + h - 6 - (t * (h - 22)) / max; let s = v > 0 ? rect(x + 1, Y(v), w - 2, y + h - Y(v) - 1, "fill:color-mix(in srgb, var(--blue) 35%, var(--card-solid))") : "";
    s += path([[x - 5, y], [x, y + 7], [x, y + h], [x + w, y + h], [x + w, y]], "stroke:currentColor;stroke-width:1.8;stroke-linejoin:round") + line(x + 1, Y(v), x + w - 1, Y(v), 'stroke-width="1.6"');
    for (let i = 0; i * small <= max + 1e-9; i++) { const t = i * small, b = i % Math.round(big / small) === 0; if (i) s += line(x + w - (b ? 17 : 9), Y(t), x + w, Y(t), 'stroke-width="' + (b ? 1.3 : 1) + '"') + (b ? word(x + w - 20, Y(t) + 3.5, fmt(t), font(10.5, "end")) : ""); }
    return s + (name ? word(x + w / 2, y + h + 14, name, font(11, "middle", 600)) : "");
  }
  const LIT = (v) => String(v / 1000), ml = (v) => v + " ml";
  /** Reading scales with different steps and units, then going on with the values. */
  function skalen(level, G) {
    // [max, numbered step, small step] in ml; the label is a function of ml
    const T = [{ m: 500, b: 100, s: 20, u: "ml", f: String }, { m: 500, b: 100, s: 25, u: "ml", f: String }, { m: 400, b: 100, s: 20, u: "ml", f: String }, { m: 1000, b: 200, s: 50, u: "ml", f: String }, { m: 1000, b: 200, s: 40, u: "ml", f: String }, { m: 600, b: 200, s: 50, u: "ml", f: String }];
    const U = [{ m: 1000, b: 500, s: 100, u: "litres", f: LIT }, { m: 2000, b: 500, s: 100, u: "litres", f: LIT }, { m: 500, b: 100, s: 20, u: "cl", f: (v) => String(v / 10) }, { m: 800, b: 200, s: 50, u: "cl", f: (v) => String(v / 10) }, { m: 1500, b: 500, s: 100, u: "litres", f: LIT }];
    const lesen = (t) => { const n = G.int(3, Math.round(t.m / t.s) - 1); return n % Math.round(t.b / t.s) ? n * t.s : null; }, bild = (l) => { const W = l.length === 1 ? 150 : 290, cw = W / l.length, w = l.length === 1 ? 78 : 64; return { svg: svg(W, 172, l.map((q, i) => krug(cw * i + (cw - w) / 2, 4, w, 148, q.t.m, q.t.b, q.t.s, q.v, (q.name ? q.name + ", " : "") + "in " + q.t.u, q.t.f)).join(""), l.length === 1 ? 170 : 320, l.map((q) => "Jug " + (q.name || "") + " with a scale in " + q.t.u + " up to " + q.t.f(q.t.m) + ", water up to " + q.t.f(q.v)).join("; ")) }; };
    const erkl = (q) => (q.name ? q.name + ": " : "") + "zwischen zwei Zahlen liegen " + Math.round(q.t.b / q.t.s) + " Schritte zu je " + (q.t.u === "ml" ? q.t.s + " ml" : de(q.t.f(q.t.s)) + (q.t.u === "cl" ? " cl" : " l")) + ", der Stand ist " + (q.t.u === "ml" ? "" : de(q.t.f(q.v)) + (q.t.u === "cl" ? " cl" : " l") + " = ") + q.v + " ml";
    const falsch = (q, d) => { const n = Math.round(q.v / q.t.s), b = Math.round(q.t.b / q.t.s), r = n % b; return Math.floor(n / b) * q.t.b + r * d; }, ab = (md) => parseInt(md, 10);
    if (level === 1) {
      const t = G.pick(T), v = lesen(t), q = { t, v };
      if (!v) return null;
      return nachweis(num("relevant", "The picture shows a measuring jug with water. The scale is in millilitres.\n\n**How much water is in the jug?**", v, [falsch(q, 10), falsch(q, t.s === 50 ? 100 : 50), v + t.s, v - t.s], ml, t.s, "**Erst den kleinen Schritt bestimmen:** " + erkl(q).replace("zwischen", "Zwischen") + ". Also **" + v + " ml**.", G, bild([q])), () => { let x = 0, k = 0; while (x < v && k < 99) { x += t.b / Math.round(t.b / t.s); k++; } return x; }, ml);
    }
    if (level === 2) {
      const [t1, t2] = G.pickN(T, 2), v1 = lesen(t1), v2 = lesen(t2);
      if (!v1 || !v2 || t1.s === t2.s || v1 === v2) return null;
      const L = [{ t: t1, v: v1, name: "A" }, { t: t2, v: v2, name: "B" }], plus = G.chance(0.5), v = plus ? v1 + v2 : Math.abs(v1 - v2), more = v1 > v2 ? "A" : "B", hoch = v1 / t1.m > v2 / t2.m ? "A" : "B";
      if (v < 20) return null;
      return nachweis(num("relevant", "The picture shows two measuring jugs with water.\n\n**" + (plus ? "How much water is in both jugs together?" : "How much more water is in jug " + more + " than in jug " + (more === "A" ? "B" : "A") + "?") + "**", v, [plus ? falsch(L[0], t2.s) + v2 : Math.abs(falsch(L[0], t2.s) - v2), plus ? v1 + falsch(L[1], t1.s) : Math.abs(v1 - falsch(L[1], t1.s)), plus ? falsch(L[0], 10) + falsch(L[1], 10) : v + 100, v + 20, v - 20, v + 50], ml, 10,
        "**Jeder Krug hat seine eigene Einteilung.** " + L.map(erkl).join("; ") + ". " + (plus ? v1 + " + " + v2 : Math.max(v1, v2) + " − " + Math.min(v1, v2)) + " = **" + v + " ml**." + (hoch !== more && !plus ? " Das Wasser steht in " + hoch + " zwar höher, das sagt aber nichts über die Menge." : ""), G, bild(L)), () => { const read = (q) => { let x = 0; while (x + 1e-9 < q.v) x += q.t.s; return x; }; return plus ? read(L[0]) + read(L[1]) : Math.max(read(L[0]), read(L[1])) - Math.min(read(L[0]), read(L[1])); }, ml);
    }
    if (level === 3) {
      if (G.chance(0.45)) {
        // a ruler whose beginning is broken off
        const a = G.int(2, 5), from = a * 10 + G.pick([2, 3, 4, 6, 7, 8]), L = G.int(22, 68), n = G.int(4, 12), to = from + L, first = a * 10 - 6, last = first + 100, k = 2.9, X = (m) => 6 + (m - first) * k, v = n * L, thing = G.pick(["key", "battery", "paper clip", "nail", "screw", "piece of chalk"]);
        if (to > last - 5 || L % 10 === 0 || v % 10 === 0) return null;
        let s = path([[X(first), 40], [X(first) + 4, 52], [X(first) - 2, 63], [X(first) + 3, 76], [X(last), 76], [X(last), 40], [X(first), 40]], "stroke:currentColor;stroke-width:1.4");
        for (let m = first + 2; m < last; m++) s += line(X(m), 40, X(m), m % 10 ? (m % 5 ? 46 : 50) : 54, 'stroke-width="' + (m % 10 ? 0.7 : 1.2) + '"') + (m % 10 ? "" : word(X(m), 67, m / 10, font(11)));
        s += rect(X(from), 16, L * k, 22, rand(VOLL, 1.3));
        const cm = (x) => x / 10 + " cm";
        return nachweis(num("relevant", "The beginning of this ruler is broken off. The coloured bar shows how long one " + thing + " is. The scale is in centimetres.\n\n**How long is a row of " + n + " of these " + (thing === "battery" ? "batteries" : thing === "piece of chalk" ? "pieces of chalk" : thing + "s") + ", laid end to end without gaps?**", v, [n * to, v + n * 10, v - n * 10, v + n, v - n], cm, 1, "**Die Länge ist eine Differenz:** von " + de(from / 10) + " cm bis " + de(to / 10) + " cm sind es " + de(L / 10) + " cm = " + L + " mm. Rechne in Millimetern: " + n + " × " + L + " = " + v + " mm = **" + de(v / 10) + " cm**.", G, { svg: svg(300, 80, s, 340, "Ruler in centimetres that begins after " + de(first / 10).replace(",", ".") + "; the bar goes from " + from / 10 + " to " + to / 10) }), () => { let x = 0; for (let i = 0; i < n; i++) for (let m = from; m < to; m++) x++; return x; }, cm);
      }
      const L = [G.pick(T), G.pick(U.filter((t) => t.u === "cl")), G.pick(U.filter((t) => t.u === "litres"))].map((t) => ({ t, v: lesen(t) }));
      if (L.some((q) => !q.v)) return null;
      const M = G.shuffle(L); M.forEach((q, i) => { q.name = "ABC"[i]; });
      const all_ = sum(M.map((q) => q.v)), g = G.pick([150, 200, 250]), v = Math.floor(all_ / g), rest = all_ % g;
      if (v < 4 || v > 14 || !rest) return null;
      return nachweis(num("relevant", "Three jugs contain juice. Each jug has its own scale. A litre is 1000 ml and a centilitre is 10 ml. The juice from all the jugs is poured into glasses. Each glass takes " + g + " ml.\n\n**How many glasses can be filled completely?**", v, [v + 1, v - 1, sum(M.map((q) => Math.floor(q.v / g))), Math.round((all_ - L[1].v + L[1].v / 10) / g), v + 2], String, 1, "**Lies jeden Krug mit seiner Einteilung und rechne sofort in Milliliter um.** " + M.map(erkl).join("; ") + ". Zusammen " + all_ + " ml. " + all_ + " : " + g + " = " + v + " Rest " + rest + ", also **" + v + "** volle Gläser.", G, bild(M)), () => { let left = sum(M.map((q) => q.v)), c = 0; while (left >= g) { left -= g; c++; } return c; });
    }
    if (level === 4) {
      // a dial for the kitchen: the bowl stands on it too
      const n1 = G.int(2, 4), n2 = n1 + G.int(2, 5), w1 = 50 * G.int(7, 25), w2 = w1 + 50 * G.int(3, 22), x = (w2 - w1) / (n2 - n1), b = w1 - n1 * x, max = 2000, ask = G.chance(0.5), what = G.pick([["orange", "oranges"], ["apple", "apples"], ["tennis ball", "tennis balls"], ["potato", "potatoes"]]);
      if (w2 > 1900 || (w1 % 100 === 0 && w2 % 100 === 0) || x % 5 || x < 60 || x > 280 || b < 80 || b === x) return null;
      const dial = (cx, v, cap_) => { let s = dot(cx, 66, 56, "fill:none;stroke:currentColor;stroke-width:1.6"); for (let t = 0; t < max; t += 50) { const g = (2 * Math.PI * t) / max, big = t % 200 === 0, mid = t % 100 === 0, r = big ? 46 : mid ? 49 : 51; s += line(cx + 56 * Math.sin(g), 66 - 56 * Math.cos(g), cx + r * Math.sin(g), 66 - r * Math.cos(g), 'stroke-width="' + (big ? 1.4 : 0.8) + '"') + (big ? word(cx + 38 * Math.sin(g), 66 - 38 * Math.cos(g) + 3.5, t ? t / 1000 : 0, font(9.5)) : ""); } const g = (2 * Math.PI * v) / max; return s + line(cx, 66, cx + 51 * Math.sin(g), 66 - 51 * Math.cos(g), 'stroke-width="1.8" style="stroke:var(--red)"') + dot(cx, 66, 3) + word(cx, 81, "kg", font(9.5)) + word(cx, 137, cap_, font(11, "middle", 600)); };
      const gr = (v) => v + " g", v = ask ? b : x;
      return nachweis(num("relevant", "The same bowl stands on the scales twice. First there are " + n1 + " " + what[1] + " in it, then " + n2 + ". All the " + what[1] + " have the same weight. The scale is in kilograms, with 0.05 kg from one mark to the next.\n\n**How heavy is " + (ask ? "the empty bowl" : "one " + what[0]) + "?**", v, ask ? [x, w1 - (n2 - n1) * x, w2 - w1, b + 25, b - 25, w1 - x] : [Math.round(w1 / n1 / 5) * 5, Math.round(w2 / n2 / 5) * 5, x + 25, x - 25, w2 - w1], gr, 25,
        "Links " + de(w1 / 1000) + " kg = " + w1 + " g, rechts " + de(w2 / 1000) + " kg = " + w2 + " g. **Die Schale ist beide Male dabei, also fällt sie im Unterschied weg:** " + w2 + " − " + w1 + " = " + (w2 - w1) + " g für " + (n2 - n1) + " Stück, eines wiegt " + x + " g." + (ask ? " Die Schale: " + w1 + " − " + n1 + " × " + x + " = **" + b + " g**." : " Die Antwort ist **" + x + " g**. Wer " + w1 + " durch " + n1 + " teilt, rechnet die Schale mit."), G, { svg: svg(290, 142, dial(68, w1, "bowl and " + n1) + dial(222, w2, "bowl and " + n2), 340, "Two dials up to 2 kg: with " + n1 + " it shows " + w1 / 1000 + " kg, with " + n2 + " it shows " + w2 / 1000 + " kg") }),
        () => { const h = []; for (let p = 1; p < 600; p++) for (let q = 1; q < 1500; q++) if (q + n1 * p === w1 && q + n2 * p === w2) h.push(ask ? q : p); return h.length === 1 ? h[0] : null; }, gr);
    }
    // two scales on one thermometer: the rule has to be read off from two places where the marks meet
    const s0 = 5 * G.int(1, 8), per = G.pick([15, 25, 30, 35, 20]), lo = -10 * G.int(0, 2), hi = lo + 60, F = (c) => s0 + (c * per) / 10, H = 196, Y = (c) => 188 - ((c - lo) * 170) / 60, name = G.pick(["Vela", "Norda", "Pola", "Tarn"]);
    let s = rect(66, 6, 18, H - 8, "fill:none;stroke:currentColor;stroke-width:1.5;rx:9") + (() => { const top = Y(lo + G.int(14, 46)); return rect(71, top, 8, H - 6 - top, "fill:color-mix(in srgb, var(--red) 55%, var(--card-solid));rx:4"); })();
    for (let c = lo; c <= hi; c += 2) s += line(c % 10 ? 58 : 52, Y(c), 66, Y(c), 'stroke-width="' + (c % 10 ? 0.8 : 1.4) + '"') + (c % 10 ? "" : word(48, Y(c) + 4, minus(c), font(11, "end")));
    const st = per > 20 ? 10 : 5, big = per > 20 ? 50 : 20;
    for (let f = Math.ceil(F(lo) / st) * st; f <= F(hi) + 1e-9; f += st) { const y = Y(((f - s0) * 10) / per), b = f % big === 0; s += line(84, y, b ? 98 : 92, y, 'stroke-width="' + (b ? 1.4 : 0.8) + '"') + (b ? word(102, y + 4, minus(f), font(11, "start")) : ""); }
    s += word(48, H + 14, "°C", font(12, "end", 700)) + word(94, H + 14, "°" + name[0], font(12, "start", 700));
    // places where a numbered mark on the left meets a mark on the right
    const meet = []; for (let c = lo; c <= hi; c += 10) if (F(c) % st === 0) meet.push(c);
    if (meet.length < 2 || !meet.some((c) => F(c) % big === 0)) return null;
    const pic = { svg: svg(150, H + 20, s, 190, "Thermometer with degrees Celsius on the left from " + lo + " to " + hi + " and degrees " + name + " on the right; " + meet.map((c) => minus(c) + " °C is " + minus(F(c)) + " °" + name[0]).join(", ")) }, a = meet[0], b = meet[1], pre = "This thermometer has two scales: degrees Celsius (°C) on the left and degrees " + name + " (°" + name[0] + ") on the right. Both scales have even steps.\n\n";
    const regel = "Suche zwei Stellen, an denen die Striche genau gegenüberliegen: " + minus(a) + " °C ist " + minus(F(a)) + " °" + name[0] + ", " + minus(b) + " °C ist " + minus(F(b)) + " °" + name[0] + ". **" + (b - a) + " °C mehr sind also " + (F(b) - F(a)) + " °" + name[0] + " mehr**, und 0 °C entspricht " + s0 + " °" + name[0] + ". ";
    if (G.chance(0.5)) {
      const c = 10 * G.int(hi / 10 + 2, 15), v = F(c), f = (x) => x + " °" + name[0];
      return nachweis(num("relevant", pre + "**What is " + c + " °C on the " + name + " scale?**", v, [(c * per) / 10, c + s0, v + per, v - s0 * 2, v - per, v + 10], f, st, regel + c + " °C sind " + s0 + " + " + c / 10 + " × " + per + " = **" + v + " °" + name[0] + "**. Der Anfangswert " + s0 + " gehört nur einmal dazu.", G, pic), () => { let x = F(a), t = a; while (t < c) { t += 1; x += (F(b) - F(a)) / (b - a); } return Math.round(x * 1000) / 1000; }, f);
    }
    const e = (-10 * s0) / (per - 10), f = (x) => minus(x) + " °C";
    if (e !== Math.round(e) || e > lo - 2 || e < -60) return null;
    return nachweis(num("relevant", pre + "**At what temperature do both scales show the same number?**", e, [-s0, -e, e - 10, e + 10, e - 5, e + 5, -s0 / 2], f, 5, regel + "Bei 0 °C ist die rechte Zahl um " + s0 + " größer. Je 10 °C nach unten sinkt sie um " + per + ", die linke nur um 10, der Vorsprung schrumpft also um " + (per - 10) + ". " + s0 + " : " + (per - 10) + " = " + de(Math.round((s0 / (per - 10)) * 100) / 100) + " Schritte zu 10 °C, das ergibt **" + minus(e) + " °C**. Probe: " + s0 + " − " + de(-e / 10) + " × " + per + " = " + minus(F(e)) + ".", G, Object.assign({ range: { min: -90, max: 60 } }, pic)), () => { for (let t = -100; t < 100; t++) if (Math.abs(s0 + (t * per) / 10 - t) < 1e-9) return t; return null; }, f);
  }

  // ================================================================ rota
  /** plan[person][day] is "", "E" (early) or "L" (late). */
  function dienstbild(names, plan, letters) {
    const c = 34, h = 24, l = 58, t = 20; let s = "";
    WEEK.forEach((w, d) => { s += word(l + (d + 0.5) * c, 13, w.slice(0, 3), font(11, "middle", 600)); });
    names.forEach((n, i) => { s += word(l - 6, t + i * h + 16.5, n, font(12, "end", 600)); plan[i].forEach((v, d) => { s += rect(l + d * c, t + i * h, c, h, rand(v === "" ? "fill:none" : ton(letters && v === "E" ? 3 : 1, 50), 0.8)) + (letters && v ? word(l + (d + 0.5) * c, t + i * h + 16.5, v, font(12.5, "middle", 700)) : ""); }); });
    return svg(l + 7 * c + 2, t + names.length * h + 3, s, 340, "Rota: " + names.map((n, i) => n + " " + (WEEK.map((w, d) => (plan[i][d] ? w.slice(0, 3) + (letters ? " " + plan[i][d] : "") : "")).filter(Boolean).join(", ") || "free")).join("; "));
  }
  /** Who can step in, who can swap: a rota with rules, checked for every candidate. */
  function dienstplan(level, G) {
    const n = level === 1 ? 5 : 6, who = G.pickN(PEOPLE, n), N = who.map((p) => p[0]), days = [0, 1, 2, 3, 4, 5, 6], plan = N.map(() => days.map(() => ""));
    for (const d of days) {
      const top = level === 5, may = (i) => !top || !((d === 6 && plan[i][5]) || (d > 3 && [1, 2, 3, 4].every((k) => plan[i][d - k]))), few = () => (top ? (d > 4 ? 1 : 2) : G.int(1, 2));
      const o = G.shuffle(N.map((_, i) => i)).filter(may), e = o.filter((i) => !d || plan[i][d - 1] !== "L").slice(0, few()); e.forEach((i) => { plan[i][d] = "E"; });
      o.filter((i) => !e.includes(i)).slice(0, few()).forEach((i) => { plan[i][d] = "L"; });
    }
    const rest = (r) => r.every((v, d) => !(d && v === "E" && r[d - 1] === "L")), cnt = (r) => r.filter(Boolean).length, mit = (r, d, v) => r.map((x, i) => (i === d ? v : x)), art = (v) => (v === "E" ? "early" : "late"), artDe = (v) => (v === "E" ? "Frühdienst" : "Spätdienst");
    const pic = { svg: dienstbild(N, plan, level > 1) }, R1 = "Nobody may have an early shift on the day after a late shift.";
    if (level === 1) {
      const [a, b] = G.pickN(days, 2).sort((x, y) => x - y), ok = N.filter((_, i) => !plan[i][a] && !plan[i][b]);
      if (ok.length !== 1) return null;
      return nureine(inOrder("relevant", "The plan shows on which days five people work in a bakery. Coloured means work, empty means free.\n\n**Who is free on " + WEEK[a] + " and also on " + WEEK[b] + "?**", N, ok[0], "Prüfe **nur die beiden Spalten** " + WOCHE[a] + " und " + WOCHE[b] + ". Am " + WOCHE[a] + " sind " + list(N.filter((_, i) => !plan[i][a]), "und") + " frei, am " + WOCHE[b] + " " + list(N.filter((_, i) => !plan[i][b]), "und") + ". In beiden Listen steht nur **" + ok[0] + "**.", pic), (md) => plan[N.indexOf(md)].filter((v, d) => (d === a || d === b) && v).length === 0);
    }
    const key = "The plan shows the shifts in a small hospital ward: E is an early shift, L is a late shift, an empty square is a free day. Nobody has two shifts on one day. ", x = G.int(0, n - 1), works = days.filter((d) => plan[x][d]), d = G.pick(works.length ? works : [0]), v = plan[x][d], others = N.map((_, i) => i).filter((i) => i !== x), she = who[x][1], her = who[x][2];
    if (!v) return null;
    if (level < 4) {
      const max = level === 3 ? G.int(3, 4) : 7, frei = (i) => !plan[i][d], ruhe = (i) => rest(mit(plan[i], d, v)), voll = (i) => cnt(plan[i]) >= max, ok = others.filter((i) => frei(i) && ruhe(i) && !voll(i));
      if (plan.some((r) => cnt(r) > max) || ok.length !== 1 || !others.some((i) => frei(i) && !ruhe(i) && !voll(i)) || (level === 3 && !others.some((i) => frei(i) && ruhe(i) && voll(i)))) return null;
      const why = (i) => N[i] + (!frei(i) ? " arbeitet an dem Tag schon" : !ruhe(i) ? (v === "E" ? " hat am Tag davor Spätdienst" : " hat am nächsten Tag Frühdienst") : voll(i) ? " hat schon " + max + " Dienste" : " passt");
      return nureine(inOrder("relevant", key + R1 + (level === 3 ? " Nobody may work on more than " + NUMW[max] + " days in this week." : "") + "\n\n" + N[x] + " is ill on " + WEEK[d] + ". Somebody else has to take over " + her + " " + art(v) + " shift.\n\n**Who can do it?**", others.map((i) => N[i]), N[ok[0]],
        "**Prüfe die Regeln nacheinander und streiche:** " + others.map(why).join("; ") + ". Die Antwort ist **" + N[ok[0]] + "**. Bei der Ruheregel zählt der " + (v === "E" ? "Tag davor" : "Tag danach") + ", weil es um einen " + artDe(v) + " geht.", pic),
        (md) => { const i = N.indexOf(md), r = plan[i].slice(); if (r[d]) return false; r[d] = v; return !/LE/.test(r.map((q) => q || ".").join("")) && r.filter(Boolean).length <= max; });
    }
    /** x gives day d to i and gets day e from i; the names of the rules that this breaks. */
    const tausch = (a, i, p, q) => { const f = []; if (plan[i][p] || plan[a][q]) f.push("one"); const ra = mit(mit(plan[a], p, ""), q, plan[i][q]), ri = mit(mit(plan[i], q, ""), p, plan[a][p]); if (!rest(ra) || !rest(ri)) f.push("rest"); const row = (r) => { let m = 0, c = 0; r.forEach((z) => { c = z ? c + 1 : 0; m = Math.max(m, c); }); return m; }; if (row(ra) > 4 || row(ri) > 4) f.push("row"); if ((ra[5] && ra[6]) || (ri[5] && ri[6])) f.push("end"); return f; };
    if (level === 4) {
      const back = (i) => days.filter((e) => e !== d && plan[i][e] && !tausch(x, i, d, e).some((f) => f === "one" || f === "rest")), ok = others.filter((i) => back(i).length), cover = others.filter((i) => !plan[i][d] && days.some((e) => e !== d && plan[i][e] && rest(mit(mit(plan[i], e, ""), d, v))));
      if (ok.length !== 1 || cover.length < 3) return null;
      const s = ok[0], e = back(s)[0];
      return nureine(inOrder("relevant", key + R1 + "\n\n" + N[x] + " would like to be free on " + WEEK[d] + ". " + cap(she) + " wants to swap: Somebody takes over " + her + " " + art(v) + " shift, and " + she + " takes over one shift of this person on another day of the same week. Nothing else in the plan changes.\n\n**With whom can " + she + " swap?**", others.map((i) => N[i]), N[s],
        "Ein Tausch muss **auf beiden Seiten** passen. Am " + WOCHE[d] + " frei sind nur " + list(others.filter((i) => !plan[i][d]).map((i) => N[i]), "und") + ". Suche bei ihnen einen Dienst an einem Tag, an dem " + N[x] + " frei hat (" + list(days.filter((q) => !plan[x][q]).map((q) => WOCHE[q]), "und") + "), und prüfe bei beiden die Ruheregel. Es geht nur mit **" + N[s] + "**: " + N[x] + " übernimmt dafür den " + artDe(plan[s][e]) + " am " + WOCHE[e] + ".", pic),
        (md) => { const i = N.indexOf(md); return days.some((q) => { if (q === d || !plan[i][q] || plan[i][d] || plan[x][q]) return false; const A = plan[x].slice(), B = plan[i].slice(); A[q] = B[q]; B[q] = ""; B[d] = A[d]; A[d] = ""; return ![A, B].some((r) => /LE/.test(r.map((k) => k || ".").join(""))); }); });
    }
    if (plan.some((r) => (r[5] && r[6]) || /[EL]{5}/.test(r.map((k) => k || ".").join("")))) return null;
    const every = []; for (let a = 0; a < n; a++) for (let i = 0; i < n; i++) if (a !== i) for (const p of days) for (const q of days) if (p < q && plan[a][p] && plan[i][q]) every.push({ a, i, p, q, f: tausch(a, i, p, q) });
    const good = every.filter((t) => !t.f.length), one = (f) => every.filter((t) => t.f.length === 1 && t.f[0] === f), say = (t) => N[t.a] + "'s " + WEEK[t.p] + " for " + N[t.i] + "'s " + WEEK[t.q], bads = ["rest", "row", "end", "one"].map(one);
    if (!good.length || bads.slice(0, 3).some((b) => !b.length)) return null;
    const g = G.pick(good), w = bads.slice(0, 3).map((b) => G.pick(b)).concat(G.pick(bads[0].concat(bads[1], bads[2]))), REG = { rest: "Frühdienst nach Spätdienst", row: "mehr als vier Tage hintereinander", end: "beide Wochenendtage", one: "zwei Dienste an einem Tag" };
    const wem = (t) => { const A = mit(mit(plan[t.a], t.p, ""), t.q, plan[t.i][t.q]), B = mit(mit(plan[t.i], t.q, ""), t.p, plan[t.a][t.p]), bad = (r) => (t.f[0] === "rest" ? !rest(r) : t.f[0] === "end" ? r[5] && r[6] : /[EL]{5}/.test(r.map((k) => k || ".").join(""))); return list([bad(A) ? N[t.a] : null, bad(B) ? N[t.i] : null].filter(Boolean), "und"); };
    const sagDe = (t) => N[t.a] + " " + WOCHE[t.p] + " gegen " + N[t.i] + " " + WOCHE[t.q];
    return nureine(pickOne("relevant", key + "Three rules:\n\n1. " + R1 + "\n2. Nobody may work on more than four days in a row.\n3. Nobody may work on Saturday and on Sunday.\n\nTwo people want to swap two shifts.\n\n**Which swap is allowed?**", say(g), w.map((t) => ({ md: say(t), why: "Verstoß bei " + wem(t) + ": " + REG[t.f[0]] + "." })),
      "Trage jeden Tausch ein und prüfe **bei beiden Personen alle drei Regeln**. " + w.map((t) => sagDe(t) + ": Verstoß bei " + wem(t) + ", " + REG[t.f[0]]).join("; ") + ". Nur der Tausch **" + sagDe(g) + "** verletzt keine Regel.", pic),
      (md) => { const m = md.match(/^(.+)'s (\w+) for (.+)'s (\w+)$/), a = N.indexOf(m[1]), i = N.indexOf(m[3]), p = WEEK.indexOf(m[2]), q = WEEK.indexOf(m[4]), A = plan[a].slice(), B = plan[i].slice(); if (A[q] || B[p]) return false; A[q] = B[q]; B[p] = A[p]; A[p] = ""; B[q] = ""; return [A, B].every((r) => { const t = r.map((k) => k || ".").join(""); return !/LE/.test(t) && !/[EL]{5}/.test(t) && !(r[5] && r[6]); }); });
  }

  // ================================================================ fuel gauge
  /** Half a dial from E (empty) to F (full) with marks at every eighth. */
  function anzeige8(cx, cy, r, k, name) {
    const P = (q, t) => { const g = Math.PI * (1 - t / 8); return [cx + q * Math.cos(g), cy - q * Math.sin(g)]; }; let s = path(Array.from({ length: 33 }, (_, i) => P(r, i / 4)), "stroke:currentColor;stroke-width:1.6");
    for (let i = 0; i <= 8; i++) { const a = P(r, i), b = P(r - (i % 4 ? 6 : 11), i); s += line(a[0], a[1], b[0], b[1], 'stroke-width="' + (i % 4 ? 1.1 : 2) + '"'); }
    const z = P(r - 3, k); return s + word(cx - r - 1, cy + 14, "E", font(12, "middle", 700)) + word(cx + r + 1, cy + 14, "F", font(12, "middle", 700)) + word(cx, cy - r - 4, "½", font(11)) + line(cx, cy, z[0], z[1], 'stroke-width="2.4" style="stroke:var(--red)" stroke-linecap="round"') + dot(cx, cy, 4) + (name ? name.map((t, i) => word(cx, cy + 29 + 14 * i, t, font(11, "middle", i ? 400 : 600))).join("") : "");
  }
  const tanks = (l) => { const n = l.length, W = n === 1 ? 160 : 300, cw = W / n, r = n === 1 ? 56 : n === 2 ? 50 : 38, H = r + 32 + (l[0].name ? 14 * Math.max(...l.map((q) => q.name.length)) + 4 : 0); return { svg: svg(W, H, l.map((q, i) => anzeige8(cw * (i + 0.5), r + 15, r, q.k, q.name)).join(""), n === 1 ? 180 : 340, l.map((q) => "Fuel gauge" + (q.name ? " " + q.name.join(" ") : "") + ": the needle is at " + q.k + " of 8 marks between empty and full").join("; ")) }; };
  const achtel = (k) => (k === 8 ? "voll" : k % 4 === 0 ? k / 4 + "/2" : k % 2 === 0 ? k / 2 + "/4" : k + "/8"), L = (v) => v + (v === 1 ? " litre" : " litres");
  /** A fuel gauge read at several moments: litres, range, size of the tank, two kinds of road. */
  function tankanzeige(level, G) {
    const T = 8 * G.int(4, 11), e = T / 8, car = G.pick(["car", "van", "motorboat", "minibus", "camper van"]), km = (v) => v + " km";
    if (level === 1) {
      const k = G.pick([1, 2, 3, 5, 6, 7]), fill = G.chance(0.5), v = (fill ? 8 - k : k) * e;
      return nachweis(num("procedures", "The tank of a " + car + " holds " + T + " litres. The picture shows the fuel gauge: E is empty, F is full.\n\n**How many litres " + (fill ? "are needed to fill the tank" : "are in the tank") + "?**", v, [T - v, v + e, v - e, 10 * k], L, Math.max(1, e / 2), "Zwischen E und F liegen **acht gleiche Schritte** zu je " + T + " : 8 = " + e + " Litern. Der Zeiger steht auf " + achtel(k) + ". " + (fill ? "Bis F fehlen " + (8 - k) + " Schritte: " + (8 - k) : k) + " × " + e + " = **" + v + " Liter**.", G, tanks([{ k }])), () => { let n = 0; for (let i = fill ? k : 0; i < (fill ? 8 : k); i++) n += T / 8; return n; }, L);
    }
    if (level === 2) {
      const a = G.int(4, 8), b = G.int(1, a - 2), D = 10 * G.int(8, 45), v = (a - b) * e;
      return nachweis(num("procedures", "The tank of a " + car + " holds " + T + " litres. The pictures show the fuel gauge before and after a trip of " + D + " km.\n\n**How many litres were used on this trip?**", v, [b * e, v + e, v - e, a * e, 10 * (a - b)], L, Math.max(1, e / 2), "**Zähle die Schritte zwischen den beiden Zeigern:** von " + achtel(a) + " bis " + achtel(b) + " sind es " + (a - b) + " Achtel. Ein Achtel sind " + T + " : 8 = " + e + " Liter, also " + (a - b) + " × " + e + " = **" + v + " Liter**. Die " + D + " km werden nicht gebraucht.", G, tanks([{ k: a, name: ["before"] }, { k: b, name: ["after"] }])), () => { let n = 0; for (let x = a * e; x > b * e; x--) n++; return n; }, L);
    }
    if (level === 3) {
      const a = G.int(4, 8), u = G.int(2, 5), b = a - u, per = 10 * G.int(4, 11), D = u * per, v = b * per;
      if (b < 1 || b === u || D < 100) return null;
      return nachweis(num("procedures", "The pictures show the fuel gauge of a " + car + " before and after a trip of " + D + " km. The tank holds " + T + " litres. The " + car + " always needs the same amount of fuel for each kilometre.\n\n**How much further can it go before the tank is empty?**", v, [D, a * per, v + per, v - per, 8 * per - D], km, 10, "**Rechne in Achteln, nicht in Litern.** Verbraucht wurden " + u + " Achtel für " + D + " km, das sind " + per + " km je Achtel. Es sind noch " + b + " Achtel da: " + b + " × " + per + " = **" + v + " km**. Die " + T + " Liter sind belanglos.", G, tanks([{ k: a, name: ["before"] }, { k: b, name: ["after " + D + " km"] }])), () => { let t = b / 8, x = 0; const use = (a - b) / 8 / D; while (t > 1e-9) { t -= use; x++; } return x; }, km);
    }
    if (level === 4) {
      const a = G.int(1, 4), b = G.int(a + 2, 8), c = G.int(1, b - 2), F = (b - a) * e, used = (b - c) * e, D = 50 * G.int(4, 14), v = (used * 100) / D, f = (x) => x + " litres";
      if (v !== Math.round(v) || v < 4 || v > 16 || b - a === b - c) return null;
      return nachweis(num("procedures", "The first picture shows the fuel gauge of a " + car + " at the petrol station. Then " + F + " litres are filled in (second picture). The third picture shows the gauge after a trip of " + D + " km.\n\n**How many litres does the " + car + " need for 100 km?**", v, [(F * 100) / D, (c * e * 100) / D, v + 1, v - 1, v + 2, (b * e * 100) / D], f, 1, "Die Größe des Tanks steht nicht da, **sie steckt im Tanken:** " + F + " Liter heben den Zeiger um " + (b - a) + " Achtel, ein Achtel sind also " + e + " Liter. Auf der Fahrt sinkt er um " + (b - c) + " Achtel = " + used + " Liter. " + used + " Liter für " + D + " km, das sind **" + v + " Liter** auf 100 km.", G, tanks([{ k: a, name: ["1", "before"] }, { k: b, name: ["2", "+ " + F + " litres"] }, { k: c, name: ["3", "after " + D + " km"] }])), () => { for (let size = 1; size < 200; size++) if (Math.abs((size * (b - a)) / 8 - F) < 1e-9) return Math.round((((size * (b - c)) / 8) * 1e4) / D) / 100; return null; }, f);
    }
    const ct = G.int(7, 14), cm = G.int(4, 9), k0 = G.pick([8, 8, 7]), legs = []; for (let x = 1; x < 5; x++) for (let y = 1; y < 6; y++) if ((x * ct + y * cm) % e === 0) legs.push([100 * x, 100 * y]);
    if (cm >= ct || legs.length < 2) return null;
    const [A, B] = G.pickN(legs, 2), ua = (A[0] * ct + A[1] * cm) / 100, ub = (B[0] * ct + B[1] * cm) / 100, a = ua / e, b = ub / e, rest = k0 - a - b, twn = G.chance(0.5), f = (x) => x + " litres", v = twn ? ct : cm;
    if (rest < 0 || a === b || A[0] * B[1] === A[1] * B[0]) return null;
    const p = A[0] / 100, q = A[1] / 100, r = B[0] / 100, s = B[1] / 100, more = q === s ? "Die Autobahnkilometer sind gleich, der Unterschied kommt also nur aus der Stadt. " : p === r ? "Die Stadtkilometer sind gleich, der Unterschied kommt also nur von der Autobahn. " : "**Vervielfache die Fahrten so, dass die Autobahnkilometer gleich werden,** dann bleibt nur die Stadt übrig: Fahrt 1 mal " + s + " und Fahrt 2 mal " + q + " unterscheiden sich um " + Math.abs(p * s - r * q) + " × 100 km Stadt und " + Math.abs(ua * s - ub * q) + " Liter. ";
    return nachweis(num("procedures", "The tank of a " + car.replace("motorboat", "car") + " holds " + T + " litres. It needs one fixed amount for 100 km in town and another one for 100 km on the motorway. The pictures show the fuel gauge at the start, after trip 1 and after trip 2. The tank was not filled in between.\n\n| | in town | motorway |\n|---|---|---|\n| Trip 1 | " + A[0] + " km | " + A[1] + " km |\n| Trip 2 | " + B[0] + " km | " + B[1] + " km |\n\n**How many litres does it need for 100 km " + (twn ? "in town" : "on the motorway") + "?**", v, [twn ? cm : ct, Math.round(ua / (p + q)), Math.round(ub / (r + s)), v + 1, v - 1, v + 2], f, 1,
      "Ein Achtel sind " + e + " Liter. Fahrt 1: " + a + " Achtel = " + ua + " Liter, Fahrt 2: " + b + " Achtel = " + ub + " Liter. In Hundertern: " + p + " Stadt + " + q + " Autobahn = " + ua + ", " + r + " Stadt + " + s + " Autobahn = " + ub + ". " + more + "Stadt: " + ct + " Liter, Autobahn: " + cm + " Liter. Die Antwort ist **" + v + " Liter**. Probe: " + p + " × " + ct + " + " + q + " × " + cm + " = " + ua + ".", G, tanks([{ k: k0, name: ["start"] }, { k: k0 - a, name: ["after trip 1"] }, { k: rest, name: ["after trip 2"] }])),
      () => { const h = []; for (let x = 1; x < 60; x++) for (let y = 1; y < 60; y++) if (p * x + q * y === ((k0 - (k0 - a)) * T) / 8 && r * x + s * y === ((k0 - a - rest) * T) / 8) h.push(twn ? x : y); return h.length === 1 ? h[0] : null; }, f);
  }

  // ================================================================ price board
  /** A board at the entrance of a car park: lines of [text, price]. */
  function tafel(rows, foot) {
    const h = 24, H = 38 + rows.length * h + (foot ? foot.length * 17 + 3 : 0); let s = rect(1, 1, 278, H - 2, "fill:color-mix(in srgb, var(--blue) 14%, var(--card-solid));stroke:var(--blue);stroke-width:2;rx:8") + rect(10, 8, 22, 22, "fill:var(--blue);rx:4") + '<text x="21" y="25" font-size="16" font-weight="700" text-anchor="middle" style="fill:#fff">P</text>' + word(40, 24, "Prices", font(14, "start", 700));
    rows.forEach((r, i) => { s += word(14, 51 + i * h, r[0], font(12.5, "start")) + word(266, 51 + i * h, r[1], font(13, "end", 700)) + line(12, 58 + i * h, 268, 58 + i * h, 'stroke-width="0.6" opacity="0.4"'); });
    (foot || []).forEach((t, i) => { s += word(14, 34 + rows.length * h + 13 + 17 * i, t, font(11.5, "start")); });
    return { svg: svg(280, H, s, 320, "Price board of a car park: " + rows.map((r) => r[0] + " " + r[1]).join("; ") + (foot ? "; " + foot.join(" ") : "")) };
  }
  /** Parking: steps of price, a cheap evening, the latest time to leave, the cheapest set of tickets. */
  function parkuhr(level, G) {
    const [who, she, her] = G.pick(PEOPLE);
    if (level === 1) {
      const step = G.pick([[30, 60, 120, 240, 600], [30, 60, 120, 180, 360], [60, 120, 180, 300, 600], [20, 60, 120, 240, 480]]), pr = [10 * G.int(6, 12)]; while (pr.length < 5) pr.push(pr[pr.length - 1] + 10 * G.int(6, 16));
      const i = G.int(1, 3), m = 5 * G.int(step[i - 1] / 5 + 1, step[i] / 5 - 1);
      return nachweis(inOrder("procedures", who + " parks " + her + " car for " + dur(m) + ".\n\n**How much does " + she + " have to pay?**", pr.map(money), money(pr[i]), "Suche die **erste Zeile, die lang genug ist**. " + durDe(m) + " sind mehr als " + durDe(step[i - 1]) + ", aber höchstens " + durDe(step[i]) + ". Der Preis ist **" + money(pr[i]) + "**; Zwischenwerte gibt es nicht.", tafel(step.map((s, k) => ["up to " + dur(s), money(pr[k])]))), () => { let best = null; for (let k = 4; k >= 0; k--) if (m <= step[k]) best = pr[k]; return best; }, money);
    }
    if (level === 2) {
      const a = 10 * G.int(43, 90), first = 10 * G.int(12, 28), more = 10 * G.int(5, 12), m = 60 + 5 * G.int(7, 40), b = a + m, n = Math.ceil((m - 60) / 30), v = first + n * more;
      if ((m - 60) % 30 === 0) return null;
      return nachweis(num("procedures", who + " drives into the car park at " + clock(a) + " and leaves at " + clock(b) + ".\n\n**How much does " + she + " have to pay?**", v, [v - more, first + 2 * n * more, first + Math.ceil(m / 30) * more, v + more, Math.ceil(m / 60) * first], money, 10, "Die Dauer ist " + durDe(m) + ". Die erste Stunde kostet " + money(first) + ", es bleiben " + durDe(m - 60) + ". **Jede angefangene halbe Stunde zählt ganz,** das sind " + n + ": " + money(first) + " + " + n + " × " + money(more) + " = **" + money(v) + "**.", G, tafel([["first hour", money(first)], ["then every 30 minutes", money(more)]], ["A period that has begun is charged in full."])), () => { let c = first; for (let t = a + 60; t < b; t += 30) c += more; return c; }, money);
    }
    const free = G.pick([0, 0, 15, 20]), hh = 10 * G.int(5, 12), eve = 10 * G.int(10, 30), six = 60 * G.pick([18, 18, 19, 20]), cost = (a, b) => { if (b - a <= free) return 0; let c = 0; for (let t = a; t < Math.min(b, six); t += 30) c += hh; return c + (b > six ? eve : 0); };
    const board = tafel([["every 30 minutes until " + clock(six), money(hh)], [clock(six) + " to 24:00, once", money(eve)]], ["A period that has begun is charged in full."].concat(free ? ["The first " + free + " minutes are free, but only for", "cars that leave within this time."] : []));
    if (level === 3) {
      const a = six - 5 * G.int(20, 50), b = six + 5 * G.int(5, 40), n = Math.ceil((six - a) / 30), v = n * hh + eve;
      if ((six - a) % 30 === 0) return null;
      return nachweis(num("procedures", who + " drives into the car park at " + clock(a) + " and leaves at " + clock(b) + ".\n\n**How much does " + she + " have to pay?**", v, [Math.ceil((b - a) / 30) * hh, v - hh, v - eve, v + hh, Math.ceil((six - a - free) / 30) * hh + eve, Math.ceil((b - a) / 30) * hh + eve], money, 10, "**Teile die Zeit bei " + clock(six) + ".** Bis dahin sind es " + durDe(six - a) + ", also " + n + " angefangene halbe Stunden: " + n + " × " + money(hh) + " = " + money(n * hh) + ". Der Abend kostet einmal " + money(eve) + ", egal wie lange. Zusammen **" + money(v) + "**." + (free ? " Die freien " + free + " Minuten gelten hier nicht." : ""), G, board), () => cost(a, b), money);
    }
    if (level === 4) {
      const a = six - 5 * G.int(26, 60), n = G.int(3, Math.ceil((six - a) / 30) - 1), v = a + 30 * n, have = n * hh + 10 * G.int(1, Math.floor((hh - 10) / 10));
      if (v >= six || cost(a, six) + eve <= have) return null;
      return nachweis(num("procedures", who + " drives into the car park at " + clock(a) + ". " + cap(she) + " has only " + money(have) + " with " + (she === "he" ? "him" : she === "she" ? "her" : "them") + ".\n\n**What is the latest time at which " + she + " can leave?**", v, [v + 30, v - 30, Math.floor(v / 30) * 30, v + (free || 15), Math.ceil(v / 30) * 30], clock, 10, "**Rechne rückwärts: Wie viele volle Abschnitte reichen?** " + money(have) + " : " + money(hh) + " ergibt " + n + " Abschnitte (" + money(n * hh) + "), der Rest " + money(have - n * hh) + " reicht nicht für einen weiteren. " + n + " × 30 Minuten = " + durDe(30 * n) + ". Gezählt wird **ab der Einfahrt**, nicht ab der vollen Stunde: " + clock(a) + " + " + durDe(30 * n) + " = **" + clock(v) + "**. Der Abendtarif hilft nicht, weil bis " + clock(six) + " schon mehr zu zahlen wäre.", G, Object.assign({ range: { min: a, max: 1439 } }, board)), () => { let last = null; for (let t = a + 1; t < 1440; t++) if (cost(a, t) <= have) last = t; return last; }, clock);
    }
    const tk = [[30, 10 * G.int(6, 9)], [60, 10 * G.int(11, 16)], [120, 10 * G.int(20, 29)], [300, 10 * G.int(44, 66)]], a = 5 * G.int(108, 144), need = six - a, b = six + 5 * G.int(6, 24), best = (m) => { const c = [0]; for (let t = 5; t <= m; t += 5) c.push(Math.min(...tk.map(([l, p]) => c[Math.max(0, (t - l) / 5)] + p))); return c[m / 5]; };
    const greedy = (m) => { let c = 0; for (const [l, p] of tk.slice().reverse()) while (m >= l) { m -= l; c += p; } return c + (m > 0 ? tk[0][1] : 0); }, v = best(need), combo = (() => { let r = null; for (let w = 0; w < 3; w++) for (let x = 0; x < 6; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) { const l = w * 300 + x * 120 + y * 60 + z * 30, c = w * tk[3][1] + x * tk[2][1] + y * tk[1][1] + z * tk[0][1]; if (l >= need && c === v && (!r || w + x + y + z < r.n)) r = { n: w + x + y + z, l, p: [w, x, y, z] }; } return r; })();
    if (six > 18 * 60 || need % 60 === 0 || greedy(need) <= v || !combo || combo.n < 2 || combo.n > 4 || 2 * tk[0][1] <= tk[1][1] || 2 * tk[1][1] <= tk[2][1] || best(need + 5 * Math.round((b - six) / 5)) === v) return null;
    const words = combo.p.map((n, i) => (n ? n + " × " + durDe(tk[3 - i][0]) : "")).filter(Boolean).join(" + ");
    return nachweis(num("procedures", who + " wants to park from " + clock(a) + " to " + clock(b) + ". The machine sells the four tickets on the board. It is allowed to buy several tickets, the same or different ones. Their times are added up.\n\n**What is the smallest amount that " + she + " has to pay?**", v, [greedy(need), best(Math.ceil((b - a) / 5) * 5), v - tk[0][1], greedy(need) + tk[0][1], v + 10, v - 10], money, 10,
      "Bezahlt werden muss nur bis " + clock(six) + ", das sind " + durDe(need) + ". **Es darf auch etwas Zeit übrig bleiben:** Ein größerer Schein kann billiger sein als viele genau passende. Am günstigsten ist " + words + " (reicht für " + durDe(combo.l) + ") zu **" + money(v) + "**. Wer immer den größten Schein nimmt, der noch hineinpasst, zahlt " + money(greedy(need)) + ".", G, tafel(tk.map(([l, p]) => ["Ticket for " + dur(l), money(p)]), ["Parking is free from " + clock(six) + " to 08:00."])),
      () => { let m = 1e9; const go = (left, c, i) => { if (left <= 0) { m = Math.min(m, c); return; } if (i > 3 || c >= m) return; go(left - tk[i][0], c + tk[i][1], i); go(left, c, i + 1); }; go(need, 0, 0); return m; }, money);
  }

  // ================================================================ a board with counters
  const BUCH = ["A", "B", "C", "D", "E"], SEITE = [[1, 0], [-1, 0], [0, 1], [0, -1]], ECKE = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  /** cells: number, letter, "o" (counter), "r" / "b" (red / blue counter), "" ; grey: squares that count twice. */
  function brett(cells, o) {
    const n = cells.length, u = o.u || 38, w = n * u + 4; let s = "";
    cells.forEach((row, y) => row.forEach((v, x) => {
      const X = 2 + x * u, Y = 2 + y * u, cx = X + u / 2, cy = Y + u / 2, grey = o.grey && o.grey.some((g) => g[0] === x && g[1] === y), let_ = BUCH.includes(v) || v === "?";
      s += rect(X, Y, u, u, rand(grey ? "fill:color-mix(in srgb, var(--orange) 40%, var(--card-solid))" : let_ && o.mark ? HELL : "fill:none"));
      if (v === "o") s += dot(cx, cy, u * 0.31, rand(ton(1, 55), 1.4)); else if (v === "r") s += dot(cx, cy, u * 0.31, rand(ton(0, 75), 1.4)); else if (v === "b") s += dot(cx, cy, u * 0.31, "fill:#fff;stroke:#555;stroke-width:1.6") + dot(cx, cy, u * 0.16, "fill:none;stroke:#555;stroke-width:1.2");
      else if (v !== "") s += word(cx, cy + 5.5, v, font(let_ ? 15 : 15, "middle", let_ ? 700 : 400));
    }));
    const nam = (v) => (v === "" ? "empty" : v === "o" ? "counter" : v === "r" ? "red" : v === "b" ? "white" : v);
    return { svg: svg(w, w, s, o.width || Math.min(230, w * 1.15), "Board. " + cells.map((r, i) => "Row " + (i + 1) + ": " + r.map(nam).join(", ")).join(". ") + (o.grey ? ". Orange squares: " + o.grey.map((g) => "row " + (g[1] + 1) + " column " + (g[0] + 1)).join(", ") : "")) };
  }
  /** A new counter scores by its neighbours or by the lines it completes; which square is best? */
  function zahlenfeld(level, G) {
    const n = level < 3 ? 4 : 5, all = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) all.push([x, y]);
    const B = all.reduce((b, [x, y]) => { (b[y] = b[y] || [])[x] = ""; return b; }, []), at = (x, y) => (B[y] && B[y][x] != null ? B[y][x] : null);
    if (level < 3) {
      const free = level === 1 ? [G.pick(all)] : G.pickN(all, 5); all.forEach(([x, y]) => { B[y][x] = G.int(1, 9); }); free.forEach(([x, y], i) => { B[y][x] = level === 1 ? "?" : BUCH[i]; });
      const nb = ([x, y]) => SEITE.map(([a, b]) => at(x + a, y + b)).filter((v) => typeof v === "number"), rnd = ([x, y]) => SEITE.concat(ECKE).map(([a, b]) => at(x + a, y + b)).filter((v) => typeof v === "number"), P = free.map((f) => sum(nb(f))), rule = "A counter scores the sum of all the numbers in the squares that touch its square along a side.";
      if (level === 1) {
        if (nb(free[0]).length < 3) return null;
        return nachweis(num("procedures", rule + " Squares that touch only at a corner do not count.\n\n**How many points does a counter score on the square with the question mark?**", P[0], [sum(rnd(free[0])), P[0] - nb(free[0])[0], P[0] + 1, P[0] - 1, P[0] + 2], String, 1, "Nur die Felder **oben, unten, links und rechts** zählen: " + nb(free[0]).join(" + ") + " = **" + P[0] + "**. Mit den Ecken wären es " + sum(rnd(free[0])) + ", das ist die Falle.", G, brett(B, { mark: true })), () => sum(all.filter(([x, y]) => Math.abs(x - free[0][0]) + Math.abs(y - free[0][1]) === 1).map(([x, y]) => B[y][x])));
      }
      const m = Math.max(...P), sorted = P.slice().sort((a, b) => b - a), byAll = free.map((f) => sum(rnd(f)));
      if (sorted[0] - sorted[1] < 1 || sorted[0] - sorted[1] > 4 || P.some((v, i) => !nb(free[i]).length) || (byAll.indexOf(Math.max(...byAll)) === P.indexOf(m) && G.chance(0.6))) return null;
      return nureine(inOrder("procedures", rule + " Squares that touch only at a corner do not count, and letters count nothing.\n\n**Which of the five squares gives the most points?**", BUCH, BUCH[P.indexOf(m)], "Rechne die fünf Felder aus, **nur Seiten, keine Ecken**: " + BUCH.map((b, i) => b + " = " + nb(free[i]).join(" + ") + " = " + P[i]).join("; ") + ". Am meisten bringt **" + BUCH[P.indexOf(m)] + "**.", brett(B, { mark: true })), (md) => { const v = (b) => { const f = free[BUCH.indexOf(b)]; return sum(all.filter(([x, y]) => Math.abs(x - f[0]) + Math.abs(y - f[1]) === 1).map(([x, y]) => (typeof B[y][x] === "number" ? B[y][x] : 0))); }; return BUCH.every((b) => b === md || v(b) < v(md)); });
    }
    if (level === 3) {
      const cells = G.shuffle(all), free = cells.slice(0, 5), r = G.int(6, 8), b = G.int(5, 7), w = [G.int(2, 4), 1, G.int(1, 2)]; free.forEach(([x, y], i) => { B[y][x] = BUCH[i]; }); cells.slice(5, 5 + r).forEach(([x, y]) => { B[y][x] = "r"; }); cells.slice(5 + r, 5 + r + b).forEach(([x, y]) => { B[y][x] = "b"; });
      const cnt = ([x, y]) => { const c = (l, k) => l.filter(([a, q]) => at(x + a, y + q) === k).length; return [c(SEITE, "r"), c(ECKE, "r"), c(SEITE, "b") + c(ECKE, "b")]; }, pt = (c) => c[0] * w[0] + c[1] * w[1] - c[2] * w[2], C = free.map(cnt), P = C.map(pt), m = Math.max(...P), best = P.indexOf(m), nur = C.map((c) => c[0] * w[0] + c[1] * w[1]);
      if (P.filter((v) => v === m).length > 1 || m < 3 || nur.indexOf(Math.max(...nur)) === best || C.filter((c) => c[0]).length < 3) return null;
      return nureine(inOrder("procedures", "Red puts one more red counter on the board. It scores " + w[0] + " points for each red counter that touches it along a side and " + w[1] + " point for each red counter that touches it only at a corner. It loses " + w[2] + (w[2] > 1 ? " points" : " point") + " for each white counter that touches it, along a side or at a corner.\n\n**On which square does Red score the most points?**", BUCH, BUCH[best], "Führe für jedes Feld **Plus und Minus getrennt**: " + BUCH.map((l, i) => l + " = " + C[i][0] + " × " + w[0] + " + " + C[i][1] + " × " + w[1] + " − " + C[i][2] + " × " + w[2] + " = " + minus(P[i])).join("; ") + ". Am besten ist **" + BUCH[best] + "**. Ohne die weißen Steine läge " + BUCH[nur.indexOf(Math.max(...nur))] + " vorn.", brett(B, { mark: true, u: 34 })),
        (md) => { const val = (i) => { let s = 0; all.forEach(([x, y]) => { const dx = Math.abs(x - free[i][0]), dy = Math.abs(y - free[i][1]); if (Math.max(dx, dy) !== 1) return; if (B[y][x] === "r") s += dx + dy === 1 ? w[0] : w[1]; if (B[y][x] === "b") s -= w[2]; }); return s; }, v = BUCH.map((_, i) => val(i)); return v.every((x, i) => i === BUCH.indexOf(md) || x < v[BUCH.indexOf(md)]); });
    }
    // lines: a new counter scores the length of the unbroken line across and of the one down
    const cells = G.shuffle(all), stones = cells.slice(0, level === 4 ? G.int(10, 13) : G.int(9, 12)), grey = level === 4 ? cells.slice(stones.length, stones.length + 2) : null, has = (x, y, more) => at(x, y) === "o" || (more || []).some((q) => q[0] === x && q[1] === y); stones.forEach(([x, y]) => { B[y][x] = "o"; });
    const arm = (x, y, a, b, more) => { let c = 0; while (has(x + a * (c + 1), y + b * (c + 1), more)) c++; return c; }, val = ([x, y], more) => { const h = 1 + arm(x, y, 1, 0, more) + arm(x, y, -1, 0, more), v = 1 + arm(x, y, 0, 1, more) + arm(x, y, 0, -1, more), s = (h > 1 ? h : 0) + (v > 1 ? v : 0); return { h, v, s: s * (grey && grey.some((g) => g[0] === x && g[1] === y) ? 2 : 1) }; };
    const zweit = (p, more) => { const line_ = (f) => { const s = all.filter(f).map(([x, y]) => (x === p[0] && y === p[1]) || has(x, y, more)); const k = all.filter(f).findIndex(([x, y]) => x === p[0] && y === p[1]); let a = k, b = k; while (a > 0 && s[a - 1]) a--; while (b < s.length - 1 && s[b + 1]) b++; return b - a + 1; }, h = line_(([, y]) => y === p[1]), v = line_(([x]) => x === p[0]); return ((h > 1 ? h : 0) + (v > 1 ? v : 0)) * (grey && grey.some((g) => g[0] === p[0] && g[1] === p[1]) ? 2 : 1); };
    const rule = "A new counter scores as many points as there are counters in the unbroken line across it, with the new one, and also as many as in the unbroken line down. A line of only one counter scores nothing.";
    if (level === 4) {
      const free = cells.slice(stones.length), V = free.map((f) => val(f)), m = Math.max(...V.map((v) => v.s)), hit = V.filter((v) => v.s === m), i = V.findIndex((v) => v.s === m), plain = Math.max(...V.map((v, k) => (grey.includes(free[k]) ? v.s / 2 : v.s)));
      if (hit.length > 1 || m < 8 || plain === m && G.chance(0.8)) return null;
      return nachweis(num("procedures", rule + " On an orange square all the points are doubled.\n\n**What is the greatest number of points that one more counter can score?**", m, [plain, Math.max(...V.map((v) => v.h, 0), ...V.map((v) => v.v)), m - 1, m + 1, m - 2, m + 2], String, 1, "Suche Lücken, die **in beiden Richtungen** Steine verbinden, und prüfe zuletzt die orangen Felder. Am meisten bringt das Feld in Reihe " + (free[i][1] + 1) + ", Spalte " + (free[i][0] + 1) + ": quer " + (V[i].h > 1 ? V[i].h : 0) + ", senkrecht " + (V[i].v > 1 ? V[i].v : 0) + (grey.includes(free[i]) ? ", zusammen " + m / 2 + ", verdoppelt **" + m + "**" : ", zusammen **" + m + "**") + "." + (plain !== m ? " Ohne die Verdopplung wäre bei " + plain + " Schluss." : ""), G, brett(B, { grey, u: 34 })), () => Math.max(...all.filter(([x, y]) => !has(x, y)).map((p) => zweit(p))));
    }
    const free = cells.slice(stones.length, stones.length + 5), [p1, p2] = G.pickN(PEOPLE, 2); free.forEach(([x, y], i) => { B[y][x] = BUCH[i]; });
    const T = free.map((f, i) => { const a = val(f).s, r = free.map((g, k) => (k === i ? -1 : val(g, [f]).s)), b = Math.max(...r); return { a, b, d: a - b, k: r.indexOf(b) }; }), m = Math.max(...T.map((t) => t.d)), best = T.findIndex((t) => t.d === m), ga = Math.max(...T.map((t) => t.a));
    if (T.filter((t) => t.d === m).length > 1 || T[best].a === ga || T.filter((t) => t.a === ga).length > 2 || T.some((t) => t.a < 2)) return null;
    return nureine(inOrder("procedures", rule + "\n\n" + p1[0] + " puts a counter on one of the squares A to E. Then " + p2[0] + " puts one on one of the other four and takes the square with the most points. " + p1[0] + " knows that and wants the best possible result for " + p1[2] + " own points minus " + p2[0] + "'s points.\n\n**On which square should " + p1[0] + " put the counter?**", BUCH, BUCH[best], "**Rechne einen Zug weiter:** eigene Punkte minus beste Antwort. " + BUCH.map((l, i) => l + ": " + T[i].a + " − " + T[i].b + " (Antwort " + BUCH[T[i].k] + ") = " + T[i].d).join("; ").replace(/= -/g, "= −") + ". Am besten ist **" + BUCH[best] + "**. Das Feld mit den meisten eigenen Punkten (" + BUCH.filter((_, i) => T[i].a === ga).join(", ") + ") öffnet dem Gegner zu viel.", brett(B, { mark: true, u: 34 })),
      (md) => { const d = free.map((f, i) => zweit(f) - Math.max(...free.filter((_, k) => k !== i).map((g) => zweit(g, [f])))), i = BUCH.indexOf(md); return d.every((x, k) => k === i || x < d[i]); });
  }

  // ================================================================ target
  const ziel = (v, darts, o) => { const R = 84, n = v.length, cx = 90, cy = 88; let s = ""; for (let i = 0; i < n; i++) s += dot(cx, cy, f1(R * (1 - i / n)), rand(i % 2 ? "fill:var(--card-solid)" : "fill:color-mix(in srgb, " + K.FARBE[i === n - 1 && n % 2 ? 0 : 1] + " 26%, var(--card-solid))", 1.2)); v.forEach((x, i) => { const r = i === n - 1 ? 0 : R * (1 - (i + 0.5) / n); s += word(cx, cy - r + 5, x, font(13, "middle", 700)); }); (darts || []).forEach(([i, g]) => { const mid = i === n - 1, r = mid ? R / n - (n > 4 ? 5.5 : 7) : R * (1 - (i + 0.5) / n); if (mid) g = 1.5 * Math.PI; const x = cx + r * Math.cos(g), y = cy - r * Math.sin(g); s += line(x - 4.5, y - 4.5, x + 4.5, y + 4.5, 'stroke-width="2.6" style="stroke:var(--red)"') + line(x - 4.5, y + 4.5, x + 4.5, y - 4.5, 'stroke-width="2.6" style="stroke:var(--red)"'); }); return { svg: svg(180, 176, s, 200, "Target with rings from outside to inside: " + v.join(", ") + (darts ? "; darts in " + darts.map((d) => v[d[0]]).join(", ") : "")) }; };
  const f1 = (x) => Math.round(x * 10) / 10;
  /** Rings with points: totals, totals that are impossible, ways to a total, the largest gap, the fewest darts. */
  function zielscheibe(level, G) {
    const who = G.pick(PEOPLE), name = who[0], she = who[1], ringe = (n, lo, hi) => { const a = [G.int(lo, lo + 3)]; while (a.length < n) a.push(a[a.length - 1] + G.int(2, hi)); return a; }, pfeile = (idx) => { const g = G.pickN([0.05, 2.95, 3.85, 4.75, 5.6], idx.length); return idx.map((q, i) => [q, g[i] + G.int(-2, 2) / 12]); };
    if (level === 1) {
      const v = ringe(4, 1, 5), d = [G.int(0, 3), G.int(0, 3), G.int(0, 3)], t = sum(d.map((i) => v[i]));
      if (new Set(d).size < 2 || d.filter((i) => i === 3).length > 1) return null;
      return nachweis(num("procedures", "The numbers show how many points each ring gives. The crosses show where " + name + "'s three darts are.\n\n**How many points does " + she + " have?**", t, [t - v[d[0]], t + v[1] - v[0], t + 1, t - 1, t + 2], String, 1, "Lies zu jedem Kreuz den Ring ab: " + d.map((i) => v[i]).join(" + ") + " = **" + t + "**.", G, ziel(v, pfeile(d))), () => { let s = 0; v.forEach((x, i) => { s += x * d.filter((q) => q === i).length; }); return s; });
    }
    if (level === 2) {
      const v = ringe(5, 1, 5), d = [0, 1, 2].map(() => G.int(0, 4)), z = G.int(0, 4), t = sum(d.map((i) => v[i])) + v[z];
      if (d.filter((i) => i === 4).length > 1) return null;
      return nachweis(inOrder("procedures", name + " throws four darts, and all of them hit the target. " + cap(she) + " scores " + t + " points altogether. Three darts are still there (crosses). The fourth has fallen out.\n\n**Which ring did the fourth dart hit?**", v.map((x) => "the ring with " + x), "the ring with " + v[z], "Die drei Pfeile bringen " + d.map((i) => v[i]).join(" + ") + " = " + (t - v[z]) + ". **Der Rest gehört dem vierten Pfeil:** " + t + " − " + (t - v[z]) + " = **" + v[z] + "**.", ziel(v, pfeile(d))), () => { const g = v.filter((x) => d.reduce((s, i) => s + v[i], x) === t); return g.length === 1 ? g[0] : null; }, (x) => "the ring with " + x);
    }
    const summen = (v, k) => { let s = new Set([0]); for (let i = 0; i < k; i++) { const q = new Set(); s.forEach((a) => v.forEach((b) => q.add(a + b))); s = q; } return s; }, wege = (v, k, t) => { const r = []; const go = (i, left, l) => { if (l.length === k) { if (!left) r.push(l); return; } for (let j = i; j >= 0; j--) if (v[j] <= left) go(j, left - v[j], l.concat(v[j])); }; go(v.length - 1, t, []); return r; };
    if (level === 3) {
      const v = ringe(4, 2, 5), S = summen(v, 3), lo = 3 * v[0], hi = 3 * v[3], no = [], yes = []; for (let t = lo + 1; t < hi; t++) (S.has(t) ? yes : no).push(t);
      if (no.length < 1 || yes.length < 5) return null;
      const x = G.pick(no), o = G.pickN(yes, 4).concat(x).sort((a, b) => a - b), even = v.every((q) => q % 2 === v[0] % 2);
      if (even) return null;
      return nureine(inOrder("procedures", name + " throws three darts. All three hit the target. Several darts can hit the same ring.\n\n**Which total is not possible?**", o.map(String), String(x), "**Suche zu jeder Zahl drei Ringe,** beginne mit dem größten: " + o.filter((t) => t !== x).map((t) => t + " = " + wege(v, 3, t)[0].join(" + ")).join("; ") + ". Für **" + x + "** gibt es keine Möglichkeit: " + v.slice().reverse().filter((q) => q < x).map((q) => "nach " + q + " bleiben " + (x - q)).join(", ") + ", und keiner dieser Reste ist mit zwei Pfeilen zu treffen.", ziel(v)), (md) => !v.some((a) => v.some((b) => v.some((c) => a + b + c === Number(md)))));
    }
    if (level === 4) {
      const v = ringe(5, 1, 4), k = G.pick([3, 4]), t = G.int(k * v[1], k * v[3]), W = wege(v, k, t), n = W.length;
      if (n < 3 || n > 7) return null;
      let ord = 0; const go = (i, left) => { if (i === k) { if (!left) ord++; return; } v.forEach((q) => { if (q <= left) go(i + 1, left - q); }); }; go(0, t);
      return nachweis(num("procedures", name + " throws " + NUMW[k] + " darts. All of them hit the target, and " + she + " scores exactly " + t + " points. Several darts can hit the same ring. The order does not matter.\n\n**How many different ways are there to score " + t + " points?**", n, [n - 1, n + 1, W.filter((w) => new Set(w).size === k).length, n + 2, n - 2, ord], String, 1, "**Ordne nach dem größten Ring,** dann geht nichts verloren und nichts zählt doppelt: " + W.map((w) => w.join(" + ")).join("; ") + ". Das sind **" + n + "** Möglichkeiten. Vergiss die Fälle nicht, in denen ein Ring mehrmals getroffen wird.", G, ziel(v)), () => { const s = new Set(), f = (l) => { if (l.length === k) { if (sum(l) === t) s.add(l.slice().sort().join()); return; } v.forEach((q) => f(l.concat(q))); }; f([]); return s.size; });
    }
    const v = ringe(3, 4, 6), dp = [0]; for (let t = 1; t < 400; t++) dp.push(Math.min(...v.map((q) => (t >= q ? dp[t - q] + 1 : 1e6))));
    if (v.reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }) > 1) return null;
    const bad = dp.map((x, t) => (x >= 1e6 ? t : -1)).filter((t) => t > 0), g = Math.max(...bad);
    if (G.chance(0.5)) {
      if (g < 9 || g > 60) return null;
      const run = v[0];
      return nachweis(num("procedures", "In this game you may throw as many darts as you like. Every dart hits the target. Some totals can never be reached, for example " + bad.filter((t) => t > 1 && t !== g && t < v[1]).slice(-1)[0] + ".\n\n**What is the greatest total that can never be reached?**", g, [bad[bad.length - 2], v[1] * v[0] - v[1] - v[0], sum(v) - 1, g + 1, g - 1, g + v[0]], String, 1, "**Hast du " + run + " mögliche Summen hintereinander, geht danach alles,** denn du kannst immer wieder " + run + " dazulegen. Unmöglich sind " + bad.join(", ") + ". Ab " + (g + 1) + " klappt es: " + Array.from({ length: Math.min(run, 5) }, (_, i) => g + 1 + i).map((t) => { const l = []; let r = t; while (r) { const q = v.slice().reverse().find((z) => r >= z && dp[r - z] === dp[r] - 1); l.push(q); r -= q; } return t + " = " + l.join(" + "); }).join("; ") + (run > 5 ? " und so weiter" : "") + ". Die größte unmögliche Summe ist **" + g + "**.", G, ziel(v)), () => { let last = null; for (let t = 1; t < 300; t++) { let ok = false; for (let a = 0; a * v[0] <= t && !ok; a++) for (let b = 0; a * v[0] + b * v[1] <= t && !ok; b++) ok = (t - a * v[0] - b * v[1]) % v[2] === 0; if (!ok) last = t; } return last; });
    }
    const t = G.int(3 * v[2] + 1, 9 * v[2]), m = dp[t], gr = Math.floor(t / v[2]), l = []; let r = t; while (r && m < 1e6) { const q = v.slice().reverse().find((z) => r >= z && dp[r - z] === dp[r] - 1); l.push(q); r -= q; }
    const maxUse = l.filter((q) => q === v[2]).length; let most = 0; for (let k = t; k > 0; k--) if (summen2(v, t, k)) { most = k; break; }
    if (m >= 1e6 || m < 4 || maxUse >= gr || most <= m) return null;
    return nachweis(num("procedures", name + " wants to score exactly " + t + " points. Every dart hits the target.\n\n**What is the smallest number of darts " + she + " needs?**", m, [Math.ceil(t / v[2]) === m ? m + 2 : Math.ceil(t / v[2]), most, m + 1, m - 1, m + 2], String, 1, "Mindestens " + Math.ceil(t / v[2]) + " Pfeile sind nötig, weil jeder höchstens " + v[2] + " bringt. " + gr + " × " + v[2] + " = " + gr * v[2] + " lässt " + (t - gr * v[2]) + " übrig, das geht nicht. **Nimm so viele Treffer in der Mitte zurück, bis der Rest passt:** " + l.join(" + ") + " = " + t + ". Das sind **" + m + "** Pfeile, und mit weniger geht es nicht.", G, ziel(v)), () => { let b = null; for (let a = 0; a * v[0] <= t; a++) for (let c = 0; a * v[0] + c * v[1] <= t; c++) { const z = (t - a * v[0] - c * v[1]) / v[2]; if (z === Math.round(z) && (b == null || a + c + z < b)) b = a + c + z; } return b; });
  }
  /** Can t be written with exactly k numbers out of v (three numbers)? */
  function summen2(v, t, k) { for (let a = 0; a <= k; a++) for (let b = 0; a + b <= k; b++) if (a * v[0] + b * v[1] + (k - a - b) * v[2] === t) return true; return false; }

  // ================================================================ growing figures
  const H3 = Math.sqrt(3) / 2;
  /** Every pattern draws figure n: matches as lines [x1, y1, x2, y2] or tiles as [x, y, dark?]; f(n) is the formula. */
  const FOLGE = {
    quadratreihe: { q: "matches", f: (n) => 3 * n + 1, a: 3, b: 1, de: "jedes weitere Quadrat braucht 3 Hölzer", z: (n) => { const l = [[0, 0, 0, 1]]; for (let i = 0; i < n; i++) l.push([i, 0, i + 1, 0], [i, 1, i + 1, 1], [i + 1, 0, i + 1, 1]); return l; } },
    dreieckreihe: { q: "matches", f: (n) => 2 * n + 1, a: 2, b: 1, de: "jedes weitere Dreieck braucht 2 Hölzer", z: (n) => { const p = (i) => [i / 2, i % 2 ? 0 : H3], l = [[...p(0), ...p(1)]]; for (let i = 0; i < n; i++) l.push([...p(i), ...p(i + 2)], [...p(i + 1), ...p(i + 2)]); return l; } },
    hausreihe: { q: "matches", f: (n) => 5 * n + 1, a: 5, b: 1, de: "jedes weitere Haus braucht 5 Hölzer", z: (n) => { const l = [[0, 0.8, 0, 1.8]]; for (let i = 0; i < n; i++) l.push([i, 0.8, i + 1, 0.8], [i, 1.8, i + 1, 1.8], [i + 1, 0.8, i + 1, 1.8], [i, 0.8, i + 0.5, 0], [i + 0.5, 0, i + 1, 0.8]); return l; } },
    leiter: { q: "matches", f: (n) => 5 * n + 2, a: 5, b: 2, de: "jede weitere Spalte braucht 5 Hölzer", z: (n) => { const l = [[0, 0, 0, 1], [0, 1, 0, 2]]; for (let i = 0; i < n; i++) l.push([i, 0, i + 1, 0], [i, 1, i + 1, 1], [i, 2, i + 1, 2], [i + 1, 0, i + 1, 1], [i + 1, 1, i + 1, 2]); return l; } },
    kreuz: { q: "tiles", f: (n) => 4 * n + 1, a: 4, b: 1, de: "jeder der vier Arme wächst um 1 Platte, zusammen 4", z: (n) => { const l = [[n, n]]; for (let i = 1; i <= n; i++) l.push([n + i, n], [n - i, n], [n, n + i], [n, n - i]); return l; } },
    winkel: { q: "tiles", f: (n) => 2 * n + 1, a: 2, b: 1, de: "beide Schenkel wachsen um 1 Platte, zusammen 2", z: (n) => { const l = [[0, n]]; for (let i = 1; i <= n; i++) l.push([i, n], [0, n - i]); return l; } },
    tor: { q: "tiles", f: (n) => 3 * n + 2, a: 3, b: 2, de: "beide Pfosten und der Balken wachsen um je 1 Platte, zusammen 3", z: (n) => { const l = []; for (let i = 0; i < n + 2; i++) l.push([i, 0]); for (let i = 1; i <= n; i++) l.push([0, i], [n + 1, i]); return l; } },
    treppe: { q: "tiles", quad: true, f: (n) => (n * (n + 1)) / 2, de: "Reihe für Reihe 1 + 2 + 3 + …, zwei solche Treppen ergeben ein Rechteck n × (n + 1)", z: (n) => { const l = []; for (let y = 0; y < n; y++) for (let x = 0; x <= y; x++) l.push([x, y]); return l; } },
    pyramide: { q: "tiles", quad: true, f: (n) => n * n, de: "die Reihen 1 + 3 + 5 + … lassen sich zu einem Quadrat n × n umlegen", z: (n) => { const l = []; for (let y = 0; y < n; y++) for (let x = n - 1 - y; x <= n - 1 + y; x++) l.push([x, y]); return l; } },
    rechteck: { q: "tiles", quad: true, f: (n) => n * (n + 1), de: "Figur n ist ein Rechteck mit n Reihen zu n + 1 Platten", z: (n) => { const l = []; for (let y = 0; y < n; y++) for (let x = 0; x <= n; x++) l.push([x, y]); return l; } },
    gitter: { q: "matches", quad: true, f: (n) => 2 * n * (n + 1), de: "waagerecht liegen n + 1 Reihen zu n Hölzern, senkrecht ebenso viele, zusammen 2 × n × (n + 1)", z: (n) => { const l = []; for (let i = 0; i <= n; i++) for (let k = 0; k < n; k++) l.push([k, i, k + 1, i], [i, k, i, k + 1]); return l; } },
    dreieckgitter: { q: "matches", quad: true, f: (n) => (3 * n * (n + 1)) / 2, de: "es stehen 1 + 2 + … + n kleine Dreiecke mit der Spitze nach oben da, jedes hat 3 eigene Hölzer", z: (n) => { const l = []; for (let y = 0; y < n; y++) for (let k = 0; k <= y; k++) { const x = (n - 1 - y) / 2 + k, a = [x + 0.5, y * H3], b = [x, (y + 1) * H3], c = [x + 1, (y + 1) * H3]; l.push([...a, ...b], [...a, ...c], [...b, ...c]); } return l; } },
    rahmen: { q: "tiles", rand: true, f: (n) => n * n, de: "innen liegen n × n blaue Platten, außen herum 4 × n + 4 im Rand", z: (n) => { const l = []; for (let y = 0; y < n + 2; y++) for (let x = 0; x < n + 2; x++) l.push([x, y, x > 0 && y > 0 && x <= n && y <= n]); return l; } },
  };
  /** The figures 1, 2, 3 (or more) in a row. */
  function reihenbild(p, upto) {
    const F = Array.from({ length: upto }, (_, i) => FOLGE[p].z(i + 1)), m = FOLGE[p].q === "matches", ext = F.map((l) => (m ? [Math.max(...l.flatMap((q) => [q[0], q[2]])), Math.max(...l.flatMap((q) => [q[1], q[3]]))] : [Math.max(...l.map((q) => q[0])) + 1, Math.max(...l.map((q) => q[1])) + 1])), gap = 18, u = Math.min(26, (292 - gap * (upto - 1)) / sum(ext.map((e) => Math.max(e[0], 1.6)))), H = Math.max(...ext.map((e) => e[1])) * u;
    let x = (300 - sum(ext.map((e) => Math.max(e[0], 1.6) * u)) - gap * (upto - 1)) / 2, s = "";
    F.forEach((l, i) => { const wide = Math.max(ext[i][0], 1.6) * u, X = x + (wide - ext[i][0] * u) / 2, Y = 5 + H - ext[i][1] * u;
      l.forEach((q) => { if (m) { const dx = q[2] - q[0], dy = q[3] - q[1], e = 0.09; s += line(X + (q[0] + dx * e) * u, Y + (q[1] + dy * e) * u, X + (q[2] - dx * e) * u, Y + (q[3] - dy * e) * u, 'stroke-width="2.6" stroke-linecap="round" style="stroke:var(--orange)"') + dot(X + (q[2] - dx * e) * u, Y + (q[3] - dy * e) * u, 2.1, "fill:var(--red)"); } else s += rect(X + q[0] * u, Y + q[1] * u, u, u, rand(FOLGE[p].rand && !q[2] ? "fill:none" : ton(1, 55))); });
      s += word(x + wide / 2, H + 24, "Figure " + (i + 1), font(11.5, "middle", 600)); x += wide + gap; });
    return { svg: svg(300, H + 30, s, 330, "Figures 1 to " + upto + " of a pattern made of " + FOLGE[p].q + ": " + F.map((l) => (FOLGE[p].rand ? l.filter((q) => q[2]).length + " blue and " + l.filter((q) => !q[2]).length + " in the border" : l.length)).join(", ")) };
  }
  /** Growing figures: the next one, a far one, the figure for a given number, what is left over. */
  function musterfolge(level, G) {
    const zahl = (p, n) => FOLGE[p].z(n).length, lin = Object.keys(FOLGE).filter((k) => FOLGE[k].a), qu = Object.keys(FOLGE).filter((k) => FOLGE[k].quad), W = (q) => (q === "matches" ? "Hölzer" : "Platten"), start = (q) => "The figures are made of " + q + ". They go on growing in the same way.\n\n";
    if (level < 3) {
      const p = G.pick(lin), F = FOLGE[p], n = level === 1 ? G.int(4, 5) : G.int(8, 24), v = F.f(n), v3 = F.f(3);
      return nachweis(num("similarity", start(F.q) + "**How many " + F.q + " are needed for figure " + n + "?**", v, level === 1 ? [v - F.a, v + F.a, v + 1, v3 + n] : [F.a * n, n % 3 ? v + F.a : (n / 3) * v3, v - F.a, (F.a + F.b) * n, v + 1, v - 1], String, 1, level === 1 ? "Von Figur zu Figur kommen **immer " + F.a + "** dazu: " + Array.from({ length: n }, (_, i) => F.f(i + 1)).join(", ") + ". Figur " + n + " braucht **" + v + "**." : cap(F.de) + ". **Zuwachs mal Nummer plus Rest:** Figur 1 hat " + F.f(1) + " = " + F.a + " + " + F.b + ", also hat Figur n " + F.a + " × n + " + F.b + ". Für n = " + n + ": " + F.a * n + " + " + F.b + " = **" + v + "**. Einfach hochrechnen (" + n + " × " + F.f(1) + ") zählt den Rest jedes Mal mit.", G, reihenbild(p, 3)), () => zahl(p, n));
    }
    if (level === 3) {
      const p = G.pick(lin), F = FOLGE[p], n = G.int(12, 40), exact = G.chance(0.5), left = G.int(1, F.a - 1), N = F.f(n) + (exact ? 0 : left), nm = G.pick(PEOPLE);
      return nachweis(num("similarity", start(F.q) + (exact ? "**Which figure needs exactly " + N + " " + F.q + "?**" : nm[0] + " has " + N + " " + F.q + " and makes one figure, as large as possible.\n\n**Which figure is it?**"), n, [Math.floor(N / F.a) === n ? n + 1 : Math.floor(N / F.a), Math.round(N / F.f(1)), n - 1, n + 1, n + 2, n - 2], (x) => "figure " + x, 1, cap(F.de) + ", und " + F.b + " " + (F.b > 1 ? "sind" : "ist") + " von Anfang an da: " + F.a + " × n + " + F.b + ". **Rechne rückwärts: erst den Rest abziehen, dann teilen.** " + N + " − " + F.b + " = " + (N - F.b) + ", " + (N - F.b) + " : " + F.a + " = " + n + (exact ? "" : " Rest " + left) + ". Also **Figur " + n + "**.", G, reihenbild(p, 3)), () => { let k = 0; while (zahl(p, k + 1) <= N) k++; return k; }, (x) => "figure " + x);
    }
    if (level === 4) {
      if (G.chance(0.5)) {
        const p = G.pick(qu), F = FOLGE[p], n = G.int(7, 14), v = F.f(n), step = F.f(3) - F.f(2);
        return nachweis(num("similarity", start(F.q) + "**How many " + F.q + " are needed for figure " + n + "?**", v, [F.f(3) + (n - 3) * step, F.f(n - 1), F.f(n + 1), v + n, v - n], String, 1, "Der Zuwachs ist **nicht gleich, er wächst selbst**: " + [1, 2, 3, 4].map((i) => F.f(i)).join(", ") + ", … Suche deshalb die Form: " + F.de + ". Für n = " + n + " sind das **" + v + "**. Wer immer " + step + " dazuzählt, landet bei " + (F.f(3) + (n - 3) * step) + ".", G, reihenbild(p, 3)), () => zahl(p, n));
      }
      const n = G.int(6, 13), dark = G.chance(0.5), d = n * n, w = 4 * n + 4;
      return nachweis(num("similarity", start("tiles") + "One of the figures has exactly " + (dark ? d + " blue tiles" : w + " tiles in its border") + ".\n\n**How many " + (dark ? "tiles are in its border" : "blue tiles does it have") + "?**", dark ? w : d, dark ? [4 * n, w + 4, w - 4, 4 * n + 2, d + 4] : [(w / 4) * (w / 4), (n - 1) * (n - 1), d + n, (n + 1) * (n + 1), (n + 2) * (n + 2)], String, dark ? 2 : n, "**Beide Zahlen hängen an der Nummer der Figur.** Innen liegen n × n blaue Platten. Der Rand hat vier Seiten zu n und vier Ecken, also 4 × n + 4. " + (dark ? d + " = " + n + " × " + n + ", es ist Figur " + n + ". Der Rand hat 4 × " + n + " + 4 = **" + w + "**." : w + " − 4 = " + 4 * n + ", geteilt durch 4 ist n = " + n + ". Blau sind " + n + " × " + n + " = **" + d + "**."), G, reihenbild("rahmen", 3)), () => { for (let k = 1; k < 40; k++) { const z = FOLGE.rahmen.z(k), a = z.filter((q) => q[2]).length, b = z.length - a; if ((dark ? a : b) === (dark ? d : w)) return dark ? b : a; } return null; });
    }
    const p = G.pick(["treppe", "gitter", "dreieckgitter"]), F = FOLGE[p], nm = G.pick(PEOPLE);
    if (G.chance(0.5)) {
      const n = G.int(6, 12), gap = F.f(n + 1) - F.f(n), left = G.int(2, gap - 2), N = F.f(n) + left;
      return nachweis(num("similarity", start(F.q) + nm[0] + " has " + N + " " + F.q + ". " + cap(nm[1]) + " makes one figure, as large as possible.\n\n**How many " + F.q + " are left over?**", left, [gap - left, left + 1, left - 1, left + 2, N % F.f(3), left + n], String, 1, cap(F.de) + ". **Nähere dich der Zahl von unten:** Figur " + n + " braucht " + F.f(n) + ", Figur " + (n + 1) + " schon " + F.f(n + 1) + ", das ist mehr als " + N + ". Übrig bleiben " + N + " − " + F.f(n) + " = **" + left + "**. (" + (gap - left) + " wären es, die für die nächste Figur fehlen.)", G, Object.assign({ range: { min: 1 } }, reihenbild(p, 3))), () => { let k = 1; while (zahl(p, k + 1) <= N) k++; return N - zahl(p, k); });
    }
    const n = G.int(5, 9), all_ = sum(Array.from({ length: n }, (_, i) => F.f(i + 1)));
    if (all_ > 420) return null;
    return nachweis(num("similarity", start(F.q) + nm[0] + " wants to make figure 1, figure 2 and so on up to figure " + n + ", all of them at the same time next to each other.\n\n**How many " + F.q + " does " + nm[1] + " need altogether?**", all_, [F.f(n), all_ - F.f(n), all_ + F.f(n + 1), all_ - F.f(1), Math.round((n * (F.f(1) + F.f(n))) / 2)], String, F.f(2), cap(F.de) + ". Die Figuren brauchen " + Array.from({ length: n }, (_, i) => F.f(i + 1)).join(", ") + ". **Der Zuwachs wächst jedes Mal um gleich viel** (" + [1, 2, 3].map((i) => F.f(i + 1) - F.f(i)).join(", ") + ", …), so schreibst du die Reihe schnell auf. Die Summe ist **" + all_ + "**.", G, reihenbild(p, 3)), () => { let c = 0; for (let k = 1; k <= n; k++) c += zahl(p, k); return c; });
  }

  // ================================================================ signposts
  const schild = (x, y, text, dir, w) => { const h = 19, p = dir > 0 ? [[x, y], [x + w - 8, y], [x + w, y + h / 2], [x + w - 8, y + h], [x, y + h]] : [[x + 8, y], [x + w, y], [x + w, y + h], [x + 8, y + h], [x, y + h / 2]]; return poly(p, rand("fill:color-mix(in srgb, var(--green) 26%, var(--card-solid))", 1.2)) + word(x + w / 2, y + 13.5, text, font(11.5, "middle", 600)); };
  /** A post at x on the road: panels [text, direction] from top to bottom. */
  const pfosten = (x, y, panels, w, name) => line(x, y - 20 * panels.length - 8, x, y, 'stroke-width="3"') + panels.map((p, i) => schild(x - w / 2 + p[1] * 4, y - 20 * (panels.length - i) - 6, p[0], p[1], w)).join("") + (name ? word(x, y + 20, name, font(11, "middle", 600)) : "");
  const strasse = (y, a, b) => rect(a, y, b - a, 7, "fill:color-mix(in srgb, currentColor 22%, var(--card-solid))") + line(a + 4, y + 3.5, b - 4, y + 3.5, 'stroke-width="1" stroke-dasharray="7 5" style="stroke:var(--card-solid)"');
  const ORTE = ["Aston", "Barrow", "Colby", "Denby", "Elham", "Kelby", "Marden", "Norton", "Selby", "Thirsk", "Welton", "Hexton"], km = (v) => v + " km", zehntel = (v) => (v / 10).toFixed(1);
  /** Distances from signposts: one road, a junction of three roads, rounded numbers. */
  function wegweiser(level, G) {
    const [A, B, C] = G.pickN(ORTE, 3), der = "The picture shows a signpost on a straight road. The numbers are kilometres.\n\n";
    if (level === 1) {
      const a = G.int(4, 28), b = G.int(4, 28), same = G.chance(0.4), dir = same ? G.pick([1, -1]) : 1, v = same ? Math.abs(a - b) : a + b;
      if (a === b || (same && v < 3)) return null;
      const pan = same ? [[A + " " + a, dir], [B + " " + b, dir]] : G.shuffle([[A + " " + a, -1], [B + " " + b, 1]]);
      return nachweis(num("similarity", der + "**How far is it from " + A + " to " + B + "?**", v, [same ? a + b : Math.abs(a - b), Math.max(a, b), v + 1, v - 1], km, 1, same ? "Beide Schilder zeigen in **dieselbe Richtung**, also liegt ein Ort hinter dem anderen: " + Math.max(a, b) + " − " + Math.min(a, b) + " = **" + v + " km**." : "Die Schilder zeigen in **entgegengesetzte Richtungen**, der Wegweiser steht also zwischen den Orten: " + a + " + " + b + " = **" + v + " km**.", G, { svg: svg(300, 84, strasse(70, 6, 294) + pfosten(150, 70, pan, 96), 320, "Signpost: " + pan.map((p) => p[0] + " to the " + (p[1] > 0 ? "right" : "left")).join(", ")) }), () => { const pa = same ? dir * a : -a, pb = same ? dir * b : b; let c = 0; for (let x = Math.min(pa, pb); x < Math.max(pa, pb); x++) c++; return c; }, km);
    }
    if (level === 2) {
      const mid = G.chance(0.5), a = G.int(5, 20), s = G.int(4, 16), b = a + s + G.int(5, 25); // the first post stands at 0
      const pa = mid ? a : -a, p2 = mid ? a + s : s, pb = b, v = pb - p2, P1 = [[A + " " + a, mid ? 1 : -1], [B + " " + b, 1]], P2 = [[A + " " + (p2 - pa), -1], [B + " ?", 1]];
      if (v === a || v === s) return null;
      return nachweis(num("similarity", "Two signposts stand on the same straight road. The numbers are kilometres. One number can no longer be read.\n\n**Which number was there?**", v, mid ? [b - a, b - (p2 - pa), b - s + a, v + 1, v - 1] : [b - a, b - (p2 - pa), b + s, v + 1, v - 1], String, 1,
        (mid ? A + " liegt " + a + " km hinter dem ersten Wegweiser, der zweite steht noch einmal " + (p2 - pa) + " km weiter. **Zwischen den Wegweisern liegen also " + p2 + " km.** " : "Die Entfernung nach " + A + " wächst von " + a + " auf " + (p2 - pa) + ". **Zwischen den Wegweisern liegen also " + p2 + " km.** ") + "Um so viel rückt " + B + " näher: " + b + " − " + p2 + " = **" + v + "**.", G, { svg: svg(300, 100, strasse(70, 4, 296) + pfosten(76, 70, P1, 100, "first signpost") + pfosten(224, 70, P2, 100, "second signpost"), 330, "First signpost: " + P1.map((p) => p[0] + " to the " + (p[1] > 0 ? "right" : "left")).join(", ") + ". Second signpost, further right: " + P2.map((p) => p[0] + " to the " + (p[1] > 0 ? "right" : "left")).join(", ")) }),
        () => { const h = []; for (let x = 1; x < 60; x++) if ((mid ? a : -a) + (p2 - pa) + x === b) h.push(x); return h.length === 1 ? h[0] : null; });
    }
    if (level === 3) {
      const [p, q, r] = [G.int(3, 17), G.int(3, 17), G.int(3, 17)], ab = p + q, ac = p + r, bc = q + r, w = G.int(0, 2), v = [p, q, r][w], N = [A, B, C];
      if (new Set([p, q, r]).size < 3) return null;
      const box = (x, y, n, l) => rect(x, y, 84, 52, rand("fill:var(--card-solid)", 1.2)) + rect(x, y, 84, 18, rand(HELL, 1.2)) + word(x + 42, y + 13, n, font(12, "middle", 700)) + l.map((t, i) => word(x + 42, y + 31 + 15 * i, t, font(11.5))).join(""), road = (x1, y1, x2, y2) => line(x1, y1, x2, y2, 'stroke-width="7" opacity="0.28"');
      return nachweis(num("similarity", "Three roads lead from the villages " + list(N) + " to one junction. There are no other roads. The signs in the villages show the shortest way to the other two in kilometres.\n\n**How far is it from " + N[w] + " to the junction?**", v, [Math.round([ab, ac, ab][w] / 2), Math.abs(ab - ac) || 2, v + 1, v - 1, [q, r, p][w], [r, p, q][w]], km, 1,
        "Nenne die drei Straßen a, b und c. " + A + "–" + B + " = " + ab + ", " + A + "–" + C + " = " + ac + ", " + B + "–" + C + " = " + bc + ". **Zähle alle drei Wege zusammen, dann kommt jede Straße genau zweimal vor:** (" + ab + " + " + ac + " + " + bc + ") : 2 = " + (p + q + r) + ". Ohne den Weg zwischen den beiden anderen Orten bleibt " + (p + q + r) + " − " + [bc, ac, ab][w] + " = **" + v + " km**.", G,
        { svg: svg(300, 176, road(60, 40, 150, 88) + road(240, 40, 150, 88) + road(150, 88, 150, 130) + dot(150, 88, 6) + box(4, 4, A, [B + " " + ab, C + " " + ac]) + box(212, 4, B, [A + " " + ab, C + " " + bc]) + box(108, 120, C, [A + " " + ac, B + " " + bc]) + word(162, 92, "junction", font(11, "start")), 330, "Sign in " + A + ": " + B + " " + ab + ", " + C + " " + ac + ". Sign in " + B + ": " + A + " " + ab + ", " + C + " " + bc + ". Sign in " + C + ": " + A + " " + ac + ", " + B + " " + bc + ". All three roads meet at one junction.") }),
        () => { const h = []; for (let x = 1; x < 60; x++) for (let y = 1; y < 60; y++) if (x + y === ab && ac - x > 0 && ac - x + y === bc) h.push([x, y, ac - x][w]); return h.length === 1 ? h[0] : null; }, km);
    }
    const rundung = "The numbers on the signs are kilometres, rounded to the nearest whole number (0.5 is rounded up).";
    const runde = (z) => Math.floor((z + 5) / 10), T10 = (z) => zehntel(z) + " km", von = (md) => Math.round(parseFloat(md) * 10);
    if (level === 4 && G.chance(0.45)) {
      const a = G.int(5, 19), b = G.int(5, 19), s = 10 * (a + b), v = s + G.pick([-8, -7, -6, 6, 7, 8]), low = G.int(0, 4), o = [v].concat(G.shuffle([s - 12, s - 14, s - 17, s - 21]).slice(0, low), G.shuffle([s + 12, s + 13, s + 16, s + 20]).slice(0, 4 - low)).sort((x, y) => x - y);
      return nureine(inOrder("similarity", "The picture shows a signpost on a straight road. " + rundung + "\n\n**Which of these can be the exact distance from " + A + " to " + B + "?**", o.map(T10), T10(v), "**Jede gerundete Zahl steht für einen Bereich.** " + A + " ist mindestens " + de(a - 0.5) + " und weniger als " + de(a + 0.5) + " km entfernt, " + B + " mindestens " + de(b - 0.5) + " und weniger als " + de(b + 0.5) + " km. Zusammen sind das mindestens " + (a + b - 1) + " und weniger als " + (a + b + 1) + " km. Darin liegt nur **" + de(v / 10) + " km**. Zwei Rundungen können sich zu fast 1 km addieren.", { svg: svg(300, 84, strasse(70, 6, 294) + pfosten(150, 70, [[A + " " + a, -1], [B + " " + b, 1]], 96), 320, "Signpost: " + A + " " + a + " to the left, " + B + " " + b + " to the right") }),
        (md) => { for (let x = 0; x < 400; x++) { const y = von(md) - x; if (y > 0 && runde(x) === a && runde(y) === b) return true; } return false; });
    }
    // the same town from two signs with a known gap: the two ranges have to meet; at the top this happens for two towns
    const g = G.int(13, 57), a = G.int(110, 240), b = a + G.int(28, 90), D = (z) => [runde(z), runde(z - g)], bereich = (d) => [Math.max(10 * d[0] - 5, 10 * d[1] - 5 + g), Math.min(10 * d[0] + 5, 10 * d[1] + 5 + g)], da = D(a), db = D(b), RA = bereich(da), RB = bereich(db), W = ["first", "second"], two = level === 5;
    if (RA[1] - RA[0] > 6 || (two && RB[1] - RB[0] > 6)) return null;
    const pan = [0, 1].map((i) => (two ? [[A + " " + da[i], 1], [B + " " + db[i], 1]] : [[A + " " + da[i], 1]])), top = two ? 20 : 0, yR = 46 + top;
    const bild = { svg: svg(300, 86 + top, strasse(yR, 4, 296) + [62, 190].map((x, i) => pfosten(x, yR, pan[i], 92)).join("") + line(64, yR + 18, 188, yR + 18, 'stroke-width="1"') + line(64, yR + 13, 64, yR + 23) + line(188, yR + 13, 188, yR + 23) + word(126, yR + 33, zehntel(g) + " km", font(12, "middle", 600)) + word(272, yR - 8, "to " + A, font(10.5)), 330, [0, 1].map((i) => "The " + W[i] + " sign shows " + pan[i].map((q) => q[0]).join(" and ")).join("; ") + "; the second sign is " + zehntel(g) + " km after the first") };
    const zeig = (n, d, R) => n + ": Schild 1 sagt " + de(d[0] - 0.5) + " bis unter " + de(d[0] + 0.5) + ", Schild 2 sagt " + de(d[1] - 0.5) + " bis unter " + de(d[1] + 0.5) + ", mit den " + de(g / 10) + " km also " + de((10 * d[1] - 5 + g) / 10) + " bis unter " + de((10 * d[1] + 5 + g) / 10) + ". Gemeinsam: " + de(R[0] / 10) + " bis unter " + de(R[1] / 10) + " km. ";
    const wahl = (good, near) => { if (!good.length || near.length < 4) return null; const v = G.pick(good), low = near.filter((z) => z < v), up = near.filter((z) => z > v), k = G.int(Math.max(0, 4 - up.length), Math.min(4, low.length)); return { v, o: G.pickN(low, k).concat(G.pickN(up, 4 - k), v).sort((x, y) => x - y) }; }, um = (m) => Array.from({ length: 40 }, (_, i) => m - 20 + i);
    if (!two) {
      const all = um(a), good = all.filter((z) => z >= RA[0] && z < RA[1]), near = all.filter((z) => !good.includes(z) && (runde(z) === da[0] || runde(z - g) === da[1])), c = wahl(good, near);
      if (!c) return null;
      return nureine(inOrder("similarity", "A straight road leads to " + A + ". There are two signs beside it. " + rundung + " The distance between the signs, below the road, is exact.\n\n**Which of these can be the exact distance from the first sign to " + A + "?**", c.o.map(T10), T10(c.v), "**Rechne beide Schilder auf denselben Standort um und schneide die Bereiche.** " + zeig(A, da, RA) + "Dazu passt nur **" + de(c.v / 10) + " km**.", bild), (md) => { const z = von(md); return Math.round(z / 10 + 1e-9) === da[0] && Math.round((z - g) / 10 + 1e-9) === da[1]; });
    }
    const lo = RB[0] - RA[1], hi = RB[1] - RA[0], n1 = 10 * (db[0] - da[0]), n2 = 10 * (db[1] - da[1]), c = wahl(um(b - a).filter((z) => z > lo && z < hi), um(b - a).filter((z) => (z <= lo - 1 || z >= hi + 1) && z > 0 && (Math.abs(z - n1) < 10 || Math.abs(z - n2) < 10)));
    if (!c) return null;
    return nureine(inOrder("similarity", "A straight road leads first to " + A + " and then on to " + B + ". There are two signs beside it. " + rundung + " The distance between the signs, below the road, is exact.\n\n**Which of these can be the exact distance from " + A + " to " + B + "?**", c.o.map(T10), T10(c.v), "**Schneide für jeden Ort die Bereiche der beiden Schilder, erst danach bilde den Unterschied.** " + zeig(A, da, RA) + zeig(B, db, RB) + "Der Unterschied ist am kleinsten, wenn " + B + " nah und " + A + " weit ist: mehr als " + de(lo / 10) + " km. Am größten ist er umgekehrt: weniger als " + de(hi / 10) + " km. Dazu passt nur **" + de(c.v / 10) + " km**. Ein Schild allein ließe bis zu 1 km Abweichung nach beiden Seiten zu.", bild),
      (md) => { const z = 2 * von(md), h = (q) => Math.floor((q + 10) / 20); for (let x = 0; x < 900; x++) if (h(x) === da[0] && h(x - 2 * g) === da[1] && h(x + z) === db[0] && h(x + z - 2 * g) === db[1]) return true; return false; });
  }

  // ================================================================ cards in a square
  const karten3 = (K3, o) => { const u = 46, h = 50, n = K3.length, m = K3[0].length; let s = ""; K3.forEach((r, y) => r.forEach((v, x) => { const X = 4 + x * u, Y = 4 + y * h; s += rect(X, Y, u - 8, h - 7, rand("fill:color-mix(in srgb, var(--teal) 16%, var(--card-solid))", 1.3) + ";rx:5") + word(X + (u - 8) / 2, Y + 27, v, font(17, "middle", 700)); })); return { svg: svg(m * u + 2, n * h + 3, s, (m * u + 2) * 1.25, "Cards in a square. " + K3.map((r, i) => "Row " + (i + 1) + ": " + r.join(", ")).join(". ")) }; };
  /** Nine cards on the table: best row, best pair, best way, and two players who both think. */
  function kartenauslage(level, G) {
    const z = level === 1 || level === 3 ? Array.from({ length: 9 }, () => G.int(1, 9)) : G.pickN(Array.from({ length: level === 5 ? 15 : 12 }, (_, i) => i + 1), 9), M = [z.slice(0, 3), z.slice(3, 6), z.slice(6, 9)], P = Array.from({ length: 9 }, (_, i) => [i % 3, Math.floor(i / 3)]), nb = (i) => P.map((_, k) => k).filter((k) => Math.abs(P[k][0] - P[i][0]) + Math.abs(P[k][1] - P[i][1]) === 1), [p1, p2] = G.pickN(PEOPLE, 2), rows = M.map(sum), cols = [0, 1, 2].map((c) => M[0][c] + M[1][c] + M[2][c]), intro = "Nine cards lie on the table. ", NR = ["oben", "in der Mitte", "unten"], NS = ["links", "in der Mitte", "rechts"];
    if (level === 1) {
      const all = rows.concat(cols), v = Math.max(...all);
      if (all.filter((x) => x === v).length > 1) return null;
      const i = all.indexOf(v);
      return nachweis(num("procedures", intro + p1[0] + " takes three cards. They have to be a whole row (across) or a whole column (down). The points are added.\n\n**What is the most that " + p1[1] + " can get?**", v, [i < 3 ? Math.max(...cols) : Math.max(...rows), sum(z.slice().sort((a, b) => b - a).slice(0, 3)), v + 1, v - 1, v + 2], String, 1, "Drei Reihen: " + rows.join(", ") + ". Drei Spalten: " + cols.join(", ") + ". Am meisten bringt die " + (i < 3 ? "Reihe " + NR[i] : "Spalte " + NS[i - 3]) + " mit **" + v + "**. **Prüfe beide Richtungen.**", G, karten3(M)), () => { let b = 0; for (const t of [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8]]) b = Math.max(b, z[t[0]] + z[t[1]] + z[t[2]]); return b; });
    }
    if (level === 2) {
      const pairs = P.flatMap((_, i) => nb(i).filter((k) => k > i).map((k) => [i, k])), d = pairs.map(([i, k]) => Math.abs(z[i] - z[k])), v = Math.max(...d), free = Math.max(...z) - Math.min(...z);
      if (free === v || d.filter((x) => x === v).length > 1) return null;
      const [i, k] = pairs[d.indexOf(v)], s = d.slice().sort((a, b) => b - a);
      return nachweis(num("procedures", intro + p1[0] + " takes two cards that lie side by side or one above the other. " + cap(p1[1]) + " scores the difference between the two numbers.\n\n**What is the most points " + p1[1] + " can score?**", v, [free, s[1], v + 1, v - 1, v + 2], String, 1, "Die größte und die kleinste Karte (" + Math.max(...z) + " und " + Math.min(...z) + ") berühren sich nicht mit einer Seite. **Gehe von den extremen Karten aus und prüfe ihre Nachbarn:** " + Math.max(z[i], z[k]) + " und " + Math.min(z[i], z[k]) + " liegen nebeneinander oder untereinander, der Unterschied ist **" + v + "**.", G, karten3(M)), () => { let b = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { if (x < 2) b = Math.max(b, Math.abs(M[y][x] - M[y][x + 1])); if (y < 2) b = Math.max(b, Math.abs(M[y][x] - M[y + 1][x])); } return b; });
    }
    if (level === 3) {
      const ways = []; for (const s of subsets(4).filter((q) => q.length === 2)) { let x = 0, y = 0; const l = [M[0][0]]; for (let i = 0; i < 4; i++) { if (s.includes(i)) x++; else y++; l.push(M[y][x]); } ways.push(l); }
      const T = ways.map(sum), v = Math.max(...T), i = T.indexOf(v); let x = 0, y = 0, gr = M[0][0]; while (x < 2 || y < 2) { if (y === 2 || (x < 2 && M[y][x + 1] > M[y + 1][x])) x++; else y++; gr += M[y][x]; }
      if (T.filter((q) => q === v).length > 1 || gr === v || v === rows[0] + M[1][2] + M[2][2] && G.chance(0.5)) return null;
      return nachweis(num("procedures", intro + p1[0] + " begins with the card at the top on the left and goes to the card at the bottom on the right. Each step goes to the next card on the right or to the next card below. " + cap(p1[1]) + " adds all the cards on the way, with the first and the last.\n\n**What is the greatest possible sum?**", v, [gr, v - M[0][0], v + 1, v - 1, v + 2, v - 2], String, 1, "**Trage zu jeder Karte die beste Summe bis dorthin ein.** Sie ist die Karte plus der größere Wert von links oder oben. So kommst du unten rechts auf " + ways[i].join(" + ") + " = **" + v + "**. Wer bei jedem Schritt nur die größere Nachbarkarte nimmt, erreicht nur " + gr + ".", G, karten3(M)), () => { const D = M.map((r) => r.slice()); for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) if (a || b) D[b][a] += Math.max(a ? D[b][a - 1] : 0, b ? D[b - 1][a] : 0); return D[2][2]; });
    }
    if (level === 4) {
      const res = rows.map((r, i) => { const c = cols.map((q, x) => q - M[i][x]), b = Math.max(...c); return { r, b, d: r - b, k: c.indexOf(b) }; }), v = Math.max(...res.map((q) => q.d)), i = res.findIndex((q) => q.d === v);
      if (v < 1 || res.filter((q) => q.d === v).length > 1 || rows[i] === Math.max(...rows)) return null;
      const g = rows.indexOf(Math.max(...rows));
      return nachweis(num("procedures", intro + "First " + p1[0] + " takes a whole row (across). Then " + p2[0] + " takes one column (down) from the cards that are left, and always the best one. Both add the numbers on their cards.\n\n**By how many points can " + p1[0] + " win at most?**", v, [res[g].d, rows[i] - Math.max(...cols), v + 1, v + 2, v - 1, v + 3], (q) => q + (q === 1 ? " point" : " points"), 1, "**Rechne zu jeder Reihe die beste Antwort mit:** " + res.map((q, k) => "Reihe " + NR[k] + ": " + q.r + ", danach bleibt höchstens " + q.b + " (Spalte " + NS[q.k] + "), Unterschied " + String(q.d).replace("-", "−")).join("; ") + ". Am besten ist die Reihe " + NR[i] + " mit **" + v + "**. Die Reihe mit der größten Summe lässt zu viel übrig.", G, Object.assign({ range: { min: 1 } }, karten3(M))),
        () => { let best = -99; for (let y = 0; y < 3; y++) { let mine = 0, other = -99; for (let x = 0; x < 3; x++) { mine += M[y][x]; let c = 0; for (let q = 0; q < 3; q++) if (q !== y) c += M[q][x]; other = Math.max(other, c); } best = Math.max(best, mine - other); } return best; }, (q) => q + (q === 1 ? " point" : " points"));
    }
    const R = z.map((a, i) => { const l = nb(i).map((k) => { const c = nb(k).filter((q) => q !== i).map((q) => z[q]); return { b: z[k], c: Math.max(...c), v: a - z[k] + Math.max(...c) }; }); const w = l.slice().sort((p, q) => p.v - q.v)[0]; return Object.assign({ a }, w); }), v = Math.max(...R.map((r) => r.v)), i = R.findIndex((r) => r.v === v), top = z.indexOf(Math.max(...z));
    if (R.filter((r) => r.v === v).length > 1 || i === top) return null;
    const o = [i, top].concat(P.map((_, k) => k).filter((k) => k !== i && k !== top).sort((a, b) => R[b].v - R[a].v || z[b] - z[a]).slice(0, 3)).sort((a, b) => z[a] - z[b]);
    return nureine(inOrder("procedures", intro + p1[0] + " takes one card. Then " + p2[0] + " takes a card that touches the empty place along a side. Last, " + p1[0] + " takes a card that touches the second empty place along a side. " + p1[0] + " has two cards then, " + p2[0] + " has one. " + p1[0] + " wants to be ahead by as many points as possible, and " + p2[0] + " wants to prevent that. Both play as well as they can.\n\n**With which card should " + p1[0] + " begin?**", o.map((k) => "the " + z[k]), "the " + z[i],
      "**Denke vom letzten Zug rückwärts.** Zu jeder zweiten Karte gehört die beste dritte. " + p2[0] + " wählt die Karte, bei der für " + p1[0] + " am wenigsten herauskommt: " + o.map((k) => "Beginn " + z[k] + ": Antwort " + R[k].b + ", dann " + R[k].c + ", also " + z[k] + " − " + R[k].b + " + " + R[k].c + " = " + String(R[k].v).replace("-", "−")).join("; ") + ". Am besten ist **" + z[i] + "**, nicht die größte Karte " + z[top] + ".", karten3(M)),
      (md) => { const f = (s) => { let w = 99; for (let b = 0; b < 9; b++) { if (Math.abs((b % 3) - (s % 3)) + Math.abs(Math.floor(b / 3) - Math.floor(s / 3)) !== 1) continue; let m = -99; for (let c = 0; c < 9; c++) if (c !== s && Math.abs((b % 3) - (c % 3)) + Math.abs(Math.floor(b / 3) - Math.floor(c / 3)) === 1) m = Math.max(m, z[c]); w = Math.min(w, m - z[b]); } return z[s] + w; }, s = z.indexOf(Number(md.slice(4))); return z.every((_, k) => k === s || f(k) < f(s)); });
  }

  // ================================================================ number walls and magic squares
  /** rows from the bottom to the top; "" is an empty brick, "?" the one that is asked for. */
  const mauer = (rows) => { const w = 54, h = 28, n = rows[0].length; let s = ""; rows.forEach((r, k) => r.forEach((v, i) => { const x = 3 + (k * w) / 2 + i * w, y = 3 + (n - 1 - k) * h; s += rect(x, y, w, h, rand(v === "?" ? VOLL : k % 2 ? "fill:none" : "fill:color-mix(in srgb, var(--orange) 14%, var(--card-solid))", 1.2)) + (v === "" ? "" : word(x + w / 2, y + 19, v, font(14.5, "middle", v === "?" ? 700 : 500))); })); return { svg: svg(n * w + 6, n * h + 6, s, (n * w + 6) * 1.12, "Number wall, from the bottom to the top: " + rows.map((r) => r.map((v) => (v === "" ? "empty" : v)).join(", ")).join(" / ")) }; };
  const quadrat = (q) => { const u = 44; let s = ""; q.forEach((r, y) => r.forEach((v, x) => { s += rect(3 + x * u, 3 + y * u, u, u, rand(v === "?" ? VOLL : "fill:none", 1.3)) + (v === "" ? "" : word(3 + (x + 0.5) * u, 3 + y * u + 28, v, font(16, "middle", v === "?" ? 700 : 500))); })); return { svg: svg(3 * u + 6, 3 * u + 6, s, 165, "Square with three rows: " + q.map((r) => r.map((v) => (v === "" ? "empty" : v)).join(", ")).join(" / ")) }; };
  const baue = (b) => { const r = [b]; while (r[r.length - 1].length > 1) { const l = r[r.length - 1]; r.push(l.slice(1).map((v, i) => v + l[i])); } return r; };
  /** Bricks that are the sum of the two below; squares with equal sums; the numbers of the base in the best order. */
  function zahlenmauer(level, G) {
    const rule = "In this number wall each brick is the sum of the two bricks directly below it.";
    if (level === 1) {
      const b = [G.int(2, 14), G.int(2, 14), G.int(2, 14)], R = baue(b), v = R[2][0], q = G.chance(0.5);
      if (q) return nachweis(num("procedures", rule + "\n\n**Which number belongs at the top?**", v, [sum(b), v - b[1], v + 1, v - 1, v + 10], String, 1, "Baue **Reihe für Reihe** nach oben: " + b[0] + " + " + b[1] + " = " + R[1][0] + ", " + b[1] + " + " + b[2] + " = " + R[1][1] + ", zusammen **" + v + "**. Der mittlere Stein zählt dabei zweimal.", G, mauer([b, ["", ""], ["?"]])), () => b[0] + b[1] + b[1] + b[2]);
      return nachweis(num("procedures", rule + "\n\n**Which number belongs in the brick with the question mark?**", R[1][1], [v + R[1][0], b[1], R[1][1] + 1, R[1][1] - 1, R[1][0]], String, 1, "Oben steht die Summe der beiden Steine darunter. **Rechne also zurück:** " + v + " − " + R[1][0] + " = **" + R[1][1] + "**.", G, mauer([["", "", ""], [R[1][0], "?"], [v]])), () => { let x = 1; while (R[1][0] + x < v) x++; return x; });
    }
    if (level === 2) {
      const b = [G.int(2, 15), G.int(2, 15), G.int(2, 15)], T = b[0] + 2 * b[1] + b[2];
      if (b[0] === b[2] || b[1] === b[0]) return null;
      return nachweis(num("procedures", rule + "\n\n**Which number belongs in the brick with the question mark?**", b[1], [T - b[0] - b[2], b[1] + 1, b[1] - 1, b[1] + 2, Math.round(T / 2) - b[0]], String, 1, "**Der mittlere Stein steckt in beiden Steinen darüber,** er zählt oben also doppelt: " + T + " = " + b[0] + " + 2 × ? + " + b[2] + ". " + T + " − " + b[0] + " − " + b[2] + " = " + 2 * b[1] + ", die Hälfte ist **" + b[1] + "**.", G, mauer([[b[0], "?", b[2]], ["", ""], [T]])), () => { const h = []; for (let x = 1; x < 60; x++) if (baue([b[0], x, b[2]])[2][0] === T) h.push(x); return h.length === 1 ? h[0] : null; });
    }
    if (level === 3) {
      const b = Array.from({ length: 4 }, () => G.int(1, 12)), R = baue(b), T = R[3][0], g = G.int(0, 3), f = [1, 3, 3, 1][g], v = b[g], rest = T - f * v, show = b.map((x, i) => (i === g ? "?" : x));
      if (new Set(b).size < 3) return null;
      return nachweis(num("procedures", rule + "\n\n**Which number belongs in the brick with the question mark?**", v, [f === 3 ? T - sum(b) + v : Math.abs(T - sum(b) + v), Math.round((T - sum(b) + v) / 2), v + 1, v - 1, v + 2, v - 2], String, 1, "Verfolge, **wie oft jeder untere Stein oben ankommt**: außen einmal, innen dreimal. " + T + " = " + b.map((x, i) => ([1, 3, 3, 1][i] > 1 ? "3 × " : "") + (i === g ? "?" : x)).join(" + ") + ". Ohne das Fragezeichen sind es " + rest + ", es fehlen " + (T - rest) + (f > 1 ? ", und das ist das Dreifache" : "") + ". Also **" + v + "**.", G, mauer([show, ["", "", ""], ["", ""], [T]])), () => { const h = []; for (let x = 0; x < 200; x++) if (baue(b.map((y, i) => (i === g ? x : y)))[3][0] === T) h.push(x); return h.length === 1 ? h[0] : null; });
    }
    if (level === 4) {
      // a square with equal sums: centre m, steps p and q; three or four numbers are given
      const m = G.int(8, 20), p = G.int(1, 7), q = G.int(1, 7), Q = [[m - p, m + p + q, m - q], [m + p - q, m, m - p + q], [m + q, m - p - q, m + p]].map((r) => r.slice()), F = Q.flat();
      if (p === q || p === 2 * q || q === 2 * p || Math.min(...F) < 1) return null;
      const L3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      // every cell is c + x·p + y·q; three known cells with independent rows fix the square
      const V = [[-1, 0], [1, 1], [0, -1], [1, -1], [0, 0], [-1, 1], [0, 1], [-1, -1], [1, 0]], fest = (l) => l.some((a) => l.some((b) => l.some((d) => (V[b][0] - V[a][0]) * (V[d][1] - V[a][1]) !== (V[d][0] - V[a][0]) * (V[b][1] - V[a][1]))));
      const known = G.pickN([0, 1, 2, 3, 4, 5, 6, 7, 8], 4), ask = G.pick([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((k) => !known.includes(k)));
      if (known.includes(4) && G.chance(0.7)) return null;
      if (L3.some((l) => l.every((k) => known.includes(k)))) return null;
      if (!fest(known)) return null;
      const v = F[ask], w = [0, 1, 2].map((y) => [0, 1, 2].map((x) => { const k = 3 * y + x; return k === ask ? "?" : known.includes(k) ? F[k] : ""; }));
      return nachweis(num("procedures", "In this square the three numbers in each row, in each column and on both diagonals have the same sum.\n\n**Which number belongs in the square with the question mark?**", v, [2 * m - v, m, v + 1, v - 1, v + 2, v - 2], String, 1, "Die Summe ist immer **das Dreifache der Mitte**, und zwei Zahlen, die sich über die Mitte gegenüberliegen, ergeben zusammen das Doppelte der Mitte. Vergleiche Linien, die sich in einem Feld treffen: Das gemeinsame Feld fällt weg, die übrigen Paare sind gleich groß. Das volle Quadrat lautet " + Q.map((r) => r.join(", ")).join(" / ") + " mit der Summe " + 3 * m + ". Gesucht ist **" + v + "**.", G, Object.assign({ range: { min: 1 } }, quadrat(w))), () => {
        // fill every line with one gap for each possible sum; guess one cell more when nothing is left to fill
        const t = new Set(), fill = (c, s, deep) => { for (let go = true; go;) { go = false; for (const l of L3) { const e = l.filter((k) => c[k] == null); if (e.length === 1) { c[e[0]] = s - sum(l.filter((k) => k !== e[0]).map((k) => c[k])); go = true; } else if (!e.length && sum(l.map((k) => c[k])) !== s) return; } } const k = c.indexOf(null); if (k < 0) t.add(c[ask]); else if (deep < 2) for (let x = 0; x < 50; x++) fill(c.map((q, i) => (i === k ? x : q)), s, deep + 1); };
        for (let s = 3; s < 75; s++) fill(F.map((q, k) => (known.includes(k) ? q : null)), s, 0);
        return t.size === 1 ? [...t][0] : null; });
    }
    const diff = G.chance(0.5), n = diff ? G.pick([4, 5]) : 5, co = n === 4 ? [1, 3, 3, 1] : [1, 4, 6, 4, 1], b = G.pickN(Array.from({ length: n === 4 ? 12 : 9 }, (_, i) => i + 1), n).sort((x, y) => x - y), c = co.slice().sort((x, y) => x - y), hi = sum(b.map((x, i) => x * c[i])), lo = sum(b.map((x, i) => x * c[n - 1 - i])), leer = Array.from({ length: n }, (_, k) => Array(n - k).fill(""));
    const best = b.slice(), order = n === 4 ? [b[0], b[2], b[3], b[1]] : [b[0], b[2], b[4], b[3], b[1]], perm = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perm(l.filter((_, k) => k !== i)).map((r) => [x].concat(r)))), tops = () => perm(best).map((l) => baue(l)[n - 1][0]), viel = n === 4 ? "außen einmal, innen dreimal" : "außen einmal, daneben viermal, in der Mitte sechsmal";
    leer[n - 1][0] = "?";
    if (diff) {
      const v = hi - lo;
      return nachweis(num("procedures", rule + " The numbers " + list(b) + " are put into the " + NUMW[n] + " bricks of the lowest row, in any order.\n\n**What is the difference between the greatest and the smallest number that can stand at the top?**", v, [Math.round(v / 2), hi - baue(b)[n - 1][0], b[n - 1] - b[0], v + 2, v - 2, v + 4], String, 2, "Der obere Stein enthält jeden unteren mehrmals: **" + viel + "**. Für die größte Zahl gehören die großen Steine in die Mitte: " + b.map((x, i) => c[i] + " × " + x).join(" + ") + " = " + hi + ". Für die kleinste ist es umgekehrt: " + b.map((x, i) => c[n - 1 - i] + " × " + x).join(" + ") + " = " + lo + ". Der Unterschied ist **" + v + "**.", G, mauer(leer)), () => { const t = tops(); return Math.max(...t) - Math.min(...t); });
    }
    return nachweis(num("procedures", rule + " The numbers " + list(b) + " are put into the " + NUMW[n] + " bricks of the lowest row, in any order.\n\n**What is the greatest number that can stand at the top?**", hi, [baue(b)[n - 1][0], lo, sum(b) * 2, hi - b[n - 1], hi + 2, hi - 2, hi + 4], String, 2, "Der obere Stein enthält jeden unteren mehrmals: **" + viel + "**. Die großen Zahlen gehören deshalb in die Mitte, zum Beispiel " + order.join(", ") + ". Oben steht dann " + b.map((x, i) => c[i] + " × " + x).join(" + ") + " = **" + hi + "**. In der Reihenfolge " + b.join(", ") + " wären es nur " + baue(b)[n - 1][0] + ".", G, mauer(leer)), () => Math.max(...tops()));
  }
  // ================================================================ registration
  K.eintragen("groessen", "relevant", { kalenderblatt, fahrplan, balkenplan, skalen, dienstplan });
  K.eintragen("groessen", "procedures", { weltuhren, geldboerse, waagenbild, tankanzeige, parkuhr });
  K.eintragen("groessen", "similarity", { uhrenbild });
  K.eintragen("zahlen", "procedures", { zahlenfeld, zielscheibe, kartenauslage, zahlenmauer });
  K.eintragen("zahlen", "similarity", { musterfolge, wegweiser });
})();
