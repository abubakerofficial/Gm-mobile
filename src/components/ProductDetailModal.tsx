import { useEffect, useState } from 'react';
import { MessageCircle, Minus, Plus, X } from 'lucide-react';
import { LanguageCode, ProductItem, StoreSettings } from '../types';
import { buildWhatsappUrl, formatMoney } from '../utils/storeLogic';
import { ProductImage } from './ProductImage';

interface ProductDetailModalProps {
  product: ProductItem | null;
  settings: StoreSettings;
  lang: LanguageCode;
  onClose: () => void;
  onAddToCart: (product: ProductItem, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  settings,
  lang,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const isUr = lang === 'ur';

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const waMessage = [
    `Assalam-o-Alaikum ${settings.shopName},`,
    `I want to order / ask rate for:`,
    `${product.title}`,
    product.panelType ? `Grade: ${product.panelType}` : '',
    `Qty: ${quantity}`,
    product.price > 0
      ? `Listed Price: ${formatMoney(product.price * quantity, settings.currency)}`
      : 'Please share today wholesale & retail rate.',
  ]
    .filter(Boolean)
    .join('\n');

  const waUrl = buildWhatsappUrl(settings.whatsappNumber, waMessage);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div
        className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden shadow-xl border border-slate-200 grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-slate-100 aspect-[4/3] md:aspect-auto md:min-h-[380px] overflow-hidden">
          <ProductImage
            src={product.imageUrl}
            alt={product.title}
            category={product.category}
            className="w-full h-full"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="text-xs text-slate-500">
              <span className="font-medium text-slate-700">{product.brand}</span>
              {product.panelType && (
                <>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{product.panelType}</span>
                </>
              )}
              {product.supplierList && (
                <>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{product.supplierList}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2
            id="pdp-title"
            className="mt-3 text-2xl font-bold text-slate-900 leading-snug"
          >
            {product.title}
          </h2>

          <p className="mt-3 text-xl font-bold tabular-nums text-emerald-700">
            {product.price > 0
              ? formatMoney(product.price, settings.currency)
              : isUr
              ? 'واٹس ایپ پر تازہ ریٹ معلوم کریں'
              : 'Ask rate on WhatsApp'}
          </p>

          {product.wholesalePrice && product.wholesalePrice > 0 ? (
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {isUr ? 'ہول سیل ریٹ:' : 'Wholesale:'}{' '}
              {formatMoney(product.wholesalePrice, settings.currency)}
            </p>
          ) : null}

          <p className="mt-4 text-sm text-slate-600 leading-relaxed">
            {product.description ||
              `${product.brand} ${product.title} available for wholesale and retail orders at ${settings.shopName}.`}
          </p>

          <dl className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-slate-500">{isUr ? 'دستیابی' : 'Availability'}</dt>
              <dd
                className={`mt-0.5 font-semibold ${
                  product.inStock ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {product.inStock
                  ? isUr
                    ? 'اسٹاک میں موجود'
                    : 'In stock'
                  : isUr
                  ? 'اسٹاک ختم'
                  : 'Out of stock'}
              </dd>
            </div>
            {product.sku && (
              <div>
                <dt className="text-slate-500">SKU</dt>
                <dd className="mt-0.5 font-mono text-slate-800">{product.sku}</dd>
              </div>
            )}
          </dl>

          <div className="mt-auto pt-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2.5 text-slate-700 hover:bg-slate-100 rounded-l-lg cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  aria-label="Increase quantity"
                  className="p-2.5 text-slate-700 hover:bg-slate-100 rounded-r-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {isUr ? 'آرڈر بیگ میں شامل کریں' : 'Add to Order Bag'}
              </button>
            </div>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isUr ? 'سیدھا واٹس ایپ پر آرڈر کریں' : 'Order Directly on WhatsApp'}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
