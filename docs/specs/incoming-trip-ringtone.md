# Incoming trip ringtone

## Scope
FE Driver only. Use the user's corrected local file `universfield-ringtone-126505.mp3` as existing material; it supersedes the earlier `universfield-ringtone-091-496417.mp3`. No generated or externally downloaded audio. Save the amplified first 20 seconds into `assets/audio/incoming-trip.mp3`, preserving the original 28.60-second file in Downloads. Source peak is -1.4 dB; apply +0.9 dB gain with headroom and verify the resulting peak (-0.5 dB). App playback volume 1.0; device media volume remains user-controlled. Do not loop this corrected recording, so its native end also stops playback; use the offer timer to stop earlier for late offers.

## Behavior and plan
1. Add SDK-58-compatible expo-audio with playback-only configuration: no microphone permission, recording or background playback. Rebuild/install the Android development app for its new native module.
2. Test a pure ringtone lifecycle with injected player/clock: full volume without replay, server deadline capped at 20 seconds, late/expired offers, cancellation before async setup, unmount/offer replacement and setup failure. Timers start when an offer becomes visible, not after audio loads.
3. Bind one audio lifecycle to the global dispatch overlay by offer ID/expiry, never the one-second countdown. Stop immediately on accept/decline, pending action, disappearing offer, background, logout or unmount. Do not alter offer APIs, dispatch state or acceptance deadlines.
4. Verify focused Node tests, TypeScript, ESLint, asset levels and Android native build. Test the actual local ringtone without fabricating a real offer or accepting a trip.

## Implementation and boundaries
Pure lifecycle in `src/utils/incoming-trip-ringtone.ts`, hook in `src/hooks/use-incoming-trip-ringtone.ts`, integration in `dispatch-offer-dialog.tsx`. Native module availability is checked so the previous development build remains usable until installation completes. Audio failures must not block trip actions. Preserve existing uncommitted notification/face-upload work. Do not commit, publish or change system volume/DND.
