import UIKit
import WebKit

/// The web view of a lesson, with math keys right on the keyboard: minus, plus, slash, power, root, brackets, pi.
///
/// iOS shows only digits and a comma for number fields. WebKit asks the web view for the bar above the keyboard, so
/// overriding inputAccessoryView is enough. (Earlier the app exchanged the class of a view inside WebKit at runtime;
/// that can end the app when the web view goes away at the end of a lesson.) If the system leaves the bar out, the
/// lesson runtime shows the same keys as a row at the field instead.
final class LessonWKWebView: WKWebView {
    var keyBar: MathKeyBar?

    override var inputAccessoryView: UIView? { keyBar ?? super.inputAccessoryView }

    /// A field of the lesson has the keyboard.
    var isEditingField: Bool {
        scrollView.subviews.contains { $0.isFirstResponder }
    }

    /// The bar is on screen right now.
    var isShowingKeys: Bool {
        guard let keyBar else { return false }
        return keyBar.window != nil && !keyBar.isHidden
    }

    /// Before the view goes: closes the keyboard and lets go of the bar while everything is still in place.
    func retire() {
        endEditing(true)
        keyBar = nil
        navigationDelegate = nil
        stopLoading()
    }
}

/// The bar itself: keyboard-style keys and »Fertig« to close the keyboard.
final class MathKeyBar: UIInputView, UIInputViewAudioFeedback {
    private let insert: (String) -> Void
    private let done: () -> Void

    var enableInputClicksWhenVisible: Bool { true }

    init(insert: @escaping (String) -> Void, done: @escaping () -> Void) {
        self.insert = insert
        self.done = done
        super.init(frame: CGRect(x: 0, y: 0, width: 390, height: 50), inputViewStyle: .keyboard)
        autoresizingMask = [.flexibleWidth]
        allowsSelfSizing = true

        let keys: [(title: String, text: String, name: String)] = [
            ("−", "-", "minus"), ("+", "+", "plus"), ("/", "/", "geteilt durch"), ("^", "^", "hoch"),
            ("√", "√", "Wurzel"), ("(", "(", "Klammer auf"), (")", ")", "Klammer zu"), ("π", "π", "pi"),
        ]
        let row = UIStackView()
        row.axis = .horizontal
        row.distribution = .fillEqually
        row.spacing = 5
        for key in keys {
            var config = UIButton.Configuration.gray()
            config.attributedTitle = AttributedString(key.title, attributes: AttributeContainer([.font: UIFont.systemFont(ofSize: 21, weight: .semibold)]))
            config.baseForegroundColor = .label
            config.cornerStyle = .medium
            config.contentInsets = NSDirectionalEdgeInsets(top: 4, leading: 0, bottom: 4, trailing: 0)
            let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in
                UIDevice.current.playInputClick()
                self?.insert(key.text)
            })
            button.accessibilityLabel = key.name
            row.addArrangedSubview(button)
        }
        var doneConfig = UIButton.Configuration.plain()
        doneConfig.attributedTitle = AttributedString("Fertig", attributes: AttributeContainer([.font: UIFont.systemFont(ofSize: 17, weight: .semibold)]))
        let doneButton = UIButton(configuration: doneConfig, primaryAction: UIAction { [weak self] _ in self?.done() })
        doneButton.setContentHuggingPriority(.required, for: .horizontal)
        doneButton.setContentCompressionResistancePriority(.required, for: .horizontal)

        let bar = UIStackView(arrangedSubviews: [row, doneButton])
        bar.axis = .horizontal
        bar.spacing = 8
        bar.alignment = .fill
        bar.translatesAutoresizingMaskIntoConstraints = false
        addSubview(bar)
        NSLayoutConstraint.activate([
            bar.leadingAnchor.constraint(equalTo: safeAreaLayoutGuide.leadingAnchor, constant: 6),
            bar.trailingAnchor.constraint(equalTo: safeAreaLayoutGuide.trailingAnchor, constant: -4),
            bar.topAnchor.constraint(equalTo: topAnchor, constant: 6),
            bar.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -6),
            heightAnchor.constraint(equalToConstant: 50),
        ])
    }

    required init?(coder: NSCoder) { nil }
}
