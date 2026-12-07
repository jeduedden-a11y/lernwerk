/* Lab tasks for the culture map (kulturkarte, data in kulturen-daten.js). Every task starts in a state that misses the goal;
 * its sample solution meets it.
 *   lab-kulturen  1 find a society from two features that only it combines
 *                 2 choose a pair for a comparison: same in one feature, different in another, or alike on two continents
 *                 3 set the time slider between two events of the large expansions, or to a time when several ran at once,
 *                   or date a spread on the language map: the year it reached an area
 *                 4 mark every society with a combination of features, with what the pattern says */
(function () {
  "use strict";
  const LW = window.LW;
  const gen = LW.generator;
  const D = LW.kulturen;
  const ATTR = Object.fromEntries(D.ATTRS.map((a) => [a.id, a]));
  const KONT = Object.fromEntries(D.KONT.map((k) => [k.id, k.name]));
  const FEATS = D.KEYS.concat(["kontinent"]);
  const label = (a) => (a === "kontinent" ? "Kontinent" : ATTR[a].short);
  const valName = (a, v) => (a === "kontinent" ? KONT[v] : ATTR[a].cats.find((c) => c.id === v).name);
  const match = (c, conds) => conds.every(([a, v]) => c[a] === v);
  const short = (c) => c.name.replace(/\s*\(.*\)$/, "");
  const and = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " und " + xs[xs.length - 1]);
  const KONT_ALL = D.KONT.map((k) => "n_kontinent_" + k.id + " < 2").join(" && ");
  function goal(list, solve) { return { when: list.map((x) => "(" + x.when + ")").join(" && "), list, solve }; }
  function task(md, params, g, hint, explain) { return { type: "widget", widget: "kulturkarte", label: "Kulturkarte", md, params, goal: g, hint, explain }; }

  // ---------------------------------------------------------------- 1: a profile that fits only one society
  function profileTask(G) {
    const cands = [];
    D.CULTURES.forEach((c) => {
      const fs = FEATS.filter((a) => c[a]);
      for (let i = 0; i < fs.length; i++) {
        for (let j = i + 1; j < fs.length; j++) {
          const conds = [[fs[i], c[fs[i]]], [fs[j], c[fs[j]]]];
          if (D.CULTURES.filter((x) => match(x, conds)).length !== 1) continue;
          // both features are needed: neither alone points to this society
          if (conds.some((cd) => D.CULTURES.filter((x) => match(x, [cd])).length < 2)) continue;
          cands.push({ c, conds });
        }
      }
    });
    const { c, conds } = G.pick(cands);
    const start = G.pick(D.KEYS.filter((a) => !conds.some(([x]) => x === a)));
    const kont = conds.some(([a]) => a === "kontinent");
    return task("Gesucht ist die Gesellschaft mit " + and(conds.map(([a, v]) => label(a) + " **" + valName(a, v) + "**")) + ". Färbe die Karte nach den Merkmalen ein, filtere über die Legende und tippe sie an.",
      { task: "pick", attr: start },
      goal(conds.map(([a, v]) => ({ when: "n_" + a + "_" + v + " == 1", show: label(a) + ": " + valName(a, v) })), { select: [c.id] }),
      kont ? "Die Ausschnitte über der Karte grenzen nach Kontinent ein; das andere Merkmal filterst du über die Legende."
        : "Tippe in der Legende auf eine Farbe: Dann bleiben nur diese Gesellschaften kräftig. Filter für verschiedene Merkmale wirken zusammen.",
      "Gesucht war **" + c.name + "** (" + c.region + "). " + c.note);
  }

  // ---------------------------------------------------------------- 2: a pair for a comparison
  function pairTask(G) {
    const opts = [];
    FEATS.forEach((A) => D.KEYS.forEach((B) => {
      if (A === B) return;
      [...new Set(D.CULTURES.map((c) => c[A]).filter(Boolean))].forEach((a) => {
        const bs = [...new Set(D.CULTURES.filter((c) => c[A] === a && c[B]).map((c) => c[B]))];
        for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) opts.push({ kind: 1, A, a, B, b1: bs[i], b2: bs[j] });
      });
    }));
    const alike = [];
    D.KEYS.forEach((A, ia) => D.KEYS.slice(ia + 1).forEach((B) => {
      const seen = new Set();
      D.CULTURES.forEach((c) => {
        if (!c[A] || !c[B] || seen.has(c[A] + "|" + c[B])) return;
        seen.add(c[A] + "|" + c[B]);
        const group = D.CULTURES.filter((x) => x[A] === c[A] && x[B] === c[B]);
        if (new Set(group.map((x) => x.kontinent)).size >= 2) alike.push({ kind: 2, A, a: c[A], B, b: c[B] });
      });
    }));
    const o = G.chance(0.35) && alike.length ? G.pick(alike) : G.pick(opts);
    if (o.kind === 2) {
      const group = D.CULTURES.filter((x) => x[o.A] === o.a && x[o.B] === o.b);
      const c1 = G.pick(group), c2 = G.pick(group.filter((x) => x.kontinent !== c1.kontinent));
      const pairs = group.reduce((s, x, i) => s + group.slice(i + 1).filter((y) => y.kontinent !== x.kontinent).length, 0);
      return task("Finde zwei Gesellschaften auf **verschiedenen Kontinenten**, die in zwei Merkmalen übereinstimmen: " + label(o.A) + " **" + valName(o.A, o.a) + "** und " + label(o.B) + " **" + valName(o.B, o.b) + "**.",
        { task: "pair", attr: o.A },
        goal([{ when: "n == 2", show: "zwei Gesellschaften gewählt" },
          { when: "n_" + o.A + "_" + o.a + " == 2 && n_" + o.B + "_" + o.b + " == 2", show: "beide " + valName(o.A, o.a) + " und " + valName(o.B, o.b) },
          { when: "n == 2 && " + KONT_ALL, show: "verschiedene Kontinente" }], { select: [c1.id, c2.id] }),
        "Färbe nach dem einen Merkmal ein und filtere, dann nach dem anderen. Wechsle den Kartenausschnitt, um die Kontinente zu vergleichen.",
        "Zum Beispiel **" + short(c1) + "** und **" + short(c2) + "**; insgesamt passen " + pairs + (pairs === 1 ? " Paar" : " Paare") + ". Gleiche Merkmale weit voneinander entfernt sprechen eher dafür, dass sie unabhängig entstanden sind. Bei Nachbarn können sie auch aus gemeinsamer Geschichte stammen: Das ist **Galtons Problem**, das jeder Kulturvergleich beachten muss.");
    }
    const g1 = D.CULTURES.filter((c) => c[o.A] === o.a && c[o.B] === o.b1), g2 = D.CULTURES.filter((c) => c[o.A] === o.a && c[o.B] === o.b2);
    const c1 = G.pick(g1), c2 = G.pick(g2);
    const head = o.A === "kontinent" ? "Finde zwei Gesellschaften in **" + KONT[o.a] + "**" : "Finde zwei Gesellschaften mit gleicher " + label(o.A) + " (**" + valName(o.A, o.a) + "**)";
    const why = o.A === "wirtschaft" ? "Dieselbe Wirtschaftsform geht mit verschiedenen Formen von " + label(o.B) + " einher: Sie macht manche wahrscheinlicher, legt sie aber nicht fest."
      : o.A === "kontinent" ? "Auf demselben Kontinent leben sehr verschiedene Gesellschaften: Nachbarschaft allein erklärt eine Lebensform nicht."
        : "Gleich in einem Merkmal, verschieden im anderen: Merkmale hängen zusammen, legen einander aber nicht starr fest.";
    return task(head + ", aber verschiedener " + label(o.B) + ": eine **" + valName(o.B, o.b1) + "**, die andere **" + valName(o.B, o.b2) + "**.",
      { task: "pair", attr: o.B },
      goal([{ when: "n == 2", show: "zwei Gesellschaften gewählt" },
        { when: (o.A === "kontinent" ? "n_kontinent_" : "n_" + o.A + "_") + o.a + " == 2", show: label(o.A) + " bei beiden: " + valName(o.A, o.a) },
        { when: "n_" + o.B + "_" + o.b1 + " == 1 && n_" + o.B + "_" + o.b2 + " == 1", show: label(o.B) + ": einmal " + valName(o.B, o.b1) + ", einmal " + valName(o.B, o.b2) }], { select: [c1.id, c2.id] }),
      "Sind zwei gewählt, zeigt das Feld unter der Karte den Vergleich. Unterschiede sind hervorgehoben.",
      "Zum Beispiel **" + short(c1) + "** (" + valName(o.B, o.b1) + ") und **" + short(c2) + "** (" + valName(o.B, o.b2) + "). " + why);
  }

  // ---------------------------------------------------------------- 3: the time slider
  /** The language map: move the time until a spread reaches an area. The area is framed on the map; it counts from its
   *  first society on, and the answer may lie up to a few slider steps after that. */
  function spreadTask(G) {
    const KK = LW.kulturkarte;
    const sps = KK.spreads ? KK.spreads() : [];
    const T = sps.length ? KK.atlas() : null;
    const cands = [];
    sps.forEach((sp) => sp.zones.forEach((z) => {
      if (z.first == null || !sp.area) return;
      // the first position of the slider at or after the arrival; the task needs room before it
      let p = KK.langPosOf(z.first);
      while (p < KK.SLIDER_MAX && KK.langYearAt(p) < z.first) p += 1;
      if (KK.langYearAt(p) < z.first || p - KK.langPosOf(sp.start) < 20) return;
      cands.push({ sp, z, year: KK.langYearAt(p) });
    }));
    if (!cands.length) return null;
    const { sp, z, year } = G.pick(cands);
    const win = z.first < 0 ? 150 : z.first < 1000 ? 100 : 60;
    const v = "since_" + sp.id + "_" + z.id;
    const i0 = z.mem.reduce((a, i) => (sp.year[i] < sp.year[a] ? i : a), z.mem[0]), s0 = T.soc[i0];
    const exact = !!sp.at && sp.at[s0.id] != null;
    const when = exact ? KK.fmtYear(z.first) : "um " + KK.fmtYear(Math.round(z.first / 10) * 10);
    return task("Schiebe die Zeit, bis " + sp.area + " **" + z.name + "** erreicht. Der Rahmen auf der Karte zeigt das Gebiet; es zählt die erste Gesellschaft darin.",
      { layer: "sprachen", spread: sp.id, zone: z.id, task: "time" },
      goal([{ when: v + " >= 0", show: z.name + " erreicht" }, { when: v + " <= " + win, show: "höchstens " + win + " Jahre nach der Ankunft" }], { year }),
      "Ziehe den Regler, bis sich im Rahmen die erste Fläche färbt: Gerade erreichte Gesellschaften leuchten kräftiger. Eine gefärbte Fläche zeigt beim Antippen ihr Jahr.",
      "Zuerst erreicht " + sp.area + " dort **" + s0.name + "**, " + (exact ? "belegt " : "im Modell ") + when + (when.endsWith(".") ? " " : ". ") + sp.note);
  }
  function timeTask(G) {
    const KK = LW.kulturkarte;
    if (G.chance(0.4)) {
      const t = spreadTask(G);
      if (t) return t;
    }
    if (G.chance(0.6)) {
      const evs = D.EVENTS.slice().sort((a, b) => a.year - b.year);
      const pairs = [];
      evs.forEach((e1, i) => evs.slice(i + 1, i + 5).forEach((e2) => {
        const need = e2.year < -10000 ? 3000 : e2.year < 0 ? 300 : 60;
        if (e2.year - e1.year < need) return;
        const p = KK.posBetween(e1.year, e2.year);
        if (p != null) pairs.push({ e1, e2, p });
      }));
      const { e1, e2, p } = G.pick(pairs);
      return task("Stelle den Zeitregler auf einen Zeitpunkt **nach** »" + e1.text + "«, aber **vor** »" + e2.text + "«.",
        { task: "time", year: -70000 },
        goal([{ when: "year >= " + e1.year, show: "nach: " + e1.text }, { when: "year < " + e2.year, show: "vor: " + e2.text }], { year: KK.yearAt(p) }),
        "Tippe eine Ausbreitung unter dem Regler an: Ihre Beschreibung nennt die Daten.",
        e1.text + ": " + KK.fmtYear(e1.year) + ". " + e2.text + ": " + KK.fmtYear(e2.year) + ". Alle Daten sind gerundet; für die Zeit vor 10.000 v. Chr. gibt der Regler Jahre vor heute an.");
    }
    const ms = D.MIGRATIONS;
    const combos = [];
    for (let i = 0; i < ms.length; i++) {
      for (let j = i + 1; j < ms.length; j++) {
        for (let k = j + 1; k <= ms.length; k++) {
          const set = [ms[i], ms[j]].concat(k < ms.length ? [ms[k]] : []);
          const lo = Math.max(...set.map((m) => m.start)), hi = Math.min(...set.map((m) => m.end));
          if (hi - lo < 60) continue;
          // the overlap must be a real part of every period, else the task is only »find one of them«
          if (set.length === 2 && set.some((m) => hi - lo > 0.8 * (m.end - m.start))) continue;
          const p = KK.posBetween(lo, hi + 1);
          if (p != null) combos.push({ set, lo, hi, p });
        }
      }
    }
    const { set, lo, hi, p } = G.pick(combos);
    return task("Stelle den Zeitregler auf eine Zeit, in der diese Ausbreitungen **gleichzeitig unterwegs** waren: " + and(set.map((m) => m.name)) + ".",
      { task: "time", year: -70000 },
      goal(set.map((m) => ({ when: "active_" + m.id + " == 1", show: m.short + " unterwegs" })), { year: KK.yearAt(p) }),
      "Unter dem Regler steht bei jeder Ausbreitung, ob sie unterwegs, vorbei oder noch nicht begonnen ist.",
      "Zwischen " + KK.fmtYear(lo) + " und " + KK.fmtYear(hi) + " liefen sie gleichzeitig. " + set.map((m) => m.short + ": " + KK.fmtYear(m.start) + " bis " + KK.fmtYear(m.end)).join("; ") + ".");
  }

  // ---------------------------------------------------------------- 4: mark a whole group
  const MARKS = [
    { md: "Markiere alle Gesellschaften, die **matrilinear** sind, deren Paare aber **nicht matrilokal** wohnen.",
      f: (c) => c.abstammung === "matrilinear" && c.wohnfolge !== "matrilokal", uses: ["abstammung", "wohnfolge"],
      why: "Matrilinear heißt nicht, dass das Paar bei der Familie der Frau lebt. Oft lebt die Frau beim Mann, und die Linie hält über Brüder und Schwestern zusammen; Audrey Richards nannte diese Spannung das matrilineare Rätsel. Avunkulokale Gesellschaften lösen es, indem Männer zum Bruder ihrer Mutter ziehen." },
    { md: "Markiere alle **Hirtengesellschaften**, die **nicht patrilinear** sind.",
      f: (c) => c.wirtschaft === "hirten" && c.abstammung !== "patrilinear", uses: ["wirtschaft", "abstammung"],
      why: "Unter Hirten ist Patrilinearität häufig: Herden gehen meist an Söhne. David Aberle (1961) fand Matrilinearität bei Hirten selten; die Diné sind eine Ausnahme, ihre Schafe kamen erst über die Spanier. Holden und Mace (2003) zeigten für Bantu-Gesellschaften, dass mit der Rinderhaltung oft die matrilineare Abstammung verloren ging." },
    { md: "Markiere alle **Wildbeuter**, die **nicht in Bands** leben.",
      f: (c) => c.wirtschaft === "wildbeuter" && c.politik !== "band", uses: ["wirtschaft", "politik"],
      why: "An der Nordwestküste lebten sesshafte Fischer von reichen, lagerbaren Lachsvorkommen und kannten Rang, Erbadel und Sklaverei. Wildbeuter sind also nicht von selbst egalitär; es kommt auf Ressourcen, Vorräte und Sesshaftigkeit an." },
    { md: "Markiere alle Gesellschaften mit **Polyandrie**.",
      f: (c) => c.ehe === "polyandrie", uses: ["ehe"],
      why: "Polyandrie ist sehr selten: Von 1231 Gesellschaften im Ethnographic Atlas sind es nur 4, während über 1000 Polygynie erlauben. Meist heiraten Brüder gemeinsam eine Frau; so bleibt Land oder Herde einer Familie ungeteilt." },
    { md: "Markiere alle Gesellschaften, in denen das Paar **avunkulokal** wohnt.",
      f: (c) => c.wohnfolge === "avunkulokal", uses: ["wohnfolge"],
      why: "Avunkulokal wohnen matrilineare Gesellschaften: Ein Mann zieht dorthin, wo seine Linie Land und Rang hat, zum Bruder seiner Mutter, dessen Erbe er ist." },
    { md: "Markiere alle Gesellschaften mit **ambilinearer** Abstammung.",
      f: (c) => c.abstammung === "ambilinear", uses: ["abstammung"],
      why: "Ambilineare Gruppen finden sich besonders in Polynesien und an der Nordwestküste Amerikas. Man kann ihnen über Vater oder Mutter angehören und schließt sich oft dort an, wo Land oder ein Titel winkt." },
    { md: "Markiere alle Gesellschaften mit **bilateraler** Abstammung, die **keine Wildbeuter** sind.",
      f: (c) => c.abstammung === "bilateral" && c.wirtschaft !== "wildbeuter", uses: ["abstammung", "wirtschaft"],
      why: "Bilaterale Verwandtschaft ohne Abstammungsgruppen gibt es bei vielen Wildbeutern, aber auch in Europa und Nordamerika, wo Haushalt und Kernfamilie mehr zählen als Lineages." },
    { md: "Markiere alle Gesellschaften, in denen das Paar **matrilokal** wohnt.",
      f: (c) => c.wohnfolge === "matrilokal", uses: ["wohnfolge"],
      why: "Matrilokalität geht fast immer mit matrilinearer Abstammung einher. Ember und Ember (1971) fanden sie vor allem dort, wo nur gegen Fremde Krieg geführt wird und nicht zwischen Gemeinschaften derselben Gesellschaft." },
    { md: "Markiere alle **Gartenbauern** mit **matrilinearer** Abstammung.",
      f: (c) => c.wirtschaft === "gartenbau" && c.abstammung === "matrilinear", uses: ["wirtschaft", "abstammung"],
      why: "Matrilinearität findet sich besonders häufig bei Gartenbauern, seltener bei Hirten und bei Ackerbauern mit Pflug (Aberle 1961). Die Minangkabau und die Nayar zeigen, dass sie auch dort vorkommt." },
    { md: "Markiere alle Gesellschaften in **Ozeanien** mit **Häuptlingstum**.",
      f: (c) => c.kontinent === "ozeanien" && c.politik === "haeuptling", uses: ["kontinent", "politik"],
      why: "Marshall Sahlins (1963) stellte den polynesischen Häuptling dem melanesischen Big Man gegenüber: Dort wird Rang vererbt, hier im Tausch erworben. Die Trobriander zeigen, dass es auch in Melanesien erbliche Häuptlinge gibt." },
    { md: "Markiere alle Gesellschaften, die **monogam** leben und **keinen Staat** haben.",
      f: (c) => c.ehe === "monogamie" && c.politik !== "staat", uses: ["ehe", "politik"],
      why: "Monogamie als Regel ist im Vergleich selten: Im Ethnographic Atlas sind 186 von 1231 Gesellschaften monogam. Bei den Hopi und den Haudenosaunee zieht der Mann in den Haushalt der Familie seiner Frau; in Samoa setzte sich die Einehe mit der christlichen Mission durch." },
    { md: "Markiere alle Gesellschaften, die in **Bands** leben.",
      f: (c) => c.politik === "band", uses: ["politik"],
      why: "Bands sind klein und egalitär; Führung beruht auf Ansehen, nicht auf einem Amt. Alle Beispiele der Karte sind Wildbeuter, doch nicht alle Wildbeuter leben in Bands." },
  ];
  function markTask(G) {
    const m = G.pick(MARKS);
    const hits = D.CULTURES.filter(m.f);
    // the map starts coloured by a feature the task does not ask about, so the colours do not give the answer away
    const keys = m.uses.filter((a) => a !== "kontinent");
    const hint = m.uses.includes("kontinent") ? "Der Ausschnitt »Pazifik« zeigt Ozeanien. Färbe nach " + label(keys[0]) + " ein und tippe in der Legende auf die gesuchte Farbe."
      : keys.length === 1 ? "Färbe die Karte nach " + label(keys[0]) + " ein und tippe in der Legende auf die gesuchte Farbe: Dann bleiben nur diese Gesellschaften kräftig."
        : "Färbe nach " + label(keys[0]) + " ein und filtere über die Legende, dann färbe nach " + label(keys[1]) + " ein: Die Filter bleiben bestehen und wirken zusammen.";
    return task(m.md + " Erneutes Antippen hebt eine Markierung auf.",
      { task: "mark", attr: G.pick(D.KEYS.filter((a) => !m.uses.includes(a))), target: hits.map((c) => c.id) },
      goal([{ when: "right == total", show: "alle " + hits.length + " gefunden" }, { when: "n > 0 && wrong == 0", show: "keine andere markiert" }], { select: hits.map((c) => c.id) }),
      hint,
      "Gesucht waren " + and(hits.map((c) => "**" + short(c) + "**")) + ". " + m.why);
  }

  gen("lab-kulturen", {
    title: "Weltkarte der Kulturen",
    make(level, G) {
      if (level === 1) return profileTask(G);
      if (level === 2) return pairTask(G);
      if (level === 3) return timeTask(G);
      return markTask(G);
    },
  });
})();
