import Foundation
import Observation
import SwiftUI
import UIKit
import LernwerkCore

enum Phase: Equatable {
    case idle
    case busy
    case failed(String)
}

struct VaultSettings: Codable, Equatable {
    var owner = "jeduedden-a11y"
    var repo = "tagwerk-daten"
    var branch = "main"
}

struct ReviewItem: Codable, Equatable, Hashable {
    var lessonUrl: String
    var stepId: String
    /// A task from the mistake log comes complete (runtime JSON) instead of being looked up in a lesson.
    var step: String? = nil
    var from: String? = nil

    /// What the runtime gets in options.items.
    var json: [String: Any] {
        var d: [String: Any] = ["lessonUrl": lessonUrl, "stepId": stepId]
        if let step, let data = step.data(using: .utf8), let obj = try? JSONSerialization.jsonObject(with: data) { d["step"] = obj }
        if let from { d["from"] = from }
        return d
    }
}

/// One generator with the level and topic it is used for in an exam or the daily mix.
struct GenPick: Equatable, Hashable {
    var gen: String
    var level: Int
    var topicId: String
    var topicTitle: String
    var courseId: String

    var json: [String: Any] { ["gen": gen, "level": level, "topicId": topicId, "topicTitle": topicTitle, "courseId": courseId] }
}

/// What the learner chose for an exam of the app. Nil leaves it to the app: a level per topic by the training so far,
/// all unlocked topics, two tasks per topic.
struct ExamChoice: Equatable {
    /// One level for every task, 1 (Leicht) to 5 (Meister).
    var level: Int? = nil
    /// Ids of the training topics to ask.
    var topics: Set<String>? = nil
    var count: Int? = nil
}

/// One run of the lesson player: a single lesson, a mixed review, a training round, an exam or the daily mix.
struct LessonSession: Identifiable, Equatable {
    enum Mode: Equatable { case lesson, review, practice, exam, mix, puzzle }
    let id = UUID()
    var mode: Mode
    var course: Course?
    var lesson: LessonRef?
    var meta: LessonMeta?
    var reviewItems: [ReviewItem] = []
    var resumeAt: Int = 0
    var title: String
    var accentHex: String
    var topic: PracticeTopic? = nil
    var level: Int = 1
    /// Exam and daily mix: generated tasks with their topics.
    var picks: [GenPick] = []
    var chapterId: String? = nil
    var taskCount: Int = 0
    var minutes: Int = 0
    /// "tmua" for a paper: answers A to H, no calculator, an estimated score at the end. "tara": answers A to E, raw
    /// score. Exams from a file also name "abitur" or "uni".
    var format: String? = nil
    /// An exam from a file (courses/<course>/exams/<id>.json) instead of generated tasks.
    var examURL: String? = nil
    var examId: String? = nil
    /// The level chosen for every task of an exam; nil when topics, paper or file decide.
    var examLevel: Int? = nil
    /// "test": the levels of an exam rise as in the test.
    var examProfile: String? = nil
    /// A short test from the questions of a skipped lesson (its id): 80 percent make the lesson count in full.
    var skipTest: String? = nil
    /// A free lab (courses/<course>/labs/<id>.json): a playground, nothing is recorded.
    var labURL: String? = nil
    /// Wrong generated tasks come back with their wording, for the mistake log.
    var logMistakes = false
    /// A round of tasks from the mistake log: solved ones leave it.
    var mistakeRound = false
    /// The course or chapter the daily mix is limited to; nil for everything.
    var mixTitle: String? = nil
    /// Seeds the generated tasks: every run of a lesson or training round brings new numbers.
    var seed: Int = Int.random(in: 1...999_983)
    /// Questions from the library (the standard notes of the vault): a review of steps that come complete.
    var library = false
    /// A puzzle (mode .puzzle): no clock, as many answers as wanted, hints and the full solution.
    var puzzle: PuzzleRef? = nil
    /// The puzzle was drawn at random by level; the next one after it is drawn the same way.
    var puzzleRandom = false
    /// A video proof of a mistake-log entry: the entry's task as stored (JSON text). The session also carries labURL
    /// (a lesson built from the task), so it runs and records nothing like a free lab; a player that knows the runtime
    /// mode "videoproof" starts that instead (docs/council/videobeweis-vertrag.md).
    var videoProofTask: String? = nil
}

enum AppTab: String, Hashable {
    case learn, review, notes, stats, search
}

/// A course with the chapters the daily mix can be limited to.
struct MixChoice: Identifiable {
    var course: Course
    var chapters: [Chapter]
    var id: String { course.id }
}

/// One card of the "Als Nächstes" shelf on the home screen.
struct UpNextItem: Identifiable, Hashable {
    var course: Course
    var lesson: LessonRef
    var id: String { lesson.id }
}

@MainActor
@Observable
final class AppModel {
    /// Bumped whenever the native bridge to the runtime changes (runtime.json minShell compares against it).
    /// 2: guided proofs are kept by the shell ("gang", "gangs"), and the course map (mode "netz") can open one ("proof").
    static let shellVersion = 2

    private(set) var courses: [Course] = []
    /// Subject folders (Mathematik, Informatik, ...) as content/courses/index.json defines them.
    private(set) var subjects: [Subject] = []
    /// Structure, preceding lesson and subjects of every lab, keyed "course/lab" (read from course.json beside LabRef).
    private(set) var labExtras: [String: LabExtra] = [:]
    var state: LearnerState
    var contentPhase: Phase = .idle
    var vaultPhase: Phase = .idle
    var runtimeHeld = false
    var lastContentSync: Date?
    var presentedLesson: LessonSession?
    var selectedTab: AppTab = .learn
    var toast: String?
    /// What follows once the player has left the screen: another round, the next puzzle.
    @ObservationIgnored var afterPlayer: (() -> Void)?
    /// A message about the session that just ended. It waits for the player to go: nobody sees it below the cover.
    @ObservationIgnored private var closingToast: String?
    /// Read-only offline copy of the vault's wiki. Tagwerk Bridge uploads it for Tagwerk; Lernwerk reads the same copy.
    let wiki = WikiStore()
    /// The books of the vault (Bücher/), scanned books, reading progress and the questions in the notes.
    let library: LibraryStore
    /// Essays written on paper: topics, photos on their way to the vault, feedback from there.
    let essays: EssayStore
    /// A wiki note the Vault tab should open next, e.g. from a lesson.
    var pendingVaultNote: String?
    /// Set to open the essay workshop in the Üben tab (lernwerk://essay).
    var pendingEssays = false
    private(set) var vault: VaultSettings
    private(set) var contentSource: ContentSource
    let isDemo: Bool

    @ObservationIgnored let locator: ContentLocator
    @ObservationIgnored private var metaCache: [String: LessonMeta] = [:]
    /// Per course: generator name to the lessons that use it (for topics that name no lesson).
    @ObservationIgnored private var lessonsByGenCache: [String: [String: [String]]] = [:]
    @ObservationIgnored private var formulaCache: [String: FormulaBook?] = [:]
    @ObservationIgnored private var saveTask: Task<Void, Never>?
    @ObservationIgnored private let keychain = Keychain()
    @ObservationIgnored private let stateURL: URL
    @ObservationIgnored private let cacheRoot: URL

