import SwiftUI
import LernwerkCore

// Puzzle: riddles without a clock in five tiers. The Üben tab has a section with level, streak and the way in, the
// home screen a small card, and the list filters by tier, category and state. A puzzle runs in the lesson player
// (mode .puzzle); the notepad and the calculator take their own part of the screen there, as in every lesson.

/// Opens the puzzle list, optionally on one tier.
struct PuzzleRoute: Hashable {
    var tier: Int? = nil
}

extension PuzzleRef {
    var level: Level { Level(tier) }
}

enum PuzzleText {
    static func streak(_ days: Int, today: Bool) -> String {
        if days == 0 { return "Noch keine Serie. Ein gelöstes Rätsel startet sie." }
        let n = days == 1 ? "1 Tag in Folge" : "\(days) Tage in Folge"
        return today ? n : n + ", heute noch offen"
    }

    static func count(_ n: Int) -> String { n == 1 ? "1 Rätsel" : "\(n) Rätsel" }

    /// What »Zufällig« draws at this level.
    static func random(level: Int) -> String {
        let tier = PuzzlePick.tier(level: level)
        let other: String
        switch tier {
        case 1: other = "ab und zu Mittel"
        case 5: other = "ab und zu Experte"
        default: other = "ab und zu eine Stufe leichter oder schwerer"
        }
        return "Zufällig passt zu Level \(level): meist \(PuzzleScore.tierName(tier)), \(other)."
    }
}

/// Level ring with points to the next level and the streak.
struct PuzzleStatsRow: View {
    @Environment(AppModel.self) private var model
    static let tint = Color(hex: "#8E4EC6")

