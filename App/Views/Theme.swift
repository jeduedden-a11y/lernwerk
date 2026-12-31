import SwiftUI
import LernwerkCore

let germanLocale = Locale(identifier: "de_DE")

extension Color {
    /// "#5E5CE6" or "5E5CE6"; falls back to system gray.
    init(hex: String) {
        var s = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.hasPrefix("#") { s.removeFirst() }
        guard s.count == 6, let v = UInt32(s, radix: 16) else {
            self.init(.sRGB, red: 0.56, green: 0.56, blue: 0.58, opacity: 1)
            return
        }
        self.init(.sRGB, red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255, opacity: 1)
    }
}

extension Color {
    /// One colour for light and one for dark appearance.
    static func appearance(light: String, dark: String) -> Color {
        let l = UIColor(Color(hex: light)), d = UIColor(Color(hex: dark))
        return Color(UIColor { $0.userInterfaceStyle == .dark ? d : l })
    }

    /// The bright variant of a pigment for dark surfaces: same hue, a little less saturation, and as bright as every
    /// other pigment (relative luminance about 0.4), so no colour shouts and none sinks into the black.
    static func glow(_ hex: String) -> Color {
        var h: CGFloat = 0, s: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        guard UIColor(Color(hex: hex)).getHue(&h, saturation: &s, brightness: &b, alpha: &a) else { return Color(hex: hex) }
        let sat = s * 0.78
        var lo = b, hi: CGFloat = 1
        for _ in 0..<14 {
            let mid = (lo + hi) / 2
            if luminance(hue: h, saturation: sat, brightness: mid) < 0.4 { lo = mid } else { hi = mid }
        }
        return Color(hue: Double(h), saturation: Double(sat), brightness: Double((lo + hi) / 2))
    }

    /// Relative luminance (WCAG) of a colour given in hue, saturation and brightness.
    private static func luminance(hue: CGFloat, saturation: CGFloat, brightness: CGFloat) -> CGFloat {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        UIColor(hue: hue, saturation: saturation, brightness: brightness, alpha: 1).getRed(&r, green: &g, blue: &b, alpha: &a)
        func linear(_ c: CGFloat) -> CGFloat { c <= 0.03928 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4) }
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
    }

    /// Page colour in light mode: a warm off-white instead of the grey-lilac system background.
    static let warmPaper = Color(red: 0.969, green: 0.957, blue: 0.945)

    /// A course colour as text or as a symbol beside text: the same hue and saturation (HSL), the lightness moved only
    /// as far as needed for 4.6:1 against every ground it sits on, as LW.accentText does in the lesson runtime.
    /// Light: white card, warm page (#FBF8F5, #F7F4F1) and 18 % of the colour on each (tinted capsules).
    /// Dark: starts from the glow and checks it against #1C1C1E, black and 18 % of the colour on each.
    /// Also the fill behind white labels (`dark: false`), since 4.6:1 against white holds both ways.
    static func ink(_ hex: String, dark: Bool) -> Color { InkCache.shared.color(hex, dark: dark) }
}

/// Text variants are computed once per colour and appearance.
private final class InkCache: @unchecked Sendable {
    static let shared = InkCache()
    private let lock = NSLock()
    private var store: [String: Color] = [:]

    func color(_ hex: String, dark: Bool) -> Color {
        let key = (dark ? "d" : "l") + hex.uppercased()
        lock.lock()
        defer { lock.unlock() }
        if let hit = store[key] { return hit }
        let made = InkMath.ink(hex, dark: dark)
        store[key] = made
        return made
    }
}

/// sRGB arithmetic for Color.ink, channel values 0...255 as in lw.js.
private enum InkMath {
    typealias RGB = [Double]

    static let lightPages = ["#FFFFFF", "#FBF8F5", "#F7F4F1"]
    static let darkPages = ["#1C1C1E", "#000000"]
    static let tintShare = 0.18
    static let target = 4.6

