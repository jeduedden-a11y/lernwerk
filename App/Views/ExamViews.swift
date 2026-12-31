import SwiftUI
import LernwerkCore

/// A chapter, or a whole course when chapter is nil, picked for an exam; or an exam from a file, or a timed paper.
struct ExamTarget: Identifiable {
    var course: Course
    var chapter: Chapter?
    /// An exam from a file (Abitur, university, TARA) instead of generated tasks.
    var exam: ExamRef? = nil
    /// A paper of an admission test, made of generated tasks.
    var paper: Paper? = nil

    var id: String {
        if let exam { return course.id + "/file:" + exam.id }
        if let paper { return course.id + "/paper:" + paper.id }
        return course.id + "/" + (chapter?.id ?? "*")
    }
}

/// Presents the exam sheet and starts the exam once the sheet is gone.
struct ExamLauncher: ViewModifier {
    @Environment(AppModel.self) private var model
    @Binding var target: ExamTarget?

    func body(content: Content) -> some View {
        content.sheet(item: $target) { t in
            Group {
                if let exam = t.exam {
                    ExamFileSheet(course: t.course, exam: exam, history: model.examFileHistory(t.course, exam)) { level in
                        launch { model.startExamFile(t.course, exam, level: level) }
                    }
                } else if let paper = t.paper {
                    ExamFileSheet(course: t.course, exam: Self.sheetInfo(paper), history: model.paperHistory(t.course, paper)) { level in
                        launch { model.startPaper(t.course, paper, level: level) }
                    }
                } else {
                    ExamSheet(course: t.course, chapter: t.chapter) { choice in
                        launch { model.startExam(t.course, chapter: t.chapter, choice: choice) }
                    }
                }
            }
            .environment(model)
            .presentationDetents([.large])
        }
    }

    private func launch(_ start: @escaping @MainActor () -> Void) {
        target = nil
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 450_000_000)
            start()
        }
    }

    /// A paper as the sheet of the exam files shows it.
    private static func sheetInfo(_ paper: Paper) -> ExamRef {
        let mix = paper.profile == "test" ? "Die Fragen werden zum Ende hin schwerer, wie im Test." : "Alle Fragen liegen auf einer Stufe."
        let about = "\(paper.count) Fragen in \(paper.minutes) Minuten, bei jedem Versuch andere. " + mix
        return ExamRef(id: paper.id, title: paper.title, subtitle: paper.subtitle, format: paper.testFormat, minutes: paper.minutes, about: about, levels: true)
    }
}

