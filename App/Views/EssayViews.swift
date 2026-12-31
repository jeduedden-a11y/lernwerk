import SwiftUI
import UIKit
import PhotosUI
import VisionKit
import WebKit
import LernwerkCore

// The essay workshop in the Üben tab: choose a topic in English or German, write the whole essay or one part of it on
// paper, photograph the pages. They reach the vault encrypted; the feedback written there comes back with its copy.

enum EssayRoute: Hashable {
    case home
    case prompt(String)
    /// An own topic, or a text that exists already.
    case own
    /// The essay being written.
    case writing
    case essay(String)
}

private let essayTint = Color(hex: AppModel.essayTint)

private func ink(_ scheme: ColorScheme) -> Color { Color.ink(AppModel.essayTint, dark: scheme == .dark) }

private func germanDay(_ key: String) -> String {
    guard let date = DayKey.date(key) else { return key }
    return date.formatted(.dateTime.day().month(.abbreviated).year().locale(germanLocale))
}

private struct EssayBadge: View {
    var symbol: String
    var size: CGFloat = 44

    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: size * 0.42, weight: .semibold))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(essayTint.gradient, in: .rect(cornerRadius: size * 0.27, style: .continuous))
            .accessibilityHidden(true)
    }
}

// MARK: Üben tab

/// The way in, with what matters now: an essay being written, new feedback, or the point to work on.
struct EssaySection: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let essays = model.essays
        if essays.index != nil {
            VStack(alignment: .leading, spacing: 12) {
                SectionTitle(title: "Essays", trailing: essays.newFeedback == 0 ? nil : "\(essays.newFeedback) neu bewertet")
                VStack(alignment: .leading, spacing: 12) {
                    HStack(spacing: 12) {
                        EssayBadge(symbol: "pencil.and.scribble")
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Essaywerkstatt").font(.title3.bold())
                            Text(line)
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                    NavigationLink(value: essays.draft == nil ? EssayRoute.home : EssayRoute.writing) {
                        Label(essays.draft == nil ? "Essay wählen" : "Weiterschreiben", systemImage: essays.draft == nil ? "text.badge.plus" : "pencil.line")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glassProminent)
                    .tint(essayTint)
                    .controlSize(.large)
                    if essays.draft != nil {
                        NavigationLink(value: EssayRoute.home) {
                            Text("Alle Essays und Themen").font(.subheadline.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 36)
                        }
                    }
                }
                .card()
            }
            .task { await model.refreshEssays() }
        }
    }

    private var line: String {
        if let d = model.essays.draft { return "In Arbeit: \(d.title)" }
        if let hint = model.essays.profile?.hint { return hint }
        return "Auf Papier schreiben, abfotografieren, Feedback bekommen."
    }
}

// MARK: overview

