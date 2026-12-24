import {
  CartLine,
  CartTotals,
  CheckoutFormInput,
  DEFAULT_SETTINGS,
  OrderRecord,
  OrderStatus,
  ProductItem,
  StoreSettings,
} from '../types';
import {
  formatItemsSummary,
  sanitizeDocId,
  sanitizeWhatsappNumber,
} from '../utils/storeLogic';
import {
  parseStoreSnapshot,
  sanitizeProductOverride,
  sanitizeSettings,
  shouldUseRemoteSnapshot,
  StoreDataSnapshot,
} from '../utils/storeSync';

const SETTINGS_KEY = 'gm_mobile_store_settings_v2';
const OVERRIDES_KEY = 'gm_mobile_product_overrides_v2';
const ORDERS_KEY = 'gm_mobile_orders_v2';
const UPDATED_AT_KEY = 'gm_mobile_local_updated_at_v2';

let remoteCheckPromise: Promise<void> | null = null;

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function touchLocalUpdatedAt(iso = new Date().toISOString()): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UPDATED_AT_KEY, iso);
  } catch {
    // Ignore storage quota errors
  }
}

function getLocalUpdatedAt(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(UPDATED_AT_KEY);
  } catch {
    return null;
  }
}

/**
 * Checks for a newer published `./store-data.json` file (used to publish edits
 * exported from Vercel Admin onto InfinityFree or another device).
 */
