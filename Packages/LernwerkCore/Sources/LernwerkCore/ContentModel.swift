import Foundation

// The shell only needs the outline of the content. Lesson steps stay opaque JSON that the web runtime renders,
// so new step types and widgets ship without an app update.

public struct CourseIndex: Codable, Sendable {
    public var schema: Int
    /// All courses in display order.
    public var courses: [String]
    /// Subject folders grouping the courses; older indexes have none.
    public var subjects: [Subject]?
}

/// A subject folder on the home screen, e.g. Mathematik with Analysis I, Lineare Algebra I and Stochastik.
/// It mirrors a subject folder of the vault (02 Wiki/<Fach>); `tag` is the wiki02 tag new notes get.
public struct Subject: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var symbol: String
    public var color: String
    public var tag: String?
    public var courses: [String]

    public init(id: String, title: String, symbol: String, color: String, tag: String? = nil, courses: [String]) {
        self.id = id
        self.title = title
        self.symbol = symbol
        self.color = color
        self.tag = tag
        self.courses = courses
    }
}

public struct VaultLink: Codable, Hashable, Sendable {
    public var path: String
    public var title: String

    public init(path: String, title: String) {
        self.path = path
        self.title = title
    }
}

public struct LessonRef: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var minutes: Int?
    public var ref: String?
    public var status: String?

    public init(id: String, title: String, minutes: Int? = nil, ref: String? = nil, status: String? = nil) {
        self.id = id
        self.title = title
        self.minutes = minutes
        self.ref = ref
        self.status = status
    }

    public var isReady: Bool { status != "soon" }
}

public struct Chapter: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var ref: String?
    public var lessons: [LessonRef]
    /// Planned week of a stage (TMUA guide), as yyyy-MM-dd; the course page marks the current one.
    public var from: String?
    public var to: String?

    public init(id: String, title: String, ref: String? = nil, lessons: [LessonRef], from: String? = nil, to: String? = nil) {
        self.id = id
        self.title = title
        self.ref = ref
        self.lessons = lessons
        self.from = from
        self.to = to
    }

    private static let day: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = .current
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    public var fromDate: Date? { from.flatMap { Self.day.date(from: $0) } }
    public var toDate: Date? { to.flatMap { Self.day.date(from: $0) } }

    /// The planned week contains the given day.
    public func isCurrent(on date: Date = Date(), calendar: Calendar = .current) -> Bool {
        guard let a = fromDate, let b = toDate else { return false }
        let d = calendar.startOfDay(for: date)
        return d >= calendar.startOfDay(for: a) && d <= calendar.startOfDay(for: b)
    }

    /// The planned week lies before the given day.
    public func isPast(on date: Date = Date(), calendar: Calendar = .current) -> Bool {
        guard let b = toDate else { return false }
        return calendar.startOfDay(for: date) > calendar.startOfDay(for: b)
    }
}

/// A timed test in the style of an admission test (TMUA): a fixed number of tasks from named topics, multiple choice.
public struct Paper: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var subtitle: String?
    public var minutes: Int
    public var count: Int
    public var level: Int?
    public var topics: [String]
    /// "tmua" (the default: options A to H, estimated score 1 to 9) or "tara" (options A to E, raw score).
    public var format: String?
    /// "test": the levels rise from Mittel to Experte as in the test, instead of `level` for every task.
    public var profile: String?

    public init(id: String, title: String, subtitle: String? = nil, minutes: Int, count: Int, level: Int? = nil, topics: [String], format: String? = nil,
                profile: String? = nil) {
        self.id = id
        self.title = title
        self.subtitle = subtitle
        self.minutes = minutes
        self.count = count
        self.level = level
        self.topics = topics
        self.format = format
        self.profile = profile
    }

    public var testFormat: String { format ?? "tmua" }
}

