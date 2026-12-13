# Videobeweis: Vertrag zwischen Fehlerprotokoll und Laufzeit

Stand 13.12.2026, Laufzeit 1.9.5. Laufzeit-Teil fertig (`content/runtime/widgets/videobeweis.js`, kleine Ergänzungen in `content/runtime/lw.js`), Swift-Teil offen.

Der Videobeweis nimmt eine falsche Zahl aus einer Binomialaufgabe und zeigt, welche Nachbarfrage sie beantwortet: Grenze +1/−1, Gegenereignis, Einzelwert statt Summe, vergessener Abzug. Richtig ist durchgezogen, deine Antwort gestrichelt, der Unterschied schraffiert; dazu Graph, Tabelle und Simulation, ein Merksatz und "Gleiche Falle, neue Zahlen".

## 1. Was die Laufzeit erkennt und wo

Die Erkennung läuft in der Laufzeit, nicht in Swift. In `record()` (lw.js) wird jede falsch gelöste generierte Aufgabe, die ins Fehlerprotokoll geht (`logMistakes: true`, `step.gen` gesetzt), an `LW.videoProof.detect(task, entered)` gegeben. Passt sie **und** hat Jean mindestens eine Zahl eingegeben, steht das Ergebnis in der Aufgabe selbst. Swift muss nichts nachrechnen.

Erkannt werden numerische Aufgaben mit X ~ B(n; p) und einem Ereignis der Form P(X = k), P(X ≤ k), P(X < k), P(X ≥ k), P(X > k), P(a ≤ X ≤ b), auch in Worten ("höchstens", "mindestens", "mindestens einen", "genau", "mehr als", "weniger als", "zwischen … und …") und als Ablehnungsbereich {k, …, n}. Jede Lesart muss den gespeicherten richtigen Wert reproduzieren, sonst zählt sie nicht.

Getestet (Edge headless, je 60 Saaten): `stoch-binom` Stufe 1 bis 3 und `stoch-test` Stufe 2 und 4, alle Aufgaben erkannt, richtiger Wert jedes Mal getroffen, jede Nachbarfrage aus ihrem eigenen Wert wiedererkannt (1373 von 1373). "Mindestens einen Treffer" (`ma-r-stochastik`) an einer nachgebauten Aufgabe geprüft. Nicht erkannt: Auswahlaufgaben (`tmua-binom`), `stoch-binom` Stufe 4 (n gesucht), alles Nicht-Binomiale, Ereignisse mit gemischten Grenzen wie P(a < X ≤ b). Dann fehlt `videoProof`, und es gibt keinen Knopf.

## 2. Datenfelder

### `finished.results[i].task` (wird zu `Mistake.task`, JSON-Text)

Zwei neue, optionale Schlüssel; alle bisherigen bleiben unverändert:

| Feld | Typ | Bedeutung |
|---|---|---|
| `entered` | `[Double]` | Die eingegebenen Zahlen in der Reihenfolge der Versuche (in der Übung bis zu zwei, in der Prüfung eine), so wie `parseNumber` sie liest: Wer `77,23` für 77,23 % tippt, steht hier als `77.23`; die Analyse liest Zahlen über 1 bis 100 zusätzlich als Prozent. Nur endliche Zahlen. Heißt bewusst nicht `given`: Beweisaufgaben benutzen `given` schon als Text der Voraussetzung. |
| `videoProof` | Objekt | Nur gesetzt, wenn die Aufgabe erkannt wurde und `entered` nicht leer ist (siehe unten). |

Wird eine Aufgabe aus dem Protokoll erneut gestellt und wieder falsch gelöst, ersetzt die Laufzeit `entered` und `videoProof` durch die neuen Werte; nichts Altes bleibt hängen.

### `videoProof`

