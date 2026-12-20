import {
  CartLine,
  CartTotals,
  CheckoutFormInput,
  CurrencyCode,
  ProductCategory,
  ProductItem,
  StoreSettings,
} from '../types';

export interface ProductFilter {
  category: ProductCategory | 'all';
  brand: string;
  panelType: string;
  search: string;
  inStockOnly?: boolean;
  pricedOnly?: boolean;
  includeHidden?: boolean;
}

export function sanitizeDocId(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || `item-${Date.now()}`;
}

export function sanitizeWhatsappNumber(raw: string): string {
  return raw.replace(/[^0-9]/g, '').slice(0, 18);
}

export function parseHiddenIds(hiddenIdsCsv?: string): Set<string> {
  const out = new Set<string>();
  if (!hiddenIdsCsv) return out;
  for (const part of hiddenIdsCsv.split(',')) {
    const id = part.trim();
    if (id) out.add(id);
  }
  return out;
}

export function serializeHiddenIds(ids: Iterable<string>): string {
  const unique = Array.from(new Set(Array.from(ids).map((s) => s.trim()).filter(Boolean)));
  const out: string[] = [];
  let len = 0;
  for (const id of unique) {
    const nextLen = len + (out.length ? 1 : 0) + id.length;
    if (nextLen > 4000) break;
    out.push(id);
    len = nextLen;
  }
  return out.join(',');
}

export function mergeCatalogWithOverrides(
  bundled: ProductItem[],
  overrides: ProductItem[],
  hiddenIdsCsv?: string
): ProductItem[] {
  const hiddenSet = parseHiddenIds(hiddenIdsCsv);
  const overrideMap = new Map<string, ProductItem>();
  for (const item of overrides) {
    overrideMap.set(item.id, item);
  }

  const merged: ProductItem[] = bundled.map((base) => {
    const ov = overrideMap.get(base.id);
    if (!ov) {
      return hiddenSet.has(base.id) ? { ...base, hidden: true } : base;
    }
    overrideMap.delete(base.id);
    return {
      ...base,
      ...ov,
      hidden: ov.hidden || hiddenSet.has(base.id),
      isBundled: true,
      hasOverride: true,
    };
  });

  // Prepend custom admin-created products so newly added items appear immediately
  const customItems = Array.from(overrideMap.values()).map((item) => ({
    ...item,
    isBundled: false,
    hasOverride: true,
  }));

  return [...customItems, ...merged];
}

