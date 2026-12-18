# Bauplan „Gedankengang": Beweisdenken im Schülerstudium (Stand 14.12.2026)

Auftrag an das umsetzende Modell (Opus 5.5). Dieser Plan ist mit Jean in drei Entwurfsrunden abgestimmt. Gebaut ist noch nichts.

## Ziel

Lernwerk soll für Analysis I und Lineare Algebra I das Beweisdenken trainieren: die ganze Argumentation, Schritt für Schritt, vom Gegebenen zum Ziel. Übersichtlich, intuitiv, nicht überladen.

## Entscheidungen von Jean (verbindlich)

| Thema | Entscheidung |
|---|---|
| Leitbild | Geführter Gedankengang: An jeder Stelle des Beweises entscheidet Jean den nächsten Zug. |
| Abgelehnt | Gerüste mit Lücken und Chips, sechs Sprossen, Wochen-Startseite mit Registern, „Bruchstelle"/Voraussetzung streichen als Kernübung. Nicht wieder vorschlagen. |
| Gestaltung | Ein Bildschirm, eine Frage. Höchstens vier Blöcke, eine Hauptaktion. Drei Statuswörter: offen, wackelt, sicher. |
| Kursseite | Satz-Netz als echter Graph (nicht als eingerückte Liste). |
| Lektionen | Bleiben und wachsen: mehr Animationen, Beweisüberlegungen in die Lektion eingebettet, Abdeckung des Skripts bis alle Aufgabentypen gelernt werden. |
| Hilfe | Abnehmend: 1. Durchgang drei Züge zur Wahl, 2. Durchgang nur die Frage (Zug selbst nennen, dann vergleichen), 3. Durchgang nur Papier und Kriterienliste. |
| Reinschrift | Auf Papier. Danach Kriterienliste zum Abhaken in der App. |
| Sperren | Keine. Hinweise und Lösungen sind jederzeit sichtbar, auch bei Abgabeaufgaben. |
| Umfang | Beide Kurse. Swift-Umbau mit neuer IPA ist erlaubt. |
| Start | Kapitel 9 (Folgen) als Pilot mit Blatt 7 und 8, Netz für Kapitel 8 und 9. Danach Kapitel für Kapitel, dann Lineare Algebra I. |
| Quellen | Jean legt Skript und Blätter als PDF ab. Kein Abruf aus OLAT im Normalfall. |

## Mockups

`docs/entwuerfe/beweisdenken/`: `gang-1-netz.png` (Kursseite), `gang-2-schritte.png` (geführter Beweis), `gang-3-lektion.png` (Lektion und Aufgabentypen). Die HTML-Quellen liegen daneben. Die Dateien `variante-*` und `netz-*` sind verworfene Runden und dienen nur als Abgrenzung.

## Bausteine

### 1. Schritt-Typ `gang` (geführter Beweis)

Kern des Vorhabens. Ein Beweis ist eine Folge von Zügen. Je Zug: ein Bild, eine Frage, drei Züge in Worten zur Wahl, danach die Beweiszeile mit Begründung.

```json
{
  "type": "gang",
  "id": "b07-1",
  "haben": ["$x_n \\to x$", "$d(x_n, y_n) \\to 0$"],
  "wollen": {"md": "$y_n \\to x$", "entpackt": "$\\forall\\varepsilon>0\\ \\exists N\\ \\forall n\\ge N:\\ d(y_n,x)<\\varepsilon$"},
  "zuege": [
    {
      "frage": "Womit beginnt der Beweis?",
      "wahl": [
        {"md": "Ein beliebiges $\\varepsilon > 0$ festhalten", "richtig": true},
        {"md": "Ein $N$ wählen", "warum": "Das $N$ darf von $\\varepsilon$ abhängen, also muss $\\varepsilon$ zuerst feststehen."},
        {"md": "Ein $n \\ge N$ betrachten", "warum": "Noch gibt es kein $N$."}
      ],
      "zeile": "Sei $\\varepsilon > 0$.",
      "grund": "Das Ziel beginnt mit »für alle $\\varepsilon$«.",
      "szene": {"widget": "metrik-folgen", "set": {"phase": 1}},
      "stuetzt": []
    }
  ],
  "reinschrift": {"reihenfolge": [1, 3, 4, 2, 5], "kriterien": ["$\\varepsilon$ zuerst fixiert", "$N$ aus beiden Voraussetzungen gebildet", "Dreiecksungleichung genannt"]}
}
```