    var body: some View {
        let lv = model.state.puzzleLevel
        let streak = model.puzzleStreak
        let today = model.state.puzzleSolvedToday()
        HStack(spacing: 14) {
            ZStack {
                GoalRing(value: lv.share, tint: Self.tint, lineWidth: 6)
                VStack(spacing: -2) {
                    Text("\(lv.level)")
                        .font(.system(size: 22, weight: .bold, design: .rounded))
                        .contentTransition(.numericText())
                    Text("Level").font(.caption2).foregroundStyle(.secondary)
                }
            }
            .frame(width: 62, height: 62)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Puzzle-Level \(lv.level), \(lv.title)")
            .accessibilityValue("noch \(lv.missing) Punkte bis Level \(lv.level + 1)")
            VStack(alignment: .leading, spacing: 3) {
                Text(lv.title).font(.headline)
                Text("\(lv.total) Punkte, noch \(lv.missing) bis Level \(lv.level + 1)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Label {
                    Text(PuzzleText.streak(streak, today: today))
                } icon: {
                    Image(systemName: "flame.fill").foregroundStyle(streak > 0 ? Color.orange : Color.secondary)
                }
                .font(.caption.weight(.semibold))
                .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
        }
    }
}

/// Solved puzzles per tier as five short bars; each opens the list on its tier.
struct PuzzleTierBars: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        HStack(spacing: 10) {
            ForEach(Level.tiers) { lv in
                let all = model.puzzles.filter { $0.tier == lv.value }
                let solved = all.filter { model.state.puzzles[$0.id]?.isSolved == true }.count
                NavigationLink(value: PuzzleRoute(tier: lv.value)) {
                    VStack(alignment: .leading, spacing: 5) {
                        Text(lv.name)
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(lv.colors[0])
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                        ProgressLine(value: all.isEmpty ? 0 : Double(solved) / Double(all.count), tint: lv.colors[0], height: 5)
                        Text("\(solved) von \(all.count)")
                            .font(.caption2.monospacedDigit())
                            .foregroundStyle(.secondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("\(lv.name): \(solved) von \(all.count) gelöst")
                .accessibilityAddTraits(.isButton)
            }
        }
    }
}

/// Üben tab: the puzzle section.
struct PuzzleSection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        if !model.puzzles.isEmpty {
            let solved = model.state.puzzlesSolved
            VStack(alignment: .leading, spacing: 12) {
                HStack(alignment: .firstTextBaseline) {
                    Text("Puzzle").font(.title3.bold())
                    Spacer()
                    NavigationLink(value: PuzzleRoute()) {
                        HStack(spacing: 3) {
                            Text("\(solved) von \(model.puzzles.count) gelöst")
                            Image(systemName: "chevron.right").font(.caption.weight(.semibold))
                        }
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Alle Rätsel, \(solved) von \(model.puzzles.count) gelöst")
                }
                .padding(.top, 6)
                VStack(alignment: .leading, spacing: 14) {
                    Text("Rätsel ohne Uhr: Wahrscheinlichkeit, Strategie, Logik und Zahlen. In Ruhe nachdenken und so oft prüfen, wie du willst.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                    PuzzleStatsRow()
                    PuzzleTierBars()
                    if let next = model.nextPuzzle() {
                        HStack(spacing: 10) {
                            Button {
                                model.startPuzzle(next)
                            } label: {
                                Label("Nächstes Rätsel", systemImage: "play.fill")
                                    .font(.headline)
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.85)
                                    .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(.glassProminent)
                            .tint(next.level.badgeColors[0])
                            .accessibilityHint("\(next.title), \(next.level.name)")
                            Button {
                                model.startRandomPuzzle()
                            } label: {
                                Label("Zufällig", systemImage: "dice.fill")
                                    .font(.headline)
                                    .lineLimit(1)
                                    .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(.glass)
                            .accessibilityLabel("Zufälliges Rätsel")
                            .accessibilityHint(PuzzleText.random(level: model.state.puzzleLevel.level))
                        }
                        .controlSize(.large)
                        Text(PuzzleText.random(level: model.state.puzzleLevel.level))
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityHidden(true)
                    } else {
                        NavigationLink(value: PuzzleRoute()) {
                            Label("Alle Rätsel", systemImage: "list.bullet")
                                .font(.headline)
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.glass)
                        .controlSize(.large)
                    }
                }
                .card()
            }
        }
    }
}

/// Home screen: level, streak and the next puzzle in one row.
struct PuzzleHomeCard: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        if !model.puzzles.isEmpty {
            let lv = model.state.puzzleLevel
            let streak = model.puzzleStreak
            let today = model.state.puzzleSolvedToday()
            let next = model.nextPuzzle()
            HStack(spacing: 12) {
                NavigationLink(value: PuzzleRoute()) {
                    HStack(spacing: 12) {
                        Image(systemName: "puzzlepiece.extension.fill")
                            .font(.title3.weight(.semibold))
                            .foregroundStyle(.white)
                            .frame(width: 44, height: 44)
                            .background(LinearGradient(colors: [PuzzleStatsRow.tint, Color(hex: "#5B5BD6")], startPoint: .topLeading, endPoint: .bottomTrailing),
                                        in: .rect(cornerRadius: 12, style: .continuous))
                            .accessibilityHidden(true)
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Puzzle · Level \(lv.level) \(lv.title)")
                                .font(.headline)
                                .lineLimit(1)
                                .minimumScaleFactor(0.8)
                            Label {
                                Text(PuzzleText.streak(streak, today: today))
                            } icon: {
                                Image(systemName: "flame.fill").foregroundStyle(streak > 0 ? Color.orange : Color.secondary)
                            }
                            .font(.caption.weight(.semibold))
                            .lineLimit(2)
                            if let next {
                                Text("Als Nächstes: \(next.title)")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(1)
                            }
                        }
                        Spacer(minLength: 0)
                    }
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityHint("Öffnet alle Rätsel")
                if let next {
                    GlassEffectContainer(spacing: 8) {
                        HStack(spacing: 8) {
                            Button {
                                model.startRandomPuzzle()
                            } label: {
                                Image(systemName: "dice.fill")
                                    .font(.body.weight(.semibold))
                                    .frame(width: 22, height: 22)
                            }
                            .buttonStyle(.glass)
                            .buttonBorderShape(.circle)
                            .controlSize(.large)
                            .accessibilityLabel("Zufälliges Rätsel passend zu Level \(lv.level)")
                            Button {
                                model.startPuzzle(next)
                            } label: {
                                Image(systemName: "play.fill")
                                    .font(.body.weight(.semibold))
                                    .frame(width: 22, height: 22)
                            }
                            .buttonStyle(.glassProminent)
                            .buttonBorderShape(.circle)
                            .tint(next.level.badgeColors[0])
                            .controlSize(.large)
                            .accessibilityLabel("Nächstes Rätsel starten: \(next.title)")
                        }
                    }
                }
            }
            .card(padding: 14, radius: 22)
        }
    }
}

/// Every puzzle, filtered by tier, category and state.
struct PuzzleListView: View {
    @Environment(AppModel.self) private var model
    @State private var tier: Int
    @State private var category: String?
    @State private var stand: StateFilter = .all

