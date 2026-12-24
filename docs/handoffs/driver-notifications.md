# Driver notifications

## Implemented
- `src/services/driver-notifications.ts`: validated API contracts, timezone formatting, account-scoped feed with serialized requests and invalidation guards.
- `src/stores/driver-notifications.tsx`: authenticated REST + existing SignalR hub (`withCredentials: false` for configured CORS), unlimited capped reconnect retries, initial connection retry, foreground and 30-second reconciliation, abort/cleanup on logout. Previous account rows are hidden immediately when auth changes.
- Notification screen replaces demo data with paginated all/unread queries, loading/error/retry, pull refresh, read-all, read-on-open, mark unread and soft delete. Home badge uses global server unread count.
- Dialog retains existing call sites and adds optional actions/errors. Profile/wallet can open the corresponding screens; trip history remains a pre-existing preview, so no misleading trip detail link is shown.
- Dates use Asia/Ho_Chi_Minh calendar boundaries. Expiry is informational; expired messages stay in history.

## Backend/deployment
Migration `20261224015444_AddDriverNotifications` has been applied to configured DB. Updated backend source must be deployed to the existing Render URL before the normal app environment can use these APIs. `.env` was preserved. Foreground realtime only; OS push and multi-replica SignalR backplane are separate work.

## Verification
- TypeScript check and lint on changed source files passed; all 114 Node tests passed, including malformed payloads, account disposal, invalidation during pagination, server-side unread filtering and mutation failure.
- Browser verified new notification appearing without refresh, read/unread counts, read-all, delete and appropriate empty states against isolated local data. Delete also verified directly in the DB. No console errors/warnings during these flows. Temporary frontend/API servers were stopped after verification.
- Full-directory ESLint also scans pre-existing generated `.local` files and reports unrelated errors there; source-only validation avoids generated artifacts.
- New tests/docs are explicitly allowed through existing ignore rules; original demo fixture stays available.

## Commands
`node node_modules/typescript/bin/tsc --noEmit`
`node node_modules/eslint/bin/eslint.js src`
`node --experimental-strip-types --experimental-test-isolation=none --test tests/*.test.mjs`
