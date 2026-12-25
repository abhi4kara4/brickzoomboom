# Brick Zoom Boom

Seven brick games that teach reading and maths: Race, Blast and Build from the start, then Fly, Smash, Train and Stories as he moves up. Reading goes from letter sounds to whole sentences and little stories (11 levels). Maths goes from counting to adding, taking away, times and dividing (18 levels). A short test ends every level, and passing it wins a trophy.

Three brick superheroes, Bix, Nim and Lug, cheer him on, and he says each sound, number, word and sentence out loud to move on. It runs on iPhone and iPad, needs no internet, and collects nothing.

What is in this folder:

- `BrickZoomBoom.xcodeproj` opens the app in Xcode
- `BrickZoomBoom` is the app itself
- `App Store kit` has the icon, screenshots and listing text
- `docs` is the privacy and support page, which GitHub puts online
- `Game source` is the game's JavaScript, if you want to change it

## 1. Put it on your iPhone or iPad (free)

You need Xcode 27 (free from the Mac App Store), a cable, an iPhone or iPad on iOS 17 or later, and your normal Apple Account.

**Connect the phone (once only)**

1. Double-click `BrickZoomBoom.xcodeproj`. If Xcode asks whether you trust the project, say yes.
2. Unlock the iPhone and plug it into the Mac. Tap **Trust** on the phone and enter your passcode.
3. At the top of the Xcode window, click the device name next to **BrickZoomBoom** and choose **Manage Devices**. A window called Device Hub opens. Click your iPhone on the left, and click **Pair** if that button shows.
4. On the phone open **Settings > Privacy & Security**, scroll to the bottom, turn on **Developer Mode** and tap **Restart**. When it is back on, unlock it, swipe up, tap **Enable** and enter your passcode. (The switch only shows after step 3.)

**Sign the app with your Apple Account (once only)**

5. Choose **Xcode > Settings > Apple Accounts**. If your account is not there, sign in.
6. Click the device name at the top again and choose your iPhone. If **Get** shows next to **Any iOS Device**, click it first and let it download.
7. Click the blue **BrickZoomBoom** icon at the top of the left column, then **Signing & Capabilities**. Click **Set Up Signing**, choose your name (**Personal Team**) as the team, and click **Set Up**. If there is no such button, tick **Automatically manage signing** and choose your name next to **Team**. If a **Register** button shows, click it too. Leave the bundle identifier as it is. It ends in `.dev` on purpose, so the real name stays free for the App Store.

**Run it**

8. Press the **Run** triangle at the top left and keep the phone unlocked. The first time takes a few minutes. If the Mac asks for a password to use your signing key, type your Mac password and click **Always Allow**.
9. The first time, the phone says **Untrusted Developer**. Open **Settings > General > VPN & Device Management**, tap your account, then tap **Trust**.
10. Open Brick Zoom Boom from the Home Screen.

Yellow notices in Xcode are fine. Only red ones stop the app.

With a free account Apple stops the app from opening after 7 days. Connect the phone and press Run again to renew it. His progress is kept as long as you do not delete the app.

If Xcode says the bundle identifier is not available, change it in **Signing & Capabilities** to something of your own, such as `com.yourname.brickzoomboom`.

## 2. Test it

Sit next to him for the first go, then let him play alone. Check:

- [ ] The first game asks for the microphone. Tap **Turn on the microphone**, then **Allow**
- [ ] The voice is clear, including with the phone's silent switch on
- [ ] Each letter sound is right to your ear. In the grown-ups' area, under **Letter sounds**, you can switch between a real person and Nim, or record any sound in your own voice
- [ ] When he says the right sound, number or word, the game moves on
- [ ] When he says something else, the game tells him what it heard and helps. After three real tries it moves on anyway, so he never gets stuck
- [ ] The letters he collects make a word at the end, and the three heroes celebrate
- [ ] The map button on the home screen shows every level, and tapping one says its name
- [ ] A big trophy button appears when he is ready for a test. To see it now, open the grown-ups' area and tap **Open the test now**
- [ ] After a passed test he gets a trophy, the next level, and sometimes a new game or car
- [ ] After a test he did not pass, the game stays kind, practises for two games, and offers it again
- [ ] In the grown-ups' area, set a **Goal and reward**. It shows on his home screen and fills up as he plays
- [ ] Sentences: to try them early, set **Reading level** to 7 and open **Stories**. Each word turns green when the game hears it
- [ ] Race: swiping and tapping both steer, and the car waits at the gates
- [ ] Blast: every rock he taps gets hit, and he can count out the blaster balls
- [ ] Build: bricks drag and tap into place
- [ ] A wrong answer gets kind help, and he tries again
- [ ] It turns properly between upright and sideways
- [ ] Taps still work while his other thumb rests on the screen
- [ ] Leaving the app and coming back carries on where he was
- [ ] Closing and reopening it keeps his cars, models and progress
- [ ] It works in airplane mode
- [ ] The gear opens the grown-ups' area only after the times-table question
- [ ] **Check the microphone** in the grown-ups' area hears you
- [ ] The level feels right: about 8 in 10 right first time. Change it in the grown-ups' area if not (and set it back after trying higher levels)