/// Before an exam from a file: what it covers, how it runs and is marked, and the earlier attempts.
struct ExamFileSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var scheme
    let course: Course
    let exam: ExamRef
    let history: [ExamRecord]
    /// The level chosen for every task, or nil for the levels of the exam itself.
    var onStart: (Int?) -> Void
    @State private var level: Int?

    var body: some View {
        let history = Array(self.history.prefix(5))
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    HStack(spacing: 14) {
                        CourseBadge(course: course, size: 52)
                        VStack(alignment: .leading, spacing: 3) {
                            Text(exam.title).font(.title2.bold())
                            Text([course.title, exam.subtitle].compactMap { $0 }.joined(separator: " · "))
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }
                    }

                    HStack(spacing: 12) {
                        StatPill(value: "\(exam.minutes) Min.", label: "Zeit", symbol: "timer", tint: course.ink(scheme))
                        StatPill(value: Self.formatName(exam.format), label: "Format", symbol: "doc.text", tint: course.ink(scheme))
                    }

                    if let about = exam.about {
                        Text(about)
                            .font(.callout)
                            .foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                    }

                    if exam.levels == true {
                        VStack(alignment: .leading, spacing: 12) {
                            Text("Schwierigkeit").font(.headline)
                            LevelChoice(selection: $level, top: course.topLevel, automatic: "Wie im Test")
                            if exam.format == "tmua", let level, level != 3 {
                                Text(level < 3 ? "Leichter als im Test: Der geschätzte Wert liegt dann zu hoch." : "Schwerer als im Test: Der geschätzte Wert liegt dann zu niedrig.")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                        .card()
                    }

                    VStack(alignment: .leading, spacing: 12) {
                        Text("So läuft es").font(.headline)
                        ForEach(Array(Self.rules(exam.format).enumerated()), id: \.offset) { _, rule in
                            Label {
                                Text(rule.1).font(.subheadline).fixedSize(horizontal: false, vertical: true)
                            } icon: {
                                Image(systemName: rule.0).foregroundStyle(course.ink(scheme))
                            }
                        }
                    }
                    .card()

                    if !history.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            Text("Bisher").font(.headline)
                            ForEach(history) { record in
                                ExamResultRow(exam: record, tint: course.pigment(scheme), showTitle: false)
                            }
                        }
                        .card()
                    }
                }
                .padding()
                .readableColumn(640)
            }
            .safeAreaInset(edge: .bottom) {
                Button {
                    onStart(level)
                } label: {
                    Label(exam.format == "tara" || exam.format == "tmua" ? "Test starten" : "Klausur starten", systemImage: "play.fill")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent)
                .tint(course.plate)
                .controlSize(.extraLarge)
                .padding(.horizontal)
                .padding(.bottom, 8)
                .readableColumn(640)
            }
            .background { TintBackground(tints: [course.tint, course.tint.opacity(0.6)]) }
            .navigationTitle(exam.format == "tara" || exam.format == "tmua" ? "Test" : "Klausur")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Schließen") { dismiss() }
                }
            }
        }
    }

    static func formatName(_ format: String) -> String {
        switch format {
        case "uni": return "Uni"
        case "tmua": return "TMUA"
        case "tara": return "TARA"
        default: return "Abitur"
        }
    }

    private static let changeRule = ("arrow.uturn.backward", "Jede Antwort lässt sich ändern oder nachholen, solange der Teil offen ist. Die Übersicht am Ende zeigt, was noch fehlt.")

    static func rules(_ format: String) -> [(String, String)] {
        switch format {
        case "tara":
            return [
                ("timer", "Jedes Modul hat seine eigene Uhr wie im Test. Ist sie abgelaufen, beginnt das nächste; zurück geht es nicht."),
                ("character.textbox", "Fünf Antworten von A bis E, genau eine stimmt. Falsche Antworten kosten nichts, also nichts leer lassen."),
                changeRule,
                ("plus.forwardslash.minus", "Kein Taschenrechner, wie im Test. Das Notizblatt ist dein Schmierpapier."),
                ("text.alignleft", "Writing Task: eine von drei Aussagen wählen, höchstens 750 Wörter. Am Ende prüfst du selbst an den drei Teilen der Aufgabe."),
                ("chart.bar", "Ergebnis: Rohwert je Modul. UAT-UK rechnet ihn auf 1,0 bis 9,0 um, eine offizielle Tabelle dafür gibt es nicht."),
            ]
        case "tmua":
            return [
                ("timer", "Die Uhr läuft ab dem Start, ohne Taschenrechner."),
                ("character.textbox", "Eine Antwort von A bis H; falsche Antworten kosten nichts."),
                changeRule,
                ("chart.bar", "Am Ende ein geschätzter Wert von 1 bis 9 und alle Lösungen."),
            ]
        case "uni":
            return [
                ("eye.slash", "Keine Rückmeldung zwischendurch. Was du nicht weißt, überspringst du."),
                changeRule,
                ("timer", "Die Zeit läuft oben mit. Teile mit eigener Zeit schließen von selbst."),
                ("checklist", "Auswahl-, Rechen- und Beweisbausteine bewertet die App. Schriftliche Beweise bewertest du am Ende selbst nach dem Erwartungshorizont."),
                ("graduationcap", "Note von 1,0 bis 5,0, bestanden ab 50 Prozent der Punkte."),
            ]
        default:
            return [
                ("eye.slash", "Keine Rückmeldung zwischendurch. Was du nicht weißt, überspringst du."),
                changeRule,
                ("timer", "Teile mit eigener Zeit schließen von selbst. Im Teil ohne Hilfsmittel sind Rechner und Formeln gesperrt."),
                ("checklist", "Auswahl- und Rechenaufgaben bewertet die App. Schriftliche Aufgaben bewertest du am Ende selbst nach dem Erwartungshorizont."),
                ("graduationcap", "Bewertungseinheiten werden nach dem Schlüssel der Oberstufe in Notenpunkte umgerechnet."),
            ]
        }
    }
}

extension View {
    func examLauncher(_ target: Binding<ExamTarget?>) -> some View { modifier(ExamLauncher(target: target)) }
}

