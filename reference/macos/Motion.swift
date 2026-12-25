import AppKit
import ScreenCaptureKit
import SwiftUI

// Records composited frames, including glass and focus rings. The filter admits
// only this process, so other apps' windows never reach the capture.
final class Recorder: NSObject, SCStreamOutput {
    private var stream: SCStream?
    private let queue = DispatchQueue(label: "frames")
    private let context = CIContext()
    private var frames = [(Double, CGImage)]()
    private var latest: CIImage?
    private var recording = false

    func start(_ screen: NSScreen) async throws {
        let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
        guard let me = content.applications.first(where: { $0.processID == getpid() }),
              let id = screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? CGDirectDisplayID,
              let display = content.displays.first(where: { $0.displayID == id }) else {
            throw NSError(domain: "Motion", code: 1, userInfo: [
                NSLocalizedDescriptionKey: "ScreenCaptureKit could not find the reference app or its display. Check Screen Recording access and the logged-in display session."
            ])
        }
        let config = SCStreamConfiguration()
        config.width = display.width * 2
        config.height = display.height * 2
        config.minimumFrameInterval = CMTime(value: 1, timescale: 60)
        config.showsCursor = false
        config.colorSpaceName = CGColorSpace.sRGB
        config.queueDepth = 8
        let stream = SCStream(filter: SCContentFilter(display: display, including: [me], exceptingWindows: []),
                              configuration: config, delegate: nil)
        try stream.addStreamOutput(self, type: .screen, sampleHandlerQueue: queue)
        try await stream.startCapture()
        self.stream = stream
    }
    var region = CGRect.zero
    func stream(_ stream: SCStream, didOutputSampleBuffer sample: CMSampleBuffer, of type: SCStreamOutputType) {
        guard let buffer = sample.imageBuffer else { return }
        latest = CIImage(cvImageBuffer: buffer)
        if recording { keep(sample.presentationTimeStamp.seconds) }
    }
    private func keep(_ time: Double) {
        guard let image = latest else { return }
        let r = CGRect(x: region.minX, y: image.extent.height - region.maxY, width: region.width, height: region.height)
        guard !r.isEmpty, let frame = context.createCGImage(image, from: r) else { return }
        frames.append((time, frame))
    }
    // Screen points, top-left origin.
    func begin(_ rect: CGRect) {
        queue.sync {
            region = rect.applying(CGAffineTransform(scaleX: 2, y: 2)).integral
            frames = []
            recording = true
            // An unchanged screen sends no frames, so start from the last one.
            keep(now())
        }
    }
    func end(_ folder: URL, _ start: Double) {
        let taken = queue.sync { recording = false; return frames }
        try! FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        for (time, image) in taken {
            let name = String(format: "%+05d.png", Int((time - start) * 1000))
            try! NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])!
                .write(to: folder.appendingPathComponent(name))
        }
        print(folder.lastPathComponent, taken.count, "frames")
    }
}

func now() -> Double { CMClockGetTime(CMClockGetHostTimeClock()).seconds }

