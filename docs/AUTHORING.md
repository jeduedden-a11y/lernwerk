# Lektionen schreiben

Alles unter `content/` erreicht die App ohne Neuinstallation. Diese Anleitung beschreibt die Dateien, die Schritt-Typen, Animationen, Aufgabengeneratoren mit vier Schwierigkeitsstufen und die Visualisierungen.

## Regeln

- Texte in eigenen Worten. Lehrbücher, Skripte und Kurse dienen der Gliederung, Quelle in `source` nennen.
- Keine Emojis, nirgends. Hervorhebungen über Fettdruck oder Callouts.
- Lektions-IDs beginnen nie mit `dev` (solche Dateien lädt die App nicht, sie sind für die Testumgebung reserviert).
- Jede Lektion verweist mit `vault` auf die passenden Notizen im Vault (bestehende zuerst, Pfade ab `02 Wiki/`). Die erste ist das Ziel für die eigene Notiz.
- Jede Lektion folgt demselben Bogen: **Animation** (`anim`) mit Erklärung in einfachen Worten, dann **Intuition** (`text`), **Definition** (`text` mit Callouts), interaktive Aufgaben, **Generator-Aufgaben** auf vier Stufen (`gen`), **Zusammenfassung** (`summary`). Umgebaute Lektionen der Uni-Kurse zeigen den Bogen in sechs Teilen: Film, Begriff, Satz, Beweis, Aufgabentypen, Übungsblatt (siehe »Lektion in Teilen«).
- Vor dem Hochladen: Testumgebung öffnen (`tools/serve.ps1`, dann `http://localhost:8765`), **Alle Lektionen prüfen** und **Generatoren prüfen**. Auf GitHub prüft `scripts/check_content.py` die Struktur noch einmal.

## Kurse und Fächer

`content/courses/index.json`:

```json
{
  "schema": 1,
  "courses": ["analysis-1", "lineare-algebra-1", "stochastik", "cs50-ai", "oekonomik", "ethnologie"],
  "subjects": [
    { "id": "mathematik", "title": "Mathematik", "symbol": "sum", "color": "#5E5CE6", "tag": "Mathematik",
      "courses": ["analysis-1", "lineare-algebra-1", "stochastik"] }
  ]
}
```

- `courses` ist die Reihenfolge aller Kurse, `subjects` sind die Fächer-Ordner auf der Startseite. Jeder Kurs gehört in genau einen Ordner.
- `symbol` ist ein SF-Symbol-Name, `color` eine Hex-Farbe, `tag` der Vault-Tag (`wiki02/<tag>`) für neu angelegte Notizen.

`content/courses/<kurs>/course.json`:

```json
{
  "id": "stochastik", "title": "Stochastik und Statistik", "subtitle": "…", "description": "…",
  "color": "#AF52DE", "symbol": "dice.fill", "vault": "02 Wiki/Mathematik/09 Stochastik/Stochastik MOC.md",
  "chapters": [
    { "id": "grundlagen", "title": "Zufall und Abzählen", "ref": "Q3.1",
      "lessons": [
        { "id": "stoch-zufall", "title": "Zufall und das Gesetz der großen Zahlen", "minutes": 13, "requires": [] },
        { "id": "stoch-bayes", "title": "Bedingte Wahrscheinlichkeit", "requires": ["stoch-zufall"], "links": ["cs50-wahrscheinlichkeit"] },
        { "id": "stoch-neu", "title": "Noch in Arbeit", "status": "soon" }
      ] }
  ],
  "practice": [
    { "id": "binomial", "title": "Binomialverteilung", "summary": "Ein Satz, was geübt wird.",
      "after": "stoch-binomial", "gens": ["stoch-binom", "stoch-binom-kenn"], "count": 6 }
  ]
}
```

- Kapitel und Lektionen stehen in **Lernreihenfolge**: Jede Lektion baut nur auf früheren auf.
- `requires` nennt die Lektionen desselben Kurses, auf denen eine Lektion aufbaut, `links` Verbindungen zu Lektionen anderer Kurse. Daraus zeichnet die App den **Lernpfad** als Baum: Eine Lektion ist »bereit«, wenn alles unter `requires` geschafft ist; gesperrt wird nichts. `links` erscheinen nur als Verbindung. Die Einträge pflegt `tools/lernpfad.py` (Tabellen oben im Skript, dann `python tools/lernpfad.py`); die Prüfung meldet unbekannte Lektionen und Kreise.
- `"status": "soon"` zeigt die Lektion als »Bald verfügbar«. Fertige Lektionen liegen in `lessons/<id>.json`.
- `practice` sind die **Trainingsthemen** der Kursseite. `after` ist die Lektion, nach der das Thema freigeschaltet wird, `gens` die Generatoren, aus denen gemischt wird, `count` die Zahl der Aufgaben pro Runde (Standard 6). Die Stufe wählt man in der App.

## Lektion

```json
{
  "id": "stoch-bayes", "title": "…", "subtitle": "…", "source": "…",
  "vault": [{ "path": "02 Wiki/Mathematik/09 Stochastik/Satz von Bayes.md", "title": "Satz von Bayes" }],
  "steps": [ … ]
}
```

Jeder Schritt hat `type`, meist `id` (sonst `s1`, `s2`, …), optional `label` (kleine Überschrift wie »Rechnen«), `md` (Text), `hint`, `explain` (nach dem Lösen), `wrong`.

Fragen kommen nach der Lektion in die Wiederholung. `"review": false` nimmt eine Frage heraus, `"review": true` nimmt eine Visualisierung mit Ziel hinein.

| Typ | Felder |
|---|---|
| `text` | `md` |
| `summary` | `md`, `points` (Liste) |
| `choice` | `options: [{ md, correct, why }]`, genau eine richtig |
| `multi` | wie `choice`, mehrere richtig |
| `truefalse` | `answer` (true/false), `whyNot` |
| `numeric` | `answer` (Zahl oder Liste), `tolerance`, `answerText`, `placeholder`. Eingaben wie `1/6`, `0,25` oder `sqrt(2)` gehen. |
| `cloze` | `md` mit `{{0}}`, `{{1}}`, …; `blanks: [{ accept: [...], numeric, tolerance, placeholder }]` |
| `order` | `items` in richtiger Reihenfolge, die App mischt |
| `match` | `pairs: [[links, rechts], …]` |
| `sort` | `categories`, `items: [{ md, cat }]` |
| `note` | Vault-Notiz als Aufgabe (von `tools/notizen.py` geschrieben): `title`, `path`, `sections: [{ title, blocks }]` und `check`, eine Frage zur Notiz in einem der geprüften Typen (`choice`, `multi`, `truefalse`, `numeric`, `cloze`, `order`, `match`, `sort`, `spot`, `estimate`, `timeline`, `quadrant`). Die Frage erscheint, wenn alle Abschnitte gelesen sind, und wird wie eine eigene Aufgabe ausgewertet. Im TMUA-Kurs ist sie eine Auswahl mit genau 8 Optionen. |
| `widget` | `widget`, `params`, optional `goal`, `after` (Text unter der Grafik) |
| `anim` | `widget`, `params`, `timeline` (Szenen), optional `int`; siehe unten |
| `gen` | `gen` (Name des Generators), `level` 1 bis 4 (in TMUA und TARA bis 5), optional `params`; siehe unten |
| `spot` | **Fehler finden:** `lines` (Text oder `{ md, why }`), `answer` (Index ab 0 oder Liste). `why` erklärt eine Zeile, beim Fehler was schiefgeht, sonst warum sie stimmt. Auch für »Welche Aussage urteilt ethnozentrisch?« |
| `proof` | **Beweis bauen:** `given`, `claim`, `steps` in richtiger Reihenfolge, `distractors: [{ md, why }]` als falsche Bausteine. Gezeigt wird der erste falsche Schritt mit seinem `why`. Mit `"mode": "gaps"` steht der Beweis da und nur die Zeilen in `gaps` (ab 0) werden aus Bausteinen gefüllt; mit `"mode": "justify"` wählt man zu jeder Zeile mit `by` die Begründung aus einem Menü (alle `by` plus `reasons`). Siehe »Beweisaufgaben«. |
| `gang` | **Geführter Beweis:** `titel`, `md`, `haben`, `wollen`, `zuege`, `reinschrift`, optional `szene`, `knoten`, `durchgang`. Siehe »Geführte Beweise«. |
| `estimate` | **Schätzen:** `min`, `max`, `answer`, `tolerance` (absolut) oder `relTolerance`, optional `unit`, `digits`, `step`, `start`, `log` (logarithmische Skala). Nach dem Prüfen erscheint der wahre Wert auf der Skala, bei falscher Schätzung »Zu hoch« oder »Zu niedrig«. |
| `timeline` | **Zeitstrahl:** `start`, `end` (Jahre), `items: [{ md, year }]`, `tolerance` in Jahren. Ereignis antippen, dann die Stelle auf dem Strahl; falsche zeigen »früher« oder »später«. (Nicht `from`/`to`: `from` belegt die Wiederholung.) |
| `quadrant` | **Vierfeldertafel:** `x`, `y` (je zwei Beschriftungen), `xLabel`, `yLabel`, optional `cells` (Namen der vier Felder, zeilenweise), `items: [{ md, cell }]` mit `cell` 0 bis 3. |

