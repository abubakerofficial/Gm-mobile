import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  calculateCartTotals,
  filterProducts,
  mergeCatalogWithOverrides,
  sanitizeDocId,
  sanitizeWhatsappNumber,
  validateCheckoutForm,
} from './storeLogic';
import { DEFAULT_SETTINGS, ProductItem } from '../types';

const sampleProducts: ProductItem[] = [
  {
    id: 'p1',
    title: 'iPhone 15 Pro Max (ZY)',
    category: 'panels',
    brand: 'iPhone',
    panelType: 'ZY',
    price: 0,
    inStock: true,
    hidden: false,
  },
  {
    id: 'p2',
    title: 'Samsung A54 (W/Frame) (INCELL)',
    category: 'panels',
    brand: 'Samsung',
    panelType: 'INCELL',
    price: 4500,
    inStock: true,
    hidden: false,
  },
  {
    id: 'p3',
    title: 'Mobile Ringer Loudspeaker Module',
    category: 'speakers-mics',
    brand: 'Universal',
    panelType: 'Original',
    price: 450,
    inStock: false,
    hidden: false,
  },
];

test('mergeCatalogWithOverrides replaces matching id and prepends custom items', () => {
  const merged = mergeCatalogWithOverrides(sampleProducts, [
    {
      ...sampleProducts[0],
      price: 18500,
      hasOverride: true,
    },
    {
      id: 'custom-1',
      title: 'Fast Charger 65W',
      category: 'chargers',
      brand: 'Universal',
      price: 2200,
      inStock: true,
      hidden: false,
    },
  ]);

  assert.equal(merged.length, 4);
  assert.equal(merged[0].id, 'custom-1');
  assert.equal(merged.find((p) => p.id === 'p1')?.price, 18500);

  const mergedHidden = mergeCatalogWithOverrides(sampleProducts, [], 'p2,p3');
  assert.equal(mergedHidden.find((p) => p.id === 'p1')?.hidden, false);
  assert.equal(mergedHidden.find((p) => p.id === 'p2')?.hidden, true);
  assert.equal(mergedHidden.find((p) => p.id === 'p3')?.hidden, true);
});

test('filterProducts matches multi-token search and category filters', () => {
  const result = filterProducts(sampleProducts, {
    category: 'panels',
    brand: 'iPhone',
    panelType: 'ZY',
    search: '15 pro max',
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'p1');
});

test('calculateCartTotals handles mixed priced and quote-only items with free delivery threshold', () => {
  const totals = calculateCartTotals(
    [
      { product: sampleProducts[0], quantity: 1 },
      { product: sampleProducts[1], quantity: 2 },
    ],
    DEFAULT_SETTINGS
  );
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.pricedSubtotal, 9000);
  assert.equal(totals.quoteItemCount, 1);
  assert.equal(totals.hasQuoteItems, true);
  assert.equal(totals.deliveryFee, 250);
  assert.equal(totals.grandTotal, 9250);
  assert.equal(totals.freeDeliveryRemaining, 1000);

  const freeTotals = calculateCartTotals(
    [{ product: sampleProducts[1], quantity: 3 }],
    DEFAULT_SETTINGS
  );
  assert.equal(freeTotals.deliveryFee, 0);
  assert.equal(freeTotals.grandTotal, 13500);
});

test('validateCheckoutForm rejects invalid fields and accepts valid customer input', () => {
  const bad = validateCheckoutForm({
    customerName: 'A',
    customerPhone: '123',
    city: '',
    address: 'ab',
    notes: '',
    paymentMethod: 'cod',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.customerName);
  assert.ok(bad.errors.customerPhone);
  assert.ok(bad.errors.city);
  assert.ok(bad.errors.address);

  const ok = validateCheckoutForm({
    customerName: 'Ali Raza',
    customerPhone: '0300-1234567',
    city: 'Lahore',
    address: 'Shop 12, Hall Road',
    notes: 'Urgent',
    paymentMethod: 'cod',
  });
  assert.equal(ok.valid, true);
});

test('buildWhatsappUrl encodes sanitized phone and order message properly', () => {
  const totals = calculateCartTotals(
    [{ product: sampleProducts[1], quantity: 1 }],
    DEFAULT_SETTINGS
  );
  const msg = buildWhatsappOrderMessage({
    orderNumber: 'GM-261219-ABCD',
    settings: DEFAULT_SETTINGS,
    lines: [{ product: sampleProducts[1], quantity: 1 }],
    form: {
      customerName: 'Usman',
      customerPhone: '03211234567',
      city: 'Karachi',
      address: 'Saddar Mobile Market',
      notes: '',
      paymentMethod: 'cod',
    },
    totals,
  });
  const url = buildWhatsappUrl('+92 300-1234567', msg);
  assert.equal(sanitizeWhatsappNumber('+92 300-1234567'), '923001234567');
  assert.equal(sanitizeDocId('iPhone 15 Pro / ZY!'), 'iPhone-15-Pro-ZY');
  assert.ok(url.startsWith('https://wa.me/923001234567?text='));
  assert.ok(decodeURIComponent(url).includes('GM-261219-ABCD'));
  assert.ok(decodeURIComponent(url).includes('Samsung A54'));
});