func runMotion() {
    setbuf(stdout, nil)
    let cases = try! JSONDecoder().decode([GestureCase].self, from: Data(contentsOf: URL(fileURLWithPath: "reference/macos/gestures.json")))
    let only = CommandLine.arguments.count > 3 ? Set(CommandLine.arguments[3].split(separator: ",").map(String.init)) : nil
    let hold = 0.5
    let recorder = Recorder()
    var ready = false
    app.activate(ignoringOtherApps: true)
    window.makeKeyAndOrderFront(nil)
    wait(0.3)
    wait(0.3)
    // Moving the tall grid can put most of it on another display.
    let screen = NSScreen.main!
    Task { do { try await recorder.start(screen); ready = true } catch { fputs("Capture failed: \(error.localizedDescription)\n", stderr); exit(1) } }
    while !ready { wait(0.05) }
    for mode in [CommandLine.arguments[2]] {
        let dark = mode == "dark"
        window.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
        let view = NSHostingView(rootView: Controls().environment(\.colorScheme, dark ? .dark : .light)
            .environment(\.controlActiveState, .key).background(Color(white: dark ? 0.16 : 0.94)))
        window.contentView = view
        window.makeKeyAndOrderFront(nil)
        place(mode)
        wait(0.6)
        print(mode, "active appearance forced, app active", app.isActive)
        func screenRect(_ rect: NSRect) -> CGRect {
            let r = window.convertToScreen(view.convert(rect, to: nil))
            return CGRect(x: r.minX - screen.frame.minX, y: screen.frame.maxY - r.maxY, width: r.width, height: r.height)
        }
        for (i, item) in cases.enumerated() where only?.contains(item.name) ?? true {
            let rect = NSRect(x: i % 3 * 240, y: i / 3 * 80, width: 240, height: 80)
            // The grid can be taller than the screen, so bring each cell into view.
            let visible = screen.visibleFrame
            window.setFrameOrigin(NSPoint(x: window.frame.minX, y: visible.midY - view.bounds.height + rect.midY))
            let point = view.convert(NSPoint(x: rect.minX + CGFloat(item.x), y: rect.minY + CGFloat(item.y)), to: nil)
            func mouse(_ type: NSEvent.EventType) {
                let event = NSEvent.mouseEvent(with: type, location: point, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
                    windowNumber: window.windowNumber, context: nil, eventNumber: 1, clickCount: 1, pressure: 1)!
                if RunLoop.main.currentMode == .eventTracking { app.postEvent(event, atStart: true) } else { window.sendEvent(event) }
            }
            var actions = [String]()
            var start = now()
            recordAction = { actions.append("\($0)@\(Int((now() - start) * 1000))") }
            window.makeFirstResponder(nil)
            wait(0.1)
            recorder.begin(screenRect(rect))
            start = now() + 0.15
            later(0.15) {
                later(hold) { mouse(.leftMouseUp) }
                mouse(.leftMouseDown)
            }
            // A click leaves the pop-up button's menu open.
            later(0.15 + hold + 0.5) {
                guard RunLoop.main.currentMode == .eventTracking else { return }
                app.postEvent(NSEvent.keyEvent(with: .keyDown, location: point, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
                    windowNumber: window.windowNumber, context: nil, characters: "\u{1b}", charactersIgnoringModifiers: "\u{1b}", isARepeat: false, keyCode: 53)!, atStart: true)
            }
            wait(0.15 + hold + 0.75)
            recorder.end(output.appendingPathComponent("\(mode)-\(item.name)"), start)
            print("  actions", actions, screenRect(rect))
            recordAction = { _ in }
        }
        guard only?.contains("overlays") ?? true else { continue }
        window.center()
        place(mode)
        wait(0.3)
        let area = screenRect(NSRect(x: 0, y: 0, width: 720, height: view.bounds.height))
            .intersection(CGRect(origin: .zero, size: screen.frame.size))
        var start = now()
        // Opening starts at 0 and closing at 600 ms.
        func record(_ name: String, open: () -> Void, close: @escaping () -> Void) {
            recorder.begin(area)
            wait(0.1)
            start = now()
            later(0.6, close)
            open()
            wait(max(0.01, start + 1.3 - now()))
            recorder.end(output.appendingPathComponent(mode + "-" + name), start)
        }
        let alert = NSAlert()
        alert.messageText = "Save changes?"
        alert.informativeText = "Save this document."
        let save = alert.addButton(withTitle: "Save")
        alert.addButton(withTitle: "Cancel")
        alert.window.appearance = window.appearance
        record("dialog", open: { alert.runModal() }, close: { save.performClick(nil) })
        // Attached to a window, as SwiftUI presents alerts.
        let attached = NSAlert()
        attached.messageText = "Save changes?"
        attached.informativeText = "Save this document."
        let confirm = attached.addButton(withTitle: "Save")
        attached.addButton(withTitle: "Cancel")
        record("alert-sheet", open: { attached.beginSheetModal(for: window) }, close: { confirm.performClick(nil) })
        let panel = NSPanel(contentRect: NSRect(x: 0, y: 0, width: 320, height: 140), styleMask: [.titled], backing: .buffered, defer: false)
        panel.appearance = window.appearance
        record("sheet", open: { window.beginSheet(panel) }, close: { window.endSheet(panel) })
        let menu = NSMenu()
        menu.autoenablesItems = false
        for title in ["Copy", "Paste"] { menu.addItem(withTitle: title, action: nil, keyEquivalent: "") }
        menu.appearance = window.appearance
        record("menu", open: { menu.popUp(positioning: nil, at: NSPoint(x: 360, y: 500), in: view) }, close: { menu.cancelTracking() })
    }
}
