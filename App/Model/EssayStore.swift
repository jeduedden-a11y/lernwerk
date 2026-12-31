import Foundation
import Observation
import UIKit
import LernwerkCore

struct EssayState: Codable {
    var submissions: [EssaySubmission] = []
    var draft: EssayDraft?
    /// Essays whose feedback has been opened.
    var seen: Set<String> = []
}

/// An essay of the list: handed in on this device, known from the vault, or both.
struct EssayItem: Identifiable, Hashable {
    enum Stage: Hashable { case waiting, onTheWay, inVault, graded }

    var id: String
    var submission: EssaySubmission?
    var note: EssayNote?

    var title: String { note?.title ?? submission?.draft.title ?? "Essay" }
    var day: String { note?.date ?? submission.map { DayKey.key(for: $0.createdAt) } ?? "" }
    var part: String { note?.part ?? submission?.draft.part ?? "ganz" }
    var format: String { note?.format ?? submission?.draft.format ?? "" }
    var promptId: String? { submission?.draft.promptId ?? note?.promptId }

    var stage: Stage {
        if let note { return note.graded ? .graded : .inVault }
        return submission?.sent == true ? .onTheWay : .waiting
    }

    var stageText: String {
        switch stage {
        case .waiting:
            guard let s = submission, s.sentPages > 0 else { return "Wartet aufs Senden" }
            return "\(s.sentPages) von \(s.pages) Seiten gesendet"
        case .onTheWay: return "Unterwegs in den Vault"
        case .inVault: return "Im Vault, wartet auf Feedback"
        case .graded: return "Feedback ist da"
        }
    }

    var symbol: String {
        switch stage {
        case .waiting: return "tray.and.arrow.up"
        case .onTheWay: return "paperplane.fill"
        case .inVault: return "hourglass"
        case .graded: return "text.bubble.fill"
        }
    }
}

/// Topics, the essay being written, the photos handed in, and what the vault says about them.
@MainActor
@Observable
final class EssayStore {
    var index: EssayIndex?
    private(set) var state = EssayState()
    private(set) var notes: [EssayNote] = []
    private(set) var profile: EssayProfile?
    var sending = false
    /// Why essays still wait on the device.
    var message: String?

    @ObservationIgnored private let directory: URL?
    @ObservationIgnored private var demoPhotos: [String: [Data]] = [:]

    /// `directory` nil keeps everything in memory (demo).
    init(directory: URL?) {
        self.directory = directory
        if let directory, let data = try? Data(contentsOf: directory.appendingPathComponent("state.json")),
           let s = try? JSONDecoder().decode(EssayState.self, from: data) {
            state = s
        }
    }

    private func persist() {
        guard let directory else { return }
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        if let data = try? JSONEncoder().encode(state) {
            try? data.write(to: directory.appendingPathComponent("state.json"), options: .atomic)
        }
    }

    // MARK: writing

    var draft: EssayDraft? { state.draft }

    func start(_ draft: EssayDraft) {
        state.draft = draft
        persist()
    }

    func discardDraft() {
        state.draft = nil
        persist()
    }

    // MARK: handed in

    private func photoURL(_ id: String, page: Int) -> URL? {
        directory?.appendingPathComponent("photos", isDirectory: true).appendingPathComponent(id, isDirectory: true).appendingPathComponent("\(page).jpg")
    }

    func photo(_ id: String, page: Int) -> Data? {
        if let demo = demoPhotos[id] { return demo.indices.contains(page - 1) ? demo[page - 1] : nil }
        return photoURL(id, page: page).flatMap { try? Data(contentsOf: $0) }
    }

    /// Keeps the pages on the device first; false when they could not be saved, and then nothing changes.
    func submit(_ draft: EssayDraft, pages: [Data], note: String, now: Date = Date()) -> Bool {
        guard !pages.isEmpty else { return false }
        let s = EssaySubmission(draft: draft, createdAt: now, minutes: draft.minutesWritten(now: now), pages: pages.count, note: note)
        if directory == nil {
            demoPhotos[s.id] = pages
        } else {
            for (i, data) in pages.enumerated() {
                guard let url = photoURL(s.id, page: i + 1) else { return false }
                do {
                    try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
                    try data.write(to: url, options: .atomic)
                } catch {
                    return false
                }
            }
        }
        state.submissions.insert(s, at: 0)
        if state.draft == draft { state.draft = nil }
        persist()
        return true
    }

    /// Takes the essay and its photos off this device; the note in the vault stays.
    func remove(_ id: String) {
        state.submissions.removeAll { $0.id == id }
        if let dir = photoURL(id, page: 1)?.deletingLastPathComponent() { try? FileManager.default.removeItem(at: dir) }
        persist()
    }

    var unsent: [EssaySubmission] { state.submissions.filter { !$0.sent }.sorted { $0.createdAt < $1.createdAt } }

    func markPage(_ page: Int, of id: String) {
        guard let i = state.submissions.firstIndex(where: { $0.id == id }) else { return }
        state.submissions[i].sentPages = page
        persist()
    }

    func markSent(_ id: String) {
        guard let i = state.submissions.firstIndex(where: { $0.id == id }) else { return }
        state.submissions[i].sent = true
        persist()
    }

    // MARK: feedback