/// An exam from a file, courses/<course>/exams/<id>.json: an Abitur or university exam, a TARA module or a whole test.
/// The runtime runs the file (parts with their own time, tasks from lessons or generators, written tasks the learner
/// marks against the expected answer); the app lists it, starts it and keeps the result.
public struct ExamRef: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var subtitle: String?
    /// "abitur" (Bewertungseinheiten, Notenpunkte), "uni" (Punkte, Note 1,0 to 5,0), "tmua" or "tara" (raw score per module).
    public var format: String
    public var minutes: Int
    /// What the exam covers, a sentence or two for the start sheet.
    public var about: String?
    /// Every task comes from a generator, so the whole exam can also run on one chosen level.
    public var levels: Bool?

    public init(id: String, title: String, subtitle: String? = nil, format: String, minutes: Int, about: String? = nil, levels: Bool? = nil) {
        self.id = id
        self.title = title
        self.subtitle = subtitle
        self.format = format
        self.minutes = minutes
        self.about = about
        self.levels = levels
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        title = try c.decode(String.self, forKey: .title)
        subtitle = try? c.decodeIfPresent(String.self, forKey: .subtitle)
        format = (try? c.decode(String.self, forKey: .format)) ?? "abitur"
        minutes = (try? c.decode(Int.self, forKey: .minutes)) ?? 60
        about = try? c.decodeIfPresent(String.self, forKey: .about)
        levels = try? c.decodeIfPresent(Bool.self, forKey: .levels)
    }

    public static func path(course: String, exam: String) -> String { "courses/\(course)/exams/\(exam).json" }
}

/// A lab: a free playground (a lesson file courses/<course>/labs/<id>.json with the lab widget) and build tasks from
/// generators, in training rounds on four levels. Labs live in the Üben tab.
public struct LabRef: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var summary: String?
    /// SF Symbol of the lab.
    public var symbol: String?
    /// Generators of the build tasks.
    public var tasks: [String]?
    /// Tasks per round.
    public var count: Int?

    public init(id: String, title: String, summary: String? = nil, symbol: String? = nil, tasks: [String]? = nil, count: Int? = nil) {
        self.id = id
        self.title = title
        self.summary = summary
        self.symbol = symbol
        self.tasks = tasks
        self.count = count
    }

    public static func path(course: String, lab: String) -> String { "courses/\(course)/labs/\(lab).json" }

    /// The build tasks as a training topic of their own; it is not listed among the course's training topics.
    public var taskTopic: PracticeTopic? {
        guard let gens = tasks, !gens.isEmpty else { return nil }
        return PracticeTopic(id: "lab-" + id, title: title, summary: summary, gens: gens, count: count ?? 5)
    }
}

/// Courses that were merged into others: progress, cards, training, exams, mistakes and notes move along.
public enum CourseAliases {
    public static let map: [String: String] = ["stochastik": "mathe-oberstufe"]
}

