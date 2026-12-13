import SwiftUI
import UIKit
import LernwerkCore

/// Navigation value for the learning path; subject preselects a subject's trees.
struct PathRoute: Hashable {
    var subject: String?
}

/// The learning path: subject overview and a skill tree per course, drawn by the runtime (runtime/overview.js),
/// so its look can change without a new IPA. Lessons, training rounds and labs (stations between the lessons) start
/// from here; AppModel.openFromPath and practiceFromPath tell a lab from a lesson.
struct PathView: View {
    @Environment(AppModel.self) private var model
    var subject: String?

    @State private var controller = LessonController()
    @State private var openedSomething = false

    var body: some View {
        LessonWebView(locator: model.locator, controller: controller, startOptions: options(), onMessage: handle)
            .background { TintBackground(tints: model.courses.prefix(3).map(\.tint)) }
            .navigationTitle("Lernpfad")
            .navigationBarTitleDisplayMode(.inline)
            .onChange(of: model.presentedLesson == nil) { _, closed in
                // back from a lesson or training round: draw the tree again with the new progress
                if closed, openedSomething {
                    openedSomething = false
                    controller.start(options())
                }
            }
    }

    private func options() -> [String: Any] {
        [
            "mode": "overview",
            "subject": subject ?? "",
            "progress": model.overviewProgress(),
            "theme": ["accent": model.courses.first?.color ?? "#BE4828", "fontScale": UIFontMetrics.default.scaledValue(for: 17) / 17],
            "insets": ["top": 6, "bottom": 6],
            // labs as square stations after their lesson; they come back as open "lab:<id>" and practice "lab-<id>"
            "labStations": true,
        ]
    }

    private func handle(_ message: RuntimeMessage) {
        switch message {
        case .open(let courseId, let lessonId):
            openedSomething = true
            model.openFromPath(courseId: courseId, lessonId: lessonId)
        case .practice(let courseId, let topicId, let level):
            openedSomething = true
            model.practiceFromPath(courseId: courseId, topicId: topicId, level: level)
        case .error(let text):
            model.toast = text
        default:
            break
        }
    }
}
