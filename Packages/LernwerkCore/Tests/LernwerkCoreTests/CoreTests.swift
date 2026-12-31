import XCTest
@testable import LernwerkCore

final class CoreTests: XCTestCase {
    func testGitBlobHashMatchesGit() {
        // git hash-object of "hello\n"
        XCTAssertEqual(GitBlob.sha(Data("hello\n".utf8)), "ce013625030ba8dba906f756967f9e9ca394464a")
    }

    func testSchedulerGrowsIntervals() {
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var c = ReviewCard(courseId: "c", lessonId: "l", stepId: "s", due: now)
        c = Scheduler.review(c, quality: 5, now: now)
        XCTAssertEqual(c.interval, 1)
        c = Scheduler.review(c, quality: 5, now: now)
        XCTAssertEqual(c.interval, 4)
        c = Scheduler.review(c, quality: 5, now: now)
        XCTAssertGreaterThan(c.interval, 4)
        let before = c.ease
        c = Scheduler.review(c, quality: 1, now: now)
        XCTAssertEqual(c.reps, 0)
        XCTAssertEqual(c.lapses, 1)
        XCTAssertLessThan(c.ease, before)
        XCTAssertEqual(c.due.timeIntervalSince(now), 600, accuracy: 1)
    }

    func testLessonMetaReviewable() throws {
        let json = """
        {"id":"x","title":"T","steps":[{"type":"text","md":"a"},{"id":"q1","type":"choice","options":[]},
        {"type":"widget","widget":"plot","goal":{}},{"type":"widget","widget":"plot","goal":{},"review":true},
        {"id":"q2","type":"numeric","answer":1,"review":false},{"type":"sort","items":[]}]}
        """
        let meta = try JSONDecoder().decode(LessonMeta.self, from: Data(json.utf8))
        XCTAssertEqual(meta.stepIDs, ["s1", "q1", "s3", "s4", "q2", "s6"])
        XCTAssertEqual(meta.reviewableStepIDs, ["q1", "s4", "s6"])
    }

    func testRuntimeFinishedMessage() {
        let body: [String: Any] = [
            "type": "finished", "lessonId": "l1", "mode": "lesson", "score": 0.5, "seconds": 40,
            "results": [["stepId": "q1", "lessonId": "l1", "type": "choice", "correct": true, "firstTry": true, "attempts": 1, "revealed": false, "self": false]],
        ]
        guard case .finished(let f) = RuntimeMessage.parse(body) else { return XCTFail("not parsed") }
        XCTAssertEqual(f.results.first?.quality, 5)
        XCTAssertEqual(f.lessonId, "l1")
    }

    /// NaN and Infinity in a message ended the app inside JSONSerialization; now they arrive as null.
    func testRuntimeMessagesWithNonFiniteNumbers() {
        let body: [String: Any] = [
            "type": "finished", "lessonId": NSNull(), "mode": "practice", "score": Double.nan, "seconds": 12,
            "results": [[
                "stepId": "p1", "type": "numeric", "correct": false, "firstTry": false, "attempts": 2, "revealed": false, "self": false,
                "task": ["type": "numeric", "answer": Double.infinity, "md": "x"],
                "videoProof": ["dist": "binom", "n": 2000, "right": Double.nan],
            ] as [String: Any]],
        ]
        guard case .finished(let f) = RuntimeMessage.parse(body) else { return XCTFail("not parsed") }
        XCTAssertEqual(f.score, 0)
        XCTAssertEqual(f.results.count, 1)
        XCTAssertEqual(f.results.first?.task?.contains("null"), true)
        XCTAssertEqual(RuntimeMessage.parse(["type": "progress", "index": 2, "total": Double.infinity, "answered": true]),
                       .progress(index: 2, total: 0, answered: true))
    }

