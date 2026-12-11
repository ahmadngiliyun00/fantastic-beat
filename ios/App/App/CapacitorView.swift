import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        FantasticBeatViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Plugin milik aplikasi tidak ditemukan otomatis oleh Capacitor,
/// jadi didaftarkan begitu bridge siap.
final class FantasticBeatViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ExternalAppPlugin())
        bridge?.registerPluginInstance(AuthSessionPlugin())
    }
}
