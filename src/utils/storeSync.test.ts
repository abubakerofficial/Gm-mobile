import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseStoreSnapshot,
  sanitizeSettings,
  shouldUseRemoteSnapshot,
} from './storeSync';
import { computeScaledDimensions } from './imageUpload';

test('sanitizeSettings falls back to defaults for invalid or missing fields', () => {
  const s = sanitizeSettings({
    shopName: '  GM Mobile Pro ',
    whatsappNumber: '+92 309-0798027',
    currency: 'EUR',
    deliveryFee: -50,
  });
  assert.equal(s.shopName, 'GM Mobile Pro');
  assert.equal(s.whatsappNumber, '923090798027');
  assert.equal(s.currency, 'PKR');
  assert.equal(s.deliveryFee, 250);
});

test('parseStoreSnapshot validates product overrides and rejects malformed entries', () => {
  const snapshot = parseStoreSnapshot({
    exportedAt: '2026-12-24T10:00:00.000Z',
    settings: { shopName: 'GM Mobile', whatsappNumber: '923090798027', currency: 'PKR' },
    overrides: [
      { id: 'panel-1', title: 'iPhone 16 OLED', category: 'panels', brand: 'Apple', price: 22000 },
      { id: '', title: 'Missing ID' },
      { id: 'bad-title', title: 'A' },
    ],
  });
  assert.ok(snapshot);
  assert.equal(snapshot.overrides.length, 1);
  assert.equal(snapshot.overrides[0].id, 'panel-1');
  assert.equal(snapshot.overrides[0].price, 22000);
});

test('shouldUseRemoteSnapshot prefers newer remote snapshot over older or missing local timestamp', () => {
  assert.equal(
    shouldUseRemoteSnapshot(null, '2026-12-24T10:00:00.000Z'),
    true
  );
  assert.equal(
    shouldUseRemoteSnapshot(null, '1970-01-01T00:00:00.000Z'),
    false
  );
  assert.equal(
    shouldUseRemoteSnapshot('2026-12-24T09:00:00.000Z', '2026-12-24T10:00:00.000Z'),
    true
  );
  assert.equal(
    shouldUseRemoteSnapshot('2026-12-24T11:00:00.000Z', '2026-12-24T10:00:00.000Z'),
    false
  );
});

test('computeScaledDimensions preserves aspect ratio and caps longest side', () => {
  assert.deepEqual(computeScaledDimensions(1440, 1080, 720), { width: 720, height: 540 });
  assert.deepEqual(computeScaledDimensions(500, 300, 720), { width: 500, height: 300 });
  assert.deepEqual(computeScaledDimensions(1000, 2000, 720), { width: 360, height: 720 });
});
