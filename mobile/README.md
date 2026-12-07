# DE Study Hub as a phone and tablet app

This folder wraps the study site (`../docs`) into native apps with [Capacitor](https://capacitorjs.com/).
The whole site, including the SQL editor's database engine, the animations and your progress tracking,
is bundled inside the app, so **it works with no internet connection**. Progress ("I have finished this
lesson") is saved on the device.

| Platform | File | Devices |
|---|---|---|
| Android | `DE-Study-Hub.apk` | Android 8.0+ phones and tablets |
| iOS / iPadOS | `DE-Study-Hub-unsigned.ipa` | iPad and iPhone on iPadOS/iOS 16+, portrait and landscape, Split View |

## Getting the files

GitHub builds both apps automatically (workflow **Mobile apps** in `.github/workflows/mobile-apps.yml`):

- After every merge to `main` that touches `docs/` or `mobile/`, the files are attached to the
  **app-latest** release: *Releases → DE Study Hub app (latest build)*. Open that page on your device.
- For any pull request or manual run, open *Actions → Mobile apps → the run → Artifacts*.
- You can start a build any time with *Actions → Mobile apps → Run workflow*.

## Installing on Android

1. Download `DE-Study-Hub.apk` on the phone or tablet.
2. Tap it. Android asks once to allow installs from your browser or Files app: allow it.
3. Tap **Install**. New builds install over the old one and keep your progress.

## Installing on iPad (or iPhone)

Apple only runs apps that are signed. The `.ipa` from GitHub is unsigned, so you sign it with your own
Apple ID while installing. A free Apple ID works; its signature lasts **7 days**, after which you
re-sign (AltStore can do this automatically over Wi-Fi). A paid Apple Developer account
(US$99/year) gives 1-year signatures and TestFlight.

**With Sideloadly (Windows or Mac):**
1. Install iTunes (Windows) and [Sideloadly](https://sideloadly.io/).
2. Connect the iPad with a cable and tap *Trust this computer*.
3. Drag `DE-Study-Hub-unsigned.ipa` into Sideloadly, enter your Apple ID, press **Start**.
4. On the iPad: *Settings → General → VPN & Device Management →* your Apple ID → **Trust**.
5. On iPadOS 16+ turn on *Settings → Privacy & Security → Developer Mode* once (the iPad restarts).

**With Xcode (Mac):** open `mobile/ios/App/App.xcodeproj`, choose your team under
*Signing & Capabilities*, pick your iPad as the target and press Run.

## Building locally

```bash
python build.py               # in the repo root: rebuild docs/ from the lessons
cd mobile
npm install
npm run sync                  # copy docs/ into the app projects
npx cap open android          # Android Studio → Run, or: npm run android:apk
npx cap open ios              # Xcode (macOS only)
```

Needs Node 24+, JDK 21 + Android SDK for Android, and Xcode 16 or newer for iOS.

## Changing the icon or splash screen

Replace the images in `mobile/assets/` (`icon-only.png` 1024×1024, `icon-foreground.png`,
`splash.png` / `splash-dark.png` 2732×2732) and run:

```bash
npx capacitor-assets generate --iconBackgroundColor '#2f6fde' --iconBackgroundColorDark '#1b3f8f' \
  --splashBackgroundColor '#2f6fde' --splashBackgroundColorDark '#12151c'
```
