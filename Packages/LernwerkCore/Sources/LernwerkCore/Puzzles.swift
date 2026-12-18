import Foundation

// Puzzles: riddles without a clock. They come over the air like the lessons (content/puzzles/), the runtime shows
// them with an answer field, hints and the full solution. Solved puzzles give points by their tier; the points make
// the puzzle level, and every day with at least one puzzle solved without looking at the solution keeps the puzzle
// streak alive. The records travel with the progress file to the other devices (ProgressSync.swift).

/// puzzles/index.json: the categories and the files with the puzzles, one per tier.
public struct PuzzleIndex: Codable, Sendable, Equatable {
    public var schema: Int
    public var categories: [PuzzleCategory]
    /// Paths below content/, e.g. "puzzles/leicht.json".
    public var files: [String]

    public init(schema: Int = 1, categories: [PuzzleCategory], files: [String]) {
        self.schema = schema
        self.categories = categories
        self.files = files
    }
}

public struct PuzzleCategory: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var title: String
    /// SF Symbol for the category.
    public var symbol: String
    public var blurb: String?

    public init(id: String, title: String, symbol: String, blurb: String? = nil) {
        self.id = id
        self.title = title
        self.symbol = symbol
        self.blurb = blurb
    }
}

/// One puzzle file. The app reads only what the lists need; task, answer, hints and solution are for the runtime.
public struct PuzzleFile: Codable, Sendable, Equatable {
    public var tier: Int
    public var puzzles: [PuzzleRef]

    public init(tier: Int, puzzles: [PuzzleRef]) {
        self.tier = tier
        self.puzzles = puzzles
    }
}

public struct PuzzleRef: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var title: String
    /// 1 Leicht, 2 Mittel, 3 Schwer, 4 Experte, 5 Meister.
    public var tier: Int
    public var category: String
    /// One line for the list, without giving anything away.
    public var teaser: String?
    /// Path of the file below content/, filled in when the index is read.
    public var file: String?

    public init(id: String, title: String, tier: Int, category: String, teaser: String? = nil, file: String? = nil) {
        self.id = id
        self.title = title
        self.tier = tier
        self.category = category
        self.teaser = teaser
        self.file = file
    }
}

/// One part a), b), c) of a puzzle in several parts (Meister): hints opened, its solution shown, solved.
public struct PuzzlePart: Codable, Hashable, Sendable {
    public var hints: Int
    public var revealed: Bool
    public var solved: Bool

    public init(hints: Int = 0, revealed: Bool = false, solved: Bool = false) {
        self.hints = hints
        self.revealed = revealed
        self.solved = solved
    }

    enum CodingKeys: String, CodingKey { case hints, revealed, solved }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        hints = (try? c.decode(Int.self, forKey: .hints)) ?? 0
        revealed = (try? c.decode(Bool.self, forKey: .revealed)) ?? false
        solved = (try? c.decode(Bool.self, forKey: .solved)) ?? false
    }

    /// Share of the part's points: solved alone 1, with a hint 0.5, after its solution was shown nothing.
    public var share: Double { solved && !revealed ? (hints > 0 ? 0.5 : 1) : 0 }

    /// Two reports of the same part: hints and a shown solution only add up.
    public static func merged(_ a: [PuzzlePart]?, _ b: [PuzzlePart]?) -> [PuzzlePart]? {
        guard let a, !a.isEmpty else { return b }
        guard let b, !b.isEmpty else { return a }
        return (0..<max(a.count, b.count)).map { i in
            let x = i < a.count ? a[i] : PuzzlePart(), y = i < b.count ? b[i] : PuzzlePart()
            return PuzzlePart(hints: max(x.hints, y.hints), revealed: x.revealed || y.revealed, solved: x.solved || y.solved)
        }
    }
}

/// What the runtime reports about the puzzle on screen: after a hint, after the solution was shown, after solving.
/// hints counts the hints opened in this attempt, including those shown again from earlier attempts. A puzzle in
/// several parts also sends its parts; it counts as solved once every part is through and at least one was solved
/// without its solution, and its points are shared out over the parts.
public struct PuzzleInfo: Codable, Sendable, Equatable {
    public var id: String
    public var solved: Bool
    public var hints: Int
    public var revealed: Bool
    public var attempts: Int
    public var parts: [PuzzlePart]?

