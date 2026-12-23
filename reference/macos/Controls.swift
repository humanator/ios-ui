import AppKit
import SwiftUI

// Row-major order matches demo/app/compare/mac. Fixed cells, intrinsic control heights.
struct Controls: View {
    let date = Calendar.current.date(from: DateComponents(year: 2026, month: 6, day: 12, hour: 10, minute: 30))!
    var body: some View {
        Grid(horizontalSpacing: 0, verticalSpacing: 0) {
            GridRow {
                cell { Button("Save") {}.buttonStyle(.borderedProminent) }
                cell { Button("Cancel") {} }
                cell { Button("Save") {}.buttonStyle(.borderedProminent).disabled(true) }
            }
            GridRow {
                cell { Toggle("Off", isOn: .constant(false)).toggleStyle(.checkbox).labelsHidden() }
                cell { Toggle("On", isOn: .constant(true)).toggleStyle(.checkbox).labelsHidden() }
                cell { Toggle("On", isOn: .constant(true)).toggleStyle(.checkbox).labelsHidden().disabled(true) }
            }
            GridRow {
                cell { toggle(false) }
                cell { toggle(true) }
                cell { toggle(true).disabled(true) }
            }
            GridRow {
                cell { Slider(value: .constant(0.4)) }
                cell { Slider(value: .constant(2), in: 0...6, step: 1) }
                cell { Slider(value: .constant(0.4)).disabled(true) }
            }
            GridRow {
                cell { Stepper("Count", value: .constant(2), in: 0...5).labelsHidden().fixedSize() }
                cell { Stepper("Count", value: .constant(0), in: 0...5).labelsHidden().fixedSize() }
                cell { Stepper("Count", value: .constant(2), in: 0...5).labelsHidden().fixedSize().disabled(true) }
            }
            GridRow {
                cell { picker.pickerStyle(.segmented) }
                cell { picker.pickerStyle(.menu) }
                cell { Search() }
            }
            GridRow {
                cell { TextField("Name", text: .constant("Alex")).textFieldStyle(.roundedBorder) }
                cell { TextField("Name", text: .constant("")).textFieldStyle(.roundedBorder) }
                cell { TextEditor(text: .constant("Notes")).frame(height: 64) }
            }
            GridRow {
                cell { DatePicker("Date", selection: .constant(date), displayedComponents: .date).labelsHidden() }
                cell { DatePicker("Time", selection: .constant(date), displayedComponents: .hourAndMinute).labelsHidden() }
                cell { DatePicker("Date", selection: .constant(date)).labelsHidden() }
            }
            GridRow {
                cell { Text("Name") }
                cell { Divider() }
                cell { DisclosureGroup("Details", isExpanded: .constant(false)) { Text("Content") } }
            }
            GridRow {
                cell { Button("Save") {}.controlSize(.small).buttonStyle(.borderedProminent) }
                cell { Button("Save") {}.controlSize(.large).buttonStyle(.borderedProminent) }
                cell { Button("Save") {}.controlSize(.mini).buttonStyle(.borderedProminent) }
            }
            GridRow {
                cell { Button("Delete", role: .destructive) {} }
                cell { Button("Edit") {}.buttonStyle(.borderless) }
                cell { Button("Help") {}.buttonStyle(.link) }
            }
            GridRow {
                cell { Button {} label: { Image(systemName: "plus") }.buttonStyle(.glass).buttonBorderShape(.circle) }
                cell { GroupBox { Text("Details").frame(maxWidth: .infinity) } }
                cell { Button("Cancel") {}.keyboardShortcut(.cancelAction) }
            }
            GridRow {
                cell { VStack(alignment: .leading) { Text("Name"); TextField("Name", text: .constant("Alex")).textFieldStyle(.roundedBorder) } }
                cell { List { Text("Inbox").badge(4) }.listStyle(.sidebar).frame(height: 56) }
                cell { Button("+") {}.buttonStyle(.borderedProminent) }
            }
            GridRow {
                cell { List { Text("Inbox"); Text("Drafts") }.frame(height: 76) }
                cell { List { Text("Inbox").swipeActions { Button("Delete") {} } }.frame(height: 56) }
                cell { Tabs().frame(height: 64) }
            }
        }
    }
    func cell<V: View>(@ViewBuilder _ content: () -> V) -> some View {
        content().frame(width: 200).frame(width: 240, height: 80).clipped()
    }
    func toggle(_ value: Bool) -> some View {
        Toggle("Value", isOn: .constant(value)).toggleStyle(.switch).labelsHidden()
    }
    var picker: some View {
        Picker("View", selection: .constant("Week")) {
            ForEach(["Day", "Week", "Month"], id: \.self) { Text($0) }
        }.labelsHidden()
    }
}

