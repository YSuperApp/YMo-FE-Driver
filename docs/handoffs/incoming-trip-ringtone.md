# Incoming trip ringtone

## Behavior
- Global Driver dispatch overlay starts the bundled ringtone once for each visible offer, with app volume 1.0 and looping disabled.
- Independent timer ends playback at `expiresAt`, capped at 20 seconds. A late offer only rings for its remaining lifetime. Audio setup completing after expiry/cancellation cannot start playback.
- Accept/decline stop the player synchronously before the API action. Busy, disappearance/replacement of the offer, logout, background or unmount clean up playback. Failed actions may ring again only within the same unexpired offer deadline.
- Each lifecycle owns and releases its player; sound errors do not block trip actions. No offer APIs or server deadlines changed.

## Files and source
- `assets/audio/incoming-trip.mp3`: derived exclusively from the user's corrected local `universfield-ringtone-126505.mp3` (supersedes `universfield-ringtone-091-496417.mp3`). Original Downloads file is untouched. No generated music or external music downloads.
- FFmpeg kept the first 20 seconds, applied +0.9 dB gain and encoded MP3 at 256 kb/s. The native clip end is an additional playback limit; the timer stops it sooner for late/withdrawn offers. Output peak is -0.5 dB, and MP3 container duration includes a small encoder padding allowance.
- `src/utils/incoming-trip-ringtone.ts`: player lifecycle and deadline guards, with deterministic clock injection for tests.
- `src/hooks/use-incoming-trip-ringtone.ts`: optional synchronous JS loading of Expo Audio, startup asset caching and AppState cleanup. Native module availability is checked so older development builds do not crash before rebuilding. Android development asset URLs rewrite HTTP localhost to 127.0.0.1 to avoid the observed device DNS failure; all other URLs remain unchanged. Playback uses the downloaded local file.
- `dispatch-offer-dialog.tsx`: single global integration, immediate accept/decline stop.
- `app.config.js`, package manifests: expo-audio SDK 58 with recording/microphone/background-playback features disabled. App volume is full; phone media volume/DND remains user-controlled.

## Verification
- Eight deterministic lifecycle/asset-URL tests pass; TypeScript and focused ESLint checks pass without warnings.
- Android arm64 debug build succeeded and was installed with `adb install -r` on the connected device. SDK-58 native ExpoAudio availability was verified.
- Actual SDK playback of the corrected cached file on the connected phone reported loaded/playing at 5s, volume 1.0, loop false, duration 20.035s. The production lifecycle paused at 20,017ms and removed the player at 20,019ms. No real offer or trip acceptance was fabricated.
- Initial device test exposed native localhost DNS failure while streaming the dev asset. Cache preloading with Android-loopback normalization resolved it. Avoid network-loaded dynamic JS chunks for this optional audio import: this device also exhibits the previously diagnosed global Expo fetch issue.

## Native generation note
Installed Expo CLI 58 defaults `prebuild` to cleaning native folders. Always use `prebuild --platform android --no-clean --no-install` for incremental configuration. The initial default command removed generated build files before hitting an inaccessible build-report file. Remaining app sources were backed up to `.local/android-prebuild-recovery/app-src`; missing generated files were restored from official `expo-template-bare-minimum@58.0.41` without replacing existing app sources, then config plugins applied with `--no-clean`. Keep recovery/build artifacts out of commits.

SDK API reference: [Expo Audio 58](https://docs.expo.dev/versions/v58.0.0/sdk/audio/).
