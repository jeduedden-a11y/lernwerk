/* TARA, Problem Solving: Tabellen und Diagramme (tables and graphs, Appendix 1 of the specification).
   17 templates on five levels. Every task has a chart, or a table with charts as options. The answer is computed from the
   drawn data; while testing (LW.tmuaProbe) nach() reads the finished task again and gets the answer in a second way.
   All settings, texts and numbers are our own. */
(function () {
  "use strict";
  const K = LW.taraKit, { num, pickOne, inOrder, mitProbe, svg, line, word, rect, poly, path, dot, font, achsen, saeulen, gruppen, stapel, linie, legende, kreis, FARBE, table, list, sum, uniq, perms, clock, de, cap, groupings, PEOPLE, f1, NUMW } = K;

  // ================================================================ helpers
  const W = 300;
  const TAGE = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], T3 = TAGE.map((d) => d.slice(0, 3)), T2 = TAGE.map((d) => d.slice(0, 2));
  const MONATE = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], M3 = MONATE.map((m) => m.slice(0, 3));
  const DEUTSCH = { January: "Januar", February: "Februar", March: "März", May: "Mai", June: "Juni", July: "Juli", October: "Oktober", December: "Dezember", Monday: "Montag", Tuesday: "Dienstag", Wednesday: "Mittwoch", Thursday: "Donnerstag", Friday: "Freitag", Saturday: "Samstag", Sunday: "Sonntag" }, deu = (x) => DEUTSCH[x] || x;
  const NAMEN = ["Ada", "Ben", "Cleo", "Dan", "Eva", "Finn", "Gus", "Hana", "Ivo", "Jade", "Kit", "Lou"];
  const str = String, range = (n) => Array.from({ length: n }, (_, i) => i), max = (a) => Math.max(...a), min = (a) => Math.min(...a);
  const minus = (x, plus) => (x < 0 ? "\u2212" + -x : (plus && x > 0 ? "+" : "") + x);
  const zahlen = (t) => (str(t).replace(/\u2212/g, "-").match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const rightOf = (m) => (m.options.find((o) => o.correct) || {}).md;
  /** The marked answer must be what f() computes. */
  const probeWert = (step, f, fmt) => mitProbe(step, (m) => { const v = f(m); if (v == null || v !== v) return "zweiter Weg ohne Ergebnis"; const w = (fmt || str)(typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v); return w === rightOf(m) ? null : "gerechnet " + w + ", markiert " + rightOf(m); });
  /** Of all options only the marked one may pass the test. */
  const probeJede = (step, test) => mitProbe(step, (m) => { for (const o of m.options) { const r = !!test(o.md, o, m); if (r !== !!o.correct) return (o.correct ? "markiert, aber falsch: " : "auch richtig: ") + o.md; } return null; });
  /** Largest difference of two lists of the same length. */
  const weit = (a, b) => max(a.map((v, i) => Math.abs(v - b[i])));
  /** Four wrong pictures that differ clearly from the right one and from each other; the typical mistakes stand first. */
  function vier(right, cand, eps, ok) {
    const w = [];
    for (const c of cand) {
      if (!c || c.length !== right.length || c.some((v) => typeof v !== "number" || v !== v) || (ok && !ok(c))) continue;
      if (weit(c, right) >= eps && w.every((x) => weit(x, c) >= eps)) w.push(c);
      if (w.length === 4) return w;
    }
    return null;
  }
  const tausche = (v, i, j) => { const w = v.slice(); [w[i], w[j]] = [w[j], w[i]]; return w; };
  const nachbarn = (v) => range(v.length - 1).map((i) => tausche(v, i, i + 1));
  const drehe = (v, k) => v.slice(k).concat(v.slice(0, k));
  const nenne = (cats, v, u) => cats.map((c, i) => c + " " + (u === "%+" ? minus(v[i], 1) + "%" : u === "+" ? minus(v[i], 1) : v[i] + (u || ""))).join(", ");
  /** One bar chart as a whole picture. o: { cats, title, max, step, h, show, fill } */
  const balken = (v, o) => { const A = achsen({ w: W, h: o.h || 134, max: o.max, step: o.step, cats: o.cats, title: o.title, left: o.left, fmt: o.fmt, top: o.title && o.show ? 27 : null }); return svg(W, A.h, A.body + saeulen(A, v, { show: o.show, fill: o.fill }), 340, (o.title ? o.title + ": " : "") + nenne(o.cats, v)); };
  /** Small bar chart for an option; on the phone there are about 92 points of width for it. */
  const klein = (v, o) => { const A = achsen({ w: 92, h: o.h || 84, max: o.max, min: o.min, step: o.step, cats: o.min ? [] : o.cats, n: o.cats.length, fs: 9.5, left: o.show ? 1 : o.left == null ? 16 : o.left, right: 1, top: o.top == null ? (o.show ? 13 : 6) : o.top, bottom: o.min ? 25 : 14, fmt: o.show ? () => "" : o.fmt }); return svg(92, A.h, A.body + (o.min ? o.cats.map((c, i) => word(A.x(i), A.h - 3, c, font(9.5))).join("") + delta(A, v, o.show) : saeulen(A, v, { show: o.show, wide: 0.7, fill: o.fill })), 112, ""); };
  /** Bars up and down from the zero line, the number at the free end. */
  function delta(A, v, show) { const b = A.bw * 0.66; return v.map((x, i) => rect(A.x(i) - b / 2, Math.min(A.y(x), A.y(0)), b, Math.max(0.8, Math.abs(A.y(0) - A.y(x))), "fill:" + (x < 0 ? FARBE[1] : FARBE[0])) + (show ? word(A.x(i), x < 0 ? A.y(x) + A.fs : A.y(x) - 2.5, minus(x, 1), font(A.fs - 0.5)) : "")).join(""); }
  /** k shares in per cent, multiples of five from 5 * a on, together 100; null when the last one gets too small or too large. */
  const anteile = (G, k, a, b) => { const p = ziehen(G, k - 1, a, b, 5), r = 100 - sum(p); return r >= 5 * a && r <= 5 * b ? G.shuffle(p.concat(r)) : null; };
  /** Pie with names outside, written away from the circle. */
  const namenkreis = (cx, cy, r, p, lab, fs) => { let at = 0; const t = sum(p); return kreis(cx, cy, r, p, {}) + p.map((v, i) => { const a = (2 * Math.PI * (at + v / 2)) / t, s = Math.sin(a); at += v; return word(cx + (r + 5) * s, cy - (r + 8) * Math.cos(a) + 3.5, lab[i], font(fs || 10.5, Math.abs(s) < 0.2 ? "middle" : s > 0 ? "start" : "end")); }).join(""); };
  const verschieden = (a) => new Set(a).size === a.length;
  const ziehen = (G, n, a, b, s) => range(n).map(() => s * G.int(a, b));
  const LISTEN = [
    { was: "favourite fruit", pl: "fruits", wer: "the pupils of a school", c: ["Apple", "Banana", "Cherry", "Grape", "Melon", "Orange", "Pear"], n: "votes" },
    { was: "favourite sport", pl: "sports", wer: "the members of a youth club", c: ["Athletics", "Boxing", "Cycling", "Golf", "Hockey", "Judo", "Tennis"], n: "votes" },
    { was: "favourite animal", pl: "animals", wer: "the visitors of a small zoo", c: ["Bear", "Camel", "Deer", "Fox", "Lion", "Otter", "Tiger"], n: "votes" },
    { was: "favourite drink", pl: "drinks", wer: "the guests of a café", c: ["Cocoa", "Juice", "Lemonade", "Milk", "Smoothie", "Tea", "Water"], n: "votes" },
  ];

  // ================================================================ similarity: the same data in another form
  /** A scatter diagram with numbers on both axes. Returns { body, w, h, X, Y } */
  function streu(o) {
    const w = W, h = o.h || 246, x0 = 34, x1 = w - 8, y0 = 20, y1 = h - 32, lo = o.lo || 0, X = (v) => x0 + ((x1 - x0) * v) / o.xmax, Y = (v) => y1 - ((y1 - y0) * (v - lo)) / (o.ymax - lo); let s = "";
    for (let v = 0; v <= o.xmax; v += o.step) s += line(X(v), y0, X(v), y1, v ? 'stroke-width="0.6" opacity="0.32"' : 'stroke-width="1.1"') + (v % (2 * o.step) && o.xmax / o.step > 6 ? "" : word(X(v), y1 + 13, v, font(10)));
    for (let v = lo; v <= o.ymax; v += o.step) s += line(x0, Y(v), x1, Y(v), v ? 'stroke-width="0.6" opacity="0.32"' : 'stroke-width="1.1"') + (v % (2 * o.step) && (o.ymax - lo) / o.step > 6 ? "" : word(x0 - 4, Y(v) + 3.5, minus(v, o.lo), font(10, "end")));
    s += word(2, 11, o.yn, font(10.5, "start", 600)) + word(x1, h - 4, o.xn, font(10.5, "end", 600));
    return { w, h, X, Y, body: s + o.pts.map((p) => dot(X(p[0]), Y(p[1]), 4, "fill:var(--accent);stroke:var(--card-solid);stroke-width:0.8")).join("") };
  }
  /** Two values for every person and a scatter diagram with one wrong point. */
  function punktfehler(level, G) {
    const n = [0, 5, 7, 10, 12, 10][level], q = level < 2 ? 20 : level < 3 ? 10 : 5, top = 100, grid = level < 2 ? 20 : 10, change = level === 5;
    const [a, b, was] = G.pick([["Maths", "Music", "children"], ["Run", "Throw", "athletes"], ["Theory", "Road", "learner drivers"], ["Read", "Speak", "language students"], ["Chess", "Cards", "games fans"], ["Sing", "Dance", "actors"]]);
    const names = NAMEN.slice(0, n), P = names.map(() => [q * G.int(1, top / q), q * G.int(1, top / q)]);
    if (change) for (const p of P) { p[0] = q * G.int(6, 16); p[1] = p[0] + q * G.int(-6, 6); if (p[1] < 10 || p[1] > 100) return null; }
    const at = (p) => (change ? [p[0], p[1] - p[0]] : p), pts = P.map(at), key = (p) => p.join("|");
    if (!verschieden(pts.map(key))) return null;
    const i = G.int(0, n - 1), p = pts[i];
    let w;
    if (change) w = [p[0], -p[1]];
    else if (level === 4) w = [p[1], p[0]];
    else { const d = G.sign() * (level < 2 ? 20 * G.int(1, 2) : level < 3 ? 10 * G.int(2, 4) : 5 * G.int(3, 6)); w = G.chance(0.5) ? [p[0] + d, p[1]] : [p[0], p[1] + d]; }
    if (Math.abs(w[0] - p[0]) + Math.abs(w[1] - p[1]) < (level < 3 ? 20 : 15) || w[0] < q || w[0] > top || (!change && (w[1] < q || w[1] > top)) || pts.some((r) => key(r) === key(w))) return null;
    // with two of the points close together nobody could say which one is wrong
    const shown = pts.map((r, j) => (j === i ? w : r)), near = (r) => shown.filter((s) => Math.abs(s[0] - r[0]) + Math.abs(s[1] - r[1]) <= q).length;
    if (near(w) > 1 || near(p) > 0) return null;
    const score = (r) => (r[0] === w[0] || r[0] === p[0] ? 1 : 0) + (r[1] === w[1] || r[1] === p[1] ? 1 : 0), rest = G.shuffle(range(n).filter((j) => j !== i)).sort((x, y) => score(pts[y]) - score(pts[x]));
    const five = [i].concat(rest.slice(0, 4)).sort((x, y) => x - y).map((j) => names[j]);
    const swap = level === 4, head = change ? ["Test 1", "Test 2"] : swap ? [b, a] : [a, b], val = (j) => (swap ? [P[j][1], P[j][0]] : P[j]);
    const rows = range(Math.ceil(n / 2)).map((r) => [2 * r, 2 * r + 1].flatMap((j) => (j < n ? [names[j]].concat(val(j)) : ["", "", ""])));
    const tab = n < 6 ? table(["Name"].concat(head), range(n).map((j) => [names[j]].concat(val(j)))) : table(["Name"].concat(head, "Name", head), rows);
    const F = streu({ xmax: 100, ymax: change ? 40 : 100, lo: change ? -40 : 0, step: grid, pts: G.shuffle(shown), xn: change ? "Test 1" : a, yn: change ? "Change from Test 1 to Test 2" : b });
    const md = cap(NUMW[n] || (n === 12 ? "twelve" : n)) + " " + (change ? "students" : was) + " were given points in two tests. The table shows the points" + (change ? " in both tests. The diagram shows for each student the points in Test 1 and by how much they changed in Test 2" : "; the diagram should show the same results, one point for each person") + ". One of the points has been drawn in the wrong place.\n\n" + tab + "\n\n**Whose point is in the wrong place?**";
    const say = (r) => "(" + r[0] + " | " + minus(r[1], change) + ")";
    const step = inOrder("similarity", md, five, names[i], "Suche den Punkt im Diagramm, zu dem **keine Zeile der Tabelle** passt: Das ist " + say(w) + ". " + (change ? "Eingetragen ist die Änderung, also Test 2 minus Test 1. " : swap ? "Achte darauf, welche Größe auf welcher Achse steht; in der Tabelle ist die Reihenfolge umgekehrt. " : "") + "Umgekehrt fehlt der Punkt von **" + names[i] + "**, er müsste bei " + say(p) + " liegen" + (change ? " (" + P[i][1] + " − " + P[i][0] + " = " + minus(p[1]) + "); eingezeichnet ist das falsche Vorzeichen" : swap ? "; hier sind die beiden Werte vertauscht" : "") + ". Alle anderen Punkte stimmen.",
      { svg: svg(F.w, F.h, F.body, 340, "Scatter diagram, " + (change ? "Test 1 to the right, change upwards" : a + " to the right, " + b + " upwards") + ": points at " + shown.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(say).join(", ")) });
    return probeJede(step, (name, o, m) => {
      const cells = m.md.split("\n").filter((l) => /^\|/.test(l)).slice(2).flatMap((l) => { const c = l.split("|").map((x) => x.trim()).slice(1, -1); return c.length > 3 ? [c.slice(0, 3), c.slice(3)] : [c]; });
      const row = cells.find((c) => c[0] === name).slice(1).map(Number), want = change ? [row[0], row[1] - row[0]] : swap ? [row[1], row[0]] : row;
      return !(m.svg.match(/<circle [^>]*>/g) || []).some((c) => { const x = +/cx="([^"]*)"/.exec(c)[1], y = +/cy="([^"]*)"/.exec(c)[1]; return Math.abs(x - F.X(want[0])) < 1 && Math.abs(y - F.Y(want[1])) < 1; });
    });
  }

  const torte = (v, o) => svg(92, 92, kreis(46, 46, o.labels ? 32 : 44, v, Object.assign({ r2: 40.5, fs: 10 }, o)), 112, "");
  const teile = (v) => { const t = sum(v); return v.map((x) => (100 * x) / t); };
  /** Bars and a pie chart: the same data, or one of them is missing in the pie. */
  function kreisluecke(level, G) {
    const L = G.pick(LISTEN);
    if (level < 3) {
      const n = level + 3, i0 = G.pickN(range(7), n).sort((a, b) => a - b), cats = i0.map((i) => L.c[i]), a = ziehen(G, n - 1, 2, 10, 5), p = G.shuffle(a.concat(100 - sum(a))), T = 20 * G.int(2, 10), v = p.map((x) => (x * T) / 100);
      if (!verschieden(v) || min(p) < 10 || !p.some((x) => x === 50 || x === 25)) return null;
      const order = range(n).sort((a, b) => v[b] - v[a]), rev = v.slice().sort((a, b) => a - b), flip = v.map((x) => rev[n - 1 - rev.indexOf(x)]);
      const wrong = vier(p, [flip, tausche(v, order[0], order[1])].concat(G.shuffle(nachbarn(v).concat([drehe(v, 1), v.map((x, i) => (i === order[1] ? x / 2 : x)), v.map((x, i) => (i === order[0] ? x * 1.6 : x)), v.map(() => 1)]))).map(teile), 9);
      if (!wrong) return null;
      const lab = cats.map((c) => c[0]), opt = (q) => ({ md: "Sectors: " + nenne(cats, q.map(Math.round), "%"), svg: torte(q, { labels: lab }) });
      const md = "The bar chart shows how " + L.wer + " voted when they were asked for their " + L.was + ". In the pie charts only the first letters are given.\n\n**Which pie chart shows the same result?**", k = p.includes(50) ? p.indexOf(50) : p.indexOf(25), sk = K.skala(max(v), 5);
      return probeJede(pickOne("similarity", md, opt(p), wrong.map(opt), "Rechne in **Anteile** um: Zusammen sind es " + sum(v) + " Stimmen. " + cats[k] + " hat " + v[k] + ", das ist genau " + (p[k] > 40 ? "die Hälfte" : "ein Viertel") + ". Danach vergleichst du die Reihenfolge der Größe nach: " + order.map((i) => cats[i] + " " + v[i]).join(", ") + ". Nur ein Kreis passt zu beidem.",
        { svg: balken(v, { cats, max: sk.max, step: sk.step, show: true, title: "Number of " + L.n, h: 150 }), columns: 2 }), (md2) => { const q = zahlen(md2), t = sum(v); return v.every((x, i) => Math.abs(q[i] * t - 100 * x) <= 0.51 * t); });
    }
    if (level === 3) {
      const cats = G.pickN(L.c, 5).sort(), v = ziehen(G, 5, 1, 8, 20); if (!verschieden(v)) return null;
      const half = (w, tol) => { const t = sum(w), n = w.length; return range(n).some((i) => Math.abs((w[i] + w[(i + 1) % n]) / t - 0.5) < tol || Math.abs(w[i] / t - 0.5) < tol); }, ohne = (i) => v.filter((_, j) => j !== i);
      const hit = range(5).filter((i) => half(ohne(i), 1e-9)); if (hit.length !== 1 || range(5).some((i) => i !== hit[0] && half(ohne(i), 0.035))) return null;
      const k = hit[0], w = ohne(k), t = sum(w), names = cats.filter((_, j) => j !== k), i = range(4).find((j) => w[j] * 2 === t), j = range(4).find((x) => (w[x] + w[(x + 1) % 4]) * 2 === t);
      const why = i != null ? "Ein Sektor füllt genau die Hälfte. Ohne " + cats[k] + " bleiben " + t + " Stimmen, und " + names[i] + " hat " + w[i] : "Zwei benachbarte Sektoren füllen zusammen genau die Hälfte. Ohne " + cats[k] + " bleiben " + t + " Stimmen, und " + names[j] + " und " + names[(j + 1) % 4] + " haben zusammen " + (w[j] + w[(j + 1) % 4]);
      const md = "The bar chart shows how " + L.wer + " voted when they were asked for their " + L.was + ". Somebody has made a pie chart of the result, with the sectors in the same order as the bars, but has forgotten one of the five. The names are missing as well.\n\n**Which " + L.was.split(" ")[1] + " is not in the pie chart?**";
      const pic = kreis(150, 62, 54, w, { from: G.int(0, 11) / 12 });
      return probeJede(inOrder("similarity", md, cats, cats[k], "Suche im Kreis etwas **Auffälliges**, das du nachrechnen kannst. " + why + ", also genau die Hälfte. Lässt man eine andere Sorte weg, geht das nicht auf. Es fehlt **" + cats[k] + "**.",
        { svg: balken(v, { cats, max: 20 * Math.ceil(max(v) / 20), step: 20, title: "Number of " + L.n, h: 160 }) + svg(W, 124, pic, 340, "Pie chart with four sectors, clockwise: " + teile(w).map((x) => Math.round(x) + "%").join(", ")) }),
      (name, o, m) => { const q = zahlen(/clockwise: ([^"]*)"/.exec(m.svg)[1]), u = v.filter((_, x) => cats[x] !== name), s = sum(u); return u.every((x, y) => Math.abs((100 * x) / s - q[y]) <= 0.51); });
    }
    if (level === 4) {
      const cats = G.pickN(L.c, 6).sort(), p = ziehen(G, 4, 2, 10, 5), T = G.pick([40, 60, 80, 120, 160, 200]); if (sum(p) !== 100 || !verschieden(p)) return null;
      const four = p.map((x) => (x * T) / 100), more = [G.int(2, 45) * (T > 100 ? 2 : 1), G.int(2, 45) * (T > 100 ? 2 : 1)], v = G.shuffle(four.concat(more));
      if (four.some((x) => x !== Math.round(x)) || !verschieden(v) || max(v) > 100) return null;
      const pairs = range(6).flatMap((a) => range(6).filter((b) => b > a).map((b) => [a, b])), key = (a) => a.slice().sort((x, y) => x - y).join(), rest = ([a, b]) => v.filter((_, i) => i !== a && i !== b), fits = (q) => { const r = rest(q), t = sum(r); return r.every((x) => p.some((y) => Math.abs((100 * x) / t - y) < 0.8)); };
      const ok = pairs.filter(fits); if (ok.length !== 1 || !more.includes(v[ok[0][0]]) || !more.includes(v[ok[0][1]])) return null;
      const k = ok[0], say = ([a, b]) => cats[a] + " and " + cats[b], wrong = G.shuffle(pairs.filter((q) => key(q) !== key(k) && q.some((x) => k.includes(x)))).slice(0, 3).concat(G.shuffle(pairs.filter((q) => !q.some((x) => k.includes(x)))).slice(0, 1));
      const w = rest(k), pr = teile(w).map(Math.round), t = sum(w), small = w.indexOf(min(w)), five = [k].concat(wrong).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const md = "The bar chart shows how " + L.wer + " voted when they were asked for their " + L.was + ". For the pie chart two of the six " + L.pl + " were left out, and the percentages were worked out from the votes for the other four. The names are missing.\n\n**Which two " + L.pl + " were left out?**";
      return probeJede(inOrder("similarity", md, five.map(say), say(k), "Die Prozente beziehen sich nur auf die **übrigen vier**, deshalb zählen die Verhältnisse. " + list(pr.slice().sort((a, b) => a - b).map((x) => x + " %"), "und") + " verhalten sich wie " + w.slice().sort((a, b) => a - b).join(" : ") + ". Zusammen sind das " + t + " Stimmen, und " + w[small] + " von " + t + " sind " + pr[small] + " %. Übrig bleiben **" + cats[k[0]] + "** (" + v[k[0]] + ") und **" + cats[k[1]] + "** (" + v[k[1]] + ").",
        { svg: balken(v, { cats: cats.map((c) => c.slice(0, 8)), max: 20 * Math.ceil(max(v) / 20), step: 20, title: "Number of " + L.n, h: 150, show: true }) + svg(W, 134, kreis(150, 67, 48, w, { labels: pr.map((x) => x + "%"), r2: 61, from: G.int(0, 11) / 12 }), 340, "Pie chart, clockwise: " + pr.map((x) => x + "%").join(", ")) }),
      (name, o, m) => { const q = zahlen(/Pie chart, clockwise: ([^"]*)"/.exec(m.svg)[1]).sort((a, b) => a - b), u = v.filter((_, i) => !name.split(" and ").includes(cats[i])), s = sum(u), r = u.map((x) => (100 * x) / s).sort((a, b) => a - b); return r.every((x, i) => Math.abs(x - q[i]) < 0.8); });
    }
    const names = G.pickN(NAMEN, 5).sort(), v = ziehen(G, 5, 1, 7, 20), rank = (a) => a.map((x) => a.filter((y) => y < x).length).join(""); if (!verschieden(v)) return null;
    const all = range(5).map((i) => v.filter((_, j) => j !== i)), forms = all.map(rank), shift = (a) => teile(a);
    const cand = G.shuffle(all.flatMap((a) => perms(range(4)).map((o) => o.map((i) => a[i])))).filter((a) => !forms.includes(rank(a)) && all.some((b) => a.filter((x, i) => x !== b[i]).length === 2));
    if (!cand.length || all.some((a) => { const s = shift(a).sort((x, y) => x - y); return s.slice(1).some((x, i) => x - s[i] < 4.5); })) return null;
    const bad = cand[0], b = shift(bad); if (all.some((a) => weit(shift(a), b) < 8)) return null;
    const four = G.pickN(range(5), 4); if (four.some((i) => four.some((j) => j > i && weit(shift(all[i]), shift(all[j])) < 7))) return null;
    const opt = (a, why) => ({ md: "Sectors clockwise from the top: " + shift(a).map((x) => Math.round(x) + "%").join(", "), svg: torte(a, {}), why }), word4 = (r) => r.split("").map((x) => "kleinster zweitkleinster drittkleinster größter".split(" ")[+x]).join(", ");
    const md = "Five friends have played a game. The bar chart shows their points. Afterwards each of them draws a pie chart that shows the points of the **other four** players. All of them begin at the top and go clockwise, in the order of the bar chart. Four of the pie charts below were made in this way.\n\n**Which one was not drawn by any of the five friends?**";
    return probeJede(pickOne("similarity", md, opt(bad), four.map((i) => opt(all[i], "Dieses Diagramm ist von " + names[i] + ": die anderen vier haben " + all[i].join(", ") + " Punkte.")), "Winkel messen ist nicht nötig, die **Reihenfolge der Größen** genügt. Lässt man jeweils eine Person weg, entstehen im Uhrzeigersinn diese Muster: " + names.map((x, i) => "ohne " + x + " " + all[i].join(" · ")).join("; ") + ". Im gesuchten Kreis ist die Folge dagegen: " + word4(rank(bad)) + ". Das passt zu keinem der fünf.",
      { svg: balken(v, { cats: names, max: 20 * Math.ceil(max(v) / 20), step: 20, title: "Points", h: 150 }), columns: 2 }), (md2) => { const q = zahlen(md2); return !range(5).some((i) => { const u = v.filter((_, j) => j !== i), s = sum(u); return u.every((x, y) => Math.abs((100 * x) / s - q[y]) <= 0.51); }); });
  }

  const LADEN = [["A bakery", ["Buns", "Cakes", "Pies", "Rolls", "Tarts"]], ["A bookshop", ["Atlases", "Comics", "Diaries", "Guides", "Novels"]], ["A garden shop", ["Cacti", "Herbs", "Palms", "Roses", "Tulips"]], ["A toy shop", ["Balls", "Dolls", "Games", "Kites", "Trains"]]];
  /** Two charts, before and after: what was sold? */
  function bestand(level, G) {
    const [shop, all] = G.pick(LADEN), n = level < 2 ? 3 : level < 3 ? 4 : 5, cats = G.pickN(all, n).sort(), ini = cats.map((c) => c[0]), low = cats.map((c) => c.toLowerCase());
    if (level < 5) {
      const a = ziehen(G, n, 3, 8, 5), del = range(n).map(() => 0); let b = a.map((x) => 5 * G.int(0, x / 5 - 1));
      if (level === 4) { const [i, j] = G.pickN(range(n), 2); del[i] = 5 * G.int(2, 4); del[j] = 5 * G.int(1, 3); b = a.map((x, k) => 5 * G.int(0, Math.min(8, (x + del[k]) / 5 - 1))); }
      const sold = a.map((x, i) => x + del[i] - b[i]), top = 40; if (max(sold) > 50 || uniq(sold).length < 3 || (level < 2 && min(b) < 5) || uniq(a).length < 3) return null;
      const two = balken(a, { cats, max: top, step: level < 3 ? 10 : 5, show: level < 3, title: "In the morning", h: level < 3 ? 120 : 150 }) + balken(b, { cats, max: top, step: level < 3 ? 10 : 5, show: level < 3, title: "In the evening", h: level < 3 ? 120 : 150, fill: FARBE[1] });
      const top2 = max(sold) > 40 ? 50 : 40, still = a.map((x, i) => Math.abs(x - b[i])), wrong = vier(sold, [level === 4 ? still : b, a.map((x, i) => Math.min(top2, x + b[i])), drehe(sold, 1)].concat(G.shuffle(nachbarn(sold).concat([sold.slice().reverse(), level === 4 ? b : a, level === 4 ? a.map((x, i) => Math.abs(x - del[i] - b[i])) : drehe(sold, n - 1)]))), 10, (c) => max(c) <= top2 && min(c) >= 0);
      if (!wrong) return null;
      const opt = (v) => ({ md: "Bars: " + nenne(cats, v), svg: klein(v, { max: top2, step: 10, cats: ini, h: 88 }) }), di = range(n).filter((i) => del[i]);
      const md = shop + " counts its goods in the morning and in the evening. " + (level === 4 ? "At noon " + list(di.map((i) => del[i] + " more " + low[i])) + " were delivered. Nothing was thrown away." : "Nothing was delivered during the day.") + " In the small charts only the first letters are given.\n\n**Which chart shows how many of each were sold?**";
      return probeJede(pickOne("similarity", md, opt(sold), wrong.map(opt), "Für jede Sorte zählt der **Unterschied** der beiden Balken" + (level === 4 ? ", dazu kommt die Lieferung am Mittag: morgens + Lieferung − abends" : "") + ": " + cats.map((c, i) => c + " " + a[i] + (del[i] ? " + " + del[i] : "") + " − " + b[i] + " = " + sold[i]).join(", ") + ". Beginne mit der auffälligsten Sorte, dann fallen die meisten Bilder schnell weg.",
        { svg: two, columns: 2 }), (md2, o, m) => { const g = (t) => zahlen(new RegExp(t + ": ([^\"]*)\"").exec(m.svg)[1]), A = g("morning"), B = g("evening"), q = zahlen(md2); return cats.every((c, i) => { const d = new RegExp("(\\d+) more " + low[i]).exec(m.md); return q[i] + B[i] === A[i] + (d ? +d[1] : 0); }); });
    }
    // Meister: the share of the stock that was sold, with one delivery
    const base = range(5).map(() => G.pick([20, 40, 50, 60, 80, 100])), p = base.map((s) => (s === 50 || s === 100 ? 10 * G.int(1, 9) : G.pick([25, 50, 75]))), d = G.int(0, 4), dv = 10 * G.int(1, 3), a = base.map((s, i) => (i === d ? s - dv : s)), b = base.map((s, i) => s - (s * p[i]) / 100);
    if (a[d] < 20 || uniq(p).length < 4 || b.some((x) => x % 5) || max(a) > 80 || b[d] >= a[d] || uniq(base).length < 3) return null;
    const ohne = a.map((s, i) => Math.round((100 * (s - b[i])) / s)), wrong = vier(p, [p.map((x) => 100 - x), a.map((s, i) => base[i] - b[i]), ohne].concat(G.shuffle(nachbarn(p).concat([p.slice().reverse(), drehe(p, 1), a.map((s, i) => Math.round((100 * a[i]) / sum(a)))]))), 12, (c) => max(c) <= 100 && min(c) >= 0);
    if (!wrong || Math.abs(ohne[d] - p[d]) < 12) return null;
    const opt = (v) => ({ md: "Bars: " + nenne(cats, v, "%"), svg: klein(v, { max: 100, step: 50, cats: ini, h: 90, show: true, left: 21, top: 12 }) });
    const md = shop + " counts its goods in the morning and in the evening. At noon " + dv + " more " + low[d] + " were delivered. Nothing was thrown away. The manager wants to know how well the different goods are selling, so she works out which **percentage of all the goods that were there during the day** was sold.\n\n**Which chart shows these percentages?**";
    return probeJede(pickOne("similarity", md, opt(p), wrong.map(opt), "Gefragt ist der **Anteil am eigenen Bestand**, nicht die Stückzahl. " + cats.map((c, i) => c + ": " + (base[i] - b[i]) + " von " + base[i] + (i === d ? " (" + a[i] + " + " + dv + ")" : "") + " = " + p[i] + " %").join("; ") + ". Die Lieferung gehört zum Bestand, sonst käme man bei " + cats[d] + " auf " + ohne[d] + " %.",
      { svg: balken(a, { cats, max: 80, step: 10, title: "In the morning", h: 160 }) + balken(b, { cats, max: 80, step: 10, title: "In the evening", h: 160, fill: FARBE[1] }), columns: 2 }), (md2, o, m) => { const g = (t) => zahlen(new RegExp(t + ": ([^\"]*)\"").exec(m.svg)[1]), A = g("morning"), B = g("evening"), q = zahlen(md2); A[d] += zahlen(/At noon (\d+)/.exec(m.md)[0])[0]; return A.every((x, i) => Math.abs(q[i] * x - 100 * (x - B[i])) < 1e-6); });
  }

  // ================================================================ two charts together: averages per head
  const GRUPPEN = [
    { w: "class", pl: "classes", wer: "pupils", einer: "pupil", tat: "collected bottles for a school project", c1: "Bottles collected", c2: "Number of pupils", ding: "bottles", n: ["4A", "4B", "4C", "5A", "5B"], verb: "collected" },
    { w: "village", pl: "villages", wer: "helpers", einer: "helper", tat: "planted trees along the river", c1: "Trees planted", c2: "Number of helpers", ding: "trees", n: ["Ashby", "Brook", "Cliff", "Dale", "Elm"], verb: "planted" },
    { w: "team", pl: "teams", wer: "players", einer: "player", tat: "won points in a quiz", c1: "Points won", c2: "Number of players", ding: "points", n: ["Eagles", "Falcons", "Herons", "Owls", "Swans"], verb: "won" },
    { w: "farm", pl: "farms", wer: "workers", einer: "worker", tat: "packed boxes of apples", c1: "Boxes packed", c2: "Number of workers", ding: "boxes", n: ["Alder", "Birch", "Cedar", "Fir", "Oak"], verb: "packed" },
  ];
  /** Totals in one chart, the number of people in the other: the average per head. */
  function jekopf(level, G) {
    const L = G.pick(GRUPPEN), k = level === 5 || level === 4 || level === 1 ? 4 : 5, at = G.pickN(range(5), k).sort(), cats = at.map((i) => L.n[i]), names = (i) => (L.w === "class" ? "Class " : "") + cats[i];
    const ein = "The " + ["", "", "", "", "four", "five"][k] + " " + L.pl + " " + list(cats) + " " + L.tat + ". ";
    if (level < 4) {
      const ppl = ziehen(G, k, 1, level < 2 ? 5 : 6, 10), avg = ziehen(G, k, 2, level < 3 ? 9 : 10, 1), tot = ppl.map((x, i) => x * avg[i]);
      if (!verschieden(tot) || uniq(ppl).length < 3 || !verschieden(avg) || max(tot) > 400) return null;
      const s1 = K.skala(max(tot), 6), s2 = K.skala(max(ppl), 6), two = balken(tot, { cats, max: s1.max, step: s1.step, show: true, title: L.c1, h: 124, left: 30 }) + balken(ppl, { cats, max: s2.max, step: s2.step, show: true, title: L.c2, h: 118, fill: FARBE[1], left: 30 });
      const lies = (m) => { const g = (t) => zahlen(new RegExp(t + ": ([^\"]*)\"").exec(m.svg)[1].replace(/\b\d[A-Z]\b/g, "")); return [g(L.c1), g(L.c2)]; }, rech = (i) => names(i) + ": " + tot[i] + " : " + ppl[i] + " = " + avg[i];
      if (level === 1) {
        const i = G.int(0, k - 1), md = ein + "The charts show the results and how many " + L.wer + " there were.\n\n**How many " + L.ding + " did each " + L.einer + " in " + (L.w === "team" ? "the " + names(i) + " team" : names(i)) + " " + { collected: "collect", planted: "plant", won: "win", packed: "pack" }[L.verb] + " on average?**";
        return probeWert(num("relevant", md, avg[i], [ppl[i] / 10, avg[(i + 1) % k], avg[(i + 2) % k], avg[i] + 2], str, 1, "Durchschnitt je Kopf heißt **Gesamtzahl geteilt durch Personen**: " + rech(i) + ".", G, { svg: two }), (m) => { const [a, b] = lies(m); return a[i] / b[i]; });
      }
      if (level === 2) {
        const most = G.chance(0.5), top = most ? max(avg) : min(avg), i = avg.indexOf(top), ext = most ? max(tot) : min(tot); if (tot[i] === ext) return null;
        return probeJede(inOrder("relevant", ein + "The charts show the results and how many " + L.wer + " there were.\n\n**" + (L.w === "farm" ? "On" : "In") + " which " + L.w + " was the average number of " + L.ding + " for each " + L.einer + " the " + (most ? "highest" : "lowest") + "?**", range(k).map(names), names(i), "Es zählt nicht die Gesamtzahl, sondern **Gesamtzahl geteilt durch Personen**: " + range(k).map(rech).join("; ") + ". " + (most ? "Am höchsten" : "Am niedrigsten") + " ist **" + names(i) + "**, obwohl dort " + (most ? "nicht am meisten" : "nicht am wenigsten") + " zusammenkam.", { svg: two }),
          (o, x, m) => { const [a, b] = lies(m), j = range(k).find((y) => names(y) === o); return range(k).every((y) => (most ? a[j] * b[y] >= a[y] * b[j] : a[j] * b[y] <= a[y] * b[j])); });
      }
      if (max(avg) - min(avg) < 5) return null;
      const f = (v) => v.map((x) => (10 * x) / max(v)), wrong = vier(avg, [f(tot), f(ppl), f(avg.map((x) => 1 / x)).map((x) => Math.round(2 * x) / 2)].concat(G.shuffle(nachbarn(avg).concat([avg.slice().reverse(), drehe(avg, 1), avg.map((x) => 12 - x)]))).map((c) => c.map((x) => Math.round(2 * x) / 2)), 2.5, (c) => max(c) <= 10 && min(c) > 0);
      if (!wrong) return null;
      const opt = (v) => ({ md: "Bars: " + cats.map((c, i) => c + " = " + v[i]).join(", "), svg: klein(v, { max: 10, step: 5, cats: cats.map((c) => c.slice(0, L.w === "class" ? 2 : 1)), left: 14 }) });
      return probeJede(pickOne("relevant", ein + "The charts show the results and how many " + L.wer + " there were.\n\n**Which chart shows the average number of " + L.ding + " for each " + L.einer + "?**", opt(avg), wrong.map(opt), "Teile für jede Säule **oben durch unten**: " + range(k).map(rech).join("; ") + ". Es genügt meist, den größten und den kleinsten Wert zu bestimmen und dann die Bilder zu vergleichen.", { svg: two, columns: 2 }),
        (md2, x, m) => { const [a, b] = lies(m), q = md2.match(/= [\d.]+/g).map((y) => +y.slice(2)); return a.every((y, i) => Math.abs(q[i] * b[i] - y) < 1e-6); });
    }
    const pie = (p, label, dx) => kreis(75 + dx, 82, 44, p, { labels: p.map((x, i) => x + "%"), r2: 57, fs: 10.5 }) + word(75 + dx, 11, label, font(11, "middle", 600));
    const key = legende(cats.map((c, i) => [names(i), i]), 14, 158, { fs: 10.5 });
    const p2 = anteile(G, 4, 2, 9); if (!p2 || uniq(p2).length < 3) return null;
    if (level === 4) {
      const avg = p2.map(() => G.pick([2, 3, 4, 5, 6, 8])), T = G.pick([20, 40]), tot = p2.map((x, i) => (avg[i] * x * T) / 100); if (!verschieden(avg) || !verschieden(tot) || max(tot) > 100) return null;
      const by = (v) => range(4).sort((x, y) => v[x] - v[y]), say = (o) => o.map(names).join(", "), right = by(avg), cand = [by(tot), by(p2), right.slice().reverse(), by(p2).reverse(), by(tot).reverse()].concat(G.shuffle(range(3).map((i) => tausche(right, i, i + 1)).concat(perms(range(4))))), five = uniq([say(right)].concat(cand.map(say))).slice(0, 5), s = K.skala(max(tot), 5);
      if (say(by(tot)) === say(right)) return null;
      const md = ein + "The bar chart shows the results. The pie chart shows how all the " + L.wer + " are spread over the four " + L.pl + "; how many there are in all is not known.\n\n**What is the order of the four " + L.pl + " by the average for each " + L.einer + ", from the lowest to the highest?**";
      return probeJede(pickOne("relevant", md, five[0], five.slice(1), "Die Gesamtzahl der Personen fehlt, wird aber nicht gebraucht: Zum Ordnen genügt **Ergebnis geteilt durch Prozentanteil**. " + range(4).map((i) => names(i) + ": " + tot[i] + " : " + p2[i] + " = " + de(Math.round((100 * tot[i]) / p2[i]) / 100)).join("; ") + ". Von klein nach groß also: **" + say(right) + "**.",
        { svg: balken(tot, { cats, max: s.max, step: s.step, show: true, title: L.c1, h: 126 }) + svg(W, 138, namenkreis(150, 76, 46, p2, p2.map((x, i) => cats[i] + " " + x + "%")) + word(2, 11, L.c2 + " (share)", font(10, "start", 600)), 340, "Pie chart, share of the " + L.wer + ": " + nenne(cats, p2, "%")) }),
      (o, x, m) => { const q = o.split(", ").map((c) => range(4).find((i) => names(i) === c)); return q.slice(1).every((j, i) => tot[q[i]] * p2[j] < tot[j] * p2[q[i]]); });
    }
    // Meister: both charts show shares only; the average of all is known
    const p1 = anteile(G, 4, 2, 12), A = G.pick([6, 8, 9, 10, 12, 15, 16, 18, 20, 24]); if (!p1 || uniq(p1).length < 3) return null;
    const i = G.int(0, 3), ohne = G.chance(0.6), own = range(4).map((j) => (A * p1[j]) / p2[j]), rest = (A * (100 - p1[i])) / (100 - p2[i]), right = ohne ? rest : own[i]; if (right % 1 || Math.abs(right - A) < 1 || p1[i] === p2[i]) return null;
    const traps = [ohne ? own[i] : rest, (A * (100 - p1[i])) / 100, (A * p2[i]) / p1[i], A, (A * p1[i]) / 100, 2 * A - right, A + (right > A ? -2 : 2)].filter((x) => x % 1 === 0 && x > 0);
    const md = ein + "The left pie chart shows how the " + L.ding + " are spread over the four " + L.pl + ", the right one how the " + L.wer + " are spread. In all four " + L.pl + " together the average was " + A + " " + L.ding + " for each " + L.einer + ".\n\n**What was the average " + (ohne ? "for all the " + L.wer + " who were not in " : "for the " + L.wer + " in ") + (L.w === "team" ? "the " + names(i) + " team" : names(i)) + "?**";
    const q1 = ohne ? 100 - p1[i] : p1[i], q2 = ohne ? 100 - p2[i] : p2[i];
    return probeWert(num("relevant", md, right, traps, str, 1, "Es sind keine Anzahlen gegeben, aber das **Verhältnis der Anteile** genügt. " + (ohne ? "Ohne " + names(i) + " bleiben " + q1 + " % des Ergebnisses und " + q2 + " % der Personen" : names(i) + " hat " + q1 + " % des Ergebnisses mit " + q2 + " % der Personen") + ". Der Durchschnitt ist also " + q1 + "/" + q2 + " des Gesamtdurchschnitts: " + A + " · " + q1 + " : " + q2 + " = **" + right + "**.", G,
      { svg: svg(W, 166, pie(p1, cap(L.ding), 0) + pie(p2, cap(L.wer), 150) + key, 340, "Two pie charts. " + cap(L.ding) + ": " + nenne(cats, p1, "%") + ". " + cap(L.wer) + ": " + nenne(cats, p2, "%")) }),
    // 100 people with the average A: count the things one by one
    (m) => { const all = 100 * A, th = p1.map((x) => (all * x) / 100); let t = 0, n = 0; th.forEach((x, j) => { if (ohne ? j !== i : j === i) { t += x; n += p2[j]; } }); return t / n; });
  }

  // ================================================================ a value and its change
  const VERLAUF = [
    { t: "the price of a melon at a market", y: "Price in pence", f: "price", u: " pence" }, { t: "the number of boats in a harbour", y: "Number of boats", f: "number" },
    { t: "the depth of the water behind a dam", y: "Depth in cm", f: "depth", u: " cm" }, { t: "the number of visitors in a small museum", y: "Number of visitors", f: "number" }, { t: "the number of lambs on a meadow", y: "Number of lambs", f: "number" },
  ];
  const kurve = (v, o) => { const A = achsen({ w: W, h: o.h || 150, max: o.max, step: o.step, cats: o.cats, title: o.title, left: 32, top: o.show ? 30 : 20 }); return svg(W, A.h, A.body + linie(A, v, 0) + (o.show ? v.map((x, i) => word(A.x(i), A.y(x) - 7, x, font(10, "middle", 600))).join("") : ""), 340, o.title + ": " + nenne(o.cats, v)); };
  const kleinLinie = (v, o) => { const A = achsen({ w: 92, h: 80, max: o.max, step: o.step, cats: o.cats, fs: 9.5, left: o.blank ? 2 : 17, right: 1, top: 6, bottom: 14, fmt: o.blank ? () => "" : null }); return svg(92, 80, A.body + linie(A, v, 0, { width: 1.8, r: 2.2 }), 112, ""); };
  /** A line graph and its changes from day to day, and the way back. */
  function aenderungsbild(level, G) {
    const V = G.pick(VERLAUF), n = [0, 4, 5, 6, 5, 6][level], first = G.int(0, 7 - n), cats = T3.slice(first, first + n), c2 = T2.slice(first, first + n), day = (i) => TAGE[first + i];
    if (level < 4) {
      const v = ziehen(G, n, 1, 10, 10), d = v.slice(1).map((x, i) => x - v[i]); if (d.some((x) => !x) || uniq(d.map(Math.abs)).length < n - 2 || max(d.map(Math.abs)) > 60 || min(d) > 0 || max(d) < 0) return null;
      if (level < 3) {
        const top = 60, wrong = vier(d, [d.map((x) => -x), v.slice(1).map((x) => x - v[0]), d.slice().reverse()].concat(G.shuffle(nachbarn(d).concat(range(n - 1).map((i) => d.map((x, j) => (i === j ? -x : x)))))), 20, (c) => max(c.map(Math.abs)) <= top); if (!wrong) return null;
        const opt = (c) => ({ md: "Changes: " + nenne(c2.slice(1), c, "+"), svg: klein(c, { min: -top, max: top, step: 20, cats: c2.slice(1), show: true, h: 100 }) });
        return probeJede(pickOne("similarity", "The graph shows " + V.t + " on " + NUMW[n] + " days.\n\n**Which chart shows by how much the " + V.f + " changed from the day before?**", opt(d), wrong.map(opt), "Die Säulen zeigen den **Unterschied zum Vortag**: Steigt die Linie, geht die Säule nach oben, fällt sie, nach unten. " + d.map((x, i) => cats[i + 1] + ": " + v[i + 1] + " − " + v[i] + " = " + (x > 0 ? "+" : "−") + Math.abs(x)).join("; ") + ". Oft reicht schon die Folge der Richtungen und dann der größte Sprung.",
          { svg: kurve(v, { cats, max: 100, step: level < 2 ? 20 : 10, show: level < 2, title: V.y, h: level < 2 ? 150 : 190 }), columns: 2 }), (md2, o, m) => { const g = zahlen(/aria-label="[^:]*: ([^"]*)"/.exec(m.svg)[1]), q = zahlen(md2); let a = g[0]; return q.every((x, i) => (a += x) === g[i + 1]); });
      }
      const wrong = vier(v, [v.map((x, i) => (i ? Math.abs(d[i - 1]) + 20 : v[0])), v.map((x) => 110 - x)].concat(G.shuffle(range(n - 1).map((i) => { const e = d.slice(); e[i] = -e[i]; let a = v[0]; return [a].concat(e.map((x) => (a += x))); }).concat(range(n - 2).map((i) => { let a = v[0]; return [a].concat(tausche(d, i, i + 1).map((x) => (a += x))); })))), 20, (c) => max(c) <= 100 && min(c) >= 0); if (!wrong) return null;
      const opt = (c) => ({ md: "Line: " + nenne(c2, c), svg: kleinLinie(c, { max: 100, step: 50, cats: c2.map((x, i) => (i % 2 ? "" : x)) }) }), A = achsen({ w: W, h: 164, min: -60, max: 60, step: 20, cats: cats.slice(1), title: "Change from the day before", left: 32, fmt: minus });
      return probeJede(pickOne("similarity", "The chart shows how " + V.t + " changed from one day to the next. On " + day(0) + " the " + V.f + " was " + v[0] + (V.u || "") + ".\n\n**Which graph shows the " + V.f + " on these " + NUMW[n] + " days?**", opt(v), wrong.map(opt), "Rechne vom Anfangswert aus **Tag für Tag weiter**: " + v[0] + d.map((x) => (x > 0 ? " + " : " − ") + Math.abs(x)).join("") + ". Das ergibt nacheinander " + v.join(", ") + ". Eine Säule nach unten heißt, dass der Wert sinkt, auch wenn die nächste Säule länger ist.",
        { svg: svg(W, 164, A.body + delta(A, d, true), 340, "Change from the day before: " + nenne(cats.slice(1), d, "+")), columns: 2 }), (md2, o, m) => { const g = zahlen(/aria-label="[^:]*: ([^"]*)"/.exec(m.svg)[1]), q = zahlen(md2); return q[0] === zahlen(/was (\d+)[^.]*\.\n/.exec(m.md)[1])[0] && g.every((x, i) => q[i + 1] - q[i] === x); });
    }
    const S = level === 4 ? [20, 25, 30, 40, 45, 50, 60, 75, 80, 90, 100] : [20, 25, 30, 32, 36, 40, 45, 48, 50, 60, 64, 72, 75, 80, 90, 96, 100], top = 100, v = [G.pick(S)], p = [];
    while (v.length < n) { const a = v[v.length - 1], next = S.filter((b) => b !== a && (((b - a) * 100) / a) % 5 === 0 && Math.abs(((b - a) * 100) / a) <= 100 && Math.abs(((b - a) * 100) / a) >= 10); if (!next.length) return null; const b = G.pick(next); p.push(((b - a) * 100) / a); v.push(b); }
    if (max(p) < 0 || min(p) > 0 || uniq(p).length < n - 2) return null;
    if (level === 4) {
      const d = v.slice(1).map((x, i) => x - v[i]), neu = d.map((x, i) => Math.round((100 * x) / v[i + 1])), wrong = vier(p, [d, neu].concat(G.shuffle([p.map((x) => -x), v.slice(1).map((x) => Math.round((100 * (x - v[0])) / v[0]))].concat(nachbarn(p)))), 15, (c) => max(c.map(Math.abs)) <= 100 && c.every((x) => x)); if (!wrong || weit(d, p) < 20) return null;
      const lim = max([p].concat(wrong).flat().map(Math.abs)) > 60 ? 100 : 60, opt = (c) => ({ md: "Changes: " + nenne(c2.slice(1), c, "%+"), svg: klein(c, { min: -lim, max: lim, step: lim / 2, cats: c2.slice(1), show: true, h: 100 }) });
      return probeJede(pickOne("similarity", "The graph shows " + V.t + " on " + NUMW[n] + " days.\n\n**Which chart shows by how many per cent the " + V.f + " changed from the day before?**", opt(p), wrong.map(opt), "Prozent bezieht sich immer auf den **Wert vom Vortag**. " + p.map((x, i) => cats[i + 1] + ": " + v[i] + " → " + v[i + 1] + ", also " + (d[i] > 0 ? "+" : "−") + Math.abs(d[i]) + " von " + v[i] + " = " + (x > 0 ? "+" : "−") + Math.abs(x) + " %").join("; ") + ". Eine Falle ist das Bild mit den bloßen Unterschieden, eine andere rechnet mit dem neuen Wert als Grundwert.",
        { svg: kurve(v, { cats, max: 100, step: 20, show: true, title: V.y, h: 160 }), columns: 2 }), (md2, o, m) => { const g = zahlen(/aria-label="[^:]*: ([^"]*)"/.exec(m.svg)[1]), q = zahlen(md2); return q.every((x, i) => Math.abs(g[i] * (100 + x) - 100 * g[i + 1]) < 1e-6); });
    }
    const norm = (c) => c.map((x) => (100 * x) / max(c)), run = (q, mode) => { let a = 100; return [a].concat(q.map((x) => (a = mode ? a + x : (a * (100 + x)) / 100))); }, right = norm(v);
    const wrong = vier(right, [run(p, 1), run(p, 1).map((x, i) => (i < 2 ? x : (x + 100) / 2)), run(p.map((x) => -x))].concat(G.shuffle(range(n - 2).map((i) => run(tausche(p, i, i + 1))).concat(range(n - 1).map((i) => run(p.map((x, j) => (i === j ? -x : x))))))).map((c) => (min(c) > 4 ? norm(c) : null)), 15);
    if (!wrong || min(run(p, 1)) < 5 || weit(norm(run(p, 1)), right) < 15 || wrong.some((c) => c.some((x, i) => i && Math.abs(x - c[i - 1]) < 1e-9))) return null;
    const c3 = c2.map((x, i) => (i % 2 ? "" : x)), opt = (c) => ({ md: "Line, highest point = 100: " + nenne(c2, c.map(Math.round)), svg: kleinLinie(c, { max: 100, step: 25, cats: c3, blank: true }) }), lim = max(p.map(Math.abs)) > 60 ? 100 : 60, A = achsen({ w: W, h: 164, min: -lim, max: lim, step: lim / (lim > 60 ? 4 : 3), cats: cats.slice(1), title: "Change in per cent of the day before", left: 32, fmt: minus });
    return probeJede(pickOne("similarity", "The chart shows by how many per cent " + V.t + " changed from one day to the next. The small graphs show the " + V.f + " itself. There are no numbers on them; every graph begins at zero at the bottom and is drawn so high that it just fits.\n\n**Which graph belongs to the chart?**", opt(right), wrong.map(opt), "Prozente darf man nicht addieren, denn der **Grundwert wechselt jeden Tag**. Setze den ersten Tag auf " + v[0] + " und rechne weiter: " + p.map((x, i) => (x > 0 ? "+" : "−") + Math.abs(x) + " % von " + v[i] + " ergibt " + v[i + 1]).join("; ") + ". Die Linie läuft also wie " + v.join(", ") + ". Achte vor allem darauf, wie der letzte Tag im Vergleich zum ersten liegt.",
      { svg: svg(W, 164, A.body + delta(A, p, true), 340, "Change in per cent of the day before: " + nenne(cats.slice(1), p, "%+")), columns: 2 }), (md2, o, m) => { const g = zahlen(/aria-label="[^:]*: ([^"]*)"/.exec(m.svg)[1]), q = zahlen(md2.split("100: ")[1]); return g.every((x, i) => Math.abs((q[i] * (100 + x)) / 100 - q[i + 1]) <= 1.6); });
  }

  // ================================================================ the same things in several diagrams
  const EIG = { Price: ["more expensive", "cheaper", "most expensive", "cheapest"], Weight: ["heavier", "lighter", "heaviest", "lightest"], Age: ["older", "newer", "oldest", "newest"], Length: ["longer", "shorter", "longest", "shortest"], Speed: ["faster", "slower", "fastest", "slowest"], Height: ["taller", "lower", "tallest", "lowest"], Noise: ["louder", "quieter", "loudest", "quietest"] };
  const DINGE = [["tent", "tents", ["Price", "Weight", "Height", "Age"]], ["boat", "boats", ["Length", "Speed", "Age", "Price"]], ["lorry", "lorries", ["Length", "Weight", "Age", "Height"]], ["drill", "drills", ["Price", "Weight", "Noise", "Age"]], ["scooter", "scooters", ["Price", "Weight", "Speed", "Noise"]], ["tractor", "tractors", ["Price", "Noise", "Speed", "Height"]]];
  /** Which statement about the things is (not) right? Several small scatter diagrams of the same things. */
  function zweiachsen(level, G) {
    const [w, pl, all] = G.pick(DINGE), n = [0, 3, 3, 4, 4, 5][level], ids = "PQRST".slice(0, n).split(""), P = level < 2 ? G.pickN(all, 2) : level === 4 ? G.pickN(all, 3) : G.shuffle(all), lab = level < 4, chain = !lab, val = {};
    for (const p of P) { const r = G.shuffle(range(n)); val[p] = r.map((x) => (x + 0.5 + G.int(-15, 15) / 100) / n); }
    const pairs = level < 2 ? [[P[0], P[1]]] : level < 4 ? [[P[0], P[1]], [P[2], P[3]]] : level === 4 ? [[P[0], P[1]], [P[2], P[1]]] : [[P[0], P[1]], [P[2], P[1]], [P[2], P[3]]];
    const m = pairs.length, cw = m === 1 ? 190 : m === 2 ? 150 : 100, ch = m === 3 ? 112 : m === 1 ? 156 : 142, box = (k) => ({ x0: k * cw + (m === 1 ? 70 : 15), x1: (k + 1) * cw - 5 + (m === 1 ? 50 : 0), y0: 20, y1: ch - 20 });
    let body = ""; const spots = [];
    pairs.forEach(([a, b], k) => {
      const B = box(k), X = (v) => B.x0 + (B.x1 - B.x0 - 8) * v, Y = (v) => B.y1 - (B.y1 - B.y0 - 6) * v, tip = (x, y, dx, dy) => poly([[x, y], [x - 6 * dx + 3 * dy, y - 6 * dy + 3 * dx], [x - 6 * dx - 3 * dy, y - 6 * dy - 3 * dx]], "fill:currentColor;stroke:none");
      body += line(B.x0, B.y1, B.x1, B.y1, 'stroke-width="1.2"') + line(B.x0, B.y1, B.x0, B.y0, 'stroke-width="1.2"') + tip(B.x1, B.y1, 1, 0) + tip(B.x0, B.y0, 0, -1) + word(B.x1, B.y1 + 14, a, font(10.5, "end", 600)) + word(B.x0 - 8, 11, b, font(10.5, "start", 600));
      spots.push(ids.map((_, i) => { const x = X(val[a][i]), y = Y(val[b][i]); body += dot(x, y, 4, "fill:" + FARBE[0]) + (lab ? word(x + 7, y - 4, ids[i], font(11, "start", 600)) : ""); return [f1(x), f1(y)]; }));
    });
    const ext = (p, hi) => { const v = val[p]; return v.indexOf(hi ? max(v) : min(v)); }, sup = (p, hi) => EIG[p][hi ? 2 : 3], comp = (p, hi) => EIG[p][hi ? 0 : 1], pool = [], cross = level < 2 ? null : level < 4 ? [[P[0], P[2]], [P[0], P[3]], [P[1], P[2]], [P[1], P[3]]] : level === 4 ? [[P[0], P[2]]] : [[P[0], P[3]], [P[0], P[2]], [P[1], P[3]]];
    if (level === 1) {
      for (const p of P) for (const hi of [true, false]) for (let i = 0; i < n; i++) pool.push({ t: ids[i] + " is the " + sup(p, hi) + ".", ok: ext(p, hi) === i, k: "s" + p + hi });
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) for (const a of [true, false]) for (const b of [true, false]) pool.push({ t: ids[i] + " is " + comp(P[0], a) + " and " + comp(P[1], b) + " than " + ids[j] + ".", ok: val[P[0]][i] > val[P[0]][j] === a && val[P[1]][i] > val[P[1]][j] === b, k: "c" + min([i, j]) + max([i, j]) });
    } else for (const [p, q] of cross.concat(cross.map((c) => [c[1], c[0]]))) for (const a of [true, false]) for (const b of [true, false]) {
      pool.push({ t: "The " + sup(p, a) + " " + w + " is also the " + sup(q, b) + " one.", ok: ext(p, a) === ext(q, b), k: "s" + p + a + q });
      const i = ext(p, a), j = ext(p, !a); if (level > 2) pool.push({ t: "The " + sup(p, a) + " " + w + " is " + comp(q, b) + " than the " + sup(p, !a) + " one.", ok: val[q][i] > val[q][j] === b, k: "c" + q + min([i, j]) + max([i, j]) });
      if (level > 3) { const v = val[p], o = range(n).sort((x, y) => (a ? v[y] - v[x] : v[x] - v[y]))[1]; pool.push({ t: "The second " + sup(p, a) + " " + w + " is " + comp(q, b) + " than the " + sup(p, a) + " one.", ok: val[q][o] > val[q][i] === b, k: "c" + q + min([o, i]) + max([o, i]) }); }
    }
    const nicht = level > 1 && G.chance(0.5), good = G.shuffle(pool.filter((s) => s.ok !== nicht)), bad = G.shuffle(pool.filter((s) => s.ok === nicht)); if (!good.length) return null;
    const right = good[0], used = [right.k], wrong = []; for (const s of bad) if (!used.includes(s.k)) { used.push(s.k); wrong.push(s); if (wrong.length === 4) break; }
    if (wrong.length < 4) return null;
    const rang = (p) => ids.slice().sort((x, y) => val[p][ids.indexOf(x)] - val[p][ids.indexOf(y)]);
    const md = (lab ? cap(NUMW[n]) + " " + pl + " " + list(ids) + " are compared. " : "A shop compares " + NUMW[n] + " " + pl + ". ") + (m === 1 ? "The diagram shows these " : m === 2 ? "The two diagrams show the same " : "The three diagrams show the same ") + pl + "; each point is one " + w + ". The further to the right or the higher up a point is, the greater is the value." + (chain ? " The points have no names, but an axis with the same word has the same scale wherever it appears." : "") + "\n\n**Which statement is " + (nicht ? "not " : "") + "right?**";
    const order = P.map((p) => p + ": " + (lab ? rang(p) : rang(p).map((x) => "PQRST"[rang(P[1]).indexOf(x)])).join(" < ")).join("; ");
    const step = pickOne("similarity", md, right.t, wrong.map((s) => s.t), (lab ? "Lies für jede Eigenschaft die **Reihenfolge** ab, von klein nach groß. " : "Die Punkte lassen sich über die **gemeinsame Achse** verbinden: Gleiche Höhe oder gleiche Stelle auf der Achse mit demselben Wort bedeutet dasselbe Ding. Nenne die Punkte nach " + P[1] + " von klein nach groß " + "PQRST".slice(0, n).split("").join(", ") + ". Dann gilt von klein nach groß: ") + order + ". Danach prüfst du die Aussagen einzeln. " + (nicht ? "Falsch" : "Richtig") + " ist nur: „" + right.t + "“",
      { svg: svg(W, ch, body, 340, pairs.map(([a, b], k) => "Diagram " + (k + 1) + ", " + a + " to the right, " + b + " upwards: " + ids.map((_, i) => i).sort((x, y) => val[a][x] - val[a][y]).map((i) => (lab ? ids[i] + " " : "") + "(" + Math.round(100 * val[a][i]) + ", " + Math.round(100 * val[b][i]) + ")").join(", ")).join(". ")) });
    // second way: read the order of the points from the drawing, then the words of the statement
    return probeJede(step, (t, o, st) => {
      const c = (st.svg.match(/<circle [^>]*>/g) || []).map((x) => [+/cx="([^"]*)"/.exec(x)[1], +/cy="([^"]*)"/.exec(x)[1]]); if (c.length !== n * m) throw Error("Punkte");
      const part = pairs.map((_, k) => c.slice(k * n, (k + 1) * n)); let rows = part[0].map((q) => ({ [pairs[0][0]]: q[0], [pairs[0][1]]: -q[1] }));
      for (let k = 1; k < m; k++) { const [a, b] = pairs[k], ord = (l, f) => l.slice().sort((x, y) => f(x) - f(y)); if (lab) rows.forEach((r, i) => { r[a] = part[k][i][0]; r[b] = -part[k][i][1]; }); else { const key = rows[0][a] == null ? b : a, sorted = ord(part[k], (q) => (key === b ? -q[1] : q[0])); ord(rows, (r) => r[key]).forEach((r, i) => { if (key === b) r[a] = sorted[i][0]; else r[b] = -sorted[i][1]; }); } }
      const wo = (x) => { for (const p in EIG) { const i = EIG[p].indexOf(x); if (i >= 0 && rows[0][p] != null) return [p, i]; } throw Error("Wort " + x); }, nth = (x, k) => { const [p, i] = wo(x); return rows.slice().sort((r, s) => (i === 2 ? s[p] - r[p] : r[p] - s[p]))[k || 0]; }, is = (r, x, s) => { const [p, i] = wo(x); return i ? r[p] < s[p] : r[p] > s[p]; };
      let g, v; if ((g = /^(\w) is the (.+)\.$/.exec(t))) v = rows[ids.indexOf(g[1])] === nth(g[2]); else if ((g = /^(\w) is (.+) and (.+) than (\w)\.$/.exec(t))) v = is(rows[ids.indexOf(g[1])], g[2], rows[ids.indexOf(g[4])]) && is(rows[ids.indexOf(g[1])], g[3], rows[ids.indexOf(g[4])]);
      else if ((g = /^The (.+) \w+ is also the (.+) one\.$/.exec(t))) v = nth(g[1]) === nth(g[2]); else if ((g = /^The (second )?(.+) \w+ is (.+) than the (.+) one\.$/.exec(t))) v = is(nth(g[2], g[1] ? 1 : 0), g[3], nth(g[4])); else throw Error("Satz " + t);
      return v !== nicht;
    });
  }

  // ================================================================ which chart belongs to the table?
  const ORTE = [
    { s: "how many adults and children came to a cinema", g: "how many guests came to a cinema", a: "Adults", b: "Children", c: ["Mon", "Tue", "Wed", "Thu"] }, { s: "how many single and return tickets a ferry company sold", g: "how many tickets a ferry company sold", a: "Singles", b: "Returns", c: ["Mon", "Tue", "Wed", "Thu"] },
    { s: "how many cups of tea and coffee a café sold", g: "how many hot drinks a café sold", a: "Tea", b: "Coffee", c: ["Mon", "Tue", "Wed", "Thu"] }, { s: "how many books and films a library lent out", g: "how many books a library lent out", a: "Books", b: "Films", c: ["Mon", "Tue", "Wed", "Thu"] }, { s: "how many bikes and helmets a rental shop gave out", g: "how many bikes a rental shop gave out", a: "Bikes", b: "Helmets", c: ["Mon", "Tue", "Wed", "Thu"] },
  ];
  /** A table with two rows and five charts: side by side, stacked, in per cent. */
  function tabellenbild(level, G) {
    const L = G.pick(ORTE), n = level === 1 ? 5 : level === 2 ? 3 : 4, cats = level === 1 ? T3.slice(0, 5) : L.c.slice(0, n), c2 = level === 1 ? T2.slice(0, 5) : T2.slice(0, n), key = [L.a, L.b], keySvg = (t) => svg(W, 18, legende([[L.a, 0], [L.b, 1]], 4, 13, { fs: 11 }), 340, "Key: " + L.a + " red, " + L.b + " blue" + (t || ""));
    const hint = " In the small charts the days are shortened to two letters.";
    if (level === 1) {
      const v = ziehen(G, 5, 1, 8, 5); if (uniq(v).length < 4) return null;
      const wrong = vier(v, G.shuffle(nachbarn(v).concat([v.slice().reverse(), drehe(v, 1), drehe(v, 4), v.map((x) => 45 - x)])), 10); if (!wrong) return null;
      const opt = (c) => ({ md: "Bars: " + nenne(c2, c), svg: klein(c, { max: 40, step: 10, cats: c2 }) });
      return probeJede(pickOne("similarity", "The table shows " + L.g + " from Monday to Friday." + hint + "\n\n" + table(cats, [v]) + "\n\n**Which chart shows the same numbers?**", opt(v), wrong.map(opt), "Suche zuerst den **größten und den kleinsten Wert** und prüfe, an welchem Tag sie stehen: " + nenne(cats, v) + ". Danach vergleichst du nur noch die Bilder, bei denen beides stimmt.", { columns: 2 }), (md2, o, m) => { const row = zahlen(m.md.split("\n").filter((l) => /^\|/.test(l))[2]); return zahlen(md2).join() === row.join(); });
    }
    const flat = (r) => r[0].concat(r[1]), back = (f) => [f.slice(0, n), f.slice(n)], F = (r) => ({ md: key.map((k, i) => k + ": " + nenne(c2, r[i])).join("; ") });
    if (level < 4) {
      const v = [ziehen(G, n, 1, 8, 5), ziehen(G, n, 1, 8, 5)], f = flat(v), tot = v[0].map((x, i) => x + v[1][i]); if (uniq(f).length < n + 1 || v[0].some((x, i) => Math.abs(x - v[1][i]) < 5) || (level === 3 && uniq(tot).length < n - 1)) return null;
      const near = G.shuffle(range(n - 1).flatMap((i) => [flat([tausche(v[0], i, i + 1), v[1]]), flat([v[0], tausche(v[1], i, i + 1)])]).concat(range(n).map((i) => flat([v[0].map((x, j) => (i === j ? v[1][i] : x)), v[1].map((x, j) => (i === j ? v[0][i] : x))]))));
      const wrong = vier(f, [flat([v[1], v[0]])].concat(near), 10); if (!wrong) return null;
      const s = level === 2 ? { max: 40, step: 10 } : K.skala(max([f].concat(wrong).map((q) => max(back(q)[0].map((x, i) => x + back(q)[1][i])))), 4);
      const pic = (q) => { const A = achsen({ w: 92, h: 90, max: s.max, step: s.step, cats: c2, fs: 9.5, left: 17, right: 1, top: 6, bottom: 14 }); return svg(92, 90, A.body + (level === 2 ? gruppen(A, back(q)) : stapel(A, back(q))), 112, ""); }, opt = (q) => Object.assign(F(back(q)), { svg: pic(q) });
      const md = "The table shows " + L.s + " on " + NUMW[n] + " days. " + (level === 3 ? "In the charts the two numbers of each day are drawn on top of each other." : "In the charts each day has two bars.") + "\n\n" + table([""].concat(cats), [[L.a].concat(v[0]), [L.b].concat(v[1])]) + "\n\n**Which chart shows the same numbers?**";
      return probeJede(pickOne("similarity", md, opt(f), wrong.map(opt), level === 2 ? "Vergleiche **Tag für Tag**, welche Säule höher ist: " + cats.map((c, i) => c + " " + v[0][i] + " und " + v[1][i]).join("; ") + ". Achte darauf, welche Farbe zu welcher Zeile gehört." : "Prüfe zwei Dinge: die **ganze Höhe** (die Summe) und die **Grenze** zwischen den Farben (der untere Wert). " + cats.map((c, i) => c + ": Grenze bei " + v[0][i] + ", oben bei " + tot[i]).join("; ") + ". Nur ein Bild passt überall.", { svg: keySvg(), columns: 2 }),
        (md2, o, m) => { const r = m.md.split("\n").filter((l) => /^\|/.test(l)).slice(2).map(zahlen); return zahlen(md2).join() === r[0].concat(r[1]).join(); });
    }
    const T = range(n).map(() => G.pick([20, 30, 40, 50, 60, 80, 100])), p = range(n).map(() => 10 * G.int(1, 9)), a = T.map((t, i) => (t * p[i]) / 100), b = T.map((t, i) => t - a[i]); if (uniq(T).length < 3 || uniq(p).length < 3 || max(a.concat(b)) > 80) return null;
    const A = range(n).map((i) => sum(a.slice(0, i + 1))), B = range(n).map((i) => sum(b.slice(0, i + 1))), kum = A.map((x, i) => Math.round((100 * x) / (x + B[i]))), ofA = a.map((x) => Math.round((100 * x) / sum(a))), big = a.map((x) => Math.min(100, Math.round((100 * x) / max(T))));
    const wrong = vier(p, (level === 5 ? [kum] : [big]).concat(G.shuffle([p.map((x) => 100 - x), ofA, level === 5 ? big : kum].concat(nachbarn(p), range(n).map((i) => p.map((x, j) => (i === j ? 100 - x : x)))))), 14, (c) => min(c) > 4 && max(c) < 96); if (!wrong || (level === 5 && weit(kum, p) < 20)) return null;
    const opt = (q) => { const X = achsen({ w: 92, h: 90, max: 100, step: 50, cats: c2, fs: 9.5, left: 21, right: 1, top: 6, bottom: 14 }); return { md: "Share of " + L.a + ": " + nenne(c2, q, "%"), svg: svg(92, 90, X.body + stapel(X, [q, q.map((x) => 100 - x)], { wide: 0.7 }), 112, "") }; };
    const md = level === 4 ? "The table shows " + L.s + " on four days. In the charts every bar stands for the whole day, 100 per cent.\n\n" + table([""].concat(cats), [[L.a].concat(a), [L.b].concat(b)]) + "\n\n**Which chart shows how each day was made up?**"
      : "The table shows " + L.s + " **from Monday morning until the evening of the day at the top**, so the numbers add up from day to day. In the charts every bar stands for one single day, 100 per cent.\n\n" + table([""].concat(cats), [[L.a].concat(A), [L.b].concat(B)]) + "\n\n**Which chart shows how each single day was made up?**";
    const ex = cats.map((c, i) => c + ": " + a[i] + " von " + T[i] + " = " + p[i] + " %").join("; ");
    return probeJede(pickOne("similarity", md, opt(p), wrong.map(opt), level === 4 ? "Alle Säulen sind gleich hoch, es zählt nur der **Anteil am Tag**. Für " + L.a + ": " + ex + ". Große Zahlen bedeuten also nicht automatisch einen großen Anteil." : "Die Tabelle zählt **fortlaufend**. Zuerst die einzelnen Tage: " + cats.map((c, i) => c + " " + L.a + " " + (i ? A[i] + " − " + A[i - 1] + " = " : "") + a[i] + ", " + L.b + " " + (i ? B[i] + " − " + B[i - 1] + " = " : "") + b[i]).join("; ") + ". Dann der Anteil von " + L.a + " am Tag: " + ex + ".", { svg: keySvg(), columns: 2 }),
      (md2, o, m) => { const r = m.md.split("\n").filter((l) => /^\|/.test(l)).slice(2).map(zahlen), q = zahlen(md2), one = (x, i) => (level === 5 && i ? x[i] - x[i - 1] : x[i]); return q.every((x, i) => Math.abs(x * (one(r[0], i) + one(r[1], i)) - 100 * one(r[0], i)) < 1e-6); });
  }

  // ================================================================ relevant selection: read off what is needed
  /** A grid with numbers on both axes. o: { h, xs: [from, to, step, label every], ys, fx, fy, xn, yn, left } → { X, Y, body, h } */
  function raster(o) {
    const h = o.h || 200, x0 = o.left || 30, x1 = W - 12, y0 = 20, y1 = h - (o.xn ? 31 : 18), [a, b, s, t] = o.xs, [c, d, u, v] = o.ys, X = (x) => x0 + ((x1 - x0) * (x - a)) / (b - a), Y = (y) => y1 - ((y1 - y0) * (y - c)) / (d - c); let body = "";
    for (let x = a; x <= b + 1e-9; x += s) body += line(X(x), y0, X(x), y1, x === a ? 'stroke-width="1.1"' : 'stroke-width="0.6" opacity="0.3"') + ((x - a) % (t || s) ? "" : word(X(x), y1 + 14, (o.fx || str)(x), font(10)));
    for (let y = c; y <= d + 1e-9; y += u) body += line(x0, Y(y), x1, Y(y), y === c ? 'stroke-width="1.1"' : 'stroke-width="0.6" opacity="0.3"') + ((y - c) % (v || u) ? "" : word(x0 - 6, Y(y) + 3.5, (o.fy || str)(y), font(10, "end")));
    return { X, Y, h, body: body + word(2, 10, o.yn, font(10.5, "start", 600)) + (o.xn ? word(x1, h - 3, o.xn, font(10.5, "end", 600)) : "") };
  }
  const aria = (m, t) => new RegExp(t + ": ([^\".;]*)").exec(m.svg)[1];

  const STAPEL = [
    { t: "how many kilograms of paper, glass and metal a school collected", p: ["Paper", "Glass", "Metal"], y: "Kilograms", q: (x) => "kilograms of " + x + " were collected", z: (x) => "kilograms of " + x + " must be collected", art: "", c: MONATE.slice(0, 6), k: M3.slice(0, 6), in: "in", w: "month" },
    { t: "how many minutes a triathlete spent on swimming, running and cycling", p: ["Swimming", "Running", "Cycling"], y: "Minutes", q: (x) => "minutes of " + x + " were done", z: (x) => "minutes of " + x + " must be done", art: "", c: TAGE, k: T3, in: "on", w: "day" },
    { t: "how many bottles of milk, juice and water a kiosk sold", p: ["Milk", "Juice", "Water"], y: "Bottles", q: (x) => "bottles of " + x + " were sold", z: (x) => "bottles of " + x + " must be sold", art: "", c: TAGE, k: T3, in: "on", w: "day" },
    { t: "how many people crossed a river by ferry, by bus and by bike", p: ["Ferry", "Bus", "Bike"], y: "People", q: (x) => "people crossed by " + x, z: (x) => "people must cross by " + x, art: "the ", c: MONATE.slice(3, 9), k: M3.slice(3, 9), in: "in", w: "month" },
  ];
  /** Stacked bars: differences of the edges, totals, shares. */
  function gestapelt(level, G) {
    const L = G.pick(STAPEL), n = level === 4 ? 5 : 4, s0 = G.int(0, L.c.length - n), C = L.c.slice(s0, s0 + n), D = [0, 1, 2].map(() => ziehen(G, n, 1, level === 1 ? 4 : 6, 10)), T = C.map((_, i) => D[0][i] + D[1][i] + D[2][i]), top = max(T); if (top > 120 || uniq(T).length < 3) return null;
    const A = achsen({ w: W, h: 188, max: top, step: 10, cats: L.k.slice(s0, s0 + n), title: L.y, fmt: (v) => (v % 20 ? "" : v) }), pic = svg(W, 208, A.body + stapel(A, D, {}) + legende(L.p.map((x, i) => [x, i]), 28, 203, { fs: 10.5 }), 340, L.p.map((x, i) => x + ": " + nenne(C, D[i])).join("; "));
    const roh = (m) => L.p.map((x) => zahlen(aria(m, x))), was = (j) => L.q(L.p[j].toLowerCase()), teil = (j) => L.art + L.p[j].toLowerCase(), ein = "The chart shows " + L.t + " from " + C[0] + " to " + C[n - 1] + ". ", rand = (j, i) => sum(D.slice(0, j).map((r) => r[i])), les = (j, i) => (j ? (rand(j, i) + D[j][i]) + " − " + rand(j, i) + " = " : "") + D[j][i], ex = { svg: pic };
    if (level === 1) {
      const i = G.int(0, n - 1), j = 1; if (D[j][i] === 10 && G.chance(0.8)) return null;
      return probeWert(num("relevant", ein + "\n\n**How many " + was(j) + " " + L.in + " " + C[i] + "?**", D[j][i], G.shuffle([rand(j + 1, i), rand(j, i), D[2][i], T[i]]), str, 5, "Der mittlere Abschnitt beginnt nicht an der Grundlinie. Es zählt der **Abstand seiner beiden Ränder**: " + les(j, i) + ".", G, ex), (m) => roh(m)[j][i]);
    }
    if (level === 2) {
      const j = G.int(1, 2), [a, b] = G.pickN(range(n), 2), d = D[j][a] - D[j][b]; if (d < 10 || (d === 10 && G.chance(0.7))) return null;
      return probeWert(num("relevant", ein + "\n\n**How many more " + was(j) + " " + L.in + " " + C[a] + " than " + L.in + " " + C[b] + "?**", d, G.shuffle([Math.abs(rand(j + 1, a) - rand(j + 1, b)), Math.abs(rand(j, a) - rand(j, b)), Math.abs(T[a] - T[b]), D[j][a], d + 10]), str, 5, "Lies für beide Säulen die **Höhe des Abschnitts** ab, nicht seinen oberen Rand. " + deu(C[a]) + ": " + les(j, a) + "; " + deu(C[b]) + ": " + les(j, b) + ". Der Unterschied ist " + D[j][a] + " − " + D[j][b] + " = **" + d + "**.", G, ex), (m) => { const r = roh(m); return r[j][a] - r[j][b]; });
    }
    if (level === 3) {
      if (G.chance(0.5)) {
        const j = G.int(1, 2), t = sum(D[j]);
        return probeWert(num("relevant", ein + "\n\n**How many " + was(j) + " altogether in the " + NUMW[n] + " " + L.w + "s?**", t, G.shuffle([sum(range(n).map((i) => rand(j + 1, i))), sum(D[3 - j]), sum(D[0]), t + 10, t - 10]), str, 10, "Vier Abstände ablesen und addieren: " + C.map((c, i) => deu(c) + " " + les(j, i)).join("; ") + ". Zusammen **" + t + "**.", G, ex), (m) => { let r = 0; for (const x of roh(m)[j]) r += x; return r; });
      }
      const j = G.int(0, 2), i = G.int(0, n - 1), p = (100 * D[j][i]) / T[i]; if (p % 5 || T[i] === 100) return null;
      return probeWert(num("relevant", ein + "\n\n**What percentage of the total for " + C[i] + " does " + teil(j) + " make up?**", p, G.shuffle([D[j][i], (100 * rand(j + 1, i)) / T[i], 100 - p, (100 * D[(j + 1) % 3][i]) / T[i], p + 5]), (x) => x + "%", 5, "Der Anteil bezieht sich auf die **ganze Säule**: " + L.p[j] + " " + les(j, i) + ", die Säule reicht bis " + T[i] + ". " + D[j][i] + " von " + T[i] + " sind **" + p + " %**.", G, ex), (m) => { const r = roh(m); return (100 * r[j][i]) / (r[0][i] + r[1][i] + r[2][i]); }, (x) => x + "%");
    }
    if (level === 4) {
      const j = G.int(1, 2), hi = G.chance(0.5), q = C.map((_, i) => D[j][i] / T[i]), o = range(n).sort((a, b) => (hi ? q[b] - q[a] : q[a] - q[b])), k = o[0], ext = hi ? max(D[j]) : min(D[j]); if (Math.abs(q[o[0]] - q[o[1]]) < 0.04 || D[j][k] === ext) return null;
      return probeJede(inOrder("relevant", ein + "\n\n**" + cap(L.in) + " which " + L.w + " did " + teil(j) + " have the " + (hi ? "largest" : "smallest") + " share of the total?**", C, C[k], "Gefragt ist der **Anteil an der Säule**, nicht die Länge des Abschnitts. " + C.map((c, i) => deu(c) + ": " + D[j][i] + " von " + T[i] + " ≈ " + Math.round(100 * q[i]) + " %").join("; ") + ". " + (hi ? "Den längsten" : "Den kürzesten") + " Abschnitt hat " + deu(C[D[j].indexOf(ext)]) + ", " + (hi ? "den größten" : "den kleinsten") + " Anteil aber **" + deu(C[k]) + "**.", ex),
        (c, x, m) => { const r = roh(m), i = C.indexOf(c), t = (y) => r[0][y] + r[1][y] + r[2][y]; return range(n).every((y) => (hi ? r[j][i] * t(y) >= r[j][y] * t(i) : r[j][i] * t(y) <= r[j][y] * t(i))); });
    }
    const j = G.int(0, 2), sj = sum(D[j]), all = sum(T), nx = L.c[s0 + n], T5 = 10 * G.int(5, 12), q = G.pick([20, 25, 30, 40, 50]), need = (q * (all + T5)) / 100 - sj; if (!nx || need % 1 || need < 10 || need > T5 - 5 || Math.abs(need - (q * T5) / 100) < 5) return null;
    return probeWert(num("relevant", ein + "For " + nx + " the total is expected to be " + T5 + ".\n\n**How many " + L.z(L.p[j].toLowerCase()) + " " + L.in + " " + nx + " so that " + teil(j) + " makes up exactly " + q + "% of everything from " + C[0] + " to " + nx + "?**", need, G.shuffle([(q * T5) / 100, (q * all) / 100 - sj, sj - (q * all) / 100, need + 10, need - 10, T5 - need]), str, 5, "Rechne mit der **Gesamtmenge am Ende**, nicht mit den einzelnen Prozenten. Bisher sind es " + T.join(" + ") + " = " + all + ", mit " + deu(nx) + " also " + (all + T5) + ". Davon " + q + " % sind " + (q * (all + T5)) / 100 + ". Schon vorhanden: " + D[j].join(" + ") + " = " + sj + ". Es fehlen **" + need + "**.", G, ex),
      (m) => { const r = roh(m), t = sum(r.flat()) + T5; for (let x = 0; x <= T5; x++) if (100 * (sum(r[j]) + x) === q * t) return x; });
  }

  /** Rain as bars and temperature as a line, with two scales. */
  function klima(level, G) {
    const n = level === 1 ? 6 : 12, s0 = level === 1 ? G.pick([0, 3, 6]) : 0, name = G.pick(["Marlow Bay", "Port Ellis", "Hillgate", "Santa Vela", "Kerren", "Lowmoor"]), M = MONATE.slice(s0, s0 + n), south = G.chance(0.3), base = G.int(11, 17), amp = G.int(7, 11);
    const temp = range(n).map((i) => { const t = base + amp * Math.cos((2 * Math.PI * (i + s0 - (south ? 0 : 6))) / 12) + G.int(-2, 2), f = 5 * Math.floor(t / 5); return f + (t - f < 2.5 ? 2 : 3); }), rain = range(n).map(() => (level === 5 ? 10 * G.int(1, 11) : 20 * G.int(0, 5) + 5 * G.int(1, 3)));
    if (min(temp) < 1 || max(temp) > 29) return null;
    const h = 186, y0 = 24, y1 = h - 18, x0 = 28, x1 = W - 26, bw = (x1 - x0) / n, X = (i) => x0 + bw * (i + 0.5), R = (v) => y1 - ((y1 - y0) * v) / 120, Q = (v) => y1 - ((y1 - y0) * v) / 30; let b = word(2, 11, "Rain in mm (bars)", font(10, "start", 600)) + word(W - 2, 11, "Temperature in °C (line)", font(10, "end", 600));
    for (let k = 0; k <= 6; k++) b += line(x0, R(20 * k), x1, R(20 * k), k ? 'stroke-width="0.6" opacity="0.35"' : 'stroke-width="1.1"') + word(x0 - 4, R(20 * k) + 3.5, 20 * k, font(10, "end")) + word(x1 + 4, R(20 * k) + 3.5, 5 * k, font(10, "start"));
    b += rain.map((v, i) => rect(X(i) - bw * 0.33, R(v), bw * 0.66, y1 - R(v), "fill:" + FARBE[1] + ";fill-opacity:0.75") + word(X(i), h - 5, n > 6 ? M[i][0] : M3[s0 + i], font(10))).join("") + linie({ x: X, y: Q }, temp, 0, { width: 2.2 });
    const ex = { svg: svg(W, h, b, 340, "Climate chart. Rain in mm: " + nenne(M, rain) + ". Temperature in °C: " + nenne(M, temp)) }, roh = (m) => [zahlen(aria(m, "Rain in mm")), zahlen(aria(m, "Temperature in °C"))], ein = "The chart shows the rain and the average temperature in " + name + (n < 12 ? " from " + M[0] + " to " + M[n - 1] : " in the twelve months of a year") + ". ", wo = (f) => range(n).filter(f), sag = (l) => (l.length ? list(l.map((i) => deu(M[i])), "und") : "keiner");
    const c = 5 * G.int(2, 4), r = 20 * G.int(2, 4), cnt = (f) => wo(f).length, ber = { range: { min: 0, max: n } };
    if (level === 1) {
      const T = G.chance(0.5), f = T ? (i) => temp[i] > c : (i) => rain[i] > r, w = cnt(f); if (w < 1 || w > 5) return null;
      return probeWert(num("relevant", ein + "\n\n**In how many of these months was " + (T ? "it warmer than " + c + " °C" : "there more than " + r + " mm of rain") + "?**", w, G.shuffle([n - w, cnt(T ? (i) => rain[i] > r : (i) => temp[i] > c), w + 1, w - 1]), str, 1, (T ? "Die Temperatur ist die **Linie**, ihre Skala steht rechts" : "Der Regen sind die **Säulen**, ihre Skala steht links") + ". Über " + (T ? c + " °C" : r + " mm") + " liegen " + sag(wo(f)) + ", also **" + w + "** Monate.", G, Object.assign(ex, ber)), (m) => { const d = roh(m); let k = 0; for (let i = 0; i < n; i++) if (T ? d[1][i] > c : d[0][i] > r) k++; return k; });
    }
    if (level === 2) {
      const wet = G.chance(0.5), f1a = (i) => temp[i] > c, f2 = (i) => (wet ? rain[i] > r : rain[i] < r), w = cnt((i) => f1a(i) && f2(i)); if (w < 2 || w > 7 || cnt(f1a) - w < 1) return null;
      return probeWert(num("relevant", ein + "\n\n**In how many months was it warmer than " + c + " °C with " + (wet ? "more" : "less") + " than " + r + " mm of rain?**", w, G.shuffle([cnt(f1a), cnt(f2), cnt(f1a) - w, w + 1, w - 1, cnt((i) => temp[i] < c && f2(i))]), str, 1, "Beide Bedingungen müssen **zugleich** gelten. Wärmer als " + c + " °C (Linie, rechte Skala): " + sag(wo(f1a)) + ". Davon mit " + (wet ? "mehr" : "weniger") + " als " + r + " mm (Säulen, linke Skala): " + sag(wo((i) => f1a(i) && f2(i))) + ". Das sind **" + w + "**.", G, Object.assign(ex, ber)), (m) => { const d = roh(m); let k = 0; for (let i = 0; i < n; i++) if (d[1][i] > c && (wet ? d[0][i] > r : d[0][i] < r)) k++; return k; });
    }
    if (level === 3) {
      const up = G.chance(0.5), wet = G.chance(0.5), d = (v, i) => v[i] - v[i - 1]; if (range(11).some((i) => Math.abs(d(rain, i + 1)) < 10 || Math.abs(d(temp, i + 1)) === 1)) return null;
      const f = (i) => i > 0 && (up ? d(temp, i) > 0 : d(temp, i) < 0) && (wet ? d(rain, i) > 0 : d(rain, i) < 0), w = cnt(f), only = cnt((i) => i > 0 && (up ? d(temp, i) > 0 : d(temp, i) < 0)), oth = cnt((i) => i > 0 && (wet ? d(rain, i) > 0 : d(rain, i) < 0)); if (w < 1 || w > 6) return null;
      return probeWert(num("relevant", ein + "\n\n**In how many of the months from February to December was it " + (up ? "warmer" : "colder") + " than in the month before, with " + (wet ? "more" : "less") + " rain than in the month before?**", w, G.shuffle([only, oth, only - w, w + 1, w - 1, w + 2]), str, 1, "Es zählen nur die **Richtungen**: Die Linie muss " + (up ? "steigen" : "fallen") + " und die Säule zugleich " + (wet ? "höher" : "niedriger") + " sein als die davor. Das trifft zu für " + sag(wo(f)) + ", also **" + w + "**-mal. Gleich hohe Punkte der Linie zählen nicht.", G, Object.assign(ex, ber)), (m) => { const q = roh(m), z = (x) => (x > 0) - (x < 0); let k = 0; for (let i = 1; i < n; i++) if (z(q[1][i] - q[1][i - 1]) === (up ? 1 : -1) && z(q[0][i] - q[0][i - 1]) === (wet ? 1 : -1)) k++; return k; });
    }
    if (level === 4) {
      const r2 = 20 * G.int(2, 4), f = (i) => temp[i] > c && temp[i + 1] > c && temp[i + 2] > c && rain[i] > r && rain[i + 2] < r2, warm = range(10).filter((i) => temp[i] > c && temp[i + 1] > c && temp[i + 2] > c), ok = range(10).filter(f); if (ok.length !== 1 || warm.length < 3) return null;
      const k = ok[0], near = (i) => (warm.includes(i) ? 0 : 3) + (rain[i] > r ? 0 : 1) + (rain[i + 2] < r2 ? 0 : 1), five = [k].concat(G.shuffle(range(10).filter((i) => i !== k)).sort((a, b) => near(a) - near(b)).slice(0, 4)).sort((a, b) => a - b);
      const grund = (i) => { const w = [0, 1, 2].find((x) => !(temp[i + x] > c)); return w != null ? "der " + deu(M[i + w]) + " ist zu kalt" : !(rain[i] > r) ? "im " + deu(M[i]) + " regnet es zu wenig" : "im " + deu(M[i + 2]) + " regnet es zu viel"; };
      return probeJede(inOrder("relevant", ein + "A plant needs three months in a row, from sowing to harvest. All three must be warmer than " + c + " °C. In the first of them there must be more than " + r + " mm of rain, in the last less than " + r2 + " mm.\n\n**In which month should the plant be sown?**", five.map((i) => M[i]), M[k], "Prüfe zuerst die **Temperatur**, sie schließt am meisten aus: drei Monate hintereinander über " + c + " °C beginnen nur im " + list(warm.map((i) => deu(M[i])), "oder") + ". Dann der Regen im ersten und im dritten Monat. " + five.filter((i) => i !== k).map((i) => deu(M[i]) + ": " + grund(i)).join("; ") + ". Es bleibt **" + deu(M[k]) + "**.", ex),
        (o, x, m) => { const d = roh(m), i = MONATE.indexOf(o); return [0, 1, 2].every((y) => d[1][i + y] > c) && d[0][i] > r && d[0][i + 2] < r2; });
    }
    const need = 10 * G.int(5, 10), area = G.pick([5, 10, 20]), hot = wo((i) => temp[i] > c), lack = hot.filter((i) => rain[i] < need), mm = sum(lack.map((i) => need - rain[i])), v = mm * area; if (hot.length < 4 || hot.length > 7 || lack.length < 2 || lack.length > 5 || hot.length === lack.length || mm > 260) return null;
    const allm = sum(wo((i) => rain[i] < need).map((i) => need - rain[i])), net = need * hot.length - sum(hot.map((i) => rain[i]));
    return probeWert(num("relevant", ein + "One millimetre of rain brings one litre of water to each square metre of ground. A flower bed of " + area + " square metres needs at least " + need + " mm of rain in every month that is warmer than " + c + " °C. When there is less rain, the gardener brings exactly what is missing; water cannot be kept for later.\n\n**How many litres does the gardener have to bring in the whole year?**", v, [net * area, allm * area, need * lack.length * area, mm, v + 10 * area, v - 10 * area], (x) => x + " litres", 10 * area, "Es zählen nur die Monate, die **warm genug und zugleich zu trocken** sind. Über " + c + " °C: " + sag(hot) + ". Davon unter " + need + " mm: " + lack.map((i) => "im " + deu(M[i]) + " fehlen " + need + " − " + rain[i] + " = " + (need - rain[i])).join("; ") + ". Zusammen " + mm + " mm, auf " + area + " Quadratmetern " + mm + " · " + area + " = **" + v + " Liter**. Ein Überschuss in nassen Monaten hilft nicht.", G, ex),
      (m) => { const d = roh(m); let t = 0; for (let i = 0; i < 12; i++) if (d[1][i] > c) for (let y = d[0][i]; y < need; y += 10) t += 10 * area; return t; }, (x) => x + " litres");
  }

  /** The journey of one or two people as a graph of distance against time. */
  function fahrtbild(level, G) {
    const [A, B] = G.pickN(PEOPLE, 2), bike = G.chance(0.5), u = bike ? 5 : 10, t0 = 60 * G.int(7, 11), H = 30, art = bike ? "cycles" : "drives", ziel = G.pick(["the lake", "the coast", "the castle", "a market", "the airport"]);
    const bild2 = (ways, tEnd, km, extra) => { const F = raster({ h: 206, xs: [t0, tEnd, H, tEnd - t0 > 120 ? 60 : 30], ys: [0, km, u, 2 * u], fx: clock, xn: "Time", yn: "Distance from " + (extra && extra.von ? extra.von : "home") + " in km" }); return svg(W, F.h, F.body + ways.map((w, k) => path(w.map((p) => [F.X(p[0]), F.Y(p[1])]), "stroke:" + FARBE[k] + ";stroke-width:2.4;stroke-linejoin:round" + (k ? ";stroke-dasharray:6 3" : "")) + w.map((p) => dot(F.X(p[0]), F.Y(p[1]), 2.8, "fill:" + FARBE[k])).join("")).join("") + ((extra && extra.t) || []).map(([x, y, s, an]) => word(F.X(x), F.Y(y) - 7, s, font(11, an || "middle", 700))).join(""), 340, "Distance and time. " + ways.map((w, k) => (k ? B : A)[0] + ": " + w.map((p) => p[1] + " km at " + clock(p[0])).join(", ")).join(". ")); };
    const weg = (m, n) => (new RegExp(n + ": ([^\".]*)").exec(m.svg)[1].match(/\d+ km at \d\d:\d\d/g) || []).map((x) => { const q = zahlen(x.replace(":", " ")); return [q[1] * 60 + q[2], q[0]]; });
    const wo = (w, t) => { for (let i = 1; i < w.length; i++) if (t <= w[i][0]) return w[i - 1][1] + ((w[i][1] - w[i - 1][1]) * (t - w[i - 1][0])) / (w[i][0] - w[i - 1][0]); return w[w.length - 1][1]; };
    if (level < 3) {
      const a = H * G.int(1, 3), s = H * G.int(1, 3), b = H * G.int(1, 3), d1 = u * G.int(2, 5), d2 = d1 + u * G.int(1, 5), w = [[t0, 0], [t0 + a, d1], [t0 + a + s, d1], [t0 + a + s + b, d2]], end = t0 + 60 * Math.ceil((a + s + b) / 60);
      const ein = A[0] + " " + art + " from home to " + ziel + " and has one break on the way. The graph shows the journey.\n\n", pic = { svg: bild2([w], end, d2 + (d2 % (2 * u) ? u : 0)) };
      if (level === 1) { if (a === s || s === b) return null; return probeWert(num("relevant", ein + "**How long was the break?**", s, [a, b, a + s, s + H, s + b], K.dur, H, "In der Pause ändert sich die Entfernung nicht, die Linie verläuft dort **waagerecht**: von " + clock(t0 + a) + " bis " + clock(t0 + a + s) + " Uhr, also **" + K.durDe(s) + "**.", G, pic), (m) => { const q = weg(m, A[0]); let t = 0; for (let i = 1; i < q.length; i++) if (q[i][1] === q[i - 1][1]) t += q[i][0] - q[i - 1][0]; return t; }, K.dur); }
      const second = G.chance(0.7), v = second ? ((d2 - d1) * 60) / b : (d1 * 60) / a, v1 = (d1 * 60) / a, v2 = ((d2 - d1) * 60) / b; if (v % 1 || v1 === v2 || v > 120) return null;
      return probeWert(num("relevant", ein + "**How fast was " + A[0] + " on the part " + (second ? "after" : "before") + " the break?**", v, [second ? (d2 * 60) / b : (d2 * 60) / a, second ? v1 : v2, second ? d2 - d1 : d1, (d2 * 60) / (a + s + b), second ? ((d2 - d1) * 60) / (b + s) : (d1 * 60) / (a + s), v + u], (x) => x + " km/h", u, "Geschwindigkeit ist **Weg durch Zeit**, und zwar nur für diesen Abschnitt: von " + (second ? d1 + " km bis " + d2 + " km" : "0 km bis " + d1 + " km") + " in " + K.durDe(second ? b : a) + ". " + (second ? d2 - d1 : d1) + " km in " + K.durDe(second ? b : a) + " sind **" + v + " km/h**.", G, pic), (m) => { const q = weg(m, A[0]), i = second ? 3 : 1; return ((q[i][1] - q[i - 1][1]) / (q[i][0] - q[i - 1][0])) * 60; }, (x) => x + " km/h");
    }
    if (level === 3) {
      const a = H * G.int(1, 3), s = H * G.int(1, 2), b = H * G.int(1, 3), d1 = u * G.int(2, 4), d2 = d1 + u * G.int(1, 4), w = [[t0, 0], [t0 + a, d1], [t0 + a + s, d1], [t0 + a + s + b, d2]], s2 = H * G.int(1, 3), dr = H * G.int(2, 4), z = [[t0 + s2, 0], [t0 + s2 + dr, d2]], end = t0 + 60 * Math.ceil(max([a + s + b, s2 + dr]) / 60); if (end - t0 > 300) return null;
      const t = t0 + H * G.int(2, 6), p = wo(w, t), q = t < z[0][0] ? 0 : wo(z, t); if (t <= z[0][0] || t >= w[3][0] || t >= z[1][0] || p % u || q % u || p === q || (Math.abs(p - q) === u && G.chance(0.75))) return null;
      const d = Math.abs(p - q), pic = { svg: bild2([w, z], end, d2 + (d2 % (2 * u) ? u : 0), { von: "the house", t: [[t0 + a / 2, d1 / 2 + u * 0.4, A[0][0], "end"], [z[0][0] + dr * 0.3, d2 * 0.3 - u * 1.3 < 0 ? d2 * 0.3 : d2 * 0.3 - u * 1.3, B[0][0], "start"]] }) };
      return probeWert(num("relevant", A[0] + " and " + B[0] + " both go from the same house to " + ziel + " along the same road. The graph shows both journeys, " + A[0] + " with the solid line and " + B[0] + " with the broken line.\n\n**How far apart were they at " + clock(t) + "?**", d, G.shuffle([p, q, d + u, d2 - max([p, q]), d - u, p + q]), (x) => x + " km", bike ? 1 : 5, "Gehe auf der Zeitachse zu " + clock(t) + " Uhr und lies **beide Linien an derselben Stelle** ab: " + A[0] + " bei " + p + " km, " + B[0] + " bei " + q + " km. Der senkrechte Abstand ist **" + d + " km**.", G, pic), (m) => Math.abs(wo(weg(m, A[0]), t) - wo(weg(m, B[0]), t)), (x) => x + " km");
    }
    if (level === 4) {
      const a = H * G.int(1, 3), s = H * G.int(1, 2), b = H * G.int(1, 2), s2 = H * G.int(1, 3), c = H * G.int(1, 4), d1 = u * G.int(1, 4), d2 = d1 + u * G.int(1, 4), ts = [0, a, a + s, a + s + b, a + s + b + s2, a + s + b + s2 + c].map((x) => x + t0), w = [0, d1, d1, d2, d2, 0].map((y, i) => [ts[i], y]), end = t0 + 60 * Math.ceil((ts[5] - t0) / 60), mv = a + b + c, all = ts[5] - t0; if (all > 360 || all < 210) return null;
      const v = (2 * d2 * 60) / mv, tr = [(2 * d2 * 60) / all, (d2 * 60) / mv, (d2 * 60) / (a + b), (d2 * 60) / c, Math.round(((d1 * 60) / a + ((d2 - d1) * 60) / b + (d2 * 60) / c) / 3)]; if (v % 1 || tr[0] === v || tr.filter((x) => x % 1 === 0 && x !== v).length < 2) return null;
      return probeWert(num("relevant", A[0] + " " + art + " from home to " + ziel + " and back. The graph shows the journey with all the stops.\n\n**What was " + A[2] + " average speed for the time when " + A[1] + " was actually moving?**", v, tr.concat([v + u / 5, v - u / 5]), (x) => x + " km/h", bike ? 1 : 2, "Der **ganze Weg** ist hin und zurück 2 · " + d2 + " = " + 2 * d2 + " km. Fahrzeit sind nur die schrägen Stücke: " + [a, b, c].map(K.durDe).join(" + ") + " = " + K.durDe(mv) + ". " + 2 * d2 + " km in " + K.durDe(mv) + " sind **" + v + " km/h**. Mit den Pausen gerechnet käme man auf " + de(Math.round(10 * tr[0]) / 10) + ", und Mittelwerte von Geschwindigkeiten darf man nur bei gleichen Zeiten bilden.", G, { svg: bild2([w], end, d2 + (d2 % (2 * u) ? u : 0)) }), (m) => { const q = weg(m, A[0]); let km = 0, t = 0; for (let i = 1; i < q.length; i++) if (q[i][1] !== q[i - 1][1]) { km += Math.abs(q[i][1] - q[i - 1][1]); t += q[i][0] - q[i - 1][0]; } return (km / t) * 60; }, (x) => x + " km/h");
    }
    // Meister: the picture ends before they meet
    const gegen = G.chance(0.5), va = (bike ? 5 : 20) * G.int(2, bike ? 5 : 4), vb = (bike ? 5 : 20) * G.int(2, bike ? 6 : 5), late = H * G.int(1, 2), cut = t0 + 90 + (late === 60 ? 30 : 0); let D, meet;
    if (gegen) { D = u * G.int(6, 16); meet = t0 + (60 * D + vb * late) / (va + vb); } else { if (vb <= va) return null; meet = t0 + (vb * late) / (vb - va); D = (va * (meet - t0)) / 60; }
    if (meet % 5 || meet < cut + 15 || meet > cut + 120) return null;
    const yb = (t) => (gegen ? D - (vb * (t - t0 - late)) / 60 : (vb * (t - t0 - late)) / 60), w = [[t0, 0], [cut, (va * (cut - t0)) / 60]], z = [[t0 + late, gegen ? D : 0], [cut, yb(cut)]]; if ([w[1][1], z[1][1]].some((y) => y % u) || (gegen && z[1][1] <= w[1][1])) return null;
    const top = max([w[1][1], z[0][1], z[1][1]]); if (top > 14 * u || top < 3 * u) return null;
    const P = ["Ashby", "Brook"], md = gegen ? A[0] + " goes from " + P[0] + " to " + P[1] + ", and " + B[0] + " goes from " + P[1] + " to " + P[0] + " along the same road. " : A[0] + " and " + B[0] + " go from " + P[0] + " to the same place along the same road, but " + B[0] + " sets off later. ";
    const falsch = gegen ? [t0 + (60 * D) / (va + vb), t0 + late + (60 * D) / (va + vb), t0 + 30 * Math.round(D / va)] : [t0 + late + (60 * D) / va, t0 + 2 * late, meet + late, meet - late];
    const ra = K.durDe(cut - t0), rb = K.durDe(cut - t0 - late), gap = Math.abs(z[1][1] - w[1][1]);
    return probeWert(num("relevant", md + "The graph shows the beginning of both journeys: " + A[0] + " with the solid line, " + B[0] + " with the broken line. Both go on with the same speed as before.\n\n**When " + (gegen ? "do they meet" : "does " + B[0] + " catch up with " + A[0]) + "?**", meet, falsch.concat([meet + 30, meet - 15, meet + 15]).filter((x) => x > cut), clock, 5, "Lies zuerst beide **Geschwindigkeiten** ab: " + A[0] + " " + w[1][1] + " km in " + ra + ", also " + va + " km/h; " + B[0] + " " + Math.abs(z[1][1] - z[0][1]) + " km in " + rb + ", also " + vb + " km/h. Am Ende des Bildes, um " + clock(cut) + " Uhr, sind sie noch " + gap + " km auseinander. " + (gegen ? "Sie kommen sich mit " + va + " + " + vb + " = " + (va + vb) + " km/h näher" : B[0] + " holt in jeder Stunde " + vb + " − " + va + " = " + (vb - va) + " km auf") + ", das dauert " + K.durDe(meet - cut) + ". Also um **" + clock(meet) + "** Uhr.", G, { range: { min: cut + 5 }, svg: bild2([w, z], cut, top + (top % (2 * u) ? u : 0), { von: P[0] }) }),
      (m) => { const q = weg(m, A[0]), r = weg(m, B[0]), at = (l, t) => l[0][1] + ((l[1][1] - l[0][1]) * (t - l[0][0])) / (l[1][0] - l[0][0]); for (let t = cut; t < cut + 200; t++) if (Math.abs(at(q, t) - at(r, t)) < 1e-6) return t; }, clock);
  }

  /** Prices that rise in steps: one tariff, two tariffs, dividing things among parcels. */
  function stufentarif(level, G) {
    const paket = level > 3, xmax = paket ? 10 : 8, mk = () => { const cuts = paket ? [G.pick([2, 3]), G.pick([5, 6]), G.pick([8, 9]), 10] : G.pick([[1, 2, 4, 6, 8], [1, 3, 5, 8], [2, 3, 5, 8], [1, 2, 3, 5, 8], [2, 4, 6, 8]]); let p = 0; return cuts.map((c) => [c, (p += G.int(1, paket ? 5 : 4) + (p ? 0 : 1))]); }, preis = (T, x) => (T.find((s) => x <= s[0]) || [0, NaN])[1];
    const two = level === 3 || level === 5, T = [mk()].concat(two ? [mk()] : []), top = max(T.flat().map((s) => s[1])); if (top > 14) return null;
    if (two && T[0].some((s, i) => T[1].some((q, k) => s[1] === q[1] && Math.min(s[0], q[0]) > Math.max(i ? T[0][i - 1][0] : 0, k ? T[1][k - 1][0] : 0)))) return null;
    const F = raster({ h: top > 10 ? 216 : 186, xs: [0, xmax, 1, 1], ys: [0, top + (top % 2), 1, 2], fy: (y) => "£" + y, xn: paket ? "Weight in kg" : "Time in hours", yn: "Price", left: 32 });
    const pic = { svg: svg(W, F.h, F.body + T.map((t, k) => t.map((s, i) => { const x0 = F.X(i ? t[i - 1][0] : 0), x1 = F.X(s[0]), y = F.Y(s[1]); return path([[x0, y], [x1, y]], "stroke:" + FARBE[k] + ";stroke-width:3" + (k ? ";stroke-dasharray:6 3" : "")) + dot(x1, y, 3.6, "fill:" + FARBE[k]); }).join("")).join("") + (two ? legende([["A", 0], ["B", 1]], 60, 10, { fs: 11, line: true }) : ""), 340, "Prices in steps. " + T.map((t, k) => (two ? "AB"[k] : "Price") + ": " + t.map((s) => "up to " + s[0] + (paket ? " kg" : " hours") + " £" + s[1]).join(", ")).join(". ")) };
    const lies = (m, k) => (new RegExp((two ? "AB"[k] : "Price") + ": (up to [^\".]*)").exec(m.svg)[1].match(/up to \d+ \w+ £\d+/g) || []).map(zahlen), pf = (x) => "£" + x;
    const [wer, tun] = G.pick([["boats", "hires a boat"], ["bikes", "hires a bike"], ["skates", "hires a pair of skates"], ["canoes", "hires a canoe"], ["tents", "hires a party tent"]]), A = G.pick(PEOPLE), punkt = "The dot at the end of a line belongs to that line. ";
    if (!paket) {
      const mins = 60 * G.int(1, 7) + 15 * G.int(1, 3), h = mins / 60, von = 60 * G.int(8, 12) + 15 * G.int(0, 3), lang = level === 1 ? K.dur(mins) : "from " + clock(von) + " to " + clock(von + mins), p = T.map((t) => preis(t, h)), nx = T[0].map((s) => s[1]), j = nx.indexOf(p[0]), nah = [nx[j - 1], nx[j + 1], nx[j + 2], nx[j - 2]];
      if (von % 60 === 0 && level > 1) return null;
      if (level < 3) return probeWert(num("relevant", "The graph shows what it costs to hire " + wer + " for different times. " + A[0] + " " + tun + " " + (level === 1 ? "for " + lang : lang) + ".\n\n**How much does " + A[1] + " have to pay?**", p[0], nah.concat([Math.round(h) + 1]), pf, 1, (level === 1 ? "" : "Zuerst die **Dauer**: von " + clock(von) + " bis " + clock(von + mins) + " Uhr sind es " + K.durDe(mins) + ". ") + "Suche " + K.durDe(mins) + " auf der Zeitachse, das liegt zwischen " + Math.floor(h) + " und " + (Math.floor(h) + 1) + " Stunden, und gehe senkrecht nach oben bis zur Stufe: **£" + p[0] + "**.", G, pic), (m) => { let q; for (const [c, y] of lies(m, 0).slice().reverse()) if (c * 60 >= mins) q = y; return q; }, pf);
      const d = Math.abs(p[0] - p[1]); if (!d || (d === 1 && G.chance(0.8))) return null;
      return probeWert(num("relevant", "The graph shows what two shops, A and B, charge for the hire of " + wer + ". " + A[0] + " " + tun + " " + lang + " and chooses the cheaper shop.\n\n**How much does " + A[1] + " save compared with the other shop?**", d, [d + 1, min(p), max(p), d + 2, d - 1], pf, 1, "Die **Dauer** ist " + K.durDe(mins) + ". Senkrecht darüber liegen zwei Stufen: A mit £" + p[0] + " und B mit £" + p[1] + ". Der Unterschied ist **£" + d + "**.", G, pic), (m) => { const at = (k) => { let q; for (const [c, y] of lies(m, k).slice().reverse()) if (c * 60 >= mins) q = y; return q; }; return Math.abs(at(0) - at(1)); }, pf);
    }
    const n = level === 4 ? 3 : 4, W1 = range(n).map(() => G.int(1, level === 4 ? 6 : 5)), tot = sum(W1), gs = groupings(n), was = G.pick(["vases", "jars of honey", "stone figures", "candles", "tins of paint"]), kost = (g) => { let c = 0; for (const x of g) { const w = sum(x.map((i) => W1[i])); if (w > 10) return Infinity; c += min(T.map((t) => preis(t, w))); } return c; };
    const all = gs.map((g) => [kost(g), g]).filter((x) => x[0] < Infinity), best = min(all.map((x) => x[0])), G1 = all.filter((x) => x[0] === best), g = G1[0][1], single = kost(range(n).map((i) => [i])), one = tot <= 10 ? kost([range(n)]) : null, other = uniq(all.map((x) => x[0])).filter((x) => x !== best).sort((a, b) => a - b); if (g.length === n || g.length === 1 || single === best || one === best || other.length < 3) return null;
    const firm = g.map((x) => T.map((t) => preis(t, sum(x.map((i) => W1[i]))))), only = two ? T.map((t) => min(gs.map((q) => sum(q.map((x) => { const w = sum(x.map((i) => W1[i])); return w > 10 ? 1e6 : preis(t, w); }))))) : []; if (two && min(only) === best) return null;
    const teil = (x, k) => list(x.map((i) => W1[i] + " kg"), "und") + (x.length > 1 ? " zusammen " + sum(x.map((i) => W1[i])) + " kg" : "") + (two ? " mit " + (firm[k][0] <= firm[k][1] ? "A" : "B") : "") + " £" + min(firm[k]);
    return probeWert(num("relevant", (two ? "Two parcel services, A and B, charge the prices shown in the graph for one parcel. " : "The graph shows what a parcel service charges for one parcel. ") + punkt + "No parcel may weigh more than 10 kg. " + A[0] + " wants to send " + NUMW[n] + " " + was + " of " + list(W1.map((w) => w + " kg")) + " to the same address. " + cap(A[1]) + " can put several of them into one parcel" + (two ? ", and can use both services" : "") + ".\n\n**What is the lowest price for sending everything?**", best, G.shuffle([one, single].filter(Boolean)).concat(only.filter((x) => x < 1e5), other.slice(0, 3), best - 1), pf, 1, "Achte auf die **Enden der Stufen**: Dort bekommt man am meisten Gewicht für den Preis. Am günstigsten: " + g.map(teil).join("; ") + ". Zusammen **£" + best + "**. " + (one ? "Alles in einem Paket kostet £" + one + ", " : "Alles in einem Paket wäre mit " + tot + " kg zu schwer, ") + "alles einzeln £" + single + (two ? "; mit nur einem der beiden Dienste zahlt man mindestens £" + min(only) : "") + ".", G, pic),
      // second way: put the things one after another into parcels, with the tariff read from the picture
      (m) => { const ts = T.map((_, k) => lies(m, k)), pr = (w) => { let b = Infinity; for (const t of ts) for (const [c, y] of t) if (c >= w && y < b) b = y; return b; }; const go = (i, l) => { if (i === n) return sum(l.map(pr)); let b = go(i + 1, l.concat(W1[i])); for (let k = 0; k < l.length; k++) { const q = l.slice(); q[k] += W1[i]; b = Math.min(b, go(i + 1, q)); } return b; }; return go(0, []); }, pf);
  }

  /** Men on the left, women on the right, one bar for each age group. */
  function alterspyramide(level, G) {
    const n = 7, von = (i) => 10 * i, bis = (i) => 10 * i + 9, u = level < 3 ? 10 : 5, L = ziehen(G, n, 1, 50 / u, u), R = ziehen(G, n, 1, 50 / u, u), [ort, wer] = G.pick([["a sports club", "members"], ["an island", "inhabitants"], ["a choir", "singers"], ["a mountain village", "inhabitants"], ["a garden club", "members"]]);
    const h = 200, mid = W / 2, half = 22, len = mid - half - 6, y0 = 20, rh = (h - y0 - 22) / n, sc = (v) => (len * v) / 50; let b = word(mid - half, 12, "Male", font(11, "end", 600)) + word(mid + half, 12, "Female", font(11, "start", 600)) + word(mid, 12, "Age", font(11, "middle", 600));
    for (let v = 0; v <= 50; v += 10) for (const s of [-1, 1]) b += line(mid + s * (half + sc(v)), y0, mid + s * (half + sc(v)), h - 20, v ? 'stroke-width="0.6" opacity="0.32"' : 'stroke-width="1"') + word(mid + s * (half + sc(v)), h - 8, v, font(10));
    range(n).forEach((i) => { const y = h - 20 - rh * (i + 1); b += rect(mid - half - sc(L[i]), y + 2, sc(L[i]), rh - 4, "fill:" + FARBE[1]) + rect(mid + half, y + 2, sc(R[i]), rh - 4, "fill:" + FARBE[0]) + word(mid, y + rh / 2 + 3.5, von(i) + "–" + bis(i), font(10)); });
    const gr = range(n).map((i) => von(i) + "–" + bis(i)), pic = { svg: svg(W, h, b, 340, "Two-sided bar chart by age. Male: " + gr.map((g, i) => "(" + g + ") " + L[i]).join(", ") + ". Female: " + gr.map((g, i) => "(" + g + ") " + R[i]).join(", ")) };
    const roh = (m) => ["Male", "Female"].map((t) => zahlen(aria(m, t).replace(/\([^)]*\)/g, ""))), ein = "The chart shows how many " + wer + " of " + ort + " are in each age group. ", age = (i) => "aged " + von(i) + " to " + bis(i), S = L.map((x, i) => x + R[i]), tot = sum(S), name = (i) => von(i) + " to " + bis(i);
    if (level === 1) {
      const i = G.int(0, n - 1), f = G.chance(0.5), v = f ? R[i] : L[i];
      return probeWert(num("relevant", ein + "\n\n**How many " + (f ? "female " : "male ") + wer + " are " + age(i) + "?**", v, G.shuffle([f ? L[i] : R[i], (f ? R : L)[(i + 1) % n], S[i], v + 10]), str, 10, "Suche die Zeile " + gr[i] + " und nimm die **" + (f ? "rechte" : "linke") + " Seite**. Der Balken reicht bis **" + v + "**. Auf der anderen Seite stünde " + (f ? L[i] : R[i]) + ".", G, pic), (m) => roh(m)[f ? 1 : 0][i]);
    }
    if (level === 2) {
      const all = G.chance(0.5), v = all ? S : L.map((x, i) => Math.abs(x - R[i])), o = range(n).sort((a, b2) => v[b2] - v[a]), k = o[0]; if (v[o[0]] === v[o[1]] || (all ? max(L) === L[k] && max(R) === R[k] : false)) return null;
      const five = [k].concat(G.shuffle(uniq([o[1], L.indexOf(max(L)), R.indexOf(max(R))].filter((i) => i !== k)).concat(range(n).filter((i) => ![k, o[1], L.indexOf(max(L)), R.indexOf(max(R))].includes(i)))).slice(0, 4)).sort((x, y) => x - y);
      return probeJede(inOrder("relevant", ein + "\n\n**In which age group " + (all ? "are there the most " + wer + ", male and female together" : "is the difference between the numbers of male and female " + wer + " the greatest") + "?**", five.map(name), name(k), "Rechne für jede Zeile **links " + (all ? "plus" : "minus") + " rechts**: " + range(n).map((i) => gr[i] + ": " + (all ? L[i] + " + " + R[i] : max([L[i], R[i]]) + " − " + min([L[i], R[i]])) + " = " + v[i]).join("; ") + ". Am größten ist es bei **" + gr[k] + "**.", pic),
        (x, y, m) => { const [a, c] = roh(m), i = zahlen(x)[0] / 10, w = (j) => (all ? a[j] + c[j] : Math.abs(a[j] - c[j])); return range(n).every((j) => j === i || w(j) < w(i)); });
    }
    if (level === 3) {
      const old = G.chance(0.5), c = G.int(3, 4), z = old ? range(n).filter((i) => i >= c) : range(n).filter((i) => i < c), l = sum(z.map((i) => L[i])), r = sum(z.map((i) => R[i])), d = Math.abs(l - r), f = r > l, x = sum(L) - l, y = sum(R) - r; if (d < 10) return null;
      return probeWert(num("relevant", ein + "\n\n**How many more " + (f ? "female" : "male") + " than " + (f ? "male " : "female ") + wer + " are " + (old ? "aged " + von(c) + " or over" : "younger than " + von(c)) + "?**", d, G.shuffle([Math.abs(sum(L) - sum(R)), Math.abs(x - y), d + 10, d - 5, d + 5, Math.abs(L[c] - R[c])]), str, 5, "Es genügen die **Unterschiede in den " + (old ? "oberen" : "unteren") + " " + ["", "", "", "drei", "vier"][z.length] + " Zeilen**. " + (f ? "Rechts" : "Links") + " mehr als auf der anderen Seite: " + z.map((i) => gr[i] + ": " + ((f ? R[i] - L[i] : L[i] - R[i]) >= 0 ? "+" : "−") + Math.abs(R[i] - L[i])).join("; ") + ". Zusammen **" + d + "** (" + max([l, r]) + " gegen " + min([l, r]) + ").", G, pic), (m) => { const [a, e] = roh(m); let t = 0; for (let i = 0; i < n; i++) if ((i * 10 >= von(c)) === old) t += e[i] - a[i]; return Math.abs(t); });
    }
    if (level === 4) {
      const f = G.chance(0.5), v = f ? R : L, c = G.int(2, 5), part = sum(v.slice(c)), all = sum(v), p = (100 * part) / all; if (p % 5 || p < 10 || p > 80) return null;
      const both = sum(S.slice(c));
      return probeWert(num("relevant", ein + "\n\n**What percentage of the " + (f ? "female " : "male ") + wer + " are aged " + von(c) + " or over?**", p, G.shuffle([(100 * both) / tot, (100 * part) / tot, (100 * part) / both, 100 - p, (100 * sum(v.slice(c + 1))) / all].map((x) => 5 * Math.round(x / 5)).concat([p + 5, p - 5])), (x) => x + "%", 5, "Nur die **" + (f ? "rechte" : "linke") + " Seite** zählt, als Teil und als Ganzes. Ab " + von(c) + ": " + v.slice(c).join(" + ") + " = " + part + ". Alle zusammen: " + v.join(" + ") + " = " + all + ". " + part + " von " + all + " sind **" + p + " %**.", G, pic), (m) => { const q = roh(m)[f ? 1 : 0]; let a = 0, t = 0; q.forEach((x, i) => { t += x; if (von(i) >= von(c)) a += x; }); return (a / t) * 100; }, (x) => x + "%");
    }
    const neu = 5 * G.int(4, 20), c = G.int(3, 5), rest = tot - S[6] + neu, part = sum(S.slice(c - 1, 6)), p = (100 * part) / rest; if (p % 5 || p < 15 || p > 85) return null;
    const r5 = (x) => 5 * Math.round(x / 5);
    return probeWert(num("relevant", ein + "Ten years later all those who were 60 or older have left, and everybody else is still there. The only new " + wer + " are " + neu + " children aged 0 to 9.\n\n**What percentage of the " + wer + " are then aged " + von(c) + " or over?**", p, [r5((100 * sum(S.slice(c))) / tot), r5((100 * sum(S.slice(c, 6))) / rest), r5((100 * part) / (tot - S[6])), r5((100 * part) / (tot + neu)), r5((100 * sum(S.slice(c - 1))) / tot), p + 5, p - 5], (x) => x + "%", 5, "Nach zehn Jahren rückt jede Gruppe **eine Zeile nach oben**. Ab " + von(c) + " sind dann alle, die heute mindestens " + von(c - 1) + " und jünger als 60 sind: " + S.slice(c - 1, 6).join(" + ") + " = " + part + ". Insgesamt sind es dann " + tot + " − " + S[6] + " + " + neu + " = " + rest + ". " + part + " von " + rest + " sind **" + p + " %**.", G, pic),
      // second way: move the groups up one by one
      (m) => { const [a, e] = roh(m), now = a.map((x, i) => x + e[i]), later = [neu].concat(now.slice(0, 6)); let t = 0, q = 0; later.forEach((x, i) => { t += x; if (i >= c) q += x; }); return (q / t) * 100; }, (x) => x + "%");
  }

  // ================================================================ finding procedures: put clues and numbers together
  const ORT5 = [
    { t: "the number of visitors in", w: "place", n: ["the museum", "the zoo", "the pool", "the castle", "the cinema"], y: "Visitors in hundreds" },
    { t: "the number of members of", w: "club", n: ["the chess club", "the choir", "the ski club", "the drama group", "the film club"], y: "Members" },
    { t: "the number of trees on", w: "farm", n: ["Mill Farm", "Oak Farm", "Hill Farm", "West Farm", "Lake Farm"], y: "Trees" },
    { t: "the number of boats in", w: "harbour", n: ["Marlow", "Kerren", "Ellis", "Sandhaven", "Thorpe"], y: "Boats" },
  ];
  /** Lines without names: the clues say which one belongs to what. */
  function linienraetsel(level, G) {
    const L = G.pick(ORT5), n = 5, m = 5, y0 = G.int(2014, 2019), J = range(m).map((i) => y0 + i), names = G.pickN(L.n, n), cut = (s) => s.charAt(0).toUpperCase() + s.slice(1), H = range(m).map(() => G.pickN(range(10), n)), D = range(n).map((d) => H.map((h) => 10 * h[d] + 10));
    // the lines never touch at the years, so that every value and the numbers at the end can be read
    if (D.some((d) => uniq(d).length < 3)) return null;
    // clues: k kind, a and b names (places in the list), i and j years, v value
    const pool = [], real = D, steigt = (d) => d.every((x, i) => !i || x > d[i - 1]), faellt = (d) => d.every((x, i) => !i || x < d[i - 1]);
    const test = (c, line) => { const p = line(c.a), q = c.b != null ? line(c.b) : null; return c.k === "rise" ? steigt(p) : c.k === "fall" ? faellt(p) : c.k === "max" ? p.every((x, i) => i === c.i || x < p[c.i]) : c.k === "min" ? p.every((x, i) => i === c.i || x > p[c.i]) : c.k === "same" ? p[c.i] === p[c.j] : c.k === "double" ? p[c.j] === 2 * p[c.i] : c.k === "more" ? p[m - 1] > p[0] : c.k === "less" ? p[m - 1] < p[0] : c.k === "above" ? p.every((x, i) => x > q[i]) : c.k === "cross" ? p[c.i] > q[c.i] && p[c.j] < q[c.j] : c.k === "twice" ? p[c.i] === 2 * q[c.i] : c.k === "gap" ? p[c.i] - q[c.i] === c.v : false; };
    const text = (c) => { const a = cut(names[c.a]), b = c.b != null ? names[c.b] : ""; return { rise: a + " had more every year than the year before.", fall: a + " had fewer every year than the year before.", max: a + " had its highest number in " + J[c.i] + ".", min: a + " had its lowest number in " + J[c.i] + ".", same: a + " had the same number in " + J[c.i] + " and in " + J[c.j] + ".", double: a + " had twice as many in " + J[c.j] + " as in " + J[c.i] + ".", more: a + " had more in " + J[m - 1] + " than in " + J[0] + ".", less: a + " had fewer in " + J[m - 1] + " than in " + J[0] + ".", above: a + " had more than " + b + " in every year.", cross: a + " had more than " + b + " in " + J[c.i] + ", but fewer in " + J[c.j] + ".", twice: a + " had twice as many as " + b + " in " + J[c.i] + ".", gap: a + " had exactly " + c.v + " more than " + b + " in " + J[c.i] + "." }[c.k]; };
    // "highest in 2019" must not fit half: no line may have its extreme value in that year and in another one
    const klar = (c) => (c.k !== "max" && c.k !== "min") || real.every((d) => { const e = c.k === "max" ? max(d) : min(d); return d[c.i] !== e || d.filter((x) => x === e).length === 1; });
    const add = (c) => { if (klar(c) && test(c, (x) => real[x])) pool.push(c); };
    for (let a = 0; a < n; a++) {
      for (const k of ["rise", "fall", "more", "less"]) add({ k, a });
      for (let i = 0; i < m; i++) { add({ k: "max", a, i }); add({ k: "min", a, i }); for (let j = 0; j < m; j++) { if (i < j) add({ k: "same", a, i, j }); if (i !== j) add({ k: "double", a, i, j }); } }
      for (let b = 0; b < n; b++) if (a !== b) { add({ k: "above", a, b }); for (let i = 0; i < m; i++) { add({ k: "twice", a, b, i }); if (real[a][i] - real[b][i] >= 20) add({ k: "gap", a, b, i, v: real[a][i] - real[b][i] }); for (let j = 0; j < m; j++) if (i !== j) add({ k: "cross", a, b, i, j }); } }
    }
    const P = perms(range(n)), good = (c) => c.ok || (c.ok = P.map((p) => test(c, (x) => real[p[x]]))), fits = (cs) => { const g = cs.map(good); return P.filter((_, i) => g.every((q) => q[i])); }, X = 0, lines = (cs) => uniq(fits(cs).map((p) => p[X])), un = (c) => c.b == null;
    const need = [0, 1, 2, 3, 4, 4][level], allowed = pool.filter((c) => (level < 3 ? un(c) && c.a === X : level < 5 ? true : c.a !== X && c.b !== X)); let cs = null;
    for (let t = 0; t < (level < 4 ? 40 : 250) && !cs; t++) {
      const kinds = {}, set = []; for (const c of G.shuffle(allowed)) { if ((kinds[c.k] || 0) >= 1 && level > 2) continue; if (set.some((s) => s.a === c.a && s.b === c.b)) { if (level > 2) continue; } kinds[c.k] = (kinds[c.k] || 0) + 1; set.push(c); if (set.length === need) break; }
      if (set.length !== need || lines(set).length !== 1) continue;
      if (set.some((_, i) => lines(set.filter((__, j) => j !== i)).length === 1)) continue;
      if (level > 2) { const q = set.filter((c) => !un(c)).length; if (level === 3 ? q !== 1 : q < 2) continue; }
      cs = set;
    }
    if (!cs) return null;
    const nr = G.shuffle(range(n)), A = achsen({ w: W - 14, h: 206, max: 100, step: 10, cats: J, title: L.y, fmt: (v) => (v % 20 ? "" : v), left: 30 });
    // line number k + 1 is the data row nr[k]; the number stands at the right end
    const pic = svg(W, 206, A.body + nr.map((d, k) => linie(A, real[d], k, { width: 2.2 }) + word(A.x(m - 1) + 10, A.y(real[d][m - 1]) + 4, k + 1, font(12.5, "start", 700))).join(""), 340, L.y + ". " + nr.map((d, k) => "Line " + (k + 1) + ": " + nenne(J, real[d])).join("; "));
    const zeile = (d) => nr.indexOf(d) + 1, ans = zeile(X), opts = range(5).map((k) => "Line " + (k + 1));
    // working: with each clue the possible lines get fewer
    const einzeln = (c) => { if (un(c)) { const l = uniq(fits([c]).map((p) => p[c.a])).map(zeile).sort(); return { n: l.length, t: "„" + text(c) + "“ passt " + (l.length > 1 ? "zu Linie " + list(l, "oder") : "nur zu Linie " + l[0]) }; } const l = uniq(fits([c]).map((p) => zeile(p[c.a]) + " und " + zeile(p[c.b]))).sort(); return { n: l.length, t: "„" + text(c) + "“ passt " + (l.length > 5 ? "zu " + l.length + " Paaren von Linien, der Hinweis hilft erst am Schluss" : (l.length > 1 ? "zu den Linien " : "nur zu den Linien ") + list(l.map((x) => x + " (in dieser Reihenfolge)"), "oder").replace(/ \(in dieser Reihenfolge\)(?=.*Reihenfolge)/g, "")) }; };
    const steps = cs.map(einzeln).sort((a, b) => a.n - b.n).map((x) => x.t), sol = fits(cs)[0], rest = range(n).filter((x) => x !== X && uniq(fits(cs).map((p) => p[x])).length === 1).map((x) => cut(names[x]) + ": Linie " + zeile(sol[x]));
    const md = "The graph shows " + L.t + " " + list(G.shuffle(names)) + " from " + J[0] + " to " + J[m - 1] + ", but the names of the lines are missing. This much is known:\n\n" + cs.map((c) => "- " + text(c)).join("\n") + "\n\n**Which line belongs to " + names[X] + "?**";
    return probeJede(inOrder("procedures", md, opts, "Line " + ans, (level < 3 ? "Prüfe die Linien am **auffälligsten Hinweis** zuerst. " : level < 5 ? "Beginne mit dem Hinweis, der die **wenigsten Linien** zulässt, und streiche dann. " : "Über „" + names[X] + "“ sagt kein Hinweis etwas. Man ordnet also die **anderen** zu und nimmt, was übrig bleibt. ") + steps.join("; ") + "." + (level > 2 ? " Alles zusammen geht nur so auf: " + rest.concat(cut(names[X]) + ": Linie " + ans).join(", ") + "." : "") + " Gesucht ist also **Linie " + ans + "**.", { svg: pic }),
      // second way: read clues and lines again from the finished task and try every assignment
      (o, x, st) => {
        const val = range(n).map((k) => zahlen(new RegExp("Line " + (k + 1) + ": ([^\";]*)").exec(st.svg)[1]).filter((_, i) => i % 2)), cl = st.md.split("\n").filter((l) => /^- /.test(l)).map((l) => l.slice(2, -1)), lo = names.map((s) => s.toLowerCase());
        const wahr = (s, p) => {
          const t = s.toLowerCase(), a = lo.findIndex((q) => t.startsWith(q + " had")), b = lo.findIndex((q, i) => i !== a && t.includes(q)), u = val[p[a]], v = b < 0 ? null : val[p[b]], ys = (t.match(/20\d\d/g) || []).map((q) => +q - J[0]);
          if (/every year than the year before/.test(t)) return range(m - 1).every((i) => (/fewer/.test(t) ? u[i + 1] < u[i] : u[i + 1] > u[i]));
          if (/highest/.test(t)) return max(u) === u[ys[0]] && u.filter((q) => q === max(u)).length === 1; if (/lowest/.test(t)) return min(u) === u[ys[0]] && u.filter((q) => q === min(u)).length === 1;
          if (/same number/.test(t)) return u[ys[0]] === u[ys[1]]; if (/in every year/.test(t)) return u.every((q, i) => q > v[i]);
          if (/twice/.test(t)) return v ? u[ys[0]] / v[ys[0]] === 2 : u[ys[0]] / u[ys[1]] === 2; if (/exactly/.test(t)) return u[ys[0]] - v[ys[0]] === +/exactly (\d+)/.exec(t)[1];
          if (/but fewer/.test(t)) return u[ys[0]] > v[ys[0]] && u[ys[1]] < v[ys[1]]; return /fewer/.test(t) ? u[ys[0]] < u[ys[1]] : u[ys[0]] > u[ys[1]];
        };
        const can = uniq(perms(range(n)).filter((p) => cl.every((s) => wahr(s, p))).map((p) => p[X])); return can.length === 1 && o === "Line " + (can[0] + 1);
      });
  }

  /** Solves linear equations with whole numbers: rows [coefficients …, right side]. Gives the value of unknown t, or null when it is not fixed. */
  function loese(rows, k, t) {
    const M = rows.map((r) => r.slice()); let r = 0; const piv = [];
    for (let c = 0; c < k && r < M.length; c++) { const p = range(M.length).slice(r).sort((a, b) => Math.abs(M[b][c]) - Math.abs(M[a][c]))[0]; if (Math.abs(M[p][c]) < 1e-9) continue; [M[r], M[p]] = [M[p], M[r]]; M[r] = M[r].map((x) => x / M[r][c]); for (let i = 0; i < M.length; i++) if (i !== r) { const f = M[i][c]; if (f) M[i] = M[i].map((x, j) => x - f * M[r][j]); } piv.push(c); r++; }
    const i = piv.indexOf(t); if (i < 0 || range(k).some((c) => c !== t && Math.abs(M[i][c]) > 1e-9)) return null; return Math.round(M[i][k] * 1e6) / 1e6;
  }
  const FLECK = [
    { z: ["Year 7", "Year 8", "Year 9"], s: ["Art", "Music", "Drama"], t: (l) => "how many pupils of three years have chosen " + list(l, "or"), y: "Pupils in each year", be: "are", c: (s) => "pupils with " + s.toLowerCase(), wo: (z) => " in " + z, sp: (n, s) => "In all three years together " + n + " pupils have chosen " + s + "." },
    { z: ["Monday", "Tuesday", "Wednesday"], s: ["Bus", "Tram", "Ferry"], t: (l) => "how many tickets for the " + list(l) + " were sold on three days", y: "Tickets on each day", be: "were", c: (s) => s.toLowerCase() + " tickets", wo: (z) => " on " + z, sp: (n, s) => "On all three days together " + n + " tickets for the " + s + " were sold." },
    { z: ["North", "South", "East"], s: ["Cats", "Dogs", "Birds"], t: (l) => "how many " + list(l) + " live in three parts of a town", y: "Animals in each part", be: "are", c: (s) => s.toLowerCase(), wo: (z) => " in the " + z, sp: (n, s) => "In all three parts together there are " + n + " " + s + "." },
    { z: ["May", "June", "July"], s: ["Tents", "Vans", "Huts"], t: (l) => "how many " + list(l) + " a camp site let in three months", y: "Tents, vans and huts in each month", be: "were", c: (s) => s.toLowerCase(), wo: (z) => " in " + z, sp: (n, s) => "In all three months together " + n + " " + s + " were let." },
  ];
  /** A table with ink on it; the totals of the rows are in a small chart, the rest is in the text. */
  function luecken(level, G) {
    const L = G.pick(FLECK), R = 3, C = level < 3 ? 2 : 3, s = L.s.slice(0, C), M = range(R).map(() => ziehen(G, C, 1, level < 2 ? 8 : 12, level < 2 ? 5 : 3)), cells = R * C, at = (r, c) => r * C + c, flat = M.flat(); if (uniq(flat).length < cells - 2) return null;
    const rowT = M.map(sum), colT = range(C).map((c) => sum(M.map((r) => r[c]))); if (!verschieden(rowT) || max(rowT) > 100) return null;
    const hidden = G.pickN(range(cells), [0, 2, 3, 5, 5, 6][level]).sort((a, b) => a - b), t = G.pick(hidden), k = hidden.length, idx = (x) => hidden.indexOf(x), gl = [];
    const eq = (list1, total, txt) => { const row = hidden.map(() => 0); let v = total; for (const [x, f] of list1) { const i = idx(x); if (i < 0) v -= f * flat[x]; else row[i] += f; } return row.some((x) => x) ? { row: row.concat(v), txt } : null; };
    range(R).forEach((r) => gl.push(eq(range(C).map((c) => [at(r, c), 1]), rowT[r], { kind: "row", r })));
    const colsIn = level < 2 ? [] : level === 2 ? [G.int(0, C - 1)] : G.pickN(range(C), level === 3 ? 2 : level === 4 ? 1 : 2); colsIn.forEach((c) => gl.push(eq(range(R).map((r) => [at(r, c), 1]), colT[c], { kind: "col", c })));
    const rel = []; if (level > 3) {
      const cand = []; for (const x of hidden) for (const y of hidden) if (x !== y) { for (const f of [2, 3]) if (flat[x] === f * flat[y]) cand.push([x, y, f, 0]); if (flat[x] - flat[y] > 0 && flat[x] - flat[y] <= 12) cand.push([x, y, 1, flat[x] - flat[y]]); if (flat[x] === flat[y] && x < y) cand.push([x, y, 1, 0]); }
      if (!cand.length) return null; const pickR = G.shuffle(cand).sort((a, b) => (b[2] > 1 || b[3] === 0) - (a[2] > 1 || a[3] === 0)).slice(0, 1); for (const [x, y, f, d] of pickR) { rel.push([x, y, f, d]); gl.push(eq([[x, 1], [y, -f]], d, { kind: "rel", x, y, f, d })); }
    }
    const E = gl.filter(Boolean); if (E.length !== gl.length && level > 2) return null;
    // least number of facts that are needed; and can the gaps be filled one after another?
    let least = 99, best = null; for (const u of K.subsets(E.length)) if (u.length && u.length < least && loese(u.map((i) => E[i].row), k, idx(t)) != null) { least = u.length; best = u; } if (!best) return null;
    const know = new Set(), order = []; for (let go = true; go; ) { go = false; for (const e of E) { const un = range(k).filter((i) => e.row[i] && !know.has(i)); if (un.length === 1) { know.add(un[0]); order.push([un[0], e]); go = true; } } }
    const simple = know.has(idx(t)); if (least !== [0, 1, 2, 3, 3, 4][level] || (level < 4) !== simple) return null;
    const val = flat[t], cell = (x) => L.c(s[x % C]) + L.wo(L.z[Math.floor(x / C)]), zwei = (x, y) => (x % C === y % C ? L.wo(L.z[Math.floor(y / C)]).slice(1) : cell(y)), relTxt = ([x, y, f, d]) => "There " + L.be + " " + (f > 1 ? (f === 2 ? "twice" : "three times") + " as many " + cell(x) + " as " + zwei(x, y) + "." : d ? d + " more " + cell(x) + " than " + zwei(x, y) + "." : "as many " + cell(x) + " as " + zwei(x, y) + ".");
    const facts = colsIn.map((c) => L.sp(colT[c], s[c].toLowerCase())).concat(rel.map(relTxt));
    const tab = table([""].concat(s), range(R).map((r) => [L.z[r]].concat(range(C).map((c) => (at(r, c) === t ? "**?**" : hidden.includes(at(r, c)) ? "■" : M[r][c])))));
    const md = "The table shows " + L.t(s.map((x) => x.toLowerCase())) + ". Ink has covered some of the numbers. The chart shows the total of each row." + (facts.length ? "\n\n" + facts.map((x) => "- " + x).join("\n") : "") + "\n\n" + tab + "\n\n**Which number belongs in the place of the question mark?**";
    const sk = K.skala(max(rowT), 5), pic = balken(rowT, { cats: L.z, max: sk.max, step: sk.step, show: true, title: C < 3 && L.s[0] === "Tents" ? "Tents and vans in each month" : L.y, h: 124 });
    const nam = (i) => cell(hidden[i]), rech = (e, i) => { const c = e.txt; if (c.kind === "rel") return nam(i) + " aus dem Vergleich: " + flat[hidden[i]]; const xs = (c.kind === "row" ? range(C).map((q) => at(c.r, q)) : range(R).map((q) => at(q, c.c))).filter((x) => x !== hidden[i]); return (c.kind === "row" ? "Zeile " + L.z[c.r] : "Spalte " + s[c.c]) + ": " + (c.kind === "row" ? rowT[c.r] : colT[c.c]) + xs.map((x) => " − " + flat[x]).join("") + " = " + flat[hidden[i]]; };
    let ex; if (simple) { const use = []; const holen = (i) => { const o = order.find((q) => q[0] === i); if (!o || use.includes(o)) return; range(k).filter((j) => o[1].row[j] && j !== i).forEach(holen); use.push(o); }; holen(idx(t)); ex = "Suche eine Zeile oder Spalte, in der **nur eine Zahl fehlt**, und arbeite dich von dort weiter. " + use.map(([i, e]) => rech(e, i)).join("; ") + "."; }
    else { const [x, y, f, d] = rel[0]; ex = "Keine Zeile lässt sich allein zu Ende rechnen, deshalb verbindet man **zwei Angaben über dieselben Lücken**. Setze „" + cell(y) + "“ = x, dann ist „" + cell(x) + "“ = " + (f > 1 ? f + "x" : d ? "x + " + d : "x") + ". Benutzt werden: " + best.map((i) => { const c = E[i].txt; return c.kind === "row" ? "Zeile " + L.z[c.r] + " mit der Summe " + rowT[c.r] : c.kind === "col" ? "Spalte " + s[c.c] + " mit der Summe " + colT[c.c] : "der Vergleich"; }).join(", ") + ". Das ergibt x = " + flat[y] + ". Vollständig lautet die Tabelle: " + range(R).map((r) => L.z[r] + " " + M[r].join(", ")).join("; ") + "."; }
    const r0 = Math.floor(t / C), c0 = t % C, seen = (r) => sum(range(C).filter((c) => !hidden.includes(at(r, c))).map((c) => M[r][c]));
    return probeWert(num("procedures", md, val, G.shuffle([rowT[r0] - seen(r0), rowT[r0] - val, flat[at(r0, (c0 + 1) % C)], flat[at((r0 + 1) % R, c0)], Math.round(rowT[r0] / C), val + 3, val - 3].filter((x) => x !== val && x < 100)), str, level < 2 ? 5 : 1, ex + " Gesucht war **" + val + "**.", G, { svg: pic }),
      // second way: set up all equations again from the finished text, table and chart
      (m) => {
        const lines = m.md.split("\n"), body = lines.filter((l) => /^\|/.test(l)).slice(2).map((l) => l.split("|").slice(2, -1).map((x) => x.trim())), un = []; let q = -1; body.forEach((r, i) => r.forEach((x, j) => { if (!/^\d+$/.test(x)) { if (/\?/.test(x)) q = un.length; un.push(i * C + j); } }));
        const tot = zahlen(/aria-label="[^:]*: ([^"]*)"/.exec(m.svg)[1].replace(/Year \d/g, "")), rows = [], mk = (xs, v) => { const r = un.map(() => 0); for (const [x, f] of xs) { const i = un.indexOf(x); if (i < 0) v -= f * +body[Math.floor(x / C)][x % C]; else r[i] += f; } rows.push(r.concat(v)); };
        tot.forEach((v, r) => mk(range(C).map((c) => [r * C + c, 1]), v)); const find = (u, von) => { const wo = L.z.findIndex((z) => u.endsWith(z)), was = s.findIndex((q) => (/^(in|on) /.test(u) ? von : u).includes(q.toLowerCase())); if (wo < 0 || was < 0) throw Error("Zelle " + u); return wo * C + was; };
        for (const l of lines.filter((x) => /^- /.test(x))) { let g; if ((g = /all three \w+ together (?:there are )?(\d+) (.*)\./.exec(l))) { const c = s.findIndex((x) => g[2].includes(x.toLowerCase())); mk(range(R).map((r) => [r * C + c, 1]), +g[1]); } else if ((g = /(?:were|are) (twice|three times) as many (.+) as (.+)\./.exec(l))) mk([[find(g[2]), 1], [find(g[3], g[2]), g[1] === "twice" ? -2 : -3]], 0); else if ((g = /(?:were|are) (\d+) more (.+) than (.+)\./.exec(l))) mk([[find(g[2]), 1], [find(g[3], g[2]), -1]], +g[1]); else if ((g = /(?:were|are) as many (.+) as (.+)\./.exec(l))) mk([[find(g[1]), 1], [find(g[2], g[1]), -1]], 0); else throw Error("Satz " + l); }
        return loese(rows, un.length, q);
      });
  }

  const WEGE = [
    { u: "visitors", s: "Entrance", e: ["Lake", "Tower", "Café"], t: "The diagram shows which paths the visitors of a park take. The percentages say what part of those who come to a fork take each path.", an: "arrive at the ", z: "Those who take the path back to the entrance come to the forks again and spread out in the same way, until everybody has arrived at the lake, the tower or the café.", mv: "went in" },
    { u: "parcels", s: "Depot", e: ["Ellis", "Kerren", "Thorpe"], t: "The diagram shows how a machine sorts parcels for three towns. The percentages say what part of the parcels that come to a switch go each way.", an: "arrive in ", z: "Parcels with a label that cannot be read go back to the depot and through the switches again, with the same percentages, until every parcel has arrived in one of the three towns.", mv: "were sent" },
    { u: "balls", s: "Top", e: ["Box A", "Box B", "Box C"], t: "Balls roll through a machine from the top into three boxes. The percentages say what part of the balls that come to a fork roll each way.", an: "end up in ", z: "Balls that roll into the tube on the right are taken back to the top and roll through the forks again, with the same percentages, until every ball is in one of the boxes.", mv: "were put in" },
  ];
  /** A flow diagram with percentages; back from the end to the start, two ways into one end, a loop. */
  function verzweigung(level, G) {
    const L = G.pick(WEGE), e = G.shuffle(L.e), five = (a, b) => 10 * G.int(a, b), N = 100 * G.int(2, 12) * (level > 3 ? G.pick([1, 2]) : 1); let edges, xy, back = false;
    // edges: [from, to, share]; S start, 1 2 3 forks, 0 and up in E ends
    const S = "S", F1 = "f1", F2 = "f2", F3 = "f3", [A, B, C] = e, pos = { S: [150, 16], f1: [150, 58] };
    if (level === 1) { const a = five(1, 5), b = five(1, 8 - a / 10); edges = [[F1, A, a], [F1, B, b], [F1, C, 100 - a - b]]; Object.assign(pos, { [A]: [52, 128], [B]: [150, 128], [C]: [248, 128] }); }
    else if (level < 4) { const p = five(2, 8), q = five(1, 9); edges = [[F1, F2, p], [F1, C, 100 - p], [F2, A, q], [F2, B, 100 - q]]; Object.assign(pos, { f2: [98, 118], [C]: [240, 118], [A]: [46, 184], [B]: [152, 184] }); }
    else if (level === 4) { const p = five(2, 8), q = five(1, 9), r = five(1, 9); edges = [[F1, F2, p], [F1, F3, 100 - p], [F2, A, q], [F2, B, 100 - q], [F3, B, r], [F3, C, 100 - r]]; Object.assign(pos, { f2: [88, 118], f3: [212, 118], [A]: [48, 188], [B]: [150, 188], [C]: [252, 188] }); }
    else { const p = five(1, 6), r = five(1, 7), b = five(1, 9 - r / 10); edges = [[F1, A, p], [F1, F2, 100 - p], [F2, B, b], [F2, C, 100 - b - r], [F2, S, r]]; if (100 - b - r < 10) return null; back = true; Object.assign(pos, { [A]: [48, 118], f2: [182, 118], [B]: [116, 188], [C]: [228, 188] }); }
    const flow = (n, turns) => { const got = { [A]: 0, [B]: 0, [C]: 0 }; let start = n; for (let t = 0; t < (turns || 1); t++) { const at = { [F1]: start, [F2]: 0, [F3]: 0 }; start = 0; for (const [a, b2, s] of edges) { const x = (at[a] * s) / 100; if (b2 === S) start += x; else if (b2 in at) at[b2] += x; else got[b2] += x; } } return got; };
    const one = flow(100), loop = back ? (edges[1][2] * edges[4][2]) / 100 : 0, end = range(3).map((i) => (N * one[e[i]]) / (100 - loop)); if (end.some((x) => x % 1) || end.some((x) => x < 5) || !verschieden(end) || edges.some(([a, , s]) => a === F1 && (N * s) % 100)) return null;
    // at each fork the share that follows from the others is left out from level 2 on
    const leer = level === 1 ? [2] : level < 4 ? [G.pick([0, 1]), G.pick([2, 3])] : level === 4 ? [G.pick([0, 1]), G.pick([2, 3]), G.pick([4, 5])] : [G.pick([0, 1]), G.pick([2, 3])];
    const kasten = (x, y, t, b) => { const w = Math.max(48, t.length * 6.6 + 14); return rect(x - w / 2, y - 11, w, 22, "fill:var(--card-solid);stroke:currentColor;stroke-width:1.2" + (b ? ";rx:11" : ";rx:4")) + word(x, y + 4, t, font(11, "middle", 600)); };
    const pfeil = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / d, v = (y1 - y0) / d; return line(x0, y0, x1 - 5 * u, y1 - 5 * v, 'stroke-width="1.4"') + poly([[x1, y1], [x1 - 8 * u + 3.6 * v, y1 - 8 * v - 3.6 * u], [x1 - 8 * u - 3.6 * v, y1 - 8 * v + 3.6 * u]], "fill:currentColor;stroke:none"); };
    let b = pfeil(150, 27, 150, 51); const know = [];
    edges.forEach(([p, q, s], i) => {
      const [x0, y0] = pos[p], lab = leer.includes(i) ? "" : s + "%"; know.push((lab || "the rest") + " from " + (p === F1 ? "the first fork" : p === F2 ? "the second fork" : "the third fork") + " to " + (q === F2 ? "the second fork" : q === F3 ? "the third fork" : q === S ? "the start" : q));
      if (q === S) { b += path([[x0 + 7, y0], [286, y0], [286, 16]], "stroke:currentColor;stroke-width:1.4") + pfeil(286, 16, 150 + Math.max(48, L.s.length * 6.6 + 14) / 2, 16) + word(240, y0 - 6, lab || "", font(11, "middle", 600)); return; }
      const [x1, y1] = pos[q], ziel = q in { f1: 1, f2: 1, f3: 1 } ? 7 : 11, d = Math.hypot(x1 - x0, y1 - y0), t0 = 7 / d, k = (y1 - y0 - ziel) / (y1 - y0), // two ways into the middle: their numbers stand further up, away from each other
      teil = level === 4 && q === B ? 0.3 : 0.5, mx = x0 + (x1 - x0) * teil, my = y0 + (y1 - y0) * teil;
      b += pfeil(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k) + (lab ? (Math.abs(x1 - x0) < 4 ? word(mx + 6, my + 4, lab, font(11, "start", 600)) : word(mx + (x1 < x0 ? -8 : 8), my - 2, lab, font(11, x1 < x0 ? "end" : "start", 600))) : "");
    });
    b += [F1, F2, F3].filter((f) => pos[f]).map((f) => dot(pos[f][0], pos[f][1], 7, "fill:" + FARBE[1])).join("") + kasten(150, 16, L.s, true) + e.map((x) => kasten(pos[x][0], pos[x][1], x)).join("");
    const h = max(e.map((x) => pos[x][1])) + 14, pic = { svg: svg(W, h, b, 330, "Flow diagram from " + L.s + ": " + know.join(", ")) }, wo = (x) => L.an + (L.u === "visitors" ? x.toLowerCase() : x), rest = " Where there is no number, all the others go.", kurz = (x) => "„" + x + "“";
    // reads the shares from the drawing again and lets the numbers run through
    const lauf = (m, n, turns) => { const ed = know.length && /Flow diagram from [^:]*: ([^"]*)/.exec(m.svg)[1].split(", ").map((t) => { const g = /^(\d+%|the rest) from the (first|second|third) fork to (.*)$/.exec(t); return { p: g[1] === "the rest" ? null : parseInt(g[1], 10), a: g[2], b: g[3] }; }); for (const x of ed) if (x.p == null) x.p = 100 - sum(ed.filter((y) => y.a === x.a && y !== x).map((y) => y.p)); const got = {}; let st = n; for (let t = 0; t < turns; t++) { const at = { first: st, second: 0, third: 0 }; st = 0; for (const f of ["first", "second", "third"]) for (const x of ed) if (x.a === f) { const y = (at[f] * x.p) / 100, z = /^the (second|third) fork$/.exec(x.b); if (z) at[z[1]] += y; else if (x.b === "the start") st += y; else got[x.b] = (got[x.b] || 0) + y; } } return got; };
    const share = (i) => edges[i][2];
    if (level === 1) return probeWert(num("procedures", L.t + rest + "\n\n**Out of " + N + " " + L.u + ", how many " + wo(C) + "?**", end[2], [end[0], end[1], N - end[2], share(2), end[2] + 20, end[2] - 20], str, 10, "Für " + kurz(C) + " bleibt der **Rest zu 100 %**: 100 − " + share(0) + " − " + share(1) + " = " + share(2) + " %. " + share(2) + " % von " + N + " sind **" + end[2] + "**.", G, pic), (m) => lauf(m, N, 1)[C]);
    if (level === 2) {
      const i = G.pick([0, 1]), mid = (N * share(0)) / 100, v = end[i];
      return probeWert(num("procedures", L.t + rest + "\n\n**Out of " + N + " " + L.u + ", how many " + wo(e[i]) + "?**", v, G.shuffle([(N * share(2 + i)) / 100, end[1 - i], end[2], mid, v + 10, v - 10]), str, 10, "Rechne **von Gabel zu Gabel**: Zur zweiten Gabel kommen " + share(0) + " % von " + N + " = " + mid + ". Von diesen gehen " + share(2 + i) + " % weiter zu " + kurz(e[i]) + ", also **" + v + "**. Die Prozente gelten immer nur für das, was an der Gabel ankommt.", G, pic), (m) => lauf(m, N, 1)[e[i]]);
    }
    if (level === 3) {
      const i = G.pick([0, 1]), toStart = G.chance(0.5), mid = (N * share(0)) / 100, v = toStart ? N : end[2];
      return probeWert(num("procedures", L.t + rest + " On one day " + end[i] + " " + L.u + " " + wo(e[i]).replace("arrive", "arrived").replace("end up", "ended up") + ".\n\n**" + (toStart ? "How many " + L.u + " were there altogether" : "How many " + L.u + " " + wo(C).replace("arrive", "arrived").replace("end up", "ended up") + " on that day") + "?**", v, G.shuffle([mid, toStart ? end[2] + end[i] : N, toStart ? mid + end[i] : end[1 - i], v + 20, v - 20, v + 50]), str, 10, "Rechne **rückwärts**: " + end[i] + " sind " + share(2 + i) + " % von dem, was an der zweiten Gabel ankommt, dort waren es also " + mid + ". Das sind " + share(0) + " % vom Anfang, am Anfang also " + N + ". " + (toStart ? "Gesucht war **" + N + "**." : "Zu " + kurz(C) + " gehen die übrigen " + share(1) + " %, das sind **" + end[2] + "**."), G, pic),
        (m) => { const r = lauf(m, 100, 1), n = (100 * end[i]) / r[e[i]]; return toStart ? n : (n * r[C]) / 100; });
    }
    if (level === 4) {
      const s = one[B], w1 = (share(0) * share(3)) / 100, w2 = (share(1) * share(4)) / 100, fwd = G.chance(0.35), i = G.pick([0, 2]), v = fwd ? end[1] : G.chance(0.5) ? N : end[i], toStart = v === N;
      if (fwd) return probeWert(num("procedures", L.t + rest + "\n\n**Out of " + N + " " + L.u + ", how many " + wo(B) + "?**", v, G.shuffle([(N * w1) / 100, (N * w2) / 100, end[0], end[2], (N * share(3)) / 100, v + 20, v - 20]), str, 10, "Zu " + kurz(B) + " führen **zwei Wege**, ihre Anteile werden addiert: " + share(0) + " % von " + N + " und davon " + share(3) + " % sind " + (N * w1) / 100 + "; " + share(1) + " % von " + N + " und davon " + share(4) + " % sind " + (N * w2) / 100 + ". Zusammen **" + v + "**.", G, pic), (m) => lauf(m, N, 1)[B]);
      return probeWert(num("procedures", L.t + rest + " On one day " + end[1] + " " + L.u + " " + wo(B).replace("arrive", "arrived").replace("end up", "ended up") + ".\n\n**" + (toStart ? "How many " + L.u + " were there altogether" : "How many " + L.u + " " + wo(e[i]).replace("arrive", "arrived").replace("end up", "ended up") + " on that day") + "?**", v, G.shuffle([toStart ? 2 * end[1] : N, (100 * end[1]) / w1, (100 * end[1]) / w2, toStart ? N - end[1] : end[2 - i], v + 50, v - 50, v + 20].filter((x) => x < 5000)), str, 10, "Denke dir **100 am Anfang**. Dann kommen zu " + kurz(B) + " auf dem einen Weg " + de(w1) + " und auf dem anderen " + de(w2) + ", zusammen " + de(s) + ". In Wirklichkeit sind es " + end[1] + ", am Anfang also " + end[1] + " : " + de(s) + " · 100 = " + N + ". " + (toStart ? "Gesucht war **" + N + "**." : "Zu " + kurz(e[i]) + " kommen " + de(one[e[i]]) + " von 100, das sind **" + end[i] + "**."), G, pic),
        (m) => { const r = lauf(m, 100, 1), n = (100 * end[1]) / r[B]; return toStart ? n : (n * r[e[i]]) / 100; });
    }
    const i = G.int(0, 2), v = end[i], erst = (N * one[e[i]]) / 100, mal = [erst, erst * (1 + loop / 100), erst + (N * loop) / 300, (N * share([0, 2, 3][i])) / 100, end[(i + 1) % 3], v + 20, v - 20, v + 50].filter((x) => x % 1 === 0); if (loop % 1 || N * loop < 2000) return null;
    return probeWert(num("procedures", L.t + rest + " " + L.z + "\n\n**Out of " + N + " " + L.u + ", how many " + wo(e[i]) + " in the end?**", v, mal, str, 10, "Man muss die Runden nicht einzeln rechnen. Von **100** am Start kommen in einer Runde " + e.map((x) => de(one[x]) + " zu " + kurz(x)).join(", ") + " und " + de(loop) + " wieder zum Anfang. Wer zurückkommt, verteilt sich genauso, am **Verhältnis** ändert sich also nichts: Alle verteilen sich wie " + e.map((x) => de(one[x])).join(" : ") + ", zusammen " + de(100 - loop) + " Teile. " + N + " · " + de(one[e[i]]) + " : " + de(100 - loop) + " = **" + v + "**. In der ersten Runde allein wären es nur " + de(erst) + ".", G, pic), (m) => Math.round(1e4 * lauf(m, N, 400)[e[i]]) / 1e4);
  }

  const DORF = ["Ashby", "Brook", "Cliff", "Dale", "Elm"];
  /** Shortest ways between all pairs (a list of roads [i, j, length]). */
  const kuerzeste = (n, roads) => { const d = range(n).map((i) => range(n).map((j) => (i === j ? 0 : 1e6))); for (const [a, b, w] of roads) { d[a][b] = Math.min(d[a][b], w); d[b][a] = d[a][b]; } for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j]; return d; };
  /** The triangular table of distances as a drawing; gap(i, j) gives the text of a covered place. */
  function dreieck(n, d, gap) { const cw = 50, rh = 24, x0 = (W - n * cw) / 2, y0 = 4; let b = ""; for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { const x = x0 + j * cw, y = y0 + i * rh; if (i === j) b += word(x + cw / 2, y + 16, DORF[i], font(12, "middle", 700)); else b += rect(x + 1, y + 1, cw - 2, rh - 2, "fill:var(--card-solid);stroke:currentColor;stroke-width:0.7;stroke-opacity:0.5") + word(x + cw / 2, y + 16.5, (gap && gap(i, j)) || d[i][j], font(12, "middle", gap && gap(i, j) ? 700 : 400)); } return { b, h: y0 + n * rh + 4 }; }
  /** The triangular table of distances: read, add, shortest round trip, ways through other places. */
  function entfernungen(level, G) {
    const n = level < 4 ? 4 : 5, nam = DORF.slice(0, n), all = range(n).flatMap((i) => range(i).map((j) => [j, i])), d2a = (d, gap) => "Distances in km: " + all.map(([a, b]) => nam[a] + " to " + nam[b] + " " + ((gap && gap(b, a)) || d[a][b])).join(", "), paar = ([a, b]) => nam[a] + " and " + nam[b];
    const lies = (m) => { const d = range(n).map(() => range(n).map(() => 0)); for (const g of /Distances in km: ([^";]*)/.exec(m.svg)[1].split(", ")) { const q = /^(\w+) to (\w+) (.+)$/.exec(g), a = nam.indexOf(q[1]), b = nam.indexOf(q[2]); d[a][b] = d[b][a] = /^\d+$/.test(q[3]) ? +q[3] : null; } return d; };
    if (level < 4) {
      const p = range(n).map(() => [G.int(0, 40), G.int(0, 40)]), d = range(n).map((i) => range(n).map((j) => Math.round(1.2 * Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1])))), v = all.map(([a, b]) => d[a][b]); if (min(v) < 8 || max(v) > 60 || !verschieden(v) || all.some(([a, b]) => range(n).some((c) => c !== a && c !== b && d[a][c] + d[c][b] < d[a][b]))) return null;
      const T = dreieck(n, d), pic = { svg: svg(W, T.h, T.b, 330, d2a(d)) }, ein = "The table shows the distances between " + NUMW[n] + " villages in kilometres. The number for two villages stands below the one and to the left of the other.\n\n";
      if (level === 1) { const [a, b] = G.pick(all), o = G.shuffle(v.filter((x) => x !== d[a][b])).slice(0, 4), five = o.concat(d[a][b]).sort((x, y) => x - y); return probeJede(inOrder("procedures", ein + "**How far is it from " + nam[b] + " to " + nam[a] + "?**", five.map((x) => x + " km"), d[a][b] + " km", "Gehe von **" + nam[a] + "** senkrecht nach unten und von **" + nam[b] + "** waagerecht nach links. Beide Wege treffen sich bei **" + d[a][b] + " km**.", pic), (o2, x, m) => lies(m)[b][a] + " km" === o2); }
      if (level === 2) { const o = G.pickN(range(4), 4), s = [0, 1, 2].map((i) => d[o[i]][o[i + 1]]), v2 = sum(s); return probeWert(num("procedures", ein + "A van drives from " + nam[o[0]] + " to " + nam[o[1]] + ", from there to " + nam[o[2]] + " and then to " + nam[o[3]] + ".\n\n**How far does it drive altogether?**", v2, [s[0] + s[1], v2 + d[o[3]][o[0]], d[o[0]][o[3]], v2 + 10, v2 - 10, s[0] + d[o[0]][o[2]] + s[2]], (x) => x + " km", 1, "Lies die drei Strecken **einzeln** ab: " + [0, 1, 2].map((i) => nam[o[i]] + " bis " + nam[o[i + 1]] + " " + s[i]).join(", ") + ". Zusammen " + s.join(" + ") + " = **" + v2 + " km**.", G, pic), (m) => { const q = lies(m), w = /from (\w+) to (\w+), from there to (\w+) and then to (\w+)/.exec(m.md).slice(1).map((x) => nam.indexOf(x)); let t = 0; for (let i = 1; i < 4; i++) t += q[w[i]][w[i - 1]]; return t; }, (x) => x + " km"); }
      const tour = (o) => o.reduce((t, x, i) => t + d[x][o[(i + 1) % n]], 0), T3b = [[0, 1, 2, 3], [0, 1, 3, 2], [0, 2, 1, 3]], len = T3b.map(tour), best = min(len), k = len.indexOf(best), sl = len.slice().sort((a, b) => a - b); if (sl[1] - sl[0] < 2) return null;
      return probeWert(num("procedures", ein + "A postwoman starts in " + nam[0] + ", has to go to the three other villages and comes back to " + nam[0] + " at the end.\n\n**How long is the shortest round trip?**", best, G.shuffle([sl[1], sl[2], best - min(range(n).map((i) => d[T3b[k][i]][T3b[k][(i + 1) % n]])), best - 2, best + 1]), (x) => x + " km", 1, "Eine Rundreise durch vier Orte ist durch die **Reihenfolge** bestimmt, und rückwärts ist sie gleich lang. Es gibt also nur drei: " + T3b.map((o, i) => o.concat(o[0]).map((x) => nam[x][0]).join("–") + " = " + o.map((x, y) => d[x][o[(y + 1) % n]]).join(" + ") + " = " + len[i]).join("; ") + ". Am kürzesten ist **" + best + " km**.", G, pic),
        (m) => { const q = lies(m); return min(perms([1, 2, 3]).map((o) => q[0][o[0]] + q[o[0]][o[1]] + q[o[1]][o[2]] + q[o[2]][0])); }, (x) => x + " km");
    }
    // five villages on a ring with one or two roads across: no roads cross on the map
    const hub = G.int(0, 4), ring = range(5).map((i) => [i, (i + 1) % 5]), dia = [[hub, (hub + 2) % 5], [hub, (hub + 3) % 5]], R = ring.concat(level === 4 ? dia.slice(0, G.int(0, 2)) : dia.slice(0, G.int(1, 2))).map(([a, b]) => [a, b, G.int(5, 24)]), d = kuerzeste(5, R), own = (a, b) => R.find((r) => (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a));
    const via = (a, b) => range(5).find((c) => c !== a && c !== b && d[a][c] + d[c][b] === d[a][b]);
    if (level === 4) {
      const must = all.filter(([a, b]) => via(a, b) == null), can = all.filter(([a, b]) => via(a, b) != null); if (must.length < 4 || can.length < 2 || all.some(([a, b]) => range(5).some((c) => c !== a && c !== b && Math.abs(d[a][c] + d[c][b] - d[a][b]) === 1))) return null;
      const far = max(must.map(([a, b]) => d[a][b])), near = can.filter(([a, b]) => d[a][b] < far); if (!near.length) return null;
      const k = G.pick(near), five = [k].concat(G.shuffle(must).sort((x, y) => d[y[0]][y[1]] - d[x[0]][x[1]]).slice(0, 4)).sort((x, y) => x[0] - y[0] || x[1] - y[1]), c = via(k[0], k[1]), T = dreieck(5, d);
      return probeJede(inOrder("procedures", "The table shows the length of the **shortest way** between each two of five villages in kilometres. Some of these ways lead through another village; for the others there must be a road that goes straight from the one to the other.\n\n**For which two villages can the shortest way lead through a third one?**", five.map(paar), paar(k), "Führt der kürzeste Weg über einen dritten Ort, dann ist die Entfernung genau die **Summe zweier anderer Zahlen** der Tabelle. " + paar(k).replace(" and ", " und ") + ": " + d[k[0]][k[1]] + " = " + d[k[0]][c] + " + " + d[c][k[1]] + ", der Weg über " + nam[c] + ". Bei den anderen ist jeder Umweg länger: " + five.filter((x) => x !== k).map((x) => { const u = range(5).filter((y) => !x.includes(y)).map((y) => [d[x[0]][y] + d[y][x[1]], y]).sort((a, b) => a[0] - b[0])[0]; return paar(x).replace(" and ", " und ") + " " + d[x[0]][x[1]] + ", über " + nam[u[1]] + " schon " + u[0]; }).join("; ") + ".", { svg: svg(W, T.h, T.b, 330, d2a(d)) }),
        (o, x, m) => { const q = lies(m), [a, b] = o.split(" and ").map((y) => nam.indexOf(y)); return range(5).some((y) => y !== a && y !== b && q[a][y] + q[y][b] === q[a][b]); });
    }
    // Meister: map and table together, two roads without a length; their own places in the table are covered as well
    const [r1, r2] = G.pickN(range(R.length), 2), hide = (a, b) => [r1, r2].some((r) => R[r].slice(0, 2).includes(a) && R[r].slice(0, 2).includes(b)), gap = (a, b) => (hide(a, b) ? "■" : ""), show = all.filter(([a, b]) => !hide(a, b)); if (d[R[r1][0]][R[r1][1]] !== R[r1][2]) return null;
    const passt = (x, y) => { const q = kuerzeste(5, R.map((r, i) => (i === r1 ? [r[0], r[1], x] : i === r2 ? [r[0], r[1], y] : r))); return show.every(([a, b]) => q[a][b] === d[a][b]); }, xs = []; for (let x = 1; x <= 50; x++) for (let y = 1; y <= 50; y++) if (passt(x, y)) { if (!xs.includes(x)) xs.push(x); if (xs.length > 1) return null; }
    const v = R[r1][2], [A, B] = R[r1]; if (xs[0] !== v) return null;
    // the entry that gives the road away: known roads alone are longer than the table says
    const ohne = kuerzeste(5, R.filter((_, i) => i !== r1)), zeuge = show.filter(([a, b]) => ohne[a][b] > d[a][b]); if (!zeuge.length || zeuge.length > 3) return null;
    const known = kuerzeste(5, R.filter((_, i) => i !== r1 && i !== r2)), sicher = zeuge.map(([a, b]) => { const s = known[a][A] + known[B][b], t = known[a][B] + known[A][b]; return { a, b, s: Math.min(s, t), hin: s < t }; }).filter((z) => z.s < 1e5 && z.s + v === d[z.a][z.b]); if (!sicher.length) return null;
    const z = sicher.sort((x, y) => x.s - y.s)[0]; if (z.s === 0) return null;
    const P = range(5).map((i) => [150 + 112 * Math.sin((2 * Math.PI * i) / 5), 84 - 66 * Math.cos((2 * Math.PI * i) / 5)]), T = dreieck(5, d, gap);
    let b = ""; R.forEach(([p, q], i) => { const [x0, y0] = P[p], [x1, y1] = P[q], t = i === r1 ? "?" : i === r2 ? "■" : R[i][2], mx = (x0 + x1) / 2, my = (y0 + y1) / 2; b += line(x0, y0, x1, y1, 'stroke-width="1.6"') + rect(mx - 11, my - 9, 22, 18, "fill:var(--card-solid);stroke:" + (i === r1 ? FARBE[0] : "currentColor") + ";stroke-width:" + (i === r1 ? 1.6 : 0.6) + ";rx:4") + word(mx, my + 4.5, t, font(12, "middle", i === r1 ? 700 : 500)); });
    b += P.map(([x, y], i) => dot(x, y, 5, "fill:" + FARBE[1]) + word(x + [0, 8, 8, -8, -8][i], y + [-9, 0, 16, 16, 0][i], nam[i], font(12, ["middle", "start", "middle", "middle", "end"][i], 700))).join("");
    const wegIst = "von " + nam[z.a] + " nach " + nam[z.b], umw = ohne[z.a][z.b];
    return probeWert(num("procedures", "The map shows all the roads between five villages with their lengths in kilometres. The table shows the length of the **shortest way** between each two of them. Two lengths cannot be read, neither on the map nor in the table (■).\n\n**How long is the road with the question mark, from " + nam[A] + " to " + nam[B] + "?**", v, [d[z.a][z.b], z.s, v + z.s, R[r2][2], v + 2, v - 2, v + 4], (x) => x + " km", 1, "Suche eine Zahl der Tabelle, die sich **ohne die gesuchte Straße nicht erklären** lässt. " + cap(wegIst) + " sind es laut Tabelle " + d[z.a][z.b] + " km" + (umw > 1e5 ? "" : ", ohne die gesuchte Straße wären es mindestens " + umw + " km") + ". Der kürzeste Weg benutzt sie also, und der Rest des Weges ist " + z.s + " km lang: " + d[z.a][z.b] + " − " + z.s + " = **" + v + " km**. Zur Probe passen damit auch alle anderen Zahlen der Tabelle.", G,
      { svg: svg(W, 166, b, 340, "Map with roads in km: " + R.map((r, i) => nam[r[0]] + " to " + nam[r[1]] + " " + (i === r1 ? "?" : i === r2 ? "covered" : r[2])).join(", ")) + svg(W, T.h, T.b, 330, d2a(d, gap)) }),
      // second way: try every length for both roads and compare the whole table
      (m) => { const q = lies(m), roads = /Map with roads in km: ([^"]*)/.exec(m.svg)[1].split(", ").map((g) => { const h = /^(\w+) to (\w+) (.+)$/.exec(g); return [nam.indexOf(h[1]), nam.indexOf(h[2]), h[3]]; }), hit = new Set(); for (let x = 1; x <= 45; x++) for (let y = 1; y <= 45; y++) { const w = kuerzeste(5, roads.map((r) => [r[0], r[1], r[2] === "?" ? x : r[2] === "covered" ? y : +r[2]])); if (all.every(([a, c]) => q[a][c] == null || q[a][c] === w[a][c])) hit.add(x); } return hit.size === 1 ? [...hit][0] : NaN; }, (x) => x + " km");
  }

  const ZAEHL = [
    { t: "how many books the children of a reading club have read in the holidays", x: "Books", y: "Children", d: "books", q: (r) => "How many children have read " + r + " books", all: "How many books have all the children read altogether", neu: "One more child joins the club", wie: "How many books has this child read", w: "children" },
    { t: "how many people live in the flats of a house", x: "People in the flat", y: "Flats", d: "people", q: (r) => "In how many flats do " + r + " people live", all: "How many people live in the house altogether", neu: "One more flat is let", wie: "How many people move into this flat", w: "flats" },
    { t: "how many goals a team has scored in its matches", x: "Goals", y: "Matches", d: "goals", q: (r) => "In how many matches has the team scored " + r + " goals", all: "How many goals has the team scored altogether", neu: "The team plays one more match", wie: "How many goals does it score in this match", w: "matches" },
    { t: "how many eggs were found in the nests of a park", x: "Eggs in the nest", y: "Nests", d: "eggs", q: (r) => "In how many nests were there " + r + " eggs", all: "How many eggs were found altogether", neu: "One more nest is found", wie: "How many eggs are in this nest", w: "nests" },
  ];
  /** How often each number occurs: totals, average, middle value, a new value, covered bars. */
  function haeufigkeit(level, G) {
    const L = G.pick(ZAEHL), n = level < 3 ? 5 : 6, von = L.x === "People in the flat" ? 1 : G.int(0, 1), X = range(n).map((i) => i + von), f = ziehen(G, n, 1, level < 3 ? 8 : 9, 1), N = sum(f), S = sum(X.map((x, i) => x * f[i])), top = max(f); if (uniq(f).length < 3 || N > 40) return null;
    const cover = level === 5 ? G.pickN(range(n), 2).sort((a, b) => a - b) : [], ym = top + (top % 2), A = achsen({ w: W, h: 178, max: ym, step: 1, cats: X, title: L.y, fmt: (v) => (v % 2 ? "" : v), bottom: 32, left: 24 });
    const pic = { svg: svg(W, 178, A.body + word(A.x1, 174, L.x, font(10, "end", 600)) + f.map((v, i) => (cover.includes(i) ? rect(A.x(i) - A.bw * 0.4, A.y(ym), A.bw * 0.8, A.y(0) - A.y(ym), "fill:var(--card-solid);stroke:currentColor;stroke-width:1;stroke-dasharray:4 3") + word(A.x(i), (A.y(0) + A.y(ym)) / 2 + 6, "?", font(17, "middle", 700)) : rect(A.x(i) - A.bw * 0.31, A.y(v), A.bw * 0.62, A.y(0) - A.y(v), "fill:" + FARBE[0]))).join(""), 340, L.y + " with each number of " + L.d + ": " + X.map((x, i) => x + " " + L.d + " " + (cover.includes(i) ? "covered" : f[i])).join(", ")) };
    // the single values one after another, read from the drawing
    const roh = (m) => /with each number of \w+: ([^"]*)/.exec(m.svg)[1].split(", ").map((t) => { const q = zahlen(t); return [q[0], q.length > 1 ? q[1] : null]; }), werte = (m) => roh(m).flatMap(([x, k]) => range(k).map(() => x)), ein = "The chart shows " + L.t + ". ", ein2 = (v) => (v % 10 ? (v / 10).toFixed(1) : str(v / 10));
    if (level === 1) {
      const c = G.int(1, n - 3), up = G.chance(0.6), v = up ? sum(f.slice(c + 1)) : sum(f.slice(0, c + 1)); if ((!up && c > 2) || (up ? X[c] : X[c + 1]) < 2) return null;
      return probeWert(num("procedures", ein + "\n\n**" + L.q((up ? "more than " : "fewer than ") + (up ? X[c] : X[c + 1])) + "?**", v, G.shuffle([v + (up ? f[c] : f[c + 1]), up ? f[c] : f[c + 1], N - v, v - 1, v + 2]), str, 1, (up ? "**Mehr als** " + X[c] + " heißt: ab " + X[c + 1] : "**Weniger als** " + X[c + 1] + " heißt: bis " + X[c]) + ". Addiere diese Säulen: " + (up ? f.slice(c + 1) : f.slice(0, c + 1)).join(" + ") + " = **" + v + "**.", G, pic), (m) => werte(m).filter((x) => (up ? x > X[c] : x < X[c + 1])).length);
    }
    if (level === 2) return probeWert(num("procedures", ein + "\n\n**" + L.all + "?**", S, [N, S - X[n - 1] * f[n - 1] + f[n - 1], sum(X), S + X[2], S - X[3], S + N], str, 1, "Jede Säule steht für **Anzahl mal Wert**: " + X.map((x, i) => f[i] + " · " + x).join(" + ") + " = " + X.map((x, i) => x * f[i]).join(" + ") + " = **" + S + "**. Die Summe der Säulen allein (" + N + ") zählt nur die " + { children: "Kinder", flats: "Wohnungen", matches: "Spiele", nests: "Nester" }[L.w] + ".", G, pic), (m) => sum(werte(m)));
    const mean = (10 * S) / N, sorted = X.flatMap((x, i) => range(f[i]).map(() => x)), med = N % 2 ? 10 * sorted[(N - 1) / 2] : 5 * (sorted[N / 2 - 1] + sorted[N / 2]), rech = X.map((x, i) => f[i] + " · " + x).join(" + ");
    if (level === 3) {
      if (G.chance(0.5)) {
        const mode = 10 * X[f.indexOf(top)], mitte = 5 * (X[0] + X[n - 1]); if (med === mitte && med === mode) return null; const cum = range(n).map((i) => sum(f.slice(0, i + 1)));
        return probeWert(num("procedures", ein + "All the numbers of " + L.d + " are written down in order of size, one for each of the " + L.w + ".\n\n**What is the median, the number in the middle of this row?**" , med, G.shuffle([mode, mitte, mean, med + 10, med - 10, 10 * f.slice().sort((a, b) => a - b)[2]]).filter((x) => x % 5 === 0), ein2, med % 10 ? 5 : 10, "Der Median ist der Wert in der **Mitte der geordneten Reihe**, nicht die Mitte der Achse. Es sind " + N + " Werte, die Mitte liegt " + (N % 2 ? "beim " + (N + 1) / 2 + ". Wert" : "zwischen dem " + N / 2 + ". und dem " + (N / 2 + 1) + ". Wert") + ". Zähle die Säulen zusammen: " + X.map((x, i) => "bis " + x + ": " + cum[i]).join(", ") + ". Der Median ist **" + de(med / 10) + "**.", G, Object.assign({ range: { min: 0 } }, pic)), (m) => { let w = werte(m).sort((a, b) => a - b); while (w.length > 2) w = w.slice(1, -1); return (10 * sum(w)) / w.length; }, ein2);
      }
      if (mean % 1 || mean % 5 && mean % 2) return null;
      return probeWert(num("procedures", ein + "\n\n**What is the average number of " + L.d + "?**", mean, [Math.round((10 * S) / n), (10 * sum(X)) / n, (10 * N) / n, med, mean + 5, mean - 5, mean + 2].filter((x) => x % 1 === 0), ein2, mean % 5 ? 2 : 5, "Durchschnitt heißt **Gesamtzahl geteilt durch Anzahl**: " + rech + " = " + S + ". Es sind " + f.join(" + ") + " = " + N + " Werte. " + S + " : " + N + " = **" + de(mean / 10) + "**. Durch die " + n + " Säulen darf man nicht teilen.", G, pic), (m) => (10 * sum(werte(m))) / werte(m).length, ein2);
    }
    if (level === 4) {
      const m2 = G.pick(range(9).map((i) => 5 * Math.round(mean / 5) + 5 * (i - 4))), v = (m2 * (N + 1)) / 10 - S; if (v % 1 || v < 0 || v > 14 || m2 === mean || m2 <= 0) return null;
      return probeWert(num("procedures", ein + L.neu + ", and the average is now exactly " + ein2(m2) + " " + L.d + ".\n\n**" + L.wie + "?**", v, [Math.round(m2 / 10), Math.round((m2 * N) / 10 - S), Math.round((m2 * (N + 1)) / 10 - S + 1), v + 2, v - 2, v - 1], str, 1, "Rechne mit **Summen**, nicht mit Durchschnitten. Bisher: " + rech + " = " + S + " bei " + N + " Werten. Nachher müssen es " + (N + 1) + " · " + de(m2 / 10) + " = " + de((m2 * (N + 1)) / 10) + " sein. Der neue Wert ist " + de((m2 * (N + 1)) / 10) + " − " + S + " = **" + v + "**.", G, Object.assign({ range: { min: 0 } }, pic)), (m) => { const w = werte(m); for (let x = 0; x < 40; x++) if (Math.abs((sum(w) + x) / (w.length + 1) - m2 / 10) < 1e-9) return x; });
    }
    const [a, b] = cover, big = G.chance(0.5), i = big ? b : a, j = big ? a : b; if (mean % 5 || b - a < 2 && G.chance(0.6)) return null; const kn = sum(f.filter((_, x) => !cover.includes(x))), ks = sum(X.map((x, y) => (cover.includes(y) ? 0 : x * f[y]))), rn = N - kn, rs = S - ks;
    return probeWert(num("procedures", ein + "Two of the bars are covered. There are " + N + " " + L.w + " in all, and the average is exactly " + ein2(mean) + " " + L.d + ".\n\n**How many " + L.w + " belong to the covered bar for " + X[i] + "?**", f[i], [f[j], rn, Math.round(rn / 2), Math.max(1, rn - 1), f[i] + 1, f[i] - 1, f[i] + 2], str, 1, "Zwei Unbekannte brauchen **zwei Bedingungen: die Anzahl und die Summe**. Anzahl: " + N + " − " + kn + " = " + rn + " fehlen. Summe: " + N + " · " + de(mean / 10) + " = " + S + ", davon sind " + ks + " sichtbar, es fehlen " + rs + ". Wären alle " + rn + " bei " + X[a] + ", ergäbe das " + rn * X[a] + "; jeder Wechsel zu " + X[b] + " bringt " + (X[b] - X[a]) + " mehr. (" + rs + " − " + rn * X[a] + ") : " + (X[b] - X[a]) + " = " + f[b] + " bei " + X[b] + " und " + f[a] + " bei " + X[a] + ". Gesucht: **" + f[i] + "**.", G, pic),
      (m) => { const r = roh(m), hit = []; for (let p = 0; p <= N; p++) for (let q = 0; q <= N; q++) { const w = r.map(([x, k], y) => [x, k == null ? (y === a ? p : q) : k]); if (sum(w.map((x) => x[1])) === N && Math.abs(sum(w.map((x) => x[0] * x[1])) * 10 - mean * N) < 1e-6) hit.push(big ? q : p); } return hit.length === 1 ? hit[0] : NaN; });
  }

  K.eintragen("daten", "similarity", { punktfehler, kreisluecke, bestand, aenderungsbild, zweiachsen, tabellenbild });
  K.eintragen("daten", "relevant", { jekopf, gestapelt, klima, fahrtbild, stufentarif, alterspyramide });
  K.eintragen("daten", "procedures", { linienraetsel, luecken, verzweigung, entfernungen, haeufigkeit });
})();
