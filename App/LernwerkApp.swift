import SwiftUI

@main
struct LernwerkApp: App {
    @State private var model: AppModel

    init() {
        // Launch arguments become UserDefaults: -LWDemo YES -LWTab review -LWCourse oekonomik -LWLesson oek-markt
        let defaults = UserDefaults.standard
        // -LWCrashLog YES keeps the crash log on in the demo (check of the CI)
        CrashLog.shared.start(demo: defaults.bool(forKey: "LWDemo") && !defaults.bool(forKey: "LWCrashLog"))
        let model = AppModel(demo: defaults.bool(forKey: "LWDemo"))
        if let tab = defaults.string(forKey: "LWTab").flatMap(AppTab.init(rawValue:)) {
            model.selectedTab = tab
        }
        _model = State(initialValue: model)
        // a tapped reminder opens the daily mix
        Reminders.shared.activate()
        Reminders.shared.onOpen = { [weak model] url in model?.open(url) }
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .environment(\.locale, germanLocale)
        }
    }
}
