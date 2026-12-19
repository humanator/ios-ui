import UIKit

// Report actual settings separately from the simulated colour traits below.
print("Reduce Motion", UIAccessibility.isReduceMotionEnabled)
print("Reduce Transparency", UIAccessibility.isReduceTransparencyEnabled)
print("Increase Contrast", UIAccessibility.isDarkerSystemColorsEnabled)
print("Body size", UIFont.preferredFont(forTextStyle: .body).pointSize)

let colors: [(String, UIColor)] = [
    ("red", .systemRed), ("orange", .systemOrange), ("blue", .systemBlue),
    ("secondary", .secondaryLabel), ("placeholder", .placeholderText),
    ("separator", .separator), ("green", .systemGreen)
]
for mode in [UIUserInterfaceStyle.light, .dark] {
    for contrast in [UIAccessibilityContrast.normal, .high] {
        let traits = UITraitCollection { $0.userInterfaceStyle = mode; $0.accessibilityContrast = contrast }
        print("Mode",mode.rawValue,"contrast",contrast.rawValue)
        for (label,color) in colors {
            let rgb = color.resolvedColor(with: traits).cgColor.converted(to: CGColorSpace(name: CGColorSpace.sRGB)!, intent: .defaultIntent, options: nil)!
            print(label, rgb.components!.prefix(3).map { Int(($0*255).rounded()) },rgb.alpha)
        }
    }
}
