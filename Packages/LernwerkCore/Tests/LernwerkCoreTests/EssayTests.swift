import XCTest
@testable import LernwerkCore

final class EssayTests: XCTestCase {
    private func index() throws -> EssayIndex {
        // Tests/LernwerkCoreTests/EssayTests.swift -> repo root
        var url = URL(fileURLWithPath: #filePath)
        for _ in 0..<5 { url.deleteLastPathComponent() }
        return try JSONDecoder().decode(EssayIndex.self, from: Data(contentsOf: url.appendingPathComponent("content/essays/index.json")))
    }

    private let draft = EssayDraft(promptId: "tara-luck", format: "tara", part: "gegen", lang: "en", title: "Deserving success", task: "“…”", minutes: 15,
                                   startedAt: Date(timeIntervalSince1970: 1_000_000))

    func testShippedTopics() throws {
        let i = try index()
        XCTAssertGreaterThanOrEqual(i.prompts.count, 60)
        XCTAssertEqual(Set(i.prompts.map(\.id)).count, i.prompts.count)
        XCTAssertEqual(i.minutes(format: "tara", part: "ganz"), 40)
        XCTAssertEqual(i.minutes(format: "tara", part: "gegen"), 15)
        for p in i.parts { for c in p.criteria { XCTAssertNotNil(i.criterion(c), c) } }
        let prompt = try XCTUnwrap(i.prompt("tara-luck"))
        XCTAssertTrue(i.task(prompt, part: try XCTUnwrap(i.part("ganz"))).contains("Give a reasoned argument against it."))
        XCTAssertTrue(i.task(prompt, part: try XCTUnwrap(i.part("gegen"))).contains(prompt.thesis))
    }

    func testClock() {
        XCTAssertEqual(draft.remaining(now: Date(timeIntervalSince1970: 1_000_060)), 14 * 60)
        XCTAssertEqual(draft.remaining(now: Date(timeIntervalSince1970: 1_000_960)), -60)
        XCTAssertEqual(draft.minutesWritten(now: Date(timeIntervalSince1970: 1_000_960)), 16)
        XCTAssertNil(draft.minutesWritten(now: Date(timeIntervalSince1970: 1_100_000)))
    }

    func testEvents() throws {
        let s = EssaySubmission(id: "3f2a9c10-aaaa", draft: draft, createdAt: Date(), minutes: 14, pages: 2, note: " ")
        let page = EssayBridge.pageEvent(essayId: s.id, page: 2, jpeg: Data([0xFF, 0xD8, 0xFF, 0xE0]))
        let p = try XCTUnwrap(JSONSerialization.jsonObject(with: page.json) as? [String: Any])
        XCTAssertEqual(p["type"] as? String, "essay.page")
        XCTAssertEqual(p["page"] as? Int, 2)
        XCTAssertTrue((p["image"] as? String)?.hasPrefix("/9j/") ?? false)
        XCTAssertEqual(page.requiredFeature, "essays")
        let e = try XCTUnwrap(JSONSerialization.jsonObject(with: EssayBridge.submitEvent(s).json) as? [String: Any])
        XCTAssertEqual(e["type"] as? String, "essay.submit")
        XCTAssertEqual(e["part"] as? String, "gegen")
        XCTAssertEqual(e["promptId"] as? String, "tara-luck")
        XCTAssertEqual(e["minutes"] as? Int, 14)
        XCTAssertNil(e["note"])
    }

    /// The largest page, sealed as the inbox file, stays below what GitHub hands back.
    func testLargestPageFits() throws {
        let event = EssayBridge.pageEvent(essayId: "3f2a9c10-aaaa", page: 1, jpeg: Data(count: EssayBridge.maxPageBytes))
        let plain = try LearnBridge.batch([event], device: "Lernwerk")
        XCTAssertLessThan(plain.count * 4 / 3 + 400, 1_000_000)
    }

    func testGradedNote() throws {
        let md = """
        ---
        title: "Borders: arbitrary?"
        type: essay
        essay: "3f2a9c10-aaaa"
        created: 2026-12-31
        format: tara
        teil: ganz
        sprache: en
        status: bewertet
        punkte_argument: 3
        punkte_gegen: 7
        staerke: "Klare These im ersten Absatz."
        naechster_schritt: "Den Einwand zu Ende denken."
        ---

        # Borders
        ## Aufgabe
        Explain.

        ## Fotos
        ![[Essays/_Fotos/3f2a9c10-aaaa/Seite 1.jpg]]

        ## Abschrift
        Borders are lines.

        ## Feedback
        Stark begonnen.
        ### Absatz 2
        Hier fehlt der Grund.
        """
        let n = try XCTUnwrap(EssayNote(path: "Essays/2026-12-31 Borders.md", markdown: md, criteria: ["frage", "argument", "gegen"]))
        XCTAssertTrue(n.graded)
        XCTAssertEqual(n.title, "Borders: arbitrary?")
        XCTAssertEqual(n.points, ["argument": 3, "gegen": 5])
        XCTAssertEqual(n.average, 4)
        XCTAssertEqual(n.nextStep, "Den Einwand zu Ende denken.")
        XCTAssertTrue(n.body.hasPrefix("## Feedback\nStark begonnen.\n### Absatz 2"))
        XCTAssertTrue(n.body.hasSuffix("## Abschrift\nBorders are lines."))
        XCTAssertFalse(n.body.contains("Fotos"))
        XCTAssertNil(EssayNote(path: "x.md", markdown: "# Ohne", criteria: []))
        XCTAssertEqual(EssayStats.averages([n], criteria: ["argument", "frage"]), ["argument": 3])
    }

    func testProfile() throws {
        let md = "---\ntype: essayprofil\nupdated: 2027-01-02\nschwerpunkte: [gegen, argument]\nhinweis: \"Einwände bleiben Behauptungen.\"\nuebung: gegen\nthemen:\n  - tara-luck\n  - ppe-obey\n---\n# Schwachstellen"
        let p = try XCTUnwrap(EssayProfile(markdown: md))
        XCTAssertEqual(p.focus, ["gegen", "argument"])
        XCTAssertEqual(p.part, "gegen")
        XCTAssertEqual(p.prompts, ["tara-luck", "ppe-obey"])
        XCTAssertNil(EssayProfile(markdown: "---\ntype: essayprofil\nschwerpunkte: []\n---\n"))
    }
}