/// Questions that moved into another lesson when a lesson was split, as "lesson#step": their cards move along.
/// The lesson they left names them under "moved", so the runtime finds them there for an older app as well.
public enum StepMoves {
    public static let map: [String: String] = [
        "ana1-cauchy#bw-beweis": "ana1-bolzano#bw-beweis",
        "ana1-cauchy#v2": "ana1-cauchyfolgen#v2",
        "ana1-abbildungen#v3": "ana1-bild-urbild#v3",
        "ana1-ableitung#v3": "ana1-umkehr#v3",
        "ana1-absolut#tf3": "ana1-cauchyprodukt#tf3",
        "ana1-abzaehlbar#beweis": "ana1-ueberabzaehlbar#beweis",
        "ana1-abzaehlbar#diagonale": "ana1-ueberabzaehlbar#diagonale",
        "ana1-abzaehlbar#scheinbeweis": "ana1-ueberabzaehlbar#scheinbeweis",
        "ana1-abzaehlbar#v2": "ana1-ueberabzaehlbar#v2",
        "ana1-abzaehlbar#v4": "ana1-ueberabzaehlbar#v4",
        "ana1-abzaehlbar#x41": "ana1-ueberabzaehlbar#x41",
        "ana1-binom#neu3": "ana1-ungleichungen#neu3",
        "ana1-exp#v2": "ana1-winkelfunktionen#v2",
        "ana1-exp#v3": "ana1-winkelfunktionen#v3",
        "ana1-gleichmaessig#v4": "ana1-funktionenreihen#v4",
        "ana1-induktion#bernoulli-schritt": "ana1-ungleichungen#bernoulli-schritt",
        "ana1-induktion#potenz": "ana1-potenzen#potenz",
        "ana1-integrierbar#g1": "ana1-hauptsatz#g1",
        "ana1-integrierbar#g3": "ana1-hauptsatz#g3",
        "ana1-kompakt#tf1": "ana1-stetigkeit#tf1",
        "ana1-kriterien#leibniz": "ana1-absolut#leibniz",
        "ana1-kriterien#v3": "ana1-absolut#v3",
        "ana1-kriterien#v4": "ana1-winkelfunktionen#v4",
        "ana1-logik#beispielsatz": "ana1-beweise#beispielsatz",
        "ana1-logik#strategien": "ana1-beweise#strategien",
        "ana1-mengen#aequivalenz": "ana1-relationen#aequivalenz",
        "ana1-mengen#klassen": "ana1-relationen#klassen",
        "ana1-mengen#neu4": "ana1-relationen#neu4",
        "ana1-mengen#v4": "ana1-relationen#v4",
        "ana1-mengen#x41": "ana1-relationen#x41",
        "ana1-metrik#v4": "ana1-abschluss#v4",
        "ana1-riemann#integral": "ana1-hauptsatz#integral",
        "ana1-riemann#monoton-beweis": "ana1-integrierbar#monoton-beweis",
        "ana1-riemann#v2": "ana1-integrierbar#v2",
        "ana1-riemann#v3": "ana1-integraleigenschaften#v3",
        "ana1-stetigkeit#neu1": "ana1-funktionsgrenzwerte#neu1",
        "ana1-stetigkeit#neu2": "ana1-funktionsgrenzwerte#neu2",
        "ana1-stetigkeit#v2": "ana1-funktionsgrenzwerte#v2",
        "ana1-supremum#beweis-inf": "ana1-vollstaendigkeit#beweis-inf",
        "ana1-supremum#q-luecke": "ana1-vollstaendigkeit#q-luecke",
        "ana1-supremum#v1": "ana1-vollstaendigkeit#v1",
        "ana1-supremum#v4": "ana1-vollstaendigkeit#v4",
        "ana1-supremum#v5": "ana1-vollstaendigkeit#v5",
        "ana1-supremum#x41": "ana1-vollstaendigkeit#x41",
        "ana1-wurzel#dicht-beweis": "ana1-dichtheit#dicht-beweis",
        "ana1-wurzel#irrational": "ana1-dichtheit#irrational",
        "ana1-wurzel#irrational-welche": "ana1-dichtheit#irrational-welche",
        "ana1-wurzel#neu3": "ana1-dichtheit#neu3",
        "ana1-wurzel#v1": "ana1-dichtheit#v1",
        "ana1-wurzel#v2": "ana1-dichtheit#v2",
        "ana1-wurzel#v4": "ana1-dichtheit#v4",
        "ana1-zws#maximum": "ana1-kompakt#maximum",
        "ana1-zws#v3": "ana1-kompakt#v3",
    ]
}

/// A short round at test pace for an admission test: a few tasks from the course's training topics, weak ones first,
/// with a clock and the solutions at the end.
public struct Drill: Codable, Hashable, Sendable {
    public var title: String?
    public var count: Int
    public var minutes: Int
    public var level: Int?
    /// "tmua" or "tara": letters and result as in the test.
    public var format: String?
    /// The training topics a round draws from; all of the course when nil.
    public var topics: [String]?
    /// The same round above test level, offered beside the usual one.
    public var meister: DrillVariant?

    public init(title: String? = nil, count: Int, minutes: Int, level: Int? = nil, format: String? = nil, topics: [String]? = nil,
                meister: DrillVariant? = nil) {
        self.title = title
        self.count = count
        self.minutes = minutes
        self.level = level
        self.format = format
        self.topics = topics
        self.meister = meister
    }

    /// The name of the round, also in the list of results.
    public var name: String { title ?? "Tagesrunde" }

    /// The round at master level, with the values of the usual one where `meister` names none; nil when there is none.
    public var masterRound: Drill? {
        guard let meister else { return nil }
        return Drill(title: meister.title ?? "Meisterrunde", count: meister.count ?? count, minutes: meister.minutes ?? minutes,
                     level: meister.level ?? 4, format: format, topics: meister.topics ?? topics)
    }

    /// The round on a chosen level: from the level of the master round on it is that round, below it the usual one with
    /// its tasks on the level. Without a choice the usual round.
    public func round(level: Int?) -> Drill {
        guard let level else { return self }
        if let master = masterRound, level >= (master.level ?? 4) { return master }
        var round = self
        round.level = level
        return round
    }

