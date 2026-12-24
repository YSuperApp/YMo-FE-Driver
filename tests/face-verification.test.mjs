import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyDriverVideo, startDriverSession, getCurrentDriverSession, DriverSessionError } from '../src/services/driver-sessions.ts';

function cameraVideo(uri = 'file:///owned/capture.mp4') {
  const video = new File(['camera-video-bytes'], 'capture.mp4', { type: 'video/mp4' });
  Object.defineProperty(video, 'uri', { value: uri });
  return video;
}

test('camera video is uploaded as binary multipart data supported by Expo fetch', async () => {
  const original = globalThis.fetch;
  const proof = { requestId: 'request-id', verificationToken: 'server-proof', expiresAt: new Date(Date.now() + 60000).toISOString() };
  try {
    globalThis.fetch = async (_url, options) => {
      assert.equal(options.body.get('requestId'), 'request-id');
      const video = options.body.get('video');
      assert.ok(video instanceof Blob, 'multipart video must contain file bytes, not a URI descriptor');
      assert.equal(video.type, 'video/mp4');
      assert.equal(video.name, 'face-capture.mp4');
      assert.equal(await video.text(), 'camera-video-bytes');
      assert.equal(options.headers['Content-Type'], undefined);
      return Response.json(proof);
    };
    assert.deepEqual(await verifyDriverVideo('http://localhost:5266', 'token', 'request-id', cameraVideo()), proof);
  } finally { globalThis.fetch = original; }
});

test('a failed scan never starts an online session or fabricates verification', async () => {
  const original = globalThis.fetch; let calls = 0;
  try {
    globalThis.fetch = async (url, options) => {
      calls++; assert.ok(url.endsWith('/sessions/verify-face/video'));
      assert.equal(options.headers.Authorization, 'Bearer token');
      assert.ok(options.body instanceof FormData);
      return new Response(JSON.stringify({ code: 'FACE_NO_MATCH', detail: 'Khuôn mặt chưa khớp.' }), { status: 422 });
    };
    await assert.rejects(() => verifyDriverVideo('http://localhost:5266', 'token', 'request-id', cameraVideo()), error => error instanceof DriverSessionError && error.code === 'FACE_NO_MATCH');
    assert.equal(calls, 1);
  } finally { globalThis.fetch = original; }
});

test('only the server verification proof is sent to start and it must be unexpired', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      assert.ok(url.endsWith('/sessions/start'));
      assert.deepEqual(JSON.parse(options.body), { requestId: 'request-id', verificationToken: 'server-proof' });
      return new Response(JSON.stringify({ sessionId: 'session', isOnline: true, status: 1 }), { status: 200 });
    };
    const proof = { requestId: 'request-id', verificationToken: 'server-proof', expiresAt: new Date(Date.now()+60000).toISOString() };
    assert.equal((await startDriverSession('http://localhost:5266', 'token', proof)).isOnline, true);
    await assert.rejects(() => startDriverSession('http://localhost:5266', 'token', { ...proof, expiresAt: '2000-01-01Z' }), /hết hạn/);
  } finally { globalThis.fetch = original; }
});

test('remote video URLs are rejected without a request', async () => {
  await assert.rejects(() => verifyDriverVideo('http://localhost:5266', 'token', 'request', cameraVideo('https://outside.example/video.mp4')), /camera/);
});

async function nativeUpload(run, send) {
  const originals = {fetch: globalThis.fetch, FormData: globalThis.FormData, XMLHttpRequest: globalThis.XMLHttpRequest};
  const requests = [];
  class NativeFormData {
    parts = new Map();
    append(name, value) { this.parts.set(name, value); }
    get(name) { return this.parts.get(name); }
  }
  class NativeRequest {
    headers = {};
    open(method, url) { this.method = method; this.url = url; }
    setRequestHeader(name, value) { this.headers[name] = value; }
    send(body) { this.body = body; requests.push(this); send?.(this); }
    abort() { this.aborted = true; this.onabort?.(); }
  }
  try {
    globalThis.FormData = NativeFormData;
    globalThis.XMLHttpRequest = NativeRequest;
    globalThis.fetch = async () => { throw new Error('Native video must not use the failing Expo transport'); };
    await run(requests);
  } finally { Object.assign(globalThis, originals); }
}