    init(demo: Bool) {
        isDemo = demo
        let fm = FileManager.default
        let support = (try? fm.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true))
            ?? fm.temporaryDirectory
        let base = support.appendingPathComponent("Lernwerk", isDirectory: true)
        try? fm.createDirectory(at: base, withIntermediateDirectories: true)
        stateURL = base.appendingPathComponent(demo ? "state-demo.json" : "state.json")
        cacheRoot = base.appendingPathComponent("Content", isDirectory: true)
        library = LibraryStore(directory: demo ? nil : base.appendingPathComponent("Library", isDirectory: true))
        essays = EssayStore(directory: demo ? nil : base.appendingPathComponent("Essays", isDirectory: true))
        locator = ContentLocator(cacheRoot: demo ? base.appendingPathComponent("NoCache") : cacheRoot,
                                 bundleRoot: Bundle.main.url(forResource: "Content", withExtension: nil))
        let defaults = UserDefaults.standard
        vault = (defaults.data(forKey: "vault").flatMap { try? JSONDecoder().decode(VaultSettings.self, from: $0) }) ?? VaultSettings()
        contentSource = (defaults.data(forKey: "contentSource").flatMap { try? JSONDecoder().decode(ContentSource.self, from: $0) }) ?? ContentSource()
        var loaded = LearnerState()
        if !demo, let data = try? Data(contentsOf: stateURL), let s = try? JSONDecoder().decode(LearnerState.self, from: data) {
            loaded = s
        }
        // courses merged into others take their progress along (Stochastik into Mathematik Oberstufe),
        // questions moved into another lesson take their cards (StepMoves)
        loaded.renameCourses(CourseAliases.map)
        loaded.moveSteps(StepMoves.map)
        state = loaded
        let contentSync = ContentSync(source: contentSource, root: cacheRoot, shellVersion: Self.shellVersion, bundleRoot: locator.bundleRoot)
        // a new install brings newer lessons than older downloads; they must not hide them
        if !demo { contentSync.adoptBundle() }
        let manifest = contentSync.loadManifest()
        lastContentSync = manifest.syncedAt
        runtimeHeld = manifest.runtimeHeld
        reloadCourses()
        refreshSecrets()
        if demo {
            DemoData.fill(self)
            DemoData.fillEssays(self)
        }
        let wiki = self.wiki
        ContentSchemeHandler.vaultAsset = { name in wiki.asset(named: name) }
    }

    // MARK: content

    func reloadCourses() {
        metaCache = [:]
        lessonsByGenCache = [:]
        formulaCache = [:]
        wikiLessonIndex = nil
        guard let index = locator.decode(CourseIndex.self, "courses/index.json") else { courses = []; subjects = []; return }
        courses = index.courses.compactMap { locator.decode(Course.self, "courses/\($0)/course.json") }
        let known = Set(courses.map(\.id))
        var groups = (index.subjects ?? []).map { s -> Subject in
            var s = s
            s.courses = s.courses.filter { known.contains($0) }
            return s
        }.filter { !$0.courses.isEmpty }
        // courses no folder claims still show up, in a folder of their own
        let grouped = Set(groups.flatMap(\.courses))
        let rest = courses.map(\.id).filter { !grouped.contains($0) }
        if !rest.isEmpty {
            groups.append(Subject(id: "_weitere", title: groups.isEmpty ? "Kurse" : "Weitere Kurse", symbol: "books.vertical.fill",
                                  color: "#8E8E93", courses: rest))
        }
        subjects = groups
        // fields of the lab entries that LabRef does not carry: structure, the lesson a lab follows, its subjects
        var extras: [String: LabExtra] = [:]
        for c in courses where !c.labList.isEmpty {
            for e in locator.decode(LabExtraFile.self, "courses/\(c.id)/course.json")?.labs ?? [] {
                extras[c.id + "/" + e.id] = e
            }
        }
        labExtras = extras
        reloadPuzzles()
        essays.index = locator.decode(EssayIndex.self, "essays/index.json")
    }

    // MARK: puzzles

    /// Categories and files of content/puzzles/; nil while the content has no puzzles yet.
    private(set) var puzzleIndex: PuzzleIndex?
    /// Every puzzle, by tier and then in the order of its file.
    private(set) var puzzles: [PuzzleRef] = []

    func reloadPuzzles() {
        guard let index = locator.decode(PuzzleIndex.self, "puzzles/index.json") else {
            puzzleIndex = nil
            puzzles = []
            return
        }
        puzzleIndex = index
        let all = index.files.flatMap { path -> [PuzzleRef] in
            guard let file = locator.decode(PuzzleFile.self, path) else { return [] }
            return file.puzzles.map { p in
                var p = p
                p.file = path
                return p
            }
        }
        // stable: by tier, inside a tier in the order of the files
        puzzles = all.enumerated().sorted { a, b in
            a.element.tier != b.element.tier ? a.element.tier < b.element.tier : a.offset < b.offset
        }.map(\.element)
    }

    func puzzleCategory(_ id: String) -> PuzzleCategory? { puzzleIndex?.categories.first { $0.id == id } }

    func puzzleRecord(_ puzzle: PuzzleRef) -> PuzzleRecord? { state.puzzles[puzzle.id] }

    /// The next puzzle to try: the first one not solved and not looked up in the lowest tier that still has one;
    /// after `current`, the next of that kind behind it.
    func nextPuzzle(after current: PuzzleRef? = nil) -> PuzzleRef? {
        let isOpen = { (p: PuzzleRef) -> Bool in
            guard let r = self.state.puzzles[p.id] else { return true }
            return !r.isSolved && !r.revealed
        }
        if let current, let i = puzzles.firstIndex(where: { $0.id == current.id }),
           let later = puzzles[(i + 1)...].first(where: isOpen) {
            return later
        }
        return puzzles.first { $0.id != current?.id && isOpen($0) }
    }

    var puzzleStreak: Int { state.puzzleStreak() }

    func puzzleTierHex(_ tier: Int) -> String { ["#26A65B", "#E8930C", "#E5484D", "#8E4EC6", "#3A3A3C"][PuzzleScore.clamp(tier) - 1] }

    func puzzleURL(_ puzzle: PuzzleRef) -> String { "lw://app/" + (puzzle.file ?? "puzzles/index.json") }

    func startPuzzle(_ puzzle: PuzzleRef, random: Bool = false) {
        var session = LessonSession(mode: .puzzle, title: puzzle.title, accentHex: puzzleTierHex(puzzle.tier))
        session.puzzle = puzzle
        session.puzzleRandom = random
        presentedLesson = session
    }

    func isPuzzleOpen(_ puzzle: PuzzleRef) -> Bool { PuzzlePick.isOpen(state.puzzles[puzzle.id]) }

    /// A random open puzzle that fits the puzzle level (mostly its tier, now and then one lighter or harder), from all
    /// puzzles or from a filtered list. The current one is skipped as long as another is open.
    func randomPuzzle(excluding current: PuzzleRef? = nil, in pool: [PuzzleRef]? = nil) -> PuzzleRef? {
        var rng = SystemRandomNumberGenerator()
        let list = pool ?? puzzles
        let level = state.puzzleLevel.level
        return PuzzlePick.random(from: list, records: state.puzzles, level: level, excluding: current?.id, using: &rng)
            ?? PuzzlePick.random(from: list, records: state.puzzles, level: level, using: &rng)
    }

    /// Starts a random puzzle by level; false when none is open.
    @discardableResult
    func startRandomPuzzle(excluding current: PuzzleRef? = nil, in pool: [PuzzleRef]? = nil) -> Bool {
        guard let p = randomPuzzle(excluding: current, in: pool) else { return false }
        startPuzzle(p, random: true)
        return true
    }

    /// A report of the runtime about the puzzle on screen; returns the points it brought.
    @discardableResult
    func notePuzzle(_ info: PuzzleInfo, session: LessonSession) -> Int {
        guard let puzzle = session.puzzle, puzzle.id == info.id else { return 0 }
        let gained = state.recordPuzzle(info, tier: puzzle.tier)
        scheduleSave()
        return gained
    }

    func course(_ id: String) -> Course? { courses.first { $0.id == id } }

    func courses(in subject: Subject) -> [Course] { subject.courses.compactMap { course($0) } }

    func subject(of course: Course) -> Subject? { subjects.first { $0.courses.contains(course.id) } }

    /// When the learner last worked in a course: the newest change to one of its lessons.
    func lastActivity(in course: Course) -> Date? {
        state.lessons.values.filter { $0.courseId == course.id }.map(\.updatedAt).max()
    }

    func lastActivity(in subject: Subject) -> Date? {
        let ids = Set(subject.courses)
        return state.lessons.values.filter { ids.contains($0.courseId) }.map(\.updatedAt).max()
    }

    /// Subjects with the most recent work first; untouched ones keep the order of the index.
    var subjectsByRecent: [Subject] {
        let dated = subjects.enumerated().map { (offset: $0.offset, subject: $0.element, date: lastActivity(in: $0.element) ?? .distantPast) }
        return dated.sorted { $0.date != $1.date ? $0.date > $1.date : $0.offset < $1.offset }.map { $0.subject }
    }

    /// The lesson to continue in a subject: the overall one when it belongs here, else the next open lesson of the
    /// course worked in last, else of the first course with open lessons.
    func nextLesson(in subject: Subject) -> (course: Course, lesson: LessonRef)? {
        if let target = continueTarget, subject.courses.contains(target.course.id) { return target }
        let ranked = courses(in: subject).enumerated()
            .map { (offset: $0.offset, course: $0.element, date: lastActivity(in: $0.element) ?? .distantPast) }
            .sorted { $0.date != $1.date ? $0.date > $1.date : $0.offset < $1.offset }
        for entry in ranked {
            if let next = entry.course.readyLessons.first(where: { !state.isSettled($0.id) }) { return (entry.course, next) }
        }
        return nil
    }

    /// The training to start from a subject: an unlocked topic with the lowest level passed, the course worked in
    /// last first; the level is the one above the highest passed.
    func trainingTarget(in subject: Subject) -> (course: Course, topic: PracticeTopic, level: Int)? {
        var best: (course: Course, topic: PracticeTopic, mastered: Int, recent: Date)?
        for course in courses(in: subject) {
            let recent = lastActivity(in: course) ?? .distantPast
            for topic in course.practiceTopics where isUnlocked(topic) {
                let mastered = practiceStat(course, topic).highestMastered
                if mastered >= course.topLevel { continue }
                if let b = best, mastered > b.mastered || (mastered == b.mastered && recent <= b.recent) { continue }
                best = (course, topic, mastered, recent)
            }
        }
        guard let best else { return nil }
        return (best.course, best.topic, min(best.course.topLevel, best.mastered + 1))
    }

    func progress(of subject: Subject) -> Double {
        let list = courses(in: subject)
        let ready = list.reduce(0) { $0 + $1.readyLessons.count }
        let done = list.reduce(0) { $0 + state.settledCount(in: $1) }
        return ready == 0 ? 0 : Double(done) / Double(ready)
    }

    func meta(_ course: Course, _ lesson: LessonRef) -> LessonMeta? {
        let key = course.lessonPath(lesson.id)
        if let m = metaCache[key] { return m }
        let m = locator.decode(LessonMeta.self, key)
        metaCache[key] = m
        return m
    }

    /// Review cards of formulas name the formula book in place of a lesson.
    func lessonURL(_ course: Course, _ lessonID: String) -> String {
        FormulaBook.isFormulaLesson(lessonID) ? "lw://app/" + FormulaBook.path(course: course.id) : "lw://app/" + course.lessonPath(lessonID)
    }

    // MARK: formulas

    /// courses/<id>/formeln.json, if the course has one.
    func formulaBook(_ course: Course) -> FormulaBook? {
        if let cached = formulaCache[course.id] { return cached }
        let book = locator.decode(FormulaBook.self, FormulaBook.path(course: course.id))
        formulaCache[course.id] = .some(book)
        return book
    }

    /// Every formula book; the runtime loads them before a start, so the training and the formula cards find them.
    var formulaURLs: [String] { courses.filter { formulaBook($0) != nil }.map { "lw://app/" + FormulaBook.path(course: $0.id) } }

    /// Formula cards of a course that are due or waiting.
    func formulaCardCount(_ course: Course) -> Int {
        let lesson = FormulaBook.lessonID(course: course.id)
        return state.cards.values.filter { $0.lessonId == lesson }.count
    }

    /// Puts every formula of the course into the review, not only those of finished lessons.
    func addAllFormulaCards(_ course: Course) {
        guard let book = formulaBook(course) else { return }
        let added = state.addFormulaCards(courseId: course.id, ids: book.formulas.map(\.id))
        scheduleSave()
        toast = added == 0 ? "Alle Formeln sind schon in der Wiederholung" : (added == 1 ? "1 Formelkarte kommt morgen dran" : "\(added) Formelkarten kommen ab morgen dran")
    }

    // MARK: vault wiki

    var isConnected: Bool { isVaultConfigured }

    func flash(_ text: String) { toast = text }

    func syncWiki(force: Bool = false) async {
        guard isVaultConfigured else { return }
        let gh = GitHubClient(config: GitHubConfig(owner: vault.owner, repo: vault.repo, branch: vault.branch), token: token)
        await wiki.sync(github: gh, passphrase: passphrase, force: force)
    }

    /// Lesson links name vault paths ("02 Wiki/Physik/…/Kinematik.md"); the wiki copy starts below its root folder.
    func wikiPath(forVaultPath vaultPath: String) -> String {
        let root = wiki.root.hasSuffix("/") ? wiki.root : wiki.root + "/"
        return vaultPath.hasPrefix(root) ? String(vaultPath.dropFirst(root.count)) : vaultPath
    }

    @ObservationIgnored private var wikiLessonIndex: [String: [(course: Course, lesson: LessonRef)]]?

    /// Lessons that link a wiki note, in course order.
    func lessons(forWikiPath path: String) -> [(course: Course, lesson: LessonRef)] {
        if wikiLessonIndex == nil {
            var index: [String: [(course: Course, lesson: LessonRef)]] = [:]
            for course in courses {
                for lesson in course.readyLessons {
                    for link in meta(course, lesson)?.vault ?? [] {
                        index[wikiPath(forVaultPath: link.path).lowercased(), default: []].append((course: course, lesson: lesson))
                    }
                }
            }
            wikiLessonIndex = index
        }
        return wikiLessonIndex?[path.lowercased()] ?? []
    }

    /// The first vault note of a lesson that the offline copy has, as a wiki path.
    func wikiNote(for course: Course, _ lesson: LessonRef) -> String? {
        wiki.loadIfNeeded()
        for link in meta(course, lesson)?.vault ?? [] {
            let p = wikiPath(forVaultPath: link.path)
            if wiki.note(p) != nil { return p }
        }
        return nil
    }

    /// Downloads new lessons and runtime files from GitHub.
    func syncContent(force: Bool = false) async {
        guard !isDemo, contentPhase != .busy else { return }
        contentPhase = .busy
        let sync = ContentSync(source: contentSource, root: cacheRoot, shellVersion: Self.shellVersion, bundleRoot: locator.bundleRoot)
        do {
            let report = try await sync.sync(force: force) { [weak self] done, total in
                Task { @MainActor in
                    guard let self else { return }
                    if self.contentProgress == nil && total > 20 && done < total {
                        self.toast = "Neue Inhalte: \(total) Dateien werden geladen"
                    }
                    self.contentProgress = total > 0 && done < total ? (done, total) : nil
                }
            }
            contentProgress = nil
            runtimeHeld = report.runtimeHeld
            lastContentSync = Date()
            contentPhase = .idle
            if !report.unchanged {
                reloadCourses()
                toast = report.downloaded == 1 ? "1 Datei aktualisiert" : "\(report.downloaded) Dateien aktualisiert"
            }
        } catch {
            contentProgress = nil
            contentPhase = .failed(error.localizedDescription + " Schon Geladenes bleibt, der nächste Versuch macht dort weiter.")
        }
    }

    /// Files downloaded and files to fetch while a content sync runs.
    var contentProgress: (done: Int, total: Int)?

    // MARK: progress

    var todayXP: Int { state.xp(on: DayKey.key(for: Date())) }
    var streak: Int { state.streak() }
    var dueCards: [ReviewCard] { state.dueCards() }

    /// Progress along the path: finished and skipped lessons.
    func progress(of course: Course) -> Double {
        let ready = course.readyLessons.count
        return ready == 0 ? 0 : Double(state.settledCount(in: course)) / Double(ready)
    }

    /// The lesson to continue: the one last opened if neither finished nor skipped, else the next open lesson in that course.
    var continueTarget: (course: Course, lesson: LessonRef)? {
        if let last = state.lastLesson {
            for c in courses {
                guard let idx = c.lessons.firstIndex(where: { $0.id == last }) else { continue }
                if !state.isSettled(last) { return (c, c.lessons[idx]) }
                if let next = c.lessons[(idx + 1)...].first(where: { $0.isReady && !state.isSettled($0.id) }) { return (c, next) }
            }
        }
        for c in courses {
            if let next = c.readyLessons.first(where: { !state.isSettled($0.id) }) { return (c, next) }
        }
        return nil
    }

    /// The home shelf: the lesson to continue first, then the next open lesson of every other course.
    var upNext: [UpNextItem] {
        var list: [UpNextItem] = []
        if let first = continueTarget { list.append(UpNextItem(course: first.course, lesson: first.lesson)) }
        for c in courses where !list.contains(where: { $0.course.id == c.id }) {
            if let next = c.readyLessons.first(where: { !state.isSettled($0.id) }) {
                list.append(UpNextItem(course: c, lesson: next))
            }
        }
        return Array(list.prefix(6))
    }

    // MARK: skipping

    /// Skips a lesson the learner already knows: the path moves on and its training topics open; no review cards, no XP.
    func skip(_ course: Course, _ lesson: LessonRef) {
        state.skip(lessonID: lesson.id, courseID: course.id)
        scheduleSave()
    }

    func unskip(_ lesson: LessonRef) {
        state.unskip(lessonID: lesson.id)
        scheduleSave()
    }

    /// Open (neither finished nor skipped) ready lessons of a chapter.
    func openLessons(_ chapter: Chapter) -> [LessonRef] {
        chapter.lessons.filter { $0.isReady && !state.isSettled($0.id) }
    }

    func skipChapter(_ course: Course, _ chapter: Chapter) {
        for lesson in openLessons(chapter) { state.skip(lessonID: lesson.id, courseID: course.id) }
        scheduleSave()
    }

    func unskipChapter(_ chapter: Chapter) {
        for lesson in chapter.lessons { state.unskip(lessonID: lesson.id) }
        scheduleSave()
    }

    /// A short test from the questions of a skipped lesson, at most eight in the lesson's order. With 80 percent the
    /// lesson counts in full (points, review cards, Ampel).
    func startSkipTest(_ course: Course, _ lesson: LessonRef) {
        guard let meta = meta(course, lesson) else { start(course, lesson); return }
        let ids = meta.reviewableStepIDs
        guard !ids.isEmpty else { start(course, lesson); return }
        let picked = Set(ids.shuffled().prefix(8))
        let items = ids.filter { picked.contains($0) }.map { ReviewItem(lessonUrl: lessonURL(course, lesson.id), stepId: $0) }
        var session = LessonSession(mode: .review, course: course, meta: meta, reviewItems: items, title: "Kurztest: \(lesson.title)", accentHex: course.color)
        session.skipTest = lesson.id
        presentedLesson = session
    }

    /// The lessons a training topic covers: the lesson it belongs to, every lesson that uses its generators, and for a
    /// topic that only names a chapter, the chapter's lessons without a topic of their own.
    func lessonsCovered(by topic: PracticeTopic, in course: Course) -> [LessonRef] {
        let gens = Set(topic.gens)
        var covered = course.readyLessons.filter { lesson in
            lesson.id == topic.after || !(meta(course, lesson)?.gens ?? []).isDisjoint(with: gens)
        }
        if covered.isEmpty, let chapterID = topic.chapter, let chapter = course.chapters.first(where: { $0.id == chapterID }) {
            let owned = Set(course.practiceTopics.compactMap(\.after))
            covered = chapter.lessons.filter { $0.isReady && !owned.contains($0.id) }
        }
        return covered
    }

    /// Makes skipped lessons count in full after exercises; tells the learner which. Returns the points.
    @discardableResult
    private func completeSkipped(_ course: Course, _ lessons: [LessonRef]) -> Int {
        var names: [String] = []
        var xp = 0
        for lesson in lessons where state.lessons[lesson.id]?.isSkipped == true {
            xp += state.completeSkipped(lessonID: lesson.id, courseID: course.id, meta: meta(course, lesson))
            if let book = formulaBook(course) {
                state.addFormulaCards(courseId: course.id, ids: book.formulas(forLesson: lesson.id).map(\.id))
            }
            names.append(lesson.title)
        }
        guard !names.isEmpty else { return 0 }
        toast = names.count == 1 ? "»\(names[0])« zählt jetzt als abgeschlossen" : "\(names.count) übersprungene Lektionen zählen jetzt als abgeschlossen"
        return xp
    }

    func start(_ course: Course, _ lesson: LessonRef, fromStart: Bool = false) {
        guard lesson.isReady else { return }
        let p = state.lessons[lesson.id]
        let resume = fromStart || p?.isCompleted == true ? 0 : (p?.lastStep ?? 0)
        presentedLesson = LessonSession(mode: .lesson, course: course, lesson: lesson, meta: meta(course, lesson), resumeAt: resume,
                                        title: lesson.title, accentHex: course.color)
        state.lastLesson = lesson.id
        scheduleSave()
    }

    func startReview(limit: Int = 12, course: Course? = nil) {
        let cards = dueCards.filter { course == nil || $0.courseId == course?.id }.prefix(limit)
        guard !cards.isEmpty else { return }
        let items = cards.compactMap { card -> ReviewItem? in
            guard let c = self.course(card.courseId) else { return nil }
            return ReviewItem(lessonUrl: lessonURL(c, card.lessonId), stepId: card.stepId)
        }
        presentedLesson = LessonSession(mode: .review, course: course, reviewItems: items, title: "Wiederholung",
                                        accentHex: course?.color ?? courses.first?.color ?? "#BE4828")
    }

    // MARK: training

    /// Unlocked when the lesson it belongs to is finished or skipped (or when it names none).
    func isUnlocked(_ topic: PracticeTopic) -> Bool {
        guard let after = topic.after else { return true }
        return state.isSettled(after)
    }

    func practiceStat(_ course: Course, _ topic: PracticeTopic) -> PracticeStat {
        state.practice[PracticeStat.key(course: course.id, topic: topic.id)] ?? PracticeStat()
    }

    /// All unlocked topics, most recently trained first, then in course order.
    var unlockedTopics: [(course: Course, topic: PracticeTopic)] {
        var all: [(course: Course, topic: PracticeTopic)] = []
        for c in courses { for t in c.practiceTopics where isUnlocked(t) { all.append((course: c, topic: t)) } }
        let indexed = Array(all.enumerated())
        let sorted = indexed.sorted { a, b in
            let la = practiceStat(a.element.course, a.element.topic).lastAt, lb = practiceStat(b.element.course, b.element.topic).lastAt
            switch (la, lb) {
            case let (x?, y?): return x > y
            case (_?, nil): return true
            case (nil, _?): return false
            default: return a.offset < b.offset
            }
        }
        return sorted.map { $0.element }
    }

    func lessonTitle(_ id: String?) -> String? {
        guard let id else { return nil }
        for c in courses { if let l = c.lessons.first(where: { $0.id == id }) { return l.title } }
        return nil
    }

    /// Progress for the learning path page of the runtime (runtime/overview.js).
    func overviewProgress() -> [String: Any] {
        var done: [String] = []
        var skipped: [String] = []
        var started: [String: Int] = [:]
        for (id, p) in state.lessons {
            if p.isCompleted { done.append(id) } else if p.isSkipped { skipped.append(id) } else if p.lastStep > 0 { started[id] = p.lastStep }
        }
        var practice: [String: Int] = [:]
        for (key, stat) in state.practice where stat.highestMastered > 0 { practice[key] = stat.highestMastered }
        return ["done": done.sorted(), "skipped": skipped.sorted(), "started": started, "practice": practice, "streak": streak]
    }

    /// Lesson or training round chosen on the learning path page. A lab station sends its lab as "lab:<id>".
    func openFromPath(courseId: String, lessonId: String) {
        guard let c = course(courseId) else { return }
        if lessonId.hasPrefix("lab:") {
            let labId = String(lessonId.dropFirst(4))
            if let lab = c.labList.first(where: { $0.id == labId }) { startLab(c, lab) }
            return
        }
        guard let l = c.lessons.first(where: { $0.id == lessonId }) else { return }
        start(c, l)
    }

    // MARK: guided proofs and the course map (Satz-Netz)

    /// One guided proof on its own, from the course map: a review of that single step, so an existing card moves
    /// with it and nothing new is created.
    func startProof(courseId: String, lessonId: String, stepId: String) {
        guard let c = course(courseId), c.lessons.contains(where: { $0.id == lessonId && $0.isReady }) else { return }
        presentedLesson = LessonSession(mode: .review, course: c,
                                        reviewItems: [ReviewItem(lessonUrl: lessonURL(c, lessonId), stepId: stepId)],
                                        title: "Beweis Schritt für Schritt", accentHex: c.color)
    }

    /// The end of a guided proof: kept with the progress (course map, other devices).
    func noteGang(_ outcome: GangOutcome) {
        state.noteGang(outcome)
        scheduleSave()
    }

    /// Progress for the course map of the runtime (runtime/netz.js).
    func netzProgress() -> [String: Any] {
        let done = state.lessons.filter { $0.value.isCompleted }.map(\.key).sorted()
        return ["gangs": state.gangJSON, "done": done]
    }

    /// A training round from the learning path: a training topic, or the build tasks of a lab station ("lab-<id>").
    func practiceFromPath(courseId: String, topicId: String, level: Int) {
        guard let c = course(courseId) else { return }
        if let t = c.practiceTopics.first(where: { $0.id == topicId }) {
            if isUnlocked(t) { startPractice(c, t, level: level) }
            return
        }
        if let t = c.labList.compactMap(\.taskTopic).first(where: { $0.id == topicId }) {
            startPractice(c, t, level: level)
        }
    }

    func startPractice(_ course: Course, _ topic: PracticeTopic, level: Int) {
        var session = LessonSession(mode: .practice, course: course, title: topic.title, accentHex: course.color,
                                    topic: topic, level: max(1, min(course.topLevel, level)))
        session.logMistakes = course.mistakeLog == true
        presentedLesson = session
    }

    // MARK: papers and the mistake log (TMUA)

    /// A timed paper: tasks from its topics, each generator about equally often. Without a chosen level they are as hard
    /// as in the test: rising to the end (profile "test"), or on the paper's level.
    func startPaper(_ course: Course, _ paper: Paper, level: Int? = nil) {
        let topics = paper.topics.compactMap { id in course.practiceTopics.first { $0.id == id } }
        let asked = level ?? paper.level ?? 4
        let picks = topics.flatMap { t in
            t.gens.map { GenPick(gen: $0, level: asked, topicId: t.id, topicTitle: t.title, courseId: course.id) }
        }
        guard !picks.isEmpty else { return }
        var session = LessonSession(mode: .exam, course: course, title: paper.title, accentHex: course.color, picks: picks,
                                    taskCount: paper.count, minutes: paper.minutes)
        session.format = paper.testFormat
        session.examLevel = level
        session.examProfile = level == nil ? paper.profile : nil
        session.logMistakes = course.mistakeLog == true
        presentedLesson = session
    }

    // MARK: labs

    func labURL(_ course: Course, _ lab: LabRef) -> String { "lw://app/" + LabRef.path(course: course.id, lab: lab.id) }

    /// The free lab: a playground with the lab widget; nothing is recorded.
    func startLab(_ course: Course, _ lab: LabRef) {
        var session = LessonSession(mode: .lesson, course: course, title: lab.title, accentHex: course.color)
        session.labURL = labURL(course, lab)
        presentedLesson = session
    }

    /// Labs by subject, in the order of the subjects, for the Üben tab.
    var labGroups: [(subject: Subject, items: [(course: Course, lab: LabRef)])] {
        subjects.compactMap { subject -> (subject: Subject, items: [(course: Course, lab: LabRef)])? in
            let found: [Course] = subject.courses.compactMap { course($0) }
            let items: [(course: Course, lab: LabRef)] = found.flatMap { c in c.labList.map { (course: c, lab: $0) } }
            return items.isEmpty ? nil : (subject: subject, items: items)
        }
    }

    // MARK: lab hub (Lernen) and lab stations (learning path)

    /// Every lab with its extra fields, in the order of the subjects and courses.
    var labItems: [LabItem] {
        subjects.flatMap { subject in
            subject.courses.compactMap { course($0) }.flatMap { c in
                c.labList.map { LabItem(course: c, lab: $0, extra: labExtras[c.id + "/" + $0.id]) }
            }
        }
    }

    /// The labs by structure, in the fixed order of LabStructure.all; labs without a known structure come last.
    var labStructureGroups: [LabGroup] {
        let items = labItems
        var groups: [LabGroup] = LabStructure.all.compactMap { s -> LabGroup? in
            let list = items.filter { $0.extra?.struktur == s.id }
            return list.isEmpty ? nil : LabGroup(id: "s:" + s.id, title: s.title, symbol: s.symbol, color: nil, items: list)
        }
        let known = Set(LabStructure.all.map(\.id))
        let rest = items.filter { !known.contains($0.extra?.struktur ?? "") }
        if !rest.isEmpty {
            groups.append(LabGroup(id: "s:_weitere", title: "Weitere", symbol: "flask.fill", color: nil, items: rest))
        }
        return groups
    }

    /// The labs by subject, as the Üben tab lists them.
    var labSubjectGroups: [LabGroup] {
        labGroups.map { g in
            LabGroup(id: "f:" + g.subject.id, title: g.subject.title, symbol: g.subject.symbol, color: g.subject.color,
                     items: g.items.map { LabItem(course: $0.course, lab: $0.lab, extra: labExtras[$0.course.id + "/" + $0.lab.id]) })
        }
    }

    /// The subjects a lab uses (its faecher, else the subject of its course), in the order of the subjects.
    func labSubjects(_ item: LabItem) -> [Subject] {
        if let ids = item.extra?.faecher, !ids.isEmpty {
            let found = subjects.filter { ids.contains($0.id) }
            if !found.isEmpty { return found }
        }
        return subject(of: item.course).map { [$0] } ?? []
    }

    /// The lesson after which the lab is a station on the learning path.
    func labAfterLesson(_ item: LabItem) -> LessonRef? {
        guard let id = item.extra?.after else { return nil }
        return item.course.lessons.first { $0.id == id }
    }

    /// Highest level of the lab's build tasks passed (0 to 4); nil when the lab has no build tasks.
    func labLevel(_ item: LabItem) -> Int? {
        guard let topic = item.lab.taskTopic else { return nil }
        return practiceStat(item.course, topic).highestMastered
    }

    /// Open cases for the lab hub: video proofs from the mistake logs (newest first), then the break points
    /// ("Bruchstelle" lessons) that are not finished yet.
    var openLabCases: [LabCase] { videoProofCases + breakPointCases.filter { !$0.isSettled } }

    /// Every mistake-log entry with a video proof, newest first.
    var videoProofCases: [LabCase] {
        state.mistakes
            .filter { $0.videoProof != nil }
            .sorted { $0.date > $1.date }
            .compactMap { m in course(m.courseId).map { LabCase(course: $0, kind: .videoProof(m), isSettled: false) } }
    }

    /// The break-point lessons of all courses ("Bruchstelle: ..."), open ones first.
    var breakPointCases: [LabCase] {
        let all = courses.flatMap { c in
            c.lessons.filter { $0.isReady && ($0.id.contains("bruchstelle") || $0.title.hasPrefix("Bruchstelle")) }
                .map { LabCase(course: c, kind: .breakPoint($0), isSettled: state.isSettled($0.id)) }
        }
        return all.filter { !$0.isSettled } + all.filter(\.isSettled)
    }

    /// Opens a case: a video proof, or the break-point lesson.
    func openCase(_ labCase: LabCase) {
        switch labCase.kind {
        case .videoProof(let m): startVideoProof(labCase.course, m)
        case .breakPoint(let l): start(labCase.course, l)
        }
    }

    // MARK: video proof (mistake log)

    /// Video proof of a logged mistake: the runtime explains the wrong number with the neighbouring question it answers.
    /// Nothing is recorded; the entry stays in the mistake log until the task itself is solved there.
    func startVideoProof(_ course: Course, _ mistake: Mistake) {
        guard let proof = mistake.videoProof, let url = Self.videoProofLessonURL(proof) else {
            toast = "Für diesen Eintrag gibt es keinen Videobeweis."
            return
        }
        var session = LessonSession(mode: .lesson, course: course, title: "Videobeweis", accentHex: course.color)
        session.videoProofTask = mistake.task
        session.labURL = url
        presentedLesson = session
    }

    /// The video proof as a lesson of two steps (the proof, then the same trap with new numbers), as a data URL the
    /// runtime loads like a lab file. It mirrors LW.videoProof.lesson in widgets/videobeweis.js; the widget analyses
    /// the numbers itself, so the texts here stay neutral about which trap it finds.
    static func videoProofLessonURL(_ proof: [String: Any]) -> String? {
        guard let ask = proof["ask"] as? String, let n = (proof["n"] as? NSNumber)?.intValue,
              let p = (proof["p"] as? NSNumber)?.doubleValue else { return nil }
        let k = (proof["k"] as? NSNumber)?.intValue
        let a = (proof["a"] as? NSNumber)?.intValue
        let b = (proof["b"] as? NSNumber)?.intValue
        let tex: String
        switch ask {
        case "eq": tex = k.map { "P(X = \($0))" } ?? ""
        case "le": tex = k.map { "P(X \\le \($0))" } ?? ""
        case "lt": tex = k.map { "P(X < \($0))" } ?? ""
        case "ge": tex = k.map { "P(X \\ge \($0))" } ?? ""
        case "gt": tex = k.map { "P(X > \($0))" } ?? ""
        case "between":
            if let a, let b { tex = "P(\(a) \\le X \\le \(b))" } else { tex = "" }
        default: tex = ""
        }
        guard !tex.isEmpty else { return nil }
        // p with at most four decimals and no trailing zeros (0.3, not 0.30000000000000004), decimal comma
        let pPlain = String(format: "%.4f", p).replacingOccurrences(of: "\\.?0+$", with: "", options: .regularExpression)
        let pText = pPlain.replacingOccurrences(of: ".", with: "{,}")
        let model = "X \\sim B(\(n);\\,\(pText))"
        // the header line under the title, as plain text like the runtime's: "X ~ B(20; 0,3), gefragt war P(X < 7)"
        let askedPlain = tex.replacingOccurrences(of: "\\le", with: "≤").replacingOccurrences(of: "\\ge", with: "≥")
        let answered = (proof["answered"] as? String).flatMap { proof["trapLabel"] is String ? $0 : nil }
        let subtitle = "X ~ B(\(n); \(pPlain.replacingOccurrences(of: ".", with: ","))), gefragt war " + askedPlain
            + (answered.map { ". Deine Zahl gehört zu " + $0 + "." } ?? ".")
        var params = proof
        params["dist"] = "binom"
        var transfer: [String: Any] = ["dist": "binom", "transfer": true, "ask": ask]
        if let trap = proof["trap"] as? String { transfer["trap"] = trap }
        if let note = proof["note"] as? [String: Any] { transfer["note"] = note }
        let trapLabel = proof["trapLabel"] as? String
        let lesson: [String: Any] = [
            "id": "videoproof",
            "title": trapLabel != nil ? "Deine Zahl beantwortet die Nachbarfrage" : "Richtig gegen deine Antwort",
            "subtitle": subtitle,
            "kicker": "Videobeweis",
            "steps": [
                [
                    "id": "vb1", "type": "widget", "widget": "videobeweis", "label": "Videobeweis",
                    "md": trapLabel != nil
                        ? "Gestellt war $\(tex)$ mit $\(model)$. Das Bild legt die richtige Rechnung neben deine Zahl: richtig durchgezogen, deine Antwort gestrichelt, der Unterschied schraffiert. Benenne darunter, woran es lag."
                        : "Gestellt war $\(tex)$ mit $\(model)$. Deine Zahl passt zu keiner der typischen Nachbarfragen; das Bild zeigt deshalb nur die richtige Rechnung. Wähle darunter den Ausdruck, der die gefragte Wahrscheinlichkeit ergibt.",
                    "params": params, "goal": [String: Any](),
                ] as [String: Any],
                [
                    "id": "vb2", "type": "widget", "widget": "videobeweis", "label": "Gleiche Falle, neue Zahlen",
                    "md": "Dieselbe Falle mit neuen Zahlen. Wähle den Ausdruck, der die gefragte Wahrscheinlichkeit ergibt; danach zeigt das Labor die richtige Grenze und die Falle.",
                    "params": transfer, "goal": [String: Any](),
                ] as [String: Any],
            ],
        ]
        guard JSONSerialization.isValidJSONObject(lesson),
              let data = try? JSONSerialization.data(withJSONObject: lesson) else { return nil }
        return "data:application/json;base64," + data.base64EncodedString()
    }

    // MARK: exams from files and the admission tests

    func examURL(_ course: Course, _ exam: ExamRef) -> String { "lw://app/" + ExamRef.path(course: course.id, exam: exam.id) }

    /// An exam from a file: the runtime loads it, runs its parts with their own clocks and marks it at the end.
    /// level: every task on this one instead of the levels of the file.
    func startExamFile(_ course: Course, _ exam: ExamRef, level: Int? = nil) {
        var session = LessonSession(mode: .exam, course: course, title: exam.title, accentHex: course.color, minutes: exam.minutes)
        session.examURL = examURL(course, exam)
        session.examId = exam.id
        session.examLevel = exam.levels == true ? level : nil
        session.format = exam.format
        session.logMistakes = course.mistakeLog == true
        presentedLesson = session
    }

    /// Earlier attempts at an exam file, newest first.
    func examFileHistory(_ course: Course, _ exam: ExamRef) -> [ExamRecord] {
        state.exams.filter { $0.courseId == course.id && $0.examId == exam.id }.reversed()
    }

    /// Courses with exam files, in the order of the subjects.
    var examFileCourses: [Course] { courses.filter { !$0.examFiles.isEmpty } }

    /// Admission tests (TMUA, TARA): the courses with a round at test pace.
    var testCourses: [Course] { courses.filter { $0.drill != nil } }

    /// When a training topic of the course last came up, in training or in an exam, round or paper.
    private func lastSeen(_ course: Course) -> [String: Date] {
        var seen: [String: Date] = [:]
        for exam in state.exams where exam.courseId == course.id {
            for topic in exam.topics.keys { seen[topic] = max(seen[topic] ?? .distantPast, exam.date) }
        }
        for topic in course.practiceTopics {
            if let at = practiceStat(course, topic).lastAt { seen[topic.id] = max(seen[topic.id] ?? .distantPast, at) }
        }
        return seen
    }

    /// The chapter a course's rounds at test pace are limited to, kept on this device: course id to chapter id.
    private(set) var storedDrillChapters: [String: String] = UserDefaults.standard.dictionary(forKey: "drillChapters") as? [String: String] ?? [:]

    func setDrillChapter(_ course: Course, _ chapter: Chapter?) {
        storedDrillChapters[course.id] = chapter?.id
        UserDefaults.standard.set(storedDrillChapters, forKey: "drillChapters")
    }

    /// The chosen chapter, or nil (all finished and skipped lessons) when it has nothing to ask any more.
    func drillChapter(_ course: Course) -> Chapter? {
        guard let id = storedDrillChapters[course.id] else { return nil }
        return drillChapters(course).first { $0.id == id }
    }

    /// The level chosen for a course's rounds, kept on this device: course id to level. Earlier versions only knew
    /// "master level or not"; such a choice becomes Meister.
    private(set) var storedDrillLevels: [String: Int] = {
        if let levels = UserDefaults.standard.dictionary(forKey: "drillLevels") as? [String: Int] { return levels }
        let masters = Set(UserDefaults.standard.stringArray(forKey: "masterRounds") ?? [])
        return Dictionary(uniqueKeysWithValues: masters.map { ($0, 5) })
    }()

    /// level: 1 to 5, nil for the level of the test.
    func setDrillLevel(_ course: Course, _ level: Int?) {
        storedDrillLevels[course.id] = level
        UserDefaults.standard.set(storedDrillLevels, forKey: "drillLevels")
    }

    /// The level the next round runs on.
    func drillLevel(_ course: Course) -> Int { activeDrill(course)?.level ?? 3 }

    func setMasterRound(_ course: Course, _ on: Bool) { setDrillLevel(course, on ? course.topLevel : nil) }

    /// The round the test card starts: the usual one at test level, or the one on the chosen level.
    func activeDrill(_ course: Course) -> Drill? {
        course.drill?.round(level: storedDrillLevels[course.id].map { min(course.topLevel, $0) })
    }

    /// Everything a round may ask: topics with generators from finished or skipped lessons.
    private func drillPool(_ course: Course, chapter: Chapter? = nil) -> [MixTopic] {
        guard course.lessons.contains(where: { state.isSettled($0.id) }) else { return [] }
        return state.drillTopics(in: course, drill: activeDrill(course), chapter: chapter, lessonsByGen: lessonsByGen(course))
    }

    /// Chapters with something to ask, for the choice in the test card.
    func drillChapters(_ course: Course) -> [Chapter] {
        let ids = Set(drillPool(course).compactMap(\.topic.chapter))
        return course.chapters.filter { ids.contains($0.id) }
    }

    /// False until a lesson with tasks for the round is finished or skipped.
    func canStartDrill(_ course: Course) -> Bool { !drillPool(course).isEmpty }

    /// The topics of the next round at test pace, from finished and skipped lessons: weak ones first, then those that
    /// came up longest ago; ties at random, so every round mixes the question types anew.
    func drillTopics(_ course: Course) -> [MixTopic] {
        guard let drill = activeDrill(course) else { return [] }
        let topics = drillPool(course, chapter: drillChapter(course))
        let weak = Set(weakSpots.compactMap { spot -> String? in
            if case .topic(let c, let t) = spot.kind, c == course.id { return t }
            return nil
        })
        let seen = lastSeen(course)
        let jitter = Dictionary(topics.map { ($0.topic.id, Double.random(in: 0..<1)) }, uniquingKeysWith: { first, _ in first })
        let ranked = topics.sorted { x, y in
            let a = x.topic.id, b = y.topic.id
            let wa = weak.contains(a), wb = weak.contains(b)
            if wa != wb { return wa }
            let la = seen[a] ?? .distantPast, lb = seen[b] ?? .distantPast
            if la != lb { return la < lb }
            return (jitter[a] ?? 0) < (jitter[b] ?? 0)
        }
        return Array(ranked.prefix(max(1, drill.count)))
    }

    /// A round at test pace: a few tasks with a clock, no feedback until the end, as in the test.
    func startDrill(_ course: Course) {
        guard let drill = activeDrill(course) else { return }
        let topics = drillTopics(course)
        let picks = topics.flatMap { t in
            t.gens.map { GenPick(gen: $0, level: drill.level ?? 3, topicId: t.topic.id, topicTitle: t.topic.title, courseId: course.id) }
        }
        guard !picks.isEmpty else { return }
        var session = LessonSession(mode: .exam, course: course, title: drill.name, accentHex: course.color, picks: picks,
                                    taskCount: drill.count, minutes: drill.minutes)
        session.format = drill.format
        session.examLevel = drill.level
        session.logMistakes = course.mistakeLog == true
        presentedLesson = session
    }

    /// Rounds at test pace written today, at either level.
    func drillsToday(_ course: Course) -> Int {
        let names = course.drill?.names ?? []
        let start = Calendar.current.startOfDay(for: Date())
        return state.exams.filter { $0.courseId == course.id && names.contains($0.title) && $0.date >= start }.count
    }

    /// The latest result of a whole module or paper of an admission test, for the comparison of the raw scores:
    /// TMUA papers with at least 20 questions, TARA module parts with at least 20 questions. Attempts on a chosen level
    /// do not count, they are easier or harder than the test.
    func latestRawScores(_ course: Course) -> [(label: String, got: Double, max: Double, date: Date)] {
        var out: [(label: String, got: Double, max: Double, date: Date)] = []
        let papers = Set((course.papers ?? []).map(\.title))
        let records = state.exams.filter { $0.courseId == course.id && $0.level == nil && ($0.examId != nil || papers.contains($0.title)) }
        if course.drill?.format == "tara" {
            for title in ["Critical Thinking", "Problem Solving"] {
                if let r = records.last(where: { ($0.parts ?? []).contains { $0.title == title && $0.max >= 20 } }),
                   let part = r.parts?.first(where: { $0.title == title }) {
                    out.append((label: title, got: part.got, max: part.max, date: r.date))
                }
            }
        } else if let r = records.last(where: { $0.format == "tmua" && $0.total >= 20 }) {
            out.append((label: r.title, got: Double(r.correct), max: Double(r.total), date: r.date))
        }
        return out
    }

    /// Papers of a course already written, newest first.
    func paperHistory(_ course: Course, _ paper: Paper) -> [ExamRecord] {
        state.exams.filter { $0.courseId == course.id && $0.title == paper.title }.reversed()
    }

    func mistakes(in course: Course) -> [Mistake] { state.mistakes.filter { $0.courseId == course.id } }

    /// Asks up to twelve logged tasks again, the oldest first, exactly as they were.
    func startMistakeRound(_ course: Course) {
        let list = mistakes(in: course).sorted { $0.date < $1.date }.prefix(12)
        guard !list.isEmpty else { return }
        let items = list.map { m in
            ReviewItem(lessonUrl: "", stepId: m.id, step: m.task, from: "Fehlerprotokoll" + (m.topicTitle.map { " · " + $0 } ?? ""))
        }
        var session = LessonSession(mode: .review, course: course, reviewItems: Array(items), title: "Fehlerprotokoll", accentHex: course.color)
        session.mistakeRound = true
        presentedLesson = session
    }

    func removeMistake(_ mistake: Mistake) {
        state.removeMistake(id: mistake.id)
        scheduleSave()
    }

    /// The stage of a dated course plan that runs this week.
    func currentChapter(_ course: Course, on date: Date = Date()) -> Chapter? {
        course.chapters.first { $0.isCurrent(on: date) }
    }

    // MARK: exams and the daily mix

    /// The level a topic is asked on in exams: Mittel at first, one above the highest mastered level later.
    func examLevel(_ course: Course, _ topic: PracticeTopic) -> Int {
        let mastered = practiceStat(course, topic).highestMastered
        return max(2, min(course.topLevel, mastered + 1))
    }

    /// Unlocked training topics of a chapter, or of the whole course.
    func examTopics(_ course: Course, chapter: Chapter? = nil) -> [PracticeTopic] {
        let topics = chapter.map { course.practiceTopics(in: $0) } ?? course.practiceTopics
        return topics.filter(isUnlocked)
    }

    /// What an exam covers: the chosen ones of the unlocked topics (all by default), two tasks per topic (6 to 12) or the
    /// chosen number, 90 seconds per task; in the admission tests the time per question of the test.
    func examPlan(_ course: Course, chapter: Chapter? = nil, choice: ExamChoice = ExamChoice()) -> (topics: [PracticeTopic], count: Int, minutes: Int) {
        var topics = examTopics(course, chapter: chapter)
        if let chosen = choice.topics { topics = topics.filter { chosen.contains($0.id) } }
        let count = choice.count ?? min(12, max(6, 2 * topics.count))
        var perTask = 1.5
        if let drill = course.drill, drill.count > 0 { perTask = Double(drill.minutes) / Double(drill.count) }
        return (topics, count, Int((Double(count) * perTask).rounded(.up)))
    }

    /// Earlier exams over the same chapter (or the whole course), newest first. The whole course keeps its papers, exam
    /// files and rounds at test pace elsewhere.
    func examHistory(_ course: Course, chapter: Chapter? = nil) -> [ExamRecord] {
        state.exams.filter { $0.courseId == course.id && $0.chapterId == chapter?.id && $0.examId == nil && $0.title.hasPrefix("Klausur") }.reversed()
    }

    /// Name of an exam, also in the results: its only topic, the number of chosen topics, the chapter or the course.
    private func examTitle(_ course: Course, chapter: Chapter?, topics: [PracticeTopic], choice: ExamChoice) -> String {
        if choice.topics != nil && topics.count < examTopics(course, chapter: chapter).count {
            return topics.count == 1 ? "Klausur: \(topics[0].title)" : "Klausur: \(topics.count) Themen"
        }
        return "Klausur: " + (chapter?.title ?? course.title)
    }

    func startExam(_ course: Course, chapter: Chapter? = nil, choice: ExamChoice = ExamChoice()) {
        let plan = examPlan(course, chapter: chapter, choice: choice)
        guard !plan.topics.isEmpty else { return }
        let chosen = choice.level.map { max(1, min(course.topLevel, $0)) }
        let picks = plan.topics.flatMap { t in
            t.gens.map { GenPick(gen: $0, level: chosen ?? examLevel(course, t), topicId: t.id, topicTitle: t.title, courseId: course.id) }
        }
        var session = LessonSession(mode: .exam, course: course, title: examTitle(course, chapter: chapter, topics: plan.topics, choice: choice),
                                    accentHex: course.color, picks: picks, chapterId: chapter?.id, taskCount: plan.count, minutes: plan.minutes)
        session.examLevel = chosen
        if let drill = course.drill {
            // an exam of an admission test looks like the test: its letters, no calculator, the mistake log
            session.format = drill.format
            session.logMistakes = course.mistakeLog == true
        }
        presentedLesson = session
    }

    /// What the daily mix is about, kept on this device: everything finished, one course or one chapter.
    private(set) var storedMixScope = MixScope(key: UserDefaults.standard.string(forKey: "mixScope") ?? "")

    func setMixScope(_ scope: MixScope) {
        storedMixScope = scope
        UserDefaults.standard.set(scope.key, forKey: "mixScope")
    }

    /// The chosen scope, or everything when the course or chapter is gone from the content.
    var mixScope: MixScope {
        guard let id = storedMixScope.courseId, let c = course(id) else { return .all }
        guard let chapter = storedMixScope.chapterId else { return storedMixScope }
        return c.chapters.contains { $0.id == chapter } ? storedMixScope : MixScope(courseId: id)
    }

    /// Name of a scope for the card and the round: the chapter, else the course, nil for everything.
    func mixScopeTitle(_ scope: MixScope) -> String? {
        guard let id = scope.courseId, let c = course(id) else { return nil }
        return c.chapters.first { $0.id == scope.chapterId }?.title ?? c.title
    }

    /// Courses and chapters with at least one finished lesson, for the choice in the mix card.
    var mixChoices: [MixChoice] {
        let finished = state.finishedLessonIDs
        return courses.compactMap { c -> MixChoice? in
            let chapters = c.chapters.filter { chapter in chapter.lessons.contains { finished.contains($0.id) } }
            return chapters.isEmpty ? nil : MixChoice(course: c, chapters: chapters)
        }
    }

    /// Generator name to the lessons of the course that use it. Only courses with topics that name no lesson need it.
    private func lessonsByGen(_ course: Course) -> [String: [String]] {
        if let known = lessonsByGenCache[course.id] { return known }
        var users: [String: [String]] = [:]
        if course.practiceTopics.contains(where: { $0.after == nil }) {
            for lesson in course.readyLessons {
                for gen in meta(course, lesson)?.gens ?? [] { users[gen, default: []].append(lesson.id) }
            }
        }
        lessonsByGenCache[course.id] = users
        return users
    }

    /// Due (or still waiting) cards of the scope, finished lessons only.
    private func mixCards(_ scope: MixScope, due: Bool = true) -> [ReviewCard] {
        guard let id = scope.courseId, let c = course(id) else { return state.mixCards(due: due) }
        let chapter = c.chapters.first { $0.id == scope.chapterId }
        var formulas: Set<String> = []
        if let chapter, let book = formulaBook(c) {
            for lesson in chapter.lessons { formulas.formUnion(book.formulas(forLesson: lesson.id).map(\.id)) }
        }
        return state.mixCards(courseID: id, chapter: chapter, chapterFormulas: formulas, due: due)
    }

    /// Topics of the scope with generators from finished lessons, in course order.
    private func mixTopics(_ scope: MixScope) -> [MixTopic] {
        let finished = state.finishedLessonIDs
        let list = courses.filter { c in
            (scope.courseId == nil || c.id == scope.courseId) && c.lessons.contains { finished.contains($0.id) }
        }
        return list.flatMap { c -> [MixTopic] in
            let chapter = c.chapters.first { $0.id == scope.chapterId }
            return state.mixTopics(in: c, chapter: chapter, lessonsByGen: lessonsByGen(c))
        }
    }

    /// What the daily mix would contain: up to six due repetitions and six new tasks, weak topics first. Everything
    /// comes from finished lessons. In a chosen course or chapter with little to ask, cards not due yet fill the round.
    func mixPlan() -> (items: [ReviewItem], picks: [GenPick]) {
        let scope = mixScope
        let topics = mixTopics(scope)
        var cards = Array(mixCards(scope).prefix(topics.isEmpty ? 12 : 6))
        let least = topics.isEmpty ? 6 : 4
        if scope != .all && cards.count < least { cards += mixCards(scope, due: false).prefix(least - cards.count) }
        let items = cards.compactMap { card -> ReviewItem? in
            guard let c = course(card.courseId) else { return nil }
            return ReviewItem(lessonUrl: lessonURL(c, card.lessonId), stepId: card.stepId)
        }
        let weak = Set(weakSpots.compactMap { spot -> String? in
            if case .topic(let c, let t) = spot.kind { return PracticeStat.key(course: c, topic: t) }
            return nil
        })
        func stat(_ t: MixTopic) -> PracticeStat {
            state.practice[PracticeStat.key(course: t.courseId, topic: t.topic.id)] ?? PracticeStat()
        }
        let ranked: [MixTopic] = topics.enumerated().sorted { a, b in
            let wa = weak.contains(PracticeStat.key(course: a.element.courseId, topic: a.element.topic.id))
            let wb = weak.contains(PracticeStat.key(course: b.element.courseId, topic: b.element.topic.id))
            if wa != wb { return wa }
            // otherwise the topics trained longest ago come first
            let la = stat(a.element).lastAt ?? .distantPast
            let lb = stat(b.element).lastAt ?? .distantPast
            return la != lb ? la < lb : a.offset < b.offset
        }.map { $0.element }
        var rng = SystemRandomNumberGenerator()
        let picks = DailyMix.draw(Array(ranked.prefix(6)), count: 6, using: &rng).map { entry -> GenPick in
            let t = entry.topic
            let level = max(1, min(course(t.courseId)?.topLevel ?? 4, stat(t).highestMastered + 1))
            let courseTitle = course(t.courseId)?.title ?? t.courseId
            return GenPick(gen: entry.gen, level: level, topicId: t.topic.id, topicTitle: "\(courseTitle) · \(t.topic.title)", courseId: t.courseId)
        }
        return (items, picks)
    }

    /// False until the first lesson is finished (or when the chosen course or chapter has nothing to ask).
    var canStartMix: Bool {
        let scope = mixScope
        if !mixCards(scope).isEmpty || !mixTopics(scope).isEmpty { return true }
        return scope != .all && !mixCards(scope, due: false).isEmpty
    }

    func startMix() {
        let plan = mixPlan()
        guard !plan.items.isEmpty || !plan.picks.isEmpty else { return }
        let scope = mixScope
        let color = courses.first { $0.id == scope.courseId }?.color ?? courses.first?.color ?? "#BE4828"
        var session = LessonSession(mode: .mix, reviewItems: plan.items, title: "Tagesmix", accentHex: color,
                                    picks: plan.picks, taskCount: plan.items.count + plan.picks.count)
        session.mixTitle = mixScopeTitle(scope)
        presentedLesson = session
    }

    /// Topics and lessons that most need practice.
    var weakSpots: [WeakSpot] { state.weakSpots(courses: courses) }

    // MARK: links for shortcuts on the home screen

    /// lernwerk://weiter, lernwerk://wiederholen, lernwerk://tagesmix, lernwerk://puzzle, lernwerk://zufallsraetsel,
    /// lernwerk://essay
    func open(_ url: URL) {
        guard url.scheme == "lernwerk", presentedLesson == nil else { return }
        switch url.host() ?? "" {
        case "wiederholen":
            if dueCards.isEmpty { selectedTab = .review } else { startReview() }
        case "tagesmix":
            selectedTab = .review
            startMix()
        case "puzzle":
            selectedTab = .review
            if let next = nextPuzzle() { startPuzzle(next) }
        case "essay":
            selectedTab = .review
            pendingEssays = true
        case "zufallsraetsel":
            selectedTab = .review
            startRandomPuzzle()
        default:
            selectedTab = .learn
            if let target = continueTarget { start(target.course, target.lesson) }
        }
    }

    func noteProgress(_ session: LessonSession, step: Int) {
        guard session.mode == .lesson, let course = session.course, let lesson = session.lesson else { return }
        state.noteProgress(lessonID: lesson.id, courseID: course.id, step: step)
        scheduleSave()
    }

    @discardableResult
    func finish(_ session: LessonSession, result: FinishedLesson) -> Int {
        defer {
            if let message = toast {
                closingToast = message
                toast = nil
            }
        }
        // a free lab is a playground, a video proof only explains a logged mistake: nothing is recorded
        if session.labURL != nil || session.videoProofTask != nil { return 0 }
        // a puzzle keeps its own record (points, level, streak); no cards, no lesson points
        if session.mode == .puzzle {
            if let info = result.puzzle { notePuzzle(info, session: session) }
            return 0
        }
        // the short test of a skipped lesson: its questions have no cards yet, only the pass counts
        if let lessonID = session.skipTest, let course = session.course {
            var gained = 0
            if result.score >= 0.8, let lesson = course.lessons.first(where: { $0.id == lessonID }) {
                gained = completeSkipped(course, [lesson])
            } else {
                toast = "Noch nicht: Ab 80 Prozent zählt die Lektion voll."
            }
            scheduleSave()
            return gained
        }
        let xp = state.record(result, course: session.course, meta: session.meta)
        // a passed training level makes the skipped lessons of its topic count in full
        if session.mode == .practice, result.score >= 0.8, let course = session.course, let topic = session.topic {
            completeSkipped(course, lessonsCovered(by: topic, in: course))
        }
        if session.library { library.recordResults(result.results) }
        // the formulas of a finished lesson become cards of their own, asked in changing directions
        if session.mode == .lesson, let course = session.course, let lesson = session.lesson, let book = formulaBook(course) {
            state.addFormulaCards(courseId: course.id, ids: book.formulas(forLesson: lesson.id).map(\.id))
        }
        if session.mistakeRound {
            state.resolveMistakes(result)
        } else if session.logMistakes, let course = session.course {
            let titles = Dictionary(course.practiceTopics.map { ($0.id, $0.title) }, uniquingKeysWith: { a, _ in a })
            let added = state.logMistakes(result, courseId: course.id, topicTitles: titles)
            if added > 0 { toast = added == 1 ? "1 Aufgabe im Fehlerprotokoll" : "\(added) Aufgaben im Fehlerprotokoll" }
        }
        // at once, not after the usual pause: a finished round must be safe whatever happens next
        saveTask?.cancel()
        saveNow()
        CrashLog.shared.note("Ergebnis gespeichert: \(session.title)")
        return xp
    }

    /// The player has left the screen for good: only now the follow-up session starts and the message appears.
    func playerClosed() {
        CrashLog.shared.note("wieder in der Übersicht")
        let message = closingToast
        closingToast = nil
        if let next = afterPlayer {
            afterPlayer = nil
            next()
            return
        }
        Task {
            try? await Task.sleep(nanoseconds: 700_000_000)
            guard presentedLesson == nil else { return }
            if let message { toast = message }
            CrashLog.shared.note("Übersicht steht")
        }
    }

    // MARK: notes

    func notes(for lessonID: String) -> [LearnNote] { state.notes.filter { $0.lessonId == lessonID } }

    func vaultTarget(course: Course, lesson: LessonRef, meta: LessonMeta?) -> VaultLink {
        if let link = meta?.vault?.first(where: { $0.path.hasPrefix("02 Wiki/") }) { return link }
        return VaultLink(path: LearnBridge.fallbackPath(course: course, lessonTitle: lesson.title), title: lesson.title)
    }

    func saveNote(course: Course, lesson: LessonRef, meta: LessonMeta?, stepID: String?, text: String, existing: LearnNote?) {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        var note: LearnNote
        if var e = existing {
            e.text = trimmed
            e.updatedAt = Date()
            note = e
        } else {
            guard !trimmed.isEmpty else { return }
            let target = vaultTarget(course: course, lesson: lesson, meta: meta)
            note = LearnNote(courseId: course.id, lessonId: lesson.id, lessonTitle: lesson.title, stepId: stepID,
                             vaultPath: target.path, vaultTitle: target.title, text: trimmed)
        }
        if let old = note.queuedEventID { state.outbox.removeAll { $0.id == old } }
        let event = LearnBridge.noteEvent(note, course: course, tag: subject(of: course)?.tag)
        state.outbox.append(event)
        note.queuedEventID = event.id
        if let idx = state.notes.firstIndex(where: { $0.id == note.id }) { state.notes[idx] = note } else { state.notes.insert(note, at: 0) }
        scheduleSave()
        Task { await pushNotes(quiet: true) }
    }

    func deleteNote(_ note: LearnNote) {
        if let old = note.queuedEventID { state.outbox.removeAll { $0.id == old } }
        if note.sentText != nil {
            // an empty text removes the managed block from the vault note
            var gone = note
            gone.text = ""
            let c = course(note.courseId)
            state.outbox.append(LearnBridge.noteEvent(gone, course: c, tag: c.flatMap { subject(of: $0)?.tag }))
        }
        state.notes.removeAll { $0.id == note.id }
        scheduleSave()
    }

    // MARK: vault bridge

    var token: String {
        get { keychain.get(SecretKey.githubToken) ?? "" }
        set {
            keychain.set(newValue.trimmingCharacters(in: .whitespacesAndNewlines), for: SecretKey.githubToken)
            refreshSecrets()
        }
    }

    var passphrase: String {
        get { keychain.get(SecretKey.passphrase) ?? "" }
        set {
            keychain.set(newValue, for: SecretKey.passphrase)
            refreshSecrets()
        }
    }

    /// Token and passphrase are in the keychain; cached so list rows do not read the keychain on every render.
    private(set) var hasSecrets = false

    private func refreshSecrets() {
        hasSecrets = !(keychain.get(SecretKey.githubToken) ?? "").isEmpty && !(keychain.get(SecretKey.passphrase) ?? "").isEmpty
    }

    var isVaultConfigured: Bool { !isDemo && hasSecrets && !vault.owner.isEmpty && !vault.repo.isEmpty }

    /// For the interface: the demo shows a connected vault without touching the network.
    var vaultLooksConnected: Bool { isDemo || isVaultConfigured }

    var notesWaiting: Int { state.outbox.count }

    var bridgeReady: Bool { state.bridgeFeatures.contains(LearnBridge.feature) }

    func connection() -> VaultConnection? {
        guard isVaultConfigured else { return nil }
        let gh = GitHubClient(config: GitHubConfig(owner: vault.owner, repo: vault.repo, branch: vault.branch), token: token)
        let salt = Data(base64Encoded: state.deviceSalt) ?? TagwerkCrypto.randomBytes(16)
        return VaultConnection(github: gh, passphrase: passphrase, deviceSalt: salt)
    }

    /// Checks token, repo and passphrase, and reads which features the vault plugin supports.
    func testVault() async -> String {
        guard let conn = connection() else { return "Bitte Benutzername, Repo, Token und Passphrase eintragen." }
        vaultPhase = .busy
        do {
            try await conn.github.checkRepo()
            guard let status = try await conn.status() else {
                vaultPhase = .idle
                return "Verbunden, aber noch kein Stand vom Plugin. Läuft Obsidian mit Tagwerk Bridge?"
            }
            state.bridgeFeatures = status.features
            state.bridgePluginVersion = status.pluginVersion
            vaultPhase = .idle
            scheduleSave()
            let version = status.pluginVersion ?? "?"
            let books = status.features.contains(LibraryBridge.bookFeature)
            return bridgeReady ? "Verbunden. Tagwerk Bridge \(version) nimmt Lernnotizen an\(books ? " und Bücher aus der Bibliothek." : ". Für gescannte Bücher wird Version 1.4 gebraucht, bis dahin warten sie auf dem Gerät.")" :
                "Verbunden mit Tagwerk Bridge \(version). Für Lernnotizen wird Version 1.3 gebraucht, bis dahin warten Notizen auf dem iPhone."
        } catch {
            vaultPhase = .failed(error.localizedDescription)
            return error.localizedDescription
        }
    }

    func pushNotes(quiet: Bool = false) async {
        guard !state.outbox.isEmpty, let conn = connection(), vaultPhase != .busy else { return }
        vaultPhase = .busy
        do {
            if let status = try await conn.status() {
                state.bridgeFeatures = status.features
                state.bridgePluginVersion = status.pluginVersion
            }
            let features = Set(state.bridgeFeatures)
            let events = state.outbox.filter { ev in ev.requiredFeature.map { features.contains($0) } ?? true }
            guard !events.isEmpty else {
                vaultPhase = .idle
                if !quiet { toast = "Notizen warten auf Tagwerk Bridge 1.3 in Obsidian" }
                return
            }
            try await conn.send(events)
            let sent = Set(events.map(\.id))
            state.outbox.removeAll { sent.contains($0.id) }
            for i in state.notes.indices where state.notes[i].queuedEventID.map({ sent.contains($0) }) ?? false {
                state.notes[i].sentText = state.notes[i].text
                state.notes[i].queuedEventID = nil
            }
            state.lastPush = Date()
            state.lastSyncError = nil
            vaultPhase = .idle
            if !quiet { toast = events.count == 1 ? "1 Notiz an den Vault gesendet" : "\(events.count) Notizen an den Vault gesendet" }
            scheduleSave()
        } catch {
            state.lastSyncError = error.localizedDescription
            vaultPhase = .failed(error.localizedDescription)
            scheduleSave()
        }
    }

    // MARK: persistence

    func update(vault newValue: VaultSettings) {
        vault = newValue
        saveSettings()
    }

    func update(contentSource newValue: ContentSource) {
        contentSource = newValue
        saveSettings()
    }

    private func saveSettings() {
        let defaults = UserDefaults.standard
        defaults.set(try? JSONEncoder().encode(vault), forKey: "vault")
        defaults.set(try? JSONEncoder().encode(contentSource), forKey: "contentSource")
    }

    func scheduleSave() {
        saveTask?.cancel()
        saveTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 600_000_000)
            guard !Task.isCancelled else { return }
            self?.saveNow()
        }
    }

    func saveNow() {
        guard !isDemo else { return }
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.sortedKeys]
        if let data = try? encoder.encode(state) { try? data.write(to: stateURL, options: .atomic) }
    }

    /// Clears the progress; with the sync on, the other devices follow at their next sync.
    func resetProgress() {
        state.resetProgress()
        saveNow()
        Task { await syncProgress() }
    }

    // MARK: progress across devices

    var progressPhase: Phase = .idle

    /// Settings toggle "Fortschritt abgleichen", on unless switched off.
    var progressSyncOn: Bool { UserDefaults.standard.object(forKey: "progressSyncOn") as? Bool ?? true }

    var deviceName: String { UIDevice.current.userInterfaceIdiom == .pad ? "iPad" : "iPhone" }

    /// Reads the progress files of the other devices from the data repo, merges them and writes this device's file
    /// if something changed. `force` downloads every file again.
    func syncProgress(force: Bool = false, quiet: Bool = true) async {
        guard progressSyncOn, let conn = connection(), progressPhase != .busy else { return }
        progressPhase = .busy
        let sync = ProgressSync(github: conn.github, passphrase: conn.passphrase, salt: conn.deviceSalt)
        do {
            let listing = try await sync.list()
            var takenFrom: [String] = []
            var everything = force
            // a second pass catches files that a reset adopted from another device made relevant again
            for _ in 0..<2 {
                let wanted = listing.filter { $0.key != state.deviceID && (everything || state.peers[$0.key]?.sha != $0.value) }
                guard !wanted.isEmpty else { break }
                var incoming: [(snapshot: ProgressSnapshot, sha: String)] = []
                for (device, sha) in wanted.sorted(by: { $0.key < $1.key }) {
                    if let snap = try await sync.download(device: device) { incoming.append((snapshot: snap, sha: sha)) }
                }
                if state.merge(incoming) { takenFrom += incoming.map { $0.snapshot.name } }
                // another device on an older version may still use the ids of merged courses and moved questions
                state.renameCourses(CourseAliases.map)
                state.moveSteps(StepMoves.map)
                everything = false
            }
            let snapshot = ProgressSnapshot(state: state, name: deviceName, savedAt: Date())
            let hash = try snapshot.contentHash()
            let remote = listing[state.deviceID]
            if remote == nil || remote != state.progressSync.ownSHA || hash != state.progressSync.uploadedHash {
                state.progressSync.ownSHA = try await sync.upload(snapshot, sha: remote)
                state.progressSync.uploadedHash = hash
            }
            state.progressSync.lastSync = Date()
            state.progressSync.error = nil
            progressPhase = .idle
            let names = Array(Set(takenFrom)).sorted()
            if !names.isEmpty {
                toast = "Fortschritt vom \(names.joined(separator: " und ")) übernommen"
                await Reminders.shared.refresh(state: state)
            } else if !quiet {
                toast = "Fortschritt ist abgeglichen"
            }
            scheduleSave()
        } catch {
            state.progressSync.error = error.localizedDescription
            progressPhase = .failed(error.localizedDescription)
            if !quiet { toast = "Abgleich fehlgeschlagen" }
            scheduleSave()
        }
    }

    /// When the app leaves the screen: iOS grants a few seconds to upload what was learned.
    func syncProgressBeforeSuspend() {
        guard progressSyncOn, isVaultConfigured else { return }
        let box = BackgroundTaskBox()
        box.id = UIApplication.shared.beginBackgroundTask(withName: "Fortschritt") {
            // iOS usually calls the expiry handler on the main thread; assuming it elsewhere would end the app
            if Thread.isMainThread {
                MainActor.assumeIsolated { box.end() }
            } else {
                DispatchQueue.main.async { MainActor.assumeIsolated { box.end() } }
            }
        }
        Task {
            await syncProgress()
            saveNow()
            box.end()
        }
    }
}