    /// The names results of this course's rounds can have.
    public var names: Set<String> { Set([name, masterRound?.name].compactMap { $0 }) }
}

/// What the round at master level does differently from the usual one.
public struct DrillVariant: Codable, Hashable, Sendable {
    public var title: String?
    public var count: Int?
    public var minutes: Int?
    public var level: Int?
    public var topics: [String]?

    public init(title: String? = nil, count: Int? = nil, minutes: Int? = nil, level: Int? = nil, topics: [String]? = nil) {
        self.title = title
        self.count = count
        self.minutes = minutes
        self.level = level
        self.topics = topics
    }
}

/// TMUA scores run from 1.0 to 9.0; this estimate scales the share of correct answers to 40 questions.
/// Anchors from the vault (Prüfungsstruktur TMUA): about 26 of 40 gave 7.0, about 34 of 40 gave 8.0.
/// Mirrors tmuaScore in lw.js.
public enum TMUAScale {
    public static func score(correct: Int, total: Int) -> Double {
        guard total > 0 else { return 1 }
        let raw = Double(correct) / Double(total) * 40
        let points: [(Double, Double)] = [(0, 1), (5, 2), (10, 3.2), (15, 4.4), (20, 5.6), (26, 7), (34, 8), (37, 8.5), (40, 9)]
        for i in 1..<points.count where raw <= points[i].0 {
            let f = (raw - points[i - 1].0) / (points[i].0 - points[i - 1].0)
            return ((points[i - 1].1 + f * (points[i].1 - points[i - 1].1)) * 10).rounded() / 10
        }
        return 9
    }
}

/// A training topic: generated tasks on one theme, unlocked by finishing the lesson `after`.
/// The runtime turns the generator names into fresh tasks on each level of the course.
public struct PracticeTopic: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var summary: String?
    public var after: String?
    public var gens: [String]
    public var count: Int?
    /// A topic open from the start (no `after`) can still sit in a chapter.
    public var chapter: String?

    public init(id: String, title: String, summary: String? = nil, after: String? = nil, gens: [String], count: Int? = nil, chapter: String? = nil) {
        self.id = id
        self.title = title
        self.summary = summary
        self.after = after
        self.gens = gens
        self.count = count
        self.chapter = chapter
    }
}

public struct Course: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var title: String
    public var subtitle: String?
    public var description: String?
    public var color: String
    public var symbol: String
    public var vault: String?
    public var chapters: [Chapter]
    public var practice: [PracticeTopic]?
    /// Timed papers (TMUA).
    public var papers: [Paper]?
    /// Wrong generated tasks of training and papers go into a mistake log.
    public var mistakeLog: Bool?
    /// Exams from files (Abitur, university, TARA).
    public var exams: [ExamRef]?
    /// A short round at test pace (admission tests).
    public var drill: Drill?
    /// First day of the planned test window of an admission test, yyyy-MM-dd.
    public var testDate: String?
    /// Labs (free playground plus build tasks), shown in the Üben tab.
    public var labs: [LabRef]?
    /// The course map of theorems and proofs (Satz-Netz), a file in the course folder: "netz.json".
    public var netz: String?
    /// How many levels its generated tasks have: 5 with Meister (TMUA, TARA), otherwise 4.
    public var levels: Int?

    /// The highest level of training and exams: 4 (Experte) or 5 (Meister).
    public var topLevel: Int { levels == 5 ? 5 : 4 }

    public var lessons: [LessonRef] { chapters.flatMap(\.lessons) }
    public var examFiles: [ExamRef] { exams ?? [] }
    public var labList: [LabRef] { labs ?? [] }

    /// The planned test day as a date (local midnight).
    public var testDay: Date? {
        guard let testDate else { return nil }
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = .current
        f.dateFormat = "yyyy-MM-dd"
        return f.date(from: testDate)
    }
    public var readyLessons: [LessonRef] { lessons.filter(\.isReady) }
    public var practiceTopics: [PracticeTopic] { practice ?? [] }

    /// Training topics belonging to a chapter: those unlocked by one of its lessons.
    public func practiceTopics(in chapter: Chapter) -> [PracticeTopic] {
        let ids = Set(chapter.lessons.map(\.id))
        return practiceTopics.filter { $0.after.map(ids.contains) ?? ($0.chapter == chapter.id) }
    }

    public func chapter(of lessonID: String) -> Chapter? {
        chapters.first { $0.lessons.contains { $0.id == lessonID } }
    }

    public func lessonPath(_ lessonID: String) -> String { "courses/\(id)/lessons/\(lessonID).json" }
}