export async function syncPublishedSnapshot(force = false): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!force && remoteCheckPromise) {
    await remoteCheckPromise;
    return false;
  }

  let applied = false;
  const run = (async () => {
    try {
      const controller = new AbortController();
      const timer = globalThis.setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`./store-data.json?t=${Date.now()}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      globalThis.clearTimeout(timer);
      if (!res.ok) return;

      const text = await res.text();
      if (!text.trim().startsWith('{')) return;
      const snapshot = parseStoreSnapshot(JSON.parse(text));
      if (!snapshot) return;

      const localUpdatedAt = getLocalUpdatedAt();
      if (force || shouldUseRemoteSnapshot(localUpdatedAt, snapshot.exportedAt)) {
        if (shouldUseRemoteSnapshot(localUpdatedAt, snapshot.exportedAt)) {
          writeJson(SETTINGS_KEY, snapshot.settings);
          writeJson(OVERRIDES_KEY, snapshot.overrides);
          touchLocalUpdatedAt(snapshot.exportedAt);
          applied = true;
        }
      }
    } catch {
      // Optional static sync file absent or offline
    }
  })();

  remoteCheckPromise = run;
  await run;
  return applied;
}

export async function loadStoreSettings(): Promise<StoreSettings> {
  await syncPublishedSnapshot();
  const saved = readJson<unknown>(SETTINGS_KEY);
  return saved ? sanitizeSettings(saved) : { ...DEFAULT_SETTINGS };
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const next = sanitizeSettings({
    ...settings,
    whatsappNumber: sanitizeWhatsappNumber(settings.whatsappNumber) || DEFAULT_SETTINGS.whatsappNumber,
  });
  writeJson(SETTINGS_KEY, next);
  touchLocalUpdatedAt();
}

export async function loadPublicProductOverrides(): Promise<ProductItem[]> {
  await syncPublishedSnapshot();
  const saved = readJson<unknown>(OVERRIDES_KEY);
  if (!Array.isArray(saved)) return [];
  return saved
    .map(sanitizeProductOverride)
    .filter((item): item is ProductItem => item !== null);
}

export async function loadAdminProductOverrides(): Promise<ProductItem[]> {
  return loadPublicProductOverrides();
}

export async function saveProductOverride(
  product: Omit<ProductItem, 'hasOverride' | 'isBundled' | 'updatedAt'>
): Promise<string> {
  const docId = sanitizeDocId(product.id || product.title);
  const existing = await loadAdminProductOverrides();
  const nextItem: ProductItem = {
    id: docId,
    title: product.title.trim().slice(0, 120),
    category: product.category,
    brand: product.brand.trim().slice(0, 40) || 'Universal',
    panelType: (product.panelType || '').trim().slice(0, 30),
    supplierList: (product.supplierList || '').trim().slice(0, 40),
    price: Math.max(0, Math.min(5000000, Math.round(product.price))),
    wholesalePrice: Math.max(
      0,
      Math.min(5000000, Math.round(product.wholesalePrice || 0))
    ),
    inStock: Boolean(product.inStock),
    hidden: Boolean(product.hidden),
    imageUrl: (product.imageUrl || '').trim().slice(0, 120000),
    description: (product.description || '').trim().slice(0, 500),
    sku: (product.sku || '').trim().slice(0, 48),
    hasOverride: true,
    updatedAt: new Date().toISOString(),
  };

  const idx = existing.findIndex((item) => item.id === docId);
  const nextList =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? nextItem : item))
      : [nextItem, ...existing];

  writeJson(OVERRIDES_KEY, nextList);
  touchLocalUpdatedAt();
  return docId;
}

export async function deleteProductOverride(productId: string): Promise<void> {
  const docId = sanitizeDocId(productId);
  const existing = await loadAdminProductOverrides();
  writeJson(
    OVERRIDES_KEY,
    existing.filter((item) => item.id !== docId)
  );
  touchLocalUpdatedAt();
}

export async function submitCustomerOrder(params: {
  orderNumber: string;
  form: CheckoutFormInput;
  lines: CartLine[];
  totals: CartTotals;
  settings: StoreSettings;
}): Promise<{ saved: boolean; orderId: string }> {
  const orderId = sanitizeDocId(params.orderNumber);
  const itemsText = formatItemsSummary(params.lines, params.settings.currency);

  const record: OrderRecord = {
    id: orderId,
    orderNumber: params.orderNumber.slice(0, 32),
    customerName: params.form.customerName.trim().slice(0, 80),
    customerPhone: params.form.customerPhone.trim().slice(0, 24),
    city: params.form.city.trim().slice(0, 60),
    address: params.form.address.trim().slice(0, 240),
    notes: params.form.notes.trim().slice(0, 300),
    paymentMethod: params.form.paymentMethod,
    itemsText: itemsText.slice(0, 2400),
    itemCount: Math.max(1, Math.min(500, params.totals.itemCount)),
    subtotal: Math.max(0, Math.round(params.totals.pricedSubtotal)),
    deliveryFee: Math.max(0, Math.round(params.totals.deliveryFee)),
    total: Math.max(0, Math.round(params.totals.grandTotal)),
    hasQuoteItems: Boolean(params.totals.hasQuoteItems),
    status: 'new',
    createdAtMs: Date.now(),
  };

  const existing = readJson<OrderRecord[]>(ORDERS_KEY);
  const next = Array.isArray(existing) ? [record, ...existing].slice(0, 200) : [record];
  writeJson(ORDERS_KEY, next);
  return { saved: true, orderId };
}

export async function loadOrdersAdmin(): Promise<OrderRecord[]> {
  const saved = readJson<unknown>(ORDERS_KEY);
  if (!Array.isArray(saved)) return [];
  return saved
    .filter(
      (o): o is OrderRecord =>
        Boolean(o) &&
        typeof o === 'object' &&
        typeof (o as OrderRecord).id === 'string' &&
        typeof (o as OrderRecord).orderNumber === 'string'
    )
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export async function updateOrderStatusAdmin(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const existing = await loadOrdersAdmin();
  const next = existing.map((o) => (o.id === orderId ? { ...o, status } : o));
  writeJson(ORDERS_KEY, next);
}

export async function deleteOrderAdmin(orderId: string): Promise<void> {
  const existing = await loadOrdersAdmin();
  writeJson(
    ORDERS_KEY,
    existing.filter((o) => o.id !== orderId)
  );
}

export async function exportStoreSnapshot(): Promise<StoreDataSnapshot> {
  const [settings, overrides, orders] = await Promise.all([
    loadStoreSettings(),
    loadAdminProductOverrides(),
    loadOrdersAdmin(),
  ]);
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    settings,
    overrides,
    orders,
  };
}

export function importStoreSnapshot(rawJson: string): StoreDataSnapshot {
  const parsed = parseStoreSnapshot(JSON.parse(rawJson));
  if (!parsed) {
    throw new Error('Invalid store-data.json file.');
  }
  const importTimestamp =
    parsed.exportedAt && parsed.exportedAt !== '1970-01-01T00:00:00.000Z'
      ? parsed.exportedAt
      : new Date().toISOString();

  writeJson(SETTINGS_KEY, parsed.settings);
  writeJson(OVERRIDES_KEY, parsed.overrides);
  if (Array.isArray(parsed.orders)) {
    writeJson(ORDERS_KEY, parsed.orders);
  }
  touchLocalUpdatedAt(importTimestamp);
  return { ...parsed, exportedAt: importTimestamp };
}

export function resetLocalStoreData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SETTINGS_KEY);
    window.localStorage.removeItem(OVERRIDES_KEY);
    window.localStorage.removeItem(ORDERS_KEY);
    window.localStorage.removeItem(UPDATED_AT_KEY);
  } catch {
    // Ignore storage errors
  }
}