struct EssayHomeView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.colorScheme) private var scheme
    @AppStorage("essayFormat") private var format = "tara"
    @State private var showAll = false

    var body: some View {
        let essays = model.essays
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if let draft = essays.draft {
                    NavigationLink(value: EssayRoute.writing) {
                        EssayRow(symbol: "pencil.line", title: draft.title, detail: "Gerade in Arbeit", trailing: nil)
                            .card(padding: 14, radius: 22)
                    }
                    .buttonStyle(.plain)
                }
                focus
                handedIn
                if let index = essays.index { topics(index) }
            }
            .padding(.horizontal)
            .padding(.bottom, 24)
            .readableColumn()
        }
        .background { TintBackground(tints: [essayTint]) }
        .navigationTitle("Essays")
        .refreshable { await model.refreshEssays() }
        .task { await model.refreshEssays() }
    }

    /// What the last evaluations say: the weak criteria first, and topics that fit.
    @ViewBuilder private var focus: some View {
        let essays = model.essays
        let index = essays.index
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title: essays.profile == nil ? "Vorschläge für heute" : "Dein nächster Schritt")
            VStack(alignment: .leading, spacing: 12) {
                if let profile = essays.profile {
                    if let hint = profile.hint {
                        Text(hint).font(.callout).fixedSize(horizontal: false, vertical: true)
                    }
                    let names = profile.focus.compactMap { index?.criterion($0)?.title }
                    if !names.isEmpty {
                        Label(names.joined(separator: ", "), systemImage: "scope")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(ink(scheme))
                    }
                    if let part = profile.part.flatMap({ index?.part($0) }) {
                        Label("Übe zuerst: \(part.title)", systemImage: part.symbol).font(.subheadline)
                    }
                    Divider()
                }
                ForEach(essays.suggestions()) { p in
                    NavigationLink(value: EssayRoute.prompt(p.id)) { EssayPromptRow(prompt: p, done: false) }
                        .buttonStyle(.plain)
                }
                let averages = essays.averages
                if !averages.isEmpty, let index {
                    Divider()
                    Text("Schnitt der letzten Essays").font(.subheadline.weight(.semibold))
                    ForEach(index.criteria.filter { averages[$0.id] != nil }) { c in
                        EssayScoreRow(title: c.title, value: averages[c.id] ?? 0)
                    }
                }
            }
            .card()
        }
    }

    @ViewBuilder private var handedIn: some View {
        let essays = model.essays
        let items = essays.items
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title: "Deine Essays", trailing: items.isEmpty ? nil : "\(items.count)")
            VStack(alignment: .leading, spacing: 10) {
                if items.isEmpty {
                    Text("Noch nichts abgegeben. Auch ältere Klausuren und Texte helfen: Fotografiere sie, dann fließen sie in deine Auswertung ein.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
                ForEach(showAll ? items : Array(items.prefix(5))) { item in
                    NavigationLink(value: EssayRoute.essay(item.id)) {
                        EssayRow(symbol: item.symbol, title: item.title,
                                 detail: "\(germanDay(item.day)) · \(item.stageText)",
                                 trailing: item.note?.average.map { String(format: "%.1f", locale: germanLocale, $0) },
                                 highlighted: essays.isNew(item))
                    }
                    .buttonStyle(.plain)
                }
                if items.count > 5 {
                    Button(showAll ? "Weniger anzeigen" : "Alle \(items.count) anzeigen") { withAnimation(.smooth) { showAll.toggle() } }
                        .font(.subheadline.weight(.semibold))
                }
                if essays.sending {
                    HStack(spacing: 8) {
                        ProgressView()
                        Text("Seiten werden gesendet").font(.footnote).foregroundStyle(.secondary)
                    }
                } else if let message = essays.message, !essays.unsent.isEmpty {
                    Text(message).font(.footnote).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                }
                NavigationLink(value: EssayRoute.own) {
                    Label("Eigenes Thema oder alter Text", systemImage: "doc.badge.plus")
                        .font(.subheadline.weight(.semibold))
                        .frame(maxWidth: .infinity, minHeight: 32)
                }
                .buttonStyle(.glass)
            }
            .card()
        }
    }

    @ViewBuilder private func topics(_ index: EssayIndex) -> some View {
        let done = Set(model.essays.items.compactMap(\.promptId))
        let chosen = index.format(format) ?? index.formats.first
        let prompts = index.prompts.filter { $0.format == chosen?.id }
        let areas = prompts.reduce(into: [String]()) { if !$0.contains($1.area) { $0.append($1.area) } }
        VStack(alignment: .leading, spacing: 12) {
            SectionTitle(title: "Themen", trailing: "\(prompts.count)")
            Picker("Form", selection: $format) {
                ForEach(index.formats) { f in Text(short(f)).tag(f.id) }
            }
            .pickerStyle(.segmented)
            if let chosen {
                Text(chosen.about).font(.subheadline).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
            }
            ForEach(areas, id: \.self) { area in
                VStack(alignment: .leading, spacing: 10) {
                    Text(area).font(.headline)
                    ForEach(prompts.filter { $0.area == area }) { p in
                        NavigationLink(value: EssayRoute.prompt(p.id)) { EssayPromptRow(prompt: p, done: done.contains(p.id)) }
                            .buttonStyle(.plain)
                    }
                }
                .card()
            }
        }
    }

    private func short(_ f: EssayFormat) -> String {
        let language = f.lang == "de" ? "Deutsch" : "Englisch"
        return "\(f.title.split(separator: " ").first.map(String.init) ?? f.title) · \(language)"
    }
}

