import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartLine,
  CheckoutFormInput,
  LanguageCode,
  StoreSettings,
} from '../types';
import {
  buildWhatsappOrderMessage,
  buildWhatsappUrl,
  calculateCartTotals,
  formatMoney,
  generateOrderNumber,
  validateCheckoutForm,
} from '../utils/storeLogic';
import { submitCustomerOrder } from '../services/storeService';
import { ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  lines: CartLine[];
  settings: StoreSettings;
  lang: LanguageCode;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

interface ConfirmedOrderState {
  orderNumber: string;
  whatsappUrl: string;
  messageText: string;
  savedToCloud: boolean;
}

const EMPTY_FORM: CheckoutFormInput = {
  customerName: '',
  customerPhone: '',
  city: '',
  address: '',
  notes: '',
  paymentMethod: 'cod',
};

export function CartDrawer({
  open,
  lines,
  settings,
  lang,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const isUr = lang === 'ur';
  const [form, setForm] = useState<CheckoutFormInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutFormInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrderState | null>(null);
  const [copied, setCopied] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(false);

  useEffect(() => {
    if (!open) {
      setCheckoutStep(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const totals = calculateCartTotals(lines, settings);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);

    try {
      const orderNumber = generateOrderNumber();
      const messageText = buildWhatsappOrderMessage({
        orderNumber,
        settings,
        lines,
        form,
        totals,
      });
      const whatsappUrl = buildWhatsappUrl(settings.whatsappNumber, messageText);
      const { saved } = await submitCustomerOrder({
        orderNumber,
        form,
        lines,
        totals,
        settings,
      });

      setConfirmed({
        orderNumber,
        whatsappUrl,
        messageText,
        savedToCloud: saved,
      });
      onClearCart();
      setForm(EMPTY_FORM);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!confirmed) return;
    try {
      await navigator.clipboard.writeText(confirmed.messageText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      {/* Subtle scrim */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/45 transition-opacity duration-300 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      <aside
        dir={isUr ? 'rtl' : 'ltr'}
        data-open={open}
        aria-hidden={!open}
        role="dialog"
        aria-modal={open}
        aria-label={isUr ? 'آرڈر بیگ اور واٹس ایپ چیک آؤٹ' : 'Your Bag'}
        className={`fixed top-0 bottom-0 z-40 bg-[#1E2D4F] text-[#F6EEDC] flex flex-col shadow-2xl ${
          open ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          isUr
            ? 'left-0 border-r border-[rgba(246,238,220,0.18)] drawer-panel-rtl'
            : 'right-0 border-l border-[rgba(246,238,220,0.18)] drawer-panel'
        }`}
        style={{
          width: 'min(90vw, 400px)',
          padding: '28px 26px',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-5 border-b border-[rgba(246,238,220,0.2)]">
          <h2 className="font-condensed font-semibold uppercase text-[26px] leading-none tracking-[0.02em]">
            {confirmed
              ? isUr
                ? 'آرڈر تیار ہے'
                : 'ORDER READY'
              : isUr
              ? 'آپ کا بیگ'
              : 'YOUR BAG'}
          </h2>
          <button
            type="button"
            onClick={() => {
              if (confirmed) setConfirmed(null);
              onClose();
            }}
            aria-label="Close bag"
            className="w-8 h-8 flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar py-5">
          {confirmed ? (
            <div className="space-y-5">
              <div className="border border-[#D9A441]/60 bg-[#15203A] p-4">
                <div className="flex items-center gap-2 text-[#D9A441]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span className="font-mono-gallery text-xs uppercase tracking-[0.08em]">
                    {confirmed.orderNumber}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[rgba(246,238,220,0.82)] leading-relaxed">
                  {isUr
                    ? 'آپ کا آرڈر تیار ہو گیا ہے۔ نیچے بٹن دبا کر سیدھا واٹس ایپ پر بھیجیں۔'
                    : 'Your order details are prepared. Tap below to send directly to WhatsApp.'}
                </p>
              </div>

              <a
                href={confirmed.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-[50px] bg-[#F6EEDC] hover:bg-[#E9DCC0] text-[#14213D] font-condensed font-medium uppercase tracking-[0.12em] text-base flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{isUr ? 'واٹس ایپ پر آرڈر بھیجیں' : 'SEND ON WHATSAPP →'}</span>
              </a>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="w-full h-[44px] border border-[rgba(246,238,220,0.35)] hover:border-[#F6EEDC] text-[#F6EEDC] font-mono-gallery text-xs uppercase tracking-[0.1em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Copy className="w-4 h-4" />
                <span>
                  {copied
                    ? isUr
                      ? 'کاپی ہو گیا!'
                      : 'Copied!'
                    : isUr
                    ? 'آرڈر ٹیکسٹ کاپی کریں'
                    : 'Copy Order Text'}
                </span>
              </button>

              <pre className="p-3 bg-[#101A30] border border-[rgba(246,238,220,0.16)] text-[11px] font-mono-gallery text-[rgba(246,238,220,0.75)] whitespace-pre-wrap break-words max-h-[220px] overflow-y-auto">
                {confirmed.messageText}
              </pre>
            </div>
          ) : lines.length === 0 ? (
            <div className="pt-[110px] text-center font-mono-gallery text-xs uppercase tracking-[0.14em] text-[rgba(246,238,220,0.55)]">
              {isUr ? 'آپ کا بیگ خالی ہے' : 'YOUR BAG IS EMPTY'}
            </div>
          ) : !checkoutStep ? (
            <ul className="divide-y divide-[rgba(246,238,220,0.15)]">
              {lines.map((line, i) => (
                <li
                  key={line.product.id}
                  className="py-4 flex gap-3.5 drawer-item-enter"
                  style={{ ['--item-delay' as string]: `${Math.min(i * 60, 240)}ms` }}
                >
                  <div
                    className="w-[66px] h-[88px] shrink-0 bg-[#101A30] overflow-hidden"
                    style={{ boxShadow: '0 0 0 2px #C9A24A' }}
                  >
                    <ProductImage
                      src={line.product.imageUrl}
                      alt={line.product.title}
                      category={line.product.category}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-serif-gallery text-sm font-medium text-[#F6EEDC] leading-snug line-clamp-2">
                        <bdi dir="ltr">{line.product.title}</bdi>
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(line.product.id)}
                        aria-label={`Remove ${line.product.title}`}
                        className="text-[rgba(246,238,220,0.45)] hover:text-rose-300 shrink-0 cursor-pointer p-0.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="font-serif-gallery italic text-xs text-[rgba(246,238,220,0.65)] mt-0.5">
                      <bdi dir="ltr">{line.product.brand}</bdi>
                    </p>

                    {line.variantLabel && (
                      <p
                        dir="ltr"
                        className="font-mono-gallery text-[11px] text-[#D9A441]/90 mt-1 truncate text-left"
                      >
                        {line.variantLabel}
                      </p>
                    )}

                    <div className="mt-auto pt-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center border border-[rgba(246,238,220,0.3)] h-[28px]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.product.id, -1)}
                          aria-label="Decrease quantity"
                          className="w-7 h-full flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono-gallery text-xs tabular-nums">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.product.id, 1)}
                          aria-label="Increase quantity"
                          className="w-7 h-full flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono-gallery text-xs text-[#F6EEDC] tabular-nums">
                        <bdi dir="ltr">
                          {line.product.price > 0
                            ? formatMoney(
                                line.product.price * line.quantity,
                                settings.currency
                              )
                            : 'Ask Rate'}
                        </bdi>
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <form id="gm-checkout-form" onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              <button
                type="button"
                onClick={() => setCheckoutStep(false)}
                className="font-mono-gallery text-[11px] uppercase tracking-[0.1em] text-[#D9A441] hover:text-[#F6EEDC] cursor-pointer"
              >
                {isUr ? '← بیگ دیکھیں' : '← Back to bag'}
              </button>

              <div>
                <label className="block font-mono-gallery text-[11px] uppercase tracking-[0.08em] text-[rgba(246,238,220,0.7)] mb-1">
                  {isUr ? 'آپ کا نام *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  value={form.customerName}
                  onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                  className="w-full h-[40px] px-3 bg-[#101A30] border border-[rgba(246,238,220,0.3)] focus:border-[#D9A441] text-[#F6EEDC] text-sm outline-none"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-rose-300">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label className="block font-mono-gallery text-[11px] uppercase tracking-[0.08em] text-[rgba(246,238,220,0.7)] mb-1">
                  {isUr ? 'واٹس ایپ / فون نمبر *' : 'WhatsApp / Phone *'}
                </label>
                <input
                  dir="ltr"
                  type="tel"
                  value={form.customerPhone}
                  onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))}
                  placeholder="0300 1234567"
                  className="w-full h-[40px] px-3 bg-[#101A30] border border-[rgba(246,238,220,0.3)] focus:border-[#D9A441] text-[#F6EEDC] text-sm outline-none"
                />
                {errors.customerPhone && (
                  <p className="mt-1 text-xs text-rose-300">{errors.customerPhone}</p>
                )}
              </div>

              <div>
                <label className="block font-mono-gallery text-[11px] uppercase tracking-[0.08em] text-[rgba(246,238,220,0.7)] mb-1">
                  {isUr ? 'شہر *' : 'City *'}
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  className="w-full h-[40px] px-3 bg-[#101A30] border border-[rgba(246,238,220,0.3)] focus:border-[#D9A441] text-[#F6EEDC] text-sm outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-rose-300">{errors.city}</p>}
              </div>

              <div>
                <label className="block font-mono-gallery text-[11px] uppercase tracking-[0.08em] text-[rgba(246,238,220,0.7)] mb-1">
                  {isUr ? 'مکمل پتہ / دکان کا نام *' : 'Delivery / Shop Address *'}
                </label>
                <textarea
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full p-3 bg-[#101A30] border border-[rgba(246,238,220,0.3)] focus:border-[#D9A441] text-[#F6EEDC] text-sm outline-none"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-rose-300">{errors.address}</p>
                )}
              </div>

              <div>
                <label className="block font-mono-gallery text-[11px] uppercase tracking-[0.08em] text-[rgba(246,238,220,0.7)] mb-1">
                  {isUr ? 'ادائیگی کا طریقہ' : 'Payment Method'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'cod' as const, label: isUr ? 'کیش آن ڈیلیوری' : 'Cash on Delivery' },
                    { id: 'advance' as const, label: isUr ? 'بینک / جاز کیش' : 'Advance / Bank' },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, paymentMethod: pm.id }))}
                      className={`h-[36px] border font-mono-gallery text-[11px] cursor-pointer transition-colors ${
                        form.paymentMethod === pm.id
                          ? 'bg-[#D9A441] text-[#14213D] border-[#D9A441] font-medium'
                          : 'border-[rgba(246,238,220,0.3)] text-[#F6EEDC]'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-mono-gallery text-[11px] uppercase tracking-[0.08em] text-[rgba(246,238,220,0.7)] mb-1">
                  {isUr ? 'اضافی نوٹ (اختیاری)' : 'Notes (optional)'}
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full h-[38px] px-3 bg-[#101A30] border border-[rgba(246,238,220,0.3)] focus:border-[#D9A441] text-[#F6EEDC] text-sm outline-none"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {!confirmed && lines.length > 0 && (
          <div className="pt-4 border-t border-[rgba(246,238,220,0.22)] space-y-3">
            <div className="flex items-center justify-between font-mono-gallery text-sm">
              <span className="text-[rgba(246,238,220,0.75)]">
                {isUr ? 'کل رقم' : 'Subtotal'}
              </span>
              <span className="text-[#F6EEDC] font-medium tabular-nums">
                <bdi dir="ltr">
                  {totals.pricedSubtotal > 0
                    ? formatMoney(totals.grandTotal, settings.currency)
                    : isUr
                    ? 'واٹس ایپ پر'
                    : 'On WhatsApp'}
                </bdi>
              </span>
            </div>

            {totals.deliveryFee > 0 && (
              <p className="font-mono-gallery text-[11px] text-[rgba(246,238,220,0.55)]">
                {isUr
                  ? `ڈیلیوری چارجز ${formatMoney(totals.deliveryFee, settings.currency)} شامل ہیں`
                  : `Includes ${formatMoney(totals.deliveryFee, settings.currency)} delivery fee`}
              </p>
            )}

            {!checkoutStep ? (
              <button
                type="button"
                onClick={() => setCheckoutStep(true)}
                className="w-full h-[50px] bg-[#F6EEDC] hover:bg-[#E9DCC0] text-[#14213D] font-condensed font-medium uppercase tracking-[0.12em] text-[17px] transition-colors cursor-pointer"
              >
                {isUr ? 'چیک آؤٹ اور واٹس ایپ →' : 'CHECKOUT →'}
              </button>
            ) : (
              <button
                type="submit"
                form="gm-checkout-form"
                disabled={submitting}
                className="w-full h-[50px] bg-[#F6EEDC] hover:bg-[#E9DCC0] disabled:opacity-60 text-[#14213D] font-condensed font-medium uppercase tracking-[0.12em] text-[17px] transition-colors cursor-pointer"
              >
                {submitting
                  ? isUr
                    ? 'تیار ہو رہا ہے...'
                    : 'PREPARING...'
                  : isUr
                  ? 'آرڈر کنفرم کریں →'
                  : 'CONFIRM & WHATSAPP →'}
              </button>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
