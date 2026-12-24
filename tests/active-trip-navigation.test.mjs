import assert from 'node:assert/strict';
import test from 'node:test';
import {activeTripId, tripNavigationDecision} from '../src/utils/active-trip-navigation.ts';

test('an offer does not navigate; confirmed acceptance opens the separate trip page', () => {
  assert.deepEqual(tripNavigationDecision(null, {id: 'offer', status: 0}, '/'), {tripId: null, open: false});
  assert.deepEqual(tripNavigationDecision(null, {id: 'accepted', status: 1}, '/'), {tripId: 'accepted', open: true});
});

test('back to home and trip stage updates do not repeatedly push the same page', () => {
  let previous = null;
  const accepted = tripNavigationDecision(previous, {id: 'trip', status: 1}, '/');
  assert.equal(accepted.open, true); previous = accepted.tripId;
  for (const status of [1, 2, 3]) {
    assert.equal(tripNavigationDecision(previous, {id: 'trip', status}, '/active-trip').open, false);
    assert.equal(tripNavigationDecision(previous, {id: 'trip', status}, '/').open, false);
  }
});

test('restoring an assigned trip or receiving a different trip can open the page', () => {
  for (const status of [1, 2, 3]) assert.equal(tripNavigationDecision(null, {id: 'restored', status}, '/profile').open, true);
  assert.equal(tripNavigationDecision('old', {id: 'new', status: 1}, '/').open, true);
  assert.deepEqual(tripNavigationDecision(null, {id: 'restored', status: 1}, '/active-trip'), {tripId: 'restored', open: false});
});

test('empty, offered, completed, cancelled and unmatched trips cannot become an active trip', () => {
  for (const status of [0, 4, 5, 6, 99]) assert.equal(activeTripId({id: 'trip', status}), null);
  assert.equal(activeTripId(null), null);
  assert.equal(activeTripId({id: '', status: 1}), null);
  assert.deepEqual(tripNavigationDecision('trip', null, '/active-trip'), {tripId: null, open: false});
});