    static func ink(_ hex: String, dark: Bool) -> Color {
        guard let base = rgb(hex) else { return Color(hex: hex) }
        let start: RGB = dark ? (glowRGB(hex) ?? base) : base
        let pages = (dark ? darkPages : lightPages).compactMap { rgb($0) }
        let grounds = pages + pages.map { mix(base, $0, tintShare) }
        func ok(_ c: RGB) -> Bool {
            let q = c.map(byte)
            return grounds.allSatisfy { ratio(q, $0) >= target }
        }
        if ok(start) { return color(start.map(byte)) }
        let hsl = hslOf(start.map(byte))
        var lo = hsl[2], hi: Double = dark ? 1 : 0   // lo fails, hi (white or black) holds
        for _ in 0..<24 {
            let mid = (lo + hi) / 2
            if ok(rgbOfHSL(hsl[0], hsl[1], mid)) { hi = mid } else { lo = mid }
        }
        return color(rgbOfHSL(hsl[0], hsl[1], hi).map(byte))
    }

    static func rgb(_ hex: String) -> RGB? {
        var s = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.hasPrefix("#") { s.removeFirst() }
        guard s.count == 6, let v = UInt32(s, radix: 16) else { return nil }
        return [Double((v >> 16) & 0xFF), Double((v >> 8) & 0xFF), Double(v & 0xFF)]
    }

    /// The glow of Color.glow in 0...255.
    static func glowRGB(_ hex: String) -> RGB? {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        guard UIColor(Color.glow(hex)).getRed(&r, green: &g, blue: &b, alpha: &a) else { return nil }
        return [Double(r) * 255, Double(g) * 255, Double(b) * 255]
    }

    static func byte(_ v: Double) -> Double { max(0, min(255, v.rounded())) }

    static func color(_ c: RGB) -> Color { Color(.sRGB, red: c[0] / 255, green: c[1] / 255, blue: c[2] / 255, opacity: 1) }

    static func linear(_ v: Double) -> Double {
        let x = v / 255
        return x <= 0.04045 ? x / 12.92 : pow((x + 0.055) / 1.055, 2.4)
    }

    static func luminance(_ c: RGB) -> Double { 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]) }

    static func ratio(_ a: RGB, _ b: RGB) -> Double {
        let x = luminance(a), y = luminance(b)
        return (max(x, y) + 0.05) / (min(x, y) + 0.05)
    }

    static func mix(_ a: RGB, _ b: RGB, _ t: Double) -> RGB { (0..<3).map { a[$0] * t + b[$0] * (1 - t) } }

    /// Hue in degrees, saturation and lightness in 0...1.
    static func hslOf(_ c: RGB) -> [Double] {
        let r = c[0] / 255, g = c[1] / 255, b = c[2] / 255
        let mx = max(r, g, b), mn = min(r, g, b), l = (mx + mn) / 2, d = mx - mn
        if d == 0 { return [0, 0, l] }
        var h: Double
        if mx == r {
            h = ((g - b) / d).truncatingRemainder(dividingBy: 6)
        } else if mx == g {
            h = (b - r) / d + 2
        } else {
            h = (r - g) / d + 4
        }
        h *= 60
        if h < 0 { h += 360 }
        return [h, d / (1 - abs(2 * l - 1)), l]
    }

    static func rgbOfHSL(_ h: Double, _ s: Double, _ l: Double) -> RGB {
        let c = (1 - abs(2 * l - 1)) * s
        let x = c * (1 - abs((h / 60).truncatingRemainder(dividingBy: 2) - 1))
        let m = l - c / 2
        let table: [[Double]] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]]
        let p = table[Int((h / 60).rounded(.down)) % 6]
        return p.map { ($0 + m) * 255 }
    }
}

extension Course {
    var tint: Color { Color(hex: color) }
    var glow: Color { Color.glow(color) }
    /// Strong pigment on light surfaces, bright pigment on dark ones (bars, lines, rings).
    func pigment(_ scheme: ColorScheme) -> Color { scheme == .dark ? glow : tint }
    /// The course colour as text or as a symbol beside text, at least 4.5:1 in either appearance.
    func ink(_ scheme: ColorScheme) -> Color { Color.ink(color, dark: scheme == .dark) }
    /// The course colour behind white labels (prominent buttons, selected chips): white keeps 4.5:1 on it.
    var plate: Color { Color.ink(color, dark: false) }
}

