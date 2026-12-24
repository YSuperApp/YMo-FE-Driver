# Active trip page

After the backend confirms an assigned/arrived/in-progress trip, open a protected `/active-trip` stack route. The page owns the map, route details, navigation and existing arrive/start/complete/cancel controls. Home keeps a compact link to resume the trip, without embedded trip controls. Back navigation must remain usable and must not trigger repeated automatic redirects for the same trip.

The global dispatch provider remains the single source of truth. Polling/SignalR and automatic acceptance can restore/open a trip. Never navigate on an unaccepted offer or failed acceptance. Loading, connection failure and an ended/no-current-trip state must have usable recovery actions. Do not fabricate passenger details or mutate trips during verification.

Plan: test navigation decisions; add global transition hook and protected page; replace home card with resume link; verify typecheck, lint, focused tests and mobile layout. Preserve the existing ringtone and action API behavior. No dependency/backend/native configuration changes.

Validation: `node --experimental-strip-types tests/active-trip-navigation.test.mjs`, `npx tsc --noEmit`, `npm run lint`.