    func testRecordCreatesCardsAndXP() throws {
        let course = Course(id: "c", title: "Kurs", subtitle: nil, description: nil, color: "#000000", symbol: "book",
                            vault: nil, chapters: [Chapter(id: "k", title: "K", ref: nil, lessons: [LessonRef(id: "l1", title: "L", minutes: 5, ref: nil, status: nil)])])
        let meta = try JSONDecoder().decode(LessonMeta.self, from: Data(#"{"id":"l1","title":"L","steps":[{"id":"q1","type":"choice"},{"id":"q2","type":"numeric"}]}"#.utf8))
        var state = LearnerState()
        let finished = FinishedLesson(lessonId: "l1", mode: "lesson", results: [
            StepResult(stepId: "q1", lessonId: "l1", type: "choice", correct: true, firstTry: true, attempts: 1, revealed: false),
            StepResult(stepId: "q2", lessonId: "l1", type: "numeric", correct: false, firstTry: false, attempts: 2, revealed: true),
        ], score: 0.5, seconds: 60)
        let now = Date()
        let xp = state.record(finished, course: course, meta: meta, now: now)
        XCTAssertEqual(xp, 12)
        XCTAssertEqual(state.cards.count, 2)
        XCTAssertTrue(state.lessons["l1"]?.isCompleted ?? false)
        XCTAssertEqual(state.dueCards(now: now.addingTimeInterval(11 * 60)).map(\.stepId), ["q2"])
        XCTAssertEqual(state.streak(now: now), 1)
    }

    func testEnvelopeRoundTrip() throws {
        let salt = TagwerkCrypto.randomBytes(16)
        let sealed = try TagwerkCrypto.seal(Data("geheim".utf8), passphrase: "pass", kind: .inbox, salt: salt, iterations: 100_000)
        let open = try TagwerkCrypto.open(sealed, passphrase: "pass", kind: .inbox)
        XCTAssertEqual(String(decoding: open, as: UTF8.self), "geheim")
    }

    func testNoteEventShape() throws {
        let note = LearnNote(courseId: "analysis-1", lessonId: "ana1-supremum", lessonTitle: "Supremum", stepId: "s2",
                             vaultPath: "02 Wiki/Mathematik/11 Analysis I/Supremum und Infimum.md", vaultTitle: "Supremum und Infimum", text: "Merke: sup muss nicht in M liegen.")
        let course = Course(id: "analysis-1", title: "Analysis I", subtitle: nil, description: nil, color: "#5E5CE6", symbol: "function", vault: nil, chapters: [])
        let ev = LearnBridge.noteEvent(note, course: course)
        let obj = try XCTUnwrap(try JSONSerialization.jsonObject(with: ev.json) as? [String: Any])
        XCTAssertEqual(obj["type"] as? String, "learn.note")
        XCTAssertEqual(obj["path"] as? String, note.vaultPath)
        XCTAssertEqual(obj["block"] as? String, "lernwerk-\(note.id)")
        XCTAssertEqual(ev.requiredFeature, "lernen")
        let fm = try XCTUnwrap(obj["frontmatter"] as? [String: Any])
        XCTAssertEqual(fm["tags"] as? [String], ["wiki02/Mathematik", "lernwerk"])
    }

    func testCourseIndexWithSubjects() throws {
        let json = ##"{"schema":1,"courses":["analysis-1","stochastik"],"subjects":[{"id":"mathematik","title":"Mathematik","symbol":"sum","color":"#5E5CE6","tag":"Mathematik","courses":["analysis-1","stochastik"]}]}"##
        let index = try JSONDecoder().decode(CourseIndex.self, from: Data(json.utf8))
        XCTAssertEqual(index.subjects?.first?.courses, ["analysis-1", "stochastik"])
        let old = try JSONDecoder().decode(CourseIndex.self, from: Data(#"{"schema":1,"courses":["a"]}"#.utf8))
        XCTAssertNil(old.subjects)

        let note = LearnNote(courseId: "stochastik", lessonId: "stoch-bayes", lessonTitle: "Bayes", stepId: nil,
                             vaultPath: "02 Wiki/Mathematik/09 Stochastik/Satz von Bayes.md", vaultTitle: "Satz von Bayes", text: "x")
        let course = Course(id: "stochastik", title: "Stochastik", subtitle: nil, description: nil, color: "#AF52DE", symbol: "dice.fill", vault: nil, chapters: [])
        let ev = LearnBridge.noteEvent(note, course: course, tag: "Mathematik")
        let obj = try XCTUnwrap(try JSONSerialization.jsonObject(with: ev.json) as? [String: Any])
        let fm = try XCTUnwrap(obj["frontmatter"] as? [String: Any])
        XCTAssertEqual(fm["tags"] as? [String], ["wiki02/Mathematik", "lernwerk"])
    }

    func testPracticeRoundIsRecordedPerLevel() throws {
        let json = #"{"type":"finished","lessonId":null,"mode":"practice","score":0.8,"practice":{"topicId":"binomial","courseId":"stochastik","level":3},"results":[{"stepId":"p1","type":"numeric","correct":true,"firstTry":true,"attempts":1,"revealed":false,"self":false},{"stepId":"p2","type":"choice","correct":true,"firstTry":false,"attempts":2,"revealed":false,"self":false},{"stepId":"p3","type":"cloze","correct":false,"firstTry":false,"attempts":2,"revealed":true,"self":false}]}"#
        let obj = try JSONSerialization.jsonObject(with: Data(json.utf8))
        guard case .finished(let finished) = RuntimeMessage.parse(obj) else { return XCTFail("not parsed") }
        XCTAssertEqual(finished.practice?.level, 3)
        var state = LearnerState()
        let xp = state.record(finished, course: nil, meta: nil)
        XCTAssertEqual(xp, 1 * (1 + 3) + 1)
        let stat = try XCTUnwrap(state.practice["stochastik/binomial"])
        XCTAssertEqual(stat.tasks, [0, 0, 3, 0, 0])
        XCTAssertEqual(stat.correct, [0, 0, 1, 0, 0])
        XCTAssertTrue(stat.mastered(3))
        XCTAssertEqual(stat.highestMastered, 3)
        XCTAssertTrue(state.cards.isEmpty)
    }

    /// Meister is a level of its own; it is stored beside the lists of four an earlier app reads and writes.
    func testMasterLevelIsStoredBesideTheFourLevels() throws {
        var state = LearnerState()
        let round = FinishedLesson(lessonId: nil, mode: "practice", results: [
            StepResult(stepId: "p1", lessonId: nil, type: "choice", correct: true, firstTry: true, attempts: 1, revealed: false),
        ], score: 1, practice: PracticeInfo(topicId: "e1", courseId: "tmua", level: 5))
        XCTAssertEqual(state.record(round, course: nil, meta: nil), 6)
        let stat = try XCTUnwrap(state.practice["tmua/e1"])
        XCTAssertEqual(stat.tasks, [0, 0, 0, 0, 1])
        XCTAssertEqual(stat.highestMastered, 5)
        XCTAssertEqual(state.ownPractice["tmua/e1"], stat)

        let data = try JSONEncoder().encode(stat)
        let raw = try XCTUnwrap(try JSONSerialization.jsonObject(with: data) as? [String: Any])
        XCTAssertEqual((raw["tasks"] as? [Int])?.count, 4)
        XCTAssertEqual((raw["best"] as? [Double])?.count, 4)
        XCTAssertEqual(try JSONDecoder().decode(PracticeStat.self, from: data), stat)

        let old = try JSONDecoder().decode(PracticeStat.self, from: Data(#"{"tasks":[6,6,0,0],"correct":[5,3,0,0],"best":[0.8,0.5,0,0],"rounds":2,"lastLevel":2}"#.utf8))
        XCTAssertEqual(old.tasks, [6, 6, 0, 0, 0])
        XCTAssertEqual(old.highestMastered, 1)
        XCTAssertEqual((old + stat).tasks, [6, 6, 0, 0, 1])
        XCTAssertEqual((old + stat).highestMastered, 5)
    }

    func testCourseLevelsAndExamChoices() throws {
        let json = ##"{"id":"t","title":"T","color":"#000000","symbol":"x","chapters":[],"levels":5,"papers":[{"id":"p","title":"P","minutes":75,"count":20,"level":4,"profile":"test","topics":["a"]}],"exams":[{"id":"e","title":"E","format":"tmua","minutes":150,"levels":true}]}"##
        let course = try JSONDecoder().decode(Course.self, from: Data(json.utf8))
        XCTAssertEqual(course.topLevel, 5)
        XCTAssertEqual(course.papers?.first?.profile, "test")
        XCTAssertEqual(course.examFiles.first?.levels, true)
        let plain = try JSONDecoder().decode(Course.self, from: Data(##"{"id":"t","title":"T","color":"#000000","symbol":"x","chapters":[]}"##.utf8))
        XCTAssertEqual(plain.topLevel, 4)

        // the chosen level of an exam is kept with its result
        var state = LearnerState()
        state.record(FinishedLesson(lessonId: nil, mode: "exam", results: [], score: 0, exam: ExamInfo(title: "Klausur: A", courseId: "t", level: 2)), course: nil, meta: nil)
        XCTAssertEqual(state.exams.first?.level, 2)
    }

    func testCourseWithPracticeTopics() throws {
        let json = ##"{"id":"s","title":"S","color":"#000000","symbol":"dice","chapters":[{"id":"k","title":"K","lessons":[{"id":"a","title":"A"}]}],"practice":[{"id":"t","title":"T","after":"a","gens":["g1","g2"]}]}"##
        let course = try JSONDecoder().decode(Course.self, from: Data(json.utf8))
        XCTAssertEqual(course.practiceTopics.first?.gens, ["g1", "g2"])
        XCTAssertEqual(course.practiceTopics(in: course.chapters[0]).count, 1)
    }

    func testGuidedProofsAreKeptAndMerged() {
        let msg = RuntimeMessage.parse(["type": "gang", "lessonId": "ana1-konvergenz", "stepId": "ana1-s-eindeutig", "knoten": "s-eindeutig",
                                        "durchgang": 3, "status": "sicher", "best": "sicher", "next": 3, "at": 1_765_000_000_000.0] as [String: Any])
        guard case .gang(let outcome) = msg else { return XCTFail("gang not parsed: \(msg)") }
        XCTAssertEqual(outcome.stepId, "ana1-s-eindeutig")
        XCTAssertEqual(outcome.durchgang, 3)
        var state = LearnerState()
        state.noteGang(outcome)
        // a later, weaker run keeps the best status
        state.noteGang(GangOutcome(stepId: "ana1-s-eindeutig", lessonId: "ana1-konvergenz", knoten: "s-eindeutig", status: "wackelt",
                                   best: "wackelt", durchgang: 1, next: 1, at: outcome.at.addingTimeInterval(60)))
        XCTAssertEqual(state.gangs["ana1-s-eindeutig"]?.status, "wackelt")
        XCTAssertEqual(state.gangs["ana1-s-eindeutig"]?.best, "sicher")
        // and another device's file brings it along
        var other = LearnerState()
        other.merge([(snapshot: ProgressSnapshot(state: state, name: "iPad"), sha: "x")])
        XCTAssertEqual(other.gangs["ana1-s-eindeutig"]?.best, "sicher")
        XCTAssertEqual(RuntimeMessage.parse(["type": "gang", "stepId": "x", "status": "falsch"] as [String: Any]), .unknown)
        XCTAssertEqual(RuntimeMessage.parse(["type": "proof", "courseId": "analysis-1", "lessonId": "ana1-cauchy", "stepId": "ana1-b07-4"] as [String: Any]),
                       .proof(courseId: "analysis-1", lessonId: "ana1-cauchy", stepId: "ana1-b07-4"))
    }

    func testMovedQuestionsTakeTheirCards() {
        var state = LearnerState()
        var card = ReviewCard(courseId: "analysis-1", lessonId: "ana1-cauchy", stepId: "v2", due: Date())
        card.reps = 3
        state.cards[ReviewCard.key("ana1-cauchy", "v2")] = card
        XCTAssertTrue(state.moveSteps(["ana1-cauchy#v2": "ana1-cauchyfolgen#v2"]))
        XCTAssertNil(state.cards["ana1-cauchy#v2"])
        XCTAssertEqual(state.cards["ana1-cauchyfolgen#v2"]?.reps, 3)
        XCTAssertEqual(state.cards["ana1-cauchyfolgen#v2"]?.lessonId, "ana1-cauchyfolgen")
        XCTAssertFalse(state.moveSteps(["ana1-cauchy#v2": "ana1-cauchyfolgen#v2"]))
        XCTAssertEqual(StepMoves.map["ana1-cauchy#bw-beweis"], "ana1-bolzano#bw-beweis")
    }

    func testNewTaskTypesAreReviewed() throws {
        let json = """
        {"id":"x","title":"T","steps":[{"id":"a","type":"spot","lines":["1","2"],"answer":1},{"id":"b","type":"proof","steps":["1","2"]},
        {"id":"c","type":"estimate","min":0,"max":1,"answer":0.5},{"id":"d","type":"timeline","items":[]},{"id":"e","type":"quadrant","items":[]},
        {"id":"f","type":"anim","widget":"worldmap"},{"id":"g","type":"gang","zuege":[]}]}
        """
        let meta = try JSONDecoder().decode(LessonMeta.self, from: Data(json.utf8))
        XCTAssertEqual(meta.reviewableStepIDs, ["a", "b", "c", "d", "e", "g"])
    }

    func testExamIsStoredPerTopic() {
        var state = LearnerState()
        let finished = FinishedLesson(lessonId: nil, mode: "exam", results: [
            StepResult(stepId: "e1", lessonId: nil, type: "numeric", correct: true, firstTry: true, attempts: 1, revealed: false,
                       topicId: "laplace", courseId: "stochastik", level: 2),
            StepResult(stepId: "e2", lessonId: nil, type: "choice", correct: false, firstTry: false, attempts: 1, revealed: false,
                       topicId: "laplace", courseId: "stochastik", level: 2, skipped: true),
            StepResult(stepId: "e3", lessonId: nil, type: "numeric", correct: true, firstTry: true, attempts: 1, revealed: false,
                       topicId: "abzaehlen", courseId: "stochastik", level: 2),
        ], score: 2.0 / 3.0, seconds: 120, exam: ExamInfo(title: "Klausur", courseId: "stochastik"))
        let xp = state.record(finished, course: nil, meta: nil)
        XCTAssertEqual(xp, 6)
        XCTAssertEqual(state.exams.count, 1)
        XCTAssertEqual(state.exams[0].correct, 2)
        XCTAssertEqual(state.exams[0].topics["laplace"], Tally(correct: 1, total: 2))
        XCTAssertEqual(state.exams[0].topics["abzaehlen"], Tally(correct: 1, total: 1))
    }

    func testMixMovesCardsAndCountsTraining() {
        var state = LearnerState()
        let now = Date()
        state.cards[ReviewCard.key("l1", "q1")] = ReviewCard(courseId: "c", lessonId: "l1", stepId: "q1", due: now)
        let finished = FinishedLesson(lessonId: nil, mode: "mix", results: [
            StepResult(stepId: "q1", lessonId: "l1", type: "choice", correct: true, firstTry: true, attempts: 1, revealed: false),
            StepResult(stepId: "m1", lessonId: nil, type: "numeric", correct: true, firstTry: true, attempts: 1, revealed: false,
                       topicId: "t", courseId: "c", level: 3),
        ], score: 1)
        state.record(finished, course: nil, meta: nil, now: now)
        XCTAssertGreaterThan(state.cards[ReviewCard.key("l1", "q1")]?.due ?? now, now)
        XCTAssertEqual(state.practice["c/t"]?.tasks[2], 1)
        XCTAssertEqual(state.practice["c/t"]?.correct[2], 1)
    }

    func testWeakSpotsNeedEnoughAnswers() {
        var state = LearnerState()
        var stat = PracticeStat()
        stat.tasks = [8, 0, 0, 0]
        stat.correct = [3, 0, 0, 0]
        state.practice["c/t"] = stat
        let course = Course(id: "c", title: "Kurs", subtitle: nil, description: nil, color: "#000000", symbol: "book", vault: nil, chapters: [],
                            practice: [PracticeTopic(id: "t", title: "Thema", gens: ["g"])])
        let spots = state.weakSpots(courses: [course])
        XCTAssertEqual(spots.count, 1)
        XCTAssertEqual(spots.first?.title, "Thema")
        stat.tasks = [4, 0, 0, 0]
        stat.correct = [1, 0, 0, 0]
        state.practice["c/t"] = stat
        XCTAssertTrue(state.weakSpots(courses: [course]).isEmpty)
    }

    func testPrimaryMessageCarriesSkipLabel() {
        let m = RuntimeMessage.parse(["type": "primary", "label": "Antwort abgeben", "enabled": true, "style": "check", "canGiveUp": true, "giveUpLabel": "Überspringen"])
        XCTAssertEqual(m, .primary(label: "Antwort abgeben", enabled: true, style: "check", canGiveUp: true, giveUpLabel: "Überspringen"))
    }

    func testMergedCourseAndSkippedLessonMadeGood() {
        var state = LearnerState()
        state.skip(lessonID: "stoch-laplace", courseID: "stochastik")
        state.practice["stochastik/laplace"] = PracticeStat()
        state.cards["stoch-urne#q1"] = ReviewCard(courseId: "stochastik", lessonId: "stoch-urne", stepId: "q1", due: Date())
        XCTAssertTrue(state.renameCourses(CourseAliases.map))
        XCTAssertEqual(state.lessons["stoch-laplace"]?.courseId, "mathe-oberstufe")
        XCTAssertNotNil(state.practice["mathe-oberstufe/laplace"])
        XCTAssertNil(state.practice["stochastik/laplace"])
        XCTAssertEqual(state.cards["stoch-urne#q1"]?.courseId, "mathe-oberstufe")
        XCTAssertFalse(state.renameCourses(CourseAliases.map))

        XCTAssertEqual(state.completeSkipped(lessonID: "stoch-laplace", courseID: "mathe-oberstufe", meta: nil), 10)
        XCTAssertEqual(state.lessons["stoch-laplace"]?.isCompleted, true)
        XCTAssertEqual(state.lessons["stoch-laplace"]?.isSkipped, false)
        XCTAssertEqual(state.completeSkipped(lessonID: "stoch-laplace", courseID: "mathe-oberstufe", meta: nil), 0)
    }

    func testToolsMessage() {
        XCTAssertEqual(RuntimeMessage.parse(["type": "tools", "calculator": false, "formulas": true]), .tools(calculator: false, formulas: true))
        XCTAssertEqual(RuntimeMessage.parse(["type": "tools"]), .tools(calculator: true, formulas: true))
    }

    func testExamFileResultAndEntries() throws {
        let message: [String: Any] = [
            "type": "finished", "mode": "exam", "score": 0.5, "seconds": 2400,
            "results": [["stepId": "CT.s1", "type": "choice", "correct": true, "firstTry": true, "attempts": 1, "revealed": false]],
            "exam": ["title": "TARA komplett", "courseId": "tara", "timeUp": false, "minutes": 120, "format": "tara", "examId": "tara-komplett",
                     "points": 19, "maxPoints": 50, "grade": "CT 11/22 · PS 6/22", "passed": false,
                     "parts": [["title": "Critical Thinking", "got": 11, "max": 22], ["title": "Writing Task", "got": 2.5, "max": 6]]],
        ]
        guard case .finished(let f) = RuntimeMessage.parse(message) else { return XCTFail("not parsed") }
        XCTAssertEqual(f.exam?.examId, "tara-komplett")
        XCTAssertEqual(f.exam?.grade, "CT 11/22 · PS 6/22")
        XCTAssertEqual(f.exam?.parts?.count, 2)
        XCTAssertEqual(f.exam?.parts?.last?.got, 2.5)

        var state = LearnerState()
        _ = state.record(f, course: nil, meta: nil, now: Date())
        XCTAssertEqual(state.exams.last?.examId, "tara-komplett")
        XCTAssertEqual(state.exams.last?.parts?.first?.max, 22)

        // two hashes: the colour "#B0396F" contains the sequence that would end a one-hash raw string
        let json = ##"{"id":"tara","title":"TARA","color":"#B0396F","symbol":"x","chapters":[],"exams":[{"id":"tara-ct","title":"Critical Thinking"}],"drill":{"count":5,"minutes":9,"format":"tara"},"testDate":"2027-10-11"}"##
        let course = try JSONDecoder().decode(Course.self, from: Data(json.utf8))
        XCTAssertEqual(course.examFiles.first?.format, "abitur")
        XCTAssertEqual(course.examFiles.first?.minutes, 60)
        XCTAssertEqual(course.drill?.count, 5)
        XCTAssertNotNil(course.testDay)
        XCTAssertEqual(ExamRef.path(course: "tara", exam: "tara-ct"), "courses/tara/exams/tara-ct.json")
    }

    func testPathMessages() {
        XCTAssertEqual(RuntimeMessage.parse(["type": "open", "courseId": "ethnologie", "lessonId": "eth-gabe"]), .open(courseId: "ethnologie", lessonId: "eth-gabe"))
        XCTAssertEqual(RuntimeMessage.parse(["type": "practice", "courseId": "stochastik", "topicId": "schaetzen", "level": 7]), .practice(courseId: "stochastik", topicId: "schaetzen", level: 5))
        XCTAssertEqual(RuntimeMessage.parse(["type": "vault", "path": "02 Wiki/A.md", "title": "A"]), .vault(path: "02 Wiki/A.md", title: "A"))
        XCTAssertEqual(RuntimeMessage.parse(["type": "vault"]), .unknown)
        XCTAssertEqual(RuntimeMessage.parse(["type": "open", "courseId": "x"]), .unknown)
    }

    func testFormulaBookAndCards() throws {
        let json = #"""
        {"id":"formeln","course":"physik","title":"Formelsammlung Physik","groups":[{"title":"Bewegungen","formulas":[
          {"id":"gleichfoermig","name":"Gleichförmige Bewegung","tex":"s = v \\cdot t","vars":[["s","Weg","m"]],"lessons":["phy-kinematik"],"abi":"merken","solve":{"v":"v = \\frac{s}{t}"}},
          {"id":"freier-fall","name":"Freier Fall","tex":"h = \\tfrac{1}{2} g t^2"}]}]}
        """#
        let book = try JSONDecoder().decode(FormulaBook.self, from: Data(json.utf8))
        XCTAssertEqual(book.formulas.count, 2)
        XCTAssertEqual(book.formulas(forLesson: "phy-kinematik").map(\.id), ["gleichfoermig"])
        XCTAssertEqual(FormulaBook.lessonID(course: "physik"), "formeln-physik")
        XCTAssertTrue(FormulaBook.isFormulaLesson("formeln-physik"))

        var state = LearnerState()
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        XCTAssertEqual(state.addFormulaCards(courseId: "physik", ids: ["gleichfoermig", "freier-fall"], now: now), 2)
        XCTAssertEqual(state.addFormulaCards(courseId: "physik", ids: ["gleichfoermig"], now: now), 0)
        let card = try XCTUnwrap(state.cards[ReviewCard.key("formeln-physik", "gleichfoermig")])
        XCTAssertEqual(card.courseId, "physik")
        XCTAssertTrue(state.dueCards(now: now).isEmpty)
        XCTAssertEqual(state.dueCards(now: now.addingTimeInterval(86_400)).count, 2)
    }

    func testMistakeLogKeepsWrongTasks() {
        let message: [String: Any] = ["type": "finished", "mode": "exam", "score": 0.5, "results": [
            ["stepId": "e1", "type": "choice", "correct": false, "firstTry": false, "attempts": 1, "revealed": false, "topicId": "logik", "courseId": "tmua",
             "task": ["type": "choice", "md": "Which of the **following** is true?", "options": [["md": "A", "correct": true], ["md": "B"]]]],
            ["stepId": "e2", "type": "choice", "correct": true, "firstTry": true, "attempts": 1, "revealed": false, "topicId": "logik", "courseId": "tmua"],
        ], "exam": ["title": "Paper 2", "format": "tmua", "timeUp": false]]
        guard case .finished(let f) = RuntimeMessage.parse(message) else { return XCTFail("not parsed") }
        XCTAssertEqual(f.exam?.format, "tmua")
        var state = LearnerState()
        XCTAssertEqual(state.logMistakes(f, courseId: "tmua", topicTitles: ["logik": "Logik"]), 1)
        let m = try! XCTUnwrap(state.mistakes.first)
        XCTAssertEqual(m.topicTitle, "Logik")
        XCTAssertEqual(m.preview, "Which of the following is true?")
        let retry = FinishedLesson(lessonId: nil, mode: "review", results: [StepResult(stepId: m.id, lessonId: nil, type: "choice", correct: true, firstTry: true, attempts: 1, revealed: false)], score: 1)
        state.resolveMistakes(retry)
        XCTAssertTrue(state.mistakes.isEmpty)
        // the vault's anchors: about 26 of 40 gave 7.0, about 34 of 40 gave 8.0
        XCTAssertEqual(TMUAScale.score(correct: 26, total: 40), 7)
        XCTAssertEqual(TMUAScale.score(correct: 34, total: 40), 8)
        XCTAssertEqual(TMUAScale.score(correct: 20, total: 40), 5.6)
        XCTAssertEqual(TMUAScale.score(correct: 20, total: 20), 9)
    }

    func testChapterWeeks() {
        let ch = Chapter(id: "e2", title: "Etappe 2", lessons: [], from: "2026-11-09", to: "2026-11-15")
        var parts = DateComponents()
        parts.year = 2026; parts.month = 11; parts.day = 13; parts.hour = 12
        let day = Calendar.current.date(from: parts)!
        XCTAssertTrue(ch.isCurrent(on: day))
        XCTAssertFalse(ch.isPast(on: day))
        XCTAssertTrue(ch.isPast(on: day.addingTimeInterval(4 * 86_400)))
    }

    func testTrafficLightPerChapter() {
        let lessons = [LessonRef(id: "a", title: "A"), LessonRef(id: "b", title: "B")]
        let chapter = Chapter(id: "q1", title: "Q1", lessons: lessons)
        let course = Course(id: "c", title: "C", color: "#000000", symbol: "x", chapters: [chapter])
        var state = LearnerState()
        XCTAssertEqual(state.light(for: chapter, in: course), .none)
        var p = LessonProgress(courseId: "c")
        p.completedAt = Date()
        state.lessons["a"] = p
        XCTAssertEqual(state.light(for: chapter, in: course), .yellow)
        state.lessons["b"] = p
        XCTAssertEqual(state.light(for: chapter, in: course), .green)
        var bad = ReviewCard(courseId: "c", lessonId: "a", stepId: "s1", due: Date())
        bad.lapses = 2
        state.cards[ReviewCard.key("a", "s1")] = bad
        XCTAssertEqual(state.light(for: chapter, in: course), .red)
    }

    func testSkippedLessonsSettleThePath() throws {
        // progress stored before skipping existed still decodes
        let old = try JSONDecoder().decode(LessonProgress.self, from: Data(#"{"courseId":"c","lastStep":2,"timesCompleted":0,"updatedAt":0}"#.utf8))
        XCTAssertFalse(old.isSkipped)
        XCTAssertFalse(old.isSettled)
        let lessons = [LessonRef(id: "a", title: "A"), LessonRef(id: "b", title: "B")]
        let chapter = Chapter(id: "k", title: "K", lessons: lessons)
        let course = Course(id: "c", title: "C", color: "#000000", symbol: "x", chapters: [chapter])
        var state = LearnerState()
        state.skip(lessonID: "a", courseID: "c")
        XCTAssertTrue(state.lessons["a"]?.isSkipped ?? false)
        XCTAssertTrue(state.isSettled("a"))
        XCTAssertEqual(state.completedCount(in: course), 0)
        XCTAssertEqual(state.settledCount(in: course), 1)
        // finishing a skipped lesson turns it into a finished one
        let finished = FinishedLesson(lessonId: "a", mode: "lesson", results: [], score: 1)
        _ = state.record(finished, course: course, meta: nil)
        XCTAssertTrue(state.lessons["a"]?.isCompleted ?? false)
        XCTAssertFalse(state.lessons["a"]?.isSkipped ?? true)
        // a finished lesson cannot be skipped, a skip can be taken back
        state.skip(lessonID: "a", courseID: "c")
        XCTAssertNil(state.lessons["a"]?.skippedAt)
        state.skip(lessonID: "b", courseID: "c")
        XCTAssertEqual(state.settledCount(in: course), 2)
        XCTAssertEqual(state.light(for: chapter, in: course), .green)
        state.unskip(lessonID: "b")
        XCTAssertFalse(state.isSettled("b"))
        XCTAssertEqual(state.light(for: chapter, in: course), .yellow)
    }

    private func practiceRound() throws -> FinishedLesson {
        let json = #"{"type":"finished","lessonId":null,"mode":"practice","score":0.8,"practice":{"topicId":"binomial","courseId":"stochastik","level":3},"results":[{"stepId":"p1","type":"numeric","correct":true,"firstTry":true,"attempts":1,"revealed":false,"self":false},{"stepId":"p2","type":"choice","correct":true,"firstTry":false,"attempts":2,"revealed":false,"self":false},{"stepId":"p3","type":"cloze","correct":false,"firstTry":false,"attempts":2,"revealed":true,"self":false}]}"#
        guard case .finished(let f) = RuntimeMessage.parse(try JSONSerialization.jsonObject(with: Data(json.utf8))) else {
            throw XCTSkip("not parsed")
        }
        return f
    }

    func testProgressMergesAcrossDevices() throws {
        let course = Course(id: "c", title: "C", color: "#000000", symbol: "x",
                            chapters: [Chapter(id: "k", title: "K", lessons: [LessonRef(id: "a", title: "A"), LessonRef(id: "b", title: "B")])])
        let now = Date()
        let day = DayKey.key(for: now)
        var phone = LearnerState()
        var pad = LearnerState()
        let lesson = FinishedLesson(lessonId: "a", mode: "lesson", results: [
            StepResult(stepId: "q1", lessonId: "a", type: "choice", correct: true, firstTry: true, attempts: 1, revealed: false),
        ], score: 1, seconds: 30)
        let xpPhone = phone.record(lesson, course: course, meta: nil, now: now)
        let xpPad = pad.record(try practiceRound(), course: nil, meta: nil, now: now)
        pad.skip(lessonID: "b", courseID: "c", now: now)
        // files go back and forth several times: nothing counts twice
        for i in 0..<3 {
            phone.merge([(ProgressSnapshot(state: pad, name: "iPad"), "p\(i)")], now: now)
            pad.merge([(ProgressSnapshot(state: phone, name: "iPhone"), "f\(i)")], now: now)
        }
        XCTAssertEqual(phone.days[day]?.xp, xpPhone + xpPad)
        XCTAssertEqual(pad.days[day]?.xp, xpPhone + xpPad)
        XCTAssertEqual(phone.ownDays[day]?.xp, xpPhone)
        XCTAssertTrue(pad.lessons["a"]?.isCompleted ?? false)
        XCTAssertTrue(phone.lessons["b"]?.isSkipped ?? false)
        XCTAssertEqual(pad.cards, phone.cards)
        XCTAssertEqual(pad.cards.count, 1)
        XCTAssertEqual(phone.practice["stochastik/binomial"]?.tasks, [0, 0, 3, 0, 0])
        XCTAssertEqual(phone.peers[pad.deviceID]?.name, "iPad")
        // a second round on the phone counts once more on the pad
        phone.record(try practiceRound(), course: nil, meta: nil, now: now)
        pad.merge([(ProgressSnapshot(state: phone, name: "iPhone"), "f9")], now: now)
        XCTAssertEqual(pad.practice["stochastik/binomial"]?.tasks, [0, 0, 6, 0, 0])
        XCTAssertEqual(pad.practice["stochastik/binomial"]?.rounds, 2)
        // the later change wins: the skip taken back on the pad reaches the phone
        pad.unskip(lessonID: "b", now: now.addingTimeInterval(60))
        XCTAssertTrue(phone.merge([(ProgressSnapshot(state: pad, name: "iPad"), "p9")], now: now))
        XCTAssertFalse(phone.isSettled("b"))
        XCTAssertFalse(phone.merge([(ProgressSnapshot(state: pad, name: "iPad"), "p9")], now: now))
    }

    func testPuzzlePointsHintsAndReveal() throws {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "UTC")!
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var s = LearnerState()
        XCTAssertEqual([1, 2, 3, 4, 5].map { PuzzleScore.base(tier: $0) }, [10, 20, 40, 80, 160])
        XCTAssertEqual(PuzzleScore.tierName(5), "Meister")
        // solved straight away: full points, a second report changes nothing
        XCTAssertEqual(s.recordPuzzle(PuzzleInfo(id: "a", solved: true, hints: 0, revealed: false, attempts: 1), tier: 3, now: now, calendar: cal), 40)
        XCTAssertEqual(s.recordPuzzle(PuzzleInfo(id: "a", solved: true, hints: 0, revealed: false, attempts: 1), tier: 3, now: now, calendar: cal), 0)
        // a hint in an earlier attempt still halves the points
        s.recordPuzzle(PuzzleInfo(id: "b", solved: false, hints: 1, revealed: false, attempts: 0), tier: 2, now: now, calendar: cal)
        XCTAssertEqual(s.recordPuzzle(PuzzleInfo(id: "b", solved: true, hints: 0, revealed: false, attempts: 2), tier: 2, now: now, calendar: cal), 10)
        // after the solution was shown, solving brings nothing and does not count for the streak
        s.recordPuzzle(PuzzleInfo(id: "c", solved: false, hints: 0, revealed: true, attempts: 1), tier: 4, now: now, calendar: cal)
        XCTAssertEqual(s.recordPuzzle(PuzzleInfo(id: "c", solved: true, hints: 0, revealed: false, attempts: 1), tier: 4, now: now, calendar: cal), 0)
        XCTAssertTrue(s.puzzles["c"]?.isSolved ?? false)
        XCTAssertFalse(s.puzzles["c"]?.solvedOwn ?? true)
        XCTAssertEqual(s.puzzlePoints, 50)
        XCTAssertEqual(s.puzzlesSolved, 3)
        // the runtime's report comes through the message bridge
        guard case .puzzle(let info) = RuntimeMessage.parse(["type": "puzzle", "id": "d", "solved": true, "hints": 2, "revealed": false, "attempts": 3]) else {
            return XCTFail("puzzle message not parsed")
        }
        XCTAssertEqual(info, PuzzleInfo(id: "d", solved: true, hints: 2, revealed: false, attempts: 3))
    }

    func testMeisterPuzzleScoresLikeTheOthers() {
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var s = LearnerState()
        // Meister: one answer like every other tier, 160 points alone, half with a hint, none after the solution
        XCTAssertEqual(s.recordPuzzle(PuzzleInfo(id: "m", solved: true, hints: 0, revealed: false, attempts: 2), tier: 5, now: now), 160)
        s.recordPuzzle(PuzzleInfo(id: "n", solved: false, hints: 1, revealed: false, attempts: 0), tier: 5, now: now)
        XCTAssertEqual(s.recordPuzzle(PuzzleInfo(id: "n", solved: true, hints: 0, revealed: false, attempts: 1), tier: 5, now: now), 80)
        s.recordPuzzle(PuzzleInfo(id: "o", solved: false, hints: 0, revealed: true, attempts: 1), tier: 5, now: now)
        XCTAssertFalse(PuzzlePick.isOpen(s.puzzles["o"]))
        XCTAssertEqual(s.puzzlePoints, 240)
    }

    func testPuzzleStreakAndLevel() {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "UTC")!
        let day: TimeInterval = 86_400
        let today = cal.startOfDay(for: Date(timeIntervalSince1970: 1_800_000_000)).addingTimeInterval(12 * 3600)
        var s = LearnerState()
        // three days in a row up to yesterday, a gap, then two older days
        for (i, back) in [1, 2, 3, 5, 6].enumerated() {
            s.recordPuzzle(PuzzleInfo(id: "p\(i)", solved: true, hints: 0, revealed: false, attempts: 1), tier: 1,
                           now: today.addingTimeInterval(-Double(back) * day), calendar: cal)
        }
        // until today's puzzle is solved, yesterday's streak holds
        XCTAssertEqual(s.puzzleStreak(now: today, calendar: cal), 3)
        XCTAssertFalse(s.puzzleSolvedToday(now: today, calendar: cal))
        // a puzzle solved after looking at the solution keeps no streak
        s.recordPuzzle(PuzzleInfo(id: "seen", solved: false, hints: 0, revealed: true, attempts: 1), tier: 1, now: today, calendar: cal)
        s.recordPuzzle(PuzzleInfo(id: "seen", solved: true, hints: 0, revealed: false, attempts: 1), tier: 1, now: today, calendar: cal)
        XCTAssertEqual(s.puzzleStreak(now: today, calendar: cal), 3)
        s.recordPuzzle(PuzzleInfo(id: "own", solved: true, hints: 1, revealed: false, attempts: 1), tier: 1, now: today, calendar: cal)
        XCTAssertEqual(s.puzzleStreak(now: today, calendar: cal), 4)
        XCTAssertEqual(s.bestPuzzleStreak(calendar: cal), 4)
        // a missed day ends it
        XCTAssertEqual(s.puzzleStreak(now: today.addingTimeInterval(2 * day), calendar: cal), 0)

        // level steps: 50, 75, 100, ...
        XCTAssertEqual(PuzzleLevel.of(points: 0), PuzzleLevel(level: 1, total: 0, into: 0, needed: 50))
        XCTAssertEqual(PuzzleLevel.of(points: 49).level, 1)
        XCTAssertEqual(PuzzleLevel.of(points: 50), PuzzleLevel(level: 2, total: 50, into: 0, needed: 75))
        XCTAssertEqual(PuzzleLevel.of(points: 130), PuzzleLevel(level: 3, total: 130, into: 5, needed: 100))
        XCTAssertEqual(PuzzleLevel.threshold(3), 125)
        XCTAssertEqual(PuzzleLevel.of(points: 1_000_000).title, "Großmeister")
    }

    func testRandomPuzzleFitsLevel() {
        // level 1 to 3 Leicht, 4 to 6 Mittel, 7 to 9 Schwer, 10 to 12 Experte, from 13 Meister
        XCTAssertEqual([1, 3, 4, 6, 7, 9, 10, 12, 13, 20].map { PuzzlePick.tier(level: $0) }, [1, 1, 2, 2, 3, 3, 4, 4, 5, 5])
        for level in 1...16 {
            XCTAssertEqual(PuzzlePick.weights(level: level).reduce(0, +), 1, accuracy: 1e-9)
        }
        XCTAssertEqual(PuzzlePick.weights(level: 5), [0.1, 0.7, 0.2, 0, 0])
        for (w, e) in zip(PuzzlePick.weights(level: 1), [0.8, 0.2, 0, 0, 0]) { XCTAssertEqual(w, e, accuracy: 1e-9) }
        for (w, e) in zip(PuzzlePick.weights(level: 11), [0, 0, 0.1, 0.7, 0.2]) { XCTAssertEqual(w, e, accuracy: 1e-9) }
        for (w, e) in zip(PuzzlePick.weights(level: 14), [0, 0, 0, 0.1, 0.9]) { XCTAssertEqual(w, e, accuracy: 1e-9) }

        let puzzles = (1...4).flatMap { t in (0..<5).map { PuzzleRef(id: "t\(t)-\($0)", title: "R", tier: t, category: "c") } }
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var records: [String: PuzzleRecord] = [:]
        var solved = PuzzleRecord(tier: 2, updatedAt: now)
        solved.solvedAt = now
        records["t2-0"] = solved
        var seen = PuzzleRecord(tier: 2, updatedAt: now)
        seen.revealed = true
        records["t2-1"] = seen

        var rng = SeededGenerator(seed: 42)
        var perTier = [0, 0, 0, 0]
        for _ in 0..<10_000 {
            guard let p = PuzzlePick.random(from: puzzles, records: records, level: 5, excluding: "t2-2", using: &rng) else {
                return XCTFail("nothing picked")
            }
            XCTAssertFalse(["t2-0", "t2-1", "t2-2"].contains(p.id))
            perTier[p.tier - 1] += 1
        }
        // level 5 fits Mittel: about 70 percent, Schwer 20, Leicht 10, never Experte
        XCTAssertEqual(Double(perTier[1]) / 10_000, 0.7, accuracy: 0.03)
        XCTAssertEqual(Double(perTier[2]) / 10_000, 0.2, accuracy: 0.03)
        XCTAssertEqual(Double(perTier[0]) / 10_000, 0.1, accuracy: 0.03)
        XCTAssertEqual(perTier[3], 0)

        // a tier without open puzzles drops out, the nearest one with open puzzles takes over
        let onlyHard = puzzles.filter { $0.tier >= 3 }
        for _ in 0..<50 {
            XCTAssertEqual(PuzzlePick.random(from: onlyHard, records: [:], level: 1, using: &rng)?.tier, 3)
        }
        // nothing open: nil
        var all: [String: PuzzleRecord] = [:]
        for p in puzzles { all[p.id] = solved }
        XCTAssertNil(PuzzlePick.random(from: puzzles, records: all, level: 8, using: &rng))
    }

    func testPuzzlesMergeAcrossDevices() throws {
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var phone = LearnerState()
        var pad = LearnerState()
        // the pad solved it first, the phone later: the pad's solve stands
        pad.recordPuzzle(PuzzleInfo(id: "a", solved: true, hints: 1, revealed: false, attempts: 2), tier: 2, now: now)
        phone.recordPuzzle(PuzzleInfo(id: "a", solved: true, hints: 0, revealed: false, attempts: 1), tier: 2, now: now.addingTimeInterval(60))
        // unsolved on both: hints and a shown solution add up
        phone.recordPuzzle(PuzzleInfo(id: "b", solved: false, hints: 2, revealed: false, attempts: 1), tier: 1, now: now)
        pad.recordPuzzle(PuzzleInfo(id: "b", solved: false, hints: 0, revealed: true, attempts: 1), tier: 1, now: now.addingTimeInterval(5))
        for i in 0..<2 {
            phone.merge([(ProgressSnapshot(state: pad, name: "iPad"), "p\(i)")], now: now)
            pad.merge([(ProgressSnapshot(state: phone, name: "iPhone"), "f\(i)")], now: now)
        }
        XCTAssertEqual(phone.puzzles, pad.puzzles)
        XCTAssertEqual(phone.puzzles["a"]?.points, 10)
        XCTAssertEqual(phone.puzzles["a"]?.solvedAt, now)
        XCTAssertEqual(phone.puzzles["b"]?.hints, 2)
        XCTAssertEqual(phone.puzzles["b"]?.revealed, true)
        XCTAssertEqual(phone.puzzlePoints, 10)
        // packed and back, and a state without puzzles still reads
        let snap = ProgressSnapshot(state: phone, name: "iPhone", savedAt: now)
        XCTAssertEqual(try ProgressSnapshot.unpacked(try snap.packed()), snap)
        let old = try JSONDecoder().decode(LearnerState.self, from: Data(#"{"days":{}}"#.utf8))
        XCTAssertTrue(old.puzzles.isEmpty)
        // a reset clears the puzzles too
        phone.resetProgress(now: now.addingTimeInterval(100))
        XCTAssertTrue(phone.puzzles.isEmpty)
    }

    func testResetReachesOtherDevices() throws {
        let course = Course(id: "c", title: "C", color: "#000000", symbol: "x", chapters: [Chapter(id: "k", title: "K", lessons: [LessonRef(id: "a", title: "A")])])
        let now = Date()
        var phone = LearnerState()
        var pad = LearnerState()
        pad.notes = [LearnNote(courseId: "c", lessonId: "a", lessonTitle: "A", stepId: nil, vaultPath: "x.md", vaultTitle: "x", text: "Notiz")]
        phone.record(FinishedLesson(lessonId: "a", mode: "lesson", results: [], score: 1), course: course, meta: nil, now: now)
        pad.merge([(ProgressSnapshot(state: phone, name: "iPhone"), "f1")], now: now)
        phone.merge([(ProgressSnapshot(state: pad, name: "iPad"), "p1")], now: now)
        XCTAssertTrue(pad.isSettled("a"))
        phone.resetProgress(now: now.addingTimeInterval(100))
        XCTAssertTrue(phone.lessons.isEmpty)
        // the pad's file from before the reset brings nothing back
        phone.merge([(ProgressSnapshot(state: pad, name: "iPad"), "p1")], now: now)
        XCTAssertTrue(phone.lessons.isEmpty)
        XCTAssertNil(phone.days[DayKey.key(for: now)])
        // and the pad follows the reset, its notes stay
        pad.merge([(ProgressSnapshot(state: phone, name: "iPhone"), "f2")], now: now)
        XCTAssertTrue(pad.lessons.isEmpty)
        XCTAssertNil(pad.days[DayKey.key(for: now)])
        XCTAssertEqual(pad.resetAt, phone.resetAt)
        XCTAssertEqual(pad.notes.count, 1)
    }

    func testProgressFileAndSolvedMistakes() throws {
        var a = LearnerState()
        var b = LearnerState()
        let m = Mistake(courseId: "tmua", topicId: nil, topicTitle: nil, task: "{}", date: Date(timeIntervalSince1970: 1_800_000_000))
        a.mistakes = [m]
        b.merge([(ProgressSnapshot(state: a, name: "iPhone"), "x")])
        XCTAssertEqual(b.mistakes.count, 1)
        b.removeMistake(id: m.id)
        a.merge([(ProgressSnapshot(state: b, name: "iPad"), "y")])
        XCTAssertTrue(a.mistakes.isEmpty)
        // packed, sealed and opened again
        let snap = ProgressSnapshot(state: a, name: "iPhone", savedAt: Date(timeIntervalSince1970: 1_800_000_100))
        let sealed = try TagwerkCrypto.seal(try snap.packed(), passphrase: "pass", kind: .progress, salt: TagwerkCrypto.randomBytes(16), iterations: 100_000)
        let back = try ProgressSnapshot.unpacked(try TagwerkCrypto.open(sealed, passphrase: "pass", kind: .progress))
        XCTAssertEqual(back, snap)
        XCTAssertEqual(try back.contentHash(), try ProgressSnapshot(state: a, name: "iPhone").contentHash())
        // a state saved before the sync existed: everything was learned on this device
        let old = try JSONDecoder().decode(LearnerState.self, from: Data(#"{"days":{"2026-11-01":{"xp":12}}}"#.utf8))
        XCTAssertEqual(old.ownDays["2026-11-01"]?.xp, 12)
        XCTAssertFalse(old.deviceID.isEmpty)
    }

    func testNewInstallReplacesOlderDownloads() throws {
        let fm = FileManager.default
        let base = fm.temporaryDirectory.appendingPathComponent("lw-\(UUID().uuidString)")
        let bundle = base.appendingPathComponent("Bundle"), cache = base.appendingPathComponent("Cache")
        defer { try? fm.removeItem(at: base) }
        let new = Data(#"{"courses":["a","b"]}"#.utf8), old = Data(#"{"courses":["a"]}"#.utf8)
        try fm.createDirectory(at: bundle.appendingPathComponent("courses"), withIntermediateDirectories: true)
        try fm.createDirectory(at: cache.appendingPathComponent("courses"), withIntermediateDirectories: true)
        try new.write(to: bundle.appendingPathComponent("courses/index.json"))
        try old.write(to: cache.appendingPathComponent("courses/index.json"))
        let shipped = BundleManifest(commit: "abc", files: ["courses/index.json": GitBlob.sha(new)])
        try JSONEncoder().encode(shipped).write(to: bundle.appendingPathComponent("bundle-manifest.json"))
        let locator = ContentLocator(cacheRoot: cache, bundleRoot: bundle)
        XCTAssertEqual(locator.data("courses/index.json"), old)
        let sync = ContentSync(source: ContentSource(), root: cache, shellVersion: 1, bundleRoot: bundle)
        XCTAssertTrue(sync.adoptBundle())
        // the older download is gone, the lessons of the app count
        XCTAssertEqual(locator.data("courses/index.json"), new)
        XCTAssertEqual(sync.loadManifest().files["courses/index.json"], GitBlob.sha(new))
        XCTAssertEqual(sync.loadManifest().bundleFiles?["courses/index.json"], GitBlob.sha(new))
        // the same install again changes nothing
        XCTAssertFalse(sync.adoptBundle())
    }

    func testIgnoredFiles() {
        XCTAssertTrue(ContentSync.isIgnored("runtime/dev.html"))
        XCTAssertTrue(ContentSync.isIgnored("runtime/dev-frame.html"))
        XCTAssertFalse(ContentSync.isIgnored("runtime/lw.js"))
        XCTAssertFalse(ContentSync.isIgnored("courses/analysis-1/course.json"))
    }

    func testCalculatorEvaluates() throws {
        var c = CalcEngine(angle: .deg)
        XCTAssertEqual(try c.evaluate("1+2×3"), 7, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("2^3^2"), 512, accuracy: 1e-9)
        XCTAssertEqual(try c.evaluate("−2^2"), -4, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("2^−1"), 0.5, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("1,5+2.5"), 4, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("5−−3"), 8, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("sin(30)"), 0.5, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("sin(180)"), 0)
        XCTAssertEqual(try c.evaluate("cos(90)"), 0)
        XCTAssertThrowsError(try c.evaluate("tan(90)"))
        XCTAssertEqual(try c.evaluate("sin⁻¹(1)"), 90, accuracy: 1e-9)
        XCTAssertEqual(try c.evaluate("2sin(30)"), 1, accuracy: 1e-12)
        c.angle = .rad
        XCTAssertEqual(try c.evaluate("sin(π)"), 0)
        XCTAssertEqual(try c.evaluate("cos(π)"), -1, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("2π"), 2 * Double.pi, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("3(4+5)"), 27, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("(1+2)(3+4"), 21, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("√16+9"), 13, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("3ʸ√8"), 2, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("∛(−27)"), -3, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("5!"), 120)
        XCTAssertEqual(try c.evaluate("5 nCr 2"), 10)
        XCTAssertEqual(try c.evaluate("5 nPr 2"), 20)
        XCTAssertEqual(try c.evaluate("200×5%"), 10, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("4²"), 16)
        XCTAssertEqual(try c.evaluate("4⁻¹"), 0.25)
        XCTAssertEqual(try c.evaluate("ln(e)"), 1, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("log(1000)"), 3, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("log₂(8)"), 3, accuracy: 1e-12)
        XCTAssertEqual(try c.evaluate("1,5ᴇ3"), 1500)
        XCTAssertEqual(try c.evaluate("2ᴇ−3"), 0.002, accuracy: 1e-15)
        XCTAssertEqual(try c.evaluate("13,6eV"), 13.6 * 1.602_176_634e-19, accuracy: 1e-30)
        XCTAssertEqual(try c.evaluate("h×c"), 6.626_070_15e-34 * 299_792_458, accuracy: 1e-35)
        c.ans = 7
        XCTAssertEqual(try c.evaluate("Ans×2"), 14)
        for bad in ["1÷0", "√(−1)", "ln(0)", "2+", "2)", "2 3", "x", "sin⁻¹(2)", "(−8)^0,5", "2,5!"] {
            XCTAssertThrowsError(try c.evaluate(bad), bad)
        }
    }

    // MARK: daily mix

    private func mixCourse() -> Course {
        func lesson(_ id: String) -> LessonRef { LessonRef(id: id, title: id, minutes: 5, ref: nil, status: nil) }
        return Course(id: "c", title: "Kurs", subtitle: nil, description: nil, color: "#000000", symbol: "book", vault: nil,
                      chapters: [Chapter(id: "k1", title: "K1", lessons: [lesson("a"), lesson("b")]),
                                 Chapter(id: "k2", title: "K2", lessons: [lesson("d"), lesson("e")])],
                      practice: [
                          PracticeTopic(id: "t1", title: "nach a", after: "a", gens: ["g-a"]),
                          PracticeTopic(id: "t2", title: "nach b", after: "b", gens: ["g-b"]),
                          PracticeTopic(id: "t3", title: "Mischung", gens: ["g-d", "g-e"], chapter: "k2"),
                          PracticeTopic(id: "t4", title: "ohne Lektion", gens: ["g-frei"], chapter: "k2"),
                          PracticeTopic(id: "t5", title: "ohne Kapitel", gens: ["formeln"]),
                      ])
    }

    /// Only finished lessons open a topic for the daily mix; skipped ones and topics that name no lesson do not.
    func testMixTopicsComeFromFinishedLessons() {
        let course = mixCourse()
        let users = ["g-a": ["a"], "g-b": ["b"], "g-d": ["d", "a"], "g-e": ["e"]]
        var state = LearnerState()
        XCTAssertTrue(state.mixTopics(in: course, lessonsByGen: users).isEmpty)
        func finish(_ id: String) {
            var p = LessonProgress(courseId: "c")
            p.completedAt = Date()
            state.lessons[id] = p
        }
        state.skip(lessonID: "b", courseID: "c")
        XCTAssertTrue(state.mixTopics(in: course, lessonsByGen: users).isEmpty)
        finish("a")
        // g-d is also used in lesson a, but its own chapter decides
        XCTAssertEqual(state.mixTopics(in: course, lessonsByGen: users).map(\.topic.id), ["t1"])
        finish("d")
        let two = state.mixTopics(in: course, lessonsByGen: users)
        XCTAssertEqual(two.map(\.topic.id), ["t1", "t3"])
        XCTAssertEqual(two.last?.gens, ["g-d"])
        // the whole chapter finished: its topics are open even when no lesson names their generator
        finish("e")
        XCTAssertEqual(state.mixTopics(in: course, chapter: course.chapters[1], lessonsByGen: users).map(\.gens), [["g-d", "g-e"], ["g-frei"]])
        XCTAssertEqual(state.mixTopics(in: course, chapter: course.chapters[0], lessonsByGen: users).map(\.topic.id), ["t1"])
    }

    /// The round at test pace follows the same rule and stays within the topics it draws from; there skipped lessons
    /// count as well.
    func testDrillTopicsComeFromSettledLessons() {
        var course = mixCourse()
        let users = ["g-a": ["a"], "g-b": ["b"], "g-d": ["d"], "g-e": ["e"]]
        var state = LearnerState()
        for id in ["a", "d"] {
            var p = LessonProgress(courseId: "c")
            p.completedAt = Date()
            state.lessons[id] = p
        }
        state.skip(lessonID: "b", courseID: "c")
        XCTAssertTrue(state.drillTopics(in: course, lessonsByGen: users).isEmpty)
        course.drill = Drill(count: 5, minutes: 19, topics: ["t2", "t3"])
        XCTAssertEqual(state.drillTopics(in: course, lessonsByGen: users).map(\.topic.id), ["t2", "t3"])
        XCTAssertEqual(state.drillTopics(in: course, lessonsByGen: users).last?.gens, ["g-d"])
        XCTAssertEqual(state.drillTopics(in: course, chapter: course.chapters[0], lessonsByGen: users).map(\.topic.id), ["t2"])
        course.drill = Drill(count: 5, minutes: 19)
        XCTAssertEqual(state.drillTopics(in: course, lessonsByGen: users).map(\.topic.id), ["t1", "t2", "t3"])
        // the daily mix still leaves the skipped lesson out
        XCTAssertEqual(state.mixTopics(in: course, lessonsByGen: users).map(\.topic.id), ["t1", "t3"])
        XCTAssertEqual(state.drillTopics(in: course, chapter: course.chapters[1], lessonsByGen: users).map(\.topic.id), ["t3"])
    }

    /// The round at master level takes over what it does not name itself, and draws only from its own topics.
    func testMasterRound() throws {
        let json = ##"{"title":"Tagesrunde","count":5,"minutes":9,"level":3,"format":"tara","topics":["t1","t3"],"meister":{"minutes":10,"topics":["t3"]}}"##
        let drill = try JSONDecoder().decode(Drill.self, from: Data(json.utf8))
        let master = try XCTUnwrap(drill.masterRound)
        XCTAssertEqual(master, Drill(title: "Meisterrunde", count: 5, minutes: 10, level: 4, format: "tara", topics: ["t3"]))
        XCTAssertEqual(drill.names, ["Tagesrunde", "Meisterrunde"])
        XCTAssertNil(Drill(count: 5, minutes: 9).masterRound)
        XCTAssertEqual(Drill(count: 5, minutes: 9).names, ["Tagesrunde"])
        // a chosen level: below the master round the usual one on that level, from there on the master round
        XCTAssertEqual(drill.round(level: nil), drill)
        XCTAssertEqual(drill.round(level: 1).level, 1)
        XCTAssertEqual(drill.round(level: 1).topics, ["t1", "t3"])
        XCTAssertEqual(drill.round(level: 5), master)
        XCTAssertEqual(Drill(count: 5, minutes: 9).round(level: 5).level, 5)

        var course = mixCourse()
        course.drill = drill
        let users = ["g-a": ["a"], "g-b": ["b"], "g-d": ["d"], "g-e": ["e"]]
        var state = LearnerState()
        for id in ["a", "d"] {
            var p = LessonProgress(courseId: "c")
            p.completedAt = Date()
            state.lessons[id] = p
        }
        XCTAssertEqual(state.drillTopics(in: course, lessonsByGen: users).map(\.topic.id), ["t1", "t3"])
        XCTAssertEqual(state.drillTopics(in: course, drill: master, lessonsByGen: users).map(\.topic.id), ["t3"])
    }

    func testMixCardsComeFromFinishedLessons() {
        let course = mixCourse()
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        var state = LearnerState()
        for id in ["a", "d"] {
            var p = LessonProgress(courseId: "c")
            p.completedAt = now
            state.lessons[id] = p
        }
        let formula = FormulaBook.lessonID(course: "c")
        for (lesson, step, offset) in [("a", "q1", -20.0), ("b", "q1", -30.0), ("d", "q1", -10.0), ("d", "q2", 50.0), (formula, "f1", -5.0)] {
            let card = ReviewCard(courseId: "c", lessonId: lesson, stepId: step, due: now.addingTimeInterval(offset))
            state.cards[card.id] = card
        }
        XCTAssertEqual(state.mixCards(now: now).map(\.id), ["a#q1", "d#q1", formula + "#f1"])
        XCTAssertEqual(state.mixCards(courseID: "x", now: now), [])
        XCTAssertEqual(state.mixCards(courseID: "c", chapter: course.chapters[1], now: now).map(\.id), ["d#q1"])
        XCTAssertEqual(state.mixCards(courseID: "c", chapter: course.chapters[1], chapterFormulas: ["f1"], now: now).map(\.id), ["d#q1", formula + "#f1"])
        XCTAssertEqual(state.mixCards(courseID: "c", chapter: course.chapters[1], due: false, now: now).map(\.id), ["d#q2"])
    }

    func testMixDrawFillsUpFromFewTopics() {
        var rng = SeededGenerator(seed: 7)
        let one = MixTopic(courseId: "c", topic: PracticeTopic(id: "t", title: "T", gens: ["x", "y"]), gens: ["x", "y"])
        let two = MixTopic(courseId: "c", topic: PracticeTopic(id: "u", title: "U", gens: ["z"]), gens: ["z"])
        let drawn = DailyMix.draw([one, two], count: 6, using: &rng)
        XCTAssertEqual(drawn.map { $0.topic.topic.id }, ["t", "u", "t", "u", "t", "u"])
        XCTAssertEqual(Set([drawn[0].gen, drawn[2].gen]), ["x", "y"])
        XCTAssertTrue(DailyMix.draw([], count: 6, using: &rng).isEmpty)
        XCTAssertTrue(DailyMix.draw([MixTopic(courseId: "c", topic: one.topic, gens: [])], count: 3, using: &rng).isEmpty)
    }

    func testMixScopeKey() {
        XCTAssertEqual(MixScope(key: ""), .all)
        XCTAssertEqual(MixScope(key: "physik"), MixScope(courseId: "physik"))
        XCTAssertEqual(MixScope(key: "physik/felder"), MixScope(courseId: "physik", chapterId: "felder"))
        XCTAssertEqual(MixScope(courseId: "physik", chapterId: "felder").key, "physik/felder")
        XCTAssertEqual(MixScope.all.key, "")
    }

    func testCalculatorFormatsGerman() {
        XCTAssertEqual(CalcEngine.format(0.5), "0,5")
        XCTAssertEqual(CalcEngine.format(1234.5), "1234,5")
        XCTAssertEqual(CalcEngine.format(0.1 + 0.2), "0,3")
        XCTAssertEqual(CalcEngine.format(6.022_140_76e23), "6,02214076·10²³")
        XCTAssertEqual(CalcEngine.format(-1.602_176_634e-19), "−1,602176634·10⁻¹⁹")
        XCTAssertEqual(CalcEngine.format(-2.5), "−2,5")
        XCTAssertEqual(CalcEngine.answerText(6.022_140_76e23), "6,02214076*10^23")
        XCTAssertEqual(CalcEngine.answerText(-2.5), "-2,5")
        XCTAssertEqual(CalcEngine.inputText(3e-9), "3ᴇ−9")
        XCTAssertEqual(try CalcEngine().evaluate(CalcEngine.inputText(1.234_5e-12)), 1.234_5e-12, accuracy: 1e-24)
    }
}

/// A small reproducible generator (SplitMix64) for tests of random choices.
private struct SeededGenerator: RandomNumberGenerator {
    var state: UInt64
    init(seed: UInt64) { state = seed }
    mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }
}