private struct EssayPromptRow: View {
    var prompt: EssayPrompt
    var done: Bool

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            VStack(alignment: .leading, spacing: 2) {
                Text(prompt.text)
                    .font(.subheadline.weight(.medium))
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .environment(\.locale, Locale(identifier: prompt.lang))
                Text("\(prompt.area) · \(prompt.lang == "de" ? "Deutsch" : "Englisch")").font(.caption).foregroundStyle(.secondary)
            }
            Spacer(minLength: 8)
            Image(systemName: done ? "checkmark.circle.fill" : "chevron.right")
                .font(.footnote.weight(.semibold))
                .foregroundStyle(done ? Color.green : Color.secondary)
                .accessibilityLabel(done ? "Geschrieben" : "")
        }
        .frame(minHeight: 44)
        .contentShape(.rect)
    }
}

private struct EssayRow: View {
    var symbol: String
    var title: String
    var detail: String
    var trailing: String?
    var highlighted = false

    var body: some View {
        HStack(spacing: 12) {
            EssayBadge(symbol: symbol, size: 36)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.subheadline.weight(.semibold)).lineLimit(2).multilineTextAlignment(.leading)
                Text(detail).font(.caption).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 8)
            if highlighted {
                Text("Neu").font(.caption.weight(.bold)).foregroundStyle(.white).padding(.horizontal, 8).padding(.vertical, 3).background(essayTint, in: .capsule)
            }
            if let trailing { Text(trailing).font(.headline).monospacedDigit() }
        }
        .frame(minHeight: 44)
        .contentShape(.rect)
    }
}

/// Points as five segments; the number stands beside them, so colour carries nothing alone.
private struct EssayScoreRow: View {
    var title: String
    var value: Double

    var body: some View {
        HStack(spacing: 10) {
            Text(title).font(.subheadline)
            Spacer(minLength: 8)
            HStack(spacing: 3) {
                ForEach(1...EssayNote.maxPoints, id: \.self) { i in
                    Capsule()
                        .fill(Double(i) <= value + 0.5 ? essayTint : Color.primary.opacity(0.12))
                        .frame(width: 18, height: 8)
                }
            }
            Text(value == value.rounded() ? "\(Int(value))" : String(format: "%.1f", locale: germanLocale, value))
                .font(.subheadline.weight(.semibold))
                .monospacedDigit()
                .frame(width: 30, alignment: .trailing)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(title)
        .accessibilityValue(String(format: "%.1f von 5 Punkten", locale: germanLocale, value))
    }
}

// MARK: a topic

/// The topic, what of it to write, and the start. While it is being written the page shows the writing itself.
struct EssayPromptView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let promptId: String
    @State private var partId: String?
    @State private var clock = true
    @State private var confirmReplace = false

