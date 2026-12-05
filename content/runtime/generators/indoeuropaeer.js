/* The Indo-Europeans (ethnology, chapter »Die Indoeuropäer«). Own wording; findings as published.
 *   eth-ie          statements on language family, reconstruction, homeland debate, ancient DNA, myth and ideology
 *   eth-ie-wer      researchers and their theses (match, choice, reverse)
 *   eth-ie-woerter  reconstructed roots (levels 1-2), Grimm's law (3), centum and satem (4)
 *   eth-ie-belege   evidence and hypotheses: sort by the hypothesis it supports (1-2), controversy map with + and − (3-4)
 *   eth-ie-zeit     cultures and events before Christ on a timeline */
(function () {
  "use strict";
  const LW = window.LW;
  const F = LW.forms;
  const pickFrom = (byLevel, level, G) => G.pick(byLevel[level] || byLevel[1])(level, G);

  // ---------------------------------------------------------------- statements
  const STMT = { 1: ["tf"], 2: ["tf", "sort"], 3: ["multi", "sort"], 4: ["spot", "multi"] };
  const IE = F.statements([
    { lv: 1, ok: true, md: "»Indoeuropäisch« bezeichnet eine Sprachfamilie, nicht ein Volk.", why: "Sprachen werden auch übernommen, ohne dass Menschen wandern. Sprache, Abstammung und Kultur fallen oft auseinander." },
    { lv: 1, ok: true, md: "Hindi, Persisch, Russisch, Griechisch und Deutsch gehören zur indoeuropäischen Sprachfamilie.", why: "Sie gehen auf eine gemeinsame, erschlossene Ursprache zurück." },
    { lv: 1, ok: false, md: "Finnisch und Ungarisch sind indoeuropäische Sprachen.", why: "Beide sind uralisch, Baskisch ist eine isolierte Sprache. Auch mitten in Europa gibt es also nicht-indoeuropäische Sprachen." },
    { lv: 1, ok: true, md: "William Jones vermutete 1786, dass Sanskrit, Griechisch und Latein aus einer gemeinsamen Quelle stammen.", why: "Er sprach als Richter in Kalkutta von einer Quelle, die vielleicht nicht mehr existiert." },
    { lv: 1, ok: false, md: "Die Ursprache der Indoeuropäer ist in alten Inschriften überliefert.", why: "Sie ist nirgends überliefert, sondern aus den Tochtersprachen erschlossen. Rekonstruierte Formen tragen deshalb ein Sternchen." },
    { lv: 1, ok: true, md: "Die Jamnaja-Kultur war eine Hirtengesellschaft der pontisch-kaspischen Steppe mit Wagen und Grabhügeln.", why: "Ab etwa 3300 v. Chr. reichte sie von der Donau bis zum Ural." },
    { lv: 1, ok: false, md: "Die Anatolien-Hypothese verbindet die Ausbreitung der indoeuropäischen Sprachen mit Hirten aus der Steppe.", why: "Sie verbindet sie mit dem Ackerbau, der sich ab etwa 7000 v. Chr. von Anatolien aus verbreitete (Renfrew 1987)." },
    { lv: 1, ok: true, md: "Hethitisch ist die älteste schriftlich bezeugte indoeuropäische Sprache.", why: "Hethitische Namen und Wörter stehen um 1900 v. Chr. in assyrischen Handelstexten aus Kaneš; längere Texte folgen ab dem 17. Jahrhundert v. Chr." },
    { lv: 2, ok: true, md: "Rekonstruktion beruht auf regelmäßigen Lautentsprechungen, nicht auf bloßer Ähnlichkeit.", why: "Lateinisch p entspricht germanisch f in vielen Wörtern: pater und father, piscis und fish, pēs und foot." },
    { lv: 2, ok: false, md: "Lateinisch habēre und englisch have sind verwandt, weil sie ähnlich klingen.", why: "Nach dem Grimmschen Gesetz entspricht lateinischem c germanisches h: have gehört zu lateinisch capere »fassen«, habēre eher zu give." },
    { lv: 2, ok: true, md: "Das Wort für »hundert« trennt Kentum- und Satem-Sprachen: lateinisch centum, avestisch satəm.", why: "In den Satem-Sprachen wurden die alten palatalen Verschlusslaute zu Zischlauten." },
    { lv: 2, ok: false, md: "Die Kentum-Sprachen liegen alle im Westen, die Satem-Sprachen alle im Osten.", why: "Tocharisch, im Tarimbecken im heutigen Westchina gesprochen, ist eine Kentum-Sprache. Satem ist eine gemeinsame Neuerung einiger Zweige, keine Himmelsrichtung." },
    { lv: 2, ok: true, md: "Saussure erschloss 1879 verlorene Laute der Ursprache, die das Hethitische später bestätigte.", why: "Das Hethitische schreibt an solchen Stellen ḫ, etwa ḫant- »Vorderseite« zu lateinisch ante. Man nennt diese Laute Laryngale." },
    { lv: 2, ok: true, md: "Für die Ursprache lassen sich Wörter für Rad, Achse und Joch rekonstruieren.", why: "Etwa \\*kʷékʷlos »Rad« (sanskr. cakrá-, griech. kúklos, engl. wheel) und \\*yugóm »Joch«." },
    { lv: 2, ok: false, md: "Weil sich kein gemeinsames Wort für »Meer« rekonstruieren lässt, lebten die Sprecher der Ursprache sicher nie am Meer.", why: "Fehlende Wörter beweisen wenig: Wörter gehen verloren oder werden ersetzt." },
    { lv: 2, ok: true, md: "Die frühesten Belege für Wagen mit Rädern stammen aus der Zeit um 3500 v. Chr.", why: "Etwa die Ritzzeichnung auf dem Gefäß von Bronocice in Polen und Bildzeichen aus Uruk. Darauf beruht das Rad-Argument gegen eine sehr frühe Aufspaltung." },
    { lv: 3, ok: true, md: "Nach Haak et al. (2015) stammen etwa drei Viertel der Abstammung der Schnurkeramiker in Deutschland von Jamnaja-ähnlichen Menschen.", why: "Das deutet auf eine große Einwanderung aus der Steppe ins Herz Europas hin." },
    { lv: 3, ok: false, md: "Alte DNA zeigt direkt, welche Sprache ein Mensch gesprochen hat.", why: "Gene und Sprache sind verschiedene Dinge. DNA zeigt Abstammung und die Bewegung von Menschen; einen Sprachwechsel muss man daraus erst erschließen." },
    { lv: 3, ok: true, md: "In Iberien trugen Menschen mit Glockenbecher-Keramik kaum Steppenabstammung, in Britannien viel.", why: "Olalde et al. (2018): Nach Iberien verbreitete sich vor allem die Kultur, nach Britannien kamen viele Menschen." },
    { lv: 3, ok: true, md: "In Britannien wurde mit der Glockenbecher-Zeit etwa 90 Prozent des Genpools innerhalb weniger Jahrhunderte ersetzt.", why: "Olalde et al. 2018. Ersetzt heißt: Nachkommen der Neuankömmlinge stellten später fast die ganze Bevölkerung, nicht notwendig, dass die früheren getötet wurden." },
    { lv: 3, ok: false, md: "Die Isotope aus dem Lechtal zeigen, dass vor allem die Männer von auswärts kamen.", why: "Umgekehrt: Die meisten Frauen wuchsen anderswo auf, die Männer blieben am Ort. Das spricht für Patrilokalität (Knipper et al. 2017)." },
    { lv: 3, ok: true, md: "Für die Ursprache lassen sich Wörter für die Familie des Ehemanns rekonstruieren, kaum für die der Ehefrau.", why: "Etwa \\*swéḱuros »Schwiegervater« aus Sicht der Frau. Das passt dazu, dass die Frau in die Familie ihres Mannes zog." },
    { lv: 3, ok: true, md: "Bayes-Stammbäume von Gray und Atkinson (2003) und Bouckaert et al. (2012) datieren die Ursprache auf 8000 bis 9500 Jahre.", why: "Das passt zur Anatolien-Hypothese und widerspricht dem Rad-Argument." },
    { lv: 3, ok: false, md: "Chang et al. (2015) erhalten mit ihren Stammbäumen ein höheres Alter als Gray und Atkinson.", why: "Weil sie alte Sprachen als Vorfahren heutiger festlegen, erhalten sie ein jüngeres Alter von etwa 6500 bis 5500 Jahren, passend zur Steppe." },
    { lv: 3, ok: true, md: "Moderne Hauspferde stammen von Pferden an unterer Wolga und Don ab und verbreiteten sich erst ab etwa 2200 v. Chr.", why: "Librado et al. 2021 und 2024. Die Jamnaja-Ausbreitung um 3000 v. Chr. war demnach keine Ausbreitung berittener Krieger; Wagen zogen Ochsen." },
    { lv: 3, ok: true, md: "Steppenabstammung erreicht Südasien im 2. Jahrtausend v. Chr.", why: "Narasimhan et al. 2019. Menschen aus dem Umfeld der Indus-Kultur hatten noch keine Steppenabstammung." },
    { lv: 4, ok: true, md: "Lazaridis et al. (2025) führen etwa 80 Prozent der Jamnaja-Abstammung auf eine Kline zwischen Kaukasus und unterer Wolga zurück.", why: "Dieselbe Quelle trägt etwa ein Zehntel zur Abstammung bronzezeitlicher Anatolier bei. Dort verorten die Autoren das Proto-Indo-Anatolische, zwischen 4400 und 4000 v. Chr." },
    { lv: 4, ok: false, md: "Bronzezeitliche Anatolier tragen viel Jamnaja-Abstammung, deshalb kam das Hethitische mit den Jamnaja.", why: "Gerade nicht: Jamnaja-Abstammung fehlt dort weitgehend. Deshalb nehmen neuere Modelle eine ältere gemeinsame Vorstufe an, das Indo-Anatolische." },
    { lv: 4, ok: true, md: "Heggarty et al. (2023) schlagen ein Hybridmodell vor: Ursprung südlich des Kaukasus vor etwa 8100 Jahren, die Steppe als spätere Station.", why: "Ihr Stammbaum umfasst 161 Sprachen, darunter 52 alte. Kritiker halten das Alter für unvereinbar mit dem Wagenwortschatz." },
    { lv: 4, ok: true, md: "Dumézil sah in vielen indoeuropäischen Mythen drei Funktionen: Herrschaft und Sakrales, Krieg, Fruchtbarkeit und Wohlstand.", why: "Etwa die altrömische Trias Jupiter, Mars, Quirinus. Kritiker werfen ihm vor, Belege nach dem Schema auszuwählen." },
    { lv: 4, ok: false, md: "Benveniste zeigte, dass lateinisch hostis schon immer nur »Feind« bedeutete.", why: "Er führte hostis und gotisch gasts auf ein Wort für den Fremden zurück, mit dem man in Gegenseitigkeit verbunden ist: Daraus wurde lateinisch »Feind« und germanisch »Gast«." },
    { lv: 4, ok: true, md: "Die Formel »unvergänglicher Ruhm« steht im Griechischen (kléos áphthiton) wie im Vedischen (śrávas ákṣitam).", why: "Ein Beleg für ererbte Dichtersprache, wie ihn die indogermanische Poetik untersucht." },
    { lv: 4, ok: false, md: "Kossinnas Siedlungsarchäologie gilt heute als bewährte Methode, Völker an ihrer Keramik zu erkennen.", why: "Seine Gleichsetzung von Kulturprovinzen mit Völkern gilt als widerlegt und wurde im Nationalsozialismus missbraucht. Heyd (2017) warnt, alte DNA könne sie wiederbeleben." },
    { lv: 4, ok: true, md: "Furholt (2018) kritisiert, dass aDNA-Studien archäologische Kulturen wie abgegrenzte Völker behandeln.", why: "Abstammungsanteile sind keine Gruppen. Er fordert Modelle kleinräumiger Mobilität statt Erzählungen von Masseninvasionen." },
    { lv: 4, ok: true, md: "Das Wort »Arier« geht auf die Selbstbezeichnung ārya der Indoiranier zurück.", why: "Im 19. Jahrhundert wurde daraus eine Rassenbezeichnung, die der Nationalsozialismus zur Rechtfertigung von Verfolgung und Mord benutzte." },
    { lv: 4, ok: false, md: "Max Müller setzte die arische Sprachfamilie stets mit einer Rasse gleich.", why: "Müller warnte später ausdrücklich davor, Sprachfamilien mit Rassen zu verwechseln." },
  ], STMT, { multi: "Welche Aussagen zu den Indoeuropäern treffen zu?" });
  LW.generator("eth-ie", { title: "Die Indoeuropäer", make: (level, G) => pickFrom(IE, level, G) });

  // ---------------------------------------------------------------- researchers and theses
  const WER = F.pairs([
    { lv: 1, a: "William Jones (1786)", b: "Sanskrit, Griechisch und Latein haben eine gemeinsame Quelle." },
    { lv: 1, a: "Franz Bopp (1816)", b: "Der Vergleich der Verbformen begründet die vergleichende Grammatik." },
    { lv: 1, a: "Jacob Grimm (1822)", b: "Germanische Konsonanten verschieben sich regelmäßig, etwa p zu f." },
    { lv: 1, a: "August Schleicher (1861)", b: "Sprachen verzweigen sich wie ein Stammbaum." },
    { lv: 2, a: "Johannes Schmidt (1872)", b: "Neuerungen breiten sich wie Wellen zwischen benachbarten Sprachen aus." },
    { lv: 2, a: "Ferdinand de Saussure (1879)", b: "Die Ursprache hatte Laute, die in fast allen Tochtersprachen verschwanden." },
    { lv: 2, a: "Jerzy Kuryłowicz (1927)", b: "Das hethitische ḫ bestätigt die erschlossenen Laryngale." },
    { lv: 2, a: "Gustaf Kossinna (1911)", b: "Archäologische Kulturprovinzen entsprechen Völkern." },
    { lv: 3, a: "Marija Gimbutas (1956)", b: "Hirten der Kurgan-Kultur brachten die Sprachen aus der Steppe nach Europa." },
    { lv: 3, a: "Colin Renfrew (1987)", b: "Die Sprachen kamen mit dem Ackerbau aus Anatolien." },
    { lv: 3, a: "Gamkrelidze und Ivanov (1984)", b: "Die Urheimat lag im armenischen Hochland." },
    { lv: 3, a: "David Anthony (2007)", b: "Pferd, Wagen und Radwortschatz verorten die Ursprache in der Steppe." },
    { lv: 3, a: "Haak et al. (2015)", b: "Massive Einwanderung aus der Steppe nach Mitteleuropa im 3. Jahrtausend v. Chr." },
    { lv: 3, a: "Olalde et al. (2018)", b: "Glockenbecher: in Iberien Kultur ohne große Einwanderung, in Britannien Bevölkerungswechsel." },
    { lv: 4, a: "Gray und Atkinson (2003)", b: "Ein Bayes-Stammbaum datiert die Wurzel auf 7800 bis 9800 Jahre." },
    { lv: 4, a: "Chang et al. (2015)", b: "Mit alten Sprachen als Vorfahren ergibt sich ein Alter von 6500 bis 5500 Jahren." },
    { lv: 4, a: "Heggarty et al. (2023)", b: "Hybridmodell mit Ursprung südlich des Kaukasus vor etwa 8100 Jahren." },
    { lv: 4, a: "Lazaridis et al. (2025)", b: "Proto-Indo-Anatolisch bei Menschen zwischen Kaukasus und unterer Wolga, 4400 bis 4000 v. Chr." },
    { lv: 4, a: "Georges Dumézil", b: "Drei Funktionen: Herrschaft, Krieg, Fruchtbarkeit." },
    { lv: 4, a: "Émile Benveniste", b: "Der Wortschatz der Institutionen: Gast, Gabe, König, Recht." },
    { lv: 4, a: "Calvert Watkins", b: "Die Formel vom Helden, der die Schlange erschlägt." },
    { lv: 4, a: "Martin Furholt (2018)", b: "Kritik an Erzählungen von Masseninvasionen in aDNA-Studien." },
    { lv: 4, a: "Stefan Arvidsson (2006)", b: "Die Geschichte des Arier-Mythos in der Wissenschaft." },
  ], { 1: ["match", "choice"], 2: ["match", "choice", "reverse"], 3: ["match", "reverse"], 4: ["match", "choice"] },
  { match: "Ordne die Forschenden ihren Thesen zu.", ask: (a) => "Welche These vertrat oder belegte " + a + "?", askBack: (b) => "Wer vertrat oder belegte: »" + b + "«" });
  LW.generator("eth-ie-wer", { title: "Forschende und Thesen", make: (level, G) => pickFrom(WER, level, G) });

  // ---------------------------------------------------------------- words and sound laws
  const ROOTS = F.pairs([
    { lv: 1, a: "lat. pater, griech. patḗr, sanskr. pitár-, engl. father", b: "\\*ph₂tḗr »Vater«" },
    { lv: 1, a: "lat. māter, griech. mḗtēr, sanskr. mātár-, engl. mother", b: "\\*méh₂tēr »Mutter«" },
    { lv: 1, a: "lat. frāter, sanskr. bhrā́tar-, got. brōþar, engl. brother", b: "\\*bʰréh₂tēr »Bruder«" },
    { lv: 1, a: "lat. equus, sanskr. áśva-, griech. híppos, altir. ech", b: "\\*h₁éḱwos »Pferd«" },
    { lv: 1, a: "lat. ovis, griech. ó(w)is, sanskr. ávi-, engl. ewe", b: "\\*h₃ówis »Schaf«" },
    { lv: 1, a: "lat. bōs, griech. boûs, sanskr. gáuḥ, engl. cow", b: "\\*gʷṓws »Rind«" },
    { lv: 2, a: "sanskr. cakrá-, griech. kúklos, engl. wheel, toch. B kokale »Wagen«", b: "\\*kʷékʷlos »Rad«" },
    { lv: 2, a: "lat. iugum, griech. zugón, sanskr. yugá-, got. juk", b: "\\*yugóm »Joch«" },
    { lv: 2, a: "griech. Zeus patḗr, lat. Iuppiter, sanskr. Dyáuṣ pitā́", b: "\\*dyḗws ph₂tḗr »Himmelsvater«" },
    { lv: 2, a: "lat. rēx, sanskr. rā́j-, altir. rí", b: "\\*h₃rḗǵs »König«" },
    { lv: 2, a: "sanskr. mádhu, griech. méthu »Wein«, ahd. metu »Met«", b: "\\*médʰu »Honig, Met«" },
    { lv: 2, a: "lat. hostis »Feind«, got. gasts »Gast«, aksl. gostĭ »Gast«", b: "\\*gʰóstis »Fremder, Gast«" },
  ], { 1: ["match", "choice"], 2: ["match", "choice", "reverse"] },
  { match: "Welche rekonstruierte Wurzel steckt in den Wörtern?", ask: (a) => "Welche Wurzel der Ursprache steckt in: " + a + "?", askBack: (b) => "Welche Wörter gehen auf " + b + " zurück?" });
  const GRIMM = F.pairs([
    { lv: 3, a: "lat. piscis", b: "engl. fish", why: "p wird im Germanischen zu f." },
    { lv: 3, a: "lat. trēs", b: "engl. three", why: "t wird zu th (þ)." },
    { lv: 3, a: "lat. centum", b: "engl. hundred", why: "k wird zu h." },
    { lv: 3, a: "lat. decem", b: "engl. ten", why: "d wird zu t." },
    { lv: 3, a: "lat. genu", b: "engl. knee", why: "g wird zu k." },
    { lv: 3, a: "lat. pēs, pedis", b: "engl. foot", why: "p wird zu f, d zu t." },
    { lv: 3, a: "lat. cor, cordis", b: "engl. heart", why: "k wird zu h, d zu t." },
    { lv: 3, a: "lat. dēns, dentis", b: "engl. tooth", why: "d wird zu t, t zu th." },
  ], { 3: ["match", "choice"] },
  { match: "Grimmsches Gesetz: Welches englische Wort entspricht dem lateinischen?", ask: (a) => "Welches englische Wort ist mit " + a + " urverwandt?" });
  const SATEM = F.groups([
    { md: "Latein", cat: "Kentum", lv: 4 }, { md: "Griechisch", cat: "Kentum", lv: 4 }, { md: "Gotisch", cat: "Kentum", lv: 4 },
    { md: "Altirisch", cat: "Kentum", lv: 4 }, { md: "Tocharisch", cat: "Kentum", lv: 4, why: "Tocharisch liegt ganz im Osten und ist trotzdem eine Kentum-Sprache." },
    { md: "Sanskrit", cat: "Satem", lv: 4 }, { md: "Avestisch", cat: "Satem", lv: 4 }, { md: "Litauisch", cat: "Satem", lv: 4 },
    { md: "Altkirchenslawisch", cat: "Satem", lv: 4 }, { md: "Armenisch", cat: "Satem", lv: 4 },
  ], { 4: ["sort", "choice"] },
  { cats: ["Kentum", "Satem"], sort: "Kentum oder Satem? Ordne die Sprachen nach ihrem Wort für »hundert«.", ask: (md) => "Ist " + md + " eine Kentum- oder eine Satem-Sprache?" });
  LW.generator("eth-ie-woerter", {
    title: "Wörter und Lautgesetze",
    make(level, G) {
      if (level <= 2) return pickFrom(ROOTS, level, G);
      if (level === 3) return pickFrom(GRIMM, 3, G);
      return G.chance(0.5) ? pickFrom(SATEM, 4, G) : {
        type: "choice", md: "Lateinisch habēre »haben« und englisch have klingen ähnlich. Sind sie urverwandt?",
        options: G.options({ md: "Nein. Nach dem Grimmschen Gesetz entspricht lateinischem c germanisches h: have gehört zu capere »fassen«, habēre eher zu give." },
          [{ md: "Ja, beide gehen auf dieselbe Wurzel mit h zurück.", why: "Lateinisches h und germanisches h entsprechen sich nach den Lautgesetzen gerade nicht." },
            { md: "Ja, weil Bedeutung und Klang übereinstimmen.", why: "Ähnlicher Klang und Sinn genügen nicht; entscheidend sind regelmäßige Lautentsprechungen." },
            { md: "Nein, weil Englisch keine indoeuropäische Sprache ist.", why: "Englisch ist eine germanische und damit indoeuropäische Sprache." }]),
        explain: "Solche Fälle heißen falsche Freunde. Sie zeigen, warum die vergleichende Methode Lautgesetze statt Ähnlichkeit verlangt.",
      };
    },
  });

  // ---------------------------------------------------------------- evidence for the homeland hypotheses
  const POS = [
    { id: "steppe", name: "Steppe", short: "Steppe", who: "Gimbutas, Anthony, Haak" },
    { id: "anatolien", name: "Anatolien", short: "Anatolien", who: "Renfrew, Gray und Atkinson" },
    { id: "hybrid", name: "Süd­kaukasus", short: "Südkaukasus", who: "Gamkrelidze und Ivanov, Heggarty" },
  ];
  const EVIDENCE = [
    { id: "rad", kind: "sprache", md: "Rad, Achse und Joch lassen sich für die Ursprache rekonstruieren; Wagen gibt es erst ab etwa 3500 v. Chr.", rel: { steppe: 1, anatolien: -1, hybrid: -1 },
      why: "Sind die Wörter ererbt, spaltete sich die Sprache erst nach der Erfindung des Wagens. Das passt zur Steppe um 3300 v. Chr., nicht zu einer Ausbreitung um 7000 v. Chr. Einwand: Das Anatolische hat diesen Wortschatz nicht vollständig." },
    { id: "schnur", kind: "genetik", md: "Schnurkeramiker in Mitteldeutschland haben etwa drei Viertel Jamnaja-ähnliche Abstammung (Haak 2015).", rel: { steppe: 1 },
      why: "Eine große Einwanderung aus der Steppe ins Herz Europas um 2900 v. Chr. Sie zeigt Bewegung von Menschen; dass die Sprachen mitkamen, ist eine naheliegende, aber zusätzliche Annahme." },
    { id: "bayes", kind: "datierung", md: "Bayes-Stammbäume aus dem Grundwortschatz (Gray und Atkinson 2003, Bouckaert 2012) datieren die Wurzel auf 8000 bis 9500 Jahre.", rel: { anatolien: 1, steppe: -1 },
      why: "Ein so hohes Alter passt zur Ausbreitung mit dem Ackerbau. Kritiker bemängeln die Annahmen über gleichmäßigen Wortwandel." },
    { id: "chang", kind: "datierung", md: "Werden alte Sprachen als Vorfahren heutiger festgelegt, ergibt sich ein Alter von 6500 bis 5500 Jahren (Chang 2015).", rel: { steppe: 1, anatolien: -1 },
      why: "Latein als Vorfahr des Französischen zu behandeln, verkürzt die Zweige und damit die Wurzel: Das passt zur Steppe." },
    { id: "heggarty", kind: "datierung", md: "Ein Stammbaum mit 161 Sprachen, darunter 52 alten, ergibt eine Wurzel vor etwa 8100 Jahren (Heggarty 2023).", rel: { hybrid: 1, steppe: -1 },
      why: "Die Autoren verorten den Ursprung südlich des Kaukasus und sehen die Steppe als spätere Station: ein Hybrid aus Ackerbau- und Steppen-Modell." },
    { id: "acker", kind: "archaeologie", md: "Ackerbau breitet sich ab etwa 7000 v. Chr. von Anatolien über Europa aus.", rel: { anatolien: 1 },
      why: "Eine Ausbreitung, die groß genug für eine Sprachfamilie wäre. Ob die frühen Bauern eine indoeuropäische Sprache sprachen, bleibt offen." },
    { id: "uralisch", kind: "sprache", md: "Uralische Sprachen enthalten sehr alte Lehnwörter aus dem Indoeuropäischen und Indoiranischen.", rel: { steppe: 1, anatolien: -1 },
      why: "Solche Lehnwörter setzen Kontakt mit Sprechern im Waldgebiet nördlich der Steppe voraus. Von Anatolien aus wäre dieser Kontakt schwer zu erklären." },
    { id: "anatolier", kind: "genetik", md: "Bronzezeitliche Anatolier tragen kaum Jamnaja-Abstammung.", rel: { hybrid: 1, anatolien: 1, steppe: -1 },
      why: "Das Hethitische kam also nicht mit Jamnaja-Leuten. Die klassische Steppen-Hypothese gerät hier unter Druck; neuere Steppen-Modelle verlegen die gemeinsame Vorstufe an den Kaukasus (Lazaridis 2025)." },
    { id: "pferd", kind: "genetik", md: "Moderne Hauspferde verbreiteten sich erst ab etwa 2200 v. Chr. (Librado 2021, 2024).", rel: {},
      why: "Das widerlegt reitende Krieger als Motor der Jamnaja-Ausbreitung, nicht aber die Steppe als Herkunft: Jamnaja zogen mit Ochsenwagen. Zur Urheimat sagt der Befund wenig." },
    { id: "kartwel", kind: "sprache", md: "Gamkrelidze und Ivanov deuten Wortgleichungen mit Kartwelsprachen und semitischen Sprachen als frühen Kontakt.", rel: { hybrid: 1 },
      why: "Ihr Argument für eine Urheimat im armenischen Hochland. Viele dieser Gleichungen gelten als unsicher." },
  ];
  const BELEGE = F.groups([
    { md: EVIDENCE[0].md, cat: "Steppe", why: EVIDENCE[0].why, lv: 1 },
    { md: EVIDENCE[1].md, cat: "Steppe", why: EVIDENCE[1].why, lv: 1 },
    { md: EVIDENCE[2].md, cat: "Anatolien", why: EVIDENCE[2].why, lv: 1 },
    { md: EVIDENCE[5].md, cat: "Anatolien", why: EVIDENCE[5].why, lv: 1 },
    { md: EVIDENCE[4].md, cat: "Südkaukasus", why: EVIDENCE[4].why, lv: 2 },
    { md: EVIDENCE[3].md, cat: "Steppe", why: EVIDENCE[3].why, lv: 2 },
    { md: EVIDENCE[6].md, cat: "Steppe", why: EVIDENCE[6].why, lv: 2 },
    { md: EVIDENCE[9].md, cat: "Südkaukasus", why: EVIDENCE[9].why, lv: 2 },
  ], { 1: ["sort", "choice"], 2: ["sort", "choice"] },
  { cats: ["Steppe", "Anatolien", "Südkaukasus"], n: 4, sort: "Welche Hypothese über die Urheimat stützt der Beleg am stärksten?", ask: (md) => "Welche Urheimat-Hypothese stützt dieser Beleg am stärksten? " + md });
  LW.generator("eth-ie-belege", {
    title: "Belege zur Urheimat",
    make(level, G) {
      if (level <= 2) return pickFrom(BELEGE, level, G);
      const ids = G.shuffle(EVIDENCE.map((e) => e.id)).slice(0, level === 3 ? 4 : 5);
      return {
        type: "widget", widget: "kontroverse", label: "Kontroverse",
        md: "Markiere bei jedem Beleg, welche Hypothese er **stützt** (+) und welcher er **widerspricht** (−). Manche Belege betreffen nur eine Position, manche keine.",
        params: { task: true, positions: POS, evidence: EVIDENCE, show: ids },
        goal: { when: "done == 1", list: [{ when: "done == 1", show: "alle Belege richtig markiert" }] },
        explain: "Kein Belegtyp entscheidet allein: Wortschatz, Datierung, Archäologie und Genetik zeigen in teils verschiedene Richtungen. Deshalb wird weiter gestritten.",
      };
    },
  });

  // ---------------------------------------------------------------- timeline
  const EVENTS = [
    { lv: 3, md: "Proto-Indo-Anatolisch nach Lazaridis et al. 2025", year: -4200 },
    { lv: 4, md: "Seredni-Stih-Gruppe entsteht durch Vermischung", year: -4000 },
    { lv: 1, md: "Erste Räder und Wagen in Europa und Mesopotamien", year: -3500 },
    { lv: 1, md: "Beginn der Jamnaja-Ausbreitung", year: -3300 },
    { lv: 3, md: "Afanasievo-Kultur im Altai", year: -3000 },
    { lv: 1, md: "Schnurkeramik in Mitteleuropa", year: -2900 },
    { lv: 2, md: "Glockenbecher-Zeit erreicht Britannien", year: -2450 },
    { lv: 2, md: "Reiten auf Hauspferden wird verbreitet", year: -2200 },
    { lv: 2, md: "Sintashta: Streitwagen mit Speichenrädern", year: -2000 },
    { lv: 1, md: "Hethitische Namen in Handelstexten aus Kaneš", year: -1900 },
    { lv: 3, md: "Andronovo-Kulturen in Zentralasien", year: -1700 },
    { lv: 3, md: "Steppenabstammung erreicht Südasien", year: -1500 },
    { lv: 2, md: "Linear-B-Tafeln: Mykenisches Griechisch", year: -1400 },
    { lv: 4, md: "Mitanni-Vertrag nennt Mitra, Varuna, Indra und die Nasatyas", year: -1350 },
  ];
  LW.generator("eth-ie-zeit", {
    title: "Indoeuropäer in der Zeit",
    make(level, G) {
      const tol = level <= 2 ? 250 : 150, gap = 2 * tol;
      const pool = G.shuffle(EVENTS.filter((e) => e.lv <= Math.max(2, level)));
      const chosen = [];
      for (const e of pool) { if (chosen.length >= 4) break; if (chosen.every((c) => Math.abs(c.year - e.year) >= gap)) chosen.push(e); }
      chosen.sort((a, b) => a.year - b.year);
      return {
        type: "timeline", label: "Zeitstrahl", md: "Ordne die Ereignisse ein (v. Chr.).",
        items: chosen.map((e) => ({ md: e.md, year: e.year })), start: -4500, end: -1000, tolerance: tol,
        explain: chosen.map((e) => e.md + ": um " + -e.year + " v. Chr.").join(". ") + ".",
      };
    },
  });

  LW.labIE = { POS, EVIDENCE, EVENTS };
})();
