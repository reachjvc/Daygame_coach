// swift-tools-version: 5.9
import PackageDescription

// THE PLAIN SWIFT PARTS THE APP AND ITS WIDGET SHARE (day maths, the saved quit
// day, the two small views). The Xcode project compiles these same three files
// into the app and into the widget; this package exists so `swift test` can
// check them on any Mac, with no phone and no simulator (.github/workflows/ios-build.yml).
let package = Package(
    name: "QuitShared",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [
        .library(name: "QuitShared", targets: ["QuitShared"])
    ],
    targets: [
        .target(name: "QuitShared"),
        .testTarget(name: "QuitSharedTests", dependencies: ["QuitShared"])
    ]
)