Nach einer falschen Antwort muss etwas geändert werden, bevor erneut geprüft wird. Nach zwei Fehlversuchen bietet die App die Lösung an. Ein geführter Beweis (`gang`) sperrt nichts: »Zug zeigen« steht bei jedem Zug bereit und zählt als Hilfe.

**Keine Selbsteinschätzung.** Jede Aufgabe wertet die App selbst aus; Knöpfe wie »Sitzt« oder »Hatte ich« gibt es in Kursen nicht mehr. `reveal`, `goodLabel` und `badLabel` lehnt `check_content.py` ab. Lässt sich eine Aufgabe nicht automatisch prüfen (ein freier Beweis, ein Text, eine Erörterung), bekommt sie eine Prüffrage zum Kern unter `check`. Nur die Bibliothek der App (freie Fragen zu Büchern) lässt sich weiter selbst bewerten. Einzige Ausnahme in Kursen ist die Reinschrift eines geführten Beweises: Wer ihn auf Papier geschrieben hat, hakt die `kriterien` ab. Die Züge davor wertet die App selbst aus.

## Text und Formeln

Markdown wie in Obsidian: Fett, Kursiv, Listen, Tabellen, Überschriften, Callouts (`> [!definition] Titel`, `> [!satz]`, `> [!tip]`, `> [!warning]`), Wikilinks werden als Text gezeigt. Formeln mit `$…$` und `$$…$$` (KaTeX). In JSON jeden Backslash verdoppeln: `"$\\frac{1}{2}$"`. Dezimalkomma in Formeln als `0{,}5`. Kurzbefehle: `\R \N \Z \Q \C \K \eps \abs{x} \norm{x} \set{…} \folge{a}` (ergibt $(a_n)_{n \in \N}$).

Achtung beim Bearbeiten über die Kommandozeile: Heredocs und `sed` verändern Backslashes leicht. Lektionen am besten mit einem Editor oder Skript schreiben, das die Datei unverändert speichert, und danach **Alle Lektionen prüfen**.

## Animationen

Ein `anim`-Schritt spielt eine Visualisierung wie einen kurzen Film ab. Darunter stehen Bedienknöpfe (zurück, abspielen, weiter) und Punkte für die Szenen. Jede Szene hat einen Untertitel und verändert die Grafik:

```json
{
  "id": "film", "type": "anim",
  "md": "Einleitung über der Grafik",
  "widget": "epsilon-band",
  "params": { "f": "1/n", "limit": 0, "eps": 0.5, "n0": 3 },
  "int": ["n0"],
  "timeline": [
    { "caption": "Erste Szene, nur Text." },
    { "caption": "Werte gleiten zum Ziel.", "to": { "eps": 0.2, "n0": 6 }, "dur": 1800 },
    { "caption": "Werte springen sofort.", "set": { "eps": 0.1 }, "hold": 7000 },
    { "caption": "Ein Befehl an das Widget.", "do": { "alg": "bfs", "finish": true } }
  ]
}
```

- `set`: Werte sofort setzen. `to`: Werte über `dur` Millisekunden gleiten lassen (Standard 1400). `int`: Namen, die beim Gleiten auf ganze Zahlen gerundet werden (für die ganze Animation oder je Szene).
- `do`: Befehle an das Widget (`act`), in der Reihenfolge der Schlüssel. Weil man zu jeder Szene springen kann, muss `do` einen **vollständigen** Zustand herstellen, also lieber `{ "alg": "bfs", "step": 12 }` als nur `{ "step": 4 }`.
- `hold`: wie lange die Szene stehen bleibt, bevor die nächste kommt. Ohne Angabe richtet es sich nach der Länge des Untertitels.
- Beim Springen baut die Runtime den Anfangszustand neu auf und wendet `set` und `to` aller früheren Szenen an.

Welche Werte und Befehle ein Widget kennt, steht in seinem Kommentar (`scope`, `getVar`, `setVar`, `act`).

## Aufgabengeneratoren und Stufen

Ein `gen`-Schritt erzeugt bei jedem Durchgang eine neue Aufgabe, mit anderen Zahlen oder anderen Fällen. Die vier Stufen haben eigene Farbverläufe: **Leicht** (grün), **Mittel** (orange), **Schwer** (rot), **Experte** (violett).

TMUA und TARA haben eine fünfte Stufe, **Meister** (Graphit). Ein Kurs schaltet sie mit `"levels": 5` in `course.json` ein; dann reichen Training, Themenklausuren und Lernpfad bis Meister. Ein Generator hat die Stufe, wenn `LW.extend` ihm Aufgaben auf Stufe 5 gibt oder seine Beschreibung `meister: true` sagt; sonst bleibt er auch dort bei Experte.

```json
{ "id": "neu3", "type": "gen", "gen": "stoch-binom", "level": 3, "label": "Neue Werte" }
```

Generatoren liegen in `content/runtime/generators/<fach>.js`:

```js
LW.generator("stoch-binom", {
  title: "Binomialverteilung",
  make(level, G, params) {
    const n = G.int(5, 20), p = G.pick([0.1, 0.2, 0.5]);
    return { type: "numeric", md: "…", answer: …, explain: "…" };
  },
});
```

- `make` gibt einen gewöhnlichen Schritt zurück (jeder Typ außer `anim` und `gen`), **immer mit `explain`**.
- `G` ist ein Zufallsbaukasten mit festem Startwert: `int(a, b)`, `pick(liste)`, `pickN(liste, n)`, `chance(p)`, `shuffle`, `fact`, `binom`, `gcd`, `round`, `fmt(x, stellen)` für Fließtext, `tex(x, stellen)` für Formeln (Dezimalkomma als `{,}`), `frac(p, q)` (gekürzter Bruch), `term(c)` (»+ 3«, »- 2«), `options(richtig, [falsch…])` für Auswahlaufgaben.
- Der Startwert setzt sich aus Lektion, Schritt und Durchgang zusammen. In der Wiederholung kommt dieselbe Aufgabenart mit neuen Werten wieder.
- Unter jeder generierten Aufgabe bietet die App **»Noch eine Aufgabe dieser Art«** an.
- **Keine Wiederholungen**: Die Laufzeit vergleicht jede erzeugte Aufgabe über einen Fingerabdruck. Innerhalb einer Runde kommt keine Aufgabe zweimal, solange der Generator andere hat; über Runden hinweg merkt sie sich je Generator und Stufe die letzten 48 und weicht ihnen aus. Im Training wechselt sie notfalls zu einem anderen Generator des Themas. Damit das greift, braucht jede Stufe genug verschiedene Aufgaben: Ziel sind mindestens 12 aus 40 Versuchen.

### Mehr Aufgaben für einen Generator

`LW.extend(name, { 1: [...], 2: [...], 3: [...], 4: [...], any: [...] })` hängt an einen bestehenden Generator weitere Aufgaben je Stufe. Ein Objekt ist eine feste Aufgabe, eine Funktion `(level, G, params) => schritt` eine Vorlage mit eigenen Zufallswerten. Die Laufzeit mischt die eigene `make`-Funktion und die Zusätze (Gewicht 3 für `make` und jede Vorlage, 1 für jede feste Aufgabe). `any` erreicht die Stufen 1 bis 4, nicht Meister.

- `LW.extend(name, …, { own: 8 })` sagt, aus wie vielen Aufgabenarten die eigene `make`-Funktion schöpft; sie wiegt dann entsprechend mehr.
- Eine Aufgabe kann mit `vorlage` ihre Bauart nennen. Innerhalb einer Runde und über Runden hinweg kommen Bauarten zuerst, die am längsten nicht dran waren; so wiederholt sich in einer Klausur nicht nur keine Aufgabe, sondern möglichst auch keine Art von Aufgabe.

Für Wissensfragen gibt es `LW.forms`, das aus einem Pool viele verschiedene Aufgabenformen baut:

```js
LW.extend("eth-ritual", LW.forms.statements([
  { lv: 1, ok: true,  md: "Übergangsriten haben drei Phasen …", why: "So beschreibt es van Gennep." },
  { lv: 2, ok: false, md: "In der Schwellenphase …", why: "Begründung, warum die Aussage falsch ist." },
], { 1: ["tf"], 2: ["tf", "sort"], 3: ["multi", "sort"], 4: ["spot", "multi"] }));
```

