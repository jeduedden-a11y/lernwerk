import SwiftUI
import UIKit
import LernwerkCore

/// Üben tab: the labs by subject. Each lab has a free playground and build tasks on four levels.
struct LabSection: View {
    @Environment(AppModel.self) private var model
    @Binding var practiceTarget: PracticeTarget?
    @State private var subjectID: String?

    var body: some View {
        let groups = model.labGroups
        if !groups.isEmpty {
            let current = groups.first { $0.subject.id == subjectID } ?? groups[0]
            let total = groups.reduce(0) { $0 + $1.items.count }
            VStack(alignment: .leading, spacing: 12) {
                SectionTitle(title: "Labor", trailing: total == 1 ? "1 Labor" : "\(total) Labore")
                VStack(alignment: .leading, spacing: 12) {
                    Text("Selbst modellieren und bauen: frei ausprobieren oder Bauaufgaben auf vier Stufen lösen.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                    if groups.count > 1 {
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(Array(groups.enumerated()), id: \.offset) { _, group in
                                    let on = group.subject.id == current.subject.id
                                    Button {
                                        withAnimation(.smooth) { subjectID = group.subject.id }
                                    } label: {
                                        Label(group.subject.title, systemImage: group.subject.symbol)
                                            .font(.subheadline.weight(.semibold))
                                            .padding(.horizontal, 12)
                                            .padding(.vertical, 7)
                                            .foregroundStyle(on ? Color.white : Color.primary)
                                            .background(on ? group.subject.plate : Color.primary.opacity(0.08), in: .capsule)
                                    }
                                    .buttonStyle(.plain)
                                    .accessibilityAddTraits(on ? .isSelected : [])
                                }
                            }
                        }
                    }
                    VStack(spacing: 0) {
                        ForEach(Array(current.items.enumerated()), id: \.offset) { offset, item in
                            if offset > 0 { Divider().padding(.leading, 52) }
                            LabRow(course: item.course, lab: item.lab, practiceTarget: $practiceTarget)
                        }
                    }
                }
                .card()
            }
        }
    }
}

/// One lab: symbol, title, what it does, the highest level passed, and the two ways in.
struct LabRow: View {
    @Environment(AppModel.self) private var model
    var course: Course
    var lab: LabRef
    @Binding var practiceTarget: PracticeTarget?

    var body: some View {
        let topic = lab.taskTopic
        let mastered = topic.map { model.practiceStat(course, $0).highestMastered } ?? 0
        HStack(spacing: 12) {
            Image(systemName: lab.symbol ?? "flask.fill")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.white)
                .frame(width: 40, height: 40)
                .background(course.tint.gradient, in: .rect(cornerRadius: 11, style: .continuous))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(lab.title)
                    .font(.subheadline.weight(.semibold))
                    .lineLimit(2)
                Text(lab.summary ?? course.title)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(3)
                    .fixedSize(horizontal: false, vertical: true)
                if mastered > 0 {
                    Text("Aufgaben bestanden bis \(Level(mastered).name)")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(Level(mastered).colors[0])
                }
            }
            Spacer(minLength: 6)
            VStack(spacing: 6) {
                Button {
                    model.startLab(course, lab)
                } label: {
                    Text("Frei").font(.caption.weight(.semibold)).frame(minWidth: 64)
                }
                .buttonStyle(.glass)
                .accessibilityLabel("\(lab.title) frei ausprobieren")
                if let topic {
                    Button {
                        practiceTarget = PracticeTarget(course: course, topic: topic)
                    } label: {
                        Text("Aufgaben").font(.caption.weight(.semibold)).frame(minWidth: 64)
                    }
                    .buttonStyle(.glassProminent)
                    .tint(course.plate)
                    .accessibilityLabel("Bauaufgaben: \(lab.title)")
                }
            }
            .controlSize(.small)
        }
        .padding(.vertical, 8)
    }
}

// MARK: lab hub (Lernen)