extension Subject {
    var tint: Color { Color(hex: color) }
    var glow: Color { Color.glow(color) }
    func pigment(_ scheme: ColorScheme) -> Color { scheme == .dark ? glow : tint }
    func ink(_ scheme: ColorScheme) -> Color { Color.ink(color, dark: scheme == .dark) }
    var plate: Color { Color.ink(color, dark: false) }
}

/// Lernwerk is dark unless the learner picks light or the system setting.
enum Appearance: String, CaseIterable, Identifiable {
    case dark, light, system

    var id: String { rawValue }

    var label: String {
        switch self {
        case .dark: return "Dunkel"
        case .light: return "Hell"
        case .system: return "Wie das System"
        }
    }

    var scheme: ColorScheme? {
        switch self {
        case .dark: return .dark
        case .light: return .light
        case .system: return nil
        }
    }
}

/// A subject folder: the subject's symbol on a plate with two sheets behind it, like a stack of courses.
struct SubjectBadge: View {
    var subject: Subject
    var size: CGFloat = 48

    var body: some View {
        let r = size * 0.28
        ZStack {
            RoundedRectangle(cornerRadius: r, style: .continuous)
                .fill(subject.tint.opacity(0.28))
                .frame(width: size * 0.84, height: size * 0.84)
                .offset(x: size * 0.12, y: -size * 0.12)
            RoundedRectangle(cornerRadius: r, style: .continuous)
                .fill(subject.tint.opacity(0.5))
                .frame(width: size * 0.9, height: size * 0.9)
                .offset(x: size * 0.06, y: -size * 0.06)
            RoundedRectangle(cornerRadius: r, style: .continuous)
                .fill(LinearGradient(colors: [subject.tint, subject.tint.opacity(0.75)], startPoint: .topLeading, endPoint: .bottomTrailing))
                .frame(width: size * 0.9, height: size * 0.9)
                .overlay {
                    Image(systemName: subject.symbol)
                        .font(.system(size: size * 0.4, weight: .semibold))
                        .foregroundStyle(.white)
                }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// Surface of every card: Liquid Glass over the plain page.
struct CardSurface: ViewModifier {
    var padding: CGFloat = 16
    var radius: CGFloat = 26

    func body(content: Content) -> some View {
        content
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassEffect(.regular, in: .rect(cornerRadius: radius, style: .continuous))
    }
}

extension View {
    func card(padding: CGFloat = 16, radius: CGFloat = 26) -> some View { modifier(CardSurface(padding: padding, radius: radius)) }

    /// Keeps pages readable on the iPad: one centred column instead of full width.
    func readableColumn(_ maxWidth: CGFloat = 760) -> some View {
        frame(maxWidth: maxWidth).frame(maxWidth: .infinity)
    }

    /// Comes up once when the page first appears, a moment after the elements above it.
    func appearOnce(_ index: Int = 0) -> some View { modifier(AppearOnce(index: index)) }

    /// Marks the view a push zooms out of (iOS zoom transition); the destination uses the same id.
    func zoomSource(_ id: String) -> some View { modifier(ZoomSource(id: id)) }
}

/// Motion is off when iOS or Lernwerk's own setting asks for less of it.
struct MotionSettings {
    static func reduced(system: Bool) -> Bool { system || UserDefaults.standard.bool(forKey: "reduceMotion") }
}

/// Entrance, once per page: fade in and rise a little, staggered by index. Nothing keeps moving afterwards.
struct AppearOnce: ViewModifier {
    var index: Int
    @State private var shown = false
    @Environment(\.accessibilityReduceMotion) private var systemReduce

    func body(content: Content) -> some View {
        let still = MotionSettings.reduced(system: systemReduce)
        content
            .opacity(shown || still ? 1 : 0)
            .offset(y: shown || still ? 0 : 14)
            .onAppear {
                guard !shown else { return }
                withAnimation(.spring(duration: 0.5, bounce: 0.12).delay(Double(min(index, 8)) * 0.045)) { shown = true }
            }
    }
}

private struct ZoomNamespaceKey: EnvironmentKey {
    static let defaultValue: Namespace.ID? = nil
}

extension EnvironmentValues {
    /// Namespace of the home stack's zoom transitions (subjects and courses).
    var zoomNamespace: Namespace.ID? {
        get { self[ZoomNamespaceKey.self] }
        set { self[ZoomNamespaceKey.self] = newValue }
    }
}

struct ZoomSource: ViewModifier {
    var id: String
    @Environment(\.zoomNamespace) private var namespace

    @ViewBuilder
    func body(content: Content) -> some View {
        if let namespace {
            content.matchedTransitionSource(id: id, in: namespace)
        } else {
            content
        }
    }
}

/// Slight press-down for custom tappable tiles.
struct PressableStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.snappy(duration: 0.18), value: configuration.isPressed)
    }
}

