import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { LanguageCode, ProductCategory } from '../types';

interface HeaderProps {
  shopName: string;
  lang: LanguageCode;
  activeView: 'store' | 'admin';
  cartCount: number;
  onNavigateCategory: (cat: ProductCategory | 'all') => void;
  onOpenAdmin: () => void;
  onOpenStore: () => void;
  onOpenCart: () => void;
}

export function Header({
  shopName,
  lang,
  activeView,
  cartCount,
  onNavigateCategory,
  onOpenAdmin,
  onOpenStore,
  onOpenCart,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isUr = lang === 'ur';

  const navLinks = [
    {
      key: 'panels',
      label: isUr ? 'ایل سی ڈیز' : 'LCD Panels',
      onClick: () => {
        onOpenStore();
        onNavigateCategory('panels');
      },
    },
    {
      key: 'accessories',
      label: isUr ? 'اسیسریز' : 'Accessories',
      onClick: () => {
        onOpenStore();
        onNavigateCategory('accessories');
      },
    },
    {
      key: 'covers',
      label: isUr ? 'کورز' : 'Covers',
      onClick: () => {
        onOpenStore();
        onNavigateCategory('covers');
      },
    },
    {
      key: 'speakers-mics',
      label: isUr ? 'اسپیکر مائیک' : 'Speakers',
      onClick: () => {
        onOpenStore();
        onNavigateCategory('speakers-mics');
      },
    },
    {
      key: 'admin',
      label: isUr ? 'ایڈمن پینل' : 'Admin',
      onClick: onOpenAdmin,
      isActive: activeView === 'admin',
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          dir="ltr"
          onClick={() => {
            onOpenStore();
            onNavigateCategory('all');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-emerald-700 transition-colors cursor-pointer"
        >
          {shopName}
        </button>

        {/* Zone 2: 5 clean single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navLinks.map((link) => (
            <button
              key={link.key}
              type="button"
              onClick={link.onClick}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                link.isActive
                  ? 'border-emerald-700 text-slate-900 font-semibold'
                  : 'border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={isUr ? `آرڈر بیگ، ${cartCount} آئٹمز` : `Open order bag, ${cartCount} items`}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>{isUr ? 'آرڈر بیگ' : 'Order Bag'}</span>
            {cartCount > 0 && (
              <bdi dir="ltr" className="tabular-nums font-semibold">
                ({cartCount})
              </bdi>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Compact mobile nav drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
        >
          {navLinks.map((link) => (
            <button
              key={link.key}
              type="button"
              onClick={() => {
                link.onClick();
                setMenuOpen(false);
              }}
              className="w-full text-start px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              {link.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
