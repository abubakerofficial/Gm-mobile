import {
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Speaker,
  Wrench,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../data/panelCatalog';
import { LanguageCode, ProductCategory, StoreSettings } from '../types';
import { buildWhatsappUrl } from '../utils/storeLogic';

interface HeroSectionProps {
  settings: StoreSettings;
  lang: LanguageCode;
  categoryCounts: Record<ProductCategory, number>;
  onSelectCategory: (cat: ProductCategory | 'all') => void;
  onToggleLang: () => void;
}

export function HeroSection({
  settings,
  lang,
  categoryCounts,
  onSelectCategory,
  onToggleLang,
}: HeroSectionProps) {
  const isUr = lang === 'ur';
  const directWaUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    `Assalam-o-Alaikum ${settings.shopName}, I want to inquire about mobile panels and accessories.`
  );

  const quickCategories: Array<{
    id: ProductCategory;
    title: string;
    subtitle: string;
    icon: typeof Smartphone;
  }> = [
    {
      id: 'panels',
      title: isUr ? 'ایل سی ڈی / پینلز' : 'LCD / OLED Panels',
      subtitle: isUr
        ? `${categoryCounts.panels} ماڈلز · ZY · GX · DD · ZOXO`
        : `${categoryCounts.panels} models · ZY · GX · DD · ZOXO`,
      icon: Smartphone,
    },
    {
      id: 'accessories',
      title: isUr ? 'موبائل اسیسریز' : 'Mobile Accessories',
      subtitle: isUr
        ? `${categoryCounts.accessories} آئٹمز · ایئر بڈز اور گلاس`
        : `${categoryCounts.accessories} items · Earbuds & glass`,
      icon: Wrench,
    },
    {
      id: 'covers',
      title: isUr ? 'موبائل کورز' : 'Covers & Cases',
      subtitle: isUr
        ? `${categoryCounts.covers} آئٹمز · سلیکون اور ہارڈ کیس`
        : `${categoryCounts.covers} items · Silicone & hard cases`,
      icon: ShieldCheck,
    },
    {
      id: 'speakers-mics',
      title: isUr ? 'اسپیکر اور مائیک' : 'Speakers & Mics',
      subtitle: isUr
        ? `${categoryCounts['speakers-mics']} آئٹمز · رنگر اور ایئرپیس`
        : `${categoryCounts['speakers-mics']} items · Ringer & earpiece`,
      icon: Speaker,
    },
  ];

  return (
    <section className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-10 lg:pt-12 lg:pb-14">
        {/* Language switch kept cleanly inside hero toolbar, never in top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500">
            <span>{settings.city}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{isUr ? 'ہول سیل اور ریٹیل' : 'Wholesale & Retail'}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{isUr ? 'واٹس ایپ آرڈر' : 'WhatsApp Ordering'}</span>
          </div>
          <button
            type="button"
            onClick={onToggleLang}
            className="text-xs font-semibold text-slate-700 border border-slate-200 bg-slate-50 hover:bg-slate-100 rounded-md px-3 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isUr ? 'Switch to English' : 'اردو میں دیکھیں'}
          </button>
        </div>

        {/* 2-Column balanced hero split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.2]"
              style={{ textWrap: 'balance' }}
            >
              {isUr ? 'جی ایم موبائل' : settings.shopName}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              {isUr ? (
                <>
                  تمام برانڈز کے اوریجنل{' '}
                  <bdi dir="ltr">LCD</bdi>، <bdi dir="ltr">OLED</bdi> اور{' '}
                  <bdi dir="ltr">INCELL</bdi> پینلز، موبائل کورز، اسپیکر، مائیک
                  اور چارجر — سیدھا واٹس ایپ پر آرڈر کریں۔
                </>
              ) : (
                'Complete catalog of iPhone, Samsung, Vivo, OPPO, Xiaomi, Infinix & Tecno OLED, INCELL & LCD panels plus covers, speakers, mics, and chargers.'
              )}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectCategory('panels')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isUr ? 'ایل سی ڈی پینل لسٹ' : 'Browse LCD Panels'}</span>
                <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </button>
              <a
                href={directWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                <span>{isUr ? 'واٹس ایپ رابطہ' : 'Chat on WhatsApp'}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-hidden rounded-xl bg-slate-100 border border-slate-200 min-h-[240px] lg:min-h-[380px]">
            <img
              src={IMAGE_ASSETS.hero}
              alt="GM Mobile replacement display panels, protective phone covers, chargers and internal speaker modules"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Full-width 4-column category jump strip below the hero split */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="group text-start bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl p-5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3">
                  <Icon className="w-5 h-5 text-emerald-700 shrink-0" />
                  <ArrowRight
                    className={`w-4 h-4 text-slate-400 group-hover:text-slate-900 transition-transform shrink-0 ${
                      isUr ? 'rotate-180 group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'
                    }`}
                  />
                </div>
                <p className="mt-3 text-base font-semibold text-slate-900">
                  {cat.title}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {cat.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
