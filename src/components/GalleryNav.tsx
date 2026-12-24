import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive, MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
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
  const showDownloadButton =
    typeof window !== 'undefined' &&
    isPreviewEnvironment(window.location.hostname);

  const [dlOpen, setDlOpen] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<'zip' | 'html' | null>(null);
  const [dlMessage, setDlMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'zip' | 'html' | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const zipPath = '/gm-mobile-htdocs.zip';
  const htmlPath = '/gm-mobile-index.html';

  const triggerBlobDownload = async (
    key: 'zip' | 'html',
    url: string,
    filename: string
  ) => {
    setDownloadingKey(key);
    setDlMessage(null);
    try {
      const res = await fetch(`${url}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arrayBuf = await res.arrayBuffer();
      // Force octet-stream so mobile Safari downloads instead of opening inline HTML
      const blob = new Blob([arrayBuf], { type: 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      setDlMessage(`Started download: ${filename}. If blocked on mobile, tap "Copy Link" and paste it in Safari/Chrome.`);
    } catch {
      setDlMessage('Direct download blocked in preview. Tap "Copy Link" below and open it in Safari or Chrome.');
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleCopyDownloadUrl = async (key: 'zip' | 'html', path: string) => {
    try {
      await navigator.clipboard.writeText(`${origin}${path}`);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setDlMessage(`Link: ${origin}${path}`);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenList('all', true);
      } else if (e.key === 'Escape' && dlOpen) {
        setDlOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpenList, dlOpen]);

  const directWaUrl = buildWhatsappUrl(
    settings.whatsappNumber,
    `Assalam-o-Alaikum ${settings.shopName}, I want to inquire about mobile panels and accessories.`
  );

  return (
    <>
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

        {/* Preview-only InfinityFree Download Modal Trigger */}
        {showDownloadButton && (
          <button
            type="button"
            onClick={() => {
              setDlMessage(null);
              setDlOpen(true);
            }}
            aria-label="Download InfinityFree files"
            className="nav-fade flex items-center gap-1.5 rounded-full bg-[#D9A441] hover:bg-[#F6EEDC] text-[#14213D] font-mono-gallery font-medium px-3 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
            style={{
              ['--d' as string]: '720ms',
              height: 'max(26px, calc(27 * var(--u)))',
              fontSize: 'max(11px, calc(10.5 * var(--u)))',
              letterSpacing: '0.05em',
            }}
          >
            <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span className="hidden sm:inline">InfinityFree Files</span>
            <span className="sm:hidden">Files</span>
          </button>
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

    {/* Preview-only InfinityFree Download Modal */}
    {showDownloadButton && dlOpen && (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Download InfinityFree files"
        className="fixed inset-0 z-50 bg-[#0B1325]/85 flex items-center justify-center p-4"
        onClick={() => setDlOpen(false)}
      >
        <div
          className="w-full max-w-md bg-[#1E2D4F] border border-[#C9A24A] text-[#F6EEDC] p-6 shadow-2xl space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono-gallery text-[10px] uppercase tracking-[0.14em] text-[#D9A441]">
                InfinityFree Deploy Package
              </p>
              <h2 className="font-condensed uppercase font-semibold text-2xl text-[#F6EEDC] mt-0.5">
                Download Files
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDlOpen(false)}
              aria-label="Close download modal"
              className="p-1.5 text-[rgba(246,238,220,0.65)] hover:text-[#F6EEDC] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Option 1: Fresh 4-file ZIP */}
          <div className="bg-[#14213D] border border-[rgba(246,238,220,0.2)] p-4 space-y-3">
            <div className="flex items-start gap-3">
              <FolderArchive className="w-5 h-5 text-[#D9A441] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#F6EEDC]">
                  gm-mobile-htdocs.zip
                </p>
                <p className="text-xs text-[rgba(246,238,220,0.7)] mt-0.5">
                  574 KB · Only 5 files (index.html, .htaccess, store-data.json, JS &amp; CSS). Open <strong>htdocs/</strong> first before extracting.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={downloadingKey !== null}
                onClick={() => void triggerBlobDownload('zip', zipPath, 'gm-mobile-htdocs.zip')}
                className="flex-1 h-10 bg-[#D9A441] hover:bg-[#F6EEDC] text-[#14213D] font-condensed uppercase font-semibold text-sm tracking-[0.06em] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{downloadingKey === 'zip' ? 'Downloading...' : 'Download ZIP'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyDownloadUrl('zip', zipPath)}
                className="h-10 px-3 border border-[rgba(246,238,220,0.3)] hover:border-[#D9A441] text-xs font-mono-gallery uppercase inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === 'zip' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'zip' ? 'Copied' : 'Link'}</span>
              </button>
            </div>
          </div>

          {/* Option 2: Single self-contained index.html */}
          <div className="bg-[#14213D] border border-[rgba(246,238,220,0.2)] p-4 space-y-3">
            <div className="flex items-start gap-3">
              <FileCode2 className="w-5 h-5 text-[#F6EEDC] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#F6EEDC]">
                  index.html (Single File)
                </p>
                <p className="text-xs text-[rgba(246,238,220,0.7)] mt-0.5">
                  1.5 MB · Everything inside 1 file. Upload straight into <strong>htdocs/</strong> — no ZIP or extract needed.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={downloadingKey !== null}
                onClick={() => void triggerBlobDownload('html', htmlPath, 'index.html')}
                className="flex-1 h-10 bg-[#F6EEDC] hover:bg-[#E9DCC0] text-[#14213D] font-condensed uppercase font-semibold text-sm tracking-[0.06em] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{downloadingKey === 'html' ? 'Downloading...' : 'Download index.html'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyDownloadUrl('html', htmlPath)}
                className="h-10 px-3 border border-[rgba(246,238,220,0.3)] hover:border-[#D9A441] text-xs font-mono-gallery uppercase inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === 'html' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'html' ? 'Copied' : 'Link'}</span>
              </button>
            </div>
          </div>

          {dlMessage && (
            <p className="text-xs bg-emerald-950/60 border border-emerald-400/40 text-emerald-100 p-3 leading-relaxed">
              {dlMessage}
            </p>
          )}
        </div>
      </div>
    )}
    </>
  );
}
