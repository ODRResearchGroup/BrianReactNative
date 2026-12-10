> **Installing the app on an Android phone?** Follow the [Android install guide](docs/install-android.md) or [download the latest APK](https://github.com/ODRResearchGroup/BrianReactNative/releases/latest/download/app-release.apk).

This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

The normal Android command installs a debug build that loads JavaScript from
Metro. To install a standalone release build that continues working after the
phone is disconnected, run:

```sh
npm run android:release
```

This bundles JavaScript into the APK, so Metro is not required on the phone.
The generated APK is also available at
`android/app/build/outputs/apk/release/app-release.apk`.

### Android releases and updates

Run `.github/workflows/release.yml` manually with `publish_release` enabled. It
builds a signed APK, publishes it with `version.json` to a GitHub Release, and
the Android app checks that metadata on launch and resume. The first update
requires enabling `Allow from this source` for Brian e-Nose in Android settings.

Configure these GitHub Actions repository variables before the first release:

- `BRIAN_BACKEND_URL`: HTTPS URL for BrianBackend
- `MAPBOX_PUBLIC_TOKEN`: public Mapbox token used by the app

Configure these GitHub Actions repository secrets:

- `KEYSTORE_BASE64`: base64-encoded release keystore
- `KEYSTORE_PASSWORD`: keystore password
- `KEY_ALIAS`: release key alias
- `KEY_PASSWORD`: release key password
- `MAPBOX_DOWNLOADS_TOKEN`: token used to download the Mapbox Android SDK
- `INDOOR_ATLAS_API_KEY` and `INDOOR_ATLAS_API_SECRET`: credentials for IndoorAtlas; optional if IndoorAtlas is not configured

The workflow checks required configuration before building and writes the
backend URL, Mapbox token, and optional IndoorAtlas credentials to the React
Native `.env` file. InfluxDB credentials belong on BrianBackend, never in the
React Native `.env` file. The app obtains a short-lived backend session at
runtime.

The same keystore must be used for every release or Android will reject the APK
as an update to an already-installed app.

When installing a release over an existing app, the release workflow passes a
higher `versionCode` to `android/app/build.gradle` for each release update. If installation reports
`INSTALL_FAILED_VERSION_DOWNGRADE`, either increase the version code or
uninstall the existing app first; uninstalling may remove its local data.

### Pull request checks

`.github/workflows/quality.yml` runs lint, typecheck, format, Jest and an
Android debug build on every pull request. To keep the Android job short it
builds native code for `arm64-v8a` only (release builds still include all
four ABIs from `android/gradle.properties`), builds `:app:assembleDebug` rather
than every library AAR, and caches Gradle with `gradle/actions/setup-gradle`
(written on `main`/`develop`, read-only on PRs). The job has a 30-minute
timeout so a hung build fails instead of running for hours. Step timings show
configuration/dependency download ("Configure Gradle project") separately from
compilation ("Build debug APK"), and each run uploads a Gradle `--profile`
report (`android-gradle-profile` artifact) with per-task timings.

On Windows, keep this project in a short, non-OneDrive path such as
`C:/ODR/BrianReactNative`. React Native's New Architecture and Reanimated use
CMake paths that exceed Windows' 260-character limit in the current location.
After moving the project, run `npm install` and then `npm run android:release`.

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

During an active smell walk, the app keeps the screen awake using
`react-native-keep-awake` on both Android and iOS. This screen-on behavior does
not require additional iOS `Info.plist` permission keys.

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