/// Surfaces of the lab hub: plain content, no glass (glass belongs to the floating controls). Secondary text is the
/// label colour at 70 percent, which keeps at least 4.5:1 on these surfaces in both appearances; the system's
/// secondary label falls short of that in light mode.
enum LabHubStyle {
    static let secondary = Color.primary.opacity(0.7)
    static let surface = Color(uiColor: .secondarySystemGroupedBackground)
    static let tile = Color.primary.opacity(0.06)
}

extension View {
    /// A block of the lab hub on the plain page.
    func labSurface() -> some View {
        padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(LabHubStyle.surface, in: .rect(cornerRadius: 22, style: .continuous))
    }
}

/// What the lab sheet asks the hub to do once it is gone.
enum LabHubAction {
    case free(LabItem)
    case tasks(LabItem)
}

/// Lernen tab: every lab in one place. Open cases (video proofs from the mistake logs, break points) come first as
/// the way in; below them the labs by structure, by subject, or the cases alone. A lab opens a sheet with its
/// subjects, its levels, its station on the learning path and both ways in.
struct LabHubSection: View {
    enum Order: String, CaseIterable, Identifiable {
        case structure, subject, cases
        var id: String { rawValue }
        var title: String {
            switch self {
            case .structure: return "Nach Struktur"
            case .subject: return "Nach Fach"
            case .cases: return "Fälle"
            }
        }
    }

    @Environment(AppModel.self) private var model
    @Binding var practiceTarget: PracticeTarget?
    @AppStorage("labHubOrder") private var orderRaw = Order.structure.rawValue
    @State private var selected: LabItem?
    @State private var pending: LabHubAction?

    var body: some View {
        let items = model.labItems
        if !items.isEmpty {
            let order = Order(rawValue: orderRaw) ?? .structure
            let open = model.openLabCases
            VStack(alignment: .leading, spacing: 12) {
                SectionTitle(title: "Labore", trailing: items.count == 1 ? "1 Labor" : "\(items.count) Labore")
                if !open.isEmpty && order != .cases {
                    OpenCasesBlock(cases: open) { orderRaw = Order.cases.rawValue }
                }
                Picker("Labore ordnen", selection: $orderRaw) {
                    ForEach(Order.allCases) { o in
                        Text(o.title).tag(o.rawValue)
                    }
                }
                .pickerStyle(.segmented)
                switch order {
                case .structure:
                    LabGroupList(groups: model.labStructureGroups, selected: $selected)
                case .subject:
                    LabGroupList(groups: model.labSubjectGroups, selected: $selected)
                case .cases:
                    LabCaseList()
                }
            }
            .sheet(item: $selected, onDismiss: runPending) { item in
                LabDetailSheet(item: item) { action in
                    pending = action
                    selected = nil
                }
                .environment(model)
            }
        }
    }

    /// Starts what the sheet asked for once it is gone, so the player or the level sheet can come up.
    private func runPending() {
        guard let action = pending else { return }
        pending = nil
        switch action {
        case .free(let item):
            model.startLab(item.course, item.lab)
        case .tasks(let item):
            if let topic = item.lab.taskTopic { practiceTarget = PracticeTarget(course: item.course, topic: topic) }
        }
    }
}

/// The open cases above the lab hub: at most three, the rest under "Alle Fälle".
struct OpenCasesBlock: View {
    var cases: [LabCase]
    var onAll: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .firstTextBaseline) {
                Text("Offene Fälle").font(.headline)
                Spacer(minLength: 8)
                if cases.count > 3 {
                    Button("Alle \(cases.count) Fälle", action: onAll)
                        .font(.subheadline.weight(.semibold))
                        .frame(minHeight: 44)
                }
            }
            .accessibilityElement(children: .contain)
            ForEach(Array(cases.prefix(3).enumerated()), id: \.element.id) { offset, labCase in
                if offset > 0 { Divider().padding(.leading, 48) }
                LabCaseRow(labCase: labCase)
            }
        }
        .labSurface()
    }
}