/// What the shell reads from a lesson file: everything except the step contents.
public struct LessonMeta: Codable, Hashable, Sendable {
    public struct Step: Codable, Hashable, Sendable {
        public var id: String?
        public var type: String
        public var review: Bool?
        public var hasGoal: Bool
        /// Generated steps name their generator; a training round with it covers the lesson.
        public var gen: String?

        enum CodingKeys: String, CodingKey { case id, type, review, goal, gen }

        public init(from decoder: Decoder) throws {
            let c = try decoder.container(keyedBy: CodingKeys.self)
            id = try c.decodeIfPresent(String.self, forKey: .id)
            type = (try? c.decode(String.self, forKey: .type)) ?? "text"
            review = try c.decodeIfPresent(Bool.self, forKey: .review)
            hasGoal = c.contains(.goal)
            gen = try? c.decodeIfPresent(String.self, forKey: .gen)
        }

        public func encode(to encoder: Encoder) throws {
            var c = encoder.container(keyedBy: CodingKeys.self)
            try c.encodeIfPresent(id, forKey: .id)
            try c.encode(type, forKey: .type)
            try c.encodeIfPresent(review, forKey: .review)
            try c.encodeIfPresent(gen, forKey: .gen)
        }
    }

    /// The generators the lesson's generated steps use.
    public var gens: Set<String> { Set(steps.compactMap(\.gen)) }

    public var id: String
    public var title: String
    public var subtitle: String?
    public var source: String?
    public var vault: [VaultLink]?
    public var steps: [Step]

    /// Step ids as the runtime assigns them ("s1", "s2", ... when a step has none).
    public var stepIDs: [String] { steps.enumerated().map { $0.element.id ?? "s\($0.offset + 1)" } }

    /// Question types the runtime knows; mirrors QUESTION_TYPES in lw.js.
    public static let questionTypes: Set<String> = [
        "choice", "multi", "truefalse", "numeric", "cloze", "order", "match", "sort", "reveal", "gen",
        "spot", "proof", "estimate", "timeline", "quadrant", "gang",
    ]

    /// Question steps worth repeating, mirroring LW.reviewable in the runtime.
    public var reviewableStepIDs: [String] {
        steps.enumerated().compactMap { offset, step in
            let id = step.id ?? "s\(offset + 1)"
            if step.review == false { return nil }
            if Self.questionTypes.contains(step.type) { return id }
            if step.type == "widget", step.hasGoal, step.review == true { return id }
            return nil
        }
    }
}

public struct RuntimeInfo: Codable, Sendable {
    public var api: Int
    public var version: String
    public var minShell: Int
    public var katex: String?
}

/// Messages the runtime posts through window.webkit.messageHandlers.lw.
public enum RuntimeMessage: Sendable, Equatable {
    case loaded
    case ready(steps: Int)
    case progress(index: Int, total: Int, answered: Bool)
    /// giveUpLabel: text of the second button, "Lösung" when the runtime sends none (exams send "Überspringen").
    case primary(label: String, enabled: Bool, style: String, canGiveUp: Bool, giveUpLabel: String?)
    case feedback(correct: Bool, isSelfCheck: Bool, invalid: Bool)
    case finished(FinishedLesson)
    case error(String)
    /// From the learning path page: open a lesson, or start training on a topic at a level.
    case open(courseId: String, lessonId: String)
    case practice(courseId: String, topicId: String, level: Int)
    /// An exam part begins (or the exam ends): which aids are allowed now.
    case tools(calculator: Bool, formulas: Bool)
    /// A puzzle changed: a hint was opened, the solution shown, or it was solved.
    case puzzle(PuzzleInfo)
    /// A widget asks to open a vault note (only sent when LW.start got vaultLinks: true).
    case vault(path: String, title: String?)
    /// From the course map (Satz-Netz): open one guided proof on its own.
    case proof(courseId: String, lessonId: String, stepId: String)
    /// A guided proof was led to its end (not sent from exams).
    case gang(GangOutcome)
    case unknown