| Baustein | Pool | Formen |
|---|---|---|
| `LW.forms.statements` | `{ md, ok, why, lv }` | `tf` (Richtig/Falsch), `multi` (welche stimmen?), `spot` (die eine falsche finden), `sort` (stimmt / stimmt nicht) |
| `LW.forms.pairs` | `{ a, b, why, lv }` | `match` (vier Paare zuordnen), `choice` (was passt zu a?), `reverse` (wozu passt b?) |
| `LW.forms.groups` | `{ md, cat, why, lv }`, dazu `cats` | `sort` (einordnen), `choice` (in welche Kategorie?) |

`lv` ist die niedrigste Stufe, zu der ein Eintrag passt; jede Stufe nimmt vor allem Einträge ihrer eigenen und der Stufe darunter. Jede Aussage braucht ein `why`, es erscheint als Erklärung. Die Zusätze liegen in `generators/extra-*.js`, die Generatoren der neueren Lektionen in `generators/neue-themen.js`. **Generatoren prüfen** testet jede feste Zusatzaufgabe einmal und jede Vorlage mit zwölf Startwerten.
- **Generatoren prüfen** in der Testumgebung erzeugt je Generator und Stufe 40 Aufgaben und meldet Formelfehler, `NaN`, fehlende Erklärungen und doppelte Antwortoptionen.

### Rechenaufgaben in vier Stufen

`generators/physik-rechnen.js` baut aus Aufgabenbeschreibungen den Generator `phy-rechnen`; `params.typ` nennt den Aufgabentyp (eine Liste wählt zufällig). Dieselbe Maschine nutzen `chemie-rechnen.js` (`che-rechnen` und je Kapitel `che-r-*`) und `mathe-rechnen.js` (`ma-rechnen` und `ma-r-*`) über `LW.rechenEngine(specs)`.

- **Stufe 1**: Ergebnis aus gegebenen Werten. **Stufe 2**: Werte in Alltagseinheiten (cm, g, km/h, mT, nm …), erst umrechnen. **Stufe 3**: Formel rückwärts, gesucht ist eine Eingangsgröße. **Stufe 4**: Proportionalität (eine Größe verdoppelt, halbiert …: um welchen Faktor ändert sich das Ergebnis?); folgt das Ergebnis keinem Potenzgesetz, eine Rückwärtsaufgabe in Alltagseinheiten.
- Eine Beschreibung: `v` (Eingaben `[Symbol, Name, Einheit, min, max, Stellen, Faktor zu SI, Alternativeinheit, ihr Faktor]`), `o` (Ergebnisse `[Symbol, Name, Einheit, gültige Ziffern, Faktor, f(SI-Werte)]`), `tex` und `inv` (Formel und Umstellungen für die Erklärung), `ctx` (Situation), `cst` (Konstanten), `ok(x)` (Plausibilität), `invKeys` (erlaubte gesuchte Eingaben), `noPow` (`true` oder Liste der Eingaben, die Stufe 4 nicht verändert). Was nicht ins Schema passt, liefert `custom(level, G)` mit einem fertigen Schritt.

### Aussagenpools je Fach

`philosophie2.js`, `oekonomik2.js` und `ethnologie2.js` legen ganze Generatoren aus Aussagenpools an (`LW.forms.statements` mit dem Plan `{ 1: ["tf"], 2: ["tf", "sort"], 3: ["multi", "sort"], 4: ["spot", "multi"] }`). Die Hilfsfunktion dort muss `gen` heißen: `scripts/check_content.py` erkennt Generatornamen nur in `gen("…"`, `proofGen("…"` und `LW.generator("…"`.

### Uni-Niveau: Verständnis, Klausur, Extrem

Lineare Algebra I (`generators/uni-la1.js` bis `uni-la3.js`) und Analysis I (`generators/uni-ana.js`) verlangen Verständnis statt Rezept. Stufe 3 fragt nach Gegenbeispielen, Fehlern in Beweisen und Aussagen, die man begründen muss. Stufe 4 (Experte) mischt zu etwa gleichen Teilen die schwersten Klausuraufgaben (Label **Klausur**) mit Aufgaben, die über eine Klausur hinausgehen (Label **Extrem**). In den Lektionen tragen `gen`-Schritte der Stufe 4 deshalb kein eigenes Label: Die Aufgabe nennt ihre Art selbst.

- `LW.extend(name, { 4: [...] }, { replace: [4] })` ersetzt auf den genannten Stufen die eigene `make`-Funktion des Generators: Dort kommen nur noch die Zusätze.
- `uni-la1.js` legt den Baukasten `LW.uni` an, den alle `uni-*.js` nutzen: Zahlentheorie (`gcd`, `phi`, `powmod` …), Matrizen (`mat`, `vec`, `detN`, `rankOf`, `mulMM` …), Schrittbausteine (`tf`, `ch`, `mu`, `nu`, `sp`, `pr`) und die Labels `VS` (Verständnis), `KL` (Klausur) und `EX` (Extrem) für feste Aufgaben wie für Vorlagen.
- `byLevels(title, { 1: [...], 2: [...], 3: [...], 4: [...] })` baut einen Generator aus Listen je Stufe; aufgerufen als `gen("name", byLevels(...))`, damit `check_content.py` den Namen findet.
- `expert(name, [...])` macht die Liste zur einzigen Quelle der Stufe 4 eines bestehenden Generators und verschiebt frühere Zusätze der Stufe 4 nach Stufe 3; `demote(name)` gibt die alten Stufe-4-Aufgaben der eigenen `make`-Funktion an Stufe 3 weiter. Feste Aufgaben zählen bei `expert` so viel wie Vorlagen, damit Klausur und Extrem gleich oft kommen.
- `uni-mehr.js` (nach `uni-ana.js` geladen) füllt jede Stufe aller Uni-Generatoren auf, bis mindestens 12 verschiedene Aufgaben aus 40 Versuchen kommen: `more(name, [...])` hängt weitere Klausur- und Extrem-Aufgaben an Stufe 4 (feste Aufgaben zählen dort so viel wie Vorlagen), `add(name, stufe, [...])` weitere Vorlagen an die unteren Stufen.
- Vertiefte Lektionen bekommen vor den abschließenden `gen`-Schritten einen Verständnisblock (Schritt-IDs `v1`, `v2` …): eine Herleitung als Animation (`derivation`), Aussagen mit Gegenbeispiel, Beweise zum Zusammensetzen oder mit Fehler, danach Aufgaben mit den Labels Verständnis, Klausur und Extrem. Zusätzliche Experte-Schritte am Ende heißen `x41`, `x42` ….

## Beweisaufgaben

Ein Beweis aus einem Pool wird zu sechs Aufgabenformen: `order` (aus Bausteinen bauen, mit falschen dazwischen), `gaps` (Lücken füllen), `justify` (zu jeder Zeile die Begründung wählen), `flaw` (die falsche Zeile finden, als `spot`), `strategy` (welcher Aufbau passt?) und `next` (wie geht es weiter?).

```js
LW.proofGen("beweis-zahlen", "Beweise mit ganzen Zahlen", [
  { lv: 2, kind: "kontraposition", given: "…", claim: "…", idea: "Ein Satz zur Beweisidee.",
    steps: [{ md: "…", by: "Kontraposition", why: "…" }, …],
    distractors: [{ md: "…", why: "warum dieser Baustein falsch ist" }],
    flaw: { line: 0, md: "die falsche Fassung von Zeile 0", why: "…" } },
], { reasons: ["Definition von gerade", …] }, { 1: ["strategy", "next", "order"], 2: [...], 3: [...], 4: [...] });
```

- `kind` ist einer der Aufbauten aus `LW.forms.proofKinds` (`direkt`, `kontraposition`, `widerspruch`, `induktion`, `faelle`, `zwei`, `gegenbeispiel`, `konstruktion`, `abschaetzung`). Für andere Pools gibt `o.kinds` eigene Namen vor, etwa Schlussformen bei Argumenten.
- `by` ist ein kurzer Klartext ohne Formeln (er steht in einem Menü). `reasons` sind zusätzliche, plausible falsche Begründungen.
- Jeder Beweis braucht mindestens zwei `distractors` (für `next`) und sollte ein `flaw` haben. Die Zeilen sollten aufeinander aufbauen, damit »wie geht es weiter« eindeutig ist.
- `LW.forms.proofs(pool, plan, o)` liefert dieselben Formen zum Anhängen an einen bestehenden Generator mit `LW.extend`; so bekommen Physik und Chemie Herleitungen, Python Programme zum Zusammensetzen (Einrückung mit geschützten Leerzeichen ` `).
- Die Pools liegen in `generators/beweise.js`; `scripts/check_content.py` erkennt Generatoren, die mit `LW.proofGen` angelegt sind.