    var body: some View {
        let essays = model.essays
        Group {
            if let draft = essays.draft, draft.promptId == promptId {
                EssayWritingView(draft: draft) { dismiss() }
            } else if let index = essays.index, let prompt = index.prompt(promptId) {
                choice(index, prompt)
            } else {
                ContentUnavailableView("Thema nicht gefunden", systemImage: "questionmark.text.page")
            }
        }
        .navigationTitle("Thema")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func choice(_ index: EssayIndex, _ prompt: EssayPrompt) -> some View {
        // the part the last feedback asks for is preselected
        let part = index.part(partId ?? model.essays.profile?.part ?? "ganz") ?? index.parts[0]
        let minutes = index.minutes(format: prompt.format, part: part.id)
        let words = index.words(format: prompt.format, part: part.id)
        return ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                VStack(alignment: .leading, spacing: 10) {
                    Text("\(index.format(prompt.format)?.title ?? "") · \(prompt.area)").font(.subheadline.weight(.semibold)).foregroundStyle(.secondary)
                    Text(prompt.text).font(.title2.bold()).fixedSize(horizontal: false, vertical: true)
                    if part.id == "ganz", let task = index.format(prompt.format)?.task {
                        Text(task).font(.callout).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                    }
                }
                .padding(.top, 8)

                VStack(alignment: .leading, spacing: 10) {
                    SectionTitle(title: "Was schreibst du?")
                    ForEach(index.parts) { p in
                        Button {
                            partId = p.id
                        } label: {
                            partRow(p, minutes: index.minutes(format: prompt.format, part: p.id), selected: p.id == part.id)
                        }
                        .buttonStyle(PressableStyle())
                    }
                }
                .sensoryFeedback(.selection, trigger: partId)

                if part.needsThesis == true {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Arbeite mit dieser These").font(.headline)
                        Text(prompt.thesis).font(.callout).fixedSize(horizontal: false, vertical: true)
                    }
                    .card()
                }

                VStack(alignment: .leading, spacing: 12) {
                    if let minutes { Toggle("Uhr mit \(minutes) Minuten", isOn: $clock) }
                    if let words { Text("Umfang: \(words) Wörter").font(.footnote).foregroundStyle(.secondary) }
                    Button {
                        if model.essays.draft == nil { start(index, prompt, part) } else { confirmReplace = true }
                    } label: {
                        Label("Schreiben beginnen", systemImage: "pencil.line").font(.headline).frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.glassProminent)
                    .tint(essayTint)
                    .controlSize(.large)
                }
                .card()
            }
            .padding(.horizontal)
            .padding(.bottom, 24)
            .readableColumn()
        }
        .background { TintBackground(tints: [essayTint]) }
        .confirmationDialog("Es ist schon ein Essay in Arbeit.", isPresented: $confirmReplace, titleVisibility: .visible) {
            Button("Verwerfen und neu beginnen", role: .destructive) { start(index, prompt, part) }
            Button("Abbrechen", role: .cancel) {}
        } message: {
            Text("Der angefangene Essay »\(model.essays.draft?.title ?? "")« wurde noch nicht abgegeben.")
        }
    }

    private func partRow(_ p: EssayPart, minutes: Int?, selected: Bool) -> some View {
        HStack(spacing: 12) {
            Image(systemName: p.symbol).font(.body.weight(.semibold)).frame(width: 28).foregroundStyle(selected ? Color.white : Color.secondary)
            Text(p.title).font(.body.weight(.medium)).multilineTextAlignment(.leading)
            Spacer(minLength: 8)
            if let minutes { Text("\(minutes) min").font(.subheadline).monospacedDigit().opacity(0.8) }
        }
        .foregroundStyle(selected ? Color.white : Color.primary)
        .padding(.horizontal, 14)
        .frame(maxWidth: .infinity, minHeight: 48)
        .background(selected ? AnyShapeStyle(essayTint) : AnyShapeStyle(Color.primary.opacity(0.06)), in: .rect(cornerRadius: 14, style: .continuous))
        .contentShape(.rect)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func start(_ index: EssayIndex, _ prompt: EssayPrompt, _ part: EssayPart) {
        model.essays.start(EssayDraft(promptId: prompt.id, format: prompt.format, part: part.id, lang: prompt.lang, title: prompt.title,
                                      task: index.task(prompt, part: part), minutes: clock ? index.minutes(format: prompt.format, part: part.id) : nil,
                                      startedAt: Date()))
    }
}

// MARK: writing

/// Reached from the overview; the essay in work, whatever its topic.
struct EssayWritingPage: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        Group {
            if let draft = model.essays.draft {
                EssayWritingView(draft: draft) { dismiss() }
            } else {
                ContentUnavailableView("Kein Essay in Arbeit", systemImage: "pencil.slash")
            }
        }
        .navigationTitle("Schreiben")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// The task and the clock while the writing happens on paper.
struct EssayWritingView: View {
    @Environment(AppModel.self) private var model
    let draft: EssayDraft
    /// Handed in or thrown away.
    var onDone: () -> Void
    @State private var submitting = false
    @State private var confirmDiscard = false

