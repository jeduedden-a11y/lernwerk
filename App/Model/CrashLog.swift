import Foundation
import MetricKit

/// Remembers how the last run ended. The crash reports iOS keeps are hard to reach on the device, so the app writes
/// down its last steps itself and adds the system's own report at a later start. Everything stays on the device until
/// it is shared by hand (Einstellungen › Letzter Absturz).
final class CrashLog: NSObject, MXMetricManagerSubscriber, @unchecked Sendable {
    static let shared = CrashLog()

    private static let activeKey = "crashLogActive"
    private static let folder = (FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
        ?? FileManager.default.temporaryDirectory).appendingPathComponent("Lernwerk", isDirectory: true)
    private static let trailURL = folder.appendingPathComponent("spur.txt")
    private static let exceptionURL = folder.appendingPathComponent("ausnahme.txt")
    private static let reportURL = folder.appendingPathComponent("absturz.txt")

    private let queue = DispatchQueue(label: "lernwerk.crashlog")
    private var trail: [String] = []
    private var isOn = false
    /// The last run ended while the app was in front.
    private(set) var endedUnexpectedly = false

    /// Call once at launch. Off in the demo mode, whose runs are ended from outside.
    func start(demo: Bool) {
        guard !demo, !isOn else { return }
        isOn = true
        try? FileManager.default.createDirectory(at: Self.folder, withIntermediateDirectories: true)
        let defaults = UserDefaults.standard
        if defaults.bool(forKey: Self.activeKey) {
            endedUnexpectedly = true
            let steps = (try? String(contentsOf: Self.trailURL, encoding: .utf8)) ?? "keine Spur"
            let exception = (try? String(contentsOf: Self.exceptionURL, encoding: .utf8)).map { "\n\nAusnahme:\n" + $0 } ?? ""
            let text = "Lernwerk \(Self.version), iOS \(ProcessInfo.processInfo.operatingSystemVersionString)\n\nLetzte Schritte:\n" + steps + exception
            try? text.write(to: Self.reportURL, atomically: true, encoding: .utf8)
        }
        defaults.set(false, forKey: Self.activeKey)
        try? FileManager.default.removeItem(at: Self.trailURL)
        try? FileManager.default.removeItem(at: Self.exceptionURL)
        NSSetUncaughtExceptionHandler { exception in
            let text = "\(exception.name.rawValue): \(exception.reason ?? "ohne Grund")\n" + exception.callStackSymbols.prefix(40).joined(separator: "\n")
            try? text.write(to: CrashLog.exceptionURL, atomically: true, encoding: .utf8)
        }
        MXMetricManager.shared.add(self)
        note("gestartet")
    }

    /// The app is in front (or no longer): ending in front without leaving it first is what a crash looks like.
    func setActive(_ active: Bool) {
        guard isOn else { return }
        UserDefaults.standard.set(active, forKey: Self.activeKey)
    }

    /// One step of the trail. Written at once, so it is there after a crash; the last 40 steps are kept.
    func note(_ text: String) {
        guard isOn else { return }
        let time = Date().formatted(date: .omitted, time: .standard)
        queue.sync {
            trail.append(time + "  " + text)
            if trail.count > 40 { trail.removeFirst(trail.count - 40) }
            try? trail.joined(separator: "\n").write(to: Self.trailURL, atomically: true, encoding: .utf8)
        }
    }

    /// The report of the last crash, if there is one.
    var report: String? { try? String(contentsOf: Self.reportURL, encoding: .utf8) }

    func clear() {
        endedUnexpectedly = false
        try? FileManager.default.removeItem(at: Self.reportURL)
    }

    private static var version: String {
        let info = Bundle.main.infoDictionary
        return "\(info?["CFBundleShortVersionString"] as? String ?? "?") (\(info?["CFBundleVersion"] as? String ?? "?"))"
    }

    // MARK: MXMetricManagerSubscriber

    /// iOS hands over its own report at the next start or some hours later, on a queue of its own.
    func didReceive(_ payloads: [MXDiagnosticPayload]) {
        for crash in payloads.flatMap({ $0.crashDiagnostics ?? [] }) {
            var lines = ["Bericht von iOS:"]
            if let reason = crash.exceptionReason?.composedMessage { lines.append(reason) }
            if let reason = crash.terminationReason { lines.append(reason) }
            lines.append("Ausnahmetyp \(crash.exceptionType?.stringValue ?? "?"), Code \(crash.exceptionCode?.stringValue ?? "?"), Signal \(crash.signal?.stringValue ?? "?")")
            lines.append(String(decoding: crash.callStackTree.jsonRepresentation().prefix(60_000), as: UTF8.self))
            queue.sync {
                let old = (try? String(contentsOf: Self.reportURL, encoding: .utf8)).map { $0 + "\n\n" } ?? ""
                try? (old + lines.joined(separator: "\n")).write(to: Self.reportURL, atomically: true, encoding: .utf8)
            }
        }
    }
}