**Selbst herleiten** (Analysis I, Lineare Algebra I, Stochastik I, sonst mit `"selbst": true`): Ein `proof`-Schritt wird als eigener Beweis geschrieben, mit Ansatz in Worten und Zeilen samt Begründung. Rechnungen in den Zeilen prüft die App an Zufallswerten. Was sie so nicht prüfen kann (Quantoren, Mengen, Grenzwerte), prüft sie über den Aufbau: Zum Schluss ordnet man die `steps` der Musterlösung, die `distractors` bleiben draußen, und die App wertet die Reihenfolge aus. Erst danach erscheint die Musterlösung zum Nachlesen. Wer vorher die Bausteine als Hilfe geordnet hat, ist fertig, aber die Aufgabe zählt als mit Hilfe gelöst. Jeder `proof`-Schritt braucht deshalb mindestens zwei `steps`.

**TARA Writing Task** (`essay`, aus `generators/tara.js`): Den Text schreibt man hier oder auf Papier. Danach fragt die App den Kern der Aufgabe ab: Welche der vier Aussagen ist ein begründetes Argument gegen die gewählte These? Zur Wahl stehen der Einwand aus der Mustergliederung, ihre Paraphrase, die eigene Position und ein Einwand gegen eine andere These. Die Frage steht pro These unter `prompts[i].check` oder für alle unter `check`. Erst danach erscheint die Mustergliederung. In einer TARA-Probeklausur zählt die Writing Task nicht zu den Fragen.

**TARA-Fragen auf Testniveau** (`generators/tara-texte.js`, `generators/tara-test.js`): Auf Stufe 1 und 2 stehen die kurzen Aufgaben aus `tara.js`, auf Stufe 2 dazu einzelne lange. Stufe 3 ist Testniveau, Stufe 4 liegt darüber, Stufe 5 (Meister) deutlich darüber; diese Stufen bestehen nur aus den neuen Aufgaben. Weitere Texte, Argumentformen und Vorlagen stehen in `generators/tara-mehr.js`.

- **Critical Thinking:** `LW.taraTexte` ist eine Liste von Texten `{ p, c | a | w | s | d | f | r: { o, e, l } }`. `p` ist der Text (100 bis 150 Wörter, wie im Test), die Buchstaben stehen für Main Conclusion, Assumption, weakens, strengthens, Drawing a Conclusion, Flaw, Principle. `o` sind fünf Optionen, die **erste** ist richtig, gemischt wird beim Ziehen; `e` ist die deutsche Erklärung; `l` ist die Stufe: 3 Testniveau (ohne Angabe), 4 darüber, 5 Meister. Die richtige Option soll nicht regelmäßig die längste sein. Ein Text mit mehreren Fragen kommt erst nach etwa 36 anderen wieder.
- **Matching Arguments:** `LW.taraFormen` ordnet Argumente von etwa 35 Wörtern nach ihrer logischen Form; `t` sind sprachlich verkleidete Fassungen für die Stufen 4 und 5.
- **Problem Solving:** Jede Vorlage rechnet ihre Lösung selbst aus oder findet sie durch Probieren aller Fälle und gibt `null` zurück, wenn die gewürfelten Zahlen nichts taugen. Zahlen stehen aufsteigend (`num`), Bilder als `option.svg` mit `option.md` als Beschreibung, eine Zeichnung zur Aufgabe als `step.svg`. `params.von` schränkt auf Vorlagen ein. `LW.taraMeister` nennt je Fragetyp die Vorlagen, die auf Stufe 5 wirklich schwerer werden; drei von vier Meisteraufgaben kommen aus ihnen.
- **Bereiche** (`generators/tara-bereiche.js`): Neben den drei Fragetypen gibt es vier Trainingsbereiche nach Anhang 1 der Spezifikation: `tara-ps-raum` (Raum und Form), `tara-ps-daten` (Tabellen und Diagramme), `tara-ps-groessen` (Zeit, Geld, Maße) und `tara-ps-zahlen`. Ihre Vorlagen stehen in `tara-raum.js`, `tara-daten.js` und `tara-groessen.js`, arbeiten mit Zeichnung, Diagramm oder Tabelle und haben alle fünf Stufen. Jede gehört zugleich zu einem Fragetyp und kommt auch dort dran. `params.typ` schränkt einen Bereich auf einen Fragetyp ein; so mischen die Probetests beides.
- **Neue Vorlage:** `K.eintragen(bereich, typ, { name: (level, G) => schritt })` mit `K = LW.taraKit`; `null` heißt neu würfeln. Der Zeichenkasten liefert Achsen, Säulen, Linien, Kreise, Würfelbauten, Netze (`falte`, `blick`) und Uhren. `K.mitProbe(schritt, nach)` hängt für Tests eine zweite, unabhängige Rechnung an.
- **Ergänzungen** (`tara-texte2.js`, `tara-denken.js`): weitere Übungstexte mit Argumentformen und 24 weitere Vorlagen für Problem Solving, alle mit Gegenrechnung über `K.mitProbe`. `tara-alltag.js` bringt 20 weitere, überwiegend als Text oder Tabelle, denn im offiziellen Musterpapier hat weniger als die Hälfte der Problem-Solving-Fragen Bild, Diagramm oder Tabelle. Critical Thinking besteht im Test **nur aus Texten** („reasoning using everyday written language“), dort also keine Diagramme einbauen.
- **Papers** (`exams/tara-paper1-ct.json` bis `tara-meister2-ps.json`): Critical Thinking besteht aus 22 festen Fragen, die nicht in `LW.taraTexte` stehen dürfen, damit sie beim ersten Versuch neu sind. Problem Solving zieht je Platz eine bestimmte Vorlage (`params.von`) mit neuen Zahlen. Paper 1 und 2 mischen die Stufen 2, 3 und 4, weil der Test laut Technical Report selbst leichte und schwere Fragen mischt. Teile über Testniveau heißen »Critical Thinking (Experte)« und so weiter: Nur Teile mit dem genauen Namen des Moduls zählen in der App als Rohwert.
- Alle Texte sind eigene Texte. Aus veröffentlichten Papers wird nur das Denkschema übernommen. Fragen aus veröffentlichten Tests dürfen nicht übernommen werden, auch nicht umformuliert.

**TMUA-Vorlagen** (`generators/tmua-meister.js`, `tmua-mehr.js` für Paper 1, `tmua-logik.js` für Paper 2): Jede Vorlage baut eine Frage mit acht Optionen und rechnet ihre Lösung selbst nach.

- `LW.tmuaKit` enthält das Werkzeug: Brüche, Terme als TeX, `zahlen` und `texte` für die Optionen, `mengen` für »I and II only«.
- Eine Vorlage wird mit Namen, Trainingsgeneratoren und Stufen angelegt: `def("inkreis", ["tmua-r-geometrie", "tmua-kreis"], [3, 4, 5], (G, p, level) => …)`. `K.eintragen(NEU, LW.tmuaVorlagen.P1, "tmua-test-p1")` hängt sie an diese Generatoren und an das Paper; auf den Stufen 4 und 5 steht sie auch für die Meisterpapers bereit (`params.von`).

**Tagesrunde und Meisterrunde** (`drill` in `course.json`): `title`, `count`, `minutes`, `level`, `format` (`tmua` oder `tara`) und `topics` beschreiben die Tagesrunde. Gefragt wird, was zu abgeschlossenen oder übersprungenen Lektionen gehört (der Tagesmix fragt nur Abgeschlossenes). Die Stufe lässt sich im Bereich Tests von Leicht bis Meister wählen; `level` ist das Testniveau. Ab der Stufe von `"meister": { "title": "Meisterrunde", "level": 5 }` läuft die Meisterrunde; was dort fehlt (`count`, `minutes`, `topics`), gilt wie in `drill`. Die Titel müssen verschieden sein.

## Geführte Beweise

Ein `gang` führt Zug für Zug durch einen Beweis. Oben steht, was man hat (`haben`), unten das Ziel (`wollen`); dazwischen wächst die Kette der Beweiszeilen. Bei jedem Zug wählt man den nächsten Schritt. Der gewählte Zug wird zur Zeile mit Begründung, und die Abbildung folgt.