    var body: some View {
        let index = model.essays.index
        let prompt = index?.prompt(draft.promptId)
        let part = index?.part(draft.part)
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if draft.startedAt != nil, draft.minutes != nil { EssayClock(draft: draft) }
                VStack(alignment: .leading, spacing: 8) {
                    if let part { Text(part.title).font(.subheadline.weight(.semibold)).foregroundStyle(.secondary) }
                    Text(draft.task).font(.title3.weight(.medium)).textSelection(.enabled).fixedSize(horizontal: false, vertical: true)
                }
                .card()
                if let part {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Darauf kommt es an").font(.headline)
                        ForEach(part.tips, id: \.self) { tip in
                            Label(tip, systemImage: "checkmark").font(.callout).fixedSize(horizontal: false, vertical: true)
                        }
                    }
                    .card()
                }
                if let prompt {
                    DisclosureGroup("Denkanstöße, wenn du festhängst") {
                        VStack(alignment: .leading, spacing: 8) {
                            ForEach(prompt.think, id: \.self) { q in Text(q).fixedSize(horizontal: false, vertical: true) }
                            Text("Zu klären: \(prompt.terms.joined(separator: ", "))").foregroundStyle(.secondary)
                        }
                        .font(.callout)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.top, 8)
                    }
                    .card()
                }
                Button {
                    submitting = true
                } label: {
                    Label("Fertig, Seiten aufnehmen", systemImage: "doc.viewfinder").font(.headline).frame(maxWidth: .infinity)
                }
                .buttonStyle(.glassProminent)
                .tint(essayTint)
                .controlSize(.large)
                Button("Verwerfen", role: .destructive) { confirmDiscard = true }
                    .frame(maxWidth: .infinity, minHeight: 44)
            }
            .padding()
            .readableColumn()
        }
        .background { TintBackground(tints: [essayTint]) }
        .sheet(isPresented: $submitting) {
            EssaySubmitView(draft: draft, onDone: onDone).environment(model)
        }
        .confirmationDialog("Diesen Essay verwerfen?", isPresented: $confirmDiscard, titleVisibility: .visible) {
            Button("Verwerfen", role: .destructive) {
                model.essays.discardDraft()
                onDone()
            }
            Button("Abbrechen", role: .cancel) {}
        }
    }
}

private struct EssayClock: View {
    let draft: EssayDraft

    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { context in
            let left = draft.remaining(now: context.date) ?? 0
            let total = max(1, (draft.minutes ?? 1) * 60)
            VStack(alignment: .leading, spacing: 8) {
                HStack(alignment: .firstTextBaseline) {
                    Text(text(left))
                        .font(.system(size: 44, weight: .bold, design: .rounded))
                        .monospacedDigit()
                        .foregroundStyle(left < 0 ? Color.red : Color.primary)
                    Text(left < 0 ? "über der Zeit" : "übrig").font(.subheadline).foregroundStyle(.secondary)
                }
                ProgressView(value: min(1, max(0, 1 - Double(left) / Double(total)))).tint(left < 0 ? .red : essayTint)
            }
            .card()
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(left < 0 ? "\(-left / 60) Minuten über der Zeit" : "Noch \(left / 60) Minuten")
        }
    }

    private func text(_ seconds: Int) -> String {
        let s = abs(seconds)
        return String(format: "%@%d:%02d", seconds < 0 ? "+" : "", s / 60, s % 60)
    }
}

// MARK: own topic, older texts