/// One case: a video proof of a logged mistake or a break-point lesson. The whole row opens it.
struct LabCaseRow: View {
    @Environment(AppModel.self) private var model
    var labCase: LabCase

    var body: some View {
        Button {
            model.openCase(labCase)
        } label: {
            HStack(spacing: 12) {
                Image(systemName: symbol)
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.white)
                    .frame(width: 36, height: 36)
                    .background(labCase.course.plate, in: .rect(cornerRadius: 10, style: .continuous))
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.primary)
                        .multilineTextAlignment(.leading)
                    Text(detail)
                        .font(.caption)
                        .foregroundStyle(LabHubStyle.secondary)
                        .lineLimit(2)
                        .multilineTextAlignment(.leading)
                }
                Spacer(minLength: 4)
                Image(systemName: labCase.isSettled ? "checkmark.circle.fill" : "chevron.right")
                    .font(labCase.isSettled ? Font.body : Font.footnote.weight(.semibold))
                    .foregroundStyle(labCase.isSettled ? Color.green : LabHubStyle.secondary)
                    .accessibilityHidden(true)
            }
            .frame(minHeight: 44)
            .padding(.vertical, 4)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(title + ", " + detail)
        .accessibilityHint(hint)
    }

    private var symbol: String {
        switch labCase.kind {
        case .videoProof: return "film"
        case .breakPoint: return "chart.line.downtrend.xyaxis"
        }
    }

    private var title: String {
        switch labCase.kind {
        case .videoProof(let m): return m.videoProofTrap.map { "Videobeweis · " + $0 } ?? "Videobeweis"
        case .breakPoint(let l): return l.title
        }
    }

    private var detail: String {
        switch labCase.kind {
        case .videoProof(let m): return labCase.course.title + ": " + m.preview
        case .breakPoint: return "Bruchstelle · " + labCase.course.title + (labCase.isSettled ? " · erledigt" : "")
        }
    }

    private var hint: String {
        switch labCase.kind {
        case .videoProof: return "Zeigt, welche Frage deine Zahl beantwortet"
        case .breakPoint: return "Öffnet die Lektion"
        }
    }
}

/// The segment "Fälle": every video proof and every break point, open ones first.
struct LabCaseList: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let proofs = model.videoProofCases
        let breaks = model.breakPointCases
        VStack(alignment: .leading, spacing: 16) {
            block("Videobeweise", proofs,
                  empty: "Noch keiner. Ein Videobeweis entsteht, wenn du in einem Kurs mit Fehlerprotokoll eine Binomialaufgabe mit einer eigenen Zahl falsch löst: Er zeigt, welche Nachbarfrage deine Zahl beantwortet.")
            block("Bruchstellen", breaks,
                  empty: "Bruchstellen sind Lektionen, in denen ein Modell an echten Daten bricht. Sie kommen mit dem nächsten Inhaltsabgleich.")
        }
        .labSurface()
    }

    private func block(_ title: String, _ list: [LabCase], empty: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(.headline)
                .accessibilityAddTraits(.isHeader)
            if list.isEmpty {
                Text(empty)
                    .font(.caption)
                    .foregroundStyle(LabHubStyle.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            } else {
                ForEach(Array(list.enumerated()), id: \.element.id) { offset, labCase in
                    if offset > 0 { Divider().padding(.leading, 48) }
                    LabCaseRow(labCase: labCase)
                }
            }
        }
    }
}

/// Labs under headings (structures or subjects), each heading one row of tiles that scrolls sideways.
struct LabGroupList: View {
    @Environment(\.colorScheme) private var scheme
    var groups: [LabGroup]
    @Binding var selected: LabItem?
    @ScaledMetric(relativeTo: .subheadline) private var tileWidth: CGFloat = 150

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            ForEach(groups) { group in
                VStack(alignment: .leading, spacing: 8) {
                    HStack(spacing: 6) {
                        Image(systemName: group.symbol)
                            .accessibilityHidden(true)
                        Text(group.title)
                        Spacer(minLength: 6)
                        Text(group.items.count == 1 ? "1 Labor" : "\(group.items.count) Labore")
                            .font(.footnote.monospacedDigit())
                            .foregroundStyle(LabHubStyle.secondary)
                    }
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(group.color.map { Color.ink($0, dark: scheme == .dark) } ?? Color.primary)
                    .accessibilityElement(children: .combine)
                    .accessibilityAddTraits(.isHeader)
                    ScrollView(.horizontal, showsIndicators: false) {
                        LazyHStack(alignment: .top, spacing: 10) {
                            ForEach(group.items) { item in
                                LabTile(item: item, width: tileWidth) { selected = item }
                            }
                        }
                    }
                }
            }
        }
        .labSurface()
    }
}

