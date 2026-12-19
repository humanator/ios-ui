import SwiftUI
import UIKit

@main
struct Reference: App {
    var body: some Scene {
        WindowGroup {
            if CommandLine.arguments.contains("-components") {
                NavigationStack { Components() }
            } else {
                Controls()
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
                    Text("Liquids go in a clear bag, in containers of up to 100 ml.")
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
