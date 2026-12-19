import { useEffect } from 'react';
import { MessageCircle, Search, ShoppingBag, User } from 'lucide-react';
import { LanguageCode, ProductCategory, StoreSettings } from '../types';
import { buildWhatsappUrl } from '../utils/storeLogic';

interface GalleryNavProps {
  settings: StoreSettings;
  lang: LanguageCode;
  mode: 'gallery' | 'list' | 'product' | 'admin';
  cartCount: number;
  entered: boolean;
  onGoGallery: () => void;
  onOpenList: (cat?: ProductCategory | 'all', focusSearch?: boolean) => void;
  onOpenAdmin: () => void;
  onOpenCart: () => void;
  onToggleLang: () => void;
}

export function GalleryNav({
  settings,
  lang,
  mode,
  cartCount,
  entered,
  onGoGallery,
  onOpenList,
  onOpenAdmin,
  onOpenCart,
  onToggleLang,
}: GalleryNavProps) {
  const isUr = lang === 'ur';
  const isSolid = mode !== 'gallery';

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
          {
            label: isUr ? 'ایڈمن' : 'Admin',
            onClick: onOpenAdmin,
            active: mode === 'admin',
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

        {/* Language Toggle Pill */}
        <button
          type="button"
          onClick={onToggleLang}
          aria-label={isUr ? 'Switch to English' : 'اردو میں دیکھیں'}
          className="nav-fade font-mono-gallery uppercase border border-[rgba(246,238,220,0.35)] hover:border-[#F6EEDC] text-[#F6EEDC] rounded-full px-2.5 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          style={{
            ['--d' as string]: '740ms',
            height: 'max(26px, calc(27 * var(--u)))',
            fontSize: 'max(11px, calc(10.5 * var(--u)))',
            letterSpacing: '0.08em',
          }}
        >
          {isUr ? 'EN' : 'اردو'}
        </button>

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

        {/* Admin Account Icon */}
        <button
          type="button"
          onClick={onOpenAdmin}
          aria-label={isUr ? 'ایڈمن پینل' : 'Admin Panel'}
          className="nav-fade flex items-center justify-center text-[#F6EEDC] hover:text-[#D9A441] transition-colors cursor-pointer shrink-0"
          style={{
            ['--d' as string]: '800ms',
            width: 'max(28px, calc(26 * var(--u)))',
            height: 'max(28px, calc(26 * var(--u)))',
          }}
        >
          <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
        </button>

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
