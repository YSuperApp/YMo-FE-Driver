# Active trip page

Confirmed active dispatch trips now open protected `/active-trip` outside the home tabs. `useActiveTripNavigation` waits for router/language readiness and server-confirmed statuses 1/2/3, navigates once per trip/auth owner and allows Back without immediately reopening the same route. Polling, SignalR restoration and auto-accept use the same observer; merely showing an offer does not navigate.

The dedicated route renders the existing map surface and ActiveTripCard, preserving arrive/start/complete/cancel, external navigation and global error handling. Home now renders ActiveTripShortcut instead of embedded trip controls. Loading, connection error and no-current-trip/ended states include recovery navigation. Existing ringtone behavior is unchanged. No backend/native/dependency changes.

Verification: TypeScript passed, ESLint passed for all changed source files, four focused navigation tests passed. An isolated React Native Web preview at 320 px validated assigned/arrived/in-progress/loading/empty/error states, 44–48 px controls and no horizontal overflow. The web map correctly shows the existing phone-only placeholder. The preview uses synthetic trip fixtures with no API writes. Full-project `expo lint` was interrupted after prolonged scanning; focused ESLint passed. Physical-device end-to-end trip acceptance and mutations were not exercised; native UIAutomator could not obtain an idle snapshot.

Deploy/reload the Driver JS bundle. Accept a test offer as the driver to verify automatic navigation, Back/resume, all trip stages, completion/cancellation and background restoration against the real backend. No native rebuild is required.