/// One lab as a tile: symbol on the course colour, title, the subjects it uses (colour dot and name) and, if it has
/// build tasks, four strokes for the levels.
struct LabTile: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    var item: LabItem
    var width: CGFloat
    var action: () -> Void

    var body: some View {
        let subjects = model.labSubjects(item)
        let level = model.labLevel(item)
        Button(action: action) {
            VStack(alignment: .leading, spacing: 8) {
                HStack(alignment: .top) {
                    Image(systemName: item.lab.symbol ?? "flask.fill")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(.white)
                        .frame(width: 36, height: 36)
                        .background(item.course.plate, in: .rect(cornerRadius: 10, style: .continuous))
                    Spacer(minLength: 4)
                    if let level {
                        LevelStrokes(level: level, tint: item.course.ink(scheme))
                    }
                }
                Text(item.lab.title)
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.primary)
                    .lineLimit(2)
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                SubjectMarks(subjects: subjects)
                Spacer(minLength: 0)
            }
            .padding(12)
            .frame(width: width, alignment: .leading)
            .frame(minHeight: 132, alignment: .topLeading)
            .background(LabHubStyle.tile, in: .rect(cornerRadius: 16, style: .continuous))
            .contentShape(.rect(cornerRadius: 16))
        }
        .buttonStyle(PressableStyle())
        .accessibilityLabel(LabTile.spoken(item, subjects: subjects, level: level))
        .accessibilityHint("Zeigt das Labor mit beiden Einstiegen")
    }

    /// "Testlabor, Mathematik Oberstufe. Fächer: Mathematik. Bauaufgaben bestanden bis Mittel."
    static func spoken(_ item: LabItem, subjects: [Subject], level: Int?) -> String {
        var parts = [item.lab.title + ", " + item.course.title]
        if !subjects.isEmpty { parts.append((subjects.count == 1 ? "Fach: " : "Fächer: ") + subjects.map(\.title).joined(separator: ", ")) }
        if let level { parts.append(LevelStrokes.spoken(level)) }
        return parts.joined(separator: ". ")
    }
}

/// The subjects a lab uses: a dot in the subject colour and the subject's name, never the colour alone.
struct SubjectMarks: View {
    @Environment(\.colorScheme) private var scheme
    var subjects: [Subject]
    var font: Font = .caption2

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            ForEach(subjects) { s in
                HStack(spacing: 5) {
                    Circle()
                        .fill(s.pigment(scheme))
                        .frame(width: 7, height: 7)
                    Text(s.title)
                        .font(font)
                        .foregroundStyle(LabHubStyle.secondary)
                        .lineLimit(1)
                }
            }
        }
        .accessibilityElement(children: .combine)
    }
}

/// Four strokes for the levels Leicht to Experte, rising in height: filled up to the highest level passed, outlined
/// above it, so the state reads from the shape and not from colour.
struct LevelStrokes: View {
    var level: Int
    var tint: Color

    var body: some View {
        HStack(alignment: .bottom, spacing: 2.5) {
            ForEach(1...4, id: \.self) { k in
                RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                    .fill(k <= level ? tint : Color.clear)
                    .overlay {
                        RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                            .strokeBorder(k <= level ? tint : Color.primary.opacity(0.45), lineWidth: 1.2)
                    }
                    .frame(width: 4.5, height: CGFloat(5 + 3 * k))
            }
        }
        .accessibilityElement()
        .accessibilityLabel(LevelStrokes.spoken(level))
    }