| Feld | Typ | Beispiel (Tafelbeispiel) | Bedeutung |
|---|---|---|---|
| `dist` | String | `"binom"` | Verteilung, derzeit nur `binom`. |
| `n`, `p` | Int, Double | `20`, `0.3` | Parameter. |
| `ask` | String | `"lt"` | Gefragtes Ereignis: `eq`, `le`, `lt`, `ge`, `gt`, `between`. |
| `k` | Int | `7` | Grenze bei allen außer `between`. |
| `a`, `b` | Int | (fehlen) | Grenzen bei `between` (a ≤ X ≤ b); `k` fehlt dann. |
| `answer` | Double | `0.7723` | Die Zahl, die erklärt wird, roh wie in `entered` (also auch `77.23`): die jüngste Eingabe, die eine Nachbarfrage trifft, sonst die jüngste Eingabe. |
| `right` | Double | `0.60801` | Richtiger Wert, sechs Nachkommastellen. |
| `trap` | String oder `null` | `"grenze+1"` | Erkannte Falle: `grenze+1`, `grenze-1`, `komplement`, `komplement-grenze`, `einzelwert`, `summe`, `beide-grenzen`, `abzug`; `null`, wenn die Zahl zu keiner Nachbarfrage passt (dann zeigt das Labor ehrlich "Richtig gegen deine Antwort"). |
| `trapLabel` | String oder `null` | `"Grenze +1"` | Kurztext für Knopf oder Liste. |
| `answered` | String | `"P(X ≤ 7)"` | Die Frage, die deine Zahl beantwortet, als Tabellenausdruck (nur mit `trap`). |
| `note` | `{path, title}` | `{"path": "02 Wiki/Mathematik/09 Stochastik/Aufgabentypen/Kumulierte Binomialverteilung.md", "title": "Kumulierte Binomialverteilung"}` | Vault-Notiz zum Nachlesen. |
| `gen`, `level` | String, Int | `"stoch-binom"`, `2` | Herkunft. |

Wann eine Zahl als Falle gilt: Sie liegt höchstens so weit vom Wert der Nachbarfrage weg, wie ihre eigene Rundung erlaubt (mindestens 0,0011, höchstens 0,0051, also gerundet auf zwei bis vier Stellen), und näher an der Nachbarfrage als am richtigen Wert. Gröber gerundete Zahlen wie `0,8` oder `50` (Prozent) werden keiner Nachbarfrage zugeschrieben.

Bedeutung der Fallen je Frage (k ist die Grenze der Aufgabe):

| gefragt | `grenze+1` | `grenze-1` | `komplement` | `komplement-grenze` | `einzelwert` / `summe` | weitere |
|---|---|---|---|---|---|---|
| P(X < k) | P(X ≤ k) | P(X ≤ k − 2) | 1 − P(X ≤ k − 1) | 1 − P(X ≤ k) | P(X = k − 1) | |
| P(X ≤ k) | P(X ≤ k + 1) | P(X ≤ k − 1) | 1 − P(X ≤ k) | 1 − P(X ≤ k − 1) | P(X = k) | |
| P(X ≥ k) | 1 − P(X ≤ k) | 1 − P(X ≤ k − 2) | P(X ≤ k − 1) | P(X ≤ k) | P(X = k) | |
| P(X > k) | 1 − P(X ≤ k + 1) | 1 − P(X ≤ k − 1) | P(X ≤ k) | P(X ≤ k − 1) | P(X = k + 1) | |
| P(X = k) | P(X = k + 1) | P(X = k − 1) | 1 − P(X = k) | | `summe`: P(X ≤ k) oder 1 − P(X ≤ k − 1) | |
| P(a ≤ X ≤ b) | P(X ≤ b) − P(X ≤ a) | P(X ≤ b − 1) − P(X ≤ a − 1) oder P(X ≤ b) − P(X ≤ a − 2) | 1 − P(a ≤ X ≤ b) | | | `beide-grenzen`: P(X ≤ b − 1) − P(X ≤ a); `abzug`: P(X ≤ b) |

Fällt der Wert einer Nachbarfrage mit dem richtigen Wert zusammen (Abstand unter 0,0006), wird sie nicht angeboten.

Ein Generator darf `videoProof` schon selbst in den Schritt schreiben (`dist`, `n`, `p`, `ask`, `k` bzw. `a`/`b`, ohne `answer`); dann nimmt `detect` diese Werte, statt den Text zu lesen. Das ist robuster als die Texterkennung und für neue Generatoren empfohlen. Ein solches `videoProof` ohne `answer` bleibt im Schritt stehen, auch wenn Jean keine Zahl eingegeben hat; Swift erkennt einen echten Videobeweis deshalb an `answer` (Abschnitt 3).

