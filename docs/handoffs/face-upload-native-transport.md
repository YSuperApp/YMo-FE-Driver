# Face verification transport on Android

## Reproduction
User could log in but the scan ended with the generic YMo network error. Tested on the connected `com.YMoDriver` Android device via the Metro inspector at port 8082. Public backend health returned HTTP 200 from the host. On-device comparison of the same health request: SDK 58 global Expo fetch stalled until the diagnostic's 8-second abort; React Native's original fetch returned HTTP 200. This identifies a transport problem, rather than a face matching rejection.

## Change
`src/services/driver-sessions.ts` uses native XMLHttpRequest when available for session JSON requests and video upload. Native multipart video uses `{uri, type: 'video/mp4', name: 'face-capture.mp4'}`; the boundary is set by the networking implementation. Non-XHR environments retain the existing fetch/Blob path. AbortSignal, authentication headers, 15s/75s deadlines, server error details and verification-proof validation remain enforced. No automatic replay of a one-use scan.

Upload failures now use `FACE_UPLOAD_FAILED`; verification deadlines use `FACE_UPLOAD_TIMEOUT`. A cancellation remains distinct. No backend, model, threshold or verification-bypass changes.

## Validation
`tests/face-verification.test.mjs` covers native transport selection, native file multipart, backend rejection, cancellation, network failure without retry, timeout, empty 204 session reads, and existing proof/expiry/remote-URL rules. TypeScript and focused ESLint checks pass.

The updated actual `verifyDriverVideo` function was exercised on the connected phone with a newly created synthetic cache file and a deliberately invalid token. Backend returned HTTP 401 promptly through the native transport; temporary file was deleted. No real face footage or account credentials were used, and no session was started. A real user scan remains necessary to verify recognition/eligibility end to end.

Relevant SDK reference: [Expo FileSystem upload APIs](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/). Installed `expo/src/winter/runtime.native.ts` confirms SDK 58 installs Expo fetch globally by default; assuming that global fetch is RN's legacy transport was incorrect.