    public init(id: String, solved: Bool, hints: Int, revealed: Bool, attempts: Int, parts: [PuzzlePart]? = nil) {
        self.id = id
        self.solved = solved
        self.hints = hints
        self.revealed = revealed
        self.attempts = attempts
        self.parts = parts
    }

    enum CodingKeys: String, CodingKey { case id, solved, hints, revealed, attempts, parts }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        solved = (try? c.decode(Bool.self, forKey: .solved)) ?? false
        hints = (try? c.decode(Int.self, forKey: .hints)) ?? 0
        revealed = (try? c.decode(Bool.self, forKey: .revealed)) ?? false
        attempts = (try? c.decode(Int.self, forKey: .attempts)) ?? 0
        parts = try? c.decodeIfPresent([PuzzlePart].self, forKey: .parts)
    }
}

/// The learner's state of one puzzle.
public struct PuzzleRecord: Codable, Hashable, Sendable {
    public var tier: Int
    /// First time the right answer was entered.
    public var solvedAt: Date?
    /// Calendar day of solvedAt (yyyy-MM-dd), for the streak.
    public var solvedDay: String?
    /// Points of the first solve; nothing more comes from solving it again.
    public var points: Int = 0
    /// Most hints opened before the puzzle was solved.
    public var hints: Int = 0
    /// The solution was shown before the puzzle was solved: solving it afterwards brings no points.
    public var revealed: Bool = false
    /// Answers checked in the attempt that solved it.
    public var attempts: Int = 0
    /// A puzzle in several parts: what happened to each part so far, so a new start keeps hints and shown solutions.
    public var parts: [PuzzlePart]?
    public var updatedAt: Date

    public init(tier: Int, updatedAt: Date = Date()) {
        self.tier = tier
        self.updatedAt = updatedAt
    }

    public var isSolved: Bool { solvedAt != nil }
    /// Solved by oneself: the solution was not shown first. Only these count for the streak.
    public var solvedOwn: Bool { solvedAt != nil && points > 0 }

    enum CodingKeys: String, CodingKey { case tier, solvedAt, solvedDay, points, hints, revealed, attempts, parts, updatedAt }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        tier = (try? c.decode(Int.self, forKey: .tier)) ?? 1
        solvedAt = try? c.decodeIfPresent(Date.self, forKey: .solvedAt)
        solvedDay = try? c.decodeIfPresent(String.self, forKey: .solvedDay)
        points = (try? c.decode(Int.self, forKey: .points)) ?? 0
        hints = (try? c.decode(Int.self, forKey: .hints)) ?? 0
        revealed = (try? c.decode(Bool.self, forKey: .revealed)) ?? false
        attempts = (try? c.decode(Int.self, forKey: .attempts)) ?? 0
        parts = try? c.decodeIfPresent([PuzzlePart].self, forKey: .parts)
        updatedAt = (try? c.decode(Date.self, forKey: .updatedAt)) ?? .distantPast
    }

    /// Two devices: the earlier solve stands with its points; before that, hints and a shown solution add up.
    public static func merged(_ a: PuzzleRecord, _ b: PuzzleRecord) -> PuzzleRecord {
        switch (a.solvedAt, b.solvedAt) {
        case let (x?, y?):
            if x != y { return x < y ? a : b }
            return a.points >= b.points ? a : b
        case (_?, nil): return a
        case (nil, _?): return b
        case (nil, nil):
            var r = a.updatedAt >= b.updatedAt ? a : b
            r.hints = max(a.hints, b.hints)
            r.revealed = a.revealed || b.revealed
            r.parts = PuzzlePart.merged(a.parts, b.parts)
            r.updatedAt = max(a.updatedAt, b.updatedAt)
            return r
        }
    }
}

public enum PuzzleScore {
    public static let tierNames = ["Leicht", "Mittel", "Schwer", "Experte", "Meister"]
    public static let maxTier = 5

