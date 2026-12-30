import SwiftUI
import UIKit

@main
struct Reference: App {
    var body: some Scene {
        WindowGroup {
            if CommandLine.arguments.contains("-glass-groups") {
                GlassGroupsReference()
            } else if CommandLine.arguments.contains("-actions") {
                ActionsReference()
            } else if CommandLine.arguments.contains("-haptics") {
                NavigationStack { FeedbackReference() }
            } else if CommandLine.arguments.contains("-stack") {
                StackReference()
            } else if CommandLine.arguments.contains("-refresh") {
                RefreshReference()
            } else if CommandLine.arguments.contains("-search") {
                NavigationStack { SearchReference() }
            } else if CommandLine.arguments.contains("-dates") {
                NavigationStack { DateReference() }
            } else if CommandLine.arguments.contains("-context-menu") {
                ContextMenuReference()
            } else if CommandLine.arguments.contains("-glass-surfaces") {
                GlassSurfacesReference()
            } else if CommandLine.arguments.contains("-glass-controls") {
                GlassControlsReference()
            } else if CommandLine.arguments.contains("-controls") {
                ButtonReference()
            } else if CommandLine.arguments.contains("-navigation") {
                NavigationReference()
            } else if CommandLine.arguments.contains("-components") {
                NavigationStack { Components() }
            } else {
                Controls()
            }
        }
    }
}

struct NavigationReference: View {
    @State private var selection = CommandLine.arguments.contains("-forms-tab") ? 2 : 1

    var body: some View {
        TabView(selection: $selection) {
            Tab("Controls", systemImage: "slider.horizontal.3", value: 0) {
                Color.white.ignoresSafeArea()
            }
            Tab("Lists", systemImage: "list.bullet", value: 1) {
                NavigationStack {
                    List(0..<50) { index in
                        Text("Row \(index)")
                    }
                    .navigationTitle("Lists")
                    .navigationSubtitle("On a phone, swipe a row left or right")
                }
            }
            Tab("Forms", systemImage: "square.and.pencil", value: 2) {
                Color.black.ignoresSafeArea()
            }
            Tab("Theme", systemImage: "paintpalette", value: 3) {
                ScrollView {
                    VStack(spacing: 0) {
                        ForEach(0..<80) { index in
                            (index.isMultiple(of: 2) ? Color.blue : Color.orange).frame(height: 32)
                        }
                    }
                }
            }
        }
    }
}

struct Controls: View {
    @State private var transport = "Train"
    @State private var trip = "Weekend"
    @State private var name = ""
    @State private var items = ["Passport", "Charger", "Headphones", "Umbrella"]
    @State private var packed = Set<String>()
    @State private var sheet = CommandLine.arguments.contains("-sheet")
    @State private var alert = false

    var body: some View {
        NavigationStack {
            List {
                Section("Transport") {
                    Picker("Transport", selection: $transport) {
                        ForEach(["Train", "Car", "Plane"], id: \.self) { Text($0) }
                    }
                    .labelsHidden()
                    .pickerStyle(.menu)
                    Picker("Seat", selection: .constant("Disabled")) {
                        Text("Disabled").tag("Disabled")
                    }
                    .labelsHidden()
                    .pickerStyle(.menu)
                    .disabled(true)
                }
                Section("Packing") {
                    ForEach(items, id: \.self) { item in
                        Label(item, systemImage: packed.contains(item) ? "checkmark.circle.fill" : "circle")
                            .swipeActions(edge: .trailing) {
                                Button("Delete", systemImage: "trash", role: .destructive) {
                                    items.removeAll { $0 == item }
                                }
                            }
                            .swipeActions(edge: .leading) {
                                Button(packed.contains(item) ? "Unpack" : "Packed", systemImage: "checkmark") {
                                    if !packed.insert(item).inserted { packed.remove(item) }
                                }.tint(.green)
                            }
                    }
                }
                Section {
                    NavigationLink("Components") { Components() }
                    Button("New trip") { sheet = true }
                    Button("Open dialog") { alert = true }
                    Button("Reset list") {
                        items = ["Passport", "Charger", "Headphones", "Umbrella"]
                        packed.removeAll()
                    }
                }
            }
            .navigationTitle("Reference")
            .alert("Delete this list?", isPresented: $alert) {
                Button("Keep it", role: .cancel) {}
                Button("Delete", role: .destructive) { items.removeAll() }
            } message: { Text("The four items on it are deleted too.") }
            .sheet(isPresented: $sheet) {
                NavigationStack {
                    Form {
                        LabeledContent("Name") {
                            TextField("Required", text: $name).multilineTextAlignment(.trailing)
                        }
                        Picker("Type", selection: $trip) {
                            ForEach(["Weekend", "Holiday", "Work"], id: \.self) { Text($0) }
                        }
                        .pickerStyle(.menu)
                    }
                    .navigationTitle("New trip")
                    .navigationBarTitleDisplayMode(.inline)
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button("Cancel", role: .cancel) { sheet = false }
                        }
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Save") { sheet = false }.disabled(name.isEmpty)
                        }
                    }
                }
                .presentationDetents([.medium, .large])
            }
        }
    }
}

