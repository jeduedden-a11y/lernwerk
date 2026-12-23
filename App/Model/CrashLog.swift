import Foundation
import MachO
import MetricKit

// MARK: trace of a crash

// The signal handler works with these alone. Inside a handler nothing may allocate, lock or run for the first time, so
// they are plain globals, filled once at launch.
private var traceFile: Int32 = -1
private var traceFrames: UnsafeMutablePointer<UnsafeMutableRawPointer?>?
private let traceDepth = 96
/// User addresses have at most 39 bits on iOS; the bits above can carry a pointer signature.
private let traceMask: UInt = 0x7F_FFFF_FFFF

/// Writes "!05" (the signal) and the call stack of the interrupted thread to the trace file. For a crash the handler
/// is gone after one use: the thread runs into the same instruction again and iOS ends the app and writes its own report.
private func writeTrace(_ number: Int32, _ info: UnsafeMutablePointer<siginfo_t>?, _ context: UnsafeMutableRawPointer?) {
    // SA_RESETHAND does not count for SIGILL and SIGTRAP: without this the thread would crash into the handler for ever
    if number != SIGUSR2 { signal(number, SIG_DFL) }
    guard traceFile >= 0, let frames = traceFrames else { return }
    var head: (UInt8, UInt8, UInt8, UInt8) = (33, UInt8(truncatingIfNeeded: 48 + (number / 10) % 10), UInt8(truncatingIfNeeded: 48 + number % 10), 10)
    withUnsafeBytes(of: &head) { _ = write(traceFile, $0.baseAddress, $0.count) }

    var pc: UInt = 0, link: UInt = 0, frame: UInt = 0
    if let state = context?.assumingMemoryBound(to: ucontext_t.self).pointee.uc_mcontext {
        #if arch(arm64)
        pc = UInt(state.pointee.__ss.__pc)
        link = UInt(state.pointee.__ss.__lr)
        frame = UInt(state.pointee.__ss.__fp)
        #elseif arch(x86_64)
        pc = UInt(state.pointee.__ss.__rip)
        frame = UInt(state.pointee.__ss.__rbp)
        #endif
    }
    #if arch(x86_64) || targetEnvironment(simulator)
    let mask = UInt.max
    #else
    let mask = traceMask
    #endif
    var count = 0
    if pc != 0 {
        frames[count] = UnsafeMutableRawPointer(bitPattern: pc & mask)
        count += 1
    }
    if link != 0 {
        frames[count] = UnsafeMutableRawPointer(bitPattern: link & mask)
        count += 1
    }
    // every frame starts with the address of the one before it, followed by the return address
    let top = UInt(bitPattern: pthread_get_stackaddr_np(pthread_self()))
    let bottom = top &- UInt(bitPattern: Int(pthread_get_stacksize_np(pthread_self())))
    while count < traceDepth, frame > bottom, frame &+ 16 <= top, frame & 7 == 0 {
        guard let cell = UnsafePointer<UInt>(bitPattern: frame) else { break }
        let back = cell[1] & mask
        if back == 0 { break }
        frames[count] = UnsafeMutableRawPointer(bitPattern: back)
        count += 1
        let next = cell[0] & mask
        if next <= frame { break }
        frame = next
    }
    backtrace_symbols_fd(frames, Int32(count), traceFile)
}

/// Remembers how the last run ended. The crash reports iOS keeps are hard to reach on the device, so the app writes
/// down its last steps and the place of a crash itself and adds the system's own report at a later start. Everything
/// stays on the device until it is shared by hand (Einstellungen › Letzter Absturz).
final class CrashLog: NSObject, MXMetricManagerSubscriber, @unchecked Sendable {
    static let shared = CrashLog()

    private static let activeKey = "crashLogActive"
    private static let folder = (FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
        ?? FileManager.default.temporaryDirectory).appendingPathComponent("Lernwerk", isDirectory: true)
    private static let trailURL = folder.appendingPathComponent("spur.txt")
    private static let exceptionURL = folder.appendingPathComponent("ausnahme.txt")
    private static let signalURL = folder.appendingPathComponent("signal.txt")
    private static let outputURL = folder.appendingPathComponent("fehlerausgabe.txt")
    private static let reportURL = folder.appendingPathComponent("absturz.txt")