/// Before an exam: what it covers, how long it takes, how it is marked, and how earlier attempts went. In the
/// admission tests (TMUA, TARA) the level, the topics and the number of tasks can be chosen.
struct ExamSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var scheme
    let course: Course
    let chapter: Chapter?
    var onStart: (ExamChoice) -> Void
    @State private var choice = ExamChoice()

    var body: some View {
        let plan = model.examPlan(course, chapter: chapter, choice: choice)
        let unlocked = model.examTopics(course, chapter: chapter)
        let canChoose = course.drill != nil
        let all = chapter.map { course.practiceTopics(in: $0) } ?? course.practiceTopics
        let history = Array(model.examHistory(course, chapter: chapter).prefix(5))
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    HStack(spacing: 14) {
                        CourseBadge(course: course, size: 52)
                        VStack(alignment: .leading, spacing: 3) {
                            Text(chapter?.title ?? "Ganzer Kurs").font(.title2.bold())
                            Text(course.title).font(.subheadline).foregroundStyle(.secondary)
                        }
                    }

                    HStack(spacing: 12) {
                        StatPill(value: "\(plan.count)", label: "Aufgaben", symbol: "list.number", tint: course.ink(scheme))
                        StatPill(value: "\(plan.minutes) Min.", label: "Zeit", symbol: "timer", tint: course.ink(scheme))
                    }

                    if canChoose {
                        VStack(alignment: .leading, spacing: 12) {
                            Text("Schwierigkeit").font(.headline)
                            LevelChoice(selection: $choice.level, top: course.topLevel, automatic: "Automatisch")
                            Text("Aufgaben").font(.headline).padding(.top, 4)
                            Picker("Anzahl der Aufgaben", selection: $choice.count) {
                                Text("Auto").tag(Int?.none)
                                Text("5").tag(Int?.some(5))
                                Text("10").tag(Int?.some(10))
                                Text("20").tag(Int?.some(20))
                            }
                            .pickerStyle(.segmented)
                        }
                        .card()
                    }

                    VStack(alignment: .leading, spacing: 12) {
                        Text("So läuft die Klausur").font(.headline)
                        rule("eye.slash", "Keine Rückmeldung zwischendurch. Was du nicht weißt, überspringst du.")
                        rule("arrow.uturn.backward", "Jede Antwort lässt sich bis zur Abgabe ändern oder nachholen. Die Übersicht am Ende zeigt, was noch fehlt.")
                        rule("timer", "Die Zeit läuft oben mit. Ist sie um, wird abgegeben, was da ist.")
                        rule("checklist", "Am Ende stehen alle Lösungen da und eine Auswertung pro Thema. Schwache Themen erscheinen im Fortschritt.")
                        if let level = choice.level {
                            rule("arrow.up.right", "Alle Aufgaben kommen auf Stufe \(Level(level).name).")
                        } else {
                            rule("arrow.up.right", "Jedes Thema kommt eine Stufe über dem, was du im Training bestanden hast, mindestens auf Mittel.")
                        }
                    }
                    .card()

                    VStack(alignment: .leading, spacing: 10) {
                        HStack {
                            Text("Themen").font(.headline)
                            Spacer(minLength: 8)
                            if canChoose && unlocked.count > 1 {
                                Button(choice.topics == nil ? "Alle abwählen" : "Alle wählen") {
                                    if choice.topics == nil { choice.topics = Set<String>() } else { choice.topics = nil }
                                }
                                .font(.subheadline.weight(.semibold))
                            }
                        }
                        if canChoose && unlocked.count > 1 {
                            ForEach(unlocked) { topic in
                                topicToggle(topic, among: unlocked)
                            }
                        } else {
                            ForEach(unlocked) { topic in
                                topicLine(topic)
                            }
                        }
                        if all.count > unlocked.count {
                            let locked = all.count - unlocked.count
                            Text(locked == 1 ? "1 weiteres Thema kommt dazu, sobald seine Lektion abgeschlossen ist." : "\(locked) weitere Themen kommen dazu, sobald ihre Lektionen abgeschlossen sind.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .card()

                    if !history.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            Text("Bisher").font(.headline)
                            ForEach(history) { exam in
                                ExamResultRow(exam: exam, tint: course.pigment(scheme), showTitle: false)
                            }
                        }
                        .card()
                    }
                }
                .padding()
                .readableColumn(640)
            }
            .safeAreaInset(edge: .bottom) {
                Button {
                    onStart(choice)
                } label: {
                    Label("Klausur starten", systemImage: "play.fill")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent)
                .tint(course.plate)
                .controlSize(.extraLarge)
                .disabled(plan.topics.isEmpty)
                .padding(.horizontal)
                .padding(.bottom, 8)
                .readableColumn(640)
            }
            .background { TintBackground(tints: [course.tint, course.tint.opacity(0.6)]) }
            .navigationTitle("Klausur")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Schließen") { dismiss() }
                }
            }
        }
    }

    /// A topic with the level its tasks come on.
    private func topicLine(_ topic: PracticeTopic) -> some View {
        HStack(spacing: 10) {
            Text(topic.title)
                .font(.subheadline)
                .lineLimit(2)
                .multilineTextAlignment(.leading)
            Spacer(minLength: 8)
            LevelBadge(level: Level(choice.level ?? model.examLevel(course, topic)))
        }
    }

    /// The same line with a tick: only the ticked topics are asked. All of them again means no choice.
    private func topicToggle(_ topic: PracticeTopic, among unlocked: [PracticeTopic]) -> some View {
        let on = choice.topics?.contains(topic.id) ?? true
        return Button {
            var picked = choice.topics ?? Set(unlocked.map(\.id))
            if on { picked.remove(topic.id) } else { picked.insert(topic.id) }
            choice.topics = picked.count == unlocked.count ? nil : picked
        } label: {
            HStack(spacing: 10) {
                Image(systemName: on ? "checkmark.circle.fill" : "circle")
                    .foregroundStyle(on ? course.ink(scheme) : Color.secondary)
                topicLine(topic)
            }
            .frame(minHeight: 44)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func rule(_ symbol: String, _ text: String) -> some View {
        Label {
            Text(text).font(.subheadline).fixedSize(horizontal: false, vertical: true)
        } icon: {
            Image(systemName: symbol).foregroundStyle(course.ink(scheme))
        }
    }
}

/// One finished exam: date, score as a bar, and whether the time ran out.
struct ExamResultRow: View {
    var exam: ExamRecord
    var tint: Color
    var showTitle = true

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .firstTextBaseline) {
                Text(showTitle ? exam.title : exam.date.formatted(.dateTime.day().month(.wide).hour().minute().locale(germanLocale)))
                    .font(.subheadline.weight(.semibold))
                    .lineLimit(1)
                Spacer(minLength: 8)
                Text(Self.scoreText(exam))
                    .font(.subheadline.monospacedDigit())
                    .foregroundStyle(.secondary)
            }
            let share = Self.share(exam)
            ProgressLine(value: share, tint: share >= 0.8 ? .green : share >= 0.5 ? tint : .orange)
            HStack(spacing: 6) {
                if showTitle {
                    Text(Format.relative(exam.date))
                }
                Text(SummaryGrid.duration(exam.seconds))
                if let level = exam.level {
                    Text("Stufe \(Level(level).name)")
                }
                if exam.timeUp {
                    Label("Zeit abgelaufen", systemImage: "timer").labelStyle(.titleAndIcon)
                }
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .accessibilityElement(children: .combine)
    }

    /// Exams from a file show their grade ("Note 2,3", "11 NP", "CT 15 · PS 13"), the others the correct answers.
    static func scoreText(_ exam: ExamRecord) -> String {
        guard exam.examId != nil, let grade = exam.grade else { return "\(exam.correct) von \(exam.total)" }
        switch exam.format {
        case "uni": return "Note " + grade
        case "tmua": return exam.level == nil ? grade + " von 9,0" : "\(exam.correct) von \(exam.total)"
        default: return grade
        }
    }

    /// Exams from a file count points (written tasks included), the others correct answers.
    static func share(_ exam: ExamRecord) -> Double {
        if let got = exam.points, let max = exam.maxPoints, max > 0 { return got / max }
        return exam.share
    }
}