struct Components: View {
    @State private var expanded = CommandLine.arguments.contains("-expanded")
    @State private var city = ""
    @State private var notes = "Anything to remember"
    @State private var saved = false

    var body: some View {
        Form {
            GroupBox("Weekend bag") {
                Text("Passport, charger, headphones and an umbrella.")
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .listRowInsets(EdgeInsets())
            .listRowBackground(Color.clear)

            Section {
                Text("Packing").badge(4)
                Text("Status").badge("Packed")
                DisclosureGroup("More details", isExpanded: $expanded) {
                    Text(CommandLine.arguments.contains("-short") ? "Pack liquids separately." : "Liquids go in a clear bag, in containers of up to 100 ml.")
                }
            }

            Section {
                LabeledContent("City") {
                    TextField("Where to?", text: $city).multilineTextAlignment(.trailing)
                }
                TextEditor(text: $notes)
                    .accessibilityLabel("Notes")
            } header: {
                Text("Trip")
            } footer: {
                Text("Count the nights, not the days.")
            }

            Button("Save") { withAnimation { saved = true } }
        }
        .navigationTitle("Components")
        .overlay(alignment: .bottom) {
            if saved {
                // A composition for app feedback, not a system notification.
                HStack(spacing: 12) {
                    Label("List saved", systemImage: "checkmark.circle")
                        .font(.subheadline.weight(.semibold))
                    Spacer()
                    Button("Undo") { withAnimation { saved = false } }
                        .font(.subheadline.weight(.semibold))
                }
                .padding(.horizontal, 20)
                .frame(minHeight: 52)
                .glassEffect()
                .padding()
                .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
    }
}

struct ButtonReference: View {
    @State private var selection = Set<String>()
    @State private var hits = 0

    var body: some View {
        VStack(spacing: 14) {
            Group {
                Button("Extra small") { hits += 1 }.controlSize(.small)
                Button("Small") { hits += 1 }.controlSize(.regular)
                Button("Primary") { hits += 1 }.controlSize(.large)
                Button("Large") { hits += 1 }.controlSize(.extraLarge)
                Button("Disabled") {}.disabled(true).controlSize(.large)
            }
            .buttonStyle(.borderedProminent)
            Button("Secondary") {}.buttonStyle(.bordered).controlSize(.large)
            Text("Hits \(hits)")
            List(["Window seat", "Unavailable"], id: \.self, selection: $selection) { item in
                Text(item).disabled(item == "Unavailable")
            }
            .environment(\.editMode, .constant(.active))
        }
    }
}

struct GlassControlsReference: View {
    @State private var enabled = true
    @State private var muted = false
    @State private var level = 40.0
    @State private var temperature = 20.0
    @State private var copies = 2
    @State private var bags = 2
    @State private var selection = "Week"

    var body: some View {
        VStack(spacing: 20) {
            Toggle("Notifications", isOn: $enabled)
            Toggle("Silent mode", isOn: $muted)
            Toggle("Disabled", isOn: .constant(true)).disabled(true)
            Slider(value: $level, in: 0...100) { Text("Volume") }
                .onChange(of: level) { log("volume", $1) }
            Slider(value: $temperature, in: 16...28, step: 2) { Text("Temperature") }
                .onChange(of: temperature) { log("temperature", $1) }
            Slider(value: .constant(40), in: 0...100) { Text("Disabled slider") }.disabled(true)
            Stepper("Copies: \(copies)", value: $copies, in: 0...1000)
                .onChange(of: copies) { log("copies", $1) }
            Stepper("Bags: \(bags)", value: $bags, in: 0...5)
                .onChange(of: bags) { log("bags", $1) }
            Stepper("Disabled stepper", value: .constant(2), in: 0...5).disabled(true)
            Picker("View", selection: $selection) {
                ForEach(["Day", "Week", "Month"], id: \.self) { Text($0) }
            }.pickerStyle(.segmented)
        }
        .padding(20)
        .environment(\.layoutDirection, CommandLine.arguments.contains("-rtl") ? .rightToLeft : .leftToRight)
    }

    // Timestamps for hold, repeat and glide comparisons. Read them with simctl launch --console.
    private func log(_ name: String, _ value: some Any) {
        print(String(format: "%.3f", ProcessInfo.processInfo.systemUptime), name, value)
    }
}

struct GlassSurfacesReference: View {
    @State private var sheet = false
    @State private var alert = false
    @State private var stripes = true

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                ForEach(0..<80) { row in
                    Text("Stop \(row + 1)")
                        .frame(maxWidth: .infinity, minHeight: 32)
                        .background(stripes ? (row.isMultiple(of: 2) ? Color.blue : .orange) : Color(.systemBackground))
                }
            }
        }
        .overlay(alignment: .bottomTrailing) {
            VStack(spacing: 12) {
                Button { stripes.toggle() } label: { Image(systemName: "circle.lefthalf.filled").frame(width: 44, height: 44) }
                Button { alert = true } label: { Image(systemName: "trash").frame(width: 44, height: 44) }
                Button { sheet = true } label: { Image(systemName: "plus").frame(width: 44, height: 44) }
            }
            .buttonStyle(.glass).buttonBorderShape(.circle).padding(20)
        }
        .alert("Delete this stop?", isPresented: $alert) {
            Button("Keep it", role: .cancel) {}
            Button("Delete", role: .destructive) {}
        }
        .sheet(isPresented: $sheet) {
            NavigationStack {
                Form { Text("Harbour ferry") }.navigationTitle("New stop")
            }.presentationDetents([.height(320)]).presentationDragIndicator(.visible)
        }
    }
}