    enum StateFilter: String, CaseIterable, Identifiable {
        case all = "Alle", open = "Offen", solved = "Gelöst"
        var id: String { rawValue }
    }

    init(route: PuzzleRoute) {
        _tier = State(initialValue: route.tier ?? 0)
    }

    private var shown: [PuzzleRef] {
        model.puzzles.filter { p in
            if tier != 0 && p.tier != tier { return false }
            if let category, p.category != category { return false }
            let solved = model.state.puzzles[p.id]?.isSolved == true
            switch stand {
            case .all: return true
            case .open: return !solved
            case .solved: return solved
            }
        }
    }

    var body: some View {
        let list = shown
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 14) {
                    PuzzleStatsRow()
                    HStack(spacing: 18) {
                        stat("\(model.state.puzzlesSolved)", "gelöst")
                        stat("\(model.state.bestPuzzleStreak())", "längste Serie")
                        stat("\(model.state.puzzlePoints)", "Punkte")
                    }
                    Text("Leicht 10, Mittel 20, Schwer 40, Experte 80, Meister 160 Punkte. Mit Tipp gibt es die Hälfte, nach einem Blick in die Lösung nichts; Meister-Rätsel haben mehrere Teile und werden je Teil so gezählt. Jeder Tag mit einem selbst gelösten Rätsel verlängert die Serie.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
                .card()

                // six choices are too many segments for an iPhone, so the tiers are chips like the categories below
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        chip(title: "Alle Stufen", symbol: "square.stack", on: tier == 0) { tier = 0 }
                        ForEach(Level.tiers) { lv in tierChip(lv) }
                    }
                }