```json
{
  "id": "ana1-b07-1", "type": "gang", "teil": "blatt", "knoten": "b7-1", "label": "Blatt 7 · Aufgabe 1",
  "titel": "Abstand gegen null",
  "md": "Die Aufgabe in eigenen Worten.",
  "haben": ["$d(x_n, y_n) \\to 0$", "$x_n \\to x$"],
  "wollen": { "md": "$y_n \\to x$", "entpackt": "$\\forall \\varepsilon > 0\\ \\exists N\\ \\forall n \\ge N:\\ d(y_n, x) < \\varepsilon$" },
  "szene": { "widget": "metrik-folgen", "params": { "spur": 7, "n": 3 }, "caption": "Untertitel der Abbildung" },
  "zuege": [
    { "frage": "Womit beginnt der Beweis?",
      "wahl": [{ "md": "Ein beliebiges $\\varepsilon > 0$ festhalten", "richtig": true },
               { "md": "Ein $N$ wählen", "warum": "$N$ darf von $\\varepsilon$ abhängen, also steht $\\varepsilon$ zuerst fest." }],
      "zeile": "Sei $\\varepsilon > 0$.", "grund": "Das Ziel beginnt mit »für alle $\\varepsilon$«.",
      "szene": { "to": { "eps": 1 }, "dur": 700, "caption": "Untertitel nach dem Zug" } },
    { "frage": "Welche Indizes liegen in beiden Reihen?", "tippen": { "ziel": [6, 12], "reihen": [0, 2] },
      "zeile": "…", "grund": "…" }
  ],
  "reinschrift": { "reihenfolge": [1, 2, 4, 5, 3, 6], "hinweis": "Warum die Reihenfolge auf Papier anders ist.", "kriterien": ["…", "…"] }
}
```

- **Drei Durchgänge mit abnehmender Hilfe.** *Wahl*: Vorschläge zu jedem Zug. *Frage*: erst selbst überlegen, dann »Vorschläge zeigen«. *Papier*: den ganzen Beweis ohne Vorlage schreiben und an den `kriterien` prüfen. Ein Durchgang ohne Fehler und ohne »Zug zeigen« hebt den nächsten an. Den Stand speichert die App je Schritt-ID; deshalb ist die `id` eines `gang` in der ganzen App eindeutig (`check_content.py` prüft das). `durchgang` am Schritt legt einen Durchgang fest.
- **Status:** offen (nie geführt), wackelt (geführt, aber ohne Papier oder nicht alle Kriterien), sicher (auf Papier mit allen Kriterien).
- `wahl`: mindestens zwei Optionen, genau eine mit `richtig`, jede falsche mit `warum`. Die richtige Option darf weder durch ihre Länge auffallen noch als einzige eine Begründung tragen.
- `zeile` ist die Beweiszeile, wie sie auf dem Papier stünde, `grund` die Begründung darunter.
- `tippen` statt `wahl`: Der Zug wird in der Abbildung beantwortet (`index-raster`). `ziel` sind die richtigen Indizes, `reihen` die hervorgehobenen Reihen; `falsch` ist der Hinweis, wenn das Widget keinen eigenen liefert.
- `szene` am Schritt startet die Abbildung; `szene` an einem Zug verändert sie wie eine Animationsszene (`set`, `to`, `dur`, `do`, `caption`).
- `reinschrift.reihenfolge` gibt die Reihenfolge der Zeilen auf dem Papier an, wenn sie von der Zugfolge abweicht; `hinweis` sagt warum.
- `knoten` verweist auf den Knoten im Satz-Netz. In Klausuren gehört kein `gang`, dort wird nichts geführt.
- `stuetzt` an jedem Zug: die Knoten des Satz-Netzes, die der Zug benutzt (leer, wenn keiner). Daraus entstehen die Kanten des Netzes: Ein Knoten mit geführten Beweisen stützt sich genau auf das, was ihre Züge benutzen.
- gang-IDs: `ana1-s-…` für einen Satz, `ana1-t-…` für einen Aufgabentyp, `ana1-bNN-…` für Blatt NN (zweistellig).
- Abbildungen dafür: `metrik-folgen` (zwei Folgen in der Ebene mit ε-Kugel, Modus `ausreisser`), `rekursion` (Treppe einer Rekursion mit Schranke und Fixpunkt), `index-raster` (Indexmengen in Reihen, antippbar). Werte und Befehle stehen im Kommentar der Dateien.

### Lektion in Teilen

`teil` am Schritt ordnet ihn einem der sechs Teile zu: `film`, `begriff`, `satz`, `beweis`, `typen`, `blatt`. Wo der Teil wechselt, setzt die Lektion eine Überschrift (»Teil 2 von 6« mit Titel). `teile` an der Lektion gibt den Teilen Untertitel, als Text oder mit eigenem Titel:

```json
"teile": { "satz": "Grenzwerte sind eindeutig", "blatt": { "titel": "Übungsblatt 7", "md": "Vier Aufgaben, Zug für Zug bewiesen." } }
```

Die Teile stehen in dieser Reihenfolge, jeder als ein Block; die `summary` steht am Ende und gehört zum letzten Teil.

### Satz-Netz

`netz` in `course.json` (`"netz": "netz.json"`) gibt dem Kurs eine Karte: Grundlagen, Begriffe, Sätze und Blattaufgaben als Graph, ein Kapitel auf einmal. `netz.json` im Kursordner hält je Knoten `id`, `art` (`grundlage`, `begriff`, `satz`, `blatt`), `titel` (Klartext, ℝ und ε als Zeichen), `skript` (Nummer im Skript, etwa »Satz 9.21«), `lektion`, `auf` (worauf der Knoten aufbaut) und `md` (die Aussage in eigenen Worten). Das Kapitel eines Knotens ist das Kapitel seiner Lektion; ein Knoten stützt sich nur auf Knoten desselben oder früherer Kapitel, ohne Kreis.

- `py -X utf8 tools/netz.py analysis-1` füllt die geführten Beweise ein (`gaenge`) und setzt `auf` jedes Knotens mit Beweisen aus deren `stuetzt`. `check_content.py` meldet ein veraltetes `netz.json`.
- Die Seite zeigt das gewählte Kapitel, oben die Knoten früherer Kapitel, auf die es baut, und darunter die Aufgabentypen des Kapitels. Die Wahl des Kapitels merkt sie sich.

### Aufgabentypen und verschobene Fragen

- `aufgabentypen` am Kapitel in `course.json`: was man in Übung und Klausur zu diesem Stoff können muss, je Typ `{ "id", "titel", "quelle": ["Skript 9.21", "Blatt 8.3"], "lektion", "gang", "gens" }`. `gang` ist der geführte Beweis des Typs in seiner Lektion (oder `null`, wenn der Typ nur rechnet), `gens` die Generatoren zum Üben. Das Satz-Netz listet sie mit ihrem Stand.
- Zieht eine Frage beim Teilen einer Lektion in eine andere, behält sie ihre `id`. Die alte Lektion nennt sie unter `"moved": { "schritt-id": "neue-lektion" }`, und `StepMoves.map` in `ContentModel.swift` trägt `"alte-lektion#schritt-id": "neue-lektion#schritt-id"`, damit die Wiederholungskarte mitzieht. `check_content.py` prüft beides.
## Klausur, Tagesmix, Vorlesen, Rechenzeichen

Diese Funktionen steuert der native Rahmen; Lektionen brauchen dafür nichts Besonderes.

- `LW.start({ mode: "exam", exam: { title, kicker, courseId, chapterId, minutes, count, gens: [{ gen, level, topicId, topicTitle, courseId }] } })`: gemischte Aufgaben ohne Rückmeldung, Uhr oben, am Ende Auswertung pro Thema. Der Knopf »Lösung« heißt dort »Überspringen« (`giveUpLabel`). Bis zur Abgabe bleibt jede Antwort änderbar: Die Übersicht oben und die Karte vor dem Abgeben zeigen offene und vorgemerkte Aufgaben, ein Tipp auf die Nummer führt hin. Bei Klausuren mit mehreren Teilen gilt das bis zum Ende des laufenden Teils. `level` legt alle Aufgaben auf eine Stufe und steht im Ergebnis (`exam.level`); `profile: "test"` lässt die Stufen wie im Test von Mittel bis Experte steigen.
- `LW.start({ mode: "mix", mix: { title, items: [{ lessonUrl, stepId }], gens: [...] } })`: abwechselnd Wiederholungen und neue Aufgaben.
- `LW.speech()` liefert den aktuellen Schritt als Text zum Vorlesen; Formeln werden in Worte übersetzt (`\frac` wird »durch«, `^` wird »hoch«). Deshalb trägt jede gerenderte Formel ihren TeX-Quelltext in `data-tex`.
- Zahlenfelder bekommen eine Reihe mit Rechenzeichen. Setzt die App die Tastaturleiste (`theme.nativeKeys`), bleibt die Reihe verborgen; die App schreibt über `LW.insertText` ins Feld. Fehlt die Leiste einmal (etwa bei der schwebenden iPad-Tastatur), schaltet die App `nativeKeys` aus und die Reihe erscheint.
- `theme.reduceMotion` lässt Animationen sofort ans Ende springen (wie die Systemeinstellung »Bewegung reduzieren«).
- **Taschenrechner** (App, `CalculatorPanel.swift`, Rechenkern `CalcEngine` in LernwerkCore mit Tests): wissenschaftlich, Grad oder Bogenmaß, Zweitbelegung, Konstanten aus Physik und Chemie, Verlauf. »Einsetzen« ruft `LW.fillAnswer(text)`: Der Wert landet im zuletzt benutzten, sonst im ersten leeren Antwortfeld des Schritts, ohne dass die Tastatur aufgeht. Große und kleine Zahlen kommen als `m*10^k`, das lesen die Antwortfelder. In TMUA-Papers (`format: "tmua"`) gibt es keinen Rechner.
- **Notiz neben der Frage**: Auf dem iPhone liegt die Vault-Notiz als Fenster über den Knöpfen, auf dem iPad als Spalte; die Lektion bleibt sichtbar und scrollbar, die App setzt den unteren Rand (`LW.setInsets`) und holt die Frage nach oben (`LW.revealCurrent`). »Frage übernehmen« holt `LW.questionMarkdown()`: den Schritt als Markdown mit Formeln, Vault-Grafik als Einbettung und Antwortoptionen als Liste.
- Hilfeleiter: `hints` (oder `hint`) kommen zuerst, dann `way` (Lösungsweg Zeile für Zeile) oder die Sätze von `explain`. Wer den Lösungsweg aufdeckt, löst die Aufgabe nicht mehr »beim ersten Versuch«.