test('native camera upload uses file URI multipart through native networking', async () => {
  const proof = {requestId: 'request-id', verificationToken: 'server-proof', expiresAt: new Date(Date.now() + 60000).toISOString()};
  await nativeUpload(async requests => {
    assert.deepEqual(await verifyDriverVideo('https://backend.example', 'token', 'request-id', cameraVideo()), proof);
    assert.equal(requests.length, 1);
    const request = requests[0];
    assert.equal(request.method, 'POST');
    assert.ok(request.url.endsWith('/api/driver/sessions/verify-face/video'));
    assert.equal(request.headers.Authorization, 'Bearer token');
    assert.equal(request.headers['Content-Type'], undefined);
    assert.equal(request.body.get('requestId'), 'request-id');
    assert.deepEqual(request.body.get('video'), {uri: 'file:///owned/capture.mp4', type: 'video/mp4', name: 'face-capture.mp4'});
  }, request => queueMicrotask(() => {request.status = 200; request.responseText = JSON.stringify(proof); request.onload();}));
});

test('native upload preserves a server rejection instead of granting an online session', async () => {
  await nativeUpload(async () => {
    await assert.rejects(() => verifyDriverVideo('https://backend.example', 'token', 'request-id', cameraVideo()), error => error instanceof DriverSessionError && error.code === 'FACE_NO_MATCH');
  }, request => queueMicrotask(() => {request.status = 422; request.responseText = JSON.stringify({code: 'FACE_NO_MATCH', detail: 'Face did not match'}); request.onload();}));
});

test('native upload cancellation aborts the request without returning a proof', async () => {
  await nativeUpload(async requests => {
    const controller = new AbortController();
    const pending = verifyDriverVideo('https://backend.example', 'token', 'request-id', cameraVideo(), controller.signal);
    controller.abort();
    await assert.rejects(pending, /Đã hủy/);
    assert.equal(requests[0].aborted, true);
  });
});

test('native upload network failure is distinct and never retries a one-use video', async () => {
  await nativeUpload(async requests => {
    await assert.rejects(() => verifyDriverVideo('https://backend.example', 'token', 'request-id', cameraVideo()), error => error instanceof DriverSessionError && error.code === 'FACE_UPLOAD_FAILED');
    assert.equal(requests.length, 1);
  }, request => queueMicrotask(() => request.onerror()));
});

test('native upload deadline is reported as verification timeout and aborts transport', async () => {
  await nativeUpload(async requests => {
    const originalSetTimeout = globalThis.setTimeout;
    const originalClearTimeout = globalThis.clearTimeout;
    let expire;
    const timer = {};
    try {
      globalThis.setTimeout = (callback, delay, ...args) => {
        if (delay === 75000) {expire = callback; return timer;}
        return originalSetTimeout(callback, delay, ...args);
      };
      globalThis.clearTimeout = id => {if (id !== timer) originalClearTimeout(id);};
      const pending = verifyDriverVideo('https://backend.example', 'token', 'request-id', cameraVideo());
      expire();
      await assert.rejects(pending, error => error instanceof DriverSessionError && error.code === 'FACE_UPLOAD_TIMEOUT');
      assert.equal(requests[0].aborted, true);
    } finally {globalThis.setTimeout = originalSetTimeout; globalThis.clearTimeout = originalClearTimeout;}
  });
});

test('native current-session reads handle an empty 204 response', async () => {
  await nativeUpload(async requests => {
    assert.equal(await getCurrentDriverSession('https://backend.example', 'token'), undefined);
    assert.equal(requests[0].method, 'GET');
    assert.equal(requests[0].body, null);
  }, request => queueMicrotask(() => {request.status = 204; request.responseText = ''; request.onload();}));
});