    public static func clamp(_ tier: Int) -> Int { max(1, min(maxTier, tier)) }

    public static func tierName(_ tier: Int) -> String { tierNames[clamp(tier) - 1] }

    /// Points of a tier: 10, 20, 40, 80, 160.
    public static func base(tier: Int) -> Int { 10 << (clamp(tier) - 1) }

    /// With a hint half the points, after the solution was shown none.
    public static func points(tier: Int, hints: Int, revealed: Bool) -> Int {
        if revealed { return 0 }
        return hints > 0 ? base(tier: tier) / 2 : base(tier: tier)
    }

    /// A puzzle in several parts: every part carries the same share of the points, by what happened to it.
    public static func points(tier: Int, parts: [PuzzlePart]) -> Int {
        guard !parts.isEmpty else { return 0 }
        let share = parts.reduce(0) { $0 + $1.share } / Double(parts.count)
        return Int((Double(base(tier: tier)) * share).rounded())
    }
}

/// The puzzle level from all points: the first step takes 50 points, every further one 25 more than the one before.
public struct PuzzleLevel: Equatable, Sendable {
    public var level: Int
    public var total: Int
    /// Points since the current level began, and how many the next one needs.
    public var into: Int
    public var needed: Int

    public static func step(_ level: Int) -> Int { 50 + 25 * (max(1, level) - 1) }

    public static func of(points: Int) -> PuzzleLevel {
        var level = 1
        var rest = max(0, points)
        while rest >= step(level) {
            rest -= step(level)
            level += 1
        }
        return PuzzleLevel(level: level, total: max(0, points), into: rest, needed: step(level))
    }

    /// Points from the start of a level (level 1 starts at 0).
    public static func threshold(_ level: Int) -> Int { (1..<max(1, level)).reduce(0) { $0 + step($1) } }

    public var share: Double { needed == 0 ? 0 : Double(into) / Double(needed) }
    public var missing: Int { needed - into }

    public static let titles = ["Neuling", "Grübler", "Tüftler", "Knobler", "Denker", "Kombinierer", "Stratege", "Analytiker",
                                "Logiker", "Meisterdenker", "Großmeister"]
    public var title: String { Self.titles[min(level, Self.titles.count) - 1] }
}

/// A random puzzle that fits the puzzle level: levels 1 to 3 mostly Leicht, 4 to 6 Mittel, 7 to 9 Schwer, 10 to 12
/// Experte, from 13 on Meister, and now and then one tier lighter or harder. Only open puzzles count (not solved,
/// solution not shown).
public enum PuzzlePick {
    /// The tier that fits a puzzle level.
    public static func tier(level: Int) -> Int { min(PuzzleScore.maxTier, (max(1, level) - 1) / 3 + 1) }

    /// Shares of the five tiers: the fitting tier 70 percent, one harder 20, one lighter 10. At the edges the share of
    /// the missing neighbour goes to the fitting tier.
    public static func weights(level: Int) -> [Double] {
        let top = PuzzleScore.maxTier
        let home = tier(level: level)
        var w = [Double](repeating: 0, count: top)
        w[home - 1] = 0.7
        if home < top { w[home] = 0.2 } else { w[home - 1] += 0.2 }
        if home > 1 { w[home - 2] = 0.1 } else { w[home - 1] += 0.1 }
        return w
    }

    public static func isOpen(_ record: PuzzleRecord?) -> Bool {
        guard let record else { return true }
        return !record.isSolved && !record.revealed
    }