// MARK: labs: structure, stations, cases

/// Fields of a lab entry in course.json beside those of LabRef: the structure it belongs to (LabStructure), the
/// lesson after which it is a station on the learning path, and the subjects it uses (ids of index.json).
struct LabExtra: Decodable, Hashable {
    var id: String
    var struktur: String?
    var after: String?
    var faecher: [String]?
}

/// course.json read only for its lab entries.
private struct LabExtraFile: Decodable {
    var labs: [LabExtra]?
}

/// A lab with its course and its extra fields.
struct LabItem: Identifiable, Hashable {
    var course: Course
    var lab: LabRef
    var extra: LabExtra?
    var id: String { course.id + "/" + lab.id }
}

/// Labs under one heading of the hub: a structure or a subject.
struct LabGroup: Identifiable {
    var id: String
    var title: String
    var symbol: String
    /// Subject colour (hex) for a subject heading; nil for a structure.
    var color: String?
    var items: [LabItem]
}

/// What a lab models, across subjects: equilibrium in chemistry and in a market is the same structure.
struct LabStructure: Identifiable, Hashable {
    let id: String
    let title: String
    let symbol: String

    static let all: [LabStructure] = [
        LabStructure(id: "wachstum", title: "Wachstum und Änderung", symbol: "chart.line.uptrend.xyaxis"),
        LabStructure(id: "gleichgewicht", title: "Gleichgewicht und Bilanz", symbol: "scalemass.fill"),
        LabStructure(id: "verteilung", title: "Verteilung und Zufall", symbol: "chart.bar.fill"),
        LabStructure(id: "schwingung", title: "Schwingung und Welle", symbol: "waveform.path"),
        LabStructure(id: "optimierung", title: "Optimierung", symbol: "scope"),
        LabStructure(id: "grenzwert", title: "Grenzwert", symbol: "arrow.right.to.line"),
        LabStructure(id: "logik", title: "Logik und Algorithmen", symbol: "switch.2"),
        LabStructure(id: "netzwerke", title: "Netzwerke und Graphen", symbol: "point.3.connected.trianglepath.dotted"),
        LabStructure(id: "raum", title: "Raum und Felder", symbol: "cube.transparent"),
        LabStructure(id: "ordnen", title: "Ordnen und Vergleichen", symbol: "square.grid.3x3"),
    ]
}