export function filterProducts(
  products: ProductItem[],
  filter: ProductFilter
): ProductItem[] {
  const q = filter.search.trim().toLowerCase();
  return products.filter((item) => {
    if (!filter.includeHidden && item.hidden) return false;
    if (filter.category !== 'all' && item.category !== filter.category) return false;
    if (filter.brand !== 'all' && item.brand.toLowerCase() !== filter.brand.toLowerCase()) {
      return false;
    }
    if (filter.panelType !== 'all') {
      const pt = (item.panelType || '').toLowerCase();
      if (!pt.includes(filter.panelType.toLowerCase())) return false;
    }
    if (filter.inStockOnly && !item.inStock) return false;
    if (filter.pricedOnly && item.price <= 0) return false;
    if (q) {
      const haystack = [
        item.title,
        item.brand,
        item.panelType || '',
        item.supplierList || '',
        item.category,
        item.description || '',
        item.sku || '',
      ]
        .join(' ')
        .toLowerCase();
      // Multi-token match so "iphone 15 pro" matches accurately
      const tokens = q.split(/\s+/).filter(Boolean);
      if (!tokens.every((token) => haystack.includes(token))) return false;
    }
    return true;
  });
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${currency} ${formatted}`;
}

export function calculateCartTotals(
  lines: CartLine[],
  settings: Pick<StoreSettings, 'deliveryFee' | 'freeDeliveryThreshold'>
): CartTotals {
  let itemCount = 0;
  let pricedSubtotal = 0;
  let quoteItemCount = 0;

  for (const line of lines) {
    const qty = Math.max(0, Math.floor(line.quantity));
    if (qty === 0) continue;
    itemCount += qty;
    if (line.product.price > 0) {
      pricedSubtotal += line.product.price * qty;
    } else {
      quoteItemCount += qty;
    }
  }

  const hasQuoteItems = quoteItemCount > 0;
  const freeDeliveryThreshold = Math.max(0, settings.freeDeliveryThreshold);
  const qualifiesForFree =
    freeDeliveryThreshold > 0 && pricedSubtotal >= freeDeliveryThreshold;
  const deliveryFee =
    itemCount === 0 || qualifiesForFree || (pricedSubtotal === 0 && hasQuoteItems)
      ? 0
      : Math.max(0, settings.deliveryFee);

  return {
    itemCount,
    pricedSubtotal,
    quoteItemCount,
    hasQuoteItems,
    deliveryFee,
    grandTotal: pricedSubtotal + deliveryFee,
    freeDeliveryRemaining:
      freeDeliveryThreshold > 0 && pricedSubtotal < freeDeliveryThreshold
        ? freeDeliveryThreshold - pricedSubtotal
        : 0,
  };
}

export function generateOrderNumber(now: Date = new Date()): string {
  const y = String(now.getUTCFullYear()).slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `GM-${y}${m}${d}-${suffix}`;
}

export function formatItemsSummary(lines: CartLine[], currency: CurrencyCode): string {
  return lines
    .filter((l) => l.quantity > 0)
    .map((l, idx) => {
      const pricePart =
        l.product.price > 0
          ? `${formatMoney(l.product.price * l.quantity, currency)}`
          : 'Rate on WhatsApp';
      const grade = l.product.panelType ? ` [${l.product.panelType}]` : '';
      const variant = l.variantLabel ? ` (${l.variantLabel})` : '';
      return `${idx + 1}. ${l.product.title}${grade}${variant} x${l.quantity} — ${pricePart}`;
    })
    .join('\n')
    .slice(0, 2350);
}

export function validateCheckoutForm(
  input: CheckoutFormInput
): { valid: boolean; errors: Partial<Record<keyof CheckoutFormInput, string>> } {
  const errors: Partial<Record<keyof CheckoutFormInput, string>> = {};
  if (input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your name.';
  }
  const phoneDigits = input.customerPhone.replace(/[^0-9]/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 18) {
    errors.customerPhone = 'Enter a valid phone or WhatsApp number.';
  }
  if (input.city.trim().length < 2) {
    errors.city = 'Please enter your city.';
  }
  if (input.address.trim().length < 4) {
    errors.address = 'Please enter your delivery or shop address.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function buildWhatsappOrderMessage(params: {
  orderNumber: string;
  settings: StoreSettings;
  lines: CartLine[];
  form: CheckoutFormInput;
  totals: CartTotals;
}): string {
  const { orderNumber, settings, lines, form, totals } = params;
  const itemsBlock = formatItemsSummary(lines, settings.currency);
  const paymentLabel =
    form.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Advance / Bank Transfer';

  const msgLines = [
    `*New Order — ${settings.shopName}*`,
    `Order #: ${orderNumber}`,
    `Customer: ${form.customerName.trim()}`,
    `Phone: ${form.customerPhone.trim()}`,
    `City: ${form.city.trim()}`,
    `Address: ${form.address.trim()}`,
    `Payment: ${paymentLabel}`,
    '',
    '*Items:*',
    itemsBlock,
    '',
  ];

  if (totals.pricedSubtotal > 0) {
    msgLines.push(`Subtotal: ${formatMoney(totals.pricedSubtotal, settings.currency)}`);
    msgLines.push(
      `Delivery: ${
        totals.deliveryFee === 0
          ? 'Free'
          : formatMoney(totals.deliveryFee, settings.currency)
      }`
    );
    msgLines.push(`Total: ${formatMoney(totals.grandTotal, settings.currency)}`);
  }

  if (totals.hasQuoteItems) {
    msgLines.push(
      `Note: ${totals.quoteItemCount} item(s) need final rate confirmation.`
    );
  }

  if (form.notes.trim()) {
    msgLines.push(`Customer Note: ${form.notes.trim()}`);
  }

  return msgLines.join('\n');
}

export function buildWhatsappUrl(rawNumber: string, message: string): string {
  const digits = sanitizeWhatsappNumber(rawNumber);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}?text=${encoded}`;
}
