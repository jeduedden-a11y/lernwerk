import SwiftUI
import LernwerkCore

struct CourseView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    @State private var practiceTarget: PracticeTarget?
    @State private var examTarget: ExamTarget?
    var course: Course

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                header
                    .appearOnce(0)
                if course.netz != nil {
                    NavigationLink {
                        NetzView(course: course)
                    } label: {
                        NetzEntryRow(course: course)
                    }
                    .buttonStyle(.plain)
                    .card()
                    .appearOnce(1)
                }
                if let week = model.currentChapter(course) {
                    WeekBanner(course: course, chapter: week)
                        .appearOnce(1)
                }
                if course.drill != nil {
                    TestCard(course: course, examTarget: $examTarget)
                        .appearOnce(2)
                } else if let papers = course.papers, !papers.isEmpty {
                    PapersCard(course: course, papers: papers)
                        .appearOnce(2)
                }
                if course.drill == nil && !course.examFiles.isEmpty {
                    VStack(alignment: .leading, spacing: 10) {
                        Label("Klausuren", systemImage: "doc.text")
                            .font(.title3.bold())
                            .foregroundStyle(course.ink(scheme))
                        ForEach(course.examFiles) { exam in
                            Button {
                                examTarget = ExamTarget(course: course, chapter: nil, exam: exam)
                            } label: {
                                ExamFileRow(course: course, exam: exam)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .card()
                    .appearOnce(2)
                }
                if course.mistakeLog == true && course.drill == nil {
                    MistakeLogCard(course: course)
                        .appearOnce(3)
                }
                if let book = model.formulaBook(course) {
                    FormulaCard(course: course, book: book, practiceTarget: $practiceTarget)
                        .appearOnce(3)
                }
                ForEach(Array(course.chapters.enumerated()), id: \.element.id) { offset, chapter in
                    ChapterSection(course: course, chapter: chapter, number: offset + 1, target: $practiceTarget) { chapter in
                        examTarget = ExamTarget(course: course, chapter: chapter)
                    }
                    .appearOnce(4 + offset)
                }
            }
            .padding(.horizontal)
            .padding(.bottom, 30)
            .readableColumn()
        }
        .background { TintBackground(tints: [course.tint, course.tint.opacity(0.7)]) }
        .navigationTitle(course.title)
        .navigationBarTitleDisplayMode(.inline)
        .practiceLauncher($practiceTarget)
        .examLauncher($examTarget)
        .toolbar {
            if !model.dueCards.filter({ $0.courseId == course.id }).isEmpty {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        model.startReview(course: course)
                    } label: {
                        Label("Wiederholen", systemImage: "arrow.clockwise")
                    }
                }
            }
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 14) {
                CourseBadge(course: course, size: 64)
                VStack(alignment: .leading, spacing: 4) {
                    Text(course.title).font(.title.bold())
                    if let s = course.subtitle { Text(s).font(.subheadline).foregroundStyle(.secondary) }
                }
            }
            if let d = course.description {
                Text(d).font(.callout).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            }
            ProgressLine(value: model.progress(of: course), tint: course.pigment(scheme))
            // an exam over the whole course once two topics or more are open
            if model.examTopics(course).count >= 2 {
                Divider().padding(.top, 2)
                Button {
                    examTarget = ExamTarget(course: course, chapter: nil)
                } label: {
                    ExamEntryRow(course: course, chapter: nil)
                }
                .buttonStyle(.plain)
            }
        }
        .card()
    }
}

