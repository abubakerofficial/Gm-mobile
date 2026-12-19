import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getUserEmailInfo,
  isAdminRoute,
  isPreviewEnvironment,
  isValidAdminEmail,
  normalizeAdminEmail,
} from './routing';

test('isAdminRoute recognizes /admin, #/admin, and ?admin=1 links', () => {
  assert.equal(isAdminRoute({ pathname: '/admin', hash: '', search: '' }), true);
  assert.equal(isAdminRoute({ pathname: '/admin/', hash: '', search: '' }), true);
  assert.equal(isAdminRoute({ pathname: '/', hash: '#/admin', search: '' }), true);
  assert.equal(isAdminRoute({ pathname: '/', hash: '#admin', search: '' }), true);
  assert.equal(isAdminRoute({ pathname: '/', hash: '', search: '?admin=1' }), true);
  assert.equal(isAdminRoute({ pathname: '/', hash: '', search: '?view=admin' }), true);
});

test('isAdminRoute returns false for public storefront URLs', () => {
  assert.equal(isAdminRoute({ pathname: '/', hash: '', search: '' }), false);
  assert.equal(isAdminRoute({ pathname: '/panels', hash: '', search: '' }), false);
  assert.equal(isAdminRoute({ pathname: '/', hash: '#top', search: '?q=iphone' }), false);
});

test('normalizeAdminEmail and isValidAdminEmail validate buyer Gmail addresses', () => {
  assert.equal(normalizeAdminEmail('  Buyer.Shop@Gmail.COM '), 'buyer.shop@gmail.com');
  assert.equal(isValidAdminEmail('buyer.shop@gmail.com'), true);
  assert.equal(isValidAdminEmail('bad-email'), false);
  assert.equal(isValidAdminEmail('a@b'), false);
});

test('isPreviewEnvironment enables download button only in preview/localhost', () => {
  assert.equal(isPreviewEnvironment('localhost'), true);
  assert.equal(isPreviewEnvironment('ais-dev-abc.asia-southeast1.run.app'), true);
  assert.equal(isPreviewEnvironment('ais-pre-abc.asia-southeast1.run.app'), true);
  assert.equal(isPreviewEnvironment('gmmobile.rf.gd'), false);
  assert.equal(isPreviewEnvironment('gm-mobile.vercel.app'), false);
});

test('getUserEmailInfo falls back to Google providerData when user.email is null', () => {
  assert.deepEqual(
    getUserEmailInfo({
      email: null,
      emailVerified: false,
      providerData: [{ providerId: 'google.com', email: 'Buyer@Gmail.com' }],
    }),
    { email: 'buyer@gmail.com', isVerified: true, fromGoogleProvider: true }
  );
  assert.deepEqual(
    getUserEmailInfo({
      email: 'user@gmail.com',
      emailVerified: false,
      providerData: [{ providerId: 'password', email: 'user@gmail.com' }],
    }),
    { email: 'user@gmail.com', isVerified: false, fromGoogleProvider: false }
  );
  assert.deepEqual(
    getUserEmailInfo({ email: null, emailVerified: false, providerData: [] }),
    { email: '', isVerified: false, fromGoogleProvider: false }
  );
});