struct EssayOwnView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var existing = false
    @State private var title = ""
    @State private var assignment = ""
    @State private var lang = "de"
    @State private var minutes = 60
    @State private var clock = true
    @State private var submitting: EssayDraft?
    @State private var confirmReplace = false

    var body: some View {
        Form {
            Section {
                Picker("Art", selection: $existing) {
                    Text("Neu schreiben").tag(false)
                    Text("Vorhandener Text").tag(true)
                }
                .pickerStyle(.segmented)
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets())
            } footer: {
                Text(existing ? "Klausuren, Hausarbeiten und ältere Essays, gern mit den Anmerkungen der Lehrkraft. Sie zeigen, was sich wiederholt." : "Für ein Thema, das nicht in der Liste steht.")
            }
            Section {
                TextField(existing ? "Titel, etwa Geschichtsklausur Q2" : "Titel", text: $title)
                TextField("Aufgabenstellung", text: $assignment, axis: .vertical).lineLimit(3...10)
                Picker("Sprache", selection: $lang) {
                    Text("Deutsch").tag("de")
                    Text("Englisch").tag("en")
                }
            }
            if !existing {
                Section {
                    Toggle("Mit Uhr", isOn: $clock)
                    if clock { Stepper("\(minutes) Minuten", value: $minutes, in: 5...240, step: 5) }
                }
            }
            Section {
                Button(existing ? "Seiten aufnehmen" : "Schreiben beginnen") {
                    if existing {
                        submitting = draft
                    } else if model.essays.draft == nil {
                        begin()
                    } else {
                        confirmReplace = true
                    }
                }
                .disabled(cleanTitle.isEmpty)
            }
        }
        .navigationTitle("Eigener Text")
        .navigationBarTitleDisplayMode(.inline)
        .sheet(item: $submitting) { d in
            EssaySubmitView(draft: d) { dismiss() }.environment(model)
        }
        .confirmationDialog("Es ist schon ein Essay in Arbeit.", isPresented: $confirmReplace, titleVisibility: .visible) {
            Button("Verwerfen und neu beginnen", role: .destructive) { begin() }
            Button("Abbrechen", role: .cancel) {}
        }
    }

    private var cleanTitle: String { title.trimmingCharacters(in: .whitespacesAndNewlines) }

    private var draft: EssayDraft {
        let t = assignment.trimmingCharacters(in: .whitespacesAndNewlines)
        return EssayDraft(promptId: nil, format: existing ? "klausur" : "eigen", part: "ganz", lang: lang, title: cleanTitle,
                          task: t.isEmpty ? cleanTitle : t, minutes: existing || !clock ? nil : minutes, startedAt: existing ? nil : Date())
    }

    /// The overview shows the essay in work and leads to it.
    private func begin() {
        model.essays.start(draft)
        dismiss()
    }
}

// MARK: pages

private struct EssayPage: Identifiable {
    let id = UUID()
    var data: Data
    var image: UIImage
}