    private let queue = DispatchQueue(label: "lernwerk.crashlog")
    private var trail: [String] = []
    private var isOn = false
    /// The last run ended while the app was in front.
    private(set) var endedUnexpectedly = false

    // the watch over the main thread: an app that hangs looks like a crash from outside
    private let watchQueue = DispatchQueue(label: "lernwerk.crashlog.watch")
    private var watch: DispatchSourceTimer?
    private var mainThread: pthread_t?
    private var missed = 0
    private var samples = 0

    /// Call once at launch, on the main thread. Off in the demo mode, whose runs are ended from outside.
    func start(demo: Bool) {
        guard !demo, !isOn else { return }
        isOn = true
        try? FileManager.default.createDirectory(at: Self.folder, withIntermediateDirectories: true)
        let defaults = UserDefaults.standard
        let trace = Self.lastTrace()
        if defaults.bool(forKey: Self.activeKey) || trace?.fatal == true {
            endedUnexpectedly = true
            var parts = ["Lernwerk \(Self.version), iOS \(ProcessInfo.processInfo.operatingSystemVersionString), \(Self.device)"]
            parts.append("Letzte Schritte:\n" + ((try? String(contentsOf: Self.trailURL, encoding: .utf8)) ?? "keine Spur"))
            if let exception = try? String(contentsOf: Self.exceptionURL, encoding: .utf8) { parts.append("Ausnahme:\n" + exception) }
            if let output = try? Data(contentsOf: Self.outputURL), !output.isEmpty {
                parts.append("Fehlerausgabe:\n" + String(decoding: output.suffix(4000), as: UTF8.self))
            }
            parts.append(trace.map { "Absturzstelle:\n" + $0.text } ?? "Absturzstelle: nicht festgehalten. Dann hat iOS die App von außen beendet, zum Beispiel wegen Speichermangel.")
            try? parts.joined(separator: "\n\n").write(to: Self.reportURL, atomically: true, encoding: .utf8)
        }
        defaults.set(false, forKey: Self.activeKey)
        for url in [Self.trailURL, Self.exceptionURL, Self.signalURL, Self.outputURL] { try? FileManager.default.removeItem(at: url) }
        NSSetUncaughtExceptionHandler { exception in
            let text = "\(exception.name.rawValue): \(exception.reason ?? "ohne Grund")\n" + exception.callStackSymbols.prefix(40).joined(separator: "\n")
            try? text.write(to: CrashLog.exceptionURL, atomically: true, encoding: .utf8)
        }
        mainThread = pthread_self()
        armTrace()
        MXMetricManager.shared.add(self)
        NotificationCenter.default.addObserver(forName: Notification.Name("UIApplicationDidReceiveMemoryWarningNotification"), object: nil, queue: nil) { [weak self] _ in
            self?.note("Speicherwarnung")
        }
        note("gestartet")
    }

    /// The app is in front (or no longer): ending in front without leaving it first is what a crash looks like.
    func setActive(_ active: Bool) {
        guard isOn else { return }
        UserDefaults.standard.set(active, forKey: Self.activeKey)
        if active { startWatch() } else { stopWatch() }
    }

