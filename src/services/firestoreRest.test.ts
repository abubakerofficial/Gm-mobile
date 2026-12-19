import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeFirestoreFields, extractDocId } from './firestoreRest';

test('decodeFirestoreFields converts REST value wrappers into plain JS values', () => {
  const decoded = decodeFirestoreFields({
    shopName: { stringValue: 'GM Mobile' },
    deliveryFee: { integerValue: '250' },
    rating: { doubleValue: 4.5 },
    inStock: { booleanValue: true },
    updatedAt: { timestampValue: '2026-12-19T17:30:00Z' },
    notes: { nullValue: null },
  });

  assert.deepEqual(decoded, {
    shopName: 'GM Mobile',
    deliveryFee: 250,
    rating: 4.5,
    inStock: true,
    updatedAt: '2026-12-19T17:30:00Z',
    notes: null,
  });
});

test('decodeFirestoreFields returns empty object when fields are undefined', () => {
  assert.deepEqual(decodeFirestoreFields(undefined), {});
});

test('extractDocId extracts document id from full Firestore resource name', () => {
  assert.equal(
    extractDocId(
      'projects/gen-lang-client-0635283081/databases/db1/documents/products/panel-iphone-16'
    ),
    'panel-iphone-16'
  );
});