/// Photographs the pages with the document scanner or takes them from the photo library, puts them in order, sends them.
struct EssaySubmitView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let draft: EssayDraft
    var onDone: () -> Void
    @State private var pages: [EssayPage] = []
    @State private var picked: [PhotosPickerItem] = []
    @State private var scanning = false
    @State private var working = false
    @State private var note = ""
    @State private var problem: String?

    var body: some View {
        NavigationStack {
            List {
                Section {
                    if VNDocumentCameraViewController.isSupported {
                        Button {
                            scanning = true
                        } label: {
                            Label("Seiten scannen", systemImage: "doc.viewfinder")
                        }
                    }
                    PhotosPicker(selection: $picked, maxSelectionCount: EssayBridge.maxPages, selectionBehavior: .ordered, matching: .images) {
                        Label("Aus Fotos wählen", systemImage: "photo.on.rectangle")
                    }
                    if working {
                        HStack(spacing: 10) {
                            ProgressView()
                            Text("Seiten werden vorbereitet").foregroundStyle(.secondary)
                        }
                    }
                } footer: {
                    Text(problem ?? "Gutes Licht, das Blatt füllt das Bild. Prüfe, ob du alles lesen kannst.")
                }
                if !pages.isEmpty {
                    Section("\(pages.count) \(pages.count == 1 ? "Seite" : "Seiten")") {
                        ForEach(Array(pages.enumerated()), id: \.element.id) { i, page in
                            HStack(spacing: 14) {
                                Image(uiImage: page.image)
                                    .resizable()
                                    .scaledToFit()
                                    .frame(width: 72, height: 96)
                                    .clipShape(.rect(cornerRadius: 6, style: .continuous))
                                Text("Seite \(i + 1)")
                            }
                        }
                        .onMove { pages.move(fromOffsets: $0, toOffset: $1) }
                        .onDelete { pages.remove(atOffsets: $0) }
                    }
                }
                Section {
                    TextField("Worauf soll ich besonders achten?", text: $note, axis: .vertical).lineLimit(2...6)
                } header: {
                    Text("Bemerkung (freiwillig)")
                }
            }
            .navigationTitle("Abgeben")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Abbrechen") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Abgeben", action: submit).disabled(pages.isEmpty || working)
                }
                if pages.count > 1 {
                    ToolbarItem(placement: .bottomBar) { EditButton() }
                }
            }
        }
        .interactiveDismissDisabled(!pages.isEmpty)
        .fullScreenCover(isPresented: $scanning) {
            DocumentScanner { images in
                scanning = false
                Task { await add(images) }
            }
            .ignoresSafeArea()
        }
        .onChange(of: picked) { _, items in
            guard !items.isEmpty else { return }
            Task {
                var images: [UIImage] = []
                for item in items {
                    if let data = try? await item.loadTransferable(type: Data.self), let image = UIImage(data: data) { images.append(image) }
                }
                if images.count < items.count { problem = "Einige Bilder ließen sich nicht laden." }
                picked = []
                await add(images)
            }
        }
    }

    @MainActor
    private func add(_ images: [UIImage]) async {
        guard !images.isEmpty else { return }
        working = true
        defer { working = false }
        for image in images where pages.count < EssayBridge.maxPages {
            let data = await Task.detached(priority: .userInitiated) { EssayImage.jpeg(image) }.value
            guard let data, let full = UIImage(data: data) else {
                problem = "Eine Seite ließ sich nicht verarbeiten."
                continue
            }
            let scale = 300 / max(full.size.width, full.size.height)
            let small = await full.byPreparingThumbnail(ofSize: CGSize(width: full.size.width * scale, height: full.size.height * scale)) ?? full
            pages.append(EssayPage(data: data, image: small))
        }
    }

    private func submit() {
        guard model.submitEssay(draft, pages: pages.map(\.data), note: note) else {
            problem = "Die Seiten konnten nicht gespeichert werden. Ist auf dem Gerät noch Platz?"
            return
        }
        dismiss()
        onDone()
    }
}

/// The system's document scanner: finds the sheet, straightens it, several pages in a row.
private struct DocumentScanner: UIViewControllerRepresentable {
    /// Empty when cancelled.
    var onFinish: ([UIImage]) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(onFinish: onFinish) }

    func makeUIViewController(context: Context) -> VNDocumentCameraViewController {
        let vc = VNDocumentCameraViewController()
        vc.delegate = context.coordinator
        return vc
    }

    func updateUIViewController(_ vc: VNDocumentCameraViewController, context: Context) {}

    final class Coordinator: NSObject, VNDocumentCameraViewControllerDelegate {
        let onFinish: ([UIImage]) -> Void

        init(onFinish: @escaping ([UIImage]) -> Void) { self.onFinish = onFinish }

        func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
            onFinish((0..<scan.pageCount).map { scan.imageOfPage(at: $0) })
        }

        func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) { onFinish([]) }

        func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: any Error) { onFinish([]) }
    }
}

// MARK: one essay