struct Tabs: NSViewControllerRepresentable {
    func makeNSViewController(context: Context) -> NSTabViewController {
        let tabs = NSTabViewController()
        tabs.tabStyle = .segmentedControlOnTop
        for label in ["Controls", "Lists"] {
            let controller = NSViewController()
            controller.view = NSView()
            controller.title = label
            let item = NSTabViewItem(viewController: controller)
            item.label = label
            tabs.addTabViewItem(item)
        }
        return tabs
    }
    func updateNSViewController(_ controller: NSTabViewController, context: Context) {}
}

struct Search: NSViewRepresentable {
    func makeNSView(context: Context) -> NSSearchField {
        let field = NSSearchField()
        field.placeholderString = "Search"
        return field
    }
    func updateNSView(_ view: NSSearchField, context: Context) {}
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
let window = NSWindow(contentRect: NSMakeRect(0, 0, 720, 960), styleMask: [.titled], backing: .buffered, defer: false)
window.center()
func capture(_ dark: Bool) {
    let mode = dark ? "dark" : "light"
    window.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
    let content = Controls().environment(\.colorScheme, dark ? .dark : .light)
        .environment(\.controlActiveState, .key)
        .background(Color(white: dark ? 0.16 : 0.94))
    let view = NSHostingView(rootView: content)
    window.contentView = view
    window.makeKeyAndOrderFront(nil)
    window.makeFirstResponder(nil)
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
        snapshot(window, mode + "-native")
        let alert = NSAlert()
        // Supply the same application artwork as input to both alert implementations.
        // No alert pixels are included in this image or installed in the registry.
        if let data = alert.icon?.tiffRepresentation, let icon = NSBitmapImageRep(data: data) {
            try! icon.representation(using: .png, properties: [:])!.write(to: output.appendingPathComponent(mode + "-app-icon.png"))
        }
        alert.messageText = "Save changes?"
        alert.informativeText = "Save this document."
        alert.addButton(withTitle: "Save")
        alert.addButton(withTitle: "Cancel")
        alert.layout()
        alert.window.appearance = window.appearance
        alert.window.makeKeyAndOrderFront(nil)
        alert.layout()
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            snapshot(alert.window, mode + "-native-dialog")
            alert.window.orderOut(nil)
            let panel = NSPanel(contentRect: NSMakeRect(0, 0, 320, 140), styleMask: [.titled], backing: .buffered, defer: false)
            panel.appearance = window.appearance
            panel.contentView = NSHostingView(rootView: VStack(alignment: .leading, spacing: 12) {
                Text("Edit").font(.headline)
                TextField("Name", text: .constant("Alex")).textFieldStyle(.roundedBorder)
                HStack { Spacer(); Button("Save") {}.keyboardShortcut(.defaultAction) }
            }.padding().frame(width: 320, height: 140))
            window.beginSheet(panel)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) {
                snapshot(panel, mode + "-native-sheet")
                window.endSheet(panel)
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                    menuCapture(view, mode)
                    if dark { app.terminate(nil) } else { capture(true) }
                }
            }
        }
    }
}

let output = URL(fileURLWithPath: CommandLine.arguments[1])
func snapshot(_ target: NSWindow, _ name: String) {
    guard let view = target.contentView else { fatalError("Missing content for " + name) }
    let size = view.bounds.size
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width * 2), pixelsHigh: Int(size.height * 2),
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    rep.size = size
    view.layoutSubtreeIfNeeded()
    view.cacheDisplay(in: view.bounds, to: rep)
    try! rep.representation(using: .png, properties: [:])!.write(to: output.appendingPathComponent(name + ".png"))
    print(name, size, target.isKeyWindow, app.isActive)
}

func menuCapture(_ view: NSView, _ mode: String) {
    let menu = NSMenu()
    menu.autoenablesItems = false
    for title in ["Copy", "Paste"] { menu.addItem(withTitle: title, action: nil, keyEquivalent: "") }
    let old = Set(app.windows)
    let timer = Timer(timeInterval: 0.5, repeats: false) { _ in
        if let popup = app.windows.first(where: { !old.contains($0) && $0.isVisible && $0.frame.width > 50 }) {
            snapshot(popup, mode + "-native-menu")
        }
        menu.cancelTracking()
    }
    RunLoop.main.add(timer, forMode: .eventTracking)
    menu.popUp(positioning: nil, at: NSPoint(x: 100, y: 500), in: view)
}
DispatchQueue.main.async { app.activate(); capture(false) }
app.run()