/// A rounded square with the course colour and its SF Symbol.
struct CourseBadge: View {
    var course: Course
    var size: CGFloat = 46

    var body: some View {
        RoundedRectangle(cornerRadius: size * 0.28, style: .continuous)
            .fill(LinearGradient(colors: [course.tint, course.tint.opacity(0.72)], startPoint: .topLeading, endPoint: .bottomTrailing))
            .frame(width: size, height: size)
            .overlay {
                Image(systemName: course.symbol)
                    .font(.system(size: size * 0.44, weight: .semibold))
                    .foregroundStyle(.white)
            }
            .accessibilityHidden(true)
    }
}

/// Page background: black in dark mode, warm off-white in light mode, with a faint glow of the page's colour at
/// the top. Kept quiet so the glass on top stays legible (HIG: Liquid Glass color).
struct TintBackground: View {
    var tints: [Color]
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let tint = tints.first ?? .accentColor
        ZStack {
            scheme == .dark ? Color.black : Color.warmPaper
            RadialGradient(colors: [tint.opacity(scheme == .dark ? 0.24 : 0.12), .clear],
                           center: .top, startRadius: 0, endRadius: 420)
                .scaleEffect(x: 1.8, y: 1, anchor: .top)
        }
        .ignoresSafeArea()
    }
}

struct SectionTitle: View {
    var title: String
    var trailing: String? = nil

    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text(title).font(.title3.bold())
            Spacer()
            if let trailing {
                Text(trailing).font(.subheadline).foregroundStyle(.secondary)
            }
        }
        .padding(.top, 6)
    }
}

/// Thin progress bar in the course colour.
struct ProgressLine: View {
    var value: Double
    var tint: Color
    var height: CGFloat = 6
    /// Grows from zero the first time it appears, then follows changes with a spring.
    @State private var shown = false
    @Environment(\.accessibilityReduceMotion) private var systemReduce

    var body: some View {
        let still = MotionSettings.reduced(system: systemReduce)
        let v = shown || still ? min(1, max(0, value)) : 0
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.primary.opacity(0.08))
                Capsule().fill(tint).frame(width: max(height, geo.size.width * v))
            }
        }
        .frame(height: height)
        .animation(still ? nil : .spring(duration: 0.8, bounce: 0.1), value: v)
        .onAppear { shown = true }
        .accessibilityElement()
        .accessibilityValue(Text("\(Int((value * 100).rounded())) Prozent"))
    }
}

/// Ring for the daily goal.
struct GoalRing: View {
    var value: Double
    var tint: Color = .accentColor
    var lineWidth: CGFloat = 7
    /// Draws itself from zero the first time it appears.
    @State private var shown = false
    @Environment(\.accessibilityReduceMotion) private var systemReduce

