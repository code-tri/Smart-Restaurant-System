import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canTransition,
  ORDER_STATUS_LIST,
  remainingStationIds,
  uniqueStationIds,
} from '../src/lib/order-status.ts';

test('allowed order status transitions succeed', () => {
  assert.equal(canTransition('pending', 'approved'), true);
  assert.equal(canTransition('pending', 'rejected'), true);
  assert.equal(canTransition('pending', 'cancelled'), true);
  assert.equal(canTransition('approved', 'preparing'), true);
  assert.equal(canTransition('approved', 'cancelled'), true);
  assert.equal(canTransition('preparing', 'ready'), true);
  assert.equal(canTransition('ready', 'served'), true);
  assert.equal(canTransition('served', 'paid'), true);
});

test('skipped, backward, and terminal transitions are rejected', () => {
  assert.equal(canTransition('pending', 'preparing'), false);
  assert.equal(canTransition('pending', 'ready'), false);
  assert.equal(canTransition('pending', 'served'), false);
  assert.equal(canTransition('pending', 'paid'), false);
  assert.equal(canTransition('approved', 'ready'), false);
  assert.equal(canTransition('preparing', 'served'), false);
  assert.equal(canTransition('preparing', 'cancelled'), false);
  assert.equal(canTransition('ready', 'paid'), false);
  assert.equal(canTransition('served', 'ready'), false);

  for (const terminal of ['paid', 'rejected', 'cancelled'] as const) {
    for (const target of ORDER_STATUS_LIST) {
      assert.equal(canTransition(terminal, target), false);
    }
  }
});

test('multi-station orders stay open until every station is served', () => {
  const stations = uniqueStationIds(['grill', 'bar', 'grill', null, '']);
  assert.deepEqual(stations, ['grill', 'bar']);
  assert.deepEqual(remainingStationIds(stations, ['grill']), ['bar']);
  assert.deepEqual(remainingStationIds(stations, ['grill', 'bar']), []);
});
