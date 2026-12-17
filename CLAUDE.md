# CLAUDE.md — BrianReactNative

Guidance for Claude Code when working in this repository.

## What this repo is

The mobile app for **BRIAN**, an electronic nose (e-nose) built by the ODR research group at Malmö University. The app connects to a BRIAN device over Bluetooth Low Energy (BLE), shows live sensor data, and records **smell walks**: GPS-tagged sensor data plus **fingerprints** (a sensor snapshot with a title, description, photo, audio note and tags, saved at capture time).

Related repos:

- **BrianHardware** (https://github.com/ODRResearchGroup/BrianHardware): ESP32 firmware; defines the BLE contract below
- **BrianWeb** (https://github.com/ODRResearchGroup/BrianWeb): Web Bluetooth dashboard

App and software issues are tracked here; hardware and firmware issues go in BrianHardware.

## Platforms

Android is used in the field, but iOS compatibility must be kept in every change. Guard platform-specific code with `Platform.OS`, add iOS equivalents (Info.plist keys, background modes, permission strings) when adding Android permissions or native behaviour, and say in the PR what could not be tested on iOS.

## Commands

```bash
npm start                  # Metro
npm run android            # debug build (needs Metro)
npm run android:release    # standalone release build, no Metro needed
npm run ios                # after: bundle install && bundle exec pod install (in ios/)
npm run lint               # ESLint
npm run typecheck          # tsc --noEmit
npm run format:check       # Prettier (npm run format to fix)
npm test                   # Jest, tests in __tests__/
```

Before opening a PR, run lint, typecheck, format:check and test. Add Jest tests for new pure logic (parsers, aggregators, line protocol, migrations, filters). BLE, GPS and camera behaviour must be tested on a real phone by a person; list what to test in the PR.

## Stack

- React Native 0.79.2 (New Architecture), React 19, TypeScript ~5.8
- React Navigation 7 (`@react-navigation/bottom-tabs`, `@react-navigation/native-stack`)
- BLE: `react-native-ble-plx`. GPS: `react-native-geolocation-service`. Background recording: `services/background/SmellWalkForegroundService.ts`
- Local storage: `react-native-sqlite-storage` (`smellwalk.db`), `@react-native-async-storage/async-storage`
- Media: `react-native-vision-camera`, `react-native-audio-recorder-player`, `react-native-image-picker`, `react-native-fs`
- Maps: `@rnmapbox/maps` (Mapbox)
- Charts and graphics: `victory`, `victory-native`, `@salmonco/react-native-radar-chart`, `@shopify/react-native-skia`, `react-native-svg`
- Events: `mitt`. Env vars: `react-native-config`. Icons: `lucide-react-native`
- Jest, ESLint, Prettier 2.8.8

Code style: Prettier with single quotes, trailing commas, `arrowParens: 'avoid'`, `bracketSameLine: true`, CRLF line endings. Functional components with hooks.

## Conventions

- **One component per file.** Helper functions go in `utils.ts`, constants in `consts.ts`, and types in `types.ts` inside the feature folder. Components live in a `components/` subfolder.
- **Colours come from `COLORS` in `src/consts.ts`.** Do not add hex values to components.
- **Sensors come from `src/sensors.ts`.** It is the single registry of gas and environmental channels. Do not hard-code channel lists in screens or services; use `SENSOR_DEFINITIONS` and the helpers exported next to it.
- Comments only where the reason is not obvious from the code.

## Architecture

```
src/
  App.tsx                       providers and navigation
  BLEUniversal.tsx              BLE provider: scan, connect, subscribe, float32 decode; exports eventEmitter
  sensors.ts                    sensor registry: gas and environmental channels, UUIDs, units, board status
  sensorRecords.ts              converts stored sensor_records rows to SavedFingerprintData
  influxdb.ts                   direct InfluxDB line-protocol client; not imported by the app (see gotchas)
  types/events.ts               event types; exports `emitter`, a second mitt instance (see gotchas)
  types/fingerprintTypes.ts     SensorReadings and SavedFingerprintData
  hooks/                        useLiveLocation, usePressAnimation, useNotice
  components/
    common/                     shared views: FingerprintDetailView, FingerprintModal, SensorReadingsPanel, LiveLocationMap, CustomRadarChart, ...
    screens/Device/, DeviceScreen/   BLE device list and connection
    screens/FingerprintLiveData/     live radar and averaged fingerprint
    screens/SmellWalk/               start and stop walk, live map, fingerprint button
    screens/FingerprintMap/          map of saved fingerprints
    screens/SavedFingerprints/       History: walks, unfiled fingerprints, walk map and detail
  services/
    walk/WalkRecordingService.tsx  WalkRecordingProvider: GPS, walk state, 5 s walk flush to SQLite and sync_queue
    backendClient.ts            backend session and authenticated fetch
    brianBackend.ts             annotation and media calls to BrianBackend
    database/db.ts              SQLite: walks, sensor_records, captures, annotations, sync_queue
    database/sensorRecordUpload.ts  uploads and deletes sensor records and walks on the backend
    database/recordDeletion.ts  local-first delete of fingerprints and walks, then a queued remote delete
    sync/syncWorker.ts          uploads queued items from sync_queue
    sync/exportService.ts       zip export and per-walk CSV export
    annotations/, audio/, photos/   backend annotation and media services
    background/, beacons/, indoor/, location/   background recording, beacon scanning, indoor positioning, location permissions
    updates/appUpdater.ts       Android self-update from GitHub Releases
```

Data flow: BLE notification → `BLEUniversal` decodes float32 → updates `characteristicValues` and emits `ble_data_updated` on `eventEmitter` → `WalkRecordingService` builds the live snapshot → during a walk, the snapshot is flushed to SQLite every 5 s.

## BLE contract (defined by BrianHardware firmware)

Don't change these without a coordinated firmware change.

- Device name `Brian-XXXXXX` (unique per device). On Android, `device.id` is the MAC address; prefer the name as a human-readable device ID.
- Sensor values are **4-byte little-endian float32**. Gas channels are **volts**, not ppm, despite some `units` labels in the code. Battery percentage is an unsigned byte; estimated runtime is a 4-byte little-endian float32 in hours.
- The firmware only creates characteristics for sensor boards it detects, so **subscribe only to characteristics that exist after discovery**, and don't let one missing characteristic break the rest.
- Firmware notifies each channel in turn, then waits 5 s. Values arrive one at a time and must be **combined into snapshots** in the app.
- ESS service `0000181a-0000-1000-8000-00805f9b34fb`; custom service `de664a17-7db4-449f-97ba-5514e19a9d94`.
- Battery percentage: Battery Service `0000180f-0000-1000-8000-00805f9b34fb`, characteristic `00002a19-0000-1000-8000-00805f9b34fb`. Estimated runtime: custom characteristic `d5e4f3a2-b1c0-4d9e-8f7a-6b5c4d3e2f10`. Both are notified and exposed in `characteristicValues` as `Battery Percentage` and `Battery Runtime`.

| Channel               | Characteristic                         | Unit                                             |
| --------------------- | -------------------------------------- | ------------------------------------------------ |
| CH₄                   | `00002bd1-…` (ESS)                     | V                                                |
| VOC                   | `00002bd3-…` (ESS)                     | V                                                |
| NH₃                   | `00002bcf-…` (ESS)                     | V                                                |
| NO₂                   | `00002bd2-…` (ESS)                     | V                                                |
| HCHO                  | `6a135b89-f360-4f64-86fc-5a14092034b4` | V                                                |
| Odor                  | `4c28fcb8-d69b-404a-8668-41655d814e7f` | V                                                |
| EtOH                  | `f8156843-6d98-4ba2-8014-1cf03d7dedb8` | V                                                |
| H₂S                   | `87dc71bd-29a4-4218-a2a7-83fd2a69cc40` | V                                                |
| CO                    | `88f6fa6c-c4e0-4a3d-ba72-f435641251c4` | V                                                |
| Smoke                 | `cafb955e-6e7b-424b-9e03-6d8d003aa286` | V                                                |
| H₂                    | `0176655b-0007-4e02-abc1-e9f2d6815f46` | V                                                |
| Temperature           | `00002a6e-…` (ESS)                     | °C                                               |
| Pressure              | `00002a6d-…` (ESS)                     | hPa                                              |
| Humidity              | `00002a6f-…` (ESS)                     | %                                                |
| Altitude              | `00002a69-…` (ESS)                     | m                                                |
| BME680 gas resistance | `5b0e3c0b-1a44-4b76-82ee-8c2adc2dd8e9` | Ω                                                |
| Board status          | `407fd299-d6ed-45ed-ab21-437f101c8acd` | 1-byte bitmask, read-only, captured once at boot |

(16-bit UUIDs expand to `0000XXXX-0000-1000-8000-00805f9b34fb`.)

**Board status** (`sensors.ts`, `BOARD_STATUS_CHARACTERISTIC_UUID` and `BOARD_STATUS_DEFINITIONS`): bit _n_ set means that I2C device was detected at boot (bit 0/1/2 = ADS1/ADS2/ADS3, bit 3 = BME680, bit 4 = LC709203F battery monitor). It is not live. The firmware never re-checks after boot, so this won't catch a device failing mid-walk. It is read once via `readBoardStatus()` after connecting. Battery characteristics are registered separately in `BATTERY_CHARACTERISTIC_DEFINITIONS` because their payload formats differ from sensor floats.

## Known problems and gotchas

- **Missing readings are `null`, never `0`.** `valueFor()` in `WalkRecordingService` returns `null` for a channel that has no value. Keep it that way when adding channels.
- **Live values are looked up by display label** (`BLEUniversal` maps labels such as `'Volatile Organic Compounds'` to keys). Renaming a label in `sensors.ts` requires updating that mapping.
- **Walk samples and fingerprints are stored in Postgres through BrianBackend.** The app uploads them to `/api/mobile/sensor-records` and deletes them with `DELETE /api/mobile/sensor-records/:id` or `DELETE /api/mobile/walks/:walkId`. InfluxDB is no longer written by the app or the backend's live routes; it is read only by the backend's one-off backfill.
- **Two event emitters:** `eventEmitter` (`BLEUniversal`) and `emitter` (`types/events.ts`). Events emitted on `emitter` are not received by `WalkRecordingService`.
- **Legacy walk rows:** older rows stored the walk ID in `title` (`walk-…`) and the device ID in `description`. A migration in `db.ts` copies these into `walk_id`. New code must use `walk_id` and the `walks` table.
- **SQLite migrations** are `ALTER TABLE … ADD COLUMN` statements in `try/catch` inside `getDb()`. Keep migrations additive and safe to run repeatedly; never drop user data.
- **Keep-awake:** `react-native-keep-awake` keeps the screen on in `SmellWalkScreen` and `DeviceScreen`. Background recording runs through `SmellWalkForegroundService`.
- **`__DEV__` shortcuts** exist in `FingerprintModal`, `backendClient` and `appUpdater` (fake readings and connection state). They must not change release behaviour.
- **Windows:** keep the project in a short path (for example `C:/ODR/BrianReactNative`). Long paths can break the New Architecture build.

## Configuration and secrets

`react-native-config` reads `.env`. Never commit it. The mobile configuration is `BRIAN_BACKEND_URL` and `MAPBOX_PUBLIC_TOKEN`.

Database and storage credentials (Postgres, Cloudflare R2, and InfluxDB for the backfill) belong exclusively in BrianBackend. The app obtains a short-lived backend session at runtime (`services/backendClient.ts`, `/api/session`) and proxies all privileged writes through BrianBackend. Never add a cloud provider key or long-lived bearer token to the mobile `.env`. Values in `.env` are bundled into the APK and can be extracted.

## Releases

Merging to `main` runs `.github/workflows/release.yml`. It builds a signed Android APK (versionCode = run number), publishes it with `version.json` to GitHub Releases, and the app's updater (`services/updates/appUpdater.ts`) offers the update on launch. Don't change the keystore handling or version scheme without discussion. Work normally goes through feature branches and PRs.

## Data backends

- **Walk samples and fingerprints:** saved to SQLite first, then uploaded through `sync_queue` and `syncWorker` (`services/database/sensorRecordUpload.ts`, `/api/mobile/sensor-records`) into Postgres `walk_samples` and `sensor_records`.
- **Deletes:** `services/database/recordDeletion.ts` removes local rows and files first, purges queued creates for those rows, then enqueues a `delete` item (`sensor_record` or `walk`) in `sync_queue`.
- **Annotations and media:** `services/annotations/annotationService.ts` and `services/brianBackend.ts` (`/api/annotations`, `/api/annotations/:id/media`).
- **SQLite on the phone** is the local source of truth. Remote uploads are queued and retried, never the only copy.
