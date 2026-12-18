# Übungsblätter einarbeiten

Jedes neue Übungsblatt der Uni-Kurse kommt als Teil 6 (»Übungsblatt«) in die Lektionen, Aufgabe für Aufgabe als geführter Beweis (`gang`), dazu ein Knoten im Satz-Netz je Aufgabe. Stand je Blatt: `docs/blaetter.json`; Werkzeug: `tools/blaetter.py`. Format der Beweise: AUTHORING.md, »Geführte Beweise« und »Lektion in Teilen«.

## Woher die Blätter kommen

- Jean lädt das PDF aus OLAT und lässt es unter seinem Originalnamen (`ana1-wise2026-blattNN.pdf`) im Download-Ordner liegen, oder legt es im Vault unter `02 Wiki/Kurse/Analysis I (Jarohs)/Quellen/` ab. Die Ordner und das Namensmuster stehen je Kurs in `docs/blaetter.json`.
- Das Material des Dozenten (PDF, Text daraus) kommt nie ins Repo. Arbeitsdateien liegen außerhalb, etwa in `%TEMP%\lernwerk-blaetter\`.
- Die geplante Aufgabe »Neue Übungsblätter einarbeiten« in der Claude-App sieht täglich nach (`py -X utf8 tools/blaetter.py neu`) und arbeitet ein neues Blatt nach diesem Ablauf ein. Von Hand: »arbeite Blatt 9 ein«.

## Ablauf

1. `py -X utf8 tools/blaetter.py neu`: welche Blätter neu sind (oder sich geändert haben).
2. Blatt lesen: `py -X utf8 tools/blaetter.py text <pdf>` und das PDF selbst ansehen (Formeln sind im Text zerlegt). Notieren: Abgabe, welche Aufgaben Testaufgaben (Kurztest im Tutorium), Präsenz- oder Wochenaufgaben sind, Hinweise des Blatts.
3. Planen, je Aufgabe und Teil:
   - **Lektion**: die Lektion, deren Stoff die Aufgabe braucht (Skriptkapitel über `ref` in `course.json`, Knoten in `netz.json`). Die Lektion muss schon in Teilen gebaut sein (Teile `film` bis `typen`).
   - **Knoten** `b<N>-<k>` (Teile mit Buchstaben: `b9-3a`), Art `blatt`, `md` die Aufgabe in einem Satz, `auf` die Knoten, die die Lösung benutzt.
   - **gang-id** `<praefix>-b<NN>-<k>` (zweistellig: `ana1-b09-3a`), `label` »Blatt 9 · Aufgabe 3 (ii)«, bei Äquivalenzen je Implikation ein gang mit »Blatt 9 · Aufgabe 4 · (i) ⇒ (ii)«.
   - **Aufgabentyp**: Ist die Aufgabe ein Typ, den das Kapitel noch nicht führt (`aufgabentypen` des Kapitels in `course.json`), einen neuen anlegen (`TYPEN` in der Blattdatei).
   - Rechenaufgaben (Grenzwert bestimmen, Reihe prüfen) werden ebenfalls Zug für Zug geführt: Kriterium wählen, abschätzen, folgern. Diskussionsaufgaben (»Diskutieren Sie …«) als gang über das Vorgehen oder als `order` mit dem Label des Blatts.
4. Schreiben: eine Blattdatei `blattNN.py` (außerhalb des Repos) mit `G`, `ZIEL`, `KNOTEN`, `TYPEN`, `TEILE` (siehe `tools/blaetter.py`). TeX in rohen Strings `r"…"`; Hilfsfunktionen für Optionen und Züge in der Datei selbst.
5. **Unabhängig prüfen**, bevor etwas eingesetzt wird: ein zweiter Agent, der dem Autor nicht vertraut, rechnet jeden Zug nach (Liste unten) und behebt jeden Befund in der Blattdatei.
6. Einsetzen: `py -X utf8 tools/blaetter.py einsetzen <blattNN.py>`. Das setzt die Beweise vor die Zusammenfassung, ergänzt `netz.json` und `course.json` und füllt das Netz neu (`tools/netz.py`).
7. Prüfen: `py -X utf8 tools/check_lektion.py <lektionen>` (jedes FEHLER beheben, jeden HINWEIS ansehen) und `py -X utf8 scripts/check_content.py`. Bekannt und nicht anzufassen: drei Skripte des Zeitstrahl-Labors fehlen in `runtime.json` (uncommittete Arbeit).
8. Ansehen: `tools/serve.ps1`, dann `http://localhost:8765/runtime/dev.html`, Lektion öffnen, Teil 6 durchgehen; »Alle Lektionen prüfen« meldet KaTeX-Fehler.
9. Eintragen: `py -X utf8 tools/blaetter.py eintragen analysis-1 <nr> --abgabe JJJJ-MM-TT`.
10. Committen: nur die Dateien dieses Blatts (geänderte Lektionen, `netz.json`, `course.json`, `docs/blaetter.json`), nie `git add -A`: Es gibt uncommittete Arbeit am Zeitstrahl-Labor. Nachricht »Blatt N eingearbeitet: …«. Pushen auf `main` nur, wenn `"push": true` beim Kurs in `docs/blaetter.json` steht oder Jean es sagt: Der Push bringt den Inhalt aufs iPhone und baut die IPA neu.
11. Jean Bescheid geben: welche Aufgaben in welcher Lektion, was offen ist (etwa eine Aufgabe, die eine noch nicht umgebaute Lektion braucht).