/// Entry for the exam of a chapter, under its training topics.
struct ExamEntryRow: View {
    @Environment(AppModel.self) private var model
    var course: Course
    var chapter: Chapter?

    var body: some View {
        let plan = model.examPlan(course, chapter: chapter)
        let last = model.examHistory(course, chapter: chapter).first
        HStack(spacing: 12) {
            Image(systemName: "list.bullet.clipboard.fill")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.white)
                .frame(width: 36, height: 36)
                .background(course.tint.gradient, in: .rect(cornerRadius: 10, style: .continuous))
            VStack(alignment: .leading, spacing: 2) {
                Text(chapter == nil ? "Klausur über den ganzen Kurs" : "Klausur zum Kapitel")
                    .font(.subheadline.weight(.semibold))
                Text(last.map { "Zuletzt \($0.correct) von \($0.total) richtig" } ?? "\(plan.count) Aufgaben · \(plan.minutes) Minuten")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer(minLength: 8)
            Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
        }
        .padding(.vertical, 6)
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
        .accessibilityHint("Zeigt Themen und Zeit, dann startet die Klausur")
    }
}

/// Fortschritt: the last exams across all courses; a tap opens the same exam again.
struct ExamHistoryCard: View {
    @Environment(AppModel.self) private var model
    @Binding var target: ExamTarget?

    var body: some View {
        let exams = Array(model.state.exams.suffix(5).reversed())
        if !exams.isEmpty {
            VStack(alignment: .leading, spacing: 12) {
                SectionTitle(title: "Klausuren", trailing: model.state.exams.count == 1 ? "1 geschrieben" : "\(model.state.exams.count) geschrieben")
                VStack(spacing: 14) {
                    ForEach(exams) { exam in
                        let course = exam.courseId.flatMap { model.course($0) }
                        Button {
                            if let course {
                                let file = exam.examId.flatMap { id in course.examFiles.first { $0.id == id } }
                                let paper = file == nil ? (course.papers ?? []).first { $0.title == exam.title } : nil
                                target = ExamTarget(course: course, chapter: course.chapters.first { $0.id == exam.chapterId }, exam: file, paper: paper)
                            }
                        } label: {
                            ExamResultRow(exam: exam, tint: course?.tint ?? .accentColor)
                                .contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .disabled(course == nil)
                    }
                }
                .card()
            }
        }
    }
}
