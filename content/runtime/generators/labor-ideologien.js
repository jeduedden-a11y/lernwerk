/* Lab tasks for the ideology map (ideologiekarte, data in ideologien-daten.js). Every task starts in a state that misses
 * the goal; its sample solution meets it.
 *   lab-ideologien  1 recognise a current from a characteristic claim or from one of its works
 *                   2 choose two axes on which a pair of currents lies close together, or far apart
 *                   3 put a current in its place on two given axes (half a step off still counts)
 *                   4 mark every current with a property, with what the pattern says */
(function () {
  "use strict";
  const LW = window.LW;
  const gen = LW.generator;
  const D = LW.ideologien;
  const DIM = Object.fromEntries(D.DIMS.map((d) => [d.id, d]));
  const BY_ID = Object.fromEntries(D.CURRENTS.map((c) => [c.id, c]));
  const KEYS = D.DIMS.map((d) => d.id);
  const fmtV = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + String(Math.abs(v)).replace(".", ",");
  const and = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " und " + xs[xs.length - 1]);
  function task(md, params, goal, hint, explain) { return { type: "widget", widget: "ideologiekarte", label: "Ideologie-Karte", md, params, goal, hint, explain }; }
  // the start view follows from the task itself, not from the seed: the runtime recognises a task by its text and
  // params, so the same question with another start view would come round again as if it were new
  const hashStr = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const fixed = (list, key) => list[hashStr(key) % list.length];

  // ---------------------------------------------------------------- 1: which current is it?
  function pickTask(G) {
    const works = [];
    D.CURRENTS.forEach((c) => c.works.forEach((w) => { if (w[3]) works.push({ c, w }); }));
    let c, md;
    if (G.chance(0.4)) {
      const o = G.pick(works);
      c = o.c;
      md = "Zu welcher Strömung gehört dieses Werk: **" + o.w[0] + "**, »" + o.w[1] + "« (" + o.w[2] + ")? Tippe sie auf der Karte an.";
    } else {
      c = G.pick(D.CURRENTS);
      md = "Welche Strömung vertritt diesen Gedanken? »" + c.kenn + "« Tippe sie auf der Karte an.";
    }
    return task(md, { task: "pick" },
      { when: "n == 1 && is_" + c.id + " == 1", list: [{ when: "n == 1", show: "eine Strömung gewählt" }],
        message: "Das ist noch nicht die gesuchte Strömung. Überlege, wo der Gedanke auf den Achsen liegen müsste.", solve: { select: [c.id] } },
      "Überlege, welche Achsen der Gedanke berührt, und stelle sie über der Karte ein. Ein Steckbrief zeigt die Lage einer Strömung auf allen sechs Achsen.",
      "Gesucht war **" + c.name + "** (" + c.who.join(", ") + "). " + c.kern);
  }

  // ---------------------------------------------------------------- 2: axes on which a pair is close or far
  const PAIRS = [
    { a: "faschismus", b: "leninismus", why: "Hannah Arendt verglich 1951 Nationalsozialismus und Stalinismus als Formen totaler Herrschaft; in ihren Zielen, vor allem bei der Gleichheit, liegen Faschismus und Marxismus-Leninismus weit auseinander. Ob sich die Ränder berühren, wie die Hufeisentheorie behauptet, hängt also von der Achse ab." },
    { a: "anarchismus", b: "anarchokap", why: "Beide wollen keinen Staat. Anarchisten halten aber das Privateigentum an Produktionsmitteln selbst für Herrschaft, Anarchokapitalisten wollen alles dem Markt überlassen." },
    { a: "marxismus", b: "anarchismus", why: "Gleiche Ziele, Streit über den Weg: Marx wollte die Staatsmacht erst erobern, Bakunin den Staat sofort abschaffen. Daran zerbrach 1872 die Erste Internationale." },
    { a: "platon", b: "faschismus", why: "Karl Popper sah 1945 in Platon einen Vorläufer totalitären Denkens. Viele Platonforscher halten das für eine Verzerrung, denn Platon ging es um die Herrschaft der Vernunft, nicht um Nation oder Rasse." },
    { a: "liberalismus", b: "konservatismus", why: "Beide entstanden im Streit um die Revolutionen des 17. und 18. Jahrhunderts. Am weitesten trennt sie die Frage, ob der Einzelne mit seinen Rechten vorgeht oder die gewachsene Gemeinschaft." },
    { a: "marxismus", b: "liberalismus", why: "Marx' Kritik galt der liberalen Ordnung von Privateigentum und Markt. Beide sind aber Kinder der Aufklärung und trauen dem Menschen viel zu." },
    { a: "sozialdemokratie", b: "christdemokratie", why: "Die beiden großen Volksparteien der Bundesrepublik trafen sich in Sozialer Marktwirtschaft und Sozialstaat; beide betonen Solidarität und Reform in kleinen Schritten." },
    { a: "kommunitarismus", b: "republikanismus", why: "Beide setzen Bürgersinn und Gemeinwohl gegen ein rein liberales Freiheitsverständnis. Pettit grenzt den Republikanismus dennoch ab: Freiheit heißt für ihn Nicht-Beherrschung, nicht ein gemeinsames gutes Leben." },
    { a: "sozialliberal", b: "libertarismus", why: "Rawls und Nozick lehrten beide in Harvard und sind beide Liberale: Bei Grundfreiheiten und Reformweg liegen sie nah, beim Umverteilen weit auseinander." },
    { a: "sozialdemokratie", b: "leninismus", why: "Beide berufen sich auf Marx. Getrennt hat sie die Frage nach Reform oder Revolution, nach Demokratie oder Parteiherrschaft." },
    { a: "konservatismus", b: "reaktion", why: "Beide antworteten auf die Französische Revolution. Der Konservatismus will behutsam bewahren, die Reaktion zurück hinter 1789." },
    { a: "republikanismus", b: "liberalismus", why: "Die Amerikanische Revolution stützte sich auf beide, auf Lockes Rechte und auf republikanische Bürgertugend. Philip Pettit trennt sie an der Freiheit: Für Liberale heißt sie, dass niemand eingreift, für Republikaner, dass niemand nach Willkür eingreifen könnte." },
    { a: "faschismus", b: "konservatismus", why: "Konservative Eliten halfen Mussolini 1922 und Hitler 1933 an die Macht, weil sie sich Ordnung gegen die Linke versprachen. Beim Wandel liegen beide aber weit auseinander: Der Faschismus wollte nichts Altes bewahren, sondern eine neue Nation und einen neuen Menschen schaffen." },
    { a: "christdemokratie", b: "kommunitarismus", why: "Beide stellen Familie, Gemeinden und Vereine zwischen den Einzelnen und den Staat: die Christdemokratie mit der Subsidiarität der katholischen Soziallehre, die Kommunitaristen mit ihrer Kritik am Selbst ohne Bindungen. MacIntyre und Taylor sind selbst Katholiken." },
    { a: "neoliberal", b: "sozialliberal", why: "Hayek und Keynes stritten in den 1930er Jahren über Krisen und Staatseingriffe; beide verteidigten Demokratie und Rechtsstaat gegen die Diktaturen ihrer Zeit. Uneins waren sie über Markt und Gleichheit und darüber, wie viel Lenkung eine freie Gesellschaft verträgt." },
  ];
  const NEAR = 0.75, FAR = 3;
  function axesTask(G) {
    const opts = [];
    PAIRS.forEach((pr) => ["nah", "weit"].forEach((mode) => {
      const A = BY_ID[pr.a].pos, B = BY_ID[pr.b].pos;
      const good = [], bad = [];
      KEYS.forEach((x) => KEYS.forEach((y) => {
        if (x === y) return;
        const d = Math.hypot(A[x] - B[x], A[y] - B[y]);
        ((mode === "nah" ? d <= NEAR : d >= FAR) ? good : bad).push([x, y, d]);
      }));
      if (good.length && bad.length) opts.push({ pr, mode, good, bad });
    }));
    const o = G.pick(opts);
    const key = o.pr.a + "|" + o.pr.b + "|" + o.mode;
    const usual = o.bad.find(([x, y]) => x === "wirtschaft" && y === "herrschaft");
    const st = usual && hashStr(key) % 3 ? usual : fixed(o.bad, key);
    const best = o.good.slice().sort((p, q) => (o.mode === "nah" ? p[2] - q[2] : q[2] - p[2]))[0];
    const A = BY_ID[o.pr.a], B = BY_ID[o.pr.b];
    const near = KEYS.filter((k) => Math.abs(A.pos[k] - B.pos[k]) <= 0.5), far = KEYS.filter((k) => Math.abs(A.pos[k] - B.pos[k]) >= 2);
    const dimText = (k) => DIM[k].name + " (" + fmtV(A.pos[k]) + " und " + fmtV(B.pos[k]) + ")";
    const cond = o.mode === "nah" ? "d <= " + NEAR : "d >= " + FAR;
    return task("Stelle die Achsen so ein, dass **" + A.name + "** und **" + B.name + "** " + (o.mode === "nah" ? "**nah beieinander** liegen, höchstens 0,75 Stufen voneinander entfernt." : "**weit auseinander** liegen, mindestens 3 Stufen voneinander entfernt."),
      { task: "axes", target: [A.id, B.id], x: st[0], y: st[1] },
      { when: "same == 0 && " + cond, list: [{ when: "same == 0", show: "zwei verschiedene Achsen" }, { when: cond, show: o.mode === "nah" ? "nah beieinander" : "weit auseinander" }], solve: { axes: [best[0], best[1]] } },
      "Der Vergleich unter der Karte zeigt beide auf allen sechs Achsen. Wähle die zwei Achsen, auf denen sie " + (o.mode === "nah" ? "am wenigsten" : "am stärksten") + " voneinander abweichen.",
      (near.length ? "Nah beieinander liegen sie bei " + and(near.map(dimText)) + ". " : "") + (far.length ? "Weit auseinander bei " + and(far.map(dimText)) + ". " : "") + o.pr.why);
  }

  // ---------------------------------------------------------------- 3: put a current in its place
  function placeTask(G) {
    const c = G.pick(D.CURRENTS);
    const x = G.pick(KEYS), y = G.pick(KEYS.filter((k) => k !== x));
    const tx = c.pos[x], ty = c.pos[y];
    const starts = [[0, 0], [-2, -2], [2, 2], [-2, 2], [2, -2], [0, 2], [0, -2], [2, 0], [-2, 0]].filter(([a, b]) => Math.max(Math.abs(a - tx), Math.abs(b - ty)) >= 1.5);
    const range = (k) => "**" + DIM[k].name + "** (" + DIM[k].poles[0] + " bis " + DIM[k].poles[1] + ")";
    return task("Setze die Strömung **" + c.name + "** an ihren Platz: waagrecht " + range(x) + ", senkrecht " + range(y) + ". Zur Erinnerung: »" + c.kenn + "«",
      { task: "place", target: c.id, x, y, start: fixed(starts, c.id + "|" + x + "|" + y) },
      { when: "moved == 1 && off_x <= 0.5 && off_y <= 0.5", list: [{ when: "moved == 1", show: "Punkt gesetzt" }], solve: { place: [tx, ty] } },
      DIM[x].name + ": " + DIM[x].q + " " + DIM[y].name + ": " + DIM[y].q + " Die anderen Strömungen helfen beim Vergleich; eine halbe Stufe daneben zählt noch als richtig.",
      "**" + c.short + "** liegt bei " + DIM[x].name + " " + fmtV(tx) + ": " + c.why[x] + " Bei " + DIM[y].name + " " + fmtV(ty) + ": " + c.why[y]);
  }

  // ---------------------------------------------------------------- 4: mark a whole group
  const MARKS = [
    { md: "Markiere alle Strömungen, die den Staat **sofort abschaffen** wollen.", ids: ["anarchismus", "anarchokap"],
      hint: "Schau auf die Achse Herrschaft: Wer liegt ganz unten?",
      why: "Anarchisten wollen den Staat durch freie Gemeinschaften ersetzen, Anarchokapitalisten durch Märkte. Marx und Lenin erwarteten zwar, dass der Staat in der klassenlosen Gesellschaft abstirbt, wollten ihn aber zuerst erobern." },
    { md: "Markiere alle Strömungen, die das **Privateigentum an Produktionsmitteln** abschaffen wollen.", ids: ["marxismus", "leninismus", "anarchismus"],
      hint: "Schau auf die Achse Wirtschaft und lies die Begründungen: Gelenkt heißt noch nicht enteignet.",
      why: "Die Sozialdemokratie forderte das bis zum Godesberger Programm von 1959 ebenfalls. Bei Platon leben nur die Wächter ohne Eigentum, Bauern und Handwerker behalten es; der Faschismus ließ es bestehen und lenkte es." },
    { md: "Markiere alle Strömungen, die als **Antwort auf die Französische Revolution** entstanden.", ids: ["konservatismus", "reaktion"],
      hint: "Die Revolution begann 1789; gesucht sind zwei Antworten aus den 1790er Jahren.",
      why: "Burkes »Betrachtungen« (1790) und de Maistres »Betrachtungen über Frankreich« (1796) reagierten beide auf die Revolution. Burke wollte behutsam bewahren, de Maistre die alte Ordnung wiederherstellen: Hier trennen sich Konservatismus und Reaktion." },
    { md: "Markiere alle Strömungen, die sich ausdrücklich **gegen John Rawls' »Theorie der Gerechtigkeit«** (1971) wandten.", ids: ["libertarismus", "kommunitarismus"],
      hint: "Eine Kritik kam von der Freiheit des Einzelnen her, die andere von der Gemeinschaft.",
      why: "Nozick griff Rawls 1974 von der Freiheit her an: Umverteilung verletze Rechte. Sandel 1982 von der Gemeinschaft her: Rawls setze ein Selbst ohne Bindungen voraus. Beide Kritiken kamen aus entgegengesetzten Richtungen." },
    { md: "Markiere alle Strömungen, die auf der Achse **Herrschaft** ganz oben stehen, bei der totalen Herrschaft.", ids: ["faschismus", "leninismus"], avoid: "herrschaft",
      hint: "Stelle eine der beiden Achsen auf Herrschaft.",
      why: "Das Wort »totalitär« kam 1923 bei Gegnern Mussolinis auf; der Faschismus übernahm es stolz. Hannah Arendt verglich 1951 Nationalsozialismus und Stalinismus als totale Herrschaft aus Terror, Ideologie und Einheitspartei; Mussolinis Italien zählte sie nicht ganz dazu." },
    { md: "Markiere alle Strömungen, die **vor der Französischen Revolution** (1789) entstanden.", ids: ["platon", "absolutismus", "republikanismus", "liberalismus"],
      hint: "Gesucht sind vier; die älteste stammt aus der Antike.",
      why: "Liberalismus und Republikanismus lieferten der Revolution ihre Begriffe. Konservatismus, Sozialismus und Anarchismus entstanden erst als Antworten auf sie und auf die Industrialisierung." },
    { md: "Markiere alle Strömungen, die **nach dem Zweiten Weltkrieg** entstanden.", ids: ["libertarismus", "anarchokap", "kommunitarismus", "oekologismus"],
      hint: "Gesucht sind vier, alle aus den 1970er und 1980er Jahren.",
      why: "Alle vier antworten auf die Nachkriegsordnung: Libertäre und Anarchokapitalisten wollen den Wohlfahrtsstaat zurückbauen, Kommunitaristen kritisieren den liberalen Individualismus, Ökologen das Wachstum, auf dem der Wohlstand ruhte. Der Neoliberalismus ist älter (1938), und die Christdemokratie geht auf die Soziallehre von 1891 zurück, auch wenn CDU und CSU erst 1945 gegründet wurden." },
    { md: "Markiere alle Strömungen, die **unmittelbar aus dem klassischen Liberalismus** hervorgingen.", ids: ["sozialliberal", "libertarismus", "neoliberal", "ordoliberal"],
      hint: "Schalte die Linien ein: Gesucht sind die Strömungen, auf die ein Pfeil vom Liberalismus zeigt.",
      why: "Alle vier nennen sich liberal und streiten darüber, was Freiheit verlangt: soziale Voraussetzungen (Sozialliberale), einen starken Ordnungsrahmen (Ordoliberale), freie Preise (Neoliberale) oder den Vorrang der Rechte des Einzelnen (Libertäre). Der Anarchokapitalismus ging erst aus dem Libertarismus hervor." },
    { md: "Markiere alle Strömungen, mit denen der **Sozialliberalismus** einen großen Streit austrug.", ids: ["libertarismus", "kommunitarismus", "neoliberal"],
      hint: "Schalte die Linien ein und achte auf die gestrichelten Linien am Sozialliberalismus.",
      why: "Hayek stritt mit Keynes über Krisen und Staatseingriffe, Nozick 1974 mit Rawls über Umverteilung, Sandel 1982 mit Rawls über das Selbst ohne Bindungen. Rawls wurde so zugleich von der Freiheit des Einzelnen und von der Gemeinschaft her angegriffen." },
    { md: "Markiere alle Strömungen, die im **19. Jahrhundert** entstanden.", ids: ["anarchismus", "marxismus", "sozialliberal", "christdemokratie", "sozialdemokratie"],
      hint: "Gesucht sind fünf; alle antworten auf die soziale Frage der Industrialisierung.",
      why: "Die Industrialisierung brachte Elend in die Fabrikstädte, die »soziale Frage«. Marxisten und Anarchisten wollten die Eigentumsordnung umstürzen, Sozialdemokraten, Sozialliberale und die katholische Soziallehre sie reformieren. Die großen christdemokratischen Parteien entstanden zwar erst um 1945, ihre Grundlage ist aber die Soziallehre seit 1891. Konservatismus und Reaktion entstanden schon in den 1790er Jahren." },
  ];
  function markTask(G) {
    const m = G.pick(MARKS);
    const keys = KEYS.filter((k) => k !== m.avoid);
    const x = fixed(keys, m.md), y = fixed(keys.filter((k) => k !== x), m.md + "|y");
    const names = m.ids.map((id) => "**" + BY_ID[id].short + "**");
    return task(m.md + " Erneutes Antippen hebt eine Markierung auf.",
      { task: "mark", target: m.ids, x, y },
      // the live list only says that something is marked; the check counts what is missing and what is wrong
      { when: "right == total && wrong == 0", list: [{ when: "n > 0", show: "Strömungen markiert" }], solve: { select: m.ids } },
      m.hint,
      "Gesucht waren " + and(names) + ". " + m.why);
  }

  gen("lab-ideologien", {
    title: "Ideologie-Karte",
    make(level, G) {
      if (level === 1) return pickTask(G);
      if (level === 2) return axesTask(G);
      if (level === 3) return placeTask(G);
      return markTask(G);
    },
  });
})();
