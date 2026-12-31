import SwiftUI
import Charts
import LernwerkCore

/// Spaced repetition: every question of a finished lesson comes back, first after hours, then days, then weeks.
struct ReviewView: View {
    @Environment(AppModel.self) private var model
    @State private var practiceTarget: PracticeTarget?
    @State private var examTarget: ExamTarget?
    @State private var path = NavigationPath()

    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    MixCard()
                        .appearOnce(0)
                    TestsSection(examTarget: $examTarget)
                        .appearOnce(1)
                    EssaySection()
                        .appearOnce(1)
                    if model.state.cards.isEmpty {
                        ContentUnavailableView {
                            Label("Noch nichts zu wiederholen", systemImage: "arrow.clockwise")
                        } description: {
                            Text("Nach jeder Lektion kommen ihre Aufgaben hierher zurück: erst nach Stunden, dann nach Tagen, dann nach Wochen. Was du sicher kannst, kommt seltener. Die Werte sind dabei jedes Mal neu.")
                        }
                        .padding(.top, 24)
                    } else {
                        DueHeader()
                            .appearOnce(1)
                    }
                    TrainingSection(target: $practiceTarget)
                        .appearOnce(2)
                    PuzzleSection()
                        .appearOnce(3)
                    LabSection(practiceTarget: $practiceTarget)
                        .appearOnce(3)
                    ExamCenterSection(examTarget: $examTarget)
                        .appearOnce(3)
                    if !model.state.cards.isEmpty {
                        ForecastCard()
                            .appearOnce(3)
                        StageCard()
                            .appearOnce(4)
                        SectionTitle(title: "Nach Kurs")
                        ForEach(coursesWithCards) { course in
                            CourseReviewRow(course: course)
                        }
                    }
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
                .readableColumn()
            }
            .background { TintBackground(tints: [Color.accentColor]) }
            .navigationTitle("Üben")
            .navigationDestination(for: PuzzleRoute.self) { route in
                PuzzleListView(route: route)
            }
            .navigationDestination(for: EssayRoute.self) { route in
                switch route {
                case .home: EssayHomeView()
                case .prompt(let id): EssayPromptView(promptId: id)
                case .own: EssayOwnView()
                case .writing: EssayWritingPage()
                case .essay(let id): EssayDetailView(essayId: id)
                }
            }
            .onChange(of: model.pendingEssays, initial: true) { _, open in
                guard open else { return }
                model.pendingEssays = false
                path = NavigationPath([EssayRoute.home])
            }
            .task {
                // -LWEssay home | essay | <topic id> for screenshots
                guard model.isDemo, path.isEmpty, let target = UserDefaults.standard.string(forKey: "LWEssay") else { return }
                path.append(EssayRoute.home)
                if target == "essay" {
                    if let id = model.essays.items.first(where: { $0.stage == .graded })?.id { path.append(EssayRoute.essay(id)) }
                } else if target != "home" {
                    path.append(EssayRoute.prompt(target))
                }
            }
            .practiceLauncher($practiceTarget)
            .examLauncher($examTarget)
        }
    }

    private var coursesWithCards: [Course] {
        let ids = Set(model.state.cards.values.map(\.courseId))
        return model.courses.filter { ids.contains($0.id) }
    }
}

/// The daily mix: due repetitions and new tasks in one round, weak topics first. It asks only what is finished,
/// from every subject or from one chosen course or chapter.
struct MixCard: View {
    @Environment(AppModel.self) private var model
    static let colors = [Color(hex: "#BE4828"), Color(hex: "#C22B42")]