struct ChapterSection: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    var course: Course
    var chapter: Chapter
    var number: Int = 0
    @Binding var target: PracticeTarget?
    var onExam: ((Chapter) -> Void)? = nil

    var body: some View {
        // the formula training belongs to the whole course and sits in the formula card
        let topics = course.practiceTopics(in: chapter).filter { $0.id != "formeln" }
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                if number > 0 {
                    Text("\(number)")
                        .font(.footnote.weight(.bold).monospacedDigit())
                        .foregroundStyle(course.ink(scheme))
                }
                Text(chapter.title).font(.title3.bold())
                Spacer()
                if chapter.isCurrent() {
                    Text("Diese Woche")
                        .font(.caption.weight(.bold))
                        .padding(.horizontal, 8)
                        .padding(.vertical, 3)
                        .background(course.tint.opacity(0.18), in: .capsule)
                        .foregroundStyle(course.ink(scheme))
                } else if let ref = chapter.ref {
                    Text(ref).font(.footnote).foregroundStyle(.secondary)
                }
                chapterMenu
            }
            .padding(.bottom, StageDates.range(chapter) == nil ? 10 : 2)
            if let range = StageDates.range(chapter) {
                Text(range + (chapter.ref.map { " · " + $0 } ?? ""))
                    .font(.footnote.monospacedDigit())
                    .foregroundStyle(.secondary)
                    .padding(.bottom, 10)
            }
            VStack(spacing: 0) {
                ForEach(Array(chapter.lessons.enumerated()), id: \.element.id) { offset, lesson in
                    LessonRow(course: course, lesson: lesson, isFirst: offset == 0, isLast: offset == chapter.lessons.count - 1)
                }
                if !topics.isEmpty {
                    Divider().padding(.vertical, 6)
                    ForEach(topics) { topic in
                        Button {
                            if model.isUnlocked(topic) { target = PracticeTarget(course: course, topic: topic) }
                        } label: {
                            PracticeTopicRow(course: course, topic: topic, showCourse: false)
                                .padding(.horizontal, 8)
                        }
                        .buttonStyle(.plain)
                        .disabled(!model.isUnlocked(topic))
                    }
                    if let onExam, topics.contains(where: { model.isUnlocked($0) }) {
                        Button {
                            onExam(chapter)
                        } label: {
                            ExamEntryRow(course: course, chapter: chapter)
                                .padding(.horizontal, 8)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .card(padding: 8)
        }
    }

    /// Skip a whole chapter the learner already knows, or take the skips back.
    @ViewBuilder private var chapterMenu: some View {
        let open = model.openLessons(chapter)
        let anySkipped = chapter.lessons.contains { model.state.lessons[$0.id]?.isSkipped == true }
        if !open.isEmpty || anySkipped {
            Menu {
                if !open.isEmpty {
                    Button {
                        model.skipChapter(course, chapter)
                    } label: {
                        Label(open.count == 1 ? "Offene Lektion überspringen" : "Alle \(open.count) offenen Lektionen überspringen", systemImage: "forward.end")
                    }
                }
                if anySkipped {
                    Button {
                        model.unskipChapter(chapter)
                    } label: {
                        Label("Überspringen aufheben", systemImage: "arrow.uturn.backward")
                    }
                }
            } label: {
                Image(systemName: "ellipsis.circle")
                    .font(.body)
                    .foregroundStyle(.secondary)
                    .frame(width: 32, height: 28)
                    .contentShape(.rect)
            }
            .accessibilityLabel("Optionen für \(chapter.title)")
        }
    }
}

/// One node on the learning path of a chapter.
struct LessonRow: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    var course: Course
    var lesson: LessonRef
    var isFirst: Bool
    var isLast: Bool

    @State private var askSkipped = false

    private var progress: LessonProgress? { model.state.lessons[lesson.id] }
    private var done: Bool { progress?.isCompleted == true }
    private var skipped: Bool { progress?.isSkipped == true }
    private var started: Bool { !done && (progress?.lastStep ?? 0) > 0 }

    var body: some View {
        Button {
            if skipped { askSkipped = true } else { model.start(course, lesson) }
        } label: {
            HStack(spacing: 14) {
                node
                VStack(alignment: .leading, spacing: 2) {
                    Text(lesson.title)
                        .font(.body.weight(lesson.isReady ? .semibold : .regular))
                        .foregroundStyle(lesson.isReady ? .primary : .secondary)
                        .multilineTextAlignment(.leading)
                    Text(detail)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
                if lesson.isReady {
                    Image(systemName: done ? "arrow.counterclockwise" : "play.fill")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(done ? Color.secondary : course.ink(scheme))
                }
            }
            .padding(.horizontal, 8)
            .padding(.vertical, 6)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .disabled(!lesson.isReady)
        .confirmationDialog("»\(lesson.title)« ist übersprungen", isPresented: $askSkipped, titleVisibility: .visible) {
            Button("Kurztest (bis zu 8 Fragen)") { model.startSkipTest(course, lesson) }
            Button("Lektion öffnen") { model.start(course, lesson) }
            Button("Abbrechen", role: .cancel) {}
        } message: {
            Text("Mit 80 Prozent im Kurztest oder einer bestandenen Trainingsstufe zum Thema zählt die Lektion voll: Punkte, Wiederholungskarten und Ampel.")
        }
        .contextMenu {
            if lesson.isReady {
                if skipped {
                    Button {
                        model.startSkipTest(course, lesson)
                    } label: {
                        Label("Kurztest machen", systemImage: "checkmark.seal")
                    }
                    Button {
                        model.unskip(lesson)
                    } label: {
                        Label("Nicht mehr überspringen", systemImage: "arrow.uturn.backward")
                    }
                } else if !done {
                    Button {
                        model.skip(course, lesson)
                    } label: {
                        Label("Überspringen", systemImage: "forward.end")
                    }
                }
                if done || started {
                    Button {
                        model.start(course, lesson, fromStart: true)
                    } label: {
                        Label("Von vorn beginnen", systemImage: "arrow.counterclockwise")
                    }
                }
            }
        }
        .accessibilityLabel(lesson.title)
        .accessibilityValue(stateText)
        .accessibilityActions {
            if lesson.isReady && !done {
                Button(skipped ? "Nicht mehr überspringen" : "Überspringen") {
                    if skipped { model.unskip(lesson) } else { model.skip(course, lesson) }
                }
            }
        }
    }

    private var stateText: String {
        if done { return "abgeschlossen" }
        if skipped { return "übersprungen" }
        if !lesson.isReady { return "bald verfügbar" }
        return started ? "begonnen" : "offen"
    }

    private var detail: String {
        if !lesson.isReady { return "Bald verfügbar" + (lesson.ref.map { " · \($0)" } ?? "") }
        var parts: [String] = []
        if skipped { parts.append("Übersprungen · Kurztest macht sie voll") }
        if let m = lesson.minutes { parts.append(Format.minutes(m)) }
        if let r = lesson.ref { parts.append(r) }
        if done, let s = progress?.bestScore { parts.append("\(Int((s * 100).rounded())) %") }
        if started { parts.append("weiter bei Schritt \((progress?.lastStep ?? 0) + 1)") }
        return parts.joined(separator: " · ")
    }

    private var node: some View {
        ZStack {
            // connector to the neighbours
            VStack(spacing: 0) {
                Rectangle().fill(isFirst ? Color.clear : course.tint.opacity(0.3)).frame(width: 3)
                Rectangle().fill(isLast ? Color.clear : course.tint.opacity(0.3)).frame(width: 3)
            }
            .frame(height: 56)
            Circle()
                .fill(done ? course.tint : Color(uiColor: .secondarySystemGroupedBackground))
                .frame(width: 34, height: 34)
                .overlay {
                    Circle().strokeBorder(lesson.isReady ? course.tint : Color.secondary.opacity(0.4), lineWidth: started ? 3 : 2)
                }
                .overlay {
                    if done {
                        Image(systemName: "checkmark").font(.footnote.weight(.bold)).foregroundStyle(.white)
                    } else if skipped {
                        Image(systemName: "forward.end.fill").font(.caption.weight(.bold)).foregroundStyle(course.pigment(scheme))
                    } else if !lesson.isReady {
                        Image(systemName: "hourglass").font(.caption2).foregroundStyle(.secondary)
                    }
                }
        }
        .frame(width: 36)
    }
}
