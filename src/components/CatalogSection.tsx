import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  LayoutGrid,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  LanguageCode,
  ProductCategory,
  ProductItem,
  StoreSettings,
} from '../types';
import { ALL_BRANDS, ALL_PANEL_TYPES } from '../data/panelCatalog';
import { filterProducts, formatMoney } from '../utils/storeLogic';
import { ProductImage } from './ProductImage';
import { GalleryRect } from './Gallery3D';

interface CatalogSectionProps {
  products: ProductItem[];
  settings: StoreSettings;
  lang: LanguageCode;
  activeCategory: ProductCategory | 'all';
  autoFocusSearch?: boolean;
  onChangeCategory: (category: ProductCategory | 'all') => void;
  onAddToCart: (product: ProductItem) => void;
  onInspectProduct: (product: ProductItem, sourceRect: GalleryRect | null) => void;
  onBackToGallery: () => void;
}

const PAGE_SIZE = 36;

export function CatalogSection({
  products,
  settings,
  lang,
  activeCategory,
  autoFocusSearch,
  onChangeCategory,
  onAddToCart,
  onInspectProduct,
  onBackToGallery,
}: CatalogSectionProps) {
  const isUr = lang === 'ur';
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('all');
  const [panelType, setPanelType] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (autoFocusSearch) {
      window.setTimeout(() => {
        searchRef.current?.focus();
      }, 120);
    }
  }, [autoFocusSearch]);

  const filtered = useMemo(
    () =>
      filterProducts(products, {
        category: activeCategory,
        brand,
        panelType,
        search,
        inStockOnly,
      }),
    [products, activeCategory, brand, panelType, search, inStockOnly]
  );

  const visibleItems = filtered.slice(0, visibleCount);
  const hasFilters =
    activeCategory !== 'all' ||
    brand !== 'all' ||
    panelType !== 'all' ||
    Boolean(search.trim()) ||
    inStockOnly;

  const resetFilters = () => {
    onChangeCategory('all');
    setBrand('all');
    setPanelType('all');
    setSearch('');
    setInStockOnly(false);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <section
      id="list"
      dir={isUr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-14 bg-[#15203A] text-[#F6EEDC] gallery-scroll transition-opacity duration-300"
      aria-label={isUr ? 'موبائل اسیسریز اور پینل لسٹ' : 'Catalog list view'}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pt-[84px] sm:pt-[98px] pb-20">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[rgba(246,238,220,0.18)]">
          <div>
            <button
              type="button"
              onClick={onBackToGallery}
              className="inline-flex items-center gap-1.5 font-mono-gallery text-[11px] uppercase tracking-[0.12em] text-[#D9A441] hover:text-[#F6EEDC] mb-2 transition-colors cursor-pointer min-h-[24px]"
            >
              <ArrowLeft className={`w-3.5 h-3.5 ${isUr ? 'rotate-180' : ''}`} />
              <span>{isUr ? '3D گیلری میں واپس جائیں' : 'Back to 3D Gallery'}</span>
            </button>
            <h1
              className="font-condensed font-semibold uppercase text-[#F6EEDC] leading-tight"
              style={{ fontSize: 'clamp(28px, 3vw, 40px)' }}
            >
              {isUr
                ? 'جی ایم موبائل — تمام پینلز اور اسیسریز'
                : 'GM MOBILE — ALL PANELS & ACCESSORIES'}
            </h1>
            <p className="mt-3 font-mono-gallery text-xs text-[rgba(246,238,220,0.62)] tabular-nums">
              {isUr
                ? `${filtered.length} آئٹمز دستیاب ہیں — تلاش کریں اور واٹس ایپ پر آرڈر کریں۔`
                : `${filtered.length} items ready — search by model, brand, or grade.`}
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-end shrink-0">
            {/* GALLERY / LIST pill toggle parity */}
            <div className="flex items-center rounded-full border border-[rgba(246,238,220,0.35)] p-[2px] gap-[2px] bg-[#101A30]/70">
              <button
                type="button"
                onClick={onBackToGallery}
                className="rounded-full font-mono-gallery uppercase text-[#F6EEDC] hover:text-[#D9A441] h-[26px] px-3 text-[11px] tracking-[0.1em] cursor-pointer transition-colors"
              >
                {isUr ? 'گیلری' : 'GALLERY'}
              </button>
              <button
                type="button"
                className="rounded-full font-mono-gallery uppercase bg-[#F6EEDC] text-[#14213D] font-medium h-[26px] px-3 text-[11px] tracking-[0.1em] cursor-pointer"
              >
                {isUr ? 'لسٹ' : 'LIST'}
              </button>
            </div>

            {/* Grid / Rate Table switch */}
            <div className="flex items-center border border-[rgba(246,238,220,0.28)] overflow-hidden">
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`h-[30px] px-2.5 flex items-center gap-1.5 font-mono-gallery text-[11px] uppercase cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#D9A441] text-[#14213D] font-medium'
                    : 'text-[#F6EEDC] hover:text-[#D9A441]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isUr ? 'کارڈز' : 'Cards'}</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'table'}
                onClick={() => setViewMode('table')}
                className={`h-[30px] px-2.5 flex items-center gap-1.5 font-mono-gallery text-[11px] uppercase cursor-pointer transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[#D9A441] text-[#14213D] font-medium'
                    : 'text-[#F6EEDC] hover:text-[#D9A441]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isUr ? 'ریٹ لسٹ' : 'Rate List'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label={isUr ? 'کیٹیگری منتخب کریں' : 'Select category'}
          className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {CATEGORY_OPTIONS.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  onChangeCategory(cat.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`shrink-0 h-[34px] px-4 font-mono-gallery text-[11px] uppercase tracking-[0.08em] border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#D9A441] text-[#14213D] border-[#D9A441] font-medium'
                    : 'border-[rgba(246,238,220,0.3)] text-[#F6EEDC] hover:border-[#F6EEDC]'
                }`}
              >
                {isUr ? cat.labelUr : cat.labelEn}
              </button>
            );
          })}
        </div>

        {/* Search & Filter Row */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search
              className={`w-4 h-4 text-[rgba(246,238,220,0.5)] absolute top-1/2 -translate-y-1/2 ${
                isUr ? 'right-3' : 'left-3'
              }`}
            />
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={
                isUr
                  ? 'ماڈل تلاش کریں (مثلاً iPhone 15, A55, Camon 40)...'
                  : 'Search model, brand, or grade (e.g. iPhone 15, A55)...'
              }
              className={`w-full h-[40px] bg-[#101A30] border border-[rgba(246,238,220,0.28)] focus:border-[#D9A441] text-[#F6EEDC] placeholder:text-[rgba(246,238,220,0.45)] text-sm outline-none ${
                isUr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label={isUr ? 'برانڈ' : 'Brand'}
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full h-[40px] bg-[#101A30] border border-[rgba(246,238,220,0.28)] focus:border-[#D9A441] text-[#F6EEDC] text-sm px-3 outline-none"
            >
              <option value="all">
                {isUr ? 'تمام کمپنیاں (All Brands)' : 'All Brands'}
              </option>
              {ALL_BRANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label={isUr ? 'پینل کوالٹی' : 'Quality Grade'}
              value={panelType}
              onChange={(e) => {
                setPanelType(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full h-[40px] bg-[#101A30] border border-[rgba(246,238,220,0.28)] focus:border-[#D9A441] text-[#F6EEDC] text-sm px-3 outline-none"
            >
              <option value="all">{isUr ? 'تمام کوالٹی' : 'All Grades'}</option>
              {ALL_PANEL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-[rgba(246,238,220,0.8)] cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="accent-[#D9A441] w-4 h-4"
              />
              <span>{isUr ? 'صرف دستیاب' : 'In Stock'}</span>
            </label>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                aria-label="Reset filters"
                className="inline-flex items-center gap-1 font-mono-gallery text-[11px] text-[#D9A441] hover:text-[#F6EEDC] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isUr ? 'صاف' : 'Clear'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="mt-16 text-center py-16 border border-[rgba(246,238,220,0.16)] bg-[#101A30]/50">
            <SlidersHorizontal className="w-8 h-8 text-[#D9A441] mx-auto mb-3 opacity-80" />
            <p className="font-serif-gallery text-lg text-[#F6EEDC]">
              {isUr ? 'کوئی آئٹم نہیں ملا' : 'No matching items found'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 h-[38px] px-5 bg-[#F6EEDC] text-[#14213D] font-condensed uppercase tracking-[0.1em] text-sm cursor-pointer"
            >
              {isUr ? 'فلٹرز صاف کریں' : 'Reset Filters'}
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* Gold-Matted Gallery Cards Grid (2-col mobile, 3-col tablet, 4-col desktop) */
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 sm:gap-x-7 gap-y-10">
            {visibleItems.map((item) => (
              <article key={item.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={(e) => {
                    const thumb = e.currentTarget.getBoundingClientRect();
                    onInspectProduct(item, {
                      left: thumb.left,
                      top: thumb.top,
                      width: thumb.width,
                      height: thumb.height,
                    });
                  }}
                  aria-label={`View details for ${item.title}`}
                  className="w-full aspect-[3/4] bg-[#101A30] overflow-hidden relative cursor-pointer transition-transform duration-300 ease-out group-hover:-translate-y-1"
                  style={{
                    boxShadow:
                      '0 0 0 5px #C9A24A, 0 12px 30px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.category}
                    className="w-full h-full object-cover"
                  />
                  {!item.inStock && (
                    <span className="absolute top-2 left-2 bg-[#14213D]/90 border border-[rgba(246,238,220,0.3)] text-[#F6EEDC] font-mono-gallery text-[11px] uppercase px-2 py-0.5">
                      {isUr ? 'ختم' : 'Sold Out'}
                    </span>
                  )}
                </button>

                <div className="pt-4 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 font-mono-gallery text-[11px] text-[rgba(246,238,220,0.6)]">
                    <bdi dir="ltr">{item.brand}</bdi>
                    {item.panelType && (
                      <>
                        <span>·</span>
                        <bdi dir="ltr">{item.panelType}</bdi>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectProduct(item, null)}
                    className="mt-1 text-start font-serif-gallery font-medium text-[15px] text-[#F6EEDC] hover:text-[#D9A441] transition-colors line-clamp-2 cursor-pointer"
                  >
                    <bdi dir="ltr">{item.title}</bdi>
                  </button>

                  <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                    <span className="font-mono-gallery text-xs text-[#D9A441] font-medium tabular-nums">
                      <bdi dir="ltr">
                        {item.price > 0
                          ? formatMoney(item.price, settings.currency)
                          : isUr
                          ? 'واٹس ایپ ریٹ'
                          : 'Ask Rate'}
                      </bdi>
                    </span>

                    <button
                      type="button"
                      onClick={() => onAddToCart(item)}
                      disabled={!item.inStock}
                      className="inline-flex items-center gap-1 h-[30px] px-2.5 bg-[#F6EEDC] hover:bg-[#E9DCC0] disabled:opacity-40 text-[#14213D] font-condensed uppercase tracking-[0.06em] text-xs font-medium cursor-pointer transition-colors shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isUr ? 'بیگ' : 'Add'}</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          /* Midnight-Navy Rate List Table */
          <div className="mt-6 overflow-x-auto border border-[rgba(246,238,220,0.2)] bg-[#101A30]/75">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[rgba(246,238,220,0.2)] font-mono-gallery text-[11px] uppercase tracking-[0.1em] text-[rgba(246,238,220,0.65)]">
                  <th className="py-3 px-4 text-start">{isUr ? 'ماڈل' : 'Model'}</th>
                  <th className="py-3 px-3 text-start">{isUr ? 'برانڈ' : 'Brand'}</th>
                  <th className="py-3 px-3 text-start">{isUr ? 'کوالٹی' : 'Grade'}</th>
                  <th className="py-3 px-3 text-end">{isUr ? 'ریٹ' : 'Price'}</th>
                  <th className="py-3 px-4 text-end">{isUr ? 'عمل' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(246,238,220,0.12)]">
                {visibleItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[#1B2A4A]/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onInspectProduct(item, null)}
                        className="font-serif-gallery text-[#F6EEDC] hover:text-[#D9A441] text-start cursor-pointer"
                      >
                        <bdi dir="ltr">{item.title}</bdi>
                      </button>
                    </td>
                    <td className="py-3 px-3 font-mono-gallery text-xs text-[rgba(246,238,220,0.72)]">
                      <bdi dir="ltr">{item.brand}</bdi>
                    </td>
                    <td className="py-3 px-3 font-mono-gallery text-xs text-[rgba(246,238,220,0.72)]">
                      <bdi dir="ltr">{item.panelType || '—'}</bdi>
                    </td>
                    <td className="py-3 px-3 text-end font-mono-gallery text-xs text-[#D9A441] tabular-nums whitespace-nowrap">
                      <bdi dir="ltr">
                        {item.price > 0
                          ? formatMoney(item.price, settings.currency)
                          : 'Ask Rate'}
                      </bdi>
                    </td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        disabled={!item.inStock}
                        onClick={() => onAddToCart(item)}
                        className="h-[30px] px-3 bg-[#F6EEDC] hover:bg-[#E9DCC0] disabled:opacity-40 text-[#14213D] font-condensed uppercase text-xs font-medium tracking-[0.06em] cursor-pointer"
                      >
                        {isUr ? 'شامل کریں' : 'Add'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="mt-12 flex flex-col items-center gap-4">
            <p className="font-mono-gallery text-xs text-[rgba(246,238,220,0.62)] tabular-nums">
              {isUr
                ? `${visibleItems.length} از ${filtered.length} آئٹمز`
                : `Showing ${visibleItems.length} of ${filtered.length} items`}
            </p>
            {visibleCount < filtered.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="h-[44px] px-8 border border-[#F6EEDC] hover:bg-[#F6EEDC] hover:text-[#14213D] font-condensed uppercase tracking-[0.12em] text-sm transition-colors cursor-pointer"
              >
                {isUr ? 'مزید آئٹمز دکھائیں' : 'Load More Items'}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