`finished.results[i].videoProof` enthält dasselbe Objekt noch einmal neben `task`, falls Swift es dort lieber abgreift (`StepResult` ignoriert den Schlüssel heute beim Dekodieren, das ist harmlos).

## 3. Swift-Aufruf

Einstieg ist der bestehende `LessonController.start(_ options:)`, also `LW.start(options)` mit dem neuen Modus `"videoproof"`. Vorschlag für `AppModel` (der memberwise-Initialisierer von `LessonSession` nimmt `mode, course, …, title, accentHex` in dieser Reihenfolge; `course.color` ist der Akzent wie in `startMistakeRound`):

```swift
/// Video proof of a logged mistake: the runtime explains the wrong number. Nothing is recorded.
func startVideoProof(_ course: Course, _ mistake: Mistake) {
    var session = LessonSession(mode: .videoProof, course: course, title: "Videobeweis", accentHex: course.color)
    session.videoProofTask = mistake.task      // the JSON text as stored
    presentedLesson = session
}
```

In `LessonPlayerView.startOptions(_:)` (der `switch session.mode` dort ist erschöpfend, der Fall muss hinein):

```swift
case .videoProof:
    options["mode"] = "videoproof"
    options["kicker"] = "Videobeweis"
    options["vaultLinks"] = true
    if let text = session.videoProofTask,
       let data = text.data(using: .utf8),
       let task = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
        if let proof = task["videoProof"] as? [String: Any] { options["videoProof"] = proof }
        else { options["task"] = text }   // older entry: the runtime detects it itself
    }
```

Damit ergibt sich zum Beispiel:

```js
LW.start({
  mode: "videoproof",
  kicker: "Videobeweis",
  vaultLinks: true,
  seed: 4711,
  theme: { accent: "#6E3FA3", fontScale: 1.0, reduceMotion: false },
  insets: { top: 120, bottom: 130 },
  videoProof: { dist: "binom", n: 20, p: 0.3, ask: "lt", k: 7, answer: 0.7723, trap: "grenze+1",
                note: { path: "02 Wiki/Mathematik/09 Stochastik/Aufgabentypen/Kumulierte Binomialverteilung.md", title: "Kumulierte Binomialverteilung" } }
}); 0
```

Optionen:

- `videoProof` (Objekt): wie in Abschnitt 2. Pflicht sind `n`, `p`, `ask`, `k` bzw. `a`/`b`; `answer` sollte dabei sein. `trap`, `right`, `trapLabel` und `answered` liest die Laufzeit nicht: Sie rechnet die Falle aus `answer` immer neu, damit eine spätere, bessere Erkennung auch alte Einträge erklärt.
- `task` (Objekt oder JSON-Text): Alternative für Einträge ohne `videoProof`. Die Laufzeit ruft `LW.videoProof.detect(task)` und liest die falsche Zahl aus `task.entered`. Fehlt `entered`, zeigt das Labor die richtige Rechnung und fragt, welcher Ausdruck sie ergibt. Ist die Aufgabe nicht erkennbar, kommt `error` mit "Für diesen Eintrag gibt es keinen Videobeweis."
- `vaultLinks: true`: Nur dann zeigt das Labor den Knopf "Notiz öffnen"; sonst steht die Notiz als Text da.

Knopf "Videobeweis" in `MistakeListView`: nur, wenn `Mistake.task` ein `videoProof` mit Zahl in `answer` enthält. Ein reiner Textvergleich (`task.contains("\"videoProof\"")`) genügt nicht, weil ein Generator `videoProof` ohne `answer` mitschreiben darf:

```swift
extension Mistake {
    /// The video proof the runtime attached when the task was logged, if Jean had entered a number.
    var videoProof: [String: Any]? {
        guard let data = task.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let proof = obj["videoProof"] as? [String: Any], proof["answer"] is NSNumber else { return nil }
        return proof
    }
}
```

Beschriftung zum Beispiel "Videobeweis · \(trapLabel)", bei `trapLabel == nil` nur "Videobeweis". Eine Prüfung der Laufzeitversion ist für den Knopf nicht nötig: `videoProof` schreibt nur eine Laufzeit ab 1.9.5 hinein, und die Inhalte werden nie auf eine ältere Laufzeit zurückgesetzt. Die Nachricht `loaded` meldet zusätzlich `features: ["videoproof", "vaultLinks"]`; Swift liest heute davon nichts (`RuntimeMessage.loaded` hat keine Nutzdaten) und muss es auch nicht.

