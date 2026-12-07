/* Data for the culture map lab (labor-kulturen.js and generators/labor-kulturen.js).
 *
 * CULTURES: societies of classic ethnography, coded in the manner of Murdock's Ethnographic Atlas. A coding describes the
 *   »ethnographic present«, the society as the cited ethnography describes it, not as it lives today. One value per
 *   attribute; ehe is null where the sources leave it open. gabe (marriage transaction) and term (kinship terminology after
 *   Murdock) are shown in the panel only.
 * MIGRATIONS: large expansions of people and languages. Every path is a list of waypoints [lon, lat, year, event?]; years are
 *   astronomical (−3000 is 3000 v. Chr.), for the deep past 2000 minus the year gives years before today. A waypoint with an
 *   event names what happened there; the time tasks use these. steady: the flow ran for centuries, so the whole path shows
 *   from its first year to until. */
(function () {
  "use strict";

  const ATTRS = [
    { id: "wirtschaft", name: "Wirtschaft", short: "Wirtschaft", cats: [
      { id: "wildbeuter", name: "Wildbeuter", text: "jagen, sammeln, fischen" },
      { id: "gartenbau", name: "Gartenbau", text: "Hacke und Grabstock, oft Brandrodung" },
      { id: "hirten", name: "Hirten", text: "leben vor allem von Herdentieren" },
      { id: "ackerbau", name: "Ackerbau", text: "Dauerfelder mit Pflug oder Bewässerung" },
      { id: "industrie", name: "Industrie", text: "Lohnarbeit und Markt" },
    ] },
    { id: "abstammung", name: "Abstammung", short: "Abstammung", cats: [
      { id: "patrilinear", name: "patrilinear", text: "Zugehörigkeit über den Vater" },
      { id: "matrilinear", name: "matrilinear", text: "Zugehörigkeit über die Mutter" },
      { id: "doppelt", name: "doppelt", text: "Vaterlinie und Mutterlinie, jede für anderes" },
      { id: "ambilinear", name: "ambilinear", text: "Gruppen, denen man über Vater oder Mutter angehört" },
      { id: "bilateral", name: "bilateral", text: "beide Seiten gleich, keine Abstammungsgruppen" },
    ] },
    { id: "wohnfolge", name: "Wohnfolge", short: "Wohnfolge", cats: [
      { id: "patrilokal", name: "patrilokal", text: "das Paar zieht zur Familie des Mannes" },
      { id: "matrilokal", name: "matrilokal", text: "das Paar zieht zur Familie der Frau" },
      { id: "avunkulokal", name: "avunkulokal", text: "das Paar zieht zum Bruder der Mutter des Mannes" },
      { id: "bilokal", name: "bilokal", text: "wahlweise zu einer der beiden Familien" },
      { id: "neolokal", name: "neolokal", text: "das Paar gründet einen eigenen Haushalt" },
      { id: "natolokal", name: "natolokal", text: "beide bleiben in ihrer Herkunftsfamilie" },
    ] },
    { id: "politik", name: "Politische Organisation", short: "Politik", cats: [
      { id: "band", name: "Band", text: "kleine, egalitäre Gruppe" },
      { id: "stamm", name: "Stamm", text: "ohne Zentralinstanz, etwa segmentäre Lineages oder Big Men" },
      { id: "haeuptling", name: "Häuptlingstum", text: "Rangordnung mit erblicher Spitze" },
      { id: "staat", name: "Staat", text: "Gewaltmonopol, Verwaltung, Abgaben" },
    ] },
    { id: "ehe", name: "Eheform", short: "Eheform", seg: "Ehe", cats: [
      { id: "monogamie", name: "Monogamie", text: "nur eine Ehe zur Zeit" },
      { id: "polygynie", name: "Polygynie", text: "ein Mann darf mehrere Frauen haben, oft tun es nur wenige" },
      { id: "polyandrie", name: "Polyandrie", text: "eine Frau hat mehrere Männer, meist Brüder" },
      { id: "besuchsehe", name: "Besuchsehe", text: "kein gemeinsamer Haushalt der Partner" },
    ] },
  ];
  const KONT = [
    { id: "afrika", name: "Afrika" }, { id: "amerika", name: "Amerika" }, { id: "asien", name: "Asien" },
    { id: "europa", name: "Europa" }, { id: "ozeanien", name: "Ozeanien" },
  ];

  // id, name, region, continent, lon, lat, ethnographer, classic work, codings
  // [wirtschaft, abstammung, wohnfolge, politik, ehe], marriage transaction, terminology, note, lesson
  const ROWS = [
    ["ju", "Ju/'hoansi (!Kung)", "Kalahari, Namibia und Botswana", "afrika", 21.0, -19.5, "Lorna Marshall, Richard B. Lee", "Richard B. Lee: The !Kung San (1979)",
      ["wildbeuter", "bilateral", "bilokal", "band", "polygynie"], "Brautdienst", null,
      "Lee berechnete, dass die Nahrungssuche weniger Zeit kostet als eine Arbeitswoche in Industriegesellschaften. Ein junger Ehemann lebt einige Jahre bei den Eltern seiner Frau und jagt für sie; danach wählt das Paar, wo es lebt. Polygynie ist erlaubt, aber selten.",
      "eth-wirtschaftsformen"],
    ["inuit", "Inuit (Baffininsel)", "Baffininsel, Kanada", "amerika", -68.5, 66.0, "Franz Boas", "Franz Boas: The Central Eskimo (1888)",
      ["wildbeuter", "bilateral", "bilokal", "band", "polygynie"], null, "Eskimo",
      "Boas kam 1883 als Geograph, um den Einfluss der Umwelt zu untersuchen, und kam zu dem Schluss, dass Geschichte und Kultur mehr erklären. Es gab keine Abstammungsgruppen und keine feste Wohnregel; die Kernfamilie war die wichtigste Einheit. Nach den Inuit ist der Eskimo-Typ der Terminologie benannt.",
      "eth-boas"],
    ["arrernte", "Arrernte (Aranda)", "Zentralaustralien", "ozeanien", 133.9, -23.7, "Baldwin Spencer und Francis Gillen", "Spencer und Gillen: The Native Tribes of Central Australia (1899)",
      ["wildbeuter", "patrilinear", "patrilokal", "band", "polygynie"], null, null,
      "Durkheim stützte seine Religionstheorie (1912) vor allem auf Berichte über die Arrernte: Das Totem ist das Sinnbild der Gruppe. Land und Kultstätten gehen über die Vaterlinie weiter, acht Heiratsklassen regeln, wer wen heiraten darf. Ältere Männer hatten oft mehrere Frauen.",
      "eth-totemismus"],
    ["kwakwakawakw", "Kwakwaka'wakw (Kwakiutl)", "Vancouver Island, Kanada", "amerika", -127.0, 50.6, "Franz Boas mit George Hunt", "Franz Boas: The Social Organization and the Secret Societies of the Kwakiutl Indians (1897)",
      ["wildbeuter", "ambilinear", "patrilokal", "haeuptling", "polygynie"], "Brautpreis, den die Familie der Braut später mit Vorrechten und Gütern zurückzahlt", null,
      "Sesshafte Lachsfischer mit Adel, Gemeinen und Sklaven: Wildbeuter müssen nicht egalitär sein. Man gehört über Vater oder Mutter zu einem numaym, dessen Namen und Vorrechte man erben kann. Beim Potlatch gewinnen Häuptlinge Rang durch Geben; Kanada verbot ihn von 1885 bis 1951.",
      "eth-potlatch"],
    ["haida", "Haida", "Haida Gwaii, Kanada", "amerika", -132.0, 53.3, "George P. Murdock", "George P. Murdock: Kinship and Social Behavior among the Haida (1934)",
      ["wildbeuter", "matrilinear", "avunkulokal", "haeuptling", "polygynie"], null, "Crow",
      "Die Gesellschaft teilt sich in zwei matrilineare Hälften, Rabe und Adler; geheiratet wird in die andere Hälfte. Jungen ziehen schon als Kinder zum Bruder ihrer Mutter, von dem sie Haus und Rang erben. Murdock forschte hier, bevor er die Kulturen der Welt vergleichend kodierte.",
      "eth-residenz"],
    ["trobriand", "Trobriander", "Trobriand-Inseln, Papua-Neuguinea", "ozeanien", 151.05, -8.6, "Bronisław Malinowski", "Bronisław Malinowski: Argonauten des westlichen Pazifik (1922)",
      ["gartenbau", "matrilinear", "avunkulokal", "haeuptling", "polygynie"], "Gabentausch, dazu jedes Jahr Yams vom Bruder der Frau", "Crow",
      "Söhne erben nicht vom Vater, sondern vom Bruder der Mutter, und ziehen als Erwachsene in sein Dorf. Jedes Jahr füllt der Bruder einer Frau das Yamshaus ihres Mannes; ein Häuptling mit vielen Frauen erhält viel Yams und damit Macht. Berühmt durch den Kula-Ring.",
      "eth-kula"],
    ["hopi", "Hopi", "Arizona, USA", "amerika", -110.6, 35.9, "Mischa Titiev, Fred Eggan", "Mischa Titiev: Old Oraibi (1944)",
      ["gartenbau", "matrilinear", "matrilokal", "stamm", "monogamie"], "Gabentausch: Maismehl von der Braut, Hochzeitsgewänder von den Männern der Familie des Bräutigams", "Crow",
      "Häuser und Felder gehören den Frauen einer Matrilineage, der Ehemann zieht zur Familie seiner Frau; Ämter in den Zeremonien gehen an den Sohn der Schwester. Jedes Dorf ist politisch selbständig. 1906 spaltete ein Streit Oraibi, eines der ältesten dauerhaft bewohnten Dörfer Nordamerikas.",
      "eth-matrilinear"],
    ["haudenosaunee", "Haudenosaunee (Irokesen)", "Bundesstaat New York, USA", "amerika", -77.4, 42.8, "Lewis H. Morgan", "Lewis H. Morgan: League of the Ho-dé-no-sau-nee, Iroquois (1851)",
      ["gartenbau", "matrilinear", "matrilokal", "stamm", "monogamie"], null, "Irokesen",
      "Mehrere Familien einer Matrilineage lebten in einem Langhaus; Frauen bestellten die Felder mit Mais, Bohnen und Kürbis. Die Klanmütter benannten die Ratshäuptlinge des Bundes der fünf, später sechs Nationen und konnten sie absetzen. Bei den Seneca entdeckte Morgan, dass Verwandtschaftswörter Systeme bilden.",
      "eth-terminologie"],
    ["yanomami", "Yanomami", "Amazonien, Venezuela und Brasilien", "amerika", -64.5, 2.5, "Napoleon Chagnon", "Napoleon Chagnon: Yanomamö: The Fierce People (1968)",
      ["gartenbau", "patrilinear", "patrilokal", "stamm", "polygynie"], "Brautdienst", "Irokesen",
      "Dörfer mit Gärten voller Kochbananen, dazu Jagd; Anführer haben keine Zwangsgewalt. Ein junger Ehemann arbeitet zunächst bei den Eltern seiner Frau, danach lebt das Paar meist bei seiner Familie. Chagnons Bild der Yanomami als kriegerisch und seine Feldforschung sind bis heute umstritten.",
      "eth-ethik-feld"],
    ["maring", "Tsembaga Maring", "Bismarck-Gebirge, Papua-Neuguinea", "ozeanien", 144.5, -5.1, "Roy A. Rappaport", "Roy A. Rappaport: Pigs for the Ancestors (1968)",
      ["gartenbau", "patrilinear", "patrilokal", "stamm", "polygynie"], "Brautpreis", null,
      "Brandrodungsgärten und Schweine. Rappaport deutete den Festzyklus ökologisch: Sind die Herden groß genug, schlachtet man sie beim Kaiko-Fest für die Ahnen, danach wird ein neuer Krieg möglich. Ein Klassiker der ökologischen Ethnologie und ihrer Kritik.",
      "eth-umwelt"],
    ["melpa", "Melpa (Mount Hagen)", "Hochland von Papua-Neuguinea", "ozeanien", 144.2, -5.9, "Andrew und Marilyn Strathern", "Andrew Strathern: The Rope of Moka (1971)",
      ["gartenbau", "patrilinear", "patrilokal", "stamm", "polygynie"], "Brautpreis in Schweinen und Muscheln", null,
      "Big Men gewinnen Einfluss im Moka-Tausch: Wer mehr Schweine und Wertsachen zurückgibt, als er erhielt, steigt im Ansehen. Ihr Rang ist erworben, nicht ererbt, und muss immer neu verteidigt werden. Marilyn Strathern untersuchte hier, wie Gaben Personen und Geschlechterbeziehungen formen.",
      "eth-big-man"],
    ["tikopia", "Tikopia", "Salomonen", "ozeanien", 168.8, -12.3, "Raymond Firth", "Raymond Firth: We, the Tikopia (1936)",
      ["gartenbau", "patrilinear", "patrilokal", "haeuptling", "polygynie"], null, null,
      "Eine kleine Insel in Melanesien, aber polynesisch besiedelt. Vier Klane stehen unter je einem heiligen Häuptling (ariki). Firth zeigte, wie Verwandtschaft Land, Arbeit und Rituale ordnet.",
      "eth-funktionalismus"],
    ["samoa", "Samoaner", "Samoa", "ozeanien", -172.1, -13.8, "Margaret Mead, Derek Freeman", "Margaret Mead: Coming of Age in Samoa (1928)",
      ["gartenbau", "ambilinear", "bilokal", "haeuptling", "monogamie"], "Gabentausch: Feinmatten von der Familie der Braut, Güter von der Familie des Bräutigams", "Hawaii",
      "Jede erweiterte Familie wählt ihren Titelträger (matai); angehören kann man ihr über Vater oder Mutter. Freeman bestritt 1983 Meads Bild einer sorglosen Jugend: eine der bekanntesten Kontroversen des Fachs.",
      "eth-kultur-persoenlichkeit"],
    ["hawaii", "Hawaiier (vor 1778)", "Hawaii", "ozeanien", -155.5, 19.6, "E. S. Craighill Handy und Mary Kawena Pukui", "Handy und Pukui: The Polynesian Family System in Ka-'u, Hawai'i (1958)",
      ["ackerbau", "ambilinear", "bilokal", "haeuptling", "polygynie"], null, "Hawaii",
      "Bewässerte Tarofelder und Fischteiche ernährten eine streng gestufte Gesellschaft mit heiligen Oberhäuptlingen (ali'i). Lange galt Hawaii als Musterbeispiel des Häuptlingstums; der Archäologe Patrick Kirch sieht vor der Ankunft der Europäer schon frühe Staaten. Nach Hawaii ist der Hawaii-Typ der Terminologie benannt.",
      "eth-staat"],
    ["tiv", "Tiv", "Benue-Tal, Nigeria", "afrika", 8.8, 7.5, "Paul und Laura Bohannan", "Paul Bohannan: Some Principles of Exchange and Investment among the Tiv (1955)",
      ["gartenbau", "patrilinear", "patrilokal", "stamm", "polygynie"], "Tauschheirat, nach dem Verbot 1927 Brautpreis", null,
      "Paul Bohannan beschrieb drei Tauschsphären: Nahrung, Prestigegüter und Rechte an Menschen, vor allem an Frauen. Früher heiratete man, indem Lineages Frauen tauschten; die Kolonialverwaltung verbot das 1927. Politisch ein Musterfall segmentärer Lineages.",
      "eth-sphaeren"],
    ["nuer", "Nuer", "Südsudan", "afrika", 31.0, 8.3, "E. E. Evans-Pritchard", "E. E. Evans-Pritchard: The Nuer (1940)",
      ["hirten", "patrilinear", "patrilokal", "stamm", "polygynie"], "Brautpreis in Rindern", null,
      "Rinderhirten, die auch Hirse anbauen. »Geordnete Anarchie«: Segmentäre Lineages verbünden sich je nach Konflikt. Der Brautpreis macht die Kinder zu Nachkommen des Ehemanns; auch ein Verstorbener oder eine Frau kann so rechtlicher Vater werden.",
      "eth-politik"],
    ["maasai", "Maasai", "Kenia und Tansania", "afrika", 36.6, -2.2, "Paul Spencer", "Paul Spencer: The Maasai of Matapato (1988)",
      ["hirten", "patrilinear", "patrilokal", "stamm", "polygynie"], "Brautpreis in Vieh", null,
      "Altersklassen ordnen das Leben der Männer: Als junge Krieger (moran) leben sie in eigenen Lagern, erst danach heiraten sie; die Ältesten entscheiden. Vieh ist Nahrung, Brautpreis und Maß des Ansehens.",
      "eth-politik"],
    ["azande", "Azande", "Südsudan, Kongo und Zentralafrikanische Republik", "afrika", 27.5, 4.8, "E. E. Evans-Pritchard", "E. E. Evans-Pritchard: Witchcraft, Oracles and Magic among the Azande (1937)",
      ["gartenbau", "patrilinear", "patrilokal", "staat", "polygynie"], "Brautpreis, früher in Speeren", null,
      "Unglück erklären die Azande durch Hexerei und prüfen einen Verdacht mit dem Giftorakel; Evans-Pritchard zeigte, wie schlüssig dieses Denken in sich ist. Politisch bildeten sie kleine Königtümer, regiert von Prinzen der Avongara, die viele Frauen hatten.",
      "eth-hexerei"],
    ["ndembu", "Ndembu", "Nordwestsambia", "afrika", 25.5, -12.0, "Victor Turner", "Victor Turner: Schism and Continuity in an African Society (1957)",
      ["gartenbau", "matrilinear", "patrilokal", "haeuptling", "polygynie"], "Brautpreis", null,
      "Kinder gehören zur Linie der Mutter, die Frau lebt aber im Dorf ihres Mannes: das »matrilineare Rätsel« (Audrey Richards). Dörfer zerfallen deshalb leicht; Turner zeigte, wie Rituale solche Konflikte bearbeiten, und entwickelte daraus seine Theorie der Liminalität.",
      "eth-communitas"],
    ["yakoe", "Yakö", "Cross River, Nigeria", "afrika", 8.1, 5.9, "Daryll Forde", "Daryll Forde: Double Descent among the Yakö (1950)",
      ["gartenbau", "doppelt", "patrilokal", "stamm", "polygynie"], "Brautpreis", null,
      "Doppelte Abstammung: Land, Wohnplatz und Hilfe bei der Arbeit kommen über die Vaterlinie, bewegliches Gut wie Vieh und Geld sowie wichtige Ritualpflichten über die Mutterlinie. Ein Mann vererbt sein Geld also an die Söhne seiner Schwester.",
      "eth-verwandtschaft"],
    ["toda", "Toda", "Nilgiri-Berge, Südindien", "asien", 76.7, 11.4, "W. H. R. Rivers", "W. H. R. Rivers: The Todas (1906)",
      ["hirten", "doppelt", "patrilokal", "stamm", "polyandrie"], null, null,
      "Büffelhirten mit heiligen Molkereien. Eine Frau heiratete meist mehrere Brüder; wer rechtlich Vater eines Kindes ist, legte ein Ritual mit einem Spielzeugbogen fest, nicht die Zeugung. Neben Klanen über den Vater gibt es Klane über die Mutter.",
      "eth-familienformen"],
    ["nyinba", "Nyinba", "Humla, Nordwestnepal", "asien", 81.8, 30.0, "Nancy E. Levine", "Nancy E. Levine: The Dynamics of Polyandry (1988)",
      ["ackerbau", "patrilinear", "patrilokal", "staat", "polyandrie"], null, null,
      "Alle Brüder eines Hauses heiraten gemeinsam eine Frau. So bleibt der Hof ungeteilt, und die Brüder können zugleich Felder bestellen, Herden hüten und Salzhandel treiben.",
      "eth-familienformen"],
    ["rwala", "Rwala-Beduinen", "Syrische Wüste und Nordarabien", "asien", 38.5, 31.5, "Alois Musil", "Alois Musil: The Manners and Customs of the Rwala Bedouins (1928)",
      ["hirten", "patrilinear", "patrilokal", "stamm", "polygynie"], "Brautpreis", "Sudan",
      "Kamelnomaden unter Scheichs ohne Zwangsgewalt. Bevorzugt war die Heirat mit der Tochter des Vaterbruders: Sie hält Vieh und Ehre in der eigenen Linie. Die arabischen Verwandtschaftswörter benennen jede Position einzeln, wie beim Sudan-Typ.",
      "eth-heirat"],
    ["bali", "Balinesen", "Bali, Indonesien", "asien", 115.2, -8.4, "Clifford Geertz", "Clifford Geertz: Deep Play (1972); Negara (1980)",
      ["ackerbau", "patrilinear", "patrilokal", "staat", "polygynie"], null, null,
      "Die Reisterrassen bewirtschaften Bewässerungsgenossenschaften (subak), abgestimmt über Wassertempel. Geertz las den Hahnenkampf als Geschichte, die sich die Balinesen über sich selbst erzählen, und nannte den vorkolonialen Staat einen Theaterstaat.",
      "eth-geertz"],
    ["han", "Han-Chinesen (Südostchina)", "Fujian und Guangdong, China", "asien", 116.0, 24.5, "Maurice Freedman", "Maurice Freedman: Lineage Organization in Southeastern China (1958)",
      ["ackerbau", "patrilinear", "patrilokal", "staat", "monogamie"], "Brautgaben und Mitgift", null,
      "Große Lineages besaßen gemeinsames Land und Ahnenhallen, oft trug ein ganzes Dorf einen Familiennamen. Freedman erklärte ihre Stärke mit Nassreis, Bewässerung und der Ferne zur kaiserlichen Verwaltung. Ein Mann hatte eine Ehefrau, Wohlhabende dazu Nebenfrauen.",
      "eth-ahnen"],
    ["nayar", "Nayar", "Kerala, Südindien", "asien", 76.2, 10.5, "Kathleen Gough", "Kathleen Gough: The Nayars and the Definition of Marriage (1959)",
      ["ackerbau", "matrilinear", "natolokal", "staat", "besuchsehe"], "keine; Besucher brachten Geschenke", null,
      "Bis ins 19. Jahrhundert band ein Ritual (tali) jedes Mädchen an einen rituellen Ehemann; danach empfing sie Besuchsmänner (sambandham), lebte aber mit ihren Kindern im Haus ihrer Matrilineage (taravad). Gough fragte deshalb, wie man Ehe überhaupt definieren kann.",
      "eth-heirat"],
    ["sarakatsani", "Sarakatsani", "Epirus, Griechenland", "europa", 20.8, 39.9, "John K. Campbell", "John K. Campbell: Honour, Family and Patronage (1964)",
      ["hirten", "bilateral", "patrilokal", "staat", "monogamie"], "Mitgift", null,
      "Schafhirten, die zwischen Sommerweiden in den Bergen und Winterweiden in der Ebene wandern. Verwandtschaft zählt beidseitig, doch die Braut zieht mit ihrer Mitgift in den Haushalt der Familie ihres Mannes. Campbells Buch prägte die Forschung zu Ehre und Scham im Mittelmeerraum.",
      "eth-brautpreis"],
    ["irland", "Irische Kleinbauern", "County Clare, Irland", "europa", -9.0, 52.9, "Conrad Arensberg und Solon Kimball", "Arensberg und Kimball: Family and Community in Ireland (1940)",
      ["ackerbau", "bilateral", "patrilokal", "staat", "monogamie"], "Mitgift, oft weitergegeben an eine Schwester des Bräutigams", null,
      "Der Hof ging ungeteilt an einen Sohn, der mit der Heirat die Leitung übernahm; seine Frau zog mit einer Mitgift ein, die oft die Heirat einer Schwester des Bräutigams bezahlte. Geschwister ohne Erbe wanderten häufig aus.",
      "eth-brautpreis"],
    ["dine", "Diné (Navajo)", "Arizona und New Mexico, USA", "amerika", -109.3, 36.4, "Clyde Kluckhohn und Dorothea Leighton", "Kluckhohn und Leighton: The Navaho (1946)",
      ["hirten", "matrilinear", "matrilokal", "stamm", "polygynie"], "Brautpreis in Pferden oder Schafen", null,
      "Matrilineare Klans und zugleich Hirten: Schafe und Ziegen kamen erst über die Spanier. Wohngruppen bilden sich um eine ältere Frau und ihre Töchter. Ihre Sprache gehört zu den athapaskischen Sprachen, die sonst vor allem in Kanada und Alaska gesprochen werden.",
      "eth-matrilinear"],
    ["usa", "US-Amerikaner (Mittelschicht)", "Chicago, USA", "amerika", -87.6, 41.9, "David M. Schneider", "David M. Schneider: American Kinship (1968)",
      ["industrie", "bilateral", "neolokal", "staat", "monogamie"], "keine", "Eskimo",
      "Schneider fragte, was Amerikaner selbst unter Verwandtschaft verstehen: gemeinsames Blut und das Band der Ehe, Natur und Gesetz. Das Paar gründet einen eigenen Haushalt, die Kernfamilie steht im Mittelpunkt, wie im Eskimo-Typ der Terminologie.",
      "eth-new-kinship"],
    ["minangkabau", "Minangkabau", "Westsumatra, Indonesien", "asien", 100.4, -0.6, "Peggy Reeves Sanday", "Peggy Reeves Sanday: Women at the Center (2002)",
      ["ackerbau", "matrilinear", "matrilokal", "staat", "polygynie"], null, null,
      "Die größte matrilineare Gesellschaft der Welt, zugleich muslimisch. Haus und Reisfelder gehen über die Frauen weiter, der Bruder der Mutter (mamak) vertritt die Linie nach außen. Traditionell wohnte der Ehemann als Gast im Haus der Familie seiner Frau; viele junge Männer gehen auf Wanderschaft (merantau).",
      "eth-matrilinear"],
    ["kachin", "Kachin", "Hochland von Nordmyanmar", "asien", 97.4, 25.5, "Edmund Leach", "Edmund Leach: Political Systems of Highland Burma (1954)",
      ["gartenbau", "patrilinear", "patrilokal", "haeuptling", null], "Brautpreis", null,
      "Frauen werden nur in eine Richtung verheiratet, von den Frauengebern (mayu) zu den Frauennehmern (dama): verallgemeinerter Tausch nach Lévi-Strauss. Leach zeigte, dass Gemeinschaften zwischen einer Ordnung mit Häuptlingen (gumsa) und einer egalitären (gumlao) hin- und herwechseln; eingetragen ist die Form mit Häuptlingen.",
      "eth-staat"],
  ];
  const KEYS = ["wirtschaft", "abstammung", "wohnfolge", "politik", "ehe"];
  const CULTURES = ROWS.map((r) => {
    const c = { id: r[0], name: r[1], region: r[2], kontinent: r[3], lon: r[4], lat: r[5], who: r[6], werk: r[7], gabe: r[9], term: r[10], note: r[11], lesson: r[12] };
    KEYS.forEach((k, i) => { c[k] = r[8][i]; });
    return c;
  });

  const MIGRATIONS = [
    { id: "ausbreitung", name: "Ausbreitung des modernen Menschen", short: "Moderner Mensch", color: "#a2845e",
      note: "Vor etwa 70.000 bis 50.000 Jahren verließen moderne Menschen Afrika. Vor mindestens 50.000 Jahren erreichten sie Australien, vor etwa 45.000 Jahren Europa und vor mindestens 15.000 Jahren über Beringia Amerika. Wege und Zeiten sind teils umstritten: Fußspuren in White Sands (New Mexico) werden auf 23.000 bis 21.000 Jahre datiert. Die Pfeile zeigen ein gängiges Modell.",
      paths: [
        [[38, 8, -68000], [43.5, 12.6, -64000], [52, 16, -61000], [60, 24, -59000], [68, 24, -57000], [74, 15, -55000], [86, 20, -53500], [97, 15, -52500], [102, 4, -51500], [110, -6, -50500], [120, -9, -49500], [128, -10, -49000], [133, -15, -48000, "Menschen erreichen Australien"], [136, -24, -46000]],
        [[37, 30, -52000], [36, 34, -50000], [33, 38, -47500], [28, 41, -45500], [24, 43, -44000, "Menschen erreichen Europa"], [17, 47, -43000], [10, 48, -42500], [2, 46, -42000], [-4, 41, -41000]],
        [[100, 13, -52000], [104, 21, -49000], [110, 28, -46000], [114, 34, -43000], [116, 40, -38000, "Menschen erreichen Nordchina"]],
        [[116, 40, -38000], [125, 50, -33000], [135, 60, -30000], [150, 66, -27000], [170, 66, -24000], [-170, 66, -22000], [-155, 64, -18000], [-140, 59, -16500], [-128, 52, -16000], [-122, 42, -15500], [-112, 28, -15000], [-100, 18, -14700], [-84, 9, -14400], [-77, 0, -14000], [-76, -15, -13500], [-73, -41.5, -12500, "Menschen erreichen Südchile (Monte Verde)"]],
      ] },
    { id: "jungsteinzeit", name: "Ackerbauern aus Anatolien", short: "Erste Bauern", color: "#30b158",
      note: "Ackerbau entstand im Fruchtbaren Halbmond. Alte DNA zeigt, dass nicht nur die Idee wanderte, sondern Menschen: Die ersten Bauern Europas stammten überwiegend von Bauern aus Anatolien ab und vermischten sich erst allmählich mit den einheimischen Jägern und Sammlern.",
      paths: [
        [[33, 38, -7000], [27, 39, -6700], [22, 39.5, -6500, "Ackerbau erreicht Griechenland"], [21.5, 43, -6200], [19.5, 46, -5800], [16, 48.3, -5600], [11.5, 50.5, -5400, "Ackerbau erreicht Mitteleuropa"], [7, 50.5, -5200], [2.5, 49, -5000], [-1, 51.5, -4000, "Ackerbau erreicht Britannien"], [-2.5, 54, -3900]],
        [[22, 39.5, -6500], [19, 40.5, -6100], [16, 41, -6000], [11, 43.5, -5800], [5, 43.3, -5700], [1, 41.5, -5600], [-3, 39, -5500], [-8.5, 39.5, -5300]],
        [[11, 51, -4500], [10, 54.5, -4100], [13, 57.5, -3900]],
      ] },
    { id: "steppe", name: "Hirten aus der Steppe (Jamnaja)", short: "Steppenhirten", color: "#ff9f0a",
      note: "Um 3000 v. Chr. breiteten sich Hirten aus der pontisch-kaspischen Steppe mit Wagen und Herden nach Westen und Osten aus; ihre Abstammung prägt bald große Teile Europas, im 2. Jahrtausend v. Chr. auch Südasiens. Viele Forschende verbinden diese Wanderungen mit der Verbreitung indoeuropäischer Sprachen.",
      paths: [
        [[45, 47.5, -3300], [37, 47.5, -3150], [29, 46.5, -3050], [21, 46.5, -2950], [14.5, 51, -2800, "Steppenhirten erreichen Mitteleuropa"], [8, 52, -2600], [2, 51, -2500], [-2, 52, -2450, "Steppenabstammung erreicht Britannien"], [-3, 55, -2400]],
        [[50, 49, -3300], [62, 50, -3200], [75, 51, -3100], [86, 51, -3000, "Steppenhirten erreichen den Altai"]],
        [[58, 52, -2200], [61, 53, -2100], [64, 47, -1900], [66.5, 40.5, -1800], [69, 35.5, -1650], [72.5, 34.5, -1550], [75, 31, -1500, "Steppenabstammung erreicht Südasien"]],
      ] },
    { id: "bantu", name: "Bantu-Ausbreitung", short: "Bantu", color: "#ff453a",
      note: "Vom Grenzgebiet zwischen Nigeria und Kamerun aus verbreiteten sich Bantusprachen mit dem Ackerbau, später auch mit der Eisenverarbeitung, über weite Teile Afrikas südlich des Äquators. Heute sprechen über 300 Millionen Menschen eine der Hunderten Bantusprachen. Holden und Mace (2003) zeigten an Bantu-Gesellschaften, dass mit der Rinderhaltung oft die matrilineare Abstammung verloren ging.",
      paths: [
        [[10, 6, -3000], [11.5, 3, -2500], [13.5, -0.5, -2000], [14.5, -4.5, -1300], [15, -9, -700], [16.5, -13, -300], [17, -16, 0]],
        [[11.5, 3, -2500], [17, 3, -2000], [23, 2, -1500], [28, 0, -1000], [31.5, -1.5, -500, "Bantu-Sprecher erreichen die Großen Seen"], [35, -5, -200], [35, -11, 100], [32, -17, 250], [30, -23, 350], [30.5, -27, 450, "Bantu-Sprecher erreichen das südliche Afrika"]],
      ] },
    { id: "austronesier", name: "Austronesische Ausbreitung", short: "Austronesier", color: "#0a84ff",
      note: "Von Taiwan aus besiedelten austronesische Seefahrer mit Auslegerbooten die Inseln zwischen Madagaskar und der Osterinsel (Rapa Nui): die weiteste Ausbreitung einer Sprachfamilie vor 1500. Nach einer langen Pause in Westpolynesien ging es nach 1000 rasch weiter; Neuseeland erreichten sie um 1250 bis 1300. Den Weg nach Madagaskar kennt man nicht genau.",
      paths: [
        [[121, 23.5, -3000], [121.5, 18, -2200], [122.5, 13, -2000], [124, 6, -1800], [127, 1, -1600], [134, -1, -1500], [145, -3, -1400], [150.5, -4, -1350, "Austronesier erreichen den Bismarck-Archipel (Lapita)"], [158, -8, -1150], [166.5, -15, -1000], [178, -18, -900], [-175, -21, -850], [-172, -13.8, -800, "Austronesier erreichen Samoa"]],
        [[-172, -13.8, 900], [-160, -15, 1000], [-150, -17, 1050], [-152, 0, 1120], [-155.5, 19.6, 1200, "Austronesier erreichen Hawaii"]],
        [[-150, -17, 1050], [-135, -23, 1120], [-109.4, -27.1, 1200, "Austronesier erreichen Rapa Nui"]],
        [[-150, -17, 1050], [-160, -21, 1150], [-175, -30, 1220], [174.8, -36.8, 1280, "Austronesier erreichen Neuseeland"], [172, -43, 1300]],
        [[114, -2, 300], [100, -6, 400], [80, -9, 500], [60, -13, 600], [47.5, -18.9, 650, "Austronesier erreichen Madagaskar"]],
      ] },
    { id: "thule", name: "Thule-Inuit", short: "Thule-Inuit", color: "#30b0c7",
      note: "Um 1200 zogen die Vorfahren der heutigen Inuit in wenigen Generationen von Alaska bis Grönland, mit Hundeschlitten, großen Fellbooten (Umiaks) und der Jagd auf Wale. Die ältere Dorset-Kultur verschwand bald darauf.",
      paths: [
        [[-165, 66, 1150], [-156, 71, 1180], [-140, 70, 1200], [-125, 70, 1220], [-110, 68.5, 1240], [-95, 69.5, 1260], [-82, 72, 1270], [-75, 76, 1280], [-66, 78, 1290], [-58, 76, 1300, "Thule-Inuit erreichen Grönland"], [-52, 69, 1350]],
      ] },
    { id: "athapasken", name: "Athapasken nach Süden", short: "Athapasken", color: "#af52de",
      note: "Die Sprachen der Diné (Navajo) und der Apachen sind mit athapaskischen Sprachen in Kanada und Alaska verwandt. Ihre Vorfahren kamen spät in den Südwesten, wohl zwischen 1300 und 1500; Weg und Zeit sind umstritten.",
      paths: [
        [[-125, 62, 1200], [-119, 56, 1300], [-113, 51, 1350], [-107, 45, 1400], [-105, 39.5, 1450], [-108.5, 36.2, 1500, "Athapasken erreichen den Südwesten"]],
      ] },
    { id: "atlantik", name: "Atlantischer Sklavenhandel", short: "Sklavenhandel", color: "#8e8e93", steady: true, until: 1866,
      note: "Zwischen dem frühen 16. Jahrhundert und 1866 wurden rund 12,5 Millionen Menschen aus Afrika nach Amerika verschleppt; etwa 10,7 Millionen überlebten die Überfahrt. Die meisten kamen nach Brasilien und in die Karibik. So entstanden die afrikanischen Diasporas Amerikas.",
      paths: [
        [[13.2, -8.8, 1520], [-5, -12, 1520], [-25, -14, 1520], [-38.5, -13, 1520]],
        [[2.4, 6.3, 1520], [-20, 10, 1520], [-45, 15, 1520], [-72, 19, 1520]],
        [[-16.5, 14, 1520], [-35, 22, 1520], [-60, 29, 1520], [-79.9, 32.8, 1520]],
      ] },
    { id: "roma", name: "Wanderung der Roma", short: "Roma", color: "#e0b000",
      note: "Sprache und Gene führen die Roma nach Nordwestindien zurück, das ihre Vorfahren vor etwa 1500 Jahren verließen. Über Persien, Armenien und das Byzantinische Reich kamen sie auf den Balkan; Anfang des 15. Jahrhunderts sind sie in Deutschland belegt, 1427 in Paris.",
      paths: [
        [[74, 30, 500], [66, 31, 700], [58, 32, 850], [50, 35, 950], [43, 39, 1050], [33, 39.5, 1150], [26, 41, 1300], [21, 43.5, 1350], [16.5, 47.5, 1390], [10, 50, 1417, "Roma erreichen Mitteleuropa"], [2.3, 48.9, 1427]],
      ] },
  ];
  MIGRATIONS.forEach((m) => {
    const ys = m.paths.flatMap((p) => p.map((w) => w[2]));
    m.start = Math.min(...ys);
    m.end = m.until != null ? m.until : Math.max(...ys);
  });
  const EVENTS = MIGRATIONS.flatMap((m) => m.paths.flatMap((p) => p.filter((w) => w[3]).map((w) => ({ text: w[3], year: w[2], migration: m.id }))));

  // titles of the course's lessons, for references from the map (the classic ethnographies of an area)
  const LESSONS = {
    "eth-ahnen": "Ahnen und Tote", "eth-big-man": "Big Man und Häuptling", "eth-boas": "Franz Boas",
    "eth-brautpreis": "Brautpreis und Mitgift", "eth-communitas": "Liminalität und Communitas", "eth-ethik-feld": "Ethik der Feldforschung",
    "eth-familienformen": "Familienformen", "eth-funktionalismus": "Funktionalismus", "eth-geertz": "Interpretative Ethnologie",
    "eth-heirat": "Heirat und Allianz", "eth-hexerei": "Hexerei als Erklärung", "eth-kula": "Der Kula-Ring",
    "eth-kultur-persoenlichkeit": "Kultur und Persönlichkeit", "eth-matrilinear": "Matrilineare Gesellschaften",
    "eth-new-kinship": "Neue Verwandtschaftsforschung", "eth-politik": "Gesellschaften ohne Staat", "eth-potlatch": "Der Potlatch",
    "eth-residenz": "Wohnfolge nach der Heirat", "eth-sphaeren": "Tauschsphären und Geld",
    "eth-staat": "Bands, Stämme, Häuptlingstümer, Staaten", "eth-terminologie": "Verwandtschaftsterminologien",
    "eth-totemismus": "Totemismus", "eth-umwelt": "Umwelt und Ontologien", "eth-verwandtschaft": "Abstammung und Lineages",
    "eth-wirtschaftsformen": "Jagen, Hüten, Pflanzen: Wirtschaftsformen",
  };

  window.LW.kulturen = { ATTRS, KONT, KEYS, CULTURES, MIGRATIONS, EVENTS, LESSONS };
})();
