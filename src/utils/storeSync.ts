import {
  DEFAULT_SETTINGS,
  OrderRecord,
  ProductCategory,
  ProductItem,
  StoreSettings,
} from '../types';

export interface StoreDataSnapshot {
  version: 2;
  exportedAt: string;
  settings: StoreSettings;
  overrides: ProductItem[];
  orders?: OrderRecord[];
}

const VALID_CATEGORIES = new Set<ProductCategory>([
  'panels',
  'accessories',
  'covers',
  'speakers-mics',
  'chargers',
  'parts',
]);

export function sanitizeSettings(raw: unknown): StoreSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const d = raw as Record<string, unknown>;
  return {
    shopName:
      typeof d.shopName === 'string' && d.shopName.trim()
        ? d.shopName.trim().slice(0, 80)
        : DEFAULT_SETTINGS.shopName,
    shopNameUrdu:
      typeof d.shopNameUrdu === 'string'
        ? d.shopNameUrdu.trim().slice(0, 80)
        : DEFAULT_SETTINGS.shopNameUrdu,
    whatsappNumber:
      typeof d.whatsappNumber === 'string' && d.whatsappNumber.replace(/\D/g, '').length >= 7
        ? d.whatsappNumber.replace(/\D/g, '').slice(0, 18)
        : DEFAULT_SETTINGS.whatsappNumber,
    phoneDisplay:
      typeof d.phoneDisplay === 'string'
        ? d.phoneDisplay.trim().slice(0, 28)
        : DEFAULT_SETTINGS.phoneDisplay,
    city:
      typeof d.city === 'string' ? d.city.trim().slice(0, 60) : DEFAULT_SETTINGS.city,
    address:
      typeof d.address === 'string'
        ? d.address.trim().slice(0, 220)
        : DEFAULT_SETTINGS.address,
    announcement:
      typeof d.announcement === 'string'
        ? d.announcement.trim().slice(0, 160)
        : DEFAULT_SETTINGS.announcement,
    currency:
      d.currency === 'USD' || d.currency === 'AED' || d.currency === 'SAR'
        ? d.currency
        : 'PKR',
    deliveryFee:
      typeof d.deliveryFee === 'number' && Number.isFinite(d.deliveryFee) && d.deliveryFee >= 0
        ? Math.min(100000, Math.round(d.deliveryFee))
        : DEFAULT_SETTINGS.deliveryFee,
    freeDeliveryThreshold:
      typeof d.freeDeliveryThreshold === 'number' &&
      Number.isFinite(d.freeDeliveryThreshold) &&
      d.freeDeliveryThreshold >= 0
        ? Math.min(10000000, Math.round(d.freeDeliveryThreshold))
        : DEFAULT_SETTINGS.freeDeliveryThreshold,
    hiddenIds: typeof d.hiddenIds === 'string' ? d.hiddenIds.trim().slice(0, 4000) : '',
  };
}

export function sanitizeProductOverride(raw: unknown): ProductItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  if (typeof d.id !== 'string' || !d.id.trim()) return null;
  if (typeof d.title !== 'string' || d.title.trim().length < 2) return null;
  const cat =
    typeof d.category === 'string' && VALID_CATEGORIES.has(d.category as ProductCategory)
      ? (d.category as ProductCategory)
      : 'accessories';
  return {
    id: d.id.trim().slice(0, 128),
    title: d.title.trim().slice(0, 120),
    category: cat,
    brand:
      typeof d.brand === 'string' && d.brand.trim()
        ? d.brand.trim().slice(0, 40)
        : 'Universal',
    panelType: typeof d.panelType === 'string' ? d.panelType.trim().slice(0, 30) : undefined,
    supplierList:
      typeof d.supplierList === 'string' ? d.supplierList.trim().slice(0, 40) : undefined,
    price:
      typeof d.price === 'number' && Number.isFinite(d.price) && d.price >= 0
        ? Math.min(5000000, Math.round(d.price))
        : 0,
    wholesalePrice:
      typeof d.wholesalePrice === 'number' &&
      Number.isFinite(d.wholesalePrice) &&
      d.wholesalePrice >= 0
        ? Math.min(5000000, Math.round(d.wholesalePrice))
        : undefined,
    inStock: typeof d.inStock === 'boolean' ? d.inStock : true,
    hidden: typeof d.hidden === 'boolean' ? d.hidden : false,
    imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl.trim().slice(0, 120000) : undefined,
    description:
      typeof d.description === 'string' ? d.description.trim().slice(0, 500) : undefined,
    sku: typeof d.sku === 'string' ? d.sku.trim().slice(0, 48) : undefined,
    hasOverride: true,
    updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : undefined,
  };
}

export function parseStoreSnapshot(raw: unknown): StoreDataSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const exportedAt =
    typeof obj.exportedAt === 'string' && obj.exportedAt.trim()
      ? obj.exportedAt.trim()
      : '1970-01-01T00:00:00.000Z';

  const rawOverrides = Array.isArray(obj.overrides) ? obj.overrides : [];
  const overrides = rawOverrides
    .map(sanitizeProductOverride)
    .filter((item): item is ProductItem => item !== null);

  const rawOrders = Array.isArray(obj.orders) ? obj.orders : undefined;
  const orders = rawOrders
    ? rawOrders.filter(
        (o): o is OrderRecord =>
          Boolean(o) &&
          typeof o === 'object' &&
          typeof (o as OrderRecord).id === 'string' &&
          typeof (o as OrderRecord).orderNumber === 'string'
      )
    : undefined;

  return {
    version: 2,
    exportedAt,
    settings: sanitizeSettings(obj.settings),
    overrides,
    ...(orders ? { orders } : {}),
  };
}

export function shouldUseRemoteSnapshot(
  localUpdatedAt: string | null,
  remoteExportedAt: string | null | undefined
): boolean {
  if (!remoteExportedAt) return false;
  const remoteMs = Date.parse(remoteExportedAt);
  if (!Number.isFinite(remoteMs) || remoteMs <= 0) return false;
  if (!localUpdatedAt) return true;
  const localMs = Date.parse(localUpdatedAt);
  if (!Number.isFinite(localMs)) return true;
  return remoteMs > localMs;
}
