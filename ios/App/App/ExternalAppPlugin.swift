import Capacitor
import UIKit

/// Memeriksa dan membuka aplikasi lain lewat skema URL (misalnya spotify:).
/// canOpenURL hanya menjawab benar untuk skema yang tercantum di
/// LSApplicationQueriesSchemes pada Info.plist.
@objc(ExternalAppPlugin)
public class ExternalAppPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ExternalAppPlugin"
    public let jsName = "ExternalApp"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "canOpenUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openUrl", returnType: CAPPluginReturnPromise),
    ]

    @objc func canOpenUrl(_ call: CAPPluginCall) {
        guard let url = Self.url(from: call) else { return }
        DispatchQueue.main.async {
            call.resolve(["value": UIApplication.shared.canOpenURL(url)])
        }
    }

    @objc func openUrl(_ call: CAPPluginCall) {
        guard let url = Self.url(from: call) else { return }
        DispatchQueue.main.async {
            UIApplication.shared.open(url, options: [:]) { completed in
                call.resolve(["completed": completed])
            }
        }
    }

    private static func url(from call: CAPPluginCall) -> URL? {
        guard let raw = call.getString("url"), let url = URL(string: raw) else {
            call.reject("URL wajib diisi.")
            return nil
        }
        return url
    }
}