    var body: some View {
        let plan = model.mixPlan()
        let subjects = Set(plan.picks.map(\.courseId)).count
        let isEmpty = plan.items.isEmpty && plan.picks.isEmpty
        let choices = model.mixChoices
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Image(systemName: "shuffle")
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(.white)
                    .frame(width: 44, height: 44)
                    .background(LinearGradient(colors: Self.colors, startPoint: .topLeading, endPoint: .bottomTrailing),
                                in: .rect(cornerRadius: 12, style: .continuous))
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Tagesmix").font(.title3.bold())
                    Text(isEmpty ? "Noch nichts zu fragen" : composition(plan.items.count, plan.picks.count, subjects))
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            Text(choices.isEmpty
                 ? "Der Tagesmix fragt nur, was du schon gelernt hast. Schließe eine Lektion ab, dann kommen ihre Aufgaben hierher."
                 : "Nur aus Lektionen, die du abgeschlossen hast: abwechselnd eine Wiederholung und eine neue Aufgabe. Themen, die noch wackeln, kommen zuerst dran.")
                .font(.footnote)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            if choices.isEmpty {
                Button {
                    model.selectedTab = .learn
                } label: {
                    Label("Zu den Lektionen", systemImage: "book.fill")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.glass)
                .controlSize(.large)
            } else {
                scopeMenu(choices)
                Button {
                    model.startMix()
                } label: {
                    Label("Tagesmix starten", systemImage: "play.fill")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent)
                .tint(Self.colors[1])
                .controlSize(.large)
                .disabled(isEmpty)
            }
        }
        .card()
    }

    /// Everything, one course or one chapter. Only what has a finished lesson is offered.
    private func scopeMenu(_ choices: [MixChoice]) -> some View {
        Menu {
            Toggle("Alle abgeschlossenen Lektionen", isOn: chosen(.all))
            ForEach(choices) { choice in
                Menu(choice.course.title) {
                    Toggle("Ganzer Kurs", isOn: chosen(MixScope(courseId: choice.course.id)))
                    Divider()
                    ForEach(choice.chapters) { chapter in
                        Toggle(chapter.title, isOn: chosen(MixScope(courseId: choice.course.id, chapterId: chapter.id)))
                    }
                }
            }
        } label: {
            ScopeMenuLabel(title: model.mixScopeTitle(model.mixScope) ?? "Alle abgeschlossenen Lektionen")
        }
        .accessibilityLabel("Umfang des Tagesmix")
        .accessibilityValue(model.mixScopeTitle(model.mixScope) ?? "Alle abgeschlossenen Lektionen")
    }

    /// On when the scope is the chosen one; a tap chooses it.
    private func chosen(_ scope: MixScope) -> Binding<Bool> {
        Binding(get: { model.mixScope == scope }, set: { _ in model.setMixScope(scope) })
    }

    private func composition(_ repeats: Int, _ fresh: Int, _ courses: Int) -> String {
        var parts: [String] = []
        if repeats > 0 { parts.append(repeats == 1 ? "1 Wiederholung" : "\(repeats) Wiederholungen") }
        if fresh > 0 {
            parts.append((fresh == 1 ? "1 neue Aufgabe" : "\(fresh) neue Aufgaben") + (courses > 1 ? " aus \(courses) Kursen" : ""))
        }
        return parts.joined(separator: " und ")
    }
}

/// Label of the menu that limits a round to a course or chapter (daily mix, round at test pace).
struct ScopeMenuLabel: View {
    var title: String

    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: "line.3.horizontal.decrease")
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
            Text(title)
                .lineLimit(1)
            Spacer(minLength: 8)
            Image(systemName: "chevron.up.chevron.down")
                .font(.footnote.weight(.semibold))
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
        }
        .font(.subheadline.weight(.medium))
        .foregroundStyle(.primary)
        .padding(.horizontal, 14)
        .frame(minHeight: 44)
        .background(Color.primary.opacity(0.06), in: .rect(cornerRadius: 12, style: .continuous))
        .contentShape(.rect)
    }
}

struct DueHeader: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let due = model.dueCards.count
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text("\(due)")
                    .font(.system(size: 48, weight: .bold, design: .rounded))
                    .monospacedDigit()
                    .contentTransition(.numericText())
                Text(due == 1 ? "Aufgabe fällig" : "Aufgaben fällig")
                    .font(.headline)
                    .foregroundStyle(.secondary)
            }
            Text(due > 0 ? "Gemischt aus deinen Kursen, bis zu 12 am Stück. Fehler sind hier gut: Die Aufgabe kommt dann früher wieder." : nextText)
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            if due > 0 {
                Button {
                    model.startReview()
                } label: {
                    Label("Jetzt wiederholen", systemImage: "play.fill")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent)
                .tint(.orange)
                .controlSize(.large)
            }
        }
        .card()
    }

    private var nextText: String {
        let now = Date()
        guard let next = model.state.cards.values.map(\.due).filter({ $0 > now }).min() else { return "Alles erledigt." }
        return "Alles erledigt. Die nächste Aufgabe kommt \(Format.relative(next))."
    }
}

private struct ForecastDay: Identifiable {
    var offset: Int
    var label: String
    var count: Int
    var id: Int { offset }
}

