import Foundation

fileprivate extension String {
    var trimmed: String { trimmingCharacters(in: .whitespacesAndNewlines) }
    var nilIfEmpty: String? { let t = trimmed; return t.isEmpty ? nil : t }
}

// The essay workshop: topics from content/essays/index.json, essays written on paper and photographed, their way to
// the vault (Tagwerk Bridge 1.6, feature "essays"), and the feedback that comes back with the copy of the vault.

// MARK: topics

public struct EssayCriterion: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var title: String
    public var about: String
}

/// What is written: the whole essay or one part of it.
public struct EssayPart: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var title: String
    public var symbol: String
    /// Nil for the whole essay, whose time belongs to the format.
    public var minutes: Int?
    public var words: String?
    public var criteria: [String]
    public var tips: [String]
    /// The part needs a thesis to work with; the topic gives one.
    public var needsThesis: Bool?
}

public struct EssayFormat: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var title: String
    public var lang: String
    public var symbol: String
    public var minutes: Int
    public var words: String
    public var task: String
    public var about: String
}

public struct EssayPrompt: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var format: String
    public var lang: String
    public var area: String
    public var title: String
    public var text: String
    public var thesis: String
    public var think: [String]
    public var terms: [String]
}

public struct EssayIndex: Codable, Sendable, Equatable {
    public var schema: Int
    public var criteria: [EssayCriterion]
    public var parts: [EssayPart]
    public var formats: [EssayFormat]
    public var prompts: [EssayPrompt]

    public func prompt(_ id: String?) -> EssayPrompt? { id.flatMap { id in prompts.first { $0.id == id } } }
    public func part(_ id: String) -> EssayPart? { parts.first { $0.id == id } }
    public func format(_ id: String) -> EssayFormat? { formats.first { $0.id == id } }
    public func criterion(_ id: String) -> EssayCriterion? { criteria.first { $0.id == id } }

    public func minutes(format: String, part: String) -> Int? { self.part(part)?.minutes ?? self.format(format)?.minutes }
    public func words(format: String, part: String) -> String? { self.part(part)?.words ?? self.format(format)?.words }

    /// The task as it goes into the note, Markdown.
    public func task(_ prompt: EssayPrompt, part: EssayPart) -> String {
        var lines = [prompt.format == "tara" ? "“\(prompt.text)”" : prompt.text]
        if part.id == "ganz" {
            if let task = format(prompt.format)?.task { lines.append(task) }
        } else {
            lines.append("Geübter Teil: \(part.title)")
            if part.needsThesis == true { lines.append("Vorgegebene These: \(prompt.thesis)") }
        }
        return lines.joined(separator: "\n\n")
    }
}

// MARK: essays on this device

/// An essay being written: the clock runs from `startedAt`, also while the app is closed.
public struct EssayDraft: Codable, Hashable, Sendable, Identifiable {
    /// One draft at a time; the id only tells two sheets apart.
    public var id: String { "\(title)|\(format)|\(part)" }

    public var promptId: String?
    public var format: String
    public var part: String
    public var lang: String
    public var title: String
    /// The task as Markdown.
    public var task: String
    public var minutes: Int?
    public var startedAt: Date?

    public init(promptId: String?, format: String, part: String, lang: String, title: String, task: String, minutes: Int?, startedAt: Date?) {
        self.promptId = promptId
        self.format = format
        self.part = part
        self.lang = lang
        self.title = title
        self.task = task
        self.minutes = minutes
        self.startedAt = startedAt
    }

    /// Seconds left; negative once the time is up, nil without a clock.
    public func remaining(now: Date) -> Int? {
        guard let minutes, let startedAt else { return nil }
        return Int((Double(minutes * 60) - now.timeIntervalSince(startedAt)).rounded())
    }

    /// Minutes written so far, nil for a text that was not written against the clock (or left open for a day).
    public func minutesWritten(now: Date) -> Int? {
        guard let startedAt else { return nil }
        let m = Int((now.timeIntervalSince(startedAt) / 60).rounded())
        return m >= 0 && m <= 300 ? m : nil
    }
}

/// An essay handed in. The photos lie beside the state as files, page 1 to `pages`.
public struct EssaySubmission: Codable, Hashable, Sendable, Identifiable {
    public var id: String
    public var draft: EssayDraft
    public var createdAt: Date
    public var minutes: Int?
    public var pages: Int
    public var note: String
    /// Pages that already reached the data repo.
    public var sentPages: Int
    public var sent: Bool

    public init(id: String = UUID().uuidString.lowercased(), draft: EssayDraft, createdAt: Date, minutes: Int?, pages: Int, note: String) {
        self.id = id
        self.draft = draft
        self.createdAt = createdAt
        self.minutes = minutes
        self.pages = pages
        self.note = note
        sentPages = 0
        sent = false
    }
}

// MARK: to the vault

public enum EssayBridge {
    public static let feature = "essays"
    /// GitHub returns files up to 1 MB; base64 inside the sealed envelope, itself base64, leaves this much for a photo.
    public static let maxPageBytes = 520_000
    public static let maxPages = 30

    private static func event(_ type: String, _ fields: [String: Any], now: Date) -> OutgoingEvent {
        let id = UUID().uuidString.lowercased()
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var all = fields
        all["id"] = id
        all["ts"] = f.string(from: now)
        all["type"] = type
        let data = (try? JSONSerialization.data(withJSONObject: all, options: [.sortedKeys])) ?? Data("{}".utf8)
        return OutgoingEvent(id: id, createdAt: now, json: data, requiredFeature: feature)
    }