    static func spoken(_ level: Int) -> String {
        level > 0 ? "Bauaufgaben bestanden bis \(Level(level).name)" : "Bauaufgaben: noch keine Stufe bestanden"
    }
}

/// A lab in a sheet of medium height: what it does, its structure, subjects and levels, its station on the learning
/// path, and both ways in (free playground, build tasks).
struct LabDetailSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    var item: LabItem
    var onAction: (LabHubAction) -> Void

    var body: some View {
        let subjects = model.labSubjects(item)
        let level = model.labLevel(item)
        let after = model.labAfterLesson(item)
        let structure = LabStructure.all.first { $0.id == item.extra?.struktur }
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack(spacing: 14) {
                    Image(systemName: item.lab.symbol ?? "flask.fill")
                        .font(.title3.weight(.semibold))
                        .foregroundStyle(.white)
                        .frame(width: 52, height: 52)
                        .background(item.course.plate, in: .rect(cornerRadius: 14, style: .continuous))
                        .accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(item.lab.title)
                            .font(.title2.bold())
                            .fixedSize(horizontal: false, vertical: true)
                        Text(item.course.title)
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(item.course.ink(scheme))
                    }
                }
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(.isHeader)
                if let summary = item.lab.summary {
                    Text(summary)
                        .font(.callout)
                        .foregroundStyle(LabHubStyle.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
                VStack(alignment: .leading, spacing: 12) {
                    if let structure {
                        fact("Struktur", structure.symbol) {
                            Text(structure.title).font(.subheadline)
                        }
                    }
                    if !subjects.isEmpty {
                        fact(subjects.count == 1 ? "Fach" : "Fächer", "circle.grid.2x1.fill") {
                            SubjectMarks(subjects: subjects, font: .subheadline)
                        }
                    }
                    if let level {
                        fact("Stufen", "chart.bar.fill") {
                            HStack(spacing: 8) {
                                LevelStrokes(level: level, tint: item.course.ink(scheme))
                                Text(level > 0 ? "bestanden bis \(Level(level).name)" : "noch keine Stufe bestanden")
                                    .font(.subheadline)
                            }
                            .accessibilityElement(children: .combine)
                        }
                    }
                    if let after {
                        fact("Im Lernpfad", "point.3.connected.trianglepath.dotted") {
                            Text(model.state.isSettled(after.id)
                                 ? "Station nach „\(after.title)“, frei"
                                 : "Station nach „\(after.title)“, öffnet sich dort mit dieser Lektion")
                                .font(.subheadline)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                }
                VStack(spacing: 10) {
                    Button {
                        onAction(.free(item))
                    } label: {
                        Label("Frei ausprobieren", systemImage: "play.fill")
                            .font(.body.weight(.semibold))
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(item.course.plate)
                    .accessibilityLabel("\(item.lab.title) frei ausprobieren")
                    if item.lab.taskTopic != nil {
                        Button {
                            onAction(.tasks(item))
                        } label: {
                            Label("Bauaufgaben auf vier Stufen", systemImage: "hammer.fill")
                                .font(.body.weight(.semibold))
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.bordered)
                        .tint(item.course.ink(scheme))
                        .accessibilityLabel("Bauaufgaben: \(item.lab.title)")
                    }
                }
                .controlSize(.large)
                .padding(.top, 4)
            }
            .padding(.horizontal, 20)
            .padding(.top, 24)
            .padding(.bottom, 20)
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
    }

    /// One line of facts: a symbol, a small heading and its content.
    private func fact<Content: View>(_ title: String, _ symbol: String, @ViewBuilder _ content: () -> Content) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            Image(systemName: symbol)
                .font(.footnote.weight(.semibold))
                .foregroundStyle(LabHubStyle.secondary)
                .frame(width: 20)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(LabHubStyle.secondary)
                content()
            }
        }
        .accessibilityElement(children: .combine)
    }
}
