// Run from the project root on macOS:
// swift scripts/generate-system-symbols.swift > src/components/icons/system-symbols.json
import AppKit

let names = [
    "slider.horizontal.3",
    "sidebar.left",
    "checkmark.circle",
    "arrow.clockwise",
    "pin",
    "pin.fill",
    "pin.slash",
    "trash",
    "arrow.up",
    "pencil",
    "square.and.pencil",
    "folder",
    "puzzlepiece",
    "swatchpalette",
    "keyboard",
    "info.circle",
    "eye",
    "chevron.left",
    "magnifyingglass",
    "xmark",
    "square.and.arrow.up",
    "doc.on.doc",
    "printer",
    "arrow.down.document",
    "folder.badge.plus",
    "bold",
    "italic",
    "underline",
    "strikethrough",
    "paragraph",
    "list.bullet",
    "list.number",
    "checklist",
    "text.quote",
    "chevron.left.forwardslash.chevron.right",
    "curlybraces.square",
    "sum",
    "minus",
    "link",
    "photo",
    "tablecells",
    "arrow.down",
    "chevron.down",
    "chevron.right",
    "checkmark",
    "viewfinder",
    "sun.max",
    "moon",
    "flowchart",
    "arrow.triangle.branch",
    "circle.circle",
    "plus",
]

// Keep enough pixels for Retina at Scratch's maximum interface zoom.
let pixels = 72
let edge = CGFloat(pixels)
let configuration = NSImage.SymbolConfiguration(pointSize: edge, weight: .regular)

func render(name: String) -> String? {
    guard let image = NSImage(systemSymbolName: name, accessibilityDescription: nil)?
        .withSymbolConfiguration(configuration) else { return nil }
    let opticalScale: CGFloat
    switch name {
    case "bold", "italic", "underline", "paragraph": opticalScale = 0.84
    case "strikethrough", "plus": opticalScale = 0.94
    case "checkmark.circle": opticalScale = 0.93
    case "pin", "pin.fill": opticalScale = 0.95
    case "arrow.clockwise": opticalScale = 0.88
    case "square.and.arrow.up": opticalScale = 1.10
    default: opticalScale = 1
    }

    let baselineOffset: CGFloat
    switch name {
    case "underline": baselineOffset = edge / 12
    case "strikethrough": baselineOffset = edge / 36
    case "checkmark.circle", "plus": baselineOffset = -edge / 36
    case "pin", "pin.fill": baselineOffset = edge / 24
    case "square.and.arrow.up": baselineOffset = -edge / 18
    default: baselineOffset = 0
    }

    let scale = edge * opticalScale / max(image.size.width, image.size.height)
    let width = image.size.width * scale
    let height = image.size.height * scale
    let frame = NSRect(
        x: ((edge - width) / 2).rounded(),
        y: ((edge - height) / 2 - baselineOffset).rounded(),
        width: width,
        height: height
    )
    guard let bitmap = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: pixels * 4, bitsPerPixel: 32
    ), let data = bitmap.bitmapData,
       let context = NSGraphicsContext(bitmapImageRep: bitmap) else { return nil }
    data.initialize(repeating: 0, count: pixels * bitmap.bytesPerRow)

    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = context
    image.draw(in: frame, from: .zero, operation: .sourceOver, fraction: 1)
    NSGraphicsContext.restoreGraphicsState()
    guard let png = bitmap.representation(using: .png, properties: [:]) else { return nil }
    return "data:image/png;base64," + png.base64EncodedString()
}

var assets: [String: String] = [:]
for name in names {
    assets[name] = render(name: name)
}

let json = try JSONSerialization.data(withJSONObject: assets, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes])
print(String(decoding: json, as: UTF8.self))