/// An open case for the lab hub: a video proof of a logged mistake, or a break-point lesson.
struct LabCase: Identifiable {
    enum Kind {
        case videoProof(Mistake)
        case breakPoint(LessonRef)
    }

    var course: Course
    var kind: Kind
    var isSettled: Bool

    var id: String {
        switch kind {
        case .videoProof(let m): return "vb:" + m.id
        case .breakPoint(let l): return "bs:" + l.id
        }
    }
}

extension Mistake {
    /// The video proof the runtime attached when the task was logged (runtime 1.9.5 and later), if Jean had entered a
    /// number: a generator may write videoProof without answer, that alone is no proof.
    var videoProof: [String: Any]? {
        guard let data = task.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let proof = obj["videoProof"] as? [String: Any], proof["answer"] is NSNumber else { return nil }
        return proof
    }

    /// Short name of the trap the runtime found ("Grenze +1"), nil when the number fits no neighbouring question.
    var videoProofTrap: String? { videoProof?["trapLabel"] as? String }
}

/// Holds the id of a background task so both the expiry handler and the finished upload can end it, once.
private final class BackgroundTaskBox: @unchecked Sendable {
    var id: UIBackgroundTaskIdentifier = .invalid

    @MainActor func end() {
        guard id != .invalid else { return }
        UIApplication.shared.endBackgroundTask(id)
        id = .invalid
    }
}