    /// A body from the page made safe for JSONSerialization: NaN and Infinity become null, dates ISO text, and what
    /// JSON cannot hold drops out. JSONSerialization raises an Objective-C exception on such values, which `try?`
    /// cannot catch; the app closed now and then at the end of a round.
    static func jsonSafe(_ value: Any) -> Any? {
        switch value {
        case let s as String: return s
        case let n as NSNumber: return n.doubleValue.isFinite ? n : NSNull()
        case is NSNull: return value
        case let d as [String: Any]:
            var out: [String: Any] = [:]
            for (k, v) in d { if let x = jsonSafe(v) { out[k] = x } }
            return out
        case let a as [Any]: return a.map { jsonSafe($0) ?? NSNull() }
        case let date as Date: return ISO8601DateFormatter().string(from: date)
        default: return nil
        }
    }

    public static func parse(_ body: Any) -> RuntimeMessage {
        // made safe first: several cases serialise the body again
        guard let dict = jsonSafe(body) as? [String: Any], let type = dict["type"] as? String else { return .unknown }
        func int(_ k: String) -> Int { (dict[k] as? NSNumber)?.intValue ?? 0 }
        func bool(_ k: String) -> Bool { (dict[k] as? NSNumber)?.boolValue ?? false }
        switch type {
        case "loaded": return .loaded
        case "ready": return .ready(steps: int("steps"))
        case "progress": return .progress(index: int("index"), total: int("total"), answered: bool("answered"))
        case "primary":
            return .primary(label: dict["label"] as? String ?? "Weiter", enabled: bool("enabled"), style: dict["style"] as? String ?? "continue",
                            canGiveUp: bool("canGiveUp"), giveUpLabel: dict["giveUpLabel"] as? String)
        case "feedback": return .feedback(correct: bool("correct"), isSelfCheck: bool("self"), invalid: bool("invalid"))
        case "error": return .error(dict["message"] as? String ?? "Unbekannter Fehler")
        case "open":
            guard let course = dict["courseId"] as? String, let lesson = dict["lessonId"] as? String else { return .unknown }
            return .open(courseId: course, lessonId: lesson)
        case "practice":
            guard let course = dict["courseId"] as? String, let topic = dict["topicId"] as? String else { return .unknown }
            return .practice(courseId: course, topicId: topic, level: max(1, min(PracticeStat.levels, int("level"))))
        case "tools":
            let calculator = (dict["calculator"] as? NSNumber)?.boolValue ?? true
            let formulas = (dict["formulas"] as? NSNumber)?.boolValue ?? true
            return .tools(calculator: calculator, formulas: formulas)
        case "vault":
            guard let path = dict["path"] as? String, !path.isEmpty else { return .unknown }
            return .vault(path: path, title: dict["title"] as? String)
        case "proof":
            guard let course = dict["courseId"] as? String, let lesson = dict["lessonId"] as? String,
                  let step = dict["stepId"] as? String else { return .unknown }
            return .proof(courseId: course, lessonId: lesson, stepId: step)
        case "gang":
            return GangOutcome.parse(dict).map { .gang($0) } ?? .unknown
        case "puzzle":
            guard JSONSerialization.isValidJSONObject(dict), let data = try? JSONSerialization.data(withJSONObject: dict),
                  let info = try? JSONDecoder().decode(PuzzleInfo.self, from: data) else { return .unknown }
            return .puzzle(info)
        case "finished":
            // a wrong generated task comes along as an object; it is kept as JSON text
            var d = dict
            if var results = d["results"] as? [[String: Any]] {
                for i in results.indices {
                    if let task = results[i]["task"], !(task is String), JSONSerialization.isValidJSONObject(task),
                       let data = try? JSONSerialization.data(withJSONObject: task), let text = String(data: data, encoding: .utf8) {
                        results[i]["task"] = text
                    }
                }
                d["results"] = results
            }
            // a score that was not a finite number arrives as null; the round still counts, with 0
            if !(d["score"] is NSNumber) { d["score"] = 0 }
            guard JSONSerialization.isValidJSONObject(d), let data = try? JSONSerialization.data(withJSONObject: d),
                  let f = try? JSONDecoder().decode(FinishedLesson.self, from: data) else { return .unknown }
            return .finished(f)
        default: return .unknown
        }
    }
}

