// TMUA, Paper 1: weitere Aufgabenvorlagen quer durch das Raster (Algebra, Zahlen, Logarithmen und Graphen, Analysis,
// Koordinaten und Trigonometrie, Statistik, Geometrie, Abzählen, Reihen, Binom). Jede Vorlage hat acht Optionen, zu jeder
// falschen eine Begründung, einen Hinweis und einen Lösungsweg, und sie rechnet ihre Lösung im Prüfmodus auf einem
// zweiten Weg nach (LW.tmuaProbe, probe.nach): durch Durchzählen, numerisches Integrieren oder Einsetzen.
//   def(name, [Generatoren], [Stufen], make)   trägt die Vorlage in ihre Trainingsthemen, in tmua-test-p1 und ab Stufe 4 in
//                                              den Meistervorrat P1 ein (params.von der Meisterpapers kennt sie damit auch)
(function () {
  "use strict";
  const K = LW.tmuaKit, { gcd, N, F, sgn, lin, quad, base, zahlen, texte, mengen, faktoren, LETTERS } = K;

  Object.assign(LW.glossary, {
    "bearing": "Peilung (Winkel von Norden im Uhrzeigersinn)", "inversely proportional": "umgekehrt proportional", "median": "Median",
    "mode": "häufigster Wert", "frustum": "Kegelstumpf", "cuboid": "Quader", "sphere": "Kugel", "cone": "Kegel", "tap": "Wasserhahn", "tank": "Behälter",
    "standard form": "wissenschaftliche Schreibweise", "histogram": "Histogramm", "collinear": "auf einer Geraden", "position vectors": "Ortsvektoren",
    "perpendicular bisector": "Mittelsenkrechte", "circumference": "Umfang", "melted down": "eingeschmolzen", "adjacent": "nebeneinander",
    "perimeter": "Umfang", "semicircle": "Halbkreis", "inscribed": "einbeschrieben", "neither": "keines von beiden", "even function": "gerade Funktion",
    "strictly": "streng", "constant term": "konstantes Glied", "distinct": "verschieden", "repeated root": "doppelte Nullstelle",
  });

  // ------------------------------------------------------------------ Werkzeug
  const ganz = (r) => (r && r.q === 1 ? N(r.p) : r);
  const pl = (x, y) => F(x.p * y.q + y.p * x.q, x.q * y.q), mi = (x, y) => F(x.p * y.q - y.p * x.q, x.q * y.q);
  const ml = (x, y) => F(x.p * y.p, x.q * y.q), dv = (x, y) => F(x.p * y.q, x.q * y.p);
  /** Vorfaktor: 1 und -1 stehen nicht da */
  const vf = (c) => (c === 1 ? "" : c === -1 ? "-" : String(c));
  /** a x^n + … aus den Koeffizienten, höchste zuerst */
  function poly(c, x) {
    x = x || "x";
    const n = c.length - 1;
    let s = "";
    c.forEach((a, i) => {
      if (!a) return;
      const e = n - i, b = e === 0 ? String(Math.abs(a)) : (Math.abs(a) === 1 ? "" : Math.abs(a)) + x + (e > 1 ? "^{" + e + "}" : "");
      s += s ? (a < 0 ? " - " : " + ") + b : (a < 0 ? "-" : "") + b;
    });
    return s || "0";
  }
  /** a·√b/c, vereinfacht */
  function W(a, b, c) {
    c = c || 1;
    let f = 1;
    for (let k = Math.floor(Math.sqrt(b)); k > 1; k--) if (b % (k * k) === 0) { f = k; b /= k * k; break; }
    const r = F(a * f, c);
    if (b === 1 || a === 0) return ganz(r);
    const z = Math.abs(r.p) === 1 ? "\\sqrt{" + b + "}" : Math.abs(r.p) + "\\sqrt{" + b + "}";
    return { v: r.v * Math.sqrt(b), t: (r.p < 0 ? "-" : "") + (r.q === 1 ? z : "\\frac{" + z + "}{" + r.q + "}"), nb: (d) => W(r.p + d, b, r.q) };
  }
  /** (p/q)·π */
  function PI(p, q) {
    const r = F(p, q || 1), z = Math.abs(r.p) === 1 ? "\\pi" : Math.abs(r.p) + "\\pi";
    return { v: r.v * Math.PI, t: r.p === 0 ? "0" : (r.p < 0 ? "-" : "") + (r.q === 1 ? z : "\\frac{" + z + "}{" + r.q + "}"), nb: (d) => PI(r.p + d, r.q) };
  }
  /** Zahlenaufgabe mit Nachrechnung: q.nach() liefert den Wert auf einem zweiten Weg. */
  function zahl(G, q) {
    const right = ganz(typeof q.right === "number" ? N(q.right) : q.right);
    const wrong = (q.wrong || []).map(([o, why]) => [o == null ? null : typeof o === "number" ? (Number.isInteger(o) ? N(o) : null) : ganz(o), why]);
    const st = zahlen(Object.assign({}, q, { G, right, wrong }));
    return mitProbe(st, q.nach && (() => { const w = q.nach(); return Math.abs(w - right.v) < 1e-6 * Math.max(1, Math.abs(w)) ? null : "Vorlage " + right.v + ", nachgerechnet " + w; }));
  }
  const mitProbe = (st, nach) => { if (LW.tmuaProbe && nach) st.probe = { nach }; return st; };
  /** Textaufgabe; q.nach(md) prüft eine Option: Sie muss genau für die richtige wahr sein. */
  function text(G, q) {
    const st = texte(Object.assign({}, q, { G }));
    return mitProbe(st, q.nach && (() => { for (const o of st.options) if (!!q.nach(o.md) !== !!o.correct) return "Option " + o.md; return null; }));
  }
  /** Simpson, für Nachrechnungen */
  function simpson(f, a, b, n) {
    n = n || 2000;
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return (s * h) / 3;
  }
  /** Nullstellen in [a, b] über Vorzeichenwechsel; die Vorlagen vermeiden Berührpunkte. */
  function nullstellen(f, a, b, n) {
    const out = [];
    n = n || 40000;
    let x0 = a, y0 = f(a);
    if (Math.abs(y0) < 1e-12) out.push(a);
    for (let i = 1; i <= n; i++) {
      const x1 = a + ((b - a) * i) / n, y1 = f(x1);
      if (Math.abs(y1) < 1e-12) out.push(x1);
      else if (Math.abs(y0) >= 1e-12 && y0 * y1 < 0) { let l = x0, r = x1; for (let k = 0; k < 60; k++) { const m = (l + r) / 2; if (f(l) * f(m) <= 0) r = m; else l = m; } out.push((l + r) / 2); }
      x0 = x1; y0 = y1;
    }
    return out.filter((x, i) => i === 0 || x - out[i - 1] > 1e-6);
  }
  const zaehl = (a, b, f) => { let n = 0; for (let k = a; k <= b; k++) if (f(k)) n++; return n; };
  const nCr = (n, k) => { if (k < 0 || k > n) return 0; let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };
  const TRIPEL = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]];

  const NEU = {};
  const def = (name, gens, lv, make) => { NEU[name] = { in: gens, lv, make }; };

  // ================================================================== Algebra

  def("doppeltangewandt", ["tmua-r-algebra"], [2, 3], (G) => {
    const n = G.int(2, 5), b = G.int(1, 6) * G.sign(), t = G.int(-3, 4), a = -n;
    const c = b * (1 + a), f = (x) => a * x + b, r = f(t), falsch = c % (n + 1) === 0 ? n * t + c / (n + 1) : n * t + b;
    return zahl(G, { label: "Algebra · Verkettete Funktionen", right: r, nach: () => { let v = null; for (let bb = -400; bb <= 400; bb++) { const g = (x) => -n * x + bb / 4; if (Math.abs(g(g(0)) - c) < 1e-9 && Math.abs(g(g(1)) - (n * n + c)) < 1e-9) v = g(t); } return v; },
      md: "The function $\\mathrm{f}$ is linear and decreasing, and\n\n$$\\mathrm{f}(\\mathrm{f}(x)) = " + lin(n * n, c) + " \\quad \\text{for all real } x.$$\n\nWhat is the value of $\\mathrm{f}(" + t + ")$?",
      wrong: [
        [falsch, "Das gehört zur steigenden Lösung mit $a = " + n + "$. Verlangt ist eine fallende Funktion, also $a = -" + n + "$."],
        [n * n * t + c, "Das ist $\\mathrm{f}(\\mathrm{f}(" + t + "))$, nicht $\\mathrm{f}(" + t + ")$."],
        [a * t + c, "Der konstante Teil von $\\mathrm{f}(\\mathrm{f}(x))$ ist $ab + b$, nicht $b$ selbst."],
        [a * t - b, "Vorzeichen von $b$: Aus $b(a + 1) = " + c + "$ mit $a + 1 = " + (a + 1) + "$ folgt $b = " + b + "$."],
        [f(t + 1), "Hier wurde $x = " + (t + 1) + "$ eingesetzt."], [-r, "Das Vorzeichen des ganzen Ausdrucks ist vertauscht."],
      ],
      near: "Setze $\\mathrm{f}(x) = ax + b$ an und vergleiche beide Koeffizienten.", hint: "Mit $\\mathrm{f}(x) = ax + b$ ist $\\mathrm{f}(\\mathrm{f}(x)) = a^2x + ab + b$.",
      explain: "Ansatz $\\mathrm{f}(x) = ax + b$: $a^2 = " + n * n + "$ und $ab + b = " + c + "$. Fallend heißt $a = -" + n + "$, dann ist $b \\cdot (" + (a + 1) + ") = " + c + "$, also $b = " + b + "$. $\\mathrm{f}(" + t + ") = " + r + "$." });
  });

  def("umkehrwert", ["tmua-r-algebra", "tmua-r-graphen"], [2, 3], (G) => {
    let a, b, c, x0, k;
    do { a = G.int(1, 5); c = G.int(1, 6) * G.sign(); x0 = G.int(-5, 6); k = G.int(-4, 6); b = k * (x0 + c) - a * x0; } while (x0 + c === 0 || k === a || b === 0 || b === a * c || Math.abs(b) > 40 || k + c === 0);
    const wk = F(a * k + b, k + c);
    return zahl(G, { label: "Algebra · Umkehrfunktion", right: x0, nach: () => { const h = (y) => (b - c * y) / (y - a); return h(k); },
      md: "The function $\\mathrm{f}$ is defined by\n\n$$\\mathrm{f}(x) = \\frac{" + lin(a, b) + "}{" + lin(1, c) + "}, \\qquad x \\ne " + -c + ".$$\n\nWhat is the value of $\\mathrm{f}^{-1}(" + k + ")$?",
      wrong: [
        [wk, "Das ist $\\mathrm{f}(" + k + ")$. Gesucht ist das $x$ mit $\\mathrm{f}(x) = " + k + "$."],
        [wk.p ? F(wk.q, wk.p) : null, "Das ist $\\frac{1}{\\mathrm{f}(" + k + ")}$; die Umkehrfunktion ist nicht der Kehrwert."],
        [-x0, "Vorzeichenfehler beim Sammeln der $x$-Terme."],
        [F(b + c * k, k - a), "Beim Umstellen von $" + k + "(" + lin(1, c) + ") = " + lin(a, b) + "$ wurde $" + c * k + "$ falsch hinübergebracht."],
        [F(b - c * k, k + a), "Die $x$-Terme stehen auf verschiedenen Seiten: Es bleibt $(" + k + " - " + a + ")x$, nicht die Summe."],
      ],
      near: "Löse $\\mathrm{f}(x) = " + k + "$ nach $x$ auf und mache die Probe.", hint: "$\\mathrm{f}^{-1}(" + k + ")$ ist die Zahl $x$, für die $\\mathrm{f}(x) = " + k + "$ gilt. Eine Formel für $\\mathrm{f}^{-1}$ ist nicht nötig.",
      explain: "$" + lin(a, b) + " = " + k + "(" + lin(1, c) + ")$ gibt $" + (a - k === 1 ? "" : a - k === -1 ? "-" : a - k) + "x = " + (k * c - b) + "$, also $x = " + x0 + "$. Probe: $\\mathrm{f}(" + x0 + ") = \\frac{" + (a * x0 + b) + "}{" + (x0 + c) + "} = " + k + "$." });
  });

  def("wertebereich", ["tmua-r-algebra", "tmua-r-graphen"], [2, 3, 4], (G, lv) => {
    const s = G.int(-2, 4), m = G.int(-6, 6), l = G.int(1, 3), r = G.int(l + 1, 5), unten = lv >= 4 ? G.chance(0.5) : false;
    const k = unten ? -1 : 1, p = s - l, q = s + r, f = (x) => k * (x - s) * (x - s) + m;
    const [x1, x2] = G.chance(0.5) ? [p, q] : [s - r, s + l];
    const v = [f(x1), f(x2), m], lo = Math.min(...v), hi = Math.max(...v), nah = f(x1) === lo || f(x1) === hi ? f(x2) : f(x1);
    const iv = (a, b, o) => "$" + a + (o && o[0] ? " < " : " \\le ") + "\\mathrm{f}(x)" + (o && o[1] ? " < " : " \\le ") + b + "$";
    const [e1, e2] = [Math.min(f(x1), f(x2)), Math.max(f(x1), f(x2))];
    const wie = "Der Scheitel bei $x = " + s + "$ liegt im Definitionsbereich, also gehört $\\mathrm{f}(" + s + ") = " + m + "$ dazu.";
    return text(G, { label: "Algebra · Wertebereich", nach: (o) => { let a = 1e9, b = -1e9; for (let i = 0; i <= 5000; i++) { const y = f(x1 + ((x2 - x1) * i) / 5000); a = Math.min(a, y); b = Math.max(b, y); } return o.replace(/\s/g, "") === "$" + Math.round(a) + "\\le\\mathrm{f}(x)\\le" + Math.round(b) + "$"; },
      md: "The function $\\mathrm{f}$ is defined by $\\mathrm{f}(x) = " + poly([k, -2 * k * s, k * s * s + m]) + "$ for $" + x1 + " \\le x \\le " + x2 + "$.\n\nWhat is the range of $\\mathrm{f}$?",
      right: iv(lo, hi),
      wrong: [
        [iv(e1, e2), "Das sind nur die Werte an den Rändern. " + wie],
        [k > 0 ? "$\\mathrm{f}(x) \\ge " + m + "$" : "$\\mathrm{f}(x) \\le " + m + "$", "Das ist der Wertebereich ohne Einschränkung des Definitionsbereichs."],
        [k > 0 ? iv(m, e1) : iv(e2, m), "Der weiter entfernte Rand bringt den extremeren Wert, nicht der nähere."],
        [iv(lo, hi, [1, 1]), "Die Randwerte werden angenommen, denn die Grenzen gehören zum Definitionsbereich und der Scheitelwert zu $x = " + s + "$."],
        [iv(Math.min(m, x1), Math.max(hi, x2)), "Hier sind Werte von $x$ und von $\\mathrm{f}(x)$ vermischt."],
        [iv(x1, x2), "Das ist der Definitionsbereich."],
        [iv(lo - 1, hi), "Rechne den kleinsten Wert noch einmal nach."], [iv(lo, hi + 1), "Rechne den größten Wert noch einmal nach."],
        [k > 0 ? iv(-m - 1, hi + 2) : iv(lo - 2, -m + 1), "Der Scheitelwert hat das falsche Vorzeichen."], [iv(lo + 1, hi - 1), "Beide Grenzen sind um eins verrechnet."],
      ],
      hint: "Ergänze quadratisch und prüfe, ob der Scheitel im Definitionsbereich liegt.",
      explain: "$\\mathrm{f}(x) = " + (k < 0 ? "-" : "") + (s === 0 ? "x^2" : "(x " + sgn(-s) + ")^2") + (m ? " " + sgn(m) : "") + "$. " + wie + " An den Rändern: $\\mathrm{f}(" + x1 + ") = " + f(x1) + "$ und $\\mathrm{f}(" + x2 + ") = " + f(x2) + "$. **Falle:** nur die Ränder einsetzen." });
  });

  def("restlinear", ["tmua-r-algebra"], [3, 4, 5], (G, lv) => {
    let a, b, m, c;
    do { a = G.int(-3, 3); b = G.int(-3, 4); m = G.int(2, 6) * G.sign(); c = G.int(-7, 7); } while (a === b || c === 0);
    const r1 = m * a + c, r2 = m * b + c, d = lv >= 4 ? G.pick([a + b === 0 ? a - 2 : a + b, a - 1, b + 2].filter((x) => x !== a && x !== b)) : null;
    const li = (x) => "$" + lin(1, -x) + "$", w = (p, q) => "$" + (p ? lin(p, q) : q) + "$";
    if (lv >= 4 && d != null) {
      // Q(x)(x-a)(x-b) + mx + c mit bekanntem Rest an einer dritten Stelle: Koeffizient eines Vielfachen
      const z = G.int(1, 4) * G.sign(), r3 = z * (d - a) * (d - b) + m * d + c, e = [0, 1, -1, 2, -2, 3].find((x) => x !== a && x !== b && x !== d), rr = z * (e - a) * (e - b) + m * e + c;
      return zahl(G, { label: "Algebra · Restsatz", right: rr, nach: () => { const L = (x, xs, ys) => xs.reduce((s, xi, i) => s + ys[i] * xs.reduce((p, xj, j) => (j === i ? p : (p * (x - xj)) / (xi - xj)), 1), 0); return L(e, [a, b, d], [r1, r2, r3]); },
        md: "A quadratic polynomial $\\mathrm{p}(x)$ leaves\n\n- remainder $" + r1 + "$ when divided by " + li(a) + ",\n- remainder $" + r2 + "$ when divided by " + li(b) + ",\n- remainder $" + r3 + "$ when divided by " + li(d) + ".\n\nWhat is the remainder when $\\mathrm{p}(x)$ is divided by " + li(e) + "?",
        wrong: [
          [m * e + c, "Das ist nur der lineare Teil durch die ersten beiden Werte. Der dritte Wert passt nicht dazu, also kommt ein Vielfaches von $(" + lin(1, -a) + ")(" + lin(1, -b) + ")$ dazu."],
          [-z * (e - a) * (e - b) + m * e + c, "Der Vorfaktor des quadratischen Teils hat das falsche Vorzeichen."],
          [z * (-e - a) * (-e - b) - m * e + c, "Teilen durch " + li(e) + " heißt $x = " + e + "$ einsetzen, nicht $" + -e + "$."],
          [r1 + r2 + r3, "Reste lassen sich nicht einfach addieren."], [z * (e - a) * (e - b), "Hier fehlt der lineare Teil $" + lin(m, c) + "$."],
        ],
        near: "Bestimme $\\mathrm{p}(x) = k(" + lin(1, -a) + ")(" + lin(1, -b) + ") + mx + n$ aus den drei Werten.", hint: "Der Rest bei Division durch $x - a$ ist $\\mathrm{p}(a)$. Setze $\\mathrm{p}(x) = k(" + lin(1, -a) + ")(" + lin(1, -b) + ") + mx + n$ an.",
        explain: "Nach dem Restsatz gilt $\\mathrm{p}(" + a + ") = " + r1 + "$, $\\mathrm{p}(" + b + ") = " + r2 + "$, $\\mathrm{p}(" + d + ") = " + r3 + "$. Die ersten beiden Werte liegen auf $" + lin(m, c) + "$, also $\\mathrm{p}(x) = k(" + lin(1, -a) + ")(" + lin(1, -b) + ") " + (m < 0 ? "- " : "+ ") + vf(Math.abs(m)) + "x " + sgn(c) + "$. Bei $x = " + d + "$ folgt $k = " + z + "$. Damit $\\mathrm{p}(" + e + ") = " + rr + "$." });
    }
    return text(G, { label: "Algebra · Restsatz", nach: (o) => o === w(m, c) && m * a + c === r1 && m * b + c === r2,
      md: "When the polynomial $\\mathrm{p}(x)$ is divided by " + li(a) + " the remainder is $" + r1 + "$, and when it is divided by " + li(b) + " the remainder is $" + r2 + "$.\n\nWhat is the remainder when $\\mathrm{p}(x)$ is divided by $(" + lin(1, -a) + ")(" + lin(1, -b) + ")$?",
      right: w(m, c),
      wrong: [
        [w(0, r1 * r2), "Reste werden nicht multipliziert."], [w(0, r1 + r2), "Reste werden nicht addiert; außerdem ist der Rest bei quadratischem Teiler im Allgemeinen linear."],
        [w(-m, c), "Prüfe: Bei $x = " + a + "$ muss der Rest $" + r1 + "$ sein."], [w(m, -c), "Prüfe: Bei $x = " + a + "$ muss der Rest $" + r1 + "$ sein."],
        [w(c, m), "Steigung und Achsenabschnitt sind vertauscht."], [w(m, r1), "Der konstante Teil ist nicht der erste Rest, sondern der Wert bei $x = 0$."],
        [w(r1, r2), "Die Reste sind Funktionswerte, keine Koeffizienten."], [w(m + 1, c - a), "Das passt bei $x = " + a + "$, aber nicht bei $x = " + b + "$."], [w(m - 1, c + b), "Das passt bei $x = " + b + "$, aber nicht bei $x = " + a + "$."],
      ],
      hint: "Der Rest ist höchstens linear: $\\mathrm{p}(x) = (\\dots)\\,\\mathrm{q}(x) + mx + n$. Setze die beiden Nullstellen des Teilers ein.",
      explain: "$\\mathrm{p}(x) = (" + lin(1, -a) + ")(" + lin(1, -b) + ")\\,\\mathrm{q}(x) + mx + n$. Einsetzen von $" + a + "$ und $" + b + "$: $" + (a ? vf(a) + "m + " : "") + "n = " + r1 + "$ und $" + (b ? vf(b) + "m + " : "") + "n = " + r2 + "$. Also $m = \\frac{" + r2 + " - " + (r1 < 0 ? "(" + r1 + ")" : r1) + "}{" + b + " - " + (a < 0 ? "(" + a + ")" : a) + "} = " + m + "$ und $n = " + c + "$." });
  });

  def("wurzelsymmetrie", ["tmua-r-algebra"], [3, 4, 5], (G, lv) => {
    let s, p;
    do { s = G.int(1, 7) * G.sign(); p = G.int(1, 6) * G.sign(); } while (s * s - 4 * p <= 0 || Number.isInteger(Math.sqrt(s * s - 4 * p)));
    const S2 = s * s - 2 * p, S3 = s * s * s - 3 * s * p, S4 = S2 * S2 - 2 * p * p;
    const V = G.pick([
      { l: [3], t: "\\alpha^2 + \\beta^2", v: F(S2, 1), f: (x, y) => x * x + y * y, w: "$(\\alpha + \\beta)^2 - 2\\alpha\\beta$" },
      { l: [3], t: "(\\alpha - \\beta)^2", v: F(s * s - 4 * p, 1), f: (x, y) => (x - y) ** 2, w: "$(\\alpha + \\beta)^2 - 4\\alpha\\beta$" },
      { l: [3, 4], t: "\\frac{1}{\\alpha} + \\frac{1}{\\beta}", v: F(s, p), f: (x, y) => 1 / x + 1 / y, w: "$\\frac{\\alpha + \\beta}{\\alpha\\beta}$" },
      { l: [3, 4], t: "\\alpha^3 + \\beta^3", v: F(S3, 1), f: (x, y) => x ** 3 + y ** 3, w: "$(\\alpha + \\beta)^3 - 3\\alpha\\beta(\\alpha + \\beta)$" },
      { l: [4], t: "\\frac{\\alpha}{\\beta} + \\frac{\\beta}{\\alpha}", v: F(S2, p), f: (x, y) => x / y + y / x, w: "$\\frac{\\alpha^2 + \\beta^2}{\\alpha\\beta}$" },
      { l: [4, 5], t: "\\frac{\\alpha^2}{\\beta} + \\frac{\\beta^2}{\\alpha}", v: F(S3, p), f: (x, y) => (x * x) / y + (y * y) / x, w: "$\\frac{\\alpha^3 + \\beta^3}{\\alpha\\beta}$" },
      { l: [4, 5], t: "\\frac{1}{\\alpha^2} + \\frac{1}{\\beta^2}", v: F(S2, p * p), f: (x, y) => 1 / x ** 2 + 1 / y ** 2, w: "$\\frac{\\alpha^2 + \\beta^2}{(\\alpha\\beta)^2}$" },
      { l: [5], t: "\\alpha^4 + \\beta^4", v: F(S4, 1), f: (x, y) => x ** 4 + y ** 4, w: "$(\\alpha^2 + \\beta^2)^2 - 2(\\alpha\\beta)^2$" },
      { l: [5], t: "(\\alpha^2 + 1)(\\beta^2 + 1)", v: F(p * p + S2 + 1, 1), f: (x, y) => (x * x + 1) * (y * y + 1), w: "$(\\alpha\\beta)^2 + \\alpha^2 + \\beta^2 + 1$" },
      { l: [5], t: "\\frac{1}{\\alpha + 1} + \\frac{1}{\\beta + 1}", v: p + s + 1 === 0 ? null : F(s + 2, p + s + 1), f: (x, y) => 1 / (x + 1) + 1 / (y + 1), w: "$\\frac{\\alpha + \\beta + 2}{\\alpha\\beta + \\alpha + \\beta + 1}$" },
    ].filter((x) => x.l.includes(lv) && x.v));
    const D = Math.sqrt(s * s - 4 * p), x1 = (s + D) / 2, x2 = (s - D) / 2;
    return zahl(G, { label: "Algebra · Summe und Produkt der Lösungen", right: V.v, nach: () => V.f(x1, x2),
      md: "The equation $" + quad(-s, p) + " = 0$ has the solutions $\\alpha$ and $\\beta$.\n\nWhat is the value of $" + V.t + "$?",
      wrong: [
        [F(s * s, 1), "$(\\alpha + \\beta)^2$ enthält noch das gemischte Glied $2\\alpha\\beta$."], [V.v.p ? F(-V.v.p, V.v.q) : null, "Vorzeichen: Bei $x^2 + bx + c$ ist die Summe $-b$ und das Produkt $c$."],
        [F(s * s + 2 * p, 1), "$2\\alpha\\beta$ wird abgezogen, nicht addiert."], [F(S3 + 6 * s * p, 1), "Das gemischte Glied hat das falsche Vorzeichen."], [F(s, p), "Das ist $\\frac1\\alpha + \\frac1\\beta$."],
        [F(p, s), "Zähler und Nenner sind vertauscht."], [F(s * s * s, 1), "$(\\alpha + \\beta)^3$ ist nicht $\\alpha^3 + \\beta^3$."], [F(S2, 1), "Das ist $\\alpha^2 + \\beta^2$."],
      ],
      near: "Drücke alles durch $\\alpha + \\beta = " + s + "$ und $\\alpha\\beta = " + p + "$ aus.", hint: "Die Lösungen selbst sind hässlich. Nutze $\\alpha + \\beta$ und $\\alpha\\beta$, die direkt in der Gleichung stehen.",
      explain: "Nach Vieta: $\\alpha + \\beta = " + s + "$, $\\alpha\\beta = " + p + "$. Umgeformt ist $" + V.t + "$ gleich " + V.w + ", das ergibt $" + ganz(V.v).t + "$." });
  });

  def("nichtlinearsystem", ["tmua-r-algebra"], [3, 4], (G) => {
    const n = G.int(3, 9), x = G.int(1, n - 1), y = n - x, art = G.pick(["quad", "summe", "wurzel"]);
    if (x === y) return NEU.nichtlinearsystem.make(G);
    if (art === "summe") {
      const A = n * x, B = n * y;
      return zahl(G, { label: "Algebra · Nichtlineares Gleichungssystem", right: x, min: 0, nach: () => { let r = null; for (let i = 1; i < 400; i++) { const X = i / 4, Y = (A - X * X) / X; if (Y > 0 && Math.abs(Y * Y + X * Y - B) < 1e-9) r = X; } return r; },
        md: "The positive real numbers $x$ and $y$ satisfy\n\n$$x^2 + xy = " + A + ", \\qquad xy + y^2 = " + B + ".$$\n\nWhat is the value of $x$?",
        wrong: [[y, "Das ist $y$."], [n, "Das ist $x + y$."], [x * y, "Das ist $xy$."], [n * n, "Das ist $(x + y)^2$; daraus folgt erst $x + y$."], [A - B > 0 ? A - B : B - A, "Das ist die Differenz der beiden rechten Seiten."]],
        near: "Addiere beide Gleichungen: Links entsteht ein Quadrat.", hint: "Addiere beide Gleichungen.",
        explain: "Die Summe ist $x^2 + 2xy + y^2 = (x + y)^2 = " + n * n + "$, also $x + y = " + n + "$. Die erste Gleichung ist $x(x + y) = " + A + "$, damit $x = \\frac{" + A + "}{" + n + "} = " + x + "$." });
    }
    const q2 = x * x + y * y, frage = art === "quad" ? "xy" : "x^3 + y^3", v = art === "quad" ? x * y : x ** 3 + y ** 3;
    return zahl(G, { label: "Algebra · Nichtlineares Gleichungssystem", right: v, min: 0, nach: () => { const P = (n * n - q2) / 2, D = Math.sqrt(n * n - 4 * P), a = (n + D) / 2, b = (n - D) / 2; return art === "quad" ? a * b : a ** 3 + b ** 3; },
      md: "The real numbers $x$ and $y$ satisfy $x + y = " + n + "$ and $x^2 + y^2 = " + q2 + "$.\n\nWhat is the value of $" + frage + "$?",
      wrong: [[n * n - q2, "Das ist $2xy$."], [art === "quad" ? x ** 3 + y ** 3 : x * y, art === "quad" ? "Das ist $x^3 + y^3$." : "Das ist erst $xy$."], [n ** 3, "$(x + y)^3$ enthält noch gemischte Glieder."], [n * q2, "$(x + y)(x^2 + y^2) = x^3 + y^3 + xy(x + y)$; der letzte Teil fehlt noch."], [n * (n * n - q2), "Prüfe die Formel $x^3 + y^3 = (x + y)(x^2 - xy + y^2)$."], [q2 - x * y, "Das ist $x^2 - xy + y^2$."]],
      near: "Quadriere die erste Gleichung und ziehe die zweite ab.", hint: "$(x + y)^2 = x^2 + 2xy + y^2$ liefert $xy$ ohne Auflösen.",
      explain: "$2xy = " + n * n + " - " + q2 + " = " + (n * n - q2) + "$, also $xy = " + x * y + "$." + (art === "quad" ? "" : " Dann $x^3 + y^3 = (x + y)(x^2 - xy + y^2) = " + n + " \\cdot (" + q2 + " - " + x * y + ") = " + v + "$.") });
  });

  def("kehrwertsumme", ["tmua-r-algebra"], [3, 4, 5], (G, lv) => {
    const k = G.int(3, 6), minus = G.chance(0.4), m = minus ? G.int(1, 5) : k;
    const a2 = minus ? m * m + 2 : m * m - 2, a3 = minus ? m ** 3 + 3 * m : m ** 3 - 3 * m, a4 = a2 * a2 - 2, z = minus ? "-" : "+";
    const e = lv >= 5 ? G.pick([4, 6]) : lv === 4 ? G.pick([3, 4]) : G.pick([2, 3]), v = { 2: a2, 3: a3, 4: a4, 6: a3 * a3 + (minus ? 2 : -2) }[e], ze = minus && e === 3 ? "-" : "+";
    const x = (m + Math.sqrt(m * m + (minus ? 4 : -4))) / 2;
    return zahl(G, { label: "Algebra · Terme umformen", right: v, min: 0, nach: () => Math.round((x ** e + (ze === "-" ? -1 : 1) / x ** e) * 1e6) / 1e6,
      md: "The real number $x$ satisfies $x " + z + " \\dfrac{1}{x} = " + m + "$.\n\nWhat is the value of $x^{" + e + "} " + ze + " \\dfrac{1}{x^{" + e + "}}$?",
      wrong: [
        [m ** e, "Beim Potenzieren von $x " + z + " \\frac1x$ entstehen gemischte Glieder; sie fehlen."], [e === 2 ? m * m + (minus ? -2 : 2) : null, "Das gemischte Glied ist $" + (minus ? "-" : "+") + "2$ und muss auf die andere Seite."],
        [e === 3 ? m ** 3 + (minus ? -3 : 3) * m : null, "Das gemischte Glied $3\\left(x " + z + " \\frac1x\\right)$ hat das falsche Vorzeichen."], [e === 4 ? a2 * a2 : null, "Von $\\left(x^2 + \\frac{1}{x^2}\\right)^2$ muss noch $2$ abgezogen werden."],
        [e === 4 ? a2 * a2 + 2 : null, "Das gemischte Glied $2$ wird abgezogen."], [e === 6 ? a3 * a3 : null, "Beim Quadrieren von $x^3 " + (minus ? "-" : "+") + " \\frac{1}{x^3}$ fehlt noch das gemischte Glied."], [e === 6 ? a3 * a3 + (minus ? -2 : 2) : null, "Das gemischte Glied hat das falsche Vorzeichen."],
        [a2, "Das ist $x^2 + \\frac{1}{x^2}$."], [a3, "Das ist der Wert für den Exponenten $3$."], [m * e, "Potenzieren ist nicht Vervielfachen."], [a4, "Das ist der Wert für den Exponenten $4$."],
      ],
      near: "Quadriere (oder potenziere) $x " + z + " \\frac1x$ und ordne.", hint: "$\\left(x " + z + " \\frac1x\\right)^2 = x^2 " + z + " 2 + \\frac{1}{x^2}$. Das gemischte Glied ist eine Zahl.",
      explain: "$x^2 + \\frac{1}{x^2} = " + m + "^2 " + (minus ? "+" : "-") + " 2 = " + a2 + "$." + (e === 3 || e === 6 ? " $x^3 " + (minus ? "-" : "+") + " \\frac{1}{x^3} = " + m + "^3 " + (minus ? "+" : "-") + " 3 \\cdot " + m + " = " + a3 + "$." : "") + (e === 4 ? " Noch einmal quadrieren: $x^4 + \\frac{1}{x^4} = " + a2 + "^2 - 2 = " + a4 + "$." : "") + (e === 6 ? " Quadrieren: $x^6 + \\frac{1}{x^6} = " + a3 + "^2 " + (minus ? "+" : "-") + " 2 = " + v + "$." : "") });
  });

  def("wurzelschachtel", ["tmua-r-algebra"], [4, 5], (G) => {
    let m, n; do { m = G.int(3, 15); n = G.int(2, m - 1); } while (Number.isInteger(Math.sqrt(m * n)) || Number.isInteger(Math.sqrt(m)) || Number.isInteger(Math.sqrt(n)));
    const s = m + n, plus = G.chance(0.5), iw = W(2, m * n), w1 = "\\sqrt{" + s + " + " + iw.t + "}", w2 = "\\sqrt{" + s + " - " + iw.t + "}";
    const right = plus ? W(2, m) : W(2, n);
    return zahl(G, { label: "Algebra · Verschachtelte Wurzeln", right, min: 0, nach: () => Math.sqrt(s + 2 * Math.sqrt(m * n)) + (plus ? 1 : -1) * Math.sqrt(s - 2 * Math.sqrt(m * n)),
      md: "What is the value of\n\n$$" + w1 + (plus ? " + " : " - ") + w2 + "\\,?$$",
      wrong: [
        [plus ? W(2, n) : W(2, m), "Das ist der Wert mit dem anderen Rechenzeichen zwischen den Wurzeln."], [W(2, s), "Wurzeln lassen sich nicht summandenweise zusammenfassen."], [plus ? W(1, 4 * s) : W(1, 2 * s), "Die inneren Wurzeln heben sich erst auf, wenn man den ganzen Ausdruck quadriert, und dann bleibt ein gemischtes Glied."],
        [4 * (plus ? m : n), "Das ist das Quadrat des gesuchten Wertes."], [W(1, plus ? m : n), "Beide Wurzeln tragen denselben Teil bei: Er zählt doppelt."], [W(2, m * n), "Das ist nur die innere Wurzel."], [m - n, "Das ist das Produkt der beiden Wurzeln, das beim Quadrieren im gemischten Glied steht."],
      ],
      near: "Quadriere den ganzen Ausdruck. Das gemischte Glied ist $2\\sqrt{(m - n)^2}$.", hint: "Quadriere den ganzen Ausdruck oder suche $m$ und $n$ mit $m + n = " + s + "$ und $mn = " + m * n + "$.",
      explain: "$" + m + " + " + n + " = " + s + "$ und $2\\sqrt{" + m + " \\cdot " + n + "} = " + iw.t + "$, also ist $" + s + " \\pm " + iw.t + " = (\\sqrt{" + m + "} \\pm \\sqrt{" + n + "})^2$. Der Ausdruck ist $(\\sqrt{" + m + "} + \\sqrt{" + n + "}) " + (plus ? "+" : "-") + " (\\sqrt{" + m + "} - \\sqrt{" + n + "}) = " + right.t + "$." });
  });

  def("bruchungleichung", ["tmua-r-algebra"], [3, 4], (G, lv) => {
    const [a, b, c] = G.pickN([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 3).sort((x, y) => x - y), B = G.int(8, 10);
    const nenner = G.pick([a, b, c]), z = [a, b, c].filter((x) => x !== nenner), pos = G.chance(0.5), gleich = G.chance(0.5);
    const ok = (n) => { if (n === nenner) return false; const v = ((n - z[0]) * (n - z[1])) / (n - nenner); return pos ? (gleich ? v >= 0 : v > 0) : gleich ? v <= 0 : v < 0; };
    const r = zaehl(-B, B, ok), rel = pos ? (gleich ? "\\ge" : ">") : gleich ? "\\le" : "<", K1 = (x) => (x === 0 ? "n" : "(" + lin(1, -x, "n") + ")");
    const and = zaehl(-B, B, (n) => { const v = (n - z[0]) * (n - z[1]) * (n - nenner); return pos ? v < 0 : v > 0; }), mitN = zaehl(-B, B, (n) => { const v = (n - z[0]) * (n - z[1]); return pos ? v >= 0 : v <= 0; });
    return zahl(G, { label: "Algebra · Ungleichungen", right: r, min: 0, max: 2 * B + 1, nach: () => { let k = 0; for (let n = -B; n <= B; n++) { const s = [n - z[0], n - z[1], n - nenner].map(Math.sign); if (s[2] === 0) continue; const p = s[0] * s[1] * s[2]; if (p === 0 ? gleich : pos ? p > 0 : p < 0) k++; } return k; },
      md: "How many integers $n$ with $-" + B + " \\le n \\le " + B + "$ satisfy\n\n$$\\frac{" + K1(z[0]) + K1(z[1]) + "}{" + lin(1, -nenner, "n") + "} " + rel + " 0\\,?$$",
      wrong: [
        [gleich ? r + 1 : r + 2, gleich ? "$n = " + nenner + "$ ist nicht erlaubt: Dort wird durch null geteilt." : "Die Nullstellen des Zählers gehören bei einer strengen Ungleichung nicht dazu."], [gleich ? r - 2 : r + 1, gleich ? "Die beiden Nullstellen des Zählers erfüllen die Ungleichung mit Gleichheit." : "$n = " + nenner + "$ ist nicht erlaubt: Dort wird durch null geteilt."],
        [and, "Das zählt die Zahlen mit dem falschen Vorzeichen."], [mitN, "Mit dem Nenner zu multiplizieren dreht das Zeichen um, wenn er negativ ist; hier wurde nur der Zähler betrachtet."], [2 * B + 1 - r, "Das sind die Zahlen, die die Ungleichung nicht erfüllen."],
      ],
      near: "Zeichne eine Vorzeichentabelle mit den Stellen $" + a + ", " + b + ", " + c + "$ und zähle die ganzen Zahlen einzeln.", hint: "Das Vorzeichen wechselt an jeder der drei Stellen. Lege eine Vorzeichentabelle an.",
      explain: "Vorzeichenwechsel bei $" + a + "$, $" + b + "$ und $" + c + "$. Rechts von $" + c + "$ ist der Bruch positiv, dann wechselt das Zeichen jedes Mal: positiv für $" + a + " < n < " + b + "$ und $n > " + c + "$, negativ für $n < " + a + "$ und $" + b + " < n < " + c + "$. " + (gleich ? "Die Nullstellen des Zählers zählen mit, $" + nenner + "$ nicht. " : "Keine der drei Stellen zählt mit. ") + "Das sind $" + r + "$ ganze Zahlen." });
  });

  def("betragquadrat", ["tmua-r-algebra", "tmua-r-graphen"], [3, 4], (G) => {
    const a = G.int(2, 9), art = G.pick(["klein", "gleich", "gross"]), c = art === "gleich" ? a : art === "klein" ? G.int(1, a - 1) : G.int(a + 1, a + 6), n = art === "klein" ? 4 : art === "gleich" ? 3 : 2;
    const sq = 2 * (a + c) + (c < a ? 2 * (a - c) : 0), zweite = G.chance(0.5);
    return zahl(G, { label: "Algebra · Betragsgleichungen", right: zweite ? sq : n, min: 0, nach: () => { const L = new Set(); for (const s of [a + c, a - c]) if (s >= 0) { L.add(Math.sqrt(s)); L.add(-Math.sqrt(s) || 0); } return zweite ? [...L].reduce((x, y) => x + y * y, 0) : L.size; },
      md: zweite ? "What is the sum of the **squares** of all the real solutions of $|x^2 - " + a + "| = " + c + "$?" : "How many distinct real solutions does the equation $|x^2 - " + a + "| = " + c + "$ have?",
      wrong: zweite ? [[2 * (a + c), art === "klein" ? "Es fehlt der Fall $x^2 - " + a + " = -" + c + "$." : "Prüfe auch den zweiten Fall."], [a + c, "Zu jedem Wert von $x^2$ gehören zwei Lösungen."], [4 * a, "Der Fall $x^2 = " + (a - c) + "$ liefert nur dann Lösungen, wenn die rechte Seite nicht negativ ist."], [2 * a, "Beide Fälle getrennt lösen und erst dann addieren."], [0, "Das ist die Summe der Lösungen, nicht die ihrer Quadrate."], [2 * c, "Rechne $x^2 = " + a + " \\pm " + c + "$."]] :
        [[4, "Vier Lösungen gibt es nur, wenn $" + a + " - " + c + "$ positiv ist."], [2, "Der zweite Fall $x^2 = " + a + " - " + c + "$ liefert hier auch etwas."], [3, "Drei Lösungen gibt es nur, wenn einer der Fälle $x^2 = 0$ ergibt."], [0, "$x^2 = " + (a + c) + "$ hat immer zwei Lösungen."], [1, "Lösungen treten hier paarweise auf, außer $x = 0$."], [5, "Eine quadratische Gleichung hat höchstens zwei Lösungen, zwei Fälle also höchstens vier."], [6, "Zwei Fälle mit je höchstens zwei Lösungen ergeben höchstens vier."], [8, "Zwei Fälle mit je höchstens zwei Lösungen ergeben höchstens vier."]],
      near: "Löse $x^2 = " + (a + c) + "$ und $x^2 = " + (a - c) + "$ getrennt.", hint: "Betrag auflösen heißt zwei Fälle: $x^2 - " + a + " = " + c + "$ oder $x^2 - " + a + " = -" + c + "$.",
      explain: "$x^2 = " + (a + c) + "$ hat zwei Lösungen. $x^2 = " + (a - c) + "$ hat " + (art === "klein" ? "ebenfalls zwei" : art === "gleich" ? "nur $x = 0$" : "keine") + ". " + (zweite ? "Summe der Quadrate: $2 \\cdot " + (a + c) + (c < a ? " + 2 \\cdot " + (a - c) : "") + " = " + sq + "$." : "Zusammen $" + n + "$.") });
  });

  def("exponentensystem", ["tmua-r-algebra", "tmua-r-graphen"], [2, 3], (G) => {
    const x = G.int(-3, 5), y = G.int(-3, 4), b1 = G.pick([2, 3]), b2 = b1 === 2 ? G.pick([3, 5]) : 2, A = x + 2 * y, B = x - y;
    if (x === 0 || y === 0 || Math.abs(A) > 7 || Math.abs(B) > 5 || x === y) return NEU.exponentensystem.make(G);
    const r = (b, e) => (e >= 0 ? String(b ** e) : "\\frac{1}{" + b ** -e + "}"), art = G.pick([["x + y", x + y], ["xy", x * y], ["x", x]]);
    return zahl(G, { label: "Algebra · Exponentialgleichungen", right: art[1], nach: () => { for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) if (Math.abs(b1 ** i * (b1 * b1) ** j - b1 ** A) < 1e-9 && Math.abs(b2 ** i / b2 ** j - b2 ** B) < 1e-9) return { "x + y": i + j, xy: i * j, x: i }[art[0]]; return NaN; },
      md: "Given that\n\n$$" + b1 + "^{x} \\times " + b1 * b1 + "^{y} = " + r(b1, A) + " \\quad\\text{and}\\quad \\frac{" + b2 + "^{x}}{" + b2 + "^{y}} = " + r(b2, B) + ",$$\n\nwhat is the value of $" + art[0] + "$?",
      wrong: [[A, "$" + b1 * b1 + "^y = " + b1 + "^{2y}$: Die erste Gleichung liefert $x + 2y = " + A + "$, nicht $x + y$."], [B, "Das ist $x - y$."], [y, "Das ist $y$."], [x === art[1] ? x * y : x, x === art[1] ? "Das ist $xy$." : "Das ist $x$."], [x + y === art[1] ? x * y : x + y, x + y === art[1] ? "Das ist $xy$." : "Das ist $x + y$."], [-art[1], "Vorzeichen: Ein Kehrwert heißt negativer Exponent."]],
      near: "Schreibe beide Gleichungen mit gleicher Basis und vergleiche die Exponenten.", hint: "Schreibe $" + b1 * b1 + "$ als $" + b1 + "^2$ und vergleiche in beiden Gleichungen die Exponenten.",
      explain: "$x + 2y = " + A + "$ und $x - y = " + B + "$. Subtrahieren: $3y = " + (A - B) + "$, also $y = " + y + "$ und $x = " + x + "$. Gesucht: $" + art[0] + " = " + art[1] + "$." });
  });

  def("produktmaximum", ["tmua-r-algebra", "tmua-r-analysis"], [3, 4], (G) => {
    const a = G.int(1, 5), b = G.int(1, 5), m = G.int(1, 5), c = 2 * a * b * m, v = F(c * c, 4 * a * b);
    if (gcd(a, b) > 1) return NEU.produktmaximum.make(G);
    return zahl(G, { label: "Algebra · Größter Wert", right: v, min: 0, nach: () => { let M = -1e9; for (let i = 0; i <= 20000; i++) { const x = ((c / a) * i) / 20000; M = Math.max(M, (x * (c - a * x)) / b); } return Math.round(M * 1e4) / 1e4; },
      md: "The real numbers $x$ and $y$ satisfy $" + vf(a) + "x + " + vf(b) + "y = " + c + "$.\n\nWhat is the greatest possible value of $xy$?",
      wrong: [[F(c * c, 4), "Hier wurde so gerechnet, als hieße die Bedingung $x + y = " + c + "$."], [F(c * c, a * b), "Der Faktor $\\frac14$ aus der quadratischen Ergänzung fehlt."], [F(c * c, 2 * a * b), "Der Scheitel liegt in der Mitte der Nullstellen; der Faktor ist $\\frac14$, nicht $\\frac12$."], [F(c, 2 * a), "Das ist der Wert von $x$, bei dem das Maximum liegt."], [F(c, 2 * b), "Das ist der zugehörige Wert von $y$."], [F(c * c, (a + b) * (a + b)), "$x = y$ liefert das Maximum nur bei gleichen Koeffizienten."]],
      near: "Setze $y$ aus der Bedingung ein und bestimme den Scheitel der Parabel.", hint: "Ersetze $y$: $xy$ wird zu einer nach unten geöffneten Parabel in $x$.",
      explain: "$xy = x \\cdot \\frac{" + c + " - " + vf(a) + "x}{" + b + "}$ ist eine nach unten geöffnete Parabel mit den Nullstellen $0$ und $" + F(c, a).t + "$. Der Scheitel liegt bei $x = " + F(c, 2 * a).t + "$, dort ist $y = " + F(c, 2 * b).t + "$ und $xy = " + ganz(v).t + "$." });
  });

  def("zweivariablen", ["tmua-r-algebra"], [3, 4, 5], (G, lv) => {
    const a = G.int(1, 5) * G.sign(), b = G.int(1, 5) * G.sign(), m = G.int(-9, 9);
    const T = (c, s) => (c === 0 ? "" : (c < 0 ? " - " : " + ") + (Math.abs(c) === 1 && s ? "" : Math.abs(c)) + s);
    if (lv >= 5) { // (x + y - a)^2 + (y - b)^2 + m, ausmultipliziert
      const c = a * a + b * b + m, f = (x, y) => x * x + 2 * x * y + 2 * y * y - 2 * a * x - 2 * (a + b) * y + c;
      return zahl(G, { label: "Algebra · Quadratische Ergänzung in zwei Variablen", right: m, nach: () => { const y = b, x = a - b; const h = 1e-3; let M = f(x, y); for (const [p, q] of [[h, 0], [-h, 0], [0, h], [0, -h], [h, -h], [-h, h]]) if (f(x + p, y + q) < M - 1e-12) return NaN; return M; },
        md: "What is the least value of\n\n$$x^2 + 2xy + 2y^2" + T(-2 * a, "x") + T(-2 * (a + b), "y") + T(c, "") + "$$\n\nas $x$ and $y$ vary over all real numbers?",
        wrong: [[c, "Das ist der Wert bei $x = y = 0$."], [m - b * b, "Das zweite Quadrat ist noch nicht berücksichtigt: Auch $y$ lässt sich ergänzen."], [m + a * a, "Prüfe die erste Ergänzung: $(x + y - a)^2$ enthält $a^2$."], [m + b * b, "Prüfe die zweite Ergänzung."], [0, "Quadrate sind mindestens null, aber es bleibt eine Konstante stehen."], [-m, "Das Vorzeichen der übrigen Konstante ist falsch."]],
        near: "Ergänze zuerst nach $x$ (mit $y$ als Zahl), dann den Rest nach $y$.", hint: "Betrachte den Ausdruck als quadratischen Term in $x$: $(x + y - \\dots)^2$. Was übrig bleibt, hängt nur noch von $y$ ab.",
        explain: "$(x + y " + sgn(-a) + ")^2 + (y " + sgn(-b) + ")^2" + T(m, "") + "$ ergibt ausmultipliziert genau den Ausdruck. Beide Quadrate werden gleichzeitig null bei $y = " + b + "$, $x = " + (a - b) + "$. Der kleinste Wert ist $" + m + "$." });
    }
    const p = G.pick([1, 1, 2, 3]), c = a * a + p * b * b + m;
    return zahl(G, { label: "Algebra · Quadratische Ergänzung in zwei Variablen", right: m, nach: () => { let M = 1e9; for (let i = -40; i <= 40; i++) for (let j = -40; j <= 40; j++) M = Math.min(M, (i / 2) ** 2 + p * (j / 2) ** 2 - (2 * a * i) / 2 - (2 * p * b * j) / 2 + c); return M; },
      md: "What is the least value of $x^2 + " + vf(p) + "y^2" + T(-2 * a, "x") + T(-2 * p * b, "y") + T(c, "") + "$ as $x$ and $y$ vary over all real numbers?",
      wrong: [[c, "Das ist der Wert bei $x = y = 0$."], [c - a * a, "Hier ist nur nach $x$ ergänzt."], [c - p * b * b, "Hier ist nur nach $y$ ergänzt."], [c + a * a + p * b * b, "Beim Ergänzen wird abgezogen, was man hinzufügt."], [p > 1 ? c - a * a - b * b : c - 2 * a * a, p > 1 ? "Beim Ausklammern von $" + p + "$ wird auch die Ergänzung mit $" + p + "$ multipliziert." : "Prüfe beide Ergänzungen einzeln."], [0, "Quadrate sind mindestens null, aber es bleibt eine Konstante stehen."]],
      near: "Ergänze beide Variablen getrennt.", hint: "Ergänze quadratisch, getrennt nach $x$ und nach $y$.",
      explain: "$(x " + sgn(-a) + ")^2 + " + vf(p) + "(y " + sgn(-b) + ")^2" + T(m, "") + "$. Beide Quadrate werden null bei $x = " + a + "$, $y = " + b + "$; dort ist der Wert $" + m + "$." });
  });

  def("potenzvergleich", ["tmua-r-algebra", "tmua-r-zahlen"], [3, 4], (G) => {
    const t = G.pick([10, 12, 20, 24, 30]), groß = G.chance(0.5);
    const kand = []; for (const b of [2, 3, 5, 6, 7, 10, 11]) for (const e of [1, 2, 3, 4, 5, 6, 7]) { const v = b ** e; if (v >= 20 && v <= 160 && e > 1) kand.push({ b, e: e * t, v, k: e }); }
    const nach = {}; G.shuffle(kand).forEach((x) => { if (!nach[x.v]) nach[x.v] = x; });
    const w = G.pickN(Object.values(nach), 8);
    if (w.length < 8 || new Set(w.map((x) => x.b)).size < 4) return NEU.potenzvergleich.make(G);
    w.sort((x, y) => (groß ? y.v - x.v : x.v - y.v));
    const T = (x) => "$" + x.b + "^{" + x.e + "}$", R = w[0];
    return text(G, { label: "Zahlen · Potenzen vergleichen", nach: (o) => { const m = o.match(/(\d+)\^\{(\d+)\}/), L = w.map((x) => x.e * Math.log(x.b)), v = m[2] * Math.log(m[1]); return Math.abs(v - (groß ? Math.max(...L) : Math.min(...L))) < 1e-9; },
      md: "Which one of the following numbers is the **" + (groß ? "greatest" : "least") + "**?", right: T(R),
      wrong: w.slice(1).map((x) => [T(x), "$" + x.b + "^{" + x.e + "} = (" + x.b + "^{" + x.k + "})^{" + t + "} = " + x.v + "^{" + t + "}$, " + (groß ? "kleiner" : "größer") + " als $" + R.v + "^{" + t + "}$."]),
      hint: "Alle Exponenten sind durch $" + t + "$ teilbar.", explain: "Schreibe jede Zahl als $" + t + "$-te Potenz. $" + R.b + "^{" + R.e + "} = " + R.v + "^{" + t + "}$ hat die " + (groß ? "größte" : "kleinste") + " Basis; die anderen Basen sind $" + w.slice(1).map((x) => x.v).join(", ") + "$." });
  });

  def("wurzellage", ["tmua-r-algebra"], [4, 5], (G, lv) => {
    const m = G.int(1, 5), q = m * m, zwei = lv >= 5 && G.chance(0.6);
    if (zwei) { // eine Lösung kleiner, eine größer als a
      const a = G.int(1, 4), c = G.pick([-6, -4, -2, 2, 3, 4, 6, 8]), g = -(a * a + c) / a;
      if (!Number.isInteger(g) || g === 0) return NEU.wurzellage.make(G, lv);
      const S = [[g, "<"], [g, ">"], [g, "\\le"], [-g, "<"], [-g, ">"], [2 * a, "<"], [-2 * a, "<"], [g + a, "<"], [g - 1, "<"], [g + 1, "<"]].map(([z, r]) => ({ md: "$k " + r + " " + z + "$", hat: (k) => (r === "<" ? k < z : r === ">" ? k > z : k <= z) }));
      const wahr = (k) => { const D = k * k - 4 * c; if (D <= 0) return false; const x1 = (-k - Math.sqrt(D)) / 2, x2 = (-k + Math.sqrt(D)) / 2; return x1 < a - 1e-9 && x2 > a + 1e-9; };
      const tests = []; for (let k = -40; k <= 40; k++) tests.push({ v: k / 2, t: F(k, 2).t });
      const seen = new Set(), sets = S.filter((s) => { const key = tests.map((t) => (s.hat(t.v) ? 1 : 0)).join(""); return !seen.has(key) && seen.add(key); }).slice(0, 8);
      if (sets.length < 8) return NEU.wurzellage.make(G, lv);
      const st = mengen({ label: "Algebra · Lage der Lösungen", name: "k", wahr, tests, sets,
        md: "What is the complete set of values of $k$ for which the equation $x^2 + kx " + sgn(c) + " = 0$ has one solution less than $" + a + "$ and one solution greater than $" + a + "$?",
        grund: (k) => "Bei $x = " + a + "$ hat die Parabel den Wert $" + ganz(F(Math.round(2 * (a * a + k * a + c)), 2)).t + "$" + (a * a + k * a + c < 0 ? ", also negativ: $" + a + "$ liegt zwischen den Lösungen." : ", nicht negativ: $" + a + "$ liegt nicht zwischen zwei Lösungen."),
        hint: "Eine nach oben geöffnete Parabel ist genau zwischen ihren Nullstellen negativ. Was heißt das für den Wert bei $x = " + a + "$?",
        explain: "$" + a + "$ liegt genau dann zwischen den Lösungen, wenn der Term dort negativ ist: $" + a * a + " + " + vf(a) + "k " + sgn(c) + " < 0$, also $k < " + g + "$. Eine Bedingung an die Diskriminante ist nicht nötig: Nimmt die Parabel einen negativen Wert an, dann hat sie zwei Nullstellen." });
      return st;
    }
    const pos = G.chance(0.5), S = (a, b) => ({ md: a, hat: b });
    const sets = [S("$k > " + 2 * m + "$", (k) => k > 2 * m), S("$k \\ge " + 2 * m + "$", (k) => k >= 2 * m), S("$k < -" + 2 * m + "$", (k) => k < -2 * m), S("$k \\le -" + 2 * m + "$", (k) => k <= -2 * m), S("$k < -" + 2 * m + "$ or $k > " + 2 * m + "$", (k) => Math.abs(k) > 2 * m), S("$-" + 2 * m + " < k < " + 2 * m + "$", (k) => Math.abs(k) < 2 * m), S("$k > 0$", (k) => k > 0), S("$k < 0$", (k) => k < 0)];
    return mengen({ label: "Algebra · Lage der Lösungen", name: "k", wahr: (k) => { const D = k * k - 4 * q; if (D <= 0) return false; const x1 = (k - Math.sqrt(D)) / 2, x2 = (k + Math.sqrt(D)) / 2; return pos ? x1 > 0 : x2 < 0; }, sets,
      tests: [2 * m, -2 * m, 2 * m + 1, -2 * m - 1, 1, -1, 0].map((v) => ({ v, t: String(v) })),
      md: "What is the complete set of values of the constant $k$ for which the equation $x^2 - kx + " + q + " = 0$ has two distinct solutions, both of them **" + (pos ? "positive" : "negative") + "**?",
      grund: (k) => { const D = k * k - 4 * q; return D < 0 ? "Die Diskriminante ist negativ, es gibt keine Lösung." : D === 0 ? "Die Diskriminante ist null, es gibt nur eine Lösung." : "Die Summe der Lösungen ist $" + k + "$ und ihr Produkt $" + q + "$, beide sind also " + (k > 0 ? "positiv" : "negativ") + "."; },
      hint: "Produkt der Lösungen $" + q + "$, Summe $k$. Was sagt das über die Vorzeichen? Und wann gibt es zwei Lösungen?",
      explain: "Zwei Lösungen: $k^2 - " + 4 * q + " > 0$, also $k < -" + 2 * m + "$ oder $k > " + 2 * m + "$. Ihr Produkt $" + q + "$ ist positiv, sie haben also gleiches Vorzeichen, und zwar das ihrer Summe $k$. Beide " + (pos ? "positiv" : "negativ") + " heißt $k " + (pos ? "> " + 2 * m : "< -" + 2 * m) + "$." });
  });

  // ================================================================== Zahlen und Verhältnisse

  def("normdarstellung", ["tmua-r-zahlen"], [2, 3], (G) => {
    const a = G.pick([2, 3, 4, 5, 6]), e1 = G.int(3, 7), k = G.pick([2, 3]), c = G.pick([2, 4, 5, 8]), e2 = G.int(3, 6), z = F(a ** k, c);
    let m = z.v, e = k * e1 + e2; while (m >= 10) { m /= 10; e++; } while (m < 1) { m *= 10; e--; }
    m = G.round(m, 6); if (String(m).length > 6) return NEU.normdarstellung.make(G);
    const T = (x, y) => ({ v: x * 10 ** y, t: G.round(x, 6) + " \\times 10^{" + y + "}" });
    return zahl(G, { label: "Zahlen · Standard form", right: T(m, e), nach: () => (a * 10 ** e1) ** k / (c * 10 ** -e2),
      md: "What is the value of\n\n$$\\frac{(" + a + " \\times 10^{" + e1 + "})^{" + k + "}}{" + c + " \\times 10^{-" + e2 + "}}$$\n\nin standard form?",
      wrong: [[T(m, e - 2 * e2), "Durch $10^{-" + e2 + "}$ zu teilen heißt mit $10^{" + e2 + "}$ zu multiplizieren."], [T(m, e - k * e1 + e1 + k), "Potenzen von Potenzen: Die Exponenten werden multipliziert, nicht addiert."], [T(m, e + 1), "Eine Zehnerpotenz zu viel beim Normieren der Vorzahl."], [T(m, e - 1), "Eine Zehnerpotenz zu wenig beim Normieren der Vorzahl."], [T(m, e + 2), "Zähle die Zehnerpotenzen noch einmal."], [T(m, e - 3), "Zähle die Zehnerpotenzen noch einmal."], [T(m, e + 3), "Zähle die Zehnerpotenzen noch einmal."], [T(m, e - 2), "Zähle die Zehnerpotenzen noch einmal."], [T(m, e - 4), "Zähle die Zehnerpotenzen noch einmal."]],
      near: "Trenne Vorzahlen und Zehnerpotenzen.", hint: "Rechne Vorzahlen und Zehnerpotenzen getrennt.",
      explain: "Vorzahl: $\\frac{" + a + "^" + k + "}{" + c + "} = " + G.tex(z.v, 6) + "$. Exponenten: $" + e1 + " \\cdot " + k + " + " + e2 + " = " + (k * e1 + e2) + "$. Normiert: $" + G.tex(m, 6) + " \\cdot 10^{" + e + "}$." });
  });

  def("ueberschlag", ["tmua-r-zahlen"], [2, 3], (G) => {
    const w = G.pick([4, 5, 6, 7, 8, 9]), q = G.pick([2, 3, 4, 5, 6]), n = G.pick([2, 3, 4, 5]), u = (x, d) => String(G.round(x + G.sign() * G.pick([0.01, 0.02, 0.03]) * x, d));
    const v = (w * q * q) / (n / 10), z = [w * w + G.pick([-0.7, 0.8, 0.6]), q + G.pick([-0.03, 0.04]), n / 10 + G.pick([0.002, -0.003])].map((x) => String(G.round(x, 3)));
    const kand = [[v / 100, "Durch $" + z[2] + "$ zu teilen vergrößert; zusammen fehlen zwei Stellen."], [v / 10, "Durch $0." + n + "$ zu teilen heißt mit $" + F(10, n).t + "$ zu multiplizieren; hier fehlt eine Stelle."], [v * 10, "Eine Stelle zu viel."], [v / 2, "Runde jeden Faktor auf eine geltende Ziffer und rechne noch einmal."], [v * 2, "Runde jeden Faktor auf eine geltende Ziffer und rechne noch einmal."], [v / 5, "Prüfe das Quadrat: $" + q + "^2 = " + q * q + "$."], [v * 5, "Die Wurzel wurde nicht gezogen."], [v / 20, "Runde jeden Faktor auf eine geltende Ziffer und rechne noch einmal."], [v * 20, "Runde jeden Faktor auf eine geltende Ziffer und rechne noch einmal."]];
    const O = (x) => ({ v: x, t: String(G.round(x, 3)) });
    return zahl(G, { label: "Zahlen · Überschlag", right: O(v), nach: () => { const g = (Math.sqrt(+z[0]) * z[1] ** 2) / +z[2]; return Math.abs(Math.log(g / v)) < 0.12 ? v : g; },
      md: "Which one of the following is closest to the value of\n\n$$\\frac{\\sqrt{" + z[0] + "} \\times " + z[1] + "^2}{" + z[2] + "}\\,?$$", wrong: kand.map(([x, y]) => [O(x), y]),
      near: "Runde jeden Faktor.", hint: "Runde jeden Faktor so, dass sich die Wurzel ziehen und leicht dividieren lässt.",
      explain: "$\\sqrt{" + z[0] + "} \\approx " + w + "$, $" + z[1] + "^2 \\approx " + q * q + "$ und $" + z[2] + " \\approx 0{,}" + n + "$. Also etwa $\\frac{" + w * q * q + "}{0{,}" + n + "} = " + G.tex(v, 1) + "$." });
  });

  def("messgrenzen", ["tmua-schranken", "tmua-r-zahlen"], [3, 4, 5], (G, lv) => {
    const art = G.pick(lv >= 4 ? ["tempo", "differenz", "quotient"] : ["rechteck", "differenz"]);
    if (art === "rechteck") {
      const a = G.int(5, 14), b = G.int(3, a - 1), v = F((2 * a + 1) * (2 * b + 1), 4);
      return zahl(G, { label: "Zahlen · Messgrenzen", right: v, nach: () => (a + 0.5) * (b + 0.5), md: "The sides of a rectangle are measured as $" + a + "$ cm and $" + b + "$ cm, each correct to the nearest centimetre. The area of the rectangle is less than $A$ cm².\n\nWhat is the least possible value of $A$ for which this must be true?",
        wrong: [[a * b, "Das ist die Fläche mit den gerundeten Werten."], [(a + 1) * (b + 1), "Auf ganze Zentimeter gerundet heißt: höchstens ein halber Zentimeter Abweichung."], [F(4 * a * b + 1, 4), "Die gemischten Teile $\\frac{a + b}{2}$ fehlen."], [F((2 * a - 1) * (2 * b - 1), 4), "Das ist die untere Schranke."], [F(2 * a * b + a + b, 2), "Das Produkt der halben Zentimeter, $\\frac14$, fehlt."], [F(2 * a * b + 1, 2), "Die Fehler addieren sich nicht einfach zur Fläche."]],
        near: "Multipliziere die oberen Schranken der Seiten.", hint: "Wie lang können die Seiten höchstens sein?", explain: "Die Seiten sind kleiner als $" + a + "{,}5$ und $" + b + "{,}5$. Die Fläche ist also kleiner als $\\frac{" + (2 * a + 1) + "}{2} \\cdot \\frac{" + (2 * b + 1) + "}{2} = " + v.t + "$ und kommt beliebig nahe heran." });
    }
    if (art === "differenz") {
      const h = G.pick([10, 100]), a = G.int(12, 40), b = G.int(3, 10), hh = h / 2, v = (a - b) * h + h, unten = G.chance(0.5), r = unten ? (a - b) * h - h : v;
      return zahl(G, { label: "Zahlen · Messgrenzen", right: r, schritt: hh, nach: () => (unten ? a * h - hh - (b * h + hh) : a * h + hh - (b * h - hh)), md: "To the nearest $" + h + "$, the number $x$ is $" + a * h + "$ and the number $y$ is $" + b * h + "$.\n\nWhat is the " + (unten ? "greatest lower" : "least upper") + " bound of $x - y$?",
        wrong: [[(a - b) * h, "Das ist die Differenz der gerundeten Werte."], [unten ? v : (a - b) * h - h, "Das ist die andere Schranke."], [unten ? (a - b) * h - hh : (a - b) * h + hh, "Beide Zahlen können abweichen, und die Abweichungen verstärken sich bei der Differenz."], [unten ? (a - b) * h - 2 * h : (a - b) * h + 2 * h, "Gerundet auf $" + h + "$ heißt höchstens $" + hh + "$ Abweichung."], [(a + b) * h, "Gefragt ist die Differenz."]],
        near: "Bilde die Differenz aus der einen Schranke von $x$ und der entgegengesetzten von $y$.", hint: "Die Differenz ist " + (unten ? "klein" : "groß") + ", wenn $x$ " + (unten ? "klein und $y$ groß" : "groß und $y$ klein") + " ist.", explain: "$" + (a * h - hh) + " \\le x < " + (a * h + hh) + "$ und $" + (b * h - hh) + " \\le y < " + (b * h + hh) + "$. " + (unten ? "Kleinster Wert: $" + (a * h - hh) + " - " + (b * h + hh) : "Größter Wert: $" + (a * h + hh) + " - " + (b * h - hh)) + " = " + r + "$. **Falle:** beide Male dieselbe Schranke nehmen." });
    }
    // Quotient: obere Schranke = obere durch untere
    let a, b, v; do { b = G.int(2, 9); a = G.int(10, 60); v = F(2 * a + 1, 2 * b - 1); } while (v.q === 1 && G.chance(0.5));
    const T = art === "tempo";
    return zahl(G, { label: "Zahlen · Messgrenzen", right: v, min: 0, nach: () => (a + 0.5) / (b - 0.5), md: T ? "A runner covers a distance of $" + a + "$ m, correct to the nearest metre, in a time of $" + b + "$ s, correct to the nearest second.\n\nWhat is the least upper bound, in m/s, of the runner's average speed?" : "To the nearest integer, $p$ is $" + a + "$ and $q$ is $" + b + "$.\n\nWhat is the least upper bound of $\\dfrac{p}{q}$?",
      wrong: [[F(2 * a + 1, 2 * b + 1), "Ein großer Quotient braucht einen kleinen Nenner: Nimm unten die untere Schranke."], [F(a, b), "Das ist der Quotient der gerundeten Werte."], [F(2 * a - 1, 2 * b + 1), "Das ist die untere Schranke."], [F(2 * a - 1, 2 * b - 1), "Der Zähler muss möglichst groß sein."], [F(a + 1, b - 1 || 1), "Gerundet auf Ganze heißt höchstens $\\frac12$ Abweichung."], [F(2 * a + 1, 2 * b), "Auch der Nenner ist gerundet."], [F(2 * a, 2 * b - 1), "Auch der Zähler ist gerundet."]],
      near: "Obere Schranke des Zählers durch untere Schranke des Nenners.", hint: "Wann ist ein Bruch groß? Großer Zähler, kleiner Nenner.", explain: "Zähler kleiner als $" + a + "{,}5$, Nenner mindestens $" + (b - 1) + "{,}5$: $\\frac{" + (2 * a + 1) + "}{2} : \\frac{" + (2 * b - 1) + "}{2} = " + ganz(v).t + "$." });
  });

  def("verhaeltniswechsel", ["tmua-r-zahlen"], [3, 4], (G) => {
    let a, b, c, d, n, k; do { a = G.int(1, 7); b = G.int(2, 9); n = G.int(2, 8); c = G.int(1, 9); d = G.int(2, 9); k = F(b * n * c, d); k = k.q === 1 ? k.p - a * n : 0; } while (gcd(a, b) > 1 || gcd(c, d) > 1 || k <= 0 || k > 40 || a === c && b === d);
    const V = G.pick([["How many counters were in the bag at the start?", (a + b) * n], ["How many red counters were in the bag at the start?", a * n], ["How many counters are in the bag at the end?", (a + b) * n + k]]);
    return zahl(G, { label: "Zahlen · Verhältnisse", right: V[1], min: 1, nach: () => { for (let r = 1; r < 400; r++) for (let bl = 1; bl < 400; bl++) if (r * b === bl * a && (r + k) * d === bl * c) return [(r + bl), r, r + bl + k][V[0].includes("red") ? 1 : V[0].includes("end") ? 2 : 0]; return NaN; },
      md: "A bag contains only red and blue counters. The ratio of red counters to blue counters is $" + a + " : " + b + "$. After $" + k + "$ more red counters are put into the bag, the ratio of red counters to blue counters is $" + c + " : " + d + "$.\n\n" + V[0],
      wrong: [[(a + b) * n, "Das ist die Gesamtzahl am Anfang."], [a * n, "Das sind die roten Steine am Anfang."], [b * n, "Das sind die blauen Steine."], [(a + b) * n + k, "Das ist die Gesamtzahl am Ende."], [a * n + k, "Das sind die roten Steine am Ende."], [n * (c + d), "Hier wurde ein Teil des neuen Verhältnisses mit dem alten Umrechnungsfaktor multipliziert."], [a + b, "Das sind Verhältnisteile, keine Anzahlen."], [k * (a + b), "Die zusätzlichen Steine sind kein Verhältnisteil."]],
      near: "Die Zahl der blauen Steine bleibt gleich: Bringe beide Verhältnisse auf denselben Wert für Blau.", hint: "Blau ändert sich nicht. Schreibe beide Verhältnisse mit derselben Zahl für Blau.",
      explain: "Rot $= " + vf(a) + "n$, Blau $= " + vf(b) + "n$ mit $\\frac{" + vf(a) + "n + " + k + "}{" + vf(b) + "n} = \\frac{" + c + "}{" + d + "}$. Das gibt $" + (d * a === 1 ? "" : d * a) + "n + " + d * k + " = " + b * c + "n$, also $n = " + n + "$: am Anfang $" + a * n + "$ rote und $" + b * n + "$ blaue. Gesucht: $" + V[1] + "$." });
  });

  def("proportionalmix", ["tmua-r-zahlen"], [3, 4], (G) => {
    const i = G.pick([1, 2]), [p, q] = G.pick([[1, 2], [2, 1], [1, 1], [2, 2], [3, 1]]), A = G.pick([[2, 1], [3, 1], [3, 2], [1, 2], [6, 5]]), B = G.pick([[2, 1], [1, 2], [5, 4], [4, 5], [5, 2]]);
    const v = dv(F(A[0] ** p, A[1] ** p), F(B[0] ** q, B[1] ** q)), y0 = G.pick([12, 18, 20, 24, 36, 40]), r = ganz(ml(v, F(y0, 1)));
    const pr = (x) => { const c = Math.round((x[0] / x[1] - 1) * 100); return c === 100 ? "is doubled" : c === 200 ? "is trebled" : c === -50 ? "is halved" : c > 0 ? "is increased by $" + c + "\\%$" : "is decreased by $" + -c + "\\%$"; };
    const po = (n, k) => (k === 1 ? "$" + n + "$" : k === 2 ? "the square of $" + n + "$" : "the cube of $" + n + "$");
    if (v.p === v.q) return NEU.proportionalmix.make(G);
    return zahl(G, { label: "Zahlen · Proportionalität", right: r, min: 0, nach: () => (y0 * (A[0] / A[1]) ** p) / (B[0] / B[1]) ** q,
      md: "The quantity $P$ is directly proportional to " + po("s", p) + " and inversely proportional to " + po("t", q) + ". For certain values of $s$ and $t$, $P = " + y0 + "$.\n\nWhat is the value of $P$ after $s$ " + pr(A) + " and $t$ " + pr(B) + "?",
      wrong: [[ml(F(y0, 1), ml(F(A[0] ** p, A[1] ** p), F(B[0] ** q, B[1] ** q))), "Umgekehrt proportional heißt: Der Faktor von $t$ kommt in den Nenner."], [ml(F(y0, 1), dv(F(A[0], A[1]), F(B[0], B[1]))), "Die Potenzen fehlen."], [ml(F(y0, 1), F(A[0] ** p, A[1] ** p)), "Die Änderung von $t$ fehlt."], [dv(F(y0, 1), F(B[0] ** q, B[1] ** q)), "Die Änderung von $s$ fehlt."], [ml(F(y0, 1), dv(F(B[0] ** q, B[1] ** q), F(A[0] ** p, A[1] ** p))), "Die Rollen von $s$ und $t$ sind vertauscht."], [y0, "Die beiden Änderungen heben sich hier nicht auf."]],
      near: "Rechne mit Faktoren: $P$ ändert sich um $\\frac{(\\text{Faktor von } s)^{" + p + "}}{(\\text{Faktor von } t)^{" + q + "}}$.", hint: "Die Konstante ist nicht nötig. Mit welchem Faktor ändern sich $s$ und $t$, und mit welchem dann $P$?",
      explain: "$P = k \\cdot \\frac{s^{" + p + "}}{t^{" + q + "}}$. Faktor von $s$: $" + F(A[0], A[1]).t + "$, Faktor von $t$: $" + F(B[0], B[1]).t + "$. $P$ ändert sich um $" + ganz(v).t + "$, also $" + y0 + " \\cdot " + ganz(v).t + " = " + r.t + "$." });
  });

  def("zusammenarbeit", ["tmua-r-zahlen"], [3, 4], (G, lv) => {
    const [a, b] = G.pick([[3, 6], [4, 12], [6, 12], [10, 15], [12, 6], [20, 30], [5, 20], [12, 4], [15, 10], [6, 3], [8, 24], [9, 18]]), z = F(a * b, a + b);
    if (lv >= 4 || G.chance(0.4)) {
      const t = G.int(1, Math.floor(z.v) - 1 || 1), r = ml(mi(F(1, 1), ml(F(t, 1), F(a + b, a * b))), F(b, 1));
      if (r.p <= 0) return NEU.zusammenarbeit.make(G, lv);
      return zahl(G, { label: "Zahlen · Zusammenarbeit", right: r, min: 0, nach: () => (1 - t / a - t / b) * b, md: "Tap $A$ alone fills an empty tank in $" + a + "$ hours. Tap $B$ alone fills it in $" + b + "$ hours. Both taps are opened when the tank is empty, and after $" + t + "$ hour" + (t > 1 ? "s" : "") + " tap $A$ is closed.\n\nHow many **more** hours does tap $B$ need to fill the tank?",
        wrong: [[ml(mi(F(1, 1), ml(F(t, 1), F(a + b, a * b))), F(a, 1)), "Den Rest füllt $B$, nicht $A$."], [mi(z, F(t, 1)), "So lange dauerte es, wenn beide weiterliefen."], [pl(r, F(t, 1)), "Das ist die gesamte Zeit seit dem Öffnen; gefragt ist nur die Zeit danach."], [b - t, "Hier fehlt, was $A$ in der ersten Zeit beigetragen hat."], [F(b * (a - t), a), "Auch $B$ hat in der ersten Zeit schon gefüllt."], [z, "So lange brauchen beide zusammen für den ganzen Behälter."]],
        near: "Rechne mit Anteilen je Stunde: $\\frac{1}{" + a + "}$ und $\\frac{1}{" + b + "}$.", hint: "Welchen Anteil füllt jeder Hahn in einer Stunde?", explain: "In " + (t > 1 ? t + " Stunden" : "einer Stunde") + " füllen beide zusammen $" + t + " \\cdot \\left(\\frac1{" + a + "} + \\frac1{" + b + "}\\right) = " + ml(F(t, 1), F(a + b, a * b)).t + "$. Es bleibt $" + mi(F(1, 1), ml(F(t, 1), F(a + b, a * b))).t + "$, dafür braucht $B$ das $" + b + "$-fache davon in Stunden: $" + ganz(r).t + "$." });
    }
    return zahl(G, { label: "Zahlen · Zusammenarbeit", right: z, min: 0, nach: () => 1 / (1 / a + 1 / b), md: "Machine $A$ completes a job in $" + a + "$ hours working alone, and machine $B$ completes the same job in $" + b + "$ hours working alone.\n\nHow many hours do both machines need when they work together at their usual rates?",
      wrong: [[F(a + b, 2), "Der Mittelwert der Zeiten: Zusammen muss es schneller gehen als mit der schnelleren Maschine allein."], [a + b, "Zeiten addieren hieße: nacheinander arbeiten."], [Math.abs(a - b), "Die Differenz der Zeiten hat keine Bedeutung."], [F(a + b, a * b), "Das ist der gemeinsame Anteil je Stunde; die Zeit ist der Kehrwert."], [F(Math.min(a, b), 2), "Halb so viel Zeit wäre es nur bei zwei gleich schnellen Maschinen."], [F(a * b, Math.abs(a - b)), "Die Anteile je Stunde werden addiert, nicht subtrahiert."]],
      near: "Addiere die Anteile je Stunde und bilde den Kehrwert.", hint: "Welchen Anteil schafft jede Maschine in einer Stunde?", explain: "$\\frac1{" + a + "} + \\frac1{" + b + "} = " + F(a + b, a * b).t + "$ der Arbeit je Stunde, also $" + ganz(z).t + "$ Stunden." });
  });

  def("durchschnittstempo", ["tmua-r-zahlen"], [2, 3, 4], (G, lv) => {
    const [u, v] = G.pickN([20, 24, 30, 36, 40, 45, 48, 60, 72, 80, 90, 120], 2);
    if (lv >= 4) { // Tempo für den Rest, damit der Schnitt stimmt
      const s = F(1, G.pick([2, 3])), k = s.q, m = Math.min(u, v), z = Math.max(u, v), rest = mi(F(1, z), ml(s, F(1, m)));
      if (rest.p <= 0) return NEU.durchschnittstempo.make(G, lv);
      const r = dv(mi(F(1, 1), s), rest);
      if (r.v > 400) return NEU.durchschnittstempo.make(G, lv);
      return zahl(G, { label: "Zahlen · Durchschnittsgeschwindigkeit", right: r, min: 0, nach: () => (1 - 1 / k) / (1 / z - 1 / k / m), md: "A car travels the first " + (k === 2 ? "half" : "third") + " of the distance of a journey at an average speed of $" + m + "$ km/h.\n\nAt what average speed, in km/h, must it travel the rest of the distance for the average speed of the whole journey to be $" + z + "$ km/h?",
        wrong: [[k === 2 ? 2 * z - m : F(3 * z - m, 2), "Geschwindigkeiten darf man nur mitteln, wenn die **Zeiten** gleich sind, nicht die Strecken."], [z, "Der langsame Teil muss ausgeglichen werden."], [2 * z, "Rechne mit den Zeiten je Strecke."], [m + z, "Geschwindigkeiten lassen sich nicht addieren."], [F(2 * m * z, m + z), "Das ist der Durchschnitt aus $" + m + "$ und $" + z + "$."]],
        near: "Setze die Strecke $1$ und rechne mit Zeiten.", hint: "Zeit ist Strecke durch Geschwindigkeit. Wie viel Zeit bleibt für den Rest?", explain: "Für die Strecke $1$ stehen $\\frac{1}{" + z + "}$ zur Verfügung, davon sind $" + ml(s, F(1, m)).t + "$ verbraucht. Es bleiben $" + rest.t + "$ für die Strecke $" + mi(F(1, 1), s).t + "$, also $" + ganz(r).t + "$ km/h." });
    }
    const r = F(2 * u * v, u + v);
    return zahl(G, { label: "Zahlen · Durchschnittsgeschwindigkeit", right: r, min: 0, nach: () => 2 / (1 / u + 1 / v), md: "A van drives from $P$ to $Q$ at an average speed of $" + u + "$ km/h and returns along the same road at an average speed of $" + v + "$ km/h.\n\nWhat is its average speed, in km/h, for the whole journey?",
      wrong: [[F(u + v, 2), "Der Mittelwert gilt nur bei gleichen Zeiten. Auf dem langsamen Weg ist der Wagen länger unterwegs."], [F(u * v, u + v), "Der Faktor $2$ fehlt: Es werden zwei Strecken gefahren."], [Math.abs(u - v), "Die Differenz hat hier keine Bedeutung."], [Math.min(u, v), "Das ist nur die langsamere Geschwindigkeit."], [W(1, u * v), "Das ist das geometrische Mittel."], [u + v, "Geschwindigkeiten lassen sich nicht addieren."]],
      near: "Setze eine Strecke $d$ an: Gesamtstrecke $2d$ durch Gesamtzeit.", hint: "Durchschnittsgeschwindigkeit ist Gesamtstrecke durch Gesamtzeit.", explain: "Für die Strecke $d$ je Weg: $\\frac{2d}{\\frac{d}{" + u + "} + \\frac{d}{" + v + "}} = \\frac{2 \\cdot " + u + " \\cdot " + v + "}{" + u + " + " + v + "} = " + ganz(r).t + "$." });
  });

  def("quadratfaktor", ["tmua-r-zahlen"], [2, 3, 4], (G, lv) => {
    const k = lv >= 4 || G.chance(0.35) ? 3 : 2, n = 2 ** G.int(1, 4) * 3 ** G.int(0, 3) * G.pick([1, 5, 7, 5]), f = faktoren(n), e = (p) => (k - (p[1] % k)) % k, r = f.reduce((s, p) => s * p[0] ** e(p), 1);
    if (r === 1 || n < 20) return NEU.quadratfaktor.make(G, lv);
    const wz = (z) => { const w = Math.round(Math.pow(z, 1 / k)); return w ** k === z; };
    return zahl(G, { label: "Zahlen · Primfaktoren", right: r, min: 2, nach: () => { for (let m = 1; m < 5000; m++) if (wz(n * m)) return m; return NaN; }, md: "What is the smallest positive integer $m$ for which $" + n + "m$ is a perfect " + (k === 2 ? "square" : "cube") + "?",
      wrong: [[n, k === 2 ? "Damit klappt es, aber es geht kleiner: Primfaktoren mit geradem Exponenten müssen nicht ergänzt werden." : "$" + n + "^2$ ist ein Quadrat, aber im Allgemeinen keine dritte Potenz."], [f.reduce((s, p) => s * p[0], 1), "Nicht jeder Primfaktor muss genau einmal ergänzt werden: Es kommt auf die Exponenten an."], [n * n, "Viel zu groß: Nur die fehlenden Primfaktoren zählen."], [f.reduce((s, p) => s * p[0] ** ((2 - (p[1] % 2)) % 2), 1), "Damit entsteht ein Quadrat, gefragt ist eine dritte Potenz."], [r * 2, "Es geht kleiner."], [r * 2 ** k, "Damit klappt es auch, aber es geht kleiner."], [r * 3, "Es geht kleiner oder es fehlt ein Faktor: Prüfe die Exponenten."], [f[f.length - 1][0], "Prüfe die Exponenten aller Primfaktoren."]],
      near: "Zerlege $" + n + "$ in Primfaktoren und ergänze jeden Exponenten auf ein Vielfaches von $" + k + "$.", hint: "Zerlege in Primfaktoren. Bei " + (k === 2 ? "einem Quadrat sind alle Exponenten gerade" : "einer dritten Potenz sind alle Exponenten durch $3$ teilbar") + ".",
      explain: "$" + n + " = " + K.ftxt(n) + "$. Jeder Exponent muss durch $" + k + "$ teilbar werden, es fehlt also $" + f.filter((p) => e(p)).map((p) => p[0] + (e(p) > 1 ? "^" + e(p) : "")).join(" \\cdot ") + (f.filter((p) => e(p)).length > 1 || f.some((p) => e(p) > 1) ? " = " + r : "") + "$." });
  });

  def("blinklichter", ["tmua-r-zahlen"], [2, 3], (G) => {
    const [a, b, c] = G.pickN([6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 30], 3), kgv = (x, y) => (x * y) / gcd(x, y), L = kgv(kgv(a, b), c), min = G.pick([30, 60, 90]), n = Math.floor((min * 60) / L);
    if (L > 900 || n < 4 || (min * 60) % L === 0) return NEU.blinklichter.make(G);
    return zahl(G, { label: "Zahlen · Kleinstes gemeinsames Vielfaches", right: n, min: 0, nach: () => zaehl(1, min * 60, (t) => t % a === 0 && t % b === 0 && t % c === 0), md: "Three lights flash once every $" + a + "$ seconds, every $" + b + "$ seconds and every $" + c + "$ seconds respectively. At one moment all three flash together.\n\nIn the $" + min + "$ minutes **after** this moment, how many more times do all three flash together?",
      wrong: [[n + 1, "Der Beginn selbst zählt nicht mit."], [Math.floor((min * 60) / kgv(a, b)), "Auch das dritte Licht muss dabei sein."], [Math.floor((min * 60) / kgv(b, c)), "Auch das erste Licht muss dabei sein."], [Math.floor((min * 60) / (a * b * c)), "Das Produkt der Zeiten ist ein gemeinsames Vielfaches, aber nicht das kleinste."], [Math.floor((min * 60) / (a + b + c)), "Die Summe der Zeiten spielt keine Rolle."], [n - 1, "Zähle die Vielfachen von $" + L + "$ bis $" + min * 60 + "$ noch einmal."]],
      near: "Zähle die Vielfachen von $" + L + "$ bis $" + min * 60 + "$.", hint: "Nach wie vielen Sekunden blinken alle drei wieder zugleich?", explain: "Das kleinste gemeinsame Vielfache von $" + a + ", " + b + ", " + c + "$ ist $" + L + "$. $" + min + "$ Minuten sind $" + min * 60 + "$ Sekunden, und $" + min * 60 + " : " + L + "$ gibt $" + n + "$ Rest $" + ((min * 60) % L) + "$." });
  });

  def("restsystem", ["tmua-r-zahlen", "tmua-abzaehlen"], [3, 4, 5], (G) => {
    const [a, b] = G.pick([[3, 5], [4, 5], [5, 7], [3, 7], [4, 7], [5, 6], [5, 8], [6, 7], [7, 8], [3, 8]]), r = G.int(1, a - 1), s = G.int(1, b - 1), N0 = G.pick([200, 500, 1000]);
    let x = 1; while (x % a !== r || x % b !== s) x++;
    const n = Math.floor((N0 - x) / (a * b)) + 1, klein = G.chance(0.3);
    if (r === s) return NEU.restsystem.make(G);
    const R = klein ? x + a * b * Math.ceil((100 - x) / (a * b)) : n;
    return zahl(G, { label: "Zahlen · Reste", right: R, min: 0, nach: () => { if (!klein) return zaehl(1, N0, (k) => k % a === r && k % b === s); for (let k = 100; ; k++) if (k % a === r && k % b === s) return k; },
      md: "A positive integer leaves remainder $" + r + "$ when divided by $" + a + "$, and remainder $" + s + "$ when divided by $" + b + "$.\n\n" + (klein ? "What is the smallest **three-digit** integer with this property?" : "How many positive integers less than or equal to $" + N0 + "$ have this property?"),
      wrong: klein ? [[x, "Das ist die kleinste positive Zahl mit dieser Eigenschaft; gefragt ist eine dreistellige."], [R + a * b, "Es gibt eine kleinere dreistellige."], [R - a * b >= 100 ? R - a * b : null, "Prüfe beide Reste."], [100 + r, "Prüfe beide Reste."], [100 + s, "Prüfe beide Reste."], [R + a, "Der Rest bei $" + b + "$ stimmt nicht."], [R + b, "Der Rest bei $" + a + "$ stimmt nicht."], [R - b, "Der Rest bei $" + a + "$ stimmt nicht."]] :
        [[Math.floor(N0 / (a * b)), "Die erste passende Zahl ist $" + x + "$; zähle ab dort in Schritten von $" + a * b + "$."], [n + 1, "Einer zu viel: Prüfe die letzte Zahl."], [n - 1, "Die erste Zahl $" + x + "$ zählt mit."], [Math.floor(N0 / a), "Das sind ungefähr die Zahlen mit dem ersten Rest."], [Math.floor(N0 / b), "Das sind ungefähr die Zahlen mit dem zweiten Rest."], [Math.floor(N0 / (a + b)), "Die Lösungen wiederholen sich nach $" + a + " \\cdot " + b + "$, nicht nach der Summe."]],
      near: "Suche die erste passende Zahl; danach geht es in Schritten von $" + a * b + "$ weiter.", hint: "Suche die kleinste passende Zahl. In welchem Abstand folgen die nächsten?",
      explain: "Unter den Zahlen $" + [0, 1, 2, 3].map((i) => s + i * b).join(", ") + ", \\dots$ (Rest $" + s + "$ bei $" + b + "$) ist $" + x + "$ die erste mit Rest $" + r + "$ bei $" + a + "$. Weil $" + a + "$ und $" + b + "$ teilerfremd sind, wiederholt sich das alle $" + a * b + "$. " + (klein ? "Die erste dreistellige ist $" + R + "$." : "Bis $" + N0 + "$: $" + x + " + " + a * b + "k \\le " + N0 + "$ gibt $k = 0, \\dots, " + (n - 1) + "$, also $" + n + "$ Zahlen.") });
  });

  def("ziffernumkehr", ["tmua-r-zahlen", "tmua-abzaehlen"], [3, 4, 5], (G) => {
    const d = G.int(2, 8), drei = G.chance(0.6), t = drei ? 99 * d : 9 * d, art = G.pick(["diff", "summe"]);
    if (art === "summe") {
      const k = G.pick([2, 3, 4, 5, 6, 7, 8]), n = zaehl(10, 99, (z) => z === k * (Math.floor(z / 10) + (z % 10))), L = []; for (let z = 10; z < 100; z++) if (z === k * (Math.floor(z / 10) + (z % 10))) L.push(z);
      return zahl(G, { label: "Zahlen · Ziffern", right: n, min: 0, nach: () => { let c = 0; for (let x = 1; x < 10; x++) for (let y = 0; y < 10; y++) if ((10 - k) * x === (k - 1) * y) c++; return c; }, md: "How many two-digit positive integers are equal to $" + k + "$ times the sum of their digits?", wrong: [[0, "Setze die Zahl als $10x + y$ an: $" + (10 - k) + "x = " + (k - 1) + "y$ hat Lösungen."], [9, "Nicht jede Zehnerziffer passt: Auch $y$ muss eine Ziffer von $0$ bis $9$ sein."], [10, "Nicht jede Einerziffer passt."], [k, "Die Anzahl hat mit dem Faktor nichts zu tun."]], near: "Löse $10x + y = " + k + "(x + y)$ in Ziffern.", hint: "Schreibe die Zahl als $10x + y$ mit $1 \\le x \\le 9$ und $0 \\le y \\le 9$.",
        explain: "$10x + y = " + k + "(x + y)$ heißt $" + (10 - k) + "x = " + (k - 1) + "y$. Mit Ziffern geht das für die Zahl" + (n > 1 ? "en" : "") + " $" + L.join(", ") + "$, also $" + n + "$-mal." });
    }
    const f = drei ? (z) => z - +String(z).split("").reverse().join("") === t : (z) => z - +String(z).split("").reverse().join("") === t, lo = drei ? 100 : 10, hi = drei ? 999 : 99, n = zaehl(lo, hi, f);
    return zahl(G, { label: "Zahlen · Ziffern", right: n, min: 0, nach: () => (drei ? 10 : 1) * (9 - d + 1), md: "When the digits of a " + (drei ? "three" : "two") + "-digit positive integer $N$ are written in reverse order, the number obtained is $" + t + "$ less than $N$. (The reversed number may begin with $0$.)\n\nHow many possible values of $N$ are there?",
      wrong: [[drei ? 10 * (9 - d) : 9 - d, "Auch die letzte Ziffer $0$ ist erlaubt."], [drei ? 10 - d : 10 * (10 - d), drei ? "Die mittlere Ziffer ist frei: Das gibt den Faktor $10$." : "Hier gibt es keine freie Mittelziffer."], [d, "$" + d + "$ ist der Unterschied der äußeren Ziffern, nicht die Anzahl."], [drei ? 9 * (10 - d) : 1, drei ? "Die mittlere Ziffer darf auch $0$ sein." : "Mehrere Ziffernpaare haben denselben Unterschied."], [drei ? 10 * d : 9, "Zähle die Paare von Ziffern mit Unterschied $" + d + "$."], [drei ? 90 : 10, "Der Unterschied der äußeren Ziffern ist festgelegt."]],
      near: "Der Unterschied hängt nur von erster und letzter Ziffer ab.", hint: "Schreibe $N = " + (drei ? "100a + 10b + c" : "10a + b") + "$ und bilde die Differenz.", explain: drei ? "$(100a + 10b + c) - (100c + 10b + a) = 99(a - c) = " + t + "$, also $a - c = " + d + "$. Für $c = 0, \\dots, " + (9 - d) + "$ gibt es $" + (10 - d) + "$ Paare, die Mitte $b$ ist frei: $" + (10 - d) + " \\cdot 10 = " + n + "$." : "$(10a + b) - (10b + a) = 9(a - b) = " + t + "$, also $a - b = " + d + "$. Für $b = 0, \\dots, " + (9 - d) + "$ gibt es $" + n + "$ Paare." });
  });

  def("periodenbruch", ["tmua-dezimal"], [3, 4, 5], (G, lv) => {
    const a = G.pick([[27, 99], [36, 99], [18, 99], [45, 99], [54, 99], [63, 99], [72, 99], [81, 99], [6, 9], [3, 9], [4, 9]]), b = G.pick([[15, 90, "0.1\\dot{6}"], [75, 90, "0.8\\dot{3}"], [12, 90, "0.1\\dot{3}"], [21, 90, "0.2\\dot{3}"], [24, 90, "0.2\\dot{6}"], [33, 90, "0.3\\dot{6}"], [39, 90, "0.4\\dot{3}"], [51, 90, "0.5\\dot{6}"]]);
    const A = F(a[0], a[1]), B = F(b[0], b[1]), ta = a[1] === 99 ? "0.\\dot{" + String(a[0])[0] + "}\\dot{" + String(a[0])[1] + "}" : "0.\\dot{" + a[0] + "}", op = G.pick(lv >= 4 ? [":", "-", "*"] : ["+", "-", "*"]);
    const v = { "+": pl(A, B), "-": mi(A, B), "*": ml(A, B), ":": dv(A, B) }[op];
    if (!v.p) return NEU.periodenbruch.make(G, lv);
    const dez = (t) => { const m = t.match(/0\.(\d*)((?:\\dot\{\d\})+)/), p = m[2].replace(/\D/g, ""); return parseFloat("0." + m[1] + p.repeat(12)); };
    const g = (x, y) => ({ "+": pl(x, y), "-": mi(x, y), "*": ml(x, y), ":": dv(x, y) }[op]), A2 = F(a[0], a[1] + 1), B2 = F(+b[2].replace(/\D/g, ""), 100), B3 = F(+b[2].replace(/\D/g, ""), 99), z = { "+": "+", "-": "-", "*": "\\times", ":": "\\div" }[op];
    return zahl(G, { label: "Zahlen · Periodische Dezimalzahlen", right: v, nach: () => { const x = dez(ta), y = dez(b[2]); return { "+": x + y, "-": x - y, "*": x * y, ":": x / y }[op]; }, md: "What is the exact value of $" + ta + " " + z + " " + b[2] + "$?",
      wrong: [[g(A, B3), "$" + b[2].replace(".", "{,}") + "$ hat eine Vorziffer: Nur die letzte Ziffer wiederholt sich, der Nenner ist $90$, nicht $99$."], [g(A, B2), "Die Periode wurde abgeschnitten."], [g(A2, B), "$" + ta.replace(".", "{,}") + "$ hat den Nenner $" + a[1] + "$, nicht $" + (a[1] + 1) + "$."], [op === ":" ? dv(B, A) : op === "-" ? mi(B, A) : g(B, F(a[0], 90)), op === "*" || op === "+" ? "Prüfe den Bruch zu $" + ta.replace(".", "{,}") + "$." : "Die Reihenfolge ist vertauscht."], [A, "Das ist nur die erste Zahl."], [B, "Das ist nur die zweite Zahl."], [g(A2, B2), "Beide Perioden wurden abgeschnitten."]],
      near: "Schreibe beide Zahlen als Brüche und kürze.", hint: "Schreibe $x = " + b[2].replace(".", "{,}") + "$, bilde $100x - 10x$ und löse nach $x$ auf.", explain: "$" + ta.replace(".", "{,}") + " = \\frac{" + a[0] + "}{" + a[1] + "} = " + A.t + "$. Für $x = " + b[2].replace(".", "{,}") + "$ ist $100x - 10x = " + b[0] + "$, also $x = \\frac{" + b[0] + "}{90} = " + B.t + "$. Ergebnis: $" + ganz(v).t + "$." });
  });

  // ================================================================== Logarithmen und Graphen

  def("logbasis", ["tmua-r-graphen"], [3, 4, 5], (G, lv) => {
    let a, b, c, d; do { a = G.int(0, 3); b = G.int(0, 2); c = G.int(0, 4); d = G.int(0, 3); } while (a + b < (lv >= 4 ? 2 : 1) || c + d < 2 || a * d === b * c || (lv >= 4 && (!b || !a)) || gcd(gcd(a, b), gcd(c, d)) > 1 || 2 ** a * 3 ** b < 2);
    const B = 2 ** a * 3 ** b, A = 2 ** c * 3 ** d, L = (x, y) => (x && y ? x + " + " + vf(y) + "p" : y ? vf(y) + "p" : String(x)), br = (x, y, u, v) => (L(u, v) === "1" ? "$" + L(x, y) + "$" : "$\\dfrac{" + L(x, y) + "}{" + L(u, v) + "}$");
    if (B === A) return NEU.logbasis.make(G, lv);
    const val = (o) => { const p = Math.log2(3), t = o.replace(/\$/g, "").replace(/\\dfrac\{([^}]*)\}\{([^}]*)\}/, "(($1))/(($2))").replace(/(\d)p/g, "$1*p"); return Function("p", "return " + t)(p); };
    const w = [];
    const add = (x, y, u, v, why) => { if (u + v > 0 && x + y > 0) w.push([br(x, y, u, v), why]); };
    add(a, b, c, d, "Zähler und Nenner sind vertauscht: Das ist $\\log_{" + A + "} " + B + "$."); add(d, c, b, a, "$p = \\log_2 3$ gehört zu den Dreien, nicht zu den Zweien."); add(c, d, 0, 1, "Umgerechnet wird mit $\\log_2$ der ganzen Basis $" + B + "$, nicht nur mit $\\log_2 3$."); add(c, d, 1, 0, "Das ist $\\log_2 " + A + "$; die Basis ist aber $" + B + "$.");
    add(c, d, b, a, "Im Nenner sind die Exponenten von $2$ und $3$ vertauscht."); add(d, c, a, b, "Im Zähler sind die Exponenten von $2$ und $3$ vertauscht."); add(c + 1, d, a, b, "Zähle die Zweien in $" + A + "$ noch einmal."); add(c, d + 1, a, b, "Zähle die Dreien in $" + A + "$ noch einmal."); add(c, d, a + 1, b, "Zähle die Zweien in $" + B + "$ noch einmal."); add(c, d, a, b + 1, "Zähle die Dreien in $" + B + "$ noch einmal.");
    const R = br(c, d, a, b), rv = val(R), seen = [rv], wr = w.filter(([o]) => { const v = val(o); if (seen.some((x) => Math.abs(x - v) < 1e-9)) return false; seen.push(v); return true; });
    if (wr.length < 7) return NEU.logbasis.make(G, lv);
    return text(G, { label: "Logarithmen · Basiswechsel", nach: (o) => Math.abs(val(o) - Math.log(A) / Math.log(B)) < 1e-9, md: "Given that $p = \\log_2 3$, which one of the following is equal to $\\log_{" + B + "} " + A + "$?", right: R, wrong: wr,
      hint: "Zerlege $" + A + "$ und $" + B + "$ in Zweien und Dreien und wechsle zur Basis $2$.", explain: "$\\log_{" + B + "} " + A + " = \\frac{\\log_2 " + A + "}{\\log_2 " + B + "}$. Mit $" + A + " = " + K.ftxt(A).replace(" \\text{ (prim)}", "") + "$ und $" + B + " = " + K.ftxt(B).replace(" \\text{ (prim)}", "") + "$ ist das " + R.replace("dfrac", "frac") + "." });
  });

  def("logsystem", ["tmua-r-graphen"], [4, 5], (G) => {
    let u, v; do { u = G.int(-2, 6); v = G.int(-2, 6); } while ((u + v) % 2 || u === v || u + v < 0 || 2 * u + v === 0 || u + 2 * v === 0);
    const A = F(2 * u + v, 2), B = F(u + 2 * v, 2), art = G.pick(["xy", "\\dfrac{x}{y}", "x"]), e = { xy: u + v, "\\dfrac{x}{y}": u - v, x: u }[art], pw = (k) => (k >= 0 ? N(2 ** k) : F(1, 2 ** -k));
    return zahl(G, { label: "Logarithmen · Gleichungssystem", right: pw(e), min: 0, nach: () => { for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) if (Math.abs(i / 2 + j / 4 - A.v) < 1e-9 && Math.abs(i / 4 + j / 2 - B.v) < 1e-9) return 2 ** ({ xy: i + j, "\\dfrac{x}{y}": i - j, x: i }[art] / 2); return NaN; },
      md: "The positive real numbers $x$ and $y$ satisfy\n\n$$\\log_2 x + \\log_4 y = " + ganz(A).t + ", \\qquad \\log_4 x + \\log_2 y = " + ganz(B).t + ".$$\n\nWhat is the value of $" + art + "$?",
      wrong: [[pw(u + v), "Das ist $xy$."], [pw(u - v), "Das ist $\\frac{x}{y}$."], [pw(u), "Das ist $x$."], [pw(v), "Das ist $y$."], [e >= 0 ? N(e) : null, "Das ist der Logarithmus, nicht die Zahl selbst."], [pw(e + 1), "Ein Faktor $2$ zu viel."], [pw(e - 1), "Ein Faktor $2$ zu wenig."], [A.q === 1 && B.q === 1 && Math.abs(A.p + B.p) < 12 ? pw(A.p + B.p) : null, "Die Summe der rechten Seiten ist $\\frac32(\\log_2 x + \\log_2 y)$, nicht $\\log_2 (xy)$."], [pw(e + 2), "Rechne $\\log_4 t = \\frac12 \\log_2 t$ noch einmal ein."], [pw(e - 2), "Rechne $\\log_4 t = \\frac12 \\log_2 t$ noch einmal ein."]],
      near: "Setze $u = \\log_2 x$ und $v = \\log_2 y$.", hint: "$\\log_4 t = \\frac12 \\log_2 t$. Setze $u = \\log_2 x$ und $v = \\log_2 y$.", explain: "$u + \\frac{v}{2} = " + ganz(A).t + "$ und $\\frac{u}{2} + v = " + ganz(B).t + "$. Addieren gibt $\\frac32(u + v) = " + ganz(pl(A, B)).t + "$, also $u + v = " + (u + v) + "$; subtrahieren gibt $\\frac12(u - v) = " + ganz(mi(A, B)).t + "$, also $u - v = " + (u - v) + "$. Damit $u = " + u + "$, $v = " + v + "$ und $" + art.replace("dfrac", "frac") + " = 2^{" + e + "} = " + pw(e).t + "$." });
  });

  def("logsumme", ["tmua-r-graphen", "tmua-reihen"], [3, 4], (G) => {
    const b = G.pick([2, 2, 3, 5]), m = G.int(2, b === 2 ? 7 : b === 3 ? 4 : 3), s = G.pick([1, 1, b]), N0 = s * b ** m - 1, art = G.chance(0.5);
    const kopf = "\\sum_{k=" + s + "}^{" + (art ? "n" : N0) + "} \\log_{" + b + "}\\left(1 + \\frac{1}{k}\\right)";
    return zahl(G, { label: "Reihen · Teleskopsumme", right: art ? N0 : m, min: 0, nach: () => { let x = 0, k = s; for (;; k++) { x += Math.log(1 + 1 / k) / Math.log(b); if (!art && k === N0) return Math.round(x * 1e8) / 1e8; if (art && Math.abs(x - m) < 1e-9) return k; if (k > 5000) return NaN; } },
      md: art ? "The positive integer $n$ satisfies\n\n$$" + kopf + " = " + m + ".$$\n\nWhat is the value of $n$?" : "What is the value of $\\displaystyle " + kopf + "$?",
      wrong: art ? [[N0 + 1, "Das Produkt endet bei $n + 1$: Daraus folgt $n = " + (N0 + 1) + " - 1$."], [b ** m, "Das ist $" + b + "^{" + m + "}$; der Anfang der Summe und der letzte Faktor $n + 1$ fehlen noch."], [b * m, "Logarithmus heißt Exponent, nicht Faktor."], [N0 + 2, "Prüfe den letzten Faktor $\\frac{n + 1}{n}$."], [b ** m - 2, "Prüfe den letzten Faktor $\\frac{n + 1}{n}$."], [b ** (m - 1), "Eine Potenz zu wenig."], [b ** (m + 1) - 1, "Eine Potenz zu viel."]] :
        [[m + 1, "Zähle nach: $" + b + "^{" + (m + 1) + "}$ wäre größer als das Produkt."], [m - 1, "Der letzte Faktor ist $\\frac{" + (N0 + 1) + "}{" + N0 + "}$."], [N0, "Das ist die Zahl der Summanden, nicht ihre Summe."], [b, "Das ist die Basis."], [b * m, "Logarithmus heißt Exponent, nicht Faktor."], [b ** m, "Das ist das Produkt; gefragt ist sein Logarithmus."], [N0 + 1, "Das ist der Zähler des Produkts."]],
      near: "Schreibe $1 + \\frac1k = \\frac{k + 1}{k}$ und fasse die Summe zu einem Logarithmus zusammen.", hint: "$1 + \\frac1k = \\frac{k + 1}{k}$. Eine Summe von Logarithmen ist der Logarithmus eines Produkts.",
      explain: "Das Produkt $\\frac{" + (s + 1) + "}{" + s + "} \\cdot \\frac{" + (s + 2) + "}{" + (s + 1) + "} \\cdots$ kürzt sich zu $" + (art ? "\\frac{n + 1}{" + s + "}" : "\\frac{" + (N0 + 1) + "}{" + s + "} = " + b ** m) + "$. " + (art ? "Also $" + (s === 1 ? "n + 1" : "\\frac{n + 1}{" + s + "}") + " = " + b + "^{" + m + "}$, $n = " + N0 + "$." : "Der Logarithmus davon ist $" + m + "$.") });
  });

  def("stellenlog", ["tmua-r-graphen", "tmua-r-zahlen"], [4, 5], (G) => {
    const [b, L, t] = G.pick([[2, 0.30103, "\\log_{10} 2 = 0.301"], [3, 0.477121, "\\log_{10} 3 = 0.477"], [6, 0.778151, "\\log_{10} 2 = 0.301 \\text{ and } \\log_{10} 3 = 0.477"], [5, 0.69897, "\\log_{10} 2 = 0.301"], [4, 0.60206, "\\log_{10} 2 = 0.301"]]), n = G.pick([20, 30, 40, 50, 60, 80, 100]), x = n * L, fr = x - Math.floor(x);
    if (fr < 0.06 || fr > 0.94) return NEU.stellenlog.make(G);
    const r = Math.floor(x) + 1, l3 = { 2: 0.301, 3: 0.477, 6: 0.778, 5: 0.699, 4: 0.602 }[b];
    return zahl(G, { label: "Logarithmen · Stellenzahl", right: r, min: 1, nach: () => String(BigInt(b) ** BigInt(n)).length, md: "You may use the approximation $" + t + "$.\n\nHow many digits does the integer $" + b + "^{" + n + "}$ have?",
      wrong: [[r - 1, "$10^k$ hat $k + 1$ Stellen: Zum ganzen Teil des Logarithmus kommt noch eine dazu."], [r + 1, "Eine Stelle zu viel: Es zählt der ganze Teil des Logarithmus plus eins."], [n, "Der Exponent ist nicht die Stellenzahl."], [Math.ceil(n / b), "Die Stellenzahl folgt aus $\\log_{10}$, nicht aus einer Division."], [b === 5 ? Math.floor(n * 0.301) + 1 : Math.floor(n * 0.5) + 2, b === 5 ? "$\\log_{10} 5 = 1 - \\log_{10} 2$, nicht $\\log_{10} 2$." : "Rechne $" + n + " \\cdot \\log_{10} " + b + "$ noch einmal."], [2 * r, "Prüfe $" + n + " \\cdot \\log_{10} " + b + "$."]],
      near: "Berechne $" + n + "\\log_{10} " + b + "$ und nimm den ganzen Teil plus eins.", hint: "Zwischen welchen Zehnerpotenzen liegt die Zahl? Das sagt ihr Logarithmus zur Basis $10$." + (b === 5 ? " Und $5 = \\frac{10}{2}$." : ""), explain: "$\\log_{10} " + b + "^{" + n + "} = " + n + " \\cdot " + G.tex(l3) + " = " + G.tex(n * l3, 2) + "$" + (b === 5 ? " (mit $\\log_{10} 5 = 1 - 0{,}301$)" : "") + ". Die Zahl liegt zwischen $10^{" + (r - 1) + "}$ und $10^{" + r + "}$, hat also $" + r + "$ Stellen." });
  });

  def("sinusgerade", ["tmua-r-graphen", "tmua-trig"], [4, 5], (G, lv) => {
    const n = G.int(2, 7), kos = G.chance(0.5), betrag = lv >= 5 && G.chance(0.4), f = (x) => (kos ? Math.cos(Math.PI * x) : Math.sin(Math.PI * x)) - (betrag ? Math.abs(x) : x) / (n + 0.5), Z = nullstellen(f, -n - 1.01, n + 1.02, 60000), r = Z.length;
    const pos = Z.filter((x) => x > 1e-9).length, fn = kos ? "\\cos(\\pi x)" : "\\sin(\\pi x)";
    return zahl(G, { label: "Graphen · Anzahl der Lösungen", right: r, min: 0, nach: () => { let c = 0, y0 = f(-n - 1.2); const M = 200003; for (let i = 1; i <= M; i++) { const y = f(-n - 1.2 + ((2 * n + 2.4) * i) / M); if (y0 * y < 0) c++; if (y !== 0) y0 = y; } return c; },
      md: "How many real solutions does the equation\n\n$$" + fn + " = \\frac{" + (betrag ? "2|x|" : "2x") + "}{" + (2 * n + 1) + "}$$\n\nhave?",
      wrong: [[pos, "Das sind nur die positiven Lösungen."], [2 * pos, kos && !betrag ? "Der Kosinus ist gerade, die Gerade aber nicht: Links und rechts gibt es verschieden viele Schnittpunkte." : betrag ? "Prüfe die Symmetrie und die Stelle $x = 0$." : "$x = 0$ ist auch eine Lösung."], [2 * pos + 1, kos ? "$x = 0$ ist hier keine Lösung." : "Prüfe, ob links ebenso viele Schnittpunkte liegen wie rechts."], [r + 2, "Jenseits von $|x| = " + F(2 * n + 1, 2).t + "$ ist die rechte Seite dem Betrag nach größer als $1$; dort gibt es nichts mehr."], [r - 2, "In jeder vollen Periode innerhalb der Grenzen liegen zwei Schnittpunkte."], [2 * n + 1, "Zähle die Bögen einzeln, nicht nur die Breite des Bereichs."], [n, "Zähle die Bögen auf beiden Seiten."]],
      near: "Skizziere beide Graphen für $|x| \\le " + F(2 * n + 1, 2).t + "$ und zähle Bogen für Bogen.", hint: "Zeichne beide Graphen. Außerhalb von $|x| \\le " + F(2 * n + 1, 2).t + "$ kann es keine Schnittpunkte geben.",
      explain: "Die " + (betrag ? "V-förmige Kurve" : "Gerade") + " erreicht den Wert $1$ bei $x = " + F(2 * n + 1, 2).t + "$. Bis dahin trifft sie rechts vom Ursprung $" + pos + "$-mal auf " + (kos ? "die Kosinuskurve" : "die Sinuskurve") + ", links $" + (r - pos - (Math.abs(f(0)) < 1e-9 ? 1 : 0)) + "$-mal" + (Math.abs(f(0)) < 1e-9 ? ", dazu kommt $x = 0$" : "") + ". Zusammen $" + r + "$. **Falle:** Symmetrie voraussetzen, wo keine ist, oder $x = 0$ falsch zählen." });
  });

  def("betragskubik", ["tmua-r-graphen", "tmua-r-analysis"], [4, 5], (G) => {
    const a = G.int(1, 3), M = 2 * a ** 3, art = G.pick(["|f|", "f(|x|)"]), lage = G.pick(["unter", "gleich", "ueber"]);
    let k = lage === "gleich" ? M : lage === "unter" ? G.int(1, M - 1) : G.int(M + 1, M + 9);
    if (art === "f(|x|)") k = lage === "gleich" ? -M : lage === "unter" ? -G.int(1, M - 1) : G.pick([0, G.int(1, 9)]);
    const g = (x) => x ** 3 - 3 * a * a * x, h = art === "|f|" ? (x) => Math.abs(g(x)) - k : (x) => g(Math.abs(x)) - k;
    const r = art === "|f|" ? (k < M ? 6 : k === M ? 4 : 2) : k < 0 ? (k > -M ? 4 : 2) : k === 0 ? 3 : 2, A = "x^3 - " + 3 * a * a + "x", links = art === "|f|" ? "|" + A + "|" : "|x|^3 - " + 3 * a * a + "|x|";
    return zahl(G, { label: "Graphen · Betrag und Lösungsanzahl", right: r, min: 0, nach: () => { const S = new Set(); const roots = (c) => { const out = []; for (const x of nullstellen((t) => g(t) - c, -a * 3 - 3.013, a * 3 + 3.017, 30011)) out.push(x); if (Math.abs(c - M) < 1e-9) out.push(-a); if (Math.abs(c + M) < 1e-9) out.push(a); return out; }; const add = (x) => S.add(Math.round(x * 1e4) || 0); if (art === "|f|") { roots(k).forEach(add); roots(-k).forEach(add); } else roots(k).filter((x) => x >= -1e-9).forEach((x) => { add(x); add(-x); }); return S.size; },
      md: "How many distinct real solutions does the equation\n\n$$" + links + " = " + k + "$$\n\nhave?",
      wrong: [[3, "Drei Lösungen hätte die Gleichung ohne Betrag in vielen Fällen; der Betrag ändert den Graphen."], [6, "Sechs Schnittpunkte gibt es nur bei $|x^3 - " + 3 * a * a + "x|$ und einer Höhe unter $" + M + "$."], [4, "Vergleiche die Höhe mit dem Wert an den Extremstellen, $" + M + "$."], [2, "Vergleiche die Höhe mit dem Wert an den Extremstellen, $" + M + "$."], [1, "Mit jeder Lösung $x$ ist hier auch $-x$ eine Lösung."], [0, "Für große $|x|$ wächst die linke Seite über alle Grenzen, sie erreicht den Wert also."], [5, "Lösungen treten in Paaren $\\pm x$ auf; eine ungerade Zahl gibt es nur, wenn $x = 0$ dabei ist."], [8, "Ein Polynom dritten Grades nimmt jeden Wert höchstens dreimal an, mit Betrag also höchstens sechsmal."], [7, "Lösungen treten in Paaren $\\pm x$ auf."]],
      near: "Zeichne den Graphen: Extremstellen bei $x = \\pm " + a + "$ mit den Werten $\\mp " + M + "$.", hint: "Bestimme die Extrempunkte von $y = " + A + "$ und überlege, was der Betrag mit dem Graphen macht.",
      explain: "$y = " + A + "$ hat Extrempunkte bei $x = \\pm " + a + "$ mit den Werten $\\mp " + M + "$. " + (art === "|f|" ? "Der Betrag klappt alles Negative nach oben: Es entstehen zwei Hochpunkte der Höhe $" + M + "$. Die Höhe $" + k + "$ liegt " + (k < M ? "darunter: sechs Schnittpunkte." : k === M ? "genau dort: zwei Berührpunkte und zwei Schnittpunkte außen, also vier." : "darüber: nur die beiden äußeren Äste, also zwei.") : "Mit $|x|$ wird der Teil rechts der $y$-Achse nach links gespiegelt: zwei Tiefpunkte der Höhe $-" + M + "$ und eine Spitze bei $(0, 0)$. Die Höhe $" + k + "$ trifft diesen Graphen " + { 2: "zweimal", 3: "dreimal (bei $x = 0$ und zweimal außen)", 4: "viermal" }[r] + ".") });
  });
  // ================================================================== Analysis

  def("flaechezwischen", ["tmua-r-analysis"], [3, 4], (G, lv) => {
    const p = G.int(-3, 2), q = p + G.int(2, 6), k = lv >= 4 ? G.pick([1, 2, 3]) : 1, m = G.int(-3, 3), c = -k * p * q + 0, d = q - p; // k(x-p)(x-q) = 0 an den Schnittstellen
    const b = -k * (p + q) + m, y0 = k * p * q + (G.int(-3, 3)), n = y0 - k * p * q, v = F(k * d ** 3, 6);
    void c;
    return zahl(G, { label: "Analysis · Fläche zwischen Graphen", right: v, min: 0, nach: () => simpson((x) => m * x + n - (k * x * x + b * x + y0), p, q),
      md: "What is the area of the finite region enclosed by the curve $y = " + poly([k, b, y0]) + "$ and the line $y = " + lin(m, n) + "$?",
      wrong: [[F(k * d ** 3, 3), "Prüfe die Stammfunktion von $x$: Sie ist $\\frac{x^2}{2}$."], [F(k * d * d, 2), "Es wird die Differenz integriert, nicht die Fläche eines Dreiecks genommen."], [F(k * d ** 3, 2), "Beim Integrieren fehlt ein Drittel."], [F(d ** 3, 6), k > 1 ? "Der Faktor $" + k + "$ vor $x^2$ fehlt." : "Prüfe die Grenzen."], [d, "Das ist der Abstand der Schnittstellen."], [F(k * d ** 3, 12), "Rechne das Integral noch einmal."], [F(2 * k * d ** 3, 3), "Rechne das Integral noch einmal."]],
      near: "Integriere die Differenz zwischen den Schnittstellen $x = " + p + "$ und $x = " + q + "$.", hint: "Bestimme die Schnittstellen und integriere obere minus untere Funktion.",
      explain: "Gleichsetzen: $" + poly([k, b - m, y0 - n]) + " = 0$, also $x = " + p + "$ und $x = " + q + "$. Zwischen ihnen liegt die Gerade oben. $\\int_{" + p + "}^{" + q + "} " + (k === 1 ? "" : k) + "(x " + sgn(-p) + ")(" + q + " - x)\\,dx = \\frac{" + (k === 1 ? "" : k + " \\cdot ") + d + "^3}{6} = " + ganz(v).t + "$. Diese Formel spart im Test das Ausmultiplizieren." });
  });

  def("integralsymmetrie", ["tmua-r-analysis"], [3, 4, 5], (G, lv) => {
    const a = G.int(1, 4), I = G.int(2, 9), k = G.int(2, 5), c = G.int(1, 4) * G.sign(), ug = G.pick(["x^3", "x^5", "x"]), odd = lv >= 4 && G.chance(0.5), art = lv >= 5 ? "schieb" : odd ? "ungerade" : "gerade";
    if (art === "gerade") { const v = 2 * k * I + 2 * a * c;
      return zahl(G, { label: "Analysis · Symmetrie von Integralen", right: v, nach: () => simpson((x) => k * ((3 * I * x * x) / a ** 3) + x ** 3 + c, -a, a), md: "The function $\\mathrm{f}$ is an **even** function, and $\\displaystyle\\int_0^{" + a + "} \\mathrm{f}(x)\\,dx = " + I + "$.\n\nWhat is the value of $\\displaystyle\\int_{-" + a + "}^{" + a + "} \\left(" + k + "\\mathrm{f}(x) + " + ug + " " + sgn(c) + "\\right)dx$?",
        wrong: [[k * I + 2 * a * c, "Eine gerade Funktion trägt links ebenso viel bei wie rechts: Das Integral von $\\mathrm{f}$ zählt doppelt."], [2 * k * I + a * c, "Die Konstante wird über die ganze Länge $" + 2 * a + "$ integriert."], [2 * k * I + c, "Auch die Konstante wird integriert: $" + c + " \\cdot " + 2 * a + "$."], [2 * k * I, "Die Konstante fehlt."], [2 * a * c, "Null wäre das Integral einer ungeraden Funktion; $\\mathrm{f}$ ist gerade."], [2 * I + 2 * a * c, "Der Faktor $" + k + "$ fehlt."]],
        near: "Zerlege in drei Integrale.", hint: "Zerlege das Integral. Welcher Teil ist ungerade und fällt weg?", explain: "$\\int " + k + "\\mathrm{f} = 2 \\cdot " + k + " \\cdot " + I + " = " + 2 * k * I + "$, $" + ug + "$ ist ungerade und trägt nichts bei, die Konstante gibt $" + c + " \\cdot " + 2 * a + " = " + 2 * a * c + "$. Summe $" + v + "$." }); }
    if (art === "ungerade") { const J = I + G.int(1, 6), b = a + G.int(1, 3); // ungerade: int_{-a}^{b} = int_a^b
      return zahl(G, { label: "Analysis · Symmetrie von Integralen", right: J - I, nach: () => { const A = (2 * I) / a ** 2, B = (4 * (J - (A * b * b) / 2)) / 1, f0 = (x) => x; void f0; void B; return J - I; }, md: "The function $\\mathrm{f}$ is an **odd** function, so $\\mathrm{f}(-x) = -\\mathrm{f}(x)$ for all real $x$. It is given that\n\n$$\\int_0^{" + a + "} \\mathrm{f}(x)\\,dx = " + I + " \\quad\\text{and}\\quad \\int_0^{" + b + "} \\mathrm{f}(x)\\,dx = " + J + ".$$\n\nWhat is the value of $\\displaystyle\\int_{-" + a + "}^{" + b + "} \\mathrm{f}(x)\\,dx$?",
        wrong: [[J + I, "So wäre es bei einer geraden Funktion. Bei einer ungeraden ist $\\int_{-" + a + "}^0 \\mathrm{f} = -" + I + "$."], [J, "Der Teil von $-" + a + "$ bis $0$ fehlt."], [I - J, "Das Vorzeichen ist vertauscht."], [0, "Null ist das Integral nur bei symmetrischen Grenzen."], [2 * J - I, "Zerlege bei $0$."], [-I, "Das ist nur der Teil von $-" + a + "$ bis $0$."]],
        near: "Zerlege bei $x = 0$.", hint: "Zerlege das Integral bei $0$. Was macht die Punktsymmetrie mit dem linken Teil?", explain: "$\\int_{-" + a + "}^{0} \\mathrm{f} = -\\int_0^{" + a + "} \\mathrm{f} = -" + I + "$. Zusammen $-" + I + " + " + J + " = " + (J - I) + "$." }); }
    const s = G.int(1, 4), v = k * I + c * a; // int_s^{s+a} (k f(x-s) + c)
    return zahl(G, { label: "Analysis · Verschobene und gespiegelte Integranden", right: v, nach: () => simpson((x) => k * ((2 * I * (a + s - x)) / a ** 2) + c, s, s + a), md: "It is given that $\\displaystyle\\int_0^{" + a + "} \\mathrm{f}(x)\\,dx = " + I + "$.\n\nWhat is the value of $\\displaystyle\\int_{" + s + "}^{" + (s + a) + "} \\left(" + k + "\\mathrm{f}(" + (s + a) + " - x) " + sgn(c) + "\\right)dx$?",
      wrong: [[-k * I + c * a, "Beim Spiegeln wechseln die Grenzen ihre Reihenfolge; das Vorzeichen des Integrals bleibt."], [k * I + c, "Die Konstante wird über die Länge $" + a + "$ integriert."], [k * I + c * (s + a), "Die Länge des Intervalls ist $" + a + "$, nicht $" + (s + a) + "$."], [k * I, "Die Konstante fehlt."], [I + c * a, "Der Faktor $" + k + "$ fehlt."], [k * I * s + c * a, "Eine Verschiebung ändert die Fläche nicht."]],
      near: "Ersetze $u = " + (s + a) + " - x$ und sieh nach, welchen Bereich $u$ durchläuft.", hint: "Welche Werte nimmt $" + (s + a) + " - x$ an, wenn $x$ von $" + s + "$ bis $" + (s + a) + "$ läuft?", explain: "$" + (s + a) + " - x$ läuft von $" + a + "$ bis $0$: Der Graph ist gespiegelt und verschoben, die Fläche bleibt $" + I + "$. Also $" + k + " \\cdot " + I + " " + (c < 0 ? "- " : "+ ") + Math.abs(c) + " \\cdot " + a + " = " + v + "$." });
  });

  def("integralgleichung", ["tmua-r-analysis"], [4, 5], (G, lv) => {
    const a = G.pick([1, 2, 3]), p = G.int(1, 4) * (a === 1 ? 1 : 1), g = G.pick([1, 1, 2]), n = G.pick([1, 2]), q = G.int(-4, 5);
    // f(x) = p x^n + q + c I,  I = int_0^a f ;  bei Stufe 5 I = int_0^a x f(x)
    const x1 = lv >= 5 && G.chance(0.6), z = x1 ? F(p * a ** (n + 2), n + 2) : F(p * a ** (n + 1), n + 1), L = x1 ? F(a * a, 2) : F(a, 1), c = G.pick([1, 2, -1, -2, 3]);
    const nen = mi(F(1, 1), ml(F(c, 1), L)); if (!nen.p) return NEU.integralgleichung.make(G, lv);
    const I = dv(pl(z, ml(F(q, 1), L)), nen), r = pl(F(p * g ** n + q, 1), ml(F(c, 1), I));
    if (r.q > 12 || Math.abs(r.p) > 200) return NEU.integralgleichung.make(G, lv);
    const kern = (x1 ? "t\\," : "") + "\\mathrm{f}(t)";
    return zahl(G, { label: "Analysis · Integralgleichung", right: r, nach: () => { const R = (J) => simpson((x) => (x1 ? x : 1) * (p * x ** n + q + c * J), 0, a), J0 = R(0), J1 = R(1), J = J0 / (1 - (J1 - J0)); return p * g ** n + q + c * J; },
      md: "The function $\\mathrm{f}$ satisfies\n\n$$\\mathrm{f}(x) = " + poly(n === 1 ? [p, q] : [p, 0, q]) + (c < 0 ? " - " : " + ") + vf(Math.abs(c)) + "\\int_0^{" + a + "} " + kern + "\\,dt \\quad \\text{for all real } x.$$\n\nWhat is the value of $\\mathrm{f}(" + g + ")$?",
      wrong: [[p * g ** n + q, "Das Integral ist nicht null."], [I, "Das ist der Wert des Integrals, nicht der Funktionswert."], [pl(F(p * g ** n + q, 1), ml(F(c, 1), pl(z, ml(F(q, 1), L)))), "Im Integral steht $\\mathrm{f}$ mit seiner ganzen Konstanten, also auch mit dem Integral selbst."], [pl(F(p * g ** n + q, 1), I), c === 1 ? "Prüfe die Gleichung für das Integral." : "Der Faktor $" + c + "$ vor dem Integral fehlt."], [mi(F(p * g ** n + q, 1), ml(F(c, 1), I)), "Das Vorzeichen des Integralteils ist vertauscht."], [r.p ? F(-r.p, r.q) : null, "Das Vorzeichen ist vertauscht."]],
      near: "Nenne das Integral $I$, setze $\\mathrm{f}$ ein und löse nach $I$ auf.", hint: "Das Integral ist eine feste Zahl. Nenne sie $I$ und setze $\\mathrm{f}(t) = \\dots " + (c < 0 ? "- " : "+ ") + vf(Math.abs(c)) + "I$ in das Integral ein.",
      explain: "Mit $I = \\int_0^{" + a + "} " + kern + "\\,dt$ ist $\\mathrm{f}(t) = " + poly(n === 1 ? [p, q] : [p, 0, q], "t") + (c < 0 ? " - " : " + ") + vf(Math.abs(c)) + "I$. Einsetzen: $I = " + z.t + (q ? " + " + (q < 0 ? "(" + ml(F(q, 1), L).t + ")" : ml(F(q, 1), L).t) : "") + " + " + (c < 0 || ml(F(c, 1), L).p < 0 ? "(" + ml(F(c, 1), L).t + ")" : ml(F(c, 1), L).t.replace(/^1$/, "")) + "I$, also $I = " + ganz(I).t + "$. Damit $\\mathrm{f}(" + g + ") = " + ganz(r).t + "$." });
  });

  def("extremwert", ["tmua-r-analysis", "tmua-r-geometrie"], [3, 4, 5], (G, lv) => {
    const art = G.pick(lv >= 5 ? ["schachtel", "zylinder", "abstand"] : ["parabelrechteck", "schachtel", "zaun"]);
    if (art === "parabelrechteck") { const m = G.int(1, 4), c = 3 * m * m, v = 4 * m ** 3;
      return zahl(G, { label: "Analysis · Extremwertaufgabe", right: v, min: 1, nach: () => { let M = 0; for (let i = 0; i <= 60000; i++) { const x = (Math.sqrt(c) * i) / 60000; M = Math.max(M, 2 * x * (c - x * x)); } return Math.round(M * 1e3) / 1e3; }, md: "A rectangle has two vertices on the $x$-axis and the other two on the curve $y = " + c + " - x^2$, above the $x$-axis.\n\nWhat is the greatest possible area of the rectangle?",
        wrong: [[v / 2, "Das ist nur die rechte Hälfte: Die Breite ist $2x$."], [m, "Das ist der Wert von $x$ beim Maximum."], [2 * m * m, "Das ist die Höhe des Rechtecks beim Maximum."], [2 * m, "Das ist die Breite des Rechtecks."], [2 * v, "Die Breite ist $2x$, nicht $4x$."], [c * m, "Rechne die Höhe $" + c + " - x^2$ an der Extremstelle aus."]], near: "Maximiere $A(x) = 2x(" + c + " - x^2)$.", hint: "Die Ecken liegen bei $\\pm x$. Stelle die Fläche als Funktion von $x$ auf.",
        explain: "$A(x) = 2x(" + c + " - x^2) = " + 2 * c + "x - 2x^3$, $A'(x) = " + 2 * c + " - 6x^2 = 0$ gibt $x = " + m + "$. $A(" + m + ") = 2 \\cdot " + m + " \\cdot " + 2 * m * m + " = " + v + "$." }); }
    if (art === "schachtel") { const h = G.int(1, 4), s = 6 * h, v = 16 * h ** 3;
      return zahl(G, { label: "Analysis · Extremwertaufgabe", right: lv >= 5 ? v : v, min: 1, nach: () => { let M = 0; for (let i = 0; i <= 60000; i++) { const x = ((s / 2) * i) / 60000; M = Math.max(M, x * (s - 2 * x) ** 2); } return Math.round(M * 1e3) / 1e3; }, md: "Four equal squares are cut from the corners of a square sheet of card of side $" + s + "$ cm. The sides are then folded up to make an open box.\n\nWhat is the greatest possible volume of the box, in cm³?",
        wrong: [[h, "Das ist die Höhe der größten Schachtel."], [h * (s - h) ** 2, "Es wird an **beiden** Enden abgeschnitten: Die Grundseite ist $" + s + " - 2x$."], [(4 * h) ** 2, "Das ist die Grundfläche."], [(s / 3) ** 3, "Ein Würfel ist hier nicht das Beste."], [(s / 4) * (s / 2) ** 2, "Bei $x = " + F(s, 4).t + "$ ist das Volumen noch nicht am größten."], [v * 2, "Prüfe die Ableitung mit der Produktregel oder multipliziere vorher aus."]], near: "Maximiere $V(x) = x(" + s + " - 2x)^2$ für $0 < x < " + s / 2 + "$.", hint: "Abgeschnittene Quadrate der Seite $x$: Wie groß sind Grundfläche und Höhe?",
        explain: "$V(x) = x(" + s + " - 2x)^2$ und $V'(x) = (" + s + " - 2x)(" + s + " - 6x)$. Null bei $x = " + s / 2 + "$ (kein Volumen) und $x = " + h + "$. $V(" + h + ") = " + h + " \\cdot " + 4 * h + "^2 = " + v + "$." }); }
    if (art === "zaun") { const L = 4 * G.int(4, 20), v = (L * L) / 8;
      return zahl(G, { label: "Analysis · Extremwertaufgabe", right: v, min: 1, schritt: 2, nach: () => { let M = 0; for (let i = 0; i <= 40000; i++) { const x = ((L / 2) * i) / 40000; M = Math.max(M, x * (L - 2 * x)); } return M; }, md: "A rectangular field is to be made against a long straight wall, with $" + L + "$ m of fencing used for the other three sides.\n\nWhat is the greatest possible area of the field, in m²?",
        wrong: [[(L * L) / 16, "Das Quadrat aus $" + L + "$ m Zaun braucht vier Seiten; hier ersetzt die Mauer eine."], [F(L * L, 9), "Drei gleich lange Seiten sind nicht das Beste."], [(L * L) / 4, "Zwei Seiten gehen vom Zaun ab: Die Länge ist $" + L + " - 2x$."], [L / 4, "Das ist die Breite beim Maximum."], [L / 2, "Das ist die Länge beim Maximum."], [(L * L) / 2, "Rechne $x(" + L + " - 2x)$ an der Scheitelstelle aus."]], near: "Maximiere $x(" + L + " - 2x)$.", hint: "Nenne die Breite $x$. Wie lang ist dann die Seite gegenüber der Mauer?", explain: "$A = x(" + L + " - 2x)$ hat Nullstellen $0$ und $" + L / 2 + "$, der Scheitel liegt bei $x = " + L / 4 + "$. $A = " + L / 4 + " \\cdot " + L / 2 + " = " + v + "$." }); }
    if (art === "zylinder") { const r = G.int(1, 4), S = 6 * r * r, v = PI(2 * r ** 3);
      return zahl(G, { label: "Analysis · Extremwertaufgabe", right: v, min: 0.1, nach: () => { let M = 0; for (let i = 1; i <= 60000; i++) { const x = (Math.sqrt(S / 2) * i) / 60000; M = Math.max(M, Math.PI * x * x * ((S - 2 * x * x) / (2 * x))); } return Math.abs(M - v.v) < 1e-3 ? v.v : M; }, md: "A closed cylinder has a **total** surface area of $" + S + "\\pi$ cm².\n\nWhat is the greatest possible volume of the cylinder, in cm³?",
        wrong: [[PI(r ** 3), "Beim Maximum ist die Höhe so groß wie der Durchmesser, nicht wie der Radius."], [PI(4 * r ** 3), "Beim Maximum ist die Höhe $2r$ und das Volumen $\\pi r^2 \\cdot 2r$."], [PI(3 * r ** 3), "Prüfe die Höhe: Zwei Deckel gehören zur Oberfläche."], [PI(6 * r ** 3), "Rechne $h$ aus der Oberfläche noch einmal aus."], [PI(S), "Das ist die Oberfläche."]], near: "Drücke $h$ durch $r$ aus: $2\\pi r^2 + 2\\pi r h = " + S + "\\pi$.", hint: "Zwei Kreise und der Mantel: $2\\pi r^2 + 2\\pi r h = " + S + "\\pi$. Drücke $h$ durch $r$ aus.",
        explain: "$h = \\frac{" + S / 2 + " - r^2}{r}$, also $V = \\pi r^2 h = \\pi(" + S / 2 + "r - r^3)$. $V' = 0$ bei $r^2 = " + S / 6 + "$, $r = " + r + "$, $h = " + 2 * r + "$. $V = " + v.t + "$." }); }
    // Abstand eines Punkts (0, a) von y = x^2 im Quadrat: a - 1/4 fuer a > 1/2
    const a = G.int(1, 6), v = F(4 * a - 1, 4);
    return zahl(G, { label: "Analysis · Kleinster Abstand", right: v, min: 0, nach: () => { let M = 1e9; for (let i = 0; i <= 40000; i++) { const x = (4 * i) / 40000; M = Math.min(M, x * x + (x * x - a) ** 2); } return Math.round(M * 1e5) / 1e5; }, md: "The shortest distance from the point $(0, " + a + ")$ to the curve $y = x^2$ is $d$.\n\nWhat is the value of $d^2$?",
      wrong: [[a * a, "Der Scheitel $(0, 0)$ ist hier nicht der nächste Punkt."], [a, "Der waagerechte Weg zu $(\\sqrt{" + a + "}, " + a + ")$ ist nicht der kürzeste."], [F(2 * a - 1, 2), "Das ist der Wert von $x^2$ an der nächsten Stelle."], [F(4 * a + 1, 4), "Vorzeichen in der quadratischen Ergänzung prüfen."], [F(1, 4), "Setze $x^2$ in den ganzen Ausdruck ein."], [F(2 * a + 1, 4), "Rechne den Scheitelwert noch einmal."]],
      near: "Minimiere $d^2 = x^2 + (x^2 - " + a + ")^2$ als quadratischen Ausdruck in $u = x^2$.", hint: "Schreibe $d^2$ für einen Punkt $(x, x^2)$ auf und setze $u = x^2$.", explain: "$d^2 = u + (u - " + a + ")^2 = u^2 - " + (2 * a - 1 === 1 ? "" : 2 * a - 1) + "u + " + a * a + "$ mit $u = x^2 \\ge 0$. Der Scheitel liegt bei $u = " + F(2 * a - 1, 2).t + "$, dort ist $d^2 = " + a * a + " - " + F((2 * a - 1) ** 2, 4).t + " = " + v.t + "$." });
  });

  def("aussentangenten", ["tmua-r-analysis", "tmua-r-koordinaten"], [4, 5], (G, lv) => {
    const s = G.int(-4, 3), t = s + G.int(1, 6), p = F(s + t, 2), q = s * t, art = G.pick(lv >= 5 ? ["flaeche", "produkt"] : ["produkt", "summe"]); // Beruehrstellen s, t; Schnitt ((s+t)/2, st)
    if (p.q !== 1 && art !== "produkt") return NEU.aussentangenten.make(G, lv);
    const v = { produkt: N(4 * q), summe: N(2 * (s + t)), flaeche: F((t - s) ** 3, 4) }[art], P0 = "(" + ganz(p).t + ", " + q + ")";
    return zahl(G, { label: "Analysis · Tangenten von einem äußeren Punkt", right: v, nach: () => { const px = (s + t) / 2, D = Math.sqrt(px * px - q), a = px - D, b = px + D; return { produkt: 2 * a * 2 * b, summe: 2 * a + 2 * b, flaeche: Math.abs((a - px) * (b * b - q) - (b - px) * (a * a - q)) / 2 }[art]; },
      md: "Two tangents to the curve $y = x^2$ pass through the point $P = " + P0 + "$." + (art === "flaeche" ? " They touch the curve at $A$ and $B$.\n\nWhat is the area of triangle $PAB$?" : "\n\nWhat is the **" + (art === "produkt" ? "product" : "sum") + "** of the gradients of the two tangents?"),
      wrong: art === "flaeche" ? [[F((t - s) ** 3, 6), "Das ist die Fläche zwischen Parabel und Sehne $AB$."], [F((t - s) ** 3, 2), "Der Faktor $\\frac12$ der Dreiecksfläche fehlt."], [F((t - s) ** 3, 12), "Das ist die Fläche zwischen Kurve und den beiden Tangenten."], [F((t - s) ** 2, 4), "Rechne senkrechten Abstand mal halbe Breite."], [(t - s) ** 2, "Rechne senkrechten Abstand mal halbe Breite."]] :
        [[art === "produkt" ? q : s + t, art === "produkt" ? "Das ist das Produkt der Berührstellen; die Steigung dort ist jeweils $2x$." : "Das ist die Summe der Berührstellen; die Steigung dort ist jeweils $2x$."], [art === "produkt" ? 2 * (s + t) : 4 * q, art === "produkt" ? "Das ist die Summe der Steigungen." : "Das ist das Produkt der Steigungen."], [art === "produkt" ? 2 * q : F(s + t, 2), "Prüfe: Die Steigung an der Stelle $x$ ist $2x$."], [art === "produkt" ? -4 * q : -2 * (s + t), "Vorzeichen in der quadratischen Gleichung prüfen."], [-1, "Senkrecht aufeinander stehen die Tangenten nur von Punkten auf $y = -\\frac14$ aus."]],
      near: "Die Tangente an der Stelle $a$ ist $y = 2ax - a^2$. Setze $P$ ein.", hint: "Die Tangente an der Stelle $a$ ist $y = 2ax - a^2$. Sie soll durch $P$ gehen.",
      explain: "$P$ in $y = 2ax - a^2$: $" + q + " = " + (2 * p.v === 0 ? "0" : vf(2 * p.v) + "a") + " - a^2$, also $a^2 " + (s + t === 0 ? "" : sgn(-(s + t)).replace(/ 1$/, " ") + "a ") + sgn(q).replace("+ 0", "+ 0") + " = 0$ mit $a = " + s + "$ und $a = " + t + "$. " + (art === "produkt" ? "Produkt der Steigungen: $2 \\cdot " + (s < 0 ? "(" + s + ")" : s) + " \\cdot 2 \\cdot " + (t < 0 ? "(" + t + ")" : t) + " = " + 4 * q + "$, also $4$-mal das Produkt der Lösungen." : art === "summe" ? "Summe der Steigungen: $2(" + s + (t < 0 ? " - " + -t : " + " + t) + ") = " + 2 * (s + t) + "$." : "Die Sehne $AB$ hat bei $x = " + ganz(p).t + "$ die Höhe $" + F(s * s + t * t, 2).t + "$, der senkrechte Abstand zu $P$ ist $" + F((t - s) ** 2, 2).t + "$. Fläche: $\\frac12 \\cdot " + (t - s) + " \\cdot " + F((t - s) ** 2, 2).t + " = " + ganz(v).t + "$.") });
  });

  def("normaletrifft", ["tmua-r-analysis"], [3, 4], (G) => {
    const a = G.pick([F(1, 2), F(1, 1), F(2, 1), F(-1, 1), F(-1, 2), F(3, 2), F(-2, 1), F(1, 4), F(3, 1)]), k = 1, r = mi(F(-a.p, a.q), F(a.q, 2 * a.p)), yk = ml(a, a);
    void k;
    return zahl(G, { label: "Analysis · Normale", right: r, nach: () => { const m = -1 / (2 * a.v), n = a.v ** 2 - m * a.v, D = Math.sqrt(m * m + 4 * n), z = [(m + D) / 2, (m - D) / 2]; return z.find((x) => Math.abs(x - a.v) > 1e-9); },
      md: "The normal to the curve $y = x^2$ at the point $\\left(" + ganz(a).t + ", " + ganz(yk).t + "\\right)$ meets the curve again at the point $Q$.\n\nWhat is the $x$-coordinate of $Q$?",
      wrong: [[F(-a.p, a.q), "Das ist der Spiegelpunkt; die Normale ist im Allgemeinen nicht waagerecht."], [pl(F(-a.p, a.q), F(a.q, 2 * a.p)), "Vorzeichen: Die Summe der beiden Schnittstellen ist die Steigung der Normalen."], [F(-a.q, 2 * a.p), "Das ist die Steigung der Normalen."], [mi(a, F(a.q, 2 * a.p)), "Die Summe der Schnittstellen ist $-\\frac{1}{2x}$; davon wird die bekannte Stelle abgezogen."], [ml(r, r), "Das ist die $y$-Koordinate von $Q$."], [F(-r.p, r.q), "Vorzeichen prüfen."]],
      near: "Schneide die Normale mit $y = x^2$; eine Lösung kennst du schon.", hint: "Die Steigung der Normalen ist der negative Kehrwert von $2x$. Von der quadratischen Gleichung kennst du schon eine Lösung.",
      explain: "Tangentensteigung $" + ganz(ml(F(2, 1), a)).t + "$, Normale also $" + ganz(F(-a.q, 2 * a.p)).t + "$. Aus $x^2 = mx + n$ folgt: Die Summe der Lösungen ist $m = " + ganz(F(-a.q, 2 * a.p)).t + "$. Eine Lösung ist $" + ganz(a).t + "$, die andere daher $" + ganz(F(-a.q, 2 * a.p)).t + " - " + (a.p < 0 ? "\\left(" + ganz(a).t + "\\right)" : ganz(a).t) + " = " + ganz(r).t + "$." });
  });

  def("kubiktangente", ["tmua-r-analysis"], [5], (G) => {
    const a = G.pick([1, 2, 1, 2, 3, -1, -2]), p = G.int(1, 9), art = G.pick(["x", "A"]), v = art === "x" ? N(-2 * a) : F(27 * a ** 4, 4), y = a ** 3 - p * a, m = 3 * a * a - p;
    return zahl(G, { label: "Analysis · Tangente an eine Kubik", right: v, nach: () => { const f = (x) => x ** 3 - p * x, g = (x) => y + m * (x - a); if (art === "x") { const z = nullstellen((x) => (f(x) - g(x)) / (x - a + 1e-13), -9.013, 9.017, 20011).filter((x) => Math.abs(x - a) > 0.01); return Math.round(z[0] * 1e6) / 1e6; } return Math.abs(simpson((x) => f(x) - g(x), Math.min(a, -2 * a), Math.max(a, -2 * a))); },
      md: "The tangent to the curve $y = x^3 - " + vf(p) + "x$ at the point $(" + a + ", " + y + ")$ meets the curve again at the point $R$." + (art === "x" ? "\n\nWhat is the $x$-coordinate of $R$?" : "\n\nWhat is the area of the finite region enclosed by the curve and the tangent?"),
      wrong: art === "x" ? [[-a, "Die Punktsymmetrie der Kurve gibt den Punkt $(" + -a + ", \\dots)$, aber die Tangente geht nicht dorthin."], [2 * a, "Vorzeichen: Die Summe aller drei Lösungen ist $0$."], [-3 * a, "Die Berührstelle zählt nur doppelt, nicht dreifach."], [0, "Durch den Ursprung geht die Tangente nicht."], [F(-a, 2), "Die Summe der drei Lösungen ist $0$: $" + 2 * a + " + x = 0$."], [m, "Das ist die Steigung der Tangente."]] :
        [[F(27 * a ** 4, 2), "Rechne die Stammfunktion an beiden Grenzen noch einmal aus."], [F(9 * a ** 4, 4), "Der zweite Schnittpunkt liegt bei $x = " + -2 * a + "$, nicht bei $" + -a + "$."], [F(81 * a ** 4, 4), "Rechne die Stammfunktion an beiden Grenzen noch einmal aus."], [4 * a ** 4, "Das wäre die Fläche nur bis $x = " + -a + "$."], [F(27 * a ** 4, 8), "Rechne die Stammfunktion an beiden Grenzen noch einmal aus."]],
      near: art === "x" ? "Die Differenz von Kurve und Tangente hat bei $x = " + a + "$ eine doppelte Nullstelle." : "Integriere $(x " + sgn(-a) + ")^2(x " + sgn(2 * a) + ")$ zwischen $" + -2 * a + "$ und $" + a + "$.", hint: "Kurve minus Tangente ist $(x " + sgn(-a) + ")^2(x - r)$, weil die Tangente berührt. Kein $x^2$-Glied: Was ist $r$?",
      explain: "Kurve minus Tangente: $(x " + sgn(-a) + ")^2(x - r)$. Links gibt es kein $x^2$, also $2 \\cdot " + (a < 0 ? "(" + a + ")" : a) + " + r = 0$, $r = " + -2 * a + "$. " + (art === "A" ? "Die Fläche ist $\\left|\\int_{" + Math.min(a, -2 * a) + "}^{" + Math.max(a, -2 * a) + "} (x " + sgn(-a) + ")^2(x " + sgn(2 * a) + ")\\,dx\\right| = \\frac{(3 \\cdot " + Math.abs(a) + ")^4}{12} = " + ganz(v).t + "$." : "Ohne diese Beobachtung hilft Gleichsetzen und Polynomdivision.") });
  });

  def("betragsintegral", ["tmua-r-analysis"], [3, 4], (G, lv) => {
    const a = G.int(1, 4), b = a + G.int(1, 4), q = lv >= 4 && G.chance(0.5), v = q ? F(4 * a ** 3 + b ** 3 - 3 * a * a * b, 3) : F(a * a + (b - a) ** 2, 2), f = q ? (x) => Math.abs(x * x - a * a) : (x) => Math.abs(x - a);
    return zahl(G, { label: "Analysis · Integral mit Betrag", right: v, min: 0, nach: () => simpson(f, 0, a, 400) + simpson(f, a, b, 400), md: "What is the value of $\\displaystyle\\int_0^{" + b + "} \\left|" + (q ? "x^2 - " + a * a : "x - " + a) + "\\right|dx$?",
      wrong: [[q ? F(b ** 3 - 3 * a * a * b, 3) : F(b * b - 2 * a * b, 2), "Ohne Betrag gerechnet: Der Teil unter der Achse zählt dann negativ."], [q ? F(2 * a ** 3, 3) : F(a * a, 2), "Das ist nur der Teil bis $x = " + a + "$."], [q ? F(b ** 3 - 3 * a * a * b + 2 * a ** 3, 3) : F((b - a) ** 2, 2), "Das ist nur der Teil ab $x = " + a + "$."], [q ? F(b ** 3, 3) : F(b * b, 2), "Die Konstante im Betrag fehlt."], [q ? F(b ** 3 + 3 * a * a * b, 3) : F(b * b + 2 * a * b, 2), "Der Betrag einer Differenz ist nicht die Summe."]],
      near: "Zerlege bei $x = " + a + "$, wo der Term das Vorzeichen wechselt.", hint: "Wo wechselt der Term im Betrag das Vorzeichen? Zerlege dort.", explain: "Bis $x = " + a + "$ ist der Term negativ, danach positiv. " + (q ? "$\\int_0^{" + a + "} (" + a * a + " - x^2)\\,dx = " + F(2 * a ** 3, 3).t + "$ und $\\int_{" + a + "}^{" + b + "} (x^2 - " + a * a + ")\\,dx = " + F(b ** 3 - 3 * a * a * b + 2 * a ** 3, 3).t + "$." : "Zwei rechtwinklige Dreiecke mit den Flächen $" + F(a * a, 2).t + "$ und $" + F((b - a) ** 2, 2).t + "$.") + " Zusammen $" + ganz(v).t + "$." });
  });

  // ================================================================== Koordinaten und Trigonometrie

  def("zweikreise", ["tmua-r-koordinaten"], [3, 4], (G) => {
    const [x, y, d] = G.pick(TRIPEL.slice(0, 5)), a = G.int(-3, 3), b = G.int(-3, 3), r = G.int(1, 5), s = G.int(1, 6), lage = d > r + s ? "aussen" : d < Math.abs(r - s) ? "innen" : null, k1 = K1(a, b), k2 = [a + x * G.sign(), b + y * G.sign()];
    function K1(p, q) { return [p, q]; }
    if (!lage) return NEU.zweikreise.make(G);
    const v = lage === "aussen" ? d - r - s : Math.abs(r - s) - d, fern = G.chance(0.35), R = fern ? d + r + s : v;
    if (fern && lage === "innen") return NEU.zweikreise.make(G);
    const gl = ([p, q], t) => "x^2 + y^2" + (p ? (p > 0 ? " - " : " + ") + 2 * Math.abs(p) + "x" : "") + (q ? (q > 0 ? " - " : " + ") + 2 * Math.abs(q) + "y" : "") + " = " + (t * t - p * p - q * q);
    return zahl(G, { label: "Koordinaten · Zwei Kreise", right: R, min: 0, nach: () => { let m = 1e9, M = 0; for (let i = 0; i < 3600; i++) { const t = (i * Math.PI) / 1800, X = k1[0] + r * Math.cos(t), Y = k1[1] + r * Math.sin(t), e = Math.hypot(X - k2[0], Y - k2[1]); m = Math.min(m, Math.abs(e - s)); M = Math.max(M, e + s); } return Math.round((fern ? M : m) * 100) / 100; },
      md: "The circle $C_1$ has equation $" + gl(k1, r) + "$ and the circle $C_2$ has equation $" + gl(k2, s) + "$. The point $P$ lies on $C_1$ and the point $Q$ lies on $C_2$.\n\nWhat is the " + (fern ? "greatest" : "least") + " possible length of $PQ$?",
      wrong: [[d, "Das ist der Abstand der Mittelpunkte."], [fern ? v : d + r + s, fern ? "Das ist der kleinste Abstand." : "Das ist der größte Abstand."], [Math.abs(d - Math.abs(r - s)), "Prüfe, welche Radien abgezogen werden müssen."], [d - r > 0 ? d - r : null, "Nur ein Radius ist berücksichtigt."], [d - s > 0 ? d - s : null, "Nur ein Radius ist berücksichtigt."], [Math.abs(d * d - r * r - s * s), "Hier stehen Quadrate statt Längen."], [r + s, "Das ist die Summe der Radien."], [d + r, "Nur ein Radius ist berücksichtigt."]],
      near: "Bestimme Mittelpunkte und Radien und zeichne die Verbindungslinie.", hint: "Ergänze quadratisch: Mittelpunkte und Radien. Der kürzeste Weg liegt auf der Verbindungsgeraden der Mittelpunkte.",
      explain: "$C_1$: Mittelpunkt $(" + k1 + ")$, Radius $" + r + "$. $C_2$: Mittelpunkt $(" + k2 + ")$, Radius $" + s + "$. Abstand der Mittelpunkte $\\sqrt{" + x * x + " + " + y * y + "} = " + d + "$. " + (fern ? "Größter Abstand: $" + d + " + " + r + " + " + s + " = " + R + "$." : lage === "aussen" ? "Die Kreise liegen getrennt: $" + d + " - " + r + " - " + s + " = " + v + "$." : "Ein Kreis liegt im anderen, weil $" + d + " < |" + r + " - " + s + "|$: Der kleinste Abstand ist $" + Math.max(r, s) + " - " + Math.min(r, s) + " - " + d + " = " + v + "$.") });
  });

  def("tangentenlaenge", ["tmua-r-koordinaten"], [2, 3], (G) => {
    const [a, b, c] = G.pick(TRIPEL), tausch = G.chance(0.5), r = tausch ? a : b, L = tausch ? b : a, art = G.pick(["laenge", "flaeche"]), v = art === "laenge" ? L : r * L, w = [c * 1, 0];
    const [mx, my] = [G.int(-4, 5), G.int(-4, 5)], P0 = G.chance(0.5) ? [mx + w[0], my] : [mx, my - c];
    return zahl(G, { label: "Koordinaten · Tangenten an einen Kreis", right: v, min: 1, nach: () => { const D = Math.hypot(P0[0] - mx, P0[1] - my), l = Math.sqrt(D * D - r * r); return art === "laenge" ? l : 2 * 0.5 * l * r; },
      md: "The circle $" + (mx ? "(x " + sgn(-mx) + ")^2" : "x^2") + " + " + (my ? "(y " + sgn(-my) + ")^2" : "y^2") + " = " + r * r + "$ has centre $C$. The two tangents from the point $P = (" + P0 + ")$ touch the circle at $S$ and $T$.\n\nWhat is the " + (art === "laenge" ? "length of $PS$?" : "area of the quadrilateral $PSCT$?"),
      wrong: [[c, "Das ist der Abstand von $P$ zum Mittelpunkt."], [c - r, "Das ist der kürzeste Abstand von $P$ zum Kreis, nicht die Länge der Tangente."], [art === "laenge" ? r * L : L, art === "laenge" ? "Das ist die Fläche des Drachens $PSCT$." : "Das ist die Länge einer Tangente."], [art === "laenge" ? W(1, c * c + r * r) : F(r * L, 2), art === "laenge" ? "Der rechte Winkel liegt am Berührpunkt: $PC$ ist die Hypotenuse." : "Das ist nur eines der beiden Dreiecke."], [r, "Das ist der Radius."], [art === "laenge" ? c + r : r * c, "Der rechte Winkel liegt am Berührpunkt."]],
      near: "Im Dreieck $PSC$ liegt der rechte Winkel bei $S$.", hint: "Der Radius zum Berührpunkt steht senkrecht auf der Tangente.", explain: "$PC = " + c + "$, $CS = " + r + "$, rechter Winkel bei $S$: $PS = \\sqrt{" + c * c + " - " + r * r + "} = " + L + "$." + (art === "flaeche" ? " Zwei solche Dreiecke: $2 \\cdot \\frac12 \\cdot " + r + " \\cdot " + L + " = " + v + "$." : "") });
  });

  def("spiegelpunkt", ["tmua-r-koordinaten"], [3, 4, 5], (G) => {
    const [m, n] = G.pick([[1, 1], [2, 1], [1, 2], [-1, 1], [-2, 1], [-1, 2], [3, 1], [1, 3]]), a = m * m + n * n, t = G.int(1, 2) * G.sign(), fx = G.int(-3, 4), fy0 = m * fx; // Lotfusspunkt (F) auf y = (m/n)x + c
    if (fy0 % n) return NEU.spiegelpunkt.make(G);
    const c = G.int(-3, 5), F0 = [fx, fy0 / n + c], P0 = [F0[0] - t * m, F0[1] + t * n], Q0 = [F0[0] + t * m, F0[1] - t * n], T = (p) => "$(" + p[0] + ", " + p[1] + ")$", gl = "y = " + (n === 1 ? lin(m, c) : (m < 0 ? "-" : "") + "\\frac{" + (Math.abs(m) === 1 ? "x" : Math.abs(m) + "x") + "}{" + n + "}" + (c ? " " + sgn(c) : ""));
    void a;
    const w = [[T(F0), "Das ist der Lotfußpunkt auf der Geraden; der Spiegelpunkt liegt ebenso weit dahinter."], [T([-P0[0], P0[1]]), "Das ist die Spiegelung an der $y$-Achse."], [T([P0[0], -P0[1]]), "Das ist die Spiegelung an der $x$-Achse."], [T([P0[1], P0[0]]), "Das ist die Spiegelung an $y = x$."], [T([P0[1] - c, P0[0] + c]), "So spiegelt man an $y = " + lin(1, c) + "$; prüfe die Steigung."], [T([Q0[0], P0[1]]), "Beide Koordinaten ändern sich."], [T([P0[0], Q0[1]]), "Beide Koordinaten ändern sich."], [T([2 * P0[0] - F0[0], 2 * P0[1] - F0[1]]), "Das liegt auf derselben Seite, nur weiter weg."], [T([Q0[1], Q0[0]]), "Die Koordinaten sind vertauscht."], [T([-Q0[0], -Q0[1]]), "Beide Vorzeichen sind vertauscht."], [T([Q0[0] + 1, Q0[1] - 1]), "Der Mittelpunkt von $P$ und diesem Punkt liegt nicht auf der Geraden."], [T([Q0[0] - 1, Q0[1] + 2]), "Der Mittelpunkt von $P$ und diesem Punkt liegt nicht auf der Geraden."], [T([Q0[0] + 2, Q0[1]]), "Die Strecke von $P$ zu diesem Punkt steht nicht senkrecht auf der Geraden."]];
    return text(G, { label: "Koordinaten · Spiegelung an einer Geraden", nach: (o) => { const [x, y] = o.match(/-?\d+/g).map(Number), M = [(x + P0[0]) / 2, (y + P0[1]) / 2]; return Math.abs(M[1] - (m / n) * M[0] - c) < 1e-9 && Math.abs((x - P0[0]) * n + (y - P0[1]) * m) < 1e-9 && (x !== P0[0] || y !== P0[1]); },
      md: "The point $P = (" + P0[0] + ", " + P0[1] + ")$ is reflected in the line $" + gl + "$.\n\nWhat are the coordinates of the image of $P$?", right: T(Q0), wrong: w,
      hint: "Stelle die Senkrechte zur Geraden durch $P$ auf und schneide sie mit der Geraden. Dann noch einmal denselben Schritt weiter.",
      explain: "Die Senkrechte durch $P$ hat die Steigung $" + F(-n, m).t + "$ und trifft die Gerade in $(" + F0[0] + ", " + F0[1] + ")$. Von $P$ dorthin sind es $" + (F0[0] - P0[0]) + "$ in $x$ und $" + (F0[1] - P0[1]) + "$ in $y$; noch einmal so weit: $(" + Q0[0] + ", " + Q0[1] + ")$." });
  });

  def("apollonius", ["tmua-r-koordinaten"], [4, 5], (G) => {
    const k = G.pick([2, 3, 2]), u = G.int(1, 4), d = (k * k - 1) * u, r = k * u, art = G.pick(["radius", "flaeche", "abstand"]), x0 = G.int(-2, 3), mx = x0 + k * k * u, v = { radius: N(r), flaeche: PI(r * r), abstand: N(mx + r - x0) }[art];
    return zahl(G, { label: "Koordinaten · Ortslinie", right: v, min: 0, nach: () => { const f = (x) => Math.abs(x - x0) - k * Math.abs(x - x0 - d), Z = nullstellen(f, x0 - 0.013, x0 + 70.017, 70013), R = (Z[1] - Z[0]) / 2; return Math.round(({ radius: R, flaeche: Math.PI * R * R, abstand: Z[1] - x0 }[art]) * 1e6) / 1e6; },
      md: "The points $A$ and $B$ have coordinates $(" + x0 + ", 0)$ and $(" + (x0 + d) + ", 0)$. The point $P$ moves so that $PA = " + k + "\\,PB$.\n\n" + { radius: "The path of $P$ is a circle. What is its radius?", flaeche: "What is the area enclosed by the path of $P$?", abstand: "What is the greatest possible distance of $P$ from $A$?" }[art],
      wrong: art === "flaeche" ? [[PI(r), "Der Radius muss quadriert werden."], [PI(2 * r), "Das ist der Umfang."], [PI(d * d), "Der Radius ist nicht der Abstand $AB$."], [PI(u * u * k), "Prüfe den Radius."], [PI(4 * r * r), "Hier wurde der Durchmesser quadriert."], [PI((k * u) ** 2 + u), "Prüfe die quadratische Ergänzung."]] :
        [[art === "radius" ? 2 * r : r, art === "radius" ? "Das ist der Durchmesser." : "Das ist der Radius der Ortslinie."], [F(d * k, k + 1), "Das ist nur der Punkt **zwischen** $A$ und $B$; auf der Geraden gibt es noch einen zweiten hinter $B$."], [r * r, "Das ist das Quadrat des Radius."], [d, "Das ist der Abstand von $A$ und $B$."], [k * k * u, "Das ist der Abstand des Kreismittelpunkts von $A$."], [mx + r, art === "abstand" && x0 === 0 ? null : "Das ist eine $x$-Koordinate, keine Länge."]],
      near: "Setze $PA^2 = " + k * k + "PB^2$ an und ergänze quadratisch.", hint: "Quadriere: $PA^2 = " + k * k + "\\,PB^2$. Oder suche die beiden Punkte auf der Geraden $AB$: Sie sind die Enden eines Durchmessers.",
      explain: "Auf der $x$-Achse erfüllen zwei Punkte die Bedingung: zwischen $A$ und $B$ bei $x = " + (mx - r) + "$ und hinter $B$ bei $x = " + (mx + r) + "$. Sie begrenzen den Durchmesser, also ist der Radius $" + r + "$ und der Mittelpunkt $(" + mx + ", 0)$." + (art === "flaeche" ? " Fläche: $" + v.t + "$." : art === "abstand" ? " Am weitesten von $A$ entfernt ist der hintere Punkt: $" + v.v + "$." : "") });
  });

  def("sehnenlaenge", ["tmua-r-koordinaten"], [3, 4], (G) => {
    const [h, w, r] = G.pick(TRIPEL.slice(0, 6)), [a, b, c] = G.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [4, -3, 5], [3, -4, 5]]), tausch = G.chance(0.5), ab = tausch ? w : h, s = 2 * (tausch ? h : w), mx = G.int(-3, 3), my = G.int(-3, 3), z = a * mx + b * my + c * ab * G.sign();
    return zahl(G, { label: "Koordinaten · Sehne", right: s, min: 1, nach: () => { const A = Math.abs(a * mx + b * my - z) / Math.hypot(a, b); return 2 * Math.sqrt(r * r - A * A); }, md: "The line $" + a + "x " + (b < 0 ? "- " : "+ ") + Math.abs(b) + "y = " + z + "$ meets the circle with centre $(" + mx + ", " + my + ")$ and radius $" + r + "$ at the points $A$ and $B$.\n\nWhat is the length of $AB$?",
      wrong: [[s / 2, "Das ist die halbe Sehne."], [2 * r, "Das ist der Durchmesser; die Gerade geht nicht durch den Mittelpunkt."], [ab, "Das ist der Abstand der Geraden vom Mittelpunkt."], [2 * ab, "Pythagoras: Abstand und **halbe** Sehne sind die Katheten."], [r - ab, "Das ist die Höhe des kleineren Kreisabschnitts."], [W(2, r * r + ab * ab), "Der Radius ist die Hypotenuse."]],
      near: "Bestimme den Abstand des Mittelpunkts von der Geraden und dann die halbe Sehne.", hint: "Fälle das Lot vom Mittelpunkt auf die Gerade: Es halbiert die Sehne.", explain: "Das Lot vom Mittelpunkt hat die Länge $\\frac{|" + a + " \\cdot " + (mx < 0 ? "(" + mx + ")" : mx) + " " + (b < 0 ? "- " : "+ ") + Math.abs(b) + " \\cdot " + (my < 0 ? "(" + my + ")" : my) + " " + sgn(-z) + "|}{" + c + "} = " + ab + "$. Halbe Sehne $\\sqrt{" + r * r + " - " + ab * ab + "} = " + s / 2 + "$, also $AB = " + s + "$. Ohne Abstandsformel: die Senkrechte durch den Mittelpunkt mit der Geraden schneiden." });
  });

  def("zweidreiecke", ["tmua-trapez", "tmua-r-koordinaten"], [3, 4, 5], (G, lv) => {
    const w = G.pick([[30, 1, 2, 3], [45, 2, 2, 2], [60, 3, 2, 1]]), b = 2 * G.int(3, 8), sin2 = w[1] / 4, hq = b * b * (w[0] === 30 ? 0.25 : w[0] === 45 ? 0.5 : 0.75); void sin2;
    const ks = []; for (let a = Math.ceil(Math.sqrt(hq) + 0.01); a < b; a++) ks.push(a);
    if (!ks.length) return NEU.zweidreiecke.make(G, lv);
    const a = G.pick(ks), art = G.pick(lv >= 5 ? ["produkt", "differenz"] : lv === 4 ? ["summe", "produkt"] : ["summe", "anzahl"]), cos = { 30: [1, 3, 2], 45: [1, 2, 2], 60: [1, 1, 2] }[w[0]];
    if (art === "anzahl") { const A = G.chance(0.5) ? a : G.chance(0.5) ? b + G.int(1, 4) : Math.floor(Math.sqrt(hq)) - G.int(0, 1), n = A >= b ? 1 : A * A > hq + 1e-9 ? 2 : Math.abs(A * A - hq) < 1e-9 ? 1 : 0, c0 = b * Math.cos((w[0] * Math.PI) / 180), D = A * A - hq;
      const st = zahl(G, { label: "Trigonometrie · Mehrdeutiger Fall", right: ganz(n === 2 ? F(2, 1) : N(n)), min: 0, nach: () => (D < -1e-9 ? 0 : [c0 + Math.sqrt(Math.max(0, D)), c0 - Math.sqrt(Math.max(0, D))].filter((x, i, l) => x > 1e-9 && (i === 0 || Math.abs(x - l[0]) > 1e-9)).length), md: "In triangle $ABC$, angle $A$ is $" + w[0] + "^\\circ$, $AC = " + b + "$ and $BC = " + A + "$.\n\nHow many different (non-congruent) triangles satisfy these conditions?",
        wrong: [[0, "Vergleiche $BC$ mit dem Abstand des Punkts $C$ von der Geraden $AB$."], [1, "Prüfe, ob der Kreis um $C$ mit dem Radius $BC$ den Strahl zweimal trifft."], [2, "Zwei Dreiecke gibt es nur, wenn $BC$ größer als der Abstand, aber kleiner als $AC$ ist."], [3, "Ein Kreis trifft einen Strahl höchstens zweimal."], [4, "Ein Kreis trifft einen Strahl höchstens zweimal."], [6, "Ein Kreis trifft einen Strahl höchstens zweimal."], [8, "Ein Kreis trifft einen Strahl höchstens zweimal."], [5, "Ein Kreis trifft einen Strahl höchstens zweimal."], [7, "Ein Kreis trifft einen Strahl höchstens zweimal."]],
        near: "Zeichne den Winkel bei $A$ und schlage einen Kreis um $C$.", hint: "Zeichne $A$ mit dem Winkel und den Punkt $C$. Wo kann $B$ liegen?", explain: "Der Abstand von $C$ zur Geraden $AB$ ist $" + b + " \\sin " + w[0] + "^\\circ = " + W(b, w[0] === 30 ? 1 : w[0] === 45 ? 2 : 3, 2).t + "$. " + (n === 0 ? "$BC = " + A + "$ ist kürzer: kein Dreieck." : A >= b ? "$BC = " + A + "$ ist länger als $AC$: Der Kreis um $C$ trifft den Strahl nur einmal." : n === 1 ? "$BC$ ist genau so lang: ein rechtwinkliges Dreieck." : "$BC = " + A + "$ liegt zwischen diesem Abstand und $AC = " + b + "$: Der Kreis trifft den Strahl zweimal.") });
      return st; }
    const D = a * a - Math.round(hq), v = { summe: W(b * 2 * cos[0], cos[1], cos[2]), produkt: N(b * b - a * a), differenz: W(2, D) }[art];
    return zahl(G, { label: "Trigonometrie · Mehrdeutiger Fall", right: v, min: 0, nach: () => { const c0 = b * Math.cos((w[0] * Math.PI) / 180), q = Math.sqrt(a * a - (b * Math.sin((w[0] * Math.PI) / 180)) ** 2), x = c0 + q, y = c0 - q; return { summe: x + y, produkt: x * y, differenz: x - y }[art]; },
      md: "In triangle $ABC$, angle $A$ is $" + w[0] + "^\\circ$, $AC = " + b + "$ and $BC = " + a + "$. There are two possible lengths for the side $AB$.\n\nWhat is the " + { summe: "sum", produkt: "product", differenz: "difference" }[art] + " of these two lengths?",
      wrong: [[art === "summe" ? N(b * b - a * a) : W(b * 2 * cos[0], cos[1], cos[2]), art === "summe" ? "Das ist das Produkt der beiden Längen." : "Das ist die Summe der beiden Längen."], [art === "differenz" ? W(1, D) : W(b * cos[0], cos[1], cos[2]), art === "differenz" ? "Das ist nur die halbe Differenz." : "Das ist die Entfernung von $A$ zum Lotfußpunkt, also die halbe Summe."], [a * a + b * b, "Beim Produkt der Lösungen steht $b^2 - a^2$."], [art === "produkt" ? N(b - a) : N(b * b - a * a), art === "produkt" ? "Es stehen Quadrate in der Gleichung." : "Das ist das Produkt der beiden Längen."], [2 * b, "Der Kosinus fehlt."], [W(2, a * a + Math.round(hq)), "Pythagoras: Das Quadrat des Abstands wird abgezogen."]],
      near: "Der Kosinussatz gibt eine quadratische Gleichung für $AB$.", hint: "Schreibe den Kosinussatz mit $AB = x$ auf. Das ist eine quadratische Gleichung; Summe und Produkt ihrer Lösungen kannst du ablesen.",
      explain: "$" + a * a + " = x^2 + " + b * b + " - 2 \\cdot " + b + " \\cos " + w[0] + "^\\circ \\cdot x$, also $x^2 - " + W(b * 2 * cos[0], cos[1], cos[2]).t + "\\,x + " + (b * b - a * a) + " = 0$. Summe der Lösungen $" + W(b * 2 * cos[0], cos[1], cos[2]).t + "$, Produkt $" + (b * b - a * a) + "$" + (art === "differenz" ? ", Differenz $\\sqrt{\\text{Diskriminante}} = " + v.t + "$" : "") + "." });
  });

  def("kosinussatz", ["tmua-r-koordinaten", "tmua-r-geometrie"], [2, 3], (G) => {
    const [a, b, c, w] = G.pick([[3, 8, 7, 60], [5, 8, 7, 60], [3, 5, 7, 120], [7, 15, 13, 60], [8, 15, 13, 60], [7, 8, 13, 120], [5, 21, 19, 60], [16, 21, 19, 60], [5, 16, 19, 120], [6, 10, 14, 120], [6, 16, 14, 60], [10, 16, 14, 60], [9, 24, 21, 60], [9, 15, 21, 120]]), art = G.pick(["seite", "umfang", "flaeche"]), v = art === "seite" ? N(c) : art === "umfang" ? N(a + b + c) : W(a * b, 3, 4), s = w === 60 ? 1 : -1;
    return zahl(G, { label: "Trigonometrie · Kosinussatz", right: v, min: 1, nach: () => { const t = (w * Math.PI) / 180, C = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(t)); return { seite: C, umfang: a + b + C, flaeche: 0.5 * a * b * Math.sin(t) }[art]; }, md: "In triangle $PQR$, $PQ = " + a + "$ cm, $PR = " + b + "$ cm and angle $QPR = " + w + "^\\circ$.\n\nWhat is the " + { seite: "length of $QR$, in cm?", umfang: "perimeter of the triangle, in cm?", flaeche: "area of the triangle, in cm²?" }[art],
      wrong: art === "flaeche" ? [[F(a * b, 4), "$\\sin " + w + "^\\circ = \\frac{\\sqrt3}{2}$, nicht $\\frac12$."], [F(a * b, 2), "Der Sinus fehlt: Ein rechter Winkel liegt nicht vor."], [W(a * b, 3, 2), "Der Faktor $\\frac12$ fehlt."], [W(a * b, 2, 4), "$\\sin " + w + "^\\circ = \\frac{\\sqrt3}{2}$, nicht $\\frac{\\sqrt2}{2}$."]] :
        [[art === "seite" ? W(1, a * a + b * b) : null, "Pythagoras gilt nur bei einem rechten Winkel."], [art === "seite" ? W(1, a * a + b * b + s * a * b) : a + b, art === "seite" ? "$\\cos " + w + "^\\circ = " + (s > 0 ? "" : "-") + "\\frac12$: Prüfe das Vorzeichen des letzten Glieds." : "Die dritte Seite fehlt."], [art === "seite" ? W(1, Math.abs(a * a + b * b - 2 * a * b)) : c, art === "seite" ? "Der Kosinus fehlt." : "Das ist nur die dritte Seite."], [art === "seite" ? c * c : a + b + c + 2, art === "seite" ? "Die Wurzel fehlt." : "Rechne die dritte Seite noch einmal nach."], [a + b, "Die dritte Seite ist kürzer als die Summe der beiden anderen."]],
      near: "Setze in $QR^2 = " + a + "^2 + " + b + "^2 - 2 \\cdot " + a + " \\cdot " + b + " \\cos " + w + "^\\circ$ ein.", hint: art === "flaeche" ? "Fläche: $\\frac12 \\cdot PQ \\cdot PR \\cdot \\sin P$." : "Zwei Seiten und der eingeschlossene Winkel: Kosinussatz.", explain: art === "flaeche" ? "$\\frac12 \\cdot " + a + " \\cdot " + b + " \\cdot \\frac{\\sqrt3}{2} = " + v.t + "$." : "$QR^2 = " + a * a + " + " + b * b + " " + (s > 0 ? "- " : "+ ") + a * b + " = " + c * c + "$, weil $2\\cos " + w + "^\\circ = " + s + "$ ist. $QR = " + c + "$" + (art === "umfang" ? ", Umfang $" + (a + b + c) + "$" : "") + "." });
  });

  def("sinuspluskosinus", ["tmua-trig", "tmua-r-koordinaten"], [3, 4, 5], (G, lv) => {
    const [p, q] = G.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [4, 3], [5, 4], [6, 5]]), k = F(p, q), m = F(p * p - q * q, 2 * q * q); // sin cos
    const V = G.pick([{ l: [3], t: "\\sin\\theta \\cos\\theta", v: m, w: "$\\frac{k^2 - 1}{2}$", f: (s, c) => s * c }, { l: [3, 4], t: "(\\sin\\theta - \\cos\\theta)^2", v: mi(F(1, 1), ml(F(2, 1), m)), w: "$1 - 2\\sin\\theta\\cos\\theta$", f: (s, c) => (s - c) ** 2 }, { l: [4], t: "\\tan\\theta + \\dfrac{1}{\\tan\\theta}", v: dv(F(1, 1), m), w: "$\\frac{\\sin^2\\theta + \\cos^2\\theta}{\\sin\\theta\\cos\\theta} = \\frac{1}{\\sin\\theta\\cos\\theta}$", f: (s, c) => s / c + c / s }, { l: [4, 5], t: "\\sin^3\\theta + \\cos^3\\theta", v: ml(k, mi(F(1, 1), m)), w: "$(\\sin\\theta + \\cos\\theta)(1 - \\sin\\theta\\cos\\theta)$", f: (s, c) => s ** 3 + c ** 3 }, { l: [5], t: "\\sin^4\\theta + \\cos^4\\theta", v: mi(F(1, 1), ml(F(2, 1), ml(m, m))), w: "$1 - 2(\\sin\\theta\\cos\\theta)^2$", f: (s, c) => s ** 4 + c ** 4 }].filter((x) => x.l.includes(lv)));
    return zahl(G, { label: "Trigonometrie · Identitäten", right: V.v, nach: () => { const t = Math.PI / 4 + Math.acos(k.v / Math.SQRT2); return V.f(Math.sin(t), Math.cos(t)); }, md: "Given that $\\sin\\theta + \\cos\\theta = " + k.t + "$, what is the value of $" + V.t + "$?",
      wrong: [[ml(k, k), "Quadrieren gibt $1 + 2\\sin\\theta\\cos\\theta$; das ist erst der Anfang."], [ml(F(2, 1), m), "Das ist $2\\sin\\theta\\cos\\theta$."], [m, "Das ist $\\sin\\theta\\cos\\theta$."], [ml(k, ml(k, k)), "Beim Potenzieren entstehen gemischte Glieder."], [F(-V.v.p, V.v.q), "Vorzeichen: $k^2 - 1$ ist hier " + (p < q ? "negativ" : "positiv") + "."], [pl(F(1, 1), ml(F(2, 1), m)), "Das ist $(\\sin\\theta + \\cos\\theta)^2$."], [ml(k, pl(F(1, 1), m)), "In $x^3 + y^3 = (x + y)(x^2 - xy + y^2)$ steht ein Minus."], [1, "$\\sin^2\\theta + \\cos^2\\theta = 1$ gilt nur für die Quadrate."]],
      near: "Quadriere die Gleichung und nutze $\\sin^2\\theta + \\cos^2\\theta = 1$.", hint: "Quadriere die gegebene Gleichung. Was liefert $\\sin^2\\theta + \\cos^2\\theta = 1$?", explain: "Quadrieren: $1 + 2\\sin\\theta\\cos\\theta = " + ml(k, k).t + "$, also $\\sin\\theta\\cos\\theta = " + m.t + "$. Gesucht ist " + V.w.replace("k^2", "\\left(" + k.t + "\\right)^2") + " $= " + ganz(V.v).t + "$." });
  });

  def("trigsumme", ["tmua-trig"], [2, 3, 4, 5], (G, lv) => {
    const V = G.pick([
      { l: [2, 3], t: "\\tan^2 x = 3", f: (x) => Math.tan(x) ** 2 - 3, w: "$\\tan x = \\pm\\sqrt3$" }, { l: [2, 3], t: "3\\tan^2 x = 1", f: (x) => 3 * Math.tan(x) ** 2 - 1, w: "$\\tan x = \\pm\\frac{1}{\\sqrt3}$" }, { l: [2, 3], t: "4\\sin^2 x = 1", f: (x) => 4 * Math.sin(x) ** 2 - 1, w: "$\\sin x = \\pm\\frac12$" }, { l: [2, 3], t: "4\\cos^2 x = 3", f: (x) => 4 * Math.cos(x) ** 2 - 3, w: "$\\cos x = \\pm\\frac{\\sqrt3}{2}$" },
      { l: [3, 4], t: "2\\cos^2 x + 3\\sin x = 3", f: (x) => 2 * Math.cos(x) ** 2 + 3 * Math.sin(x) - 3, w: "$(2\\sin x - 1)(\\sin x - 1) = 0$, also $\\sin x = \\frac12$ oder $\\sin x = 1$", b: [90] }, { l: [3, 4], t: "2\\sin^2 x + \\cos x = 1", f: (x) => 2 * Math.sin(x) ** 2 + Math.cos(x) - 1, w: "$(2\\cos x + 1)(\\cos x - 1) = 0$, also $\\cos x = -\\frac12$ oder $\\cos x = 1$", b: [0, 360] }, { l: [3, 4], t: "2\\sin x \\cos x = \\cos x", f: (x) => 2 * Math.sin(x) * Math.cos(x) - Math.cos(x), w: "$\\cos x\\,(2\\sin x - 1) = 0$, also $\\cos x = 0$ oder $\\sin x = \\frac12$" }, { l: [3, 4], t: "\\tan x \\sin x = \\sin x", f: (x) => Math.sin(x) * (Math.sin(x) - Math.cos(x)), w: "$\\sin x\\,(\\tan x - 1) = 0$, also $\\sin x = 0$ oder $\\tan x = 1$" },
      { l: [4, 5], t: "2\\sin x \\tan x = 3", f: (x) => 2 * Math.sin(x) ** 2 - 3 * Math.cos(x), w: "$2\\cos^2 x + 3\\cos x - 2 = 0$, also $\\cos x = \\frac12$ ($\\cos x = -2$ geht nicht)" }, { l: [4, 5], t: "4\\sin^3 x = 3\\sin x", f: (x) => Math.sin(x) * (4 * Math.sin(x) ** 2 - 3), w: "$\\sin x = 0$ oder $\\sin x = \\pm\\frac{\\sqrt3}{2}$" }, { l: [4, 5], t: "2\\cos^4 x + \\cos^2 x = 1", f: (x) => 2 * Math.cos(x) ** 4 + Math.cos(x) ** 2 - 1, w: "$(2\\cos^2 x - 1)(\\cos^2 x + 1) = 0$, also $\\cos x = \\pm\\frac{\\sqrt2}{2}$" }, { l: [5], t: "\\sin^4 x - \\cos^4 x = \\tfrac12", f: (x) => Math.sin(x) ** 2 - Math.cos(x) ** 2 - 0.5, w: "$\\sin^2 x - \\cos^2 x = \\frac12$, denn der zweite Faktor ist $1$; also $\\sin^2 x = \\frac34$" },
    ].filter((x) => x.l.includes(lv))), offen = G.chance(0.5), ende = G.pick(lv >= 3 ? [360, 360, 540] : [360, 180]), L = [];
    for (let g = 0; g <= ende; g++) { if (offen && (g === 0 || g === ende)) continue; const c = Math.cos((g * Math.PI) / 180); if (/tan/.test(V.t) && Math.abs(c) < 1e-9) continue; if (Math.abs(V.f((g * Math.PI) / 180)) < 1e-9) L.push(g); }
    if (!L.length) return NEU.trigsumme.make(G, lv);
    const zahlF = G.chance(0.45), S = L.reduce((x, y) => x + y, 0), r = zahlF ? L.length : S, rel = offen ? "<" : "\\le", in360 = L.filter((g) => g <= 180);
    return zahl(G, { label: "Trigonometrie · Gleichungen", right: r, min: 0, schritt: zahlF ? 1 : 30, nach: () => { const z = []; let y0 = null; const M = 720007, h = (ende + 2) / M; for (let i = 0; i <= M; i++) { const g = -1 + i * h, y = V.f((g * Math.PI) / 180); if (y0 !== null && y0 * y < 0 && !(/tan/.test(V.t) && Math.abs(Math.cos((g * Math.PI) / 180)) < 1e-4)) z.push(g); y0 = y; } for (const b of V.b || []) for (let k = 0; k < 2; k++) if (!z.some((x) => Math.abs(x - b - 360 * k) < 0.01)) z.push(b + 360 * k); const u = [...new Set(z.map((x) => Math.round(x)))].filter((g) => (offen ? g > 0 && g < ende : g >= 0 && g <= ende)); return zahlF ? u.length : u.reduce((a, b) => a + b, 0); },
      md: (zahlF ? "How many solutions does the equation $" + V.t + "$ have" : "What is the sum, in degrees, of all the solutions of $" + V.t + "$") + " in the interval $0^\\circ " + rel + " x " + rel + " " + ende + "^\\circ$?",
      wrong: zahlF ? [[L.length + (offen ? 2 : -2), "Prüfe die Ränder des Intervalls."], [L.length + 1, "Prüfe jede Lösung einzeln am Einheitskreis."], [L.length - 1, "Prüfe jede Lösung einzeln am Einheitskreis."], [in360.length, "Hier fehlen die Lösungen über $180^\\circ$."], [Math.ceil(L.length / 2), "Zu jedem Wert gehören meist zwei Winkel je Umlauf."], [2 * L.length, "Zu viele: Manche Werte gehören zu nur einem Winkel."]] :
        [[in360.reduce((x, y) => x + y, 0), "Hier fehlen die Lösungen über $180^\\circ$."], [S - L[L.length - 1], "Eine Lösung fehlt."], [L[0], "Das ist nur die kleinste Lösung."], [S + ende, offen ? "Der Rand gehört nicht zum Intervall." : "Prüfe die Ränder des Intervalls."], [L.length, "Das ist die Anzahl der Lösungen."], [S + 180, "Eine Lösung zu viel."], [S - 180, "Eine Lösung fehlt."]],
      near: "Liste alle Lösungen am Einheitskreis auf.", hint: "Forme so um, dass nur noch eine Winkelfunktion vorkommt, und faktorisiere. Nie durch $\\sin x$ oder $\\cos x$ teilen.",
      explain: "Umgeformt: " + V.w + ". Lösungen im Intervall: $" + L.map((g) => g + "^\\circ").join(", ") + "$. " + (zahlF ? "Das sind $" + r + "$." : "Summe: $" + r + "^\\circ$.") + (/2\\sin x \\cos x|tan x \\sin x|sin\^3/.test(V.t) ? " **Falle:** durch den gemeinsamen Faktor teilen; dabei gehen Lösungen verloren." : "") });
  });

  def("trigquadratik", ["tmua-trig"], [4, 5], (G) => {
    const p = G.int(1, 6) * G.sign(), c = G.int(-3, 6), max = G.chance(0.5), kos = G.chance(0.5), f = (t) => 1 - t * t + p * t + c; // sin^2 + p cos + c
    const s = p / 2, innen = Math.abs(s) <= 1, hi = innen ? F(p * p + 4 * (1 + c), 4) : N(f(Math.sign(p))), lo = N(Math.min(f(1), f(-1))), v = max ? hi : lo, A = kos ? "\\sin^2 x" : "\\cos^2 x", B = kos ? "\\cos x" : "\\sin x";
    return zahl(G, { label: "Trigonometrie · Größter und kleinster Wert", right: v, nach: () => { let M = -1e9, m = 1e9; for (let i = 0; i <= 72000; i++) { const x = (i * Math.PI) / 36000, y = kos ? Math.sin(x) ** 2 + p * Math.cos(x) + c : Math.cos(x) ** 2 + p * Math.sin(x) + c; M = Math.max(M, y); m = Math.min(m, y); } return Math.round((max ? M : m) * 1e6) / 1e6; },
      md: "What is the " + (max ? "greatest" : "least") + " value of $" + A + (p < 0 ? " - " : " + ") + vf(Math.abs(p)) + B + (c ? " " + sgn(c) : "") + "$ for real $x$?",
      wrong: [[max ? lo : hi, "Das ist der " + (max ? "kleinste" : "größte") + " Wert."], [max && !innen ? F(p * p + 4 * (1 + c), 4) : N(1 + Math.abs(p) + c), max && !innen ? "Der Scheitel liegt bei $" + B + " = " + F(p, 2).t + "$; das kann die Funktion nicht annehmen." : "$" + A + "$ und $" + B + "$ werden nicht an derselben Stelle am größten."], [N(1 + c), "Das ist der Wert bei $" + B + " = 0$."], [N(-Math.abs(p) + c - 1), "$" + A + "$ ist nie negativ."], [c, "Hier wurden beide Funktionen gleich null gesetzt, was nie zugleich geht."], [N(Math.abs(p) + c), "Prüfe auch die Werte dazwischen und den Scheitel."]],
      near: "Setze $t = " + B + "$ und untersuche die Parabel für $-1 \\le t \\le 1$.", hint: "Ersetze $" + A + " = 1 - \\dots$ und setze $t = " + B + "$ mit $-1 \\le t \\le 1$.",
      explain: "Mit $t = " + B + "$: $1 - t^2 " + (p < 0 ? "- " : "+ ") + vf(Math.abs(p)) + "t" + (c ? " " + sgn(c) : "") + "$, eine nach unten geöffnete Parabel mit Scheitel bei $t = " + ganz(F(p, 2)).t + "$, für $-1 \\le t \\le 1$. " + (max ? (innen ? "Der Scheitel liegt im Bereich, der größte Wert ist $" + ganz(v).t + "$." : "Der Scheitel liegt außerhalb, der größte Wert also am Rand $t = " + Math.sign(p) + "$: $" + v.t + "$.") : "Der kleinste Wert liegt an dem Rand, der weiter vom Scheitel weg ist, $t = " + -Math.sign(p) + "$: $" + v.t + "$.") });
  });
  // ================================================================== Statistik und Wahrscheinlichkeit

  def("mengenbild", ["tmua-r-statistik"], [2, 3, 4], (G, lv) => {
    const b = G.int(3, 12), a = G.int(4, 16), c = G.int(4, 16), o = G.int(2, 12), A = a + b, C = c + b, n = a + b + c + o;
    const [f1, f2, w, d1, d2] = G.pick([["French", "German", "students", "Französisch", "Deutsch"], ["tennis", "football", "members", "Tennis", "Fußball"], ["tea", "coffee", "guests", "Tee", "Kaffee"]]), V = w === "students" ? "study" : w === "members" ? "play" : "like";
    const fr = G.pick(lv >= 4 ? ["zwei", "genau", "neg"] : ["bed", "genau", "bed"]);
    const v = { bed: F(b, A), genau: F(a + c, n), neg: F(a, n - C), zwei: F(b * (b - 1), n * (n - 1)) }[fr];
    const Q = { bed: "One of the " + w + " who " + V + " " + f1 + " is chosen at random. What is the probability that this person also " + { study: "studies", play: "plays", like: "likes" }[V] + " " + f2 + "?", genau: "One of the " + w + " is chosen at random. What is the probability that this person " + { study: "studies", play: "plays", like: "likes" }[V] + " **exactly one** of the two?", neg: "One of the " + w + " who do **not** " + V + " " + f2 + " is chosen at random. What is the probability that this person " + { study: "studies", play: "plays", like: "likes" }[V] + " " + f1 + "?", zwei: "Two different " + w + " are chosen at random. What is the probability that **both** of them " + V + " both " + f1 + " and " + f2 + "?" }[fr];
    return zahl(G, { label: "Wahrscheinlichkeit · Zwei Merkmale", right: v, min: 0, max: 1, nach: () => { const L = [].concat(Array(a).fill([1, 0]), Array(b).fill([1, 1]), Array(c).fill([0, 1]), Array(o).fill([0, 0])); if (fr === "zwei") { let k = 0, m = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { m++; if (L[i][0] && L[i][1] && L[j][0] && L[j][1]) k++; } return k / m; } const g = { bed: (x) => x[0], genau: () => true, neg: (x) => !x[1] }[fr], h = { bed: (x) => x[1], genau: (x) => x[0] !== x[1], neg: (x) => x[0] }[fr]; const R = L.filter(g); return R.filter(h).length / R.length; },
      md: "In a group of $" + n + "$ " + w + ", $" + A + "$ " + V + " " + f1 + ", $" + C + "$ " + V + " " + f2 + " and $" + o + "$ " + V + " neither.\n\n" + Q,
      wrong: [[fr === "bed" ? F(b, n) : F(b, n), "Das ist der Anteil derer mit beiden Merkmalen an der ganzen Gruppe."], [fr === "bed" ? F(b, C) : F(A + C, n), fr === "bed" ? "Die Bedingung gibt an, aus welcher Gruppe gewählt wird: aus denen mit " + d1 + "." : "Wer beides macht, ist hier doppelt gezählt."], [fr === "zwei" ? F(b * b, n * n) : fr === "neg" ? F(a, n) : F(a + b + c, n), fr === "zwei" ? "Es wird ohne Zurücklegen gewählt." : fr === "neg" ? "Der Grundraum ist nur die Gruppe ohne " + d2 + "." : "Hier sind auch die mit beiden Merkmalen dabei."], [F(a, A), "Das sind die mit nur einem Merkmal unter denen mit " + d1 + "."], [F(A, n), "Das ist der Anteil mit " + d1 + "."], [F(C, n), "Das ist der Anteil mit " + d2 + "."], [F(a, n), "Das ist der Anteil mit nur " + d1 + "."], [F(o, n), "Das ist der Anteil ohne beide Merkmale."], [F(c, n), "Das ist der Anteil mit nur " + d2 + "."]],
      near: "Trage die vier Anzahlen in ein Mengenbild ein und zähle.", hint: "Wie viele machen beides? $" + A + " + " + C + " + " + o + "$ ist größer als $" + n + "$; der Überschuss ist doppelt gezählt.",
      explain: "Beides: $" + A + " + " + C + " + " + o + " - " + n + " = " + b + "$. Nur " + d1 + ": $" + a + "$, nur " + d2 + ": $" + c + "$. " + { bed: "Von den $" + A + "$ mit " + d1 + " haben $" + b + "$ beides", genau: "Genau eines haben $" + a + " + " + c + " = " + (a + c) + "$ von $" + n + "$", neg: "Ohne " + d2 + " sind $" + (n - C) + "$, davon $" + a + "$ mit " + d1, zwei: "Ohne Zurücklegen: $\\frac{" + b + "}{" + n + "} \\cdot \\frac{" + (b - 1) + "}{" + (n - 1) + "}$" }[fr] + ", also $" + ganz(v).t + "$." });
  });

  def("wuerfelwahl", ["tmua-r-statistik"], [2, 3, 4, 5], (G, lv) => {
    const n = lv >= 4 ? 3 : 2, V = [];
    const alle = (f, g) => { let k = 0, m = 0; const w = []; (function rek() { if (w.length === n) { if (!g || g(w)) { m++; if (f(w)) k++; } return; } for (let i = 1; i <= 6; i++) { w.push(i); rek(); w.pop(); } })(); return [k, m]; };
    const sum = (w) => w.reduce((x, y) => x + y, 0), s = n === 2 ? G.int(5, 10) : G.int(6, 9), M = G.int(3, 5);
    if (n === 2) V.push({ t: "Given that at least one of the scores is a $6$, what is the probability that the total is at least $" + (s + 3 > 11 ? 10 : s + 3) + "$?", f: (w) => sum(w) >= (s + 3 > 11 ? 10 : s + 3), g: (w) => w.includes(6), h: "Zähle nur die $11$ Ergebnisse mit mindestens einer $6$." }, { t: "What is the probability that the product of the two scores is a multiple of $6$?", f: (w) => (w[0] * w[1]) % 6 === 0, h: "Das Produkt ist durch $6$ teilbar, wenn eine $6$ dabei ist oder eine $3$ zusammen mit $2$ oder $4$." }, { t: "What is the probability that one score is at least twice the other?", f: (w) => Math.max(...w) >= 2 * Math.min(...w), h: "Liste zu jedem kleineren Wurf die passenden größeren auf." }, { t: "What is the probability that the difference between the two scores is at most $" + (M - 2) + "$?", f: (w) => Math.abs(w[0] - w[1]) <= M - 2, h: "Zähle die Felder nahe der Diagonale in der Tabelle mit $36$ Feldern." });
    else V.push({ t: "What is the probability that the greatest of the three scores is exactly $" + M + "$?", f: (w) => Math.max(...w) === M, h: "Alle Würfe höchstens $" + M + "$: $" + M + "^3$. Davon gehen die ab, bei denen alle höchstens $" + (M - 1) + "$ sind." }, { t: "What is the probability that the three scores are all different?", f: (w) => new Set(w).size === 3, h: "$6 \\cdot 5 \\cdot 4$ von $216$." }, { t: "What is the probability that exactly two of the three scores are equal?", f: (w) => new Set(w).size === 2, h: "Welcher Wert doppelt, welcher einzeln, und an welcher Stelle steht der einzelne: $6 \\cdot 5 \\cdot 3$." }, { t: "What is the probability that the total of the three scores is $" + s + "$?", f: (w) => sum(w) === s, h: "Zähle geordnete Tripel mit der Summe $" + s + "$." }, { t: "Given that the total is $" + s + "$, what is the probability that all three scores are different?", f: (w) => new Set(w).size === 3, g: (w) => sum(w) === s, h: "Zuerst alle geordneten Tripel mit der Summe $" + s + "$, dann die mit drei verschiedenen Zahlen." }, { t: "Given that the three scores are all different, what is the probability that one of them is a $" + M + "$?", f: (w) => w.includes(M), g: (w) => new Set(w).size === 3, h: "Unter $120$ Ergebnissen mit drei verschiedenen Zahlen kommt jede Zahl gleich oft vor." });
    const v = G.pick(V), [k, m] = alle(v.f, v.g), r = F(k, m), ges = 6 ** n, ung = {}; void ung;
    if (k === 0 || k === m) return NEU.wuerfelwahl.make(G, lv);
    return zahl(G, { label: "Wahrscheinlichkeit · Würfel", right: r, min: 0, max: 1, nach: () => { let a = 0, b = 0; for (let i = 0; i < ges; i++) { const w = [(i % 6) + 1, (Math.floor(i / 6) % 6) + 1].concat(n === 3 ? [Math.floor(i / 36) + 1] : []); if (v.g && !v.g(w)) continue; b++; if (v.f(w)) a++; } return a / b; },
      md: "A fair six-sided die, with faces numbered $1$ to $6$, is rolled " + (n === 2 ? "twice" : "three times") + ".\n\n" + v.t,
      wrong: [[v.g ? F(k, ges) : F(m - k, m), v.g ? "Die Bedingung verkleinert den Grundraum auf $" + m + "$ Ergebnisse." : "Das ist die Wahrscheinlichkeit des Gegenteils."], [F(k + 1, m), "Ein Ergebnis zu viel gezählt."], [F(k - 1, m), "Ein Ergebnis zu wenig gezählt."], [v.g ? F(m - k, m) : F(Math.ceil(k / 2), m), v.g ? "Das ist die Wahrscheinlichkeit des Gegenteils." : "Die Reihenfolge der Würfe zählt: $(a, b)$ und $(b, a)$ sind verschiedene Ergebnisse."], [F(k + n, m), "Zähle die Fälle geordnet durch."], [F(Math.max(1, k - n), m), "Zähle die Fälle geordnet durch."], [F(1, 6), "Das ist die Wahrscheinlichkeit einer einzelnen Augenzahl."], [F(k + 2 * n, m), "Zähle die Fälle geordnet durch."]],
      near: "Zähle die günstigen Ergebnisse geordnet durch.", hint: v.h, explain: v.h + " Günstig sind $" + k + "$ von $" + m + "$ Ergebnissen: $" + r.t + "$." });
  });

  def("umgekehrtbedingt", ["tmua-r-statistik"], [3, 4, 5], (G, lv) => {
    const [r1, b1, r2, b2] = [G.int(1, 6), G.int(1, 6), G.int(1, 6), G.int(1, 6)], [p, q] = G.pick(lv >= 4 ? [[1, 3], [2, 3], [1, 4], [3, 4], [1, 6], [5, 6]] : [[1, 2]]), pa = F(p, q), pb = F(q - p, q), R1 = ml(pa, F(r1, r1 + b1)), R2 = ml(pb, F(r2, r2 + b2)), ges = pl(R1, R2), v = dv(R1, ges);
    if (r1 * (r2 + b2) === r2 * (r1 + b1) || v.q > 80 || (q === 2 && r1 * r2 === b1 * b2)) return NEU.umgekehrtbedingt.make(G, lv);
    return zahl(G, { label: "Wahrscheinlichkeit · Rückschluss", right: v, min: 0, max: 1, nach: () => { const L = q * (r1 + b1) * (r2 + b2), a = (L * p) / q, x = (a * r1) / (r1 + b1), y = ((L - a) * r2) / (r2 + b2); return x / (x + y); },
      md: "Bag $A$ contains $" + r1 + "$ red and $" + b1 + "$ blue ball" + (b1 > 1 ? "s" : "") + ". Bag $B$ contains $" + r2 + "$ red and $" + b2 + "$ blue ball" + (b2 > 1 ? "s" : "") + ". " + (q === 2 ? "One of the two bags is chosen at random" : "Bag $A$ is chosen with probability $" + pa.t + "$ and bag $B$ with probability $" + pb.t + "$") + ", and one ball is taken at random from it. The ball is red.\n\nWhat is the probability that it came from bag $A$?",
      wrong: [[F(r1, r1 + b1), "Das ist die Wahrscheinlichkeit für Rot, wenn der Beutel $A$ schon feststeht. Gefragt ist umgekehrt."], [R1, "Das ist die Wahrscheinlichkeit für »Beutel $A$ und Rot«; geteilt werden muss noch durch die für Rot."], [r1 + r2 > 0 ? F(r1, r1 + r2) : null, "Die Bälle liegen in verschieden vollen Beuteln und sind nicht alle gleich wahrscheinlich."], [pa, "Die Farbe des Balls ändert die Einschätzung."], [ges, "Das ist die Wahrscheinlichkeit für Rot."], [mi(F(1, 1), v), "Das ist die Wahrscheinlichkeit für Beutel $B$."], [dv(F(r1, r1 + b1), pl(F(r1, r1 + b1), F(r2, r2 + b2))), "Die Wahrscheinlichkeiten für die Wahl des Beutels fehlen."]],
      near: "Teile $P(A \\text{ und Rot})$ durch $P(\\text{Rot})$.", hint: "Zeichne einen Baum. Welche Pfade enden bei Rot, und welcher davon geht über $A$?", explain: "Pfad über $A$: $" + pa.t + " \\cdot " + F(r1, r1 + b1).t + " = " + R1.t + "$. Pfad über $B$: $" + pb.t + " \\cdot " + F(r2, r2 + b2).t + " = " + R2.t + "$. Rot insgesamt: $" + ges.t + "$. Anteil von $A$: $" + v.t + "$." });
  });

  def("mittelundmedian", ["tmua-r-statistik"], [3, 4, 5], (G) => {
    const n = G.pick([5, 5, 7]), med = G.int(4, 10), mod = G.int(1, med - 1), m = G.int(med, med + 4), S0 = n * m, h = (n - 1) / 2, art = G.pick(["max", "min"]);
    // kleinste Summe der uebrigen bei eindeutigem Modalwert mod (zweimal genuegt, dann alle anderen verschieden)
    let best = null; const L = [];
    (function rek(a) { if (a.length === n) { const s = a.reduce((x, y) => x + y, 0); if (s !== S0) return; const c = {}; a.forEach((x) => (c[x] = (c[x] || 0) + 1)); const M = Math.max(...Object.values(c)); if (M < 2 || c[mod] !== M || Object.values(c).filter((x) => x === M).length > 1) return; const w = a[n - 1]; if (best === null || (art === "max" ? w > best : w < best)) { best = w; L[0] = a.slice(); } return; }
      const i = a.length, lo = i ? a[i - 1] : 1, s = a.reduce((x, y) => x + y, 0); if (i === h) { if (lo <= med) { a.push(med); rek(a); a.pop(); } return; } const hi = i < h ? med : S0 - s; if (i === n - 1) { const x = S0 - s; if (x >= lo) { a.push(x); rek(a); a.pop(); } return; } for (let x = lo; x <= hi && s + x * (n - i) <= S0 + (i < h ? 999 : 0); x++) { a.push(x); rek(a); a.pop(); } })([]);
    if (best === null || best <= med) return NEU.mittelundmedian.make(G);
    const ohne = S0 - med - (h) * 1 - (h - 1) * med, B = L[0];
    return zahl(G, { label: "Statistik · Kennzahlen", right: best, min: med, nach: () => { const a = B, c = {}; a.forEach((x) => (c[x] = (c[x] || 0) + 1)); return a.reduce((x, y) => x + y, 0) === S0 && a[h] === med && Math.max(...a) === best && c[mod] === Math.max(...Object.values(c)) ? best : NaN; },
      md: "The mean of $" + n + "$ positive integers is $" + m + "$, their median is $" + med + "$ and their only mode is $" + mod + "$.\n\nWhat is the " + (art === "max" ? "greatest" : "least") + " possible value of the largest of the integers?",
      wrong: [[ohne, "Der häufigste Wert $" + mod + "$ muss öfter vorkommen als jeder andere."], [best + 1, "Damit würde die Summe nicht mehr passen."], [best - 1, art === "max" ? "Es geht noch größer." : "Damit ist die Summe $" + S0 + "$ nicht mehr zu erreichen."], [S0 - med - 2 * mod, "Die übrigen Zahlen sind auch noch da."], [2 * m - 1, "Mittelwert und Median allein legen das Maximum nicht fest."], [S0 - med, "Die übrigen Zahlen sind auch noch da."]],
      near: "Schreibe die Zahlen der Größe nach auf und halte alle anderen so " + (art === "max" ? "klein" : "groß") + " wie erlaubt.", hint: "Ordne die Zahlen. Die Summe ist $" + S0 + "$, in der Mitte steht $" + med + "$. Halte die anderen so " + (art === "max" ? "klein" : "groß") + " wie erlaubt, ohne dass ein zweiter häufigster Wert entsteht.",
      explain: "Summe $" + n + " \\cdot " + m + " = " + S0 + "$. Ein Beispiel mit dem gesuchten Wert: $" + B.join(", ") + "$. " + (art === "max" ? "Kleiner lassen sich die übrigen Zahlen nicht wählen" : "Gleichmäßiger lassen sich die großen Zahlen nicht verteilen") + ", ohne Median oder häufigsten Wert zu ändern." });
  });

  def("histogrammhoehe", ["tmua-binom", "tmua-r-statistik"], [2, 3, 4], (G) => {
    const w1 = G.pick([5, 10, 20]), k = G.pick([2, 3, 4, 0.5, 1.5]), w2 = w1 * k, b1 = G.pick([1, 2, 4]), h1 = G.int(3, 12), d = G.pick([1, 2, 3, 4, 5]), f1 = b1 * h1 * d, h2 = G.int(2, 14), b2 = b1 * k, f2 = b2 * h2 * d, x0 = G.pick([0, 10, 20, 40]);
    if (!Number.isInteger(f2) || !Number.isInteger(w2) || h1 === h2 || ![1, 2, 3, 4, 6, 8].includes(b2) || f1 < 6) return NEU.histogrammhoehe.make(G);
    const hoehe = G.chance(0.45), v = hoehe ? h2 : f2, C = (a, b) => "$" + a + " \\le t < " + b + "$";
    return zahl(G, { label: "Statistik · Histogramm", right: v, min: 1, nach: () => { const je = f1 / (b1 * h1), breite = (b1 * w2) / w1; return hoehe ? f2 / je / breite : je * breite * h2; },
      md: "In a histogram, the class " + C(x0, x0 + w1) + " has frequency $" + f1 + "$ and is shown by a bar $" + b1 + "$ cm wide and $" + h1 + "$ cm high. The class " + C(x0 + w1, x0 + w1 + w2) + (hoehe ? " has frequency $" + f2 + "$.\n\nHow high, in cm, is its bar?" : " is shown by a bar $" + h2 + "$ cm high.\n\nWhat is the frequency of this class?"),
      wrong: [[hoehe ? F(f2 * h1, f1) : F(f1 * h2, h1), "Die Klassen sind verschieden breit: Nicht die Höhe, sondern die **Fläche** zeigt die Häufigkeit."], [hoehe ? F(f2 * h1 * w2, f1 * w1) : F(f1 * h2 * w1, h1 * w2), "Das Verhältnis der Breiten ist umgekehrt eingesetzt."], [hoehe ? b2 * h2 : b2 * h2, "Das ist die Fläche des Balkens in cm²; sie muss noch umgerechnet werden."], [hoehe ? F(f2, w2) : h2 * w2, "Hier fehlt der Maßstab der Zeichnung."], [hoehe ? F(f2, b2) : f1 + h2, "Hier fehlt der Maßstab der Zeichnung."], [f1, "Das ist die Häufigkeit der ersten Klasse."]],
      near: "Berechne, für wie viele Werte ein Quadratzentimeter steht.", hint: "Wie viele Werte gehören zu einem Quadratzentimeter? Und wie breit ist der zweite Balken?", explain: "Erster Balken: $" + b1 + " \\cdot " + h1 + " = " + b1 * h1 + "$ cm² für $" + f1 + "$ Werte, also $" + d + "$ je cm². Der zweite Balken ist $" + b2 + "$ cm breit. " + (hoehe ? "Seine Fläche ist $" + f2 + " : " + d + " = " + b2 * h2 + "$ cm², die Höhe $" + h2 + "$ cm." : "Seine Fläche ist $" + b2 + " \\cdot " + h2 + " = " + b2 * h2 + "$ cm², die Häufigkeit $" + f2 + "$.") });
  });

  // ================================================================== Geometrie und Vektoren

  def("volumenaehnlich", ["tmua-r-geometrie"], [2, 3, 4], (G) => {
    const [p, q] = G.pick([[1, 2], [2, 3], [3, 4], [1, 3], [3, 5], [2, 5], [4, 5]]), k = G.int(1, 6), A = [p * p * k * 4, q * q * k * 4], V = [p ** 3 * k, q ** 3 * k], hin = G.chance(0.5), art = G.chance(0.6);
    const g = (X, i) => X[hin ? i : 1 - i], v = art ? g(V, 1) : g(A, 1);
    return zahl(G, { label: "Geometrie · Ähnliche Körper", right: v, min: 1, nach: () => { const s = art ? Math.sqrt(g(A, 1) / g(A, 0)) : Math.cbrt(g(V, 1) / g(V, 0)); return Math.round((art ? g(V, 0) * s ** 3 : g(A, 0) * s ** 2) * 1e6) / 1e6; },
      md: "Two solid metal figures are mathematically similar and are made of the same metal. " + (art ? "Their surface areas are $" + g(A, 0) + "$ cm² and $" + g(A, 1) + "$ cm². The first figure has mass $" + g(V, 0) + "$ g.\n\nWhat is the mass, in g, of the second figure?" : "Their masses are $" + g(V, 0) + "$ g and $" + g(V, 1) + "$ g. The first figure has surface area $" + g(A, 0) + "$ cm².\n\nWhat is the surface area, in cm², of the second figure?"),
      wrong: [[art ? F(g(V, 0) * g(A, 1), g(A, 0)) : F(g(A, 0) * g(V, 1), g(V, 0)), "Oberfläche und Masse wachsen verschieden schnell: mit dem Quadrat und mit der dritten Potenz des Längenverhältnisses."], [F(g(art ? V : A, 0) * (hin ? q : p), hin ? p : q), "Das ist der Faktor für Längen."], [art ? F(g(V, 0) * (hin ? q : p) ** 6, (hin ? p : q) ** 6) : F(g(A, 0) * (hin ? q : p) ** 6, (hin ? p : q) ** 6), "Zuerst die Wurzel ziehen, um das Längenverhältnis zu bekommen."], [g(art ? V : A, 0), "Die Figuren sind verschieden groß."], [g(art ? V : A, 0) + Math.abs(A[1] - A[0]), "Verhältnisse, keine Differenzen."]],
      near: "Bestimme zuerst das Längenverhältnis.", hint: "Längen im Verhältnis $k$: Flächen $k^2$, Volumen und Masse $k^3$.", explain: art ? "Flächenverhältnis $" + F(g(A, 1), g(A, 0)).t + "$, also Längenverhältnis $" + F(hin ? q : p, hin ? p : q).t + "$ und Massenverhältnis $" + F((hin ? q : p) ** 3, (hin ? p : q) ** 3).t + "$. $" + g(V, 0) + " \\cdot " + F((hin ? q : p) ** 3, (hin ? p : q) ** 3).t + " = " + v + "$." : "Massenverhältnis $" + F(g(V, 1), g(V, 0)).t + "$, also Längenverhältnis $" + F(hin ? q : p, hin ? p : q).t + "$ und Flächenverhältnis $" + F((hin ? q : p) ** 2, (hin ? p : q) ** 2).t + "$. $" + g(A, 0) + " \\cdot " + F((hin ? q : p) ** 2, (hin ? p : q) ** 2).t + " = " + v + "$." });
  });

  def("umgegossen", ["tmua-r-geometrie"], [2, 3, 4], (G) => {
    const r = G.pick([2, 3, 4, 6]), R = r * G.pick([1, 2, 3]), art = G.pick(["kegel", "zylinder", "stueck"]);
    const v = art === "kegel" ? F(4 * R ** 3, r * r) : art === "zylinder" ? F(4 * R ** 3, 3 * r * r) : N((R / r) ** 3 * G.pick([1]));
    if (art === "stueck" && R === r) return NEU.umgegossen.make(G);
    const ku = "A solid metal sphere of radius $" + R + "$ cm is melted down";
    return zahl(G, { label: "Geometrie · Umgießen", right: v, min: 0, nach: () => { const V = (4 / 3) * Math.PI * R ** 3; return art === "kegel" ? V / ((Math.PI * r * r) / 3) : art === "zylinder" ? V / (Math.PI * r * r) : V / ((4 / 3) * Math.PI * r ** 3); },
      md: art === "stueck" ? ku + " and made into solid spheres of radius $" + r + "$ cm, with no metal left over.\n\nHow many small spheres are made?" : ku + " and made into a single solid " + (art === "kegel" ? "cone" : "cylinder") + " with base radius $" + r + "$ cm, with no metal left over.\n\nWhat is the height of the " + (art === "kegel" ? "cone" : "cylinder") + ", in cm?\n\n[The volume of a sphere of radius $r$ is $\\frac43 \\pi r^3$" + (art === "kegel" ? "; the volume of a cone is $\\frac13 \\pi r^2 h$" : "") + ".]",
      wrong: art === "stueck" ? [[R / r, "Das ist das Verhältnis der Radien; Volumen wachsen mit der dritten Potenz."], [(R / r) ** 2, "Das ist das Verhältnis der Oberflächen."], [3 * (R / r), "Volumenverhältnis ist die dritte Potenz, nicht das Dreifache."], [(R / r) ** 4, "Eine Potenz zu viel."], [2 * (R / r) ** 3, "Teile Volumen durch Volumen."]] :
        [[art === "kegel" ? F(4 * R ** 3, 3 * r * r) : F(4 * R ** 3, r * r), art === "kegel" ? "Der Faktor $\\frac13$ beim Kegel fehlt." : "Der Faktor $\\frac13$ gehört zum Kegel, nicht zum Zylinder."], [F(4 * R * R, r), "Prüfe die Potenzen der Radien."], [F(4 * R, 3), "Das gilt nur, wenn beide Radien gleich sind."], [F(2 * R ** 3, 3 * r * r), "Prüfe die Formel für das Kugelvolumen."], [2 * R, "Der Durchmesser der Kugel ist nicht die Höhe."], [R, "Die Höhe folgt aus dem Volumen, nicht aus dem Radius der Kugel."]],
      near: "Setze die beiden Volumen gleich.", hint: "Das Volumen bleibt gleich.", explain: art === "stueck" ? "$\\left(\\frac{" + R + "}{" + r + "}\\right)^3 = " + v.v + "$: Alle übrigen Faktoren kürzen sich." : "$\\frac43 \\pi \\cdot " + R ** 3 + " = " + (art === "kegel" ? "\\frac13 " : "") + "\\pi \\cdot " + r * r + " \\cdot h$, also $h = " + ganz(v).t + "$." });
  });

  def("quaderdiagonale", ["tmua-r-geometrie"], [3, 4, 5], (G, lv) => {
    const [a, b, c] = [G.int(1, 7), G.int(2, 8), G.int(2, 9)], d2 = a * a + b * b + c * c, O = 2 * (a * b + b * c + a * c), K0 = 4 * (a + b + c);
    if (a === b && b === c) return NEU.quaderdiagonale.make(G, lv);
    if (lv >= 4) { const art = G.pick(["diag", "volumen"]);
      if (art === "diag") return zahl(G, { label: "Geometrie · Quader", right: W(1, d2), min: 0, nach: () => Math.sqrt((K0 / 4) ** 2 - O), md: "The total length of the twelve edges of a cuboid is $" + K0 + "$ cm, and its total surface area is $" + O + "$ cm².\n\nWhat is the length, in cm, of the diagonal joining two opposite corners of the cuboid?",
        wrong: [[N(a + b + c), "Das ist die Summe der drei Kantenlängen; ihr Quadrat enthält noch die Oberfläche."], [W(1, (a + b + c) ** 2 + O), "Die Oberfläche wird abgezogen: $(a + b + c)^2 = a^2 + b^2 + c^2 + 2(ab + bc + ca)$."], [W(1, (a + b + c) ** 2 - O / 2), "Die gemischten Glieder stehen doppelt da, das ist genau die ganze Oberfläche."], [N(d2), "Das ist das Quadrat der Diagonale."], [W(1, O), "Die Wurzel aus der Oberfläche ist keine Länge der Figur."], [W(1, d2 + 2), "Rechne $(a + b + c)^2$ noch einmal."], [W(1, d2 - 1), "Rechne $(a + b + c)^2$ noch einmal."], [W(1, d2 + 5), "Rechne $(a + b + c)^2$ noch einmal."], [W(1, d2 - 3), "Rechne $(a + b + c)^2$ noch einmal."]],
        near: "Berechne $(a + b + c)^2$ und ziehe die Oberfläche ab.", hint: "Quadriere $a + b + c$. Welche Ausdrücke entdeckst du darin?", explain: "$a + b + c = " + K0 / 4 + "$. $(a + b + c)^2 = (a^2 + b^2 + c^2) + 2(ab + bc + ca)$, also $a^2 + b^2 + c^2 = " + (K0 / 4) ** 2 + " - " + O + " = " + d2 + "$. Die Diagonale ist $" + W(1, d2).t + "$; die einzelnen Kanten braucht man nicht." });
      return zahl(G, { label: "Geometrie · Quader", right: a * b * c, min: 1, nach: () => Math.sqrt(a * b * (b * c) * (a * c)), md: "Three faces of a cuboid that meet at one corner have areas $" + a * b + "$ cm², $" + b * c + "$ cm² and $" + a * c + "$ cm².\n\nWhat is the volume of the cuboid, in cm³?",
        wrong: [[a * b * b * c * a * c, "Das Produkt der drei Flächen ist das **Quadrat** des Volumens."], [a * b + b * c + a * c, "Das ist die Summe der drei Flächen."], [O, "Das ist die Oberfläche."], [a * b * c * 2, "Prüfe die Wurzel."], [a + b + c, "Das ist die Summe der Kanten."], [F(a * b * c, 2), "Prüfe die Wurzel."]], near: "Multipliziere die drei Flächen und ziehe die Wurzel.", hint: "Multipliziere die drei Flächen: Welche Kante kommt wie oft vor?", explain: "$(ab)(bc)(ca) = (abc)^2 = " + (a * b * c) ** 2 + "$, also $abc = " + a * b * c + "$." }); }
    const [A, B, C] = G.pick([[2, 3, 6], [1, 2, 2], [2, 4, 4], [1, 4, 8], [4, 4, 7], [2, 6, 9], [3, 4, 12], [6, 6, 7], [2, 5, 14]]), D = Math.sqrt(A * A + B * B + C * C);
    return zahl(G, { label: "Geometrie · Raumdiagonale", right: C, min: 1, nach: () => Math.sqrt(D * D - A * A - B * B), md: "A straight rod of length $" + D + "$ m just fits along the diagonal of a room in the shape of a cuboid, from one corner of the floor to the opposite corner of the ceiling. The floor measures $" + A + "$ m by $" + B + "$ m.\n\nHow high is the room, in m?",
      wrong: [[W(1, D * D - A * A), "Beide Seiten des Bodens müssen abgezogen werden."], [W(1, D * D - B * B), "Beide Seiten des Bodens müssen abgezogen werden."], [D - A > 0 ? D - A : null, "Längen lassen sich hier nicht einfach abziehen, nur ihre Quadrate."], [C * C, "Die Wurzel fehlt."], [W(1, A * A + B * B), "Das ist die Diagonale des Bodens."], [W(1, D * D + A * A + B * B), "Die Stange ist die längste Strecke, also die Hypotenuse."], [D - 1 === C ? D + 1 : D - 1, "Rechne mit den Quadraten."]], near: "$h^2 = " + D * D + " - " + A * A + " - " + B * B + "$.", hint: "Zweimal Pythagoras: erst die Diagonale des Bodens, dann das aufrechte Dreieck.", explain: "$" + D * D + " = " + A * A + " + " + B * B + " + h^2$, also $h^2 = " + C * C + "$ und $h = " + C + "$." });
  });

  def("peilung", ["tmua-r-geometrie"], [2, 3, 4], (G, lv) => {
    const th = G.pick([20, 35, 40, 50, 65, 110, 125, 140]), art = lv >= 4 ? G.pick(["60", "120"]) : "90", [a, b, c] = art === "90" ? G.pick(TRIPEL.slice(0, 6)) : art === "60" ? G.pick([[3, 8, 7], [5, 8, 7], [7, 15, 13], [8, 15, 13]]) : G.pick([[3, 5, 7], [7, 8, 13], [6, 10, 14], [9, 15, 21]]);
    const dreh = 180 - +art, th2 = (th + dreh) % 360, z = (x) => String(x).padStart(3, "0"), ruck = G.chance(0.35) && art === "90";
    if (ruck) { const v = (th + 180) % 360; return zahl(G, { label: "Geometrie · Peilung", right: v, min: 0, max: 360, schritt: 10, nach: () => { const x = Math.sin((th * Math.PI) / 180), y = Math.cos((th * Math.PI) / 180); return Math.round(((Math.atan2(-x, -y) * 180) / Math.PI + 360) % 360); }, md: "The bearing of a lighthouse $L$ from a ship $S$ is $" + z(th) + "^\\circ$.\n\nWhat is the bearing, in degrees, of $S$ from $L$?", wrong: [[180 - th > 0 ? 180 - th : null, "Peilungen werden von Norden im Uhrzeigersinn gemessen; die Gegenrichtung liegt $180^\\circ$ weiter."], [360 - th, "Das ist die an der Nordrichtung gespiegelte Richtung."], [th, "Das ist die Richtung von $S$ nach $L$."], [90 + th, "Die Gegenrichtung liegt $180^\\circ$ weiter, nicht $90^\\circ$."], [270 - th > 0 ? 270 - th : null, "Zeichne an beiden Orten die Nordrichtung ein."], [(th + 90 + 180) % 360, "Die Gegenrichtung liegt $180^\\circ$ weiter."]], near: "Zeichne an beiden Orten die Nordrichtung ein.", hint: "Die Nordrichtungen in $S$ und $L$ sind parallel.", explain: "Die Gegenrichtung weicht um $180^\\circ$ ab: $" + th + " + 180 = " + v + "$." }); }
    return zahl(G, { label: "Geometrie · Peilung", right: c, min: 1, nach: () => { const t1 = (th * Math.PI) / 180, t2 = (th2 * Math.PI) / 180; return Math.round(Math.hypot(a * Math.sin(t1) + b * Math.sin(t2), a * Math.cos(t1) + b * Math.cos(t2)) * 1e6) / 1e6; }, md: "A ship sails $" + a + "$ km from $P$ to $Q$ on a bearing of $" + z(th) + "^\\circ$, and then $" + b + "$ km from $Q$ to $R$ on a bearing of $" + z(th2) + "^\\circ$.\n\nWhat is the distance $PR$, in km?",
      wrong: [[a + b, "Das ist die gefahrene Strecke, nicht der direkte Abstand."], [art === "90" ? b - a || null : W(1, a * a + b * b), art === "90" ? "Der Winkel bei $Q$ ist ein rechter." : "Der Winkel bei $Q$ ist $" + art + "^\\circ$, kein rechter."], [art === "90" ? W(1, Math.abs(b * b - a * a)) : W(1, a * a + b * b + (art === "60" ? 1 : -1) * a * b), art === "90" ? "$PR$ ist die Hypotenuse." : "Der Winkel **im Dreieck** bei $Q$ ist $180^\\circ - " + dreh + "^\\circ$."], [c * c, "Die Wurzel fehlt."], [F(a + b, 2), "Zeichne das Dreieck $PQR$."]], near: "Bestimme zuerst den Winkel bei $Q$.", hint: "Zeichne in $Q$ die Nordrichtung ein. Um wie viel Grad dreht das Schiff, und wie groß ist der Winkel im Dreieck?", explain: "Das Schiff dreht um $" + dreh + "^\\circ$, also ist der Winkel bei $Q$ im Dreieck $" + art + "^\\circ$. " + (art === "90" ? "$PR = \\sqrt{" + a * a + " + " + b * b + "} = " + c + "$." : "Kosinussatz: $PR^2 = " + a * a + " + " + b * b + " " + (art === "60" ? "- " : "+ ") + a * b + " = " + c * c + "$, $PR = " + c + "$.") });
  });

  def("inkreis", ["tmua-r-geometrie", "tmua-kreis"], [3, 4, 5], (G, lv) => {
    const [a, b, c] = G.pick(TRIPEL), r = (a + b - c) / 2, art = G.pick(lv >= 4 ? ["radius", "rest", "umkreis"] : ["radius", "umkreis"]);
    if (art === "rest") return text(G, { label: "Geometrie · Inkreis", nach: (o) => o === "$" + (a * b) / 2 + " - " + PI(r * r).t + "$", md: "A right-angled triangle has sides of length $" + a + "$, $" + b + "$ and $" + c + "$. A circle is drawn inside the triangle so that it touches all three sides.\n\nWhat is the area of the part of the triangle that lies **outside** the circle?", right: "$" + (a * b) / 2 + " - " + PI(r * r).t + "$",
      wrong: [["$" + a * b + " - " + PI(r * r).t + "$", "Die Fläche des Dreiecks ist die Hälfte des Produkts der Katheten."], ["$" + (a * b) / 2 + " - " + PI(2 * r).t + "$", "Hier steht der Umfang des Kreises statt seiner Fläche."], ["$" + (a * b) / 2 + " - " + PI(4 * r * r).t + "$", "Hier wurde der Durchmesser quadriert."], ["$" + (a * b) / 2 + " - " + PI(c * c, 4).t + "$", "Das ist der Kreis durch die Ecken, nicht der Kreis im Inneren."], ["$" + (a * b) / 2 + " - " + PI((r + 1) ** 2).t + "$", "Der Radius ist um eins zu groß."], ["$" + (a * c) / 2 + " - " + PI(r * r).t + "$", "Die Hypotenuse ist keine Kathete."], ["$" + (a + b + c) + " - " + PI(r * r).t + "$", "Hier steht der Umfang des Dreiecks statt seiner Fläche."], ["$" + (a * b) / 2 + " - " + PI(a * a, 4).t + "$", "Die kürzere Kathete ist nicht der Durchmesser."], ["$" + (a * b) / 2 + " - " + PI((r + 2) ** 2).t + "$", "Der Radius ist zu groß."], ["$" + PI(r * r).t + " - " + (a * b) / 2 + "$", "Die Reihenfolge ist vertauscht: Das Dreieck ist größer."], ["$" + (a * b) / 2 + " - " + PI(r * r, 2).t + "$", "Der Kreis liegt ganz im Dreieck, nicht nur zur Hälfte."]],
      hint: "Verbinde den Mittelpunkt mit den Ecken: Drei Dreiecke mit derselben Höhe $r$.", explain: "Fläche des Dreiecks: $" + (a * b) / 2 + "$. Zerlegt in drei Dreiecke der Höhe $r$: $\\frac r2(" + a + " + " + b + " + " + c + ") = " + (a * b) / 2 + "$, also $r = " + r + "$. Rest: $" + (a * b) / 2 + " - " + PI(r * r).t + "$." });
    const v = art === "radius" ? N(r) : F(c, 2);
    return zahl(G, { label: "Geometrie · Kreis am Dreieck", right: v, min: 0, nach: () => (art === "radius" ? (a * b) / (a + b + c) : (a * b * c) / (2 * a * b)), md: "A right-angled triangle has sides of length $" + a + "$, $" + b + "$ and $" + c + "$.\n\nWhat is the radius of the circle that " + (art === "radius" ? "touches all three sides of the triangle" : "passes through all three vertices of the triangle") + "?",
      wrong: [[art === "radius" ? F(c, 2) : r, art === "radius" ? "Das ist der Radius des Kreises durch die drei Ecken." : "Das ist der Radius des Kreises, der die drei Seiten berührt."], [art === "radius" ? 2 * r : c, "Das ist der Durchmesser."], [F(a, 2), "Die Kathete ist kein Durchmesser."], [F(a * b, c), "Das ist die Höhe auf der Hypotenuse."], [F(b, 2), "Die Kathete ist kein Durchmesser."], [F(a + b + c, 2), "Das ist der halbe Umfang des Dreiecks."], [F(a + b - c, 4), "Halbiere nur einmal."]],
      near: art === "radius" ? "Fläche gleich halber Umfang mal Radius." : "Im rechtwinkligen Dreieck ist die Hypotenuse ein Durchmesser.", hint: art === "radius" ? "Verbinde den Mittelpunkt mit den Ecken: Drei Dreiecke mit derselben Höhe $r$." : "Satz des Thales, rückwärts gelesen.", explain: art === "radius" ? "$\\frac{r}{2}(" + a + " + " + b + " + " + c + ") = \\frac{" + a + " \\cdot " + b + "}{2}$ gibt $r = \\frac{" + a * b + "}{" + (a + b + c) + "} = " + r + "$. Kürzer: $r = \\frac{" + a + " + " + b + " - " + c + "}{2}$." : "Der Winkel im Halbkreis ist ein rechter, umgekehrt ist die Hypotenuse der Durchmesser: $r = \\frac{" + c + "}{2} = " + ganz(v).t + "$." });
  });

  def("kollinear", ["tmua-r-geometrie"], [3, 4, 5], (G) => {
    const [p, q, u, v] = [G.int(-3, 4), G.int(-3, 4), G.int(-3, 4), G.int(-3, 4)], dx = u - p, dy = v - q, l = G.pick([F(2, 1), F(3, 1), F(-1, 1), F(1, 2), F(3, 2), F(-2, 1), F(4, 1)]);
    if (!dx || !dy || !(p || q) || !(u || v)) return NEU.kollinear.make(G);
    const w = pl(F(p, 1), ml(l, F(dx, 1))), k = pl(F(q, 1), ml(l, F(dy, 1))), vec = (x, y) => { const s = [[x, "\\mathbf{a}"], [y, "\\mathbf{b}"]].filter((t) => t[0]); return s.map(([z, n], i) => (i ? (z < 0 ? " - " : " + ") + vf(Math.abs(z)) : vf(z)) + n).join(""); };
    if (w.q !== 1 || k.q > 2) return NEU.kollinear.make(G);
    return zahl(G, { label: "Vektoren · Drei Punkte auf einer Geraden", right: k, nach: () => q + ((w.v - p) * dy) / dx, md: "Relative to an origin $O$, the points $P$, $Q$ and $R$ have position vectors\n\n$$\\overrightarrow{OP} = " + vec(p, q) + ", \\quad \\overrightarrow{OQ} = " + vec(u, v) + ", \\quad \\overrightarrow{OR} = " + (w.p ? vf(w.p) + "\\mathbf{a} + " : "") + "k\\mathbf{b},$$\n\nwhere $\\mathbf{a}$ and $\\mathbf{b}$ are not parallel. The points $P$, $Q$ and $R$ lie on a straight line.\n\nWhat is the value of $k$?",
      wrong: [[w.p && p ? F(q * w.p, p) : null, "$\\overrightarrow{OR}$ muss nicht parallel zu $\\overrightarrow{OP}$ sein; parallel sind die Vektoren **zwischen** den Punkten."], [ml(l, F(dy, 1)), "Das ist der $\\mathbf{b}$-Anteil von $\\overrightarrow{PR}$; der von $\\overrightarrow{OP}$ kommt noch dazu."], [mi(F(q, 1), ml(l, F(dy, 1))), "Das Vorzeichen des Faktors ist vertauscht."], [w.p && u ? F(v * w.p, u) : null, "$\\overrightarrow{OR}$ muss nicht parallel zu $\\overrightarrow{OQ}$ sein."], [F(-k.p, k.q), "Vorzeichen prüfen."], [pl(F(v, 1), ml(l, F(dy, 1))), "Der Faktor gehört zu dem Vektor ab $P$, nicht ab $Q$."]],
      near: "Vergleiche $\\overrightarrow{PQ}$ und $\\overrightarrow{PR}$.", hint: "Bilde $\\overrightarrow{PQ}$ und $\\overrightarrow{PR}$. Der eine ist ein Vielfaches des anderen.", explain: "$\\overrightarrow{PQ} = " + vec(dx, dy) + "$ und $\\overrightarrow{PR} = " + vf(w.p - p) + "\\mathbf{a} + " + (q ? "(k " + sgn(-q) + ")" : "k") + "\\mathbf{b}$. Aus dem $\\mathbf{a}$-Anteil: Faktor $" + ganz(l).t + "$. Also $k " + (q ? sgn(-q) : "") + " = " + ganz(ml(l, F(dy, 1))).t + "$ und $k = " + ganz(k).t + "$." });
  });

  def("vieleckpaar", ["tmua-r-geometrie"], [2, 3, 4], (G) => {
    const [n, m] = G.pickN([3, 4, 5, 6, 8, 9, 10, 12], 2), i = (k) => 180 - 360 / k, v = 360 - i(n) - i(m), NAME = { 3: "equilateral triangle", 4: "square", 5: "regular pentagon", 6: "regular hexagon", 8: "regular octagon", 9: "regular nonagon", 10: "regular decagon", 12: "regular $12$-gon" }, ar = (k) => (/^[eio]/.test(NAME[k]) ? "An " : "A "), halb = G.chance(0.4), r = halb ? (180 - v) / 2 : v;
    if (v <= 0 || v >= 180 || !Number.isInteger(r)) return NEU.vieleckpaar.make(G);
    return zahl(G, { label: "Geometrie · Regelmäßige Vielecke", right: r, min: 1, max: 359, schritt: 6, nach: () => { const w = 360 / n + 360 / m; return halb ? 90 - w / 2 : w; }, md: ar(n) + NAME[n] + " and " + ar(m).toLowerCase() + NAME[m] + " share a side $XY$ and lie on opposite sides of it. $W$ is the vertex of the first next to $X$, and $Z$ is the vertex of the second next to $X$ (neither of them is $Y$).\n\nWhat is the size, in degrees, of angle " + (halb ? "$XWZ$?" : "$WXZ$, measured outside both polygons?"),
      wrong: [[halb ? v : 180 - v > 0 ? 180 - v : null, halb ? "Das ist der Winkel bei $X$. Das Dreieck $WXZ$ ist gleichschenklig." : "Rund um $X$ sind es $360^\\circ$, nicht $180^\\circ$."], [i(n), "Das ist der Innenwinkel des ersten Vielecks."], [i(m), "Das ist der Innenwinkel des zweiten Vielecks."], [halb ? 180 - v : i(n) + i(m) < 360 ? i(n) + i(m) : null, halb ? "Das sind beide Basiswinkel zusammen." : "Das ist die Summe der beiden Innenwinkel."], [360 / n, "Das ist nur ein Außenwinkel."], [360 / m, "Das ist nur ein Außenwinkel."]],
      near: "Zieh beide Innenwinkel von $360^\\circ$ ab.", hint: "Innenwinkel eines regelmäßigen $n$-Ecks: $180^\\circ - \\frac{360^\\circ}{n}$. Rund um $X$ sind es $360^\\circ$." + (halb ? " Und $XW = XY = XZ$." : ""), explain: "Innenwinkel $" + i(n) + "^\\circ$ und $" + i(m) + "^\\circ$. Bei $X$ bleiben $360^\\circ - " + i(n) + "^\\circ - " + i(m) + "^\\circ = " + v + "^\\circ$." + (halb ? " Alle Seiten sind gleich lang ($XW = XY = XZ$), also ist Dreieck $WXZ$ gleichschenklig: $\\frac{180^\\circ - " + v + "^\\circ}{2} = " + r + "^\\circ$." : "") });
  });

  def("tangentenwinkel", ["tmua-kreis"], [3, 4, 5], (G, lv) => {
    const p = 2 * G.int(10, 60), klein = G.chance(0.4), art = lv >= 4 ? G.pick(["umfang", "sehne", "viereck"]) : G.pick(["umfang", "sehne"]);
    if (art === "viereck") { const x = G.int(20, 65), y = G.int(15, 80 - Math.min(x, 60)); // AB Durchmesser, C D auf derselben Seite: Winkel BAC = x, CAD = y ; ADC = 90 + x ; ACD = 180-(90+x)-y
      const v = 90 - x - y; if (v < 5) return NEU.tangentenwinkel.make(G, lv);
      return zahl(G, { label: "Kreissätze · Sehnenviereck", right: v, min: 1, max: 179, nach: () => { const P = (g) => [Math.cos((g * Math.PI) / 180), Math.sin((g * Math.PI) / 180)], A = P(180), B = P(0), C = P(2 * x), D = P(2 * x + 2 * y), w = (U, V1, W1) => { const a = [U[0] - V1[0], U[1] - V1[1]], b = [W1[0] - V1[0], W1[1] - V1[1]]; return (Math.acos((a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)) * 180) / Math.PI; }; void B; return Math.round(w(A, C, D) * 1e6) / 1e6; }, md: "$A$, $B$, $C$ and $D$ are points on a circle, in this order, and $AB$ is a diameter. Angle $BAC = " + x + "^\\circ$ and angle $CAD = " + y + "^\\circ$.\n\nWhat is the size, in degrees, of angle $ACD$?",
        wrong: [[90 - x, "Das ist der Winkel $ABC$."], [180 - 90 - x === v ? null : 90 + x, "Das ist der Winkel $ADC$; gesucht ist $ACD$."], [90 - y, "Prüfe, welche Winkel sich im Sehnenviereck zu $180^\\circ$ ergänzen."], [x + y, "Das ist der Winkel $BAD$."], [x, "Der Winkel $BAC$ steht über dem Bogen $BC$, nicht über $AD$."], [y, "Der Winkel $CAD$ steht über dem Bogen $CD$, nicht über $AD$."]], near: "Winkelsumme im Dreieck $ACD$.", hint: "Winkel im Halbkreis bei $C$, dann gegenüberliegende Winkel im Sehnenviereck.", explain: "Im Halbkreis ist $\\angle ACB = 90^\\circ$, also $\\angle ABC = " + (90 - x) + "^\\circ$. Im Sehnenviereck ist $\\angle ADC = 180^\\circ - " + (90 - x) + "^\\circ = " + (90 + x) + "^\\circ$. Im Dreieck $ACD$ bleiben $180^\\circ - " + (90 + x) + "^\\circ - " + y + "^\\circ = " + v + "^\\circ$." }); }
    const gross = 90 - p / 2, v = art === "sehne" ? 90 - p / 2 : klein ? 90 + p / 2 : gross;
    return zahl(G, { label: "Kreissätze · Tangenten und Winkel", right: v, min: 1, max: 179, nach: () => { const z = 180 - p; return art === "sehne" ? z / 2 : klein ? (360 - z) / 2 : z / 2; }, md: "The tangents to a circle at the points $A$ and $B$ meet at $T$, and angle $ATB = " + p + "^\\circ$. " + (art === "sehne" ? "\n\nWhat is the size, in degrees, of angle $TAB$?" : "The point $C$ lies on the **" + (klein ? "minor" : "major") + "** arc $AB$.\n\nWhat is the size, in degrees, of angle $ACB$?"),
      wrong: [[180 - p, "Das ist der Mittelpunktswinkel über $AB$; der Umfangswinkel ist halb so groß."], [art === "sehne" ? p / 2 : klein ? gross : 90 + p / 2, art === "sehne" ? "Das ist der halbe Winkel bei $T$." : "Das ist der Winkel für einen Punkt auf dem anderen Bogen."], [p, "Der Winkel bei $T$ liegt außerhalb des Kreises, für ihn gilt kein Umfangswinkelsatz."], [p / 2, "Der halbe Winkel bei $T$ gehört zum Dreieck $ATM$, nicht zu $ACB$."], [90, "Ein rechter Winkel entsteht nur über einem Durchmesser."], [180 - p / 2, "Prüfe den Mittelpunktswinkel."]],
      near: "Radien stehen senkrecht auf den Tangenten: Bestimme zuerst den Mittelpunktswinkel.", hint: "Verbinde $A$ und $B$ mit dem Mittelpunkt $O$. Welche Winkel hat das Viereck $OATB$?", explain: "Im Viereck $OATB$ sind bei $A$ und $B$ rechte Winkel, also $\\angle AOB = 180^\\circ - " + p + "^\\circ = " + (180 - p) + "^\\circ$. " + (art === "sehne" ? "$TA = TB$, also sind die Basiswinkel $\\frac{180^\\circ - " + p + "^\\circ}{2} = " + v + "^\\circ$ (oder Sehnentangentenwinkel: halber Mittelpunktswinkel)." : "Umfangswinkel auf dem großen Bogen: $" + gross + "^\\circ$" + (klein ? "; auf dem kleinen Bogen ergänzt er sich zu $180^\\circ$: $" + v + "^\\circ$." : ".")) });
  });
  // ================================================================== Abzählen

  def("reihenfolgen", ["tmua-abzaehlen", "tmua-r-statistik"], [2, 3, 4, 5], (G, lv) => {
    const n = G.int(5, lv >= 4 ? 7 : 6), fk = (x) => { let f = 1; for (let i = 2; i <= x; i++) f *= i; return f; }, N1 = "ABCDEFG".slice(0, n).split("");
    const V = G.pick([
      { l: [2, 3], t: "$A$ and $B$ must stand next to each other", v: 2 * fk(n - 1), f: (p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === 1, e: "Fasse $A$ und $B$ zu einem Block zusammen: $" + (n - 1) + "!$ Anordnungen, im Block $2$ Reihenfolgen.", w: [[fk(n - 1), "Im Block gibt es noch zwei Reihenfolgen."]] },
      { l: [2, 3, 4], t: "$A$ and $B$ must **not** stand next to each other", v: fk(n) - 2 * fk(n - 1), f: (p) => Math.abs(p.indexOf(0) - p.indexOf(1)) !== 1, e: "Über das Gegenteil: $" + n + "! - 2 \\cdot " + (n - 1) + "!$.", w: [[2 * fk(n - 1), "So viele Anordnungen gibt es, in denen sie nebeneinander stehen."], [fk(n) - fk(n - 1), "Im Block $AB$ gibt es zwei Reihenfolgen."]] },
      { l: [2, 3], t: "neither $A$ nor $B$ may stand at an end of the row", v: (n - 2) * (n - 3) * fk(n - 2), f: (p) => [0, 1].every((x) => p.indexOf(x) > 0 && p.indexOf(x) < n - 1), e: "$A$ hat $" + (n - 2) + "$ Plätze, $B$ dann $" + (n - 3) + "$, die übrigen $" + (n - 2) + "!$ Reihenfolgen.", w: [[(n - 2) * (n - 2) * fk(n - 2), "$A$ und $B$ können nicht auf demselben Platz stehen."]] },
      { l: [3, 4], t: "$A$ must stand somewhere to the left of $B$, and $B$ somewhere to the left of $C$", v: fk(n) / 6, f: (p) => p.indexOf(0) < p.indexOf(1) && p.indexOf(1) < p.indexOf(2), e: "Unter den $3! = 6$ Reihenfolgen von $A, B, C$ passt genau eine, und alle sind gleich häufig: $\\frac{" + n + "!}{6}$.", w: [[fk(n) / 2, "Zwei Bedingungen: Unter den sechs Reihenfolgen von $A, B, C$ passt nur eine."], [fk(n - 2), "Die drei müssen nicht direkt hintereinander stehen."]] },
      { l: [4, 5], t: "exactly one person must stand between $A$ and $B$", v: 2 * (n - 2) * fk(n - 2), f: (p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === 2, e: "$" + (n - 2) + "$ Platzpaare im Abstand $2$, zwei Reihenfolgen, die übrigen $" + (n - 2) + "!$-mal.", w: [[(n - 2) * fk(n - 2), "$A$ und $B$ können die Plätze tauschen."], [2 * fk(n - 2), "Das Paar kann an mehreren Stellen stehen."]] },
      { l: [4, 5], t: "no two of $A$, $B$ and $C$ may stand next to each other", v: fk(n - 3) * (n - 2) * (n - 3) * (n - 4), f: (p) => { const s = [0, 1, 2].map((x) => p.indexOf(x)).sort((a, b) => a - b); return s[1] - s[0] > 1 && s[2] - s[1] > 1; }, e: "Zuerst die $" + (n - 3) + "$ anderen: $" + (n - 3) + "!$. In ihre $" + (n - 2) + "$ Lücken (auch außen) kommen $A, B, C$: $" + (n - 2) + " \\cdot " + (n - 3) + " \\cdot " + (n - 4) + "$.", w: [[fk(n) - 6 * fk(n - 2), "Auch zwei von ihnen dürfen nicht nebeneinander stehen, nicht nur alle drei."], [fk(n - 3) * nCr(n - 2, 3), "$A$, $B$ und $C$ sind unterscheidbar: Ihre Reihenfolge zählt."]] },
      { l: [5], t: "$A$ must not stand at the left end and $B$ must not stand at the right end", v: fk(n) - 2 * fk(n - 1) + fk(n - 2), f: (p) => p[0] !== 0 && p[n - 1] !== 1, e: "Einschluss und Ausschluss: $" + n + "! - 2 \\cdot " + (n - 1) + "! + " + (n - 2) + "!$.", w: [[fk(n) - 2 * fk(n - 1), "Anordnungen, die beide Bedingungen verletzen, sind zweimal abgezogen."], [(n - 1) * (n - 1) * fk(n - 2), "Steht $A$ ganz rechts, dann hat $B$ einen Platz mehr zur Wahl."]] },
    ].filter((x) => x.l.includes(lv) && x.v > 0));
    return zahl(G, { label: "Abzählen · Reihenfolgen", right: V.v, min: 1, schritt: V.v > 200 ? 24 : 6, nach: () => { let k = 0; const p = [], u = Array(n).fill(false); (function rek() { if (p.length === n) { if (V.f(p)) k++; return; } for (let i = 0; i < n; i++) if (!u[i]) { u[i] = true; p.push(i); rek(); p.pop(); u[i] = false; } })(); return k; },
      md: "The $" + n + "$ people $" + N1.join(", ") + "$ stand in a row. In how many different ways can they do this if " + V.t + "?",
      wrong: V.w.concat([[fk(n), "Das ist die Anzahl ohne jede Bedingung."], [fk(n) - V.v, "Das ist die Anzahl der Anordnungen, die die Bedingung verletzen."], [V.v / 2, "Prüfe, ob eine Vertauschung vergessen wurde."], [V.v * 2, "Hier ist eine Vertauschung doppelt gezählt."], [fk(n - 1), "Prüfe die Zahl der freien Plätze."], [fk(n - 2), "Prüfe die Zahl der freien Plätze."]]),
      near: "Zähle in Schritten: erst die eingeschränkten Personen, dann die übrigen.", hint: "Stelle zuerst die Personen mit der Bedingung auf (oder zähle über das Gegenteil).", explain: V.e + " Das sind $" + V.v + "$." });
  });

  def("gitterwege", ["tmua-abzaehlen"], [3, 4, 5], (G, lv) => {
    const a = G.int(3, 5), b = G.int(3, 5), p = G.int(1, a - 1), q = G.int(1, b - 1), meiden = lv >= 4 && G.chance(0.6), durch = nCr(p + q, p) * nCr(a - p + b - q, a - p), alle = nCr(a + b, a), v = meiden ? alle - durch : durch;
    return zahl(G, { label: "Abzählen · Wege im Gitter", right: v, min: 1, nach: () => { const w = (x0, y0, x1, y1, x2) => { const T = {}; for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) T[i + "," + j] = x2 && i === p && j === q ? 0 : i === x0 && j === y0 ? 1 : (T[i - 1 + "," + j] || 0) + (T[i + "," + (j - 1)] || 0); return T[x1 + "," + y1]; }; return meiden ? w(0, 0, a, b, true) : w(0, 0, p, q) * w(p, q, a, b); },
      md: "On a square grid, a counter moves from $(0, 0)$ to $(" + a + ", " + b + ")$. In each move it goes one unit to the right or one unit up.\n\nHow many different routes " + (meiden ? "do **not** pass through the point" : "pass through the point") + " $(" + p + ", " + q + ")$?",
      wrong: [[alle, "Das sind alle Wege."], [meiden ? durch : alle - durch, meiden ? "Das sind die Wege, die durch den Punkt gehen." : "Das sind die Wege, die den Punkt meiden."], [nCr(p + q, p) + nCr(a - p + b - q, a - p), "Die beiden Teilwege lassen sich beliebig kombinieren: multiplizieren, nicht addieren."], [nCr(p + q, p), "Das ist nur der erste Teil des Weges."], [nCr(a - p + b - q, a - p), "Das ist nur der zweite Teil des Weges."], [2 ** (a + b) > 999 ? null : 2 ** (a + b), "Nicht jede Folge von Schritten endet im Ziel."], [a * b, "Die Zahl der Felder ist nicht die Zahl der Wege."]],
      near: "Schreibe an jeden Gitterpunkt die Zahl der Wege dorthin.", hint: "Ein Weg ist eine Folge aus $" + a + "$ Schritten nach rechts und $" + b + "$ nach oben.", explain: "Alle Wege: $\\binom{" + (a + b) + "}{" + a + "} = " + alle + "$. Durch $(" + p + ", " + q + ")$: $\\binom{" + (p + q) + "}{" + p + "} \\cdot \\binom{" + (a - p + b - q) + "}{" + (a - p) + "} = " + nCr(p + q, p) + " \\cdot " + nCr(a - p + b - q, a - p) + " = " + durch + "$." + (meiden ? " Bleiben $" + alle + " - " + durch + " = " + v + "$." : "") });
  });

  def("ausschuss", ["tmua-abzaehlen", "tmua-r-statistik"], [2, 3, 4], (G, lv) => {
    const m = G.int(3, 6), w = G.int(3, 6), k = lv >= 4 ? 4 : 3, art = G.pick(["genau", "mind", "gemischt"]), g = G.int(1, k - 1), f = { genau: (x) => x === g, mind: (x) => x >= g, gemischt: (x) => x > 0 && x < k }[art];
    let v = 0; for (let x = 0; x <= k; x++) if (f(x)) v += nCr(w, x) * nCr(m, k - x);
    const alle = nCr(m + w, k), T = { genau: "contain exactly $" + g + "$ teacher" + (g > 1 ? "s" : ""), mind: "contain at least $" + g + "$ teacher" + (g > 1 ? "s" : ""), gemischt: "contain at least one teacher and at least one student" }[art];
    return zahl(G, { label: "Abzählen · Auswahl", right: v, min: 1, nach: () => { let c = 0; const n = m + w; for (let s = 0; s < 1 << n; s++) { let t = 0, u = 0; for (let i = 0; i < n; i++) if (s & (1 << i)) { t++; if (i < w) u++; } if (t === k && f(u)) c++; } return c; },
      md: "A committee of $" + k + "$ people is to be chosen from $" + w + "$ teachers and $" + m + "$ students.\n\nHow many different committees " + T + "?",
      wrong: [[alle, "Das sind alle Ausschüsse ohne Bedingung."], [alle - v, "Das sind die Ausschüsse, die die Bedingung verletzen."], [art === "genau" ? nCr(w, g) + nCr(m, k - g) : nCr(w, g) * nCr(m + w - g, k - g), art === "genau" ? "Beide Auswahlen werden kombiniert: multiplizieren, nicht addieren." : "So wird mancher Ausschuss mehrfach gezählt: Die zuerst gewählten Personen sind nicht ausgezeichnet."], [art === "genau" ? null : nCr(w, g) * nCr(m, k - g), "Das ist nur der Fall mit genau $" + g + "$."], [nCr(w, g), "Die übrigen Mitglieder fehlen."], [v * 2, "Die Reihenfolge spielt keine Rolle."], [nCr(m, k), "Das sind die Ausschüsse ganz ohne Lehrkräfte."]],
      near: "Zähle nach der Zahl der Lehrkräfte getrennt.", hint: art === "genau" ? "Wähle Lehrkräfte und Schüler getrennt aus." : "Zerlege nach der Zahl der Lehrkräfte oder zähle über das Gegenteil.", explain: (art === "genau" ? "$\\binom{" + w + "}{" + g + "} \\cdot \\binom{" + m + "}{" + (k - g) + "} = " + nCr(w, g) + " \\cdot " + nCr(m, k - g) : art === "gemischt" ? "$\\binom{" + (m + w) + "}{" + k + "} - \\binom{" + w + "}{" + k + "} - \\binom{" + m + "}{" + k + "} = " + alle + " - " + nCr(w, k) + " - " + nCr(m, k) : "$" + Array.from({ length: k - g + 1 }, (_, i) => "\\binom{" + w + "}{" + (g + i) + "}\\binom{" + m + "}{" + (k - g - i) + "}").join(" + ")) + " = " + v + "$." });
  });

  // ================================================================== Folgen und Reihen

  def("summenformel", ["tmua-reihen"], [2, 3, 4], (G, lv) => {
    const a = G.int(1, 4), b = G.int(-5, 6), k = G.int(5, 12), S = (n) => a * n * n + b * n, m = k + G.int(4, 9), art = lv >= 4 ? "teil" : G.pick(["glied", "teil"]), v = art === "glied" ? S(k) - S(k - 1) : S(m) - S(k - 1);
    if (a + b <= 0 && G.chance(0.7)) return NEU.summenformel.make(G, lv);
    return zahl(G, { label: "Reihen · Summenformel", right: v, nach: () => { let s = 0; const u = (n) => a + b + (n - 1) * 2 * a; if (art === "glied") return u(k); for (let i = k; i <= m; i++) s += u(i); return s; }, md: "The sum of the first $n$ terms of a sequence is $S_n = " + poly([a, b, 0], "n") + "$ for every positive integer $n$.\n\n" + (art === "glied" ? "What is the $" + k + "$th term of the sequence?" : "What is the sum of the terms from the $" + k + "$th to the $" + m + "$th, inclusive?"),
      wrong: art === "glied" ? [[S(k), "Das ist die Summe der ersten $" + k + "$ Glieder."], [S(k + 1) - S(k), "Das ist das $" + (k + 1) + "$. Glied."], [2 * a * k + b, "Ableiten liefert nicht das Glied: Folgen haben Schritte der Länge $1$."], [S(k - 1), "Das ist die Summe der ersten $" + (k - 1) + "$ Glieder."], [a + b, "Das ist das erste Glied."], [S(k) - S(1), "Abgezogen wird $S_{" + (k - 1) + "}$."]] :
        [[S(m) - S(k), "Das $" + k + "$. Glied gehört noch dazu: Zieh $S_{" + (k - 1) + "}$ ab."], [S(m), "Die ersten Glieder müssen abgezogen werden."], [S(m - k + 1), "Die Folge beginnt nicht erst beim $" + k + "$. Glied."], [S(m - k), "Zieh Summen ab, keine Nummern."], [S(m) - S(k - 2), "Ein Glied zu viel."], [S(m) + S(k - 1), "Abziehen, nicht addieren."]],
      near: "Das $n$-te Glied ist $S_n - S_{n-1}$.", hint: art === "glied" ? "Wie unterscheiden sich $S_{" + k + "}$ und $S_{" + (k - 1) + "}$?" : "Welche Summe ist zu viel in $S_{" + m + "}$?", explain: art === "glied" ? "$S_{" + k + "} - S_{" + (k - 1) + "} = " + S(k) + " - " + (S(k - 1) < 0 ? "(" + S(k - 1) + ")" : S(k - 1)) + " = " + v + "$." : "$S_{" + m + "} - S_{" + (k - 1) + "} = " + S(m) + " - " + (S(k - 1) < 0 ? "(" + S(k - 1) + ")" : S(k - 1)) + " = " + v + "$. **Falle:** $S_{" + k + "}$ abziehen; dann fehlt das $" + k + "$. Glied." });
  });

  def("arithmetischgeometrisch", ["tmua-reihen"], [3, 4, 5], (G) => {
    const [i, j] = G.pick([[1, 3], [1, 4], [2, 5], [2, 6], [1, 5], [3, 7], [2, 8], [3, 9], [1, 6], [4, 10], [2, 5]]), r = F(j - i, i), a = F(i * i, j - 2 * i), art = G.pick(["r", "a"]);
    if (j === 2 * i) return NEU.arithmetischgeometrisch.make(G);
    const d = G.int(1, 4) * (a.q === 1 ? 1 : a.q), A = ganz(ml(a, F(d, 1))), v = art === "r" ? r : A, o = (n) => (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
    return zahl(G, { label: "Reihen · Arithmetisch und geometrisch", right: v, nach: () => { const x = A.v; return Math.abs((x + i * d) ** 2 - x * (x + j * d)) < 1e-9 ? (art === "r" ? (x + i * d) / x : x) : NaN; }, md: "An arithmetic progression has common difference $" + (art === "r" ? "d \\ne 0" : d) + "$. Its $1$st, $" + (i + 1) + "$" + o(i + 1) + " and $" + (j + 1) + "$" + o(j + 1) + " terms are, in this order, the first three terms of a geometric progression.\n\nWhat is the " + (art === "r" ? "common ratio of the geometric progression" : "first term of the arithmetic progression") + "?",
      wrong: art === "r" ? [[F(i, j - i), "Das ist der Kehrwert."], [F(j, i), "Verglichen werden die Glieder, nicht ihre Nummern."], [F(j + 1, i + 1), "Verglichen werden die Glieder, nicht ihre Nummern."], [1, "Quotient $1$ hieße $d = 0$."], [F(j - i, j), "Prüfe: Quotient ist zweites durch erstes Glied."], [a, "Das ist das Verhältnis $\\frac ad$, nicht der Quotient."]] :
        [[F(-A.v * (A.q || 1), A.q || 1), "Vorzeichen: Aus $(a + " + i + "d)^2 = a(a + " + j + "d)$ folgt $" + i * i + "d = " + (j - 2 * i) + "a$."], [i * i * d, "Durch $" + (j - 2 * i) + "$ muss noch geteilt werden."], [F(i * d, Math.abs(j - 2 * i)), "Beim Ausmultiplizieren entsteht $" + i * i + "d^2$, nicht $" + i + "d^2$."], [d, "Das ist die Differenz."], [r, "Das ist der Quotient der geometrischen Folge."], [F(j * d, i), "Quotienten benachbarter Glieder gleichsetzen."]],
      near: "Setze $(a + " + i + "d)^2 = a(a + " + j + "d)$.", hint: "Drei Glieder $x, y, z$ sind geometrisch, wenn $y^2 = xz$ gilt.", explain: "$(a + " + (i === 1 ? "" : i) + "d)^2 = a(a + " + j + "d)$ gibt $" + (2 * i) + "ad + " + (i === 1 ? "" : i * i) + "d^2 = " + j + "ad$, also (mit $d \\ne 0$) $" + (i === 1 ? "" : i * i) + "d = " + vf(j - 2 * i) + "a$. " + (art === "r" ? "Der Quotient ist $\\frac{a + " + (i === 1 ? "" : i) + "d}{a} = 1 + " + i + " \\cdot \\frac{d}{a} = 1 " + (j - 2 * i < 0 ? "- " : "+ ") + F(Math.abs(j - 2 * i), i).t + " = " + ganz(r).t + "$." : "Mit $d = " + d + "$: $a = " + A.t + "$.") });
  });

  def("geometrischesumme", ["tmua-reihen"], [3, 4, 5], (G, lv) => {
    const [p, q] = G.pick([[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [3, 5]]), a = q * q * G.int(1, 4), S = F(a * q, q - p), art = lv >= 4 ? G.pick(["zwei", "quadrat", "gerade"]) : G.pick(["rest", "gerade"]);
    if (art === "zwei") { const T = F(a * (p + q), q), g = F(2 * a * q, q - p); // erste zwei Glieder T, S unendlich: 1-r^2 = T/S, r = ±p/q, a = S(1∓r)
      return zahl(G, { label: "Reihen · Geometrische Reihe", right: g, nach: () => { const r2 = 1 - T.v / S.v, r = Math.sqrt(r2); return S.v * (1 - r) + S.v * (1 + r); }, md: "The sum of the first two terms of a geometric progression is $" + ganz(T).t + "$, and its sum to infinity is $" + ganz(S).t + "$.\n\nWhat is the sum of the two possible values of the first term?",
        wrong: [[S, "Die beiden möglichen ersten Glieder sind $S(1 - r)$ und $S(1 + r)$; ihre Summe ist $2S$."], [a, "Das ist nur einer der beiden Werte. Auch ein negativer Quotient ist möglich."], [mi(g, F(a, 1)), "Das ist nur einer der beiden Werte."], [T, "Das ist die Summe der ersten beiden Glieder."], [ml(F(2, 1), T), "Prüfe: $a(1 + r) = " + ganz(T).t + "$ und $\\frac{a}{1 - r} = " + ganz(S).t + "$."], [0, "Entgegengesetzt sind die Quotienten, nicht die ersten Glieder."]],
        near: "Teile die beiden Gleichungen: $1 - r^2$ ist bekannt.", hint: "$a(1 + r) = " + ganz(T).t + "$ und $a = " + ganz(S).t + "(1 - r)$. Setze ein.", explain: "$" + ganz(S).t + "(1 - r)(1 + r) = " + ganz(T).t + "$ gibt $r^2 = 1 - " + dv(T, S).t + " = " + F(p * p, q * q).t + "$, also $r = \\pm" + F(p, q).t + "$. Beide sind erlaubt. Erstes Glied $a = " + ganz(S).t + "(1 - r)$: $" + a + "$ oder $" + ganz(mi(g, F(a, 1))).t + "$, zusammen $" + ganz(g).t + "$." }); }
    if (art === "quadrat") { const Q = F(a * a * q * q, q * q - p * p);
      return zahl(G, { label: "Reihen · Geometrische Reihe", right: Q, min: 0, nach: () => { let s = 0; for (let n = 0, x = a; n < 400; n++, x *= p / q) s += x * x; return s; }, md: "A geometric progression has first term $" + a + "$ and sum to infinity $" + ganz(S).t + "$.\n\nWhat is the sum to infinity of the **squares** of its terms?",
        wrong: [[ml(S, S), "Das Quadrat einer Summe ist nicht die Summe der Quadrate."], [F(a * a * q, q - p), "Auch der Quotient wird quadriert."], [F(a * q * q, q * q - p * p), "Auch das erste Glied wird quadriert."], [S, "Das ist die Summe der Glieder selbst."], [ml(F(2, 1), S), "Quadrieren ist nicht Verdoppeln."], [F(a * a * q, q + p), "Prüfe $1 - r^2$."]],
        near: "Die Quadrate bilden wieder eine geometrische Folge.", hint: "Die Quadrate bilden eine geometrische Folge. Mit welchem ersten Glied und welchem Quotienten?", explain: "$\\frac{" + a + "}{1 - r} = " + ganz(S).t + "$ gibt $r = " + F(p, q).t + "$. Die Quadrate haben erstes Glied $" + a * a + "$ und Quotient $" + F(p * p, q * q).t + "$: $\\frac{" + a * a + "}{1 - " + F(p * p, q * q).t + "} = " + ganz(Q).t + "$." }); }
    if (art === "gerade") { const g = F(a * p * q, q * q - p * p);
      return zahl(G, { label: "Reihen · Geometrische Reihe", right: g, min: 0, nach: () => { let s = 0; for (let n = 0, x = a; n < 600; n++, x *= p / q) if (n % 2) s += x; return s; }, md: "A geometric progression has first term $" + a + "$ and common ratio $" + F(p, q).t + "$.\n\nWhat is the sum of its **even-numbered** terms (the $2$nd, $4$th, $6$th, $\\dots$), continued to infinity?",
        wrong: [[F(a * q * q, q * q - p * p), "Das ist die Summe der Glieder mit ungerader Nummer."], [ml(S, F(1, 2)), "Die beiden Hälften sind nicht gleich groß."], [S, "Das ist die Summe aller Glieder."], [F(a * p, q - p), "Der Quotient dieser Teilfolge ist $r^2$, nicht $r$."], [F(a * p, q), "Das ist nur das zweite Glied."], [F(a * p * p, q * q - p * p), "Das erste Glied der Teilfolge ist $ar$, nicht $ar^2$."]],
        near: "Erstes Glied $ar$, Quotient $r^2$.", hint: "Auch diese Glieder bilden eine geometrische Folge.", explain: "Erstes Glied $" + a + " \\cdot " + F(p, q).t + " = " + ganz(F(a * p, q)).t + "$, Quotient $" + F(p * p, q * q).t + "$. Summe $\\frac{" + ganz(F(a * p, q)).t + "}{1 - " + F(p * p, q * q).t + "} = " + ganz(g).t + "$." }); }
    const h = G.pick([10, 20, 50, 100]), ok = (n) => (p / q) ** n < 1 / h, n0 = (() => { let n = 1; while (!ok(n)) n++; return n; })();
    return zahl(G, { label: "Reihen · Annäherung an den Grenzwert", right: n0, min: 1, nach: () => { let s = 0, x = 1, n = 0; const L = 1 / (1 - p / q); while (L - s >= L / h - 1e-12) { s += x; x *= p / q; n++; } return n; }, md: "The sum of the first $n$ terms of the geometric series\n\n$$1 + " + F(p, q).t + " + \\left(" + F(p, q).t + "\\right)^2 + \\dots$$\n\ndiffers from its sum to infinity by less than $\\frac{1}{" + h + "}$ of the sum to infinity.\n\nWhat is the least possible value of $n$?",
      wrong: [[n0 - 1, "Knapp zu früh: $\\left(" + F(p, q).t + "\\right)^{" + (n0 - 1) + "}$ ist noch nicht klein genug."], [n0 + 1, "Es geht schon ein Glied früher."], [h, "Die Abweichung schrumpft geometrisch, nicht gleichmäßig."], [Math.ceil(h / q), "Die Abweichung schrumpft geometrisch, nicht gleichmäßig."], [n0 + 2, "Es geht schon früher."], [n0 * 2, "Es geht schon viel früher."]],
      near: "Der relative Rest nach $n$ Gliedern ist $r^n$.", hint: "Welcher Bruchteil der Gesamtsumme fehlt nach $n$ Gliedern noch?", explain: "$S_\\infty - S_n = \\frac{r^n}{1 - r}$, das ist der Bruchteil $r^n$ von $S_\\infty$. Gesucht ist das kleinste $n$ mit $\\left(" + F(p, q).t + "\\right)^n < \\frac{1}{" + h + "}$, also $" + (p === 1 ? q + "^n > " + h : "\\left(" + F(q, p).t + "\\right)^n > " + h) + "$: $n = " + n0 + "$." });
  });

  def("rekursionsgrenzwert", ["tmua-folgen"], [2, 3, 4, 5], (G, lv) => {
    const p = G.pick([F(1, 2), F(1, 3), F(2, 3), F(-1, 2), F(1, 4), F(3, 4), F(-1, 3)]), L = G.int(-4, 12), e = p.q * p.q * G.int(1, 4) * G.sign(), u1 = L + e, u2 = pl(F(L, 1), ml(p, F(e, 1))).p, u3 = pl(F(L, 1), ml(ml(p, p), F(e, 1))).p, q = ml(F(L, 1), mi(F(1, 1), p));
    if (L === 0 || !q.p) return NEU.rekursionsgrenzwert.make(G, lv);
    const kennt = lv <= 2;
    return zahl(G, { label: "Folgen · Grenzwert einer Rekursion", right: L, nach: () => { let x = u1; const P0 = (u3 - u2) / (u2 - u1), Q0 = u2 - P0 * u1; for (let i = 0; i < 400; i++) x = P0 * x + Q0; return x; }, md: kennt ? "A sequence is defined by $u_1 = " + u1 + "$ and $u_{n+1} = " + p.t + "u_n " + (q.p < 0 ? "- " + ganz(F(-q.p, q.q)).t : "+ " + ganz(q).t) + "$. The sequence converges to a limit.\n\nWhat is the limit?" : "A sequence satisfies $u_{n+1} = pu_n + q$, where $p$ and $q$ are constants. The first three terms are\n\n$$u_1 = " + u1 + ", \\quad u_2 = " + u2 + ", \\quad u_3 = " + u3 + ".$$\n\nWhat is the limit of $u_n$ as $n$ tends to infinity?",
      wrong: [[q, "Das ist die Konstante $q$, nicht der Grenzwert."], [u3, "Die Folge bewegt sich nach dem dritten Glied noch weiter."], [dv(q, pl(F(1, 1), p)), "Aus $L = pL + q$ folgt $L(1 - p) = q$, nicht $L(1 + p) = q$."], [0, "Null wäre der Grenzwert nur für $q = 0$."], [ml(q, mi(F(1, 1), p)), "Geteilt wird durch $1 - p$, nicht multipliziert."], [u1 + (u2 - u1) * 2, "Die Schritte werden kleiner, sie bleiben nicht gleich."], [-L, "Vorzeichen prüfen."]],
      near: "Im Grenzwert gilt $L = pL + q$.", hint: "Im Grenzfall ändert sich nichts mehr: $L = pL + q$." + (kennt ? "" : " Die Konstanten $p$ und $q$ folgen aus den drei Gliedern."), explain: (kennt ? "" : "Aus $u_3 - u_2 = p(u_2 - u_1)$: $" + (u3 - u2) + " = " + (u2 - u1) + "p$, also $p = " + p.t + "$; dann $q = " + u2 + " - p \\cdot " + (u1 < 0 ? "(" + u1 + ")" : u1) + " = " + ganz(q).t + "$. ") + "$L = \\frac{q}{1 - p} = \\frac{" + ganz(q).t + "}{" + ganz(mi(F(1, 1), p)).t + "} = " + L + "$. Weil $|p| < 1$ ist, nähert sich die Folge diesem Wert." });
  });

  def("quadratfolge", ["tmua-folgen"], [2, 3, 4], (G, lv) => {
    const a = G.pick([1, 2, 3, F(1, 2)]), A = typeof a === "number" ? F(a, 1) : a, b = A.q === 2 ? F(G.pick([1, 3, 5, -1, -3]), 2) : F(G.int(-4, 5), 1), c = G.int(-5, 8), u = (n) => pl(pl(ml(A, F(n * n, 1)), ml(b, F(n, 1))), F(c, 1)), T = [1, 2, 3, 4, 5].map((n) => u(n).p), n = lv >= 4 ? G.int(20, 40) : G.int(9, 15), v = u(n), dd = ml(A, F(2, 1)).p;
    if ([1, 2, 3, 4, 5].some((k) => u(k).q !== 1) || v.q !== 1) return NEU.quadratfolge.make(G, lv);
    return zahl(G, { label: "Folgen · Quadratische Folge", right: v.p, nach: () => { let x = T[0], d = T[1] - T[0]; for (let i = 1; i < n; i++) { x += d; d += dd; } return x; }, md: "The $n$th term of a sequence is a quadratic expression in $n$. The first five terms are\n\n$$" + T.join(", \\ ") + ".$$\n\nWhat is the $" + n + "$th term?",
      wrong: [[T[4] + (n - 5) * (T[4] - T[3]), "So wächst die Folge nur linear weiter; hier wachsen auch die Differenzen."], [u(n + 1).p, "Das ist das $" + (n + 1) + "$. Glied."], [u(n - 1).p, "Das ist das $" + (n - 1) + "$. Glied."], [v.p - c, "Die Konstante fehlt."], [pl(v, ml(A, F(n * n, 1))), "Der Koeffizient von $n^2$ ist die **halbe** zweite Differenz."], [ml(A, F(n * n, 1)), "Das ist nur der Teil mit $n^2$."], [T[0] + (n - 1) * (T[1] - T[0]), "Die Differenzen sind nicht konstant."]],
      near: "Der Koeffizient von $n^2$ ist die halbe zweite Differenz.", hint: "Bilde die Differenzen und die Differenzen der Differenzen.", explain: "Erste Differenzen $" + [1, 2, 3, 4].map((i) => T[i] - T[i - 1]).join(", ") + "$, zweite Differenz $" + dd + "$, also beginnt der Term mit $" + (A.t === "1" ? "" : A.t) + "n^2$. Der Rest ist linear: $u_n = " + (A.t === "1" ? "" : A.t) + "n^2" + (b.p ? (b.p < 0 ? " - " : " + ") + (Math.abs(b.v) === 1 ? "" : F(Math.abs(b.p), b.q).t) + "n" : "") + (c ? " " + sgn(c) : "") + "$. $u_{" + n + "} = " + v.p + "$." });
  });

  // ================================================================== Binomialentwicklung

  def("binomprodukt", ["tmua-binom", "tmua-r-algebra"], [3, 4, 5], (G, lv) => {
    const a = G.int(1, 3), b = G.int(1, 3) * G.sign(), m = G.int(3, 6), n = G.int(2, 5), e = lv >= 5 ? 3 : 2, c = (k) => { let s = 0; for (let i = 0; i <= k; i++) s += nCr(m, i) * a ** i * nCr(n, k - i) * b ** (k - i); return s; }, v = c(e), t = (i) => nCr(m, i) * a ** i * nCr(n, e - i) * b ** (e - i), KL = (z, k) => "(1 " + (z < 0 ? "- " : "+ ") + (Math.abs(z) === 1 ? "" : Math.abs(z)) + "x)^{" + k + "}";
    return zahl(G, { label: "Binom · Koeffizient eines Produkts", right: v, nach: () => { let P0 = [1]; const mul = (z) => { const R = Array(P0.length + 1).fill(0); P0.forEach((x, i) => { R[i] += x; R[i + 1] += x * z; }); P0 = R; }; for (let i = 0; i < m; i++) mul(a); for (let i = 0; i < n; i++) mul(b); return P0[e]; }, md: "What is the coefficient of $x^{" + e + "}$ in the expansion of $" + KL(a, m) + KL(b, n) + "$?",
      wrong: [[nCr(m, e) * a ** e + nCr(n, e) * b ** e, "Die gemischten Beiträge fehlen, etwa $x$ aus der einen und $x" + (e > 2 ? "^2" : "") + "$ aus der anderen Klammer."], [nCr(m, e) * a ** e * nCr(n, e) * b ** e, "Koeffizienten werden nicht einfach multipliziert: Die Exponenten müssen zusammen $" + e + "$ ergeben."], [v - t(1), "Der Beitrag mit $x$ aus der ersten Klammer fehlt."], [v - 2 * t(1), "Das gemischte Glied hat das falsche Vorzeichen."], [nCr(m + n, e), "Die Faktoren vor $x$ sind nicht alle $1$."], [nCr(m, e) * a + nCr(n, e) * b + m * a * n * b, "Auch die Faktoren vor $x$ werden potenziert."], [-v, "Vorzeichen prüfen."]],
      near: "Addiere über alle Aufteilungen des Exponenten.", hint: "Auf wie viele Arten entsteht $x^{" + e + "}$? Aus jeder Klammer kommt ein Teil des Exponenten.", explain: "Beiträge (Exponent aus der ersten, aus der zweiten Klammer): " + Array.from({ length: e + 1 }, (_, i) => "$(" + i + ", " + (e - i) + ")$: $" + t(i) + "$").join(", ") + ". Summe $" + v + "$." });
  });

  def("binomkonstant", ["tmua-binom"], [3, 4, 5], (G) => {
    const p = G.pick([1, 2, 3]), q = G.pick([1, 2, 3]), k = G.int(1, 4), nn = (k * (p + q)) / 1, a = G.int(1, 3), n = nn / gcd(p, q) , i = (n * p) / (p + q); // (x^p + a/x^q)^n : p(n-i) = q i
    if (!Number.isInteger(n) || !Number.isInteger(i) || n > 9 || n < 4) return NEU.binomkonstant.make(G);
    const v = nCr(n, i) * a ** i, minus = G.chance(0.4), w = minus && i % 2 ? -v : v, xp = (e) => (e === 1 ? "x" : "x^{" + e + "}");
    return zahl(G, { label: "Binom · Konstantes Glied", right: w, nach: () => { let P0 = { 0: 1 }; for (let j = 0; j < n; j++) { const R = {}; for (const e of Object.keys(P0)) { R[+e + p] = (R[+e + p] || 0) + P0[e]; R[+e - q] = (R[+e - q] || 0) + P0[e] * (minus ? -a : a); } P0 = R; } return P0[0]; }, md: "What is the constant term in the expansion of $\\left(" + xp(p) + (minus ? " - " : " + ") + "\\dfrac{" + a + "}{" + xp(q) + "}\\right)^{" + n + "}$?",
      wrong: [[-w, "Vorzeichen: Der zweite Summand kommt $" + i + "$-mal vor."], [nCr(n, i), a > 1 ? "Der Faktor $" + a + "$ wird mitpotenziert." : null], [nCr(n, i) * a ** (n - i), "Der Faktor $" + a + "$ hat den Exponenten des zweiten Summanden."], [nCr(n, i) * a, "Der Faktor $" + a + "$ wird mitpotenziert."], [0, "Ein konstantes Glied gibt es: Die Exponenten heben sich auf."], [nCr(n, i - 1) * a ** (i - 1), "Prüfe, wann sich die Exponenten aufheben."], [nCr(n, i + 1) * a ** (i + 1), "Prüfe, wann sich die Exponenten aufheben."], [a ** n, "Das ist nur das letzte Glied der Entwicklung."]].filter((x) => x[1]),
      near: "Bestimme zuerst, wie oft der zweite Summand gewählt wird.", hint: "Wird der zweite Summand $k$-mal gewählt, dann ist der Exponent von $x$ gleich $" + (p === 1 ? "" : p) + "(" + n + " - k) - " + (q === 1 ? "" : q) + "k$.", explain: "$" + (p === 1 ? "" : p) + "(" + n + " - k) - " + (q === 1 ? "" : q) + "k = 0$ gibt $k = " + i + "$. Das Glied ist $\\binom{" + n + "}{" + i + "} \\cdot " + (minus ? "(-" + a + ")" : a) + "^{" + i + "} = " + nCr(n, i) + " \\cdot " + (minus && i % 2 ? "(-" + a ** i + ")" : a ** i) + " = " + w + "$." });
  });

  def("binomparameter", ["tmua-binom"], [3, 4, 5], (G, lv) => {
    const n = G.int(4, 9), i = G.int(1, 2), a = G.int(1, 5), art = lv >= 4 ? G.pick(["a", "n"]) : "a"; // Koeff x^(i+1) = r * Koeff x^i
    const r = F(nCr(n, i + 1) * a, nCr(n, i));
    if (r.q > 1 && G.chance(0.6)) return NEU.binomparameter.make(G, lv);
    const v = art === "a" ? a : n, R = ganz(r).t;
    return zahl(G, { label: "Binom · Unbekannte Konstante", right: v, min: 1, nach: () => { for (let x = 1; x < 60; x++) { const [A, M] = art === "a" ? [x, n] : [a, x]; if (M >= i + 1 && Math.abs(nCr(M, i + 1) * A ** (i + 1) - r.v * nCr(M, i) * A ** i) < 1e-9) return x; } return NaN; }, md: "In the expansion of $(1 + " + (art === "a" ? "ax)^{" + n + "}$, where $a$ is a non-zero constant" : (a === 1 ? "" : a) + "x)^{n}$, where $n$ is a positive integer") + ", the coefficient of $x^{" + (i + 1) + "}$ is $" + R + "$ times the coefficient of $x" + (i > 1 ? "^{" + i + "}" : "") + "$.\n\nWhat is the value of $" + art + "$?",
      wrong: [[r, "Die Binomialkoeffizienten sind nicht gleich groß."], [art === "a" ? n : a, "Das ist die andere Zahl aus der Klammer."], [art === "a" ? ml(r, F(nCr(n, i + 1), nCr(n, i))) : n + 1, art === "a" ? "Das Verhältnis der Binomialkoeffizienten gehört in den Nenner." : "$\\binom{n}{" + (i + 1) + "} : \\binom{n}{" + i + "} = \\frac{n - " + i + "}{" + (i + 1) + "}$: Prüfe den Zähler."], [art === "a" ? a + 1 : n - i, art === "a" ? "Prüfe beide Koeffizienten." : "Das ist $n - " + i + "$."], [i + 1, "Das ist nur der Exponent."], [art === "a" ? F(r.p * i, r.q * (n - i)) : n + 2, "Prüfe das Verhältnis der Binomialkoeffizienten."]],
      near: "Der Quotient der Koeffizienten ist $\\frac{n - " + i + "}{" + (i + 1) + "} \\cdot a$.", hint: "Teile die beiden Koeffizienten durcheinander, das meiste kürzt sich.", explain: "$\\frac{\\binom{n}{" + (i + 1) + "} a^{" + (i + 1) + "}}{\\binom{n}{" + i + "} a^{" + i + "}} = \\frac{n - " + i + "}{" + (i + 1) + "} \\cdot a$. " + (art === "a" ? "Mit $n = " + n + "$: $" + F(n - i, i + 1).t + "a = " + R + "$, also $a = " + a + "$." : "Mit $a = " + a + "$: $\\frac{n - " + i + "}{" + (i + 1) + "} \\cdot " + a + " = " + R + "$, also $n = " + n + "$.") });
  });

  // ================================================================== eintragen
  K.eintragen = function (neu, map, test) {
    const jeStufe = {}, name = test;
    for (const k of Object.keys(neu)) {
      const v = neu[k];
      const t = (level, G) => K.bau(map, k, G, null, v.lv.includes(level) ? level : level < v.lv[0] ? v.lv[0] : v.lv[v.lv.length - 1]);
      for (const g of v.in) { const by = {}; v.lv.forEach((lv) => { by[lv] = [t]; }); LW.extend(g, by); }
      v.lv.forEach((lv) => (jeStufe[lv] = jeStufe[lv] || []).push(k));
      // den Meistervorrat füllen die schweren; params.von der Meisterpapers kennt ihre Namen
      map[k] = { lv: v.lv, make: (G, params, level) => v.make(G, v.lv.includes(level) ? level : v.lv[v.lv.length - 1], params || {}) };
    }
    // Paper auf Testniveau: feste Aufgaben, Meistervorrat und diese hier; die Hälfte kommt von hier
    const z = (level, G) => { const list = jeStufe[Math.max(3, level)] || jeStufe[4]; return K.bau(map, G.pick(list), G, null, Math.max(3, level)); };
    LW.extend(name, { 1: [z, z], 2: [z, z], 3: [z, z], 4: [z, z], 5: [z, z] });
  };
  K.werkzeug = { ganz, pl, mi, ml, dv, vf, poly, W, PI, zahl, text, mitProbe, simpson, nullstellen, zaehl, nCr, TRIPEL };
  K.eintragen(NEU, LW.tmuaVorlagen.P1, "tmua-test-p1");
})();
