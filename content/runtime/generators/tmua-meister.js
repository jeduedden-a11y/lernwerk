// TMUA auf Meisterstufe: Aufgabenvorlagen statt fester Aufgaben. Jede Vorlage würfelt Zahlen, Fragerichtung oder Aussagen
// neu, hat immer acht Optionen wie im Test, zu jeder falschen eine Begründung, einen Hinweis und einen Lösungsweg.
//   tmua-meister-p1   Paper 1 (Rechnen, Analysis, Abzählen), params.von wählt einzelne Vorlagen
//   tmua-meister-p2   Paper 2 (Logik und Beweis), params.von ebenso
//   tmua-jahr         Aufgaben rund um die Jahreszahl 2027 (prim, Testjahr)
// Weitere params für Papers, damit zwei Fragen derselben Vorlage verschiedenes prüfen: teil 0 oder 1 (Hälfte eines
// Aussagenvorrats), ziel (quadratbedingung, 0 bis 4), beweis (beweiszeile: wurzel, irrational, bruch, parität, …).
// Stufe 1 und 2 ziehen aus den zugänglicheren Vorlagen, Stufe 3 aus allen, Stufe 4 und 5 (Meister) aus den schweren.
// Weitere Vorlagen stehen in tmua-mehr.js und tmua-logik.js; sie nutzen das Werkzeug von hier (LW.tmuaKit) und tragen
// sich in dieselben Sammlungen ein (LW.tmuaVorlagen.P1 und .P2).
// LW.tmuaProbe = true hängt an jede Aufgabe ihre Parameter (step.probe), damit ein Prüfskript nachrechnen kann.
(function () {
  const LETTERS = "ABCDEFGH";
  const ROMAN = ["I", "II", "III"];
  const COMBO = ["none of them", "I only", "II only", "III only", "I and II only", "I and III only", "II and III only", "I, II and III"];
  const COMBO_SETS = [[], [0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const Y = 2027;

  Object.assign(LW.glossary, {
    "remainder": "Rest", "greatest integer": "größte ganze Zahl", "ordered pairs": "geordnete Paare", "consecutive": "aufeinanderfolgend",
    "trailing zeros": "Endnullen", "truth-teller": "Wahrheitssager", "truth-tellers": "Wahrheitssager", "liar": "Lügner", "liars": "Lügner",
    "necessary but not sufficient": "notwendig, aber nicht hinreichend", "sufficient but not necessary": "hinreichend, aber nicht notwendig",
    "externally": "von außen", "counters": "Spielsteine", "without replacement": "ohne Zurücklegen", "guarantee": "garantieren",
    "reflected": "gespiegelt", "stationary point": "stationärer Punkt", "increasing": "steigend", "bounded": "beschränkt", "unless": "es sei denn",
  });

  // ------------------------------------------------------------------ Werkzeug

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }
  const N = (n) => ({ v: n, t: String(n) });
  /** gekürzter Bruch als Option */
  function F(p, q) {
    if (q < 0) { p = -p; q = -q; }
    const g = gcd(p, q);
    p /= g; q /= g;
    return { v: p / q, t: q === 1 ? String(p) : (p < 0 ? "-" : "") + "\\frac{" + Math.abs(p) + "}{" + q + "}", p, q };
  }
  /** "m \\cdot q + r", ohne den Rest, wenn er 0 ist */
  const mitRest = (m, q, r) => m + " \\cdot " + q + (r ? " + " + r : "");
  const sgn = (n) => (n < 0 ? "- " + -n : "+ " + n);
  /** a x + b mit Vorzeichen, ohne Nullen und Einsen */
  function lin(m, k, x) {
    x = x || "x";
    const head = m === 0 ? "" : (m === 1 ? "" : m === -1 ? "-" : String(m)) + x;
    if (!head) return String(k);
    return k === 0 ? head : head + " " + sgn(k);
  }
  /** x^2 + b x + c */
  function quad(b, c) {
    let s = "x^2";
    if (b) s += " " + (b < 0 ? "- " : "+ ") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "x";
    if (c) s += " " + sgn(c);
    return s;
  }
  const probe = (st, data) => { if (LW.tmuaProbe) st.probe = data; return st; };
  const base = (label, md, options, hint, explain) => ({ type: "choice", lang: "en", shuffle: false, label, md, options, hint,
    explain: "**" + LETTERS[options.findIndex((o) => o.correct)] + ".** " + explain });

  /** Zahlenoptionen, aufsteigend: die richtige, dazu die Denkfehler in ihrer Reihenfolge, bis es acht sind. Reichen sie
   *  nicht, kommen Nachbarwerte dazu (right.nb(d), sonst der Bruch oder die ganze Zahl daneben); ihre Begründung ist
   *  q.near. */
  function zahlen(q) {
    const right = typeof q.right === "number" ? N(q.right) : q.right;
    const all = [{ o: right, correct: true }];
    const min = q.min == null ? -Infinity : q.min, max = q.max == null ? Infinity : q.max;
    const add = (o, why) => {
      if (o == null) return;
      if (typeof o === "number") o = N(o);
      if (!isFinite(o.v) || o.v < min || o.v > max || all.length >= 8 || all.some((x) => Math.abs(x.o.v - o.v) < 1e-9)) return;
      all.push({ o, why });
    };
    // Die ersten drei Denkfehler stehen immer da. Die übrigen Plätze füllen weitere Denkfehler und Nachbarwerte so auf,
    // dass die richtige Antwort jeden Platz der aufsteigenden Liste einnehmen kann, nicht fast immer einen in der Mitte.
    const list = (q.wrong || []).filter((w) => w[0] != null).map(([o, why]) => [typeof o === "number" ? N(o) : o, why]);
    const nachbar = (d) => (right.nb ? right.nb(d) : right.q ? F(right.p + d, right.q) : Number.isInteger(right.v) ? right.v + d * (q.schritt || 1) : null);
    list.slice(0, 3).forEach(([o, why]) => add(o, why));
    let unten = q.G.int(0, 7) - all.filter((x) => x.o.v < right.v).length;
    const seite = (s, n) => {
      const ziel = all.length + n;
      for (const [o, why] of list.slice(3)) if (all.length < Math.min(8, ziel) && (o.v - right.v) * s > 0) add(o, why);
      for (let d = 1; d <= 9 && all.length < Math.min(8, ziel); d++) add(nachbar(s * d), q.near);
    };
    if (unten > 0) seite(-1, unten);
    seite(1, 8 - all.length);
    seite(-1, 8 - all.length);
    // ein Bruch in einem engen Bereich (Wahrscheinlichkeiten): Nachbarn mit feinerem Nenner
    for (let d = 1; right.q && d <= 5; d++) for (const s of [1, -1]) add(F(2 * right.p + s * d, 2 * right.q), q.near);
    if (all.length < 8) throw new Error("Nur " + all.length + " Optionen: " + q.md);
    const options = all.sort((a, b) => a.o.v - b.o.v).map((x) => (x.correct ? { md: "$" + x.o.t + "$", correct: true } : { md: "$" + x.o.t + "$", why: x.why }));
    return base(q.label, q.md, options, q.hint, q.explain);
  }

  /** Textoptionen: die richtige und sieben falsche an zufälliger Stelle (oder in fester Reihenfolge). */
  function texte(q) {
    const norm = (s) => String(s).replace(/\s+/g, "");
    const seen = new Set([norm(q.right)]);
    const wrong = [];
    for (const [md, why] of q.wrong) {
      if (wrong.length >= 7 || seen.has(norm(md))) continue;
      seen.add(norm(md));
      wrong.push({ md, why });
    }
    if (wrong.length < 7) throw new Error("Nur " + (wrong.length + 1) + " Optionen: " + q.md);
    const options = q.G.shuffle(wrong.concat([{ md: q.right, correct: true }]));
    return base(q.label, q.md, options, q.hint, q.explain);
  }

  /** I, II, III mit den acht Standardoptionen. st: [{ md, ok, why }] */
  function aussagen(q) {
    const st = q.st;
    const options = COMBO.map((md, i) => {
      const set = COMBO_SETS[i];
      const off = st.map((s, k) => k).filter((k) => set.includes(k) !== st[k].ok);
      return off.length ? { md, why: off.map((k) => "**" + ROMAN[k] + "** " + (st[k].ok ? "gilt" : "gilt nicht") + ": " + st[k].why).join(" ") } : { md, correct: true };
    });
    const explain = st.map((s, k) => "**" + ROMAN[k] + "** ist " + (s.ok ? "wahr" : "falsch") + ": " + s.why).join(" ") + (q.schluss ? " " + q.schluss : "");
    return base(q.label, q.intro + "\n\n" + st.map((s, k) => "**" + ROMAN[k] + "**  " + s.md).join("\n\n"), options, q.hint, explain);
  }
  /** Drei Aussagen aus einem Vorrat: verschiedene Themen (g), meist wahre und falsche gemischt. */
  function dreiAus(pool, G, params) {
    let list = pool;
    if (params && params.teil != null) { const h = pool.filter((s, i) => i % 2 === params.teil); if (h.length >= 6) list = h; }
    for (let tries = 0; tries < 80; tries++) {
      const pick = G.pickN(list, 3);
      const n = pick.filter((s) => s.ok).length;
      if (new Set(pick.map((s) => s.g || s.md)).size < 3) continue;
      if ((n === 0 || n === 3) && tries < 40 && G.chance(0.75)) continue;
      return pick;
    }
    return G.pickN(list, 3);
  }

  function powmod(a, e, m) { let r = 1 % m, x = a % m; while (e > 0) { if (e & 1) r = (r * x) % m; x = (x * x) % m; e = Math.floor(e / 2); } return r; }
  function faktoren(n) { const f = []; for (let p = 2; p * p <= n; p++) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) f.push([p, e]); } if (n > 1) f.push([n, 1]); return f; }
  const ftxt = (n) => { const f = faktoren(n); return f.length === 1 && f[0][1] === 1 ? n + " \\text{ (prim)}" : f.map(([p, e]) => (e > 1 ? p + "^" + e : p)).join(" \\cdot "); };
  const teiler = (n) => faktoren(n).reduce((s, x) => s * (x[1] + 1), 1);
  const qs = (n) => String(n).split("").reduce((s, d) => s + +d, 0);

  const P1 = {}, P2 = {};

  // ================================================================== Paper 1: rund um 2027

  P1.potenzrest = { jahr: true, leicht: true, make(G) {
    const m = G.pick([10, 11, 13]);
    const [a, b] = G.pickN(m === 10 ? [2, 3, 4, 7, 8, 9, 12, 13, 17] : [2, 3, 4, 5, 6, 7, 8], 2);
    const e2 = G.pick([Y, Y - 1, Y + 1]);
    const ord = (x) => { let k = 1; while (powmod(x, 1 + k, m) !== x % m) k++; return k; };
    const ka = ord(a), kb = ord(b), ra = powmod(a, Y, m), rb = powmod(b, e2, m), r = (ra + rb) % m;
    const cyc = (x, k) => Array.from({ length: k }, (_, i) => powmod(x, i + 1, m)).join(", ");
    const red = (e, k) => (e % k === 0 ? k : e % k);
    const was = m === 10 ? "last digit of $" + a + "^{" + Y + "} + " + b + "^{" + e2 + "}$" : "remainder when $" + a + "^{" + Y + "} + " + b + "^{" + e2 + "}$ is divided by $" + m + "$";
    return probe(zahlen({ G, label: "Paper 1 · Reste und Potenzen", min: 0, max: m - 1, right: r,
      md: "What is the " + was + "?",
      wrong: [
        [ra, "Das ist nur der Beitrag von $" + a + "^{" + Y + "}$; der zweite Summand fehlt."],
        [rb, "Das ist nur der Beitrag von $" + b + "^{" + e2 + "}$; der erste Summand fehlt."],
        [(powmod(a, Y + 1, m) + powmod(b, e2 + 1, m)) % m, "Eine Stelle zu weit in der Periode: Der Zyklus beginnt beim Exponenten $1$, nicht bei $0$."],
        [(powmod(a, Y - 1, m) + powmod(b, e2 - 1, m)) % m, "Eine Stelle zu früh in der Periode; prüfe den Rest des Exponenten noch einmal."],
        [(ra * rb) % m, "Hier wurden die Reste multipliziert; gefragt ist die Summe."],
        [((ra - rb) % m + m) % m, "Das ist die Differenz der beiden Reste."],
        [(a + b) % m, "Der Exponent wurde ignoriert: Das ist nur der Rest von $" + a + " + " + b + "$."],
      ],
      near: "Schreibe die Reste der ersten Potenzen beider Zahlen auf, bis sie sich wiederholen, und teile den Exponenten durch die Periodenlänge.",
      hint: "Die Reste der Potenzen wiederholen sich. Bestimme für jede Basis die Periode und reduziere damit den Exponenten.",
      explain: "Reste von $" + a + "^n$ bei Division durch $" + m + "$: " + cyc(a, ka) + ", Periode $" + ka + "$. Es ist $" + Y + " = " + ka + " \\cdot " + Math.floor((Y - red(Y, ka)) / ka) + " + " + red(Y, ka) + "$, also Rest $" + ra + "$. Reste von $" + b + "^n$: " + cyc(b, kb) + ", Periode $" + kb + "$, $" + e2 + "$ führt auf Platz $" + red(e2, kb) + "$, Rest $" + rb + "$. Zusammen $" + ra + " + " + rb + " = " + (ra + rb) + "$, also $" + r + "$." }),
    { k: "potenzrest", a, b, e2, m });
  } };

  P1.wurzelsumme = { jahr: true, make(G) {
    let p, d;
    do { p = G.int(1, 28); d = G.int(1, 5); } while ((Y - p * p) % d !== 0 || (Math.sqrt(Y) - p) / d < 4 || (Y - p * p) / d < 4);
    const s = Math.floor((Math.sqrt(Y) - p) / d);
    const q = p * p;
    return probe(zahlen({ G, label: "Paper 1 · Summen mit Wurzeln", min: 0, right: s,
      md: "The sum\n\n$$S = \\frac{1}{\\sqrt{" + q + "}+\\sqrt{" + (q + d) + "}} + \\frac{1}{\\sqrt{" + (q + d) + "}+\\sqrt{" + (q + 2 * d) + "}} + \\dots + \\frac{1}{\\sqrt{" + (Y - d) + "}+\\sqrt{" + Y + "}}$$\n\nhas one term for each step of $" + d + "$ under the root signs. What is the greatest integer less than $S$?",
      wrong: [
        d > 1 ? [45 - p, "Der Nenner wird beim Erweitern zu $" + d + "$, nicht zu $1$: Durch $" + d + "$ muss noch geteilt werden."] : [45, "Die Teleskopsumme hat zwei Enden: Von $\\sqrt{" + Y + "}$ geht noch $\\sqrt{" + q + "} = " + p + "$ ab."],
        [s + 1, "Knapp zu hoch: $\\sqrt{" + Y + "}$ liegt nur wenig über $45$, denn $45^2 = 2025$."],
        [Math.floor((45 + p) / d), "Das Vorzeichen am unteren Ende stimmt nicht: Die Wurzel $\\sqrt{" + q + "}$ wird abgezogen, nicht addiert."],
        [s - 1, "Zu tief: Setze $\\sqrt{" + Y + "} \\approx 45{,}02$ ein."],
        [45, "Das ist nur $\\sqrt{" + Y + "}$; das andere Ende der Teleskopsumme (und der Nenner $" + d + "$) fehlt."],
        [(Y - q) / d, "Das ist die Anzahl der Summanden, nicht ihre Summe."],
        [Math.floor(45 / d) , "Das untere Ende $\\sqrt{" + q + "} = " + p + "$ wurde vergessen."],
        [Math.floor((44 - p) / d), "$44^2 = 1936$ ist zu klein: $45^2 = 2025 \\le " + Y + "$."],
      ],
      near: "Erweitere jeden Bruch mit der Differenz der Wurzeln; danach bleibt nur das erste und das letzte Glied.",
      hint: "Erweitere jeden Bruch mit der Differenz der beiden Wurzeln. Was bleibt vom Nenner übrig?",
      explain: "Erweitern mit der Differenz: $\\frac{1}{\\sqrt{k} + \\sqrt{k + " + d + "}} = \\frac{\\sqrt{k + " + d + "} - \\sqrt{k}}{" + d + "}$. Die Summe schiebt sich zusammen: $S = \\frac{\\sqrt{" + Y + "} - \\sqrt{" + q + "}}{" + d + "} = \\frac{\\sqrt{" + Y + "} - " + p + "}{" + d + "}$. Wegen $45^2 = 2025$ ist $\\sqrt{" + Y + "} \\approx 45{,}02$, also $S \\approx " + ((Math.sqrt(Y) - p) / d).toFixed(2).replace(".", "{,}") + "$." }),
    { k: "wurzelsumme", p, d });
  } };

  P1.einschluss = { jahr: true, leicht: true, make(G) {
    const [a, b] = G.pick([[4, 6], [6, 9], [6, 8], [10, 15], [9, 12], [6, 15], [8, 12], [12, 18], [10, 4], [14, 21], [15, 9], [10, 25], [12, 20], [15, 20]]);
    const art = G.pick(["genau eine", "oder", "nur a", "keine"]);
    const fl = (k) => Math.floor(Y / k), L = (a * b) / gcd(a, b);
    const A = fl(a), B = fl(b), AB = fl(L), PP = fl(a * b);
    const val = { "genau eine": A + B - 2 * AB, "oder": A + B - AB, "nur a": A - AB, "keine": Y - A - B + AB };
    const text = {
      "genau eine": "are divisible by exactly one of $" + a + "$ and $" + b + "$",
      "oder": "are divisible by $" + a + "$ or by $" + b + "$ (or by both)",
      "nur a": "are divisible by $" + a + "$ but not by $" + b + "$",
      "keine": "are divisible by neither $" + a + "$ nor $" + b + "$",
    };
    const formel = { "genau eine": A + " + " + B + " - 2 \\cdot " + AB, "oder": A + " + " + B + " - " + AB, "nur a": A + " - " + AB, "keine": Y + " - (" + A + " + " + B + " - " + AB + ")" };
    const falschesP = { "genau eine": A + B - 2 * PP, "oder": A + B - PP, "nur a": A - PP, "keine": Y - A - B + PP };
    const heisst = { "genau eine": "genau eine der beiden Zahlen", "oder": "mindestens eine der beiden Zahlen", "nur a": "$" + a + "$, aber nicht $" + b + "$", "keine": "keine der beiden Zahlen" };
    return probe(zahlen({ G, label: "Paper 1 · Abzählen", right: val[art],
      md: "How many of the integers from $1$ to $" + Y + "$ inclusive " + text[art] + "?",
      wrong: [
        [falschesP[art], "Gemeinsame Vielfache sind die Vielfachen des kgV $" + L + "$, nicht des Produkts $" + a * b + "$: $" + a + "$ und $" + b + "$ haben den gemeinsamen Teiler $" + gcd(a, b) + "$."],
        ...Object.keys(val).filter((k) => k !== art).map((k) => [val[k], "Das zählt die Zahlen, die durch " + heisst[k] + " teilbar sind."]),
        [A + B, "Hier wurden beide Anzahlen addiert; die gemeinsamen Vielfachen sind doppelt gezählt."],
        [AB, "Das sind nur die Zahlen, die durch beide teilbar sind."],
        [Y - A - B, "Beim Abziehen beider Anzahlen gehen die gemeinsamen Vielfachen zweimal ab; einmal müssen sie zurück."],
        [B - AB, "Das sind die Zahlen, die durch $" + b + "$, aber nicht durch $" + a + "$ teilbar sind."],
      ],
      near: "Beim Zählen ist eine Randzahl verloren gegangen; rechne die drei Anzahlen einzeln nach.",
      hint: "Zähle die Vielfachen von $" + a + "$, von $" + b + "$ und die gemeinsamen. Welche Zahl teilt die gemeinsamen?",
      explain: "Vielfache von $" + a + "$: $" + A + "$, von $" + b + "$: $" + B + "$. Gemeinsame Vielfache sind Vielfache von $\\operatorname{kgV}(" + a + ", " + b + ") = " + L + "$: $" + AB + "$ Stück. Gesucht: $" + formel[art] + " = " + val[art] + "$. **Falle:** mit $" + a + " \\cdot " + b + " = " + a * b + "$ statt mit dem kgV zu rechnen." }),
    { k: "einschluss", a, b, art });
  } };

  P1.fakultaet = { jahr: true, make(G) {
    const b = G.pick([6, 10, 12, 14, 15, 18, 20, 21, 24, 28, 35, 45, 50]);
    const f = faktoren(b);
    const leg = (p) => { let s = 0, q = p; while (q <= Y) { s += Math.floor(Y / q); q *= p; } return s; };
    const legT = (p) => { const t = []; let q = p; while (q <= Y) { t.push(Math.floor(Y / q)); q *= p; } return t.join(" + "); };
    const teil = f.map(([p, e]) => ({ p, e, v: leg(p), n: Math.floor(leg(p) / e) }));
    const n = Math.min(...teil.map((x) => x.n));
    const eng = teil.find((x) => x.n === n);
    const wrong = [];
    teil.forEach((x) => {
      if (x !== eng) wrong.push([x.n, "Das ist die Grenze durch den Primfaktor $" + x.p + "$; der Faktor $" + eng.p + "$ geht früher aus."]);
      if (x.e > 1) wrong.push([x.v, "Das ist der Exponent von $" + x.p + "$ in $" + Y + "!$; jede " + b + " verbraucht aber $" + x.p + "^" + x.e + "$."]);
      wrong.push([Math.floor(Math.floor(Y / x.p) / x.e), "Vielfache von $" + x.p + "^2$, $" + x.p + "^3$ und so weiter liefern weitere Faktoren $" + x.p + "$; hier zählt nur die erste Stufe."]);
    });
    wrong.push([Math.floor(Y / b), "Das ist nur die Anzahl der Vielfachen von $" + b + "$ bis $" + Y + "$; die Primfaktoren kommen auch aus anderen Zahlen."],
      [teil.reduce((s, x) => s + x.n, 0), "Die Anzahlen der einzelnen Primfaktoren werden nicht addiert: Der knappste entscheidet."],
      [n + 1, "So oft reicht der Primfaktor $" + eng.p + "$ nicht mehr."],
      [n - 1, "Es geht noch einmal mehr: Der Primfaktor $" + eng.p + "$ ist noch nicht aufgebraucht."]);
    return probe(zahlen({ G, label: "Paper 1 · Teilbarkeit", min: 0, right: n,
      md: (b === 10 ? "In how many zeros does the integer $" + Y + "! = 1 \\times 2 \\times 3 \\times \\dots \\times " + Y + "$ end?" : "What is the greatest integer $n$ for which $" + b + "^n$ is a factor of $" + Y + "! = 1 \\times 2 \\times 3 \\times \\dots \\times " + Y + "$?"),
      wrong, near: "Addiere $\\lfloor " + Y + "/p \\rfloor + \\lfloor " + Y + "/p^2 \\rfloor + \\dots$ für den knappen Primfaktor noch einmal sorgfältig.",
      hint: "Zerlege $" + b + "$ in Primfaktoren. Welcher Faktor ist in $" + Y + "!$ am schnellsten aufgebraucht?",
      explain: "$" + b + " = " + ftxt(b) + "$. " + teil.map((x) => "Exponent von $" + x.p + "$ in $" + Y + "!$: $" + legT(x.p) + " = " + x.v + "$" + (x.e > 1 ? ", das reicht für $\\lfloor " + x.v + " / " + x.e + " \\rfloor = " + x.n + "$" : "") + ".").join(" ") + " Knapp ist der Faktor $" + eng.p + "$, also $n = " + n + "$." }),
    { k: "fakultaet", b });
  } };

  P1.quadratdifferenz = { jahr: true, make(G) {
    const n = G.pick([2027, 2025, 2023, 2021, 2028, 2024, 2020, 2016, 2026, 2019, 2032]);
    const paare = [], alle = [];
    for (let d = 1; d * d < n; d++) if (n % d === 0) { alle.push([d, n / d]); if ((d + n / d) % 2 === 0) paare.push([d, n / d]); }
    const r = paare.length, quadrat = Number.isInteger(Math.sqrt(n));
    const zeig = paare.slice(0, 4).map(([d, e]) => "$" + d + " \\cdot " + e + "$").join(", ") + (paare.length > 4 ? " und so weiter" : "");
    return probe(zahlen({ G, label: "Paper 1 · Ganzzahlige Lösungen", min: 0, right: r,
      md: "How many pairs $(x, y)$ of **positive integers** satisfy\n\n$$x^2 - y^2 = " + n + "\\,?$$",
      wrong: [
        [alle.length, "Das zählt alle Faktorpaare von $" + n + "$. Nur Paare mit gleicher Parität liefern ganze Zahlen $x$ und $y$."],
        [teiler(n), "Das ist die Anzahl der Teiler von $" + n + "$. Jedes Faktorpaar zählt nur einmal, und die Parität muss passen."],
        [2 * r, "Jedes Paar wurde doppelt gezählt: Wegen $y > 0$ muss $x - y$ der kleinere Faktor sein."],
        [quadrat ? r + 1 : null, "Das Faktorpaar $" + Math.round(Math.sqrt(n)) + " \\cdot " + Math.round(Math.sqrt(n)) + "$ führt auf $y = 0$, und $0$ ist nicht positiv."],
        [4 * r, "Hier sind auch negative $x$ und $y$ mitgezählt."],
        [0, "Es gibt Lösungen: Schreibe die linke Seite als $(x - y)(x + y)$."],
        [r + 1, "Ein Paar zu viel; prüfe bei jedem Faktorpaar, ob $x$ und $y$ ganz und positiv sind."],
      ],
      near: "Gehe die Faktorpaare von $" + n + " = " + ftxt(n) + "$ der Reihe nach durch und prüfe die Parität.",
      hint: "Zerlege die linke Seite in $(x - y)(x + y)$. Welche Faktorpaare von $" + n + "$ sind möglich?",
      explain: "$(x - y)(x + y) = " + n + "$ mit $x - y < x + y$. Beide Faktoren unterscheiden sich um $2y$, haben also **gleiche Parität**. " + (n % 4 === 2 ? "Bei $" + n + " \\equiv 2 \\pmod 4$ ist immer genau ein Faktor gerade: keine Lösung." : "$" + n + " = " + ftxt(n) + "$ hat " + (n % 2 ? "nur ungerade Teiler; jedes Faktorpaar passt" : "Faktorpaare mit zwei geraden Faktoren") + ": " + zeig + "." + (quadrat ? " Das Paar $45 \\cdot 45$ fällt weg, weil dort $y = 0$ wäre." : "") + " Das sind $" + r + "$ Paare.") }),
    { k: "quadratdifferenz", n });
  } };

  P1.stammbruch = { jahr: true, make(G) {
    const n = G.pick([2027, 2026, 2021, 2023, 2025, 2028, 2019, 2029]);
    const r = teiler(n * n), d = teiler(n);
    const geordnet = G.chance(0.6);
    const right = geordnet ? r : (r + 1) / 2;
    return probe(zahlen({ G, label: "Paper 1 · Ganzzahlige Lösungen", min: 1, right,
      md: (geordnet ? "How many **ordered** pairs $(x, y)$ of positive integers satisfy" : "How many pairs $(x, y)$ of positive integers with $x \\le y$ satisfy") + "\n\n$$\\frac{1}{x} + \\frac{1}{y} = \\frac{1}{" + n + "}\\,?$$",
      wrong: [
        geordnet ? [(r + 1) / 2, "Das zählt nur Paare mit $x \\le y$; gefragt sind geordnete Paare."] : [r, "Das zählt geordnete Paare; mit $x \\le y$ bleibt von jedem Tauschpaar nur eines."],
        [d, "Das ist die Anzahl der Teiler von $" + n + "$. Entscheidend sind die Teiler von $" + n + "^2$."],
        [1, "Neben $x = y = " + 2 * n + "$ gibt es weitere Lösungen."],
        [2 * r, "Negative Faktoren von $" + n + "^2$ liefern keine positiven $x$ und $y$."],
        [(r - 1) / 2, "Die Lösung mit $x = y$ fehlt."],
        [r - 1, "Auch der Fall $x = y = " + 2 * n + "$ zählt."],
        [2 * d, "So viele Teiler hat $" + n + "^2$ nicht: Beim Quadrieren verdoppeln sich die Exponenten, nicht die Teileranzahl."],
        [d * d, "Die Teileranzahl von $" + n + "^2$ ist nicht das Quadrat der Teileranzahl von $" + n + "$."],
      ],
      near: "Bringe die Gleichung auf die Form Produkt gleich $" + n + "^2$ und zähle die Teiler neu.",
      hint: "Multipliziere mit $" + n + "xy$ und ergänze so, dass links ein Produkt aus zwei Klammern steht.",
      explain: "Aus $" + n + "(x + y) = xy$ wird $(x - " + n + ")(y - " + n + ") = " + n + "^2$. Beide Klammern sind positiv, denn sonst wäre ein Stammbruch schon größer als $\\frac{1}{" + n + "}$. Jeder Teiler von $" + n + "^2$ gibt also genau ein geordnetes Paar. $" + n + " = " + ftxt(n) + "$, daher hat $" + n + "^2$ genau $" + r + "$ Teiler." + (geordnet ? "" : " Mit $x \\le y$ bleiben $\\frac{" + r + " + 1}{2} = " + right + "$.") }),
    { k: "stammbruch", n, geordnet });
  } };

  P1.restpolynom = { jahr: true, make(G) {
    const a = G.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]), b = G.pick([-6, -5, -4, -3, 2, 3, 4, 5]), c = G.pick([-7, -5, -3, -2, 1, 2, 4, 6, 7]);
    const eins = G.chance(0.6);     // Teiler x^2 - 1 oder x^2 - x
    const T = (m, k) => "$" + lin(m, k) + "$";
    const p1 = 1 + a + b + c, m1 = -1 + a - b + c;
    const right = eins ? T(1 + b, a + c) : T(1 + a + b, c);
    const st = texte({ G, label: "Paper 1 · Polynomdivision", right,
      md: "What is the remainder when the polynomial\n\n$$x^{" + Y + "} " + (a < 0 ? "- " + -a : "+ " + a) + "x^{" + (Y - 1) + "} " + (b < 0 ? "- " + -b : "+ " + b) + "x " + sgn(c) + "$$\n\nis divided by $" + (eins ? "x^2 - 1" : "x^2 - x") + "$?",
      wrong: [
        eins ? [T(1 + a + b, c), "Dieser Rest stimmt bei $x = 1$, aber nicht bei $x = -1$; das wäre der Rest beim Teilen durch $x^2 - x$."] : [T(1 + b, a + c), "Dieser Rest stimmt bei $x = 1$, aber nicht bei $x = 0$; das wäre der Rest beim Teilen durch $x^2 - 1$."],
        ["$" + p1 + "$", "Das ist der Wert bei $x = 1$, also der Rest beim Teilen durch $x - 1$. Bei einem Teiler zweiten Grades ist der Rest linear."],
        [T(b, a + c), "Der Beitrag von $x^{" + Y + "}$ fehlt."],
        [T(1 + a, b + c), "Gerade und ungerade Potenzen sind vertauscht: $x^{" + (Y - 1) + "}$ trägt nicht zum Koeffizienten von $x$ bei."],
        [T(a + c, 1 + b), "Steigung und Achsenabschnitt sind vertauscht."],
        [T(1 + b, c), "Der Beitrag von $x^{" + (Y - 1) + "}$ fehlt."],
        [T(b - 1, a + c), "Vorzeichenfehler: Eine ungerade Potenz verhält sich beim Teilen wie $x$, nicht wie $-x$."],
        [T(1 + b, c - a), "Vorzeichenfehler bei der geraden Potenz $x^{" + (Y - 1) + "}$."],
        [T(b, c), "Die beiden hohen Potenzen verschwinden beim Teilen nicht spurlos."],
        ["$" + m1 + "$", "Das ist nur der Wert bei $x = -1$."],
        [T(1 + b, a + c + 1), "Setze $x = 1$ ein: Der Rest muss dort denselben Wert wie das Polynom haben."],
        [T(2 + b, a + c), "Setze $x = 1$ ein: Der Rest muss dort denselben Wert wie das Polynom haben."],
      ],
      hint: "Der Rest hat die Form $mx + k$. An den Nullstellen des Teilers stimmen Polynom und Rest überein.",
      explain: eins
        ? "Ansatz $P(x) = (x^2 - 1)Q(x) + mx + k$. Einsetzen: $P(1) = " + p1 + " = m + k$ und $P(-1) = " + m1 + " = -m + k$, weil $" + Y + "$ ungerade und $" + (Y - 1) + "$ gerade ist. Also $m = " + (1 + b) + "$, $k = " + (a + c) + "$. Schneller: $x^2$ darf man durch $1$ ersetzen, dann wird $x^{" + Y + "}$ zu $x$ und $x^{" + (Y - 1) + "}$ zu $1$."
        : "Ansatz $P(x) = x(x - 1)Q(x) + mx + k$. Einsetzen: $P(0) = " + c + " = k$ und $P(1) = " + p1 + " = m + k$, also $m = " + (1 + a + b) + "$." });
    return probe(st, { k: "restpolynom", a, b, c, eins });
  } };

  P1.periodensumme = { jahr: true, make(G) {
    const n = G.pick([2025, 2026, 2027, 2028, 2030]);
    const art = G.pick(["differenz", "bruch3", "bruch4"]);
    let glied, md, T;
    if (art === "differenz") {
      const p = G.int(1, 9);
      let q; do { q = G.int(-6, 9); } while (q === p || q === 0 || q === 2 * p);
      glied = [F(p, 1), F(q, 1), F(q - p, 1), F(-p, 1), F(-q, 1), F(p - q, 1)];
      md = "A sequence is defined by $a_1 = " + p + "$, $a_2 = " + q + "$ and $a_{n+2} = a_{n+1} - a_n$ for $n \\ge 1$.";
      T = 6;
    } else if (art === "bruch3") {
      const s = G.pick([2, 3, 4, 5, -2, -3]);
      glied = [F(s, 1)];
      for (let i = 0; i < 2; i++) { const t = glied[i]; glied.push(F(t.q, t.q - t.p)); }
      md = "A sequence is defined by $a_1 = " + s + "$ and $a_{n+1} = \\dfrac{1}{1 - a_n}$ for $n \\ge 1$.";
      T = 3;
    } else {
      const s = G.pick([2, 3, 4, 5, -3]);
      glied = [F(s, 1)];
      for (let i = 0; i < 3; i++) { const t = glied[i]; glied.push(F(t.p - t.q, t.p + t.q)); }
      md = "A sequence is defined by $a_1 = " + s + "$ and $a_{n+1} = \\dfrac{a_n - 1}{a_n + 1}$ for $n \\ge 1$.";
      T = 4;
    }
    const plus = (x, y) => F(x.p * y.q + y.p * x.q, x.q * y.q), mal = (x, k) => F(x.p * k, x.q);
    const fr = (x) => (x.p == null ? F(x.v, 1) : x);
    const sum = (k) => glied.slice(0, k).reduce((s, t) => plus(s, fr(t)), F(0, 1));
    const voll = Math.floor(n / T), r = n % T, per = sum(T);
    const right = plus(mal(per, voll), sum(r));
    const neg = F(-right.p, right.q);
    return probe(zahlen({ G, label: "Paper 1 · Periodische Folgen", right,
      md: md + "\n\nWhat is the sum of the first $" + n + "$ terms?",
      wrong: [
        [mal(per, voll), "Die Glieder nach der letzten vollen Periode fehlen: $" + n + " = " + mitRest(T, voll, r) + "$."],
        [plus(mal(per, voll), sum(r + 1)), "Ein Glied zu viel nach der letzten vollen Periode."],
        [r > 0 ? plus(mal(per, voll), sum(r - 1)) : null, "Ein Glied zu wenig nach der letzten vollen Periode."],
        [glied[(r + T - 1) % T], "Das ist das Glied $a_{" + n + "}$, nicht die Summe."],
        [per, "Das ist die Summe einer einzigen Periode."],
        [plus(mal(per, voll + 1), F(0, 1)), "Die letzte Periode ist nicht vollständig."],
        [neg, "Vorzeichenfehler bei den Gliedern nach der letzten vollen Periode."],
        [glied[0], "Das ist nur das erste Glied."],
      ],
      near: "Schreibe die ersten Glieder auf, bis sich eines wiederholt, und summiere eine Periode noch einmal.",
      hint: "Rechne die ersten Glieder aus. Nach wenigen Schritten beginnt die Folge von vorn.",
      explain: "Die Folge läuft $" + glied.map((t) => fr(t).t).join(",\\ ") + "$ und beginnt dann von vorn: Periode $" + T + "$, Summe einer Periode $" + per.t + "$. $" + n + " = " + mitRest(T, voll, r) + "$, also " + (r ? "$" + voll + " \\cdot \\left(" + per.t + "\\right)$ plus die ersten $" + r + "$ Glieder $\\left(" + sum(r).t + "\\right)$" : "genau $" + voll + "$ volle Perioden") + ": $" + right.t + "$." }),
    { k: "periodensumme", art, a1: fr(glied[0]).v, a2: fr(glied[1]).v, n });
  } };

  P1.ziffernsumme = { jahr: true, leicht: true, make(G) {
    let k; do { k = G.int(12, 899); } while (k % 10 === 0 || qs(k) === qs(k - 1));
    const l = String(k).length, end = String(Math.pow(10, l) - k).padStart(l, "0"), r = 9 * (Y - l) + qs(end);
    return probe(zahlen({ G, label: "Paper 1 · Ziffern", right: r,
      md: "The integer $10^{" + Y + "} - " + k + "$ is written out in full. What is the sum of its digits?",
      wrong: [
        [9 * (Y + 1 - l) + qs(end), "Die Zahl hat $" + Y + "$ Stellen, nicht $" + (Y + 1) + "$: Schon $10^{" + Y + "} - 1$ besteht aus $" + Y + "$ Neunen."],
        [9 * Y - qs(k), "Hier wurde die Quersumme von $" + k + "$ abgezogen. Zieht man von lauter Neunen ab, dann nur $" + (k - 1) + "$."],
        [9 * (Y - l), "Die letzten $" + l + "$ Ziffern $" + end + "$ fehlen."],
        [9 * Y, "Das wäre die Quersumme von $10^{" + Y + "} - 1$, lauter Neunen."],
        [9 * (Y - l) + qs(k), "Die letzten Ziffern sind $" + end + "$, nicht $" + k + "$."],
        [9 * (Y - 1 - l) + qs(end), "Eine Neun zu wenig: Vor den letzten $" + l + "$ Ziffern stehen $" + (Y - l) + "$ Neunen."],
        [9 * Y - k, "Die Quersumme sinkt nicht um die abgezogene Zahl selbst."],
        [Y - qs(k), "Es geht um die Summe der Ziffern, nicht um die Anzahl der Stellen."],
      ],
      near: "Schreibe ein kleines Beispiel aus: $10^5 - " + k + "$. Wie viele Neunen stehen vorn, was steht hinten?",
      hint: "Beginne mit $10^{" + Y + "} - 1$ und ziehe dann noch $" + (k - 1) + "$ ab.",
      explain: "$10^{" + Y + "} - 1$ besteht aus $" + Y + "$ Neunen. Davon noch $" + (k - 1) + "$ abziehen ändert nur die letzten $" + l + "$ Stellen, ohne Übertrag: Sie lauten $" + end + "$. Vorn stehen $" + (Y - l) + "$ Neunen, also $9 \\cdot " + (Y - l) + " + " + qs(end) + " = " + r + "$." }),
    { k: "ziffernsumme", kk: k });
  } };

  P1.stellenzahl = { jahr: true, leicht: true, make(G) {
    const zwei = G.chance(0.6), j = zwei ? G.int(4, 13) : G.int(3, 7);
    const basis = zwei ? 2 : 5, rest = Math.pow(basis, j), klein = Y - j;
    const wahl = G.chance(0.5) ? 0 : 1;   // 2027 ist der größere oder der kleinere Exponent
    const lo = wahl ? Y : klein, hi = lo + j;
    const A = zwei ? hi : lo, B = zwei ? lo : hi, len = String(rest).length, r = lo + len;
    return probe(zahlen({ G, label: "Paper 1 · Zehnerpotenzen", right: r,
      md: "The integer $2^{" + A + "} \\times 5^{" + B + "}$ is written out in full. How many digits does it have?",
      wrong: [
        [lo, "Das ist die Anzahl der Nullen; der Faktor $" + rest + "$ davor hat auch Stellen."],
        [lo + 1, "Das wären die Stellen von $10^{" + lo + "}$ allein; davor steht aber $" + rest + "$ statt $1$."],
        [r - 1, r - 1 === lo + 1 ? "Das wären die Stellen von $10^{" + lo + "}$ allein." : "Der Faktor $" + rest + "$ hat $" + len + "$ Stellen."],
        [r + 1, "Eine Stelle zu viel: $" + rest + "$ hat $" + len + "$ Stellen, die Nullen kommen dahinter."],
        [lo + j, "Der Überschuss im Exponenten $" + j + "$ ist nicht die Stellenzahl von $" + basis + "^{" + j + "} = " + rest + "$."],
        [A + B, "Exponenten verschiedener Basen lassen sich nicht addieren."],
        [hi + 1, "Nur so viele Zehner, wie Paare aus $2$ und $5$ da sind: Der kleinere Exponent zählt."],
        [hi + len, "Der kleinere Exponent gibt die Anzahl der Zehner, nicht der größere."],
      ],
      near: "Bilde Paare $2 \\cdot 5 = 10$ und zähle dann die Stellen des übrigen Faktors.",
      hint: "Jede $2$ bildet mit einer $5$ eine $10$. Was bleibt übrig?",
      explain: "$2^{" + A + "} \\cdot 5^{" + B + "} = 10^{" + lo + "} \\cdot " + basis + "^{" + j + "} = " + rest + " \\cdot 10^{" + lo + "}$. Das ist $" + rest + "$ ($" + len + "$ Stellen) mit $" + lo + "$ Nullen dahinter: $" + r + "$ Stellen." }),
    { k: "stellenzahl", A, B });
  } };

  P1.periodenintegral = { jahr: true, make(G) {
    const T = G.pick([3, 4, 5, 6, 7, 8, 9, 11, 12]);
    const r = Y % T, q = Math.floor(Y / T);
    const I = G.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
    let K; do { K = G.int(-7, 9); } while (K === 0 || K === I || 2 * K === I);
    const right = q * I + I - K;
    return probe(zahlen({ G, label: "Paper 1 · Integrale", right,
      md: "The function $f$ is defined for all real $x$ and satisfies $f(x + " + T + ") = f(x)$ for all $x$. It is given that\n\n$$\\int_0^{" + T + "} f(x)\\,dx = " + I + " \\qquad\\text{and}\\qquad \\int_{" + r + "}^{" + T + "} f(x)\\,dx = " + K + ".$$\n\nWhat is the value of $\\displaystyle\\int_0^{" + Y + "} f(x)\\,dx$?",
      wrong: [
        [q * I + K, "Für das Reststück wurde das Integral von $" + r + "$ bis $" + T + "$ benutzt; gebraucht wird das von $0$ bis $" + r + "$."],
        [q * I, "Das Reststück der Länge $" + r + "$ nach der letzten vollen Periode fehlt."],
        [(q + 1) * I, "Die letzte Periode ist nicht vollständig: $" + Y + " = " + T + " \\cdot " + q + " + " + r + "$."],
        [(q + 1) * I + K, "Das Stück von $" + r + "$ bis $" + T + "$ gehört abgezogen, nicht addiert."],
        [q * I - K, "Von der angefangenen Periode bleibt $\\int_0^{" + T + "} - \\int_{" + r + "}^{" + T + "}$; hier fehlt der erste Teil."],
        [(q - 1) * I + I - K, "Eine volle Periode zu wenig."],
        [Y * I, "$" + I + "$ ist das Integral über eine Periode der Länge $" + T + "$, nicht über ein Einheitsintervall."],
        [q * K, "Hier wurde das Teilstück statt der ganzen Periode vervielfacht."],
      ],
      near: "Teile $" + Y + "$ durch die Periode $" + T + "$ und behandle den Rest getrennt.",
      hint: "Wie oft passt die Periode in $[0, " + Y + "]$, und welches Stück bleibt? Dieses Stück steckt in den gegebenen Integralen.",
      explain: "$" + Y + " = " + q + " \\cdot " + T + " + " + r + "$: Das Integral besteht aus $" + q + "$ vollen Perioden und einem Stück, das wegen der Periodizität $\\int_0^{" + r + "} f = " + I + " - (" + K + ") = " + (I - K) + "$ ergibt. Zusammen $" + q + " \\cdot (" + I + ") + (" + (I - K) + ") = " + right + "$." }),
    { k: "periodenintegral", T, I, K });
  } };

  P1.symmetriesumme = { jahr: true, make(G) {
    const a = G.pick([4, 9, 16, 25, 36]), w = Math.sqrt(a), n = G.pick([2025, 2026, 2027, 2028, 2029]), rand = G.chance(0.4);
    const right = rand ? F(n + 1, 2) : F(n - 1, 2);
    return probe(zahlen({ G, label: "Paper 1 · Funktionen und Summen", min: 0, right,
      md: "The function $f$ is given by $f(x) = \\dfrac{" + a + "^x}{" + a + "^x + " + w + "}$ for all real $x$. What is the value of\n\n$$" + (rand ? "f(0) + " : "") + "f\\left(\\tfrac{1}{" + n + "}\\right) + f\\left(\\tfrac{2}{" + n + "}\\right) + \\dots + f\\left(\\tfrac{" + (n - 1) + "}{" + n + "}\\right)" + (rand ? " + f(1)" : "") + "\\,?$$",
      wrong: [
        [F(n, 2), "Die Anzahl der Summanden ist " + (rand ? "$" + (n + 1) + "$" : "$" + (n - 1) + "$") + ", nicht $" + n + "$."],
        [rand ? F(n - 1, 2) : F(n + 1, 2), rand ? "Auch $f(0)$ und $f(1)$ bilden ein Paar mit Summe $1$." : "Hier sind $f(0)$ und $f(1)$ mitgezählt; sie stehen nicht in der Summe."],
        [rand ? n + 1 : n - 1, "Jedes Paar hat die Summe $1$, nicht jeder einzelne Summand."],
        [n, "Weder die Anzahl der Summanden noch die Summe pro Paar ist getroffen."],
        [F(n - 2, 2), "Ein Summand zu wenig; bei ungerader Anzahl steht in der Mitte $f\\left(\\frac12\\right) = \\frac12$."],
        [F(n + 2, 2), "Ein Summand zu viel."],
        [1, "Das ist nur die Summe eines Paares $f(x) + f(1 - x)$."],
        [F(1, 2), "Das ist nur $f\\left(\\frac12\\right)$."],
      ],
      near: "Zähle die Summanden und bilde Paare $f(x) + f(1 - x)$.",
      hint: "Berechne $f(x) + f(1 - x)$ allgemein.",
      explain: "Mit $" + a + "^{1 - x} = \\frac{" + a + "}{" + a + "^x}$ wird $f(1 - x) = \\frac{" + a + "}{" + a + " + " + w + " \\cdot " + a + "^x} = \\frac{" + w + "}{" + w + " + " + a + "^x}$, also $f(x) + f(1 - x) = 1$. Die Summe hat $" + (rand ? n + 1 : n - 1) + "$ Summanden; vorwärts und rückwärts geschrieben und addiert ergibt sie $" + (rand ? n + 1 : n - 1) + "$, sie selbst ist die Hälfte: $" + right.t + "$." }),
    { k: "symmetriesumme", a, n, rand });
  } };

  P1.produkt = { jahr: true, make(G) {
    const n = G.pick([2025, 2026, 2027, 2028, 2029]), art = G.pick(["quadrat", "quadrat", "doppel"]), m = art === "doppel" ? 2 : G.int(2, 7);
    const right = art === "quadrat" ? F((m - 1) * (n + 1), m * n) : F(n + 2, 3 * n);
    const faktor = (k) => (art === "quadrat" ? "\\left(1 - \\frac{1}{" + k + "^2}\\right)" : "\\left(1 - \\frac{2}{" + k + " \\cdot " + (k + 1) + "}\\right)");
    return probe(zahlen({ G, label: "Paper 1 · Produkte", min: 0, right,
      md: "What is the value of the product\n\n$$" + faktor(m) + faktor(m + 1) + faktor(m + 2) + " \\cdots " + faktor(n) + "\\,?$$",
      wrong: art === "quadrat" ? [
        [F(m - 1, m), "Das ist der Wert, dem sich das Produkt nähert; das obere Ende $\\frac{" + (n + 1) + "}{" + n + "}$ fehlt."],
        [F(n + 1, n), "Das untere Ende des Teleskops, der Faktor $\\frac{" + (m - 1) + "}{" + m + "}$, fehlt."],
        [F(m - 1, n), "Nur die Faktoren $\\frac{k - 1}{k}$ wurden multipliziert; $\\frac{k + 1}{k}$ gehört auch dazu."],
        [F((m - 1) * n, m * (n + 1)), "Am oberen Ende sind Zähler und Nenner vertauscht: Übrig bleibt $\\frac{" + (n + 1) + "}{" + n + "}$."],
        [F(m * n, (m - 1) * (n + 1)), "Kehrwert: Jeder Faktor ist kleiner als $1$, das Produkt also auch."],
        [F((m - 1) * (n - 1), m * n), "Das letzte Teleskopglied ist $\\frac{" + n + " + 1}{" + n + "}$, nicht $\\frac{" + n + " - 1}{" + n + "}$."],
        [F(n + 1, m * n), m === 2 ? "Der Zähler am unteren Ende stimmt nicht." : "Am unteren Ende bleibt $\\frac{" + (m - 1) + "}{" + m + "}$, nicht $\\frac{1}{" + m + "}$."],
        [F(1, n), "Hier wurde $1 - \\frac{1}{k}$ statt $1 - \\frac{1}{k^2}$ gerechnet."],
        [F(m, m + 1), "Das untere Ende ist um eins verschoben."],
        [F(m * (n + 1), (m + 1) * n), "Das untere Ende ist um eins verschoben: Der erste Faktor hat $k = " + m + "$."],
      ] : [
        [F(1, 3), "Das ist der Wert, dem sich das Produkt nähert; das obere Ende $\\frac{" + (n + 2) + "}{" + n + "}$ fehlt."],
        [F(n + 2, n), "Das untere Ende $\\frac13$ fehlt."],
        [F(1, n), "Nur die Faktoren $\\frac{k - 1}{k}$ wurden multipliziert."],
        [F(n + 1, 3 * n), "Am oberen Ende bleibt $n + 2$ stehen, nicht $n + 1$."],
        [F(n + 1, 2 * n), "Das wäre das Produkt der Faktoren $1 - \\frac{1}{k^2}$."],
        [F(n + 2, 2 * n), "Am unteren Ende bleibt vom Faktor $\\frac{k + 2}{k + 1}$ der Nenner $3$."],
        [F(n, 3 * (n + 2)), "Am oberen Ende sind Zähler und Nenner vertauscht."],
        [F(2, 3), "Das ist nur der erste Faktor."],
      ],
      near: "Zerlege jeden Faktor in zwei Brüche und kürze der Reihe nach.",
      hint: "Schreibe jeden Faktor als einen Bruch und zerlege den Zähler in zwei Klammern.",
      explain: art === "quadrat"
        ? "$1 - \\frac{1}{k^2} = \\frac{(k - 1)(k + 1)}{k \\cdot k}$. Das Produkt zerfällt in zwei Teleskope: $\\prod \\frac{k - 1}{k} = \\frac{" + (m - 1) + "}{" + n + "}$ und $\\prod \\frac{k + 1}{k} = \\frac{" + (n + 1) + "}{" + m + "}$. Zusammen $\\frac{" + (m - 1) + " \\cdot " + (n + 1) + "}{" + m + " \\cdot " + n + "} = " + right.t + "$."
        : "$1 - \\frac{2}{k(k + 1)} = \\frac{k^2 + k - 2}{k(k + 1)} = \\frac{(k - 1)(k + 2)}{k(k + 1)}$. Zwei Teleskope: $\\prod \\frac{k - 1}{k} = \\frac{1}{" + n + "}$ und $\\prod \\frac{k + 2}{k + 1} = \\frac{" + (n + 2) + "}{3}$. Zusammen $\\frac{" + (n + 2) + "}{3 \\cdot " + n + "} = " + right.t + "$." }),
    { k: "produkt", art, m, n });
  } };

  P1.sinussumme = { jahr: true, make(G) {
    const m = G.pick([3, 4, 6]), n = G.pick([2025, 2026, 2027, 2029, 2030]), sin = G.chance(0.5);
    const viertel = { 3: [3, 3, 0], 4: [2, 4, 2, 0], 6: [1, 3, 4, 3, 1, 0] }[m];     // 4 sin^2(k pi/m), k = 1 … m
    const wert = (k) => (sin ? viertel[(k - 1) % m] : 4 - viertel[(k - 1) % m]);
    const bis = (z) => { let s = 0; for (let k = 1; k <= z; k++) s += wert(k); return s; };
    const S = bis(n), per = bis(m), q = Math.floor(n / m), r = n % m, right = F(S, 4);
    const f = sin ? "\\sin^2" : "\\cos^2";
    return probe(zahlen({ G, label: "Paper 1 · Trigonometrie", min: 0, right,
      md: "What is the value of\n\n$$" + f + "\\left(\\frac{\\pi}{" + m + "}\\right) + " + f + "\\left(\\frac{2\\pi}{" + m + "}\\right) + " + f + "\\left(\\frac{3\\pi}{" + m + "}\\right) + \\dots + " + f + "\\left(\\frac{" + n + "\\pi}{" + m + "}\\right)\\,?$$",
      wrong: [
        [F(4 * n - S, 4), "Das ist die Summe der " + (sin ? "Kosinus" : "Sinus") + "quadrate; beide Summen ergeben zusammen $" + n + "$."],
        [F(n, 2), r === 1 ? "Der Mittelwert $\\frac12$ gilt nur über volle Perioden; am Ende bleibt ein Summand übrig." : "Der Mittelwert $\\frac12$ gilt nur über volle Perioden; am Ende bleiben $" + r + "$ Summanden übrig."],
        [F(per * q, 4), (r === 1 ? "Der letzte Summand" : "Die letzten $" + r + "$ Summanden") + " nach den vollen Perioden fehl" + (r === 1 ? "t." : "en.")],
        [F(per * (q + 1), 4), "Die letzte Periode ist nicht vollständig."],
        [F(bis(n - 1), 4), "Der letzte Summand fehlt."],
        [F(bis(n + 1), 4), "Ein Summand zu viel."],
        [F(per, 4), "Das ist nur die Summe über eine Periode."],
        [F(2 * per * q, 4), "Das Quadrat hat die Periode $\\pi$, nicht $2\\pi$; hier ist alles doppelt gezählt."],
      ],
      near: "Schreibe die Werte einer Periode einzeln auf und addiere sie noch einmal.",
      hint: "Das Quadrat wiederholt sich schon nach $\\pi$, also nach $" + m + "$ Summanden. Wie groß ist die Summe einer Periode?",
      explain: "$" + f + "$ hat die Periode $\\pi$, die Summanden wiederholen sich nach $" + m + "$ Stück: $" + Array.from({ length: m }, (_, i) => F(wert(i + 1), 4).t).join(",\\ ") + "$, Summe $" + F(per, 4).t + "$. $" + n + " = " + mitRest(m, q, r) + "$: $" + q + "$ volle Perioden geben $" + F(per * q, 4).t + "$" + (r ? ", " + (r === 1 ? "der letzte Summand" : "die restlichen $" + r + "$ Summanden") + " $" + F(S - per * q, 4).t + "$. Zusammen $" + right.t + "$." : " und es bleibt kein Rest.") }),
    { k: "sinussumme", m, n, sin });
  } };

  P1.aufeinander = { jahr: true, make(G) {
    const n = G.pick([2027, 2025, 2028, 2030, 2023, 2016, 2021, 2024, 2035, 2040, 2026, 2032, 2010]);
    let u = n; while (u % 2 === 0) u /= 2;
    const odd = teiler(u), r = odd - 1;
    const bsp = (() => { for (let k = 2; k * (k + 1) / 2 <= n; k++) { const s = n - (k * (k - 1)) / 2; if (s % k === 0) return [s / k, k]; } return null; })();
    return probe(zahlen({ G, label: "Paper 1 · Reihen und Teiler", min: 0, right: r,
      md: "In how many different ways can $" + n + "$ be written as a sum of **two or more** consecutive positive integers?",
      wrong: [
        [odd, "Hier ist $" + n + "$ selbst als Summe mit einem einzigen Summanden mitgezählt."],
        [teiler(n), "Das sind alle Teiler von $" + n + "$; nur die ungeraden zählen."],
        [teiler(n) - 1, "Gerade Teiler führen auf keine weitere Darstellung: Die Faktoren $k$ und $2a + k - 1$ haben verschiedene Parität."],
        [2 * odd, "Von jedem Faktorpaar von $" + 2 * n + "$ ist nur eine Reihenfolge möglich, denn $k < 2a + k - 1$."],
        [0, "Es gibt Darstellungen: Nur Zweierpotenzen haben keine."],
        [2 * r, "Auch die Darstellungen mit negativen Zahlen sind mitgezählt."],
        [r + 2, "Zu viele; zähle die ungeraden Teiler von $" + n + "$ einzeln."],
      ],
      near: "Schreibe die Summe von $k$ Zahlen ab $a$ als $\\frac{k(2a + k - 1)}{2}$ und zähle die passenden Faktorpaare.",
      hint: "Die Summe von $k$ Zahlen ab $a$ ist $\\frac{k(2a + k - 1)}{2}$. Was gilt für die Parität der beiden Faktoren?",
      explain: "Für $k$ Zahlen ab $a$: $k(2a + k - 1) = " + 2 * n + "$. Genau einer der beiden Faktoren ist ungerade, und $k$ ist der kleinere. Jeder **ungerade** Teiler von $" + n + " = " + ftxt(n) + "$ gibt deshalb genau eine Darstellung; das sind $" + odd + "$. Der Fall $k = 1$ ist $" + n + "$ selbst und zählt nicht: $" + r + "$." + (bsp ? " Beispiel: $" + bsp[1] + "$ Zahlen ab $" + bsp[0] + "$." : "") }),
    { k: "aufeinander", n });
  } };

  P1.teilerzahl = { jahr: true, leicht: true, make(G) {
    const n = G.pick([2027, 2027, 1000, 500, 1500, 1700, 900]);
    const prim = []; for (let p = 2; p < 60; p++) if (faktoren(p).length === 1 && faktoren(p)[0][1] === 1) prim.push(p);
    const w = Math.floor(Math.sqrt(n)), zaehl = { drei: prim.filter((p) => p * p <= n).length, ungerade: w, "fünf": prim.filter((p) => p ** 4 <= n).length };
    const art = G.pick(["drei", "ungerade", "drei"]);
    const text = { drei: "exactly three positive factors", ungerade: "an odd number of positive factors" };
    let vier = 0; for (let k = 1; k <= n; k++) if (teiler(k) === 4) vier++;
    return probe(zahlen({ G, label: "Paper 1 · Teileranzahl", min: 0, right: zaehl[art],
      md: "How many of the integers from $1$ to $" + n + "$ inclusive have " + text[art] + "?",
      wrong: [
        art === "drei" ? [w, "Das sind alle Quadratzahlen. Drei Teiler hat nur das Quadrat einer **Primzahl**."] : [zaehl.drei, "Das zählt nur Quadrate von Primzahlen; jede Quadratzahl hat eine ungerade Anzahl von Teilern."],
        [art === "drei" ? zaehl.drei + 1 : w - 1, art === "drei" ? "Die $1$ hat nur einen Teiler und ist keine Primzahl." : "Auch die $1$ zählt: Sie hat genau einen Teiler."],
        [Math.floor(Math.cbrt(n)), "Das sind die Kubikzahlen; eine Kubikzahl $p^3$ hat vier Teiler."],
        [w - zaehl.drei, "Das sind die Quadratzahlen, deren Wurzel keine Primzahl ist."],
        [w + 1, "$" + (w + 1) + "^2 = " + (w + 1) ** 2 + "$ liegt schon über $" + n + "$."],
        [vier, "Das sind die Zahlen mit genau vier Teilern."],
        [zaehl["fünf"], "Das sind die Zahlen mit genau fünf Teilern ($p^4$)."],
        [Math.floor(n / 2), "Eine ungerade Zahl hat nicht automatisch eine ungerade Anzahl von Teilern."],
      ],
      near: "Zähle die Wurzeln einzeln auf: Es geht um alle passenden Zahlen bis $\\sqrt{" + n + "}$.",
      hint: "Teiler treten in Paaren $d \\cdot \\frac{n}{d}$ auf. Wann fällt ein Paar zusammen?",
      explain: "Teiler bilden Paare $d$ und $\\frac{n}{d}$; nur bei Quadratzahlen fällt ein Paar zusammen, also ist die Anzahl genau dann ungerade. " + (art === "drei"
        ? "Genau drei Teiler $1, p, p^2$ gibt es nur bei Quadraten von Primzahlen. Primzahlen bis $\\lfloor\\sqrt{" + n + "}\\rfloor = " + w + "$: $" + prim.filter((p) => p * p <= n).join(", ") + "$, das sind $" + zaehl.drei + "$."
        : "Quadratzahlen bis $" + n + "$: $1^2$ bis $" + w + "^2 = " + w * w + "$, also $" + w + "$.") }),
    { k: "teilerzahl", n, art });
  } };

  // ================================================================== Paper 1: übrige Themen

  P1.flaechenteilung = { make(G) {
    const [p, q] = G.pick([[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5]]), a = G.int(2, 12);
    const right = F(a * (q - p), q), P3 = p ** 3, Q3 = q ** 3;
    return probe(zahlen({ G, label: "Paper 1 · Flächen", min: 0, right,
      md: "The region bounded by the curve $y = x(" + a + " - x)$ and the $x$-axis is divided into two parts by the line $y = mx$, where $0 < m < " + a + "$. The part **above** the line has $\\dfrac{" + P3 + "}{" + Q3 + "}$ of the area of the whole region. What is the value of $m$?",
      wrong: [
        [F(a * p, q), "Das ist die $x$-Koordinate des Schnittpunkts, $" + a + " - m$, nicht $m$."],
        [F(a * P3, Q3), "Flächen dieser Form wachsen mit der dritten Potenz der Breite, nicht linear."],
        [F(a * (Q3 - P3), Q3), "Hier wurde das Flächenverhältnis direkt auf $m$ übertragen; erst die dritte Wurzel gibt das Längenverhältnis."],
        [F(a * (q * q - p * p), q * q), "Hier wurde mit der zweiten Potenz gerechnet; die Fläche ist $\\frac{(" + a + " - m)^3}{6}$."],
        [F(a, 2), "Eine Gerade mit der halben Steigung lässt oben genau ein Achtel der Fläche."],
        [F(a * a * (q - p), q * 2), "$m$ ist die Steigung am Ursprung und liegt unter $" + a + "$."],
        [F(a * (q - p), 2 * q), "Prüfe mit der Formel $\\frac{(" + a + " - m)^3}{6}$ für den oberen Teil."],
        [F(a * (q - p), q + p), "Das Verhältnis bezieht sich auf die ganze Fläche, nicht auf den anderen Teil."],
        [F(a * p * p, q * q), "Hier steht das Quadrat des Längenverhältnisses statt $1$ minus Längenverhältnis."],
        [a, "Bei $m = " + a + "$ wäre die Gerade die Tangente im Ursprung, oben bliebe nichts."],
      ],
      near: "Bestimme die Fläche zwischen Kurve und Gerade als $\\frac{(" + a + " - m)^3}{6}$ und vergleiche.",
      hint: "Kurve und Gerade schneiden sich bei $x = 0$ und $x = " + a + " - m$. Welche Form hat die Differenz der beiden Funktionen?",
      explain: "Schnittstellen: $x(" + a + " - x) = mx$ gibt $x = 0$ und $x = " + a + " - m$. Zwischen Kurve und Gerade liegt $\\int_0^{" + a + " - m} x(" + a + " - m - x)\\,dx = \\frac{(" + a + " - m)^3}{6}$; die ganze Fläche ist $\\frac{" + a + "^3}{6}$. Also $\\left(\\frac{" + a + " - m}{" + a + "}\\right)^3 = \\frac{" + P3 + "}{" + Q3 + "}$, das Längenverhältnis ist $\\frac{" + p + "}{" + q + "}$ und $m = " + a + " \\cdot \\left(1 - \\frac{" + p + "}{" + q + "}\\right) = " + right.t + "$." }),
    { k: "flaechenteilung", a, p, q });
  } };

  P1.sinkcosm = { make(G) {
    let k, m; do { k = G.int(2, 6); m = G.int(1, 5); } while (k === m);
    const s = k + m, d = Math.abs(k - m), set = new Set();
    const key = (z, n) => { const r = ((z % n) + n) % n, g = gcd(r, n); return r / g + "/" + n / g; };
    for (let i = 0; i < s; i++) set.add(key(1 + 4 * i, 4 * s));
    let zwei = 0;
    for (let i = 0; i < d; i++) { const t = key(k > m ? 1 + 4 * i : -1 - 4 * i, 4 * d); if (!set.has(t)) zwei++; set.add(t); }
    const r = set.size, doppelt = s + d - r;
    const kx = (c) => (c === 1 ? "x" : c + "x");
    return probe(zahlen({ G, label: "Paper 1 · Trigonometrie", min: 0, right: r,
      md: "How many solutions does the equation\n\n$$\\sin " + kx(k) + " = \\cos " + kx(m) + "$$\n\nhave in the interval $0 \\le x \\le 2\\pi$?",
      wrong: [
        [s, "Das ist nur die Familie $" + kx(k) + " = \\frac{\\pi}{2} - " + kx(m) + " + 2\\pi n$; die zweite Familie fehlt."],
        [d, "Das ist nur die Familie $" + kx(k) + " = \\frac{\\pi}{2} + " + kx(m) + " + 2\\pi n$; die erste fehlt."],
        doppelt ? [s + d, "$" + doppelt + "$ Lösungen gehören zu beiden Familien und wurden doppelt gezählt."] : [s + d - 1, "Die beiden Familien haben hier keine gemeinsame Lösung."],
        [2 * k + 2 * m, "Nullstellen der einzelnen Funktionen sind keine Schnittstellen."],
        [2 * k * m, "Die Koeffizienten werden nicht multipliziert; die Perioden folgen aus Summe und Differenz."],
        [2 * r, "Das Intervall ist nur eine Periode von $2\\pi$ lang."],
        [r + 1, "Prüfe die Ränder: Bei $x = 0$ steht links $0$ und rechts $1$."],
        [r - 1, "Eine Lösung fehlt; schreibe beide Familien mit allen $n$ auf."],
      ],
      near: "Schreibe beide Lösungsfamilien mit allen ganzzahligen $n$ im Intervall auf und streiche Doppelte.",
      hint: "Schreibe $\\cos " + kx(m) + " = \\sin\\left(\\frac{\\pi}{2} - " + kx(m) + "\\right)$. Wann haben zwei Winkel denselben Sinus?",
      explain: "$\\sin " + kx(k) + " = \\sin\\left(\\frac{\\pi}{2} - " + kx(m) + "\\right)$ heißt: Winkel gleich oder zusammen $\\pi$ (jeweils bis auf $2\\pi n$). Erste Familie: $" + s + "x = \\frac{\\pi}{2} + 2\\pi n$, also $" + s + "$ Lösungen. Zweite: $" + (k > m ? "" : "-") + (d === 1 ? "" : d) + "x = \\frac{\\pi}{2} + 2\\pi n$, also $" + d + "$. " + (doppelt ? "$" + doppelt + "$ davon stehen in beiden Listen" : "Keine steht in beiden Listen") + ": $" + s + " + " + d + (doppelt ? " - " + doppelt : "") + " = " + r + "$." }),
    { k: "sinkcosm", kk: k, m });
  } };

  P1.exponenteins = { make(G) {
    const r1 = G.int(-3, 3), r2 = r1 + 3;
    let s1, s2; do { s1 = G.int(-4, 6); s2 = G.int(-4, 7); } while (s1 >= s2);
    const b1 = -(r1 + r2), c1 = r1 * r2 + 1, b2 = -(s1 + s2), c2 = s1 * s2;
    const ex = (x) => (x - s1) * (x - s2);
    const eins = [r1, r2], null0 = [s1, s2], minus = [r1 + 1, r1 + 2], gerade = minus.filter((x) => Math.abs(ex(x)) % 2 === 0);
    const alle = [...new Set([...eins, ...null0, ...gerade])].sort((x, y) => x - y), r = alle.length;
    const ohneMinus = new Set([...eins, ...null0]).size, mitMinus = new Set([...eins, ...null0, ...minus]).size;
    const nurNeu = gerade.filter((x) => !eins.includes(x) && !null0.includes(x));
    const doppelt = null0.filter((x) => eins.includes(x) || gerade.includes(x));
    return probe(zahlen({ G, label: "Paper 1 · Potenzgleichungen", min: 0, max: 9, right: r,
      md: "How many real numbers $x$ satisfy\n\n$$\\left(" + quad(b1, c1) + "\\right)^{" + quad(b2, c2) + "} = 1\\,?$$",
      wrong: [
        [ohneMinus, "Der Fall Basis $-1$ mit geradem Exponenten wurde übersehen."],
        [mitMinus, "Bei Basis $-1$ muss der Exponent gerade sein; das stimmt nicht für beide Stellen."],
        [2, "Es gibt drei Fälle: Exponent $0$, Basis $1$ und Basis $-1$ mit geradem Exponenten."],
        [eins.length + null0.length + gerade.length, "Eine Lösung erfüllt zwei Fälle zugleich und darf nur einmal zählen."],
        [1, "Schon der Exponent allein hat zwei Nullstellen."],
      ],
      near: "Gehe die drei Fälle einzeln durch: Exponent $0$ (Basis nicht $0$), Basis $1$, Basis $-1$ mit geradem Exponenten.",
      hint: "Eine Potenz ist in drei Fällen gleich $1$. Welche sind das?",
      explain: "**Exponent $0$:** $" + quad(b2, c2) + " = 0$ gibt $x = " + s1 + "$ und $x = " + s2 + "$ (die Basis ist dort nicht $0$). **Basis $1$:** $" + quad(b1, c1 - 1) + " = 0$ gibt $x = " + r1 + "$ und $x = " + r2 + "$. **Basis $-1$:** $" + quad(b1, c1 + 1) + " = 0$ gibt $x = " + (r1 + 1) + "$ (Exponent $" + ex(r1 + 1) + "$) und $x = " + (r1 + 2) + "$ (Exponent $" + ex(r1 + 2) + "$); " + (gerade.length === 2 ? "beide Exponenten sind gerade." : gerade.length === 1 ? "nur bei $x = " + gerade[0] + "$ ist der Exponent gerade." : "beide Exponenten sind ungerade, das ergibt $-1$.") + " Verschiedene Lösungen: $" + alle.join(", ") + "$, also $" + r + "$." + (nurNeu.length ? " **Falle:** den dritten Fall vergessen." : doppelt.length ? " **Falle:** doppelte Lösungen zweimal zählen." : "") }),
    { k: "exponenteins", r1, s1, s2 });
  } };

  P1.dreikreise = { make(G) {
    let p, q; do { p = G.int(1, 6); q = G.int(1, 6); } while (p >= q);
    const right = F((p * q) ** 2, (p + q) ** 2), R = p * p, S = q * q;
    return probe(zahlen({ G, label: "Paper 1 · Kreise", min: 0, right,
      md: "Two circles with radii $" + R + "$ and $" + S + "$ touch each other externally, and both touch a straight line $L$ from the same side. A third, smaller circle lies in the gap between them: it touches $L$ and touches both circles externally. What is the radius of the third circle?",
      wrong: [
        [F(p * q, p + q), "Das ist $\\sqrt{r}$; am Ende muss noch quadriert werden."],
        [F(R * S, R + S), "Hier wurde $\\frac1r = \\frac1{" + R + "} + \\frac1{" + S + "}$ angesetzt; die Beziehung gilt für die Kehrwerte der **Wurzeln**."],
        [F((p * q) ** 2, (q - p) ** 2), "Das ist der größere Kreis, der $L$ und beide Kreise von außen berührt, aber nicht in der Lücke liegt."],
        [F(R * S, (R + S) * (R + S)), "Quadriert wurden die Radien statt ihrer Wurzeln."],
        [F(p * q, 4), "Vergleiche die waagrechten Abstände der Berührpunkte: $2\\sqrt{" + R + "r} + 2\\sqrt{" + S + "r} = 2\\sqrt{" + R + " \\cdot " + S + "}$."],
        [F(R, 2), "Der Radius hängt von beiden Kreisen ab, nicht nur vom kleineren."],
        [F(R, 4), "Das wäre das Ergebnis, wenn beide Kreise den Radius $" + R + "$ hätten."],
        [F(p * q, 2 * (p + q)), "Vergleiche die waagrechten Abstände der Berührpunkte auf $L$."],
        [F(S - R, 2), "Die Differenz der Radien spielt nur in der Höhe eine Rolle."],
      ],
      near: "Der waagrechte Abstand der Berührpunkte zweier Kreise mit Radien $a$ und $b$ ist $2\\sqrt{ab}$.",
      hint: "Wie weit liegen die Berührpunkte zweier sich berührender Kreise auf $L$ auseinander? Nimm Pythagoras.",
      explain: "Berühren sich Kreise mit Radien $a$, $b$ und beide $L$, so ist der Abstand $x$ ihrer Berührpunkte auf $L$: $x^2 = (a + b)^2 - (a - b)^2 = 4ab$, also $x = 2\\sqrt{ab}$. Der dritte Kreis teilt den Abstand der großen: $2\\sqrt{" + R + "r} + 2\\sqrt{" + S + "r} = 2\\sqrt{" + R + " \\cdot " + S + "}$, also $" + (p + q) + "\\sqrt{r} = " + p * q + "$ und $r = \\left(\\frac{" + p * q + "}{" + (p + q) + "}\\right)^2 = " + right.t + "$." }),
    { k: "dreikreise", R, S });
  } };

  P1.gleichefarbe = { leicht: true, make(G) {
    const d = G.int(3, 9), n = d * d, r = (n + d) / 2, b = (n - d) / 2, frage = G.pick(["total", "red", "blue"]);
    const right = { total: n, red: r, blue: b }[frage];
    const text = { total: "How many counters are there in the bag altogether?", red: "How many red counters are there in the bag?", blue: "How many blue counters are there in the bag?" };
    return probe(zahlen({ G, label: "Paper 1 · Wahrscheinlichkeit", min: 1, right,
      md: "A bag contains only red and blue counters, with $" + d + "$ more red counters than blue counters. Two counters are taken at random without replacement. The probability that they have **different** colours is exactly $\\dfrac{1}{2}$.\n\n" + text[frage],
      wrong: [
        [frage === "total" ? r : n, frage === "total" ? "Das ist nur die Anzahl der roten Steine." : "Das ist die Gesamtzahl der Steine."],
        [frage === "blue" ? r : b, frage === "blue" ? "Das ist die Anzahl der roten Steine." : "Das ist die Anzahl der blauen Steine."],
        [2 * d, "Gleich viele von jeder Farbe gäbe es nur beim Ziehen mit Zurücklegen; hier unterscheiden sich die Anzahlen um $" + d + "$."],
        [d * (d + 1), "Aus der Bedingung folgt $(r - b)^2 = r + b$; hier wurde $r$ doppelt gezählt."],
        [n + 1, "Prüfe $4rb = n(n - 1)$ mit dieser Gesamtzahl."],
        [n - 1, "Hier steht $n - 1$, die Anzahl nach dem ersten Zug."],
        [d * d * 2, "$(r - b)^2$ ist gleich der Gesamtzahl, nicht ihrer Hälfte."],
        [d * (d - 1), "Das ist die doppelte Anzahl der blauen Steine."],
      ],
      near: "Setze die Anzahlen in $\\frac{2rb}{n(n - 1)}$ ein; es muss $\\frac12$ herauskommen.",
      hint: "Setze $r$ und $b$ an und schreibe $4rb$ mit $(r + b)^2$ und $(r - b)^2$.",
      explain: "Mit $n = r + b$: $\\frac{2rb}{n(n - 1)} = \\frac12$, also $4rb = n^2 - n$. Weil $4rb = (r + b)^2 - (r - b)^2 = n^2 - " + d + "^2$ ist, folgt $n = " + d + "^2 = " + n + "$. Rot: $\\frac{" + n + " + " + d + "}{2} = " + r + "$, blau: $" + b + "$. Probe: $\\frac{2 \\cdot " + r + " \\cdot " + b + "}{" + n + " \\cdot " + (n - 1) + "} = \\frac12$." }),
    { k: "gleichefarbe", d, frage });
  } };

  P1.logsubst = { leicht: true, make(G) {
    const a = G.pick([2, 3, 4, 5]);
    let t1, t2; do { t1 = G.int(-2, a > 3 ? 2 : 3); t2 = G.int(1, a > 3 ? 3 : 5); } while (t1 >= t2 || t1 === 0 || t1 + t2 === 0);
    const p = t1 * t2, q = t1 + t2, produkt = G.chance(0.55);
    const pw = (e) => (e >= 0 ? F(a ** e, 1) : F(1, a ** -e));
    const plus = (x, y) => F(x.p * y.q + y.p * x.q, x.q * y.q);
    const right = produkt ? pw(q) : plus(pw(t1), pw(t2));
    return probe(zahlen({ G, label: "Paper 1 · Logarithmen", min: 0, right,
      md: "What is the " + (produkt ? "product" : "sum") + " of all real solutions of\n\n$$\\log_{" + a + "} x " + (p < 0 ? "- " + (p === -1 ? "" : -p) : "+ " + (p === 1 ? "" : p)) + "\\log_x " + a + " = " + q + "\\,?$$",
      wrong: [
        [produkt ? plus(pw(t1), pw(t2)) : pw(q), produkt ? "Das ist die Summe der beiden Lösungen." : "Das ist das Produkt der beiden Lösungen."],
        [Math.abs(p) < 6 ? pw(p) : null, "Hier wurde $" + a + "$ mit dem Produkt der beiden Werte von $\\log_{" + a + "} x$ potenziert."],
        [pw(t2), "Das ist nur eine der beiden Lösungen."],
        [pw(t1), "Das ist nur eine der beiden Lösungen."],
        [q, "Das ist die Summe der Werte von $t = \\log_{" + a + "} x$, nicht die der Lösungen $x$."],
        [p, "Das ist das Produkt der Werte von $t = \\log_{" + a + "} x$."],
        [a * q, "$x = " + a + "^t$, nicht $" + a + "t$."],
        [pw(q + 1), "Ein Faktor $" + a + "$ zu viel."],
        [pw(q - 1), "Ein Faktor $" + a + "$ zu wenig."],
        [a * a + 1, "Rechne beide Lösungen $x = " + a + "^t$ einzeln aus."],
      ],
      near: "Setze $t = \\log_{" + a + "} x$, löse die quadratische Gleichung und rechne beide $x$ zurück.",
      hint: "Es ist $\\log_x " + a + " = \\frac{1}{\\log_{" + a + "} x}$. Ersetze.",
      explain: "Mit $t = \\log_{" + a + "} x$ und $\\log_x " + a + " = \\frac1t$ wird daraus $t^2 " + sgn(-q).replace(/^([+-]) 1$/, "$1 ") + "t " + sgn(p) + " = 0$, also $t = " + t1 + "$ oder $t = " + t2 + "$. Die Lösungen sind $x = " + pw(t1).t + "$ und $x = " + pw(t2).t + "$. " + (produkt ? "Produkt: $" + a + "^{" + t1 + " + " + t2 + "} = " + right.t + "$; dafür genügt schon die Summe der $t$-Werte nach Vieta." : "Summe: $" + right.t + "$.") }),
    { k: "logsubst", a, p, q, produkt });
  } };

  // Bedingungen an dreistellige Zahlen; jede zählt ein Fehlgriff für die anderen
  const DREI = [
    { en: "have a middle digit equal to the sum of the other two digits", de: "mittlere Ziffer gleich der Summe der äußeren", fn: (a, b, c) => b === a + c, weg: "Erste Ziffer $a \\ge 1$, letzte $c \\ge 0$ mit $a + c \\le 9$: für $a = 1, \\dots, 9$ sind es $10 - a$ Möglichkeiten, zusammen $9 + 8 + \\dots + 1 = 45$." },
    { en: "have a middle digit that is greater than both other digits", de: "mittlere Ziffer größer als beide äußeren", fn: (a, b, c) => b > a && b > c, weg: "Ist die Mitte $m$, dann hat die erste Ziffer $m - 1$ Möglichkeiten (nicht $0$) und die letzte $m$. Summe $\\sum_{m=1}^{9} m(m - 1) = 285 - 45 = 240$." },
    { en: "have a middle digit that is smaller than both other digits", de: "mittlere Ziffer kleiner als beide äußeren", fn: (a, b, c) => b < a && b < c, weg: "Ist die Mitte $m$, dann haben beide äußeren Ziffern $9 - m$ Möglichkeiten. Summe $9^2 + 8^2 + \\dots + 1^2 = 285$." },
    { en: "have digits that are strictly increasing from left to right", de: "Ziffern streng steigend", fn: (a, b, c) => a < b && b < c, weg: "Jede Auswahl von drei Ziffern aus $1$ bis $9$ lässt sich auf genau eine Weise anordnen (die $0$ scheidet aus): $\\binom{9}{3} = 84$." },
    { en: "have digits that are strictly decreasing from left to right", de: "Ziffern streng fallend", fn: (a, b, c) => a > b && b > c, weg: "Jede Auswahl von drei der zehn Ziffern gibt genau eine fallende Zahl; die $0$ stünde hinten und ist erlaubt: $\\binom{10}{3} = 120$." },
    { en: "contain the digit $7$ at least once", de: "mindestens eine Sieben", fn: (a, b, c) => a === 7 || b === 7 || c === 7, weg: "Über das Gegenteil: Ohne Sieben gibt es $8 \\cdot 9 \\cdot 9 = 648$ Zahlen, also $900 - 648 = 252$." },
    { en: "have exactly two equal digits", de: "genau zwei gleiche Ziffern", fn: (a, b, c) => new Set([a, b, c]).size === 2, weg: "Über das Gegenteil: $9 \\cdot 9 \\cdot 8 = 648$ Zahlen haben lauter verschiedene Ziffern, $9$ haben drei gleiche. $900 - 648 - 9 = 243$." },
    { en: "have an odd product of digits", de: "Produkt der Ziffern ungerade", fn: (a, b, c) => (a * b * c) % 2 === 1, weg: "Jede Ziffer muss ungerade sein: $5 \\cdot 5 \\cdot 5 = 125$." },
    { en: "have a product of digits that is even and not zero", de: "Produkt der Ziffern gerade und nicht null", fn: (a, b, c) => a * b * c > 0 && (a * b * c) % 2 === 0, weg: "Ohne Null gibt es $9^3 = 729$ Zahlen, davon $5^3 = 125$ mit ungeradem Produkt: $729 - 125 = 604$." },
    { en: "have three different digits, all of them odd", de: "drei verschiedene ungerade Ziffern", fn: (a, b, c) => a % 2 && b % 2 && c % 2 && new Set([a, b, c]).size === 3, weg: "Fünf ungerade Ziffern, ohne Wiederholung: $5 \\cdot 4 \\cdot 3 = 60$." },
    { en: "are unchanged when their digits are reversed", de: "Spiegelzahlen", fn: (a, b, c) => a === c, weg: "Erste und letzte Ziffer sind gleich ($9$ Möglichkeiten), die Mitte ist frei ($10$): $90$." },
  ];
  DREI.forEach((d) => { d.n = 0; for (let z = 100; z < 1000; z++) if (d.fn(Math.floor(z / 100), Math.floor(z / 10) % 10, z % 10)) d.n++; });
  P1.dreistellig = { leicht: true, make(G) {
    const d = G.pick(DREI);
    const others = G.shuffle(DREI.filter((x) => x !== d && x.n !== d.n));
    return probe(zahlen({ G, label: "Paper 1 · Abzählen", right: d.n,
      md: "How many three-digit positive integers (from $100$ to $999$) " + d.en + "?",
      wrong: others.map((x) => [x.n, "So viele dreistellige Zahlen gibt es mit der Eigenschaft »" + x.de + "«."]),
      near: "Zähle Stelle für Stelle und beachte, dass die erste Ziffer nicht $0$ sein darf.",
      hint: "Zähle nach einer Ziffer geordnet oder über das Gegenteil. Die erste Ziffer ist nicht $0$.",
      explain: d.weg }),
    { k: "dreistellig", i: DREI.indexOf(d) });
  } };

  P1.kreisabstand = { make(G) {
    const [h, k, c] = G.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10], [4, 3, 5], [12, 5, 13], [8, 15, 17]]);
    const sh = G.sign() * h, sk = G.sign() * k;
    let r; do { r = G.int(1, 9); } while (r === c);
    const scheibe = G.chance(0.5), max = G.chance(0.45);
    const right = max ? (c + r) ** 2 : scheibe && r > c ? 0 : (c - r) ** 2;
    const kl = (v, s) => (s > 0 ? "(" + v + " - " + s + ")^2" : "(" + v + " + " + -s + ")^2");
    return probe(zahlen({ G, label: "Paper 1 · Kreise", min: 0, right,
      md: "The real numbers $x$ and $y$ satisfy\n\n$$" + kl("x", sh) + " + " + kl("y", sk) + " " + (scheibe ? "\\le" : "=") + " " + r * r + ".$$\n\nWhat is the " + (max ? "greatest" : "least") + " possible value of $x^2 + y^2$?",
      wrong: [
        max ? [(c - r) ** 2, "Das ist der Wert am nächsten Kreispunkt, nicht am entferntesten."] : [(c + r) ** 2, "Das ist der größte Wert, nicht der kleinste."],
        [max ? c + r : Math.abs(c - r), "Das ist der Abstand selbst; $x^2 + y^2$ ist sein **Quadrat**."],
        [c * c + r * r, "Abstände werden erst addiert und dann quadriert, nicht einzeln quadriert."],
        [Math.abs(c * c - r * r), "$c^2 - r^2$ ist das Quadrat der Tangentenlänge, nicht des Abstands."],
        [c * c, "Das ist der Wert im Mittelpunkt des Kreises."],
        scheibe && r > c ? [(c - r) ** 2, "Die Ungleichung meint die ganze Scheibe, und der Ursprung liegt darin."] : [0, "Der Ursprung erfüllt die Bedingung nicht."],
        [r * r, "Das ist nur das Quadrat des Radius."],
        [(c + r * r) ** 2, "Der Radius ist $" + r + "$, nicht $" + r * r + "$."],
      ],
      near: "Zeichne den Kreis und die Gerade durch Ursprung und Mittelpunkt; die gesuchten Punkte liegen darauf.",
      hint: "$x^2 + y^2$ ist das Quadrat des Abstands zum Ursprung. Wie weit ist der Mittelpunkt entfernt?",
      explain: "$x^2 + y^2$ ist das Quadrat des Abstands vom Ursprung. Mittelpunkt $(" + sh + ", " + sk + ")$ mit Abstand $\\sqrt{" + h * h + " + " + k * k + "} = " + c + "$, Radius $" + r + "$. " + (max ? "Der fernste Punkt liegt auf der Verlängerung durch den Mittelpunkt: $(" + c + " + " + r + ")^2 = " + right + "$." : scheibe && r > c ? "Wegen $" + c + " < " + r + "$ liegt der Ursprung in der Scheibe, der kleinste Wert ist $0$." : "Der nächste Punkt liegt auf der Strecke vom Ursprung zum Mittelpunkt" + (r > c ? " (verlängert, der Ursprung liegt innen)" : "") + ": $(" + c + " - " + r + ")^2 = " + right + "$.") }),
    { k: "kreisabstand", h: sh, kk: sk, r, scheibe, max });
  } };

  P1.spiegelungen = { make(G) {
    let a, b; do { a = G.int(-4, 5); b = G.int(-4, 5); } while (a === b || a + b === 0 || a === 0 || b === 0);
    const d = 2 * (b - a), s = 2 * (a + b);
    const plus = (c) => "$y = f(x " + sgn(c) + ")$", minus = (c) => "$y = f(" + (c === 0 ? "" : c + " ") + "- x)$";
    const right = plus(-d);
    const st = texte({ G, label: "Paper 1 · Transformationen", right,
      md: "The graph of $y = f(x)$ is reflected in the line $x = " + a + "$. The resulting graph is then reflected in the line $x = " + b + "$. What is the equation of the final graph?",
      wrong: [
        [plus(d), "Richtige Weite, falsche Richtung: Das ist das Ergebnis, wenn zuerst an $x = " + b + "$ gespiegelt wird."],
        [plus(-(b - a)), "Die Verschiebung ist doppelt so weit wie der Abstand der beiden Achsen."],
        [plus(b - a), "Weite und Richtung stimmen nicht: verschoben wird um das Doppelte des Abstands, von der ersten Achse zur zweiten."],
        [minus(s), "Zwei Spiegelungen heben das Umklappen auf; in der Klammer steht wieder $+x$."],
        [minus(2 * a), "Das ist nur die erste Spiegelung."],
        [minus(2 * b), "Das ist nur die zweite Spiegelung, angewandt auf den ursprünglichen Graphen."],
        [minus(d), "Zwei Spiegelungen heben das Umklappen auf; in der Klammer steht wieder $+x$."],
        [plus(-s), "Verschoben wird um das Doppelte der **Differenz** von $" + b + "$ und $" + a + "$, nicht der Summe."],
        [plus(s), "Verschoben wird um das Doppelte der **Differenz** von $" + b + "$ und $" + a + "$, nicht der Summe."],
        ["$y = -f(x " + sgn(-d) + ")$", "Senkrechte Achsen ändern die $y$-Werte nicht."],
      ],
      hint: "Spiegeln an $x = c$ ersetzt $x$ durch $" + "2c - x$. Setze das zweimal nacheinander ein.",
      explain: "Spiegeln an $x = c$ ersetzt $x$ durch $2c - x$. Erste Spiegelung: $y = f(" + 2 * a + " - x)$. Zweite: $x$ durch $" + 2 * b + " - x$ ersetzen: $y = f\\left(" + 2 * a + " - (" + 2 * b + " - x)\\right) = f(x " + sgn(-d) + ")$. Zwei Spiegelungen an parallelen Achsen sind eine Verschiebung um den doppelten Abstand, hier um $" + d + "$ in $x$-Richtung. Probe: Der Punkt bei $x = " + a + "$ bleibt zuerst liegen und landet dann bei $x = " + (2 * b - a) + "$." });
    return probe(st, { k: "spiegelungen", a, b });
  } };

  P1.dreiwurzeln = { make(G) {
    let a, b; do { a = G.int(-3, 3); b = G.int(-2, 4); } while (b - a < 2 || b - a > 5);
    const D = (b - a) ** 3;
    const co = (c, t) => (c === 0 ? "" : (c < 0 ? " - " : " + ") + (Math.abs(c) === 1 && t ? "" : Math.abs(c)) + t);
    const poly = "2x^3" + co(-3 * (a + b), "x^2") + co(6 * a * b, "x");
    const g = (x) => 2 * x ** 3 - 3 * (a + b) * x * x + 6 * a * b * x;
    return probe(zahlen({ G, label: "Paper 1 · Kubische Funktionen", min: 0, right: D - 1,
      md: "For how many integer values of $k$ does the equation\n\n$$" + poly + " = k$$\n\nhave three distinct real solutions?",
      wrong: [
        [D, "$k$ läuft **zwischen** Hoch- und Tiefpunktswert; bei einer Spanne von $" + D + "$ liegen dazwischen $" + (D - 1) + "$ ganze Zahlen."],
        [D + 1, "An den beiden Randwerten berührt die Gerade den Graphen: Dort gibt es nur zwei verschiedene Lösungen."],
        [b - a - 1, "Das zählt ganze Zahlen zwischen den Extremstellen; gefragt sind Funktionswerte."],
        [b - a, "Das ist der Abstand der Extremstellen, nicht der Extremwerte."],
        [Math.abs(g(a)) , "Das ist nur der Betrag des Hochpunktswertes."],
        [Math.abs(g(b)), "Das ist nur der Betrag des Tiefpunktswertes."],
        [2 * D - 1, "Die Spanne zwischen den Extremwerten ist $" + D + "$, nicht $" + 2 * D + "$."],
        [Math.floor(D / 2), "Nur die Hälfte des Bereichs; $k$ darf von einem Extremwert bis zum anderen laufen."],
      ],
      near: "Berechne beide Extremwerte und zähle die ganzen Zahlen echt dazwischen.",
      hint: "Suche Hoch- und Tiefpunkt der linken Seite. Für welche Höhen schneidet eine waagrechte Gerade dreimal?",
      explain: "Ableitung: $6x^2" + co(-6 * (a + b), "x") + co(6 * a * b, "") + " = 6" + (a ? "(x " + sgn(-a) + ")" : "x") + (b ? "(x " + sgn(-b) + ")" : "\\cdot x") + "$, Extremstellen $x = " + a + "$ und $x = " + b + "$. Extremwerte: $" + g(a) + "$ (Hochpunkt) und $" + g(b) + "$ (Tiefpunkt). Drei verschiedene Lösungen gibt es genau für $" + g(b) + " < k < " + g(a) + "$; dazwischen liegen $" + (g(a) - g(b)) + " - 1 = " + (D - 1) + "$ ganze Zahlen." }),
    { k: "dreiwurzeln", a, b });
  } };

  P1.doppelreihe = { leicht: true, make(G) {
    let a, b, c; do { c = G.int(4, 12); a = G.int(1, c - 1); b = G.int(2, c - 1); } while (a >= b);
    const s = G.sign(), start = G.pick([0, 1]);
    const T = (x) => (start === 0 ? F(c, c - x) : F(x, c - x));
    const add = (x, y, sg) => F(x.p * y.q + sg * y.p * x.q, x.q * y.q);
    const right = add(T(b), T(a), s);
    const other = (x) => (start === 0 ? F(x, c - x) : F(c, c - x));
    const nah = start === 0 ? "Die Reihe beginnt bei $n = 0$; hier fehlt das erste Glied." : "Die Reihe beginnt bei $n = 1$; hier ist das Glied für $n = 0$ mitgezählt.";
    return probe(zahlen({ G, label: "Paper 1 · Geometrische Reihen", right,
      md: "What is the value of the infinite sum\n\n$$\\sum_{n=" + start + "}^{\\infty} \\frac{" + b + "^n " + (s > 0 ? "+" : "-") + " " + (a === 1 ? "1" : a + "^n") + "}{" + c + "^n}\\,?$$",
      wrong: [
        [add(other(b), other(a), s), nah],
        [a + b < c && s > 0 ? T(a + b) : b - a > 0 && s < 0 ? T(b - a) : null, "$" + b + "^n " + (s > 0 ? "+" : "-") + " " + a + "^n$ ist nicht $(" + b + (s > 0 ? " + " : " - ") + a + ")^n$: Die Reihe zerfällt in zwei geometrische Reihen."],
        [T(b), "Das ist nur die Reihe zu $\\frac{" + b + "}{" + c + "}$."],
        [T(a), "Das ist nur die Reihe zu $\\frac{" + a + "}{" + c + "}$."],
        [add(T(b), T(a), -s), "Vorzeichenfehler zwischen den beiden Teilreihen."],
        [add(T(b), other(a), s), "Eine der beiden Teilreihen beginnt beim falschen Glied."],
        [add(other(b), T(a), s), "Eine der beiden Teilreihen beginnt beim falschen Glied."],
        [F(c, c - 1), "Der Quotient hängt von beiden Zählern ab."],
      ],
      near: "Berechne beide geometrischen Reihen einzeln und achte auf das erste Glied.",
      hint: "Teile den Bruch in zwei Brüche. Welche Quotienten haben die beiden Reihen?",
      explain: "Zwei geometrische Reihen mit den Quotienten $\\frac{" + b + "}{" + c + "}$ und $\\frac{" + a + "}{" + c + "}$. " + (start === 0 ? "Ab $n = 0$ gilt $\\frac{1}{1 - q}$" : "Ab $n = 1$ gilt $\\frac{q}{1 - q}$") + ": $" + T(b).t + "$ und $" + T(a).t + "$. " + (s > 0 ? "Summe" : "Differenz") + ": $" + right.t + "$." }),
    { k: "doppelreihe", a, b, c, s, start });
  } };

  P1.sinquadratisch = { make(G) {
    const p = G.pick([-6, -5, -4, -3, -1, 1, 3, 4, 5, 6]), q = G.int(-4, 7), kosinus = G.chance(0.5);
    // f = t^2 + p t + q mit t = sin x, oder f = cos^2 x + p sin x + q = -t^2 + p t + q + 1
    const f = (t) => (kosinus ? -t * t + p * t + q + 1 : t * t + p * t + q);     // für ganze oder halbe t
    const s = kosinus ? p / 2 : -p / 2, innen = Math.abs(s) <= 1;
    const Q = (v) => F(Math.round(v * 4), 4);
    const scheitel = f(s), r1 = f(1), rm = f(-1);
    const maxi = kosinus;     // gefragt ist das Ende, an dem der Scheitel stört
    const right = innen ? scheitel : maxi ? Math.max(r1, rm) : Math.min(r1, rm);
    const wort = maxi ? "greatest" : "least";
    const term = (kosinus ? "\\cos^2 x" : "\\sin^2 x") + " " + (p < 0 ? "- " : "+ ") + (Math.abs(p) === 1 ? "" : Math.abs(p)) + "\\sin x" + (q ? " " + sgn(q) : "");
    return probe(zahlen({ G, label: "Paper 1 · Extremwerte", right: Q(right),
      md: "What is the " + wort + " value of\n\n$$" + term + "$$\n\nfor real $x$?",
      wrong: [
        innen ? [Q(maxi ? Math.max(r1, rm) : Math.min(r1, rm)), "Hier wurden nur die Ränder $\\sin x = \\pm 1$ geprüft; der Scheitel bei $\\sin x = " + Q(s).t + "$ liegt im erlaubten Bereich."] : [Q(scheitel), "Das ist der Scheitelwert bei $\\sin x = " + Q(s).t + "$, aber dieser Wert liegt außerhalb von $[-1, 1]$."],
        [Q(maxi ? Math.min(r1, rm) : Math.max(r1, rm)), "Das ist der Wert am anderen Rand, also das falsche Ende des Bereichs."],
        [Q(f(0)), "Das ist der Wert bei $\\sin x = 0$."],
        [q, kosinus ? "$\\cos^2 x$ ist $1 - \\sin^2 x$; das konstante Glied ist $" + (q + 1) + "$." : "Das ist nur das konstante Glied."],
        [q - Math.abs(p), "$\\sin^2 x$ und $\\sin x$ hängen zusammen; man darf sie nicht getrennt klein oder groß machen."],
        [q + Math.abs(p), "$\\sin^2 x$ und $\\sin x$ hängen zusammen; man darf sie nicht getrennt klein oder groß machen."],
        [q + 1 + Math.abs(p), "Beide Summanden können ihren größten Wert nicht zugleich annehmen, oder es ist das falsche Ende gefragt."],
        [Q(scheitel + (maxi ? 1 : -1)), "Beim quadratischen Ergänzen ist ein Fehler um $1$ passiert."],
        [Q(kosinus ? f(-s) : f(-s)), "Vorzeichenfehler bei der Scheitelstelle."],
      ],
      near: "Setze $t = \\sin x$ mit $-1 \\le t \\le 1$ und werte Scheitel und Ränder aus.",
      hint: "Setze $t = \\sin x$. Welche Werte darf $t$ annehmen, und wo liegt der Scheitel der Parabel?",
      explain: (kosinus ? "Mit $\\cos^2 x = 1 - \\sin^2 x$ und " : "Mit ") + "$t = \\sin x$, $-1 \\le t \\le 1$: $" + (kosinus ? "-t^2" : "t^2") + " " + (p < 0 ? "- " : "+ ") + (Math.abs(p) === 1 ? "" : Math.abs(p)) + "t" + ((kosinus ? q + 1 : q) ? " " + sgn(kosinus ? q + 1 : q) : "") + "$, Scheitel bei $t = " + Q(s).t + "$. " + (innen ? "Er liegt im erlaubten Bereich, der gesuchte Wert ist der Scheitelwert $" + Q(right).t + "$." : "Er liegt außerhalb des erlaubten Bereichs; auf $[-1, 1]$ ist die Parabel monoton, das Extremum sitzt am Rand: bei $t = " + ((maxi ? r1 > rm : r1 < rm) ? 1 : -1) + "$ mit dem Wert $" + Q(right).t + "$. **Falle:** den Scheitel ohne Blick auf den Bereich einsetzen.") }),
    { k: "sinquadratisch", p, q, kosinus });
  } };

  P1.gitterpunkte = { make(G) {
    const c = G.pick([1, 2, 3]), n = G.int(c + 2, 9), streng = G.chance(0.3);
    const zaehl = (test) => { let z = 0; for (let x = -40; x <= 40; x++) for (let y = -40; y <= 40; y++) if (test(x, y)) z++; return z; };
    const w = (x, y) => Math.abs(x) + c * Math.abs(y);
    const lim = streng ? n - 1 : n;
    const r = zaehl((x, y) => w(x, y) <= lim), andere = zaehl((x, y) => w(x, y) <= (streng ? n : n - 1));
    const quadrant = zaehl((x, y) => w(x, y) <= lim && x > 0 && y > 0), nichtneg = zaehl((x, y) => w(x, y) <= lim && x >= 0 && y >= 0);
    const zeilen = []; for (let y = 0; c * y <= lim; y++) zeilen.push((y ? "2 \\cdot " : "") + (2 * (lim - c * y) + 1));
    return probe(zahlen({ G, label: "Paper 1 · Gitterpunkte", min: 1, right: r,
      md: "How many pairs $(x, y)$ of integers satisfy $|x| + " + (c === 1 ? "" : c) + "|y| " + (streng ? "<" : "\\le") + " " + n + "$?",
      wrong: [
        [andere, streng ? "Das Zeichen ist $<$: Punkte mit Summe genau $" + n + "$ zählen nicht." : "Auch die Punkte mit Summe genau $" + n + "$ zählen."],
        [4 * quadrant, "Die Punkte auf den Achsen fehlen."],
        [4 * nichtneg, "Punkte auf den Achsen wurden doppelt gezählt, der Ursprung vierfach."],
        [nichtneg, "Das sind nur die Punkte mit $x \\ge 0$ und $y \\ge 0$; die Beträge erlauben auch negative Werte."],
        [4 * quadrant + 1, "Der Ursprung ist dabei, aber die übrigen Punkte auf den Achsen fehlen."],
        [r - 1, "Auch der Ursprung $(0, 0)$ erfüllt die Ungleichung."],
        [(2 * lim + 1) ** 2, "Das ist das umschriebene Quadrat; die Ecken gehören nicht dazu."],
      ],
      near: "Zähle zeilenweise: Für festes $y$ liegt $x$ zwischen zwei Grenzen.",
      hint: "Halte $y$ fest. Wie viele ganze $x$ sind dann möglich?",
      explain: "Für festes $y$ ist $|x| \\le " + lim + (c === 1 ? " - |y|" : " - " + c + "|y|") + "$" + (streng ? " (ganzzahlig heißt $< " + n + "$ dasselbe wie $\\le " + lim + "$)" : "") + ", das sind $2(" + lim + (c === 1 ? " - |y|" : " - " + c + "|y|") + ") + 1$ Werte. Zeile $y = 0$ einmal, alle anderen doppelt: $" + zeilen.join(" + ") + " = " + r + "$." }),
    { k: "gitterpunkte", c, n, streng });
  } };

  P1.logungleichung = { make(G) {
    const [a, s, t0, w] = G.pick([[2, 3, 2, 6], [2, 3, 1, 9], [2, 4, 2, 10], [3, 2, 1, 10], [3, 3, 3, 12], [6, 2, 4, 13], [6, 2, 3, 15], [10, 1, 1, 11], [10, 1, 2, 7], [2, 5, 4, 12], [5, 2, 1, 26], [2, 4, 1, 17], [12, 1, 2, 8], [12, 1, 1, 13]]);
    const p = G.int(-4, 5), q = p + w, W = a ** s;
    let r = 0, st = 0; for (let t = 1; t < w; t++) { if (t * (w - t) >= W) r++; if (t * (w - t) > W) st++; }
    const lg = (x) => "\\log_{" + a + "}(" + x + ")";
    return probe(zahlen({ G, label: "Paper 1 · Logarithmen", min: 0, right: r,
      md: "How many integers $x$ satisfy\n\n$$" + lg(lin(1, -p)) + " + " + lg(q + " - x") + " \\ge " + s + "\\,?$$",
      wrong: [
        [st, "Das Zeichen ist $\\ge$: Auch die beiden Stellen, an denen Gleichheit gilt, zählen."],
        [w - 1, "Das sind alle ganzen Zahlen im Definitionsbereich; die Ungleichung schließt einige aus."],
        [w + 1, "Die Ränder $x = " + p + "$ und $x = " + q + "$ gehören nicht zum Definitionsbereich."],
        [w - 1 - r, "Das sind die Zahlen im Definitionsbereich, die die Ungleichung **nicht** erfüllen."],
        [r - 1, "Eine der beiden Randlösungen fehlt."],
        [r + 1, "Prüfe die Grenzen: Zwischen $x = " + (p + t0) + "$ und $x = " + (q - t0) + "$ einschließlich."],
        [w, "Weder Definitionsbereich noch Ungleichung sind hier ausgewertet."],
        [Math.max(0, st - 1), "Beide Randlösungen und noch eine weitere fehlen."],
      ],
      near: "Fasse die Logarithmen zusammen, löse die quadratische Ungleichung und schneide mit dem Definitionsbereich.",
      hint: "Fasse zusammen zu einem Produkt. Für welche ganzen $x$ ist $(" + lin(1, -p) + ")(" + q + " - x) \\ge " + W + "$?",
      explain: "Definitionsbereich: $" + p + " < x < " + q + "$. Zusammengefasst: $(" + lin(1, -p) + ")(" + q + " - x) \\ge " + a + "^{" + s + "} = " + W + "$. Gleichheit gilt bei $x = " + (p + t0) + "$ und $x = " + (q - t0) + "$ (denn $" + t0 + " \\cdot " + (w - t0) + " = " + W + "$); dazwischen ist das Produkt größer. Also $" + (p + t0) + " \\le x \\le " + (q - t0) + "$: $" + r + "$ ganze Zahlen." }),
    { k: "logungleichung", a, s, p, q });
  } };

  // ================================================================== Paper 2: Aussagen I, II, III

  const Z = [
    { g: "prim", ok: true, md: "If $" + Y + "$ is a factor of $ab$, then $" + Y + "$ is a factor of $a$ or of $b$.", why: "$" + Y + "$ ist prim; teilt eine Primzahl ein Produkt, dann einen der Faktoren." },
    { g: "prim", ok: false, md: "If $2026$ is a factor of $ab$, then $2026$ is a factor of $a$ or of $b$.", why: "$2026 = 2 \\cdot 1013$ ist nicht prim: $a = 2$, $b = 1013$." },
    { g: "quad", ok: false, md: "If $n^2$ is a multiple of $2028$, then $n$ is a multiple of $2028$.", why: "$2028 = 2^2 \\cdot 3 \\cdot 13^2$; schon $n = 2 \\cdot 3 \\cdot 13 = 78$ genügt." },
    { g: "quad", ok: true, md: "If $n^2$ is a multiple of $2026$, then $n$ is a multiple of $2026$.", why: "$2026 = 2 \\cdot 1013$ enthält jeden Primfaktor nur einmal; jeder muss schon in $n$ stecken." },
    { g: "quad", ok: true, md: "If $n^2$ is a multiple of $2025$, then $n$ is a multiple of $45$.", why: "$2025 = 3^4 \\cdot 5^2$, also stecken in $n$ mindestens $3^2$ und $5$." },
    { g: "diff", ok: true, md: "$" + Y + "$ can be written as the difference of two squares of integers.", why: "$" + Y + " = 1014^2 - 1013^2$, wie bei jeder ungeraden Zahl." },
    { g: "diff", ok: false, md: "$2026$ can be written as the difference of two squares of integers.", why: "$(x - y)(x + y)$ ist ungerade oder durch $4$ teilbar; $2026$ lässt bei Division durch $4$ den Rest $2$." },
    { g: "zweiqu", ok: false, md: "$" + Y + "$ can be written as the sum of two squares of integers.", why: "Quadrate lassen bei Division durch $4$ den Rest $0$ oder $1$, ihre Summe also nie $3$; $" + Y + "$ lässt aber den Rest $3$." },
    { g: "zweiprim", ok: false, md: "$" + Y + "$ can be written as the sum of two prime numbers.", why: "Bei ungerader Summe ist ein Summand gerade, also $2$; der andere wäre $2025 = 45^2$ und ist nicht prim." },
    { g: "vier", ok: true, md: "$" + Y + "^2 - 1$ is a multiple of $24$.", why: "$" + Y + "^2 - 1 = 2026 \\cdot 2028$: zwei aufeinanderfolgende gerade Zahlen geben den Faktor $8$, und $2028$ ist durch $3$ teilbar." },
    { g: "potenz", ok: true, md: "$2^{" + Y + "} + 1$ is a multiple of $3$.", why: "$2$ lässt den Rest $-1$ bei Division durch $3$; ein ungerader Exponent gibt $-1$, plus $1$ ergibt $0$." },
    { g: "potenz", ok: false, md: "$2^{" + Y + "} - 1$ is a multiple of $3$.", why: "$2^n$ lässt bei ungeradem $n$ den Rest $2$, also bleibt der Rest $1$." },
    { g: "potenz", ok: false, md: "$3^{" + Y + "} + 1$ is a multiple of $8$.", why: "$3^2 = 9$ lässt den Rest $1$, also $3^{" + Y + "}$ den Rest $3$; mit $+1$ bleibt der Rest $4$." },
    { g: "gauss", ok: true, md: "$1 + 2 + 3 + \\dots + " + Y + "$ is a multiple of $" + Y + "$.", why: "Die Summe ist $\\frac{" + Y + " \\cdot 2028}{2} = " + Y + " \\cdot 1014$." },
    { g: "gauss", ok: false, md: "$1 + 2 + 3 + \\dots + " + Y + "$ is a multiple of $2028$.", why: "Die Summe ist $" + Y + " \\cdot 1014$; für $2028 = 2 \\cdot 1014$ müsste $" + Y + "$ gerade sein." },
    { g: "gauss", ok: false, md: "$1 + 2 + 3 + \\dots + 2026$ is a multiple of $2026$.", why: "Die Summe ist $1013 \\cdot " + Y + "$ und damit ungerade." },
    { g: "schub", ok: true, md: "Among any $2028$ integers there are two whose difference is a multiple of $" + Y + "$.", why: "Es gibt nur $" + Y + "$ mögliche Reste, also haben zwei der $2028$ Zahlen denselben." },
    { g: "schub", ok: false, md: "Among any $" + Y + "$ integers there are two whose difference is a multiple of $" + Y + "$.", why: "$1, 2, \\dots, " + Y + "$ haben lauter verschiedene Reste." },
    { g: "folge", ok: true, md: "Among any $" + Y + "$ consecutive integers there is exactly one multiple of $" + Y + "$.", why: "Aufeinanderfolgende Zahlen durchlaufen jeden der $" + Y + "$ Reste genau einmal." },
    { g: "folge", ok: true, md: "The sum of any $" + Y + "$ consecutive integers is a multiple of $" + Y + "$.", why: "Bei ungerader Anzahl ist die Summe das $" + Y + "$-Fache der mittleren Zahl." },
    { g: "folge", ok: false, md: "The sum of any $2026$ consecutive integers is a multiple of $2026$.", why: "Bei gerader Anzahl liegt der Mittelwert auf halber Höhe zwischen zwei ganzen Zahlen; die Summe ist $1013$ mal eine ungerade Zahl." },
    { g: "end", ok: true, md: "There is a positive integer $n$ for which $" + Y + "^n$ ends in the digit $1$.", why: "Die Endziffern laufen $7, 9, 3, 1$; bei $n = 4$ steht eine $1$." },
    { g: "end", ok: false, md: "There is a positive integer $n$ for which $2026^n$ ends in the digit $1$.", why: "Jede Potenz einer geraden Zahl ist gerade; $2026^n$ endet immer auf $6$." },
    { g: "teiler", ok: true, md: "For every integer $n$ from $1$ to $2026$, the highest common factor of $n$ and $" + Y + "$ is $1$.", why: "$" + Y + "$ ist prim, und kein kleineres positives $n$ enthält diesen Faktor." },
    { g: "summe", ok: false, md: "If $a + b = " + Y + "$ for positive integers $a$ and $b$, then $ab$ is odd.", why: "Bei ungerader Summe ist einer der beiden gerade, das Produkt also immer gerade." },
    { g: "summe", ok: true, md: "If $a + b = " + Y + "$ for positive integers $a$ and $b$, then $a$ and $b$ have no common factor greater than $1$.", why: "Ein gemeinsamer Teiler teilte auch die Primzahl $" + Y + "$, wäre also $" + Y + "$ und damit zu groß." },
  ];
  P2.jahresaussagen = { jahr: true, make(G, params) {
    return aussagen({ label: "Paper 2 · Teilbarkeit", st: dreiAus(Z, G, params),
      intro: "In the following statements $a$, $b$ and $n$ are positive integers unless stated otherwise. Note that $" + Y + "$ is prime. Which of the statements is/are true?",
      hint: "Zerlege die Zahlen in Primfaktoren und prüfe Reste bei Division durch $4$, $3$ oder $2027$.",
      schluss: "**Merke:** $2025 = 45^2$, $2026 = 2 \\cdot 1013$, $2027$ prim, $2028 = 2^2 \\cdot 3 \\cdot 13^2$." });
  } };

  function reelle(a) {
    return [
      { g: "kub", ok: true, md: "If $x > y$, then $x^3 > y^3$.", why: "$t^3$ ist auf ganz $\\mathbb{R}$ streng steigend." },
      { g: "quad", ok: false, md: "If $x > y$, then $x^2 > y^2$.", why: "$x = 1$, $y = -" + a + "$." },
      { g: "quad", ok: true, md: "If $x^2 > y^2$, then $|x| > |y|$.", why: "Die Wurzel ist streng steigend, und $\\sqrt{x^2} = |x|$." },
      { g: "quad", ok: false, md: "If $x^2 > " + a * a + "$, then $x > " + a + "$.", why: "$x = -" + (a + 1) + "$." },
      { g: "kehr", ok: false, md: "If $x > y$ and both are non-zero, then $\\frac{1}{x} < \\frac{1}{y}$.", why: "$x = " + a + "$, $y = -1$: links steht ein positiver Wert, rechts ein negativer." },
      { g: "kehr", ok: true, md: "If $x > y$ and $xy > 0$, then $\\frac{1}{x} < \\frac{1}{y}$.", why: "Teilen von $x > y$ durch das positive $xy$ ergibt $\\frac1y > \\frac1x$." },
      { g: "betrag", ok: true, md: "If $|x + y| = |x| + |y|$, then $xy \\ge 0$.", why: "Quadrieren gibt $2xy = 2|xy|$, also $xy \\ge 0$." },
      { g: "betrag", ok: false, md: "If $|x + y| = |x| + |y|$, then $xy > 0$.", why: "$x = 0$, $y = " + a + "$." },
      { g: "summe", ok: true, md: "If $x + y > " + 2 * a + "$, then $x > " + a + "$ or $y > " + a + "$.", why: "Kontraposition: Aus $x \\le " + a + "$ und $y \\le " + a + "$ folgt $x + y \\le " + 2 * a + "$." },
      { g: "summe", ok: false, md: "If $x + y > " + 2 * a + "$, then $x > " + a + "$ and $y > " + a + "$.", why: "$x = " + 3 * a + "$, $y = 0$." },
      { g: "prod", ok: false, md: "If $xy > " + a * a + "$, then $x > " + a + "$ or $y > " + a + "$.", why: "$x = y = -" + (a + 1) + "$." },
      { g: "prod", ok: true, md: "If $xy > " + a * a + "$, then $|x| > " + a + "$ or $|y| > " + a + "$.", why: "Kontraposition: Sind beide Beträge höchstens $" + a + "$, dann ist $|xy| \\le " + a * a + "$." },
      { g: "gleich", ok: true, md: "If $x^3 = y^3$, then $x = y$.", why: "$t^3$ ist streng steigend, nimmt also jeden Wert nur einmal an." },
      { g: "gleich", ok: false, md: "If $x^2 = y^2$, then $x = y$.", why: "$x = " + a + "$, $y = -" + a + "$." },
      { g: "exp", ok: true, md: "If $2^x < 2^y$, then $x < y$.", why: "$2^t$ ist streng steigend; wäre $x \\ge y$, dann $2^x \\ge 2^y$." },
      { g: "exp", ok: false, md: "If $x < y$, then $\\left(\\frac{1}{" + (a + 1) + "}\\right)^x < \\left(\\frac{1}{" + (a + 1) + "}\\right)^y$.", why: "Bei einer Basis zwischen $0$ und $1$ kehrt sich das Zeichen um: $x = 0$, $y = 1$." },
      { g: "nahe", ok: true, md: "If $|x - " + a + "| < 1$, then $|x^2 - " + a * a + "| < " + (2 * a + 1) + "$.", why: "$|x^2 - " + a * a + "| = |x - " + a + "||x + " + a + "|$, und für $" + (a - 1) + " < x < " + (a + 1) + "$ ist $|x + " + a + "| < " + (2 * a + 1) + "$." },
      { g: "nahe", ok: false, md: "If $|x^2 - " + a * a + "| < 1$, then $|x - " + a + "| < 1$.", why: "$x = -" + a + "$: links steht $0$, rechts $" + 2 * a + "$." },
      { g: "sin", ok: false, md: "If $\\sin x = \\sin y$, then $\\cos x = \\cos y$.", why: "$x = 0$, $y = \\pi$." },
      { g: "sin", ok: true, md: "If $\\sin x = \\sin y$, then $\\cos^2 x = \\cos^2 y$.", why: "$\\cos^2 t = 1 - \\sin^2 t$." },
      { g: "wurzel", ok: false, md: "$\\sqrt{(x - " + a + ")^2} = x - " + a + "$ for all real $x$.", why: "$x = 0$: links $" + a + "$, rechts $-" + a + "$. Die Wurzel ist $|x - " + a + "|$." },
      { g: "mittel", ok: true, md: "$x^2 + y^2 \\ge 2xy$ for all real $x$ and $y$.", why: "Das ist $(x - y)^2 \\ge 0$." },
      { g: "mittel", ok: false, md: "$x + y \\ge 2\\sqrt{xy}$ for all real $x$ and $y$ with $xy \\ge 0$.", why: "$x = y = -1$: links $-2$, rechts $2$." },
    ];
  }
  P2.reellaussagen = { leicht: true, make(G, params) {
    return aussagen({ label: "Paper 2 · Folgerungen", st: dreiAus(reelle(G.int(2, 6)), G, params),
      intro: "Which of the following statements is/are true for all real numbers $x$ and $y$?",
      hint: "Teste zuerst negative Zahlen, die Null und Zahlen zwischen $0$ und $1$.",
      schluss: "Bei Ungleichungen immer nach dem Vorzeichen fragen: Quadrieren, Kehrwert und Teilen drehen sonst unbemerkt das Zeichen." });
  } };

  const FUNK = [
    { g: "sum", ok: true, md: "If $f$ and $g$ are increasing, then $f + g$ is increasing.", why: "Aus $x < y$ folgen $f(x) < f(y)$ und $g(x) < g(y)$; addieren erhält das Zeichen." },
    { g: "prod", ok: false, md: "If $f$ and $g$ are increasing, then the product $fg$ is increasing.", why: "$f(x) = g(x) = x$: Das Produkt $x^2$ fällt für $x < 0$." },
    { g: "kett", ok: true, md: "If $f$ and $g$ are decreasing, then $f(g(x))$ is increasing.", why: "Aus $x < y$ folgt $g(x) > g(y)$ und daraus $f(g(x)) < f(g(y))$: Das Zeichen dreht sich zweimal." },
    { g: "kett", ok: false, md: "If $f$ is increasing and $g$ is decreasing, then $f(g(x))$ is increasing.", why: "$f(x) = x$, $g(x) = -x$ gibt $-x$." },
    { g: "ger", ok: true, md: "If $f$ is an even function, then $f(x) \\cdot \\sin x$ is an odd function.", why: "$f(-x)\\sin(-x) = -f(x)\\sin x$." },
    { g: "ger", ok: false, md: "If $f(x)^2$ is an even function, then $f$ is an even function.", why: "$f(x) = x$ ist ungerade, $x^2$ gerade." },
    { g: "ger", ok: true, md: "If $f$ is an odd function, then $\\displaystyle\\int_{-2}^{2} f(x)\\,dx = 0$.", why: "Die Flächen links und rechts vom Ursprung heben sich auf." },
    { g: "stat", ok: false, md: "If $f'(1) = 0$, then $f$ has a local maximum or minimum at $x = 1$.", why: "$f(x) = (x - 1)^3$ hat dort nur einen Sattelpunkt." },
    { g: "stat", ok: true, md: "If $f$ has a local maximum at $x = 1$, then $f'(1) = 0$.", why: "An einer inneren Extremstelle einer differenzierbaren Funktion ist die Tangente waagrecht." },
    { g: "stat", ok: false, md: "If $f'(1) = 0$ and $f''(1) = 0$, then $f$ has no local maximum or minimum at $x = 1$.", why: "$f(x) = (x - 1)^4$ hat dort ein Minimum." },
    { g: "int", ok: true, md: "If $\\displaystyle\\int_0^3 f(x)\\,dx = 0$, then $f(x) = 0$ for at least one $x$ with $0 \\le x \\le 3$.", why: "Ohne Nullstelle hätte die stetige Funktion überall dasselbe Vorzeichen, das Integral wäre nicht $0$." },
    { g: "int", ok: false, md: "If $\\displaystyle\\int_0^3 f(x)\\,dx > 0$, then $f(x) > 0$ for all $x$ with $0 \\le x \\le 3$.", why: "$f(x) = x - 1$: Das Integral ist $\\frac32$, aber $f(0) = -1$." },
    { g: "int", ok: true, md: "If $f(x) \\ge g(x)$ for all $x$ with $0 \\le x \\le 3$, then $\\displaystyle\\int_0^3 f(x)\\,dx \\ge \\int_0^3 g(x)\\,dx$.", why: "Das Integral der nichtnegativen Differenz $f - g$ ist nicht negativ." },
    { g: "ints", ok: false, md: "If $\\displaystyle\\int_0^3 f(x)\\,dx > \\int_0^3 g(x)\\,dx$, then $f(x) > g(x)$ for all $x$ with $0 \\le x \\le 3$.", why: "$f(x) = 2x$, $g(x) = 1$: $9 > 3$, aber $f(0) < g(0)$." },
    { g: "per", ok: true, md: "If $f(x + 3) = f(x)$ for all $x$, then $f'(x + 3) = f'(x)$ for all $x$.", why: "Beide Seiten ableiten." },
    { g: "per", ok: false, md: "If $f'(x + 3) = f'(x)$ for all $x$, then $f(x + 3) = f(x)$ for all $x$.", why: "$f(x) = x$: Die Ableitung ist konstant $1$, $f$ aber nicht periodisch." },
    { g: "null", ok: true, md: "If $f(1) \\cdot f(4) < 0$, then $f(x) = 0$ for at least one $x$ with $1 < x < 4$.", why: "Eine stetige Funktion mit Vorzeichenwechsel schneidet dazwischen die $x$-Achse." },
    { g: "null", ok: false, md: "If $f(1) \\cdot f(4) > 0$, then $f(x) \\ne 0$ for all $x$ with $1 < x < 4$.", why: "$f(x) = (x - 2)(x - 3)$: $f(1) = f(4) = 2$, zwei Nullstellen dazwischen." },
    { g: "abl", ok: true, md: "If $f'(x) = g'(x)$ for all $x$, then $f - g$ is constant.", why: "Die Ableitung von $f - g$ ist überall $0$." },
    { g: "abl", ok: false, md: "If $f'(x) > g'(x)$ for all $x$, then $f(x) > g(x)$ for all $x$.", why: "$f(x) = x$, $g(x) = 0$: Für $x < 0$ ist $f(x) < g(x)$." },
    { g: "wert", ok: true, md: "If $f(0) = g(0)$ and $f'(x) > g'(x)$ for all $x > 0$, then $f(x) > g(x)$ for all $x > 0$.", why: "$f - g$ startet bei $0$ und wächst streng." },
  ];
  P2.funktionsaussagen = { make(G, params) {
    return aussagen({ label: "Paper 2 · Funktionen", st: dreiAus(FUNK, G, params),
      intro: "The functions $f$ and $g$ are defined for all real $x$, and they are differentiable with continuous derivatives. Which of the following statements must be true?",
      hint: "Teste jede Aussage mit einfachen Funktionen: $x$, $-x$, $x^2$, $(x-1)^3$, konstante Funktionen.",
      schluss: "Umkehrungen sind der häufigste Fallstrick: »Extremum, also Ableitung $0$« gilt, die Umkehrung nicht." });
  } };

  const FOLG = [
    { g: "beides", ok: true, md: "If a sequence of positive numbers is both arithmetic and geometric, then it is constant.", why: "Für drei Glieder $a, aq, aq^2$ gilt $2aq = a + aq^2$, also $(q - 1)^2 = 0$." },
    { g: "exp", ok: true, md: "If $a_1, a_2, a_3, \\dots$ is arithmetic, then $2^{a_1}, 2^{a_2}, 2^{a_3}, \\dots$ is geometric.", why: "Der Quotient ist immer $2^d$." },
    { g: "log", ok: true, md: "If $a_1, a_2, a_3, \\dots$ is geometric with positive terms, then $\\log_2 a_1, \\log_2 a_2, \\log_2 a_3, \\dots$ is arithmetic.", why: "Die Differenz ist immer $\\log_2 q$." },
    { g: "quad", ok: false, md: "If $a_1, a_2, a_3, \\dots$ is arithmetic, then $a_1^2, a_2^2, a_3^2, \\dots$ is arithmetic.", why: "$1, 2, 3$ wird zu $1, 4, 9$ mit den Differenzen $3$ und $5$." },
    { g: "quad", ok: true, md: "If $a_1, a_2, a_3, \\dots$ is geometric, then $a_1^2, a_2^2, a_3^2, \\dots$ is geometric.", why: "Der Quotient ist $q^2$." },
    { g: "sum", ok: true, md: "The sum, term by term, of two arithmetic sequences is arithmetic.", why: "Die Differenz ist $d_1 + d_2$." },
    { g: "sum", ok: false, md: "The sum, term by term, of two geometric sequences is geometric.", why: "$1, 2, 4$ und $1, 3, 9$ geben $2, 5, 13$; $5^2 \\ne 2 \\cdot 13$." },
    { g: "prod", ok: true, md: "The product, term by term, of two geometric sequences is geometric.", why: "Der Quotient ist $q_1 q_2$." },
    { g: "prod", ok: false, md: "The product, term by term, of two arithmetic sequences is arithmetic.", why: "$1, 2, 3$ mit sich selbst gibt $1, 4, 9$." },
    { g: "teilf", ok: true, md: "If $a_1, a_2, a_3, \\dots$ is arithmetic, then $a_2, a_4, a_6, \\dots$ is arithmetic.", why: "Die Differenz ist $2d$." },
    { g: "teilf", ok: false, md: "If $a_2, a_4, a_6, \\dots$ and $a_1, a_3, a_5, \\dots$ are both arithmetic, then $a_1, a_2, a_3, \\dots$ is arithmetic.", why: "$0, 5, 0, 5, 0, 5, \\dots$: Beide Teilfolgen sind konstant." },
    { g: "mitte", ok: true, md: "If $a_n + a_{n+2} = 2a_{n+1}$ for all $n \\ge 1$, then $a_1, a_2, a_3, \\dots$ is arithmetic.", why: "Umgestellt heißt das $a_{n+2} - a_{n+1} = a_{n+1} - a_n$: Die Differenz bleibt gleich." },
    { g: "mitte", ok: false, md: "If $a_1 + a_4 = a_2 + a_3$, then $a_1, a_2, a_3, a_4$ is arithmetic.", why: "$0, 1, 4, 5$: $0 + 5 = 1 + 4$, aber die Differenzen sind $1, 3, 1$." },
    { g: "teils", ok: true, md: "If the sum of the first $n$ terms is $3n^2 - n$ for all $n \\ge 1$, then the sequence is arithmetic.", why: "$a_n = S_n - S_{n-1} = 6n - 4$, und auch $a_1 = 2$ passt dazu." },
    { g: "teils", ok: false, md: "If the sum of the first $n$ terms is $n^2 + n + 1$ for all $n \\ge 1$, then the sequence is arithmetic.", why: "$a_1 = 3$, danach $a_n = 2n$: Die Folge $3, 4, 6, 8, \\dots$ stolpert am Anfang." },
    { g: "unend", ok: false, md: "If the sum to infinity of a geometric series exists and is positive, then all its terms are positive.", why: "$1 - \\frac12 + \\frac14 - \\dots = \\frac23$ hat negative Glieder." },
    { g: "unend", ok: true, md: "If the sum to infinity of a geometric series exists and is positive, then its first term is positive.", why: "$S = \\frac{a}{1 - q}$ mit $1 - q > 0$; $S$ und $a$ haben dasselbe Vorzeichen." },
    { g: "mono", ok: false, md: "If the partial sums $S_1, S_2, S_3, \\dots$ increase, then the terms $a_1, a_2, a_3, \\dots$ increase.", why: "$1, \\frac12, \\frac14, \\dots$: Die Glieder fallen, die Summen wachsen." },
    { g: "mono", ok: true, md: "If all terms $a_1, a_2, a_3, \\dots$ are positive, then the partial sums $S_1, S_2, S_3, \\dots$ increase.", why: "$S_{n+1} = S_n + a_{n+1} > S_n$." },
  ];
  P2.folgenaussagen = { leicht: true, make(G, params) {
    return aussagen({ label: "Paper 2 · Folgen und Reihen", st: dreiAus(FOLG, G, params),
      intro: "Which of the following statements is/are true?",
      hint: "Schreibe arithmetische Folgen als $a, a + d, a + 2d$ und geometrische als $a, aq, aq^2$ und prüfe drei Glieder.",
      schluss: "Drei Glieder genügen, um arithmetisch oder geometrisch zu widerlegen; zum Beweis braucht es das allgemeine Glied." });
  } };

  // ================================================================== Paper 2: notwendig und hinreichend

  const FRAGE = { n: "necessary but not sufficient", s: "sufficient but not necessary", ns: "necessary and sufficient" };
  const DEUTSCH = { n: "notwendig, aber nicht hinreichend", s: "hinreichend, aber nicht notwendig", ns: "notwendig und hinreichend" };
  /** Acht Bedingungen, genau eine mit der gefragten Eigenschaft. punkte: Beispiele, an denen alles geprüft wird. */
  function bedingung(G, q) {
    const cls = q.liste.map((c) => {
      const nn = q.punkte.find((p) => q.ziel(p) && !c.fn(p)), nh = q.punkte.find((p) => c.fn(p) && !q.ziel(p));
      return Object.assign({ nn, nh, art: !nn && !nh ? "ns" : !nn ? "n" : !nh ? "s" : "-" }, c);
    });
    const arten = G.shuffle(["n", "s", "ns", "n", "s"]).filter((a) => cls.some((c) => c.art === a) && cls.filter((c) => c.art !== a).length >= 7);
    const art = arten[0];
    const right = G.pick(cls.filter((c) => c.art === art));
    const why = (c) => {
      const t = [];
      if (art !== "s" && c.nn) t.push("Nicht notwendig: " + q.zeig(c.nn) + " " + q.jaNein + ", ohne dass die Bedingung gilt.");
      if (art !== "n" && c.nh) t.push("Nicht hinreichend: " + q.zeig(c.nh) + " erfüllt die Bedingung, aber " + q.nein + ".");
      if (art === "n" && !c.nn && !c.nh) t.push("Die Bedingung ist sogar gleichwertig, also auch hinreichend.");
      if (art === "s" && !c.nn && !c.nh) t.push("Die Bedingung ist sogar gleichwertig, also auch notwendig.");
      return t.join(" ");
    };
    const list = G.shuffle(cls.filter((c) => c.art !== art)).slice(0, 7);
    const warum = (art !== "s" ? "Notwendig: " + q.grund(right, "n") + " " : "") + (art !== "n" ? "Hinreichend: " + q.grund(right, "s") + " " : "") +
      (right.nh ? "Nicht hinreichend: " + q.zeig(right.nh) + " erfüllt die Bedingung, aber " + q.nein + "." : "") + (right.nn ? "Nicht notwendig: " + q.zeig(right.nn) + " " + q.jaNein + ", ohne dass die Bedingung gilt." : "");
    return probe(texte({ G, label: "Paper 2 · Notwendig und hinreichend", right: right.md, md: q.frage(FRAGE[art]),
      wrong: list.map((c) => [c.md, why(c)]),
      hint: "**Notwendig** heißt: Ohne die Bedingung geht es nicht. **Hinreichend** heißt: Die Bedingung allein genügt. Prüfe beide Richtungen getrennt.",
      explain: q.genau + " Gesucht ist die Bedingung, die " + DEUTSCH[art] + " ist: " + right.md + ". " + warum }), { k: q.k, art, right: right.md });
  }

  const QUADP = (() => { const g = []; for (let b = -8; b <= 8; b++) for (let c = -8; c <= 16; c++) g.push([b, c]); g.sort((p, q) => Math.abs(p[0]) + Math.abs(p[1]) - Math.abs(q[0]) - Math.abs(q[1])); for (let b = -32; b <= 32; b++) for (let c = -32; c <= 64; c++) if (b % 4 || c % 4) g.push([b / 4, c / 4]); return g; })();
  const D = ([b, c]) => b * b - 4 * c;
  const QBED = [
    { md: "$b^2 > 4c$", fn: (p) => D(p) > 0 }, { md: "$b^2 \\ge 4c$", fn: (p) => D(p) >= 0 }, { md: "$b^2 < 4c$", fn: (p) => D(p) < 0 },
    { md: "$c > 0$", fn: ([, c]) => c > 0 }, { md: "$c < 0$", fn: ([, c]) => c < 0, hs: "Dann ist $b^2 - 4c \\ge -4c > 0$, und das Produkt $c$ der Lösungen ist negativ." }, { md: "$b < 0$", fn: ([b]) => b < 0 }, { md: "$b > 0$", fn: ([b]) => b > 0 },
    { md: "$b < 0$ and $c > 0$", fn: ([b, c]) => b < 0 && c > 0 }, { md: "$b < 0$ and $c < 0$", fn: ([b, c]) => b < 0 && c < 0 }, { md: "$b > 0$ and $c > 0$", fn: ([b, c]) => b > 0 && c > 0 },
    { md: "$b^2 > 4c$ and $b < 0$", fn: (p) => D(p) > 0 && p[0] < 0 }, { md: "$b^2 > 4c > 0$", fn: (p) => D(p) > 0 && p[1] > 0 }, { md: "$b^2 > 4c > 0$ and $b < 0$", fn: (p) => D(p) > 0 && p[1] > 0 && p[0] < 0 },
    { md: "$b + c < -1$", fn: ([b, c]) => b + c < -1, hs: "Der Term hat bei $x = 1$ den Wert $1 + b + c < 0$; eine nach oben offene Parabel mit einem negativen Wert schneidet die $x$-Achse zweimal." }, { md: "$b + c > -1$", fn: ([b, c]) => b + c > -1, hn: "Der Term hat bei $x = 1$ den Wert $1 + b + c$, und der muss positiv sein." }, { md: "$c > b^2$ and $c > 0$", fn: ([b, c]) => c > b * b && c > 0, hs: "Dann ist $b^2 < c < 4c$, es gibt also keine reelle Nullstelle." },
    { md: "$c < b$", fn: ([b, c]) => c < b }, { md: "$c \\ge 0$", fn: ([, c]) => c >= 0, hn: "Wäre $c < 0$, dann wäre der Term nahe $x = 0$ negativ und hätte Nullstellen mit verschiedenen Vorzeichen." }, { md: "$b \\ge 0$ and $c \\ge 0$", fn: ([b, c]) => b >= 0 && c >= 0 }, { md: "$b = 0$ and $c < 0$", fn: ([b, c]) => b === 0 && c < 0 },
  ];
  const QZIEL = [
    { text: "the equation $x^2 + bx + c = 0$ to have two distinct **positive** real roots", fn: (p) => D(p) > 0 && p[0] < 0 && p[1] > 0, genau: "Zwei verschiedene positive Lösungen gibt es genau dann, wenn $b^2 > 4c$, die Summe $-b > 0$ und das Produkt $c > 0$ ist.", ja: "hat zwei verschiedene positive Lösungen", nein: "die Gleichung hat dann nicht zwei verschiedene positive Lösungen" },
    { text: "the equation $x^2 + bx + c = 0$ to have one positive and one negative real root", fn: (p) => p[1] < 0, genau: "Lösungen mit verschiedenen Vorzeichen gibt es genau dann, wenn ihr Produkt $c$ negativ ist; $b^2 > 4c$ folgt dann von selbst.", ja: "hat eine positive und eine negative Lösung", nein: "die Lösungen haben dann nicht verschiedene Vorzeichen" },
    { text: "the equation $x^2 + bx + c = 0$ to have no real roots", fn: (p) => D(p) < 0, genau: "Keine reelle Lösung gibt es genau dann, wenn $b^2 < 4c$ ist.", ja: "hat keine reelle Lösung", nein: "die Gleichung hat dann eine reelle Lösung" },
    { text: "the equation $x^2 + bx + c = 0$ to have two distinct real roots", fn: (p) => D(p) > 0, genau: "Zwei verschiedene reelle Lösungen gibt es genau dann, wenn $b^2 > 4c$ ist.", ja: "hat zwei verschiedene reelle Lösungen", nein: "die Gleichung hat dann nicht zwei verschiedene reelle Lösungen" },
    { text: "the inequality $x^2 + bx + c > 0$ to hold for all $x > 0$", fn: (p) => D(p) < 0 || (p[0] >= 0 && p[1] >= 0), genau: "Für alle $x > 0$ ist der Term genau dann positiv, wenn es keine reelle Nullstelle gibt ($b^2 < 4c$) oder keine positive ($b \\ge 0$ und $c \\ge 0$).", ja: "macht den Term für alle $x > 0$ positiv", nein: "der Term ist dann nicht für alle $x > 0$ positiv" },
  ];
  P2.quadratbedingung = { make(G, params) {
    const i = params && params.ziel != null ? G.pick([].concat(params.ziel)) % QZIEL.length : G.int(0, QZIEL.length - 1), z = QZIEL[i];
    const viele = (p) => "$b = " + String(p[0]).replace(".", "{,}") + "$, $c = " + String(p[1]).replace(".", "{,}") + "$";
    const st = bedingung(G, { k: "quadratbedingung", punkte: QUADP, liste: QBED, ziel: z.fn, genau: z.genau, zeig: viele, jaNein: z.ja, nein: z.nein,
      frage: (f) => "The numbers $b$ and $c$ are real. Which of the following conditions is **" + f + "** for " + z.text + "?",
      grund: (c, r) => (r === "n" ? c.hn || "Wann immer die genaue Beschreibung erfüllt ist, gilt auch diese Bedingung." : c.hs || "Wer diese Bedingung erfüllt, erfüllt auch die genaue Beschreibung.") });
    if (st.probe) st.probe.ziel = i;
    return st;
  } };

  P2.teilbarbedingung = { make(G) {
    const m = G.pick([6, 10, 12, 14, 15, 18, 20, 24, 28]);
    const f = faktoren(m), rad = f.reduce((s, x) => s * x[0], 1);
    const pts = Array.from({ length: 6 * m * m }, (_, i) => i + 1).slice(0, 4000);
    const [p, q] = [f[0][0], f[1][0]];
    const cand = [
      { md: "$n$ is a multiple of $" + 2 * m + "$", fn: (n) => n % (2 * m) === 0 }, { md: "$n$ is a multiple of $" + 3 * m + "$", fn: (n) => n % (3 * m) === 0 },
      { md: "$n$ is a multiple of $" + p + "$", fn: (n) => n % p === 0 }, { md: "$n$ is a multiple of $" + q + "$", fn: (n) => n % q === 0 },
      { md: "$n$ is a multiple of $" + p + "$ or of $" + q + "$", fn: (n) => n % p === 0 || n % q === 0 },
      { md: "$n^2$ is a multiple of $" + m + "$", fn: (n) => (n * n) % m === 0 }, { md: "$n^2$ is a multiple of $" + m * m + "$", fn: (n) => (n * n) % (m * m) === 0 },
      { md: "$2n$ is a multiple of $" + m + "$", fn: (n) => (2 * n) % m === 0 }, { md: "$2n$ is a multiple of $" + 2 * m + "$", fn: (n) => (2 * n) % (2 * m) === 0 },
      { md: "$n + " + m + "$ is a multiple of $" + 2 * m + "$", fn: (n) => (n + m) % (2 * m) === 0 }, { md: "$n(n + 1)$ is a multiple of $" + m + "$", fn: (n) => (n * (n + 1)) % m === 0 },
      { md: "$n$ is a multiple of both $" + f[0][0] ** f[0][1] + "$ and $" + f[1][0] ** f[1][1] + "$", fn: (n) => n % f[0][0] ** f[0][1] === 0 && n % f[1][0] ** f[1][1] === 0 },
      { md: "$n - 1$ is a multiple of $" + m + "$", fn: (n) => (n - 1) % m === 0 }, { md: "$n$ and $" + m + "$ have a common factor greater than $1$", fn: (n) => gcd(n, m) > 1 },
    ];
    if (rad !== m) cand.push({ md: "$n$ is a multiple of $" + rad + "$", fn: (n) => n % rad === 0 });
    const st = bedingung(G, { k: "teilbarbedingung", punkte: pts, liste: cand, ziel: (n) => n % m === 0, zeig: (n) => "$n = " + n + "$",
      jaNein: "ist ein Vielfaches von $" + m + "$", nein: "$n$ ist kein Vielfaches von $" + m + "$",
      genau: "$" + m + " = " + ftxt(m) + "$.",
      frage: (fr) => "The number $n$ is a positive integer. Which of the following conditions is **" + fr + "** for $n$ to be a multiple of $" + m + "$?",
      grund: (c, r) => (r === "n" ? "Ist $n$ ein Vielfaches von $" + m + "$, dann trifft auch die Bedingung zu." : "Aus der Bedingung folgt, dass alle Primfaktoren von $" + m + "$ mit genügend hohem Exponenten in $n$ stecken.") });
    if (st.probe) st.probe.m = m;
    return st;
  } };

  // ================================================================== Paper 2: Fehler in Beweisen (sieben Zeilen)

  const FEHLER = {
    // Wurzelgleichung: Scheinlösung am Ende, falsches Ausmultiplizieren oder alles richtig
    wurzel(G) {
      const art = G.pick(["schein", "schein", "binom", "gut"]);
      for (;;) {
        const b = G.int(1, 6), a = G.int(-5, 24);
        if (art === "binom") {
          let w = -1; for (let k = 1; k < 9; k++) if (k * (k + 1) === a + b * b) w = k;
          if (w < 0 || a < 1) continue;
          return { at: 3, claim: "solve $\\sqrt{x + " + a + "} = x - " + b + "$ for real $x$", lines: ["$\\sqrt{x + " + a + "} = x - " + b + "$", "$x + " + a + " = (x - " + b + ")^2$", "$x + " + a + " = x^2 - " + b * b + "$",
            "$x^2 - x - " + (a + b * b) + " = 0$", "$(x - " + (w + 1) + ")(x + " + w + ") = 0$", "$x = " + (w + 1) + "$ or $x = -" + w + "$", "Only $x = " + (w + 1) + "$ makes $x - " + b + "$ and the square root agree in sign, so $x = " + (w + 1) + "$ is the only possible solution."],
            warum: "$(x - " + b + ")^2 = x^2 - " + 2 * b + "x + " + b * b + "$: Das gemischte Glied fehlt, und das Vorzeichen von $" + b * b + "$ stimmt nicht.", sonst: { 2: "Quadrieren ist als Folgerung erlaubt; es kann nur zusätzliche Lösungen erzeugen." } };
        }
        // x + a = (x-b)^2: x^2 - (2b+1)x + b^2 - a = 0
        const disc = (2 * b + 1) ** 2 - 4 * (b * b - a), w = Math.sqrt(disc);
        if (!Number.isInteger(w) || w === 0 || a <= 0) continue;
        const u = (2 * b + 1 - w) / 2, v = (2 * b + 1 + w) / 2;
        if (!Number.isInteger(u) || u >= b || u === 0 || v <= b) continue;
        const lines = ["$\\sqrt{x + " + a + "} = x - " + b + "$", "$x + " + a + " = (x - " + b + ")^2$", "$x + " + a + " = x^2 - " + 2 * b + "x + " + b * b + "$",
          "$x^2 - " + (2 * b + 1) + "x" + (b * b - a ? " " + sgn(b * b - a) : "") + " = 0$", "$(x " + sgn(-u) + ")(x - " + v + ") = 0$", "$x = " + u + "$ or $x = " + v + "$"];
        const claim = "solve $\\sqrt{x + " + a + "} = x - " + b + "$ for real $x$";
        if (art === "gut") return { at: 0, claim, lines: lines.concat(["Substituting into the first line, $x = " + u + "$ fails and $x = " + v + "$ works, so $x = " + v + "$ is the only solution."]),
          warum: "Quadrieren kann Scheinlösungen erzeugen; Zeile VII prüft genau das und streicht $x = " + u + "$ (dort ist die rechte Seite $" + (u - b) + " < 0$).", sonst: { 2: "Quadrieren ist als Folgerung erlaubt, weil am Ende geprüft wird.", 7: "Die Probe stimmt: Für $x = " + u + "$ ist die rechte Seite negativ, die Wurzel nicht." } };
        return { at: 7, claim, lines: lines.concat(["Therefore the equation has exactly two solutions, $x = " + u + "$ and $x = " + v + "$."]),
          warum: "Die Zeilen I bis VI sagen nur: **Wenn** $x$ eine Lösung ist, **dann** $x = " + u + "$ oder $x = " + v + "$. Für $x = " + u + "$ ist die rechte Seite $" + (u - b) + "$ negativ: eine Scheinlösung durch das Quadrieren.", sonst: { 2: "Quadrieren ist als Folgerung erlaubt; der Fehler entsteht erst, wenn man am Ende nicht prüft." } };
      }
    },
    irrational(G) {
      const m = G.pick([12, 18, 20, 8, 2028, 2025, 45, 50, 6, 10, 2026, 2027, 15, 21]);
      const frei = faktoren(m).every((x) => x[1] === 1);
      const g = faktoren(m).reduce((s, x) => s * x[0] ** Math.ceil(x[1] / 2), 1);
      return { at: frei ? 0 : 4, claim: "prove that $\\sqrt{" + m + "}$ is irrational",
        lines: ["Suppose that $\\sqrt{" + m + "} = \\frac{a}{b}$, where $a$ and $b$ are positive integers with no common factor greater than $1$.", "Then $a^2 = " + m + "b^2$.", "So $a^2$ is a multiple of $" + m + "$.", "So $a$ is a multiple of $" + m + "$.",
          "Write $a = " + m + "k$. Then $" + m + "^2k^2 = " + m + "b^2$, so $b^2 = " + m + "k^2$.", "In the same way as before, $b$ is a multiple of $" + m + "$.", "So $a$ and $b$ have the common factor $" + m + "$, which contradicts line I. Hence $\\sqrt{" + m + "}$ is irrational."],
        warum: frei ? "Der Schluss von $a^2$ auf $a$ in Zeile IV ist erlaubt, weil in $" + m + " = " + ftxt(m) + "$ jeder Primfaktor nur einmal vorkommt."
          : "Aus »$" + m + "$ teilt $a^2$« folgt nicht »$" + m + "$ teilt $a$«: $" + m + " = " + ftxt(m) + "$ enthält einen Primfaktor mehrfach. Gegenbeispiel: $a = " + g + "$, $a^2 = " + g * g + "$ ist ein Vielfaches von $" + m + "$." + (m === 2025 ? " Die Behauptung ist sogar falsch: $\\sqrt{2025} = 45$." : " (Die Behauptung stimmt trotzdem, nur der Beweis nicht.)"),
        sonst: { 1: "So beginnt ein Widerspruchsbeweis: Jeder Bruch lässt sich vollständig kürzen.", 4: "Hier erlaubt: In $" + m + "$ kommt jeder Primfaktor nur einmal vor." } };
    },
    bruch(G) {
      const b = G.int(2, 5), a = (b - 1) * G.int(1, 5), g = (a * b) / (b - 1), art = G.pick(["nenner", "nenner", "teilen", "gut"]);
      if (art === "nenner") return { at: 2, claim: "solve the inequality $\\dfrac{x}{x - " + a + "} \\ge " + b + "$ for real $x \\ne " + a + "$",
        lines: ["$\\dfrac{x}{x - " + a + "} \\ge " + b + "$", "$x \\ge " + b + "(x - " + a + ")$", "$x \\ge " + b + "x - " + a * b + "$", "$" + a * b + " \\ge " + (b === 2 ? "" : b - 1) + "x$", "$x \\le " + g + "$", "The value $x = " + a + "$ is excluded, because the denominator would be zero.", "So the solutions are all real $x \\le " + g + "$ except $x = " + a + "$."],
        warum: "Multiplizieren mit $x - " + a + "$ erhält das Zeichen nur, wenn $x > " + a + "$ ist. Für $x < " + a + "$ dreht es sich um: $x = 0$ steht in der angeblichen Lösungsmenge, aber $\\frac{0}{-" + a + "} = 0 \\not\\ge " + b + "$. Richtig ist $" + a + " < x \\le " + g + "$.", sonst: { 6: "Der Ausschluss von $x = " + a + "$ stimmt; der Fehler liegt früher." } };
      const kopf = ["$x \\ge " + b + "(x - " + a + ")$", "$x \\ge " + b + "x - " + a * b + "$", "$x - " + b + "x \\ge -" + a * b + "$", "$-" + (b === 2 ? "" : b - 1) + "x \\ge -" + a * b + "$"];
      if (art === "teilen") return { at: 5, claim: "solve the inequality $x \\ge " + b + "(x - " + a + ")$ for real $x$", lines: kopf.concat(["$x \\ge " + g + "$", "The value $x = " + g + "$ itself gives equality in the first line.", "So the least solution is $x = " + g + "$."]),
        warum: "Beim Teilen durch die negative Zahl $" + (1 - b) + "$ dreht sich das Zeichen um: $x \\le " + g + "$. Probe: $x = 0$ erfüllt Zeile I ($0 \\ge -" + a * b + "$), nicht aber $x \\ge " + g + "$.", sonst: { 6: "Das stimmt für sich genommen; der Fehler liegt eine Zeile früher.", 7: "Folgt aus Zeile V; dort liegt der Fehler." } };
      return { at: 0, claim: "solve the inequality $x \\ge " + b + "(x - " + a + ")$ for real $x$", lines: kopf.concat(["$x \\le " + g + "$", "The value $x = " + g + "$ itself gives equality in the first line.", "So the greatest solution is $x = " + g + "$."]),
        warum: "In Zeile V wird durch die negative Zahl $" + (1 - b) + "$ geteilt, und das Zeichen dreht sich, wie es sein muss.", sonst: { 5: "Beim Teilen durch eine negative Zahl dreht sich das Zeichen; genau das ist hier passiert." } };
    },
    parität(G) {
      const p = G.pick([3, 5, 7, 9, 11]), q = G.pick([2, 4, 6, 8, 10]), art = G.pick(["umkehr", "umkehr", "gut", "gleichk", "gutk"]);
      if (art === "umkehr") return { at: 7, claim: "prove that, for every integer $n$, if $" + p + "n + " + q + "$ is odd then $n$ is odd",
        lines: ["Let $n$ be odd.", "Then $n = 2k + 1$ for some integer $k$.", "So $" + p + "n + " + q + " = " + p + "(2k + 1) + " + q + "$.", "This equals $" + 2 * p + "k + " + (p + q) + "$.", "This equals $2(" + p + "k + " + (p + q - 1) / 2 + ") + 1$.", "So $" + p + "n + " + q + "$ is odd.", "Therefore, if $" + p + "n + " + q + "$ is odd, then $n$ is odd."],
        warum: "Bewiesen ist »$n$ ungerade $\\Rightarrow$ $" + p + "n + " + q + "$ ungerade«. Zeile VII behauptet die **Umkehrung**. Sie stimmt hier zwar, folgt aber nicht aus den Zeilen davor; nötig wäre die Kontraposition.", sonst: { 1: "Eine Annahme ist kein Fehler; die Frage ist, was am Ende daraus geschlossen wird." } };
      if (art === "gut") return { at: 0, claim: "prove that, for every integer $n$, if $" + p + "n + " + q + "$ is odd then $n$ is odd",
        lines: ["Let $n$ be even.", "Then $n = 2k$ for some integer $k$.", "So $" + p + "n + " + q + " = " + 2 * p + "k + " + q + "$.", "This equals $2(" + p + "k + " + q / 2 + ")$.", "So $" + p + "n + " + q + "$ is even.", "Hence, if $n$ is not odd, then $" + p + "n + " + q + "$ is not odd.", "Therefore, if $" + p + "n + " + q + "$ is odd, then $n$ is odd."],
        warum: "Das ist ein sauberer Beweis durch **Kontraposition**: »nicht B $\\Rightarrow$ nicht A« ist gleichwertig zu »A $\\Rightarrow$ B«.", sonst: { 1: "Bei der Kontraposition beginnt man mit der Verneinung der Folgerung, also mit geradem $n$.", 7: "Der Übergang zur Kontraposition ist erlaubt: Beide Aussagen sind gleichwertig." } };
      if (art === "gleichk") return { at: 2, claim: "prove that the sum of the squares of two odd integers is never a multiple of $4$",
        lines: ["Let $a$ and $b$ be odd integers.", "Then $a = 2k + 1$ and $b = 2k + 1$ for some integer $k$.", "So $a^2 + b^2 = 2(2k + 1)^2$.", "This equals $8k^2 + 8k + 2$.", "This equals $4(2k^2 + 2k) + 2$.", "So $a^2 + b^2$ leaves remainder $2$ when divided by $4$.", "Therefore $a^2 + b^2$ is never a multiple of $4$."],
        warum: "Mit demselben $k$ wäre $a = b$. Zwei beliebige ungerade Zahlen brauchen zwei Buchstaben: $a = 2k + 1$, $b = 2m + 1$. So ist nur der Sonderfall $a = b$ bewiesen.", sonst: { 7: "Das folgt aus Zeile VI, gilt aber nur für $a = b$; der Fehler liegt früher." } };
      return { at: 0, claim: "prove that the sum of the squares of two odd integers is never a multiple of $4$",
        lines: ["Let $a$ and $b$ be odd integers.", "Then $a = 2k + 1$ and $b = 2m + 1$ for some integers $k$ and $m$.", "So $a^2 + b^2 = (4k^2 + 4k + 1) + (4m^2 + 4m + 1)$.", "This equals $4(k^2 + k + m^2 + m) + 2$.", "The number in the bracket is an integer.", "So $a^2 + b^2$ leaves remainder $2$ when divided by $4$.", "Therefore $a^2 + b^2$ is never a multiple of $4$."],
        warum: "Zwei Zahlen, zwei Buchstaben: Damit gilt die Rechnung für beliebige ungerade $a$ und $b$.", sonst: { 2: "Zwei verschiedene Buchstaben sind hier genau richtig." } };
    },
    ausklammern(G) {
      const [w, s, u, v] = G.pick([["1", "\\tfrac{1}{2}", "\\tfrac{\\pi}{6}", "\\tfrac{5\\pi}{6}"], ["\\sqrt{2}", "\\tfrac{\\sqrt{2}}{2}", "\\tfrac{\\pi}{4}", "\\tfrac{3\\pi}{4}"], ["\\sqrt{3}", "\\tfrac{\\sqrt{3}}{2}", "\\tfrac{\\pi}{3}", "\\tfrac{2\\pi}{3}"]]);
      const art = G.pick(["weg", "weg", "zweite", "gut"]), wc = w === "1" ? "" : w;
      const kopf = ["$2\\sin x \\cos x = " + wc + "\\cos x$", "$2\\sin x \\cos x - " + wc + "\\cos x = 0$", "$\\cos x \\,(2\\sin x - " + w + ") = 0$"], claim = "find all solutions of $2\\sin x \\cos x = " + wc + "\\cos x$ with $0 \\le x \\le \\pi$";
      if (art === "weg") return { at: 4, claim, lines: kopf.concat(["So $2\\sin x - " + w + " = 0$.", "So $\\sin x = " + s + "$.", "In the given interval this gives $x = " + u + "$ or $x = " + v + "$.", "Therefore the equation has exactly two solutions in the interval."]),
        warum: "Ein Produkt ist null, wenn **einer** der Faktoren null ist. Der Fall $\\cos x = 0$ fehlt und mit ihm die Lösung $x = \\tfrac{\\pi}{2}$.", sonst: { 6: "Beide Winkel stimmen: Der Sinus ist im ersten und zweiten Quadranten positiv.", 7: "Folgt aus Zeile VI; verloren ging die dritte Lösung früher." } };
      if (art === "zweite") return { at: 6, claim, lines: kopf.concat(["So $\\cos x = 0$ or $2\\sin x - " + w + " = 0$.", "So $\\cos x = 0$ or $\\sin x = " + s + "$.", "In the given interval this gives $x = \\tfrac{\\pi}{2}$ or $x = " + u + "$.", "Therefore the equation has exactly two solutions in the interval."]),
        warum: "$\\sin x = " + s + "$ hat in $[0, \\pi]$ **zwei** Lösungen: neben $x = " + u + "$ auch $x = \\pi - " + u + " = " + v + "$.", sonst: { 4: "Beide Faktoren werden berücksichtigt, so muss es sein." } };
      return { at: 0, claim, lines: kopf.concat(["So $\\cos x = 0$ or $2\\sin x - " + w + " = 0$.", "So $\\cos x = 0$ or $\\sin x = " + s + "$.", "In the given interval this gives $x = \\tfrac{\\pi}{2}$, $x = " + u + "$ or $x = " + v + "$.", "Therefore the equation has exactly three solutions in the interval."]),
        warum: "Beide Faktoren werden berücksichtigt, und der Sinuswert liefert zwei Winkel: drei Lösungen.", sonst: { 4: "Beide Faktoren werden berücksichtigt, so muss es sein.", 6: "Alle drei Winkel liegen in $[0, \\pi]$ und erfüllen die Gleichung." } };
    },
    mittelwert(G) {
      const k = G.int(2, 9), q = k * k, art = G.pick(["rueck", "rueck", "null", "gut"]);
      if (art === "rueck") return { at: 6, claim: "prove that $a + \\dfrac{" + q + "}{a} \\ge " + 2 * k + "$ for every positive real number $a$",
        lines: ["Suppose that $a + \\dfrac{" + q + "}{a} \\ge " + 2 * k + "$, where $a > 0$.", "Multiplying by $a$ gives $a^2 + " + q + " \\ge " + 2 * k + "a$.", "So $a^2 - " + 2 * k + "a + " + q + " \\ge 0$.", "So $(a - " + k + ")^2 \\ge 0$.", "Line IV is true for every real number $a$.", "Since a true statement has been deduced from line I, line I is true.", "Therefore $a + \\dfrac{" + q + "}{a} \\ge " + 2 * k + "$ for every positive $a$."],
        warum: "Aus etwas Falschem kann auch Wahres folgen; dass aus I eine wahre Aussage folgt, beweist I nicht. Man muss die Kette **rückwärts** gehen (jeder Schritt ist umkehrbar), also bei $(a - " + k + ")^2 \\ge 0$ beginnen.", sonst: { 1: "Eine Annahme ist noch kein Fehler; entscheidend ist, was daraus gefolgert wird.", 2: "Wegen $a > 0$ bleibt das Zeichen erhalten." } };
      const start = ["For every real number $a$, $(a - " + k + ")^2 \\ge 0$.", "So $a^2 - " + 2 * k + "a + " + q + " \\ge 0$.", "So $a^2 + " + q + " \\ge " + 2 * k + "a$."];
      if (art === "null") return { at: 4, claim: "prove that $a + \\dfrac{" + q + "}{a} \\ge " + 2 * k + "$ for every non-zero real number $a$",
        lines: start.concat(["Dividing by $a$ gives $a + \\dfrac{" + q + "}{a} \\ge " + 2 * k + "$.", "Equality holds when $a = " + k + "$.", "So the value $" + 2 * k + "$ is attained.", "Therefore $" + 2 * k + "$ is the least value of $a + \\dfrac{" + q + "}{a}$ for non-zero $a$."]),
        warum: "$a$ darf hier auch negativ sein, dann dreht sich das Zeichen beim Teilen. Gegenbeispiel: $a = -1$ gibt $-" + (q + 1) + " < " + 2 * k + "$.", sonst: { 5: "$a = " + k + "$ gibt wirklich Gleichheit; der Fehler liegt eine Zeile früher.", 7: "Falsch, aber nur als Folge eines früheren Fehlers." } };
      return { at: 0, claim: "prove that the least value of $a + \\dfrac{" + q + "}{a}$ for positive real $a$ is $" + 2 * k + "$",
        lines: start.concat(["Since $a > 0$, dividing by $a$ gives $a + \\dfrac{" + q + "}{a} \\ge " + 2 * k + "$.", "Equality holds when $a = " + k + "$, which is positive.", "So the value $" + 2 * k + "$ is attained.", "Therefore $" + 2 * k + "$ is the least value of $a + \\dfrac{" + q + "}{a}$ for positive $a$."]),
        warum: "Die Kette beginnt bei einer wahren Aussage, teilt durch eine positive Zahl und zeigt, dass der Wert angenommen wird. Alle drei Punkte sind nötig.", sonst: { 4: "Wegen $a > 0$ bleibt das Zeichen erhalten.", 6: "Ohne diese Zeile wäre $" + 2 * k + "$ nur eine untere Schranke." } };
    },
  };
  const Z7 = ["I", "II", "III", "IV", "V", "VI", "VII"];
  P2.beweiszeile = { make(G, params) {
    const wahl = [].concat((params && params.beweis) || []).filter((k) => FEHLER[k]);
    const key = G.pick(wahl.length ? wahl : Object.keys(FEHLER));
    const f = FEHLER[key](G);
    const sonst = f.sonst || {};
    const options = Z7.map((z, i) => {
      if (f.at === i + 1) return { md: "Line " + z, correct: true };
      const extra = sonst[i + 1];
      return { md: "Line " + z, why: extra || (f.at === 0 ? "Zeile " + z + " folgt korrekt aus dem Vorigen." : i + 1 < f.at ? "Zeile " + z + " ist in Ordnung; der erste Fehler kommt später." : "Zeile " + z + " folgt aus der Zeile davor; der erste Fehler liegt früher.") };
    });
    options.push(f.at === 0 ? { md: "None of the lines: the argument is correct", correct: true } : { md: "None of the lines: the argument is correct", why: "Eine Zeile folgt nicht aus dem, was davor steht. Prüfe bei jeder Zeile: Welche Regel wird benutzt, und gilt sie hier?" });
    return probe(base("Paper 2 · Fehler im Beweis", "A student wants to " + f.claim + ". The student writes:\n\n" + f.lines.map((l, i) => "**" + Z7[i] + "**  " + l).join("\n\n") + "\n\nIn which line does the **first** error occur?", options,
      "Frage bei jeder Zeile: Folgt sie wirklich aus der vorigen, für alle erlaubten Werte? Achte auf Quadrieren, Teilen und Umkehrschlüsse.",
      (f.at ? "Der erste Fehler steht in Zeile " + Z7[f.at - 1] + ". " : "Der Beweis ist fehlerfrei. ") + f.warum), { k: "beweiszeile", key, at: f.at, claim: f.claim });
  } };

  // ================================================================== Paper 2: Verneinung, Logikrätsel, Sprache

  P2.verneinung = { leicht: true, make(G) {
    // zwei verschiedene Funktionen: Mit nur einer wären viele dieser Aussagen immer wahr und mehrere Optionen gleichwertig
    const T = G.pick([
      { p: "$f(x) > g(y)$", n: "$f(x) \\le g(y)$", w: "$f(x) < g(y)$", grund: "Das Gegenteil von $>$ ist $\\le$, nicht $<$." },
      { p: "$f(x) \\le g(y)$", n: "$f(x) > g(y)$", w: "$f(x) \\ge g(y)$", grund: "Das Gegenteil von $\\le$ ist $>$, nicht $\\ge$." },
      { p: "$|f(x) - g(y)| < 1$", n: "$|f(x) - g(y)| \\ge 1$", w: "$|f(x) - g(y)| > 1$", grund: "Das Gegenteil von $<$ ist $\\ge$, nicht $>$." },
      { p: "if $f(x) > 0$, then $g(y) > 0$", n: "$f(x) > 0$ and $g(y) \\le 0$", w: "if $f(x) > 0$, then $g(y) \\le 0$", grund: "»Wenn A, dann B« ist nur falsch, wenn A gilt und B nicht: Die Verneinung ist ein **und**, kein neues »wenn, dann«." },
      { p: "$f(x) = 0$ or $g(y) = 0$", n: "$f(x) \\ne 0$ and $g(y) \\ne 0$", w: "$f(x) \\ne 0$ or $g(y) \\ne 0$", grund: "Aus »oder« wird beim Verneinen »und« (De Morgan)." },
      { p: "$f(x) > 0$ and $g(y) > 0$", n: "$f(x) \\le 0$ or $g(y) \\le 0$", w: "$f(x) \\le 0$ and $g(y) \\le 0$", grund: "Aus »und« wird beim Verneinen »oder« (De Morgan)." },
    ]);
    const satz = (a, b, p) => (a && b ? "For every real number $x$ and every real number $y$, " + p + "." : a ? "For every real number $x$ there is a real number $y$ such that " + p + "." : b ? "There is a real number $x$ such that, for every real number $y$, " + p + "." : "There are real numbers $x$ and $y$ such that " + p + ".");
    const [a, b] = G.pick([[true, false], [false, true], [true, true], [false, false]]);
    const wrong = [];
    for (const x of [true, false]) for (const y of [true, false]) for (const n of [true, false]) {
      if (x === !a && y === !b && n) continue;
      const t = [];
      if (x === a) t.push("Der Quantor für $x$ wurde nicht umgekehrt.");
      if (y === b) t.push("Der Quantor für $y$ wurde nicht umgekehrt.");
      if (!n) t.push(T.grund);
      wrong.push([satz(x, y, n ? T.n : T.w), t.join(" ")]);
    }
    return probe(texte({ G, label: "Paper 2 · Verneinung", right: satz(!a, !b, T.n),
      md: "The functions $f$ and $g$ are defined for all real numbers. Which of the following is the **negation** of this statement?\n\n> " + satz(a, b, T.p), wrong,
      hint: "Gehe von links nach rechts: Jeder Quantor kippt, die Reihenfolge bleibt, am Ende wird die Aussage selbst verneint.",
      explain: "Beim Verneinen wird aus »für alle« ein »es gibt« und umgekehrt, die Reihenfolge der Variablen bleibt. Danach wird die Aussage verneint: aus " + T.p + " wird " + T.n + ". " + T.grund }), { k: "verneinung", a, b, p: T.p });
  } };

  P2.wahrluegner = { make(G) {
    const NAMEN = G.pick([["Ada", "Bo", "Cy"], ["Alma", "Ben", "Cora"], ["Ali", "Bea", "Carl"], ["Amy", "Bill", "Cleo"]]);
    const zahl = (w) => w.filter(Boolean).length;
    for (;;) {
      const st = [0, 1, 2].map((i) => {
        const [j, k] = G.shuffle([0, 1, 2].filter((x) => x !== i));
        return G.pick([
          { en: NAMEN[j] + " is a liar.", de: NAMEN[j] + " lügt", fn: (w) => !w[j] },
          { en: NAMEN[j] + " and " + NAMEN[k] + " are both liars.", de: NAMEN[j] + " und " + NAMEN[k] + " lügen beide", fn: (w) => !w[j] && !w[k] },
          { en: "At least one of " + NAMEN[j] + " and " + NAMEN[k] + " is a truth-teller.", de: "mindestens einer von " + NAMEN[j] + " und " + NAMEN[k] + " sagt die Wahrheit", fn: (w) => w[j] || w[k] },
          { en: NAMEN[j] + " and I are of the same type.", de: NAMEN[j] + " und " + NAMEN[i] + " sind vom selben Typ", fn: (w) => w[j] === w[i] },
          { en: NAMEN[j] + " and " + NAMEN[k] + " are of different types.", de: NAMEN[j] + " und " + NAMEN[k] + " sind von verschiedenem Typ", fn: (w) => w[j] !== w[k] },
          { en: "Exactly one of the three of us is a truth-teller.", de: "genau einer der drei sagt die Wahrheit", fn: (w) => zahl(w) === 1 },
          { en: "Exactly two of the three of us are truth-tellers.", de: "genau zwei der drei sagen die Wahrheit", fn: (w) => zahl(w) === 2 },
          { en: "If " + NAMEN[j] + " is a truth-teller, then " + NAMEN[k] + " is a liar.", de: "wenn " + NAMEN[j] + " die Wahrheit sagt, dann lügt " + NAMEN[k], fn: (w) => !w[j] || !w[k] },
        ]);
      });
      if (new Set(st.map((s) => s.en)).size < 3) continue;
      const alle = [0, 1, 2, 3, 4, 5, 6, 7].map((m) => [0, 1, 2].map((i) => !!((m >> i) & 1)));
      const passt = alle.filter((w) => st.every((s, i) => s.fn(w) === w[i]));
      if (passt.length !== 1) continue;
      const loes = passt[0];
      const und = (l) => (l.length === 0 ? "none of them" : l.length === 3 ? "all three" : l.length === 1 ? l[0] + " only" : l[0] + " and " + l[1] + " only");
      const ord = COMBO_SETS.map((s) => [0, 1, 2].map((i) => s.includes(i)));
      const warum = (w) => { const i = [0, 1, 2].find((x) => st[x].fn(w) !== w[x]); return w[i] ? "Dann sagte " + NAMEN[i] + " die Wahrheit, aber »" + st[i].de + "« träfe nicht zu." : "Dann löge " + NAMEN[i] + ", aber »" + st[i].de + "« träfe zu."; };
      const options = ord.map((w) => { const md = und(NAMEN.filter((_, i) => w[i])); return w.every((x, i) => x === loes[i]) ? { md, correct: true } : { md, why: warum(w) }; });
      const start = [0, 1, 2].find((i) => alle.filter((w) => w[i] === loes[i] && st[i].fn(w) === w[i]).length <= 2);
      return probe(base("Paper 2 · Logikrätsel", "Each of " + NAMEN[0] + ", " + NAMEN[1] + " and " + NAMEN[2] + " is either a truth-teller, who always tells the truth, or a liar, who always lies. They say:\n\n" + st.map((s, i) => "**" + NAMEN[i] + ":** " + s.en).join("\n\n") + "\n\nWhich of them are truth-tellers?", options,
        "Nimm an, eine Person sagt die Wahrheit, und verfolge die Folgen. Kommt ein Widerspruch, lügt sie; dann gilt das **Gegenteil** ihrer Aussage.",
        "Prüfe die Lösung: " + NAMEN.map((n, i) => n + (loes[i] ? " sagt die Wahrheit, und »" + st[i].de + "« stimmt" : " lügt, und »" + st[i].de + "« ist falsch")).join("; ") + ". Alle anderen sieben Fälle widersprechen sich selbst" + (start != null ? "; am schnellsten beginnt man bei " + NAMEN[start] : "") + "."), { k: "wahrluegner", texte: st.map((s) => s.en), loes });
    }
  } };

  P2.karten = { leicht: true, make(G) {
    const V = G.pick(["A", "E", "U"]), K = G.pick(["K", "R", "T", "D"]), g = G.pick(["2", "4", "6", "8"]), u = G.pick(["3", "5", "7", "9"]);
    const regel = G.pick([
      { en: "If a card has a vowel on one side, then it has an even number on the other side.", fn: (v, e) => !v || e },
      { en: "A card has a vowel on one side only if it has an odd number on the other side.", fn: (v, e) => !v || !e },
      { en: "A card has a vowel on one side if it has an even number on the other side.", fn: (v, e) => !e || v },
      { en: "A card has a vowel on one side if and only if it has an even number on the other side.", fn: (v, e) => v === e },
      { en: "No card has a consonant on one side and an odd number on the other side.", fn: (v, e) => v || e },
      { en: "If a card has an odd number on one side, then it has a vowel on the other side.", fn: (v, e) => e || v },
    ]);
    const karten = [{ t: V, v: true }, { t: K, v: false }, { t: g, e: true }, { t: u, e: false }];
    // muss umgedreht werden, wenn eine der beiden möglichen Rückseiten die Regel verletzt
    const muss = karten.map((c) => [true, false].some((x) => !(c.v !== undefined ? regel.fn(c.v, x) : regel.fn(x, c.e))));
    const name = (s) => { const l = karten.filter((_, i) => s[i]).map((c) => c.t); return l.length === 0 ? "none of the cards" : l.length === 4 ? "all four cards" : l.length === 1 ? l[0] + " only" : l.slice(0, -1).join(", ") + " and " + l[l.length - 1] + " only"; };
    const rueck = (c) => (c.v !== undefined ? (regel.fn(c.v, true) ? "eine ungerade Zahl" : "eine gerade Zahl") : regel.fn(true, c.e) ? "ein Konsonant" : "ein Vokal");
    const why = (s) => karten.map((c, i) => (muss[i] && !s[i] ? "**" + c.t + "** fehlt: Wäre dahinter " + rueck(c) + ", wäre die Regel verletzt." : !muss[i] && s[i] ? "**" + c.t + "** ist überflüssig: Keine Rückseite könnte die Regel verletzen." : null)).filter(Boolean).join(" ");
    const mengen = []; for (let m = 0; m < 16; m++) mengen.push([0, 1, 2, 3].map((i) => !!((m >> i) & 1)));
    const typ = [[1, 0, 0, 0], [1, 0, 1, 0], [1, 0, 0, 1], [1, 1, 1, 1], [0, 0, 1, 1], [0, 1, 1, 0], [0, 1, 0, 1], [1, 0, 1, 1], [0, 0, 0, 1], [0, 0, 1, 0], [1, 1, 0, 0]].map((s) => s.map(Boolean));
    const gleich = (a, b) => a.every((x, i) => x === b[i]);
    const wrong = typ.concat(G.shuffle(mengen)).filter((s) => !gleich(s, muss)).map((s) => [name(s), why(s)]);
    return probe(texte({ G, label: "Paper 2 · Implikation prüfen", right: name(muss),
      md: "Each of four cards has a letter on one side and a positive integer on the other side. The visible sides show\n\n$$\\boxed{\\text{" + V + "}} \\qquad \\boxed{\\text{" + K + "}} \\qquad \\boxed{\\text{" + g + "}} \\qquad \\boxed{\\text{" + u + "}}$$\n\nSomeone claims:\n\n> " + regel.en + "\n\nExactly which cards must be turned over to decide whether the claim is true for these four cards?",
      wrong, hint: "Frage bei jeder Karte einzeln: Gibt es eine Rückseite, die die Behauptung widerlegt? Nur solche Karten zählen.",
      explain: "Eine Karte muss umgedreht werden, wenn eine mögliche Rückseite die Regel verletzt. " + karten.map((c, i) => "**" + c.t + "**: " + (muss[i] ? rueck(c) + " dahinter würde sie widerlegen" : "keine Rückseite könnte sie widerlegen")).join("; ") + ". **Falle:** die Karte umdrehen, die die Regel nur bestätigen könnte." }), { k: "karten", regel: regel.en, V, K, g, u });
  } };

  P2.kettenschluss = { jahr: true, make(G) {
    const g = G.int(2, 6); let u, v; do { u = G.int(1, 5); v = G.int(1, 5); } while (gcd(u, v) > 1 || u === v || u * v === 1);
    const a = g * u, b = g * v;
    const n = (m) => { let z = 0; for (let k = 1; k <= Y; k++) if (k % m === Y % m) z++; return z; };
    const r = n(g), L = (a * b) / g;
    return probe(zahlen({ G, label: "Paper 2 · Kettenschlüsse", min: 1, right: r,
      md: "For each positive integer $n$, $P(n)$ is a statement about $n$. It is known that\n\n- $P(" + Y + ")$ is true,\n- if $P(n)$ is true, then $P(n + " + a + ")$ is true,\n- if $P(n)$ is true and $n > " + b + "$, then $P(n - " + b + ")$ is true.\n\nFor how many integers $n$ with $1 \\le n \\le " + Y + "$ **must** $P(n)$ be true?",
      wrong: [
        [n(b), "Das berücksichtigt nur die Schritte um $" + b + "$ nach unten; dazwischen darf man auch um $" + a + "$ nach oben gehen."],
        [n(a), "Hier wurde nur mit Schritten der Weite $" + a + "$ gerechnet."],
        [n(L), "Entscheidend ist der **größte gemeinsame Teiler** der Schrittweiten, nicht ihr kleinstes gemeinsames Vielfaches."],
        [Y, "Alle Schritte sind Vielfache von $" + g + "$; der Rest bei Division durch $" + g + "$ ändert sich nie."],
        [Math.floor(Y / g) === r ? r + 1 : Math.floor(Y / g), "Randzahl: Zähle die Zahlen mit demselben Rest wie $" + Y + "$ genau nach."],
        [n(a + b), "Die Schrittweiten werden nicht addiert."],
        [Math.floor(Y / a) + Math.floor(Y / b), "Die beiden Regeln lassen sich abwechselnd anwenden; einfach zu addieren genügt nicht."],
        [Y - r, "Das sind die Zahlen, über die nichts folgt."],
      ],
      near: "Zähle die Zahlen von $1$ bis $" + Y + "$ mit demselben Rest bei Division durch $" + g + "$ wie $" + Y + "$.",
      hint: "Welche Schrittweiten kann man durch Kombinieren von $+" + a + "$ und $-" + b + "$ erzeugen?",
      explain: "Durch Kombinieren von $+" + a + "$ und $-" + b + "$ erreicht man jede Schrittweite, die ein Vielfaches von $\\operatorname{ggT}(" + a + ", " + b + ") = " + g + "$ ist, und keine andere. Also muss $P(n)$ genau für die $n$ gelten, die bei Division durch $" + g + "$ denselben Rest lassen wie $" + Y + "$, nämlich $" + (Y % g) + "$. Von $1$ bis $" + Y + "$ sind das $" + r + "$ Zahlen. Für alle anderen könnte $P(n)$ falsch sein, ohne die drei Angaben zu verletzen." }),
    { k: "kettenschluss", a, b });
  } };

  P2.schubfach = { jahr: true, make(G) {
    const summe = G.chance(0.5);
    let r, md, wrong, explain, daten;
    if (summe) {
      const S = G.pick([2028, 2027, 2026, 2030, 2024, 2040, 2020, 2050, 2001, 2100]);
      let paare = 0; for (let k = 1; k <= Y; k++) { const l = S - k; if (l > k && l <= Y) paare++; }
      const frei = Y - 2 * paare;
      r = Y - paare + 1;
      md = "A set of $n$ different integers is chosen from $1, 2, 3, \\dots, " + Y + "$. What is the least value of $n$ that guarantees that two of the chosen integers have sum $" + S + "$?";
      wrong = [
        [paare + 1, "Die Zahlen ohne Partner (" + (frei === 1 ? "hier eine" : "hier $" + frei + "$") + ") kann man zusätzlich wählen, ohne die Summe zu erzeugen."],
        [Y - paare, "So viele kann man gerade noch **ohne** ein solches Paar wählen; eine mehr erzwingt es."],
        [paare, "Das ist die Anzahl der Paare mit Summe $" + S + "$."],
        [frei + 1, "Das berücksichtigt nur die Zahlen ohne Partner."],
        [2, "Zwei beliebige Zahlen haben nicht immer die Summe $" + S + "$; gefragt ist eine Garantie."],
        [Y, "Es genügen weniger: Jedes Paar darf nur einmal vertreten sein."],
        [r + 1, "Eine zu viel; schon vorher ist ein Paar vollständig."],
      ];
      const lo = Math.max(1, S - Y);
      explain = "Ordne die Zahlen in Schubfächer: $" + paare + "$ Paare $\\{k, " + S + " - k\\}$ (von $\\{" + lo + ", " + (S - lo) + "\\}$ an) und $" + frei + "$ Zahlen ohne Partner. Ohne die Summe $" + S + "$ kann man aus jedem Paar höchstens eine Zahl nehmen, dazu alle ohne Partner: $" + paare + " + " + frei + " = " + (Y - paare) + "$. Eine weitere erzwingt ein Paar: $" + r + "$.";
      daten = { S };
    } else {
      const d = G.int(2, 12);
      let max = 0; for (let k = 1; k <= Y; k++) if (Math.floor((k - 1) / d) % 2 === 0) max++;
      r = max + 1;
      md = "A set of $n$ different integers is chosen from $1, 2, 3, \\dots, " + Y + "$. What is the least value of $n$ that guarantees that two of the chosen integers differ by exactly $" + d + "$?";
      const voll = Math.floor(Y / (2 * d)), rest = Y - 2 * d * voll;
      wrong = [
        [max, "So viele kann man gerade noch **ohne** ein solches Paar wählen; eine mehr erzwingt es."],
        [1014, "Das passt, wenn die Differenz $1$ gefragt ist: ungerade Zahlen wählen, eine mehr erzwingt Nachbarn. Hier ist die Differenz $" + d + "$."],
        [voll * d + 1, "Der angefangene letzte Block mit $" + rest + "$ Zahlen fehlt."],
        [d + 1, "Mit $" + (d + 1) + "$ Zahlen erzwingt man nur eine Differenz, die ein **Vielfaches** von $" + d + "$ ist."],
        [Math.floor(Y / d) + 1, "Das ist die Anzahl der Vielfachen von $" + d + "$ plus eins; sie haben mit der Garantie nichts zu tun."],
        [2 * d + 1, "Schon $1, \\dots, " + d + "$ und $" + (2 * d + 1) + ", \\dots, " + 3 * d + "$ enthalten kein Paar mit Differenz $" + d + "$."],
        [r + 1, "Eine zu viel; schon vorher ist ein Paar vollständig."],
        [r - 2, "Zu wenige: So viele lassen sich noch ohne ein solches Paar wählen."],
      ];
      explain = "Teile in Blöcke aus $" + 2 * d + "$ aufeinanderfolgenden Zahlen. In jedem Block bilden $k$ und $k + " + d + "$ Paare, aus jedem darf man nur eine nehmen: höchstens $" + d + "$ pro Block. $" + Y + " = " + 2 * d + " \\cdot " + voll + " + " + rest + "$; aus dem Rest gehen " + (rest > d ? "$" + d + "$" : "alle $" + rest + "$") + ". Größte Auswahl ohne Differenz $" + d + "$: $" + voll * d + " + " + Math.min(d, rest) + " = " + max + "$ (immer die erste Hälfte jedes Blocks). Eine mehr erzwingt ein Paar: $" + r + "$.";
      daten = { d };
    }
    return probe(zahlen({ G, label: "Paper 2 · Schubfachprinzip", min: 1, right: r, md, wrong, near: "Baue die größte Auswahl ohne ein solches Paar und zähle sie genau; die Antwort ist eins mehr.",
      hint: "Suche zuerst die größte Auswahl **ohne** ein solches Paar. Eine Zahl mehr erzwingt es.", explain }), Object.assign({ k: "schubfach" }, daten));
  } };

  P2.sprachlogik = { leicht: true, make(G) {
    const K = G.pick([
      { e: "you may enter the lab", ne: "you may not enter the lab", t: "you have a key card", nt: "you have no key card", m: "you are a member of staff", nm: "you are not a member of staff", de: ["Zutritt", "Karte", "Personal"] },
      { e: "the alarm sounds", ne: "the alarm does not sound", t: "the door is open", nt: "the door is closed", m: "the window is open", nm: "the window is closed", de: ["Alarm", "Tür offen", "Fenster offen"] },
      { e: "the match is cancelled", ne: "the match is not cancelled", t: "it rains", nt: "it does not rain", m: "the pitch is frozen", nm: "the pitch is not frozen", de: ["Absage", "Regen", "Frost"] },
      { e: "the discount applies", ne: "the discount does not apply", t: "you are a student", nt: "you are not a student", m: "you order online", nm: "you do not order online", de: ["Rabatt", "Studierend", "Online"] },
    ]);
    const C = (s) => s[0].toUpperCase() + s.slice(1) + ".";
    const saetze = [
      { en: C("if " + K.nt + " and " + K.nm + ", then " + K.ne), fn: (e, t, m) => t || m || !e },
      { en: C("if " + K.nt + " or " + K.nm + ", then " + K.ne), fn: (e, t, m) => (t && m) || !e },
      { en: C("if " + K.ne + ", then " + K.nt + " and " + K.nm), fn: (e, t, m) => e || (!t && !m) },
      { en: C("if " + K.ne + ", then " + K.nt + " or " + K.nm), fn: (e, t, m) => e || !t || !m },
      { en: C("if " + K.e + ", then " + K.nt + " and " + K.nm), fn: (e, t, m) => !e || (!t && !m) },
      { en: C("if " + K.t + " and " + K.m + ", then " + K.ne), fn: (e, t, m) => !(t && m) || !e },
      { en: C("if " + K.e + " and " + K.t + ", then " + K.m), fn: (e, t, m) => !(e && t) || m },
      { en: C("if " + K.e + " and " + K.t + ", then " + K.nm), fn: (e, t, m) => !(e && t) || !m },
      { en: C(K.e + " if and only if " + K.t + " or " + K.m), fn: (e, t, m) => e === (t || m) },
      { en: C(K.e + " if and only if " + K.t + " and " + K.m), fn: (e, t, m) => e === (t && m) },
      { en: C("if " + K.t + " and " + K.nm + ", then " + K.e), fn: (e, t, m) => !(t && !m) || e },
      { en: C("if " + K.nt + ", then " + K.ne), fn: (e, t) => t || !e },
    ];
    const basis = G.pick([
      { en: C(K.e + " only if " + K.t + " or " + K.m), fn: (e, t, m) => !e || t || m, de: "»Nur wenn« macht aus der Bedingung eine notwendige: Aus der Folge folgt die Bedingung, und davon ist die Kontraposition gesucht." },
      { en: C(K.e + " only if " + K.t + " and " + K.m), fn: (e, t, m) => !e || (t && m), de: "»Nur wenn« macht beide Bedingungen notwendig. In der Kontraposition wird aus »und« ein »oder«." },
      { en: C(K.e + " if " + K.t + " or " + K.m), fn: (e, t, m) => !(t || m) || e, de: "»Wenn« macht jede der beiden Bedingungen hinreichend. In der Kontraposition wird aus »oder« ein »und«." },
      { en: C(K.e + " if " + K.t + " and " + K.m), fn: (e, t, m) => !(t && m) || e, de: "Beide zusammen genügen. In der Kontraposition wird aus »und« ein »oder«." },
      { en: C(K.e + " if " + K.t + ", unless " + K.m), fn: (e, t, m) => !(t && !m) || e, de: "»Es sei denn« heißt hier »falls nicht«: Die Bedingung gilt nur, solange die Ausnahme nicht vorliegt." },
    ]);
    const W = [true, false], faelle = []; for (const e of W) for (const t of W) for (const m of W) faelle.push([e, t, m]);
    const gleich = (f) => faelle.every((x) => !!f(...x) === !!basis.fn(...x));
    const right = saetze.find((s) => gleich(s.fn));
    const ja = (b) => (b ? "ja" : "nein");
    const why = (s) => { const x = faelle.find((y) => !!s.fn(...y) !== !!basis.fn(...y)); return "Nicht gleichwertig. Fall " + K.de.map((d, i) => d + " " + ja(x[i])).join(", ") + ": Die Regel ist " + (basis.fn(...x) ? "eingehalten" : "verletzt") + ", dieser Satz aber " + (s.fn(...x) ? "wahr" : "falsch") + "."; };
    return probe(texte({ G, label: "Paper 2 · Gleichwertige Aussagen", right: right.en,
      md: "Consider the following statement.\n\n> " + basis.en + "\n\nWhich one of the following is **equivalent** to it?",
      wrong: G.shuffle(saetze.filter((s) => s !== right && !gleich(s.fn))).map((s) => [s.en, why(s)]),
      hint: "Übersetze in »wenn, dann« und bilde die Kontraposition.",
      explain: basis.de + " Gleichwertig heißt: In allen acht Fällen (ja oder nein für jede der drei Teilaussagen) haben beide Sätze denselben Wahrheitswert." }), { k: "sprachlogik", basis: basis.en });
  } };

  // ================================================================== Trapezregel und Parameterfragen

  P1.trapezfehler = { make(G) {
    const n = G.pick([2, 3, 4, 5, 6]), h = G.pick([1, 2, 3]), L = n * h;
    const p = G.sign() * G.pick([1, 2, 3, 4, 6]), b = G.pick([-5, -4, -3, -2, 2, 3, 4, 5]), c = G.int(1, 9);
    const term = (p === 1 ? "" : p === -1 ? "-" : p) + "x^2 " + (b < 0 ? "- " : "+ ") + (Math.abs(b) === 1 ? "" : Math.abs(b)) + "x + " + c;
    const right = F(p * n * h * h * h, 6);
    return probe(zahlen({ G, label: "Paper 1 · Trapezregel", right,
      md: "The trapezium rule with $" + n + "$ strips of equal width is used to estimate\n\n$$\\int_0^{" + L + "} \\left(" + term + "\\right)\\,\\mathrm dx.$$\n\nWhat is the estimate **minus** the exact value of the integral?",
      wrong: [
        [F(-p * n * h * h * h, 6), "Das Vorzeichen ist falsch herum: Die Parabel ist nach " + (p > 0 ? "oben" : "unten") + " geöffnet, die Sehnen liegen " + (p > 0 ? "über" : "unter") + " dem Graphen."],
        [N(0), "Exakt ist die Trapezregel nur für lineare Funktionen; der Term mit $x^2$ macht einen Fehler."],
        [F(p * n * h * h * h, 12), "In der Fehlerformel $\\frac{(b - a)h^2}{12} f''$ ist $f'' = " + 2 * p + "$, nicht $" + p + "$."],
        [F(p * n * h * h * h, 3), "Doppelt so groß: Ein Streifen der Breite $h$ trägt für $x^2$ genau $\\frac{h^3}{6}$ bei."],
        [F(p * h * h * h, 6), "Das ist der Fehler eines einzigen Streifens; es sind $" + n + "$."],
        [F(p * L * L * L, 6), "Das ist der Fehler mit nur einem Streifen über das ganze Intervall."],
        [F(p * n * h, 6), "Die Streifenbreite geht mit der dritten Potenz ein, nicht linear."],
        [F(p * n * h * h * h + 6 * b, 6), "Der lineare Teil $" + b + "x$ trägt nichts bei: Für ihn ist die Trapezregel exakt."],
      ],
      near: "Berechne den Fehler eines Streifens für $x^2$: Trapez minus Integral, $\\frac h2\\left(0 + h^2\\right) - \\frac{h^3}{3}$.",
      hint: "Der lineare Teil und die Konstante werden exakt geschätzt. Es bleibt der Fehler für $x^2$, und der ist in jedem Streifen gleich.",
      explain: "Für $" + lin(b, c) + "$ ist die Trapezregel exakt. Für $x^2$ auf $[a, a + h]$ ist Trapez minus Integral $\\frac h2\\left(a^2 + (a + h)^2\\right) - \\frac{(a + h)^3 - a^3}{3} = \\frac{h^3}{6}$, unabhängig von $a$. Mit $h = " + h + "$, $" + n + "$ Streifen und dem Faktor $" + p + "$: $" + p + " \\cdot " + n + " \\cdot \\frac{" + h * h * h + "}{6} = " + right.t + "$. **Merke:** Du brauchst weder die Schätzung noch das Integral einzeln." }),
    { k: "trapezfehler", n, L, p, b, c });
  } };

  P1.trapezstreifen = { make(G) {
    const L = G.pick([3, 6]), p = G.pick([1, 2, 3]), k = G.pick([2, 3, 4, 5, 6, 8, 9, 10]);
    const A = p * k * L * L * L / 6, w = Math.sqrt(A), glatt = Number.isInteger(w), right = Math.floor(w + 1e-9) + 1;
    const ab = (x) => Math.floor(Math.sqrt(x) + 1e-9) + 1;
    return probe(zahlen({ G, label: "Paper 1 · Trapezregel", right, min: 1,
      md: "The trapezium rule with $n$ strips of equal width is used to estimate $\\displaystyle\\int_0^{" + L + "} " + (p === 1 ? "" : p) + "x^2\\,\\mathrm dx$. The estimate is greater than the exact value.\n\nWhat is the smallest value of $n$ for which the difference is **less than** $\\dfrac{1}{" + k + "}$?",
      wrong: [
        [right - 1, glatt ? "Für $n = " + (right - 1) + "$ ist der Fehler genau $\\frac{1}{" + k + "}$; verlangt ist weniger." : "Abgerundet: Für $n = " + (right - 1) + "$ ist der Fehler noch größer als $\\frac{1}{" + k + "}$."],
        [ab(A / 2), "In der Fehlerformel $\\frac{(b - a)h^2}{12}f''$ ist $f'' = " + 2 * p + "$, nicht $" + p + "$: Der Nenner wird $6$, nicht $12$."],
        [ab(2 * A), "Der Fehler ist $\\frac{" + (p === 1 ? "" : p + " \\cdot ") + L + "^3}{6n^2}$, nicht das Doppelte davon."],
        [ab(p * k * L * L / 6), "Der Fehler wächst mit $" + L + "^3$: $" + L + "$ Längeneinheiten mal $h^2 = \\frac{" + L * L + "}{n^2}$."],
        [ab(p * L * L * L / 6), "Hier wurde die Schranke $1$ statt $\\frac{1}{" + k + "}$ benutzt."],
        [Math.floor(A) + 1, "Die Wurzel fehlt: Der Fehler fällt mit $n^2$, nicht mit $n$."],
      ],
      near: "Rechne den Fehler für diesen Wert aus: $\\frac{" + p * L * L * L + "}{6n^2}$, verglichen mit $\\frac{1}{" + k + "}$.",
      hint: "Ein Streifen der Breite $h$ überschätzt $\\int x^2\\,\\mathrm dx$ immer um $\\frac{h^3}{6}$.",
      explain: "Jeder Streifen überschätzt um $" + (p === 1 ? "" : p + " \\cdot ") + "\\frac{h^3}{6}$ mit $h = \\frac{" + L + "}{n}$, zusammen $n \\cdot \\frac{" + p * L * L * L + "}{6n^3} = \\frac{" + F(p * L * L * L, 6).p + "}{" + (F(p * L * L * L, 6).q === 1 ? "" : F(p * L * L * L, 6).q) + "n^2}$. Verlangt ist $n^2 > " + F(p * k * L * L * L, 6).t + "$" + (glatt ? " $= " + w + "^2$, also mindestens $n = " + right + "$, weil bei $n = " + w + "$ Gleichheit gilt." : ". Es ist $" + (right - 1) * (right - 1) + "$ zu klein und $" + right * right + "$ groß genug, also $n = " + right + "$.") }),
    { k: "trapezstreifen", L, p, kk: k });
  } };

  P1.trapezlinear = { leicht: true, make(G) {
    const n = G.pick([4, 5, 6, 8]), L = G.pick([2, 4, 6, 8, 10]), T = G.int(7, 24), k = G.pick([2, 3, 4, 5]), m = G.pick([1, 2, 3, 4]), c = G.int(1, 6);
    const spiegel = G.chance(0.5), arg = spiegel ? L + " - x" : "x", d = m * L * L / 2, right = k * T + d + c * L;
    return probe(zahlen({ G, label: "Paper 1 · Trapezregel", right, min: 0,
      md: "The trapezium rule with $" + n + "$ strips of equal width gives the estimate $" + T + "$ for $\\displaystyle\\int_0^{" + L + "} f(x)\\,\\mathrm dx$.\n\nWhat estimate does the trapezium rule with $" + n + "$ strips of equal width give for\n\n$$\\int_0^{" + L + "} \\left(" + k + "f(" + arg + ") + " + lin(m, c) + "\\right)\\,\\mathrm dx\\,?$$",
      wrong: [
        [k * T, "Der Summand $" + lin(m, c) + "$ fehlt; er trägt $" + (d + c * L) + "$ bei."],
        [k * T + 2 * d + c * L, "Die Fläche unter $" + lin(m, 0) + "$ ist ein Dreieck: $\\frac12 \\cdot " + L + " \\cdot " + m * L + "$, der Faktor $\\frac12$ fehlt."],
        [k * T + d + c, "Die Konstante $" + c + "$ wird über die Länge $" + L + "$ summiert und trägt $" + c * L + "$ bei."],
        [k * (T + d + c * L), "Der Faktor $" + k + "$ steht nur vor $f$, nicht vor der ganzen Klammer."],
        [T + d + c * L, "Der Faktor $" + k + "$ vor $f$ fehlt."],
        [spiegel ? Math.abs(-k * T + d + c * L) : k * T + d, spiegel ? "$f(" + arg + ")$ durchläuft dieselben Werte rückwärts; das Vorzeichen dreht sich nicht um." : "Die Konstante $" + c + "$ fehlt; sie trägt $" + c * L + "$ bei."],
        [k * T + d - c * L, "Die Konstante wird addiert, nicht abgezogen."],
      ],
      near: "Setze die Trapezsumme für den neuen Integranden an und trenne sie in einen Teil mit $f$ und einen linearen Teil.",
      hint: "Die Trapezsumme ist linear in den Funktionswerten. Was macht sie mit einer linearen Funktion?",
      explain: (spiegel ? "$f(" + arg + ")$ liefert dieselben Funktionswerte in umgekehrter Reihenfolge, die Trapezsumme bleibt $" + T + "$. " : "") + "Faktor und Summe gehen durch die Trapezsumme hindurch: Der Teil mit $f$ gibt $" + k + " \\cdot " + T + " = " + k * T + "$. Für $" + lin(m, c) + "$ ist die Regel exakt: $\\int_0^{" + L + "} (" + lin(m, c) + ")\\,\\mathrm dx = " + d + " + " + c * L + " = " + (d + c * L) + "$. Zusammen $" + right + "$. Die Zahl der Streifen spielt keine Rolle, solange sie gleich bleibt." }),
    { k: "trapezlinear", n, L, T, f: k, m, c, spiegel });
  } };

  const TRAP = [
    { g: "konvex", ok: true, md: "If $f''(x) > 0$ for all $x$, then every estimate is greater than the exact value.", why: "Die Sehnen einer streng linksgekrümmten Kurve liegen über ihr." },
    { g: "steigend", ok: false, md: "If $f'(x) > 0$ for all $x$, then every estimate is greater than the exact value.", why: "Es kommt auf die Krümmung an, nicht auf die Steigung: $f(x) = -\\mathrm e^{-x}$ steigt, ist aber rechtsgekrümmt, die Schätzung ist zu klein." },
    { g: "linear", ok: false, md: "If the estimate with one strip is exact, then $f$ is linear.", why: "$f(x) = \\sin 2\\pi x$ hat Schätzung $0$ und Integral $0$, ist aber nicht linear." },
    { g: "linear", ok: true, md: "If $f$ is linear, then every estimate is exact.", why: "Die Trapeze füllen genau die Fläche unter der Geraden." },
    { g: "mehr", ok: false, md: "The estimate with $4$ strips is always at least as close to the exact value as the estimate with $2$ strips.", why: "Mehr Streifen helfen meist, aber nicht immer: Für $f(x) = \\cos 4\\pi x - 24x^2$ ist die Schätzung mit $2$ Streifen exakt, die mit $4$ liegt um $\\frac14$ daneben." },
    { g: "mehr", ok: true, md: "If $f''(x) > 0$ for all $x$, then the estimate with $4$ strips is less than the estimate with $2$ strips.", why: "Jeder neue Teilpunkt liegt unter der alten Sehne, die Trapezsumme wird kleiner." },
    { g: "minus", ok: true, md: "If the estimate with $3$ strips for $f$ is too large, then the estimate with $3$ strips for $-f$ is too small.", why: "Schätzung und Integral wechseln beide das Vorzeichen, also auch ihre Differenz." },
    { g: "positiv", ok: true, md: "If $f(x) > 0$ for all $x$, then every estimate is positive.", why: "Die Trapezsumme ist eine Summe positiver Funktionswerte mit positiven Gewichten." },
    { g: "positiv", ok: false, md: "If the exact value is positive, then every estimate is positive.", why: "$f(x) = 6x(1 - x) - \\frac12$ hat das Integral $\\frac12$, aber mit einem Streifen die Schätzung $-\\frac12$." },
    { g: "null", ok: true, md: "If $f(0) = f(1) = 0$, then the estimate with one strip is $0$.", why: "Mit einem Streifen zählen nur die Randwerte: $\\frac12\\left(f(0) + f(1)\\right) = 0$." },
    { g: "konkav", ok: false, md: "If the estimate with one strip is less than the exact value, then $f''(x) < 0$ for all $x$ with $0 < x < 1$.", why: "Umkehrung einer wahren Aussage: $f(x) = \\sin \\pi x + 2\\sin 2\\pi x$ wird unterschätzt ($0 < \\frac{2}{\\pi}$), ist aber bei $x = \\frac34$ linksgekrümmt." },
    { g: "konstante", ok: true, md: "Replacing $f(x)$ by $f(x) + 5$ changes every estimate by exactly $5$.", why: "Alle Funktionswerte steigen um $5$, und die Gewichte der Trapezsumme addieren sich zur Länge $1$." },
    { g: "produkt", ok: false, md: "If the estimates with $2$ strips for $f$ and for $g$ are exact, then the estimate with $2$ strips for $fg$ is exact.", why: "$f(x) = g(x) = x$: Beide werden exakt geschätzt, $x^2$ aber nicht." },
    { g: "summe", ok: true, md: "If the estimates with $2$ strips for $f$ and for $g$ are too large, then the estimate with $2$ strips for $f + g$ is too large.", why: "Die Trapezsumme von $f + g$ ist die Summe der Trapezsummen, die Fehler addieren sich." },
    { g: "steigend", ok: false, md: "If $f$ is increasing, then the estimate with one strip is at least $f\\!\\left(\\tfrac12\\right)$.", why: "$f(x) = -\\mathrm e^{-x}$ steigt und ist rechtsgekrümmt: Der Mittelwert der Randwerte liegt unter dem Wert in der Mitte." },
    { g: "symmetrie", ok: true, md: "The estimates with $4$ strips for $f(x)$ and for $f(1 - x)$ are equal.", why: "$f(1 - x)$ hat an den Teilpunkten dieselben Werte in umgekehrter Reihenfolge, und die Gewichte sind symmetrisch." },
  ];
  P2.trapezaussagen = { leicht: true, make(G, params) {
    const st = dreiAus(TRAP, G, params);
    return probe(aussagen({ label: "Paper 2 · Trapezregel", st,
      intro: "The functions $f$ and $g$ have continuous second derivatives for all real $x$. Integrals from $0$ to $1$ are estimated using the trapezium rule with strips of equal width.\n\nWhich of the following statements must be true?",
      hint: "Zeichne die Sehnen ein: Es entscheidet die Krümmung. Für Behauptungen mit »always« oder »then« suche zuerst ein Gegenbeispiel." }), { k: "trapezaussagen", ok: st.map((s) => s.ok) });
  } };

  /** Optionen sind Wertemengen eines Parameters in fester Reihenfolge; die Begründung nennt einen Wert, an dem sich die
   *  Menge vom Richtigen unterscheidet. wahr(t): Gilt die Aussage für den Parameterwert t? */
  function mengen(q) {
    const richtig = q.sets.filter((s) => q.tests.every((t) => s.hat(t.v) === q.wahr(t.v)));
    if (richtig.length !== 1) throw new Error("mengen: " + richtig.length + " richtige Optionen");
    const options = q.sets.map((s) => {
      if (s === richtig[0]) return { md: s.md, correct: true };
      const t = q.tests.find((x) => s.hat(x.v) !== q.wahr(x.v));
      return { md: s.md, why: "Teste $" + q.name + " = " + t.t + "$: " + q.grund(t.v) + " Die Aussage ist also " + (q.wahr(t.v) ? "wahr, der Wert fehlt hier aber." : "falsch, der Wert ist hier aber dabei.") };
    });
    return base(q.label, q.md, options, q.hint, q.explain);
  }
  const wert = (v) => (Number.isInteger(v) ? { v, t: String(v) } : { v, t: F(Math.round(v * 2), 2).t });

  P2.parameterbetrag = { leicht: true, make(G) {
    const a = G.int(-6, 3), b = a + G.int(2, 8), d = b - a;
    const bet = (z) => "|x" + (z === 0 ? "" : z > 0 ? " - " + z : " + " + -z) + "|", S = bet(a) + " + " + bet(b);
    const V = G.pick([
      { md: "for all real numbers $x$, $" + S + " \\ge c$", wahr: (c) => c <= d, de: "Der kleinste Wert muss mindestens $c$ sein: $c \\le " + d + "$." },
      { md: "for all real numbers $x$, $" + S + " > c$", wahr: (c) => c < d, de: "Der kleinste Wert $" + d + "$ wird angenommen und muss größer als $c$ sein: $c < " + d + "$." },
      { md: "there is a real number $x$ such that $" + S + " < c$", wahr: (c) => c > d, de: "Es genügt ein $x$; am leichtesten gelingt es beim kleinsten Wert $" + d + "$: $c > " + d + "$." },
      { md: "there is a real number $x$ such that $" + S + " = c$", wahr: (c) => c >= d, de: "Die Summe nimmt jeden Wert ab $" + d + "$ an: $c \\ge " + d + "$." },
      { md: "there are exactly two real numbers $x$ such that $" + S + " = c$", wahr: (c) => c > d, de: "Bei $c = " + d + "$ lösen alle $x$ zwischen $" + a + "$ und $" + b + "$; darüber gibt es links und rechts je genau eine Lösung: $c > " + d + "$." },
      { md: "there are more than two real numbers $x$ such that $" + S + " = c$", wahr: (c) => c === d, de: "Nur auf dem flachen Stück gibt es mehr als zwei Lösungen: $c = " + d + "$." },
    ]);
    return probe(mengen({ label: "Paper 2 · Für welche Werte?", name: "c", wahr: V.wahr,
      md: "Consider the statement\n\n> " + V.md + ".\n\nFor which values of the real number $c$ is the statement true?",
      tests: [d, d + 1, d / 2, -1].map(wert),
      grund: (c) => (c === d ? "Die Summe ist überall zwischen $" + a + "$ und $" + b + "$ genau $" + d + "$ und nie kleiner." : c > d ? "Der Wert $" + c + "$ wird genau zweimal angenommen, links und rechts, und kleinere Werte gibt es auch." : "Die Summe ist nie kleiner als $" + d + "$, also immer größer als dieser Wert."),
      sets: [
        { md: "$c < " + d + "$", hat: (c) => c < d }, { md: "$c \\le " + d + "$", hat: (c) => c <= d }, { md: "$c = " + d + "$ only", hat: (c) => c === d },
        { md: "$c \\ge " + d + "$", hat: (c) => c >= d }, { md: "$c > " + d + "$", hat: (c) => c > d }, { md: "$0 \\le c \\le " + d + "$", hat: (c) => c >= 0 && c <= d },
        { md: "all real values of $c$", hat: () => true }, { md: "no real value of $c$", hat: () => false }],
      hint: "$" + S + "$ ist die Summe der Abstände von $x$ zu zwei Punkten auf der Zahlengeraden. Wie klein kann sie werden?",
      explain: "Die Summe der Abstände zu $" + a + "$ und $" + b + "$ ist zwischen den Punkten konstant $" + d + "$ und wächst außerhalb unbeschränkt. " + V.de }),
    { k: "parameterbetrag", a, b, md: V.md });
  } };

  P2.parameterquantoren = { make(G) {
    const m = G.sign() * G.int(1, 6), M = m * m, y2 = "y^2 " + (m < 0 ? "- " : "+ ") + 2 * Math.abs(m) + "y";
    const qe = "$" + y2 + " = (y " + (m < 0 ? "- " : "+ ") + Math.abs(m) + ")^2 - " + M + "$";
    const V = G.pick([
      { i: 0, md: "for every real number $x$ there is a real number $y$ such that $" + y2 + " = x^2 + a$", wahr: (a) => a >= -M, g: (a) => (a < -M ? "Für $x = 0$ müsste $(y " + sgn(m) + ")^2 = " + (a + M) + "$ sein." : "Es ist $x^2" + (a + M ? " + " + (a + M) : "") + " \\ge 0$ für jedes $x$, also gibt es immer ein $y$."), de: "Zu jedem $x$ braucht $(y " + sgn(m) + ")^2 = x^2 + a + " + M + "$ eine Lösung, also $x^2 + a + " + M + " \\ge 0$ für alle $x$. Der engste Fall ist $x = 0$: $a \\ge -" + M + "$." },
      { i: 1, md: "for every real number $y$ there is a real number $x$ such that $" + y2 + " = x^2 + a$", wahr: (a) => a <= -M, g: (a) => (a > -M ? "Für $y = " + -m + "$ müsste $x^2 = " + (-M - a) + "$ sein." : "Es ist $(y " + sgn(m) + ")^2" + (-M - a ? " + " + (-M - a) : "") + " \\ge 0$ für jedes $y$, also gibt es immer ein $x$."), de: "Zu jedem $y$ braucht $x^2 = (y " + sgn(m) + ")^2 - " + M + " - a$ eine Lösung. Der engste Fall ist $y = " + -m + "$: $-" + M + " - a \\ge 0$, also $a \\le -" + M + "$." },
      { i: 2, md: "there is a real number $y$ such that for every real number $x$, $" + y2 + " = x^2 + a$", wahr: () => false, g: () => "Für $x = 0$ und $x = 1$ ist die rechte Seite verschieden, ein festes $y$ kann nicht beides treffen.", de: "Ein festes $y$ gibt links eine feste Zahl, rechts ändert sich $x^2 + a$ mit $x$. Das geht für kein $a$. Die Reihenfolge der Quantoren entscheidet." },
      { i: 3, md: "there are real numbers $x$ and $y$ such that $" + y2 + " = x^2 + a$", wahr: () => true, g: () => "Wähle $x$ groß genug, dann gibt es ein passendes $y$.", de: "Beide Zahlen sind frei wählbar: Mit $x$ groß genug ist $x^2 + a + " + M + " \\ge 0$, dann gibt es ein passendes $y$. Das geht für jedes $a$." },
      { i: 4, md: "there is a real number $y$ such that for every real number $x$, $" + y2 + " < x^2 + a$", wahr: (a) => a > -M, g: (a) => (a > -M ? "Mit $y = " + -m + "$ steht links $-" + M + "$, rechts nie weniger als $" + a + "$." : "Bei $x = 0$ müsste die linke Seite kleiner als $" + a + "$ sein, sie ist aber nie kleiner als $-" + M + "$."), de: "Am besten wählt man $y = " + -m + "$, dann ist die linke Seite $-" + M + "$. Verlangt ist $-" + M + " < x^2 + a$ für alle $x$, der engste Fall ist $x = 0$: $a > -" + M + "$." },
      { i: 5, md: "for all real numbers $x$ and $y$, $x^2 + " + y2 + " > a$", wahr: (a) => a < -M, g: (a) => (a < -M ? "Die linke Seite ist nie kleiner als $-" + M + "$." : "Bei $x = 0$, $y = " + -m + "$ ist die linke Seite nur $-" + M + "$."), de: "Der kleinste Wert der linken Seite ist $-" + M + "$ (bei $x = 0$, $y = " + -m + "$), und er muss größer als $a$ sein: $a < -" + M + "$." },
    ]);
    return probe(mengen({ label: "Paper 2 · Quantoren und Parameter", name: "a", wahr: V.wahr,
      md: "Consider the statement\n\n> " + V.md + ".\n\nFor which values of the real number $a$ is the statement true?",
      tests: [-M, 1 - M, -M - 1, M].map(wert),
      grund: V.g,
      sets: [
        { md: "$a < -" + M + "$", hat: (a) => a < -M }, { md: "$a \\le -" + M + "$", hat: (a) => a <= -M }, { md: "$a = -" + M + "$ only", hat: (a) => a === -M },
        { md: "$a \\ge -" + M + "$", hat: (a) => a >= -M }, { md: "$a > -" + M + "$", hat: (a) => a > -M }, { md: "$a \\ge " + M + "$", hat: (a) => a >= M },
        { md: "all real values of $a$", hat: () => true }, { md: "no real value of $a$", hat: () => false }],
      hint: "Ergänze quadratisch und frage dann: Welche Zahl darf ich wählen, und welche wird mir vorgegeben?",
      explain: "Quadratische Ergänzung: " + qe + ". " + V.de }),
    { k: "parameterquantoren", m, i: V.i });
  } };

  P2.parameterquadratik = { make(G) {
    let [r, d, m] = G.pick([[1, 3, 2], [1, 8, 3], [4, 5, 6], [2, 6, 4], [3, 9, 6], [4, 12, 8], [1, 15, 4], [2, 16, 6], [9, 7, 12], [3, 24, 9], [4, 21, 10], [5, 15, 10]]);
    if (G.chance(0.4)) { r = r + d; d = -d; }
    m *= G.sign();
    const v = r, u = -(r + d), pos = G.chance(0.6);
    const term = "kx^2 " + (m < 0 ? "- " : "+ ") + 2 * Math.abs(m) + "x + (k " + sgn(d) + ")";
    const wahr = (k) => (pos ? k > 0 : k < 0) && k * (k + d) > m * m;
    const T = [v, u, v + 1, u - 1, 0, v / 2, u / 2].map(wert);
    const S = {
      ku: { md: "$k < " + u + "$", hat: (k) => k < u }, kue: { md: "$k \\le " + u + "$", hat: (k) => k <= u }, gu: { md: "$k > " + u + "$", hat: (k) => k > u },
      zw: { md: "$" + u + " < k < " + v + "$", hat: (k) => k > u && k < v }, p: { md: "$k > 0$", hat: (k) => k > 0 }, n: { md: "$k < 0$", hat: (k) => k < 0 },
      kv: { md: "$k < " + v + "$", hat: (k) => k < v }, gv: { md: "$k > " + v + "$", hat: (k) => k > v }, gve: { md: "$k \\ge " + v + "$", hat: (k) => k >= v },
      a: { md: "$k < " + u + "$ or $k > " + v + "$", hat: (k) => k < u || k > v }, ae: { md: "$k \\le " + u + "$ or $k \\ge " + v + "$", hat: (k) => k <= u || k >= v },
    };
    return probe(mengen({ label: "Paper 2 · Für welche Werte?", name: "k", wahr,
      md: "For which values of the real number $k$ is the following statement true?\n\n> For all real numbers $x$, $" + term + (pos ? " > 0" : " < 0") + "$.",
      tests: T,
      grund: (k) => {
        if (k === 0) return "Dann bleibt $" + (2 * m) + "x " + sgn(d) + "$, eine Gerade, die beide Vorzeichen annimmt.";
        const D = m * m - k * (k + d);
        return (k > 0 ? "Die Parabel ist nach oben geöffnet" : "Die Parabel ist nach unten geöffnet") + (D < 0 ? " und hat keine Nullstelle." : D === 0 ? " und berührt die $x$-Achse." : " und schneidet die $x$-Achse zweimal.");
      },
      sets: pos ? [S.ku, S.gu, S.zw, S.p, S.gv, S.gve, S.a, S.ae] : [S.ku, S.kue, S.n, S.zw, S.kv, S.gv, S.a, S.ae],
      hint: "Zwei Bedingungen: Die Parabel muss in die richtige Richtung geöffnet sein und darf die $x$-Achse nicht treffen.",
      explain: "Kein Berührpunkt mit der $x$-Achse heißt negative Diskriminante: $" + 4 * m * m + " - 4k(k " + sgn(d) + ") < 0$, also $k^2 " + (d < 0 ? "- " : "+ ") + (Math.abs(d) === 1 ? "" : Math.abs(d)) + "k - " + m * m + " > 0$, das ist $(k - " + v + ")(k + " + -u + ") > 0$: $k < " + u + "$ oder $k > " + v + "$. Außerdem muss die Parabel nach " + (pos ? "oben geöffnet sein, $k > 0$. Es bleibt $k > " + v + "$." : "unten geöffnet sein, $k < 0$. Es bleibt $k < " + u + "$.") + " Bei $k = 0$ steht eine Gerade da, die beide Vorzeichen annimmt. **Falle:** die Öffnungsrichtung vergessen." }),
    { k: "parameterquadratik", m, d, pos });
  } };

  // ================================================================== Generatoren

  const aus = (map, keys) => keys.filter((k) => map[k]);
  /** Eine Aufgabe aus einer Vorlage; ihr Name geht mit, damit eine Runde nicht zweimal dieselbe Vorlage bringt. */
  function bau(map, k, G, params, level) {
    let m = null;
    // eine unglückliche Ziehung (zu wenige verschiedene Optionen) wird neu gewürfelt; das Prüfskript soll sie sehen
    for (let i = 0; !m; i++) try { m = map[k].make(G, params || {}, level); } catch (e) { if (i > 8 || LW.tmuaProbe) throw e; }
    if (!m.vorlage) m.vorlage = k;
    return m;
  }
  /** Eine Vorlage nach Stufe und params.von; params.teil teilt Aussagenvorräte, damit zwei Fragen eines Papers sich nicht doppeln. */
  function ziehe(map, level, G, params) {
    let keys = params && params.von ? aus(map, [].concat(params.von)) : Object.keys(map);
    if (!(params && params.von)) {
      // eine Vorlage nennt ihre Stufen selbst (lv), sonst gilt: leicht bis Stufe 3, schwer ab Stufe 3
      const passt = keys.filter((k) => { const v = map[k]; return v.lv ? v.lv.includes(level) : level <= 2 ? v.leicht : level === 3 || !v.leicht; });
      if (passt.length) keys = passt;
    }
    return bau(map, G.pick(keys), G, params, level);
  }
  LW.generator("tmua-meister-p1", { title: "Paper 1, Meister", meister: true, make: (level, G, params) => ziehe(P1, level, G, params) });
  LW.generator("tmua-meister-p2", { title: "Paper 2, Meister", meister: true, make: (level, G, params) => ziehe(P2, level, G, params) });
  const JAHR = {};
  for (const m of [P1, P2]) for (const k of Object.keys(m)) if (m[k].jahr) JAHR[k] = m[k];
  LW.generator("tmua-jahr", { title: "2027", meister: true, make: (level, G, params) => ziehe(JAHR, level, G, params) });
  LW.tmuaVorlagen = { p1: Object.keys(P1), p2: Object.keys(P2), jahr: Object.keys(JAHR), P1, P2 };
  LW.tmuaKit = { gcd, N, F, sgn, lin, quad, probe, base, zahlen, texte, aussagen, dreiAus, mengen, wert, powmod, faktoren, ftxt, teiler, qs, bau, ziehe, LETTERS, ROMAN };

  // Dieselben Vorlagen in den Trainingsthemen, zu denen sie gehören: die zugänglichen auf Stufe 2 bis 4, die schweren auf
  // Stufe 4 und 5.
  const zu = (name, map, keys) => {
    const byLevel = { 2: [], 3: [], 4: [], 5: [] };
    for (const k of keys) {
      const t = (level, G) => bau(map, k, G, null, level);
      (map[k].leicht ? [2, 3, 4] : [4, 5]).forEach((lv) => byLevel[lv].push(t));
    }
    LW.extend(name, byLevel);
  };
  zu("tmua-r-zahlen", P1, ["potenzrest", "fakultaet", "quadratdifferenz", "stammbruch", "stellenzahl", "ziffernsumme"]);
  zu("tmua-r-algebra", P1, ["restpolynom", "exponenteins", "dreiwurzeln"]);
  zu("tmua-r-graphen", P1, ["spiegelungen", "logsubst", "logungleichung", "symmetriesumme"]);
  zu("tmua-r-analysis", P1, ["flaechenteilung", "periodenintegral", "dreiwurzeln"]);
  zu("tmua-r-koordinaten", P1, ["kreisabstand", "dreikreise", "sinquadratisch"]);
  zu("tmua-r-statistik", P1, ["gleichefarbe"]);
  zu("tmua-abzaehlen", P1, ["dreistellig", "einschluss", "gitterpunkte", "teilerzahl"]);
  zu("tmua-folgen", P1, ["periodensumme"]);
  zu("tmua-reihen", P1, ["doppelreihe", "wurzelsumme", "produkt", "aufeinander"]);
  zu("tmua-trig", P1, ["sinkcosm", "sinussumme", "sinquadratisch"]);
  zu("tmua-implikation", P2, ["reellaussagen", "karten"]);
  zu("tmua-umformung", P2, ["sprachlogik"]);
  zu("tmua-bedingung", P2, ["teilbarbedingung", "quadratbedingung"]);
  zu("tmua-negation", P2, ["verneinung"]);
  zu("tmua-beweisfehler", P2, ["beweiszeile"]);
  zu("tmua-quantoren", P2, ["funktionsaussagen", "folgenaussagen"]);
  zu("tmua-trapez", P1, ["trapezlinear", "trapezfehler", "trapezstreifen"]);
  zu("tmua-trapez", P2, ["trapezaussagen"]);
  zu("tmua-parameter", P2, ["parameterbetrag", "parameterquantoren", "parameterquadratik"]);
  // Die festen Aufgaben auf Testniveau wären schnell durch: Jede zweite Ziehung kommt aus den Vorlagen.
  for (const [name, map] of [["tmua-test-p1", P1], ["tmua-test-p2", P2]]) {
    const t = (level, G) => ziehe(map, level, G, null);
    LW.extend(name, { 1: [t], 2: [t], 3: [t], 4: [t], 5: [t] });
  }
})();
