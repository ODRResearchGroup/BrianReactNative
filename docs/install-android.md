# Install the BRIAN e-Nose app on Android

This guide shows how to install the **Brian e-Nose** app on an Android phone and
connect it to a BRIAN e-nose. Setup takes about 10 minutes.

**[⬇ Download the latest app (APK)](https://github.com/ODRResearchGroup/BrianReactNative/releases/latest/download/app-release.apk)**

You will need:

- An Android phone running Android 7.0 or newer, with Bluetooth and GPS
- An internet connection for the download
- A BRIAN e-nose that is charged

> The app is not in the Google Play Store, so Android treats it as an app from
> an "unknown source". The steps below allow your browser to install it. The
> menu names can differ a little between phone makers (Samsung, Google Pixel,
> Xiaomi and others), but the steps are the same.

---

## 1. Download the app

1. On your phone, open this page in **Chrome** (or the browser you normally use).
2. Tap **[Download the latest app (APK)](https://github.com/ODRResearchGroup/BrianReactNative/releases/latest/download/app-release.apk)**.
3. If the browser warns that _"This type of file can harm your device"_, tap
   **Download anyway**. The file is called `app-release.apk`.
4. When the download finishes, tap **Open** in the notification or the
   browser's download bar. You can also find the file later in the **Files**
   (or **My Files**) app, under **Downloads**.

## 2. Allow installing apps from your browser

The first time you open the APK, Android blocks it and shows a message like
_"For your security, your phone is not allowed to install unknown apps from
this source."_

1. Tap **Settings** in that message.
2. Turn on **Allow from this source** for your browser (for example Chrome).
3. Press **Back**. You return to the installer.

If you don't see the message, turn it on yourself:

- **Most phones (Android 8 and newer):** Settings → **Apps** → **Special app
  access** (sometimes under ⋮ or **Advanced**) → **Install unknown apps** →
  choose your browser or **Files** app → turn on **Allow from this source**.
- **Samsung:** Settings → **Security and privacy** (or **Biometrics and
  security**) → **Install unknown apps** → choose your browser → turn on.
- **Android 7:** Settings → **Security** → turn on **Unknown sources**.

You can turn this setting off again after the app is installed.

## 3. Install the app

1. On the installer screen, tap **Install**.
2. If **Google Play Protect** says _"Unsafe app blocked"_ or _"App scan
   recommended"_, tap **More details** → **Install anyway** (or **Install
   without scanning**). This happens because the app is not from the Play
   Store.
3. When the install finishes, tap **Open**. The app appears on your home
   screen as **Brian e-Nose**.

## 4. Allow location access

The app records where each measurement was taken, so it needs **precise
location, all the time**. Without it, a smell walk cannot start.

1. When the app first opens, Android asks _"Allow Brian e-Nose to access this
   device's location?"_
   - Make sure **Precise** is selected (not Approximate).
   - Tap **While using the app**.
2. Android may then ask to allow location **all the time**, or open the
   location settings page for the app. Choose **Allow all the time**. This
   keeps GPS recording while the screen is off or you are in another app.
3. If you tapped **Don't allow** by mistake, the app shows _"Full GPS access
   required"_. Tap **Open Settings** → **Permissions** → **Location** → choose
   **Allow all the time** and turn on **Use precise location**.

Also make sure **Location** is switched on in the phone's quick settings.

## 5. Connect to the e-nose

1. Switch the e-nose on and keep it within a few metres of the phone.
2. Turn on **Bluetooth** on the phone.
3. In the app, open the **Device** tab at the bottom of the screen.
4. Tap **Scan for e-Nose**. The first time, Android asks to allow
   **Nearby devices** (Bluetooth). Tap **Allow**.
5. A list of devices appears. Each BRIAN e-nose is named `Brian-XXXXXX`; the
   last six characters are different on each device. Tap yours. Devices with
   more signal bars are closer; if several e-noses are nearby, ask the
   research team which name is yours.
6. Tap **Connect** and keep the app open on this screen. It goes through four
   steps: connecting, finding sensors, starting live readings and checking
   hardware.
7. When it says **"Brian-XXXXXX is ready"**, you are connected. If it says
   _"connected, with warnings"_, some sensor boards were not detected and some
   readings will be empty — tell the research team.
8. Tap **Start a smell walk** to go to the **Smell Walk** tab, or open
   **Fingerprint** to see live readings.

### If the e-nose does not show up

- Check that the e-nose is switched on and charged, and move closer.
- Check that both **Bluetooth** and **Location** are on.
- Check the app's permissions: Settings → Apps → **Brian e-Nose** →
  **Permissions** → allow **Nearby devices** and **Location**.
- Tap **Scan again**. If it still fails, switch the e-nose off and on.
- An e-nose can only be connected to one phone at a time. Make sure nobody
  else is connected to it.

## Other permissions

The app also asks, only when you first use the feature, for:

- **Camera** — to add a photo to a fingerprint
- **Microphone** — to add an audio note to a fingerprint

## Updating the app

When a new version is released, the app shows **"Update available"** when you
open it. Tap **Update**. The first time, the app asks you to allow it to
install apps: tap **Open settings**, turn on **Allow from this source** for
**Brian e-Nose**, go back and tap **Update** again.

You can also install an update by downloading the
[latest APK](https://github.com/ODRResearchGroup/BrianReactNative/releases/latest/download/app-release.apk)
again and installing it over the old version. Your saved walks and
fingerprints are kept.

> **Do not uninstall the app to update it** unless the research team asks you
> to. Uninstalling deletes walks and fingerprints that have not been exported
> or uploaded yet.
