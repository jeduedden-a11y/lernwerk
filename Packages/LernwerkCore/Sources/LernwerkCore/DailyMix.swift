import Foundation

/// What the daily mix is about: everything finished, one course, or one chapter of it.
public struct MixScope: Hashable, Sendable {
    public var courseId: String?
    public var chapterId: String?

    public init(courseId: String? = nil, chapterId: String? = nil) {
        self.courseId = courseId
        self.chapterId = courseId == nil ? nil : chapterId
    }

    public static let all = MixScope()

    /// Text form for the settings: "", "physik" or "physik/felder".
    public var key: String {
        guard let courseId else { return "" }
        return chapterId.map { courseId + "/" + $0 } ?? courseId
    }

    public init(key: String) {
        let parts = key.split(separator: "/", maxSplits: 1).map(String.init)
        self.init(courseId: parts.first, chapterId: parts.count > 1 ? parts[1] : nil)
    }
}

/// A training topic the daily mix may ask, with the generators whose lesson is finished.
public struct MixTopic: Hashable, Sendable {
    public var courseId: String
    public var topic: PracticeTopic
    public var gens: [String]

    public init(courseId: String, topic: PracticeTopic, gens: [String]) {
        self.courseId = courseId
        self.topic = topic
        self.gens = gens
    }
}

/// The daily mix asks only what has been learnt: material of finished lessons. A skipped lesson does not count, it was
/// never worked through here. The rounds of the admission tests (TMUA, TARA) are different: who skips a lesson knows its
/// material, so its question types come up there as well.
extension LearnerState {
    /// Ids of all finished lessons.
    public var finishedLessonIDs: Set<String> { Set(lessons.filter { $0.value.isCompleted }.keys) }

    /// Ids of all lessons finished or skipped.
    public var settledLessonIDs: Set<String> { Set(lessons.filter { $0.value.isSettled }.keys) }

    /// The topics of a course with at least one generator from a finished lesson.
    /// - A topic that belongs to a lesson (`after`) opens with it.
    /// - Any other topic goes by its generators: one is open when a finished lesson uses it, or when every lesson of the
    ///   topic's chapter is finished. Lessons of the topic's own chapter decide first; the rest of the course only
    ///   counts when no lesson of the chapter uses the generator.
    /// lessonsByGen: generator name to the ids of the course's lessons that use it.
    /// skippedToo: skipped lessons open their topics like finished ones (rounds of the admission tests).
    public func mixTopics(in course: Course, chapter: Chapter? = nil, lessonsByGen: [String: [String]], skippedToo: Bool = false) -> [MixTopic] {
        let finished = skippedToo ? settledLessonIDs : finishedLessonIDs
        let topics = chapter.map { course.practiceTopics(in: $0) } ?? course.practiceTopics
        return topics.compactMap { topic -> MixTopic? in
            var gens: [String]
            if let after = topic.after {
                gens = finished.contains(after) ? topic.gens : []
            } else {
                let own = Set(course.chapters.first { $0.id == topic.chapter }?.lessons.filter(\.isReady).map(\.id) ?? [])
                if !own.isEmpty && own.isSubset(of: finished) {
                    gens = topic.gens
                } else {
                    gens = topic.gens.filter { gen in
                        let users = lessonsByGen[gen] ?? []
                        let inChapter = users.filter(own.contains)
                        return !finished.isDisjoint(with: inChapter.isEmpty ? users : inChapter)
                    }
                }
            }
            gens.removeAll(where: \.isEmpty)
            return gens.isEmpty ? nil : MixTopic(courseId: course.id, topic: topic, gens: gens)
        }
    }

    /// The topics a round at test pace (TMUA, TARA) may ask: those the round draws from, by the same rule as the mix,
    /// only that skipped lessons count as well.
    /// drill: the round at master level, when it is that one; otherwise the usual round of the course.
    public func drillTopics(in course: Course, drill: Drill? = nil, chapter: Chapter? = nil, lessonsByGen: [String: [String]]) -> [MixTopic] {
        guard let drill = drill ?? course.drill else { return [] }
        let topics = mixTopics(in: course, chapter: chapter, lessonsByGen: lessonsByGen, skippedToo: true)
        guard let allowed = drill.topics.map({ Set($0) }) else { return topics }
        return topics.filter { allowed.contains($0.topic.id) }
    }

    /// Review cards of finished lessons, the longest due first. Formula cards exist only for formulas of finished
    /// lessons; in a chapter only those of its lessons count (chapterFormulas).
    /// due: false gives the cards that still wait for their day, the next one first.
    public func mixCards(courseID: String? = nil, chapter: Chapter? = nil, chapterFormulas: Set<String> = [], due: Bool = true,
                         now: Date = Date()) -> [ReviewCard] {
        let finished = finishedLessonIDs
        let inChapter = chapter.map { Set($0.lessons.map(\.id)) }
        return cards.values.filter { card in
            guard (card.due <= now) == due, courseID == nil || card.courseId == courseID else { return false }
            if FormulaBook.isFormulaLesson(card.lessonId) { return inChapter == nil || chapterFormulas.contains(card.stepId) }
            return finished.contains(card.lessonId) && inChapter?.contains(card.lessonId) != false
        }.sorted { $0.due != $1.due ? $0.due < $1.due : $0.id < $1.id }
    }
}

/// How the mix turns ranked topics into tasks.
public enum DailyMix {
    /// Goes through the topics in their order until `count` tasks are drawn. When there are fewer topics than tasks they
    /// come up again, each time with the generators not asked yet first. Every draw has new numbers anyway.
    public static func draw<R: RandomNumberGenerator>(_ topics: [MixTopic], count: Int, using rng: inout R) -> [(topic: MixTopic, gen: String)] {
        guard !topics.isEmpty, count > 0 else { return [] }
        var bags: [[String]] = topics.map { _ in [] }
        var out: [(topic: MixTopic, gen: String)] = []
        var i = 0
        while out.count < count {
            let k = i % topics.count
            i += 1
            if bags[k].isEmpty { bags[k] = topics[k].gens.shuffled(using: &rng) }
            guard let gen = bags[k].popLast() else {
                // a topic without generators; stop when none has any
                if topics.allSatisfy(\.gens.isEmpty) { break }
                continue
            }
            out.append((topic: topics[k], gen: gen))
        }
        return out
    }
}