- `stuetzt` nennt je Zug die IDs der Sätze oder Begriffe, die er benutzt. Daraus entstehen die Kanten im Satz-Netz.
- `szene` steuert ein Animations-Widget (gleiche Mechanik wie `anim.timeline`). Ein falscher Zug bekommt eine eigene kurze Szene oder den Text `warum`.
- Die Reihenfolge des Findens (Idee zuerst) und die der Reinschrift (erst wählen, dann abschätzen) dürfen verschieden sein; `reinschrift.reihenfolge` hält das fest und wird am Ende gezeigt.
- Durchgang 1, 2, 3 (abnehmende Hilfe) wählt die Runtime aus dem Lernstand des Knotens; im Klausurmodus direkt Durchgang 3.
- Die Kriterienliste nutzt den vorhandenen Typ `rubric` (`criteria`), damit die Regel „Keine Selbsteinschätzung" in `docs/AUTHORING.md` nur an dieser einen Stelle erweitert werden muss. AUTHORING entsprechend ergänzen.
- Äquivalenzen (Blatt 7, Aufgabe 4): ein `gang` je Implikation, davor ein `gang` mit der Frage nach der Reihenfolge der Implikationen. Kein eigenes Planwidget in der ersten Etappe.

Orte: Renderer `R.gang` in `content/runtime/lw.js` (Vorbild `R.proof`, Zeilen ab etwa 1604), Stil in `lw.css`. Neuer Typ braucht Einträge in `QUESTION_TYPES`, `LessonMeta.questionTypes` (`Packages/LernwerkCore`), `TYPES` in `scripts/check_content.py` und `dev.html`. `minShell` und `AppModel.shellVersion` erhöhen.

### 2. Animationen für Beweise

Vorhandene Widgets (`sequence`, `epsilon-band`, `nested-intervals`, `derivation`, `induction` in `widgets/analysis*.js`) weiter nutzen. Neu für den Piloten:

- `metrik-folgen`: zwei Folgen und ein Grenzpunkt in der Ebene, Abstände als Strecken, Dreieck über den Zwischenpunkt.
- `index-raster`: Indizes in Reihen (gerade, ungerade, Vielfache von 3), antippbar. Antwort direkt in der Animation.
- `rekursion`: Spinnweb-Diagramm für rekursive Folgen (Blatt 7, 3 (i)).

Neue Widgets in `runtime.json`, `index.html` und `dev-frame.html` eintragen, Runtime-Version erhöhen.

### 3. Satz-Netz als Kursseite

- Daten: `content/courses/<kurs>/netz.json` mit Knoten `{id, art: "axiom|begriff|satz|blatt", titel, aussage, lektion, gang, vault}` und Kanten `{von, nach}`. Kanten nur in der Bedeutung „stützt sich auf".
- Kanten sind durchgezogen, sobald der zugehörige `gang` geführt wurde, sonst gestrichelt. Blattaufgaben sind eckige Knoten.
- Layout: Schichten (Axiome, Begriffe, Sätze, Blattaufgaben), Kapitelfilter, damit nie mehr als etwa 15 Knoten sichtbar sind. Auf dem iPhone derselbe Graph, zoom- und verschiebbar.
- Knoten antippen öffnet eine Karte mit Aussage, „Stützt sich auf" und zwei Aktionen: „Beweis Schritt für Schritt", „Zur Lektion".
- Umsetzung als Runtime-Modus nach dem Muster von `overview.js`; Einstieg und Lernstand je Knoten in Swift (`CourseView.swift`, `LessonSession.mode`, `ProgressSync.swift`).
- Status je Knoten: offen (nie geführt), wackelt (geführt, aber Durchgang 3 oder ein Kriterium fehlt), sicher (Durchgang 3 mit allen Kriterien).
- `scripts/check_content.py`: jede `stuetzt`-ID und jede Kante muss auf einen vorhandenen Knoten zeigen; der Graph muss zyklenfrei sein.

### 4. Lektionsanatomie

Sechs feste Teile, in der Lektion als Abschnitte sichtbar (heute gibt es keine Gliederung, nur einen Kartenfeed):

1. Film (Animation)
2. Begriff, mit Beispiel und Nichtbeispiel
3. Satz
4. Beweis Schritt für Schritt (`gang`)
5. Aufgabentypen (je Typ ein `gang` und generierte Übungen)
6. Blattaufgaben (`gang`)

Aufräumen beim Umbau: Schritte mit dem Label „Beweis", die keine Beweise sind (etwa `ana1-monotonie/beweis`, `ana1-metrik/kugel-offen`, `ana1-konvergenz/beweis`), umbenennen oder ersetzen; Dubletten in den `summary`-Schritten entfernen; `ana1-cauchy` in Teilfolgen, Bolzano-Weierstraß und Cauchy-Folgen teilen; Konvergenz, Teilfolge und Cauchy-Folge in $(M,d)$ formulieren statt nur in $\mathbb R$.

### 5. Aufgabentypen und Skript-Abdeckung

