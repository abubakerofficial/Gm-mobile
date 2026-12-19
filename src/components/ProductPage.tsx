import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Box,
  MessageCircle,
  Minus,
  Plus,
} from 'lucide-react';
import {
  LanguageCode,
  ProductItem,
  StoreSettings,
} from '../types';
import { buildWhatsappUrl, formatMoney } from '../utils/storeLogic';
import { GalleryRect } from './Gallery3D';
import { ProductImage } from './ProductImage';

interface ProductPageProps {
  product: ProductItem | null;
  sourceRect: GalleryRect | null;
  allProducts: ProductItem[];
  settings: StoreSettings;
  lang: LanguageCode;
  onCloseToGallery: () => void;
  onCloseToList: () => void;
  onSelectRelated: (item: ProductItem, rect: GalleryRect | null) => void;
  onAddToBag: (product: ProductItem, quantity: number, variantLabel: string) => void;
}

const PACK_OPTIONS = [
  { id: '1pc', label: 'Single Unit (1 pc)', mult: 1 },
  { id: '3pc', label: 'Shop Pack (3 pcs)', mult: 3 },
  { id: '5pc', label: 'Wholesale (5 pcs)', mult: 5 },
];

const WARRANTY_OPTIONS = [
  'Check Before Paste',
  '7-Day Testing Warranty',
];

const FRAME_PACK_OPTIONS = [
  { id: 'unframed', label: 'Panel / Item Only', ring: 'transparent', width: '0px' },
  { id: 'classic', label: 'Protective Box', ring: '#C99A63', width: '4px' },
  { id: 'framed', label: 'With Frame Kit', ring: '#1d1b24', width: '5px' },
];