/// How many cards come up on each of the next seven days.
struct ForecastCard: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let days = forecast()
        VStack(alignment: .leading, spacing: 12) {
            Text("Die nächsten sieben Tage").font(.headline)
            Chart(days) { d in
                BarMark(x: .value("Tag", d.label), y: .value("Aufgaben", d.count))
                    .foregroundStyle(d.offset == 0 ? Color.orange : Color.orange.opacity(0.45))
                    .cornerRadius(5)
                    .annotation(position: .top) {
                        if d.count > 0 {
                            Text("\(d.count)").font(.caption2.weight(.semibold)).foregroundStyle(.secondary)
                        }
                    }
                    .accessibilityLabel(d.label)
                    .accessibilityValue("\(d.count) Aufgaben")
            }
            .chartYAxis(.hidden)
            .frame(height: 140)
        }
        .card()
    }

    private func forecast() -> [ForecastDay] {
        let cal = Calendar.current
        let today = cal.startOfDay(for: Date())
        var counts = Array(repeating: 0, count: 7)
        for card in model.state.cards.values {
            let offset = max(0, cal.dateComponents([.day], from: today, to: cal.startOfDay(for: card.due)).day ?? 0)
            if offset < 7 { counts[offset] += 1 }
        }
        return (0..<7).map { i in
            let date = cal.date(byAdding: .day, value: i, to: today) ?? today
            let label: String
            switch i {
            case 0: label = "Heute"
            case 1: label = "Morgen"
            default: label = date.formatted(.dateTime.weekday(.abbreviated).locale(germanLocale))
            }
            return ForecastDay(offset: i, label: label, count: counts[i])
        }
    }
}

/// How firmly the cards sit: failed recently, still growing, or with intervals of a week and more.
struct StageCard: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let cards = Array(model.state.cards.values)
        let stages: [(label: String, count: Int, tint: Color)] = [
            ("Wackelig", cards.filter { $0.reps == 0 }.count, .red),
            ("Im Aufbau", cards.filter { $0.reps > 0 && $0.interval < 7 }.count, .orange),
            ("Sicher", cards.filter { $0.reps > 0 && $0.interval >= 7 }.count, .green),
        ]
        let total = max(1, cards.count)
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Sicherheit").font(.headline)
                Spacer()
                Text("\(cards.count) Aufgaben").font(.subheadline).foregroundStyle(.secondary)
            }
            GeometryReader { geo in
                HStack(spacing: 3) {
                    ForEach(stages.indices, id: \.self) { i in
                        let s = stages[i]
                        if s.count > 0 {
                            Capsule()
                                .fill(s.tint.gradient)
                                .frame(width: max(8, (geo.size.width - 6) * CGFloat(s.count) / CGFloat(total)))
                        }
                    }
                }
            }
            .frame(height: 12)
            .accessibilityHidden(true)
            HStack(spacing: 16) {
                ForEach(stages.indices, id: \.self) { i in
                    let s = stages[i]
                    HStack(spacing: 6) {
                        Circle().fill(s.tint).frame(width: 8, height: 8)
                        Text("\(s.label) \(s.count)").font(.footnote).foregroundStyle(.secondary)
                    }
                    .accessibilityElement(children: .combine)
                }
            }
            Text("Sicher heißt: Abstand von einer Woche oder mehr bis zur nächsten Wiederholung.")
                .font(.caption2)
                .foregroundStyle(.tertiary)
        }
        .card()
    }
}

struct CourseReviewRow: View {
    @Environment(AppModel.self) private var model
    var course: Course

    var body: some View {
        let now = Date()
        let cards = model.state.cards.values.filter { $0.courseId == course.id }
        let due = cards.filter { $0.due <= now }.count
        let firm = cards.filter { $0.reps > 0 && $0.interval >= 7 }.count
        HStack(spacing: 12) {
            CourseBadge(course: course, size: 40)
            VStack(alignment: .leading, spacing: 2) {
                Text(course.title).font(.headline)
                Text("\(cards.count) Aufgaben, \(firm) davon sicher")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
            if due > 0 {
                Button {
                    model.startReview(course: course)
                } label: {
                    Text("\(due) üben").font(.subheadline.weight(.semibold))
                }
                .buttonStyle(.glassProminent)
                .tint(course.plate)
            } else {
                Image(systemName: "checkmark.circle.fill")
                    .font(.title3)
                    .foregroundStyle(.green)
                    .accessibilityLabel("Nichts fällig")
            }
        }
        .card(padding: 14, radius: 22)
    }
}