struct EssayDetailView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let essayId: String

    enum Face: String, CaseIterable, Identifiable {
        case feedback = "Feedback", points = "Punkte", pages = "Seiten"
        var id: String { rawValue }
    }

    @State private var face: Face?
    @State private var confirmRemove = false

    var body: some View {
        Group {
            if let item = model.essays.item(essayId) {
                content(item)
            } else {
                ContentUnavailableView("Essay nicht gefunden", systemImage: "questionmark.folder")
            }
        }
        .navigationTitle(model.essays.item(essayId)?.title ?? "Essay")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func content(_ item: EssayItem) -> some View {
        let shown = face ?? (item.stage == .graded ? .feedback : .pages)
        return VStack(spacing: 0) {
            if item.stage == .graded {
                Picker("Ansicht", selection: Binding(get: { shown }, set: { face = $0 })) {
                    ForEach(Face.allCases) { Text($0.rawValue).tag($0) }
                }
                .pickerStyle(.segmented)
                .padding(.horizontal)
                .padding(.vertical, 8)
            }
            switch shown {
            case .feedback: feedback(item)
            case .points: points(item)
            case .pages: pageList(item)
            }
        }
        .background { TintBackground(tints: [essayTint]) }
        .toolbar {
            if item.submission != nil {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Button("Fotos vom Gerät löschen", systemImage: "trash", role: .destructive) { confirmRemove = true }
                    } label: {
                        Label("Mehr", systemImage: "ellipsis")
                    }
                }
            }
        }
        .confirmationDialog("Fotos dieses Essays vom Gerät löschen?", isPresented: $confirmRemove, titleVisibility: .visible) {
            Button("Löschen", role: .destructive) {
                dismiss()
                model.essays.remove(item.id)
            }
            Button("Abbrechen", role: .cancel) {}
        } message: {
            Text(item.submission?.sent == true ? "Im Vault bleiben Essay und Feedback erhalten." : "Der Essay ist noch nicht gesendet und geht dabei verloren.")
        }
        .onAppear { if item.stage == .graded { model.essays.markSeen(item.id) } }
    }

    @ViewBuilder private func feedback(_ item: EssayItem) -> some View {
        if let note = item.note {
            let wiki = model.wiki
            VaultNoteWebView(payload: VaultNotePayload(md: note.body, path: note.path, title: note.title, folder: EssayNote.folder, tags: [], heading: nil),
                             lookup: { target, from in
                                 guard let p = wiki.resolver.resolve(target, from: from.isEmpty ? note.path : from) else { return nil }
                                 return wiki.data(p)
                             },
                             onOpen: { target in
                                 guard let p = wiki.resolver.resolve(target, from: note.path) else { return }
                                 model.pendingVaultNote = p
                                 model.selectedTab = .notes
                             })
                .ignoresSafeArea(edges: .bottom)
        }
    }

    private func points(_ item: EssayItem) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if let note = item.note, let index = model.essays.index {
                    VStack(alignment: .leading, spacing: 14) {
                        ForEach(index.criteria.filter { note.points[$0.id] != nil }) { c in
                            VStack(alignment: .leading, spacing: 3) {
                                EssayScoreRow(title: c.title, value: Double(note.points[c.id] ?? 0))
                                Text(c.about).font(.caption).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                    .card()
                    if let s = note.strength { remark("Das trägt schon", s, symbol: "hand.thumbsup") }
                    if let s = note.nextStep { remark("Nächster Schritt", s, symbol: "arrow.turn.down.right") }
                    Text("Eigenes Raster nach dem, was der Writing Task verlangt. Oxford vergibt für den Essay keine Punkte nach außen.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .padding()
            .readableColumn()
        }
    }

    private func remark(_ title: String, _ text: String, symbol: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Label(title, systemImage: symbol).font(.headline)
            Text(text).font(.callout).fixedSize(horizontal: false, vertical: true)
        }
        .card()
    }

    private func pageList(_ item: EssayItem) -> some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 8) {
                    Label(item.stageText, systemImage: item.symbol).font(.headline)
                    if item.stage == .inVault {
                        Text("Sag Claude am PC: »Werte meine neuen Essays aus.« Das Feedback erscheint danach hier.")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                    } else if item.stage == .waiting, let message = model.essays.message {
                        Text(message).font(.subheadline).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                    } else if item.stage == .onTheWay {
                        Text("Sobald Obsidian am PC läuft, legt es die Seiten in den Ordner Essays.")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
                .card()
                if let s = item.submission {
                    Text(s.draft.task).font(.callout).fixedSize(horizontal: false, vertical: true).card()
                    ForEach(1...max(1, s.pages), id: \.self) { page in
                        if let data = model.essays.photo(s.id, page: page), let image = UIImage(data: data) {
                            Image(uiImage: image)
                                .resizable()
                                .scaledToFit()
                                .clipShape(.rect(cornerRadius: 12, style: .continuous))
                                .accessibilityLabel("Seite \(page)")
                        }
                    }
                } else {
                    Text("Die Fotos liegen auf dem Gerät, mit dem du sie aufgenommen hast, und im Vault.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
            }
            .padding()
            .readableColumn()
        }
    }
}
