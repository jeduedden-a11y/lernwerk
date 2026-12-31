import SwiftUI
import LernwerkCore

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.scenePhase) private var scenePhase
    @AppStorage("appearance") private var appearance = Appearance.dark.rawValue

    var body: some View {
        @Bindable var model = model
        TabView(selection: $model.selectedTab) {
            Tab("Lernen", systemImage: "books.vertical.fill", value: AppTab.learn) {
                HomeView()
            }
            Tab("Üben", systemImage: "arrow.clockwise", value: AppTab.review) {
                ReviewView()
            }
            .badge(model.dueCards.count)
            Tab("Vault", systemImage: "books.vertical", value: AppTab.notes) {
                VaultView()
            }
            .badge(model.notesWaiting)
            Tab("Fortschritt", systemImage: "chart.bar.fill", value: AppTab.stats) {
                StatsView()
            }
            // Five entries at most on the iPhone, otherwise the system adds "Mehr". The search tab sits apart.
            Tab(value: AppTab.search, role: .search) {
                SearchView()
            }
        }
        .tabViewStyle(.sidebarAdaptable)
        .tabBarMinimizeBehavior(.onScrollDown)
        .modifier(ContinueBar())
        .fullScreenCover(item: $model.presentedLesson, onDismiss: { model.playerClosed() }) { session in
            LessonPlayerView(session: session)
                .environment(model)
        }
        .overlay(alignment: .top) { ToastView() }
        // dark by default; light or the system setting in Einstellungen › Darstellung
        .preferredColorScheme((Appearance(rawValue: appearance) ?? .dark).scheme)
        // a light tick when the tab changes
        .sensoryFeedback(.selection, trigger: model.selectedTab)
        .onChange(of: model.selectedTab) { _, tab in CrashLog.shared.note("Tab: \(tab.rawValue)") }
        // lernwerk://weiter, lernwerk://wiederholen, lernwerk://tagesmix (for shortcuts on the home screen)
        .onOpenURL { model.open($0) }
        .onChange(of: model.presentedLesson?.id) { _, _ in
            CrashLog.shared.note(model.presentedLesson.map { "geöffnet: \($0.title) (\($0.mode))" } ?? "geschlossen")
        }
        .task {
            #if DEBUG
            if UserDefaults.standard.bool(forKey: "LWCrashTest") {
                try? await Task.sleep(nanoseconds: 3_000_000_000)
                CrashLog.shared.crashForTest()
            }
            #endif
            if CrashLog.shared.endedUnexpectedly { model.toast = "Zuletzt unerwartet beendet. Bericht in den Einstellungen." }
            model.openLaunchTarget()
            await model.syncProgress()
            await model.syncContent()
            await model.pushNotes(quiet: true)
            await model.pushEssays()
        }
        .onChange(of: scenePhase, initial: true) { _, phase in
            CrashLog.shared.note(phase == .active ? "App vorn" : phase == .inactive ? "App inaktiv" : "App im Hintergrund")
            CrashLog.shared.setActive(phase == .active)
        }
        .onChange(of: scenePhase) { _, phase in
            switch phase {
            case .active:
                Task {
                    await model.syncProgress()
                    await Reminders.shared.refresh(state: model.state)
                    await model.syncContent()
                    await model.pushNotes(quiet: true)
                    await model.pushEssays()
                }
            case .background:
                model.saveNow()
                model.syncProgressBeforeSuspend()
                // the badge and the reminders of the next days follow what was learned just now
                Task { await Reminders.shared.refresh(state: model.state) }
            default:
                break
            }
        }
    }
}

/// The bar above the tab bar, from iOS 26.1 on. In iOS 26.0 the accessory of the tab bar has known update faults, and
/// here its lesson changes while a full-screen cover lies over it: finishing a round does just that. There the bar stays
/// away; "Als Nächstes" on the start page leads the same way.
private struct ContinueBar: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 26.1, *) {
            content.tabViewBottomAccessory { ContinueAccessory() }
        } else {
            content
        }
    }
}

/// Above the tab bar: continue where you left off.
struct ContinueAccessory: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme

    /// One and the same view in every state. The tab bar of iOS 26 lays its accessory out itself; exchanging the root
    /// of the accessory while the bar comes back from under a lesson can end the app.
    var body: some View {
        let target = model.continueTarget
        Button {
            if let target { model.start(target.course, target.lesson) }
        } label: {
            HStack(spacing: 10) {
                if let target {
                    CourseBadge(course: target.course, size: 28)
                } else {
                    Image(systemName: "checkmark.seal.fill")
                }
                VStack(alignment: .leading, spacing: 0) {
                    Text(target?.lesson.title ?? "Alle Lektionen abgeschlossen")
                        .font(.subheadline.weight(.semibold))
                        .lineLimit(1)
                    Text(target.map { subtitle($0) } ?? "Weiter geht es mit Wiederholungen")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }
                Spacer(minLength: 0)
                Image(systemName: "play.fill")
                    .font(.body.weight(.semibold))
                    .foregroundStyle(target?.course.ink(scheme) ?? Color.secondary)
                    .opacity(target == nil ? 0 : 1)
            }
            .padding(.horizontal, 14)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .disabled(target == nil)
        .accessibilityHint(target == nil ? "" : "Startet die Lektion")
    }

    private func subtitle(_ t: (course: Course, lesson: LessonRef)) -> String {
        let step = model.state.lessons[t.lesson.id]?.lastStep ?? 0
        return step > 0 ? "\(t.course.title) · weiter bei Schritt \(step + 1)" : "\(t.course.title) · als Nächstes"
    }
}

struct ToastView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        if let message = model.toast {
            Text(message)
                .font(.subheadline.weight(.semibold))
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .glassEffect(.regular, in: .capsule)
                .padding(.top, 8)
                .transition(.move(edge: .top).combined(with: .opacity))
                .task(id: message) {
                    try? await Task.sleep(nanoseconds: 2_400_000_000)
                    withAnimation(.smooth) { model.toast = nil }
                }
        }
    }
}
