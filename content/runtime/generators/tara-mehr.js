/* TARA, further tasks: more passages for Critical Thinking, more argument forms for Matching Arguments and more
   templates for Problem Solving, up to level 5 (»Meister«, above the test). Own texts throughout.
   Loads after tara-texte.js and tara-test.js and only adds to what they hold:
     LW.taraTexte     passages of 100 to 170 words, format as in tara-texte.js, with l: 3 test level, 4 above it, 5 Meister
     LW.taraFormen    argument forms { de, fam, n: plain wording, t: tricky wording }
     LW.taraVorlagen  templates (level, G) -> step or null (null: try again), levels 3, 4 and 5 with more conditions each
     LW.taraMeister   the names of the templates that are truly harder at level 5
   Every answer is computed or found by going through all cases; numbers stand in ascending order, as in the test. */
(function () {
  "use strict";
  const LW = window.LW;

  Object.assign(LW.glossary, {
    "hives": "Bienenstöcke", "hive": "Bienenstock", "thistles": "Disteln", "dyslexic": "legasthenisch", "baton": "Taktstock",
    "pamphlets": "Flugschriften", "dykes": "Deiche", "sworn in": "vereidigt", "lioness": "Löwin", "horseflies": "Bremsen",
    "sweetener": "Süßstoff", "demolition": "Abriss", "renovated": "saniert", "renovation": "Sanierung", "stripes": "Streifen",
    "felled": "gefällt", "bark": "Rinde; bellen", "caretaker": "Hausmeister", "works council": "Betriebsrat",
    "veil": "Schleier", "saint": "Heilige(r)", "remnant": "Überrest", "restorers": "Restauratoren", "sceptics": "Skeptiker",
    "tins": "Dosen", "coat of paint": "Anstrich", "drain": "Abfluss", "crack": "Riss", "vessel": "Gefäß", "purse": "Geldbörse",
    "clockwise": "im Uhrzeigersinn", "pegs": "Stäbe, Pflöcke", "peg": "Stab, Pflock", "discount": "Rabatt", "parcel": "Paket", "parcels": "Pakete",
  });

  // ================================================================ Critical Thinking: passages
  const T = [
    // ---------------------------------------------------------------- test level
    {
      p: "Beehives on the roofs of banks and hotels have become a symbol of the green city. The firms that put them there say that they are helping to save the bees. They mean well, but they are helping the wrong bee. The honeybee is kept by people in almost every country and is in no danger of dying out. The species that are disappearing are wild bees, many of which live alone in the ground or in old wood. A single hive holds up to fifty thousand honeybees, which empty the flowers for two kilometres around, and where flowers are few, little is left for the others. Firms that really want to help should therefore take down their hives and plant flowers instead. A roof full of thistles looks less impressive in a brochure, but it feeds those who are hungry.",
      c: {
        o: ["Firms that want to help bees should plant flowers instead of keeping hives on their roofs.",
          "Honeybees are not in danger of dying out, because people keep them in almost every country.",
          "Wild bees are disappearing because the honeybees from city hives leave them nothing to eat.",
          "Firms put hives on their roofs mainly because they look impressive in a brochure.",
          "Cities should no longer allow anybody to keep honeybees within their boundaries."],
        e: "Die Empfehlung mit »should therefore« ist die These. Dass Honigbienen nicht bedroht sind, ist ein Grund. »Because … leave them nothing« macht aus einem Teil des Problems die ganze Ursache, und von einem Verbot für alle ist keine Rede.",
      },
      w: {
        o: ["Most city hives stand close to parks that have far more flowers than all the bees there can use.",
          "Wild bees that live alone do not produce any honey that people could collect and eat.",
          "Some firms have their hives looked after by experienced beekeepers who have done this kind of work for many years.",
          "Thistles on a roof do not have to be watered as often as most other flowers in summer.",
          "Many species of wild bee are so small that people who see them take them for flies."],
        e: "Das Argument lebt von der **Konkurrenz um knappe Blüten**. Gibt es dort mehr Blüten, als alle Bienen brauchen, schaden die Bienenstöcke niemandem, und zusätzliche Blumen helfen auch nicht. Honigertrag und Pflege der Stöcke haben mit den Wildbienen nichts zu tun.",
      },
    },
    {
      p: "The animal shelter at Hollins Cross used to hand over a dog on the very day on which a family asked for it. One dog in five was brought back within three months. Last year the shelter introduced a trial: families take a dog home for two weeks and only then make their final decision. Since then, the share of dogs that come back after the final decision has fallen to one in twenty. The manager of the shelter at Marsh End, where one dog in four is returned, has so far refused to introduce such a trial, because it means more paperwork. She should change her mind. A dog that has been returned is harder to place each time, and a little paperwork is a small price to pay for sparing so many animals a second disappointment.",
      a: {
        o: ["The fall in returns is not simply balanced by dogs that are given back during the trial.",
          "A dog that has been returned once will never find a family that wants to keep it.",
          "The families who come to Marsh End live in the same area as those who go to Hollins Cross.",
          "Most of the dogs at Marsh End are returned within the first two weeks.",
          "The shelter at Marsh End has enough employees to deal with any amount of paperwork."],
        e: "Gezählt wird nur, wer **nach** der endgültigen Entscheidung zurückkommt. Werden dafür ebenso viele Hunde schon während der zwei Wochen zurückgegeben, bleibt keinem Tier die Enttäuschung erspart. »Never« und »any amount« sind viel stärker, als das Argument es braucht.",
      },
      s: {
        o: ["At other shelters in the region, the share of dogs that were returned did not change last year.",
          "Several families at Hollins Cross have said that they would have liked the trial to last even longer than it did.",
          "The shelter at Marsh End was founded some years earlier than the one at Hollins Cross.",
          "Large dogs are returned more often than small ones, both at Hollins Cross and at Marsh End.",
          "The manager of the shelter at Marsh End has kept dogs herself ever since she was a child."],
        e: "Die anderen Heime sind die **Vergleichsgruppe**: Ohne Probezeit änderte sich dort nichts. Damit scheidet eine allgemeine Entwicklung als Erklärung aus, und die Probezeit bleibt übrig.",
      },
    },
    {
      p: "The managers of a chain of bakeries have compared the receipts of a whole year. Customers who pay by card spend £8.40 on average, customers who pay in cash only £4.90. From next month, therefore, the chain will accept nothing but cards. Cash, the managers explain, also has to be counted, guarded and driven to the bank. Above all, however, they are looking forward to higher takings: once the customers who now pay in cash have to use a card, they will spend as much as the others. Some older customers have complained. They have been told that a card can be had from any bank free of charge, and that a business has to move with the times. The managers expect takings to rise by a fifth within a year.",
      f: {
        o: ["The size of a purchase may decide how customers pay, and not the other way round.",
          "Some of the older customers may find it difficult to remember the number of a new card.",
          "The cost of counting and guarding cash may be lower in other businesses than in bakeries.",
          "Customers may be unable to say how much they spent when they last came to a bakery.",
          "Some of the customers who pay by card may also carry a little cash in their pockets."],
        e: "**Ursache und Wirkung** sind vertauscht: Wer nur ein Brötchen kauft, greift zum Kleingeld; wer für die ganze Familie einkauft, zur Karte. Die Karte macht aus dem kleinen Einkauf keinen großen. Auf das Gedächtnis kommt es nicht an, die Kassenbons liegen vor.",
      },
      w: {
        o: ["When a rival chain gave up cash, those who had paid in cash went on buying as little as before.",
          "Some of the employees of the chain have said that they, too, prefer to be paid in cash.",
          "The bakeries of the chain in large towns have higher takings than those in small towns.",
          "Customers who pay by card more often ask for a receipt than customers who pay in cash.",
          "A few of the bakeries have been accepting cards for a much shorter time than all the other bakeries of the chain."],
        e: "Die Hoffnung lautet: Wer auf die Karte umsteigt, gibt mehr aus. Bei der Konkurrenz ist genau das **ausprobiert** worden, und es trat nicht ein. Alles andere sagt nichts über das Verhalten nach der Umstellung.",
      },
    },
    {
      p: "When a washing machine breaks down after six years, most owners buy a new one. They are often blamed for this, as though they were too lazy to have the old one repaired. The blame is misplaced. In a test carried out by a consumer magazine, eleven out of twenty faulty machines could not be repaired at any price, because the manufacturer no longer supplied the part that was needed. In most cases the part was a small piece of plastic worth less than five pounds. Nobody can repair a machine without parts. Manufacturers should therefore be obliged by law to supply spare parts for at least fifteen years. They complain about the cost of storing them, but a drawing that can be sent to a workshop with a printer takes up no room at all.",
      c: {
        o: ["The law should require manufacturers to supply spare parts for at least fifteen years.",
          "People who replace a broken washing machine are wrongly accused of being too lazy to have it repaired.",
          "More than half of all broken washing machines cannot be repaired because a small part is missing.",
          "Manufacturers would have no storage costs if they sent drawings of the parts to local workshops.",
          "Washing machines should be built in such a way that they last for at least fifteen years."],
        e: "»Should therefore be obliged by law« ist die Folgerung. Dass der Vorwurf an die Käufer falsch ist, ist nur der Einstieg dorthin, die Zeichnung für den Drucker räumt einen Einwand aus. Fünfzehn Jahre soll es **Ersatzteile** geben, von der Lebensdauer spricht der Text nicht.",
      },
      s: {
        o: ["In a country that has such a law, twice as many broken machines are repaired as before it was passed.",
          "Washing machines that are sold today use far less water than those that were sold fifteen years ago.",
          "Most of the twenty machines that were tested by the magazine had been bought in large electrical shops.",
          "Some owners would buy a new machine even if a spare part for the old one could easily be found.",
          "The magazine has also compared how well and how quietly the different machines wash."],
        e: "Am meisten hilft ein Beleg, dass das Gesetz **bewirkt**, was es bewirken soll. Dass manche trotzdem neu kaufen oder neue Maschinen sparsamer sind, spricht eher gegen den Vorschlag.",
      },
    },
    {
      p: "In regions with cold winters, a tree adds one ring to its trunk every year: a wide one after a wet summer, a narrow one after a dry one. Trees of the same region therefore show the same pattern, and by comparing the pattern of an old beam with that of trees of known age, experts can say in which year each of its rings was formed. If the bark is still there, they also know when the tree was felled. One of the beams in the roof of Orford Mill still has its bark, and its outermost ring was formed in 1612. The mill is first mentioned in a document of 1598. Most of the other beams have lost their bark and several of their outer rings, so that their age can be given only roughly.",
      d: {
        o: ["The roof of the mill contains at least one beam that was not there in 1598.",
          "The mill that is mentioned in the document of 1598 was pulled down before 1612.",
          "Most of the beams in the roof of the mill are older than the one that still has its bark.",
          "The summer of 1612 was wetter in the region of Orford than most other summers.",
          "The beams that have lost their bark come from trees that were felled in another region."],
        e: "Der Baum stand 1612 noch, sein Balken kann 1598 also nicht im Dach gewesen sein. Ob die Mühle abgerissen oder nur ausgebessert wurde, bleibt offen. Über die anderen Balken weiß man nur, dass ihr Alter **ungefähr** bestimmt werden kann.",
      },
    },
    {
      p: "The Harwick marathon grows every year. Last Sunday 4,200 runners set out, and 3,900 of them reached the finish; the others gave up, most of them after the long climb at kilometre thirty. When they registered, all the runners had been asked a few questions. It turned out that 2,600 of those who set out had never run a marathon before. About half of the runners belonged to a club, and nearly all of these had trained on hills. The average time was four hours and twenty minutes, which is ten minutes slower than the year before. The organisers put this down to the heat. Next year the race will start an hour earlier, and there will be more water along the second half of the course.",
      d: {
        o: ["Most of those who reached the finish were running their first marathon.",
          "Most of those who gave up were running their first marathon.",
          "Runners who belonged to a club were faster on average than the others.",
          "The average time would have been shorter if it had not been so hot.",
          "Fewer than a hundred runners gave up before they reached kilometre thirty."],
        e: "Selbst wenn alle 300, die aufgaben, zum ersten Mal liefen, kamen mindestens 2.600 − 300 = **2.300** Neulinge ins Ziel, mehr als die Hälfte von 3.900. Wer aufgab, sagt der Text nicht; die Hitze ist nur die Vermutung der Veranstalter.",
      },
    },
    {
      p: "Visitors to Penmoor often ask where they should eat, and the tourist office has a ready answer: in the restaurant of the Grand Hotel. The office relies on the Northern Food Guide, which has put the Grand in first place for the third time. Now and then a visitor wants to know whether the guide can be trusted, since it does not say who its testers are or how they choose. The question is easily answered. A guide is reliable if it recognises the best restaurants, and this one clearly does: year after year it gives the first place to the Grand, and the Grand, as the guide shows, is the best restaurant in the county. Visitors can therefore follow its advice without hesitation. Smaller restaurants that complain about their marks would do better to improve their cooking.",
      f: {
        o: ["The argument uses the guide to praise the Grand and the Grand to praise the guide.",
          "The argument assumes that a restaurant that is the best this year will be the best next year.",
          "The argument overlooks that some visitors cannot afford to eat at the Grand Hotel.",
          "The argument takes it for granted that all visitors to Penmoor like the same kind of food.",
          "The argument draws a conclusion about all counties from what is true of only one."],
        e: "Ein **Zirkel**: Der Führer ist verlässlich, weil er das beste Restaurant erkennt, und das Grand ist das beste, weil der Führer es sagt. Ohne einen Beleg von außen stützt sich beides nur gegenseitig.",
      },
    },
    {
      p: "In January the island ferry raised all its fares by a quarter. The islanders protested, wrote letters and blocked the harbour for a morning. In June the company gave in and announced that it would cut its fares by a quarter. The islanders' committee called off the protests and thanked its supporters. Not everybody was satisfied: one member of the committee pointed out that the company had taken higher fares for six months and ought to give that money back. The company has refused, and the committee should leave it at that. What was put up by a quarter has been brought down by a quarter, so passengers now pay exactly what they paid before January. Nobody likes people who go on complaining after they have won, and the islanders will need the company's goodwill when the summer timetable is discussed.",
      f: {
        o: ["A quarter of the raised fare is more than a quarter of the fare that was paid before January.",
          "The company may raise its fares again as soon as the protests have been forgotten.",
          "Passengers who travel every day may have lost far more money than those who seldom travel to the mainland.",
          "The committee may not have asked all the islanders before it called off the protests.",
          "The company may have had good reasons for putting up its fares in January."],
        e: "Die beiden Viertel beziehen sich auf **verschiedene Grundwerte**: Aus 100 werden 125, und ein Viertel von 125 sind mehr als 25. Es bleiben 93,75, also weniger als vor dem Januar. »Exactly what they paid before« ist deshalb falsch.",
      },
      c: {
        o: ["The islanders' committee should accept that the company will not give back any money.",
          "Passengers on the island ferry now pay exactly the same fares as they did before January.",
          "The company should pay back what it earned from the higher fares in the first half of the year.",
          "The company cut its fares only because the islanders had blocked the harbour.",
          "The islanders were right to protest when the company raised its fares in January."],
        e: "»The committee should leave it at that« ist die These, bezogen auf die verweigerte Rückzahlung. Dass die Preise wieder die alten seien, soll sie begründen (und ist obendrein falsch gerechnet). Die Rückzahlung fordert nur das eine Mitglied.",
      },
    },
    {
      p: "At the age of fifteen, the human body clock runs about two hours behind that of an adult. Teenagers cannot fall asleep much before eleven, however sensible their parents are, and yet most of them have to be at their desks by eight. On school nights they sleep for less than seven hours on average, although doctors recommend nine. Tired pupils learn more slowly and are ill more often. Norwood High School should therefore begin its lessons at half past nine. Some parents object that they leave for work earlier than that, but a fifteen-year-old can be trusted to lock the front door. Others fear that the sports clubs would have to meet later in the afternoon. They would, but nobody has ever failed an examination for lack of a football match.",
      a: {
        o: ["Pupils would not go to bed so much later that they slept no longer than they do now.",
          "Pupils at Norwood High School are ill more often than pupils at schools of the same size.",
          "Teachers at Norwood High School would also prefer to begin their work later in the morning.",
          "Pupils who are tired during the first lesson of the day are wide awake during the last one.",
          "The sports clubs would find enough members even if they met late in the evening."],
        e: "Verneine die Option: Gehen alle entsprechend später ins Bett, schlafen sie keine Minute mehr, und der ganze Vorteil ist dahin. Die Wünsche der Lehrkräfte und die Mitgliederzahl der Vereine kommen in der Begründung nicht vor.",
      },
      w: {
        o: ["Most pupils come on the only morning train, which arrives at twenty to eight.",
          "Several teachers say that they, too, do not get enough sleep on school nights.",
          "In winter it is still dark when the first lesson at Norwood begins at eight o'clock.",
          "Pupils at Norwood do better in some subjects than they do in others.",
          "Adults need about an hour less sleep each night than teenagers of fifteen do."],
        e: "Wer den einzigen Zug nehmen muss, steht **trotzdem früh auf** und wartet dann in der Schule. Mehr Schlaf bringt der spätere Beginn also den meisten nicht. Die Dunkelheit im Winter spräche eher für den Vorschlag.",
      },
    },
    {
      p: "Every June the village of Stoke Arden holds a competition for the best garden. Mrs Pell, who has won it four times, is also one of the three judges. Nobody accuses her of cheating. She knows more about roses than anyone else in the village, and when her own garden is discussed, she gives her opinion like the other two. All the same, she should not be a judge in a year in which she takes part. No one should decide a matter from which he or she has something to gain, however honest the person may be. Even honest people see their own work in a kinder light, and those who lose must be able to believe that they have been beaten fairly. If Mrs Pell would like to judge, she can leave her roses out of the competition.",
      r: {
        o: ["A councillor should not vote on a new road if it would make her own land more valuable.",
          "A councillor should not vote on a new road if she knows nothing about traffic.",
          "A councillor who has taken money from a building firm should be dismissed at once.",
          "A councillor should tell the public why she has voted for or against a new road.",
          "A councillor may vote on a new road even if her family would gain from it, as long as she is honest."],
        e: "Der Grundsatz: Niemand entscheidet in **eigener Sache**, auch die Ehrlichen nicht. Die wertvollere Wiese ist genau so ein Vorteil. Die letzte Option behauptet das Gegenteil, bei der Bestechung geht es um Strafe für ein Vergehen.",
      },
      c: {
        o: ["Mrs Pell should not act as a judge in years in which her own garden is in the competition.",
          "Mrs Pell should not enter her garden for the competition any more, since she has won four times.",
          "Even honest people tend to look at their own work more kindly than at the work of others.",
          "Mrs Pell would not have won the competition four times if she had not been one of the judges.",
          "Those who lose a competition must be able to believe that they have been beaten fairly."],
        e: "»All the same, she should not be a judge …« ist die These, und zwar nur für die Jahre, in denen sie **mitmacht**. Die beiden allgemeinen Sätze über Ehrlichkeit und Verlierer begründen sie. Ein Betrug wird ausdrücklich nicht behauptet.",
      },
    },
    {
      p: "The owner of a restaurant in Bridge Street has been fined because he let his cooks work for fourteen hours without a break. In his defence he said that every other restaurant in the street did the same, and that he would have to close if he alone kept to the rules. The first of these claims is probably true, and it is a good reason for inspecting the other restaurants as well. It is not a reason for letting him off. What somebody does wrong does not become right because many others do it too. If it did, the worst habits would be the best protected: the more widespread an abuse was, the harder it would be to do anything about it. The fine should stand, and the inspectors should knock at the next door.",
      r: {
        o: ["A pupil who has copied an essay should be punished, even if half of the class did the same.",
          "A pupil who has copied an essay should not be punished if nobody has explained the rules to her.",
          "A pupil who has copied an essay should be punished more severely than one who helped her.",
          "Nobody in a class should be punished until it is certain who has copied the essay.",
          "A whole class should be punished if one of them has copied an essay and nobody will say who."],
        e: "Der Grundsatz: Ein Unrecht wird nicht dadurch richtig, dass **viele** es begehen. Die halbe Klasse entspricht den Restaurants der Straße. Unkenntnis, Abstufung und Beweis der Schuld sind andere Fragen.",
      },
    },
    {
      p: "In the coastal league, the champion is not the team with the most points but the winner of a final between the best two. The rule brought Eastham, who never had the most points, two titles, and Eastham praised it as the best rule in the world. This year Eastham collected the most points and lost the final. Now the club's chairman demands that the title be awarded by points. His reasons are not bad ones: a whole season does say more than ninety minutes. But he could have put them forward before. Whoever has gladly accepted the advantages of a rule must also accept its disadvantages when his own turn comes. The league may change the rule for the next season. This year's title belongs to the team that won the final.",
      r: {
        o: ["A farmer who was glad of a fixed price when markets were low must keep to it now that they are high.",
          "A farmer whose harvest was destroyed by hail should be helped by those who have had a good year.",
          "A farmer who wants a better price should look for another buyer as soon as the contract has ended.",
          "A farmer who has broken a contract should pay for the damage, even if he did not mean to break it.",
          "A farmer who has the largest harvest should be paid more for each tonne than farmers with a small one."],
        e: "Der Grundsatz: Wer die **Vorteile** einer Regel gern genommen hat, muss auch ihre **Nachteile** tragen. Der Festpreis half dem Landwirt erst und kostet ihn jetzt etwas: genau die Lage von Eastham.",
      },
    },
    {
      p: "Most supermarkets put their sweets beside the till, at the height of a small child's eyes. A Danish chain has tried something else. In half of its shops it replaced the sweets beside the till with fruit and nuts, although sweets could still be bought from a shelf at the back. In those shops the sales of sweets fell by fifteen per cent. Since children eat about twice as much sugar as doctors recommend, the government should forbid shops to display sweets beside the till. Such a rule would not take anybody's freedom away, for those who want sweets would only have to walk to the shelf. It would spare parents a scene that everyone with a four-year-old knows. And it would reduce the amount of sugar that children eat.",
      a: {
        o: ["Families who buy fewer sweets do not make up for it with other food that is full of sugar.",
          "Most of the sugar that children eat comes from the sweets that are sold in supermarkets.",
          "Children who may choose between sweets and fruit usually decide in favour of the fruit.",
          "Shops would earn as much from fruit and nuts beside the till as they now earn from sweets.",
          "Parents who go shopping without their children never put any sweets into their basket."],
        e: "Weniger verkaufte Süßigkeiten heißen nur dann weniger **Zucker**, wenn nicht Kekse oder Limonade an ihre Stelle treten. »Most of the sugar« ist die Falle: Das Argument kommt auch aus, wenn Süßigkeiten nur einen kleinen Teil ausmachen.",
      },
      s: {
        o: ["In the other half of the chain's shops, sales of sweets rose slightly over the same period.",
          "The sweets on the shelf at the back are sold in larger bags than those beside the till.",
          "Many customers of the chain say that they like the look of the fruit beside the tills.",
          "Doctors do not agree on exactly how much sugar a child of four may eat in a day.",
          "Several other chains in Denmark sell more sweets than this one, although they have fewer shops."],
        e: "Die unveränderten Läden sind die **Kontrollgruppe**: Dort ging der Verkauf nicht zurück. Also liegt der Rückgang an der Umstellung und nicht etwa an der Jahreszeit. Große Tüten im hinteren Regal würden den Nutzen eher schmälern.",
      },
    },
    {
      p: "At the Lindale film festival, a film may be shown in the main hall only if it is longer than an hour and has never been shown in public before. All the films in the competition are shown in the main hall. Everything else is shown in the old cinema, where the tickets cost half as much. This year there are forty-eight films, twelve of them in the competition. The audience prize can go to any film at the festival, and last year it went to a short film for the first time. The director Mara Ruiz has two films at the festival this year: “Low Tide”, which is in the competition, and “Salt”, which won a prize in Toronto last autumn after it had been shown there to an audience of nine hundred.",
      d: {
        o: ["“Salt” is not one of the twelve films in the competition.",
          "“Salt” is no longer than an hour, whereas “Low Tide” is longer.",
          "“Low Tide” cannot win the audience prize, because it is in the competition.",
          "“Low Tide” is a better film than “Salt”, although it has not won a prize yet.",
          "None of the films in the old cinema has ever been shown in public before."],
        e: "Wettbewerb heißt Hauptsaal, Hauptsaal heißt nie öffentlich gezeigt. »Salt« lief schon in Toronto, scheidet also aus. Wie lang »Salt« ist, bleibt offen: Es genügt, dass **eine** der beiden Bedingungen verletzt ist.",
      },
    },

    // ---------------------------------------------------------------- above test level
    {
      p: "Biologists have long wondered what the stripes of the zebra are for. The most popular answer, that they confuse lions, has been tested and found wanting: lions catch zebras more often than one would expect from their numbers. A new study points to horseflies, which carry deadly diseases. The researchers watched zebras and brown horses that were standing side by side on the same farm. The flies circled both of them equally often, but they landed on the zebras only a quarter as often. The researchers believe that the pattern dazzles the flies at the last moment. Since a zebra that is bitten less is more likely to live long and have offspring, stripes would have spread from one generation to the next. The riddle, it seems, has been solved: the zebra owes its stripes to the flies.",
      w: {
        l: 4,
        o: ["The skin of zebras gives off a smell that horseflies avoid once they have come close to it.",
          "Horseflies live for only a few weeks, most of which they spend near rivers, lakes and ponds.",
          "In dry regions in which there are hardly any lions, zebras have just as many stripes as elsewhere.",
          "Zebras that live on farms are bitten less often than zebras that live in the wild.",
          "Brown horses have been kept by people for so long that hardly any wild ones are left."],
        e: "Pferd und Zebra unterscheiden sich nicht nur im Muster. Vertreibt der **Geruch** die Fliegen aus der Nähe, erklärt das den Unterschied ohne die Streifen. Regionen ohne Löwen sprechen gegen die Löwenerklärung, die der Text selbst schon verwirft.",
      },
      s: {
        l: 4,
        o: ["Brown horses that were dressed in striped coats were bitten far less than those in plain coats.",
          "Young zebras have brown stripes at first, which turn black only after several months.",
          "Horseflies lay their eggs near water, to which all of the zebras have to come at least once a day to drink.",
          "Zebras drive flies away with their tails more often than horses on the same farm do.",
          "Lions hunt mainly at night, when the stripes of a zebra can hardly be seen."],
        e: "Dasselbe Tier, einmal mit und einmal ohne Muster: Damit ist der Geruch oder das Verhalten des Zebras ausgeschlossen und die Wirkung der **Streifen selbst** gezeigt. Der wedelnde Schweif wäre dagegen eine andere Erklärung.",
      },
    },
    {
      p: "Walk through the old quarter of any town, and you will be struck by how solidly people used to build. The houses there are two or three hundred years old; the walls are as thick as an arm is long, the oak beams will last for another century, and there is hardly a crack to be seen. The housing estates of the 1970s, by contrast, are already being pulled down. My brother, who is an architect, says that the builders of those days had neither better materials nor more knowledge than we have. He may be right, but the results speak for themselves. The builders of the eighteenth century evidently took more care than those of the twentieth, and our trainees would learn more from a month in the old quarter than from a year of lectures.",
      f: {
        l: 4,
        o: ["The badly built houses of the eighteenth century may have fallen down long ago.",
          "The trainees may already have looked at the old quarter in their free time.",
          "Houses with thick walls may be darker and more difficult to heat than modern ones.",
          "An architect may know less about old building materials than a historian does.",
          "Some of the houses in the old quarter may have been altered in the nineteenth century."],
        e: "Zu sehen sind nur die **Überlebenden**: Was schlecht gebaut war, ist verschwunden und fällt nicht mehr auf. Verglichen werden also die besten alten Häuser mit allen neuen. Umbauten ändern daran nichts.",
      },
      w: {
        l: 4,
        o: ["Most of the estates of the 1970s are being pulled down because the land is wanted for taller buildings.",
          "Many people who live in the old quarter have had the windows of their houses replaced by modern ones made of plastic.",
          "The estates of the 1970s provided homes for far more people than the old quarter ever did.",
          "In the eighteenth century, a builder had to work for several years before he was called a master.",
          "Oak was more expensive in the eighteenth century than most other kinds of wood that were used."],
        e: "Der Abriss soll zeigen, dass die neueren Häuser schlecht gebaut sind. Verschwinden sie wegen des **Grundstücks**, sagt er nichts über die Sorgfalt der Bauleute. Die lange Ausbildung früher spräche eher für das Argument.",
      },
    },
    {
      p: "The mountain railway at Kessel runs on every day from May to October, except on days when the wind on the upper section is stronger than sixty kilometres an hour; then it stays in the valley. The hut at the top can open only if the railway is running, because its staff and supplies come up by train. It is the only place on the mountain where walkers can buy hot food. On 14 August three walkers who had come up on foot bought a bowl of soup there. On the next day the hut was closed from morning to evening, although the weather was fine and the wind on the upper section never rose above thirty kilometres an hour. A handwritten notice on the door said that the hut would be open again on the 16th.",
      d: {
        l: 4,
        o: ["On at least one day in August the railway was running although the hut was closed.",
          "On 15 August the hut was closed because its staff had not been able to come up.",
          "Whenever the railway is running, walkers can buy hot food at the top of the mountain.",
          "The wind on the upper section was stronger on 14 August than it was on 15 August.",
          "The three walkers came up on foot because the railway was not running on that day."],
        e: "Am 15. August blieb der Wind unter 60 km/h, also **fuhr** die Bahn, und trotzdem war die Hütte zu. Die fahrende Bahn ist für die Hütte notwendig, aber nicht hinreichend. Am 14. war die Hütte offen, also fuhr die Bahn auch da.",
      },
    },
    {
      p: "Two years ago the printing firm Lowell and Daughter had thirty employees, who earned £2,900 a month on average. Since then nobody has left, and ten people have been taken on to run the new machines. The average is still exactly £2,900. The manager says proudly that pay has kept its level in spite of hard times; a member of the works council has replied that it has been standing still for two years. What neither of them mentions is that the ten new employees earn only £2,300 on average, because most of them have come straight from school. The firm has also begun to pay for its employees' bus tickets. These are not included in the figures, and neither is what the manager herself earns.",
      d: {
        l: 4,
        o: ["On average, those who were employed two years ago earn more now than they did then.",
          "Everyone who was already employed two years ago earns more now than he or she did then.",
          "None of the ten new employees earns as much as £2,900 a month.",
          "The firm now spends less on wages each month than it did two years ago.",
          "New employees start on lower pay today than new employees did two years ago."],
        e: "40 × 2.900 = 116.000, davon gehen 10 × 2.300 = 23.000 an die Neuen. Den dreißig Alten bleiben 93.000, das sind **3.100** im Schnitt statt 2.900. Ob **jede einzelne** Person mehr verdient, sagt ein Durchschnitt nicht.",
      },
    },
    {
      p: "The Riverside Symphony Orchestra does not pay its players. Most of them are students at the university; the others have jobs in the town or have retired. More than half of the players give private lessons, usually to children, and several of them have said that they could not manage without the money. Rehearsals take place on Tuesday evenings, when no lessons are given. The orchestra has been trying for years to find more cellists, and it now lends instruments to beginners free of charge. The conductor, who is not counted among the players, teaches at a school in the next town. In the summer the orchestra is going to travel to Norway, and anyone who wants to come along has to sign up by the end of March.",
      d: {
        l: 4,
        o: ["At least one of the students in the orchestra gives private lessons.",
          "Most of the students in the orchestra give private lessons.",
          "Most of the players who give private lessons are students.",
          "At least one of the retired players gives private lessons.",
          "At least one of the players is neither a student nor gives any lessons."],
        e: "Zwei Mehrheiten **derselben** Gruppe müssen sich überschneiden: Mehr als die Hälfte studiert, mehr als die Hälfte unterrichtet, also tut mindestens eine Person beides. Mehr als »mindestens eine« gibt der Text nicht her.",
      },
    },
    {
      p: "In the final examinations at Carr Hill School, every candidate has three hours. Samuel, who is dyslexic and reads at half the speed of the others, has been given an extra forty-five minutes. Several parents have complained. An examination, they say, is fair only if the conditions are the same for everybody, and they are not the same if one boy has more time. They have mistaken sameness for fairness. The examination is supposed to find out what the candidates know about history, not how quickly they can read. To give the same to people who differ in a way that matters for the purpose is not to treat them fairly, but merely to treat them without thinking. Samuel's extra time gives him no advantage; it removes an obstacle that the others do not have.",
      r: {
        l: 4,
        o: ["A firm that gives every worker safety boots of the same size has not treated them all fairly.",
          "A firm that gives safety boots only to its best workers has not treated the others fairly.",
          "A firm that cannot afford safety boots for everybody should not give them to anybody.",
          "A firm that has very few accidents may give its workers cheaper boots than other firms do.",
          "A firm that provides safety boots may also expect its workers to look after them."],
        e: "Der Grundsatz: Gleiches zu geben, wo ein **für den Zweck wichtiger Unterschied** besteht, ist nicht fair. Stiefel sollen passen, und die Füße sind verschieden groß. Stiefel nur für die Besten wären dagegen ungleiche Behandlung **ohne** passenden Grund.",
      },
    },
    {
      p: "The city of Aldmouth has spent £30 million on a tram tunnel under the river, and it is less than half finished. A new report says that completing it will cost another £45 million and that additional buses across the two bridges would do the same job for £12 million. The council knows the report and wants to go on digging all the same, since otherwise, it says, the £30 million would have been spent for nothing. That money is gone whatever the council decides. The only thing that it can still decide is what to do with the next £45 million, and for that sum there are better uses. What has been spent and cannot be recovered is never a reason for spending more. The council should fill in the hole and buy the buses.",
      c: {
        l: 4,
        o: ["The council should give up the tunnel and provide additional buses instead.",
          "Money that has been spent and cannot be recovered is not a reason for spending more.",
          "The £30 million that has been spent on the tunnel is lost, whatever the council decides.",
          "The council should never have begun to build a tram tunnel under the river.",
          "Additional buses would do the same job as the tunnel for a much smaller sum."],
        e: "Der Schlusssatz ist die These. Der allgemeine Satz über ausgegebenes Geld ist der **Grundsatz**, der sie trägt, die Kosten der Busse sind der zweite Grund. Ob der Tunnel von Anfang an ein Fehler war, lässt der Text offen.",
      },
      r: {
        l: 4,
        o: ["Someone who is bored by a film should leave, although the ticket cannot be returned.",
          "Someone who has bought a ticket should get the money back if the film is not shown.",
          "Someone who has seen only half of a film should not judge it in front of others.",
          "Someone who cannot afford a ticket should wait until the film is shown on television.",
          "Someone who has bought a ticket and falls ill should be allowed to give it to a friend."],
        e: "Der Grundsatz: Was ausgegeben und nicht zurückzuholen ist, ist kein Grund, **weiter** etwas zu opfern. Das Eintrittsgeld ist weg, ob man bleibt oder geht; bleiben kostet nur zusätzlich Zeit.",
      },
    },
    {
      p: "Every tenant of the Harbour Housing Company has the right to see the records that the company keeps about his or her flat. The company is proud of this rule. In practice, the records can be seen only in the head office, on the first Tuesday of the month, between ten and eleven in the morning, and nobody may make copies. Most tenants are at work at that time, and many of the others cannot climb the stairs to the fourth floor. The company replies that nobody is forbidden to come. That is not enough. Whoever grants people a right must also see to it that they can make use of it without unreasonable effort; otherwise the right exists only on paper. The company should send the records to any tenant who asks for them.",
      r: {
        l: 4,
        o: ["A town that lets everybody vote must also give those who are in hospital a chance to do so.",
          "A town that lets everybody vote must also accept the result if the council does not like it.",
          "A town that lets everybody vote must make sure that nobody casts more than one vote.",
          "A town that has never let its people vote need not ask them about the new town hall either.",
          "A town must let everybody vote on plans that are going to cost a great deal of money."],
        e: "Der Grundsatz: Wer ein Recht einräumt, muss dafür sorgen, dass man es auch **ausüben** kann. Kranke dürfen wählen, kommen aber nicht ins Wahllokal: wie die Mieter vor dem vierten Stock. Ob abgestimmt wird und was mit dem Ergebnis geschieht, ist etwas anderes.",
      },
    },
    {
      p: "Shoppers who want to do something for the climate look for food from their own region. The idea is appealing, and for potatoes or carrots it is not a bad one. But transport causes, on average, only about a tenth of the carbon dioxide for which our food is responsible; the rest is produced on the farm. A tomato from a heated greenhouse ten miles away can easily do more harm than one that has ripened in the Spanish sun and travelled for two days on a lorry. A label that says where food comes from thus tells us little about what it does to the climate. If labels are to be of any use to shoppers who care about this, they should state the total amount of carbon dioxide, difficult as it may be to calculate.",
      c: {
        l: 4,
        o: ["Labels that are meant to help climate-conscious shoppers should give the total carbon dioxide of the food.",
          "A label that says where food comes from tells shoppers little about its effect on the climate.",
          "Most of the carbon dioxide for which our food is responsible is produced on the farm and not on the way to the shops.",
          "Shoppers who care about the climate should buy tomatoes from Spain rather than from their own region.",
          "It is so difficult to calculate the total carbon dioxide of food that labels cannot be relied on."],
        e: "»Thus tells us little« ist der **Zwischenschluss**, die Forderung an die Etiketten steht im letzten Satz. Die Tomate ist nur ein Beispiel, keine Kaufempfehlung, und die Schwierigkeit der Berechnung wird eingeräumt und beiseitegeschoben.",
      },
      a: {
        l: 4,
        o: ["Shoppers are able to make use of a figure for carbon dioxide when they decide what to buy.",
          "Food from distant countries never does more harm to the climate than food from the region.",
          "Most shoppers care more about the climate than about the price or the taste of their food.",
          "Farmers would produce less carbon dioxide if they had to state the amount on a label.",
          "Shoppers who buy food from their own region would otherwise buy it from Spain."],
        e: "Die Gesamtmenge auf dem Etikett nützt nur, wenn die Kundschaft mit der Zahl **etwas anfangen kann**. Verneint man das, ist das neue Etikett so nutzlos wie das alte. Ob die meisten das Klima wichtiger finden als den Preis, spielt keine Rolle: Es geht um die, denen es wichtig ist.",
      },
    },
    {
      p: "Between 1700 and 1900 the population of Europe more than doubled, and historians still argue about the reasons. Better medicine, which is often mentioned, came too late to explain much of the growth before 1850. Two economists have now drawn attention to the potato. A field that is planted with potatoes feeds about three times as many people as the same field sown with wheat, and the crop can stay in the ground, hidden from passing armies. Not every soil is suitable, however. The economists compared thousands of towns and found that after 1750, when potatoes became common, those surrounded by suitable soil grew considerably faster than the rest. They conclude that the potato was one of the main causes of Europe's growth and deserves more attention than many a king.",
      w: {
        l: 4,
        o: ["Soil that suits potatoes is found mainly along rivers, on which trade grew rapidly after 1750.",
          "Many farmers refused to grow potatoes at first, because they believed that they were poisonous or at least unhealthy.",
          "A field of wheat can be harvested in less time than a field of potatoes of the same size.",
          "Potatoes had been grown in South America for thousands of years before they came to Europe.",
          "Most of the towns that the economists compared were smaller in 1700 than they are today."],
        e: "Lagen die Städte mit gutem Kartoffelboden zugleich an den Flüssen, auf denen der **Handel** wuchs, gibt es eine zweite Erklärung für denselben Unterschied. Anfängliches Misstrauen passt zum Text: Verbreitet wurde die Kartoffel ja erst nach 1750.",
      },
      s: {
        l: 4,
        o: ["Before 1750, the towns that had suitable soil had grown no faster than the others.",
          "Several kings of the eighteenth century ordered their farmers to plant potatoes.",
          "Potatoes that are stored for too long lose a part of their value as food.",
          "After 1900 the population of Europe went on growing, although more slowly than before.",
          "On average, towns were larger in those regions in which a great deal of wheat was grown."],
        e: "Der Unterschied tritt genau dann auf, als die Kartoffel kommt. Wären diese Städte **schon vorher** schneller gewachsen, läge es am Ort und nicht an der Pflanze. Befehle von Königen sagen nichts über die Wirkung.",
      },
    },
    {
      p: "The Chamber of Agriculture has examined the accounts of nine hundred farms, large and small. Those that increased their harvest by ten per cent last year increased their income by about eight per cent. This is welcome news in hard times. For years farmers have complained that they cannot live on what they earn, and now there is a way out: all of them should grow ten per cent more. The government could help them with cheap loans for better seed and new machines. If every farm in the country raises its harvest by a tenth, the income of every farm will rise by about eight per cent, and the complaints will come to an end. Some farmers hesitate. In view of figures as clear as these, their hesitation is hard to understand.",
      f: {
        l: 4,
        o: ["What pays for a single farm may lower the price for everyone if all the farms do it at once.",
          "Some of the nine hundred farms may have increased their harvest by more than ten per cent.",
          "Farmers who take out a loan may need several years before they are able to pay it back.",
          "The farms that were examined may not have written down everything that they earned.",
          "Farmers may complain about their income even in years in which it has gone up."],
        e: "Vom **Einzelnen auf alle**: Erntet ein Hof mehr, merkt der Markt nichts davon. Ernten alle zehn Prozent mehr, sinkt der Preis, und der Gewinn kann ausbleiben. Es ist wie im Konzert: Steht einer auf, sieht er besser; stehen alle auf, sieht niemand besser.",
      },
    },
    {
      p: "The window of the chemistry laboratory is supposed to be shut at night, because rain damages the instruments. On each of the past twenty evenings, the caretaker has found it open. He has put up a notice, then a larger one, and finally he has complained to the head of the department. Only the seven members of the research group have a key to the room, and none of them admits to anything. The head of the department has decided to act. Somebody, she says, has left the window open twenty times, and a person who is so careless cannot be allowed to work with dangerous substances. She is going to question all seven until she knows who it is, and that person will have to hand in the key.",
      f: {
        l: 4,
        o: ["The window may have been left open by different people on different evenings.",
          "The caretaker may have found other windows open on some of the twenty evenings.",
          "The person who left the window open may be sorry and promise to be more careful.",
          "Some members of the group may work only with substances that are not dangerous.",
          "The rain may have damaged some of the instruments before the notice was put up."],
        e: "Aus »an **jedem** Abend war es **irgendwer**« wird »**irgendwer** war es an **jedem** Abend«. Diese Vertauschung ist nicht erlaubt: Es können sieben Leute im Wechsel gewesen sein, und dann gibt es die eine besonders nachlässige Person gar nicht.",
      },
    },
    {
      p: "Zoos like to tell the story of the Arabian oryx, which had died out in the wild and lives there again today because zoos had bred it. The story is true, and the zoos deserve credit for it. But it is an exception. Of the nine hundred or so species in a large zoo, fewer than thirty belong to breeding programmes, and only a handful of these have ever been released. The rest are there because people like to look at them. One may think that this is reason enough, and I do not wish to argue about that here. What zoos cannot do is to justify keeping giraffes in Rotterdam by pointing to antelopes in Oman. Those who want to defend zoos as they are will have to look for a different argument.",
      c: {
        l: 4,
        o: ["The rescue of a few species does not justify keeping all the other animals in zoos.",
          "It is wrong to keep animals in zoos merely because people like to look at them.",
          "Zoos deserve credit for having brought the Arabian oryx back into the wild.",
          "Zoos should keep only those species that can be bred and later released.",
          "Fewer than thirty of the species in a large zoo belong to breeding programmes."],
        e: "Der Text bestreitet eine **Begründung**, nicht die Zoos selbst: Die Rettung der Oryx rechtfertigt nicht die Giraffen. Ob das Zuschauen als Grund genügt, lässt er ausdrücklich offen. Das Lob für die Oryx ist ein Zugeständnis.",
      },
      a: {
        l: 4,
        o: ["The breeding programmes do not depend on income that popular animals such as giraffes bring in.",
          "Giraffes in Rotterdam live in worse conditions than antelopes in Oman do.",
          "The Arabian oryx would have survived in the wild even if no zoo had bred it.",
          "Most visitors believe that zoos exist mainly in order to save rare species.",
          "Animals that belong to breeding programmes suffer less in a zoo than the animals that are only shown there."],
        e: "Bezahlen die Giraffen mit ihren Besuchern die Zucht der Oryx, dann rechtfertigen die Antilopen in Oman sehr wohl die Giraffen in Rotterdam. Das Argument muss diese **Verbindung** stillschweigend ausschließen.",
      },
    },
    {
      p: "At Sandford Hospital, a checklist is read aloud before every operation: Is this the right patient? Are all the instruments there? Does everybody in the room know everybody else's name? It takes two minutes. In the year in which the list was introduced and studied, deaths after operations fell from fifteen to nine in every thousand. Sceptics said that the teams had simply been more careful than usual because researchers were watching them. But the study ended four years ago, the researchers have long since gone, and the figure has stayed at nine. It is therefore the list that saves lives, and not the presence of observers. Every hospital in the country should introduce it. Surgeons who find it childish to be asked for their name should think of the pilots who go through their lists before every flight.",
      a: {
        l: 4,
        o: ["The teams at Sandford went on using the checklist after the study had ended.",
          "Most of the deaths after operations at Sandford were caused by mistakes of the team.",
          "Pilots would have more accidents if they did not go through a list before every flight.",
          "The researchers who watched the operations had no medical training of their own.",
          "Surgeons at other hospitals find the checklist less childish than those at Sandford."],
        e: "Die vier Jahre nach der Studie sollen zeigen: Die Beobachter waren es nicht, also war es die Liste. Das trägt nur, wenn die Liste in dieser Zeit **weiter benutzt** wurde. »Most of the deaths« ist zu stark: Von fünfzehn sind sechs weggefallen, mehr muss nicht vermeidbar gewesen sein.",
      },
      s: {
        l: 4,
        o: ["At a hospital where researchers watched operations without a checklist, deaths did not fall.",
          "Some of the surgeons at Sandford now know the whole of the checklist by heart.",
          "The number of operations at Sandford has risen in each of the past four years.",
          "The checklist from Sandford has been translated into several other languages.",
          "At some hospitals, a checklist of this kind is filled in only after the patient has left the operating theatre."],
        e: "Beobachter **ohne** Liste, und nichts ändert sich: Damit ist die Erklärung der Skeptiker unmittelbar geprüft und widerlegt. Auswendiglernen, Übersetzungen und mehr Operationen berühren die Frage nicht.",
      },
    },

    // ---------------------------------------------------------------- Meister
    {
      p: "Every thirty years or so, publishers pay for new translations of novels that have long been available in perfectly good ones. Readers who grew up with the old versions often resent this, and some of the new ones are indeed worse. Nor can it be said that the old translations are full of mistakes; the best of them are more accurate than those that replace them. But an original never ages in the way that a translation does. A reader who opens Flaubert in French today meets a writer whose strangeness is his own. A reader who opens him in the English of 1920 meets, in addition, the slang, the manners and the shyness of 1920, and cannot tell which is which. To let the old versions go out of print would be foolish. To be content with them is to mistake one age's idea of a writer for the writer himself.",
      c: {
        l: 5,
        o: ["We should not be content with old translations of novels, however good they are.",
          "New translations of novels are on the whole more accurate than those that they replace.",
          "Old translations of novels ought to remain in print even after new ones have appeared.",
          "Readers of an old translation cannot separate the writer's own features from those of its time.",
          "Readers who want to know what a writer was really like should learn to read the original."],
        e: "Der Text räumt erst alles ein, was für die alten Fassungen spricht, und sagt dann, warum sie trotzdem nicht **genügen**. Dass man Autor und Epoche nicht trennen kann, ist der Grund dafür; der Verbleib im Druck ist ein Zugeständnis. Das Original zu lesen, empfiehlt niemand.",
      },
      a: {
        l: 5,
        o: ["A translation into the English of today misleads its readers less than one of 1920 does.",
          "The translators of 1920 changed the manners in the novels in order to please their readers.",
          "Most people who read novels in translation would be able to read them in the original.",
          "A translation cannot be accurate and at the same time pleasant to read.",
          "Readers who grew up with the old translations never look at the new ones."],
        e: "Auch eine heutige Übersetzung trägt ihre Zeit in sich. Der Text setzt voraus, dass dies heutige Leser **weniger** in die Irre führt. Verneint man das, tauscht man nur eine Verfälschung gegen die andere. Absicht der alten Übersetzer ist nicht nötig, sie konnten gar nicht anders.",
      },
    },
    {
      p: "Every winter, millions of households hang up fat and seeds for garden birds, and most of them believe that they are doing the birds a favour. A study in the woods around Ashcombe suggests otherwise. For three winters, food was put out in half of the woods but not in the other half; it had been decided by lot which of them were supplied. In the following springs, the pairs of blue tits that nested in the woods with food raised on average one chick fewer than the pairs in the woods without. The researchers suspect that fat is a poor diet for birds that are about to lay eggs. Whatever the reason may be, feeding evidently makes birds less able to raise their young. Those who love birds should admire them through the window and leave the fat in the kitchen.",
      w: {
        l: 5,
        o: ["The food kept many weak birds alive that would otherwise have died before the spring.",
          "In the woods with food, the birds began to lay their eggs several days earlier than elsewhere.",
          "Many households go on feeding the birds in their gardens in spring and in summer.",
          "Blue tits are among the most frequent visitors to gardens in which food is put out.",
          "In one of the three years, the birds raised more chicks in all of the woods than in the others."],
        e: "Überleben dank des Futters auch die Schwachen, sinkt der **Durchschnitt**, ohne dass ein einziger Vogel schlechter brütet: Die Gruppe ist eine andere geworden, nicht der einzelne Vogel. Das Los hilft dagegen nicht, denn die Verzerrung entsteht erst nach der Zuteilung.",
      },
      s: {
        l: 5,
        o: ["Pairs that nested in both kinds of wood in different years raised fewer chicks after a winter with food.",
          "After the winters with food, there were more pairs of blue tits in the woods than there had been before.",
          "Households spend more money on food for birds than they spent on it ten years ago.",
          "Blue tits that have been fed in winter begin to sing earlier in the year than others.",
          "Several of the woods around Ashcombe are visited by school classes from the town in spring and in summer."],
        e: "**Dieselben** Paare, einmal mit und einmal ohne Futter: So kann nicht einfach eine schwächere Gruppe überlebt haben. Mehr Paare nach der Fütterung sprächen gerade für diese Gegenerklärung und schwächen das Argument.",
      },
    },
    {
      p: "Purla, a new sweetener, is advertised as harmless because it is natural. A consumer group has objected that nobody has yet studied what happens to people who take it every day for years. The objection is easily met. Purla is pressed from the leaves of a mountain plant; nothing is added to it and nothing is changed, so that no one can dispute that it is natural in the full sense of the word. Now our bodies have developed over hundreds of thousands of years to do what is natural for them, and it can hardly be called a danger to health if a body does what is natural. A natural product cannot, then, be a danger to health. Long and expensive studies may be necessary for what comes out of a laboratory. For Purla they would be a waste of time.",
      f: {
        l: 5,
        o: ["“Natural” first means “not artificial” and later “in keeping with how the body works”.",
          "“Harmless” is said of Purla, although sugar is not harmless to everybody either.",
          "“Not yet studied” is taken to mean that there will never be a study of the matter.",
          "“Expensive” is said of the studies, although nobody has stated how much they would cost.",
          "“New” is said of Purla, although the plant may have been known in the mountains for centuries."],
        e: "Ein Wort, **zwei Bedeutungen**: Das Blatt ist »natürlich«, weil nichts zugesetzt wurde; für den Körper »natürlich« ist, was seiner Arbeitsweise entspricht. Auch der Saft des Fingerhuts ist im ersten Sinn natürlich und trotzdem giftig. Der Schluss hält nur, solange man den Wechsel nicht bemerkt.",
      },
    },
    {
      p: "For twenty years Arne Moen has trained ski jumpers, and he has written down every jump. Whenever one of his athletes had made an exceptionally good jump, he praised it at length; the next jump was almost always shorter. Whenever an athlete had made an exceptionally bad jump, he found harsh words; the next jump was almost always longer. At first Moen did not want to believe it, for he is a friendly man. But his notebooks, which cover more than nine thousand jumps, leave no room for doubt. Praise makes athletes careless, while harsh words make them pull themselves together. He now advises younger colleagues to keep their praise to themselves and to say plainly what they think of a bad jump. It is not pleasant, he says, but it works.",
      f: {
        l: 5,
        o: ["An extreme jump is likely to be followed by a more ordinary one, whatever the trainer says.",
          "Athletes who are praised may enjoy their training more than athletes who are criticised.",
          "A jump that is good enough to be praised in one season may be ordinary in the next.",
          "Harsh words may lead some of the athletes to look for a different trainer.",
          "The trainer may have written down the good jumps more carefully than the bad ones."],
        e: "**Rückkehr zur Mitte**: Ein außergewöhnlicher Sprung verdankt sich zum Teil dem Zufall, und der wiederholt sich selten. Danach geht es meist abwärts, nach einem schlechten aufwärts, auch wenn der Trainer schweigt. Lob und Tadel werden für etwas verantwortlich gemacht, das ohnehin geschieht.",
      },
      w: {
        l: 5,
        o: ["On days when Moen was ill and nobody commented on the jumps, the same pattern appeared.",
          "Some of the athletes have told Moen that they do not like the way in which he criticises them.",
          "Most of the jumps in the notebooks were neither exceptionally good nor exceptionally bad.",
          "Now and then an exceptionally bad jump was followed by another one in spite of the harsh words.",
          "Moen praised good jumps at greater length than most of the other trainers in the country did."],
        e: "Tritt das Muster auch **ohne** Lob und Tadel auf, können Lob und Tadel es nicht erzeugen. Einzelne Ausnahmen räumt der Text mit »almost always« schon ein, und die gewöhnlichen Sprünge spielen für den Vergleich keine Rolle.",
      },
    },
    {
      p: "Anyone who wants to live to a great age should perhaps pick up a baton. A doctor has looked up the dates of 437 well-known orchestral conductors of the past two centuries. On average they reached the age of 76, while the average man of their time died before he was 60. The doctor puts this down to the work itself: a conductor moves his arms for hours, receives applause and seldom has to obey. Money, he adds, cannot be the explanation, because many of the conductors were poor for most of their lives. He recommends half an hour of conducting a day, if need be to a recording and behind a closed door. The figures, at any rate, are clear enough: people who conduct live at least sixteen years longer than they would have lived otherwise.",
      f: {
        l: 5,
        o: ["Nobody who died young could ever have become a well-known conductor.",
          "Conducting to a recording may be less tiring than conducting an orchestra.",
          "Some of the conductors may not have been certain of their own date of birth.",
          "Well-known conductors may have received more applause than those who are forgotten.",
          "Some of the conductors may have had to obey the owners of a theatre or a concert hall."],
        e: "Wer als Kind oder mit zwanzig starb, zählt beim »average man« mit, bei den Dirigenten **kann** er nicht vorkommen: Berühmt wird man frühestens mit dreißig oder vierzig. Der Vorsprung steckt also schon in der Auswahl. Richtig wäre der Vergleich mit Menschen, die ebenfalls dieses Alter erreicht hatten.",
      },
      s: {
        l: 5,
        o: ["From the age of forty, conductors live on for longer than the musicians who play under them.",
          "Conductors often go on working until they are more than seventy years old.",
          "Many of the conductors had learned to play an instrument before they were ten.",
          "Some of the 437 conductors were also well known as composers or as pianists.",
          "In the past two centuries, people in most countries have come to live considerably longer than their ancestors did."],
        e: "Dieser Vergleich beseitigt die Schwachstelle: Er zählt **ab vierzig**, und die Orchestermusiker leben in derselben Welt, nur ohne Taktstock. Dass Dirigenten lange arbeiten, folgt vielleicht nur daraus, dass sie lange leben.",
      },
    },
    {
      p: "The harbour of San Telmo is visited by ninety cruise ships a year. A shipping company has asked for permission to bring a ninety-first, and some residents have used the occasion to demand that a limit should at last be fixed. They have not thought the matter through. Nobody in the town would notice the difference between ninety ships and ninety-one: the streets would be no fuller and the water no dirtier. The permission should therefore be given. But what is true of the ninety-first ship is equally true of the ninety-second, and of every one after that, for a single ship will never make a difference that anyone could notice. There is thus no number at which it would be reasonable to stop. The residents should give up their demand for a limit, and the harbour should accept every ship that applies.",
      f: {
        l: 5,
        o: ["Steps that are too small to be noticed one by one can add up to a large change.",
          "A limit that has once been fixed may be raised again after only a few years.",
          "Some ships may bring many more passengers to the town than others do.",
          "Residents who have grown used to ninety ships may grow used to more of them.",
          "The shipping company may decide not to send a ninety-first ship after all."],
        e: "Der **Haufenschluss**: Aus »kein einzelner Schritt macht einen merklichen Unterschied« folgt nicht »alle Schritte zusammen machen keinen«. Zwischen 90 und 91 merkt niemand etwas, zwischen 90 und 900 jeder. Dass die genaue Grenze willkürlich ist, macht eine Grenze nicht unvernünftig.",
      },
    },
    {
      p: "The Hollis method promises to free smokers from their habit in a single weekend. The course costs £600, and the brochure gives a guarantee: the method works for everyone who really wants to stop. A journalist has questioned a thousand people who had taken part a year before, and has found that 640 of them were smoking again. In her article she called the guarantee a bad joke. Mr Hollis remained calm. The guarantee, he pointed out, covers only those who really want to stop, and the 640 cannot have wanted to; if they had, they would not be smoking. For the other 360, who did want to stop, the method has worked without exception. The journalist's figures thus confirm what the brochure says, and nobody who is serious about giving up need hesitate to sign up.",
      f: {
        l: 5,
        o: ["The argument treats each failure as proof that the person did not want to stop.",
          "The argument relies on a journalist who may be opposed to courses of this kind.",
          "The argument draws a conclusion about all smokers from a small number of cases.",
          "The argument confuses people who have stopped smoking with people who never smoked.",
          "The argument takes it for granted that those who paid £600 were able to afford it."],
        e: "Die Garantie ist gegen jede Erfahrung **abgeschirmt**: Wer wieder raucht, wollte eben nicht, und dass er nicht wollte, sieht man daran, dass er raucht. So könnte jede Methode »ohne Ausnahme« wirken, auch eine wirkungslose. Tausend Befragte sind dagegen keine kleine Zahl.",
      },
    },
    {
      p: "Since the 1970s, many orchestras have let candidates play behind a screen, so that the jury hears them but does not see them. A famous study is often quoted as proof that the screen helped women into the orchestras. Critics have recently looked at its figures again and found them too small to prove anything of the kind. They are right about the figures. Some of them go on to say that the screens may as well be put away, and here they are wrong, although not because the study is better than they think. A jury that has seen nothing but a screen cannot be suspected of having been swayed by a face, a name or a handshake. This holds whether or not the screen has ever changed a single result, and for orchestras that depend on the trust of their candidates it is reason enough.",
      c: {
        l: 5,
        o: ["Orchestras have good reason to keep the screen, whatever effect it has had on the results.",
          "The study that is often quoted does not prove that the screen helped women into the orchestras.",
          "The screen has not changed the result of a single audition, contrary to what is often said.",
          "A jury that sees only a screen cannot be suspected of having been influenced by a face or a name.",
          "The critics of the famous study have misunderstood the figures that they looked at."],
        e: "Der Text gibt den Kritikern in den Zahlen recht und widerspricht nur ihrer **Folgerung**: Die Wand soll bleiben, und zwar aus einem anderen Grund. Dieser Grund (kein Verdacht möglich) ist die Stütze, nicht die These. »Whether or not« lässt offen, ob je ein Ergebnis anders ausfiel.",
      },
      a: {
        l: 5,
        o: ["Juries cannot usually tell from the playing alone who is sitting behind the screen.",
          "Juries would come to a different decision if they were able to see the candidates.",
          "Women play better behind a screen than they do when they can be seen by a jury.",
          "Orchestras that do without a screen are unable to find enough good candidates.",
          "The critics would change their minds if there were a new study with larger figures."],
        e: "Unverdächtig ist die Jury nur, wenn sie wirklich nicht weiß, wer spielt. Erkennt sie die Kandidaten am **Klang**, schützt die Wand vor keinem Verdacht. Dass Jurys sonst anders entschieden, braucht das Argument gerade nicht: »whether or not the screen has ever changed a single result«.",
      },
    },
    {
      p: "Pulling down an old office block in order to replace it with a modern one is usually presented as a service to the climate. It is true that the new building needs much less energy: in a typical case it saves sixty tonnes of carbon dioxide a year. But making its concrete and steel releases about three thousand tonnes before anyone has switched on a lamp, so that it takes fifty years to earn them back. If the old block is thoroughly renovated instead, only thirty-five tonnes are saved each year, but the work releases no more than four hundred, and after twelve years the account is balanced. What matters for the climate is what happens in the next twenty or thirty years. Over that period renovation is far ahead, and a city that takes its climate targets seriously should make it the rule and demolition the exception.",
      c: {
        l: 5,
        o: ["Cities with serious climate targets should as a rule have old office blocks renovated, not replaced.",
          "Over the next thirty years, renovating an old office block is better for the climate than replacing it.",
          "Old office blocks should never be pulled down by a city that takes its climate targets seriously.",
          "New office blocks use less energy than renovated ones but release more carbon dioxide when they are built.",
          "What happens in the next thirty years matters more for the climate than what happens after that."],
        e: "Der letzte Satz enthält Grund **und** Folgerung: Der Vorsprung über dreißig Jahre ist der Zwischenschluss, die Regel für die Stadt die These. »Never« verfehlt »the rule … the exception« um genau ein Wort.",
      },
      w: {
        l: 5,
        o: ["Most renovated blocks have to be replaced by new buildings within fifteen years after all.",
          "Concrete can now be made in a way that releases slightly less carbon dioxide than before.",
          "Offices in renovated blocks can be let for less money than offices in new buildings.",
          "While an old block is being renovated, everyone who works in it has to move to another office.",
          "Some of the blocks that are now being pulled down are less than forty years old."],
        e: "Dann fallen die dreitausend Tonnen **trotzdem** an, nur später und zusätzlich zu den vierhundert. Der etwas sauberere Beton geht in dieselbe Richtung, ändert mit »slightly« an fünfzig gegen zwölf Jahre aber fast nichts. Gefragt ist nach der stärksten Schwächung.",
      },
      s: {
        l: 5,
        o: ["As electricity becomes cleaner, saving a unit of it will prevent less carbon dioxide than today.",
          "Many old office blocks have lower ceilings than most firms would like to have today.",
          "In most cities, energy has become considerably more expensive over the past ten years.",
          "Some cities have already made it a rule that old office blocks are to be renovated.",
          "The sixty tonnes that are saved each year have been measured in several new buildings."],
        e: "Der Neubau hat nur einen Vorteil: Er **spart mehr pro Jahr**. Wird der Strom sauberer, schrumpft genau dieser Vorteil, während die dreitausend Tonnen vom Anfang bleiben. Die Messung der sechzig Tonnen stützt eine Zahl, die eher für den Neubau spricht.",
      },
    },
    {
      p: "In Norvia, everyone over fifty is invited once a year to be examined for a certain type of cancer. In neighbouring Sudland, doctors look for it only when a patient already has symptoms. Of the patients in whom this cancer is found, ninety per cent are still alive five years after the diagnosis in Norvia; in Sudland it is only fifty per cent. The hospitals in both countries are equally good, and they use the same treatment. Some doctors in Sudland say that the yearly examination makes people anxious and costs a great deal. Neither objection counts for much when lives are at stake. The difference shows what the examination achieves: of every ten patients, it keeps four alive who would have died in Sudland. The government of Sudland should introduce it without delay.",
      a: {
        l: 5,
        o: ["Patients in Norvia really live longer, and do not merely hear of their cancer earlier.",
          "The yearly examination in Norvia finds every case of the cancer before there are any symptoms.",
          "The cancer is more common among people over fifty in Norvia than it is in Sudland.",
          "The doctors in Sudland who object to the examination have never treated this type of cancer.",
          "The anxiety that is caused by the examination has never done lasting harm to anyone."],
        e: "Die Uhr läuft **ab der Diagnose**. Wird derselbe Krebs drei Jahre früher entdeckt, lebt man nach der Diagnose drei Jahre länger, auch wenn man am selben Tag stirbt. Dass die Menschen in Norvia wirklich **länger leben** und nicht nur länger von der Krankheit wissen, muss der Text voraussetzen. »Every« und »never« sind weit stärker als nötig.",
      },
      w: {
        l: 5,
        o: ["In proportion to its population, Norvia loses as many people to this cancer each year as Sudland.",
          "Some people in Norvia do not come to the examination, although they are invited to it every single year.",
          "The yearly examination costs more in Norvia than it would cost in Sudland.",
          "In both countries, the treatment of this cancer has become gentler over the past ten years.",
          "In Sudland, some patients are still alive ten years after this cancer has been found."],
        e: "Rettete die Untersuchung Leben, müssten in Norvia **weniger Menschen** an diesem Krebs sterben. Sterben gleich viele, kommt der Vorsprung bei den fünf Jahren nur durch die frühere Diagnose zustande. Dass nicht alle hingehen, würde die Wirkung sogar eher unterschätzen lassen.",
      },
    },
    {
      p: "In 1764 a series of pamphlets against the governor appeared in the colony without an author's name. Historians agree that they were written either by the lawyer Edmund Vane or by Thomas Cole, in whose workshop they were printed. Both men left a large number of letters. A linguist has now compared how they use small words, which writers hardly notice and therefore do not disguise. In Vane's letters, “whilst” occurs sixty-three times and “while” not once. In Cole's letters it is the other way round: he always writes “while”. The pamphlets contain “while” forty-one times and “whilst” never. Handwriting can be imitated and opinions can be borrowed, but a habit of this kind gives a writer away. The author of the pamphlets was therefore Cole, and the plaque on Vane's house, which says that they were written there, will have to be taken down.",
      a: {
        l: 5,
        o: ["Cole did not replace “whilst” by “while” when he set a text by another writer in type.",
          "Cole printed nothing else in 1764 apart from the pamphlets against the governor.",
          "Letters are usually written with less care than texts that are going to be printed.",
          "Vane would have been punished if he had put his own name on the pamphlets.",
          "The governor himself did not know which of the two men had written the pamphlets."],
        e: "Cole war der **Drucker**: Hat er beim Setzen seine eigene Schreibweise eingesetzt, stünde auch in einem Text von Vane überall »while«. Dann verriete das Wort nur den Setzer. Genau das muss das Argument ausschließen, ohne es zu erwähnen.",
      },
      s: {
        l: 5,
        o: ["Books by other authors that Cole printed contain “whilst” wherever the authors had written it.",
          "Vane and Cole wrote to each other several times in the course of the year 1764.",
          "The pamphlets were read aloud in the inns of the colony in the weeks after they had been published.",
          "Some of Cole's letters have been damaged by damp, so that they can no longer be read.",
          "The pamphlets quote the governor's speeches at length, although not always correctly."],
        e: "Ließ Cole fremdes »whilst« beim Drucken **stehen**, dann hätte es auch in Pamphleten von Vane gestanden. So wird die Lücke geschlossen, die der Text offen lässt. Briefwechsel und Verbreitung verraten nichts über den Verfasser.",
      },
    },
    {
      p: "When an old painting is cleaned, restorers often find that later hands have been at work: a dog has been painted over, a veil has been added to a naked shoulder. The usual demand is that everything which does not come from the artist should be taken off. Where an addition is clumsy and recent, nobody will miss it. But the veil at Santa Lucia has been there for three hundred years. Generations have seen the saint only with it, and it tells us what one age could not bear to look at. Nor can anybody say how much the artist would have minded; he changed his own pictures often enough. What appears underneath, moreover, is seldom what the artist left but a damaged remnant. That something is not by the master is, in short, not a sufficient reason for scraping it off. It is at most a reason for asking the question.",
      c: {
        l: 5,
        o: ["That an addition is not the artist's own work does not by itself justify removing it.",
          "Additions that later hands have made to an old painting should not be removed.",
          "The veil at Santa Lucia should be kept, because it has been there for three hundred years.",
          "What appears when an addition is removed is seldom what the artist himself left behind.",
          "Restorers should find out what the artist would have wanted before they remove anything."],
        e: "»Not a **sufficient** reason« ist enger als »nie«: Plumpe, junge Zusätze dürfen ja weg. Der Schleier ist das Beispiel, das beschädigte Original darunter ein Grund. Nach dem Willen des Künstlers zu forschen, hält der Text gerade für aussichtslos.",
      },
    },
    {
      p: "At the Keller translation agency, contracts may be translated only by people who have been sworn in by a court. Nobody who works part-time has been sworn in, because the procedure takes several weeks. Everyone at the agency who translates from Japanese works part-time. Some of those who translate from Polish translate contracts as well, and they are paid better than the rest. Ilka Brandt joined the agency last year; she translates novels from both languages, and she has not yet had anything to do with contracts. The agency has always kept to its own rules. It would like to take on three more people next year, but it has not said from which languages they are going to translate, or whether they will work part-time.",
      d: {
        l: 5,
        o: ["Some of those at the agency who translate from Polish do not translate from Japanese.",
          "Everyone at the agency who has not been sworn in by a court works part-time.",
          "Ilka Brandt could translate contracts if she no longer translated from Japanese.",
          "Nobody at the agency who translates from Polish works part-time.",
          "Most of the contracts at the agency are translated by people who translate from Polish."],
        e: "Verträge → vereidigt → nicht in Teilzeit → nicht aus dem Japanischen. Einige Polnisch-Übersetzer machen Verträge, also übersetzen **diese** nicht aus dem Japanischen. Ilka tut es, arbeitet deshalb in Teilzeit und widerlegt die vierte Behauptung; ob sie ohne Japanisch vereidigt würde, weiß niemand.",
      },
    },
    {
      p: "Merton College offers forty language courses this year, and every student has to attend exactly one of them. In its brochure, the college says that its courses have, on average, twenty-four participants. The students' magazine has asked all of the students how many people there are in their course, and the average of the answers is thirty-six. Both figures have been checked, and neither the college nor the students have made a mistake. The magazine accuses the college of misleading its applicants; the college has replied that it can hardly be blamed for arithmetic. The room in which the largest courses are held has seats for eighty people. Next year the college wants to offer five more courses, without admitting any more students than it has this year.",
      d: {
        l: 5,
        o: ["At least one of the courses has thirty-six participants or more.",
          "Most of the students attend a course with more than twenty-four participants.",
          "Most of the courses have fewer than twenty-four participants.",
          "At least one of the courses has exactly twenty-four participants.",
          "Next year, the average answer of the students will be lower than thirty-six."],
        e: "Große Kurse werden von **vielen** befragt, kleine von wenigen; deshalb liegt der zweite Schnitt höher. Hätten alle Kurse unter 36, könnten die Antworten nicht im Schnitt 36 ergeben. Mehr folgt nicht: Schon vier Kurse mit 80 können den Schnitt so weit heben, während die meisten Studierenden in kleinen Kursen sitzen.",
      },
    },
    {
      p: "The city of Halden is growing, but it is growing more and more slowly: its population rose by four per cent in 2020, by three per cent in 2021 and by two per cent in 2022. The public library has not forgotten the new citizens. In each of these three years it has increased its stock of books by two per cent. A councillor has praised the library for keeping pace with the city, while a journalist has written that the city will soon begin to shrink. The library has also extended its opening hours twice, most recently in the autumn of 2022. Most of the people who move to Halden are between twenty and thirty-five years old, and many of them work for the two large software companies that have opened offices there.",
      d: {
        l: 5,
        o: ["At the end of 2022 there were fewer library books for each inhabitant than at the start of 2020.",
          "The number of library books for each inhabitant went down in all three of the years.",
          "At the end of 2022 the city had exactly nine per cent more inhabitants than at the start of 2020.",
          "Fewer people moved to Halden in 2022 than in either of the two years before that.",
          "At the end of 2025 the city will have fewer inhabitants than it had at the end of 2022."],
        e: "Bücher je Kopf: 2020 und 2021 wuchs die Stadt schneller als der Bestand, 2022 **gleich schnell**. Der Quotient sank also zweimal und blieb dann stehen; »in all three« ist falsch. 1,04 · 1,03 · 1,02 ergibt mehr als 1,09. Und langsameres Wachstum ist immer noch Wachstum.",
      },
    },
    {
      p: "In the old town of Veldt, only cars with a resident's permit may be parked, except on Sundays, when anybody may park there. Permits are issued only to people who live in the old town and have no garage of their own, and each permit is valid for the holder's own car and no other. There is a single exception to the rule about garages: doctors who live in the old town can have a permit even if they have a garage. Cars that are parked without permission are towed away. Last Wednesday, Mr Abel, who lives in the old town and has a garage, parked his car there, and he was entitled to do so. On the same day, the car of Ms Brandt, who is a doctor, was towed away, and the police were entitled to do that.",
      d: {
        l: 5,
        o: ["Mr Abel is a doctor.",
          "Ms Brandt has a garage of her own.",
          "Ms Brandt does not live in the old town.",
          "Mr Abel has lent his garage to somebody else.",
          "Nobody who has a garage but is not a doctor may ever park in the old town."],
        e: "Mittwoch, also Ausweis nötig; Herr Abel hat eine Garage, und die einzige Ausnahme gilt für **Ärzte**. Frau Brandt hatte keinen gültigen Ausweis, aber warum, bleibt offen: Sie kann auswärts wohnen oder ihn nie beantragt haben. »Ever« scheitert am Sonntag.",
      },
    },
    {
      p: "When the river rose in March, the fire service led the water into the lower meadows in order to save the town. It knew that Mr Dunn's house stood there and would be ruined; he himself had been brought to safety. Nobody blamed the service. A week later, the mayor suggested burning down an empty cottage, so that the damage would look worse and the government would pay more for new dykes. The owner would have lost no more than Mr Dunn, and the town would have gained as much. Even so, the suggestion was rightly rejected. It is one thing to accept a harm as the unwanted result of a good plan, and another to bring about an equal harm because the plan cannot work without it. The fire service would have been glad if the house had been spared; the mayor's plan needed the fire.",
      r: {
        l: 5,
        o: ["A nurse may give a painkiller that also makes a man sleepy, but not make him sleepy to stop his complaints.",
          "A nurse may give a painkiller that also makes a man sleepy, but only if he has agreed to it beforehand.",
          "A nurse may give a strong painkiller against severe pain, but not against pain that will soon pass.",
          "A nurse may give a painkiller whose side effects are known, but not one that is still being tested.",
          "A nurse may refuse to give a man a painkiller, but not because he has complained about her to a doctor."],
        e: "Entscheidend ist, ob der Schaden **Nebenfolge** oder **Mittel** ist. Schläfrigkeit als Nebenwirkung entspricht dem Haus auf der Wiese, Schläfrigkeit als Werkzeug dem angezündeten Häuschen. Zustimmung, Verhältnismäßigkeit und Risiko sind andere, ebenfalls vernünftige Maßstäbe, aber nicht dieser.",
      },
    },
    {
      p: "Through sheer carelessness, the Allied Savings Bank lost the money of two hundred pensioners. Last week its chairman appeared before a committee of Parliament, admitted everything and asked to be forgiven. The members were moved. Their chairwoman declared that the apology had been accepted and that the matter was now closed. It was not hers to close. The committee may decide whether the bank should be punished, and it may even decide that it has been punished enough. But a wrong can be forgiven only by those to whom it has been done, and no one else can do it for them, however good their intentions are. The chairman should write two hundred letters. He may find that many of the pensioners are more generous than he deserves, but he will have to ask them.",
      r: {
        l: 5,
        o: ["If a boy has insulted a classmate, his teacher can spare him a punishment but cannot forgive him.",
          "If a boy has insulted a classmate, his teacher should not forgive him before he has apologised.",
          "If a boy has insulted a classmate, his teacher may punish him, but the classmate may not take revenge.",
          "If a boy has insulted a classmate, his teacher can demand an apology but cannot make him feel sorry.",
          "If a boy has insulted his teacher, the head teacher should decide on the punishment instead of her."],
        e: "Der Text trennt **Strafe** (darüber entscheiden andere) und **Verzeihung** (nur die Betroffenen). Genau diese Trennung macht die Lehrkraft, die auf Strafe verzichten, aber nicht anstelle des Mitschülers verzeihen kann. Die zweite Option erlaubt ihr das Verzeihen nach einer Entschuldigung und verfehlt den Grundsatz.",
      },
    },
    {
      p: "The residents' association of Elm Close has hung lights in all the trees of the street and is now asking every household for forty pounds. Mr Tan refuses to pay. He enjoys the lights as much as anyone else, the association says, so he ought to pay for them as the others do. He does enjoy them; he says so himself. But nobody asked him beforehand, and he could not have kept the lights out of his life except by closing his curtains until January. With the street party it was different: he could have stayed at home, he went, and he paid his share. Someone who receives an advantage that he neither asked for nor was able to turn down does not owe any money for it, however pleasant it may be. He may owe a word of thanks, and Mr Tan has offered that.",
      r: {
        l: 5,
        o: ["A driver whose car was washed without his knowledge need not pay, although he likes the result.",
          "A driver who asked for his car to be washed need not pay the full price if he dislikes the result.",
          "A driver who leaves his car in a guarded car park must pay, although he did not see the sign.",
          "A driver whose car was washed by a friend should do his friend a similar favour before long.",
          "A driver need not pay for the washing of his car if the paint has been damaged in the process."],
        e: "Zwei Bedingungen: **nicht erbeten** und **nicht abzulehnen**. Wer nichts von der Wäsche wusste, konnte weder bitten noch ablehnen; dass ihm das Ergebnis gefällt, entspricht den Lichtern. Beim Parkplatz hätte man wegbleiben können wie beim Straßenfest, bei Mängeln geht es um die Qualität.",
      },
    },
    {
      p: "A storm at night threw a tree onto the cage of the Circus Moroni, and a lioness escaped and killed three sheep on a farm nearby. The cage was of the best type and had been locked; the circus had neglected nothing. Its director regrets what has happened but sees no reason why he should pay for the sheep, since he has done nothing wrong. He has not. But neither has the farmer, and the farmer did not choose to live beside a lioness. Where somebody exposes others to an unusual danger for the sake of his own profit, and without their agreement, he should bear the loss if the danger becomes real, even if he has taken every care. This is not a matter of blame. It is a matter of which of two innocent people should pay, and that should be the one who brought the lioness.",
      r: {
        l: 5,
        o: ["A fireworks company should pay for a neighbour's burnt roof, although its rocket was fired correctly.",
          "A fireworks company should pay for a neighbour's burnt roof, because its rocket was fired carelessly.",
          "A fireworks company need not pay a spectator who climbed over the fence and was burnt by a rocket.",
          "A fireworks company should not be allowed to fire rockets near houses, however careful it may be.",
          "A fireworks company should be fined if it has not told the neighbours when the rockets will be fired."],
        e: "Der Grundsatz kommt **ohne Schuld** aus: Wer zum eigenen Gewinn andere ungefragt einer besonderen Gefahr aussetzt, trägt den Schaden, auch bei aller Sorgfalt. »Carelessly« führt die Schuld wieder ein, der Zuschauer hat die Gefahr selbst gewählt, Verbot und Bußgeld sind keine Haftung.",
      },
    },
  ];
  LW.taraTexte.push(...T);

  // ================================================================ Matching Arguments: further forms
  Object.assign(LW.taraFormen, {
    teilung: {
      de: "Das Ganze hat die Eigenschaft; x gehört zum Ganzen; also hat auch x sie (Fehlschluss: vom Ganzen auf den Teil)", fam: "ganzes",
      n: [
        "The national youth orchestra is known all over the world for its brilliant sound. My cousin Elsa has been playing the viola in this orchestra since the autumn, so Elsa must be known all over the world too.",
        "The new stadium weighs more than a hundred thousand tonnes, as its engineers have calculated. The seat on which I am sitting is a part of the stadium, so this seat must weigh an enormous amount as well.",
        "The Meyer family owns almost half of the land in the valley. Little Anton, who is four years old, belongs to the Meyer family, so little Anton must own a great deal of land in the valley as well.",
        "The government has taken far too long to decide on the new law about schools. Mrs Lind is a member of the government, so Mrs Lind must have taken far too long to make up her mind about it.",
      ],
      t: [
        "The encyclopaedia in the reading room is so large that it fills a whole wall. The volume that I have just taken from the shelf belongs to this encyclopaedia, so it must be a very large volume indeed.",
        "The colony of ants under the oak tree has survived for more than twenty years. The ant that is crossing my sleeve at this moment comes from the colony, so it has survived for a good many years itself.",
      ],
    },
    analogie: {
      de: "X und Y gleichen sich in mehreren Punkten; X hat noch eine Eigenschaft; also hat sie auch Y (Schluss aus der Ähnlichkeit)", fam: "analogie",
      n: [
        "Linden and Ashford are towns of about the same size, both lie on the coast and both live on tourism. In Linden a beach without cars has been a success, so it will be a success in Ashford too.",
        "My old laptop and this one come from the same maker, have the same processor and cost almost the same. The old one lasted for eight years without a repair, so this one will last for eight years too.",
        "The twins Ana and Rosa went to the same school, like the same books and have the same hobbies. Ana enjoyed her year in Canada enormously, so Rosa is going to enjoy a year in Canada just as much.",
        "A distant moon has an atmosphere, water and temperatures that are much like those of the earth. There is life on the earth, so there must be life on this distant moon of another planet as well.",
      ],
      t: [
        "Like our theatre, the one in Bergen has six hundred seats, no public money and an audience that is getting older. The one in Bergen filled its seats by starting at six, so ours would fill its seats too.",
        "In its height, its climate and the type of its soil, this hillside is just like the one across the river. Excellent wine has been made over there for centuries, so excellent wine could be made over here.",
      ],
    },
    person: {
      de: "Wer die Behauptung aufstellt, hat einen Makel oder ein Interesse; also ist sie falsch (Fehlschluss: gegen die Person statt gegen die Sache)", fam: "person",
      n: [
        "Councillor Banks says that the old bridge is no longer safe for lorries. But Banks has twice been caught driving without a licence, so nobody need worry: the old bridge is perfectly safe for lorries of any size.",
        "My dentist claims that sweet drinks are bad for the teeth. But I have seen her with a glass of lemonade in the café next door more than once, so sweet drinks are not bad for the teeth.",
        "The report says that the factory has polluted the lake. It was written by a man who lost his job at the factory last year and is still angry, so the factory has not polluted the lake.",
        "Dr Falk maintains that the skeleton is more than ten thousand years old. But Dr Falk is vain and loves to see his name in the newspapers, so the skeleton must be a good deal younger than that.",
      ],
      t: [
        "“Children need more sleep,” says the professor on the radio. He has no children, and his neighbours often see him at his desk until three in the morning. Children, then, do not need more sleep than they get.",
        "The theory that the market was founded by the Romans comes from a retired postman who has never studied history and cannot read a word of Latin. So it was not the Romans who founded the market.",
      ],
    },
    unwissen: {
      de: "Für P fehlt bisher jeder Beweis; also ist P falsch (Fehlschluss: aus dem Nichtwissen)", fam: "wissen",
      n: [
        "Nobody has ever been able to prove that the old painting in the hall is by Rubens, although several experts have tried. So we can be certain that the old painting in the hall is not by Rubens.",
        "In all these years no one has shown that the water from this spring does the slightest good to anybody's health. So it is settled that the water from this spring does no good to anybody's health.",
        "The neighbours say that somebody has been feeding foxes behind the garages, but they have never been able to prove it. So nobody has been feeding foxes behind the garages, and the matter can be considered closed.",
        "It has never been demonstrated that the comet of 1664 was seen in Africa as well as in Europe. So it is clear that the comet of 1664 was not seen in Africa but only in Europe.",
      ],
      t: [
        "Whether there are any fish left in the upper lake is a question that no study has been able to answer with yes. The answer, then, is no: there are no fish left in the upper lake.",
        "Those who believe that the composer knew Mozart have had two hundred years to produce a single letter that proves it, and they have not produced one. The composer, then, did not know Mozart.",
      ],
    },
    oderfalsch: {
      de: "A oder B, vielleicht beides; A trifft zu; also nicht B (Fehlschluss: Das eine schließt das andere nicht aus)", fam: "oder",
      n: [
        "Everybody who gets a discount at the swimming pool is a student or lives in the town. Karim gets a discount at the pool and is a student, so it is clear that Karim does not live in the town.",
        "All the members of the jury have written books or have taught literature. Mrs Bello is a member of the jury and has written several books, so it is clear that Mrs Bello has never taught literature.",
        "The fern died because it had too little light or because it had too little water. We have found out that it did have too little light, so it did not have too little water before it died.",
        "The mistakes in the accounts were made by the cashier or by the manager, who both used to work on them. It has turned out that the cashier made mistakes, so the manager did not make any mistakes.",
      ],
      t: [
        "At least one of the two sisters must have known about the letter, since it lay open on their kitchen table. Hanna has admitted that she knew about it, so her sister Judith did not know about it.",
        "Nobody joins the expedition without experience in the mountains or at sea. Lucia, who has joined it, has plenty of experience in the mountains, so it is clear that she has no experience at sea.",
      ],
    },
    einige: {
      de: "Alle A sind B; einige A sind C; also sind einige B auch C (gültig)", fam: "einige",
      n: [
        "All the dogs in the shelter have been vaccinated against rabies. Some of the dogs in the shelter are more than ten years old, so some of the animals that are vaccinated against rabies are more than ten years old.",
        "Every house in Mill Lane was built before the First World War. Some of the houses in Mill Lane have flat roofs, so there are houses with flat roofs that were built before the First World War.",
        "All the songs on this record were written in a single night. A few of the songs on it have become world-famous, so a few songs that have become world-famous were written in a single night.",
        "Everyone who teaches at the evening school has another job during the day. Several of the teachers there speak Arabic, so there are people who speak Arabic and who have another job during the day.",
      ],
      t: [
        "There is no mushroom in this basket that was not picked before sunrise. Some of the mushrooms in the basket are poisonous, so among the mushrooms that were picked before sunrise there are some that are poisonous.",
        "Nobody sits on the board who has not worked in the factory. There are women on the board, and so there are women who have worked in the factory, even if there may not be many of them.",
      ],
    },
    einigekette: {
      de: "Einige A sind B; einige B sind C; also sind einige A auch C (Fehlschluss: Es können verschiedene B sein)", fam: "einige",
      n: [
        "Some of the nurses in the hospital play in the town's brass band. Some of the people who play in the band are over seventy, so some of the nurses in the hospital must be over seventy.",
        "Several of the cafés in the old town are open on Sundays. Several of the places that are open on Sundays sell medicines, so several of the cafés in the old town must sell medicines as well.",
        "Some of my colleagues collect stamps. Some of the people who collect stamps have spent a fortune on a single one, so some of my colleagues must have spent a fortune on a single stamp at some time.",
        "A few of the books on this shelf are in Latin. A few of the books in Latin are more than five hundred years old, so a few of the books on this shelf are more than five hundred years old.",
      ],
      t: [
        "There are vegetarians in our running club, and there are vegetarians who have never eaten a piece of meat in their lives. It follows that there are people in our running club who have never eaten a piece of meat.",
        "Not all of the lakes in the region are natural; some of them were made by people. And not everything that people have made is ugly: some of it is beautiful. So some of the lakes in the region are beautiful.",
      ],
    },
    rangfalsch: {
      de: "A liegt über C, B liegt über C; also liegt A über B (Fehlschluss: A und B wurden nie verglichen)", fam: "rang",
      n: [
        "The lighthouse is taller than the church, as anybody can see from the harbour. The water tower on the hill is taller than the church as well, so the lighthouse must be taller than the water tower on the hill.",
        "Ines runs faster than her brother Paul, who has been training for years. Her friend Joana also runs faster than Paul, so Ines must run faster than Joana, although the two of them have never raced each other.",
        "Gold is heavier than silver, which is why a gold ring feels so solid. Lead is heavier than silver too, so a cube of gold must be heavier than a cube of lead that has exactly the same size.",
        "The course on Thursdays is more popular than the one on Mondays, where there are always free places. The Saturday course is more popular than the Monday one too, so the Thursday course is more popular than the Saturday one.",
      ],
      t: [
        "The stone bridge can carry less weight than the new one. The railway bridge, too, can carry less weight than the new one, and so the stone bridge can carry less weight than the railway bridge next to it can.",
        "Viktor has read fewer books than Selma, who reads day and night. Mei has also read fewer books than Selma, and therefore, whatever he himself may believe, Viktor has read fewer books in his life than Mei has.",
      ],
    },
    jemehr: {
      de: "Je mehr A, desto mehr B; x hat mehr A als y; also hat x auch mehr B als y (gültig)", fam: "jemehr",
      n: [
        "The older an oak tree is, the thicker its trunk becomes. The oak beside the church is older than the one beside the school, so the oak beside the church must have a thicker trunk than the other one.",
        "The more often a knife is sharpened, the thinner its blade gets. Grandmother's knife has been sharpened more often than mine, so the blade of Grandmother's knife must be thinner than the blade of my own knife is.",
        "The further away a star is, the longer its light takes to reach us. The star called Rigel is further away than Sirius, so the light of Rigel takes longer to reach us than the light of Sirius does.",
        "The more people live in a house of this type, the more water is used in it. More people live in number twelve than in number fourteen, so more water is used in number twelve than in number fourteen.",
      ],
      t: [
        "A rope of this kind can carry less weight with every year that it has been in use. The blue rope has been in use for more years than the red one, so the blue rope can carry less weight.",
        "With every metre that a diver goes down, the pressure on the ears increases. Yasmin has gone down further than Milo this morning, so the pressure on her ears has been greater than the pressure on his has been.",
      ],
    },
    dilemma: {
      de: "Wenn A, dann C; wenn B, dann D; A oder B trifft zu; also C oder D (gültig)", fam: "beide",
      n: [
        "If Elena takes the train, she will arrive tired; if she takes the plane, she will arrive without her bicycle. She is going to take the train or the plane, so she will arrive tired or without her bicycle.",
        "If the committee chooses the red design, the sponsors will complain. If it chooses the green one, the members will complain. It is going to choose one of the two, so either the sponsors or the members will complain.",
        "If we plant beans in the top field, we shall need poles; if we plant onions there, we shall need more sand. We are going to plant beans or onions there, so we shall need poles or more sand.",
        "If the thief came through the garden, there will be footprints. If he came over the roof, some of the tiles will be broken. He came one way or the other, so there will be footprints or broken tiles.",
      ],
      t: [
        "The painting was sold either in Paris or in London. Dealers in Paris keep a list of their sales, and dealers in London keep a copy of every bill. So there must be a list or a copy of the bill.",
        "Milan will become either a doctor or a musician. As a doctor he would have to study for years; as a musician he would have to practise every day. So he will have to study for years or practise every day.",
      ],
    },
    anteil: {
      de: "Der Anteil ist in X größer als in Y; also ist auch die Anzahl in X größer als in Y (Fehlschluss: Anteil und Anzahl)", fam: "anteil",
      n: [
        "In the village of Norby one person in three sings in a choir, whereas in the city of Aarhus it is only one person in thirty. So there are more people who sing in a choir in Norby than in Aarhus.",
        "Of the readers of a small poetry magazine, eighty per cent are women; of the readers of the daily newspaper, only half are. So the poetry magazine has more women among its readers than the daily newspaper has.",
        "At the night school nine candidates out of ten pass the examination, whereas at the university only six out of ten do so. So more candidates pass the examination at the night school than at the university each year.",
        "A quarter of the trains on the island line are late, but only a tenth of the trains on the main line. So there are more late trains on the island line than there are on the main line.",
      ],
      t: [
        "Almost every visitor to the little maritime museum buys a postcard, whereas in the National Gallery only a few of the visitors do so. The maritime museum, then, sells its postcards to more visitors than the National Gallery does.",
        "Left-handed people are more common among surgeons than among bus drivers: the share is almost twice as high. There must therefore be more left-handed surgeons in the country than there are left-handed bus drivers.",
      ],
    },
  });

  // ================================================================ Problem Solving: helpers
  const LABEL = { relevant: "Relevant Selection", procedures: "Finding Procedures", similarity: "Identifying Similarity" };
  const money = (p) => { const r = Math.round(p); return r > 0 && r < 100 ? r + "p" : "£" + (r % 100 ? (r / 100).toFixed(2) : String(r / 100)); };
  const clock = (t) => { const m = ((Math.round(t) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  const dur = (m) => (m < 60 ? m + " minutes" : Math.floor(m / 60) + (m < 120 ? " hour" : " hours") + (m % 60 ? " " + (m % 60) + " minutes" : ""));
  const durDe = (m) => (m < 60 ? m + " min" : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : ""));
  const de = (x) => String(Math.round(x * 1000) / 1000).replace(".", ",");
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const uniq = (a) => a.filter((x, i) => a.indexOf(x) === i);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const NUMW = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  /** Rows and columns change places: five flats with ten features fit a phone only as five columns. */
  const turned = (head, rows) => table([head[0]].concat(rows.map((r) => r[0])), head.slice(1).map((h, i) => [h].concat(rows.map((r) => r[i + 1]))));
  const table = (head, rows) => "| " + head.join(" | ") + " |\n|" + head.map(() => "---").join("|") + "|\n" + rows.map((r) => "| " + r.join(" | ") + " |").join("\n");
  const list = (a, w) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " " + (w || "and") + " " + a[a.length - 1]);
  const PEOPLE = [["Asha", "she", "her"], ["Ben", "he", "his"], ["Carla", "she", "her"], ["Dev", "he", "his"], ["Elif", "she", "her"], ["Finn", "he", "his"], ["Grace", "she", "her"], ["Hugo", "he", "his"], ["Ines", "she", "her"], ["Jonas", "he", "his"], ["Kemi", "she", "her"], ["Leo", "he", "his"], ["Maya", "she", "her"], ["Omar", "he", "his"], ["Priya", "she", "her"], ["Sami", "he", "his"]];
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map((r) => [x].concat(r))));
  const subsets = (n) => Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => i).filter((i) => (m >> i) & 1));
  /** All ways of dividing the things 0 .. n-1 into groups. */
  const groupings = (n) => {
    const out = [], a = [];
    const go = (i) => {
      if (i === n) { out.push(a.map((x) => x.slice())); return; }
      for (let k = 0; k < a.length; k++) { a[k].push(i); go(i + 1); a[k].pop(); }
      a.push([i]); go(i + 1); a.pop();
    };
    go(0);
    return out;
  };

  /** Options with numbers in ascending order: the right value, the mistakes that suggest themselves, then neighbours.
      The rank of the right value is drawn first, so that its place gives nothing away; the first trap is always among the options. */
  function num(type, md, right, traps, fmt, step, explain, G, extra) {
    const o = Object.assign({ min: 1 }, extra && extra.range);
    const ok = (v) => typeof v === "number" && isFinite(v) && v >= o.min && (o.max == null || v <= o.max) && Math.abs(v - Math.round(v)) < 1e-9 && fmt(v) !== fmt(right);
    const t = uniq(traps.map((v) => Math.round(v * 1000) / 1000)).filter(ok);
    const side = (low) => {
      const own = t.filter((v) => (low ? v < right : v > right)), first = own.filter((v) => v === t[0] || v === t[1]);
      const more = G.shuffle(own.filter((v) => !first.includes(v))), near = [];
      for (let k = 1; k < 9; k++) near.push(right + (low ? -k : k) * step);
      const l = [];
      for (const v of first.concat(more, G.shuffle(near.slice(0, 4)), near.slice(4))) if (ok(v) && !l.some((w) => fmt(w) === fmt(v))) l.push(v);
      return l;
    };
    const lower = side(true), upper = side(false);
    const from = t.length && t[0] < right ? 1 : 0, to = t.length && t[0] > right ? 3 : 4, ranks = [];
    for (let r = from; r <= to; r++) if (lower.length >= r && upper.length >= 4 - r) ranks.push(r);
    if (!ranks.length) return null;
    const rank = G.pick(ranks), all = [right].concat(lower.slice(0, rank), upper.slice(0, 4 - rank)).sort((a, b) => a - b);
    const x = Object.assign({}, extra); delete x.range;
    return Object.assign({ type: "choice", lang: "en", label: LABEL[type], md, shuffle: false, options: all.map((v) => ({ md: fmt(v), correct: v === right })), explain }, x);
  }
  /** Options as words or drawings: strings or { md, svg?, why? }, the first one is right. */
  function pickOne(type, md, right, wrong, explain, extra) {
    const s = (x) => (typeof x === "string" ? { md: x } : x);
    const l = [Object.assign({ correct: true }, s(right))].concat(wrong.map(s));
    if (l.length !== 5 || new Set(l.map((x) => x.md)).size !== 5) return null;
    return Object.assign({ type: "choice", lang: "en", label: LABEL[type], md, options: l, explain }, extra || {});
  }
  const inOrder = (type, md, names, right, explain, extra) => Object.assign({ type: "choice", lang: "en", label: LABEL[type], md, shuffle: false, options: names.map((n) => ({ md: n, correct: n === right })), explain }, extra || {});

  const svg = (w, h, body, width, label) => '<svg viewBox="0 0 ' + w + " " + h + '" style="display:block;width:100%;max-width:' + (width || w) + 'px;height:auto;margin:4px auto" role="img" aria-label="' + (label || "") + '">' + body + "</svg>";
  const line = (x1, y1, x2, y2, o) => '<line x1="' + (+x1).toFixed(1) + '" y1="' + (+y1).toFixed(1) + '" x2="' + (+x2).toFixed(1) + '" y2="' + (+y2).toFixed(1) + '" stroke="currentColor" ' + (o || 'stroke-width="1.2"') + "/>";
  const word = (x, y, s, o) => '<text x="' + (+x).toFixed(1) + '" y="' + (+y).toFixed(1) + '" fill="currentColor" ' + (o || 'font-size="11" text-anchor="middle"') + ">" + s + "</text>";

  // ================================================================ Relevant Selection
  /** Two flights with a change, all times local: the shortest journey that keeps to the conditions. */
  function fluege(level, G) {
    const Z = { London: 0, Athens: 120, Istanbul: 180, Doha: 180, Dubai: 240, Singapore: 480, Tokyo: 540 };
    const D1 = { Athens: 220, Istanbul: 235, Doha: 400, Dubai: 420 }, D2 = { Singapore: { Athens: 660, Istanbul: 635, Doha: 465, Dubai: 440 }, Tokyo: { Athens: 710, Istanbul: 670, Doha: 600, Dubai: 580 } };
    const goal = G.pick(["Singapore", "Tokyo"]), hard = level >= 4, top = level >= 5;
    const hubs = G.pickN(["Athens", "Istanbul", "Doha", "Dubai"], hard ? 3 : 4), M = hard ? G.pick([60, 75, 90]) : 0;
    const at = (t, city) => { const l = t + Z[city]; return clock(l) + (l >= 1440 ? " (+1)" : ""); };
    const trips = [];
    const legs = hubs.map((h) => {
      const dep = 5 * G.int(84, 225), d1 = D1[h] + 5 * G.int(-3, 5), arr = dep + d1, g1 = hard ? 5 * G.int(6, 24) : 5 * G.int(14, 55), p = 10 * G.int(12, 34);
      const on = (hard ? [g1, g1 + 5 * G.int(12, 46)] : [g1]).map((gap) => { const d2 = D2[goal][h] + 5 * G.int(-4, 7); return { h, gap, d2, dep: arr + gap, arr: arr + gap + d2, p: 10 * G.int(24, 52) }; });
      on.forEach((x) => trips.push({ h, a: dep, b: x, gap: x.gap, total: x.arr - dep, cost: p + x.p }));
      return { h, dep, arr, p, on };
    });
    if (trips.some((x) => x.b.arr + Z[goal] >= 2880)) return null;
    const T0 = top ? 30 * G.int(18, 28) : 0, B = top ? 10 * G.int(48, 76) : 1e9;
    trips.forEach((x) => { x.bad = [x.gap < M ? "Umsteigezeit nur " + x.gap + " min" : "", x.a < T0 ? "Abflug zu früh" : "", x.cost > B ? "£" + x.cost + " zu teuer" : ""].filter(Boolean); });
    const ok = trips.filter((x) => !x.bad.length).sort((x, y) => x.total - y.total);
    if (ok.length < 2 || ok[1].total - ok[0].total < 10) return null;
    const best = ok[0], quicker = trips.filter((x) => x.total < best.total);
    if (hard && !quicker.some((x) => x.gap < M)) return null;
    if (top && (uniq(quicker.flatMap((x) => (x.bad.length === 1 ? [x.bad[0].slice(0, 3)] : []))).length < 2 || best.a < T0)) return null;
    const [n, she] = G.pick(PEOPLE), dz = Z[goal], DE = { Athens: "Athen", Singapore: "Singapur", Tokyo: "Tokio" }, ort = (c) => DE[c] || c;
    const zones = "When it is 12:00 in London, it is " + list(uniq(hubs.concat(goal)).sort((a, b) => Z[a] - Z[b]).map((c) => clock(720 + Z[c]) + " in " + c)) + ".";
    const data = hard
      ? table(["From London to", "Leaves", "Arrives"].concat(top ? ["Price"] : []), legs.map((l) => [l.h, at(l.dep, "London"), at(l.arr, l.h)].concat(top ? ["£" + l.p] : []))) + "\n\n" +
        table(["To " + goal + " from", "Leaves", "Arrives"].concat(top ? ["Price"] : []), legs.flatMap((l) => l.on.map((x) => [l.h, at(x.dep, l.h), at(x.arr, goal)].concat(top ? ["£" + x.p] : []))))
      : table(["Change at", "Leaves London", "Arrives there", "Leaves again", "Arrives in " + goal, "Price"], legs.map((l) => [l.h, at(l.dep, "London"), at(l.arr, l.h), at(l.on[0].dep, l.h), at(l.on[0].arr, goal), "£" + (l.p + l.on[0].p)]));
    const md = n + " wants to fly from London to " + goal + ". There are no direct flights left, so " + she + " has to change planes once. All times in the " + (hard ? "tables" : "table") + " are local times; (+1) means that the time is on the following day. " + zones + "\n\n" + data + "\n\n" +
      (hard ? "The airlines allow a change of planes only if there are at least " + M + " minutes between the two flights. " : "") + (top ? cap(she) + " cannot leave London before " + clock(T0) + " and does not want to spend more than £" + B + " on the two flights together. " : "") +
      "\n\n**What is the shortest possible time between leaving London and arriving in " + goal + "?**";
    const show = (x) => "über " + ort(x.h) + " (" + at(x.a, "London") + " ab, " + at(x.b.arr, goal) + " an): " + durDe(x.total) + (x.bad.length ? ", scheidet aus (" + x.bad.join(", ") + ")" : "");
    return num("relevant", md, best.total, [best.total + dz].concat(quicker.map((x) => x.total), [best.total - best.gap, best.total + dz - Z[best.h]], ok.slice(1).map((x) => x.total)), dur, 10,
      "Nur Abflug und Ankunft zählen, umgerechnet auf **dieselbe Uhr**: Von der Ortszeit in " + ort(goal) + " gehen " + dz / 60 + " Stunden ab. Die Reisen der Länge nach: " + trips.slice().sort((x, y) => x.total - y.total).map(show).join("; ") + ". Am kürzesten: **" + durDe(best.total) + "**. Wer die Zeitverschiebung vergisst, kommt auf " + durDe(best.total + dz) + ".", G, { range: { min: 300 } });
  }

  /** Single tickets and passes that cover several sights: the cheapest combination. */
  function paesse(level, G) {
    const S = ["Castle", "Cathedral tower", "Maritime Museum", "Glass House", "Art Gallery", "Old Mint"], P = ["Harbour Pass", "Old Town Pass", "City Card"];
    const hard = level >= 4, top = level >= 5;
    const A = S.map(() => 50 * G.int(8, 26)), C = A.map((a) => 50 * Math.round(a / 100));
    const cover = [G.int(2, 3), 3, 4].map((k) => G.pickN([0, 1, 2, 3, 4, 5], k).sort());
    if (new Set(cover.map(String)).size < 3) return null;
    const pA = cover.map((c) => 50 * Math.round((sum(c.map((i) => A[i])) * G.pick([0.62, 0.68, 0.74, 0.8])) / 50)), pC = pA.map((p) => 50 * Math.round(p / 100));
    const want = G.pickN([0, 1, 2, 3, 4, 5], hard ? 5 : 4).sort();
    // the cheapest way for one person to see the sights s; every pass at most once
    const one = (s, single, pass) => {
      let b = null;
      for (const q of subsets(3)) {
        const rest = s.filter((i) => !q.some((k) => cover[k].includes(i))), v = sum(q.map((k) => pass[k])) + sum(rest.map((i) => single[i]));
        if (!b || v < b.v) b = { v, q, rest };
      }
      return b;
    };
    const say = (b) => b.q.map((k) => P[k]).concat(b.rest.map((i) => S[i] + " einzeln")).join(" + ") + " = " + money(b.v);
    const plain = sum(want.map((i) => A[i])) + (hard ? sum(want.map((i) => C[i])) : 0);
    let right, how, free = null;
    if (!top) {
      const a = one(want, A, pA), c = one(want, C, pC);
      if (!a.q.length || !a.rest.length) return null;
      right = a.v + (hard ? c.v : 0); how = hard ? "Erwachsene: " + say(a) + "; Kind: " + say(c) : "**" + say(a) + "**";
      free = { a: a.v, big: Math.min(...[0, 1, 2].map((k) => pA[k] + sum(want.filter((i) => !cover[k].includes(i)).map((i) => A[i])))) };
      if (hard && a.q.length < 2 && String(a.q) === String(c.q)) return null;
    } else {
      const shut = want.find((i) => cover.filter((c) => c.includes(i)).length >= 2);
      if (shut == null) return null;
      let b = null, second = null;
      for (let m = 0; m < 32; m++) {
        const sa = want.filter((_, k) => !((m >> k) & 1)), su = want.filter((_, k) => (m >> k) & 1);
        if (sa.length > 3 || su.length > 3 || su.includes(shut)) continue;
        const x = [one(sa, A, pA), one(sa, C, pC), one(su, A, pA), one(su, C, pC)], v = sum(x.map((y) => y.v));
        if (!b || v < b.v) { second = b; b = { v, x, sa, su }; } else if (!second || v < second.v) second = { v };
      }
      const whole = one(want, A, pA).v + one(want, C, pC).v;
      if (!b || b.v === whole || !b.x.some((y) => y.q.length) || b.v === plain) return null;
      right = b.v; free = { a: whole, big: null, shut };
      how = "Samstag " + b.sa.map((i) => S[i]).join(", ") + " (Erwachsene: " + say(b.x[0]) + "; Kind: " + say(b.x[1]) + "), Sonntag " + b.su.map((i) => S[i]).join(", ") + " (Erwachsene: " + say(b.x[2]) + "; Kind: " + say(b.x[3]) + ")";
    }
    if (right >= plain) return null;
    const [n, she, her] = G.pick(PEOPLE), kid = she === "she" ? "son" : "daughter";
    const rows = S.map((s, i) => [s, money(A[i])].concat(hard ? [money(C[i])] : [], cover.map((c) => (c.includes(i) ? "included" : "–")))).concat([["**Price of the pass**", ""].concat(hard ? [""] : [], pA.map((p, k) => (hard ? "adult " + money(p) + ", child " + money(pC[k]) : money(p))))]);
    const md = "A town offers single tickets for its six sights and three passes, each of which gives its holder free entry to some of them:\n\n" + table(["", hard ? "Adult" : "Single ticket"].concat(hard ? ["Child"] : [], P), rows) + "\n\n" +
      n + (hard ? " and " + her + " eight-year-old " + kid + " want" : " wants") + " to see the " + list(want.map((i) => S[i])) + ". " +
      (top ? "They are going to be in the town on Saturday and Sunday and can manage at most three sights a day. The " + S[free.shut] + " is closed on Sundays, and a pass is valid only on the day on which it is bought. " : "The passes are valid for the whole weekend. ") +
      (hard ? "The two of them stay together all the time, but they need not have the same kind of ticket." : cap(she) + " may combine passes and single tickets in any way.") + "\n\n**What is the least that " + (hard ? "they" : she) + " will have to pay?**";
    return num("relevant", md, right, [plain, free.a, free.big, right + (hard ? pC[0] : 50 * Math.round(pA[0] / 150))].filter((v) => v != null && v !== right), money, 50,
      "Zuerst streichen, was niemand sehen will, dann jede Kombination aus Pässen und Einzelkarten vergleichen. Lauter Einzelkarten kosten " + money(plain) + ". " + (top ? "Ohne die Bedingungen zu den Tagen ginge es für " + money(free.a) + ", aber ein Pass gilt nur an **einem** Tag. " : "") + "Am günstigsten: " + how + (hard ? ", zusammen" : "") + (hard ? " **" + money(right) + "**." : "."), G);
  }

  /** Two bar charts, one above the other. */
  function zweiCharts(labels, v, p, t1, t2) {
    const W = 320, H = 96, n = labels.length, slot = (W - 16) / n;
    const part = (d, y0, t, fill, unit) => {
      const max = Math.max(...d);
      return word(8, y0 + 12, t, 'font-size="11.5" font-weight="600"') + d.map((x, i) => {
        const h = (H * x) / max, cx = 8 + slot * (i + 0.5), y = y0 + 32 + H - h;
        return '<rect x="' + (cx - 14).toFixed(1) + '" y="' + y.toFixed(1) + '" width="28" height="' + h.toFixed(1) + '" rx="2" style="fill:' + fill + '"/>' + word(cx, y - 4, x + unit) + word(cx, y0 + 46 + H, labels[i]);
      }).join("") + line(4, y0 + 32 + H, W - 4, y0 + 32 + H);
    };
    return svg(W, 2 * (H + 58), part(v, 0, t1, "var(--accent)", "") + part(p, H + 58, t2, "var(--orange)", "%"), 360, t1 + ": " + labels.map((l, i) => l + " " + v[i]).join(", ") + "; " + t2 + ": " + labels.map((l, i) => l + " " + p[i] + "%").join(", "));
  }
  function zweidiagramme(level, G) {
    const X = G.pick([
      { shop: "A garden centre", one: "month", labels: ["March", "April", "May", "June", "July"], t1: "Visitors", who: "visitors", did: "bought something" },
      { shop: "A museum with five branches", one: "branch", labels: ["North", "South", "East", "West", "Port"], t1: "Visitors per day", who: "visitors", did: "bought something in the museum shop" },
      { shop: "A bicycle shop", one: "day", labels: ["Tue", "Wed", "Thu", "Fri", "Sat"], t1: "People who came in", who: "people who came in", did: "bought something" },
    ]);
    const n = X.labels.map(() => 20 * G.int(6, 30)), p = X.labels.map(() => 5 * G.int(3, 14)), b = n.map((x, i) => (x * p[i]) / 100);
    if (new Set(n).size < 5 || new Set(p).size < 5 || !b.every(Number.isInteger)) return null;
    const rank = (a) => a.map((x, i) => i).sort((i, j) => a[j] - a[i]);
    const rb = rank(b), t2 = "Share who bought something", at = { month: "In which month", branch: "At which branch", day: "On which day" }[X.one];
    const pic = { svg: zweiCharts(X.labels, n, p, X.t1, t2) };
    const intro = X.shop + " has counted its visitors and has also recorded how many of them " + X.did + ". The upper chart shows the number of " + X.who + " for five " + { month: "months", branch: "branches", day: "days" }[X.one] + ", the lower chart the percentage of these who " + X.did + ". ";
    const all = X.labels.map((l, i) => l + " " + n[i] + " × " + p[i] + " % = " + b[i]).join("; ");
    if (level < 4) {
      const k = rb[0];
      if (b[k] - b[rb[1]] < 0.07 * b[k] || k === rank(n)[0] || k === rank(p)[0]) return null;
      return inOrder("relevant", intro + "Prices were the same throughout, and nobody was counted twice.\n\n**" + at + " did the largest number of people buy something?**", X.labels, X.labels[k],
        "Weder der höchste Balken oben (" + X.labels[rank(n)[0]] + ") noch der höchste unten (" + X.labels[rank(p)[0]] + ") entscheidet, sondern das **Produkt**: " + all + ". Am größten ist es bei **" + X.labels[k] + "**.", pic);
    }
    if (level < 5) {
      const lo = rb[4], hi = rb[0], right = b[hi] - b[lo], N = Math.max(...n), P = Math.max(...p);
      if (hi === rank(n)[0] || lo === rank(n)[4] || right < 20) return null;
      return num("relevant", intro + "The manager compares the " + X.one + " with the largest number of buyers with the " + X.one + " with the smallest number of buyers.\n\n**By how many buyers do the two differ?**", right,
        [Math.round((N * p[n.indexOf(N)]) / 100) - b[lo], b[hi] - b[rb[3]], (N * P) / 100 - b[lo], b[hi] - (Math.min(...n) * p[n.indexOf(Math.min(...n))]) / 100, N - Math.min(...n), b[hi] - b[rb[1]]], String, 4,
        "Käufer je Balkenpaar: " + all + ". Am meisten sind es bei " + X.labels[hi] + ", am wenigsten bei " + X.labels[lo] + ": " + b[hi] + " − " + b[lo] + " = **" + right + "**. Die höchsten und niedrigsten Balken eines einzelnen Diagramms führen in die Irre.", G, pic);
    }
    const s = X.labels.map(() => 100 * G.int(6, 24)), back = G.int(0, 4), q = G.pick([10, 20, 25]);
    const gross = b.map((x, i) => x * s[i]), net = gross.map((x, i) => (i === back ? (x * (100 - q)) / 100 : x)), rg = rank(gross), rn = rank(net), right = net[rn[0]] - net[rn[1]];
    if (!net.every((x) => Number.isInteger(x) && x % 100 === 0) || rg[0] !== back || rn[0] === back || rn[0] === rb[0] || right < 2000 || right > 0.5 * net[rn[0]]) return null;
    const md = intro + "The table shows how much each buyer spent on average:\n\n" + table(X.labels, [s.map(money)]) + "\n\nAfter a fault had been discovered in some of the goods, " + q + "% of the money taken " + { month: "in " + X.labels[back], branch: "at " + X.labels[back], day: "on " + X.labels[back] }[X.one] + " had to be paid back. Nothing was paid back for the other " + { month: "months", branch: "branches", day: "days" }[X.one] + ".\n\n**After this, by how much did the best " + X.one + "'s takings exceed those of the second best?**";
    return num("relevant", md, right, [gross[rg[0]] - gross[rg[1]], net[rn[0]] - net[rn[2]], Math.abs(gross[rb[0]] - gross[rb[1]]), gross[rg[0]] - net[rn[0]], gross[back] - net[back], (n[rn[0]] * s[rn[0]] - n[rn[1]] * s[rn[1]]) / 1].map(Math.abs), money, 1000,
      "Drei Angaben multiplizieren: Personen × Anteil × Ausgabe. " + X.labels.map((l, i) => l + " " + b[i] + " × " + money(s[i]) + " = " + money(gross[i])).join("; ") + ". Bei " + X.labels[back] + " gehen " + q + " % zurück, es bleiben " + money(net[back]) + "; damit ist es nicht mehr an der Spitze. " + X.labels[rn[0]] + " vor " + X.labels[rn[1]] + ": " + money(net[rn[0]]) + " − " + money(net[rn[1]]) + " = **" + money(right) + "**.", G, pic);
  }

  /** How much paint, and which tins are cheapest? */
  function farbe(level, G) {
    const L = G.pick([4, 4.5, 5, 5.5, 6, 6.5]), W = G.pick([3, 3.5, 4, 4.5]), H = 2.5, win = G.int(1, 3), c = G.pick([8, 10, 12]), hard = level >= 4, top = level >= 5;
    const walls = 2 * (L + W) * H, area = walls - win * 1.5 - 2, coats = hard ? 2 : 1, need = (area * coats) / c;
    const T = [[1, 100 * G.int(9, 13)]]; T.push([2.5, 50 * Math.round((T[0][1] * 2.5 * G.pick([0.76, 0.82, 0.88])) / 50)], [5, 50 * Math.round((T[0][1] * 5 * G.pick([0.62, 0.68, 0.72])) / 50)]);
    const half = (k, p) => p * (top ? Math.ceil(k / 2) + Math.floor(k / 2) / 2 : k);
    const buy = (v, f) => { let b = null; for (let x = 0; x <= 5; x++) for (let y = 0; y <= 6; y++) for (let z = 0; z <= 12; z++) { if (5 * x + 2.5 * y + z < v - 1e-9) continue; const q = f(x, T[2][1]) + f(y, T[1][1]) + f(z, T[0][1]); if (!b || q < b.q - 1e-9) b = { q, x, y, z, v: 5 * x + 2.5 * y + z }; } return b; };
    if (Math.abs(need * 2 - Math.round(need * 2)) < 0.05) return null; // no case that depends on the last drop
    const full = (k, p) => k * p, best = buy(need, half), ceil = L * W, cl = ceil / c, white = 50 * G.int(38, 52), tinsW = Math.ceil(cl / 2.5 - 1e-9);
    if (top && Math.abs(cl / 2.5 - Math.round(cl / 2.5)) < 0.04) return null;
    const extra = top ? tinsW * white : 0, right = best.q + extra;
    const S = { noWin: buy((walls * coats) / c, half).q + extra, single: hard ? buy(area / c, half).q + extra : null, dear: buy(need, full).q + extra, noCeil: best.q };
    if (S.noWin === right || (hard && S.single === right) || !Number.isInteger(right)) return null;
    if (top && (S.dear === right || best.x + best.y + best.z === buy(need, full).x + buy(need, full).y + buy(need, full).z)) return null;
    const m = (x) => String(x) + " m", say = (b) => [[b.x, "5"], [b.y, "2,5"], [b.z, "1"]].filter(([k]) => k).map(([k, l]) => k + " × " + l + " l").join(" + ");
    const [n, she, her] = G.pick(PEOPLE);
    const md = n + " is going to paint the four walls of " + her + " room. The room is " + m(L) + " long, " + m(W) + " wide and 2.5 m high. It has " + (win === 1 ? "one window" : NUMW[win] + " windows") + ", " + (win === 1 ? "" : "each ") + "1.5 m wide and 1 m high, and a door that is 1 m wide and 2 m high; " + (win === 1 ? "the window and the door" : "the windows and the door") + " are not painted. One litre of paint covers " + c + " square metres once, and " +
      (hard ? "the walls have to be painted twice" : "one coat of paint is enough") + ". The blue paint that " + she + " has chosen is sold in three sizes:\n\n" + table(["Tin", "Price"], T.slice().reverse().map(([l, p]) => [l + (l === 1 ? " litre" : " litres"), money(p)])) + "\n\n" +
      (top ? "This week the shop has an offer on blue paint: for every two tins of the same size, the second costs half. The ceiling is to be painted once in white. White paint covers the same area, is sold only in tins of 2.5 litres at " + money(white) + " and is not part of the offer. " : "The shop does not take back tins that have been opened. ") + cap(she) + " already has brushes, and it does not matter if some paint is left over.\n\n**What is the least that " + she + " has to pay for the paint?**";
    return num("relevant", md, right, [S.noWin, S.dear, S.single, top ? S.noCeil : null, Math.ceil(need / 5) * T[2][1] + extra, Math.ceil(need) * T[0][1] + extra, Math.round(need * T[0][1]) + extra].filter((v) => v != null && v !== right).map((v) => (Number.isInteger(v) ? v : 10 * Math.round(v / 10))), money, 50,
      "Wände: 2 × (" + de(L) + " + " + de(W) + ") × 2,5 = " + de(walls) + " m². Ohne Fenster (" + de(win * 1.5) + " m²) und Tür (2 m²): " + de(area) + " m²" + (hard ? ", zweimal gestrichen " + de(area * 2) + " m²" : "") + ". Das sind " + de(Math.round(need * 100) / 100) + " Liter. Am günstigsten: **" + say(best) + "** für " + (top ? money(best.q) : "**" + money(best.q) + "**.") +
      (top ? " (jede zweite Dose einer Größe zum halben Preis). Decke: " + de(ceil) + " m² = " + de(Math.round(cl * 100) / 100) + " Liter, also " + tinsW + " Dose" + (tinsW > 1 ? "n" : "") + " Weiß für " + money(extra) + ". Zusammen **" + money(right) + "**." : ""), G);
  }

  /** Five flats, several conditions, and costs that are spread over different columns. */
  function wohnung(level, G) {
    const ST = ["Ash Road", "Bell Lane", "Church Street", "Dover Road", "Elm Grove"], hard = level >= 4, top = level >= 5;
    const F = ST.map((s) => ({ s, rent: 10 * G.int(42, 78), heat: 5 * G.int(8, 24), size: G.int(19, 38), walk: G.int(6, 38), pets: G.chance(0.65), floor: G.int(0, 5), lift: G.chance(0.5), fee: 10 * G.pick([0, 0, 9, 12, 18, 24, 30]), furn: G.chance(0.5) }));
    const minSize = G.pick([22, 24, 25]), maxWalk = top ? 99 : G.pick([20, 25, 30]), months = G.pick([6, 8, 9, 10]), bus = 5 * G.int(9, 14), hire = 5 * G.int(9, 16), far = G.pick([15, 20]);
    if (new Set(F.map((f) => f.rent)).size < 5) return null;
    F.forEach((f) => {
      f.bad = [f.size < minSize ? "zu klein" : "", !f.pets && hard ? "kein Hund erlaubt" : "", !hard && f.walk > maxWalk ? "zu weit" : "", hard && !top && f.walk > maxWalk ? "zu weit" : "", top && f.floor > 2 && !f.lift ? f.floor + ". Stock ohne Aufzug" : ""].filter(Boolean);
      f.month = f.rent + f.heat + (top && !f.furn ? hire : 0) + (top && f.walk > far ? bus : 0);
      f.all = hard ? f.month * months + f.fee : f.month;
    });
    const ok = F.filter((f) => !f.bad.length).sort((a, b) => a.all - b.all), out = F.filter((f) => f.bad.length);
    if (ok.length < 2 || !out.some((f) => f.all < ok[0].all) || ok[1].all - ok[0].all < (hard ? 40 : 10)) return null;
    if (ok.slice().sort((a, b) => a.rent - b.rent)[0] === ok[0]) return null; // the lowest rent alone must lead astray
    if (hard && uniq(out.flatMap((f) => f.bad.map((b) => b.replace(/\d/, "")))).length < 2) return null;
    if (top && (ok.length < 3 || ok.slice().sort((a, b) => a.rent + a.heat - b.rent - b.heat)[0] === ok[0])) return null;
    const [n, she, her] = G.pick(PEOPLE), him = she === "she" ? "her" : "him", yn = (b) => (b ? "yes" : "no");
    const head = ["Flat", "Rent per month", "Heating per month", "Size (m²)", "Walk to the university"].concat(hard ? ["Agency fee (once)", "Pets allowed"] : ["Floor"], top ? ["Floor", "Lift", "Furnished"] : []);
    const rows = F.map((f) => [f.s, "£" + f.rent, "£" + f.heat, f.size, f.walk + " min"].concat(hard ? ["£" + f.fee, yn(f.pets)] : [f.floor], top ? [f.floor, yn(f.lift), yn(f.furn)] : []));
    const cond = ["The flat must have at least " + minSize + " square metres"].concat(top ? [] : ["the walk to the university must not take more than " + maxWalk + " minutes"], hard ? ["pets must be allowed"] : [], top ? ["it must not be above the second floor unless there is a lift"] : []);
    const md = n + (hard ? ", who has a dog," : "") + " is looking for a flat for " + (hard ? "the " + months + " months that " + her + " course will last" : "the next academic year") + ". " + list(cond) + ". " +
      (top ? "If the flat is not furnished, " + she + " will hire furniture for £" + hire + " a month. If the walk to the university takes more than " + far + " minutes, " + she + " will buy a bus ticket for £" + bus + " a month. " : "") + "These five flats are on offer:\n\n" + turned(head, rows) +
      "\n\nA deposit of one month's rent has to be paid for each of the flats; it is given back at the end.\n\n**Which of the flats that suit " + him + " will cost " + him + " least" + (hard ? " over the " + months + " months" : " each month") + "?**";
    return inOrder("relevant", md, ST, ok[0].s,
      "Zuerst aussortieren: " + out.map((f) => f.s + " (" + f.bad.join(", ") + ")").join(", ") + ". Von den übrigen zählen alle Kosten" + (hard ? " über " + months + " Monate samt Gebühr" : " im Monat") + ": " + ok.map((f) => f.s + " " + (hard ? months + " × £" + f.month + (f.fee ? " + £" + f.fee : "") + " = £" + f.all : "£" + f.rent + " + £" + f.heat + " = £" + f.all)).join("; ") + "." + (top ? " Darin stecken Möbel (£" + hire + ") und Busticket (£" + bus + "), wo sie nötig sind." : "") + " Am günstigsten ist **" + ok[0].s + "**; die Kaution kommt zurück.");
  }

  /** Several things to be sent: which of them share a parcel? */
  function pakete(level, G) {
    const hard = level >= 4, top = level >= 5, k = top ? 5 : hard ? 4 : 3;
    const N = G.pickN(["a dictionary", "a pair of boots", "an iron pan", "a teapot", "a board game", "a table lamp", "a glass bowl", "a winter coat"], k).map((n) => ({ n, w: 100 * G.int(4, 33) }));
    const the = (x) => x.n.replace(/^an? /, "the "), kg = (g) => (g / 1000).toFixed(1) + " kg";
    const band = [[1000, 10 * G.int(30, 38)], [2000, 10 * G.int(44, 56)], [5000, 10 * G.int(76, 98)], [10000, 10 * G.int(125, 165)]], box = top ? 100 * G.pick([2, 3]) : 0, card = top ? 10 * G.int(5, 9) : 0;
    const price = (w) => { const b = band.find(([m]) => w <= m); return b ? b[1] : null; };
    const apart = hard ? [G.pickN([0, 1, 2, 3], 2)] : []; if (top) apart.push([4, G.int(0, 3)]);
    if (top && apart[1].includes(apart[0][0]) && apart[1].includes(apart[0][1])) return null;
    const max = top ? 5000 : 10000;
    const all = groupings(k).map((g) => {
      const w = g.map((x) => sum(x.map((i) => N[i].w)) + box), c = w.map((x) => (x <= max ? price(x) : null));
      return { g, w, c, ok: c.every((x) => x != null) && !apart.some(([a, b]) => g.some((x) => x.includes(a) && x.includes(b))), cost: c.some((x) => x == null) ? Infinity : sum(c) + g.length * card };
    });
    const good = all.filter((x) => x.ok).sort((x, y) => x.cost - y.cost), best = good[0];
    if (!best || best.g.length === 1 || best.g.length === k || (good[1] && good[1].cost === best.cost)) return null;
    const free = Math.min(...all.map((x) => x.cost)), each = sum(N.map((x) => price(x.w + box))) + k * card;
    if (hard && free === best.cost) return null;
    if (top) { const wrong = groupings(k).filter((g) => !apart.some(([a, b]) => g.some((x) => x.includes(a) && x.includes(b)))).map((g) => { const c = g.map((x) => price(sum(x.map((i) => N[i].w)))); return c.some((x) => x == null) ? Infinity : sum(c) + g.length * card; }); if (Math.min(...wrong) === best.cost) return null; }
    const one = price(sum(N.map((x) => x.w)) + box), [n, she, her] = G.pick(PEOPLE);
    const lim = band.filter(([m]) => m <= max);
    const md = n + " wants to send some things to " + her + " sister in Ireland: " + list(N.map((x) => x.n + " (" + kg(x.w) + ")")) + ". " + cap(she) + " may put several of them into the same parcel. The post office charges by weight:\n\n" + table(["Weight of the parcel", "Price"], lim.map(([m, p]) => ["up to " + m / 1000 + " kg", money(p)])) +
      "\n\nHeavier parcels are not accepted. " + (top ? "For each parcel " + she + " has to buy a cardboard box, which costs " + money(card) + " and weighs " + box + " g; this is part of the weight of the parcel. " : "The paper in which " + she + " wraps the things is so light that it does not matter. ") +
      (hard ? cap(apart.map(([a, b]) => the(N[a]) + " must not travel in the same parcel as " + the(N[b])).join(", and ")) + ". " : "") + "\n\n**What is the least that " + she + " has to pay" + (top ? ", including the boxes" : "") + "?**";
    const show = (x) => x.g.map((q, i) => q.map((j) => the(N[j]).replace("the ", "")).join(" + ") + " (" + de(x.w[i] / 1000) + " kg)").join(" | ");
    return num("relevant", md, best.cost, [hard ? free : one, each, one == null ? null : one + card, good[1] && good[1].cost, good[2] && good[2].cost, best.cost + card].filter((v) => v != null && isFinite(v) && v !== best.cost), money, 20,
      "Vergleiche die Aufteilungen: Zwei leichte Pakete können billiger sein als ein schweres, weil jede Preisstufe erst mit dem nächsten Kilo springt. " + (top ? "Zu jedem Paket kommen " + box + " g und " + money(card) + " für den Karton. " : "") + "Alles einzeln kostet " + money(each) + (one != null && !hard ? ", alles zusammen " + money(one) : "") + ". " + (hard ? "Billiger ginge es nur mit einer verbotenen Zusammenstellung oder einem zu schweren Paket. " : "") + "Am günstigsten: **" + show(best) + "**, zusammen **" + money(best.cost) + "**.", G);
  }

  /** A recipe, a cupboard with other units, and the ingredient that runs out first. */
  function zutaten(level, G) {
    const I = ["flour", "butter", "sugar", "milk", "eggs"], hard = level >= 4, top = level >= 5;
    const A = [20 * G.int(9, 16), 10 * G.int(6, 13), 10 * G.int(4, 11), 10 * G.int(8, 20), G.int(1, 3)], per = G.pick([10, 12]), B = [20 * G.int(6, 14), 10 * G.int(8, 18), 10 * G.int(8, 16), 10 * G.int(3, 9), G.int(1, 2)], per2 = G.pick([15, 16, 18]);
    const have = [250 * G.int(5, 10), 250 * G.int(2, 4), 50 * G.int(8, 18), 100 * G.int(6, 14), G.pick([6, 8, 10, 12])];
    const fit = (a, b, h) => I.every((_, i) => a * A[i] + b * B[i] <= h[i]);
    const most = (h) => { let k = 0; while (fit(k + 1, 0, h)) k++; return k; };
    const show = (i, v) => (i === 4 ? v + (v === 1 ? " egg" : " eggs") : i === 3 ? (v >= 1000 ? v / 1000 + (v === 1000 ? " litre" : " litres") : v + " ml") + " of milk" : v + " g of " + I[i]);
    const kg = (i, v) => (i === 4 ? v + " eggs" : i === 3 ? v / 1000 + (v === 1000 ? " litre" : " litres") + " of milk" : i === 1 ? v / 250 + " packets of butter (250 g each)" : v / 1000 + " kg of " + I[i]);
    const D = ["Mehl", "Butter", "Zucker", "Milch", "Eier"], [n, she, her] = G.pick(PEOPLE);
    if (!top) {
      const keep = [0, 0, 0, hard ? 100 * G.int(1, 3) : 0, hard ? G.int(1, 3) : 0], h = have.map((x, i) => x - keep[i]), k = most(h), lim = I.map((_, i) => Math.floor(h[i] / A[i])), short = lim.indexOf(k);
      if (k < 2 || lim.filter((x) => x === k).length > 1 || (hard && most(have) === k)) return null;
      const vor = I.map((_, i) => h[i] / A[i]), next = lim.slice().sort((x, y) => x - y)[1];
      const md = "For " + per + " scones a recipe needs " + list(I.map((_, i) => show(i, A[i]))) + ". In " + her + " kitchen " + n + " has " + list(I.map((_, i) => kg(i, have[i]))) + ". The oven has room for " + 2 * per + " scones at a time, and a tray takes " + G.pick([14, 16, 18]) + " minutes to bake. " +
        (hard ? cap(she) + " has to keep " + show(3, keep[3]) + " for the coffee and " + show(4, keep[4]) + " for breakfast. " : "") + cap(she) + " can make only whole batches of " + per + " scones and does not want to go shopping again.\n\n**What is the largest number of scones that " + she + " can make?**";
      return num("relevant", md, k * per, [hard ? most(have) * per : Math.floor(vor[short] * per), next * per, (k + 1) * per, lim[0] * per, lim[4] * per, Math.floor(vor[short] * per)].filter((v) => v !== k * per), String, per,
        "Rechne für jede Zutat aus, für wie viele **ganze Bleche** sie reicht" + (hard ? " (nach Abzug von Milch und Eiern, die übrig bleiben sollen)" : "") + ": " + D.map((d, i) => d + " " + h[i] + " : " + A[i] + " → " + lim[i]).join("; ") + ". Die knappste Zutat bestimmt das Ergebnis: **" + D[short] + "**, also " + k + " × " + per + " = **" + k * per + "**.", G);
    }
    let best = null, ties = 0; const lines = [];
    for (let a = 1; a <= 12; a++) { let b = 0; while (fit(a, b + 1, have)) b++; if (!fit(a, b, have) || b < 1) break; const v = a * per + b * per2; lines.push(a + " × Scones und " + b + " × Kekse → " + v); if (!best || v > best.v) { best = { a, b, v }; ties = 1; } else if (v === best.v) ties++; }
    if (!best || ties > 1 || lines.length < 2 || best.a === 1 || best.a === lines.length) return null;
    const first = lines[0].split("→ ")[1], last = lines[lines.length - 1].split("→ ")[1];
    const only = Math.max(most(have) * per, (() => { let b = 0; while (fit(0, b + 1, have)) b++; return b * per2; })());
    const md = "For a school fair " + n + " is going to bake scones and biscuits. The table shows what is needed for one batch of each, and what " + she + " has in " + her + " kitchen:\n\n" + table(["", "Batch of " + per + " scones", "Batch of " + per2 + " biscuits", "In the kitchen"], I.map((x, i) => [x, i === 4 ? A[i] : A[i] + (i === 3 ? " ml" : " g"), i === 4 ? B[i] : B[i] + (i === 3 ? " ml" : " g"), i === 4 ? have[i] : i === 3 ? have[i] / 1000 + (have[i] === 1000 ? " litre" : " litres") : i === 1 ? have[i] / 250 + " packets of 250 g" : have[i] / 1000 + " kg"])) +
      "\n\n" + cap(she) + " can make only whole batches, wants to make at least one batch of each kind and does not want to go shopping again.\n\n**What is the largest number of scones and biscuits, counted together, that " + she + " can make?**";
    return num("relevant", md, best.v, [+last, +first, only, best.v + per, best.v + per2, best.v + per2 - per, best.v - per2 + per].filter((v) => v !== best.v), String, 2,
      "Gehe die Zahl der Scones-Bleche durch und fülle jeweils mit Keksen auf, bis eine Zutat ausgeht: " + lines.join("; ") + ". Das Maximum liegt in der Mitte: **" + best.v + "**. Nur von einer Sorte möglichst viel zu backen, nutzt die Vorräte schlechter.", G);
  }

  // ================================================================ Finding Procedures
  /** Three teams, each plays each: a score from the goals for and against. */
  function tore(level, G) {
    const T = G.pickN(["Ashford", "Barton", "Clifton", "Denby", "Elmsley", "Fenwick"], 3), hard = level >= 4, top = level >= 5;
    const M = [[0, 1], [1, 2], [2, 0]], goal = () => G.pick([0, 0, 1, 1, 1, 2, 2, 3, 4]);
    const real = M.map(() => [goal(), goal()]);
    const stat = (r) => { const s = T.map(() => ({ w: 0, d: 0, l: 0, f: 0, a: 0 })); r.forEach(([x, y], i) => { const [p, q] = M[i]; s[p].f += x; s[p].a += y; s[q].f += y; s[q].a += x; if (x === y) { s[p].d++; s[q].d++; } else { s[x > y ? p : q].w++; s[x > y ? q : p].l++; } }); s.forEach((o) => { o.p = 3 * o.w + o.d; }); return s; };
    const S = stat(real), total = sum(S.map((x) => x.f)), k = G.int(0, 2), [A, B] = M[k];
    if (total < 6 || S.some((x) => x.f + x.a < 2)) return null;
    const gone = top ? { f: G.int(0, 2), a: G.int(0, 2) } : null;
    if (top && gone.f === gone.a) return null;
    // all results that fit the table; hints narrow them further
    const HINT = [
      ["No match ended in a draw.", (r) => r.every(([x, y]) => x !== y), "kein Unentschieden"], ["Each team scored at least one goal in each of its matches.", (r) => r.every(([x, y]) => x && y), "jedes Team traf in jedem Spiel"],
      ["In no match did a team score more than two goals.", (r) => r.every(([x, y]) => x < 3 && y < 3), "nie mehr als zwei Tore eines Teams"], ["The same number of goals was scored in all three matches.", (r) => new Set(r.map(([x, y]) => x + y)).size === 1, "in allen Spielen gleich viele Tore"],
      ["Each of the three teams won one of its matches.", (r) => stat(r).every((s) => s.w === 1), "jedes Team gewann einmal"], ["Exactly one of the three matches ended in a draw.", (r) => r.filter(([x, y]) => x === y).length === 1, "genau ein Unentschieden"],
    ];
    const hint = top ? G.pick(HINT) : null;
    if (hint && !hint[1](real)) return null;
    const known = (s, i, key) => !(top && gone[key] === i);
    const search = (useHint, usePts) => {
      const out = [], b1 = (i, key) => (known(S, i, key) ? S[i][key] : total), top1 = (i, j) => Math.min(b1(i, "f"), b1(j, "a")); // the goals of i against j
      const X = { a: top1(0, 1), b: top1(1, 0), c: top1(1, 2), d: top1(2, 1), e: top1(2, 0), f: top1(0, 2) };
      for (let a = 0; a <= X.a; a++) for (let f = 0; f <= X.f; f++) {
        if (known(S, 0, "f") && a + f !== S[0].f) continue;
        for (let b = 0; b <= X.b; b++) for (let e = 0; e <= X.e; e++) {
          if (known(S, 0, "a") && b + e !== S[0].a) continue;
          for (let c = 0; c <= X.c; c++) {
            if (known(S, 1, "f") && b + c !== S[1].f) continue;
            for (let d = 0; d <= X.d; d++) {
              const r = [[a, b], [c, d], [e, f]];
              if (a + b + c + d + e + f !== total) continue;
              const s = stat(r);
              if (!s.every((x, i) => (!known(S, i, "f") || x.f === S[i].f) && (!known(S, i, "a") || x.a === S[i].a))) continue;
              if (usePts && !top && !s.every((x, i) => (hard ? x.p === S[i].p : x.w === S[i].w && x.d === S[i].d))) continue;
              if (useHint && hint && !hint[1](r)) continue;
              out.push(r);
            }
          }
        }
      }
      return out;
    };
    const sol = search(true, true), score = (r) => r[k].join("–");
    if (uniq(sol.map(score)).length !== 1 || uniq(search(false, false).map(score)).length < 2) return null;
    if (real.flat().some((x) => x > 4)) return null;
    const [x, y] = real[k], near = uniq(search(false, false).map(score).concat([[x + 1, y], [x, y + 1], [x + 1, y + 1], [x - 1, y - 1], [x - 1, y], [x, y - 1], [y, x], [x + 2, y + 2]].filter((q) => Math.min(...q) >= 0).map((q) => q.join("–")))).filter((q) => q !== score(real));
    if (near.length < 4) return null;
    const q = (i, key) => (known(S, i, key) ? S[i][key] : "?");
    const head = ["Team"].concat(top ? [] : hard ? ["Points"] : ["Won", "Drawn", "Lost"], ["Goals scored", "Goals conceded"]);
    const tab = table(head, T.map((n, i) => [n].concat(top ? [] : hard ? [S[i].p] : [S[i].w, S[i].d, S[i].l], [q(i, "f"), q(i, "a")])));
    const md = "Three village teams played a small tournament in which each team met each of the others once. " + (hard && !top ? "A win brought three points, a draw one point and a defeat none. " : "") + (top ? "The only record that is left is a table on which coffee has been spilt, so that two of the numbers can no longer be read. It is certain, however, that " + total + " goals were scored in the tournament altogether. " + hint[0].replace(/^./, (c) => c.toLowerCase()).replace(/^/, "A player also remembers this: ") : "The results of the three matches have been lost, but the final table has survived:") + "\n\n" + tab +
      "\n\n“Goals conceded” are the goals that the other teams scored against a team.\n\n**What was the score of the match between " + T[A] + " and " + T[B] + ", with the goals of " + T[A] + " given first?**";
    const show = (r) => M.map(([a, b], i) => T[a] + " – " + T[b] + " " + r[i].join(":")).join(", ");
    return pickOne("procedures", md, score(real), near.slice(0, 7).sort(() => G.r() - 0.5).slice(0, 4),
      (top ? "Alle erzielten Tore sind zugleich Gegentore, beide Spalten ergeben also zusammen je " + total + ": " + T[gone.f] + " schoss " + S[gone.f].f + ", " + T[gone.a] + " kassierte " + S[gone.a].a + ". " : "") +
      "Nenne die Tore des einen Teams im gesuchten Spiel x und drücke alle anderen dadurch aus; jede Zeile der Tabelle legt das nächste Spiel fest. " + (top ? "Übrig bleiben mehrere Fälle, der Hinweis (" + hint[2] + ") lässt nur einen zu" : "Übrig bleiben mehrere Fälle, " + (hard ? "die Punkte lassen" : "Siege und Unentschieden lassen") + " nur einen zu") + ": **" + show(real) + "**.");
  }

  /** Seats at a round table; the answer has to be the same in every arrangement that fits. */
  const SEATS = {};
  const seats = (n) => SEATS[n] || (SEATS[n] = perms(Array.from({ length: n - 1 }, (_, i) => i + 1)).map((o) => { const p = [0]; o.forEach((x, i) => { p[x] = i + 1; }); return p; }));
  function sitzordnung(level, G) {
    const n = level >= 5 ? 8 : 6, N = G.pickN(PEOPLE, n).map((p) => p[0]), all = seats(n), sol = G.pick(all), cl = [];
    const d = (p, a, b) => (p[b] - p[a] + n) % n, h = n / 2;
    const add = (t, f, w) => { if (f(sol)) cl.push({ t, f, w }); };
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b) {
      if (a < b) add(N[a] + " is sitting directly opposite " + N[b] + ".", (p) => d(p, a, b) === h, "opp");
      if (a < b) add(N[a] + " and " + N[b] + " are sitting next to each other.", (p) => d(p, a, b) === 1 || d(p, a, b) === n - 1, "next");
      add(N[b] + " is the person immediately to the left of " + N[a] + ".", (p) => d(p, a, b) === 1, "left");
      if (level >= 4 && a < b) add(N[a] + " is not sitting next to " + N[b] + ".", (p) => d(p, a, b) !== 1 && d(p, a, b) !== n - 1, "not");
      if (level >= 4 && a < b) add("There is exactly one person between " + N[a] + " and " + N[b] + " on one side.", (p) => d(p, a, b) === 2 || d(p, a, b) === n - 2, "two");
      if (level >= 5) for (let c = b + 1; c < n; c++) if (c !== a) add(N[a] + " is sitting between " + N[b] + " and " + N[c] + ".", (p) => (d(p, a, b) === 1 && d(p, a, c) === n - 1) || (d(p, a, c) === 1 && d(p, a, b) === n - 1), "mid");
    }
    const want = level >= 5 ? 5 : level >= 4 ? 4 : 3, max = { opp: level >= 4 ? 1 : 1, next: 2, left: level >= 5 ? 1 : 2, not: 2, two: 2, mid: 1 }, pick = [], used = {};
    let left = all;
    const x = G.int(0, n - 1), ans = (list) => uniq(list.map((p) => p.indexOf((p[x] + h) % n)));
    for (const c of G.shuffle(cl)) {
      if (pick.length >= want) break;
      if ((used[c.w] || 0) >= max[c.w] || (c.w === "opp" && (N[x] === c.t.split(" ")[0] || c.t.endsWith(" " + N[x] + ".")))) continue;
      const next = left.filter(c.f);
      if (next.length === left.length || (pick.length < want - 1 && ans(next).length === 1)) continue;
      pick.push(c); used[c.w] = (used[c.w] || 0) + 1; left = next;
    }
    if (pick.length !== want || ans(left).length !== 1 || (level >= 4 && !pick.some((c) => c.w === "not" || c.w === "two"))) return null;
    if (pick.some((c, i) => ans(all.filter((p) => pick.every((e, k) => k === i || e.f(p)))).length < 2)) return null;
    const right = ans(left)[0], opts = [right].concat(G.shuffle(N.map((_, i) => i).filter((i) => i !== right && i !== x)).slice(0, 4)).map((i) => N[i]).sort();
    const R = 46, C = 78, round = (names, w) => svg(156, 156, '<circle cx="78" cy="78" r="34" style="fill:var(--accent);fill-opacity:0.14;stroke:currentColor;stroke-width:1.2"/>' + Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n; return '<circle cx="' + (C + (R + 12) * Math.sin(t)).toFixed(1) + '" cy="' + (C - (R + 12) * Math.cos(t)).toFixed(1) + '" r="11" style="fill:none;stroke:currentColor;stroke-width:1.3"/>' + (names ? word(C + (R + 12) * Math.sin(t), C - (R + 12) * Math.cos(t) + 4, names[i][0]) : ""); }).join(""), w, "Round table with " + NUMW[n] + " seats");
    const order = Array.from({ length: n }, (_, i) => N[sol.indexOf(i)]);
    const md = cap(NUMW[n]) + " friends, " + list(N) + ", are having dinner at a round table with " + NUMW[n] + " chairs at equal distances. Everybody is facing the middle of the table, and no chair is empty. The following is known about the way in which they are sitting:\n\n" + pick.map((c) => "- " + c.t).join("\n") + "\n\n**Who is sitting directly opposite " + N[x] + "?**";
    return inOrder("procedures", md, opts, N[right], "Setze " + (pick.some((c) => c.w === "opp") ? "das Paar, das sich gegenübersitzt, " : "eine Person ") + "auf einen beliebigen Platz (drehen darf man den Tisch immer) und füge die übrigen Angaben nacheinander ein; »to the left« heißt im Uhrzeigersinn, wenn alle zur Mitte schauen. " +
      (left.length > 1 ? "Es bleiben " + left.length + " Sitzordnungen, aber in **allen** sitzt dieselbe Person " + N[x] + " gegenüber. Eine davon, im Uhrzeigersinn: " : "Es bleibt nur eine Sitzordnung, im Uhrzeigersinn: ") + "**" + order.join(" – ") + "**. Gegenüber von " + N[x] + " sitzt **" + N[right] + "**.", { svg: round(null, 156) });
  }

  /** The smallest number of sessions so that nobody has two examinations at once. */
  function pruefungsplan(level, G) {
    const hard = level >= 4, top = level >= 5, n = top ? 7 : hard ? 6 : 5;
    const SUB = G.pickN(["Art", "Biology", "Chemistry", "Drama", "English", "French", "Geography", "History", "Latin", "Music", "Physics"], n).sort(), WHO = G.pickN(PEOPLE, top ? 6 : hard ? 5 : 4).map((p) => p[0]).sort();
    const take = WHO.map(() => G.pickN(SUB.map((_, i) => i), G.pick(hard ? [2, 2, 3] : [2, 3, 3])).sort((a, b) => a - b));
    if (uniq(take.flat()).length < n || new Set(take.map(String)).size < WHO.length) return null;
    const clash = (a, b) => take.some((t) => t.includes(a) && t.includes(b)), rooms = hard ? 2 : 9;
    let before = [];
    // divide the subjects into k sessions; order: with the sequence that is asked for
    const plans = (k, order, stop) => {
      const out = [], at = Array(n).fill(-1), size = Array(k).fill(0);
      const go = (i) => {
        if (stop && out.length >= stop) return;
        if (i === n) { if (!size.includes(0) && (!order || before.every(([a, b]) => at[a] < at[b]))) out.push(at.slice()); return; }
        for (let s = 0; s < k; s++) {
          if (size[s] >= rooms) continue;
          let bad = false;
          for (let j = 0; j < i; j++) if (at[j] === s && clash(i, j)) { bad = true; break; }
          if (bad) continue;
          at[i] = s; size[s]++; go(i + 1); size[s]--; at[i] = -1;
        }
      };
      go(0);
      return out;
    };
    let k0 = 1; while (!plans(k0, false, 1).length) k0++;
    let sets = [];
    if (top) { // an order for two subjects that would have to share a session: this costs one more
      sets = uniq(plans(k0, false).map((p) => JSON.stringify(Array.from({ length: k0 }, (_, s) => p.map((x, i) => (x === s ? i : -1)).filter((i) => i >= 0)).sort()))).map((s) => JSON.parse(s));
      if (sets.length > 2) return null;
      const both = sets[0].filter((g) => g.length === 2 && sets.every((q) => q.some((h) => String(h) === String(g))));
      if (!both.length) return null;
      const [a, b] = G.shuffle(G.pick(both)), c = G.pick(SUB.map((_, i) => i).filter((i) => i !== a && i !== b));
      before = G.pick([[[a, b], [b, c]], [[c, a], [a, b]]]);
    }
    let k = k0; while (k <= n && !plans(k, true, 1).length) k++;
    if (k > n || k < 3) return null;
    const cliques = subsets(n).filter((s) => s.every((a, i) => s.every((b, j) => j <= i || clash(a, b)))), big = cliques.sort((a, b) => b.length - a.length)[0], capa = Math.ceil(n / rooms);
    const free = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (!clash(a, b)) free.push([a, b]);
    let why;
    if (top) {
      if (k !== k0 + 1) return null;
      const twin = before.find(([a, b]) => sets.every((q) => q.some((g) => g.includes(a) && g.includes(b))));
      why = "Ohne die Reihenfolge ginge es mit " + k0 + " Terminen, aber nur in " + (sets.length === 1 ? "dieser Einteilung: " : "diesen Einteilungen: ") + sets.map((q) => q.map((g) => g.map((i) => SUB[i]).join(" + ")).join(" | ")).join(" oder ") + ". Darin liegen " + SUB[twin[0]] + " und " + SUB[twin[1]] + " im **selben** Termin, obwohl das eine vor dem anderen stattfinden soll. Es braucht also einen Termin mehr";
    } else if (hard) {
      if (k === Math.max(big.length, capa)) { if (G.chance(0.6)) return null; why = big.length === k ? list(big.map((i) => SUB[i]), "und") + " kollidieren alle miteinander und brauchen je einen eigenen Termin" : n + " Prüfungen in " + rooms + " Räumen brauchen mindestens " + k + " Termine"; }
      else { if (free.length > 7) return null; why = "Mit " + (k - 1) + " Terminen müssten sich passende Paare bilden lassen. Miteinander verträglich sind aber nur " + free.map(([a, b]) => SUB[a] + "–" + SUB[b]).join(", ") + "; daraus lassen sich keine " + (n - (k - 1)) + " getrennten Paare bilden"; }
    } else { if (big.length !== k) return null; why = list(big.map((i) => SUB[i]), "und") + " kollidieren alle miteinander und brauchen je einen eigenen Termin"; }
    const plan = plans(k, true, 1)[0], md = "A small college has to hold one examination in each of " + NUMW[n] + " subjects. The table shows who takes which subjects. All the examinations last equally long. Several of them can be held at the same time, but nobody can sit two examinations at once" + (hard ? ", and the college has only two rooms that are suitable, so that at most two examinations can take place in the same session" : "") + ".\n\n" +
      table(["Candidate", "Subjects"], WHO.map((w, i) => [w, take[i].map((s) => SUB[s]).join(", ")])) + "\n\n" +
      (top ? "The papers are marked by the same teacher, who has asked for a certain order: the examination in " + SUB[before[0][0]] + " has to take place in an earlier session than the one in " + SUB[before[0][1]] + ", and the one in " + SUB[before[1][0]] + " in an earlier session than the one in " + SUB[before[1][1]] + ". " : "The order of the examinations does not matter. ") + "There are no other candidates.\n\n**What is the smallest number of sessions that are needed?**";
    return num("procedures", md, k, [top ? k0 : capa === k ? big.length : capa, big.length, k + 1, n, k - 1].filter((v) => v !== k), String, 1,
      "Schreibe auf, welche Fächer **kollidieren**, weil jemand beide belegt. " + why + ". Mit " + k + " Terminen klappt es, zum Beispiel: " + Array.from({ length: k }, (_, s) => s + 1 + ") " + plan.map((x, i) => (x === s ? SUB[i] : "")).filter(Boolean).join(" + ")).join(", ") + ". Kleinste Zahl: **" + k + "**.", G, { range: { min: 1, max: n + 1 } });
  }

  /** A tank with taps, a drain and a crack. */
  function becken(level, G) {
    const hard = level >= 4, top = level >= 5, a = G.pick([12, 15, 18, 20, 24, 30]), b = G.pick([10, 15, 20, 25, 30, 35]), x = 5 * G.int(2, 8), d = hard ? G.pick([5, 6, 8, 9, 10]) : 0, y = hard ? 5 * G.int(2, 9) : 0, e = top ? G.pick([4, 5, 6, 8, 10]) : 0;
    if (a === b || d >= a || x === y) return null;
    const T = 5 * G.int(9, 26), flow = (t, half) => a + (t >= x ? b : 0) - (t < y ? d : 0) - (half ? e : 0);
    let V = 0, t = 0, t1 = 0;
    if (!top) { for (; t < T; t++) V += flow(t, false); } else {
      t1 = 5 * G.int(5, 14); for (; t < t1; t++) V += flow(t, false);
      const half = V; V = half; while (V < 2 * half) { V += flow(t, true); t++; if (t > 400) return null; }
      if (V !== 2 * half) return null;
    }
    const end = t, full = V;
    if (y >= end - 10 || x >= end - 15 || full < 600 || (top && (t1 <= x || t1 <= y || full % 10)) || (!top && full % 10)) return null;
    const run = (o) => { const A = Object.assign({ a, b, x, d, y, e }, o); let v = 0, m = 0; while (v < full - 1e-9 && m < 900) { v += A.a + (m >= A.x ? A.b : 0) - (m < A.y ? A.d : 0) - (v >= full / 2 - 1e-9 ? A.e : 0); m++; } return m; };
    const s = 60 * G.int(7, 11) + 15 * G.int(0, 3), S = G.pick([["A swimming pool in a garden", "pool"], ["A tank on a farm", "tank"], ["The water tank of a greenhouse", "tank"]]);
    const md = S[0] + " holds " + full + " litres and is empty. At " + clock(s) + " the first tap is turned on, from which " + a + " litres of water flow every minute. At " + clock(s + x) + " a second tap is turned on as well, which brings " + b + " litres a minute." +
      (hard ? " Somebody has forgotten to close the drain at the bottom, through which " + d + " litres a minute are lost from the beginning; this is noticed at " + clock(s + y) + ", and the drain is closed at once." : " Both taps stay on until the " + S[1] + " is full, and no water is lost.") +
      (top ? " Moreover, there is a crack in the wall exactly halfway up. The walls are vertical, so that the " + S[1] + " is half full when the water reaches the crack. From then on, " + e + " litres a minute are lost through it. Both taps stay on until the " + S[1] + " is full." : hard ? " Both taps stay on until the " + S[1] + " is full." : "") + "\n\n**At what time is the " + S[1] + " full?**";
    const before = (t0) => { let v = 0; for (let m = 0; m < t0; m++) v += flow(m, false); return v; }, cut = [x, y].filter((v, i) => hard || i === 0).sort((p, q) => p - q), last = cut[cut.length - 1], at = before(last);
    const rate = a + b, part = [0].concat(cut), steps = part.slice(0, -1).map((p, i) => (part[i + 1] - p) + " min × " + flow(p, false) + " l = " + (before(part[i + 1]) - before(p)) + " l");
    return num("procedures", md, s + end, [s + run(top ? { e: 0 } : hard ? { d: 0 } : { x: 0 }), s + run({ x: 0 }), hard ? s + run({ y: 900 }) : s + Math.round(full / a), hard ? s + run({ d: 0 }) : s + Math.round(full / b), s + run({ x: 0, d: 0, e: 0 })].filter((v) => v !== s + end), clock, 5,
      "In Abschnitte teilen, in denen sich nichts ändert: " + steps.join("; ") + ". Um " + clock(s + last) + " sind " + at + " Liter drin, danach kommen " + rate + " Liter je Minute dazu. " +
      (top ? "Die Hälfte (" + full / 2 + " l) ist nach weiteren (" + full / 2 + " − " + at + ") : " + rate + " = " + (t1 - last) + " min erreicht. Ab dann nur noch " + rate + " − " + e + " = " + (rate - e) + " Liter je Minute: " + full / 2 + " : " + (rate - e) + " = " + (end - t1) + " min. " : "Es fehlen " + (full - at) + " Liter: " + (full - at) + " : " + rate + " = " + (end - last) + " min. ") + "Voll um **" + clock(s + end) + "**.", G);
  }

  /** People who work at different speeds. */
  function zusammen(level, G) {
    const P = G.pickN(PEOPLE, 3), [A, B, C] = P, H = [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20], a = G.pick(H), b = G.pick(H), c = G.pick(H);
    const S = G.pick([["paint the fence around a school", "painting the fence", "The fence is painted"], ["pick the apples in an orchard", "picking the apples", "All the apples have been picked"], ["sort the letters of an archive", "sorting the letters", "All the letters have been sorted"]]);
    const s = 60 * G.int(7, 10), int = (v) => Math.abs(v - Math.round(v)) < 1e-9, five = (v) => int(v / 5) && v > 0, r6 = (v) => Math.round(v * 1e6) / 1e6, hrs = (h) => h + " hours";
    if (level < 4) {
      if (a === b || a < 4) return null;
      const x = G.pick([1, 1.5, 2]), T = r6(a * (1 - x / b) * 60); // minutes that A needs in all
      if (x >= b || T <= x * 60 + 20 || !five(T) || T > 600) return null;
      const md = A[0] + " and " + B[0] + " are going to " + S[0] + ". " + A[0] + " would need " + hrs(a) + " for the whole job if " + A[1] + " did it alone, and " + B[0] + " would need " + hrs(b) + ". They start together at " + clock(s) + ", and each of them works at a steady speed. After " + dur(x * 60) + " " + B[0] + " has to go to the dentist and does not come back. " + A[0] + " goes on alone without a break.\n\n**At what time is the job finished?**";
      const both = 60 / (1 / a + 1 / b), rest = 1 - x / a - x / b;
      return num("procedures", md, s + T, [s + Math.round(both), s + a * 60 - x * 60, s + Math.round((a + b) * 30), s + Math.round(x * 60 + a * 60 * (1 - x / b)), s + T + 15].filter((v) => Math.round(v) !== s + T).map((v) => 5 * Math.round(v / 5)), clock, 5,
        "In **Anteilen je Stunde** rechnen: " + A[0] + " schafft 1/" + a + ", " + B[0] + " 1/" + b + " der Arbeit. " + B[0] + " erledigt in " + durDe(x * 60) + " " + de(x) + "/" + b + " davon. Den Rest, " + de(b - x) + "/" + b + ", schafft " + A[0] + " in der ganzen Zeit von Anfang bis Ende: " + de(b - x) + "/" + b + " × " + a + " h = " + durDe(T) + ". Fertig um **" + clock(s + T) + "**. (Nach dem Weggang fehlten noch " + de(Math.round(rest * 1000) / 10) + " %.)", G);
    }
    if (level < 5) {
      if (new Set([a, b, c]).size < 3 || a < 5 || Math.max(a, b, c) > 5 * Math.min(a, b, c)) return null;
      const x = G.pick([1, 2, 3]), y = G.pick([0.5, 1, 1.5, 2]), pause = G.pick([15, 20, 30]), T = r6(60 * (1 + x / b + (x + y) / c) / (1 / a + 1 / b + 1 / c));
      if (T <= (x + y) * 60 + 20 || !five(T) || T > 600) return null;
      const rest = 1 - (x + y) / a - y / b, md = A[0] + ", " + B[0] + " and " + C[0] + " are going to " + S[0] + ". Working alone, " + A[0] + " would need " + hrs(a) + " for the whole job, " + B[0] + " " + hrs(b) + " and " + C[0] + " " + hrs(c) + ". " + A[0] + " starts at " + clock(s) + ". " + B[0] + " joins in at " + clock(s + x * 60) + ", and " + C[0] + " at " + clock(s + (x + y) * 60) + ". From then on all three work together. When the job is done, they need another " + pause + " minutes to clean their tools. Each of them works at a steady speed all the time.\n\n**At what time have they finished, including the cleaning?**";
      const end = s + T + pause;
      return num("procedures", md, end, [s + T, s + (x + y) * 60 + 60 / (1 / a + 1 / b + 1 / c) + pause, s + 60 / (1 / a + 1 / b + 1 / c) + pause, s + x * 60 + 60 * (1 - x / a) / (1 / a + 1 / b) + pause].map((v) => 5 * Math.round(v / 5)).filter((v) => v !== end), clock, 5,
        "In **Anteilen je Stunde** rechnen: 1/" + a + ", 1/" + b + " und 1/" + c + ". Bis " + clock(s + (x + y) * 60) + " sind " + de(x + y) + "/" + a + " + " + de(y) + "/" + b + " erledigt, es fehlen " + de(Math.round(rest * 1000) / 10) + " %. Alle drei zusammen schaffen je Stunde " + de(Math.round((1 / a + 1 / b + 1 / c) * 1000) / 10) + " %, brauchen also noch " + durDe(Math.round(T - (x + y) * 60)) + ": " + clock(s + T) + ". Mit dem Putzen **" + clock(end) + "**.", G);
    }
    // Meister: only the times of the pairs are known
    const p = 60 / (1 / a + 1 / b), q = 60 / (1 / b + 1 / c), r = 60 / (1 / a + 1 / c);
    if (new Set([a, b, c]).size < 3 || ![p, q, r].every(five)) return null;
    const x = 30 * G.int(1, 4), T = r6(p * (1 - x / (60 * c)));
    if (T <= x + 20 || !five(T) || T > 600 || Math.max(a, b, c) > 5 * Math.min(a, b, c)) return null;
    const md = A[0] + ", " + B[0] + " and " + C[0] + " " + G.pick(["have often helped to", "are often asked to"]) + " " + S[0] + ". From earlier years it is known how long two of them need for the whole job: " + A[0] + " and " + B[0] + " together need " + dur(Math.round(p)) + ", " + B[0] + " and " + C[0] + " together " + dur(Math.round(q)) + ", and " + A[0] + " and " + C[0] + " together " + dur(Math.round(r)) + ". How long each of them would need alone has never been measured. This year all three start together at " + clock(s) + ". After " + dur(x) + ", " + C[0] + " has to leave, and the other two finish the job. Each of them always works at the same steady speed.\n\n**At what time is the job finished?**";
    const trio = 60 / (1 / a + 1 / b + 1 / c);
    return num("procedures", md, s + T, [s + trio, s + p, s + x + (p * (1 - x / ((p + q + r) / 3))), s + p - x, s + x + p * (1 - x / trio) + 10].map((v) => 5 * Math.round(v / 5)).filter((v) => v !== s + T), clock, 5,
      "Addiere die drei Paare: Je Stunde schaffen sie zusammen " + [p, q, r].map((v) => "60/" + Math.round(v)).join(" + ") + " = " + de(Math.round((60 / p + 60 / q + 60 / r) * 1000) / 10) + " %, und dabei ist jede Person **zweimal** gezählt. Alle drei schaffen also " + de(Math.round((60 / trio) * 1000) / 10) + " % je Stunde, " + C[0] + " allein " + de(Math.round((60 / trio - 60 / p) * 1000) / 10) + " %. " + C[0] + " erledigt in " + durDe(x) + " " + de(Math.round((x / (60 * c)) * 1000) / 10) + " % der Arbeit; den Rest schaffen " + A[0] + " und " + B[0] + " in " + de(Math.round((1 - x / (60 * c)) * 1000) / 10) + " % von " + durDe(Math.round(p)) + " = " + durDe(Math.round(T)) + ". Fertig um **" + clock(s + T) + "**.", G);
  }

  /** Lines that leave at regular intervals: when, or how often, do they leave together? */
  function takte(level, G) {
    const I = [6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 28, 30, 35, 36, 40, 45], iv = G.pickN(I, 3).sort((a, b) => a - b), N = G.pickN([2, 3, 4, 5, 7, 8, 9], 3).sort((a, b) => a - b);
    const lcm = (x, y) => (x * y) / G.gcd(x, y), L = lcm(lcm(iv[0], iv[1]), iv[2]), s = 60 * G.int(5, 7), P = G.pick([["buses", "the bus station"], ["trams", "the station square"]]);
    if (iv[1] % iv[0] === 0 || iv[2] % iv[1] === 0 || iv[2] % iv[0] === 0) return null;
    const lines = (o) => list(N.map((n, i) => "number " + n + " every " + iv[i] + " minutes"));
    if (level < 4) {
      if (L < 90 || L > 480 || L === iv[0] * iv[1] * iv[2]) return null;
      const md = "Three lines of " + P[0] + " start from " + P[1] + ": " + lines() + ". At " + clock(s) + " in the morning all three leave at the same time. The first of them, number " + N[0] + ", has " + G.int(9, 19) + " stops, and the journey to the end of the line takes " + G.int(31, 47) + " minutes. All of them keep exactly to their timetable for the whole day.\n\n**When is the next time that all three leave together?**";
      return num("procedures", md, s + L, [s + lcm(iv[0], iv[1]), s + lcm(iv[1], iv[2]), s + lcm(iv[0], iv[2]), s + 2 * L, s + sum(iv), s + L / 2].filter((v) => v !== s + L), clock, iv[0],
        "Gesucht ist das kleinste gemeinsame Vielfache: Die Linien " + N[0] + " und " + N[1] + " treffen sich alle " + lcm(iv[0], iv[1]) + " Minuten; das erste Vielfache davon, das auch durch " + iv[2] + " teilbar ist, ist **" + L + "**. Das sind " + durDe(L) + " nach " + clock(s) + ": **" + clock(s + L) + "**. Der Fahrplan unterwegs spielt keine Rolle.", G, { range: { min: 1, max: s + 1430 } });
    }
    if (level < 5) {
      const end = s + 60 * G.int(9, 14), hit = (t) => iv.filter((k) => (t - s) % k === 0).length;
      let two = 0, three = 0; for (let t = s; t <= end; t++) { const h = hit(t); if (h === 2) two++; if (h === 3) three++; }
      if (L > (end - s) / 2 || three < 2 || two > 40 || two < 6) return null;
      const pair = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => ({ i, j, m: lcm(iv[i], iv[j]) })), n = pair.map((p) => Math.floor((end - s) / p.m) + 1);
      const md = "Three lines of " + P[0] + " start from " + P[1] + ": " + lines() + ". At " + clock(s) + " in the morning all three leave at the same time. The last departures of the day are at " + clock(end) + " or shortly before. A photographer would like to take a picture in which exactly two " + P[0] + " are leaving at the same moment; when all three leave together, the picture is of no use to " + G.pick(["him", "her"]) + ".\n\n**How many suitable moments are there from " + clock(s) + " to " + clock(end) + ", both times included?**";
      return num("procedures", md, two, [sum(n), two + three, sum(n) - three, two - 3, three, two + 3].filter((v) => v !== two), String, 2,
        "Je Paar das kleinste gemeinsame Vielfache nehmen und zählen, den Anfang um " + clock(s) + " mitgerechnet: " + pair.map((p, k) => N[p.i] + " und " + N[p.j] + " alle " + p.m + " min → " + n[k] + "-mal").join("; ") + ". Alle drei zugleich: alle " + L + " min → " + three + "-mal. Diese Momente stecken in **jedem** der drei Paare und fallen ganz weg: " + n.join(" + ") + " − 3 × " + three + " = **" + two + "**.", G);
    }
    const st = [0, G.int(1, 25), G.int(1, 25)].map((x) => s + x), ok = (t, i) => t >= st[i] && (t - st[i]) % iv[i] === 0;
    if (new Set(st).size < 3 || st[1] - s >= iv[1] || st[2] - s >= iv[2] || L > 1080) return null;
    let t = s; const pair = []; while (t < s + L + 60 && !(ok(t, 0) && ok(t, 1) && ok(t, 2))) { if (ok(t, 0) && ok(t, 1)) pair.push(t); t++; }
    if (t >= s + L + 60 || t < s + 90 || t > s + 900 || pair.length < 1 || pair.length > 7) return null;
    const md = "Three lines of " + P[0] + " start from " + P[1] + ". The first " + P[0].slice(0, -1) + " of line " + N[0] + " leaves at " + clock(st[0]) + ", and from then on there is one every " + iv[0] + " minutes. On line " + N[1] + " they leave every " + iv[1] + " minutes, beginning at " + clock(st[1]) + ", and on line " + N[2] + " every " + iv[2] + " minutes, beginning at " + clock(st[2]) + ". The timetable is the same throughout the day, and all the " + P[0] + " keep exactly to it.\n\n**When do all three lines leave at the same time for the first time?**";
    const near = []; for (let m = s + 1; m < s + 1000; m++) { const h = [0, 1, 2].filter((i) => ok(m, i)).length; if (h === 2) near.push(m); }
    return num("procedures", md, t, [s + L].concat(near.slice().sort((x, y) => Math.abs(x - t) - Math.abs(y - t)).slice(0, 6)).filter((v) => v !== t), clock, 6,
      "Zuerst zwei Linien: " + N[0] + " und " + N[1] + " fahren gemeinsam um " + (pair.concat(t).slice(0, 8).map(clock).join(", ")) + (pair.length > 1 ? ", also alle " + lcm(iv[0], iv[1]) + " Minuten" : "") + ". Prüfe diese Zeiten an Linie " + N[2] + " (ab " + clock(st[2]) + " alle " + iv[2] + " Minuten): Erst um **" + clock(t) + "** sind seitdem " + (t - st[2]) + " Minuten vergangen, und das ist durch " + iv[2] + " teilbar. Das gemeinsame Vielfache " + L + " hilft allein nicht, weil die Linien verschieden beginnen.", G, { range: { min: s, max: 1439 } });
  }

  /** Rings thrown at pegs: the one total that cannot be reached. */
  function wurf(level, G) {
    const v1 = G.int(2, 6), v2 = v1 + G.int(2, 5), v3 = v2 + G.int(2, 7), V = [v1, v2, v3];
    if (G.gcd(G.gcd(v1, v2), v3) > 1 || v3 === 2 * v2) return null;
    const hard = level >= 4, top = level >= 5, n = hard ? 5 : 4, lim = hard ? 2 : 9;
    const how = new Map();
    // every ring lands on a peg or misses; top: the last ring counts double
    const go = (i, c, pts, seq) => {
      if (i === n) { if (!how.has(pts)) how.set(pts, seq.slice()); return; }
      for (let k = -1; k < 3; k++) { if (k >= 0 && c[k] >= lim) continue; if (k >= 0) c[k]++; seq.push(k < 0 ? 0 : V[k]); go(i + 1, c, pts + (k < 0 ? 0 : V[k] * (top && i === n - 1 ? 2 : 1)), seq); seq.pop(); if (k >= 0) c[k]--; }
    };
    go(0, [0, 0, 0], 0, []);
    const max = Math.max(...how.keys()), miss = []; for (let t = Math.round(max * 0.4); t < max - 2; t++) if (!how.has(t)) miss.push(t);
    if (!miss.length) return null;
    const u = G.pick(miss), near = [...how.keys()].filter((t) => t > max * 0.3 && Math.abs(t - u) < 14 && t !== max).sort((a, b) => Math.abs(a - u) - Math.abs(b - u)).slice(0, 8);
    if (near.length < 5) return null;
    const opts = G.shuffle(near).slice(0, 4).concat(u).sort((a, b) => a - b), [who, she] = G.pick(PEOPLE);
    const say = (t) => { const q = how.get(t), hits = q.map((v, i) => (v ? (top && i === n - 1 ? "2 × " + v : String(v)) : null)).filter(Boolean); return hits.join(" + ") + " = " + t; };
    const md = "At a village fair, players throw " + NUMW[n] + " rings, one after the other, at three pegs. A ring that lands on the first peg scores " + V[0] + " points, on the second " + V[1] + " points and on the third " + V[2] + " points. A ring that misses scores nothing. " + (hard ? "The pegs are short: there is room for only two rings on each of them, and a third ring falls off and scores nothing. " : "Any number of rings can land on the same peg. ") + (top ? "The points for the last of the " + NUMW[n] + " rings count double. " : "") + who + " has thrown all " + NUMW[n] + " rings, and " + she + " is adding up the points.\n\n**Which one of the following totals is impossible?**";
    return { type: "choice", lang: "en", label: LABEL.procedures, md, shuffle: false, options: opts.map((t) => ({ md: String(t), correct: t === u, why: t === u ? undefined : "Möglich: " + say(t) + "." })),
      explain: "Suche zu jeder Zahl eine Zerlegung, beginnend mit den großen Werten: " + opts.filter((t) => t !== u).map(say).join("; ") + ". Für **" + u + "** gibt es keine" + (hard ? ", denn mehr als zwei Ringe je Stab zählen nicht" : "") + ": Zieht man nacheinander " + [2, 1, 0].map((k) => V[k]).join(", ") + (top ? " oder das Doppelte des letzten Wurfs" : "") + " ab, bleibt in " + NUMW_DE[n] + " Würfen immer ein Rest." };
  }
  const NUMW_DE = { 4: "vier", 5: "fünf" };

  /** A road map with minutes on the roads. */
  const MAP = { P: [[22, 80], [92, 24], [92, 136], [166, 80], [240, 24], [240, 136], [312, 80]], E: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [4, 5], [4, 6], [5, 6]] };
  function route(level, G) {
    const N = "ABCDEFG".split(""), hard = level >= 4, top = level >= 5;
    const len = MAP.E.map(([a, b]) => { const [x, y] = [MAP.P[a], MAP.P[b]], d = Math.hypot(x[0] - y[0], x[1] - y[1]) / 11; return Math.max(3, Math.round(d * (0.55 + 0.9 * G.r()))); });
    const shut = top ? G.int(0, 11) : -1;
    const dist = (skip) => { const D = N.map((_, i) => N.map((_, j) => (i === j ? { d: 0, v: [i] } : { d: 1e9 }))); MAP.E.forEach(([a, b], k) => { if (k !== skip) { D[a][b] = { d: len[k], v: [a, b] }; D[b][a] = { d: len[k], v: [b, a] }; } }); for (let m = 0; m < 7; m++) for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if (D[i][m].d + D[m][j].d < D[i][j].d) D[i][j] = { d: D[i][m].d + D[m][j].d, v: D[i][m].v.concat(D[m][j].v.slice(1)) }; return D; };
    const D = dist(shut), D0 = dist(-1), join = (v) => v.map((i) => N[i]).join("–"), tour = (E, o) => { let d = 0, v = [o[0]]; for (let i = 1; i < o.length; i++) { const x = E[o[i - 1]][o[i]]; d += x.d; v = v.concat((x.v || []).slice(1)); } return { d, v }; };
    const [n, she, her] = G.pick(PEOPLE), from = 0;
    let md, right, traps, ex;
    const head = "The map shows the roads between seven villages. The numbers give the time in minutes that a car needs for each road. ";
    if (!hard) {
      const w = tour(D, [0, 6]), other = Math.min(...[[0, 1, 4, 6], [0, 2, 5, 6]].map((p) => p.slice(1).reduce((s, x, i) => s + len[MAP.E.findIndex(([a, b]) => a === p[i] && b === x)], 0)));
      if (w.v.length < 5 || other < w.d + 2) return null; // the way with the fewest villages must not be the best
      right = w.d; traps = [other, right + 1, right + 2, right - 2, right + 4];
      md = head + "It makes no difference in which direction a road is used, and driving through a village takes no extra time. " + n + " lives in A and wants to visit " + her + " aunt in G. There are no road works at the moment.\n\n**How many minutes does the quickest route from A to G take?**";
      ex = "Trage für jedes Dorf die kürzeste Zeit von A aus ein: " + [1, 2, 3, 4, 5, 6].map((i) => N[i] + " " + D[0][i].d).join(", ") + ". Der schnellste Weg ist **" + join(w.v) + "** mit " + w.v.slice(1).map((x, i) => D[w.v[i]][x].d).join(" + ") + " = **" + right + " Minuten**. Der Weg mit den wenigsten Dörfern dauert " + other + ".";
    } else {
      const stops = G.pickN([1, 2, 3, 4, 5].concat(top ? [6] : []), top ? 3 : 2).sort();
      if (stops.join() === "1,2") return null;
      const runs = perms(stops).map((o) => Object.assign({ o }, tour(D, [0].concat(o, top ? [0] : [6])))).sort((a, b) => a.d - b.d), best = runs[0];
      right = best.d;
      const greedy = (() => { let at = 0, left = stops.slice(), d = 0; while (left.length) { left.sort((a, b) => D[at][a].d - D[at][b].d); d += D[at][left[0]].d; at = left.shift(); } return d + D[at][top ? 0 : 6].d; })(), open = Math.min(...perms(stops).map((o) => tour(D0, [0].concat(o, top ? [0] : [6])).d));
      if (top && (open === right || greedy === right)) return null;
      if (!top && (runs.length < 2 || runs[1].d === right || D[0][6].d === right)) return null;
      const alpha = tour(D, [0].concat(stops, top ? [0] : [6])).d, wait = top ? 0 : G.pick([4, 5, 6]), tot = right + wait * stops.length;
      traps = [top ? open : right, greedy + wait * stops.length, alpha + wait * stops.length, runs[1] && runs[1].d + wait * stops.length, runs[2] && runs[2].d + wait * stops.length, tot + 3, tot - 2].filter((v) => v != null && v !== tot);
      md = top
        ? head + n + " drives a van for a bakery in A. " + cap(she) + " has to deliver bread to " + list(stops.map((i) => N[i])) + ", in any order, and then return to A. The road between " + N[MAP.E[shut][0]] + " and " + N[MAP.E[shut][1]] + " is closed today. " + cap(she) + " may drive along the same road and through the same village more than once. The time for unloading is not counted.\n\n**What is the shortest possible driving time for the whole tour?**"
        : head + n + " is going to drive from A to G. On the way " + she + " has to pick up a parcel in " + N[stops[0]] + " and another one in " + N[stops[1]] + ", in either order. Each of these two stops takes " + wait + " minutes. " + cap(she) + " may drive through the same village more than once.\n\n**What is the shortest time in which " + she + " can reach G?**";
      ex = "Zuerst die kürzesten Zeiten zwischen A, " + stops.map((i) => N[i]).join(", ") + (top ? "" : " und G") + " bestimmen" + (top ? " (ohne die gesperrte Straße)" : "") + ", dann die Reihenfolgen vergleichen: " + runs.filter((r) => !top || r.o[0] < r.o[r.o.length - 1]).map((r) => join([0].concat(r.o, top ? [0] : [6])) + " " + r.d).join("; ") + ". Am besten: **" + join(best.v) + "** mit " + (wait ? right + " Minuten, dazu 2 × " + wait + " Minuten Halt: **" + tot + " Minuten**" : "**" + right + " Minuten**") + "." + (top ? " Immer zum nächsten Ziel zu fahren, dauert " + greedy + "." : "");
      right = tot;
    }
    const pic = MAP.E.map(([a, b], k) => { const p = MAP.P[a], q = MAP.P[b], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, v = Math.abs(p[0] - q[0]) < 5, up = (q[1] - p[1]) * (q[0] - p[0]); return line(p[0], p[1], q[0], q[1], 'stroke-width="1.8"' + (k === shut ? ' stroke-dasharray="2 5"' : "")) + word(x + (v ? 11 : up === 0 ? 0 : up > 0 ? 9 : -9), y + (up === 0 && !v ? -6 : v ? 4 : -3), len[k], 'font-size="12.5" font-weight="600" text-anchor="middle"'); }).join("") +
      MAP.P.map(([x, y], i) => '<circle cx="' + x + '" cy="' + y + '" r="11" style="fill:var(--card-solid, Canvas);stroke:currentColor;stroke-width:1.4"/>' + word(x, y + 4.5, N[i], 'font-size="12.5" font-weight="700" text-anchor="middle"')).join("");
    return num("procedures", md, right, traps.filter((v) => v !== right), (v) => v + " minutes", 2, ex, G, { svg: svg(334, 160, pic, 400, "Road map: " + MAP.E.map(([a, b], k) => N[a] + N[b] + " " + len[k]).join(", ")) });
  }

  /** Paying exactly with the coins in a purse and getting rid of as many as possible. */
  function muenzen(level, G) {
    const C = [50, 20, 10, 5, 2, 1], hard = level >= 4, top = level >= 5;
    const have = [G.int(1, 3), G.int(2, 4), G.int(2, 6), G.int(1, 5), G.int(1, 6), G.int(0, 3)], worth = sum(have.map((k, i) => k * C[i])), N = sum(have);
    const ways = (amount, ok) => { const out = []; const go = (i, rest, c) => { if (i === 6) { if (!rest) out.push(c.slice()); return; } for (let k = 0; k <= have[i] && k * C[i] <= rest; k++) { if (k && !ok(C[i])) break; c.push(k); go(i + 1, rest - k * C[i], c); c.pop(); } }; go(0, amount, []); return out; };
    const [n, she, her] = G.pick(PEOPLE), coins = list(have.map((k, i) => (k ? NUMW[k] + " " + C[i] + "p coin" + (k > 1 ? "s" : "") : null)).filter(Boolean)), show = (c) => c.map((k, i) => (k ? k + " × " + C[i] + "p" : null)).filter(Boolean).join(" + ");
    const count = (l) => l.map(sum), start = "In " + her + " purse " + n + " has " + coins + ". ";
    if (!top) {
      const amount = hard ? 5 * G.int(12, 28) : G.int(61, 134);
      if (amount > worth - 15) return null;
      const no = hard ? G.pick([[1, 2], [1, 2, 5]]) : [], keep = hard ? G.pick([20, 50]) : 0, ok = (c) => !no.includes(c), l = ways(amount, ok).filter((c) => !hard || have[C.indexOf(keep)] - c[C.indexOf(keep)] >= 1), any = ways(amount, () => true);
      if (l.length < 4) return null;
      const m = count(l), right = Math.max(...m), best = l[m.indexOf(right)], few = Math.min(...m);
      if (right - few < 3 || (hard && Math.max(...count(any)) === right) || best.filter(Boolean).length < 3) return null;
      const greedyUp = (() => { let r = amount, k = 0; for (let i = 5; i >= 0; i--) if (ok(C[i])) { const q = Math.min(have[i], Math.floor(r / C[i])); k += q; r -= q * C[i]; } return r ? null : k; })();
      const md = start + (hard ? "At a machine " + she + " wants to buy a ticket that costs " + money(amount) + ". The machine gives no change and does not accept " + list(no.slice().sort().map((c) => c + "p"), "or") + " coins. " + cap(she) + " will also need one " + keep + "p coin for a locker afterwards and must not spend it. " : cap(she) + " wants to buy a magazine that costs " + money(amount) + ", and " + she + " is going to pay the exact price. ") + "Because " + her + " purse is heavy, " + she + " would like to get rid of as many coins as possible.\n\n**What is the largest number of coins with which " + she + " can pay?**";
      return num("procedures", md, right, [hard ? Math.max(...count(any)) : greedyUp, greedyUp, right + 1, right - 1, few, N - 1].filter((v) => v != null && v !== right), String, 1,
        "Denke umgekehrt: Welche Münzen bleiben **zurück**? " + (hard ? "Brauchbar sind nur Münzen ab " + Math.min(...C.filter(ok)) + "p, und ein " + keep + "p-Stück bleibt im Portemonnaie. " : "Zusammen sind es " + N + " Münzen im Wert von " + money(worth) + "; " + money(worth - amount) + " müssen übrig bleiben, und zwar in möglichst wenigen Münzen. ") + "Am meisten Münzen: **" + show(best) + "** = " + money(amount) + ", das sind **" + right + "**. Mit möglichst großen Münzen wären es nur " + few + ".", G);
    }
    const p1 = 5 * G.int(9, 17), p2 = G.int(31, 72), l1 = ways(p1, (c) => c >= 5), l2 = ways(p2, () => true);
    if (p1 + p2 > worth - 20 || l1.length < 3 || l2.length < 3 || p1 === p2) return null;
    let right = 0, best = null, few = 99;
    for (const a of l1) for (const b of l2) if (a.every((x, i) => x + b[i] <= have[i])) { const s = sum(a) + sum(b); if (s > right) { right = s; best = [a, b]; } if (s < few) few = s; }
    const each = Math.max(...count(l1)) + Math.max(...count(l2)), whole = ways(p1 + p2, () => true), one = whole.length ? Math.max(...count(whole)) : null;
    if (!best || each === right || right - few < 3 || one === right) return null;
    const md = start + cap(she) + " has to pay twice: first " + money(p1) + " at a ticket machine that gives no change and does not accept coins below 5p, and then " + money(p2) + " in a small shop where the exact price has to be paid because the till is empty. Because " + her + " purse is heavy, " + she + " would like to get rid of as many coins as possible.\n\n**What is the largest number of coins that " + she + " can spend on the two together?**";
    return num("procedures", md, right, [one, each, few, right + 1, right - 1, N].filter((v) => v != null && v !== right), String, 1,
      "Beide Zahlungen greifen auf **dieselben** Münzen zu, deshalb darf man nicht jede für sich maximieren (das ergäbe " + each + ", aber so viele kleine Münzen gibt es nicht). Der Automat nimmt nichts unter 5p, die Kleinstmünzen gehören also in den Laden. Am meisten: Automat **" + show(best[0]) + "**, Laden **" + show(best[1]) + "**, zusammen **" + right + " Münzen**.", G);
  }

  // ================================================================ Identifying Similarity
  const FOLD = {
    right: { say: "the right half is folded over onto the left half", keep: ([x, y, w, h]) => [x, y, w / 2, h], flip: ([x, , w], [a, b]) => [2 * x + w - 1 - a, b], slide: ([, , w], [a, b]) => [a + w / 2, b] },
    left: { say: "the left half is folded over onto the right half", keep: ([x, y, w, h]) => [x + w / 2, y, w / 2, h], flip: ([x, , w], [a, b]) => [2 * x + w - 1 - a, b], slide: ([, , w], [a, b]) => [a - w / 2, b] },
    bottom: { say: "the bottom half is folded up onto the top half", keep: ([x, y, w, h]) => [x, y, w, h / 2], flip: ([, y, , h], [a, b]) => [a, 2 * y + h - 1 - b], slide: ([, , , h], [a, b]) => [a, b + h / 2] },
    top: { say: "the top half is folded down onto the bottom half", keep: ([x, y, w, h]) => [x, y + h / 2, w, h / 2], flip: ([, y, , h], [a, b]) => [a, 2 * y + h - 1 - b], slide: ([, , , h], [a, b]) => [a, b - h / 2] },
  };
  // the last fold at level 5: a corner of the square onto the corner opposite
  const MAIN = ([x, y], [a, b]) => [x + b - y, y + a - x], ANTI = ([x, y, w], [a, b]) => [x + w - 1 - (b - y), y + w - 1 - (a - x)];
  const CORNER = {
    "top right": { onto: "bottom left", flip: MAIN, slide: ANTI, stay: ([x, y], [a, b]) => a - x < b - y, tri: ([x, y, w]) => [[x, y], [x, y + w], [x + w, y + w]] },
    "bottom left": { onto: "top right", flip: MAIN, slide: ANTI, stay: ([x, y], [a, b]) => a - x > b - y, tri: ([x, y, w]) => [[x, y], [x + w, y], [x + w, y + w]] },
    "top left": { onto: "bottom right", flip: ANTI, slide: MAIN, stay: ([x, y, w], [a, b]) => a - x + b - y > w - 1, tri: ([x, y, w]) => [[x + w, y], [x + w, y + w], [x, y + w]] },
    "bottom right": { onto: "top left", flip: ANTI, slide: MAIN, stay: ([x, y, w], [a, b]) => a - x + b - y < w - 1, tri: ([x, y, w]) => [[x, y], [x + w, y], [x, y + w]] },
  };
  /** A sheet is folded and punched: what does it look like when it is open again? */
  function faltung(level, G) {
    const top = level >= 5, n = top ? 8 : level < 4 ? G.pick([6, 8]) : 6, kinds = G.shuffle([G.pick(["left", "right"]), G.pick(["top", "bottom"])]), steps = [];
    let box = [0, 0, n, n];
    kinds.forEach((k) => { steps.push({ k, box, f: FOLD[k] }); box = FOLD[k].keep(box); });
    const corner = top ? G.pick(Object.keys(CORNER)) : null, last = box;
    if (top) steps.push({ k: corner, box, f: CORNER[corner] });
    const cells = [];
    for (let y = box[1]; y < box[1] + box[3]; y++) for (let x = box[0]; x < box[0] + box[2]; x++) if (!top || CORNER[corner].stay(box, [x, y])) cells.push([x, y]);
    const holes = G.pickN(cells, level < 4 ? 1 : 2);
    if (holes.length > 1 && Math.abs(holes[0][0] - holes[1][0]) + Math.abs(holes[0][1] - holes[1][1]) < 2) return null;
    const key = (c) => c[1] * n + c[0], open = (h, how) => { let s = h.slice(); steps.slice().reverse().forEach((st, i) => { const w = (how || [])[steps.length - 1 - i] || "flip"; if (w !== "skip") s = s.concat(s.map((c) => st.f[w](st.box, c))); }); return uniq(s.filter(([x, y]) => x >= 0 && y >= 0 && x < n && y < n).map(key)).sort((a, b) => a - b); };
    const right = open(holes), wrong = [], put = (s) => { const t = s.join(); if (t !== right.join() && !wrong.some((w) => w.join() === t)) wrong.push(s); };
    const near = G.shuffle(cells.filter((c) => !holes.some((h) => key(h) === key(c)) && holes.some((h) => Math.abs(h[0] - c[0]) + Math.abs(h[1] - c[1]) === 1)));
    for (const c of near) { if (wrong.length >= 2) break; const i = holes.findIndex((h) => Math.abs(h[0] - c[0]) + Math.abs(h[1] - c[1]) === 1), h = holes.map((q, j) => (j === i ? c : q)); put(open(h)); }
    G.shuffle(steps.flatMap((_, i) => [["slide", i], ["slide", i], ["skip", i]])).forEach(([w, i]) => { if (wrong.length < 4) put(open(holes, steps.map((_, j) => (j === i ? w : "flip")))); });
    if (wrong.length < 4 || wrong.some((w) => w.length < right.length / 2)) return null;
    const q = 96 / n, sheet = (s) => svg(104, 104, '<rect x="4" y="4" width="96" height="96" style="fill:none;stroke:currentColor;stroke-width:1.5"/>' + line(52, 4, 52, 100, 'stroke-width="0.7" stroke-dasharray="3 3" opacity="0.6"') + line(4, 52, 100, 52, 'stroke-width="0.7" stroke-dasharray="3 3" opacity="0.6"') + s.map((c) => '<circle cx="' + (4 + q * ((c % n) + 0.5)).toFixed(1) + '" cy="' + (4 + q * (Math.floor(c / n) + 0.5)).toFixed(1) + '" r="' + (q * 0.3).toFixed(1) + '" style="fill:currentColor"/>').join(""), 128, "");
    const tell = (s) => "Holes: " + s.map((c) => "row " + (Math.floor(c / n) + 1) + " column " + ((c % n) + 1)).join(", "), opt = (s) => ({ md: tell(s), svg: sheet(s) });
    // the drawings of the steps
    const m = steps.length + 1, W = 86, pic = Array.from({ length: m }, (_, i) => {
      const ox = i * (W + 12) + 4, u = 80 / n, at = ([x, y]) => (ox + x * u).toFixed(1) + "," + (6 + y * u).toFixed(1), b = i < steps.length ? steps[i].box : last;
      const shape = i === m - 1 && top ? CORNER[corner].tri(last) : [[b[0], b[1]], [b[0] + b[2], b[1]], [b[0] + b[2], b[1] + b[3]], [b[0], b[1] + b[3]]];
      const area = i === m - 1 && !top ? [[last[0], last[1]], [last[0] + last[2], last[1]], [last[0] + last[2], last[1] + last[3]], [last[0], last[1] + last[3]]] : shape;
      let crease = "";
      if (i < steps.length) { const k = steps[i].k, [x, y, w, h] = b, l = k === "left" || k === "right" ? [[x + w / 2, y], [x + w / 2, y + h]] : k === "top" || k === "bottom" ? [[x, y + h / 2], [x + w, y + h / 2]] : k === "top right" || k === "bottom left" ? [[x, y], [x + w, y + h]] : [[x + w, y], [x, y + h]]; crease = '<polyline points="' + l.map(at).join(" ") + '" style="fill:none;stroke:var(--accent);stroke-width:2;stroke-dasharray:4 3"/>'; }
      return '<rect x="' + ox + '" y="6" width="80" height="80" style="fill:none;stroke:currentColor;stroke-width:0.7;stroke-dasharray:2 3;opacity:0.6"/><polygon points="' + area.map(at).join(" ") + '" style="fill:var(--accent);fill-opacity:0.13;stroke:currentColor;stroke-width:1.4"/>' + crease +
        (i === m - 1 ? holes.map(([x, y]) => '<circle cx="' + (ox + u * (x + 0.5)).toFixed(1) + '" cy="' + (6 + u * (y + 0.5)).toFixed(1) + '" r="' + (u * 0.3).toFixed(1) + '" style="fill:currentColor"/>').join("") : "") + word(ox + 40, 102, i === m - 1 ? "punch" : "fold " + (i + 1));
    }).join("");
    const say = steps.map((s) => (s.f.say ? s.f.say : "the " + s.k + " corner of the small square is folded onto its " + s.f.onto + " corner"));
    const md = "A square sheet of paper is folded " + (top ? "three times" : "twice") + ": first " + say[0] + ", then " + say[1] + (top ? ", and finally " + say[2] : "") + ". After that, " + (holes.length > 1 ? "two holes are" : "a hole is") + " punched through all the layers. The drawing shows the steps from left to right; the coloured lines are the lines along which the paper is folded.\n\n**What does the sheet look like when it has been unfolded again?**";
    return pickOne("similarity", md, opt(right), wrong.map(opt), "Falte **rückwärts** auf und spiegle dabei jedes Mal alle Löcher an der Faltlinie: aus " + holes.length + " werden " + steps.map((_, i) => open(holes, steps.map((__, j) => (j >= steps.length - 1 - i ? "flip" : "skip"))).length).join(", dann ") + " Löcher. Gespiegelt, nicht verschoben: Ein Loch nahe an der Faltlinie bekommt seinen Partner ebenso nahe auf der anderen Seite.",
      { svg: svg(m * (W + 12) - 4, 108, pic, 110 * m, "Folding steps; holes punched at " + holes.map(([x, y]) => "row " + (y + 1) + " column " + (x + 1)).join(" and ") + " of a " + n + " by " + n + " grid"), columns: 2 });
  }

  /** A plan with heights and the views from the sides. */
  function tuerme(level, G) {
    const top = level >= 5, w = level === 4 ? 4 : 3, h = 3;
    const P = Array.from({ length: h }, () => Array.from({ length: w }, () => G.pick([0, 1, 1, 2, 2, 3, 3, 4])));
    const cols = (p) => p[0].map((_, i) => Math.max(...p.map((r) => r[i]))), rows = (p) => p.map((r) => Math.max(...r));
    const V = { front: (p) => cols(p), back: (p) => cols(p).reverse(), right: (p) => rows(p).reverse(), left: (p) => rows(p) };
    const u = 17, view = (v, k) => v.map((x, i) => Array.from({ length: x }, (_, j) => '<rect x="' + (k + i * u) + '" y="' + (4 + (3 - j) * u) + '" width="' + u + '" height="' + u + '" style="fill:var(--accent);fill-opacity:0.22;stroke:currentColor;stroke-width:1.2"/>').join("")).join("") + line(k - 5, 4 + 4 * u, k + v.length * u + 5, 4 + 4 * u, 'stroke-width="1.8"');
    const plan = (p, k, y0) => p.map((r, y) => r.map((x, i) => '<rect x="' + (k + i * 24) + '" y="' + (y0 + y * 24) + '" width="24" height="24" style="fill:none;stroke:currentColor;stroke-width:1.2"/>' + (x ? word(k + i * 24 + 12, y0 + y * 24 + 16.5, x, 'font-size="13" font-weight="600" text-anchor="middle"') : "")).join("")).join("");
    const text = (p) => p.map((r) => r.join(" ")).join(" / ");
    if (sum(P.flat()) < 8) return null;
    const rule = "The number in each square says how many cubes are standing there, one on top of the other; " + "an empty square means that there are none. The front is at the bottom of the plan.";
    if (!top) {
      const side = level < 4 ? G.pick(["front", "left"]) : G.pick(["right", "back"]), right = V[side](P), n = right.length;
      if (right.includes(0) || new Set(right).size < 2 || right.join() === right.slice().reverse().join()) return null;
      const nearest = { front: P[h - 1], back: P[0].slice().reverse(), right: P.map((r) => r[w - 1]).reverse(), left: P.map((r) => r[0]) }[side], bump = right.map((x, i) => right.map((y, j) => (i === j ? (x < 4 && G.chance(0.5) ? x + 1 : Math.max(1, x - 1)) : y)));
      const swap = right.slice(1).map((_, i) => { const s = right.slice(); [s[i], s[i + 1]] = [s[i + 1], s[i]]; return s; });
      const o = [right.slice().reverse()].concat(G.shuffle([nearest].concat(["front", "right", "left", "back"].filter((s) => s !== side && V[s](P).length === n).map((s) => V[s](P)), bump, swap))), wrong = [];
      for (const v of o) if (v.join() !== right.join() && !wrong.some((x) => x.join() === v.join()) && v.some((x) => x)) wrong.push(v);
      const opt = (v) => ({ md: "Heights from left to right: " + v.join(", "), svg: svg(4 * u + 20, 78, view(v, (4 * u + 20 - n * u) / 2), 116, "") });
      const where = { front: "in front of the building", back: "behind the building", left: "on the left of the building", right: "on the right of the building" }[side];
      const md = "The plan shows a building made of equal wooden cubes, seen from above. " + rule + "\n\n**Which drawing shows what somebody sees who is standing " + where + " and looking straight at it?**";
      const order = { front: "die Spalten von links nach rechts", back: "die Spalten von **rechts nach links**", left: "die Zeilen von oben (hinten) nach unten (vorn)", right: "die Zeilen von **unten (vorn) nach oben** (hinten)" }[side];
      return pickOne("similarity", md, opt(right), wrong.slice(0, 4).map(opt), "Von der Seite sieht man in jeder Reihe nur den **höchsten** Turm; niedrigere davor oder dahinter ändern nichts. Wer " + { front: "vorn", back: "hinten", left: "links", right: "rechts" }[side] + " steht, sieht von links nach rechts " + order + ": **" + right.join(", ") + "**.",
        { svg: svg(w * 24 + 16, 104, plan(P, 8, 4) + word(8 + w * 12, 95, "front"), 150, "Plan from the back to the front: " + text(P)), columns: 2 });
    }
    const F = V.front(P), R = V.right(P), N = sum(P.flat()), good = (p) => V.front(p).join() === F.join() && V.right(p).join() === R.join() && sum(p.flat()) === N;
    if (F.includes(0) || R.includes(0) || R.join() === R.slice().reverse().join() || F.join() === F.slice().reverse().join() || F.join() === R.join()) return null;
    const mirror = P.map((r) => r.slice().reverse()), upside = P.slice().reverse(), change = (f) => { const p = P.map((r) => r.slice()), y = G.int(0, 2), x = G.int(0, 2); p[y][x] += f; return p[y][x] < 0 || p[y][x] > 4 ? null : p; };
    const shift = () => { const p = P.map((r) => r.slice()), a = [G.int(0, 2), G.int(0, 2)], b = [G.int(0, 2), G.int(0, 2)]; if (!p[a[0]][a[1]] || p[b[0]][b[1]] > 3 || String(a) === String(b)) return null; p[a[0]][a[1]]--; p[b[0]][b[1]]++; return p; };
    const count = [1, -1, 1, -1, 1, -1, 1, -1].map(change).filter((p) => p && V.front(p).join() === F.join() && V.right(p).join() === R.join()), wrong = [];
    if (!count.length) return null;
    for (const p of [upside, count[0]].concat(G.shuffle([mirror, shift(), shift(), shift(), upside.map((r) => r.slice().reverse())]))) if (p && !good(p) && text(p) !== text(P) && !wrong.some((q) => text(q) === text(p))) wrong.push(p);
    const opt = (p) => ({ md: "Plan from the back to the front: " + text(p), svg: svg(88, 80, plan(p, 8, 4), 104, "") });
    const md = "A building consists of exactly " + N + " equal wooden cubes, standing on the squares of a board that is three squares wide and three squares deep. The drawings show what somebody sees who is standing in front of the building, and what somebody sees who is standing on its right. The plans below show five buildings from above. " + rule + "\n\n**Which plan can belong to this building?**";
    const bad = wrong.slice(0, 4).map((p) => ({ o: opt(p), why: V.front(p).join() !== F.join() ? "Von vorn sähe man " + V.front(p).join(", ") + "." : V.right(p).join() !== R.join() ? "Von rechts sähe man " + V.right(p).join(", ") + "." : "Das sind " + sum(p.flat()) + " Würfel." }));
    return pickOne("similarity", md, opt(P), bad.map((b) => Object.assign(b.o, { why: b.why })), "Prüfe drei Bedingungen. Von vorn: höchster Turm jeder Spalte von links nach rechts, **" + F.join(", ") + "**. Von rechts: höchster Turm jeder Zeile, beginnend mit der **vordersten** (unten im Plan), **" + R.join(", ") + "**. Dazu die Summe **" + N + "**. Nur ein Plan erfüllt alle drei; bei einem anderen stimmen beide Ansichten, aber nicht die Zahl der Würfel.",
      { svg: svg(2 * 3 * u + 70, 98, view(F, 14) + view(R, 14 + 3 * u + 42) + word(14 + 1.5 * u, 92, "from the front") + word(14 + 4.5 * u + 42, 92, "from the right"), 270, "From the front: " + F.join(", ") + "; from the right: " + R.join(", ")), columns: 2 });
  }

  const WORDS = "RIVER HOUSE PLANT TRAIN LIGHT MUSIC CLOUD BREAD STONE HORSE GREEN WATER PAPER TABLE CHAIR NIGHT DREAM SMILE FRUIT KNIFE BEACH PIANO TIGER LEMON MARCH NORTH SOUTH WORLD EARTH SPOON WHEEL GLASS SUGAR CABIN".split(" ");
  const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", mod = (x, m) => ((x % m) + m) % m;
  /** A secret writing: letters are moved along the alphabet by a rule that has to be found. */
  function verschiebung(level, G) {
    const code = (s, r) => { const l = (r.rev ? s.split("").reverse() : s.split("")).map((c) => AZ.indexOf(c)); return l.map((x, i) => AZ[mod(x + (r.alt ? (i % 2 ? r.b : r.a) : r.a + r.d * i), 26)]).join(""); };
    const r = level < 4 ? { a: G.pick([-5, -4, -3, 3, 4, 5, 6]), d: 0 } : G.chance(0.5) ? { a: G.int(1, 4) * G.sign(), d: G.pick([1, 2, -1]) } : { alt: true, a: G.int(1, 5), b: -G.int(1, 5) };
    if (level >= 5) r.rev = true;
    if (!r.alt && r.d && [0, 1, 2, 3, 4].some((i) => r.a + r.d * i === 0)) return null;
    const [x, y, z] = G.pickN(WORDS, 3), ex = level < 4 ? [x] : [x, y];
    // at level 5 any rearrangement with any shifts would be allowed: with these differences only one of them fits
    if (level >= 5 && new Set(x.split("").map((c, i) => mod(AZ.indexOf(c) - AZ.indexOf(y[i]), 26))).size < 5) return null;
    // every rule of the family that fits the examples has to lead to the same answer
    const all = []; for (const rev of [false, true]) { for (let a = -12; a < 14; a++) { for (let d = -3; d <= 3; d++) all.push({ rev, a, d }); for (let b = -12; b < 14; b++) all.push({ rev, alt: true, a, b }); } }
    const fit = all.filter((q) => ex.every((s) => code(s, q) === code(s, r)));
    const right = code(z, r);
    if (uniq(fit.map((q) => code(z, q))).length !== 1) return null;
    const near = r.alt ? [{ a: r.b, b: r.a }, { a: r.a, b: r.a }, { a: r.a, b: r.b - 1 }, { a: r.a + 1, b: r.b }, { a: -r.a, b: -r.b }].map((q) => Object.assign({ alt: true, rev: r.rev }, q)) : r.d ? [{ a: r.a + r.d, d: r.d }, { a: r.a, d: 0 }, { a: r.a, d: -r.d }, { a: r.a - r.d, d: r.d }, { a: r.a + 1, d: r.d }].map((q) => Object.assign({ rev: r.rev }, q)) : [{ a: -r.a, d: 0 }, { a: r.a + 1, d: 0 }, { a: r.a - 1, d: 0 }, { a: r.a, d: 1 }, { a: r.a, d: -1 }];
    const slip = (s, i, k) => s.slice(0, i) + AZ[mod(AZ.indexOf(s[i]) + k, 26)] + s.slice(i + 1), wrong = [];
    const first = level >= 5 ? [code(z, Object.assign({}, r, { rev: false }))] : [];
    for (const w of first.concat([slip(right, G.int(1, 4), G.sign())], G.shuffle(near.map((q) => code(z, q))))) if (w !== right && !wrong.includes(w)) wrong.push(w);
    if (wrong.length < 4) return null;
    const how = r.alt ? "abwechselnd " + Math.abs(r.a) + " vor und " + Math.abs(r.b) + " zurück" : r.d ? "um " + [0, 1, 2, 3, 4].map((i) => (r.a + r.d * i > 0 ? "+" : "−") + Math.abs(r.a + r.d * i)).join(", ") : "um " + Math.abs(r.a) + (r.a > 0 ? " nach vorn" : " zurück");
    const md = "Two friends write to each other in a secret code. For every word they follow the same rule" + (level < 4 ? "" : ", which consists of " + (level < 5 ? "moving each letter along the alphabet; how far it is moved depends on its place in the word" : "two steps: one of them changes the order of the letters, the other moves each letter along the alphabet by a number that depends on its place")) + ". After Z the alphabet begins again with A, and before A comes Z.\n\n" + ex.map((s) => "- **" + s + "** becomes **" + code(s, r) + "**.").join("\n") + "\n\n" + AZ.split("").join(" ") + "\n\n**What does " + z + " become?**";
    return pickOne("similarity", md, right, wrong.slice(0, 4), "Vergleiche " + ex[0] + " und " + code(ex[0], r) + " Buchstabe für Buchstabe" + (r.rev ? ", aber **von hinten**: Vorwärts gelesen ergeben die Abstände keine Ordnung, für " + ex[0].split("").reverse().join("") + " dagegen schon" : "") + ". Die Regel: " + (r.rev ? "erst das Wort umdrehen, dann " : "") + "jeden Buchstaben verschieben, und zwar **" + how + "**. " + (ex[1] ? ex[1] + " → " + code(ex[1], r) + " bestätigt sie. " : "") + "Aus " + z + (r.rev ? " wird " + z.split("").reverse().join("") + " und daraus" : " wird") + " **" + right + "**.");
  }

  /** Descriptions of a walk that lead to the same place. */
  function wegbeschreibung(level, G) {
    const top = level >= 5, k = level < 4 ? 3 : level < 5 ? 4 : 5, DIR = ["north", "east", "south", "west"], TURN = { 1: "right", 3: "left", 2: "round" };
    const make = () => ({ f: top ? G.int(0, 3) : 0, s: Array.from({ length: k }, () => G.int(1, 5)), t: Array.from({ length: k - 1 }, () => G.pick(level < 4 ? [1, 3] : [1, 3, 1, 3, 2])) });
    const end = (w) => { let d = w.f, x = 0, y = 0; w.s.forEach((l, i) => { if (i) d = (d + w.t[i - 1]) % 4; x += [0, 1, 0, -1][d] * l; y += [1, 0, -1, 0][d] * l; }); return { x, y, d }; };
    const same = (p, q) => p.x === q.x && p.y === q.y && (!top || p.d === q.d), txt = (w) => (top ? "Start facing " + DIR[w.f] + ": " : "") + w.s.map((l, i) => (i ? "turn " + TURN[w.t[i - 1]] + ", " : "") + l + "00 m").join("; ");
    const A = make(), a = end(A);
    if (Math.abs(a.x) + Math.abs(a.y) < 2 || A.t.filter((t) => t === 2).length > 1 || (a.x === 0 && a.y > 0)) return null;
    const pool = Array.from({ length: 700 }, make).filter((w) => w.t.filter((t) => t === 2).length < 2 && txt(w) !== txt(A)), right = pool.find((w) => same(end(w), a) && (level < 4 || w.t.join() !== A.t.join()));
    if (!right) return null;
    const wrong = [], put = (w) => { if (w && wrong.length < 4 && !same(end(w), a) && !wrong.some((v) => txt(v) === txt(w)) && txt(w) !== txt(right)) wrong.push(w); };
    if (top) put(pool.find((w) => { const e = end(w); return e.x === a.x && e.y === a.y && e.d !== a.d; }));
    if (top && !wrong.length) return null;
    put(pool.find((w) => { const e = end(w); return e.x === -a.x && e.y === a.y && a.x; })); // left and right confused
    pool.filter((w) => { const e = end(w); return Math.abs(e.x - a.x) + Math.abs(e.y - a.y) <= 2; }).slice(0, 12).forEach((w) => put(w));
    if (wrong.length < 4) return null;
    const [n, she, her] = G.pick(PEOPLE), place = (e) => [e.x ? Math.abs(e.x) + "00 m " + (e.x > 0 ? "östlich" : "westlich") : "", e.y ? Math.abs(e.y) + "00 m " + (e.y > 0 ? "nördlich" : "südlich") : ""].filter(Boolean).join(" und ") || "am Bahnhof", blick = ["Norden", "Osten", "Süden", "Westen"];
    const md = "The streets of a new town run exactly from north to south and from east to west. " + n + " is standing in front of the station" + (top ? "" : ", facing north") + ", and follows these directions:\n\n> " + txt(A) + ".\n\n“Turn round” means that " + she + " faces the opposite way. " + (top ? "The five walks below also begin in front of the station.\n\n**Which of them ends at the same place as " + her + " walk, with the walker facing the same way as " + n + "?**" : "The five walks below also begin in front of the station, facing north.\n\n**Which of them ends at the same place as " + her + " walk?**");
    const tell = (w) => { const e = end(w); return place(e) + (top ? ", Blick nach " + blick[e.d] : ""); };
    const o = pickOne("similarity", level < 4 ? md.replace("“Turn round” means that " + she + " faces the opposite way. ", "") : md, txt(right), wrong.map((w) => ({ md: txt(w), why: "Endet " + tell(w) + "." })),
      "Rechne für jeden Weg aus, wie weit er insgesamt nach Osten oder Westen und nach Norden oder Süden führt; Abbiegen gilt immer relativ zur **Blickrichtung**. " + n + " landet " + tell(A) + ". Genau dort endet auch **" + txt(right) + "**" + (top ? ", und die Blickrichtung stimmt überein. Ein anderer Weg führt zum selben Ort, aber mit falscher Blickrichtung" : "") + ".");
    return o;
  }

  /** The same mixture, described in another way. */
  function mischung(level, G) {
    const K = G.pick([["syrup", "water", "drink", "tastes exactly the same"], ["blue paint", "yellow paint", "green", "has exactly the same shade"], ["cement", "sand", "dry mixture", "has exactly the same strength"]]), unit = K[0] === "cement" ? "g" : "ml", big = unit === "g" ? "kilogram" : "litre";
    const DE = { syrup: "Sirup", water: "Wasser", "blue paint": "blaue Farbe", "yellow paint": "gelbe Farbe", cement: "Zement", sand: "Sand", "orange juice": "Orangensaft", "grape juice": "Traubensaft", "red paint": "rote Farbe", "white paint": "weiße Farbe", oats: "Haferflocken", nuts: "Nüsse", raisins: "Rosinen" }, d0 = DE[K[0]], d1 = DE[K[1]];
    const red = (l) => { const g = l.reduce((x, y) => G.gcd(x, y)); return l.map((x) => x / g); }, id = (l) => red(l).join(":");
    if (level === 4) {
      const J = G.pick([["orange juice", "grape juice", "water"], ["red paint", "white paint", "yellow paint"], ["oats", "nuts", "raisins"]]), u = J[0] === "oats" ? "g" : "ml", r = red([G.int(1, 6), G.int(1, 6), G.int(1, 6)]), S = sum(r);
      if (new Set(r).size < 3) return null;
      const F = {
        ml: ([a, b, c]) => { const k = 10 * G.int(3, 12); return a * k + " " + u + " of " + J[0] + ", " + b * k + " " + u + " of " + J[1] + " and " + c * k + " " + u + " of " + J[2]; },
        pct: ([a, b, c]) => { const s = a + b + c, p = [a, b].map((x) => (100 * x) / s); return p.every(Number.isInteger) ? p[0] + "% " + J[0] + ", " + p[1] + "% " + J[1] + ", and the rest " + J[2] : null; },
        total: ([a, b, c]) => { const k = 10 * G.int(3, 9); return a * k + " " + u + " of " + J[0] + " and " + b * k + " " + u + " of " + J[1] + " in a total of " + (a + b + c) * k + " " + u + ", the rest being " + J[2]; },
        parts: ([a, b, c]) => J[0] + ", " + J[1] + " and " + J[2] + " in the ratio " + a + " : " + b + " : " + c,
      };
      const st = G.pick(["ml", "total", "parts"]), out = (l, no) => { for (const f of G.shuffle(Object.keys(F))) if (f !== no) { const t = F[f](l); if (t) return cap(t); } return null; };
      const [a, b, c] = r, W = G.shuffle([[a, c, b], [b, a, c], [a + 1, b, c], [a, b + 1, c], [a, b, c + 1], [a, b, S], [c, b, a]]).filter((l) => id(l) !== id(r)), wrong = [];
      for (const l of W) if (!wrong.some((w) => id(w) === id(l))) wrong.push(l);
      if (wrong.length < 4) return null;
      const md = "A mixture is made in the following way:\n\n> " + cap(F[st](r)) + ".\n\nThe five mixtures below consist of the same three ingredients, but the amounts are described in different ways. Which of them is the largest does not matter.\n\n**Which of them has exactly the same composition?**";
      return pickOne("similarity", md, out(r, st), wrong.slice(0, 4).map((l) => ({ md: out(l), why: "Verhältnis " + red(l).join(" : ") + "." })), "Bring alles auf das kleinste ganzzahlige Verhältnis " + J.map((j) => DE[j]).join(" : ") + ". Das Original ergibt **" + r.join(" : ") + "**. »In a total of« nennt die Gesamtmenge; der dritte Anteil ist die Differenz. Bei Prozentangaben fehlt der Rest bis 100 %.");
    }
    const F = {
      ml: ([a, b]) => { const k = 10 * G.int(3, 14); return a * k + " " + unit + " of " + K[0] + " mixed with " + b * k + " " + unit + " of " + K[1]; },
      total: ([a, b]) => { const k = 10 * G.int(3, 14); return a * k + " " + unit + " of " + K[0] + " in " + (a + b) * k + " " + unit + " of the finished mixture"; },
      pct: ([a, b]) => { const p = (100 * a) / (a + b); return Number.isInteger(p) ? "A mixture of which " + p + "% is " + K[0] : null; },
      per: ([a, b]) => { const p = (1000 * a) / b; return Number.isInteger(p) && p % 10 === 0 ? p + " " + unit + " of " + K[0] + " for every " + big + " of " + K[1] : null; },
      parts: ([a, b]) => cap(NUMW[a] || String(a)) + " part" + (a > 1 ? "s" : "") + " of " + K[0] + " to " + (NUMW[b] || b) + " part" + (b > 1 ? "s" : "") + " of " + K[1],
    };
    const out = (l, no) => { const g = red(l); for (const f of G.shuffle(Object.keys(F))) if (f !== no && (f !== "parts" || Math.max(...g) <= 10)) { const t = F[f](g); if (t) return t; } return null; };
    let r, stem, ex, traps = [];
    if (level < 4) {
      r = red([G.int(1, 5), G.int(2, 9)]); if (r[0] >= r[1]) return null;
      const st = G.pick(["ml", "total"]); stem = "A " + K[2] + " is made in the following way:\n\n> " + F[st](r) + ".\n\n"; ex = "Das Original enthält " + d0 + " und " + d1 + " im Verhältnis **" + r.join(" : ") + "**, also " + r[0] + " von " + (r[0] + r[1]) + " Teilen."; traps = [r, st];
    } else {
      const p = red([G.int(1, 4), G.int(1, 6)]), q = red([G.int(1, 4), G.int(1, 6)]), v = 100 * G.int(2, 9), w = 100 * G.int(2, 9), extra = 50 * G.int(1, 8);
      if (id(p) === id(q) || v === w || v % sum(p) || w % sum(q)) return null;
      const a = (v * p[0]) / sum(p) + (w * q[0]) / sum(q), b = v + w - a + extra; r = red([a, b]);
      if (Math.max(...r) > 12) return null;
      stem = "One container holds " + v + " " + unit + " of a mixture of " + K[0] + " and " + K[1] + " in the ratio " + p.join(" : ") + ". Another holds " + w + " " + unit + " of a mixture of the same ingredients in the ratio " + q.join(" : ") + ". Both are emptied into a large bowl, and " + extra + " " + unit + " of " + K[1] + " is added. Everything is stirred well.\n\n";
      ex = "Rechne in Mengen, nicht in Verhältnissen: Im ersten Gefäß sind " + (v * p[0]) / sum(p) + " " + unit + " " + d0 + ", im zweiten " + (w * q[0]) / sum(q) + " " + unit + ", zusammen " + a + " " + unit + ". Dazu kommen " + b + " " + unit + " " + d1 + " (samt den " + extra + " " + unit + "). Das ist **" + r.join(" : ") + "**. Verhältnisse zu addieren (" + p[0] + " + " + q[0] + " zu " + p[1] + " + " + q[1] + ") wäre falsch, weil die Mengen verschieden sind.";
      traps = [r, "", red([p[0] + q[0], p[1] + q[1]]), red([a, b - extra])];
    }
    const [a, b] = r, W = traps.slice(2).concat(G.shuffle([[a, a + b], [a + 1, b], [a, b + 1], b > 1 ? [a, b - 1] : null, a > 1 ? [a - 1, b] : null, a < b ? [a, b - a] : null, [a + 1, b + 1]].filter(Boolean))), wrong = [];
    const part = (l) => l[0] / sum(l);
    for (const l of W) if (l[1] > 0 && Math.abs(part(l) - part(r)) > 0.015 && !wrong.some((w) => Math.abs(part(w) - part(l)) < 0.005) && Math.max(...red(l)) < 25 && out(l)) wrong.push(l);
    const right = out(r, level < 4 ? traps[1] : null);
    if (wrong.length < 4 || !right) return null;
    return pickOne("similarity", stem + "The five mixtures below consist of the same two ingredients and nothing else, but the amounts are described in different ways.\n\n**Which of them " + K[3] + "?**", right, wrong.slice(0, 4).map((l) => ({ md: out(l), why: "Verhältnis " + red(l).join(" : ") + "." })),
      ex + " »In … of the finished mixture« nennt das Ganze, »for every " + big + " of " + K[1] + "« dagegen nur den anderen Teil. Dasselbe Verhältnis hat **" + right + "**.");
  }

  /** Vessels made of blocks, and how the water rises in them. */
  function gefaess(level, G) {
    const k = level < 4 ? 2 : level < 5 ? 3 : 4, back = level >= 5;
    const make = () => ({ w: Array.from({ length: k }, () => G.pick([1, 2, 3, 4, 6])), h: Array.from({ length: k }, () => G.pick([2, 3, 4])) });
    const norm = (v) => { const T = sum(v.w.map((x, i) => x * v.h[i])), H = sum(v.h), p = [[0, 0]]; let t = 0, y = 0; v.w.forEach((x, i) => { t += x * v.h[i]; y += v.h[i]; p.push([t / T, y / H]); }); return p; };
    const at = (p, t) => { let i = 1; while (i < p.length - 1 && p[i][0] < t) i++; const [a, b] = [p[i - 1], p[i]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0] || 1); };
    const gap = (u, v) => { const p = norm(u), q = norm(v); let m = 0; for (let t = 0.02; t < 1; t += 0.02) m = Math.max(m, Math.abs(at(p, t) - at(q, t))); return m; };
    const V = make();
    if (V.w.some((x, i) => i && x === V.w[i - 1]) || V.w.some((x, i) => i && Math.max(x, V.w[i - 1]) / Math.min(x, V.w[i - 1]) < 1.5)) return null;
    const inv = { w: V.w.map((x) => 12 / x / 2), h: V.h.slice() }, rev = { w: V.w.slice().reverse(), h: V.h.slice().reverse() }, list0 = [rev, back ? null : inv].concat(G.shuffle(perms(V.w.map((_, i) => i)).map((o) => ({ w: o.map((i) => V.w[i]), h: o.map((i) => V.h[i]) }))).slice(0, 6), Array.from({ length: 30 }, make).filter((u) => u.w.every((x, i) => !i || x !== u.w[i - 1]))), wrong = [];
    for (const u of list0) if (u && wrong.length < 4 && gap(u, V) >= 0.15 && wrong.every((w) => gap(u, w) >= 0.13)) wrong.push(u);
    if (wrong.length < 4) return null;
    const tank = (v, W) => { const H = sum(v.h), uy = 76 / H, ux = 74 / 6; let y = 82, s = "", up = "", dn = ""; v.w.forEach((x, i) => { const y2 = y - v.h[i] * uy, l = 45 - (x * ux) / 2, r = 45 + (x * ux) / 2; up += (i ? "L" : "M") + l.toFixed(1) + " " + y.toFixed(1) + "L" + l.toFixed(1) + " " + y2.toFixed(1); dn = "L" + r.toFixed(1) + " " + y2.toFixed(1) + "L" + r.toFixed(1) + " " + y.toFixed(1) + dn; y = y2; }); const cut = dn.indexOf("L", 1); s = '<path d="M' + dn.slice(1) + up.replace("M", "L") + '" style="fill:var(--accent);fill-opacity:0.1;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round"/>'; void cut; return svg(90, 88, s, W, "Tank, sections from the bottom to the top: " + sections(v)); };
    const sections = (v) => v.w.map((x, i) => "width " + x + " height " + v.h[i]).join("; ");
    const graph = (v, W) => svg(112, 88, line(12, 78, 108, 78, 'stroke-width="1.2"') + line(12, 78, 12, 4, 'stroke-width="1.2"') + '<polyline points="' + norm(v).map(([t, y]) => (12 + 92 * t).toFixed(1) + "," + (78 - 70 * y).toFixed(1)).join(" ") + '" style="fill:none;stroke:var(--accent);stroke-width:2.6;stroke-linejoin:round"/>' + word(106, 87, "time", 'font-size="8" text-anchor="end"') + word(16, 10, "height", 'font-size="8"'), W, "Graph through the points (percentage of the time, percentage of the height): " + pts(v));
    const pts = (v) => norm(v).map(([t, y]) => "(" + (100 * t).toFixed(1) + ", " + (100 * y).toFixed(1) + ")").join(" ");
    const og = (v) => ({ md: "Graph: " + pts(v), svg: graph(v, 140) }), ot = (v) => ({ md: "Tank: " + sections(v), svg: tank(v, 116) });
    const say = "Water runs evenly into " + (back ? "one of the five tanks shown below" : "the tank in the drawing") + " until it is full. Seen from the front, the tanks have different widths at different heights; from the front to the back they all measure the same everywhere. ".replace("the tanks have", back ? "the tanks have" : "the tank has").replace("they all measure", back ? "they all measure" : "it measures");
    const slope = V.w.map((x, i) => (i ? (x > V.w[i - 1] ? "breiter → flacher" : "schmaler → steiler") : "Start"));
    const ex = "Je **breiter** eine Stelle, desto langsamer steigt das Wasser, desto flacher ist dort der Graph; nichts daran ist gekrümmt, weil die Wände senkrecht sind. Von unten nach oben: " + slope.slice(1).join(", dann ") + ". Außerdem dauert ein Abschnitt umso länger, je mehr Wasser hineinpasst (Breite mal Höhe). Der umgekehrte Graph (oben und unten vertauscht) ist die häufigste Falle.";
    return back ? pickOne("similarity", say + "The graph shows how the height of the water changed in the course of time.\n\n**Which tank was it?**", ot(V), wrong.map(ot), ex, { svg: graph(V, 260), columns: 2 })
      : pickOne("similarity", say + "\n\n**Which graph shows how the height of the water changes in the course of time?**", og(V), wrong.map(og), ex, { svg: tank(V, 150), columns: 2 });
  }

  /** Bars for each month, and the line of what has come together so far. */
  function summenkurve(level, G) {
    const n = 6, M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"], b = Array.from({ length: n }, () => G.int(1, 9)), run = (l, s, c) => { let t = s || 0; return l.map((x) => (t += x - (c || 0))); };
    if (new Set(b).size < 4) return null;
    const S = G.pick([["trees planted", "A town has planted trees", "hundreds of trees"], ["bicycles sold", "A shop has sold bicycles", "dozens of bicycles"], ["books borrowed", "A small library has lent books", "hundreds of books"]]);
    const swap = (l, i) => { const s = l.slice(); [s[i], s[i + 1]] = [s[i + 1], s[i]]; return s; };
    const chart = (l, kind, m, W, big) => { const max = 2 * Math.ceil(m / 2), w = big ? 260 : 104, h = big ? 124 : 84, sx = (w - 22) / n, y = (v) => h - 14 - ((h - (big ? 34 : 24)) * v) / max, f = 'font-size="' + (big ? 10 : 9) + '" text-anchor="middle"';
      const grid = [0, 0.5, 1].map((q) => line(18, y(max * q), w - 2, y(max * q), 'stroke-width="0.6" opacity="0.35"') + word(9, y(max * q) + 3, Math.round(max * q * 10) / 10, f)).join("");
      return svg(w, h, grid + l.map((v, i) => word(20 + sx * (i + 0.5), h - 3, big ? M[i] : M[i][0], f)).join("") + (kind === "bar" ? l.map((v, i) => '<rect x="' + (20 + sx * i + sx * 0.18).toFixed(1) + '" y="' + y(v).toFixed(1) + '" width="' + (sx * 0.64).toFixed(1) + '" height="' + (y(0) - y(v)).toFixed(1) + '" style="fill:var(--accent)"/>' + (big ? word(20 + sx * (i + 0.5), y(v) - 3, v, 'font-size="10" text-anchor="middle"') : "")).join("") : '<polyline points="' + l.map((v, i) => (20 + sx * (i + 0.5)).toFixed(1) + "," + y(v).toFixed(1)).join(" ") + '" style="fill:none;stroke:var(--accent);stroke-width:2.2"/>' + l.map((v, i) => '<circle cx="' + (20 + sx * (i + 0.5)).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="2.2" style="fill:var(--accent)"/>' + (big ? word(20 + sx * (i + 0.5), y(v) - 6, v, 'font-size="10" text-anchor="middle"') : "")).join("")), W, (kind === "bar" ? "Bars" : "Line") + " from January to June: " + l.join(", ")); };
    const need = (right, l, min) => { const w = []; for (const x of l) if (x && x.every((v) => v >= 0) && Math.max(...x.map((v, i) => Math.abs(v - right[i]))) >= min && w.every((q) => Math.max(...x.map((v, i) => Math.abs(v - q[i]))) >= min)) w.push(x); return w.length < 4 ? null : w.slice(0, 4); };
    const give = (kind, max) => (l) => ({ md: (kind === "bar" ? "Bars" : "Line") + " from January to June: " + l.join(", "), svg: chart(l, kind, max, 160) });
    const swaps = G.shuffle([0, 1, 2, 3, 4]).map((i) => swap(b, i)), total = sum(b);
    if (level < 4) {
      const right = run(b), min = Math.max(3, total * 0.1), wrong = need(right, [run(b.slice().reverse()), b].concat(G.shuffle(swaps.concat(perms([0, 1, 2]).map((o) => o.map((i) => b[i]).concat(b.slice(3))), perms([3, 4, 5]).map((o) => b.slice(0, 3).concat(o.map((i) => b[i]))))).map((l) => run(l))), min);
      if (!wrong) return null;
      return pickOne("similarity", S[1] + " for six months. The bars show the number for each month, in " + S[2] + ".\n\n**Which line shows the total number since the beginning of January at the end of each month?**", give("line", total)(right), wrong.map(give("line", total)),
        "Die Linie zählt **zusammen**: " + right.join(", ") + ". Sie kann nie fallen, und sie steigt dort am steilsten, wo der Balken am höchsten ist (" + M[b.indexOf(Math.max(...b))] + "). Wer nur die Balkenspitzen verbindet, bekommt die Monatswerte, nicht die Summe.", { svg: chart(b, "bar", Math.max(...b), 340, true), columns: 2 });
    }
    if (level < 5) {
      const line0 = run(b), wrong = need(b, [b.slice().reverse()].concat(G.shuffle(swaps.concat([b.map((_, i) => b[(i + 1) % n]), b.map((_, i) => b[(i + 5) % n]), b.map((v) => 10 - v), b.slice().sort((x, y) => x - y)]))), 3);
      if (!wrong) return null;
      return pickOne("similarity", S[1] + " for six months. The line shows the total number since the beginning of January at the end of each month, in " + S[2] + ".\n\n**Which bars show the number for each single month?**", give("bar", 9)(b), wrong.map(give("bar", 9)),
        "Der Balken eines Monats ist der **Zuwachs** der Linie: " + b.map((v, i) => M[i] + " " + (i ? line0[i] + " − " + line0[i - 1] + " = " : "") + v).join(", ") + ". Steil bedeutet hoher Balken, flach bedeutet niedriger Balken; wie hoch die Linie schon ist, spielt keine Rolle.", { svg: chart(line0, "line", total, 340, true), columns: 2 });
    }
    const c = G.int(3, 6), s = G.int(4, 12), right = run(b, s, c), min = 3;
    if (right.some((v) => v < 1 || v > 24) || Math.max(...right) - Math.min(...right) < 5 || b.includes(c)) return null;
    const wrong = need(right, [run(b, s), run(b, 0, c).every((v) => v >= 0) ? run(b, 0, c) : null, run(b, s + c, c), b].filter(Boolean).concat(G.shuffle(swaps.map((l) => run(l, s, c)).concat([run(b.slice().reverse(), s, c), b.map((v) => v + s), run(b.map((v) => 2 * c - v), s, c), run(b, s - c, c)]))).filter((l) => Math.max(...l) < 28), min);
    if (!wrong) return null;
    const max = Math.max(...right, ...wrong.flat());
    return pickOne("similarity", "At the beginning of January there were " + s + " million litres of water in a small reservoir. The bars show how much water flowed into it in each month, in millions of litres. In every one of these months, the town used exactly " + c + " million litres from the reservoir; nothing else was lost.\n\n**Which line shows how much water there was in the reservoir at the end of each month?**", give("line", max)(right), wrong.map(give("line", max)),
      "Jeden Monat ändert sich der Stand um **Zufluss − " + c + "**. Vom Anfang " + s + " aus: " + right.map((v, i) => M[i] + " " + (i ? right[i - 1] : s) + " + " + b[i] + " − " + c + " = " + v).join(", ") + ". Die Linie steigt genau dann, wenn der Balken höher ist als " + c + ", auch wenn er niedriger ist als der Balken davor.", { svg: chart(b, "bar", Math.max(...b), 340, true), columns: 2 });
  }

  /** Changes of price that have the same effect on every price. */
  function rabatt(level, G) {
    const hard = level >= 4, top = level >= 5, near = (x, y) => Math.abs(x - y) < 1e-9;
    const Q = [-50, -40, -30, -25, -20, -15, -10, -5, 5, 10, 15, 20, 25, 30, 40, 50, 60];
    // a step: { q } in per cent or { f } in pounds; a chain is an affine map p -> m p + c
    const eff = (l) => l.reduce(([m, c], s) => (s.q != null ? [m * (1 + s.q / 100), c * (1 + s.q / 100)] : [m, c + s.f]), [1, 0]), eq = (x, y) => near(x[0], y[0]) && near(x[1], y[1]);
    const one = (s) => (s.q != null ? (s.q < 0 ? "reduced" : "raised") + " by " + String(Math.abs(s.q)) + "%" : (s.f < 0 ? "reduced" : "raised") + " by £" + Math.abs(s.f)), say = (l) => (l.length === 1 ? "Every price is " + one(l[0]) + "." : "Every price is first " + l.map(one).join(", then ") + ".");
    const q = (x) => ({ q: x }), f = (x) => ({ f: x });
    let A;
    if (!top) { A = Array.from({ length: hard ? 3 : 2 }, () => q(G.pick(Q))); if (new Set(A.map((s) => s.q)).size < A.length || !A.some((s) => s.q > 0) || !A.some((s) => s.q < 0)) return null; } else {
      const x = G.pick(Q), y = G.pick(Q), z = G.pick([5, 10, 15, 20, 25, 30, 40]) * G.sign(); if (x === y || Math.abs(x) > 40 || Math.abs(y) > 40) return null;
      A = G.pick([[q(x), f(z), q(y)], [f(z), q(x), q(y)]]);
    }
    const a = eff(A), nice = (x) => near(x * 10, Math.round(x * 10));
    if (a[0] < 0.4 || a[0] > 1.8 || near(a[0], 1)) return null;
    const single = Math.round((a[0] - 1) * 1e6) / 1e4, pairs = []; for (const x of Q) for (const y of Q) if (x !== y) pairs.push([q(x), q(y)]);
    let good, bad;
    if (!top) {
      good = pairs.filter((l) => eq(eff(l), a) && say(l) !== say(A)); if (nice(single)) good.push([q(single)]);
      const plain = sum(A.map((s) => s.q)), round = (x) => Math.round(x * 10) / 10;
      bad = [plain ? [q(plain)] : [q(single > 0 ? -5 : 5)]].concat(G.shuffle([[q(round(-single))], [q(round(single + 2))], [q(round(single - 2))], [q(round((single + plain) / 2 + 1))]].concat(G.shuffle(pairs.filter((l) => Math.abs(eff(l)[0] - a[0]) < 0.06 && !eq(eff(l), a))).slice(0, 4))));
    } else {
      const m = single, c = near(a[1], Math.round(a[1])) ? Math.round(a[1]) : 0; if (!nice(m) || !near(c, Math.round(c)) || !c) return null;
      const before = Math.round((c / a[0]) * 1e6) / 1e6, m1 = q(m); good = [[m1, f(c)]]; if (near(before, Math.round(before)) && before !== c) good.push([f(before), m1]);
      const z = A.find((s) => s.f != null).f, pct = sum(A.map((s) => s.q || 0));
      bad = [[m1, f(z)], [f(c), m1], pct ? [q(pct), f(c)] : null, pct ? [q(pct), f(z)] : null, [f(z), m1], [m1, f(c + (c > 0 ? 2 : -2))], [m1, f(-c)], near(before, Math.round(before)) ? [m1, f(before)] : null].filter(Boolean);
      bad = [bad[0]].concat(G.shuffle(bad.slice(1)));
    }
    good = good.filter((l) => !l.some((s) => s.q != null && (s.q <= -90 || s.q > 95 || near(s.q, 0)) || s.f === 0));
    if (!good.length) return null;
    const right = G.pick(good), wrong = [];
    const far = (x, y) => Math.abs(x[0] - y[0]) > 0.009 || Math.abs(x[1] - y[1]) > 0.9;
    for (const l of bad) if (far(eff(l), a) && !l.some((s) => (s.q != null && (s.q <= -90 || s.q > 95 || near(s.q, 0))) || s.f === 0) && !wrong.some((w) => !far(eff(w), eff(l)) || say(w) === say(l))) wrong.push(l);
    if (wrong.length < 4) return null;
    const P = top ? 200 : 100, val = (l) => { const [m, c] = eff(l); return money(100 * (m * P + c)); }, chain = (l) => { let p = P; return ["£" + P].concat(l.map((s) => { p = s.q != null ? p * (1 + s.q / 100) : p + s.f; return money(100 * p); })).join(" → "); };
    const md = "In the course of a year, " + G.pick(["a furniture shop", "a wine merchant", "a shop for musical instruments", "a camera shop"]) + " changes all its prices " + (hard ? "three times" : "twice") + ". Nothing is rounded.\n\n> " + say(A) + "\n\n“Reduced by 20%” always refers to the price immediately before that step" + (top ? "; no article costs less than £100" : "") + ".\n\n**Which one of the following has the same effect on every price?**";
    return pickOne("similarity", md, say(right), wrong.slice(0, 4).map((l) => ({ md: say(l), why: "Aus £" + P + " würden " + val(l) + "." })),
      "Prozente nacheinander werden **multipliziert**, nicht addiert: " + A.map((s) => (s.q != null ? "× " + de(1 + s.q / 100) : (s.f < 0 ? "− £" : "+ £") + Math.abs(s.f))).join(", ") + ". Aus £" + P + ": " + chain(A) + ". " + (top ? "Insgesamt gilt: neuer Preis = " + de(Math.round(a[0] * 1e6) / 1e6) + " × alter Preis " + (a[1] < 0 ? "− " : "+ ") + "£" + de(Math.abs(Math.round(a[1] * 1e6) / 1e6)) + ". Ein fester Betrag wird von allen **späteren** Prozenten miterfasst, deshalb zählt die Reihenfolge. " : "Das ist insgesamt der Faktor " + String(Math.round(a[0] * 1e6) / 1e6).replace(".", ",") + ". ") + "Dasselbe leistet: **" + say(right) + "** (" + chain(right) + ")");
  }

  // ================================================================ Registration
  const reg = (type, o) => { for (const k of Object.keys(o)) LW.taraVorlagen[type][k] = (level, G, params) => { const s = o[k](level, G, params); return s ? Object.assign(s, { md: s.md.replace(/ +\n/g, "\n").replace(/\n{3,}/g, "\n\n"), vorlage: k }) : null; }; };
  reg("relevant", { fluege, paesse, zweidiagramme, farbe, wohnung, pakete, zutaten });
  reg("procedures", { tore, sitzordnung, pruefungsplan, becken, zusammen, takte, wurf, route, muenzen });
  reg("similarity", { faltung, tuerme, verschiebung, wegbeschreibung, mischung, gefaess, summenkurve, rabatt });

  // the tools for the templates of the areas (tara-bereiche.js and the files after it)
  LW.taraKit = { LABEL, NUMW, PEOPLE, money, clock, dur, durDe, de, sum, uniq, cap, table, turned, list, perms, subsets, groupings, num, pickOne, inOrder, svg, line, word };

  /** Templates that really become harder at level 5 (Meister), not only longer. */
  LW.taraMeister = {
    relevant: ["fluege", "paesse", "zweidiagramme", "farbe", "wohnung", "pakete", "zutaten"],
    procedures: ["tore", "sitzordnung", "pruefungsplan", "becken", "zusammen", "takte", "route", "muenzen"],
    similarity: ["faltung", "tuerme", "verschiebung", "wegbeschreibung", "gefaess", "summenkurve", "rabatt"],
  };
})();