## Visualisierungen mit Ziel

Ein `goal` macht aus einer Visualisierung eine Aufgabe. Die Bedingung ist ein Ausdruck über Werte, die das Widget bereitstellt:

```json
"goal": {
  "when": "post >= 0.5",
  "hints": [{ "when": "post < 0.5", "text": "Erst {post*100|1} %." }],
  "message": "Text, wenn kein Hinweis passt",
  "solve": { "prev": 0.091 }
}
```

- Ausdrücke: Zahlen mit Punkt, `+ - * / ^`, `abs sqrt exp ln sin cos fact min max …`, Vergleiche, `&&`, `||`, `? :`.
- `{ausdruck|stellen}` in Texten setzt den aktuellen Wert ein, mit Dezimalkomma. In Formeln in Readouts keine TeX-Klammern mit Variablen verwenden (`\tfrac{1}{n}` würde ausgewertet); stattdessen `\tfrac1n` oder `{{N|0}}` für tiefgestellte Zahlen wie `s_{{N|0}}`.
- `solve` stellt bei »Lösung zeigen« den gelösten Zustand ein. **Jede Aufgabe braucht ein funktionierendes `solve`.** Der Gesamttest der Testumgebung prüft, dass die Musterlösung die Bedingung erfüllt und die Ausgangslage sie noch nicht erfüllt.
- `"allowUntouched": true` erlaubt Prüfen ohne vorherige Bewegung.

## Widgets

Die Parameter stehen jeweils als Kommentar über dem Widget in `content/runtime/widgets/*.js`, und jede Visualisierung wird in mindestens einer Lektion benutzt, die als Vorlage dienen kann.

| Datei | Widgets |
|---|---|
| `graph.js` | `plot` (Funktionen mit Reglern, ziehbare Punkte, Tangenten, Sekanten, Flächen, Riemann-Summen, ε-Bänder), `curves` (verschiebbare Geraden mit Schnittpunkten, Flächen, Punkt setzen, für Ökonomik) |
| `analysis.js` | `numberline`, `epsilon-band`, `nested-intervals`, `truth-table`, `induction` |
| `analysis2.js` | `sequence` (Folgen und Reihen), `venn`, `mapping`, `cantor` (Zickzack und Diagonale), `complex` (Summe, Produkt, Einheitswurzeln), `unitball` (Normen), `derivation` (Herleitung Zeile für Zeile) |
| `ana-fein.js`, `ana-fein2.js` | Feiner Zeichenstil für `plot`, `sequence`, `epsilon-band`, `numberline`, `nested-intervals`, `venn`, `mapping`, `cantor`, `complex`, `unitball`, `induction` und die Abbildungen der geführten Beweise. Siehe »Feiner Zeichenstil« |
| `metrik-folgen.js`, `rekursion.js`, `index-raster.js` | Abbildungen der geführten Beweise: `metrik-folgen`, `rekursion`, `index-raster` |
| `linalg.js` | `vector-span`, `matrix-transform` (mit Kern und Eigenvektoren), `modtable`, `gauss` |
| `cs50ai.js` | `maze-search` (DFS, BFS, Greedy, A*), `minimax` (mit Alpha-Beta) |
| `cs50ai2.js` | `model-check`, `bayesnet`, `markov` (Kette und HMM), `landscape` (Hill Climbing, Annealing), `csp`, `classifier` (k-NN, Perzeptron), `gridworld` (Q-Learning), `neuron`, `embedding`, `attention`, `ngram` |
| `econ.js` | `market`, `pin-factory`, `circular-flow`, `workday` |
| `ethno.js` | `reciprocity`, `kula`, `kinship`, `spectrum`, `timeline`, `rite`, `alliance`, `segmentary`, `boundary` |
| `stochastik.js` | `lln`, `bayes`, `expectation`, `galton`, `normal`, `hypothesis`, `boxplot`, `regression`, `tree`, `mosaic`, `intervals` |
| `geo.js` | `worldmap` (Weltkarte in Equal-Earth-Projektion: Orte, Ströme zwischen ihnen, Aufgaben auf der Karte) |
| `chemie.js` | `atom` (Schalenmodell der Elemente 1 bis 20 mit Ionenladung; Werte `Z`, `q`, `e`, `valence`, `period`, `group`, `full`) |
| `philo.js` | `balance` (Waage für Abwägungen: Gewichte links und rechts, verstellbar oder zuzuordnen; Werte `L`, `R`, `diff`, `right`, `w_<id>`) |
| `python.js` | `codetrace` (Programm Zeile für Zeile mit Variablentabelle und Ausgabe; `trace: [{ line, vars, out, note }]`, Wert `k`) |
| `schaubild.js`, `schaubild-formen.js` | `schaubild` (gezeichnete Bühne in Szenen für Buchlektionen: Himmel, Figuren in Posen, rund 80 Symbole, Sprechblasen, Pfeile, Licht; als `anim` mit `timeline` oder als Frage mit `goal.tippen`). Eine Aussage je Szene, Text ab 13 px, `alt` nennt alle Szenen |
| `buch-hegel.js`, `buch-spengler.js` | `gestaltenweg` (Weg durch die Phänomenologie), `kulturuhr` (Spenglers Tafeln über den Jahreszeiten, `tafel`: `geist`, `kunst`, `politik`), `ursymbol` (Raumgefühl der Kulturen zum Hineinsehen) |

Für Abläufe Zeile für Zeile, etwa einen Beweis als Film, eignet sich `derivation` aus `analysis2.js` (`lines: [{ tex, why }]`, `start: 0`, Szenen setzen `k`).

### Weltkarte

```json
{ "type": "widget", "widget": "worldmap",
  "params": { "mode": "locate", "view": "ozeanien", "tolerance": 500,
              "target": { "name": "Trobriand-Inseln", "lon": 151.05, "lat": -8.6 } },
  "goal": { "hints": [{ "when": "d > 2500", "text": "Suche zuerst Neuguinea." }] } }
```

- `mode`: `explore` (Orte zeigen, für Animationen), `locate` (Markierung setzen, richtig innerhalb von `tolerance` km), `pick` (nummerierten Ort antippen, `answer` ist die Orts-`id`), `assign` (Namen aus `assign: [{ name, place }]` auf Orte legen).
- `view`: `world`, `afrika`, `ozeanien`, `melanesien`, `suedostasien`, `amerika`, `europa`, `asien` oder `[lonMin, latMin, lonMax, latMax]`. Kleine Gebiete lieber im Ausschnitt fragen.
- `places: [{ id, name, lon, lat, note, color, label, pos }]`, `flows: [{ from, to, label, color }]` (Pfeile zwischen Orts-`id`s).
- Ein leeres `goal: {}` genügt: `locate` prüft `d <= tolerance`, `pick` den richtigen Ort, `assign` alle Namen. Werte für eigene Bedingungen: `d` (km), `placed`, `sel`, `right`, `total`. Falsche Markierungen bekommen Entfernung und Himmelsrichtung als Hinweis.
- Animationen: `k` und `f` (Zahl der sichtbaren Orte und Ströme) gleiten lassen; `do` kennt `focus` (Ort hervorheben und seine `note` zeigen), `show` (Liste von `id`s), `flows`, `reset`.
- Die Küstenlinien sind von Hand vereinfacht (etwa 1 bis 2 Grad genau). Sie stehen in `tools/worldmap.py`, das auch prüft, ob die Forschungsorte auf dem richtigen Land liegen, und `widgets/geo-data.js` erzeugt: `python tools/worldmap.py --write content/runtime/widgets/geo-data.js`.

Werte für Ziele der Stochastik-Widgets:

