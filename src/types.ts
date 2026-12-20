export type ProductCategory =
  | 'panels'
  | 'accessories'
  | 'covers'
  | 'speakers-mics'
  | 'chargers'
  | 'parts';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type CurrencyCode = 'PKR' | 'USD' | 'AED' | 'SAR';

export type LanguageCode = 'ur' | 'en';

export type PaymentMethod = 'cod' | 'advance';

export interface ProductItem {
  id: string;
  title: string;
  category: ProductCategory;
  brand: string;
  panelType?: string;
  supplierList?: string;
  price: number; // 0 means Ask on WhatsApp
  wholesalePrice?: number;
  inStock: boolean;
  hidden: boolean;
  imageUrl?: string;
  description?: string;
  sku?: string;
  isBundled?: boolean;
  hasOverride?: boolean;
  updatedAt?: string;
}

export interface StoreSettings {
  shopName: string;
  shopNameUrdu: string;
  whatsappNumber: string; // digits only with country code, e.g. 923001234567
  phoneDisplay: string;
  city: string;
  address: string;
  announcement: string;
  currency: CurrencyCode;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  hiddenIds?: string;
}

export interface CartLine {
  product: ProductItem;
  quantity: number;
  variantLabel?: string;
}

export interface CheckoutFormInput {
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  notes: string;
  paymentMethod: PaymentMethod;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  itemsText: string;
  itemCount: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  hasQuoteItems: boolean;
  status: OrderStatus;
  createdAtMs: number;
}

export interface AdminEmailRecord {
  email: string;
  label: string;
  createdAtIso?: string;
}

export interface CartTotals {
  itemCount: number;
  pricedSubtotal: number;
  quoteItemCount: number;
  hasQuoteItems: boolean;
  deliveryFee: number;
  grandTotal: number;
  freeDeliveryRemaining: number;
}

export const CATEGORY_OPTIONS: Array<{
  id: ProductCategory | 'all';
  labelEn: string;
  labelUr: string;
}> = [
  { id: 'all', labelEn: 'All Products', labelUr: 'تمام سامان' },
  { id: 'panels', labelEn: 'LCD / OLED Panels', labelUr: 'ایل سی ڈی / پینلز' },
  { id: 'accessories', labelEn: 'Mobile Accessories', labelUr: 'موبائل اسیسریز' },
  { id: 'covers', labelEn: 'Covers & Cases', labelUr: 'موبائل کورز' },
  { id: 'speakers-mics', labelEn: 'Speakers & Mics', labelUr: 'اسپیکر اور مائیک' },
  { id: 'chargers', labelEn: 'Chargers & Cables', labelUr: 'چارجر اور کیبل' },
  { id: 'parts', labelEn: 'Spare Parts', labelUr: 'چھوٹے پارٹس' },
];

export const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { en: string; ur: string; toneClass: string }
> = {
  new: { en: 'New Order', ur: 'نیا آرڈر', toneClass: 'text-amber-700' },
  confirmed: { en: 'Confirmed', ur: 'کنفرم', toneClass: 'text-sky-700' },
  shipped: { en: 'Shipped', ur: 'روانہ', toneClass: 'text-indigo-700' },
  delivered: { en: 'Delivered', ur: 'مکمل', toneClass: 'text-emerald-700' },
  cancelled: { en: 'Cancelled', ur: 'منسوخ', toneClass: 'text-rose-700' },
};

export const DEFAULT_SETTINGS: StoreSettings = {
  shopName: 'GM Mobile',
  shopNameUrdu: 'جی ایم موبائل',
  whatsappNumber: '923090798027',
  phoneDisplay: '+92 309 0798027',
  city: 'Lahore',
  address: 'Hall Road Mobile Market, Lahore',
  announcement: 'Wholesale & retail orders available directly on WhatsApp.',
  currency: 'PKR',
  deliveryFee: 250,
  freeDeliveryThreshold: 10000,
  hiddenIds: '',
};
