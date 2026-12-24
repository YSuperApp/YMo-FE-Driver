import assert from 'node:assert/strict';
import test from 'node:test';
import {ringtoneDownloadUri, startIncomingTripRingtone} from '../src/utils/incoming-trip-ringtone.ts';

function fixture(prepare = async () => {}) {
  let now = 1700000000000;
  let sequence = 0;
  const timers = new Map();
  const calls = {create: 0, play: 0, pause: 0, remove: 0, errors: []};
  const player = {volume: 0, loop: false, play() {calls.play++;}, pause() {calls.pause++;}, remove() {calls.remove++;}};
  const clock = {now: () => now, setTimeout(callback, ms) {const id = ++sequence; timers.set(id, {callback, at: now + ms}); return id;}, clearTimeout(id) {timers.delete(id);}};
  return {calls, player, timers, expires: ms => new Date(now + ms).toISOString(),
    dependencies: {prepare, createPlayer: () => {calls.create++; return player;}, clock, onError: error => calls.errors.push(error)},
    advance(ms, runTimers = true) {now += ms; if (runTimers) for (const [id, timer] of [...timers]) if (timer.at <= now) {timers.delete(id); timer.callback();}},
  };
}
const flush = async () => {await Promise.resolve(); await Promise.resolve();};

test('Android USB development bypasses localhost DNS while preserving other asset URLs', () => {
  assert.equal(ringtoneDownloadUri('http://localhost:8082/assets/audio.mp3?hash=1', true), 'http://127.0.0.1:8082/assets/audio.mp3?hash=1');
  for (const uri of ['file:///cache/sound.mp3', 'https://localhost/sound.mp3', 'https://cdn.example/sound.mp3', 'http://localhost.example/sound.mp3']) assert.equal(ringtoneDownloadUri(uri, true), uri);
  assert.equal(ringtoneDownloadUri('http://localhost:8082/audio.mp3', false), 'http://localhost:8082/audio.mp3');
});

test('incoming ringtone uses full app volume without replay and stops exactly at the offer deadline', async () => {
  const f = fixture();
  const stop = startIncomingTripRingtone(f.expires(20000), f.dependencies);
  await flush();
  assert.equal(f.player.volume, 1);
  assert.equal(f.player.loop, false);
  assert.equal(f.calls.play, 1);
  f.advance(19999);
  assert.equal(f.calls.pause, 0);
  f.advance(1);
  assert.equal(f.calls.pause, 1);
  assert.equal(f.calls.remove, 1);
  assert.equal(f.timers.size, 0);
  stop();
  assert.equal(f.calls.remove, 1);
});

test('late offers only ring for their remaining lifetime and never beyond 20 seconds', async () => {
  for (const [expiry, duration] of [[6200, 6200], [60000, 20000]]) {
    const f = fixture();
    startIncomingTripRingtone(f.expires(expiry), f.dependencies);
    await flush(); f.advance(duration);
    assert.equal(f.calls.play, 1);
    assert.equal(f.calls.remove, 1);
  }
});

test('expired or invalid offers never initialize audio', async () => {
  for (const expiry of ['invalid', new Date(1700000000000).toISOString(), new Date(0).toISOString()]) {
    const f = fixture();
    startIncomingTripRingtone(expiry, f.dependencies);
    await flush();
    assert.equal(f.calls.create, 0);
    assert.equal(f.timers.size, 0);
  }
});

test('accept, decline, background or unmount cleanup stops playback immediately', async () => {
  const f = fixture();
  const stop = startIncomingTripRingtone(f.expires(20000), f.dependencies);
  await flush(); stop();
  assert.equal(f.calls.pause, 1);
  assert.equal(f.calls.remove, 1);
  assert.equal(f.timers.size, 0);
  f.advance(30000);
  assert.equal(f.calls.play, 1);
});

test('cancelling during asynchronous audio setup prevents late playback', async () => {
  let resolve;
  const f = fixture(() => new Promise(done => {resolve = done;}));
  const stop = startIncomingTripRingtone(f.expires(20000), f.dependencies);
  stop(); resolve(); await flush();
  assert.equal(f.calls.create, 0);
});

test('expired audio setup cannot play even if the expiration timer was throttled', async () => {
  let resolve;
  const f = fixture(() => new Promise(done => {resolve = done;}));
  startIncomingTripRingtone(f.expires(5000), f.dependencies);
  f.advance(6000, false); resolve(); await flush();
  assert.equal(f.calls.create, 0);
  assert.equal(f.timers.size, 0);
});

test('audio setup failure is contained and does not retain the timer', async () => {
  const f = fixture(async () => {throw new Error('Audio unavailable');});
  const stop = startIncomingTripRingtone(f.expires(20000), f.dependencies);
  await flush();
  assert.equal(f.calls.errors.length, 1);
  assert.equal(f.calls.create, 0);
  assert.equal(f.timers.size, 0);
  assert.doesNotThrow(stop);
});
