import { useEffect } from 'react';
import { Download, MessageCircle, Search, ShoppingBag } from 'lucide-react';
import { LanguageCode, ProductCategory, StoreSettings } from '../types';
import { buildWhatsappUrl } from '../utils/storeLogic';
import { isPreviewEnvironment } from '../utils/routing';

interface GalleryNavProps {
  settings: StoreSettings;
  lang: LanguageCode;
  mode: 'gallery' | 'list' | 'product' | 'admin';
  cartCount: number;
  entered: boolean;
  onGoGallery: () => void;
  onOpenList: (cat?: ProductCategory | 'all', focusSearch?: boolean) => void;
  onOpenCart: () => void;
}

export function GalleryNav({
  settings,
  lang,
  mode,
  cartCount,
  entered,
  onGoGallery,
  onOpenList,
  onOpenCart,
}: GalleryNavProps) {
  const isUr = lang === 'ur';
  const isSolid = mode !== 'gallery';
  const showZipButton =
    typeof window !== 'undefined' &&
    isPreviewEnvironment(window.location.hostname);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenList('all', true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpenList]);

  const directWaUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    `Assalam-o-Alaikum ${settings.shopName}, I want to inquire about mobile panels and accessories.`
  );

  return (
    <header
      dir="ltr"
      className={`fixed top-0 left-0 right-0 z-30 flex items-center transition-colors duration-300 ${
        isSolid ? 'bg-[#15203A] border-b border-[rgba(246,238,220,0.15)]' : 'bg-transparent'
      } ${entered ? 'gallery-entered' : ''}`}
      style={{
        height: 'max(52px, calc(58 * var(--u)))',
        paddingLeft: 'max(16px, calc(27 * var(--u)))',
        paddingRight: 'max(16px, calc(27 * var(--u)))',
      }}
    >
      {/* Left Logo */}
      <button
        type="button"
        onClick={onGoGallery}
        className="nav-fade font-serif-gallery font-medium text-[#F6EEDC] tracking-[-0.01em] whitespace-nowrap cursor-pointer min-h-[24px] shrink-0"
        style={{
          ['--d' as string]: '430ms',
          fontSize: 'max(19px, calc(21 * var(--u)))',
          marginRight: 'max(14px, calc(36 * var(--u)))',
        }}
      >
        {settings.shopName}
      </button>

      {/* Desktop Navigation Links */}
      <nav
        aria-label="Primary navigation"
        className="hidden md:flex items-center shrink-0"
        style={{ gap: 'max(14px, calc(22 * var(--u)))' }}
      >
        {[
          {
            label: isUr ? 'گیلری' : 'Gallery',
            onClick: onGoGallery,
            active: mode === 'gallery',
          },
          {
            label: isUr ? 'تمام سامان' : 'Shop',
            onClick: () => onOpenList('all', false),
            active: mode === 'list',
          },
          {
            label: isUr ? 'ایل سی ڈیز' : 'Panels',
            onClick: () => onOpenList('panels', false),
            active: false,
          },
          {
            label: isUr ? 'کورز' : 'Covers',
            onClick: () => onOpenList('covers', false),
            active: false,
          },
          {
            label: isUr ? 'اسیسریز' : 'Accessories',
            onClick: () => onOpenList('accessories', false),
            active: false,
          },
        ].map((link, idx) => (
          <button
            key={link.label}
            type="button"
            onClick={link.onClick}
            className={`nav-fade font-serif-gallery min-h-[24px] whitespace-nowrap cursor-pointer transition-opacity duration-200 ${
              link.active
                ? 'text-[#D9A441] opacity-100'
                : 'text-[#F6EEDC] opacity-85 hover:opacity-100'
            }`}
            style={{
              ['--d' as string]: `${470 + idx * 45}ms`,
              fontSize: 'max(12px, calc(13.5 * var(--u)))',
            }}
          >
            {link.label}
          </button>
        ))}
      </nav>

      {/* Right Utility Cluster */}
      <div
        className="ml-auto flex items-center shrink-0"
        style={{ gap: 'max(10px, calc(14 * var(--u)))' }}
      >
        {/* Search Pill (desktop) */}
        <button
          type="button"
          onClick={() => onOpenList('all', true)}
          aria-label="Search catalog"
          className="nav-fade hidden md:flex items-center border border-[rgba(246,238,220,0.35)] hover:border-[#F6EEDC] rounded-full text-[rgba(246,238,220,0.65)] hover:text-[#F6EEDC] transition-colors cursor-pointer"
          style={{
            ['--d' as string]: '700ms',
            width: 'max(138px, calc(159 * var(--u)))',
            height: 'max(26px, calc(27 * var(--u)))',
            paddingLeft: 'max(10px, calc(11 * var(--u)))',
            paddingRight: 'max(6px, calc(6 * var(--u)))',
            fontSize: 'max(11px, calc(12 * var(--u)))',
          }}
        >
          <Search className="w-3 h-3 mr-1.5 shrink-0" strokeWidth={1.6} />
          <span className="truncate font-serif-gallery">
            {isUr ? 'تلاش…' : 'Search…'}
          </span>
          <kbd className="ml-auto font-mono-gallery text-[11px] leading-none border border-[rgba(246,238,220,0.18)] rounded px-1 py-0.5 text-[rgba(246,238,220,0.45)] hidden lg:inline">
            ⌘K
          </kbd>
        </button>

        {/* Preview-only Single-File InfinityFree index.html Download Button */}
        {showZipButton && (
          <a
            href="/gm-mobile-index.html?v=3"
            download="index.html"
            aria-label="Download index.html for InfinityFree"
            title="Download single-file index.html to upload directly inside InfinityFree htdocs/ (no ZIP needed)"
            className="nav-fade flex items-center gap-1.5 rounded-full bg-[#D9A441] hover:bg-[#F6EEDC] text-[#14213D] font-mono-gallery font-medium px-3 transition-colors shrink-0 whitespace-nowrap"
            style={{
              ['--d' as string]: '720ms',
              height: 'max(26px, calc(27 * var(--u)))',
              fontSize: 'max(11px, calc(10.5 * var(--u)))',
              letterSpacing: '0.05em',
            }}
          >
            <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span className="hidden sm:inline">Download index.html</span>
            <span className="sm:hidden">index.html</span>
          </a>
        )}

        {/* WhatsApp direct icon */}
        <a
          href={directWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp contact"
          className="nav-fade hidden sm:flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] transition-colors shrink-0"
          style={{
            ['--d' as string]: '770ms',
            width: 'max(28px, calc(26 * var(--u)))',
            height: 'max(28px, calc(26 * var(--u)))',
          }}
        >
          <MessageCircle className="w-[18px] h-[18px]" strokeWidth={1.6} />
        </a>

        {/* Bag Icon with Cream Badge */}
        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Order bag, ${cartCount} items`}
          className="nav-fade relative flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] transition-colors cursor-pointer shrink-0"
          style={{
            ['--d' as string]: '830ms',
            width: 'max(32px, calc(26 * var(--u)))',
            height: 'max(32px, calc(26 * var(--u)))',
          }}
        >
          <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F6EEDC] text-[#14213D] font-mono-gallery font-medium text-[11px] leading-none flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