export function ProductPage({
  product,
  sourceRect: _sourceRect,
  allProducts,
  settings,
  lang,
  onCloseToGallery,
  onCloseToList,
  onSelectRelated,
  onAddToBag,
}: ProductPageProps) {
  const isUr = lang === 'ur';
  const scrollRef = useRef<HTMLElement>(null);

  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedPack, setSelectedPack] = useState(PACK_OPTIONS[0].id);
  const [selectedWarranty, setSelectedWarranty] = useState(WARRANTY_OPTIONS[0]);
  const [selectedFrame, setSelectedFrame] = useState(FRAME_PACK_OPTIONS[0].id);
  const [qty, setQty] = useState(1);
  const [openAcc, setOpenAcc] = useState<string | null>('specs');
  const [saved, setSaved] = useState(false);

  const gradeOptions = useMemo(() => {
    if (!product) return ['Standard Grade'];
    const base = product.panelType || 'Original Quality';
    const extras =
      product.category === 'panels'
        ? ['ZY / Standard', 'OLED Soft', 'INCELL']
        : ['Original Quality', 'OEM Grade A'];
    return Array.from(new Set([base, ...extras])).slice(0, 3);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    setQty(1);
    setSaved(false);
    setSelectedGrade(product.panelType || 'Original Quality');
    setSelectedPack(PACK_OPTIONS[0].id);
    setSelectedWarranty(WARRANTY_OPTIONS[0]);
    setSelectedFrame(FRAME_PACK_OPTIONS[0].id);
    setOpenAcc('specs');
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [product]);

  const related = useMemo(() => {
    if (!product) return [];
    const pool = allProducts.filter((p) => !p.hidden);
    const idx = pool.findIndex((p) => p.id === product.id);
    if (idx < 0) return pool.slice(0, 4);
    const out: ProductItem[] = [];
    for (let i = 0; i < 4; i += 1) {
      const next = pool[(idx + i) % pool.length];
      if (next && !out.some((x) => x.id === next.id)) out.push(next);
    }
    return out;
  }, [allProducts, product]);

  if (!product) return null;

  const packObj = PACK_OPTIONS.find((p) => p.id === selectedPack) || PACK_OPTIONS[0];
  const frameObj =
    FRAME_PACK_OPTIONS.find((f) => f.id === selectedFrame) || FRAME_PACK_OPTIONS[0];
  const unitPrice = product.price;
  const priceText =
    unitPrice > 0
      ? formatMoney(unitPrice, settings.currency)
      : isUr
      ? 'واٹس ایپ پر ریٹ'
      : 'Rate on WhatsApp';

  const variantLabel = `${selectedGrade} · ${packObj.label} · ${frameObj.label}`;
  const directWaUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    `Assalam-o-Alaikum ${settings.shopName}, I want to order:\n*${product.title}*\nOptions: ${variantLabel}\nQty: ${qty}${
      unitPrice > 0 ? `\nRate: ${formatMoney(unitPrice, settings.currency)} each` : ''
    }`
  );

  return (
    <section
      ref={scrollRef}
      id="page"
      dir={isUr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-15 bg-[#15203A] text-[#F6EEDC] gallery-scroll transition-opacity duration-300"
      aria-label={product.title}
    >
      {/* Top breadcrumb actions */}
      <div
        className="max-w-[1380px] mx-auto px-5 md:px-10 flex items-center justify-between gap-4"
        style={{ paddingTop: 'max(68px, calc(76 * var(--w)))' }}
      >
        <div className="flex items-center gap-4 text-xs font-mono-gallery uppercase tracking-[0.12em]">
          <button
            type="button"
            onClick={onCloseToGallery}
            className="inline-flex items-center gap-1.5 text-[rgba(246,238,220,0.72)] hover:text-[#D9A441] transition-colors cursor-pointer min-h-[28px]"
          >
            <ArrowLeft className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
            <span>{isUr ? 'گیلری' : 'Gallery'}</span>
          </button>
          <span className="text-[rgba(246,238,220,0.3)]">/</span>
          <button
            type="button"
            onClick={onCloseToList}
            className="text-[rgba(246,238,220,0.72)] hover:text-[#D9A441] transition-colors cursor-pointer min-h-[28px]"
          >
            {isUr ? 'تمام آئٹمز' : 'All Products'}
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="max-w-[1380px] mx-auto px-5 md:px-10 pt-6 pb-14 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Sticky Framed Product Image */}
        <div className="md:col-span-5 md:sticky md:top-[96px] flex flex-col items-center">
          <div
            key={product.id}
            className="w-full max-w-[380px] aspect-[3/4] relative bg-[#101A30] overflow-hidden product-frame-enter"
            style={{
              boxShadow:
                '0 0 0 9px #C9A24A, 0 24px 60px rgba(0, 0, 0, 0.45)',
            }}
          >
            <ProductImage
              key={`hero-${product.id}`}
              src={product.imageUrl}
              alt={product.title}
              category={product.category}
              eager
              className="w-full h-full object-cover"
            />
          </div>

          <div className="w-full max-w-[380px] mt-8 flex items-center justify-between text-[rgba(246,238,220,0.78)] font-mono-gallery text-xs product-details-enter">
            <span className="tracking-[0.08em]">
              {product.sku || 'GM-ITEM'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Box className="w-4 h-4 text-[#D9A441]" strokeWidth={1.6} />
              <span>{product.supplierList || product.brand}</span>
            </span>
            <button
              type="button"
              onClick={() => setSaved((s) => !s)}
              aria-label="Bookmark item"
              className="p-1 text-[#F6EEDC] hover:text-[#D9A441] transition-colors cursor-pointer"
            >
              <Bookmark
                className="w-4 h-4"
                fill={saved ? '#D9A441' : 'none'}
                stroke={saved ? '#D9A441' : 'currentColor'}
                strokeWidth={1.6}
              />
            </button>
          </div>
        </div>

        {/* Right Details Column */}
        <div
          key={`details-${product.id}`}
          className="md:col-span-7 product-details-enter"
        >
          <h1
            className="font-condensed font-semibold uppercase text-[#F6EEDC] leading-none"
            style={{ fontSize: 'clamp(34px, 3.6vw, 48px)' }}
          >
            <bdi dir="ltr">{product.title}</bdi>
          </h1>

          <p className="mt-2 font-serif-gallery italic text-lg text-[#D9A441]">
            <bdi dir="ltr">
              {product.brand}
              {product.panelType ? ` · ${product.panelType}` : ''}
            </bdi>
          </p>

          <p className="mt-4 text-[15px] leading-relaxed text-[rgba(246,238,220,0.72)] max-w-[560px]">
            <bdi dir="ltr">
              {product.description ||
                `${product.brand} ${product.title} — carefully tested mobile replacement part ready for wholesale and retail dispatch.`}
            </bdi>
          </p>

          <div className="mt-5 flex flex-wrap items-baseline gap-4">
            <span className="font-mono-gallery text-xl font-medium text-[#F6EEDC] tabular-nums">
              <bdi dir="ltr">{priceText}</bdi>
            </span>
            {product.wholesalePrice && product.wholesalePrice > 0 && (
              <span className="font-mono-gallery text-xs text-[#D9A441] tabular-nums">
                {isUr ? 'ہول سیل ریٹ:' : 'Wholesale:'}{' '}
                <bdi dir="ltr">
                  {formatMoney(product.wholesalePrice, settings.currency)}
                </bdi>
              </span>
            )}
            <span className="font-mono-gallery text-xs uppercase tracking-[0.08em] text-[rgba(246,238,220,0.65)]">
              {product.inStock
                ? isUr
                  ? 'اسٹاک میں دستیاب'
                  : 'In Stock'
                : isUr
                ? 'آؤٹ آف اسٹاک'
                : 'Out of Stock'}
            </span>
          </div>

          <p className="mt-2 font-mono-gallery text-[11px] text-[rgba(246,238,220,0.55)]">
            {isUr
              ? 'ڈیلیوری چارجز چیک آؤٹ پر شامل ہوں گے۔ حتمی ریٹ ایڈمن پینل سے تبدیل کیا جا سکتا ہے۔'
              : 'Prices ready to update anytime from Admin Panel. Delivery calculated at checkout.'}
          </p>

          {/* Option Chips */}
          <div className="mt-7 space-y-5">
            {/* Quality / Grade */}
            <div>
              <p className="font-mono-gallery text-[11px] uppercase tracking-[0.1em] mb-2.5">
                <span className="text-[#F6EEDC]">
                  {isUr ? 'کوالٹی:' : 'Quality:'}
                </span>{' '}
                <span className="text-[rgba(246,238,220,0.6)]">{selectedGrade}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {gradeOptions.map((opt) => {
                  const active = selectedGrade === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedGrade(opt)}
                      className={`font-mono-gallery text-[11px] min-h-[34px] px-3.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#D9A441] text-[#14213D] border-[#D9A441] font-medium'
                          : 'border-[rgba(246,238,220,0.35)] text-[#F6EEDC] hover:border-[#F6EEDC]'
                      }`}
                    >
                      <bdi dir="ltr">{opt}</bdi>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pack Size */}
            <div>
              <p className="font-mono-gallery text-[11px] uppercase tracking-[0.1em] mb-2.5">
                <span className="text-[#F6EEDC]">
                  {isUr ? 'پیک:' : 'Pack:'}
                </span>{' '}
                <span className="text-[rgba(246,238,220,0.6)]">{packObj.label}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {PACK_OPTIONS.map((opt) => {
                  const active = selectedPack === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedPack(opt.id);
                        setQty(opt.mult);
                      }}
                      className={`font-mono-gallery text-[11px] min-h-[34px] px-3.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#D9A441] text-[#14213D] border-[#D9A441] font-medium'
                          : 'border-[rgba(246,238,220,0.35)] text-[#F6EEDC] hover:border-[#F6EEDC]'
                      }`}
                    >
                      <bdi dir="ltr">{opt.label}</bdi>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Warranty */}
            <div>
              <p className="font-mono-gallery text-[11px] uppercase tracking-[0.1em] mb-2.5">
                <span className="text-[#F6EEDC]">
                  {isUr ? 'وارنٹی:' : 'Warranty:'}
                </span>{' '}
                <span className="text-[rgba(246,238,220,0.6)]">{selectedWarranty}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {WARRANTY_OPTIONS.map((opt) => {
                  const active = selectedWarranty === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedWarranty(opt)}
                      className={`font-mono-gallery text-[11px] min-h-[34px] px-3.5 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#D9A441] text-[#14213D] border-[#D9A441] font-medium'
                          : 'border-[rgba(246,238,220,0.35)] text-[#F6EEDC] hover:border-[#F6EEDC]'
                      }`}
                    >
                      <bdi dir="ltr">{opt}</bdi>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Frame / Packing Thumbnail Chips */}
            <div>
              <p className="font-mono-gallery text-[11px] uppercase tracking-[0.1em] mb-2.5">
                <span className="text-[#F6EEDC]">
                  {isUr ? 'پیکنگ:' : 'Packing:'}
                </span>{' '}
                <span className="text-[rgba(246,238,220,0.6)]">{frameObj.label}</span>
              </p>
              <div className="grid grid-cols-3 gap-3 max-w-[400px]">
                {FRAME_PACK_OPTIONS.map((opt) => {
                  const active = selectedFrame === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedFrame(opt.id)}
                      className={`flex flex-col items-center justify-center p-3 border transition-colors cursor-pointer min-h-[112px] ${
                        active
                          ? 'border-[#D9A441] bg-[#D9A441]/15'
                          : 'border-[rgba(246,238,220,0.18)] bg-[rgba(246,238,220,0.06)] hover:border-[rgba(246,238,220,0.45)]'
                      }`}
                    >
                      <div
                        className="w-10 h-14 overflow-hidden bg-[#101A30]"
                        style={{
                          boxShadow:
                            opt.width !== '0px'
                              ? `0 0 0 ${opt.width} ${opt.ring}`
                              : 'none',
                        }}
                      >
                        <ProductImage
                          key={`thumb-${product.id}-${opt.id}`}
                          src={product.imageUrl}
                          alt={opt.label}
                          category={product.category}
                          eager
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="mt-2.5 font-mono-gallery text-[11px] text-[#F6EEDC] text-center leading-tight">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Buy Row */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch gap-3 max-w-[560px]">
            <div className="h-[50px] sm:w-[110px] border border-[rgba(246,238,220,0.35)] flex items-center justify-between px-3 font-mono-gallery text-sm shrink-0">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-7 h-7 flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(99, q + 1))}
                className="w-7 h-7 flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onAddToBag(product, qty, variantLabel)}
              className="flex-1 h-[50px] bg-[#F6EEDC] hover:bg-[#E9DCC0] text-[#14213D] font-condensed font-medium uppercase tracking-[0.12em] text-base transition-colors cursor-pointer"
            >
              {isUr ? 'آرڈر بیگ میں شامل کریں' : 'ADD TO BAG'}
            </button>
          </div>

          {/* Direct WhatsApp Shortcut */}
          <div className="mt-3 max-w-[560px]">
            <a
              href={directWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-[46px] w-full border border-[rgba(217,164,65,0.65)] hover:bg-[#D9A441]/15 text-[#D9A441] font-mono-gallery text-xs uppercase tracking-[0.1em] flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {isUr ? 'سیدھا واٹس ایپ پر آرڈر کریں' : 'ORDER DIRECT ON WHATSAPP'}
              </span>
            </a>
          </div>

          {/* Accordions */}
          <div className="mt-9 max-w-[560px] border-t border-[rgba(246,238,220,0.3)]">
            {[
              {
                id: 'specs',
                title: isUr ? 'کوالٹی اور تفصیلات' : 'Quality & Specs',
                body: isUr
                  ? 'تمام LCD، OLED اور INCELL پینلز بھیجنے سے پہلے کلر اور ٹچ چیک کیے جاتے ہیں۔ فٹنگ یا پیسٹنگ سے پہلے پینل کی ٹیسٹنگ لازمی کریں۔'
                  : 'All LCD, OLED, and INCELL display assemblies are pre-inspected for color brightness, touch responsiveness, and flex connector integrity before dispatch.',
              },
              {
                id: 'delivery',
                title: isUr ? 'ڈیلیوری معلومات' : 'Delivery Info',
                body: isUr
                  ? 'پاکستان بھر میں محفوظ فوم پیکنگ کے ساتھ ترسیل۔ لاہور میں سیم ڈے، دیگر شہروں میں 2 سے 4 ورکنگ ڈیز۔'
                  : `Ships from ${settings.city} in protective foam boxes within 24 hours. Wholesale bulk orders available daily via WhatsApp confirmation.`,
              },
              {
                id: 'returns',
                title: isUr ? 'وارنٹی اور واپسی کی پالیسی' : 'Returns & Warranty',
                body: isUr
                  ? 'چیکنگ وارنٹی صرف اسٹیکر لگے اور بغیر پیسٹ کیے پینلز پر لاگو ہے۔ ٹوٹے ہوئے یا پیسٹ کیے گئے یونٹس قابلِ واپسی نہیں ہوں گے۔'
                  : 'Checking warranty applies to unglued units with intact QC seals. Damaged or pasted panels are not eligible for return.',
              },
            ].map((row) => {
              const isOpen = openAcc === row.id;
              return (
                <div
                  key={row.id}
                  className="border-b border-[rgba(246,238,220,0.3)]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenAcc(isOpen ? null : row.id)}
                    className="w-full min-h-[46px] flex items-center justify-between text-start font-serif-gallery text-[15px] text-[#F6EEDC] hover:text-[#D9A441] transition-colors cursor-pointer"
                  >
                    <span>{row.title}</span>
                    <span
                      className="font-mono-gallery text-lg transition-transform duration-300"
                      style={{
                        transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                      }}
                    >
                      +
                    </span>
                  </button>
                  <div className="accordion-body" data-open={isOpen}>
                    <div className="accordion-inner">
                      <p className="pb-4 text-sm leading-relaxed text-[rgba(246,238,220,0.68)]">
                        {row.body}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Get the Collection Band */}
      <div className="bg-[#1A2846] border-t border-[rgba(246,238,220,0.12)] py-12 md:py-16">
        <div className="max-w-[1380px] mx-auto px-5 md:px-10">
          <h2
            className="font-condensed font-semibold uppercase text-[#F6EEDC] mb-8"
            style={{ fontSize: 'clamp(28px, 2.8vw, 38px)' }}
          >
            {isUr ? 'مزید نمایاں کلیکشن' : 'GET THE COLLECTION'}
          </h2>

          <div className="flex md:grid md:grid-cols-4 gap-6 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget
                    .querySelector('[data-thumb]')
                    ?.getBoundingClientRect();
                  onSelectRelated(
                    item,
                    rect
                      ? {
                          left: rect.left,
                          top: rect.top,
                          width: rect.width,
                          height: rect.height,
                        }
                      : null
                  );
                }}
                className="group text-start shrink-0 w-[168px] md:w-auto snap-start cursor-pointer"
              >
                <div
                  data-thumb
                  className="aspect-[3/4] w-full bg-[#101A30] overflow-hidden transition-transform duration-300 ease-out group-hover:-translate-y-1"
                  style={{ boxShadow: '0 0 0 6px #C9A24A' }}
                >
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-4 font-serif-gallery font-medium text-sm text-[#F6EEDC] line-clamp-1">
                  <bdi dir="ltr">{item.title}</bdi>
                </p>
                <p className="font-serif-gallery italic text-xs text-[rgba(246,238,220,0.65)] mt-0.5">
                  <bdi dir="ltr">{item.brand}</bdi>
                </p>
                <p className="font-mono-gallery text-xs text-[#D9A441] mt-1 tabular-nums">
                  <bdi dir="ltr">
                    {item.price > 0
                      ? formatMoney(item.price, settings.currency)
                      : 'Ask Rate'}
                  </bdi>
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