/// Hold a row or the button. The footer counts taps and names the last action that ran.
struct ContextMenuReference: View {
    @State private var taps = 0
    @State private var last = "None"

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(["Harbour ferry", "Coastal walk", "Gallery visit"], id: \.self) { stop in
                        Button(stop) { taps += 1 }
                            .foregroundStyle(.primary)
                            .contextMenu { actions }
                    }
                } footer: {
                    Text("Taps \(taps), last action \(last)")
                }
                Section {
                    ForEach(0..<30) { index in
                        Text("Stop \(index)").contextMenu { actions }
                    }
                }
            }
            .safeAreaInset(edge: .top) {
                HStack {
                    Button("Trip options") { taps += 1 }.contextMenu { actions }
                    Spacer()
                    Button("More") { taps += 1 }.contextMenu { actions }
                }
                .buttonStyle(.bordered).padding(.horizontal)
            }
            .navigationTitle("Context menu")
        }
    }

    @ViewBuilder private var actions: some View {
        Button("Copy", systemImage: "doc.on.doc") { last = "Copy" }
        Button("Share", systemImage: "square.and.arrow.up") { last = "Share" }
        Button("Move", systemImage: "folder") { last = "Move" }.disabled(true)
        Divider()
        Button("Delete", systemImage: "trash", role: .destructive) { last = "Delete" }
    }
}

struct DateReference: View {
    private static func local(_ day: Int, hour: Int = 0, minute: Int = 0) -> Date {
        Calendar(identifier: .gregorian).date(from: DateComponents(
            year: 2028, month: 2, day: day, hour: hour, minute: minute
        ))!
    }

    @State private var date = local(29)
    @State private var time = local(29, hour: 17, minute: 30)
    @State private var departure = local(29, hour: 17, minute: 30)

    var body: some View {
        Form {
            DatePicker("Date", selection: $date, in: Self.local(1)...Self.local(29, hour: 23, minute: 59),
                       displayedComponents: .date)
            DatePicker("Time", selection: $time, displayedComponents: .hourAndMinute)
            DatePicker("Departure", selection: $departure)
        }
        .datePickerStyle(.compact)
        .navigationTitle("Date and time")
    }
}

struct SearchReference: View {
    @State private var query = ""

    var body: some View {
        List((1...50).filter { query.isEmpty || "Stop \($0)".localizedCaseInsensitiveContains(query) }, id: \.self) {
            Text("Stop \($0)")
        }
        .navigationTitle("Stops")
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always))
    }
}

struct RefreshReference: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> UIViewController {
        UINavigationController(rootViewController: RefreshTable(style: .insetGrouped))
    }

    func updateUIViewController(_ controller: UIViewController, context: Context) {}
}

final class RefreshTable: UITableViewController {
    private var count = 0
    private var finger: CGFloat = 0
    private var peak: CGFloat = 0
    private var started: TimeInterval?
    private var settled = 0

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Stops"
        refreshControl = UIRefreshControl()
        refreshControl?.addTarget(self, action: #selector(refresh), for: .valueChanged)
        tableView.rowHeight = 52
        tableView.register(UITableViewCell.self, forCellReuseIdentifier: "stop")
    }