    /// First a tier by the shares (tiers without an open puzzle drop out, the others keep their proportion), then a
    /// puzzle of that tier, each equally likely. If only tiers far from the level have open puzzles, the nearest one.
    /// Nil when no puzzle is open.
    public static func random<G: RandomNumberGenerator>(from puzzles: [PuzzleRef], records: [String: PuzzleRecord], level: Int,
                                                        excluding: String? = nil, using rng: inout G) -> PuzzleRef? {
        let open = puzzles.filter { $0.id != excluding && isOpen(records[$0.id]) }
        guard !open.isEmpty else { return nil }
        let top = PuzzleScore.maxTier
        let byTier = Dictionary(grouping: open) { PuzzleScore.clamp($0.tier) }
        var w = weights(level: level)
        for t in 1...top where byTier[t] == nil { w[t - 1] = 0 }
        let sum = w.reduce(0, +)
        let home = tier(level: level)
        var pick: Int
        if sum > 0 {
            pick = (1...top).last { w[$0 - 1] > 0 } ?? home
            var x = Double.random(in: 0..<sum, using: &rng)
            for t in 1...top where w[t - 1] > 0 {
                if x < w[t - 1] { pick = t; break }
                x -= w[t - 1]
            }
        } else {
            pick = byTier.keys.min { (abs($0 - home), $0) < (abs($1 - home), $1) } ?? home
        }
        return (byTier[pick] ?? open).randomElement(using: &rng)
    }
}

extension LearnerState {
    /// All points from puzzles.
    public var puzzlePoints: Int { puzzles.values.reduce(0) { $0 + $1.points } }

    public var puzzleLevel: PuzzleLevel { PuzzleLevel.of(points: puzzlePoints) }

    public var puzzlesSolved: Int { puzzles.values.filter(\.isSolved).count }

    /// Days with at least one puzzle solved without the solution.
    public var puzzleDays: Set<String> { Set(puzzles.values.filter(\.solvedOwn).compactMap(\.solvedDay)) }

    /// Days in a row with a solved puzzle; today counts once one is solved, until then the streak of yesterday holds.
    public func puzzleStreak(now: Date = Date(), calendar: Calendar = .current) -> Int {
        let days = puzzleDays
        var count = 0
        var day = calendar.startOfDay(for: now)
        if !days.contains(DayKey.key(for: day, calendar: calendar)) {
            day = calendar.date(byAdding: .day, value: -1, to: day) ?? day
        }
        while days.contains(DayKey.key(for: day, calendar: calendar)) {
            count += 1
            guard let prev = calendar.date(byAdding: .day, value: -1, to: day) else { break }
            day = prev
        }
        return count
    }

    /// The longest streak so far.
    public func bestPuzzleStreak(calendar: Calendar = .current) -> Int {
        let dates = puzzleDays.compactMap { DayKey.date($0, calendar: calendar) }.map { calendar.startOfDay(for: $0) }.sorted()
        var best = 0, run = 0
        var last: Date?
        for d in dates {
            if let last, let next = calendar.date(byAdding: .day, value: 1, to: last), calendar.isDate(next, inSameDayAs: d) {
                run += 1
            } else {
                run = 1
            }
            best = max(best, run)
            last = d
        }
        return best
    }

    public func puzzleSolvedToday(now: Date = Date(), calendar: Calendar = .current) -> Bool {
        puzzleDays.contains(DayKey.key(for: now, calendar: calendar))
    }

    /// Takes a report of the runtime in. Returns the points this report brought (only at the first solve).
    /// It can run any number of times with the same report: a solved puzzle stays as it is.
    @discardableResult
    public mutating func recordPuzzle(_ info: PuzzleInfo, tier: Int, now: Date = Date(), calendar: Calendar = .current) -> Int {
        var r = puzzles[info.id] ?? PuzzleRecord(tier: tier, updatedAt: now)
        guard !r.isSolved else { return 0 }
        r.tier = PuzzleScore.clamp(tier)
        r.hints = max(r.hints, info.hints)
        r.parts = PuzzlePart.merged(r.parts, info.parts)
        r.revealed = r.revealed || info.revealed
        r.updatedAt = now
        var gained = 0
        if info.solved {
            r.solvedAt = now
            r.solvedDay = DayKey.key(for: now, calendar: calendar)
            r.attempts = info.attempts
            if let parts = r.parts, !parts.isEmpty {
                // a puzzle in parts: a part whose solution was shown earlier gives nothing, even when solved now
                r.points = r.revealed ? 0 : PuzzleScore.points(tier: r.tier, parts: parts)
            } else {
                r.points = PuzzleScore.points(tier: r.tier, hints: r.hints, revealed: r.revealed)
            }
            gained = r.points
        }
        puzzles[info.id] = r
        return gained
    }
}
