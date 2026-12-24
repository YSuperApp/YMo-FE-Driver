import assert from 'node:assert/strict';
import test from 'node:test';
import {parseNotificationPage, notificationDayTitle, NotificationFeed} from '../src/services/driver-notifications.ts';

const id = '12345678-1234-1234-1234-123456789012';
const item = {id, type: 6, title: 'Notice', body: 'Details', createdAt: '2026-12-23T18:00:00Z', readAt: null, tripId: null, walletTransactionId: null, withdrawalId: null, expiresAt: null};
const page = {items: [item], page: 1, pageSize: 20, totalCount: 1, hasMore: false, unreadCount: 1};

test('notification payload validation rejects malformed pages and duplicate IDs', () => {
  assert.equal(parseNotificationPage(page).items[0].title, 'Notice');
  for (const change of [{unreadCount: -1}, {hasMore: true}, {items: [{...item, type: 99}]}, {items: [{...item, readAt: 'bad'}]}, {items: [item, item], totalCount: 2}])
    assert.throws(() => parseNotificationPage({...page, ...change}));
});
test('calendar titles use Vietnam timezone, month boundaries and actual historical dates', () => {
  const now = new Date('2027-01-01T00:30:00+07:00');
  assert.equal(notificationDayTitle('2027-01-01', now), 'Hôm nay');
  assert.equal(notificationDayTitle('2026-12-31', now), 'Hôm qua');
  assert.equal(notificationDayTitle('2026-12-22', now), '22/12/2026');
});
test('disposed account requests cannot publish data into a feed', async () => {
  let resolve; const request = new Promise(done => {resolve = done;});
  const feed = new NotificationFeed(() => request, async () => {});
  const refresh = feed.refresh(); feed.dispose(); resolve(page); await refresh;
  assert.deepEqual(feed.getSnapshot().notifications, []);
});
test('invalidation during pagination discards stale page and reconciles first page', async () => {
  let resolve; let calls = 0;
  const feed = new NotificationFeed(async p => {
    calls++;
    if (calls === 1) return {...page, totalCount: 21, hasMore: true};
    if (p === 2) return await new Promise(done => {resolve = done;});
    return {...page, items: [{...item, readAt: '2026-12-24T00:00:00Z'}], unreadCount: 0};
  }, async () => {});
  await feed.refresh(); const more = feed.loadMore(); await feed.refresh();
  resolve({...page, page: 2, items: [{...item, id: '22345678-1234-1234-1234-123456789012'}], hasMore: false, totalCount: 21});
  await more; await new Promise(done => setImmediate(done));
  assert.equal(feed.getSnapshot().unreadCount, 0);
  assert.equal(feed.getSnapshot().notifications.length, 1);
});

test('unread tab queries the server even when unread messages are beyond the loaded first page', async () => {
  const calls = [];
  const feed = new NotificationFeed(async (number, unreadOnly) => {
    calls.push([number, unreadOnly]);
    return {...page, items: unreadOnly ? [item] : [{...item, readAt: '2026-12-24T00:00:00Z'}], unreadCount: 1};
  }, async () => {});
  await feed.refresh(); feed.setUnreadOnly(true);
  await new Promise(done => setImmediate(done));
  assert.deepEqual(calls, [[1, false], [1, true]]);
  assert.equal(feed.getSnapshot().notifications[0].read, false);
});
test('failed mutation preserves server read state and exposes a retryable error', async () => {
  const feed = new NotificationFeed(async () => page, async () => {throw new Error('Offline');});
  await feed.refresh();
  assert.equal(await feed.mutate(`/${id}/read`, 'PUT', {isRead: true}), false);
  assert.equal(feed.getSnapshot().unreadCount, 1);
  assert.equal(feed.getSnapshot().notifications[0].read, false);
  assert.equal(feed.getSnapshot().error, 'Offline');
});