    var body: some View {
        let still = MotionSettings.reduced(system: systemReduce)
        let v = shown || still ? min(1, max(0.001, value)) : 0.001
        ZStack {
            Circle().stroke(Color.primary.opacity(0.1), lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: v)
                .stroke(tint, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
        .animation(still ? nil : .spring(duration: 0.9, bounce: 0.08), value: v)
        .onAppear { shown = true }
    }
}

/// The four training levels and, for puzzles and the admission tests (TMUA, TARA), a fifth. Their colours run like a heat scale: green, amber, red,
/// purple. Meister has no hue at all, like the black belt after the coloured ones: graphite in light appearance,
/// near-white in dark, so it can never be mistaken for the purple of Experte.
struct Level: Identifiable, Hashable {
    let value: Int
    init(_ value: Int) { self.value = max(1, min(5, value)) }
    var id: Int { value }
    /// The training levels Leicht to Experte.
    static let all: [Level] = (1...4).map { Level($0) }
    /// The puzzle tiers and the levels of the admission tests, Leicht to Meister.
    static let tiers: [Level] = (1...5).map { Level($0) }
    /// The levels of a course, see Course.topLevel.
    static func upTo(_ top: Int) -> [Level] { top > 4 ? tiers : all }

    var name: String { ["Leicht", "Mittel", "Schwer", "Experte", "Meister"][value - 1] }

    var blurb: String {
        [
            "Grundaufgaben mit freundlichen Zahlen, ein Schritt.",
            "Zwei, drei Schritte und weniger glatte Werte.",
            "Umgekehrt gefragt, mehrere Ideen verbunden.",
            "Transfer, Begründen, Fallen erkennen.",
            "Über Testniveau, wie die schwersten Fragen eines Papers.",
        ][value - 1]
    }

    /// Graphite #1C1C1E to #3A3A3C (white label 17.1:1 and 11.4:1) and near-white #F2F2F7 to #C7C7CC in dark
    /// appearance (label #1C1C1E, at least 10.1:1).
    private static let ink = Color.appearance(light: "#1C1C1E", dark: "#F2F2F7")
    private static let ink2 = Color.appearance(light: "#3A3A3C", dark: "#C7C7CC")

    var colors: [Color] {
        switch value {
        case 1: return [Color(hex: "#26A65B"), Color(hex: "#1E9E8F")]
        case 2: return [Color(hex: "#E8930C"), Color(hex: "#E0661B")]
        case 3: return [Color(hex: "#E5484D"), Color(hex: "#C2255C")]
        case 4: return [Color(hex: "#8E4EC6"), Color(hex: "#5B5BD6")]
        default: return [Self.ink, Self.ink2]
        }
    }

    /// Darker stops of the same hues for the badge, so its label keeps at least 4.5:1 in both appearances.
    var badgeColors: [Color] {
        switch value {
        case 1: return [Color(hex: "#1F864A"), Color(hex: "#198478")]
        case 2: return [Color(hex: "#A56809"), Color(hex: "#BF5717")]
        case 3: return [Color(hex: "#D24247"), Color(hex: "#C2255C")]
        case 4: return [Color(hex: "#8E4EC6"), Color(hex: "#5B5BD6")]
        default: return [Self.ink, Self.ink2]
        }
    }

    /// The label on the badge: white, on the near-white of Meister in dark appearance graphite (#1C1C1E).
    var badgeText: Color { value == 5 ? Color.appearance(light: "#FFFFFF", dark: "#1C1C1E") : .white }

    var gradient: LinearGradient { LinearGradient(colors: colors, startPoint: .topLeading, endPoint: .bottomTrailing) }

    /// The whole scale from Leicht to Experte.
    static var scale: LinearGradient {
        LinearGradient(colors: [Color(hex: "#26A65B"), Color(hex: "#E8930C"), Color(hex: "#E5484D"), Color(hex: "#5B5BD6")],
                       startPoint: .leading, endPoint: .trailing)
    }

    /// The whole scale of a course, with the graphite of Meister at its end where there is a fifth level.
    static func courseScale(_ top: Int) -> LinearGradient {
        guard top > 4 else { return scale }
        return LinearGradient(colors: [Color(hex: "#26A65B"), Color(hex: "#E8930C"), Color(hex: "#E5484D"), Color(hex: "#5B5BD6"), Self.ink],
                              startPoint: .leading, endPoint: .trailing)
    }
}

/// Rising bars, four or five; the first `filled` take the colours of their level.
struct LevelBars: View {
    var filled: Int
    var height: CGFloat = 14
    var top: Int = 4

    var body: some View {
        // five bars rise in smaller steps, so the last one still fits the same height
        let step: CGFloat = top > 4 ? 0.16 : 0.2
        HStack(alignment: .bottom, spacing: 2) {
            ForEach(Level.upTo(top)) { lv in
                RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                    .fill(lv.value <= filled ? AnyShapeStyle(lv.gradient) : AnyShapeStyle(Color.primary.opacity(0.14)))
                    .frame(width: height * 0.26, height: height * (0.4 + step * CGFloat(lv.value)))
            }
        }
        .frame(height: height * 1.2, alignment: .bottom)
        .accessibilityHidden(true)
    }
}

/// Capsule with the level's gradient, its bars and its name.
struct LevelBadge: View {
    var level: Level

    var body: some View {
        HStack(spacing: 6) {
            HStack(alignment: .bottom, spacing: 2) {
                ForEach(level.value > 4 ? Level.tiers : Level.all) { lv in
                    RoundedRectangle(cornerRadius: 1, style: .continuous)
                        .fill(level.badgeText.opacity(lv.value <= level.value ? 1 : 0.38))
                        .frame(width: 3, height: 4 + 2 * CGFloat(lv.value))
                }
            }
            Text(level.name).font(.subheadline.weight(.bold))
        }
        .foregroundStyle(level.badgeText)
        .padding(.horizontal, 12)
        .padding(.vertical, 5)
        .background(LinearGradient(colors: level.badgeColors, startPoint: .topLeading, endPoint: .bottomTrailing), in: .capsule)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Schwierigkeit \(level.name)")
    }
}

/// Choice of one level for an exam: a chip per level of the course, before them one that leaves the levels as they are
/// ("Automatisch", "Wie im Test"). nil stands for that first chip.
struct LevelChoice: View {
    @Binding var selection: Int?
    var top: Int
    var automatic: String

    var body: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 104), spacing: 8)], spacing: 8) {
            chip(nil)
            ForEach(Level.upTo(top)) { lv in
                chip(lv)
            }
        }
        .sensoryFeedback(.selection, trigger: selection)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Schwierigkeit")
    }

    private func chip(_ level: Level?) -> some View {
        let on = selection == level?.value
        return Button {
            selection = level?.value
        } label: {
            Text(level?.name ?? automatic)
                .font(.subheadline.weight(.semibold))
                .lineLimit(1)
                .minimumScaleFactor(0.8)
                .foregroundStyle(textColor(level, on: on))
                .padding(.horizontal, 10)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(fill(level, on: on), in: .rect(cornerRadius: 12, style: .continuous))
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func textColor(_ level: Level?, on: Bool) -> Color {
        guard on else { return .primary }
        return level?.badgeText ?? Color(uiColor: .systemBackground)
    }

    private func fill(_ level: Level?, on: Bool) -> AnyShapeStyle {
        guard on else { return AnyShapeStyle(Color.primary.opacity(0.06)) }
        guard let level else { return AnyShapeStyle(Color.primary) }
        return AnyShapeStyle(LinearGradient(colors: level.badgeColors, startPoint: .topLeading, endPoint: .bottomTrailing))
    }
}

enum Format {
    static func relative(_ date: Date?) -> String {
        guard let date else { return "noch nie" }
        if abs(date.timeIntervalSinceNow) < 60 { return "gerade eben" }
        return date.formatted(.relative(presentation: .named).locale(germanLocale))
    }

    static func minutes(_ m: Int?) -> String {
        guard let m else { return "" }
        return "\(m) Min."
    }
}
