import SwiftUI

/// Brick Zoom Boom: a brick-building, racing and blasting game that teaches phonics, words and maths.
/// The game itself lives in the "Game" folder. This small native shell shows it full screen,
/// saves progress on the device, adds vibration, and keeps everything offline.
@main
struct BrickZoomBoomApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color("LaunchBackground").ignoresSafeArea())
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)      // hides the home bar while playing
                .defersSystemGestures(on: .all)         // fewer accidental exits for small hands
        }
    }
}