public struct StepResult: Codable, Sendable, Equatable {
    public var stepId: String
    public var lessonId: String?
    public var type: String
    public var correct: Bool
    public var firstTry: Bool
    public var attempts: Int
    public var revealed: Bool
    /// Self-assessed reveal steps report "self": true.
    public var isSelfCheck: Bool
    /// Generated tasks in training, exams and the daily mix name their topic, course and level.
    public var topicId: String?
    public var courseId: String?
    public var level: Int?
    /// The learner opened the solution path before answering.
    public var helped: Bool
    /// Not answered in an exam (skipped or out of time).
    public var skipped: Bool
    /// A wrong generated task as runtime JSON, when the session keeps a mistake log.
    public var task: String?

    enum CodingKeys: String, CodingKey {
        case stepId, lessonId, type, correct, firstTry, attempts, revealed
        case isSelfCheck = "self"
        case topicId, courseId, level, helped, skipped, task
    }

    public init(stepId: String, lessonId: String?, type: String, correct: Bool, firstTry: Bool, attempts: Int, revealed: Bool, isSelfCheck: Bool = false,
                topicId: String? = nil, courseId: String? = nil, level: Int? = nil, helped: Bool = false, skipped: Bool = false) {
        self.stepId = stepId
        self.lessonId = lessonId
        self.type = type
        self.correct = correct
        self.firstTry = firstTry
        self.attempts = attempts
        self.revealed = revealed
        self.isSelfCheck = isSelfCheck
        self.topicId = topicId
        self.courseId = courseId
        self.level = level
        self.helped = helped
        self.skipped = skipped
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        stepId = try c.decode(String.self, forKey: .stepId)
        lessonId = try? c.decodeIfPresent(String.self, forKey: .lessonId)
        type = (try? c.decode(String.self, forKey: .type)) ?? "choice"
        correct = (try? c.decode(Bool.self, forKey: .correct)) ?? false
        firstTry = (try? c.decode(Bool.self, forKey: .firstTry)) ?? false
        attempts = (try? c.decode(Int.self, forKey: .attempts)) ?? 1
        revealed = (try? c.decode(Bool.self, forKey: .revealed)) ?? false
        isSelfCheck = (try? c.decode(Bool.self, forKey: .isSelfCheck)) ?? false
        topicId = try? c.decodeIfPresent(String.self, forKey: .topicId)
        courseId = try? c.decodeIfPresent(String.self, forKey: .courseId)
        level = try? c.decodeIfPresent(Int.self, forKey: .level)
        helped = (try? c.decode(Bool.self, forKey: .helped)) ?? false
        skipped = (try? c.decode(Bool.self, forKey: .skipped)) ?? false
        task = try? c.decodeIfPresent(String.self, forKey: .task)
    }

    /// Quality for spaced repetition: 5 first try, 3 solved later or self-rated good, 1 failed.
    public var quality: Int {
        if isSelfCheck { return correct ? 4 : 1 }
        if firstTry { return 5 }
        return correct ? 3 : 1
    }
}

public struct PracticeInfo: Codable, Sendable, Equatable {
    public var topicId: String?
    public var courseId: String?
    public var level: Int

    public init(topicId: String?, courseId: String?, level: Int) {
        self.topicId = topicId
        self.courseId = courseId
        self.level = level
    }
}

/// Points of one part of an exam from a file (a TARA module, Teil A of an Abitur exam).
public struct ExamPartScore: Codable, Hashable, Sendable {
    public var title: String
    public var got: Double
    public var max: Double

    public init(title: String, got: Double, max: Double) {
        self.title = title
        self.got = got
        self.max = max
    }
}

/// What the runtime reports about an exam besides the results.
public struct ExamInfo: Codable, Sendable, Equatable {
    public var title: String
    public var courseId: String?
    public var chapterId: String?
    public var timeUp: Bool
    public var minutes: Int?
    /// "tmua" for a paper; "abitur", "uni", "tmua" or "tara" for an exam from a file.
    public var format: String?
    /// Exams from a file: their id, the points, the grade as text ("2,3", "11 NP", "CT 15/22") and the parts.
    public var examId: String?
    public var points: Double?
    public var maxPoints: Double?
    public var grade: String?
    public var passed: Bool?
    public var parts: [ExamPartScore]?
    /// The level chosen for every task; nil when the levels came from the exam itself.
    public var level: Int?