    public static func pageEvent(essayId: String, page: Int, jpeg: Data, now: Date = Date()) -> OutgoingEvent {
        event("essay.page", ["essayId": essayId, "page": page, "image": jpeg.base64EncodedString()], now: now)
    }

    public static func submitEvent(_ s: EssaySubmission, now: Date = Date()) -> OutgoingEvent {
        var f: [String: Any] = [
            "essayId": s.id, "date": DayKey.key(for: s.createdAt), "title": String(s.draft.title.prefix(200)),
            "prompt": String(s.draft.task.prefix(15_000)), "format": s.draft.format, "part": s.draft.part,
            "lang": s.draft.lang, "pages": s.pages,
        ]
        if let v = s.draft.promptId { f["promptId"] = v }
        if let v = s.minutes { f["minutes"] = v }
        if let v = s.note.nilIfEmpty { f["note"] = String(v.prefix(4000)) }
        return event("essay.submit", f, now: now)
    }
}

// MARK: back from the vault

/// The note of an essay in the vault. `status: bewertet` and points (punkte_argument: 3) mark a graded one.
public struct EssayNote: Hashable, Sendable, Identifiable {
    public static let folder = "Essays"
    public static let profilePath = "Essays/Schwachstellen.md"
    public static let maxPoints = 5

    public var essayId: String
    public var path: String
    public var title: String
    public var date: String
    public var format: String
    public var part: String
    public var lang: String
    public var promptId: String?
    public var graded: Bool
    /// Points by criterion id, 0 to 5. A part is graded only on what it can show.
    public var points: [String: Int]
    public var strength: String?
    public var nextStep: String?
    /// Feedback first, then the transcript; the task and the photos are shown by the app itself.
    public var body: String

    public var id: String { essayId }

    public var average: Double? {
        points.isEmpty ? nil : Double(points.values.reduce(0, +)) / Double(points.count)
    }

    public init?(path: String, markdown: String, criteria: [String]) {
        let parts = WikiText.split(markdown)
        let fm = FrontMatter(parts.frontmatter)
        guard fm.string("type") == "essay", let id = fm.string("essay") else { return nil }
        essayId = id
        self.path = path
        title = fm.string("title") ?? WikiText.title(path)
        date = fm.string("created") ?? ""
        format = fm.string("format") ?? ""
        part = fm.string("teil") ?? "ganz"
        lang = fm.string("sprache") ?? "de"
        promptId = fm.string("thema")
        graded = fm.string("status") == "bewertet"
        var p: [String: Int] = [:]
        for c in criteria {
            if let v = fm.string("punkte_" + c).flatMap({ Int($0) }) { p[c] = max(0, min(Self.maxPoints, v)) }
        }
        points = p
        strength = fm.string("staerke")
        nextStep = fm.string("naechster_schritt")
        body = Self.feedback(parts.body)
    }

    static func feedback(_ body: String) -> String {
        let text = body.replacingOccurrences(of: "\r\n", with: "\n")
        var sections: [(title: String, text: String)] = []
        for line in text.components(separatedBy: "\n") {
            if line.hasPrefix("## ") {
                sections.append((String(line.dropFirst(3)).trimmed, line))
            } else if !sections.isEmpty {
                sections[sections.count - 1].text += "\n" + line
            }
        }
        func content(_ s: (title: String, text: String)) -> Bool { s.text.contains("\n") && !s.text.drop(while: { $0 != "\n" }).allSatisfy(\.isWhitespace) }
        let hidden: Set<String> = ["Aufgabe", "Fotos", "Bemerkung"]
        let shown = sections.filter { !hidden.contains($0.title) && content($0) }
        let ordered = shown.filter { $0.title != "Abschrift" } + shown.filter { $0.title == "Abschrift" }
        return ordered.map { $0.text.trimmed }.joined(separator: "\n\n")
    }
}

/// Essays/Schwachstellen.md: what to work on next, kept up to date with every evaluation.
public struct EssayProfile: Hashable, Sendable {
    /// Criterion ids, the most urgent first.
    public var focus: [String]
    public var hint: String?
    /// The part to practise next.
    public var part: String?
    /// Ids of topics that fit.
    public var prompts: [String]
    public var updated: String?

    public init?(markdown: String) {
        let fm = FrontMatter(WikiText.split(markdown).frontmatter)
        guard fm.string("type") == "essayprofil" else { return nil }
        focus = fm.list("schwerpunkte")
        hint = fm.string("hinweis")
        part = fm.string("uebung")
        prompts = fm.list("themen")
        updated = fm.string("updated")
        // before the first evaluation the note says nothing yet
        if focus.isEmpty && hint == nil && prompts.isEmpty { return nil }
    }
}

public enum EssayStats {
    /// Mean points per criterion over the latest `limit` graded essays that show it.
    public static func averages(_ notes: [EssayNote], criteria: [String], limit: Int = 5) -> [String: Double] {
        let latest = notes.filter(\.graded).sorted { $0.date > $1.date }
        var out: [String: Double] = [:]
        for c in criteria {
            let values = latest.compactMap { $0.points[c] }.prefix(limit)
            if !values.isEmpty { out[c] = Double(values.reduce(0, +)) / Double(values.count) }
        }
        return out
    }
}