                if let categories = model.puzzleIndex?.categories, !categories.isEmpty {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            chip(title: "Alle Arten", symbol: "square.grid.2x2", on: category == nil) { category = nil }
                            ForEach(categories) { c in
                                chip(title: c.title, symbol: c.symbol, on: category == c.id) { category = category == c.id ? nil : c.id }
                            }
                        }
                    }
                }

                Picker("Stand", selection: $stand) {
                    ForEach(StateFilter.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)

                if list.isEmpty {
                    ContentUnavailableView("Kein Rätsel passt", systemImage: "puzzlepiece.extension",
                                           description: Text(stand == .solved ? "Hier erscheinen die Rätsel, die du gelöst hast." : "Wähle eine andere Stufe oder Art."))
                        .padding(.top, 12)
                } else {
                    VStack(spacing: 0) {
                        ForEach(Array(list.enumerated()), id: \.element.id) { offset, p in
                            if offset > 0 { Divider().padding(.leading, 52) }
                            PuzzleRow(puzzle: p)
                        }
                    }
                    .card(padding: 12)
                }
            }
            .padding(.horizontal)
            .padding(.bottom, 24)
            .readableColumn()
        }
        .background { TintBackground(tints: [PuzzleStatsRow.tint]) }
        .navigationTitle("Puzzle")
        .navigationBarTitleDisplayMode(.large)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    model.startRandomPuzzle(in: list)
                } label: {
                    Label("Zufälliges Rätsel", systemImage: "dice")
                }
                .disabled(!list.contains { model.isPuzzleOpen($0) })
                .accessibilityHint("Aus den angezeigten Rätseln, passend zu deinem Level")
            }
        }
        .animation(.smooth, value: tier)
        .animation(.smooth, value: category)
        .animation(.smooth, value: stand)
    }

    private func stat(_ value: String, _ label: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(value).font(.headline.monospacedDigit())
            Text(label).font(.caption).foregroundStyle(.secondary)
        }
    }

    /// A tier: its rising bars in front of the name, filled in the colours of the tier when chosen.
    private func tierChip(_ lv: Level) -> some View {
        let on = tier == lv.value
        return Button { tier = on ? 0 : lv.value } label: {
            HStack(spacing: 6) {
                HStack(alignment: .bottom, spacing: 1.5) {
                    ForEach(1...lv.value, id: \.self) { k in
                        RoundedRectangle(cornerRadius: 1, style: .continuous)
                            .frame(width: 2.5, height: 3 + 1.6 * CGFloat(k))
                    }
                }
                .foregroundStyle(on ? AnyShapeStyle(lv.badgeText) : AnyShapeStyle(lv.colors[0]))
                .accessibilityHidden(true)
                Text(lv.name)
            }
            .font(.subheadline.weight(.semibold))
            .padding(.horizontal, 12)
            .padding(.vertical, 7)
            .foregroundStyle(on ? lv.badgeText : Color.primary)
            .background(on ? AnyShapeStyle(LinearGradient(colors: lv.badgeColors, startPoint: .topLeading, endPoint: .bottomTrailing))
                           : AnyShapeStyle(Color.primary.opacity(0.08)), in: .capsule)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Stufe \(lv.name)")
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func chip(title: String, symbol: String, on: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Label(title, systemImage: symbol)
                .font(.subheadline.weight(.semibold))
                .padding(.horizontal, 12)
                .padding(.vertical, 7)
                .foregroundStyle(on ? Color.white : Color.primary)
                .background(on ? PuzzleStatsRow.tint : Color.primary.opacity(0.08), in: .capsule)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

/// One puzzle: category symbol in the colour of its tier, title, teaser, and how far it is.
struct PuzzleRow: View {
    @Environment(AppModel.self) private var model
    var puzzle: PuzzleRef

    var body: some View {
        let record = model.puzzleRecord(puzzle)
        let category = model.puzzleCategory(puzzle.category)
        Button {
            model.startPuzzle(puzzle)
        } label: {
            HStack(spacing: 12) {
                Image(systemName: category?.symbol ?? "puzzlepiece.extension.fill")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(puzzle.level.badgeText)
                    .frame(width: 40, height: 40)
                    .background(puzzle.level.gradient, in: .rect(cornerRadius: 11, style: .continuous))
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 2) {
                    Text(puzzle.title)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(Color.primary)
                        .lineLimit(2)
                    if let teaser = puzzle.teaser {
                        Text(teaser)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineLimit(2)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                    HStack(spacing: 6) {
                        Text(puzzle.level.name).foregroundStyle(puzzle.level.colors[0])
                        if let category { Text(category.title).foregroundStyle(.secondary) }
                    }
                    .font(.caption2.weight(.semibold))
                }
                Spacer(minLength: 6)
                status(record)
            }
            .padding(.vertical, 8)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .combine)
        .accessibilityHint("Öffnet das Rätsel")
    }

    @ViewBuilder private func status(_ r: PuzzleRecord?) -> some View {
        if let r, r.isSolved {
            VStack(spacing: 2) {
                Image(systemName: "checkmark.seal.fill").foregroundStyle(Color.green)
                Text(r.points > 0 ? "+\(r.points)" : "gelöst").font(.caption2.monospacedDigit()).foregroundStyle(.secondary)
            }
            .accessibilityLabel(r.points > 0 ? "gelöst, \(r.points) Punkte" : "gelöst")
        } else if let r, r.revealed {
            VStack(spacing: 2) {
                Image(systemName: "eye").foregroundStyle(.secondary)
                Text("angesehen").font(.caption2).foregroundStyle(.secondary)
            }
            .accessibilityLabel("Lösung angesehen")
        } else if let r, r.hints > 0 {
            VStack(spacing: 2) {
                Image(systemName: "lightbulb").foregroundStyle(Color.orange)
                Text(r.hints == 1 ? "1 Tipp" : "\(r.hints) Tipps").font(.caption2).foregroundStyle(.secondary)
            }
            .accessibilityLabel("begonnen, \(r.hints == 1 ? "1 Tipp" : "\(r.hints) Tipps") geöffnet")
        } else {
            Text("+\(PuzzleScore.base(tier: puzzle.tier))")
                .font(.caption.weight(.semibold).monospacedDigit())
                .foregroundStyle(puzzle.level.colors[0])
                .accessibilityLabel("offen, \(PuzzleScore.base(tier: puzzle.tier)) Punkte")
        }
    }
}

/// After a puzzle: points, level, streak and the next one.
struct PuzzleCompletionView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let puzzle: PuzzleRef
    let info: PuzzleInfo?
    let gained: Int
    /// Drawn at random by level: the next one is drawn the same way.
    var random = false
    var onNext: (PuzzleRef) -> Void

    var body: some View {
        let lv = model.state.puzzleLevel
        let before = PuzzleLevel.of(points: lv.total - gained)
        let streak = model.puzzleStreak
        let next = random ? model.randomPuzzle(excluding: puzzle) : model.nextPuzzle(after: puzzle)
        VStack(spacing: 18) {
            ZStack {
                GoalRing(value: lv.share, tint: PuzzleStatsRow.tint, lineWidth: 12)
                VStack(spacing: 2) {
                    Text("\(lv.level)")
                        .font(.system(size: 40, weight: .bold, design: .rounded))
                        .contentTransition(.numericText())
                    Text("Level").font(.caption).foregroundStyle(.secondary)
                }
            }
            .frame(width: 140, height: 140)
            .padding(.top, 24)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Puzzle-Level \(lv.level)")

            VStack(spacing: 8) {
                LevelBadge(level: puzzle.level)
                Text(title).font(.title2.bold())
                Text(summary(lv: lv, levelUp: lv.level > before.level))
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
                    .fixedSize(horizontal: false, vertical: true)
            }

            HStack(spacing: 12) {
                StatPill(value: "+\(gained)", label: "Punkte", symbol: "bolt.fill", tint: puzzle.level.colors[0])
                StatPill(value: "\(streak)", label: streak == 1 ? "Tag in Folge" : "Tage in Folge", symbol: "flame.fill", tint: .orange)
            }

            Spacer(minLength: 0)

            GlassEffectContainer(spacing: 10) {
                VStack(spacing: 10) {
                    if let next {
                        Button {
                            onNext(next)
                        } label: {
                            Label(random ? "Noch ein Zufallsrätsel" : "Nächstes Rätsel", systemImage: random ? "dice" : "arrow.right")
                                .font(.headline)
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.glass)
                        .controlSize(.large)
                        .accessibilityHint(random ? PuzzleText.random(level: lv.level) : "\(next.title), \(next.level.name)")
                    }
                    Button {
                        dismiss()
                    } label: {
                        Text("Fertig").font(.headline).frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glassProminent)
                    .tint(puzzle.level.badgeColors[0])
                    .controlSize(.large)
                }
            }
            .padding(.horizontal)
            .padding(.bottom, 12)
        }
        .padding(.horizontal)
    }

    private var record: PuzzleRecord? { model.puzzleRecord(puzzle) }

    private var title: String {
        if info?.solved == true { return "Gelöst" }
        if record?.revealed == true { return "Lösung angesehen" }
        return "Noch offen"
    }

    private func summary(lv: PuzzleLevel, levelUp: Bool) -> String {
        let up = levelUp ? "Level \(lv.level) erreicht: \(lv.title). " : ""
        let rest = "Noch \(lv.missing) Punkte bis Level \(lv.level + 1)."
        if info?.solved == true {
            if gained > 0 {
                return up + ((record?.hints ?? 0) > 0 ? "Mit Tipp gelöst, das gibt die halbe Punktzahl. " : "Ohne Tipp gelöst, volle Punktzahl. ") + rest
            }
            if record?.revealed == true { return "Gelöst, nachdem du die Lösung gesehen hattest. Das zählt ohne Punkte und nicht für die Serie." }
            return "Wieder gelöst. Die Punkte gab es beim ersten Mal."
        }
        if record?.revealed == true {
            return "Lies die Lösung in Ruhe nach. Das Rätsel bringt jetzt keine Punkte mehr und zählt nicht für die Serie, du kannst es aber später noch selbst lösen."
        }
        return "Das Rätsel bleibt offen. Du kannst jederzeit weitermachen."
    }
}