| Widget | Werte |
|---|---|
| `lln` | `n`, `k`, `h`, `p`, `abw` |
| `bayes` | `prev`, `sens`, `spec`, `post`, `tp`, `fp`, `fn`, `tn`, `pos`, `A` |
| `expectation` | `f`, `E`, `T`, `V`, `sigma`, `x`, `target`, `tol` |
| `galton` | `n`, `p`, `k`, `rel` (0 =, 1 ≤, 2 ≥), `mu`, `sigma`, `P`, `balls`, `mean` |
| `normal` | `mu`, `sigma`, `a`, `b`, `P`, `za`, `zb`, `n`, `p`, `exact` |
| `hypothesis` | `k`, `alpha`, `beta`, `kopt`, `n`, `p0`, `p1`, `level` |
| `boxplot` | `n`, `mean`, `median`, `q1`, `q3`, `iqr`, `sd`, `min`, `max`, `range` |
| `regression` | `sse`, `sseMin`, `ratio`, `a`, `b`, `ra`, `rb`, `r`, `n` |
| `mosaic` | `pa`, `pba`, `pbna`, `pb`, `pab`, `prod`, `indep` |
| `intervals` | `total`, `inside`, `rate`, `n`, `p` |

### Feiner Zeichenstil

Mit `"stil": "fein"` in den `params` zeichnet ein Widget aus der Zeile `ana-fein.js` dieselbe Abbildung hochwertiger: getöntes Blatt, weiche Kurven, gesetzte Beschriftungen, die Kurven ausweichen, ein Auftritt beim ersten Sehen. Ohne den Schlüssel bleibt alles, wie es war. Alle Abbildungen in Analysis I nutzen ihn. Bei reduzierter Bewegung stehen sofort die Endzustände da.

Zusätzliche Parameter von `plot` (Werte dürfen Ausdrücke in den Variablen sein, die vollständige Liste steht im Kopf von `ana-fein.js`):

- `lupe: { x, y, zoom, r, bei }` vergrößert die Umgebung eines Punktes, bei `zoom` 1 ist sie unsichtbar.
- `streifen: { f, x, d, eps }` zeigt zu einem δ, welche Werte im ε-Streifen liegen (grün) und welche nicht (rot).
- `dreiecke`, `stapel` (Lücken zwischen Ober- und Untersumme zu einem Turm), `functions[].ahnen` (frühere Kurven der Schar), `points[].spur`, `lines[].pfeil`, `enden` an Funktionen und Strecken, `op` als Deckkraft an fast jedem Element.
- `achsen: false` für reine Lagebilder (Mengen, Abstände, Vektoren), `skala: false` für Achsen ohne Zahlen. Mit `grid: false` und symmetrischem `y` bis höchstens 0.6 entsteht eine Zahlengerade.
- `seite` legt bei Punkten und Funktionen fest, wo die Beschriftung zuerst gesucht wird; `readoutOp` hält die Ablesezeile leer, solange der Wert 0 ist.

`venn` kennt zusätzlich die Variable `feld` (Liste der schraffierten Felder wie `"110"`), `mapping` die Variablen `r` (Pfeile rückwärts) und `map`, dazu `marken: false` ohne die Urteile »injektiv« und »surjektiv«.

In geführten Beweisen Zustände über `set` und `to` steuern, nicht über `do`: Nur Variablen stellt die App beim Zurückgehen wieder her. Eine Szene erscheint nach dem gelösten Zug und darf den nächsten nicht verraten; das gilt auch für den Untertitel und die Ablesezeile.

## Neues Widget

1. In einer Datei unter `content/runtime/widgets/` mit `LW.widget("name", { mount(host, params, ctx) { … return { check, solve, getVar, setVar, act, lock, leave }; } })` registrieren. `LW.kit` liefert SVG, Skalen, Ziehen, Regler, Segmente und Zahlenformat; Breite 360, Farben über CSS-Variablen (`var(--accent)` usw.), damit hell und dunkel passen.
2. Für Aufgaben `check(goal)` und `solve(goal)`, für Animationen `getVar`/`setVar` (gleitende Werte) und `act(name, arg)` (Befehle). `leave()` hält laufende Bewegungen an, wenn der Schritt verlassen wird. `ctx.changed()` nur bei Bedienung durch die Lernenden aufrufen.
3. Neue Datei in `runtime/index.html`, `runtime/dev-frame.html` und `runtime/runtime.json` (`scripts`) eintragen, `version` erhöhen. Dasselbe gilt für neue Generator-Dateien unter `runtime/generators/`.
4. Braucht das Widget etwas Neues vom nativen Rahmen, `minShell` erhöhen und `AppModel.shellVersion` im Rahmen mitziehen. Sonst bleibt `minShell` gleich, und die Visualisierung kommt ohne neue IPA.

## Neuer Aufgabentyp

Aufgabentypen sind Funktionen `R.<typ>(step, ctx)` in `runtime/lw.js`, die `{ el, question, canCheck, check, reveal, lock }` liefern. Ein neuer Typ muss außerdem in `QUESTION_TYPES` (`lw.js`), in `LessonMeta.questionTypes` (`Packages/LernwerkCore`), in `TYPES` von `scripts/check_content.py` und in der Prüfung von `runtime/dev.html` stehen, sonst kommt er nicht in die Wiederholung oder fällt bei der Prüfung durch. Ältere App-Versionen zeigen unbekannte Typen als überspringbaren Hinweis; nur die Wiederholung lässt sie dort aus.

## Lernpfad

`runtime/overview.js` zeichnet die Seite »Lernpfad«: oben die Fächer mit Fortschrittsring, Trainingsstufen und der nächsten Lektion, darunter je Kurs einen Baum aus `requires`. Der Baum folgt der Reihenfolge des Kurses: ein Band je Kapitel, darin eine Zeile je Lektion mit vollem Titel, eingerückt unter der Lektion desselben Kapitels, auf der sie zuerst aufbaut. Ein Kapitel mit nur einer Lektion (etwa eine Woche eines Plans mit Datum) wird eine einzelne Zeile. Voraussetzungen aus früheren Kapiteln erscheinen als kurzer Strich von oben, das Blatt zur Lektion nennt alle. Die App startet sie mit `LW.start({ mode: "overview", subject, progress: { done, skipped, started, practice, streak } })` und bekommt `{ type: "open", courseId, lessonId }` oder `{ type: "practice", courseId, topicId, level }` zurück. In der Testumgebung zeigt der Knopf **Lernpfad** die Seite mit ausgedachtem Fortschritt.

**Überspringen**: In der App lässt sich eine Lektion über ihr Kontextmenü, die Karte »Als Nächstes« oder das Kapitelmenü (»Alle offenen Lektionen überspringen«) überspringen. Übersprungene Lektionen gelten als erledigt für den Pfad: Sie schalten die Lektionen frei, die auf ihnen aufbauen, öffnen ihr Trainingsthema und zählen im Fortschritt; sie bringen aber keine XP und keine Wiederholungskarten, und die Ampel eines Kapitels springt erst an, wenn dort wirklich gelernt wurde. »Nicht mehr überspringen« nimmt das zurück; wer die Lektion später durcharbeitet, hat sie normal geschafft.

## Puzzle

Rätsel liegen außerhalb der Kurse unter `content/puzzles/`. `index.json` nennt die Kategorien und die Dateien: `{ "schema": 1, "categories": [{ "id", "title", "symbol", "blurb" }], "files": ["puzzles/leicht.json", ...] }`. Je Stufe eine Datei `{ "tier": 1, "puzzles": [...] }` (1 Leicht, 2 Mittel, 3 Schwer, 4 Experte). Ein Rätsel:

- `id` (nur `a-z`, `0-9`, `-`, über alle Dateien eindeutig; Präfix `l-`, `m-`, `s-`, `x-` nach Stufe), `title`, `tier` (wie die Datei), `category` (aus dem Index), `teaser` (eine Zeile für die Liste, verrät nichts)
- `md`: die Aufgabe, `answer`: ein Aufgabenschritt ohne `md` vom Typ `numeric` (mit `tolerance`, Brüche als `"2/11"`), `choice`, `multi` oder `truefalse`
- `hints`: mindestens ein Tipp, vom groben Anstoß zum fast fertigen Ansatz
- `solution`: der vollständige Lösungsweg, erscheint nach dem Lösen (»So geht es«) oder nach »Lösung zeigen«; `more` (optional): ein Gedanke zum Weiterdenken

