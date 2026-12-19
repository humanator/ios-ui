import SwiftUI
import UIKit

@main
struct Reference: App {
    var body: some Scene {
        WindowGroup { Controls() }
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