## Regeln für die Beweise eines Blatts

- **Eigene Worte.** Die Aufgabe wird neu formuliert, die mathematische Aussage bleibt exakt. Kein Satz des Blatts oder Skripts wird übernommen oder nur umgestellt. Hinweise des Blatts bestimmen den Lösungsweg, ihr Wortlaut nicht.
- **Testaufgaben zuerst** und mit Kriterien, die im Kurztest zählen.
- Felder: `id`, `type: "gang"`, `teil: "blatt"`, `knoten`, `label`, `titel` (2 bis 5 Wörter), `md` (die Aufgabe in ein, zwei Sätzen), `haben` (Voraussetzungen), `wollen` `{md, entpackt}`, `zuege`, `reinschrift`, optional `szene`.
- `haben` und `wollen` nehmen keine Wahl eines Zugs vorweg (etwa den Fall, den Zug 1 erst wählt).
- 4 bis 8 Züge, kurze Implikationen ab 3. Je Zug:
  - `frage`: eine echte Entscheidung in einem Satz, auch ohne Optionen beantwortbar (Durchgang 2 zeigt nur die Frage).
  - `wahl`: genau drei Optionen, eine mit `"richtig": true`. Falsche Optionen sind Fehler, die Studierende wirklich machen (Quantoren vertauscht, Voraussetzung vergessen, falsche Abschätzungsrichtung), jede mit `warum`: konkret, was schiefgeht, möglichst mit Gegenbeispiel.
  - Die richtige Option fällt nicht auf: Länge innerhalb von etwa 30 Prozent der anderen, nicht als einzige mit Begründung (»weil«, »denn«), keine Signalwörter nur bei ihr. Begründungen gehören in `grund`.
  - `zeile`: die Beweiszeile, wie sie auf Papier stünde. `grund`: warum sie gilt, ein Satz. `stuetzt`: die benutzten Knoten aus `netz.json` (leer, wenn keiner).
- Die Zeilen zusammen sind ein **vollständiger, strenger Beweis** von `wollen` aus `haben`: jede Voraussetzung benutzt, Quantoren in der richtigen Reihenfolge, $\varepsilon$ zuerst fest, Schwellen von $\varepsilon$ abhängig, Sonderfälle (Division durch null, Randfälle wie $\pm\infty$, $n = 1$) erledigt.
- `reinschrift.kriterien`: 3 bis 5 prüfbare Punkte, darunter die entscheidende Abschätzung. `reihenfolge` nur, wenn die Zeilen auf Papier anders stehen als die Züge, dann mit `hinweis`.
- `szene` nur mit Widgets, deren Parameter im Kommentar über `LW.widget("…")` in `content/runtime/widgets/*.js` nachgesehen sind; jede Szene stimmt auch nach einem Sprung.
- TeX für KaTeX, Kurzbefehle `\R \N \Z \Q \C \K \eps \abs{x} \norm{x} \set{…} \folge{a}`, keine `$$` in Optionen, Dezimalkomma `0{,}5`. Keine Emojis.

## Was die unabhängige Prüfung nachrechnet

1. Jeden Zug: Ist die richtige Wahl richtig und die einzige richtige? Stimmt jedes `warum`?
2. Ergeben die Zeilen einen vollständigen, strengen Beweis von `wollen` aus `haben`?
3. Nimmt `haben` oder `wollen` eine Wahl vorweg? Ist jede Frage eine echte Entscheidung?
4. Verrät sich die richtige Option (Länge, einzige Begründung, Signalwörter)?
5. Prüfen die Kriterien das Entscheidende, auch die Schlussabschätzung?
6. Stimmen `knoten` und `stuetzt`, und folgt der Weg den Hinweisen des Blatts?
7. Ist die Aufgabe exakt wiedergegeben (mit dem PDF verglichen) und nichts wörtlich übernommen?
