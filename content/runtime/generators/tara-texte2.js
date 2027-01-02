/* TARA, Critical Thinking: further own passages and argument forms for training. Same format as tara-texte.js:
   [{ p: passage, c | a | w | s | d | f | r: { o: [right, wrong x 4], e: explanation, l: 3 | 4 | 5 } }]
   The fixed papers (courses/tara/exams/tara-paper-*.json) have passages of their own, which must not be repeated here. */
(function () {
  "use strict";
  const LW = window.LW;

  Object.assign(LW.glossary, {
    "brushwood": "Gestrüpp, Unterholz", "tannin": "Gerbstoff", "ballast": "Ballast", "apprentice": "Lehrling", "apprentices": "Lehrlinge",
    "plaque": "Gedenktafel", "pollen": "Blütenstaub", "sediment": "Ablagerung, Bodensatz", "turnout": "Wahlbeteiligung", "ward": "Station (im Krankenhaus)",
    "stall": "Marktstand", "stalls": "Marktstände", "scaffolding": "Baugerüst", "swifts": "Mauersegler", "restorer": "Restauratorin, Restaurator",
    "offspring": "Nachkommen", "dispenser": "Spender (für Seife)", "dispensers": "Spender (für Seife)", "hypocrite": "Heuchler", "forgery": "Fälschung",
    "prosecutor": "Anklägerin, Ankläger", "abstain": "sich enthalten", "abstained": "enthielt sich", "motion": "Antrag (in einer Sitzung)",
    "prospectus": "Informationsbroschüre", "permit": "Genehmigung", "comet": "Komet", "nectar": "Nektar", "hive": "Bienenstock", "hives": "Bienenstöcke",
    "tenant": "Mieterin, Mieter", "tenants": "Mietparteien", "wreck": "Wrack", "wrecks": "Wracks", "tuned": "gestimmt (Instrument)",
  });

  LW.taraTexte.push(
    // ================================================================ test level
    {
      p: "Most primary schools give their pupils homework from the first year onwards. Parents expect it, and teachers believe that it prepares children for the years to come. Yet when researchers compared classes with and without homework, they found no difference in what the children knew at the end of the fourth year. What they did find was a difference in the evenings: in every second family, homework led to quarrels at least once a week. Older pupils do learn from working alone, but a child of seven mostly learns how to ask an adult for help. There is one activity at home that demonstrably does children good at this age, and that is reading. Primary schools should give up homework and ask families for twenty minutes of reading a day instead.",
      c: {
        o: ["Homework in primary schools should be replaced by a short time of reading at home every day.",
          "Homework in primary schools leads to quarrels in many families without improving what the children know.",
          "Reading is the only activity at home that has been shown to do children of primary school age any good.",
          "Parents and teachers are mistaken if they believe that pupils learn something from homework.",
          "Children should not be expected to work on their own before they have left primary school."],
        e: "Die Empfehlung im letzten Satz hat zwei Teile, und Option 1 nennt beide. Dass Hausaufgaben Streit bringen und kein Wissen, ist der Grund dafür. »Parents and teachers are mistaken« geht zu weit: Bei Älteren wirken Hausaufgaben laut Text.",
      },
      a: {
        o: ["Asking families for twenty minutes of reading will not lead to just as many quarrels as homework.",
          "Most of the families in which homework leads to quarrels have more than one child at school.",
          "Children who read for twenty minutes a day will also do better in mathematics than others.",
          "Teachers in primary schools would be glad if they no longer had to mark any homework.",
          "Older pupils are able to work on their own only if they were already given homework in primary school."],
        e: "Der Streit ist ein Hauptgrund gegen Hausaufgaben. Der Tausch lohnt nur, wenn das Lesen **nicht denselben Streit** auslöst. Die letzte Option würde dem Argument schaden, die übrigen sind für die Empfehlung nicht nötig.",
      },
    },
    {
      p: "Forest fires in the hills above Montero have become more frequent, and each of them begins in the dry brushwood between the trees. Until now, the town has paid a firm to clear it with machines, which costs £900 per acre and has to be repeated every second year. On steep slopes, the machines cannot be used at all. A shepherd has now offered to let her two hundred goats graze in the forest from April to June. Goats eat almost everything that grows within their reach, and steepness does not bother them. In return, she asks only for a hut and for water. The town should accept her offer. If the goats keep the forest clear of brushwood, there will be fewer fires, and the money can be used for a new fire engine.",
      a: {
        o: ["The goats will eat the brushwood without doing serious damage to the trees in the forest.",
          "The town has no other way of raising the money that it needs for a new fire engine.",
          "The firm that clears the forest with machines would not be willing to lower its price.",
          "Fires that begin in the brushwood are more dangerous than those that begin elsewhere.",
          "Other towns in the region have already had good experiences with goats in their forests."],
        e: "»Almost everything that grows within their reach« schließt junge Bäume und Rinde ein. Der Rat, das Angebot anzunehmen, setzt also voraus, dass die Ziegen dem **Wald selbst** nicht ernsthaft schaden. Erfahrungen anderer Orte würden stützen, sind aber nicht nötig.",
      },
      w: {
        o: ["Most of the fires break out in August, and by then the brushwood has grown again after grazing.",
          "Clearing one acre with machines takes only two days, whereas goats need about a week for it.",
          "The shepherd has never before let her goats graze in a forest that belongs to a town.",
          "Some of the people who go for a walk in the forest are afraid of goats and would rather meet the machines.",
          "The fire engine that the town has at the moment is not more than twelve years old."],
        e: "Die Ziegen sind nur bis Juni da. Ist das Gestrüpp bis zur **Brandzeit** nachgewachsen, bleibt die versprochene Wirkung aus. Wie lange das Räumen dauert, ist gleichgültig, solange es vorher geschieht.",
      },
    },
    {
      p: "The market in Harwell takes place on Wednesdays and Saturdays. Anyone who wants to have a stall has to apply for it in January. There are forty places, and nobody is given more than one of them on the same day. On Saturdays, all of them are taken; on Wednesdays, a quarter of them remain empty. Every trader who has a place on Wednesday also has one on Saturday, because the council gives the popular Saturday places first to those who are prepared to come on both days. The fee is the same on both days, and it has to be paid for the whole year in advance. Last week, a trader complained that business on Wednesdays was so poor that he would not apply for that day again. The council replied that he was free to decide, but that he would have to accept the consequences.",
      d: {
        o: ["Ten of the traders at the Saturday market do not have a stall at the Wednesday market.",
          "Ten traders who would like to have a place on Saturday have not been given one.",
          "The trader who complained will not have a place at the Saturday market next year.",
          "Business at the Wednesday market would be better if all of the forty places were taken.",
          "Most of the traders would give up their place on Wednesday if they were allowed to."],
        e: "Mittwochs sind drei Viertel von 40, also **30** Plätze belegt, und alle diese Händler stehen auch samstags dort. Samstags sind es 40, also kommen 10 nur samstags. Der Beschwerdeführer verliert nur den **Vorrang**; ob er leer ausgeht, ist offen.",
      },
    },
    {
      p: "A survey of 12,000 pupils has produced a remarkable result. Children who grow up in a home with more than two hundred books are, on average, two years ahead of children who grow up in a home with fewer than ten. The difference can be found in every region of the country, in towns as well as in villages. It is hard to think of any other measure that could achieve as much for so little money. A package of two hundred used books can be had for £150, less than the county spends on a single pupil in a week. The county should therefore give such a package to every family with small children and hardly any books. In this way, the children would catch up by two years before they leave school.",
      f: {
        o: ["It overlooks that homes with many books may differ from the others in ways that matter more.",
          "It overlooks that some of the children in homes with few books borrow them from a library.",
          "It does not say how the 12,000 pupils who took part in the survey had been chosen.",
          "It assumes that used books are just as interesting for children as new books are.",
          "It takes a difference that exists on average and applies it to children in towns as well as to those in villages."],
        e: "Viele Bücher sind auch ein **Anzeichen** für etwas anderes: Eltern, die vorlesen, mehr Bildung, mehr Geld. Dann hilft das Paket allein wenig. Bibliotheksbücher würden den Unterschied eher verkleinern, und Stadt und Land wurden ja beide untersucht.",
      },
      w: {
        o: ["In a district in which such packages were given away, pupils have not improved compared with others.",
          "Some of the families would sell a part of the books or give them away to friends and relatives.",
          "In homes with more than five hundred books, children are hardly further ahead than in homes with two hundred.",
          "A package of two hundred new books would cost more than ten times as much as one of used books.",
          "Many children today prefer listening to stories on a telephone to reading them in a book."],
        e: "Ein Versuch mit **genau dieser Maßnahme**, der nichts gebracht hat, trifft die Prognose direkt. Dass einige Bücher weiterverkauft werden oder mehr als zweihundert wenig zusätzlich bringen, lässt die Hauptwirkung stehen.",
      },
    },
    {
      p: "Mrs Adair has led the village choir for thirty years. Anyone who comes late to a rehearsal has to put a pound into a tin on the piano, and the money is spent on the Christmas party. She introduced this rule herself, and she has never let anyone off, whether the bus was late or the baby was ill. Last Tuesday she came ten minutes late, for the first time in years, because a lorry was blocking the bridge. Some of the singers laughed and said that this did not count. But she went straight to the piano and put a pound into the tin. She was right. Whoever makes a rule for others is bound by it in the same way as they are, and nobody would have taken the tin seriously any more if she had walked past it.",
      r: {
        o: ["A minister who has forbidden expensive business trips must not go on one herself.",
          "A minister who has broken a promise should explain to the public why she has done so.",
          "A minister should not introduce a rule if most of the people concerned are against it.",
          "A minister should allow exceptions to a rule if somebody has a good excuse.",
          "A minister should pay for the damage that one of her officials has caused."],
        e: "Prinzip: Wer anderen eine Regel gibt, ist **selbst an sie gebunden**. Die Ministerin, die teure Dienstreisen verbietet, steht an der Stelle von Mrs Adair. Ausnahmen bei guter Entschuldigung widersprechen dem Text sogar.",
      },
    },
    {
      p: "Colonel Hart, after whom a street in our town is named, gave money for the first hospital. He had earned it with plantations on which people were forced to work. Some citizens therefore demand that the street should be given a new name. Their anger is understandable. But if the name disappears, so does the question of who he was, and in twenty years nobody will know that there was anything to be angry about. Others want to leave everything as it is, as though a street sign were only there to help the postman. Neither solution does justice to the matter. The name should stay, and a plaque beneath it should tell people where the Colonel's money came from and what he did with it. A town that hides its past has learned nothing from it.",
      c: {
        o: ["The street should keep its name, and a plaque should inform people about Colonel Hart.",
          "The street should be given a new name, because Colonel Hart became rich by forced labour.",
          "The street should keep its name, because Colonel Hart paid for the town's first hospital.",
          "If the street is given a new name, people will soon forget what Colonel Hart did.",
          "A street sign serves other purposes than to help the postman to find an address."],
        e: "Der Text verwirft beide Extreme und schlägt das Dritte vor: **Name bleibt, Tafel dazu**. Das Vergessen ist der Grund gegen die Umbenennung. Die dritte Option stimmt in der Folgerung halb, nennt aber einen Grund, den der Text nicht gibt.",
      },
      s: {
        o: ["Streets whose signs explain a controversial name are often discussed in the schools of other towns.",
          "Only a few of the people who live in the street knew who Colonel Hart was before the debate.",
          "Changing the name of a street costs every one of its residents time, because many papers have to be changed.",
          "The hospital that the Colonel paid for was pulled down fifty years ago and replaced by a new one.",
          "Several other citizens who gave money to the town had earned it in the same way as the Colonel."],
        e: "Der Vorschlag beruht darauf, dass eine Tafel die Auseinandersetzung **wachhält**. Dass dies anderswo in Schulen geschieht, stützt genau das. Der Aufwand einer Umbenennung spricht zwar gegen sie, aber ebenso für das bloße Lassen wie es ist, also nicht für die Tafel.",
      },
    },
    {
      p: "In 1990, the island of Torsay had 2,400 inhabitants, and 120 of them were over the age of eighty. Since then, many young people have moved to the mainland, where they can find work. Today the island has 1,500 inhabitants, and 90 of them are over eighty. The only doctor, who visits all patients over eighty once a month, has complained several times that the island is growing old. The council has replied that the number of very old people has in fact gone down and that the doctor must therefore have less to do than her predecessor. The ferry company has reduced its fares for older passengers, and a society on the mainland offers a holiday for them every summer.",
      d: {
        o: ["The share of people over eighty on the island has risen, although there are fewer of them.",
          "The share of people over eighty on the island has fallen, as the council has pointed out.",
          "The doctor has more work today than her predecessor had in the year 1990.",
          "More than half of the people who have left the island since 1990 were under thirty.",
          "People on the island live longer today than they did in the year 1990."],
        e: "1990: 120 von 2400 sind **5 Prozent**; heute: 90 von 1500 sind **6 Prozent**. Der Anteil steigt, die Zahl sinkt: Beide haben recht. Über die gesamte Arbeit der Ärztin und über die Lebenserwartung sagt das nichts.",
      },
    },
    {
      p: "The city's swimming pools lose money every year, and the council has asked a consultant for ideas. He points to the pool in Eastfield, the only one with a sauna. It has more visitors than any other pool in the city, and it is the only one that earns more than it costs. A sauna can be built for £200,000. According to the consultant, the matter is simple: what works in Eastfield will work elsewhere. If all the other five pools are given a sauna as well, they will soon have as many visitors as Eastfield, and the council will never have to worry about its pools again. The director of the Eastfield pool is less enthusiastic, but this is no surprise, since she would lose her advantage.",
      f: {
        o: ["It does not consider that the visitors may have come to Eastfield because only Eastfield has a sauna.",
          "It does not consider that the director of the Eastfield pool knows more about saunas than he does.",
          "It does not consider that building five saunas at the same time may be cheaper than building them one by one.",
          "It does not consider that some of the visitors to the Eastfield pool never go to the sauna at all.",
          "It does not consider that the council may not be able to spend a million pounds on its pools."],
        e: "Der Vorteil kann gerade daran liegen, dass Eastfield die **einzige** Sauna hat und aus der ganzen Stadt Besuch anzieht. Haben alle eine, verteilen sich dieselben Leute. Ob das Geld da ist, betrifft die Umsetzung, nicht den Schluss auf die Wirkung.",
      },
      s: {
        o: ["Surveys show that in each of the other five districts as many people want a sauna as in Eastfield.",
          "Most of the visitors to the Eastfield pool come from other districts in order to use the sauna.",
          "The pool in Eastfield was renovated only three years ago, and since then it has been the most modern one in the city.",
          "The price of a ticket for the sauna in Eastfield is lower than in most of the private ones.",
          "All of the city's swimming pools had more visitors twenty years ago than they have today."],
        e: "Gibt es überall **ebenso viel Nachfrage vor Ort**, kann sich das Ergebnis von Eastfield wiederholen. Kommen die Leute dagegen aus den anderen Vierteln, schadet das dem Argument, ebenso eine andere Erklärung wie die Renovierung.",
      },
    },
    // ================================================================ above it
    {
      p: "In a cave in Slovenia, archaeologists have found the thigh bone of a young bear with two round holes in it. It is 50,000 years old and lay next to tools that were made by Neanderthals. The distance between the holes is the same as on a flute that plays the first notes of a modern scale. Some colleagues are not impressed. The holes, they say, were made by the teeth of a hyena. But a hyena that bites into a bone also leaves marks on the opposite side, since it has teeth in both jaws, and no such marks can be seen on this bone. So the holes were not bitten into it. They were made on purpose, and there is only one purpose that makes sense of them. Neanderthals played music, and our picture of them as dull creatures has to be corrected.",
      a: {
        l: 4,
        o: ["The bone has not lost any traces that there may once have been on the side opposite the holes.",
          "Neanderthals would have called the notes that can be played on the bone beautiful.",
          "The bear whose thigh bone was found in the cave had been killed by Neanderthals.",
          "No other animal that lived in the area at that time had teeth that were strong enough to bite through the bone of a bear.",
          "Other bones with holes at the same distance will be found in caves in which Neanderthals lived."],
        e: "Das Argument schließt aus **fehlenden Spuren** auf der Gegenseite. Das geht nur, wenn die Spuren in 50 000 Jahren nicht verwittert oder abgebrochen sind. Andere Tiere hätten ebenfalls zwei Kiefer, sind also durch denselben Gedanken erfasst; und gejagt haben muss den Bären niemand.",
      },
      w: {
        l: 4,
        o: ["Bones with two or three holes at the same distance have been found in caves without any trace of humans.",
          "The tools that lay next to the bone are of a kind that Neanderthals used for many thousands of years.",
          "A copy of the bone can be made to sound like a flute only by someone who has practised for several weeks.",
          "The thigh bone of a young bear is thinner and breaks more easily than that of an adult animal.",
          "In another cave, a flute has been found that was made by modern humans 40,000 years ago."],
        e: "Entstehen solche Löcher auch dort, wo **nie Menschen** waren, gibt es einen natürlichen Vorgang dafür, auch wenn es kein Biss ist. Damit fällt »made on purpose«. Dass das Spielen Übung verlangt, gilt für viele Instrumente.",
      },
    },
    {
      p: "A hotel has 60 rooms. On the night of the storm, 48 of them were occupied. In 35 of the occupied rooms, the guests had closed the shutters before they went to bed, as a notice at the reception had advised. The next morning, it turned out that the wind had broken the window in 21 of the 60 rooms. The manager walked through the house with a list. In the empty rooms, where no one had closed the shutters, not a single window was broken, because all of these rooms are on the side that faces away from the sea. She then sent the list to the insurance company, which pays for broken windows only if the shutters were closed. The glazier arrived at noon and had replaced all the windows by the evening.",
      d: {
        l: 4,
        o: ["In at least eight of the rooms, the window was broken although the shutters were closed.",
          "In at least one of the occupied rooms, the window remained intact although the shutters were open.",
          "The insurance company will have to pay for more than half of the windows that were broken.",
          "In most of the occupied rooms on the side that faces the sea, the window was broken.",
          "Shutters offer hardly any protection for a window in a storm as strong as this one."],
        e: "Alle 21 Schäden liegen in belegten Zimmern. Nur **13** davon hatten offene Läden (48 − 35), also waren mindestens 21 − 13 = **8** trotz geschlossener Läden kaputt. Es kann sein, dass alle 13 mit offenen Läden getroffen wurden; dann blieb unter den **belegten** keines davon heil. Für die Versicherung sind nur diese acht gesichert, und das ist weniger als die Hälfte von 21.",
      },
    },
    {
      p: "Surgeons at large hospitals replace several hundred hips a year, those at small ones perhaps twenty. At the large hospitals, fewer patients have to be operated on a second time. For the health ministry, the case is clear: practice makes perfect. It therefore wants to forbid the small hospitals to carry out such operations. Every surgeon, the minister says, will then get enough practice, because the same patients will be divided among fewer hospitals. Some people object that the way to the hospital will become longer. But a new hip is not an emergency, and nobody will mind an hour's drive if the result is better. Patients with a new hip will have to return to the operating table less often once the small hospitals have stopped replacing hips.",
      f: {
        l: 4,
        o: ["It overlooks that patients may choose a hospital because its results are good, which makes it large.",
          "It overlooks that patients would rather be looked after in a hospital that is close to their home.",
          "It overlooks that even at a large hospital, some of the patients have to be operated on again.",
          "It overlooks that surgeons at small hospitals could carry out many other operations instead of replacing hips.",
          "It overlooks that new hips have improved greatly since the first operations of this kind."],
        e: "Aus »groß und gut« wird »gut, **weil** groß«. Es kann umgekehrt sein: Gute Häuser ziehen Patienten an und werden dadurch groß. Dann macht das Umverteilen niemanden besser. Den längeren Weg behandelt der Text selbst.",
      },
      s: {
        l: 4,
        o: ["Surgeons who move from a small hospital to a large one have better results after two years there.",
          "Patients at large hospitals are on average younger and healthier than those at small hospitals.",
          "Large hospitals are able to spend considerably more money on new equipment than small hospitals can.",
          "Most patients say that they would accept a longer journey for the sake of a better result.",
          "In the past ten years, the number of patients who need a new hip has risen by a fifth."],
        e: "Werden **dieselben** Chirurgen mit mehr Übung besser, liegt es an der Übung und nicht daran, wer wohin geht. Gesündere Patienten und bessere Geräte sind andere Erklärungen und schaden eher; die längere Anreise räumt nur einen Einwand aus.",
      },
    },
    {
      p: "When an old song is performed today, we expect the instruments of its time, the tuning of its time, and singers who have studied how vowels were pronounced. All this is admirable, and much of it sounds better than what our grandparents were used to. Only one thing cannot be restored, and that is the listener. Nobody in the hall has walked ten miles to hear the song, nobody will have to wait a year to hear music again, and nobody is afraid of hell. What was overwhelming then is charming now. This is no argument against old instruments. But those who tell us that we hear the music exactly as it was heard four hundred years ago are promising something that no instrument can deliver, and they would do better to keep quiet about it.",
      c: {
        l: 4,
        o: ["Performers should not claim that their audience hears old music in the way people used to hear it.",
          "Performers of old music should not try to imitate the instruments and the tuning of its time.",
          "Listeners today are less deeply moved by old music than people were four hundred years ago.",
          "Listeners today cannot imagine how hard life was for people four hundred years ago.",
          "Old music sounds better on the instruments of its time than on the instruments of today."],
        e: "Der Schluss richtet sich gegen das **Versprechen**, nicht gegen die alten Instrumente (»This is no argument against …«). Dass uns die Musik anders trifft, ist der Grund, aus dem das Versprechen falsch ist.",
      },
      a: {
        l: 4,
        o: ["How music is heard depends not only on its sound but also on the life of the person who hears it.",
          "People who lived four hundred years ago were better listeners than those who go to concerts today.",
          "Nobody knows for certain how the vowels of an old song were pronounced in the time of its composer.",
          "An audience that has been told about the life of people at that time will enjoy the music more than others.",
          "The instruments on which old music is performed today differ slightly from those of its time."],
        e: "Der Text zählt nur Unterschiede im **Leben** der Hörenden auf und folgert, dass sie anders **hören**. Dazwischen steht unausgesprochen, dass das eine vom anderen abhängt. Ungenaue Instrumente braucht er gerade nicht: Selbst vollkommene würden nicht reichen.",
      },
    },
    {
      p: "The Dornach brothers have run their bakery together since their father died. In his will, he had written that they should never sell it to a chain. Now a chain has made them a generous offer. The older brother would like to accept: their father, he says, could not have known how hard the work would become, and the dead do not suffer when their wishes are disregarded. The younger one replies that they both gave their word at his bedside. He is right. A promise is not given in order to make somebody feel better at the time. It gives the other person a claim, and that claim does not end because he or she is no longer able to insist on it. If the work has become too much, the brothers may close the bakery. They may not sell it to a chain.",
      r: {
        l: 4,
        o: ["A woman who has promised an old neighbour to feed his cat must go on doing so, even if he has forgotten it.",
          "A widow who has found a letter addressed to her late husband should open it, since he can no longer read it.",
          "A son who inherits a house from his father should not sell it if he has spent his childhood there.",
          "A company that has promised its customers low prices may raise them if its costs have increased.",
          "A daughter should not promise her mother something that she will probably not be able to do."],
        e: "Prinzip: Ein Versprechen bindet auch dann, wenn die andere Seite es **nicht mehr einfordern** kann. Gesucht ist ein gegebenes Wort und jemand, der es nicht mehr verlangen kann. Beim Haus hat niemand etwas versprochen, die Firma bricht ihr Wort, und die Tochter soll gar keines geben.",
      },
    },
    {
      p: "On the shelves of a supermarket in Lyon, the bottles of wine look much the same. For two weeks, French music was played from the ceiling on one day and German music on the next, in turn. On the days with French music, the customers bought five bottles of French wine for every bottle of German wine; on the days with German music, they bought two bottles of German wine for every bottle of French wine. When they were asked at the till, only one customer in forty said that the music had had anything to do with the choice. Most of them gave reasons such as the price, the label or the meal that they were going to cook. The prices and the arrangement of the bottles had not been changed during the two weeks.",
      d: {
        l: 4,
        o: ["Some customers were influenced by the music although they did not say so when they were asked.",
          "Some customers noticed that the music had influenced their choice, but they were ashamed to admit it at the till.",
          "More wine was sold on the days with French music than on the days with German music.",
          "Customers who know a lot about wine are less easily influenced by music than others are.",
          "The reasons that customers give for what they buy never have anything to do with their choice."],
        e: "Die Käufe drehen sich mit der Musik um, sonst blieb alles gleich; aber nur jeder Vierzigste nennt sie. Also wurden manche beeinflusst, ohne es zu **sagen**. Ob aus Scham oder ahnungslos, ist offen, und Verhältnisse von 5 zu 1 und 1 zu 2 sagen nichts über die Gesamtmenge.",
      },
    },
    {
      p: "Ships without cargo fill their tanks with sea water, so that they lie deeper and do not capsize. At the next port, they let it out again, and with it the small animals that it contains. In this way, a mussel from the Black Sea has reached the lakes of North America, where it blocks the pipes of waterworks. New ships must now carry a device that kills everything in the water with ultraviolet light. Older ships have been given ten years to follow. The shipping companies complain about the price, which is about a tenth of a per cent of what a ship costs. The environmental organisations are satisfied. By the time that the ten years have passed, every ship will have such a device, and from then on no more foreign species will be carried to the lakes.",
      a: {
        l: 4,
        o: ["Foreign animals do not reach the lakes in other ways, for example on the outside of a ship.",
          "The mussel from the Black Sea will disappear from the lakes when all ships have the device.",
          "Most of the older ships will have been replaced by new ones before the ten years have passed.",
          "The shipping companies can afford to buy the device without having to raise the price of transport.",
          "No other species has done as much damage in the lakes as the mussel from the Black Sea."],
        e: "»**No more** foreign species« ist ein starkes Versprechen; die Vorrichtung behandelt aber nur das Wasser **in den Tanks**. Was außen am Rumpf oder mit Sportbooten kommt, muss das Argument ausschließen. Dass die Muschel verschwindet, wird nirgends behauptet.",
      },
      w: {
        l: 4,
        o: ["Ultraviolet light does not reach animals in the mud that collects at the bottom of the tanks.",
          "The device needs so much electricity that a ship uses two per cent more fuel than before.",
          "Ships that carry cargo in both directions seldom have to fill their tanks with sea water.",
          "The pipes of the waterworks can be cleaned by hand, although this costs the cities a great deal of time and money.",
          "Some of the shipping companies have already fitted the device to several of their older ships."],
        e: "Überlebt etwas im **Schlamm** der Tanks, gelangt es trotz der Vorrichtung in die Seen. Stromverbrauch und Reinigung der Rohre betreffen die Kosten, nicht die Behauptung, dass nichts mehr eingeschleppt wird.",
      },
    },
    // ================================================================ Meister
    {
      p: "How deep was the Roman harbour of Carvo? Sediment has filled it up, and no ancient author mentions its depth. A geologist has now drilled through the mud near the old quay. At a depth of 4.10 metres below today's sea level, she came upon a thin layer of broken pottery, and under it there was clean sand without any trace of people. Pottery falls overboard wherever ships are loaded, she explains, and it remains lying where the bottom is. The oldest pieces in the layer can be dated to about 50 BC, when the harbour was built. The level of the sea along this coast is known from rock pools that the Romans cut for keeping fish: it was half a metre lower than it is today. At the quay, the harbour was therefore 3.60 metres deep when it was opened, enough for all but the largest merchant ships.",
      a: {
        l: 5,
        o: ["The ground at the quay has not sunk by a different amount from the coast where the rock pools are.",
          "The harbour was not deep enough for the largest of the merchant ships that the Romans used.",
          "Every ship that was loaded or unloaded at the quay lost at least a small part of its cargo in the water.",
          "No pottery from the time before the harbour was opened has ever been found in the sand below it.",
          "The harbour was given up because sediment had made it too shallow for most merchant ships."],
        e: "Gerechnet wird 4,10 − 0,50 = 3,60. Das gilt nur, wenn sich der **Grund selbst** seither nicht anders gehoben oder gesenkt hat als die Küste, an der das alte Meeresniveau abgelesen wurde. Ist der Hafen abgesackt, war er flacher. Ob jedes Schiff etwas verlor und warum man den Hafen aufgab, ist gleichgültig.",
      },
      s: {
        l: 5,
        o: ["Under the mud, wooden posts of the quay still stand at their original height above the sand.",
          "A wreck that was found near the quay had been carrying four hundred jars of oil and wine.",
          "In the rock pools along the coast, fish were kept that could be sold at a high price in Rome.",
          "At another Roman harbour, a layer of broken pottery was found at a depth of six metres.",
          "The broken pottery that lies in the upper layers of the mud becomes younger from one layer to the next."],
        e: "Stehen die Pfosten noch in ihrer **ursprünglichen Höhe über dem Sand**, wurde der Boden am Kai nicht ausgebaggert, weggespült oder verschoben: Die Scherbenschicht liegt wirklich auf dem alten Grund. Jüngere Scherben weiter oben sind üblich und sagen nichts über die Tiefe bei der Eröffnung.",
      },
    },
    {
      p: "Before every election, citizens in Norland may have their name removed from the list of those who can be called by telephone. Two researchers have used this to answer an old question. They compared the turnout among people who had been called by a volunteer and asked to vote with the turnout among those who had not. Of those with whom a volunteer had spoken, 74 per cent voted; of all the others, only 58 per cent. The researchers took care to compare only people of the same age, the same income and the same education, and from the same streets. They were thus able to rule out that the volunteers had simply called wealthier or older people. A short conversation on the telephone, they conclude, persuades sixteen people in a hundred to go and vote who would otherwise have stayed at home.",
      f: {
        l: 5,
        o: ["It overlooks that people who answer a volunteer's call may be more likely to vote in any case.",
          "It overlooks that people of the same age and income do not always vote for the same party.",
          "It overlooks that some of those who had been called said that they would vote but did not do so.",
          "It overlooks that many of the people who were not called also went and voted in the election.",
          "It overlooks that a conversation at the door may persuade more people to vote than one on the telephone does."],
        e: "Verglichen werden die, **mit denen gesprochen wurde**, mit allen anderen. Zu den anderen gehören auch alle, die nicht abgenommen, aufgelegt oder sich haben streichen lassen: eben die, die Politik weniger kümmert. Alter und Einkommen gleichen das nicht aus. Die 58 Prozent sind im Vergleich schon berücksichtigt.",
      },
      w: {
        l: 5,
        o: ["Of the people whom volunteers called without reaching them, a smaller share voted than of those never called.",
          "Of the people with whom a volunteer had spoken, twenty-six in a hundred did not take part in the election.",
          "In streets in which many people had been called, the turnout was also higher among their neighbours.",
          "Some of the volunteers were members of a party and mentioned this at the beginning of the conversation.",
          "The turnout was higher in this election than in any of the three elections that had been held before it."],
        e: "Wer angerufen, aber **nicht erreicht** wurde, hat kein Gespräch geführt und wählt dennoch seltener als der Rest. Also unterscheiden sich Erreichbare und Unerreichbare von vornherein, und der Abstand kommt nicht nur vom Gespräch. Der Effekt bei den Nachbarn spräche eher für die Anrufe.",
      },
    },
    {
      p: "A chess club has five members: Ada, Bo, Cem, Dora and Emil. In the spring tournament, everyone played everyone else exactly once. A win was worth one point, and there were no draws. When all the games had been played, no two players had the same number of points. Ada had beaten Bo, and Cem had lost only one of his games. Dora, who had won the tournament in each of the past three years, was not satisfied with her result this time; she had won fewer games than she had lost. Emil had joined the club only in January, and it was his first tournament. Bo finished directly ahead of Dora in the final table, and he received a book as a prize for the best game.",
      d: {
        l: 5,
        o: ["Cem beat Bo.", "Ada beat Cem.", "Ada beat Emil.", "Emil beat Dora.", "Dora beat Emil."],
        e: "Zehn Partien und fünf verschiedene Punktzahlen: Das geht nur mit 4, 3, 2, 1, 0, und dann hat jeder **alle geschlagen, die hinter ihm stehen**. Cem verlor einmal, hat also 3 Punkte. Dora hat 1 oder 0, Bo steht direkt vor ihr und hat 2 oder 1: in beiden Fällen weniger als Cem. Hat Bo 2, ist Ada Erste und Emil Letzter; hat Bo 1, teilen sich Ada und Emil die Plätze eins und drei in beliebiger Folge. Deshalb ist über Ada und Emil nichts sicher.",
      },
    },
    {
      p: "It is considered a sign of maturity to see both sides of a question. In many cases it is one. But there is a way of seeing both sides that consists in nothing more than placing oneself in the middle, as if the truth were always to be found there. If one person claims that a bridge will hold and another that it will collapse, it will not half collapse. Newspapers that invite one guest for each opinion and then thank both of them have not informed their readers; they have only avoided being blamed. None of this means that we should listen only to those who agree with us. On the contrary, we have to listen closely, since otherwise we could not find out who is right. But to have heard both sides is the beginning of a judgement and not a substitute for it.",
      c: {
        l: 5,
        o: ["Those who have listened to both sides still have to decide which of them is right.",
          "The truth is seldom to be found in the middle between two opposite opinions.",
          "Newspapers should not invite a guest for each opinion if one of them is obviously wrong.",
          "People who see both sides of a question often do so in order to avoid being blamed.",
          "We should listen most closely to those whose opinions are different from our own."],
        e: "Der letzte Satz ist das Ziel: Anhören ist der **Anfang** des Urteils, kein Ersatz. Die Brücke und die Zeitungen sind Belege. »Seldom in the middle« behauptet der Text nicht, er bestreitet nur, dass sie **immer** dort liegt; das Zuhören ist eine Absicherung gegen ein Missverständnis.",
      },
    },
    {
      p: "A sculptor was asked to restore the head of a stone lion that stands in front of the town hall. He did a fine job, and only someone who stands very close can see where the old stone ends and the new one begins. The mayor was delighted until she read the sculptor's report, in which he described what he had added and even enclosed a drawing. Why, she asked, did he spoil the illusion? Nobody would ever have noticed. The sculptor replied that this was precisely the reason. If a repair is visible, everybody can judge for themselves. If it is so good that nobody can see it, then those who have made it are the only ones who know, and for that reason it is their duty to say so. The better the work, the more necessary the report.",
      r: {
        l: 5,
        o: ["A scientist who has left out measurements that did not fit must say so, because no reader could find out.",
          "A scientist who has discovered a mistake in the work of a colleague must tell him before telling others.",
          "A scientist whose results are surprising must repeat the experiment before publishing anything about it.",
          "A scientist must write in such a way that even readers who know little about the subject are able to understand it.",
          "A scientist must not take money from a firm that has an interest in the results of an experiment."],
        e: "Prinzip: Wer als **Einziger** von einem Eingriff wissen kann, weil ihn niemand sonst bemerkt, hat gerade deshalb die Pflicht, ihn offenzulegen. Bei den weggelassenen Messwerten stimmt beides: Eingriff und Unsichtbarkeit. Fehler der Kollegen, Wiederholung, Verständlichkeit und Geldgeber sind andere Pflichten.",
      },
    },
    {
      p: "Does the full moon make people restless? The night nurses at Holm Hospital have no doubt about it, and one of them has now collected evidence. For two years, she wrote down every night that had been particularly turbulent on her ward: patients who fell out of bed, families who quarrelled, alarms that would not stop. When she later compared her notes with a calendar, she found that there had been 62 such nights and that 9 of them had been nights with a full moon. In two years, there are only 25 nights with a full moon. More than a third of them had thus been turbulent. Doctors who smile at the experience of the nurses should look at these figures. At the full moon, a turbulent night is considerably more likely than at other times.",
      a: {
        l: 5,
        o: ["The nurse was not more likely to call a night turbulent when she knew that the moon was full.",
          "The patients on her ward were able to see the moon from their beds when the sky was clear.",
          "Nights with a full moon were just as turbulent on all of the other wards of the hospital.",
          "The doctors who smile at the nurses have never worked at night when the moon was full.",
          "In each of the two years, there was the same number of turbulent nights at the full moon."],
        e: "9 von 25 sind 36 Prozent, sonst 53 von 705, also unter 8: Die Rechnung stimmt. Aber **sie selbst** entschied, was als unruhig zählt, und war schon überzeugt. Hat sie bei Vollmond eher etwas notiert, misst die Liste ihre Erwartung. Sehen müssen die Kranken den Mond nicht, und andere Stationen werden nicht erwähnt.",
      },
      s: {
        l: 5,
        o: ["The alarms on the ward are counted by a machine, and they too are more frequent at the full moon.",
          "Nurses at many other hospitals are also convinced that patients are restless at the full moon.",
          "Before she began to take notes, the nurse had asked her colleagues what they thought about it.",
          "Some of the turbulent nights were followed by a night that was turbulent for the same reason.",
          "On nights with a full moon, more nurses are on duty, because more trouble is expected."],
        e: "Ein **Automat** kennt keine Erwartung. Zeigt er dasselbe Muster, liegt es nicht an der Beobachterin. Dass andere Pflegekräfte dasselbe glauben, belegt nur, wie verbreitet der Glaube ist.",
      },
    },
  );

  // ================================================================ Matching Arguments: further forms
  Object.assign(LW.taraFormen, {
    kettezurueck: {
      de: "Wenn A, dann B; wenn B, dann C; C trifft nicht zu; also nicht A (gültig)", fam: "kette",
      n: [
        "If the dam had been opened, the river would have risen, and if the river had risen, the meadow would be under water. The meadow is dry this morning, so the dam cannot have been opened.",
        "If the yeast is fresh, the dough rises, and if the dough rises, the lid of the bowl is lifted. The lid has not moved at all, so the yeast cannot be fresh.",
        "Whenever the minister resigns, there is a press conference, and whenever there is a press conference, the street in front of the building is closed. The street is open, so the minister has not resigned.",
        "If the seeds had been sown in March, they would have sprouted by May, and if they had sprouted, the birds would have come. No birds have come, so the seeds were not sown in March.",
      ],
      t: [
        "There is no smell of smoke on the stairs. But there would be one if the cellar door had been left open, and that door is always left open when my uncle has been down there. So he cannot have been in the cellar.",
        "Had she read the letter, she would know about the wedding, and anybody who knew about it would have congratulated us. She has not said a word. It follows that she has not read the letter.",
        "The museum is quiet today. When a school class comes, all the guides are needed, and when all the guides are needed, it is anything but quiet. So there is no school class in the museum.",
      ],
    },
    nurwennbeide: {
      de: "A nur, wenn B und C; B trifft zu; also A (Fehlschluss: Eine von zwei notwendigen Bedingungen genügt nicht)", fam: "bedingungen",
      n: [
        "To be allowed to adopt a dog from the shelter, one needs a garden and a fixed address. The Millers have a large garden behind their house, so they will be allowed to adopt a dog.",
        "A fire can only burn if there is fuel and if there is enough air. There is plenty of dry wood in the stove, so the fire is going to burn.",
        "Nobody is given a scholarship without good marks and a letter from a teacher. Yusuf has the best marks in his year, so he will be given a scholarship.",
        "An article is printed only if two editors approve of it and the author agrees to all the changes. Both editors have approved of Ines's article, so it will be printed.",
      ],
      t: [
        "Without a visa you cannot enter the country, and you will not get past the desk without a return ticket either. Milan's visa was issued yesterday, so there is nothing to stop him from entering the country.",
        "It takes both patience and a steady hand to repair a watch. Nobody has a steadier hand than my grandmother, and so she will be able to repair this one.",
        "The orchard bears fruit only in years without frost in April, and the bees have to come as well. There was no frost at all this April. We can therefore look forward to a good harvest.",
      ],
    },
    keineeinige: {
      de: "Kein A ist B; einige C sind B; also sind einige C nicht A (gültig)", fam: "einige",
      n: [
        "No reptile is able to keep its body at the same temperature. Some of the animals in this house are able to do so, so some of the animals in this house are not reptiles.",
        "Nobody who lives in the old town has a garage. Some of the people who signed the petition have a garage, so some of those who signed it do not live in the old town.",
        "None of the early paintings is signed. Some of the paintings in the blue room are signed, so some of the paintings in the blue room are not early ones.",
        "No train that stops at Ashby is an express train. Some of the trains on platform four are express trains, so some of the trains on platform four do not stop at Ashby.",
      ],
      t: [
        "You will not find a single true friend of the theatre who looks at a telephone during a performance. Several of the critics in the front row did just that last night. Not all of these critics, then, are true friends of the theatre.",
        "Plants that grow on this heath do without lime, every one of them. But a few of those that you have brought me cannot live without it. So at least a few of them were not picked on the heath.",
        "Nothing that our grandfather made has a screw in it. There are screws in two or three of the chairs in the attic, and so these cannot all be his work.",
      ],
    },
  });
})();
