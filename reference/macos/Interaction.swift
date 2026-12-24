import AppKit

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let window = NSWindow(
  contentRect: NSRect(x: 200, y: 300, width: 300, height: 140), styleMask: [.titled],
  backing: .buffered, defer: false)
let step = NSStepper()
let segments = NSSegmentedControl(
  labels: ["One", "Two", "Three"], trackingMode: .selectOne, target: nil, action: nil)
let toggle = NSSwitch()
let startTime = { ProcessInfo.processInfo.systemUptime }
var start = startTime()
class Observer: NSObject {
  @objc func changed(_ control: NSControl) {
    print(
      "action ms, step, segment, switch", Int((startTime() - start) * 1000), step.integerValue,
      segments.selectedSegment, toggle.state.rawValue)
  }
}
let observer = Observer()
func send(_ control: NSControl, _ type: NSEvent.EventType, _ x: CGFloat, _ y: CGFloat) {
  let point = control.convert(
    NSPoint(x: control.bounds.width * x, y: control.bounds.height * y), to: nil)
  let event = NSEvent.mouseEvent(
    with: type, location: point, modifierFlags: [], timestamp: startTime(),
    windowNumber: window.windowNumber, context: nil, eventNumber: 1, clickCount: 1, pressure: 1)!
  window.sendEvent(event)
}
func run(
  _ c: NSControl, _ x: CGFloat, _ y: CGFloat, _ endX: CGFloat, _ endY: CGFloat, _ duration: Double
) {
  window.contentView!.subviews = [c]
  c.sizeToFit()
  c.setFrameOrigin(NSPoint(x: 50, y: 50))
  c.target = observer
  c.action = #selector(Observer.changed(_:))
  segments.selectedSegment = 0
  toggle.state = .off
  step.integerValue = 40
  window.display()
  print(type(of: c), c.frame, x, y, endX, endY)
  start = startTime()
  for (delay, kind) in [
    (duration / 2, NSEvent.EventType.leftMouseDragged), (duration, NSEvent.EventType.leftMouseUp),
  ] {
    RunLoop.main.add(
      Timer(fire: Date(timeIntervalSinceNow: delay), interval: 0, repeats: false) { _ in
        send(c, kind, endX, endY)
      }, forMode: .common)
  }
  send(c, .leftMouseDown, x, y)
  RunLoop.main.run(until: Date(timeIntervalSinceNow: duration + 0.05))
}
window.orderFrontRegardless()
step.isContinuous = true
step.valueWraps = false
window.appearance = NSAppearance(named: .aqua)
// Window-local NSEvents never click other apps. AppKit uses bottom-up coordinates.
run(step, 0.5, 0.75, 0.5, 0.75, 1.35)
run(step, 0.5, 0.75, 0.5, 0.25, 1.3)
run(step, 0.5, 0.75, 3, 0.75, 1.3)
run(segments, 0.5, 0.5, 0.85, 3, 0.2)
run(toggle, 0.2, 0.5, 0.35, 0.5, 0.2)
run(toggle, 0.2, 0.5, 0.2, 3, 0.2)
RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.5))

// Sample a horizontal alpha profile, independent of the action callback.
// This observes view rendering, not compositor presentation times.
let timer = Timer(timeInterval: 0.016, repeats: true) { _ in
  guard let c = window.contentView?.subviews.first,
    let image = c.bitmapImageRepForCachingDisplay(in: c.bounds)
  else { return }
  c.cacheDisplay(in: c.bounds, to: image)
  let line = (0..<image.pixelsWide).map {
    image.colorAt(x: $0, y: image.pixelsHigh / 2)!.usingColorSpace(.deviceRGB)!.alphaComponent
  }
  if c === toggle {
    let thumb = line.indices.filter { line[$0] > 0.25 }
    print(
      "thumb ms, first, last", Int((startTime() - start) * 1000), thumb.first ?? -1,
      thumb.last ?? -1)
  } else {
    print(
      "segments ms, alpha", Int((startTime() - start) * 1000),
      (0..<3).map { Int(line[line.count * (1 + $0 * 5) / 15] * 255) })
  }
}
RunLoop.main.add(timer, forMode: .common)
run(toggle, 0.2, 0.5, 0.2, 0.5, 0.2)
RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.4))
run(segments, 0.5, 0.5, 0.85, 0.5, 0.2)
RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.4))