If the listening is too strict or too easy for him, or the room is noisy, open the grown-ups' area and change **Speaking out loud** to **Just join in**. He still says everything with Nim, but nothing is checked.

If you tapped **Don't Allow** by mistake, turn the microphone on in the phone's **Settings**, under the app's name.

To test the listening one sound at a time, open the grown-ups' area, find **Speaking out loud**, pick a letter and tap **Check the microphone**.

If the phone still misses a sound, run the app from Xcode and look at the panel at the bottom of the Xcode window. After every answer it shows one line, such as `Asked "f": unclear, closest "th". Voice -58 dB, stood out 9 dB for 0.4 s. Room -80 dB.` The lines hold only words and numbers, never sound, and they show what needs tuning.

Tip: Guided Access stops him leaving the game by accident. Turn it on in **Settings > Accessibility > Guided Access**, open the game, then press the side button (or the top or Home button) three times.

## 3. Publish it on the App Store

Checked against Apple's own pages on 25 December 2026. Do this once the game works well on your own phone, because Apple's reviewers will try it too.

1. **Join the Apple Developer Program.** Enrol as an individual in the Apple Developer app or at developer.apple.com/programs/enroll. It costs $99 a year. Use the Apple Account you use in Xcode, with two-factor authentication on and your legal name in it, and have a photo ID ready. Your legal name becomes the seller name on the App Store.
2. **Check the privacy page.** It is online at https://abhi4kara4.github.io/brickzoomboom/, and the app links to it from the grown-ups' area. To change it, edit `docs/index.html` and push. GitHub updates the page within a few minutes. The repository has to stay public for this, unless you have a paid GitHub plan.
3. **Choose your paid team and the real name.** In Signing & Capabilities choose your name **without** "(Personal Team)", and change the bundle identifier to `com.brickzoomboom.app`. The phone treats this as a new app, so it starts from the beginning next to the one you tested.
4. **Create the app's record.** Sign in at appstoreconnect.apple.com. Under **Business**, accept the agreement and answer the question about being a trader in the EU. Only you can answer that one. Then choose **Apps > + > New App**: iOS, the name from `listing.md`, English (U.S.), the bundle ID `com.brickzoomboom.app`, the SKU `brickzoomboom1` and Full Access. If the bundle ID is not in the list, add it first at developer.apple.com under **Identifiers**.
5. **Upload the app.** In Xcode pick **Any iOS Device** at the top, then **Product > Archive**. In the window that opens choose **Distribute App > App Store Connect > Distribute**.
6. **Try it through TestFlight.** After a while the build appears in App Store Connect under TestFlight. Install Apple's TestFlight app on his iPad or iPhone and test the real thing.
7. **Fill in the page.** Everything to paste and to answer is in `App Store kit/listing.md`. Upload all three screenshot folders: `iphone-6.9` (large), `iphone-6.3` (medium) and `ipad-13`.
8. **Submit.** Under **Build** press **+** and choose your upload. Press **Add for Review**, then **Submit for Review**.

If Apple asks for a change, the message appears in App Store Connect. Most first rejections are small and fixable.

For every later version, raise **Version** (and **Build**) under the target's **General** tab before you archive.

## 4. Change the game

The game is plain JavaScript with three.js.

```
cd "Game source"
npm install
npm run build
```

That rebuilds the game and copies it into the app. Good places to start:

- `src/content.js`: every letter, word, sentence, story and spoken line, in teaching order, and what each trophy opens
- `src/heroes.js`: Bix, Nim and Lug, and how they move
- `src/learn/ear.js`: how the game decides what he said, and how strict it is
- `src/learn/brain.js`: how the game picks questions, and what each level and test needs
- `src/goals.js`: the goals a grown-up can set
- `src/models.js`: cars and models, written as lists of bricks

To test in a browser, open `Game source/dist/index.html`.

New spoken words need new recordings. The clips live in `gen/voice.json`. The small speech network that does the listening is `gen/ear.json`.

## A note on names

The app never uses the LEGO name, logo or minifigures, and its heroes are its own. Keep it that way in updates, the listing and any adverts. LEGO, Mickey Mouse and Marvel belong to other companies, and using them is a common reason for rejection.
