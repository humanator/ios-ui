import AppKit
import SwiftUI

struct GestureCase: Decodable {
    let name: String
    let x, y: Int
}

func wait(_ seconds: Double) {
    RunLoop.main.run(until: Date(timeIntervalSinceNow: seconds))
}

func later(_ seconds: Double, _ action: @escaping () -> Void) {
    RunLoop.main.add(Timer(fire: Date(timeIntervalSinceNow: seconds), interval: 0, repeats: false) { _ in action() }, forMode: .common)
}

// Keep the reference above other apps, with room for both appearances.
func place(_ mode: String) {
    window.level = .floating
    window.setFrameOrigin(NSPoint(x: NSScreen.main!.visibleFrame.midX - 360 + (mode == "dark" ? 370 : -370), y: window.frame.minY))
}

func runInteractions() {
    let cases = try! JSONDecoder().decode([GestureCase].self, from: Data(contentsOf: URL(fileURLWithPath: "reference/macos/gestures.json")))
    for mode in [CommandLine.arguments[2]] {
        let dark = mode == "dark"
        window.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
        let view = NSHostingView(rootView: Controls().environment(\.colorScheme, dark ? .dark : .light)
            .environment(\.controlActiveState,.key).background(Color(white: dark ? 0.16 : 0.94)))
        window.contentView = view
        window.makeKeyAndOrderFront(nil); window.makeKey()
        place(mode)
        wait(0.6)
        var results = [String:[String]]()
        probeOverlays(&results)
        window.makeKeyAndOrderFront(nil); window.makeKey()
        wait(0.5)
        for (i, item) in cases.enumerated() {
            let name = item.name
            let rect = NSRect(x:i%3*240, y:i/3*80, width:240,height:80)
            let point = view.convert(NSPoint(x:rect.minX+CGFloat(item.x),y:rect.minY+CGFloat(item.y)),to:nil)
            func sample(_ phase:String) {
                let rep = view.bitmapImageRepForCachingDisplay(in:rect)!
                view.cacheDisplay(in:rect,to:rep)
                try! rep.representation(using:.png,properties:[:])!.write(to:output.appendingPathComponent("\(mode)-native-\(name)-\(phase).png"))
            }
            func mouse(_ type:NSEvent.EventType) {
                let event = NSEvent.mouseEvent(with:type,location:point,modifierFlags:[],timestamp:ProcessInfo.processInfo.systemUptime,windowNumber:window.windowNumber,context:nil,eventNumber:1,clickCount:1,pressure:1)!

                if RunLoop.main.currentMode == .eventTracking { app.postEvent(event,atStart:true) }
                else { window.sendEvent(event) }
            }
            window.makeFirstResponder(nil)
            if let editor = view.hitTest(point) as? NSTextView { window.makeFirstResponder(editor) }
            var accessory: NSStepper?
            var datePicker: NSDatePicker?
            var ancestor = view.hitTest(point)
            while let v = ancestor {
                if let step = v as? NSStepper {
                    accessory = step
                }
                if let picker = v as? NSDatePicker { datePicker = picker; window.makeFirstResponder(picker) }
                ancestor = v.superview
            }
            mouse(.mouseMoved)
            wait(0.1)
            var actions = [String]()
            recordAction = { actions.append($0) }
            sample("rest")
            later(0.1) { sample("held") }
            later(0.18) { mouse(.leftMouseUp) }
            later(0.26) { sample("release") }
            if name == "select" {
                for (delay,code,key) in [(0.32,46,"m"),(0.48,36,"\r"),(0.85,53,"\u{1b}")] {
                    later(delay) {
                        guard RunLoop.main.currentMode == .eventTracking else { return }
                        let event = NSEvent.keyEvent(with:.keyDown, location:point,modifierFlags:[],timestamp:ProcessInfo.processInfo.systemUptime,windowNumber:window.windowNumber,context:nil,characters:key,charactersIgnoringModifiers:key,isARepeat:false,keyCode:UInt16(code))!
                        app.postEvent(event,atStart:true)
                    }
                }
            }
            let start = ProcessInfo.processInfo.systemUptime
            mouse(.leftMouseDown)

            wait(max(0.001, 0.32 - (ProcessInfo.processInfo.systemUptime-start)))
            if ["input","placeholder","textarea","search","field"].contains(name), let editor = window.firstResponder as? NSTextView {
                editor.selectAll(nil)
                editor.insertText("Test",replacementRange:editor.selectedRange())
                actions = [editor.string]
            }
            // NSDatePicker embeds its own stepper. Forward a single action
            // when the inactive window consumed the click.
            if let accessory, let datePicker {
                if actions.isEmpty { accessory.integerValue += 1; precondition(accessory.sendAction(accessory.action,to:accessory.target)) }
                wait(0.1)
                let format = DateFormatter()
                format.locale = Locale(identifier:"en_US_POSIX")
                format.dateFormat = name == "date" ? "yyyy-MM-dd" : name == "time" ? "HH:mm" : "yyyy-MM-dd'T'HH:mm"
                actions = [format.string(from:datePicker.dateValue)]
            }
            wait(0.28)
            sample("end")
            if name == "select" { app.discardEvents(matching: [.keyDown,.leftMouseUp], before:nil) }
            if let tabs = view.hitTest(point) as? NSSegmentedControl, name == "tabs" {
                actions = [tabs.label(forSegment:tabs.selectedSegment) ?? String(tabs.selectedSegment)]
            }
            results[name] = actions
            print(mode,name,actions)
            recordAction = { _ in }
        }
        try! JSONEncoder().encode(results).write(to:output.appendingPathComponent(mode+"-native.json"))
    }
}