    @objc private func refresh() {
        count += 1
        title = "Refreshing \(count)"
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in
            self?.started = CACurrentMediaTime()
            self?.refreshControl?.endRefreshing()
        }
    }

    override func scrollViewWillBeginDragging(_ scrollView: UIScrollView) {
        finger = 0
        peak = 0
    }

    override func scrollViewDidScroll(_ scrollView: UIScrollView) {
        let offset = -(scrollView.contentOffset.y + scrollView.adjustedContentInset.top)
        if scrollView.isDragging {
            finger = max(finger, scrollView.panGestureRecognizer.translation(in: view).y)
            peak = max(peak, offset)
        }
        if let started, offset <= 0.5 {
            settled = Int((CACurrentMediaTime() - started) * 1000)
            self.started = nil
            report()
        }
    }

    override func scrollViewDidEndDragging(_ scrollView: UIScrollView, willDecelerate decelerate: Bool) {
        report()
    }

    private func report() {
        title = "Pull \(Int(finger)) / \(Int(peak)) · \(count) · \(settled)ms"
    }

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int { 50 }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let cell = tableView.dequeueReusableCell(withIdentifier: "stop", for: indexPath)
        var content = cell.defaultContentConfiguration()
        content.text = "Stop \(indexPath.row + 1)"
        cell.contentConfiguration = content
        return cell
    }
}

struct StackReference: View {
    var body: some View {
        NavigationStack {
            List(1...40, id: \.self) { index in
                NavigationLink("Stop \(index)") {
                    List(1...30, id: \.self) { Text("Detail \($0)") }
                        .navigationTitle("Stop \(index)")
                }
            }
            .navigationTitle("Stops")
        }
    }
}

struct FeedbackReference: View {
    @State private var selected = "Train"
    @State private var saved = 0

    var body: some View {
        Form {
            Picker("Travel by", selection: $selected) {
                Text("Train").tag("Train")
                Text("Bus").tag("Bus")
            }
            .pickerStyle(.segmented)
            .sensoryFeedback(.selection, trigger: selected)
            Button("Save trip") { saved += 1 }
                .sensoryFeedback(.impact(weight: .light), trigger: saved)
            Text("Saved \(saved)")
        }
        .navigationTitle("Haptic feedback")
    }
}

struct ActionsReference: View {
    @State private var sheet = false
    @State private var confirm = false
    @State private var info = false
    @State private var sort = "Name"
    @State private var page = 0
    let options = ["Name", "Date", "Size"]

    var body: some View {
        NavigationStack {
            List {
                NavigationLink("Files") { examples }
            }.navigationTitle("Browse")
        }
    }

    var examples: some View {
        List {
            Menu("Actions") {
                Menu("Sort by") {
                    ForEach(options, id: \.self) { item in Button(item) { sort = item } }
                }
                Button("Delete", role: .destructive) {}
            }
            Picker("Sort by", selection: $sort) {
                ForEach(options, id: \.self) { Text($0) }
            }.pickerStyle(.menu)
            Button("Info") { info = true }.popover(isPresented: $info) {
                Text("File details").padding().presentationCompactAdaptation(.popover)
            }
            Button("Delete") { confirm = true }
                .confirmationDialog("Delete photo?", isPresented: $confirm, titleVisibility: .visible) {
                    Button("Delete Photo", role: .destructive) {}
                } message: { Text("This removes the photo from the album.") }
            ProgressView(value: 0.5)
            ProgressView()
            TabView(selection: $page) {
                ForEach(0..<3) { index in Color.blue.opacity(Double(index + 1) / 3).tag(index) }
            }.tabViewStyle(.page).frame(height: 140)
            ContentUnavailableView("No Files", systemImage: "folder", description: Text("Add a file to get started."))
        }.navigationTitle("Files")
        .toolbar {
            ToolbarItem(placement: .bottomBar) {
                Button("Edit") { sheet = true }
            }
        }.sheet(isPresented: $sheet) {
            List(0..<40) { Text("Row \($0)") }.presentationDetents([.medium, .large])
        }
    }
}

struct GlassGroupsReference: View {
    @State private var expanded = false
    var body: some View {
        VStack(spacing: 20) {
            ForEach([0, 4, 8, 12, 16, 20, 24, 32, 40], id: \.self) { gap in
                pair(CGFloat(gap))
            }
            Button { withAnimation { expanded.toggle() } } label: {
                pair(expanded ? 40 : 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.blue.ignoresSafeArea())
    }

    func pair(_ gap: CGFloat) -> some View {
        GlassEffectContainer(spacing: 32) {
            HStack(spacing: gap) {
                ForEach(["Edit", "Done"], id: \.self) { title in
                    Text(title).frame(width: 96, height: 48).glassEffect(.regular, in: Capsule())
                }
            }
        }
    }
}
