import Foundation
import LernwerkCore
import UIKit

/// Plausible progress for screenshots and the first look (-LWDemo YES). Nothing of it is saved or sent.
@MainActor
enum DemoData {
    static func fill(_ model: AppModel) {
        let now = Date()
        let cal = Calendar.current
        var s = LearnerState()
        s.dailyGoal = 30

        // finished lessons: id, days ago, questions missed at the first try
        let finished: [(String, Int, Int)] = [
            ("ana1-logik", 13, 1),
            ("eth-feldforschung", 12, 0),
            ("oek-markt", 10, 1),
            ("cs50-suche", 8, 1),
            ("ana1-supremum", 6, 2),
            ("la1-linkomb", 5, 0),
            ("eth-gabe", 4, 1),
            ("oek-smith", 3, 0),
            ("cs50-informiert", 2, 1),
            ("ana1-induktion", 1, 1),
        ]
        for (id, ago, missed) in finished {
            guard let hit = find(model, id), let meta = model.meta(hit.course, hit.lesson) else { continue }
            let day = cal.date(byAdding: .day, value: -ago, to: cal.startOfDay(for: now)) ?? now
            let when = day.addingTimeInterval(17.5 * 3600)
            let ids = meta.reviewableStepIDs
            let results = ids.enumerated().map { i, step in
                StepResult(stepId: step, lessonId: id, type: "choice", correct: true, firstTry: i >= missed, attempts: i >= missed ? 1 : 2, revealed: false)
            }
            let score = Double(ids.count - min(missed, ids.count)) / Double(max(1, ids.count))
            s.record(FinishedLesson(lessonId: id, mode: "lesson", results: results, score: score, seconds: 420 + ids.count * 45),
                     course: hit.course, meta: meta, now: when)
        }

        // reviews on the days the cards came due, so the intervals look lived-in
        let startOfToday = cal.startOfDay(for: now)
        for key in s.cards.keys.sorted() {
            guard var card = s.cards[key] else { continue }
            let seed = key.unicodeScalars.reduce(0) { $0 &+ Int($1.value) }
            var round = 0
            while card.due < startOfToday && round < 8 {
                let pick = (seed + round) % 9
                let quality = pick == 0 ? 2 : (pick < 3 ? 3 : 5)
                let at = card.due
                card = Scheduler.review(card, quality: quality, now: at)
                let dayKey = DayKey.key(for: at)
                var stat = s.days[dayKey] ?? DayStat()
                stat.xp += 2 + (quality >= 4 ? 1 : 0)
                stat.reviews += 1
                stat.seconds += 30
                s.days[dayKey] = stat
                round += 1
            }
            s.cards[key] = card
        }

        // a little done today, a lesson half way through
        var today = s.days[DayKey.key(for: now)] ?? DayStat()
        today.xp += 14
        today.reviews += 5
        today.seconds += 240
        s.days[DayKey.key(for: now)] = today
        s.noteProgress(lessonID: "oek-elastizitaet", courseID: "oekonomik", step: 4, now: now.addingTimeInterval(-3600))

        func addNote(_ lessonID: String, daysAgo: Double, sent: Bool, _ text: String) {
            guard let hit = find(model, lessonID) else { return }
            let target = model.vaultTarget(course: hit.course, lesson: hit.lesson, meta: model.meta(hit.course, hit.lesson))
            var note = LearnNote(courseId: hit.course.id, lessonId: lessonID, lessonTitle: hit.lesson.title, stepId: nil,
                                 vaultPath: target.path, vaultTitle: target.title, text: text, now: now.addingTimeInterval(-daysAgo * 86_400))
            if sent {
                note.sentText = text
            } else {
                let event = LearnBridge.noteEvent(note, course: hit.course, tag: model.subject(of: hit.course)?.tag)
                s.outbox.append(event)
                note.queuedEventID = event.id
            }
            s.notes.append(note)
        }

        addNote("oek-elastizitaet", daysAgo: 0.04, sent: false, #"""
        > [!warning] Stolperstelle
        > Elastizität ist nicht die Steigung. Auf einer Geraden bleibt die Steigung gleich, die Elastizität ändert sich von Punkt zu Punkt.

        Umsatz steigt bei einer Preissenkung nur, solange die Nachfrage elastisch ist, also $|\varepsilon| > 1$.
        """#)
        addNote("ana1-supremum", daysAgo: 6, sent: true, #"""
        > [!important] Kernaussage
        > Das Supremum ist die kleinste obere Schranke. Es muss nicht in der Menge liegen: Für $M = \{1 - \tfrac{1}{n} : n \in \mathbb{N}\}$ ist $\sup M = 1$, aber $1 \notin M$.

        So prüfe ich es: $s$ ist obere Schranke, und zu jedem $\varepsilon > 0$ gibt es ein $x \in M$ mit $x > s - \varepsilon$.
        """#)
        addNote("eth-gabe", daysAgo: 4, sent: true, #"""
        Mauss: Eine Gabe ist nie ganz freiwillig. Sie verpflichtet dreifach, zum Geben, zum Annehmen und zum Erwidern.

        > [!example] Beispiel
        > Im Kula-Ring wandern Halsketten im Uhrzeigersinn und Armreifen in die Gegenrichtung. Es geht um Ansehen und Beziehungen, nicht um Nutzen.
        """#)
        addNote("cs50-suche", daysAgo: 8, sent: true, #"""
        > [!question] Offene Frage
        > Warum findet die Breitensuche den kürzesten Weg und die Tiefensuche nicht?

        Die Breitensuche nimmt immer den ältesten Knoten aus der Warteschlange und erkundet so Schicht für Schicht nach Abstand vom Start. Der erste Weg zum Ziel ist darum der kürzeste.
        """#)

        s.bridgeFeatures = [LearnBridge.feature]
        s.bridgePluginVersion = "1.3.0"
        s.lastPush = now.addingTimeInterval(-3 * 3600)
        model.state = s

        // some training on the unlocked topics: a little on Leicht and Mittel, one topic up to Schwer
        for (offset, item) in model.unlockedTopics.prefix(5).enumerated() {
            var p = PracticeStat()
            let reached = [3, 2, 1, 2, 0][offset]
            for level in 1...4 where level <= max(1, reached) {
                p.tasks[level - 1] = 6 * (level == reached ? 2 : 1)
                p.correct[level - 1] = level <= reached ? 5 : 3
                p.best[level - 1] = level <= reached ? 0.83 : 0.5
            }
            p.rounds = reached + 1
            p.lastLevel = max(1, reached)
            p.lastAt = now.addingTimeInterval(-Double(offset + 1) * 9000)
            model.state.practice[PracticeStat.key(course: item.course.id, topic: item.topic.id)] = p
        }
    }

    static func find(_ model: AppModel, _ lessonID: String) -> (course: Course, lesson: LessonRef)? {
        for course in model.courses {
            if let lesson = course.lessons.first(where: { $0.id == lessonID }) { return (course, lesson) }
        }
        return nil
    }
}

extension DemoData {
    /// One graded essay, one that waits for feedback, and the profile that follows from them.
    static func fillEssays(_ model: AppModel) {
        guard let index = model.essays.index, let prompt = index.prompt("tara-luck"), let part = index.part("ganz") else { return }
        let criteria = index.criteria.map(\.id)
        let today = DayKey.key(for: Date())
        let graded = """
        ---
        title: "Hypocrites can be right"
        type: essay
        essay: "demo-graded"
        created: \(today)
        thema: "tara-hypocrisy"
        format: tara
        teil: ganz
        sprache: en
        status: bewertet
        punkte_frage: 4
        punkte_position: 4
        punkte_argument: 3
        punkte_gegen: 2
        punkte_beispiel: 3
        punkte_aufbau: 4
        punkte_sprache: 3
        staerke: "Die Position steht im ersten Absatz und nennt ihre Bedingung."
        naechster_schritt: "Den Einwand so stark machen, dass seine Vertreter zustimmen würden."
        ---
        ## Feedback
        **Urteil:** Eine klare These mit einem schwachen Gegenargument.

        ### Absatz 2
        > Some people say that hypocrites are bad.

        Das ist noch kein Einwand gegen deine These, sondern ein Urteil über Personen. Der stärkere Einwand lautet: Wer ein Prinzip selbst nicht lebt, liefert einen Hinweis, dass es sich nicht leben lässt.

        ## Abschrift
        Whether a principle is true does not depend on who states it.
        """
        let profile = """
        ---
        type: essayprofil
        schwerpunkte: [gegen, argument]
        hinweis: "Deine Einwände bleiben zu schwach, um deine These zu prüfen."
        uebung: gegen
        themen: [tara-price, ppe-obey]
        ---
        """
        model.essays.loadDemo(notes: [EssayNote(path: "Essays/Demo.md", markdown: graded, criteria: criteria)].compactMap { $0 },
                              profile: EssayProfile(markdown: profile))
        let draft = EssayDraft(promptId: prompt.id, format: prompt.format, part: part.id, lang: prompt.lang, title: prompt.title,
                               task: index.task(prompt, part: part), minutes: 40, startedAt: Date().addingTimeInterval(-38 * 60))
        let sheet = UIGraphicsImageRenderer(size: CGSize(width: 600, height: 800)).image { c in
            UIColor.white.setFill()
            c.fill(CGRect(x: 0, y: 0, width: 600, height: 800))
            UIColor.systemBlue.withAlphaComponent(0.6).setFill()
            for i in 0..<16 { c.fill(CGRect(x: 50, y: 70 + i * 42, width: i % 5 == 4 ? 260 : 490, height: 5)) }
        }
        if let data = sheet.jpegData(compressionQuality: 0.7) { _ = model.essays.submit(draft, pages: [data], note: "") }
    }
}

extension AppModel {
    /// Launch arguments for screenshots and quick checks: -LWLesson <id> [-LWStep <n>] opens a lesson,
    /// -LWReview YES a review of the due cards.
    func openLaunchTarget() {
        let defaults = UserDefaults.standard
        guard presentedLesson == nil else { return }
        #if DEBUG
        if FinishProbe.isOn {
            Task { await FinishProbe.run(self) }
            return
        }
        #endif
        if let id = defaults.string(forKey: "LWLesson"), let hit = DemoData.find(self, id) {
            start(hit.course, hit.lesson, fromStart: true)
            let step = defaults.integer(forKey: "LWStep")
            if step > 0 { presentedLesson?.resumeAt = step }
            return
        }
        if let topicID = defaults.string(forKey: "LWPractice") {
            for c in courses {
                if let t = c.practiceTopics.first(where: { $0.id == topicID }) {
                    startPractice(c, t, level: max(1, defaults.integer(forKey: "LWLevel")))
                    return
                }
            }
        }
        if defaults.bool(forKey: "LWReview") { startReview() }
    }
}

#if DEBUG
/// Finish probe of the CI: plays one session of every kind to its end and closes it again, twice, and writes what it
/// reached to Documents/probe.txt. A crash shows as a missing last line; scripts/finish-probe.sh collects the report.
@MainActor
enum FinishProbe {
    static let isOn = UserDefaults.standard.bool(forKey: "LWProbe")
    /// The training round asks for one more round, once per pass.
    static var wantsRound: Bool {
        defer { rounds += 1 }
        return rounds % 2 == 0
    }

    /// The screen as a picture, once per name. The app takes it itself: on a slow runner simctl comes long after the
    /// summary is gone. It waits first: there the screen follows seconds behind the state.
    static func takePicture(_ name: String) async {
        guard !pictures.contains(name) else { return }
        try? await Task.sleep(nanoseconds: 6_000_000_000)
        guard !pictures.contains(name), let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first,
              let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first,
              let window = scene.windows.first(where: { $0.isKeyWindow }) ?? scene.windows.first else { return }
        pictures.insert(name)
        let image = UIGraphicsImageRenderer(bounds: window.bounds).image { _ in
            _ = window.drawHierarchy(in: window.bounds, afterScreenUpdates: true)
        }
        try? image.pngData()?.write(to: dir.appendingPathComponent("bild-\(name).png"))
    }

    /// Where the player stands, for the log when a session does not come to its end.
    static var state = ""

    private static var rounds = 0
    private static var pictures: Set<String> = []
    private static var lines: [String] = []

    /// The keyboard opens for every question; the log keeps one line per session and outcome.
    static func noteKeyboard(_ text: String) {
        if !lines.contains(text) { log(text) }
    }

    static func log(_ text: String) {
        lines.append(text)
        guard let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
        try? lines.joined(separator: "\n").appending("\n").write(to: dir.appendingPathComponent("probe.txt"), atomically: true, encoding: .utf8)
    }

    static func run(_ model: AppModel) async {
        func topic(_ id: String) -> (Course, PracticeTopic)? {
            for c in model.courses { if let t = c.practiceTopics.first(where: { $0.id == id }) { return (c, t) } }
            return nil
        }
        // rounds at test pace ask finished and skipped lessons: a few of each test count as finished here
        for id in ["tm-implikation", "tm-notwendig", "tara-ct-conclusion", "tara-ct-evidence", "tara-ps-procedures"] {
            guard let hit = DemoData.find(model, id) else { continue }
            var p = LessonProgress(courseId: hit.course.id)
            p.completedAt = Date()
            model.state.lessons[id] = p
        }
        func round(_ id: String, master: Bool) {
            guard let c = model.course(id) else { return }
            model.setMasterRound(c, master)
            model.startDrill(c)
        }
        let kinds: [(String, () -> Void)] = [
            // first of all: closing this round was the last thing the app did before it ended
            ("Tagesrunde TARA", { round("tara", master: false) }),
            ("Tagesrunde TMUA", { round("tmua", master: false) }),
            ("Meisterrunde TARA", { round("tara", master: true) }),
            ("Lektion", { if let hit = DemoData.find(model, "eth-gabe") { model.start(hit.course, hit.lesson, fromStart: true) } }),
            ("Training", { if let hit = topic("folgen") { model.startPractice(hit.0, hit.1, level: 2) } }),
            ("Klausur", { if let c = model.course("analysis-1") { model.startExam(c) } }),
            ("Tagesmix", { model.startMix() }),
            ("Wiederholung", { model.startReview() }),
            ("Rätsel", { _ = model.startRandomPuzzle() }),
        ]
        for pass in 1...2 {
            for (name, start) in kinds {
                log("Start \(name) \(pass)")
                model.selectedTab = pass == 1 ? .learn : .review
                if pass == 2 {
                    // the test cards, with the choice between test level and master level
                    await takePicture("ueben")
                }
                start()
                guard model.presentedLesson != nil else { log("nicht gestartet: \(name)"); continue }
                // closed for good once nothing is on screen for longer than the pause before a follow-up round
                var quiet = 0, waited = 0
                while quiet < 4 && waited < 240 {
                    try? await Task.sleep(nanoseconds: 500_000_000)
                    waited += 1
                    quiet = model.presentedLesson == nil ? quiet + 1 : 0
                }
                log(waited < 240 ? "Zu \(name) \(pass)" : "Zeit abgelaufen: \(name) \(pass), \(state)")
                model.presentedLesson = nil
                try? await Task.sleep(nanoseconds: 800_000_000)
            }
        }
        log("ENDE")
    }
}
#endif