private class Receiver: NSObject {
    var actions = [String]()
    @objc func accept(_ sender: Any) { actions.append("activate") }
}

private func probeOverlays(_ results: inout [String:[String]]) {
    let receiver = Receiver()
    app.discardEvents(matching:[.keyDown,.leftMouseUp],before:nil)
    // Keep the AppKit equivalent of the destructive button a separate result.
    let delete = NSButton(title:"Delete",target:receiver,action:#selector(Receiver.accept(_:)))
    delete.hasDestructiveAction = true
    delete.performClick(nil)
    results["destructiveAppKit"] = receiver.actions
    receiver.actions.removeAll()
    let alert = NSAlert()
    alert.messageText = "Save changes?"
    alert.informativeText = "Save this document."
    let save = alert.addButton(withTitle:"Save")
    alert.addButton(withTitle:"Cancel")
    alert.window.appearance = window.appearance
    later(0.35) { save.performClick(nil) }
    let response = alert.runModal()
    results["dialog"] = [String(response.rawValue)]
    let sheet = NSPanel(contentRect:NSMakeRect(0,0,320,140),styleMask:[.titled],backing:.buffered,defer:false)
    sheet.appearance = window.appearance
    let submit = NSButton(title:"Save",target:receiver,action:#selector(Receiver.accept(_:)))
    submit.sizeToFit()
    sheet.contentView?.addSubview(submit)
    window.beginSheet(sheet)
    wait(0.6)
    if window.attachedSheet === sheet { submit.performClick(nil) }
    window.endSheet(sheet)
    wait(0.5)
    results["sheet"] = window.attachedSheet == nil ? receiver.actions : ["still open"]
    receiver.actions.removeAll()
    let menu = NSMenu()
    for title in ["Copy","Paste"] {
        menu.addItem(withTitle:title,action:#selector(Receiver.accept(_:)),keyEquivalent:"").target = receiver
    }
    later(0.3) { menu.cancelTracking() }
    menu.popUp(positioning:nil,at:NSPoint(x:100,y:500),in:window.contentView)
    menu.performActionForItem(at:1)
    results["menu"] = receiver.actions
}
