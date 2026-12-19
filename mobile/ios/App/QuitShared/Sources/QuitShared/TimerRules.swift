import Foundation

/// THE RULES OF THE LOCK-SCREEN TIMER THAT NEED NO PHONE, so a plain test can check them
/// (QuitSharedTests; Plans/app.md, step 7). Compiled into the app and into the widget part.
///
/// Two things live here:
///  - THE STOP BUTTON. A button on the lock screen can only open the app with a link. Any
///    web page or app can open a link with our name on it, so the Stop link carries a secret
///    that only the running activity knows (Android's twin: StopToken.java). A link without
///    the right secret is ignored.
///  - THE 8 HOURS. The phone ends a Live Activity 8 hours after it was started, however
///    the app feels about it, and the app cannot run to say goodbye. So the app starts a
///    fresh one after 7 hours (whenever it is open), and an activity nobody refreshed shows
///    "Open the app" shortly before the end instead of a clock it can no longer vouch for.
public enum TimerRules {
    /// The link's name and place: tenkdaysclub://stop-timer?token=... (the app already listens for tenkdaysclub://).
    public static let scheme = "tenkdaysclub"
    public static let stopHost = "stop-timer"

    /// A new activity is started when the running one is this old (the phone's limit is 8 hours).
    public static let renewAfter: TimeInterval = 7 * 3_600
    /// After this the activity is "stale": the lock screen stops showing the clock (10 minutes before the limit).
    public static let staleAfter: TimeInterval = 7 * 3_600 + 50 * 60

    /// The link the Stop button opens, or nil if the secret is empty.
    public static func stopURL(token: String) -> URL? {
        guard !token.isEmpty else { return nil }
        var parts = URLComponents()
        parts.scheme = scheme
        parts.host = stopHost
        parts.queryItems = [URLQueryItem(name: "token", value: token)]
        return parts.url
    }

    /// The secret in a Stop link, or nil if this is not a Stop link.
    public static func stopToken(in url: URL) -> String? {
        guard url.scheme == scheme, url.host == stopHost,
              let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems,
              let token = items.first(where: { $0.name == "token" })?.value, !token.isEmpty else { return nil }
        return token
    }

    /// A fresh secret for a new activity.
    public static func newToken() -> String { UUID().uuidString }

    /// True when the given secret is one of the running activities' secrets. Never true for an empty one.
    public static func accepts(_ given: String, among running: [String]) -> Bool {
        !given.isEmpty && running.contains(given)
    }

    /// When an activity started at `requestedAt` goes stale.
    public static func staleDate(requestedAt: Date) -> Date { requestedAt.addingTimeInterval(staleAfter) }

    /// True when the activity is old enough to be replaced by a fresh one. A phone clock set backwards counts as old: better a new one too often than a stuck one.
    public static func needsRenewal(requestedAt: Date, now: Date = Date()) -> Bool {
        let age = now.timeIntervalSince(requestedAt)
        return age >= renewAfter || age < 0
    }
}