    /// Reads the notes of the folder Essays in the copy of the vault.
    func refresh(wiki: WikiStore) {
        wiki.loadIfNeeded()
        let criteria = index?.criteria.map(\.id) ?? []
        var found: [EssayNote] = []
        var foundProfile: EssayProfile?
        for n in wiki.notes where n.path.hasPrefix(EssayNote.folder + "/") {
            guard let md = wiki.markdown(n.path) else { continue }
            if n.path == EssayNote.profilePath {
                foundProfile = EssayProfile(markdown: md)
            } else if let note = EssayNote(path: n.path, markdown: md, criteria: criteria) {
                found.append(note)
            }
        }
        notes = found
        profile = foundProfile
    }

    func loadDemo(notes: [EssayNote], profile: EssayProfile?) {
        self.notes = notes
        self.profile = profile
    }

    var items: [EssayItem] {
        var byId: [String: EssayItem] = [:]
        for s in state.submissions { byId[s.id] = EssayItem(id: s.id, submission: s) }
        for n in notes { byId[n.essayId, default: EssayItem(id: n.essayId)].note = n }
        return byId.values.sorted { a, b in
            if a.day != b.day { return a.day > b.day }
            return (a.submission?.createdAt ?? .distantPast) > (b.submission?.createdAt ?? .distantPast)
        }
    }

    func item(_ id: String) -> EssayItem? { items.first { $0.id == id } }

    func isNew(_ item: EssayItem) -> Bool { item.stage == .graded && !state.seen.contains(item.id) }

    var newFeedback: Int { items.filter { isNew($0) }.count }

    func markSeen(_ id: String) {
        guard !state.seen.contains(id) else { return }
        state.seen.insert(id)
        persist()
    }

    var averages: [String: Double] { EssayStats.averages(notes, criteria: index?.criteria.map(\.id) ?? []) }

    /// The profile's topics first, then one topic not written yet from every format; a new choice every day.
    func suggestions(limit: Int = 3, now: Date = Date()) -> [EssayPrompt] {
        guard let index else { return [] }
        let done = Set(items.compactMap(\.promptId))
        var out = (profile?.prompts ?? []).compactMap { index.prompt($0) }.filter { !done.contains($0.id) }
        let day = Calendar.current.ordinality(of: .day, in: .era, for: now) ?? 0
        for f in index.formats {
            let open = index.prompts.filter { $0.format == f.id && !done.contains($0.id) && !out.contains($0) }
            if !open.isEmpty { out.append(open[(day * 7) % open.count]) }
        }
        return Array(out.prefix(limit))
    }
}

/// Photos on their way into the vault: readable handwriting, and small enough for a file of the data repo.
enum EssayImage {
    nonisolated static func jpeg(_ image: UIImage, maxBytes: Int = EssayBridge.maxPageBytes) -> Data? {
        for (side, quality) in [(2200, 0.6), (2000, 0.5), (1800, 0.45), (1600, 0.4), (1400, 0.35), (1100, 0.3)] as [(CGFloat, CGFloat)] {
            let longest = max(image.size.width, image.size.height)
            guard longest > 0 else { return nil }
            let scale = min(1, side / longest)
            let size = CGSize(width: (image.size.width * scale).rounded(), height: (image.size.height * scale).rounded())
            let format = UIGraphicsImageRendererFormat()
            format.scale = 1
            format.opaque = true
            let drawn = UIGraphicsImageRenderer(size: size, format: format).image { _ in
                image.draw(in: CGRect(origin: .zero, size: size))
            }
            if let data = drawn.jpegData(compressionQuality: quality), data.count <= maxBytes { return data }
        }
        return nil
    }
}

extension AppModel {
    static let essayTint = "#2F5D8A"

    /// Hands an essay in: saved on the device at once, then sent.
    func submitEssay(_ draft: EssayDraft, pages: [Data], note: String) -> Bool {
        guard essays.submit(draft, pages: pages, note: note) else { return false }
        toast = isVaultConfigured ? "Essay gespeichert, die Seiten werden gesendet" : "Essay gespeichert"
        Task { await pushEssays() }
        return true
    }

    /// Sends page by page, each in its own file, and the note last. After a break it goes on where it stopped.
    func pushEssays() async {
        guard !isDemo, !essays.sending, !essays.unsent.isEmpty else { return }
        guard let conn = connection() else {
            essays.message = "Verbinde den Vault in den Einstellungen, dann gehen die Seiten dorthin."
            return
        }
        essays.sending = true
        defer { essays.sending = false }
        do {
            if let status = try await conn.status() {
                state.bridgeFeatures = status.features
                state.bridgePluginVersion = status.pluginVersion
            }
            guard state.bridgeFeatures.contains(EssayBridge.feature) else {
                essays.message = "Die Seiten warten auf Tagwerk Bridge 1.6 in Obsidian."
                return
            }
            for s in essays.unsent {
                if s.sentPages < s.pages {
                    for page in (s.sentPages + 1)...s.pages {
                        // a page whose file is gone must not hold up the rest
                        if let data = essays.photo(s.id, page: page) {
                            try await conn.send([EssayBridge.pageEvent(essayId: s.id, page: page, jpeg: data)])
                        }
                        essays.markPage(page, of: s.id)
                    }
                }
                try await conn.send([EssayBridge.submitEvent(s)])
                essays.markSent(s.id)
            }
            essays.message = nil
            toast = "Essay an den Vault gesendet"
        } catch {
            essays.message = "Noch nicht gesendet: \(error.localizedDescription)"
        }
    }

    /// Fetches the copy of the vault and reads the feedback in it.
    func refreshEssays() async {
        guard !isDemo else { return }
        await pushEssays()
        await syncWiki()
        essays.refresh(wiki: wiki)
    }
}
