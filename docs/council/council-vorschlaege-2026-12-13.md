# Ideen-Council zu Lernwerk, 13.12.2026

Vier Sitzungen nach dem Skill llm-proposition (fünf Berater, Kreuzbefruchtung mit anonymisierten Sets, Vorsitz).
Die Entscheidungen fallen in der Sitzung mit Jean; dieses Protokoll hält fest, was vorgeschlagen wurde.

Inhalt: [Videobeweis](#videobeweis) · [Bücher](#bücher) · [Labore und Icons](#labore-und-icons) · [Beweisverständnis](#beweisverständnis)

## Gemeinsamer Kontext

Kontext: Lernwerk ist Jeans persönliche iOS-Lern-App. Jean macht 2027 Abitur in Hessen (Mathematik im Leistungskurs), schreibt am 11.10.2027 den TMUA und besucht parallel Uni-Vorlesungen (Analysis I, Lineare Algebra I, Stochastik I).
Technik: native SwiftUI-Hülle für iOS 26 mit Liquid Glass; Lektionen laufen in einer WKWebView-Runtime (lw.js, KaTeX), die mit allen Inhalten per GitHub over the air kommt. Neue Runtime-Widgets und Inhalte brauchen keinen neuen Build; Swift-Teile brauchen einen Build auf macOS über GitHub Actions.
Umfang heute: 15 Kurse in 9 Fächern, 1055 Lektionen, 21 Schritttypen (u. a. gen 2588-mal, anim 1527-mal, widget, proof, rubric), rund 40 Labore, Training in vier Stufen, Kurztest, Abitur- und Uni-Klausuren auf Zeit, TMUA-Papers, TARA, Rätsel; Wiederholung mit Formelkarten, Tagesmix, Fehlerprotokoll, Ampel, Schwachstellen, Serie und Punkte; Bibliothek mit ISBN-Scan und Lesesitzungen; Anbindung an Jeans Obsidian-Vault (Lektionen verweisen auf Notizen, Fragen aus Abfrage-Callouts der Notizen werden Karten); Rechner, Formelsammlung, PencilKit-Notizblatt, Vorlesen. Nicht vorhanden: Home-Bildschirm-Widgets, Live Activities, App Intents (nur URL-Schema lernwerk://), Spotlight, On-Device-KI. Kein Kurs für Geschichte LK und Englisch.
Prüf-Logik der Runtime: zwei Versuche je Schritt, danach die Lösung; Widgets geben Prüfen erst frei, wenn die Antwort vollständig ist.
Befund: Von 1072 Vault-Notizen, auf die Lektionen verweisen, nutzen nur 37 mehr als einen Kurs; nur 26 von 1055 Lektionen verweisen in andere Kurse. Fächer, Bücher und Vault laufen bisher fast getrennt.

Ziele in dieser Reihenfolge: (1) Wissen verknüpfen, (2) Prüfungsergebnisse (Abitur 2027, TMUA, Uni-Klausuren), (3) Routine.
Nutzerkreis: vorerst nur Jean; neue Funktionen dürfen nicht zwingend vom Vault abhängen.
Nutzung: vor allem am iPad mit Apple Pencil in längeren Sitzungen; daneben kurze Einheiten am iPhone.
Spielraum dieser Runde, in absteigender Priorität: (1) neue Formen und Abläufe in der Lektions-Runtime, (2) die im letzten Council gewählten Boards verfeinern, (3) native SwiftUI-Teile und System-Oberflächen (Home-Bildschirm-Widgets, Live Activities, App Intents, Claude-API). Bestehende Bereiche der App werden nicht grundsätzlich umgebaut.
Gestaltungsregeln (Apple Human Interface Guidelines, verbindlich): Liquid Glass nur auf der schwebenden Funktionsebene (Leisten, Steuerelemente, Sheets), nie im Inhalt; Text bis 17 pt mit mindestens 4,5:1 Kontrast; Trefferflächen mindestens 44 x 44 pt; Information nie nur über Farbe; Dynamic Type, Hell und Dunkel, reduzierte Bewegung und VoiceOver werden unterstützt; Sheets mit Grabber und mittlerer Höhe, eins zur Zeit; die Tab-Leiste nur für Hauptbereiche, kein neuer Tab für Unterbereiche; auf dem iPad Seitenleisten und geteilte Ansichten statt gestreckter iPhone-Layouts; segmentierte Steuerelemente mit höchstens fünf Segmenten; je Bildschirm ein prägendes Element, alles andere ruhig.
Bereits entschieden und gebaut: Favorit des letzten Councils „Bruchstellen statt Brücken“ (echte Daten zeigen, wo ein Modell reißt; erst danach öffnet sich das Buch) mit der Laborstufe „Bruchstelle: Hyperinflation 1923“ als Runtime-Widget. Nächste Priorität laut Jean: der Videobeweis. Bei Büchern gewählt: Randspalten und Streitfrage, im Vordergrund Erläuterung und Illustration der Kernthemen je Kapitel. Beweis-Notizen folgen der Vorlage „Satz mit Beweis“ (Aussage, Warum, Beweisidee, Voraussetzungen mit Gegenbeispiel, Beweis in Schritten, Schlüsselschritt, Grenzen, Einordnung, typische Fehler, Abfrage).
Ideen aus dem letzten Council (nicht erneut als neu vorschlagen, höchstens weiterentwickeln): Labor lügt (Stufe „Sabotiert“); Leseliste als Ersatz für den Geschichts-LK („Q2-Brille“, Darstellungsanalyse); Kein Stern ohne Brücke; Strukturlabore mit Fach-Linsen; Autoren im Streit; Kantenkarten; Argument-Skelette; Fadenspule; Kriegsspiel-Lagen; Talmud-Seite; Videobeweis; Falsche Antwort als Laborzustand; Q2-Trainer; Parcours „Gleichgewicht“; Blindstart; Bruchstellen statt Brücken; Kuckucksei; Taktfahrplan; Morgenpaket (Claude-API).

## Videobeweis

### Briefing

Thema dieser Sitzung: der Videobeweis.
Frage: Wie wird aus einem Fehler im Fehlerprotokoll ein Laborzustand, an dem Jean sieht, wo genau seine Antwort von der richtigen abweicht, und was folgt danach, damit derselbe Fehler nicht wiederkommt?
Erfolgskriterium: Ein Fehler wird zu einer Einsicht, die Jean in eigenen Worten benennen kann, und dieselbe Falle tritt in späteren Aufgaben seltener auf.
Stand des Boards (als Richtung gewählt): Der Videobeweis öffnet aus dem Fehlerprotokoll das passende Labor mit den Zahlen der falschen Aufgabe. Beispiel Verteilungslabor: X ~ B(20; 0,3), gesucht war P(X < 7); zwei Grenzlinien („du: k ≤ 7“, „richtig: k ≤ 6“), der strittige Balken schraffiert; Kamerawechsel Graph, Tabelle, Simulation; Zeilen „Deine Antwort 0,7723“, „Richtig 0,6080“, „Abstand 0,1643 = genau der Balken P(X = 7)“; Hinweis auf die passende Vault-Notiz; Knopf „Gleiche Falle, neue Zahlen“. Geplant als Runtime-Teil plus Einstieg aus dem Fehlerprotokoll in Swift.
Offen: welche Aufgabentypen und Labore einen Videobeweis bekommen (über Binomialverteilungen hinaus, etwa Analysis, Physik, Chemie, TMUA-Logik, Uni-Beweise), wann er sich öffnet, wie er sich am iPad mit Pencil anfühlt, wie er Fehlerarten unterscheidet (Rechnen, Lesen, Begriff) und wie er mit Wiederholung, Labor-Fällen und Vault zusammenhängt.

### Ergebnis des Vorsitzes

### Ideenkatalog

#### Der Querdenker
- **Deine Antwort stimmt, nur für eine andere Frage** – Der Videobeweis baut zuerst die Nachbarfrage, für die Jeans falscher Wert richtig wäre, etwa P(X ≤ 7) neben P(X < 7). Jean kreist mit dem Pencil das eine unterscheidende Zeichen ein und schreibt einen Satz dazu.
- **Fehler auf Bestellung** – Die Wiederholung verlangt zuerst den Fehler mit Absicht und danach die richtige Lösung. Ob Jean den Fehler gezielt erzeugen kann, zeigt die Fehlerart: Kann er es, war es ein Begriffsfehler; kann er es nicht, ein Lese- oder Rechenfehler.
- **Jean stellt die Falle selbst** (zusammengefasst mit „Jean baut die Falle selbst“ des Expansionisten) – Nach dem Videobeweis baut Jean eine Aufgabe, in der sein Fehler als Köder steckt, dazu einen Warnsatz. Die Aufgabe taucht verdeckt in Tagesmix, Kurztest und Klausur auf Zeit wieder auf. Beim Hineintappen sieht Jean zuerst seinen eigenen Satz. Die Expansionisten-Fassung ergänzt eine Rückfallquote je Falle, nach der Prüfungssimulationen gewichtet werden.

#### Der Grundprinzipien-Denker
- **Bisektion des eigenen Lösungswegs** – Benannte Zwischenstände („Ereignis übersetzt“, „Grenze k“, „Summe“) werden wie bei git bisect abgefragt. Nach höchstens drei Fragen ist der erste abweichende Knoten gefunden, und sein Typ ergibt die Fehlerart.
- **Erst reproduzieren, dann erklären** – Die falsche Aufgabe kommt am Folgetag unverändert wieder. Erst wenn Jean dieselbe falsche Antwort wiederholt, gilt der Fehler als falsche Überzeugung und öffnet den Videobeweis.
- **Fallenfamilien über Fächergrenzen** (zusammengefasst mit „Fallenfamilien quer durch alle Fächer“ des Expansionisten) – Jean gibt der Falle einen Namen und sortiert danach Aufgabentexte aus mehreren Kursen danach, ob sie dieselbe Falle enthalten. Der Name wird zur Karte, an die sich spätere Fehler hängen. In der Expansionisten-Fassung zeigt die Runtime zusätzlich kurze Gegenschnitte derselben Falle in anderen Laboren.

#### Der Expansionist
- **Distraktor-Genom für alle 2588 gen-Schritte** (zusammengefasst mit „Fallen rückwärts rechnen statt Fehlerarten raten“ des Umsetzers) – Jede typische falsche Antwort eines Generators bekommt eine Fallen-Signatur mit Fehlerart und Abstandsformel. Trifft Jeans Wert eine Signatur, kennt die Runtime den Fehler ohne Nachfrage und wählt die passende Kamera. Erklärt keine Mutation den Fehler, kommt er auf einen eigenen Stapel.
- Zu „Fallenfamilien quer durch alle Fächer“ und „Jean baut die Falle selbst“: siehe die zusammengefassten Einträge oben.

#### Der Außenstehende
- **Flugschreiber-Auswertung mit Käsescheiben-Modell** – Jeans PencilKit-Striche laufen im Zeitraffer bis zur Abzweigung ab. Jean bestimmt an drei Scheiben (Lesen, Begriff, Rechnen) das Loch, durch das der Fehler kam, und formuliert eine eigene „Sicherheitsempfehlung“.
- **Bewertungskurve wie in der Schach-Partieanalyse** – Mehrschrittige Lösungen (Herleitungen, Logikketten, Beweise) bekommen je Zeile einen Wert „noch auf Kurs“. Der steile Abfall markiert den Patzer, der später ab der Zeile davor neu vorgelegt wird.
- **Impfung: Die Falle wandert ins Nachbarfach** (nahe an den Fallenfamilien) – Ein benannter Fehler taucht abgeschwächt in einem anderen Kurs wieder auf, nach einem Impfplan mit wachsenden Abständen. Jeans eigene Empfehlung erscheint erst nach der Antwort als „Antikörper“.

#### Der Umsetzer
- **Geisterzustand: jedes Labor bekommt einen Zweitparameter** – Ein generischer Runtime-Parameter `ghost` zeichnet Jeans Zustand gestrichelt und mit „du“ beschriftet über den richtigen. Damit bekommt jedes parametrisierte Labor einen Videobeweis.
- **Eigener Satz als Vorwarnung mit Ablaufdatum** – Jeans Scribble-Satz „Meine Falle war …“ steht vor den nächsten zwei Aufgaben mit derselben Falle, die dritte kommt als Blindprobe. Nur die Hälfte der Fallen bekommt eine Vorwarnung, die andere Hälfte dient als Vergleichsgruppe und misst den Effekt.
- Zu „Fallen rückwärts rechnen statt Fehlerarten raten“: siehe Distraktor-Genom.

#### Hybride
- **Die App wettet auf deinen Fehler** (Umsetzer, Grundprinzipien-Denker) – Bei Aufgaben mit einer bekannten Mutation legt die App vor Jeans Eingabe verdeckt den erwarteten Fehlwert ab und deckt ihn nach dem Prüfen als Geisterzustand auf. Eine gewonnene Wette öffnet den Videobeweis. Die Bilanz „gewonnen/verloren“ je Falle misst den Lernerfolg direkt.
- **Nachbarfragen-Karte vor dem Rechnen** (Umsetzer, Querdenker, Grundprinzipien-Denker) – Eine Karte zeigt die gestellte Frage und ringsum die Nachbarfragen, auf einer davon liegt Jeans Antwort als Punkt. Solange eine Falle offen ist, wählt Jean vor dem Rechnen die formale Frage aus. Eine falsche Wahl zeigt einen Lese- oder Begriffsfehler, eine richtige Wahl mit falschem Ergebnis einen Rechenfehler.
- **Fallen-Operatoren: eine Grammatik für alle Fächer** (Umsetzer, Querdenker, Grundprinzipien-Denker) – Sechs fachfreie Operatoren mit Umkehrung führen Jeans falsche Antwort auf die Nachbarfrage zurück, die er tatsächlich beantwortet hat. Seine offenen Operatoren liefern die falschen Antwortoptionen für Mehrfachauswahl im Stil des TMUA, und zwar in allen Kursen.
- **Unfallschwerpunkt: Kreuzung umbauen statt Schild aufstellen** (Grundprinzipien-Denker, Querdenker, Umsetzer) – Die Bisektion findet den Knoten, die Geisterroute führt bis zur Nachbarfrage. Ab drei Unfällen an einem Knotentyp setzt die Runtime dort kursübergreifend einen Pflicht-Zwischenschritt ein und baut ihn nach fünf sauberen Durchläufen wieder ab.
- **Nachbarfrage aus dem Mutationskatalog, zuerst ohne Labor** (Umsetzer, Querdenker, Grundprinzipien-Denker) – Ein Skript rechnet das Fehlerprotokoll gegen fünf Mutationen nach und erzeugt daraus über Nacht reine Inhalts-Lektionen aus vorhandenen Schritttypen: erst Reproduktion, dann die Nachbarfrage mit einem Satzfeld. Ein Labor mit Geisterzustand wird erst gebaut, wenn eine Mutation häufig reproduziert wird.

### Was sich durchzieht

Fast alle Berater haben unabhängig voneinander denselben Gedanken: Die falsche Antwort wird rückwärts gerechnet, statt dass jemand nach der Fehlerart fragt oder sie rät. Ob Mutation, Distraktor-Signatur, Nachbarfrage oder Geisterzustand: Der Fehlwert selbst verrät, welche Frage Jean beantwortet hat. Ebenso unabhängig taucht zweierlei auf: Jeans eigener Satz oder seine eigene Falle als Wiederholungsmaterial (Querdenker, Expansionist, Außenstehender, Umsetzer) und die Fallenfamilie, die Kurse über ein gemeinsames Fehlermuster verbindet (Grundprinzipien-Denker, Expansionist, Außenstehender). Diese drei Stränge sind die robustesten Ansatzpunkte.

### Favorit: Fallen-Operatoren: eine Grammatik für alle Fächer

- **Worum es geht:** Fallen werden einmal fachfrei als Operatoren festgelegt: Grenze ±1, Komplement, Quantor tauschen, Umkehrung, Kehrwert, Einheit. Die Festlegung je Generator entfällt. Gibt Jean einen falschen Wert ein, wendet die Runtime die Operatoren auf die gestellte Aufgabe an und findet so die Nachbarfrage, die er tatsächlich beantwortet hat. Im Beispiel macht „Grenze +1“ aus P(X < 7) die Frage P(X ≤ 7) mit 0,7723. Diese Nachbarfrage ist der Laborzustand des Videobeweises. Sie liegt als gestrichelter, mit „du“ beschrifteter Geisterzustand über dem richtigen, und Jean kreist mit dem Pencil das unterscheidende Zeichen ein und benennt es in einem Satz. Weil derselbe Operator in Stochastik, Analysis, Physik, TMUA-Logik und Uni-Beweisen gilt, kommt die Wiederholung aus anderen Kursen. In Kurztests und Klausuren auf Zeit werden Jeans offene Operatoren zu den falschen Antwortoptionen.
- **Warum dieser:** Er beantwortet die meisten offenen Punkte des Boards auf einmal. Welche Aufgaben einen Videobeweis bekommen, entscheidet die Frage, ob ein Operator den Fehlwert erklärt. Der Operator bestimmt die Fehlerart, und die Verbindung zwischen den Kursen entsteht ohne Vault. Damit trifft er Ziel 1 (Wissen verknüpfen) und Ziel 2 (TMUA als Mehrfachauswahl, Abitur, Uni) zugleich. Originell ist, dass Jeans Fehlergeschichte nicht archiviert, sondern zum Prüfungsgenerator gegen ihn selbst wird. Das Erfolgskriterium lässt sich direkt messen: Seltenere Wiederkehr heißt, dass Jean seine eigenen Distraktoren seltener wählt.
- **Umsetzungsskizze:**
  1. In lw.js ein Modul `fallen.js` mit den sechs Operatoren und ihren Umkehrungen anlegen. gen-Schritte geben im Feld `fallen` an, welche Operatoren auf sie anwendbar sind. Bei einer falschen Eingabe prüft die Runtime alle anwendbaren Operatoren innerhalb einer Toleranz. Fehler ohne Treffer kommen auf einen eigenen Stapel, aus dem später neue Operatoren entstehen.
  2. Den Videobeweis als Runtime-Zustand bauen: Das Labor erhält den Parameter `ghost` mit der Nachbarfrage. Am iPad steht in einer geteilten Ansicht links die gestellte Frage neben der Nachbarfrage, rechts das Labor mit Kamerawechsel. Liquid Glass bleibt auf der Werkzeugleiste. Der Unterschied ist zusätzlich zur Farbe immer über Strichart und Beschriftung erkennbar. Danach kreist Jean das unterscheidende Zeichen ein und schreibt per Scribble einen Satz. Der Satz wird an der Kennung des Operators gespeichert und kann wahlweise als Abfrage-Callout in die Vault-Notiz übernommen werden.
  3. Die Wiederholung über Kurse verteilen: Ein offener Operator bringt in den Tagesmix gen-Aufgaben aus anderen Kursen, auf die er ebenfalls anwendbar ist. Die App legt dabei verdeckt den erwarteten Fehlwert als Wette ab (Hybrid „Die App wettet auf deinen Fehler“) und zeigt nach dem Prüfen die Bilanz je Operator in der Ampel.
  4. Den Prüfungsmodus anbinden: In Kurztest und TMUA-Papers spielt die App gen-Aufgaben als Mehrfachauswahl aus, deren falsche Optionen Jeans offene Operatoren sind. Vor einer Klausur auf Zeit zeigt ein ruhiger Fallenradar, welche offenen Operatoren das Paper anspricht. Ein Operator gilt als geschlossen, wenn Jean ihn in mindestens zwei Kursen dreimal nacheinander umgeht.
  5. Erst danach den Swift-Teil bauen: eine Zeile „Videobeweis“ im Fehlerprotokoll, die die Lektion über `lernwerk://` mit den Parametern der falschen Aufgabe öffnet.
- **Größte offene Frage:** Welcher Anteil der Einträge im Fehlerprotokoll lässt sich durch sechs fachfreie Operatoren tatsächlich erklären, und wie verteilt sich dieser Anteil auf die Kurse, besonders auf die Uni-Beweise, in denen es keinen Zahlenwert gibt?

### Erster Schritt

Ein lokales Node-Skript schreiben, das den aktuellen Export des Fehlerprotokolls einliest und die Einträge aus den Generatoren für Binomialverteilung, Ableitung und TMUA-Logik nachrechnet. Für jeden Eintrag wendet es auf die gespeicherten Aufgabenparameter die sechs Operatoren an und zählt, wie oft ein Operator Jeans falschen Wert exakt trifft. Das Ergebnis ist eine Tabelle mit Trefferquote je Operator und Kurs. Sie entscheidet, mit welchen Operatoren und welchem Labor der Videobeweis beginnt.

### Vorschläge der Berater

#### Der Querdenker

**Titel:** Deine Antwort stimmt, nur für eine andere Frage

**Kern:** Der Videobeweis zeigt zuerst nicht die richtige Lösung. Er baut die Aufgabe, für die Jeans falsche Antwort richtig wäre: 0,7723 ist korrekt für P(X ≤ 7), und das Labor stellt diese Nachbarfrage neben die gestellte. Jean kreist mit dem Pencil das eine Zeichen ein, in dem sich beide Fragen unterscheiden („<“ gegen „≤“), und schreibt einen Satz dazu. Nach demselben Muster wird in Analysis die falsche Ableitung zur richtigen Ableitung einer anderen Funktion, in Physik die falsche Zahl zur Antwort mit vertauschter Größe und in der TMUA-Logik zur Umkehrung der Aussage.

**Was daran neu ist:** Die Einsicht ist der Unterschied zwischen zwei Fragen, nicht zwischen zwei Zahlen.

**Erster Schritt:** Im Verteilungslabor einen Zustand „Nachbarfrage“ ergänzen, der aus Jeans Wert die passende Grenze und Ungleichung rückwärts sucht.

**Titel:** Fehler auf Bestellung

**Kern:** Zwei Tage später verlangt die Wiederholung zuerst den Fehler mit Absicht: „Rechne so, dass 0,7723 herauskommt, und dann richtig.“ Wenn Jean den Fehler gezielt erzeugen kann, beherrscht er die Grenze. Gelingt ihm das nicht, war es kein Begriffsfehler, sondern ein Fehler beim Lesen oder Rechnen. Die Fehlerart wird also weder abgefragt noch geraten, sondern daran gemessen, ob sich der Fehler wiederholen lässt, und die Ampel richtet sich nach diesem Test.

**Was daran neu ist:** Ob ein Fehler aus dem Rechnen, dem Lesen oder dem Begriff kommt, zeigt sich daran, ob Jean ihn auf Kommando wiederholen kann.

**Erster Schritt:** In lw.js einen Schritttyp „Doppelantwort“ anlegen, der zwei Eingaben verlangt: erst die absichtlich falsche, dann die richtige.

**Titel:** Jean stellt die Falle selbst

**Kern:** Nach dem Videobeweis schreibt Jean mit dem Pencil eine neue Aufgabe, in der sein Fehler als Köder steckt, dazu einen Warnsatz in eigenen Worten. Die App mischt sie Wochen später ohne Kennzeichnung in Tagesmix, Kurztest oder Klausur auf Zeit. Tappt er hinein, sieht er zuerst seinen eigenen Warnsatz statt der Erklärung der App. Löst er sie sicher, wandert die Falle mit neuen Zahlen in die Labor-Fälle. Der Warnsatz kann als Abfrage-Callout in die Vault-Notiz übernommen werden, muss es aber nicht.

**Was daran neu ist:** Jean wird vom Opfer der Falle zu ihrem Autor, und die Rückmeldung in der Wiederholung kommt von ihm selbst.

**Erster Schritt:** Am Ende des Videobeweises ein Notizblatt-Feld „Deine Falle“ mit Aufgabe, Köderantwort und Warnsatz anlegen und die Falle im Tagesmix als verdeckte Karte ausspielen.

#### Der Grundprinzipien-Denker

**Titel:** Bisektion des eigenen Lösungswegs

**Kern:** Im Grunde braucht Jean nicht den Vergleich zweier Endergebnisse. Er braucht die erste Stelle, an der sein Weg den richtigen verlässt. Jeder gen-Schritt bekommt deshalb benannte Zwischenstände als Knoten, etwa „Ereignis übersetzt“, „Grenze k“, „Summe“. Der Videobeweis fragt Jean zuerst nach seinem Wert an der Mitte des Weges, danach je nach Antwort nach der vorderen oder der hinteren Hälfte. Nach höchstens drei Fragen leuchtet genau ein Knoten auf. Nur dort öffnet sich das Labor mit seinen Zahlen. Am iPad trägt Jean jeden Zwischenwert mit dem Pencil in die Knotenleiste ein.

**Was daran neu ist:** Die Fehlersuche aus der Softwareentwicklung (wie bei git bisect) wird auf einen Rechenweg übertragen, und die Fehlerart ergibt sich aus der Art des Knotens: Lese-, Begriffs- oder Rechenknoten.

**Erster Schritt:** Für die Binomial-gen-Schritte im Schema ein Feld `knoten` mit drei typisierten Zwischenständen ergänzen.

**Titel:** Erst reproduzieren, dann erklären

**Kern:** Ein Fehler, den Jean nur einmal macht, ist ein Ausrutscher. Ein Fehler, der sich wiederholt, ist eine falsche Überzeugung, und nur sie lohnt ein Labor. Deshalb legt das Fehlerprotokoll die falsche Aufgabe am nächsten Tag noch einmal unverändert vor, ohne Hinweis. Ist sie dann richtig, gilt der Fehler als Rechenfehler und landet in der normalen Wiederholung. Wiederholt Jean dieselbe falsche Antwort, gilt der Fehler als reproduziert, und erst dann öffnet sich der Videobeweis.

**Was daran neu ist:** Ob und wann der Videobeweis kommt, entscheidet ein zweiter Anlauf. Es entscheidet weder ein Fehlerkatalog noch Jeans eigene Einschätzung.

**Erster Schritt:** Im Fehlerprotokoll ein Feld für den Status „reproduziert“ anlegen und die Wiederholungsaufgabe in den Tagesmix des Folgetags einplanen.

**Titel:** Fallenfamilien über Fächergrenzen

**Kern:** Nach dem Videobeweis rechnet Jean nichts neu. Er gibt der Falle in einem Satz einen Namen, etwa „Rand gehört nicht dazu“. Dann bekommt er sechs Aufgabentexte aus verschiedenen Kursen und sortiert nur: Welche enthalten dieselbe Falle? Zur Auswahl stehen zum Beispiel offene Intervalle in der Analysis, „mindestens“ in der TMUA-Logik, ein Messbereich in der Physik und Grenzwerte bei Folgen. Jeans Name für die Falle wird zur Vorderseite einer Karte. Spätere Fehler mit derselben Fallenart hängen sich an diese Familie.

**Was daran neu ist:** Trainiert wird das Erkennen der Falle im Aufgabentext ohne Rechnen, und Jeans eigener Name für die Falle verbindet Kurse, die bisher getrennt laufen.

**Erster Schritt:** Zwanzig Aufgaben aus vier Kursen mit dem Feld `falle: randzugehoerigkeit` markieren und daraus das Sortier-Widget bauen.

#### Der Expansionist

**Titel:** Fallenfamilien quer durch alle Fächer

**Kern:** Jeder Videobeweis endet nicht bei der einen Aufgabe. Er zeigt zusätzlich, wo dieselbe Denkfalle in anderen Fächern auftritt. Ein Beispiel: Die Grenzverschiebung bei P(X < 7) ist strukturell dieselbe Falle wie der Zaunpfahlfehler bei Intervallen, der Indexversatz im Induktionsbeweis (Analysis I), die strikte Ungleichung in TMUA-Logik und die Zählung von Halbwertszeiten in Physik. Die Runtime spielt für jede Verwandte einen dreisekündigen Gegenschnitt im jeweiligen Labor ab. Danach gibt Jean der Familie einen eigenen Namen, und daraus wird eine Formelkarte.

**Was daran neu ist:** Ein einzelner Fehler wird zum Knoten im Wissensnetz, der die getrennten Kurse über ein gemeinsames Fehlermuster verbindet.

**Erster Schritt:** Die Familie „Grenze inklusiv/exklusiv“ in fünf vorhandenen Laboren mit einer gemeinsamen Fallen-ID verknüpfen.

**Titel:** Distraktor-Genom für alle 2588 gen-Schritte

**Kern:** Jede falsche Antwort, die ein gen-Schritt erzeugen kann, bekommt eine Fallen-Signatur. Die Signatur hält die Fehlerart fest (Rechnen, Lesen, Begriff), dazu die verletzte Invariante und die Formel, aus der sich der Abstand zur richtigen Antwort ergibt. Gibt Jean genau diesen Wert ein, weiß die Runtime ohne Nachfrage, welcher Fehler passiert ist. Sie öffnet den Videobeweis mit der passenden Kamera: Beim Lesefehler ist der Aufgabentext markiert, beim Rechenfehler der Rechenschritt, beim Begriffsfehler das Modell. So entsteht kein Handbau je Aufgabe, sondern Abdeckung über die ganze App.

**Was daran neu ist:** Der Videobeweis entsteht als Nebenprodukt der Aufgabengeneratoren und muss nicht für jede Aufgabe eigens geschrieben werden.

**Erster Schritt:** Die zehn häufigsten Einträge im Fehlerprotokoll rückwärts auf ihre gen-Vorlagen abbilden und dort das Feld `falle` ergänzen.

**Titel:** Jean baut die Falle selbst

**Kern:** Ist die Abweichung sichtbar, markiert Jean mit dem Pencil die Stelle im Labor, an der sein Weg abzweigte, und schreibt den Satz dazu, der ihn gerettet hätte. Danach stellt er die Regler so ein, dass eine neue Aufgabe genau diese Falle enthält. Diese selbst gebaute Aufgabe kommt als Köder in den Tagesmix, in Kurztests und in Klausuren auf Zeit, verteilt über Wochen. Zusätzlich führt jede Falle eine Rückfallquote, und vor einer Abitur-, TMUA- oder Uni-Klausur gewichtet die App die Simulation nach den offenen Fallen.

**Was daran neu ist:** Aus dem, der den Fehler gemacht hat, wird der Autor von Prüfungsaufgaben gegen sich selbst. Die Prüfungsvorbereitung richtet sich danach, welche Fallen noch offen sind.

**Erster Schritt:** Im Verteilungslabor einen Modus „Falle stellen“ bauen, der Jeans Reglerstand und seinen Pencil-Satz als neue Wiederholungskarte speichert.

#### Der Außenstehende

**Titel:** Flugschreiber-Auswertung mit Käsescheiben-Modell

**Kern:** Die Analogie stammt aus der Flugunfalluntersuchung: Der Videobeweis spielt zuerst Jeans eigene Pencil-Striche vom Notizblatt im Zeitraffer ab und hält an der Stelle an, an der sein Rechenweg von der richtigen Lösung abzweigt. Darunter liegen drei Scheiben nach Reasons Schweizer-Käse-Modell: Lesen, Begriff und Rechnen. Jean tippt an, durch welches Loch der Fehler gerutscht ist. Wie ein Untersuchungsbericht endet die Auswertung mit einer „Sicherheitsempfehlung“ in einem Satz, die Jean selbst formuliert.

**Was daran neu ist:** Gezeigt wird nicht nur das Ergebnis, sondern Jeans eigener Weg als Zeitleiste, und er bestimmt die Fehlerart selbst.

**Erster Schritt:** Beim Prüfen eines Schritts die PencilKit-Striche mit Zeitstempel sichern und sie an den Eintrag im Fehlerprotokoll hängen.

---

**Titel:** Bewertungskurve wie in der Schach-Partieanalyse

**Kern:** Die Analogie stammt aus der Schach-Engine: Jede Zeile einer mehrschrittigen Lösung bekommt einen Balken für „noch auf Kurs“. Solche Lösungen gibt es bei Kurvendiskussionen, Physik-Herleitungen, TMUA-Logikketten und Uni-Beweisen. Im Videobeweis erscheint das als Kurve, deren steiler Abfall den „Patzer“ markiert. Dort öffnet sich das Labor mit Jeans Zahlen. Wie beim Taktiktraining aus eigenen Partien wird der Patzer anschließend als kurze Stellung wieder vorgelegt, und zwar genau ab der Zeile davor.

**Was daran neu ist:** Auch Beweise und Herleitungen ohne einzelnen Zahlenwert bekommen damit einen genauen Ort, an dem der Fehler sitzt.

**Erster Schritt:** Die Schritttypen proof und rubric um eine Markierung „Zeile kippt hier“ ergänzen und den ersten Abfall in der Kurve anzeigen.

---

**Titel:** Impfung: Die Falle wandert ins Nachbarfach

**Kern:** Die Analogie stammt aus der Immunologie: Ein erkannter Fehler bekommt einen Namen als „Erreger“, etwa „Ungleichung verschoben“. Der Erreger taucht dann abgeschwächt in einem anderen Kurs wieder auf, zum Beispiel als echte Grenze beim Gefälle in der Analysis, als Messbereich in der Physik oder als Quantor in der TMUA-Logik. Erst nach Jeans Antwort zeigt die App seine eigene Sicherheitsempfehlung als „Antikörper“. Die Auffrischungen folgen einem Impfplan, der immer größere Abstände lässt.

**Was daran neu ist:** Aus einem Fehler wird eine Verbindung zwischen Fächern, ohne dass der Vault nötig ist.

**Erster Schritt:** Ein kleines Verzeichnis von Fallen-Namen anlegen und zwanzig bestehende gen-Schritte aus mindestens drei Kursen damit markieren.

#### Der Umsetzer

**Titel:** Geisterzustand: jedes Labor bekommt einen Zweitparameter
**Kern:** Die Runtime erhält einen einzigen generischen Parameter `ghost`, statt dass für jedes Fach ein eigener Videobeweis gebaut wird. Jedes Labor, das seinen Zustand aus Parametern aufbaut, zeichnet zusätzlich den Zustand mit Jeans Eingabe. Dieser zweite Zustand liegt gestrichelt über dem richtigen und trägt die Beschriftung „du“. Wo sich beide trennen, liegt die Abweichung, ob als Grenzlinie, Tangente, Feldlinie oder Titrationskurve. Damit ist auch geklärt, welche Labore einen Videobeweis bekommen: alle, die schon parametrisiert sind.
**Was daran neu ist:** Der Videobeweis wird eine Eigenschaft der Runtime und kein Feature einzelner Labore.
**Erster Schritt:** Am Montag die drei Labore mit den meisten Einträgen im Fehlerprotokoll auswählen und dort `ghost` als gestrichelte zweite Ebene mit Textlabel einbauen, ohne Swift-Build.

**Titel:** Fallen rückwärts rechnen statt Fehlerarten raten
**Kern:** Jeder gen-Generator bekommt eine kurze Liste typischer Fallen-Mutationen: Grenze um eins verschoben, p und 1−p vertauscht, Vorzeichen, Einheit, vertauschte Quantoren. Trifft Jeans falsche Zahl genau eine Mutation, kennt die App die Falle, ohne ihn zu fragen. Die Fehlerart (Lesen, Rechnen, Begriff) ergibt sich dann aus der Mutation selbst. Fehler, die keine Mutation erklärt, kommen auf einen eigenen Stapel, aus dem neue Mutationen entstehen.
**Was daran neu ist:** Die Diagnose entsteht durch Nachrechnen der falschen Antwort, nicht durch Selbsteinschätzung oder KI.
**Erster Schritt:** Ein Skript läuft über das vorhandene Fehlerprotokoll und zählt, wie viele Einträge fünf Mutationen der häufigsten Generatoren für Binomialverteilung und Ableitung schon erklären.

**Titel:** Eigener Satz als Vorwarnung mit Ablaufdatum
**Kern:** Nach dem Videobeweis schreibt Jean mit dem Pencil einen Satz „Meine Falle war …“. Scribble wandelt die Handschrift dabei direkt in Text um, und der Satz wird an die Kennung der Mutation gehängt. Vor den nächsten zwei Aufgaben mit derselben Falle steht dieser Satz als ruhige Zeile über der Aufgabe. Die dritte Aufgabe kommt ohne ihn, als Blindprobe. Vorwarnungen bekommt nur die Hälfte der Fallen, die andere Hälfte dient als Vergleichsgruppe. Nach drei Wochen zeigt sich so, ob die Fehler seltener wiederkehren.
**Was daran neu ist:** Jeans eigene Formulierung wird zum Werkzeug, das sich nach zwei Einsätzen selbst abbaut und das Erfolgskriterium gleich mitmisst.
**Erster Schritt:** Im Videobeweis ein Textfeld in der Runtime anlegen, das Scribble am iPad ohne neuen Build annimmt, und die Vorwarnzeile als Schritt vor gen einblenden.

### Hybride aus der Kreuzbefruchtung

Zuordnung der Sets: Set A = Der Expansionist; Set B = Der Umsetzer; Set C = Der Querdenker; Set D = Der Außenstehende; Set E = Der Grundprinzipien-Denker

#### Hybrid von Der Querdenker

**Titel:** Die App wettet auf deinen Fehler

**Kombiniert:** B2 + B1 + E2

**Kern:** Die App erklärt den Fehler nicht hinterher, sie sagt ihn voraus. Enthält eine spätere gen-Aufgabe eine Mutation aus Jeans Fehlerprotokoll, legt die Runtime vor seiner Eingabe verdeckt eine Wette ab, etwa „0,7723“. Nach dem Prüfen deckt das Labor die Wette als gestrichelten Geisterzustand auf. Trifft sie, gilt die Falle als reproduziert, und der Videobeweis öffnet sich. Verliert sie, schreibt Jean mit dem Pencil einen Satz dazu, woran er die Falle diesmal erkannt hat. Je Falle zählt eine Zeile die Wetten der App, etwa „3 gewonnen, 7 verloren“.

**Was durch die Kombination neu entsteht:** Die App wird zum Gegenspieler mit einer falschen Erwartung, und das Erfolgskriterium lässt sich direkt ablesen, weil die App immer seltener richtig wettet.

**Erster Schritt:** Im Binomial-Generator die Mutation „Grenze um eins verschoben“ als verdeckten Wettwert speichern und nach dem Prüfen als gestrichelte Grenzlinie „Wette der App“ zeigen.

#### Hybrid von Der Grundprinzipien-Denker

**Titel:** Nachbarfragen-Karte vor dem Rechnen

**Kombiniert:** B2 + C1 + E1

**Kern:** Die App rechnet jede Fallen-Mutation eines gen-Generators zurück in die Nachbarfrage, für die Jeans falscher Wert richtig wäre, etwa P(X ≤ 7), P(X > 7) oder die Frage mit vertauschtem p. Der Videobeweis zeigt eine kleine Karte: in der Mitte die gestellte Frage, rundherum die Nachbarfragen, und Jeans Antwort als Punkt auf einer davon. Jede Verbindungslinie trägt das Zeichen, das die beiden Fragen unterscheidet, und dieses benennt Jean mit dem Pencil. Solange eine Falle offen ist, beginnen spätere Aufgaben mit einem Halt von 10 Sekunden, und zwar vor dem Rechnen: Jean wählt auf der Karte die formale Frage aus. Nach drei richtigen Wahlen fällt der Halt weg.

**Was durch die Kombination neu entsteht:** Der Fehler wird dort abgefangen, wo er entsteht, beim Übersetzen des Textes in das Modell. Dieselbe Wahl ordnet ihn auch zu: Eine falsche Wahl zeigt einen Lese- oder Begriffsfehler, eine richtige Wahl mit falschem Ergebnis einen Rechenfehler.

**Erster Schritt:** Für den Binomial-Generator fünf Mutationen als Nachbarfragen formulieren und sie im Verteilungslabor als Karte mit Jeans Punkt zeichnen.

#### Hybrid von Der Expansionist

**Titel:** Fallen-Operatoren: eine Grammatik für alle Fächer
**Kombiniert:** B2 + C1 + E3
**Kern:** Fallen werden nicht je Generator festgelegt, sondern einmal als fachfreie Operatoren: Grenze ±1, Komplement, Quantor tauschen, Umkehrung, Kehrwert, Einheit. Die Runtime wendet auf Jeans falsche Antwort den passenden umgekehrten Operator an und zeigt die Nachbarfrage, die er tatsächlich beantwortet hat. Derselbe Operator gilt in Stochastik, Analysis, Physik und TMUA-Logik. Daraus entsteht ein persönlicher Prüfungsgenerator: Jede gen-Aufgabe aus jedem Kurs lässt sich als Mehrfachauswahl wie im TMUA ausspielen. Ihre falschen Antwortoptionen sind genau Jeans eigene offene Operatoren. Vor jeder Klausur auf Zeit zeigt ein Fallenradar, welche dieser Operatoren das Paper prüft.
**Was durch die Kombination neu entsteht:** Jeans Fehlergeschichte ist dann kein Archiv mehr, sondern liefert die falschen Antwortoptionen für Prüfungen in allen Fächern.
**Erster Schritt:** In lw.js ein Modul `fallen.js` mit sechs Operatoren und ihren Umkehrungen anlegen und es an den Generatoren für Binomialverteilung, Ableitung und TMUA-Logik testen.

#### Hybrid von Der Außenstehende

**Titel:** Unfallschwerpunkt: Kreuzung umbauen statt Schild aufstellen

**Kombiniert:** E1 + C1 + B1

**Kern:** Die Analogie stammt aus der Verkehrsplanung. Wo sich Unfälle häufen, stellt man kein Warnschild auf, sondern baut die Kreuzung um. Die Bisektion (E1) findet den Knoten, an dem Jeans Weg abzweigt. Das Labor führt seinen Weg als Geisterroute (B1) weiter bis zu dem Ziel, an dem er tatsächlich ankommt, also bis zur Nachbarfrage (C1). Jeder Knotentyp zählt seine Unfälle über alle Kurse hinweg. Ab drei Abzweigungen setzt die Runtime an diesem Knoten in allen gen-Schritten einen Pflicht-Zwischenschritt ein, etwa „Schreibe zuerst die Grenze als k ≤ …“. Nach fünf sauberen Durchfahrten baut sie ihn wieder ab.

**Was durch die Kombination neu entsteht:** Die Wiederholung ändert an der Gefahrenstelle die Aufgabe selbst, kursübergreifend und auf Zeit, statt Jean nur zu erinnern.

**Erster Schritt:** Im Binomial-gen-Schema das Feld `knoten` um einen Unfallzähler ergänzen und für den Knotentyp „Grenze“ einen einblendbaren Pflicht-Zwischenschritt bauen.

#### Hybrid von Der Umsetzer

**Titel:** Nachbarfrage aus dem Mutationskatalog, zuerst ohne Labor

**Kombiniert:** B2 + C1 + E2

**Kern:** Ein Skript rechnet jeden Eintrag im Fehlerprotokoll gegen fünf Mutationen nach: Grenze um eins verschoben, p mit 1−p vertauscht, Vorzeichen, Einheit, Quantor. Trifft eine Mutation, erzeugt das Skript über Nacht eine reine Inhalts-Lektion, die nur vorhandene Schritttypen nutzt. Zuerst kommt die unveränderte Aufgabe ohne Hinweis, als Reproduktion. Wiederholt Jean dieselbe falsche Zahl, folgt die Nachbarfrage, für die seine Zahl richtig wäre, mit einem Feld für den einen Satz, der beide Fragen unterscheidet. Gebaut wird das Labor mit Geisterzustand erst, wenn eine Mutation in zwei Wochen mindestens fünfmal reproduziert wurde.

**Was durch die Kombination neu entsteht:** Der Videobeweis startet als Inhalt, der per OTA kommt, ohne neuen Runtime-Code, und welches Labor zuerst Aufwand verdient, entscheiden die Daten.

**Erster Schritt:** Am Montag das Mutationsskript über das Fehlerprotokoll laufen lassen und die ersten drei Treffer als JSON-Lektion in den Tagesmix vom Dienstag legen.

## Bücher

### Briefing

Thema dieser Sitzung: Bücher in Lernwerk.
Frage: Wie werden die Kapitel der Leseliste so erläutert und illustriert, dass Jean die Kernthemen je Kapitel versteht, mit seinen Fächern verknüpft und für Prüfungen nutzen kann, im Rahmen der gewählten Formen Randspalten und Streitfrage?
Erfolgskriterium: Nach einem Kapitel kann Jean dessen Kernthemen erklären, an einer Abbildung oder einem Modell zeigen und mit einer Fachlektion oder einem anderen Buch in Beziehung setzen.
Stand: Die Leseliste hat 15 Bücher und 157 Kapitel-Lektionen mit Auswahlfragen, in eigenen Worten geschrieben (u. a. Lords of Finance von Ahamed, How Democracies Die von Levitsky und Ziblatt, Why Nations Fail, Wealth of Nations, Heilbroner). In der App gescannte Bücher landen als Karte im Vault, Lesenotizen pflegt die App.
Board Randspalten (gewählt): Kapiteltext mit Randmarken links (Fachlektionen in Fachfarbe) und rechts (andere Bücher: stützt, widerspricht); Tippen öffnet den Rand als Sheet mittlerer Höhe mit den Segmenten Innen, Außen, Fuß; der Fuß hält Vault-Notizen und Lesegedanken. Beispiel Lords of Finance, Themenblock 4 „Dawes-Plan, Boom und Börsencrash“ mit Friedman (stützt), Tooze (Gegenbild), Krugman (erweitert) und einem Pro-und-Contra-Paar für Ethik und Geschichte.
Board Streitfrage (gewählt): Q2 Geschichte „Warum scheiterte die Weimarer Republik?“; Autoren als Karten auf einer Achse von „Wirtschaftskrise“ bis „Versagen der Eliten“ (Ahamed, Levitsky/Ziblatt), die eigene Position als Regler, danach ein Urteil mit hessischem Operator („Beurteilen Sie“) und Vergleich mit dem Erwartungshorizont.
Offen: wie Erläuterung und Illustration der Kernthemen je Kapitel in den Vordergrund kommen (Abbildungen, Modelle, Zeitleisten, Karten, Diagramme), wie Randspalten am iPad als echte Ränder wirken, was der Pencil dabei tut, wie Streitfragen über die Weimar-Frage hinaus entstehen und wie Bücher und Fachkurse sich gegenseitig aufrufen.

### Ergebnis des Vorsitzes

### Ideenkatalog

#### Der Querdenker
- **Kapitel im Negativ: erst der Rand** – Das Kapitel öffnet sich nur mit seinen Rändern und einer leeren Abbildungsfläche. Jean erschließt daraus das Kernthema, skizziert es mit dem Pencil, und erst danach erscheinen Text und Referenzabbildung über seiner Skizze. (verwandt mit „Kapitelskizze erst aus dem Gedächtnis zeichnen“ des Umsetzers)
- **Die eigene Skizze bekommt fremde Ränder** – Jean zeichnet das Modell des Kapitels, die Autoren bestätigen, streichen oder ergänzen einzelne Pfeile, und wo zwei Bücher dasselbe Element gegensätzlich markieren, entsteht automatisch eine Streitfrage. (fast identisch mit „Kapitel als Schaltplan“ des Grundprinzipien-Denkers, hier zusammengefasst)
- **Kapitel als Materialanhang einer Klausur** – Die Abbildungen des Kapitels werden zu den Materialien M1 bis M3 einer Aufgabe mit Teilaufgaben aus zwei Prüfungsfächern.

#### Der Grundprinzipien-Denker
- **Kapitel als Schaltplan mit gemeinsamem Vokabular** – Jedes Kapitel wird auf seinen behaupteten Mechanismus aus Knoten und Pfeilen mit Vorzeichen reduziert, alle Bücher nutzen dasselbe Knotenvokabular, und entgegengesetzte Pfeile erzeugen Streitfragen. (siehe Zusammenfassung oben beim Querdenker)
- **Drei Abbildungen nach den Anforderungsbereichen** – Jedes Kapitel bekommt eine Zeitleiste (AFB I), ein bedienbares Wirkungsmodell (AFB II) und eine Achse mit Autorenpositionen (AFB III), abgeleitet aus einem Erwartungshorizont.
- **Gemeinsame Größe als Brücke** – Jedes Kapitel wird an eine messbare Größe mit echter Datenreihe gebunden, und ein Register der Größen lässt Buch und Fachlektion einander in beide Richtungen aufrufen.

#### Der Expansionist
- **Mechanismen-Atlas: Kernthemen als aufrufbare Modelle** – Kernthemen werden zu adressierbaren Modellkarten (Schritttyp `kern`), die Kapitel und Fachlektionen gleichermaßen über eine ID einbinden.
- **Der Rand als eine gemeinsame Zeitachse** – Am iPad ist der linke Rand eine buchübergreifende Zeitleiste, die mitscrollt, mit jedem Kapitel dichter wird und Pencil-Verbindungen zwischen Büchern aufnimmt.
- **Grundachsen-Fabrik für Streitfragen in zwei Sprachen** – Sechs feste Grundachsen (etwa Markt gegen Staat) ordnen alle Autoren ein, große Abstände erzeugen Streitfragen mit hessischem Operator, bei englischen Büchern zusätzlich auf Englisch. (verwandt mit „Kreuzpeilung“)

#### Der Außenstehende
- **Anatomie-Atlas mit Deckfolien je Kapitel** – Eine Grundabbildung je Kapitel, über die sich Fachlektionen und Autoren als schaltbare Folien legen, dazu eine eigene Pencil-Folie für Jean.
- **Sammelalbum mit leeren Feldern im Fachkurs** – Fachlektionen enthalten beschriftete Leerfelder, die nur durch erklärte Abbildungen aus Buchkapiteln gefüllt werden, sodass Lücken den Weg zum Buch zeigen.
- **Kreuzpeilung: Streitfragen aus dem Fehlerdreieck** – Drei Randmarken zum selben Kernthema bilden ein Fehlerdreieck, dessen Größe die Umstrittenheit zeigt, und Jean setzt seinen Standort darin und begründet ihn.

#### Der Umsetzer
- **Kapitelskizze erst aus dem Gedächtnis zeichnen** – Jede Kapitel-Lektion endet mit einer Pencil-Skizze des Kernmodells, über die sich danach die Referenzanimation legt; fehlende Glieder landen per rubric im Fehlerprotokoll. (verwandt mit „Kapitel im Negativ“)
- **Leihschritt aus der Fachlektion** – Eine linke Randmarke holt einen vorhandenen anim- oder widget-Schritt aus einer Fachlektion mit den Zahlen des Buchs in das Kapitel, mit Rückverweis in der Fachlektion.
- **Distraktor wird Autor** – Falsche Optionen der vorhandenen Auswahlfragen werden echten Gegenpositionen zugeordnet, und wiederholte Fehlgriffe schlagen neue Streitfragen vor.

#### Hybride
- **Jean als sechzehnter Autor im Rand** (Der Umsetzer + Der Grundprinzipien-Denker + Der Expansionist) – Jean prüft eine Zahlenbehauptung des Autors mit einem Leihschritt nach, setzt selbst eine begründete Randmarke und wird damit als Autorenkarte auf den Grundachsen neben Tooze und Friedman geführt.
- **Formenkasten: Welche Mathematik trägt das Kapitel?** (Der Umsetzer + Der Grundprinzipien-Denker + Der Expansionist) – Jean ordnet jedes Kapitel einer von acht mathematischen Formen zu (Rückkopplung, Schwelle, Kaskade usw.), setzt die Buchzahlen in einen geliehenen Schritt ein, und die Form dient zugleich als Register für Mathelektionen.
- **Größengraph als gemeinsame Quelle aller Ausgaben** (Der Expansionist + Der Grundprinzipien-Denker + Der Querdenker) – Ein einziger Graph aus Messgrößen und Mechanismen erzeugt Abbildung, Randmarken, Einschub in der Fachlektion und Materialblatt aus demselben Datensatz.
- **Fieberkurve mit Visite: Autoren stellen Differentialdiagnosen** (Der Grundprinzipien-Denker + Der Außenstehende + Der Umsetzer) – Jean skizziert die Datenreihe des Kapitels, die Autoren heften ihre Diagnosen an bestimmte Knicke, und die Streitfrage endet mit dem Befund, der zwischen zwei Diagnosen entscheidet, nachgeprüft mit einem geliehenen Rechen- oder Testschritt.
- **Geliehene Kurve im Halbversuch, erst kopieren** (Der Umsetzer, zwei eigene Ideen + Der Grundprinzipien-Denker) – Drei von sechs Kapiteln bekommen einen kopierten und umparametrierten Fachschritt, und nach sieben Tagen zeigt ein Abruf im Tagesmix, ob sich die Runtime-Arbeit lohnt.

### Was sich durchzieht
Drei Richtungen tauchen unabhängig bei fast allen Beratern auf. Erstens soll Jean das Kernmodell zuerst selbst mit dem Pencil zeichnen, bevor die Referenzabbildung darübergelegt wird; die Abbildung wird so vom Erklärmittel zum Prüfstein. Zweitens sollen Streitfragen nicht mehr einzeln redaktionell geschrieben werden, sondern dort entstehen, wo Autoren an derselben Stelle widersprechen, also aus widersprüchlichen Pfeilen, Achsenabständen, Peilungen oder Fehlgriffen. Drittens ist eine gemeinsame messbare Größe beziehungsweise ein aus der Fachlektion geliehener Schritt die tragfähigste Brücke zwischen Buch und Kurs; diese Idee steckt in allen fünf Hybriden.

### Favorit: Fieberkurve mit Visite: Autoren stellen Differentialdiagnosen

- **Worum es geht:** Jedes geeignete Kapitel hängt an einer echten Datenreihe, etwa den Großhandelspreisen 1919 bis 1924. Jean skizziert den Verlauf zuerst aus dem Gedächtnis mit dem Pencil direkt in das Diagramm; danach legt die Runtime die echte Reihe darüber und markiert, wo seine Skizze abweicht. Im rechten Rand erscheinen die Autoren als Randmarken, jede an einen bestimmten Knick der Kurve geheftet, mit ihrer Diagnose (stützt, widerspricht, erweitert). Die Streitfrage endet nicht mit einer Meinung, sondern mit der Aufgabe, den Befund zu benennen, der zwischen zwei Diagnosen entscheidet, etwa: Stiegen Wechselkurs und Preise vor oder nach der Ausweitung der Geldmenge? Diesen Befund prüft Jean mit einem Schritt, der aus einer Mathe- oder Stochastiklektion geliehen ist (Wachstumsrate, zeitlicher Vorlauf, Korrelation), und die Fachlektion zeigt den Rückverweis auf das Kapitel.
- **Warum dieser:** Er deckt alle drei Teile des Erfolgskriteriums in einem Ablauf ab: Jean erklärt das Kernthema über die Diagnosen, zeigt es an einer Abbildung, die er selbst gezeichnet hat, und setzt es über den geliehenen Schritt mit einer Fachlektion und über die Randautoren mit anderen Büchern in Beziehung. Originell ist, dass eine geisteswissenschaftliche Streitfrage in ein prüfbares Entscheidungskriterium mündet, das Geschichte an Datenanalyse und Hypothesentest bindet. Zugleich setzt er das bereits gebaute Prinzip „Bruchstellen statt Brücken“ fort, bleibt in Randspalte und Streitfrage und kommt ohne neuen Build aus.
- **Umsetzungsskizze:**
  1. Ein Runtime-Widget `visite` auf Basis der vorhandenen Bruchstelle „Hyperinflation 1923“ in lw.js bauen: Phase Skizze (Pointer-Events mit Pencil-Druck im Inhaltsbereich, ohne Liquid Glass), Phase Überblendung (bei reduzierter Bewegung ohne Animation, Abweichungen zusätzlich als beschriftete Bereiche und nicht nur farbig).
  2. Diagnosen als JSON je Kapitel hinterlegen: `autor`, `buch`, `knick` (Zeitbereich auf der Achse), `these`, `haltung`; am iPad als Randmarken rechts neben dem Diagramm mit Symbol und Text für die Haltung, Tippen öffnet das bestehende Rand-Sheet (mittlere Höhe, Segment „Außen“), Trefferflächen mindestens 44 x 44 pt, VoiceOver liest Autor, Knick und Haltung vor.
  3. Den Entscheidungsschritt anschließen: Jean wählt aus drei Befunden den entscheidenden und begründet ihn; Prüfen wird erst freigegeben, wenn beides vorliegt, zwei Versuche wie üblich. Danach folgt der geliehene gen- oder widget-Schritt, zunächst als Kopie mit Vermerk `quelle: kurs/lektion`, aus dem der Rückverweis in der Fachlektion entsteht.
  4. Mit einem rubric-Schritt abschließen: Kernthema in drei Sätzen erklären und mit „Beurteilen Sie“ Stellung nehmen, Vergleich mit dem Erwartungshorizont, fehlende Glieder ins Fehlerprotokoll; nach sieben Tagen fragt der Tagesmix „Skizziere den Verlauf und nenne die Fachlektion dazu“.
  5. Nach dem Muster des Halbversuchs auf weitere Kapitel ausdehnen, etwa Diskontsatz und Goldreserven 1931 bei Ahamed oder Stimmenanteile 1928 bis 1933 bei Levitsky/Ziblatt, und erst bei messbarem Nutzen ein Register der Größen und ein echtes `borrow`-Feld bauen.
- **Größte offene Frage:** Für wie viele der 157 Kapitel gibt es eine Größe mit echter, verfügbarer Datenreihe, an deren Knicken mindestens zwei Autoren der Leseliste unterschiedliche Diagnosen stellen, und welche Form bekommen die Kapitel, auf die das nicht zutrifft?

### Erster Schritt
Für das Hyperinflations-Kapitel aus Lords of Finance eine Inhaltsdatei anlegen, die die Preisreihe der vorhandenen Bruchstelle „Hyperinflation 1923“ wiederverwendet, zwei Diagnosen an benannte Knicke heftet (Quantitätstheorie: Geldmenge zuerst; Zahlungsbilanztheorie: Wechselkurs und Reparationsdruck zuerst) und die Frage „Welcher Befund entscheidet?“ mit drei Befundoptionen stellt. Diese Datei zunächst als normalen widget-Schritt ohne Pencil-Phase über GitHub ausliefern und am iPad durchspielen.

### Vorschläge der Berater

#### Der Querdenker

**Titel:** Kapitel im Negativ: erst der Rand

**Kern:** Ein Kapitel öffnet sich ohne Text. Sichtbar sind nur die Ränder: links die Fachlektionen, rechts die Bücher, die stützen oder widersprechen, dazu eine leere Abbildungsfläche in der Mitte. Jean leitet aus dem Rand ab, worum es im Kapitel gehen muss, und skizziert das Kernthema mit dem Pencil. Danach füllt sich der Text, und die mitgelieferte Abbildung legt sich halbtransparent über seine Skizze.

**Was daran neu ist:** Der Rand rahmt das Kapitel nicht mehr, er ist das Rätsel, aus dem Jean das Kapitel erschließt.

**Erster Schritt:** Lords of Finance, Themenblock 4, als Runtime-Schritt „negativ“ bauen: Randmarken ohne Text, eine Leinwand, danach die Überblendung.

**Titel:** Die eigene Skizze bekommt fremde Ränder

**Kern:** Jean zeichnet das Modell des Kapitels selbst, zum Beispiel die Geldflüsse des Dawes-Plans als Pfeile. Danach versehen die Autoren seine Zeichnung mit Randmarken: Friedman bestätigt einen Pfeil, Tooze streicht ihn durch, Krugman setzt einen fehlenden dazu. Markieren zwei Bücher dasselbe Element gegensätzlich, entsteht dort automatisch eine Streitfrage mit hessischem Operator.

**Was daran neu ist:** Streitfragen werden nicht im Voraus redaktionell festgelegt, sondern entstehen dort, wo Bücher an Jeans eigener Abbildung aneinandergeraten.

**Erster Schritt:** Je Kapitel ein Modell als JSON mit benannten Knoten und Kanten anlegen, damit jedem Element Urteile der Bücher (stützt, widerspricht, ergänzt) zugeordnet werden können.

**Titel:** Kapitel als Materialanhang einer Klausur

**Kern:** Das Kapitel wird nicht für die Prüfung gelesen, aus ihm wird die Prüfung gebaut. Seine Illustrationen sind Materialien M1 bis M3 wie im Abitur: eine Statistik, eine Zeitleiste, ein Kartenausschnitt. Dazu kommen Teilaufgaben aus zwei Fächern, etwa eine Wachstumsrate im Mathe-LK und eine Beurteilung in Geschichte. Jean versteht das Kapitel, wenn er dessen Abbildungen als Belege in einer fremden Fachaufgabe einsetzen kann.

**Was daran neu ist:** Die Abbildung erklärt das Buch nicht, sie ist Rohmaterial für eine Aufgabe in Jeans Prüfungsfächern.

**Erster Schritt:** Für ein Kapitel aus Why Nations Fail ein Materialblatt mit drei M-Elementen und je einer Teilaufgabe in Mathematik und Politik und Wirtschaft (PoWi) als Rubric-Schritt umsetzen.

#### Der Grundprinzipien-Denker

**Titel:** Kapitel als Schaltplan mit gemeinsamem Vokabular

**Kern:** Ein Kapitel wird nicht nach seinen Themen zerlegt, sondern nach dem Mechanismus, den es behauptet: wenige Knoten (Goldreserve, Leitzins, Kreditvergabe, Arbeitslosigkeit) und Pfeile mit Vorzeichen. Am iPad wächst dieser Schaltplan im rechten Rand mit dem Lesen. Nach dem Kapitel zeichnet Jean ihn mit dem Pencil aus dem Gedächtnis und vergleicht ihn danach mit dem des Autors. Alle Bücher nutzen dasselbe Knotenvokabular. Wo zwei Bücher zwischen denselben Knoten entgegengesetzte Pfeile ziehen, entsteht eine Streitfrage von selbst.

**Was daran neu ist:** Streitfragen werden nicht von Hand geschrieben, sondern aus widersprüchlichen Pfeilen erzeugt; so entwickelt der Vorschlag die Kantenkarten zu einem büchergreifenden Netz weiter.

**Erster Schritt:** Für Lords of Finance, Themenblock 4, und Friedman ein gemeinsames Vokabular von 12 Knoten festlegen und beide Kapitel als Pfeillisten im JSON notieren.

**Titel:** Drei Abbildungen nach den Anforderungsbereichen

**Kern:** Jean soll Kapitel erklären können, weil die Prüfung Erklärungen verlangt. Deshalb bekommt jedes Kapitel genau drei Abbildungen, entlang der drei Anforderungsbereiche: eine Zeitleiste für AFB I (Wiedergeben), ein Wirkungsmodell zum Bedienen für AFB II (Erläutern) und eine Achse mit Autorenpositionen für AFB III (Beurteilen). Als Kernthema gilt, was ein Erwartungshorizont zu diesem Kapitel fordern würde. Die Abbildungen sind so gebaut, dass Jean genau diese Leistung an ihnen zeigen muss.

**Was daran neu ist:** Welche Abbildung ein Kapitel bekommt, entscheiden die Operatoren der Prüfung und nicht der Inhalt des Kapitels.

**Erster Schritt:** Für drei Kapitel aus How Democracies Die je einen kurzen Erwartungshorizont mit drei Operatoren schreiben und daraus die drei Abbildungstypen ableiten.

**Titel:** Gemeinsame Größe als Brücke

**Kern:** Ein Buch und ein Fachkurs hängen wirklich zusammen, wenn in beiden dieselbe messbare Größe vorkommt. Jedes Kapitel wird deshalb an eine Größe gebunden (Reallohn, Zinssatz, Inflationsrate, Stimmenanteil). Diese Größe wird als echte Datenreihe gezeigt, deren Verlauf Jean vorher mit dem Pencil skizziert. Ein Register der Größen verbindet beide Richtungen: Die Lektion zum exponentiellen Wachstum zeigt am Rand „Dieselbe Kurve: Ahamed, Kap. 9“, und das Kapitel öffnet die Lektion, in der die Größe berechnet wird.

**Was daran neu ist:** Verknüpft wird über eine Messgröße und nicht über ein Thema; deshalb ruft ein Fachkurs ein Buch genauso auf wie umgekehrt.

**Erster Schritt:** Ein Register mit 20 Größen anlegen und für jede Größe nachsehen, in welchen Kapiteln der Leseliste und in welchen Lektionen sie vorkommt.

#### Der Expansionist

**Titel:** Mechanismen-Atlas: Kernthemen als aufrufbare Modelle

**Kern:** Jedes Kapitel liefert ein bis drei Kernthemen als eigenständige Modellkarte mit Variablen, Mechanismus, Datenreihe und Gültigkeitsgrenze, etwa „Goldstandard überträgt Deflation“ oder „Gatekeeping der Parteien“. Ein neuer Schritttyp `kern` rendert daraus je nach Typ ein Kausaldiagramm, eine Zeitleiste oder eine Karte. Dieselbe Karte können Fachlektionen über eine ID aufrufen, zum Beispiel die Exponentialfunktion mit „Hyperinflation“ oder Stochastik mit „Bankenpanik als Kaskade“. Aus 157 Kapiteln wird so ein Atlas von rund 300 Mechanismen, den Bücher und Kurse gemeinsam nutzen.

**Was daran neu ist:** Kernthemen sind nicht mehr Text im Kapitel, sondern adressierbare Objekte, die beide Seiten in die jeweils andere Richtung aufrufen.

**Erster Schritt:** Das JSON-Schema für `kern` festlegen und Themenblock 4 von Lords of Finance (Reparationskreislauf USA, Deutschland, Alliierte) als erste Modellkarte bauen.

**Titel:** Der Rand als eine gemeinsame Zeitachse

**Kern:** Am iPad ist der linke Rand eine vertikale Zeitleiste von 1776 bis heute, die synchron mit dem Kapiteltext scrollt. Jahreszahlen im Text heften sich an diese Leiste, und die Ereignisse aller anderen 15 Bücher stehen dort blass daneben. Mit dem Pencil zieht Jean Verbindungslinien zwischen Ereignissen aus verschiedenen Büchern und ergänzt fehlende Kurven aus dem Gedächtnis; danach legt die Runtime die echten Daten darüber. Mit jedem gelesenen Kapitel wird die Leiste dichter, bis sie für Geschichte und PoWi ein persönliches Überblicksbild ist.

**Was daran neu ist:** Der Rand gehört nicht mehr zu einem Kapitel, er ist eine Fläche, die über alle Bücher hinweg bleibt und wächst.

**Erster Schritt:** Ein Widget `zeitrand` bauen, das die Kapitel von Ahamed und Levitsky/Ziblatt auf einer gemeinsamen Achse von 1914 bis 1945 anheftet.

**Titel:** Grundachsen-Fabrik für Streitfragen in zwei Sprachen

**Kern:** Statt einzelne Streitfragen zu schreiben, gibt es sechs wiederkehrende Grundachsen, darunter Markt gegen Staat, Strukturen gegen Akteure sowie Institutionen gegen Geographie. Jedes Kapitel ordnet seinen Autor auf einer oder mehreren Achsen ein. Liegen zwei Autoren auf derselben Achse weit auseinander, erzeugt das System daraus eine Streitfrage samt passendem hessischem Operator. Bei englischsprachigen Büchern entsteht die Streitfrage zusätzlich auf Englisch mit Operatoren wie „Evaluate“ und „Discuss“, sodass nebenbei Training für Englisch entsteht. Über die Claude-API kommt ein Entwurf des Erwartungshorizonts dazu.

**Was daran neu ist:** Streitfragen werden aus den Positionen der Autoren erzeugt, statt einzeln geschrieben zu werden, und decken dabei auch das fehlende Englisch mit ab.

**Erster Schritt:** Die sechs Achsen festlegen und alle 157 Kapitel mit einem Feld `achsen` (Position von -1 bis 1) versehen.

#### Der Außenstehende

**Titel:** Anatomie-Atlas mit Deckfolien je Kapitel

**Kern:** Jedes Kapitel bekommt eine einzige Grundabbildung, die sein Kernthema trägt, etwa den Goldkreislauf zwischen Fed, Bank of England und Reichsbank. Wie bei durchsichtigen Folien in einem Anatomie-Atlas werden die Randmarken zu Ebenen über diesem Bild: Die Folie „Makro LK“ legt den Geldmengenpfeil darüber, die Folie „Tooze“ färbt eine andere Ursache ein. Mit dem Pencil zeichnet Jean auf einer eigenen Folie nach, die erst gezeigt wird, wenn er das Bild erklärt hat.

**Was daran neu ist:** Der Rand erscheint als Ebene im Bild, nicht mehr nur als Text neben der Abbildung.

**Erster Schritt:** Ein Runtime-Widget „folien“ mit drei schaltbaren SVG-Ebenen bauen, für Lords of Finance, Themenblock 4.

**Titel:** Sammelalbum mit leeren Feldern im Fachkurs

**Kern:** Die Analogie ist das Panini-Album. Fachlektionen enthalten leere, beschriftete Felder, zum Beispiel „Bild für Hyperinflation“ in Wirtschaft oder „Bild für Legitimitätsverlust“ in Geschichte. Gefüllt werden sie nur durch Abbildungen aus Buchkapiteln, die Jean dort erklärt hat. Ein leeres Feld zeigt umgekehrt, welches Buchkapitel es füllen würde. Damit rufen sich Bücher und Kurse gegenseitig auf, und Lücken sieht man an Form und Beschriftung, nicht nur an der Farbe.

**Was daran neu ist:** Die Verknüpfung entsteht aus fehlenden Stücken, die der Fachkurs anfordert, statt aus Links, die das Buch setzt.

**Erster Schritt:** Einen Schritttyp „slot“ festlegen, der in einer Fachlektion auf eine Abbildungs-ID eines Buchkapitels wartet, und ihn in fünf Wirtschaftslektionen einsetzen.

**Titel:** Kreuzpeilung: Streitfragen aus dem Fehlerdreieck

**Kern:** Die Analogie ist die Navigation: Drei Peilungen ergeben selten einen Punkt, sondern ein Fehlerdreieck. Zeigen drei Randmarken (stützt, widerspricht, erweitert) auf dasselbe Kernthema, wird daraus automatisch eine Streitfrage. Die Größe des Dreiecks zeigt, wie umstritten das Thema ist. Jean setzt seinen Standort mit dem Pencil ins Dreieck und begründet ihn mit einem hessischen Operator. So entstehen über Weimar hinaus Streitfragen wie „Wer trägt Schuld an der Deflation 1931?“.

**Was daran neu ist:** Streitfragen werden nicht mehr eigens verfasst, sondern ergeben sich aus den Daten der Randspalten.

**Erster Schritt:** Alle Kernthemen mit mindestens drei Buchmarken zählen und für das umstrittenste eine Peilkarte als Widget entwerfen.

#### Der Umsetzer

**Titel:** Kapitelskizze erst aus dem Gedächtnis zeichnen

**Kern:** Jede Kapitel-Lektion endet mit einem leeren PencilKit-Blatt. Jean skizziert darauf das Kernmodell des Kapitels aus dem Gedächtnis, etwa die Kette Goldbindung, Zinserhöhung und Kreditklemme. Erst danach legt ein vorhandener anim-Schritt die Referenzabbildung halbtransparent über die Skizze. Ein rubric-Schritt fragt ab, welche Glieder gefehlt haben; die Lücken landen im Fehlerprotokoll.

**Was daran neu ist:** Die Abbildung erklärt nicht vorab, sondern prüft, was Jean selbst nachzeichnen kann, und wird so zum Prüfstein für das Erfolgskriterium „an einer Abbildung zeigen“.

**Erster Schritt:** Am Montag bekommen die ersten drei Kapitel von Lords of Finance je eine Referenzanimation und den Ablauf Skizze, Überblendung, rubric, und zwar als reine Inhaltsdatei über GitHub.

**Titel:** Leihschritt aus der Fachlektion

**Kern:** Eine linke Randmarke führt nicht weg in den Fachkurs. Sie holt einen einzelnen vorhandenen anim- oder widget-Schritt aus einer Fachlektion in den Kapiteltext und setzt dort die Zahlen des Buchs ein. Ein Beispiel ist das Exponentialwachstum aus Mathematik mit den Preisdaten von 1923. In der Gegenrichtung zeigt die Fachlektion unter dem Schritt „Ausgeliehen von: Ahamed, Kap. 9“. Die Runtime braucht dafür nur ein Feld `borrow: kurs/lektion#schritt` mit Parametern.

**Was daran neu ist:** Die Illustration entsteht nicht neu, sondern stammt aus den 1527 vorhandenen Animationen. Damit entsteht die Verknüpfung genau in dem Moment, in dem Jean die Abbildung braucht.

**Erster Schritt:** Ein Skript sucht für die 157 Kapitel passende anim-Schritte nach Schlagworten. Zehn Treffer werden von Hand bestätigt und als Leihschritte eingebaut.

**Titel:** Distraktor wird Autor

**Kern:** Jede der 157 Auswahlfragen bekommt mindestens eine falsche Option, die tatsächlich ein anderer Autor vertritt. Wählt Jean sie, erscheint statt „falsch“ der Hinweis „So argumentiert Tooze“ mit einer Zwei-Karten-Achse im Sheet. Wo Jean wiederholt auf dieselbe Gegenposition kippt, schlägt die App eine neue Streitfrage vor, gebaut nach dem Muster der Weimar-Frage.

**Was daran neu ist:** Neue Streitfragen werden nicht am Schreibtisch geplant, sondern entstehen aus Jeans tatsächlichen Fehlgriffen in vorhandenen Fragen.

**Erster Schritt:** Am Montag bekommen 20 Auswahlfragen aus Lords of Finance und How Democracies Die ein Feld `autor` an der passenden Falschoption. Nach einer Woche zeigt sich, welche Gegenpositionen sich häufen.

### Hybride aus der Kreuzbefruchtung

Zuordnung der Sets: Set A = Der Umsetzer; Set B = Der Grundprinzipien-Denker; Set C = Der Außenstehende; Set D = Der Querdenker; Set E = Der Expansionist

#### Hybrid von Der Querdenker

**Titel:** Jean als sechzehnter Autor im Rand

**Kombiniert:** A2 + B3 + E3

**Kern:** Bisher liefern die Autoren den Rand, und Jean liest ihn. Hier ist es umgekehrt: Der rechte Rand jedes Kapitels beginnt leer, bis auf eine einzige Zahlenbehauptung des Autors, etwa „Die Goldbindung halbierte die Kreditmenge“. Jean prüft sie mit einem Leihschritt aus der Fachlektion an der gemeinsamen Größe nach und setzt danach selbst seine Randmarke (stützt, widerspricht, erweitert), mit dem Pencil begründet. Seine Marke wird als gleichrangige Autorenkarte auf der passenden Grundachse geführt. Spätere Kapitel und Streitfragen zeigen sie neben Tooze und Friedman als „Gegenposition: Jean, Kap. 9“.

**Was durch die Kombination neu entsteht:** Jean urteilt nicht mehr nur am Ende einer Streitfrage, sondern ist von Anfang an Partei, und an seinen eigenen, nachgerechneten Positionen prüfen ihn die Bücher.

**Erster Schritt:** Je Kapitel von Lords of Finance, Themenblock 4, eine prüfbare Zahlenbehauptung mit Größe und Leihschritt als JSON hinterlegen.

#### Hybrid von Der Grundprinzipien-Denker

**Titel:** Formenkasten: Welche Mathematik trägt das Kapitel?

**Kombiniert:** A2 + B3 + E1

**Kern:** Zerlegt man die Kernthemen der Leseliste, bleiben etwa acht Formen, die Jean schon aus dem Mathe-LK, aus Analysis und aus Stochastik kennt: Rückkopplung, Schwelle, exponentielles Wachstum, Kaskade, Kreislauf mit Leck, Gleichgewicht, Nullsumme und Pfadabhängigkeit. Nach dem Kapitel wählt Jean die Form, die die These des Autors trägt, und setzt die Zahlen aus dem Buch in einen Schritt ein, der aus einer Fachlektion geliehen ist. Eine falsche Wahl zeigt, welche andere Behauptung er dem Autor damit unterstellt. Die gewählte Form ist zugleich Abbildung und Register: Die Mathelektion ruft alle Kapitel mit derselben Form auf.

**Was durch die Kombination neu entsteht:** Die Abbildung wird nicht mitgeliefert, sondern als Modellentscheidung verlangt. Ein Kapitel erklären heißt dann, die Struktur seines Arguments mathematisch zu benennen.

**Erster Schritt:** Die acht Formen festlegen, jeder einen vorhandenen anim-Schritt zuordnen und die Kapitel von Lords of Finance mit einem Feld `form` versehen.

#### Hybrid von Der Expansionist

**Titel:** Größengraph als gemeinsame Quelle aller Ausgaben

**Kombiniert:** E1 + B3 + D3

**Kern:** Unter allen 157 Kapiteln und den Fachkursen liegt ein einziger Graph. Seine Knoten sind Messgrößen wie Leitzins, Reallohn oder Stimmenanteil, jeweils mit einer echten Datenreihe. Seine Kanten sind Mechanismen, und jedes Buch heftet seine Position an die Kanten (stützt, widerspricht, erweitert). Aus diesem einen Datensatz erzeugt die Runtime vier Ausgaben: die Abbildung im Kapitel, die Randmarken, einen Einschub in der Fachlektion und ein Materialblatt M1 bis M3 mit Teilaufgaben für Mathe-LK, PoWi und Geschichte. Auch neu gescannte Bücher außerhalb der Leseliste docken über eine Größe an, ohne den Vault zu brauchen.

**Was durch die Kombination neu entsteht:** Statt einzelner Inhalte gibt es einen Generator: Was an einer Stelle gepflegt wird, erscheint automatisch als Erklärung, als Verknüpfung und als Prüfungsmaterial.

**Erster Schritt:** Die Datei `graph.json` mit fünf Größen und acht Kanten aus Lords of Finance, Themenblock 4, anlegen und daraus zuerst die Abbildung und das Materialblatt erzeugen.

#### Hybrid von Der Außenstehende

**Titel:** Fieberkurve mit Visite: Autoren stellen Differentialdiagnosen
**Kombiniert:** B3 + C3 + A2
**Kern:** Die Analogie ist die Krankenhausvisite am Bett. Jedes Kapitel hängt an einer echten Datenreihe einer gemeinsamen Größe, etwa der Großhandelspreise von 1919 bis 1924. Jean skizziert den Verlauf zuerst mit dem Pencil. Danach treten die Randautoren wie Ärzte an die Kurve und heften ihre Diagnose an einen bestimmten Knick. Jean muss nicht nur Stellung beziehen, sondern auch einen Befund nennen, der zwischen zwei Diagnosen entscheidet, etwa: Stiegen die Preise vor oder nach der Ausweitung der Geldmenge? Den passenden Rechen- oder Testschritt leiht sich das Kapitel aus einer Mathe- oder Stochastiklektion.
**Was durch die Kombination neu entsteht:** Eine Streitfrage endet nicht mit einer Meinung, sondern mit einem prüfbaren Entscheidungskriterium, das Geschichte an Datenanalyse und Hypothesentest bindet.
**Erster Schritt:** Die Preisreihe der vorhandenen Bruchstelle „Hyperinflation 1923“ wird mit zwei Autorendiagnosen und der Frage „Welcher Befund entscheidet?“ als widget-Schritt in Lords of Finance eingebaut.

#### Hybrid von Der Umsetzer

**Titel:** Geliehene Kurve im Halbversuch, erst kopieren

**Kombiniert:** A2 + B3 + A1

**Kern:** Sechs Kapitel von Lords of Finance werden je an eine Messgröße gebunden, etwa Diskontsatz, Goldreserve oder Preisindex 1923. Statt ein neues Feld `borrow` zu bauen, wird ein vorhandener gen- oder anim-Schritt aus Mathematik oder PoWi als JSON in die Kapitel-Lektion kopiert und mit den Zahlen des Buchs gefüllt. Ein Vermerk `quelle: kurs/lektion` erzeugt den Rückverweis. Nur drei der sechs Kapitel bekommen diesen Schritt, die anderen drei bleiben unverändert. Nach sieben Tagen fragt der Tagesmix zu allen sechs Kapiteln: „Skizziere den Verlauf der Größe und nenne die Fachlektion dazu.“

**Was durch die Kombination neu entsteht:** Ein kontrollierter Vergleich am eigenen Gedächtnis entscheidet, ob sich Runtime-Arbeit für Leihschritte und ein Größenregister überhaupt lohnt.

**Erster Schritt:** Am Montag sechs Kapitel und ihre Größen wählen, drei passende gen-Schritte kopieren, umparametrieren und über GitHub ausliefern.

## Labore und Icons

### Briefing

Thema dieser Sitzung: der Ort der Labore in der App und die Bildsprache (App-Icon, Labor-Zeichen).
Frage: Wie sollen die rund 40 Labore in Lernwerk organisiert, gefunden und mit Lektionen, Fällen und Büchern verbunden werden, und welches App-Icon und welche Labor-Zeichen machen das Konzept sichtbar?
Erfolgskriterium: Jean findet zu jeder Lektion das passende Labor und umgekehrt, sieht seinen Stand je Labor auf einen Blick, und Icon und Zeichen sind auf dem Home-Bildschirm und in der App unverwechselbar, ohne gegen die Plattform zu arbeiten.
Stand heute: Labore laufen je Kurs in einer Liste, getrennt von den Lektionen; es gibt einen freien Modus ohne Lektion; die Tab-Leiste hat Lernen, Üben, Vault, Fortschritt und Suche.
Board Aufbau der Labore (noch nicht entschieden): A Labor-Hub nach Struktur als Abschnitt im Tab Lernen (36 Labore, 8 Strukturen; Segmente Nach Struktur, Nach Fach, Fälle; Punkte zeigen Linsen in Fachfarben, Striche den Stufenstand; offene Fälle oben als Einstieg). B Einheitliche Laborseite mit Werkbank, Aufträgen in vier Stufen (Leicht, Mittel, Schwer, Experte) und Fällen (Videobeweise, Bruchstellen), dazu Verbindungen zu Lektion, Buch und Vault-Notiz. C Stationen im Lernpfad: Labore als eckige Stationen zwischen den Sternen der Lektionen, freigeschaltet nach der passenden Lektion.
Board Icons (noch nicht entschieden): App-Icon A „Wendepunkt, weiterentwickelt“ (Wendepunkt in Terrakotta auf warmem Grund), B „Sternbild als Lernpfad“, C „Buch mit Kurve“; jeweils hell, dunkel und getönt. D: 19 Labor-Glyphen statt SF Symbols (24-pt-Raster, 1,9-pt-Strich, die Fachfarbe trägt das Fach, das Zeichen den Inhalt); Navigation und Steuerelemente bleiben bei SF Symbols.
Offen: Ordnung und Einstieg der Labore am iPad und am iPhone, das Verhältnis von Lernpfad, Labor und Fall, und welche Bildsprache Icon und Glyphen tragen sollen.

### Ergebnis des Vorsitzes

### Ideenkatalog

#### Der Querdenker
- **Lektionen sind gespeicherte Laborzustände** – Jeder Widget-Schritt einer Lektion gilt als eingefrorener Laborzustand, der sich per langem Druck mit denselben Parametern im Labor öffnen lässt; die Laborseite listet umgekehrt ihre Schnappschüsse als Lektionen. (Kern des Clusters „Lektion als Adresse im Labor“, siehe auch Grundprinzipien-Denker, Expansionist, Umsetzer)
- **Das Labor zeichnet sein Zeichen selbst** – Jede Glyphe ist die Kennkurve des eigenen Modells; der erkundete Wertebereich ist durchgezogen, der Rest gestrichelt, sodass Zeichen und Stand ein Element sind. (fast identisch mit „Zeichen, das sich selbst zeichnet“ und „Zeichengrammatik, die sich selbst schreibt“, zusammengefasst)
- **Das App-Icon zeigt den Riss** – Eine Kurve, die abbricht und versetzt weiterläuft, liegt auf zwei Glasebenen in Icon Composer; dieselbe Lücke kehrt als einziges gemeinsames Element in allen Labor-Glyphen wieder.

#### Der Grundprinzipien-Denker
- **Labor als Aggregatzustand, nicht als Ort** – Jeder anim- und widget-Schritt lässt sich per Geste oder Eckknopf mit denselben Parametern ins volle Labor überführen, und das Labor zeigt als blasse Spur, wo Lektionen das Modell benutzen. (Cluster „Lektion als Adresse im Labor“)
- **Verzeichnis der Stellgrößen** – Die Labore werden nach ihrer Stellgröße (Wachstumsrate, Dämpfung, Stichprobenumfang, Geldmenge) geordnet, die von selbst über Fächer hinweg verbindet; der Stand ist eine sich füllende Karte des Parameterraums.
- **Zeichen, das sich selbst zeichnet** – Glyphe als Modellkurve, deren Strich nur so weit gezogen ist wie erkundet; das App-Icon zeigt eine glatte Modellkurve mit Riss, an dem reale Datenpunkte abweichen. (mit Querdenker und Expansionist zusammengefasst; die Icon-Hälfte deckt sich mit „Das App-Icon zeigt den Riss“)

#### Der Expansionist
- **Laborzustände als zitierbare Bausteine** – Jeder Zustand bekommt eine Adresse wie `lernwerk://labor/wachstum?k=0.3&t=12`, auf die Lektionen, Buchkapitel, Notizen, Klausuraufgaben und Fälle verweisen; Rückverweise entstehen als Nebenprodukt, ein Fall ist nur ein benannter Zustand. (Cluster „Lektion als Adresse im Labor“)
- **Das Labor als mitlaufende zweite Spalte** – Am iPad begleitet das Labor jede Lektion, jedes Buchkapitel und jede Klausuraufgabe als rechte Spalte der geteilten Ansicht und stellt sich auf den Inhalt ein; am iPhone als Sheet in mittlerer Höhe.
- **Eine Zeichengrammatik, die sich selbst schreibt** – Glyphen werden aus dem Modell erzeugt, Strichzahl und Strichschluss codieren die Stufe, der Wendepunkt im App-Icon ist die Urform; neue Labore erhalten ihr Zeichen over the air. (mit den beiden anderen Glyphen-Vorschlägen zusammengefasst)

#### Der Außenstehende
- **Apothekerschrank mit Schubladen statt Liste** – Der Hub ist am iPad ein festes Raster aus 36 Schubladen in 8 Strukturzeilen, in dem man ein Labor über seine Lage findet; der Stand zeigt sich als Auszug und vier Kerben am Griff.
- **Schlüsselbrett der Hotelrezeption** – Jede Lektion endet mit dem Schlüssel zu ihrem Labor, das Brett im Hub zeigt den Stand in Form (Schlüssel hängt, Schlüssel fehlt, Zettel wartet) und Fälle liegen als Zettel im Postfach.
- **Punzen wie bei Silberstempeln** – Das Labor-Zeichen wird als Stempel mit bis zu vier Beimarken (eine je Stufe) an jede Lektion, jedes Buchkapitel und jede Notiz gesetzt, an der das Labor greift, und führt in beide Richtungen.

#### Der Umsetzer
- **Rückweg-Index aus vorhandenen Lektionsdateien** – Ein Node-Skript leitet aus den 1055 Lektions-JSONs eine over the air ausgelieferte `labs-index.json` ab, aus der „Hier kam das schon vor“ im Labor und „Weiter im Labor“ in der Lektion entstehen. (Cluster „Lektion als Adresse im Labor“, pragmatische Variante)
- **Fall des Tages im bestehenden Tagesmix** – Der Tagesmix schiebt täglich einen offenen Fall passend zum Lektionsstand ein, und ein Vergleich nach zehn Tagen klärt, ob der Labor-Hub überhaupt einen eigenen Ort braucht.
- **Fünf Glyphen und drei Icons im Alltagstest** – Fünf Glyphen als SVG ohne Build plus die Icons A, B, C als alternative App-Icons, drei Wochen auf dem eigenen Gerät erprobt, bevor alle 19 Zeichen entstehen.

#### Hybride
- **Jean zeichnet die Labor-Zeichen selbst** (Querdenker; aus Grundprinzipien-Denker, Expansionist, Außenstehender) – Am Ende der Lektion skizziert Jean die Kennkurve aus dem Gedächtnis; die Skizze öffnet das Labor, wird sein Zeichen im Schrankraster, und der Abstand zur echten Kurve ist der Stand.
- **Vorhersage zuerst, Stellgröße als Adresse** (Grundprinzipien-Denker; aus Grundprinzipien-Denker, Expansionist, Querdenker) – Laborstellen sind über Stellgröße und Zustand adressierbar, vor dem Regler skizziert Jean den erwarteten Verlauf, und die Glyphe zeigt Treffsicherheit statt Erkundung; Fehlerprotokoll-Einträge führen direkt zur missverstandenen Stellgröße.
- **Atlas der Stellgrößen mit Prüfungsrelief** (Expansionist; aus Grundprinzipien-Denker, Expansionist, Umsetzer) – Abitur-, TMUA- und Uni-Aufgaben werden als Zustände im Parameterraum eines Labors eingetragen; die Lücke zwischen Prüfungsrelief und erkundeter Fläche ist der nächste Auftrag.
- **Stellpult: Fahrstraße von der Lektion zum Labor** (Außenstehender; aus Außenstehender, Grundprinzipien-Denker, Umsetzer) – Fester Gleisplan der Labore, Gleise sind gemeinsame Stellgrößen, und aus einer Lektion heraus leuchtet die Fahrstraße zu ihren Laboren; Stand als Strichform wie eine Gleisbesetzung.
- **Abgeleiteter Laborstempel mit Leerstempel als Wunschliste** (Umsetzer; aus Umsetzer, Außenstehender) – Aus dem automatisch erzeugten Index setzt die Runtime Stempel mit Beimarken an Lektionen; ein gestrichelter Leerstempel hält per Tipp fest, wo Jean ein Labor vermisst.

### Was sich durchzieht
Vier von fünf Beratern lösten die Frage nach dem Ort unabhängig voneinander auf dieselbe Weise: Die Verbindung zwischen Lektion und Labor wird nicht gepflegt, sondern aus der Runtime abgeleitet, indem ein Lektionsschritt als adressierbarer Laborzustand gilt und der Rückweg aus einem Index entsteht. Ebenso robust ist die Bildsprache: Drei Berater wollen die Glyphe aus der Kennkurve des Modells erzeugen und den Stand über Strichform statt Farbe ausdrücken, und zwei sehen im App-Icon den Riss beziehungsweise die Bruchstelle, was direkt an den bereits gebauten Favoriten „Bruchstellen statt Brücken“ anschließt.

### Favorit: Lektion als Adresse im Labor
- **Worum es geht:** Jeder Labor-Zustand (Labor-ID, Parameter, Ansicht, Stufe) erhält in lw.js eine serialisierbare Adresse der Form `lernwerk://labor/<id>?…`. Ein widget- oder anim-Schritt in einer Lektion ist damit nichts anderes als ein gespeicherter Zustand dieses Labors und lässt sich über einen Eckknopf (44 x 44 pt) „Im Labor weiter“ genau dort öffnen. Ein Skript leitet aus den vorhandenen Lektions-JSONs eine `labs-index.json` ab, sodass jede Laborseite ihre Schnappschüsse, also die Lektionen, in denen sie vorkommt, ohne Pflege auflistet. Fälle (Videobeweise, Bruchstellen) sind benannte Zustände derselben Adressform, und auch Buchkapitel oder Klausuraufgaben können auf sie zeigen. Sichtbar wird das über einen Randstempel mit der Labor-Glyphe in der Lektion und, wo noch kein Labor greift, einen gestrichelten Leerstempel als Wunschliste.
- **Warum dieser:** Er erfüllt den Kern des Erfolgskriteriums, nämlich zu jeder Lektion das Labor und umgekehrt, durch Konstruktion statt durch Katalogpflege, und er bedient Ziel (1) Wissen verknüpfen unmittelbar, weil dieselbe Adresse Lektion, Fall, Buch und Klausuraufgabe zusammenführt. Originell ist die Umkehrung, dass das Labor der primäre Ort und die Lektion eine Adresse darin ist; das macht Board B (einheitliche Laborseite) zum Ziel, lässt Board A als ruhiges Archiv bestehen und macht Board C (Stationen im Lernpfad) zu einer bloßen Ansicht desselben Index. Er liegt vollständig in der höchsten Priorität dieser Runde, der Runtime, und braucht keinen Swift-Build.
- **Umsetzungsskizze:**
  1. Node-Skript über `content/courses/*/lessons/*.json` erzeugt `labs-index.json` (Labor-ID, Kurs, Lektion, Schrittindex, vorhandene Parameter) und eine Abdeckungsliste je Labor; Commit, Auslieferung over the air.
  2. In lw.js eine einheitliche Schnittstelle `state()`/`restore(state)` für Labor-Widgets und den Adressparser für `lernwerk://labor/…`, zuerst am Hyperinflations-Labor und einem Analysis-Labor.
  3. Laborseite nach Board B mit drei Abschnitten aus dem Index: Werkbank, „In Lektionen“ (Schnappschüsse), „Fälle“ (benannte Zustände); Buch- und Vault-Verweise optional, damit nichts zwingend vom Vault abhängt.
  4. Randstempel in der Lektion: Labor-Glyphe plus bis zu vier Beimarken für die Stufen Leicht bis Experte, Stand über Strichform statt Farbe, VoiceOver-Text „Labor Wachstum, Stufe Mittel erreicht“; Leerstempel-Tipps in localStorage als Wunschliste.
  5. Am iPad öffnet „Im Labor weiter“ das Labor als zweite Spalte der geteilten Ansicht neben der Lektion, am iPhone als Sheet in mittlerer Höhe mit Grabber; Liquid Glass nur auf der Steuerleiste, nie auf der Werkbank. Danach Glyphen aus den Kennkurven erzeugen und das Riss-Icon gegen Icon A im Alltagstest prüfen.
- **Größte offene Frage:** Teilen die Labor-Widgets in den Lektionsschritten und die rund 40 eigenständigen Labore heute denselben Code und dasselbe Parametermodell, oder sind es getrennte Implementierungen, die erst auf eine gemeinsame Zustandsform gebracht werden müssen?

### Erster Schritt
Ein Node-Skript über `content/courses/*/lessons/*.json` laufen lassen, das je Labor-ID zählt, in wie vielen Lektionen und Schritten das Labor eingebettet ist und ob dort bereits Parameter stehen, und das Ergebnis als `labs-index.json` samt Abdeckungsliste im Repo `C:\Users\jedue\Projekte\lernwerk` committen; die Liste beantwortet zugleich die offene Frage, welche Labore schon eine gemeinsame Zustandsform haben.

### Vorschläge der Berater

#### Der Querdenker

**Titel:** Lektionen sind gespeicherte Laborzustände

**Kern:** Bisher führt man Lektionen und Labore als zwei Listen und verknüpft sie von Hand. Dreht man das um, ist jeder Widget-Schritt einer Lektion ein eingefrorener Zustand eines Labors (Parameter, Ansicht, Stufe). Ein langer Druck auf das Widget öffnet „Im Labor weiter“, und zwar genau in diesem Zustand. Die Laborseite listet umgekehrt ihre Schnappschüsse, und jeder davon ist eine Lektion. Die Verbindung in beide Richtungen ergibt sich aus der Runtime selbst und muss nicht gepflegt werden.

**Was daran neu ist:** Das Labor wird nicht mehr über die Lektion gefunden, sondern die Lektion ist eine Adresse im Labor.

**Erster Schritt:** In lw.js bekommt jedes Labor-Widget eine serialisierbare `state`-Kennung, und ein Skript zählt, welche der rund 40 Labore schon in Lektionsschritten vorkommen.

---

**Titel:** Das Labor zeichnet sein Zeichen selbst

**Kern:** Üblich ist, dass jemand 19 Glyphen entwirft. Umgekehrt entsteht jedes Labor-Zeichen aus den eigenen Daten des Labors, als dessen charakteristische Kurve im 24-pt-Raster: das Phasenporträt beim Pendel, der Knick bei der Hyperinflation, das Histogramm bei der Stochastik. Wie weit Jean gekommen ist, zeigt die Glyphe selbst: Der schon erkundete Wertebereich ist durchgezogen, der Rest gestrichelt. So liest man den Stand an der Form ab und nicht nur an der Farbe. Ein Fortschrittsbalken neben dem Zeichen entfällt.

**Was daran neu ist:** Zeichen und Fortschrittsanzeige sind ein und dasselbe Element, abgeleitet aus dem Inhalt statt gezeichnet.

**Erster Schritt:** Für drei Labore wird die Kennkurve als SVG-Pfad mit 1,9-pt-Strich erzeugt, mit Strichelung bei 0, 50 und 100 Prozent, und die Lesbarkeit in 24 pt wird hell und dunkel geprüft.

---

**Titel:** Das App-Icon zeigt den Riss

**Kern:** App-Icons zeigen gewöhnlich etwas Ganzes und Gelungenes. Lernwerk zeigt stattdessen eine einzelne Kurve, die abbricht und versetzt weiterläuft: die Bruchstelle als Marke. In Icon Composer liegen die beiden Kurvenstücke auf getrennten Glasebenen. Kippt man das Gerät, verschiebt sich die Lücke durch die Lichtreflexe des Systems, ohne Animation und ohne eigenen Effekt. Dieselbe Lücke kehrt als einziges gemeinsames Element in allen Labor-Glyphen wieder.

**Was daran neu ist:** Das Icon wirbt mit dem Scheitern eines Modells statt mit dessen Erfolg und nutzt die Ebenen von Liquid Glass als Bedeutungsträger.

**Erster Schritt:** In Icon Composer wird ein Entwurf aus zwei Ebenen in den Varianten hell, dunkel und getönt angelegt und auf dem Home-Bildschirm neben den Systemsymbolen verglichen.

#### Der Grundprinzipien-Denker

**Titel:** Labor als Aggregatzustand, nicht als Ort

**Kern:** Jean braucht eigentlich kein Verzeichnis. Er braucht den Moment, in dem eine Darstellung in der Lektion sich anfassen lässt. Deshalb lässt sich jeder anim- und widget-Schritt mit einer Pencil-Geste (Aufziehen mit zwei Fingern oder ein Knopf in der Ecke) in das volle Labor überführen, mit denselben Parametern. Zurück geht es ebenso: Das Labor zeigt als blasse Spur, an welchen Stellen Lektionen dieses Modell benutzen, und jede Spur führt dorthin. Die Kursliste der Labore bleibt nur noch als Rückfallebene.

**Was daran neu ist:** Die Verbindung zwischen Lektion und Labor ist das Objekt selbst, kein Link, den man pflegen muss.

**Erster Schritt:** In lw.js ein Feld `lab` an anim-Schritten einführen, das Parameterzustand und Labor-ID überträgt, und das an fünf Analysis-Lektionen erproben.

**Titel:** Verzeichnis der Stellgrößen

**Kern:** Ein Labor ist im Kern ein Regler, an dem man dreht, um zu sehen, was passiert. Darum werden die 40 Labore nach ihrer Stellgröße geordnet, also Wachstumsrate, Dämpfung, Stichprobenumfang, Geldmenge, Steigung. Eine Stellgröße verbindet Fächer von selbst: Die Wachstumsrate führt zugleich zu Exponentialfunktion, Zerfall und Hyperinflation 1923. Der Stand je Labor ist eine kleine Karte des Parameterraums, die sich füllt, je mehr Bereiche Jean wirklich ausprobiert hat.

**Was daran neu ist:** Geordnet wird nach dem, was man verändert, nicht nach Fach oder Struktur. Der Fortschritt misst erkundete Zustände statt erledigter Aufgaben.

**Erster Schritt:** Für alle Labore die Stellgrößen in einer JSON-Liste erfassen und zählen, wie viele davon in mindestens zwei Fächern vorkommen.

**Titel:** Zeichen, das sich selbst zeichnet

**Kern:** Jede Labor-Glyphe ist die typische Kurve ihres eigenen Modells (logistisches S, gedämpfte Schwingung, Sprungstelle), gesetzt im 24-pt-Raster. Der Strich wird nur so weit gezogen, wie Jean das Labor erkundet hat. Kennung und Stand stecken damit in einer Form und hängen nicht an der Farbe. Das App-Icon zeigt den gemeinsamen Nenner aller Labore: eine glatte Modellkurve mit einem sichtbaren Riss, an dem reale Datenpunkte abweichen, also „Bruchstellen“ als Marke.

**Was daran neu ist:** Das Zeichen zeigt den Stand selbst an, und das Icon erzählt die Idee der App statt eines Gegenstands.

**Erster Schritt:** Drei Glyphen als SVG-Pfade mit `stroke-dashoffset` bauen und bei 20, 60 und 100 Prozent in Hell, Dunkel und getönt vergleichen.

#### Der Expansionist

**Titel:** Laborzustände als zitierbare Bausteine

**Kern:** Jeder Zustand eines Labors (Parameter, Ansicht, Fehlerbild) bekommt eine feste Adresse wie `lernwerk://labor/wachstum?k=0.3&t=12`. Lektionen, Buchkapitel, Vault-Notizen, Klausuraufgaben und Fälle verweisen nicht mehr auf „das Labor“, sondern auf genau diesen Zustand, der eingebettet als Vorschau erscheint. Aus 40 Laboren wird so ein Netz aus Tausenden Ankern. Über die Rückverweise zeigt jedes Labor automatisch, welche Lektionen, Bücher und Aufgaben in ihm landen.

**Was daran neu ist:** Die Verbindung entsteht nicht durch Kataloge oder Pfade, sondern als Nebenprodukt jedes Verweises, und der „Fall“ ist nur ein besonders benannter Zustand.

**Erster Schritt:** Ein Zustands-Serializer in lw.js für ein Labor, plus ein Schritttyp `labref`, der einen gespeicherten Zustand inline in einer Lektion öffnet.

**Titel:** Das Labor als mitlaufende zweite Spalte

**Kern:** Am iPad öffnet sich das Labor nicht als eigener Ort, sondern als feste rechte Spalte einer geteilten Ansicht. Sie begleitet jede Lektion, jedes Buchkapitel und jede Klausuraufgabe und stellt sich auf den aktuellen Inhalt ein: neue Szene, neue Parameter, passender Auftrag. Am iPhone dient dasselbe Labor als Sheet in mittlerer Höhe. Der Hub bleibt das Archiv, gefunden wird das Labor aber aus dem Kontext.

**Was daran neu ist:** Das Labor wird vom Ziel einer Navigation zum ständigen Werkzeug neben jedem Inhalt in allen Fächern.

**Erster Schritt:** Für das Hyperinflations-Labor eine Zuordnung „Lektionsschritt → Laborzustand“ anlegen und die Spalte an einem Geschichts- und einem Mathekapitel testen.

**Titel:** Eine Zeichengrammatik, die sich selbst schreibt

**Kern:** Die Labor-Glyphen werden nicht gezeichnet, sondern aus dem Modell des jeweiligen Labors erzeugt: die charakteristische Kurve oder Figur, auf das 24-pt-Raster und den 1,9-pt-Strich reduziert. Strichzahl und Strichschluss codieren den Stufenstand (ohne Farbe). Das App-Icon ist die Urform dieser Grammatik: der Wendepunkt als gemeinsamer Vorfahr aller Glyphen. Neue Labore bekommen ihr Zeichen über die Runtime ohne Build, und Home-Bildschirm-Widgets zeigen später dieselben Glyphen mit Stand.

**Was daran neu ist:** Icon, Glyphen und Fortschrittsanzeige bilden ein einziges generatives System statt einer gezeichneten Sammlung.

**Erster Schritt:** In lw.js eine Funktion `glyph(labor, stufe)` schreiben, die für drei Labore SVGs im festen Raster ausgibt, und diese neben SF Symbols auf Lesbarkeit vergleichen.

#### Der Außenstehende

**Titel:** Apothekerschrank mit Schubladen statt Liste

**Kern:** Der Labor-Hub ist am iPad ein Schrank aus 36 Schubladen in einem festen Raster. Jede Schubladenfront trägt das Labor-Zeichen und ein Emailschild mit dem Namen. Wie weit die Schublade herausgezogen ist, zeigt den Stand, zusätzlich als vier Kerben am Griff. Die Ordnung nach Struktur ändert nie ihren Platz, deshalb findet Jean ein Labor wie ein Apotheker: über die Lage, nicht über die Suche. Das App-Icon zeigt eine einzelne Schublade, die einen Spalt offen steht, und darin den Wendepunkt.

**Was daran neu ist:** Der Ort im Raster wird zur Erinnerungsstütze, wie beim Apothekerschrank, statt sich je nach Sortierung neu zu ordnen.

**Erster Schritt:** Die 36 Labore einmalig auf ein festes Raster aus 8 Strukturzeilen legen und als statische Runtime-Seite zeichnen.

**Titel:** Schlüsselbrett der Hotelrezeption

**Kern:** Jede Lektion endet mit einem Haken, an dem der Schlüssel zu ihrem Labor hängt. Nimmt Jean ihn, ist das Labor offen, und am Schlüsselbrett im Hub fehlt dieser Schlüssel jetzt sichtbar. Fälle wie Videobeweise oder Bruchstellen liegen als Zettel im Postfach unter dem Haken, so wie Nachrichten für Gäste. Auf einen Blick zeigt das Brett drei Zustände in Form statt in Farbe: Der Schlüssel hängt, der Schlüssel ist weg, ein Zettel wartet.

**Was daran neu ist:** Die Lektion vergibt den Zugang zum Labor, und das Brett im Hub zeigt den Stand als Abwesenheit, so wie an einer Rezeption.

**Erster Schritt:** Im Lektionsschema ein Feld `schluessel` mit der Labor-ID ergänzen und den Haken als Abschluss-Schritt in lw.js rendern.

**Titel:** Punzen wie bei Silberstempeln

**Kern:** Das Labor-Zeichen wird wie eine Silberpunze in eine ovale Kartusche geprägt und am Rand jeder Stelle gestempelt, an der das Labor greift: Lektion, Buchkapitel, Vault-Notiz. Wer auf den Stempel tippt, springt ins Labor, und das Labor listet umgekehrt alle Orte, an denen es gestempelt ist. Neben dem Zeichen stehen bis zu vier kleine Beimarken, eine je abgeschlossene Stufe, nach dem Vorbild von Meister-, Feingehalts-, Jahres- und Stadtmarke.

**Was daran neu ist:** Dasselbe Zeichen steht als Herkunftsstempel in Lektion, Buch und Notiz, so wird die Verbindung in beide Richtungen sichtbar.

**Erster Schritt:** Die Kartusche mit Beimarkenleiste als SVG-Komponente im 24-pt-Raster entwerfen und an drei Laboren in Lektion und Buchkarte testen.

#### Der Umsetzer

**Titel:** Rückweg-Index aus vorhandenen Lektionsdateien

**Kern:** Ein kleines Skript durchsucht die 1055 Lektions-JSONs danach, welches Labor-Widget sie einbetten, und schreibt daraus eine `labs-index.json`, die per GitHub over the air ausgeliefert wird. Die Runtime liest diese Datei und zeigt am Ende jedes Labors die Zeile „Hier kam das schon vor“ mit den zwei bis drei passenden Lektionen; jede Lektion mit Labor-Bezug bekommt umgekehrt einen Schritt „Weiter im Labor“. Nach zwei Wochen zeigt ein Zähler im Fortschritt, wie oft Jean welchen Weg genommen hat.

**Was daran neu ist:** Die Verknüpfung wird aus Daten abgeleitet, die schon da sind, und nicht von Hand gepflegt.

**Erster Schritt:** Am Montag ein Node-Skript über `content/courses/*/lessons/*.json` laufen lassen und die Trefferliste Labor zu Lektion als JSON committen.

**Titel:** Fall des Tages im bestehenden Tagesmix

**Kern:** Statt zuerst einen Labor-Hub zu bauen, schiebt der vorhandene Tagesmix täglich einen offenen Fall (Videobeweis oder Bruchstelle) als eigenen Eintrag ein. Gewählt wird er nach dem Lektionsstand des Kurses, sodass er immer zu bereits Gelerntem passt. Nach zehn Tagen zeigt der Vergleich der Laboraufrufe vorher und nachher, ob ein Einstieg über den Alltag ausreicht oder ob es den eigenen Ort braucht.

**Was daran neu ist:** Die Frage nach dem Ort der Labore wird mit einem Messwert beantwortet, bevor Navigation umgebaut wird.

**Erster Schritt:** Im Tagesmix-Generator einen Eintragstyp `fall` mit Verweis auf Labor-ID und Stufe ergänzen.

**Titel:** Fünf Glyphen und drei Icons im Alltagstest

**Kern:** Von den 19 Labor-Glyphen werden zunächst nur fünf als SVG im 24-pt-Raster gezeichnet und in der WebView-Laborliste eingesetzt; das geht ohne Swift-Build. Parallel kommen die App-Icons A, B und C mit einem einzigen Build als alternative Icons in die App, und Jean wechselt sie wöchentlich. Ein Notizeintrag pro Woche hält fest, wie schnell er das Icon auf dem Home-Bildschirm findet und ob er die fünf Glyphen ohne Beschriftung dem richtigen Labor zuordnet.

**Was daran neu ist:** Die Bildsprache wird drei Wochen lang auf dem eigenen Gerät erprobt, bevor alle 19 Zeichen gezeichnet werden.

**Erster Schritt:** Die fünf meistgenutzten Labore bestimmen und ihre Glyphen als SVG ins Runtime-Asset-Verzeichnis legen.

### Hybride aus der Kreuzbefruchtung

Zuordnung der Sets: Set A = Der Grundprinzipien-Denker; Set B = Der Außenstehende; Set C = Der Umsetzer; Set D = Der Expansionist; Set E = Der Querdenker

#### Hybrid von Der Querdenker

**Titel:** Jean zeichnet die Labor-Zeichen selbst

**Kombiniert:** A3 + D3 + B1 + B2

**Kern:** Üblich ist, dass jemand die Zeichen entwirft und der Nutzer sie wiedererkennt. Hier läuft es umgekehrt. Am Ende der passenden Lektion skizziert Jean mit dem Pencil die Kennkurve des Labors aus dem Gedächtnis. Diese Skizze ist der Schlüssel, der das Labor öffnet, und wird zugleich sein Zeichen an einem festen Platz im Schrankraster. Darunter legt die Runtime die echte Modellkurve im 24-pt-Raster. Der sichtbare Abstand zwischen beiden Kurven ist der Stand: Mit jeder gelösten Stufe zeichnet Jean neu, und die Lücke wird kleiner. VoiceOver nennt den Stand in Worten.

**Was durch die Kombination neu entsteht:** Das Zeichen wird zur Abrufprobe, denn Jean erkennt es nur wieder, wenn er das Modell einmal selbst hervorgebracht hat.

**Erster Schritt:** In lw.js einen Schritttyp `skizze` bauen, der eine Pencil-Kurve mit der Kennkurve eines Labors vergleicht, und ihn an drei Analysis-Lektionen erproben.

#### Hybrid von Der Grundprinzipien-Denker

**Titel:** Vorhersage zuerst, Stellgröße als Adresse

**Kombiniert:** A2 + D1 + E2

**Kern:** Jean muss eigentlich kein Labor finden. Er muss in der Klausur vorhersagen können, was eine Stellgröße bewirkt. Deshalb bekommt jede Laborstelle eine Adresse aus Stellgröße und Zustand (etwa `lernwerk://stell/wachstumsrate?k=0.3`). Auf diese Adresse zeigen Lektionen, Buchkapitel, Einträge im Fehlerprotokoll und Abitur- oder TMUA-Aufgaben. Bevor der Regler freigegeben wird, skizziert Jean mit dem Pencil den erwarteten Verlauf, und das Labor legt danach die echte Kurve darüber. Die Glyphe zeigt keinen Erkundungsstand, sondern Treffsicherheit: Wo Skizze und Kurve übereinstimmen, ist der Strich durchgezogen, wo sie abweichen, bleibt er offen.

**Was durch die Kombination neu entsteht:** Der Stand misst, wie gut Jean vorhersagt, nicht wie viel er ausprobiert hat, und eine falsch gelöste Prüfungsaufgabe führt direkt zu der Stellgröße, die er nicht verstanden hat.

**Erster Schritt:** Für zehn Einträge im Fehlerprotokoll die entscheidende Stellgröße notieren und prüfen, welches vorhandene Labor sie schon abbildet.

#### Hybrid von Der Expansionist

**Titel:** Atlas der Stellgrößen mit Prüfungsrelief

**Kombiniert:** A2 + D1 + C1

**Kern:** Jedes Labor bekommt ein Manifest mit seinen Stellgrößen. Jeder zitierbare Zustand aus einer Lektion, einem Buchkapitel oder einem Fall ist ein Punkt in diesem Parameterraum. Ein Skript liest diese Punkte aus den vorhandenen Lektions-JSONs aus. Neu kommen die Abitur-, TMUA- und Uni-Klausuraufgaben hinzu, jede als eigener Zustand. So entsteht über jedem Labor ein Prüfungsrelief: Es zeigt, welche Bereiche Prüfungen tatsächlich abfragen. Jeans Stand ist die Fläche, die er selbst erkundet hat. Die Lücke zwischen Relief und Fläche ist sein nächster Auftrag. Über gemeinsame Stellgrößen verbinden sich die Labore über die Fächer hinweg zu einem Atlas. Später können Spotlight und App Intents ihn als Einstieg nutzen.

**Was durch die Kombination neu entsteht:** Die Labore werden zum Maßstab der Prüfungsvorbereitung, weil Prüfungsaufgaben und eigene Erkundung im selben Raum liegen.

**Erster Schritt:** Für das Wachstumslabor die Stellgrößen festlegen und zehn TMUA- und Abituraufgaben als Zustände `lernwerk://labor/wachstum?k=…` eintragen.

#### Hybrid von Der Außenstehende

**Titel:** Stellpult: Fahrstraße von der Lektion zum Labor

**Kombiniert:** B1 + A2 + C1

**Kern:** Die Analogie stammt vom Gleisbildstellpult eines Stellwerks. Der Gleisplan bleibt fest, jedes Signal steht immer am selben Platz, und eine gestellte Fahrstraße leuchtet durchgehend auf. Die 36 Labore haben feste Plätze im Raster (B1). Jedes Gleis zwischen zwei Laboren steht für eine gemeinsame Stellgröße (A2) und wird aus dem automatisch erzeugten Index gelegt (C1). Wer aus einer Lektion kommt, sieht die Fahrstraße zu ihren Laboren durchgezogen, alle übrigen Gleise bleiben blass. Den Stand zeigt die Strichform wie eine Gleisbesetzung (leer, gestrichelt, durchgezogen, doppelt), nicht die Farbe. VoiceOver liest die Fahrstraße als geordnete Liste vor.

**Was durch die Kombination neu entsteht:** Der Hub reagiert darauf, aus welcher Lektion Jean kommt, und behält dabei seine feste Ordnung.

**Erster Schritt:** Das Indexskript erfasst zusätzlich die Stellgrößen und zeichnet daraus für zehn Labore einen statischen Gleisplan als SVG in der Runtime.

#### Hybrid von Der Umsetzer

**Titel:** Abgeleiteter Laborstempel mit Leerstempel als Wunschliste

**Kombiniert:** C1 + B3

**Kern:** Ein Node-Skript liest aus den Lektions-JSONs aus, welche Lektion welches Labor nutzt, und schreibt daraus eine `labs-index.json`, die over the air ausgeliefert wird. Die Runtime setzt daraus am Rand jeder dieser Lektionen einen Stempel mit dem Kürzel des Labors und bis zu vier Beimarken, eine je erreichter Stufe. Ein Tipp auf den Stempel öffnet das Labor, und das Labor zeigt umgekehrt alle Lektionen, in denen es gestempelt ist. Lektionen ohne Treffer bekommen einen gestrichelten Leerstempel. Tippt Jean darauf, wird lokal mit der Lektions-ID festgehalten, dass hier ein Labor fehlt.

**Was durch die Kombination neu entsteht:** Die Verknüpfung wird ohne Pflege sichtbar. Ihre Lücken meldet Jean genau dann, wenn er ein Labor vermisst, statt sie vorab am Schreibtisch zu planen. Diese Wunschliste legt fest, welche Verbindungen oder Labore als Nächstes kommen.

**Erster Schritt:** Am Montag das Skript laufen lassen, den Index committen und in lw.js Stempel und Leerstempel als einfaches SVG mit Laborkürzel rendern; die Tipps auf Leerstempel kommen in localStorage.

## Beweisverständnis

### Briefing

Thema dieser Sitzung: Beweisverständnis in den Uni-Kursen.
Frage: Wie sichern Lernwerk und die Vault-Notizen in Analysis I und Linearer Algebra I wirklich den Beweisgedankengang und tiefes Verständnis, statt nur Aussagen und Rechenwege abzufragen?
Erfolgskriterium: Jean kann einen zentralen Satz aus der Idee heraus rekonstruieren, jede Voraussetzung begründen und mit einem Gegenbeispiel absichern, und zeigen, welcher Satz auf welchem aufbaut.
Stand: In den 56 eingebetteten Notizen zur Linearen Algebra I steht kein einziges Mal „Beweis“, in Analysis I nur in 23 Textblöcken; Stochastik I hat keine Notizen. Es gibt den Schritttyp proof und das Format „Selbst herleiten“ in den Uni-Kursen. Die Vorlage „Satz mit Beweis“ und die Beispielnotiz „Satz von Bolzano-Weierstraß“ liegen im Vault.
Board Uni-Notizen: A Beweis-Anatomie als Notizform (als Vorlage übernommen). B „Voraussetzung streichen“ (noch nicht entschieden): eine Voraussetzung abschalten, das Gegenbeispiel finden und die Stelle zeigen, an der der Beweis bricht. C „Satz-Netz“ (noch nicht entschieden): Abhängigkeiten der Sätze als Graph, gefärbt nach Lernstand (sicher, wackelt, offen); ein wackelnder Satz zieht alle mit, die auf ihm aufbauen; aus dem Sheet startet die Rekonstruktion.
Offen: welche Übungsformen den Gedankengang prüfen, wie der Apple Pencil am iPad für Beweise genutzt wird, wie Notiz, Lektion und Übung zusammenspielen und wie das ohne Vault funktioniert.

### Ergebnis des Vorsitzes

### Ideenkatalog

#### Der Querdenker
- **Kopfloser Beweis: Satz aus dem Beweis erschließen** – Jean bekommt einen vollständigen Beweis ohne Satz, notiert mit dem Pencil die Aussage und die tatsächlich verbrauchten Voraussetzungen, und die Runtime markiert jede übersehene Voraussetzung an der Zeile, die sie verbraucht. (Fast identisch mit „Satz aus dem Beweis zurückgewinnen“ des Grundprinzipien-Denkers, hier zusammengefasst.)
- **Lemmata nur auf Bestellung** – Jean beginnt beim Zielsatz und muss jedes Hilfsresultat als präzise Aussage aus einem knappen Budget bestellen, sodass der Abhängigkeitsbaum von oben nach unten aus seinem eigenen Bedarf entsteht.
- **Die Notiz, die mit dem Verstehen schrumpft** – Je sicherer ein Satz sitzt, desto mehr Abschnitte der Vorlage „Satz mit Beweis“ verschwinden und werden durch Jeans Pencil-Rekonstruktion ersetzt, bis nur Aussage und Handschrift bleiben.

#### Der Grundprinzipien-Denker
- **Satz aus dem Beweis zurückgewinnen** – Jean leitet aus einem Beweis ohne Aussage die kleinste Voraussetzungsmenge und die stärkste getragene Aussage ab, die Runtime zeigt überflüssige und fehlende Voraussetzungen samt Bruchzeile. (Zusammengefasst mit „Kopfloser Beweis“ des Querdenkers.)
- **Der Keim: eigene Ein-Satz-Idee als Karte** – Jean verdichtet jeden Beweis zu einem handschriftlichen Satz, aus dem er ihn später wieder aufbauen muss, und schreibt den Keim nach jedem Fehlschlag präziser.
- **Weltwechsel: welche Sätze überleben?** – Ein Labor tauscht die Grundstruktur (ℝ gegen ℚ, endlich gegen unendlich dimensional, Körper mit zwei Elementen), Jean sagt Überleben oder Fallen jedes Satzes voraus und benennt das tragende Axiom. (Fast identisch mit „Weltschalter“ des Expansionisten, hier zusammengefasst.)

#### Der Expansionist
- **Beweiszug-Atlas über alle Kurse** – Beweise werden in übertragbare Züge (Epsilon-Drittel, Teilfolge auswählen, Kern-Bild-Argument) zerlegt, und ein neuer Schritt „zug“ lässt Jean einen Beweisplan aus Zügen bauen, quer durch Analysis I, LA I, Stochastik I, TMUA und Abitur.
- **Weltschalter: Axiome abschalten, Theorie neu färben** – Board B auf Theorie-Ebene: Ein abgeschaltetes Axiom färbt das ganze Satz-Netz um, und Jean liefert für drei gefallene Sätze Gegenbeispiele. (Zusammengefasst mit „Weltwechsel“.)
- **Handschrift wird Jeans eigenes Skript** – Die Claude-API prüft Pencil-Beweise gegen ein Skelett und antwortet nur mit Prüferfragen, bestandene Beweise werden zu Skriptkapiteln nach der Vorlage.

#### Der Außenstehende
- **Souffleurkasten: Hilfe nur in kleinsten Dosen** – Beim freien Pencil-Beweis gibt der Souffleur gestuft Stichwort, Objekt oder ganzen Schritt, und Zahl und Tiefe der Hilfen ergeben den Lernstand im Satz-Netz.
- **Retroanalyse: Den Beweis rückwärts spielen** – Von der Behauptung aus legt Jean Zustandskarten rückwärts bis zu den Voraussetzungen; braucht ein Rückschritt Unvorausgesetztes, meldet das Brett eine „illegale Stellung“ mit Gegenbeispiel. (Verwandt mit „Kopfloser Beweis“, aber als schrittweise Rückwärtssuche.)
- **Mise en place vor dem Beweis** – Vor dem Beweis wählt Jean aus einer Schublade mit Ablenkern die nötigen Werkzeuge, danach wird die Planung mit dem tatsächlichen Gebrauch abgeglichen, und die Auswahl liefert Kanten im Satz-Netz.

#### Der Umsetzer
- **Die Vorlage wird zum Abhakraster** – Die Abschnitte der Vorlage „Satz mit Beweis“ werden Kriterien eines vorhandenen rubric-Schritts, nach einer Rekonstruktion auf leerem Blatt hakt Jean ab, was er wirklich hatte.
- **Welcher Satz trägt diese Zeile?** – Hinter den Schlüsselschritt jedes proof-Schritts kommt eine Auswahlfrage mit benachbarten Sätzen als Ablenkern, und jede richtige Antwort wird als Kante „baut auf“ gespeichert.
- **Streichkarten im Tagesmix** – Board B als Karten ohne Widget: Je Karte fällt eine Voraussetzung weg, Antwort sind Gegenbeispiel und Bruchzeile, kurz genug für das iPhone und auch ohne Vault als Lektionsschritt.

#### Hybride
- **Jean souffliert: der kleinste Anstoß als Prüfung** (Außenstehender, Grundprinzipien-Denker, Querdenker) – Ein Beweis bleibt an drei Schlüsselstellen stehen, Jean darf nur einen Anstoß aus höchstens drei Wörtern geben, und die drei bestandenen Anstöße bilden seinen Keim.
- **Keimprobe: Die Idee muss den Nachbarsatz tragen** (Grundprinzipien-Denker, Querdenker, Umsetzer) – Der Keim wird an einem ungesehenen Nachbarsatz geprüft (Bolzano-Weierstraß im ℝ², komplex, ohne Beschränktheit); reißt er, markiert Jean Bruchzeile und fehlende Voraussetzung.
- **Zug-Börse: Einsagen belasten übertragbare Beweiszüge** (Außenstehender, Expansionist, Umsetzer) – Souffleur-Hilfen belasten Beweiszüge statt Sätze, das Satz-Netz bekommt eine Zug-Schicht, und ein Zug gilt erst als sicher, wenn er in einem anderen Kurs (TMUA, Stochastik, Abitur) trägt.
- **Generalbass: Beweise über bezifferter Satzkette aussetzen** (Außenstehender, Umsetzer, Querdenker) – Am Blattrand steht je Beweiszeile nur die „Ziffer“ (tragender Satz oder verbrauchte Voraussetzung), Jean schreibt die Zeilen aus, die Ziffern dünnen mit dem Lernstand aus, und zuletzt beziffert er selbst, wobei jede Ziffer eine Kante im Satz-Netz wird.
- **Kaltprobe: Keim und Souffleur im Zweiwochentest** (Grundprinzipien-Denker, Außenstehender, Umsetzer) – Ein Messinstrument aus vorhandenen Schritttypen: Keim, nach sieben Tagen Rekonstruktion mit gestuften Hinweisen und rubric, nach zwei Wochen entscheidet eine vorab festgelegte Regel, welches Board als Nächstes gebaut wird.

### Was sich durchzieht

Drei Richtungen tauchten unabhängig bei mehreren Beratern auf. Erstens die Umkehr der Richtung: Voraussetzungen werden aus dem Mechanismus des Beweises gewonnen statt auswendig gelernt (Querdenker, Grundprinzipien-Denker, Außenstehender mit der Retroanalyse und Mise en place). Zweitens wird Hilfe dosiert und ausgeblendet und dient selbst als Lernstandsmaß (Souffleur, schrumpfende Notiz, Keim, Generalbass), und das Satz-Netz entsteht nebenbei aus Jeans Antworten, statt von Hand gezeichnet zu werden (Welcher Satz trägt diese Zeile, Mise en place, Lemmata auf Bestellung, Generalbass). Beim Weltwechsel kamen zwei Berater unabhängig zu derselben Idee, ein Hinweis, dass Board B auf Axiom-Ebene ein tragfähiger späterer Ausbau ist.

### Favorit: Generalbass: Beweise über bezifferter Satzkette aussetzen

- **Worum es geht:** Jeder Beweis wird im Lektions-JSON als Folge von Zeilen hinterlegt. Jede Zeile trägt eine Ziffer: die ID des Satzes, der sie möglich macht, oder der Voraussetzung, die sie verbraucht. Am iPad sieht Jean links nur diese Bezifferung und schreibt rechts mit dem Pencil die Zeilen aus. Danach deckt er je Zeile die Musterfassung auf und bewertet sich selbst. Mit wachsendem Lernstand verschwinden Ziffern in drei Dichtestufen (voll, halb, nur Rahmen), bis nur Voraussetzungen und Schlussziffer bleiben. In der letzten Stufe kehrt sich die Übung um (Kopfloser Beweis): Jean bekommt einen nackten Beweis und beziffert ihn selbst. Diese Auswahl ist automatisch prüfbar, mit zwei Versuchen wie überall in der Runtime, und jede richtige Ziffer wird zu einer Kante im Satz-Netz. Tippt Jean auf eine Voraussetzungsziffer, öffnet sich die Streichfrage aus Board B: Gegenbeispiel nennen, Bruchzeile zeigen.
- **Warum dieser:** Er deckt alle drei Teile des Erfolgskriteriums auf demselben Material ab: Rekonstruktion aus dem Gerüst, Begründung jeder Voraussetzung an der Zeile, die sie verbraucht, samt Gegenbeispiel, und die Abhängigkeit „welcher Satz baut auf welchem auf“ als Nebenprodukt der Übung. Originell ist, dass die Hilfe nicht über Wortlaut-Hinweise dosiert wird, sondern nur über Abhängigkeiten. Dadurch sind Übung, Board B und Board C keine drei getrennten Bausteine, sondern drei Ansichten derselben Datenstruktur. Er kommt als Runtime-Widget ohne neuen Build aus und hängt nicht vom Vault ab.
- **Umsetzungsskizze:**
  1. Datenmodell festlegen: eine kursweite Satzliste (ID, Name, Kurs, optional Vault-Notiz) und im proof-Schritt je Zeile `text`, `ziffer` (Typ „satz“ oder „vor“ plus ID) und optional `gegenbeispiel`. Pilot ist Bolzano-Weierstraß, übernommen aus „Beweis in Schritten“ der Beispielnotiz.
  2. Runtime-Widget `generalbass` in lw.js: Ziffernspalte im Inhalt (kein Liquid Glass), Musterzeile hinter „Aufdecken“, Selbstbewertung je Zeile mit Text plus Symbol (trägt, wackelt, fehlt), damit nichts nur über Farbe läuft. Die Dichtestufe wählt man über ein segmentiertes Steuerelement mit drei Segmenten in der Leiste. Geschrieben wird am iPad auf dem vorhandenen Notizblatt in geteilter Ansicht, am iPhone entfällt das Ausschreiben und es bleiben Bezifferung und Streichfragen.
  3. Stufenlogik: zwei saubere Durchgänge heben die Dichtestufe, eine Zeile mit „fehlt“ senkt sie. Voraussetzungsziffern öffnen die Streichfrage als Sheet mit Grabber in mittlerer Höhe.
  4. Umkehrstufe: nackter Beweis, Jean wählt je Zeile die Ziffer aus der Satzliste. Richtige Antworten werden als Kanten im Lernstand gespeichert, der Status je Satz (sicher, wackelt, offen) folgt aus der erreichten Dichtestufe und speist später das Satz-Netz.
  5. Ausrollen auf sechs Sätze (drei aus Analysis I, drei aus LA I). In den Vault-Notizen bekommt „Beweis in Schritten“ die Ziffern optional in Klammern, nicht als Pflicht.
- **Größte offene Frage:** Reicht die Ziffer allein, also nur der Name des tragenden Satzes oder der verbrauchten Voraussetzung, als Gerüst, damit Jean eine Beweiszeile tatsächlich ausschreiben kann, oder braucht die Stufe „voll“ zusätzlich ein Stichwort je Zeile, und wie werden reine Rechenzeilen ohne tragenden Satz beziffert?

### Erster Schritt

Den Abschnitt „Beweis in Schritten“ der Notiz „Satz von Bolzano-Weierstraß“ als Zeilenfolge in die zugehörige Lektion unter `C:\Users\jedue\Projekte\lernwerk\content\courses\*\lessons\` übernehmen und jede Zeile mit einem Feld `ziffer` versehen. Der Schritt läuft zunächst ohne neues Widget: Die Ziffern stehen als reine Liste in einem vorhandenen proof- oder rubric-Schritt. Dann schreibt Jean den Beweis einmal am iPad nur anhand der Ziffern auf dem Notizblatt aus. Das klärt die offene Frage, bevor in lw.js Code entsteht.

### Vorschläge der Berater

#### Der Querdenker

**Titel:** Kopfloser Beweis: Satz aus dem Beweis erschließen

**Kern:** Jean bekommt einen vollständigen Beweis ohne Satz darüber, etwa die Intervallhalbierung bei Bolzano-Weierstraß oder den Austauschschritt beim Steinitzschen Austauschsatz. Er notiert mit dem Pencil die Aussage, die der Beweis tatsächlich zeigt, und dazu alle Voraussetzungen, die darin wirklich verwendet werden. Die Runtime zeigt daneben den Originalsatz und markiert jede Voraussetzung, die Jean übersehen hat, an der Beweiszeile, die sie verbraucht.

**Was daran neu ist:** Gewöhnlich führt der Satz zum Beweis, hier ist es umgekehrt: Die Voraussetzungen ergeben sich aus dem Gedankengang, statt dass Jean sie auswendig lernt.

**Erster Schritt:** Einen Schritttyp `headless` in lw.js anlegen, der Beweiszeilen mit IDs der Voraussetzungen versieht, und ihn an Bolzano-Weierstraß erproben.

**Titel:** Lemmata nur auf Bestellung

**Kern:** Jean beginnt oben bei einem Zielsatz, etwa der Dimensionsformel. Er bekommt kein Fundament, sondern muss jedes Hilfsresultat, das er braucht, als präzise Aussage bestellen. Die App liefert ein Lemma nur, wenn die Bestellung inhaltlich zu einem echten Satz passt. Jede Bestellung kostet Punkte aus einem kleinen Budget. So entsteht der Abhängigkeitsbaum von oben nach unten, aus Jeans eigenem Bedarf.

**Was daran neu ist:** Die Abhängigkeiten werden nicht vorgegeben und auch nicht als Graph angesehen, sondern als Nachfrage erzeugt: Jean merkt selbst, welchen Satz er braucht, bevor er ihn kennt.

**Erster Schritt:** Für einen Satz der Linearen Algebra I eine Lemma-Liste mit Schlüsselbegriffen anlegen, gegen die freie Bestellungen geprüft werden.

**Titel:** Die Notiz, die mit dem Verstehen schrumpft

**Kern:** Notizen und Lektionen wachsen sonst mit dem Lernen. Hier ist es umgekehrt: Je sicherer ein Satz sitzt, desto mehr Abschnitte der Vorlage „Satz mit Beweis“ werden ausgeblendet, zuerst der Beweis in Schritten, dann die Beweisidee, zuletzt die Voraussetzungen. An die Stelle jedes ausgeblendeten Abschnitts tritt Jeans eigene Pencil-Rekonstruktion. Am Ende bleiben die Aussage und seine Handschrift. Ohne Vault läuft dasselbe auf der Lektionskarte.

**Was daran neu ist:** Der Fortschritt zeigt sich daran, wie viel Fremdtext verschwunden ist, nicht an gesammelten Punkten. Ausblenden ist die Belohnung, nicht der Verlust.

**Erster Schritt:** In der Runtime je Abschnitt der Vorlage einen Ausblendzustand an den Lernstand koppeln und Rekonstruktionen als Bild pro Abschnitt speichern.

#### Der Grundprinzipien-Denker

**Titel:** Satz aus dem Beweis zurückgewinnen

**Kern:** Die Lektion kehrt die Richtung um. Jean bekommt einen vollständigen Beweis ohne Satzaussage und ohne Voraussetzungen. Mit dem Pencil markiert er jede Zeile, in der eine Annahme stillschweigend verwendet wird, und formuliert daraus die kleinste Voraussetzungsmenge und die stärkste Aussage, die dieser Beweis trägt. Danach vergleicht die Runtime seine Fassung mit dem Lehrbuchsatz: Hat er eine Voraussetzung zu viel, zeigt sie die überflüssige; fehlt eine, zeigt sie die Zeile, die ohne sie nicht gilt.

**Was daran neu ist:** Voraussetzungen werden aus dem Mechanismus des Beweises gewonnen statt auswendig gelernt und anschließend geprüft.

**Erster Schritt:** Den Beweis von Bolzano-Weierstraß aus der Beispielnotiz als Schritt `proof` im Modus „ohne Aussage“ aufbereiten, mit Zeilenmarken und einer hinterlegten Minimalmenge der Voraussetzungen.

**Titel:** Der Keim: eigene Ein-Satz-Idee als Karte

**Kern:** Nach jedem Beweis schreibt Jean von Hand höchstens einen Satz als Keim, etwa „Halbieren und die Hälfte mit unendlich vielen Gliedern behalten“. Die Wiederholung fragt später nicht nach dem Satz, sondern zeigt nur diesen Keim. Jean muss daraus den ganzen Beweis auf dem Notizblatt wieder aufbauen und bewertet am Ende, ob der Keim gereicht hat. Reicht er nicht, schreibt er ihn neu. So wird der Keim mit der Zeit zur kürzesten tragfähigen Idee.

**Was daran neu ist:** Die Abfragekarte ist Jeans eigene Verdichtung und wird nach jedem Fehlschlag präziser.

**Erster Schritt:** Ein Feld `keim` im Lernstand je Satz anlegen, das lokal gespeichert und nur auf Wunsch in den Abfrage-Callout der Notiz gespiegelt wird.

**Titel:** Weltwechsel: welche Sätze überleben?

**Kern:** Ein Labor tauscht die zugrunde liegende Welt aus, etwa ℝ gegen ℚ, endliche gegen unendliche Dimension oder ℝ gegen den Körper mit zwei Elementen. Jean sagt für jeden Satz seines Kurses voraus, ob er dort noch gilt, und tippt bei „fällt“ das tragende Axiom oder den Vorgängersatz an. Danach zeigt die Runtime für jeden gefallenen Satz ein konkretes Gegenbeispiel aus dieser Welt. Abhängigkeiten werden so als gemeinsames Fallen sichtbar, und Analysis und Lineare Algebra werden in einem Durchgang verknüpft.

**Was daran neu ist:** Abhängigkeiten werden erfahrbar, indem man das Fundament austauscht und beobachtet, was mitfällt.

**Erster Schritt:** Als Runtime-Widget die Welt ℚ mit zehn Analysis-Sätzen bauen, von Supremum über Zwischenwertsatz bis Bolzano-Weierstraß, und je Satz ein Gegenbeispiel aus ℚ hinterlegen.

#### Der Expansionist

**Titel:** Beweiszug-Atlas über alle Kurse

**Kern:** Jeder Beweis wird in wiederverwendbare Beweiszüge zerlegt, etwa Epsilon-Drittel, Teilfolge auswählen, Supremum als Widerspruchsquelle, Dimension zählen oder Kern-Bild-Argument. Jeder Zug ist ein eigenes Objekt mit Karte, Minimalbeispiel und Liste aller Sätze, die ihn nutzen, in Analysis I, LA I, Stochastik I, TMUA Paper 2 und Abitur. Ein neuer Runtime-Schritt „zug“ legt Jean einen unbekannten Satz vor; er wählt mit dem Pencil die Züge und ordnet sie zu einem Beweisplan, bevor er ausformuliert. So wächst ein Werkzeugkasten, der quer durch die Fächer verknüpft statt Satz für Satz zu lernen.

**Was daran neu ist:** Die Einheit des Lernens ist der übertragbare Zug, nicht der einzelne Satz, und dieser Zug wird zur Achse, die alle Mathematikkurse verbindet.

**Erster Schritt:** 20 Kernsätze aus Analysis I und LA I in einer JSON-Datei mit 8 bis 10 Zügen auszeichnen und daraus die erste Zugkarte bauen.

**Titel:** Weltschalter: Axiome abschalten, Theorie neu färben

**Kern:** Board B wird vom einzelnen Satz auf ganze Theorien gehoben: Jean schaltet nicht eine Voraussetzung ab, sondern ein Axiom der Struktur, also Vollständigkeit (R wird zu Q), Körper wird zu Ring (Z statt Q) oder Charakteristik 2. Das Satz-Netz aus Board C färbt sich sofort um und zeigt, welche Sätze in dieser Welt fallen, welche überleben und an welcher Kante der Bruch weiterläuft. Jean muss für drei gefallene Sätze das Gegenbeispiel aus der neuen Welt liefern.

**Was daran neu ist:** Gegenbeispiele entstehen nicht mehr einzeln, sondern als Folge eines einzigen Axioms, das sichtbar durch die ganze Abhängigkeitsstruktur wirkt.

**Erster Schritt:** Den Schalter „Vollständigkeit aus“ als Runtime-Widget über 12 Sätze von Supremum bis Zwischenwertsatz bauen.

**Titel:** Handschrift wird Jeans eigenes Skript

**Kern:** Jeder Beweis, den Jean am iPad mit dem Pencil schreibt, prüft die Claude-API Schritt für Schritt gegen das Beweisskelett. Rückmeldung gibt es nur in Fragen, wie es ein Prüfer in der mündlichen Prüfung tun würde: „Warum darfst du hier eine Teilfolge wählen?“ Ein bestandener Beweis wird automatisch zu einem Kapitel nach der Vorlage „Satz mit Beweis“, in der App gespeichert und optional in den Vault gespiegelt. Am Semesterende liegt ein vollständiges, selbst geschriebenes Skript für die Klausur vor.

**Was daran neu ist:** Aus der Übung wird ein Produkt, das als Lehrbuch dauerhaft bleibt, und die Prüfung erfolgt im Dialog statt über einen Abgleich mit der Musterlösung.

**Erster Schritt:** Den Satz von Bolzano-Weierstraß als Pilot nehmen: PencilKit-Seite, OCR, ein Claude-Aufruf mit Skelett und Ablage als Skriptkapitel.

#### Der Außenstehende

**Titel:** Souffleurkasten: Hilfe nur in kleinsten Dosen

**Kern:** Aus dem Theater: Der Souffleur sagt nie die ganze Szene vor, sondern nur das nächste Wort. Jean schreibt einen Beweis mit dem Pencil frei auf ein Blatt. Wenn er hängt, tippt er auf den Souffleur. Der gibt gestuft den kleinsten möglichen Anstoß: zuerst ein Stichwort, dann das nächste Objekt (etwa „Teilfolge“), dann den ganzen Schritt. Wie oft und wie tief souffliert wurde, wird zum Lernstand des Satzes (sicher, wackelt, offen) und füllt damit das Satz-Netz.

**Was daran neu ist:** Gemessen wird, wie viel Hilfe Jean für die Rekonstruktion braucht, und nicht, ob die Antwort am Ende stimmt.

**Erster Schritt:** Für Bolzano-Weierstraß je Beweisschritt drei Hilfestufen im Lektions-JSON hinterlegen und als Runtime-Widget neben dem Notizblatt anbieten.

**Titel:** Retroanalyse: Den Beweis rückwärts spielen

**Kern:** Aus dem Schach: Bei der Retroanalyse steht eine Endstellung auf dem Brett, und man fragt, welcher Zug sie erzeugt haben muss. Die Runtime zeigt nur die Behauptung, etwa „f nimmt auf [a,b] ein Maximum an“. Jean legt Karte für Karte den Zustand davor, bis er bei den Voraussetzungen ankommt. Verlangt ein Rückschritt etwas, das nicht vorausgesetzt ist, meldet das Brett eine „illegale Stellung“ und nennt die fehlende Bedingung samt Gegenbeispiel.

**Was daran neu ist:** Die Voraussetzungen ergeben sich als zwingender Endpunkt der Rückwärtssuche, statt dass sie vorab auswendig gelernt werden.

**Erster Schritt:** Einen neuen Schritttyp „retro“ für zwei Sätze anlegen: Zustandskarten mit erlaubten Vorgängern und je einer Meldung für illegale Stellungen.

**Titel:** Mise en place vor dem Beweis

**Kern:** Aus der Profiküche: Bevor gekocht wird, steht alles Nötige abgewogen auf dem Tablett. Vor jedem Beweis zieht Jean aus einer Schublade mit Definitionen, Sätzen und Ablenkern die Werkzeuge, die er brauchen wird. Erst dann beginnt der Beweis. Greift er unterwegs zu etwas, das nicht auf dem Tablett liegt, wird das vermerkt. Bleibt am Ende etwas ungenutzt liegen, fragt die App nach: überflüssiges Werkzeug oder eine Voraussetzung, deren Rolle unklar ist? Die Auswahl auf dem Tablett ergibt zugleich die Kanten im Satz-Netz.

**Was daran neu ist:** Welcher Satz auf welchem aufbaut, wird vor dem Beweis als Planung abgefragt und am Ende mit dem tatsächlichen Gebrauch abgeglichen. Das Netz entsteht dabei aus Jeans eigener Arbeit.

**Erster Schritt:** Für drei zentrale Sätze aus Analysis I je eine Schublade mit 8 Werkzeugen (davon 3 Ablenker) aus den Kursdaten zusammenstellen, unabhängig vom Vault.

#### Der Umsetzer

**Titel:** Die Vorlage wird zum Abhakraster

**Kern:** Die neun Abschnitte der Vorlage „Satz mit Beweis“ werden ohne neuen Code zu den Kriterien eines vorhandenen rubric-Schritts. Jean bekommt nur den Namen des Satzes und schreibt mit dem Pencil auf das leere Notizblatt: Idee, Voraussetzungen, Gegenbeispiel, Schlüsselschritt. Danach öffnet sich die Musterfassung, und er hakt Abschnitt für Abschnitt ab, was er wirklich rekonstruiert hat. Nach zwei Wochen mit fünf Sätzen zeigt sich, welche Abschnitte regelmäßig fehlen. Genau dort setzt dann der weitere Ausbau an.

**Was daran neu ist:** Die Notizvorlage legt zugleich fest, wie die Prüfung bewertet wird, und das ohne zusätzliche Bewertungslogik.

**Erster Schritt:** Am Montag eine JSON-Lektion zum Satz von Bolzano-Weierstraß anlegen: einen rubric-Schritt, dessen Kriterien die Überschriften der Vorlage sind, davor den Auftrag „auf leerem Blatt rekonstruieren“.

**Titel:** Welcher Satz trägt diese Zeile?

**Kern:** Hinter den Schlüsselschritt jedes vorhandenen proof-Schritts kommt eine Auswahlfrage: Welcher frühere Satz macht diese Zeile möglich? Als falsche Antworten stehen benachbarte Sätze zur Wahl, etwa der Zwischenwertsatz neben dem Satz vom Maximum oder der Rangsatz neben dem Austauschlemma. Jede richtige Antwort wird als Kante „baut auf“ gespeichert. Das Satz-Netz entsteht so nebenbei aus Übungsantworten und muss nicht vorher von Hand gezeichnet werden.

**Was daran neu ist:** Den Graphen baut Jean selbst, indem er die Fragen beantwortet, und bei falschen Antworten ist die Kante noch offen.

**Erster Schritt:** In zehn bestehende Beweis-Lektionen der Analysis I je einen Auswahlschritt mit einem Feld `stuetzt` einfügen und nach einer Woche die gesammelten Kanten als Liste ausgeben.

**Titel:** Streichkarten im Tagesmix

**Kern:** Board B wird zuerst ohne Widget erprobt, nur mit Karten: „Bolzano-Weierstraß ohne Beschränktheit: Gegenbeispiel und Bruchstelle?“ Jede Karte nimmt genau eine Voraussetzung weg. Die Antwort nennt in zwei Stichpunkten das Gegenbeispiel und die Beweiszeile, die bricht, und Jean hakt beides ab. Die Karten laufen im vorhandenen Tagesmix am iPhone und brauchen je zwei Minuten. Ohne Vault erscheinen dieselben Karten als Schritte in der Lektion.

**Was daran neu ist:** „Voraussetzung streichen“ lässt sich so testen, bevor ein Labor gebaut wird, und der Test läuft in kurzen Einheiten statt in langen Sitzungen.

**Erster Schritt:** In die Bolzano-Weierstraß-Notiz drei Abfrage-Callouts schreiben, je einen pro Voraussetzung, und die gleichen drei Fragen als Schritte in die zugehörige Lektion kopieren.

Relevante Dateien: C:\Users\jedue\OneDrive\Dokumente\Obsidian Vault\02 Wiki\Lernwerk\Vorlage - Satz mit Beweis.md sowie die Lektionen unter C:\Users\jedue\Projekte\lernwerk\content\courses\*\lessons\*.json

### Hybride aus der Kreuzbefruchtung

Zuordnung der Sets: Set A = Der Außenstehende; Set B = Der Querdenker; Set C = Der Expansionist; Set D = Der Umsetzer; Set E = Der Grundprinzipien-Denker

#### Hybrid von Der Querdenker

**Titel:** Jean souffliert: der kleinste Anstoß als Prüfung

**Kombiniert:** A1 + E2 + B2

**Kern:** Die Rollen sind vertauscht. Ein Beweis, etwa der von Bolzano-Weierstraß, läuft in der Runtime Zeile für Zeile ab und bleibt an den drei Schlüsselstellen stehen, als hätte ein Kommilitone den Faden verloren. Jean darf nicht weiterschreiben. Er darf nur soufflieren: höchstens drei Wörter mit dem Pencil, zum Beispiel „Hälfte mit unendlich vielen“. Die Runtime prüft den Anstoß gegen eine Liste von Schlüsselbegriffen und spielt erst dann weiter. Ein zu langer oder unpassender Anstoß kostet einen Versuch. Die drei bestandenen Anstöße bilden zusammen Jeans Keim, der in der Wiederholung als Karte zurückkommt.

**Was durch die Kombination neu entsteht:** Gemessen wird, wie wenig Jean sagen muss, um einen fremden Gedankengang wieder in Gang zu bringen, und nicht, wie viel Hilfe er selbst braucht.

**Erster Schritt:** In lw.js einen Schritttyp „souffleur“ anlegen, der im Lektions-JSON für die drei Haltestellen des Bolzano-Weierstraß-Beweises je eine Begriffsliste hinterlegt.

#### Hybrid von Der Grundprinzipien-Denker

**Titel:** Keimprobe: Die Idee muss den Nachbarsatz tragen

**Kombiniert:** E2 + B3 + D3

**Kern:** Ein Beweis ist erst verstanden, wenn seine Idee mehr hervorbringt als den einen Beweis, den Jean auswendig kennt. Deshalb verdichtet Jean den Beweis zu einem handschriftlichen Keim (E2). In der Notiz werden Abschnitte ausgeblendet, sobald der Keim trägt (B3). Geprüft wird der Keim aber an einem Nachbarsatz, den Jean noch nicht gesehen hat: Bolzano-Weierstraß im R², für komplexe Folgen oder ohne Beschränktheit (D3). Trägt der Keim dort, gilt der Satz als sicher. Reißt er, markiert Jean mit dem Pencil die Zeile, an der er bricht, und die fehlende Voraussetzung, und schreibt den Keim neu.

**Was durch die Kombination neu entsteht:** Der Lernstand misst, ob die Idee auf andere Sätze übertragbar ist, statt ob Jean den Beweis wiedergeben kann.

**Erster Schritt:** Für Bolzano-Weierstraß eine Lektion anlegen, ohne Vault-Pflicht: Keim-Feld, drei Nachbarsätze als rubric-Schritte, Kriterien „trägt“ und „reißt an Zeile“.

#### Hybrid von Der Expansionist

**Titel:** Zug-Börse: Einsagen belasten übertragbare Beweiszüge

**Kombiniert:** A1 + C1 + D2

**Kern:** In der zweiten Stufe sagt der Souffleur kein Stichwort mehr ein. Er nennt einen Beweiszug aus dem Atlas, etwa „Extremalelement als Widerspruchsquelle“. Jede Einsage belastet damit den Zug und nicht nur den Satz. Das Satz-Netz bekommt zwei Schichten: oben die Sätze, darunter die Züge. Die D2-Frage „Welcher Satz trägt diese Zeile?“ zieht die Kanten zwischen den Schichten. Gelingt ein Zug in drei Sätzen ohne Einsage, legt die Runtime einen unbekannten Beweis aus einem anderen Kurs vor, der denselben Zug braucht: TMUA Paper 2, Stochastik I oder eine Abitur-Begründung. Erst wenn der Zug auch dort trägt, gilt er als sicher.

**Was durch die Kombination neu entsteht:** Der Lernstand wird am übertragbaren Zug gemessen und erst durch die Übertragung in einen anderen Kurs bestätigt, sodass ein Beweis aus Analysis I direkt die TMUA- und Stochastik-Vorbereitung steuert.

**Erster Schritt:** Den Satz vom Maximum, den Zwischenwertsatz und eine TMUA-Aufgabe mit kleinstem Gegenbeispiel mit diesem Zug auszeichnen und je drei Souffleur-Stufen hinterlegen.

#### Hybrid von Der Außenstehende

**Titel:** Generalbass: Beweise über bezifferter Satzkette aussetzen

**Kombiniert:** A1 + D2 + B3

**Kern:** Die Idee kommt aus der Barockmusik. Der Continuo-Spieler bekommt nur die Basslinie mit Ziffern und spielt die Harmonien selbst aus. Anfänger erhalten dicht bezifferte Bässe, Könner fast nackte. Hier zeigt das Pencil-Blatt am linken Rand nur die Bezifferung des Beweises: je Zeile den Satz, der sie trägt, oder die Voraussetzung, die sie verbraucht, etwa „Monotonie-Kriterium“ oder „Beschränktheit“. Jean schreibt die Zeilen rechts aus. Je sicherer er wird, desto mehr Ziffern verschwinden, bis nur die Voraussetzungen und die Schlussziffer bleiben. Zuletzt beziffert Jean einen eigenen Beweis selbst, und jede Ziffer wird zu einer Kante im Satz-Netz.

**Was durch die Kombination neu entsteht:** Die Hilfe wird nicht über Hinweise zum Wortlaut dosiert, sondern nur über Abhängigkeiten, sodass die Übung zur Rekonstruktion und der Aufbau des Satz-Netzes auf demselben Material beruhen.

**Erster Schritt:** Für Bolzano-Weierstraß im Lektions-JSON je Beweiszeile ein Feld `ziffer` mit der ID des Satzes anlegen und drei Dichtestufen (voll, halb, nur Rahmen) als Runtime-Widget neben dem Notizblatt anzeigen.

#### Hybrid von Der Umsetzer

**Titel:** Kaltprobe: Keim und Souffleur im Zweiwochentest

**Kombiniert:** E2 + A1 + D1

**Kern:** Nach jedem Beweis schreibt Jean mit dem Pencil einen Keim aus einem einzigen Satz. Sieben Tage später folgt die Kaltprobe. Er sieht nur den Satznamen und den Keim, dazu ein leeres Notizblatt. Daneben liegen drei gestufte Souffleur-Hinweise als aufklappbare Schritte. Danach hakt er im vorhandenen rubric-Schritt die Abschnitte der Vorlage ab und notiert, welche Hinweisstufe er gebraucht hat. Nach zwei Wochen mit sechs Sätzen (drei aus Analysis I, drei aus LA I) entscheidet eine vorher festgelegte Regel. Reicht der Keim meist ohne Hinweis, wird das Keim-Feld gebaut. Fallen die Voraussetzungen trotz Hinweis immer wieder aus, kommt zuerst „Voraussetzung streichen“.

**Was durch die Kombination neu entsteht:** Drei Ideen werden zu einem Messinstrument mit Entscheidungsregel. Es kommt mit den vorhandenen Schritttypen aus und legt fest, welches Board als Nächstes gebaut wird.

**Erster Schritt:** Am Montag eine JSON-Lektion zu Bolzano-Weierstraß anlegen, mit dem Auftrag für den Keim, drei Hinweisschritten und einer rubric mit den Überschriften der Vorlage.