## 4. Was die Laufzeit zurückmeldet

| Nachricht | Inhalt | Was Swift tut |
|---|---|---|
| `loaded` | `{version: "1.9.5", api, features: ["videoproof", "vaultLinks"]}` | wie bisher (`features` wird ignoriert). |
| `ready` | `{steps: 2}` | wie bisher. |
| `primary`, `progress`, `feedback` | wie bei jeder Lektion; `feedback.invalid: true`, wenn noch nichts gewählt ist | wie bisher (invalid zählt nicht). |
| `vault` | `{path, title}` | Neu. Öffnet die Notiz als Sheet mit mittlerer Höhe: `vaultNote = VaultNoteTarget(path: path)` (das `.sheet(item: $vaultNote)` im Player gibt es schon). Heute fällt die Nachricht in `.unknown` und wird ignoriert (harmlos). |
| `finished` | `{mode: "videoproof", lessonId: null, results: [{stepId: "vb1", correct, attempts, revealed}, {stepId: "vb2", ...}]}` | Nichts aufzeichnen, wie bei Laboren (keine Karten, keine Punkte, kein Fehlerprotokoll). Der Fehler-Eintrag bleibt; ob er nach einem richtigen Videobeweis `retries` hochzählt, entscheidet Swift. |
| `error` | `{message}` | Etwa "Für diesen Eintrag gibt es keinen Videobeweis." oder "Der Videobeweis braucht eine neuere Lernwerk-Version." |

Ablauf in der Laufzeit: Schritt `vb1` ist der Beweis (Bild plus Frage "Woran lag es?", bei `trap == null` "Welcher Ausdruck ergibt …?"), Schritt `vb2` ist dieselbe Falle mit neuen Zahlen. Beide sind normale Prüfschritte mit zwei Versuchen und danach Lösung.

## 5. Nötige Änderungen außerhalb der Laufzeit

1. `content/courses/mathe-oberstufe/course.json`: `"mistakeLog": true`. Ohne das werden `stoch-binom`-Fehler gar nicht protokolliert; derzeit haben nur `tmua` und `tara` das Fehlerprotokoll. Folge: Auch die übrigen generierten Aufgaben des Kurses landen im Protokoll, und `CourseView` zeigt dort die Fehlerprotokoll-Karte.
2. `LessonSession` (AppModel.swift): `enum Mode` um `videoProof` erweitern, Feld `var videoProofTask: String? = nil`.
3. Jeder erschöpfende `switch session.mode` braucht den neuen Fall, sonst kompiliert die App nicht. Heute sind es drei, alle in `LessonPlayerView.swift`:
   - `LessonPlayerView.startOptions(_:)`: Zweig wie in Abschnitt 3.
   - `CompletionView.title`: zum Beispiel `case .videoProof: return "Videobeweis abgeschlossen"`.
   - `CompletionView.summary`: zum Beispiel `case .videoProof: return "Der Eintrag bleibt im Fehlerprotokoll, bis du die Aufgabe dort richtig löst."`
4. `RuntimeMessage` (LernwerkCore, ContentModel.swift): Fall `vault(path: String, title: String?)`, in `parse` aus `"vault"` lesen (ohne `path` → `.unknown`); in `LessonPlayerView.handle(_:)` auf `vaultNote = VaultNoteTarget(path: path)` abbilden. `RuntimeMessage` ist `Equatable`; der neue Fall hat nur `String`-Werte, das bleibt synthetisierbar.
5. `AppModel.finish(_:result:)`: bei `session.mode == .videoProof` sofort `return 0` (vor `state.record`).
6. `MistakeListView` (TMUAViews.swift): Knopf "Videobeweis" je Eintrag mit `mistake.videoProof != nil`, ruft `model.startVideoProof(course, m)`; die Erweiterung `Mistake.videoProof` wie in Abschnitt 3 (am besten in der App, nicht in LernwerkCore, weil sie nur der Oberfläche dient).

Das Labor `stochastik-1/labs/videobeweis.json` braucht nichts davon; es läuft schon heute als freies Labor.