- Je Kapitel eine Liste `aufgabentypen` in `course.json`: `{id, titel, quelle: ["Skript 9.x", "Blatt 7.1"], gang, gens}`.
- Quelle sind das Skript und die Blätter. Jeder Typ braucht mindestens einen `gang` und Übungsaufgaben.
- Abgleich Skript gegen Lektionen als Tabelle im Vault-MOC (`02 Wiki/Kurse/Analysis I (Jarohs)/Analysis I (Jarohs) MOC.md`) pflegen.

### 6. Übungsblätter

- Jean legt PDFs ab. Vorschlag für den Ort: `02 Wiki/Kurse/Analysis I (Jarohs)/Quellen/` im Vault (Skript und `blatt-NN.pdf`). Material des Dozenten nicht in ein öffentliches Repo legen; ob das Lernwerk-Repo privat ist, vorher klären.
- Je Blatt entstehen in einer Autorensitzung: Knoten im Netz, je Aufgabe ein `gang`, neue Aufgabentypen, Verweis in der passenden Lektion (Teil 6).
- Qualitätssicherung: Jeder erzeugte Beweis wird von einem zweiten, unabhängigen Durchgang nachgerechnet, bevor er ausgeliefert wird.

## Etappen

1. **Pilot Kapitel 9.** `gang` in der Runtime, drei Animations-Widgets, Blatt 7 vollständig (vier Aufgaben), Lektionen zu Konvergenz, Teilfolgen, Cauchy-Folgen, Monotonie im neuen Aufbau. Prüfung in `dev.html`.
2. **Satz-Netz.** `netz.json` für Kapitel 8 und 9, Graph-Modus, Swift-Einstieg, Lernstand je Knoten, neue IPA.
3. **Blatt 8** und laufende Blätter im selben Format.
4. **Übrige Kapitel** von Analysis I, Kapitel für Kapitel, mit Aufgabentypen-Listen aus dem Skript.
5. **Lineare Algebra I.** Zuerst Skriptbezug (`ref`) in `course.json` nachtragen, dann dasselbe Schema.

## Mathematische Festlegungen zu Blatt 7 (geprüft)

- **7.1:** $d(y_n,x)\le d(y_n,x_n)+d(x_n,x)<\varepsilon$ ab $N=\max(N_1,N_2)$; o.B.d.A. $x_n\to x$ wegen der Symmetrie von $d$.
- **7.2:** $\|r_nv_n\|=|r_n|\,\|v_n\|\le C|r_n|$, Wahl $\varepsilon/C$ mit $C>0$; zwei symmetrische Fälle.
- **7.3 (i):** $a_{n+1}-\sqrt2=\frac{(a_n-\sqrt2)^2}{2a_n}\ge0$, $a_n-a_{n+1}=\frac{a_n^2-2}{2a_n}\ge0$, Monotoniekriterium, dann $a^2=2$, $a>0$.
- **7.3 (ii):** richtig ist (c). $a_{4n}-a_n=\sqrt n\ge1$. (b) ist wahr, löst aber nichts auf; (d) ist in $\mathbb R$ falsch.
- **7.3 (iii):** $\sqrt{n+k}-\sqrt n=\frac{k}{\sqrt{n+k}+\sqrt n}\le\frac{k}{2\sqrt n}$; $n_0$ hängt von $k$ ab, Cauchy verlangt ein $n_0$ gleichmäßig in $k$.
- **7.4:** Kette (i)⇒(ii)⇒(iii)⇒(iv)⇒(i), dazu (i)⇒(v) und (v)⇒(i). (iii)⇒(iv) über $(z_{6n})$ und $(z_{6n+3})$, denn $6n+3=2(3n+1)+1=3(2n+1)$. (iv)⇒(i) mit $N=\max(2N_1,2N_2+1)$. (i)⇒(v): Teilfolgen erben den Grenzwert. (v)⇒(i): Kontraposition, rekursiv $n_{k+1}>n_k$ mit $d(z_{n_k},z)\ge\varepsilon$.

## Offen

- Das Skript lag bei der Planung nicht vor. Skriptnummern und die Abhängigkeiten im Netz (etwa ob das Cauchy-Kriterium über Bolzano-Weierstraß bewiesen wird) am Skript prüfen.
- Der Claude-Chat mit weiteren Ideen (`claude.ai/chat/19717122-…`) und OLAT wurden nicht gelesen, weil Claude in Chrome nicht verbunden war.
- Im Repo liegt uncommittete Arbeit am Zeitstrahl-Labor (`labor-zeitstrahl.js`, `zeitstrahl-daten.js`, `lw.css`). Nicht anfassen; `lw.css` nur ergänzen.
- Termine von Tutorium und Kurztest sind nicht bekannt und werden für den Plan nicht gebraucht.