    /// One step of the trail. Written at once, so it is there after a crash; the last 60 steps are kept.
    func note(_ text: String) {
        guard isOn else { return }
        let time = Date().formatted(date: .omitted, time: .standard)
        queue.sync {
            trail.append(time + "  " + text)
            if trail.count > 60 { trail.removeFirst(trail.count - 60) }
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

    /// The model as Apple numbers it, "iPhone17,1" for example.
    private static var device: String {
        var info = utsname()
        uname(&info)
        return withUnsafeBytes(of: &info.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
    }

    // MARK: place of the crash

    /// Opens the files a crash writes to and catches the signals a crash ends in.
    private func armTrace() {
        let file = open(Self.signalURL.path, O_WRONLY | O_CREAT | O_TRUNC, 0o644)
        guard file >= 0 else { return }
        // where the program lies in memory: with it the addresses of the app itself can be looked up
        let base = "Programm ab 0x" + String(UInt(bitPattern: _dyld_get_image_header(0)), radix: 16) + "\n"
        _ = Array(base.utf8).withUnsafeBytes { write(file, $0.baseAddress, $0.count) }
        traceFrames = .allocate(capacity: traceDepth)
        traceFrames?.initialize(repeating: nil, count: traceDepth)
        traceFile = file
        // Swift, SwiftUI and the graph behind it print the reason of an abort to the error output
        let output = open(Self.outputURL.path, O_WRONLY | O_CREAT | O_TRUNC | O_APPEND, 0o644)
        if output >= 0 {
            dup2(output, STDERR_FILENO)
            close(output)
        }
        // a stack of its own for the handler: after a stack overflow the usual one is full
        let size = 128 * 1024
        var stack = stack_t()
        stack.ss_sp = UnsafeMutableRawPointer.allocate(byteCount: size, alignment: 16)
        stack.ss_size = numericCast(size)
        stack.ss_flags = 0
        sigaltstack(&stack, nil)
        for number in [SIGTRAP, SIGABRT, SIGILL, SIGSEGV, SIGBUS, SIGFPE] { Self.arm(number, flags: SA_RESETHAND) }
        Self.arm(SIGUSR2, flags: SA_RESTART)
    }

    private static func arm(_ number: Int32, flags: Int32) {
        var action = sigaction()
        action.__sigaction_u.__sa_sigaction = writeTrace
        action.sa_flags = SA_SIGINFO | SA_ONSTACK | flags
        sigemptyset(&action.sa_mask)
        sigaction(number, &action, nil)
    }

    /// What the handler wrote in the last run; nil when it wrote nothing. A look at a hanging main thread is no crash.
    private static func lastTrace() -> (text: String, fatal: Bool)? {
        guard let file = try? FileHandle(forReadingFrom: signalURL) else { return nil }
        defer { try? file.close() }
        guard let data = try? file.read(upToCount: 65_536) else { return nil }
        let names: [Int32: String] = [
            SIGTRAP: "SIGTRAP, eine Laufzeitprüfung von Swift oder SwiftUI", SIGILL: "SIGILL, eine Laufzeitprüfung",
            SIGABRT: "SIGABRT, Abbruch durch eine Systembibliothek oder eine Ausnahme",
            SIGSEGV: "SIGSEGV, Zugriff auf fremden Speicher", SIGBUS: "SIGBUS, ungültiger Speicherzugriff oder Stapelüberlauf",
            SIGFPE: "SIGFPE, Rechenfehler", SIGUSR2: "Hauptthread antwortet nicht, er steht hier:",
        ]
        var fatal = false, found = false
        let lines = String(decoding: data, as: UTF8.self).split(separator: "\n").map { line -> String in
            guard line.hasPrefix("!"), let number = Int32(line.dropFirst()) else { return String(line) }
            found = true
            if number != SIGUSR2 { fatal = true }
            return names[number] ?? "Signal \(number)"
        }
        return found ? (text: lines.joined(separator: "\n"), fatal: fatal) : nil
    }

    // MARK: watch over the main thread

    private func startWatch() {
        guard watch == nil else { return }
        let timer = DispatchSource.makeTimerSource(queue: watchQueue)
        timer.schedule(deadline: .now() + 2, repeating: 2, leeway: .milliseconds(500))
        timer.setEventHandler { [weak self] in self?.look() }
        watchQueue.async { self.missed = 0 }
        timer.resume()
        watch = timer
    }

    private func stopWatch() {
        watch?.cancel()
        watch = nil
    }

    /// Every two seconds the main thread has to answer. After three questions in a row without an answer the trail says
    /// so and the call stack of the main thread is written down, three times per run at most.
    private func look() {
        missed += 1
        if missed == 3 {
            note("Hauptthread antwortet nicht")
            if samples < 3, let mainThread {
                samples += 1
                pthread_kill(mainThread, SIGUSR2)
            }
        }
        DispatchQueue.main.async { [weak self] in
            self?.watchQueue.async {
                guard let self else { return }
                if self.missed >= 3 { self.note("Hauptthread läuft wieder") }
                self.missed = 0
            }
        }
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

    #if DEBUG
    /// For the CI (-LWCrashTest YES, scripts/finish-probe.sh): a real crash, so the log can show that it catches one.
    func crashForTest() {
        note("Absturz zur Probe")
        let none: [Int] = []
        print(none[trail.count])
    }
    #endif
}