    public init(title: String, courseId: String? = nil, chapterId: String? = nil, timeUp: Bool = false, minutes: Int? = nil, format: String? = nil,
                examId: String? = nil, points: Double? = nil, maxPoints: Double? = nil, grade: String? = nil, passed: Bool? = nil, parts: [ExamPartScore]? = nil,
                level: Int? = nil) {
        self.title = title
        self.courseId = courseId
        self.chapterId = chapterId
        self.timeUp = timeUp
        self.minutes = minutes
        self.format = format
        self.examId = examId
        self.points = points
        self.maxPoints = maxPoints
        self.grade = grade
        self.passed = passed
        self.parts = parts
        self.level = level
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        title = (try? c.decode(String.self, forKey: .title)) ?? "Klausur"
        courseId = try? c.decodeIfPresent(String.self, forKey: .courseId)
        chapterId = try? c.decodeIfPresent(String.self, forKey: .chapterId)
        timeUp = (try? c.decode(Bool.self, forKey: .timeUp)) ?? false
        minutes = try? c.decodeIfPresent(Int.self, forKey: .minutes)
        format = try? c.decodeIfPresent(String.self, forKey: .format)
        examId = try? c.decodeIfPresent(String.self, forKey: .examId)
        points = try? c.decodeIfPresent(Double.self, forKey: .points)
        maxPoints = try? c.decodeIfPresent(Double.self, forKey: .maxPoints)
        grade = try? c.decodeIfPresent(String.self, forKey: .grade)
        passed = try? c.decodeIfPresent(Bool.self, forKey: .passed)
        parts = try? c.decodeIfPresent([ExamPartScore].self, forKey: .parts)
        level = try? c.decodeIfPresent(Int.self, forKey: .level)
    }
}

public struct FinishedLesson: Codable, Sendable, Equatable {
    public var lessonId: String?
    public var mode: String
    public var results: [StepResult]
    public var score: Double
    public var seconds: Int?
    /// Set for training rounds.
    public var practice: PracticeInfo?
    /// Set for exams.
    public var exam: ExamInfo?
    /// Set for a puzzle.
    public var puzzle: PuzzleInfo?

    public init(lessonId: String?, mode: String, results: [StepResult], score: Double, seconds: Int? = nil, practice: PracticeInfo? = nil, exam: ExamInfo? = nil,
                puzzle: PuzzleInfo? = nil) {
        self.lessonId = lessonId
        self.mode = mode
        self.results = results
        self.score = score
        self.seconds = seconds
        self.practice = practice
        self.exam = exam
        self.puzzle = puzzle
    }
}

/// courses/<course>/formeln.json: the formulas of a course. The runtime renders them (formula panel, formula cards,
/// training); the app only needs ids, names and the lessons that use them.
public struct FormulaBook: Codable, Hashable, Sendable {
    public struct Formula: Codable, Hashable, Sendable, Identifiable {
        public var id: String
        public var name: String
        public var tex: String
        public var lessons: [String]?
        public var abi: String?

        public init(id: String, name: String, tex: String, lessons: [String]? = nil, abi: String? = nil) {
            self.id = id
            self.name = name
            self.tex = tex
            self.lessons = lessons
            self.abi = abi
        }
    }

    public struct Group: Codable, Hashable, Sendable {
        public var title: String
        public var formulas: [Formula]

        public init(title: String, formulas: [Formula]) {
            self.title = title
            self.formulas = formulas
        }
    }

    public var course: String
    public var title: String
    public var groups: [Group]

    public init(course: String, title: String, groups: [Group]) {
        self.course = course
        self.title = title
        self.groups = groups
    }

    public var formulas: [Formula] { groups.flatMap(\.formulas) }

    /// The formulas a lesson works with.
    public func formulas(forLesson id: String) -> [Formula] { formulas.filter { $0.lessons?.contains(id) == true } }

    /// Review cards of formulas carry this pseudo lesson id; the runtime loads the book in place of a lesson.
    public static func lessonID(course: String) -> String { "formeln-\(course)" }
    public static func isFormulaLesson(_ lessonID: String) -> Bool { lessonID.hasPrefix("formeln-") }
    public static func path(course: String) -> String { "courses/\(course)/formeln.json" }
}
