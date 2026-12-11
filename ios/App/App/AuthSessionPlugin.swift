import AuthenticationServices
import Capacitor
import UIKit

/// Login lewat ASWebAuthenticationSession: cara yang disarankan Apple untuk OAuth dengan
/// skema URL khusus. Tautan balik (fantasticbeat://spotify-callback?code=...) langsung kembali
/// ke aplikasi tanpa lewat SFSafariViewController, yang tidak andal untuk redirect skema khusus.
@objc(AuthSessionPlugin)
public class AuthSessionPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    public let identifier = "AuthSessionPlugin"
    public let jsName = "AuthSession"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
    ]

    private var session: ASWebAuthenticationSession?

    @objc func start(_ call: CAPPluginCall) {
        guard let raw = call.getString("url"), let url = URL(string: raw),
              let scheme = call.getString("callbackScheme"), !scheme.isEmpty
        else {
            call.reject("url dan callbackScheme wajib diisi.")
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { callbackURL, error in
                DispatchQueue.main.async { self.session = nil }
                if let callbackURL {
                    call.resolve(["url": callbackURL.absoluteString])
                    return
                }
                if let authError = error as? ASWebAuthenticationSessionError, authError.code == .canceledLogin {
                    call.resolve(["cancelled": true])
                    return
                }
                call.reject(error?.localizedDescription ?? "Login gagal.")
            }
            session.presentationContextProvider = self
            // Berbagi sesi dengan Safari supaya pemain yang sudah masuk ke Spotify tidak mengetik ulang.
            session.prefersEphemeralWebBrowserSession = false
            self.session?.cancel()
            self.session = session
            if !session.start() {
                self.session = nil
                call.reject("Sesi login tidak bisa dimulai.")
            }
        }
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }
}