Die Rätsel sind eigene Texte; Brainstellar dient nur als Vorbild für Typen und Schwierigkeit, nichts wird wörtlich übernommen. Die Runtime startet ein Rätsel mit `LW.start({ mode: "puzzle", puzzle: { url, id, kicker, points, hintsShown, revealedBefore, solvedBefore } })`: ein Schritt, keine Uhr, beliebig viele Versuche, »Lösung zeigen« erst nach einem Versuch oder Tipp. Sie meldet `{ type: "puzzle", id, solved, hints, revealed, attempts }` nach jedem Tipp, nach dem Lösen und nach »Lösung zeigen«, und `finished` trägt dasselbe unter `puzzle`. Die App rechnet daraus Punkte (`Puzzles.swift`: Stufe 10, 20, 40, 80, mit Tipp halb, nach der Lösung 0; nur das erste Lösen zählt), das Rätsel-Level (Schritt von Level L nach L+1 kostet 50 + 25·(L−1) Punkte) und die Serie (Tage mit einem selbst gelösten Rätsel). Rätsel bringen keine Lektions-XP und keine Wiederholungskarten. `check_content.py` prüft Ids, Stufen, Kategorien, Pflichtfelder und die Antwort; in der Testumgebung startet **Rätsel starten** jedes Rätsel.

## Fortschritt auf mehreren Geräten

Mit eingerichteter Vault-Verbindung schreibt jedes Gerät seinen Lernstand verschlüsselt (Passphrase der Tagwerk Bridge, Umschlagtyp `progress`, JSON mit zlib gepackt) nach `lernwerk/fortschritt/<Geräte-Id>.tw` im Daten-Repo und liest die Dateien der anderen (`ProgressSync.swift`). Das Zusammenführen ist reihenfolgefrei und lässt sich beliebig oft wiederholen: Lektionen und Karten nach der jüngeren Änderung, ein Abschluss geht nie verloren, Klausuren und Fehlerprotokoll werden vereinigt (gelöste Aufgaben merkt sich `resolvedMistakes`), bei Rätseln gilt das früheste Lösen mit seinen Punkten, davor zählen Tipps und gezeigte Lösungen beider Geräte, Punkte pro Tag und Training sind die Summe dessen, was jedes Gerät selbst gelernt hat (`ownDays`, `ownPractice`), damit nichts doppelt zählt. Ein Zurücksetzen gilt für alle Geräte: Dateien von vor dem jüngsten `resetAt` bringen nichts mehr ein. Abgeglichen wird beim Start, beim Zurückkehren in die App, beim Verlassen und beim Herunterziehen auf der Startseite; hochgeladen wird nur, wenn sich etwas geändert hat. Notizen laufen weiter über die Bridge in den Vault.

## Formelsammlung je Kurs

`courses/<kurs>/formeln.json` (liegt im Kursordner, nicht unter `lessons/`): `{ "id": "formeln", "course": "<kurs>", "title", "groups": [{ "title", "formulas": [...] }] }`. Eine Formel: `id`, `name`, `tex` (ohne `$`), `vars` (`[Symbol, Bedeutung, Einheit]`), `lessons` (Lektions-ids, die sie nutzen), `abi` (`"blatt"`: steht in der Formelsammlung, `"merken"`: Grundformel), `solve` (`{ Symbol: umgestellte Formel }`), `wrong` (plausible falsche Varianten), `note`.

Daraus entstehen ohne weitere Arbeit: die Formelspalte neben jeder Lektion (iPad) bzw. das Formelblatt (iPhone), die Formelsammlung auf Kurs- und Fachseite, Formelkarten in der Wiederholung (nach jeder Lektion die Formeln aus `lessons`) und das Trainingsthema `formeln` mit dem Generator `formeln-<kurs>` (erkennen, ergänzen, umstellen, falsche finden). Für einen neuen Kurs den Generator in `generators/formeln.js` mit `LW.generator("formeln-<kurs>", training("<kurs>"))` eintragen.

## Grafiken aus dem Vault

`"image": "vault:Dateiname.svg"` an einem Schritt zeigt eine Grafik aus dem Vault (aufgelöst wie `![[Dateiname.svg]]`). Die App liest sie aus ihrer verschlüsselten Wiki-Kopie, die Testumgebung (`tools/serve.ps1`) direkt aus dem Vault. Die Grafikdateien selbst kommen nicht ins Repo, nur ihr Name. `caption` setzt eine Bildunterschrift.

**Hell und dunkel:** `runtime/graphics.js` passt jede Grafik dem Erscheinungsbild an. Ein Diagramm für hellen Grund (dunkle Schrift, weißer oder durchsichtiger Hintergrund) bekommt für den dunklen Modus eine umgefärbte Fassung: dunkle Schrift wird hell, weiße Flächen und blasse Füllungen werden dunkel, farbige Linien behalten ihren Farbton. Ein Diagramm für dunklen Grund bekommt umgekehrt eine helle Fassung. SVGs werden im Quelltext umgefärbt und bleiben scharf, Rasterbilder pixelweise; Fotos bleiben, wie sie sind. Wechselt das Erscheinungsbild, wechselt die Grafik mit. `"imageFit": false` am Schritt lässt eine Grafik unverändert. Der Vault-Tab der App nutzt dieselbe Datei als Kopie (`App/Resources/Notes/graphics.js`, nach `notes.js` geladen); beide Dateien gleich halten.

## Abitur: Klausuraufgaben mit Erwartungshorizont

- `rubric`: `{ "type": "rubric", "part": "1.2", "operator": { "word", "means" }, "md", "solution", "criteria": [{ "md", "points" }], "check": { … } | [{ … }, …], "review": false }`. Man löst auf Papier oder im Notizblatt und beantwortet dann die Prüffrage oder -fragen unter `check` (geprüfte Typen wie bei `note`, etwa das Ergebnis als `numeric` oder der Kern der Begründung als `choice`). Die App wertet sie aus; danach öffnet sich der Erwartungshorizont mit den Kriterien zum Lesen. In Klausuren gibt es Teilpunkte nach dem Anteil richtiger Prüffragen: bei zwei Fragen und einer richtigen die Hälfte der BE. Ohne `check` lehnt `check_content.py` die Aufgabe ab.
- `grade`: am Ende einer Probeklausur; addiert die BE und rechnet nach dem Notenschlüssel der Oberstufe in Notenpunkte um.
- Die Ampel im Fortschritt bewertet jedes Kapitel (in der Oberstufe ein Themenfeld) aus geschafften Lektionen, Wiederholung und Training.

## Chemie- und Versuchsansichten

- `glucose` (Ringschluss Fischer bis Haworth, α/β), `molecule3d` (drehbare Moleküle, Sesselform, Spiegelbilder), `protein` (Primär- bis Quartärstruktur, Denaturierung), `mechanism` (`sn2`, `sn1`, `addition`, `halbacetal`, `veresterung`; Elektronenpfeile setzt die lernende Person selbst). Ziele über `goal.when`, etwa `"solved == 1"` oder `"stage == 3 && beta == 0"`.
- `versuch` mit `exp`: `fadenstrahlrohr`, `millikan`, `photoeffekt`, `franckhertz`, `elektronenbeugung`, `gitter`, `federpendel`, `entladung`, `titration` (`acid`: `salzsaeure` oder `essigsaeure`). Aufbau bewegt sich, Messwerte streuen realistisch, Tabelle, Diagramm mit Ausgleichsgerade, Ergebnis mit Abweichung. Ziel etwa `{ "when": "n >= 5 && err < 0.08" }`.

## TMUA: Etappen, Papers, Fehlerprotokoll

- Kapitel mit `from`/`to` (JJJJ-MM-TT) zeigen ihre Woche; die laufende ist markiert und steht oben auf der Kursseite.
- Trainingsthemen ohne `after` können mit `chapter` in ein Kapitel gesetzt werden; sie sind sofort offen.
- `papers`: `{ id, title, subtitle, minutes, count, level, profile, topics: [Trainingsthemen] }` laufen als Klausur im TMUA-Format (A bis H, kein Taschenrechner, geschätzter Wert 1 bis 9). Mit `"profile": "test"` steigen die Stufen zum Ende hin; vor dem Start lässt sich stattdessen eine Stufe wählen.
- Klausurdateien (`exams/*.json`): Ein `gen`-Schritt kann mit `"oder": [{ "gen", "params", "topicId", "topicTitle" }]` weitere Fragetypen für denselben Platz nennen; bei jedem Versuch wird einer gezogen, zuerst die in dieser Klausur seltensten. `"levels": true` am Eintrag in `course.json` erlaubt die Wahl einer Stufe für die ganze Klausur; dann müssen alle Fragen aus Generatoren kommen. Vorbild ist `tmua/exams/tmua-komplett.json`.
- `"mistakeLog": true` am Kurs: falsch gelöste generierte Aufgaben aus Training und Papers landen mit ihrem Wortlaut im Fehlerprotokoll und werden später genau so wieder gestellt.
- Aufgaben auf Englisch setzen `"lang": "en"`: Begriffe aus `LW.glossary` lassen sich antippen und zeigen das deutsche Wort.
