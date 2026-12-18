# Übergabe aus dem Claude-Chat (Stand 13.12.2026)

## Fertig und getestet (nur in Chromium, nicht auf dem Gerät)
Laborstufe „Bruchstelle“: Widget `bruchstelle` plus Lektion `ma-bruchstelle-1923` (Mathematik Oberstufe, nach `ma-wachstum`, Rücklink von `ll-ahamed-03`). Dateien in `bruchstelle/`. Der Patch wurde gegen Commit 270a171 gebaut, HEAD ist inzwischen weiter: `runtime.json`, `index.html` und beide `course.json` per Hand zusammenführen (Diff liegt bei), nicht blind überschreiben. Neue Dateien (Widget, Lektion) können direkt nach `content/` kopiert werden. Runtime-Version dabei erhöhen.
Datenfehler beachten: Monatsmittel November 1923 = 2.193.600 Mio. Mark (Statistisches Reichsamt 1925, S. 6), nicht 4,2 Billionen.

## Entworfen, noch nicht im Repo
- Vault-Notizen: `vault/Satz von Bolzano-Weierstraß.md` (Ziel: Analysis I) und `vault/Vorlage - Satz mit Beweis.md` (Ziel: Lernwerk-Ordner). Zweck: Beweisgedankengang und tiefes Verständnis.
- Design-Boards (Favorit, Labore, Bücher, Verknüpfung, App-Icons, Laboraufbau, Uni-Notizen) lagen als PNG im Chat.

## Offen, in dieser Reihenfolge
1. Patch einpflegen, in der Runtime prüfen, committen und pushen.
2. Vault-Notizen übernehmen; Analysis I und Lineare Algebra I um Satz-mit-Beweis-Notizen ausbauen.
3. Videobeweis: Runtime-Teil und Swift-Einstieg aus dem Fehlerprotokoll.
4. Bücher: Randspalten und Streitfrage ausarbeiten.
5. Kontrast: Akzent als Text #C34A29 (4,58:1); Fachfarben im Dunkelmodus aufhellen (Physik #7281C1, Aufnahmetests #BC60C7, Mathe #DA576B, Bücher #9E7E5C); Asset-Katalog prüfen.
6. Neue IPA über die GitHub Action bauen.
