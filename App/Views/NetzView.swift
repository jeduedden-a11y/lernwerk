import SwiftUI
import UIKit
import LernwerkCore

/// The course map (Satz-Netz): foundations, terms, theorems and the tasks of the exercise sheet as one graph, drawn
/// by the runtime (runtime/netz.js) from courses/<course>/netz.json, so its look can change without a new IPA.
/// A node opens its guided proof on its own (AppModel.startProof) or its lesson; coming back draws the new status.
struct NetzView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var course: Course

    @State private var controller = LessonController()
    @State private var openedSomething = false

    var body: some View {
        LessonWebView(locator: model.locator, controller: controller, startOptions: options(), onMessage: handle)
            .background { TintBackground(tints: [course.tint, course.tint.opacity(0.7)]) }
            .navigationTitle("Satz-Netz")
            .navigationBarTitleDisplayMode(.inline)
            .onChange(of: model.presentedLesson == nil) { _, closed in
                // back from a proof or a lesson: draw the map again with the new status
                if closed, openedSomething {
                    openedSomething = false
                    controller.start(options())
                }
            }
    }

    private func options() -> [String: Any] {
        [
            "mode": "netz",
            "course": course.id,
            "progress": model.netzProgress(),
            "theme": ["accent": course.color, "fontScale": UIFontMetrics.default.scaledValue(for: 17) / 17, "reduceMotion": reduceMotion] as [String: Any],
            "insets": ["top": 6, "bottom": 6],
        ]
    }

    private func handle(_ message: RuntimeMessage) {
        switch message {
        case .open(let courseId, let lessonId):
            openedSomething = true
            model.openFromPath(courseId: courseId, lessonId: lessonId)
        case .proof(let courseId, let lessonId, let stepId):
            openedSomething = true
            model.startProof(courseId: courseId, lessonId: lessonId, stepId: stepId)
        case .error(let text):
            model.toast = text
        default:
            break
        }
    }
}

/// The way into the course map on the course page: what it is, and how many proofs are already safe.
struct NetzEntryRow: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    var course: Course

    var body: some View {
        let ids = Set(course.lessons.map(\.id))
        let safe = model.state.gangs.values.filter { $0.best == "sicher" && ids.contains($0.lessonId ?? "") }.count
        HStack(spacing: 14) {
            Image(systemName: "flowchart")
                .font(.title3.weight(.semibold))
                .foregroundStyle(course.ink(scheme))
                .frame(width: 44, height: 44)
                .background(course.tint.opacity(0.16), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text("Satz-Netz")
                    .font(.headline)
                Text(safe > 0 ? "Was worauf aufbaut · \(safe) \(safe == 1 ? "Beweis" : "Beweise") sicher" : "Was worauf aufbaut, Beweis für Beweis")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
            Image(systemName: "chevron.right")
                .font(.footnote.weight(.semibold))
                .foregroundStyle(.tertiary)
                .accessibilityHidden(true)
        }
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }
}
