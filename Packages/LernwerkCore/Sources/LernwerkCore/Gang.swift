import Foundation

/// A guided proof (step type "gang") as the learner left it, kept per step id: those ids are unique in the whole app.
/// The runtime posts one at the end of every run; the course map (Satz-Netz) shows it as the status of the proof's
/// node, and it travels to the other devices with the progress, so the next run starts in the right pass there too.
public struct GangRecord: Codable, Hashable, Sendable {
    /// "wackelt" (led to the end) or "sicher" (written on paper with every criterion ticked): the latest run.
    public var status: String
    /// The best run so far.
    public var best: String
    /// The pass of the latest run and the pass the next run starts in: 1 Wahl, 2 Frage, 3 Papier.
    public var durchgang: Int
    public var next: Int
    public var lessonId: String?
    public var knoten: String?
    public var at: Date

    public static let rank: [String: Int] = ["offen": 0, "wackelt": 1, "sicher": 2]

    public init(status: String, best: String, durchgang: Int, next: Int, lessonId: String?, knoten: String?, at: Date) {
        self.status = status
        self.best = best
        self.durchgang = durchgang
        self.next = next
        self.lessonId = lessonId
        self.knoten = knoten
        self.at = at
    }

    /// The newer run decides status and passes; the best status is never lost.
    public static func merged(_ a: GangRecord, _ b: GangRecord) -> GangRecord {
        var r = a.at >= b.at ? a : b
        r.best = (rank[a.best] ?? 0) >= (rank[b.best] ?? 0) ? a.best : b.best
        return r
    }

    /// For LW.start: { status, best, durchgang, next, at } with the time in milliseconds, as the runtime keeps it.
    public var json: [String: Any] {
        ["status": status, "best": best, "durchgang": durchgang, "next": next, "at": (at.timeIntervalSince1970 * 1000).rounded()]
    }
}

/// What the runtime posts as { type: "gang", lessonId, stepId, knoten, durchgang, status, next, best, at }.
public struct GangOutcome: Sendable, Equatable {
    public var stepId: String
    public var lessonId: String?
    public var knoten: String?
    public var status: String
    public var best: String
    public var durchgang: Int
    public var next: Int
    public var at: Date

    public init(stepId: String, lessonId: String?, knoten: String?, status: String, best: String, durchgang: Int, next: Int, at: Date) {
        self.stepId = stepId
        self.lessonId = lessonId
        self.knoten = knoten
        self.status = status
        self.best = best
        self.durchgang = durchgang
        self.next = next
        self.at = at
    }

    static func parse(_ dict: [String: Any]) -> GangOutcome? {
        guard let step = dict["stepId"] as? String, !step.isEmpty,
              let status = dict["status"] as? String, GangRecord.rank[status] != nil else { return nil }
        let clamp = { (v: Any?) -> Int in max(1, min(3, (v as? NSNumber)?.intValue ?? 1)) }
        let best = (dict["best"] as? String).flatMap { GangRecord.rank[$0] != nil ? $0 : nil } ?? status
        let ms = (dict["at"] as? NSNumber)?.doubleValue
        return GangOutcome(stepId: step, lessonId: dict["lessonId"] as? String, knoten: dict["knoten"] as? String,
                           status: status, best: best, durchgang: clamp(dict["durchgang"]), next: clamp(dict["next"] ?? dict["durchgang"]),
                           at: ms.map { Date(timeIntervalSince1970: $0 / 1000) } ?? Date())
    }
}

extension LearnerState {
    /// Keeps the outcome of a guided proof; the best status of earlier runs stays.
    public mutating func noteGang(_ g: GangOutcome) {
        let record = GangRecord(status: g.status, best: g.best, durchgang: g.durchgang, next: g.next,
                                lessonId: g.lessonId, knoten: g.knoten, at: g.at)
        gangs[g.stepId] = gangs[g.stepId].map { GangRecord.merged($0, record) } ?? record
    }

    /// The guided proofs for LW.start ("gangs"), keyed by step id.
    public var gangJSON: [String: Any] {
        var out: [String: Any] = [:]
        for (id, g) in gangs { out[id] = g.json }
        return out
    }
}
