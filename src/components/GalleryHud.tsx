import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { LanguageCode, ProductItem } from '../types';
import { GalleryHoverPill } from './Gallery3D';

interface GalleryHudProps {
  visible: boolean;
  entered: boolean;
  lang: LanguageCode;
  focusedProduct: ProductItem | null;
  hoverPill: GalleryHoverPill;
  onStepPrev: () => void;
  onStepNext: () => void;
  onOpenList: () => void;
  onOpenFocused: () => void;
}

const SMALL_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

export function GalleryHud({
  visible,
  entered,
  lang,
  focusedProduct,
  hoverPill,
  onStepPrev,
  onStepNext,
  onOpenList,
  onOpenFocused,
}: GalleryHudProps) {
  const isUr = lang === 'ur';
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const [linkOffsetLeft, setLinkOffsetLeft] = useState<number | null>(null);
  const [isSmall, setIsSmall] = useState(false);
  const [isLandscapePhone, setIsLandscapePhone] = useState(false);
  const [isDesktopPortrait, setIsDesktopPortrait] = useState(false);

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsSmall(window.matchMedia(SMALL_QUERY).matches);
      setIsLandscapePhone(w > h && h <= 500);
      setIsDesktopPortrait(w >= 820 && w <= h);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useLayoutEffect(() => {
    const measure = () => {
      if (isSmall || !headlineRef.current) {
        setLinkOffsetLeft(null);
        return;
      }
      const rect = headlineRef.current.getBoundingClientRect();
      const u = Math.min(window.innerWidth / 1440, window.innerHeight / 900);
      setLinkOffsetLeft(Math.round(rect.width + 26 * u));
    };
    measure();
    void document.fonts.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isSmall, lang]);

  return (
    <>
      <div
        dir="ltr"
        className={`fixed inset-0 z-20 pointer-events-none transition-opacity duration-300 ${
          visible ? 'opacity-100 visible' : 'opacity-0 invisible'
        } ${entered ? 'gallery-entered' : ''}`}
      >
        {/* Arrows: Left stacked on desktop, bottom-left on mobile, bottom-right on landscape phones */}
        <div
          className={`pointer-events-auto absolute flex ${
            isLandscapePhone
              ? 'flex-row right-4 bottom-4 gap-2.5'
              : isSmall
              ? 'flex-row left-4 bottom-6 gap-2.5'
              : 'flex-col'
          }`}
          style={
            !isSmall && !isLandscapePhone
              ? {
                  left: 'calc(27 * var(--u))',
                  top: 'calc(262 * var(--u))',
                  gap: 'calc(10 * var(--u))',
                }
              : undefined
          }
        >
          <button
            type="button"
            onClick={onStepPrev}
            aria-label="Previous item"
            className="flex items-center justify-center rounded-full border-[1.5px] border-[#F6EEDC] text-[#F6EEDC] hover:bg-[#F6EEDC] hover:text-[#1B2A4A] transition-colors duration-250 cursor-pointer"
            style={{
              width: isSmall ? '44px' : 'max(36px, calc(50 * var(--u)))',
              height: isSmall ? '44px' : 'max(36px, calc(50 * var(--u)))',
            }}
          >
            <ArrowLeft
              style={{
                width: isSmall ? '18px' : 'max(16px, calc(20 * var(--u)))',
                height: isSmall ? '18px' : 'max(16px, calc(20 * var(--u)))',
              }}
              strokeWidth={1.6}
            />
          </button>
          <button
            type="button"
            onClick={onStepNext}
            aria-label="Next item"
            className="flex items-center justify-center rounded-full border-[1.5px] border-[#F6EEDC] text-[#F6EEDC] hover:bg-[#F6EEDC] hover:text-[#1B2A4A] transition-colors duration-250 cursor-pointer"
            style={{
              width: isSmall ? '44px' : 'max(36px, calc(50 * var(--u)))',
              height: isSmall ? '44px' : 'max(36px, calc(50 * var(--u)))',
            }}
          >
            <ArrowRight
              style={{
                width: isSmall ? '18px' : 'max(16px, calc(20 * var(--u)))',
                height: isSmall ? '18px' : 'max(16px, calc(20 * var(--u)))',
              }}
              strokeWidth={1.6}
            />
          </button>
        </div>

        {/* Hint */}
        {!isLandscapePhone && (
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className={`absolute font-mono-gallery uppercase text-[#F6EEDC] ${
              isSmall ? 'left-4 right-4 top-[64px] text-start' : 'text-right'
            }`}
            style={{
              ...(isSmall
                ? { fontSize: '11px', lineHeight: 1.6, letterSpacing: isUr ? '0' : '0.1em' }
                : {
                    right: 'calc(27 * var(--u))',
                    bottom: 'calc(229 * var(--u))',
                    fontSize: 'max(11px, calc(10 * var(--u)))',
                    lineHeight: 1.65,
                    letterSpacing: isUr ? '0' : '0.12em',
                  }),
            }}
          >
            <div>
              <span className="mask-line">
                <span className="mask-inner" style={{ ['--d' as string]: '250ms' }}>
                  {focusedProduct
                    ? isUr
                      ? 'تفصیل کھولنے کے لیے کلک کریں'
                      : 'Click the display to open it'
                    : isUr
                    ? 'آگے بڑھنے کے لیے اسکرول یا سوائپ کریں'
                    : 'Scroll or drag to walk round'}
                </span>
              </span>
            </div>
            <div className="text-[rgba(246,238,220,0.68)]">
              <span className="mask-line">
                <span className="mask-inner" style={{ ['--d' as string]: '310ms' }}>
                  {focusedProduct
                    ? isUr
                      ? 'واپس جانے کے لیے باہر کلک کریں یا Esc دبائیں'
                      : 'Esc or click away to step back'
                    : isUr
                    ? 'قریب سے دیکھنے کے لیے کسی آئٹم پر کلک کریں'
                    : 'Click a product to look closer'}
                </span>
              </span>
            </div>
          </div>
        )}

        {/* GALLERY / LIST Toggle */}
        <div
          className={`pointer-events-auto absolute flex items-center rounded-full border border-[rgba(246,238,220,0.35)] ${
            isLandscapePhone
              ? 'right-4 top-[60px]'
              : isSmall
              ? 'right-4 bottom-[30px]'
              : ''
          }`}
          style={{
            padding: '2px',
            gap: '2px',
            backgroundColor: 'rgba(21, 32, 58, 0.72)',
            ...(!isSmall && !isLandscapePhone
              ? {
                  right: 'calc(29 * var(--u))',
                  bottom: 'calc(174 * var(--u))',
                }
              : {}),
          }}
        >
          <button
            type="button"
            className="rounded-full font-mono-gallery uppercase bg-[#F6EEDC] text-[#14213D] font-medium cursor-pointer flex items-center justify-center transition-colors"
            style={{
              height: isSmall ? '26px' : 'max(24px, calc(22 * var(--u)))',
              paddingLeft: isSmall ? '12px' : 'max(10px, calc(14 * var(--u)))',
              paddingRight: isSmall ? '12px' : 'max(10px, calc(14 * var(--u)))',
              fontSize: 'max(11px, calc(9.5 * var(--u)))',
              letterSpacing: '0.12em',
            }}
          >
            {isUr ? 'گیلری' : 'GALLERY'}
          </button>
          <button
            type="button"
            onClick={onOpenList}
            className="rounded-full font-mono-gallery uppercase text-[#F6EEDC] hover:text-[#D9A441] cursor-pointer flex items-center justify-center transition-colors"
            style={{
              height: isSmall ? '26px' : 'max(24px, calc(22 * var(--u)))',
              paddingLeft: isSmall ? '12px' : 'max(10px, calc(14 * var(--u)))',
              paddingRight: isSmall ? '12px' : 'max(10px, calc(14 * var(--u)))',
              fontSize: 'max(11px, calc(9.5 * var(--u)))',
              letterSpacing: '0.12em',
            }}
          >
            {isUr ? 'لسٹ' : 'LIST'}
          </button>
        </div>

        {/* Massive Condensed Caption Block */}
        <div
          className={`absolute ${
            isLandscapePhone
              ? 'left-4 bottom-[18px]'
              : isSmall
              ? 'left-[14px] bottom-[100px] right-4'
              : ''
          }`}
          style={
            !isSmall && !isLandscapePhone
              ? {
                  left: 'calc(25 * var(--u))',
                  bottom: 'calc(30 * var(--u))',
                }
              : undefined
          }
        >
          <div
            dir={isUr ? 'rtl' : 'ltr'}
            className="font-mono-gallery uppercase text-[#F6EEDC] w-max"
            style={{
              fontSize: isSmall ? '11px' : 'max(11px, calc(11.5 * var(--u)))',
              letterSpacing: isUr ? '0' : '0.14em',
              margin: isSmall
                ? '0 0 8px 2px'
                : '0 0 calc(10 * var(--u)) calc(3 * var(--u))',
            }}
          >
            <span className="mask-line">
              <span className="mask-inner" style={{ ['--d' as string]: '370ms' }}>
                {isUr ? 'آپ دیکھ رہے ہیں · ہول سیل اور ریٹیل' : 'YOU ARE WALKING PAST'}
              </span>
            </span>
          </div>

          <div className={isSmall || isLandscapePhone ? 'flex flex-col items-start gap-3' : 'relative'}>
            <h1
              ref={headlineRef}
              className="font-condensed font-semibold uppercase m-0 select-none gold-shimmer-wrap"
              style={{
                fontSize: isLandscapePhone
                  ? 'min(13vw, 26vh)'
                  : isSmall
                  ? 'min(21vw, 15.5vh)'
                  : isDesktopPortrait
                  ? 'calc(140 * var(--u))'
                  : 'calc(170 * var(--u))',
                lineHeight: isSmall && !isLandscapePhone ? 0.92 : 0.88,
                letterSpacing: '0.01em',
                whiteSpace: isSmall && !isLandscapePhone ? 'normal' : 'nowrap',
                transformOrigin: 'left bottom',
                transform: isSmall ? 'none' : 'scaleX(0.855)',
              }}
            >
              <span className="mask-line">
                <span className="mask-inner" style={{ ['--d' as string]: '430ms' }}>
                  <span className="gold-shimmer-title inline-block">
                    {isSmall && !isLandscapePhone ? (
                      <>
                        GM
                        <br />
                        MOBILE
                      </>
                    ) : (
                      'GM MOBILE'
                    )}
                  </span>
                </span>
              </span>
            </h1>

            <button
              type="button"
              onClick={onOpenList}
              className={`pointer-events-auto font-mono-gallery uppercase text-[#F6EEDC] hover:text-[#D9A441] border-b border-[#F6EEDC] hover:border-[#D9A441] min-h-[24px] whitespace-nowrap cursor-pointer transition-colors ${
                isSmall || isLandscapePhone ? 'static' : 'absolute bottom-0'
              }`}
              style={{
                fontSize: isSmall ? '11px' : 'max(11px, calc(11 * var(--u)))',
                letterSpacing: '0.12em',
                paddingBottom: 'max(2px, calc(2 * var(--u)))',
                marginBottom: isSmall || isLandscapePhone ? '0' : 'calc(9 * var(--u))',
                left:
                  !isSmall && !isLandscapePhone && linkOffsetLeft !== null
                    ? `${linkOffsetLeft}px`
                    : !isSmall && !isLandscapePhone
                    ? 'calc(620 * var(--u))'
                    : undefined,
              }}
            >
              <span className="mask-line">
                <span className="mask-inner inline-flex items-center gap-1.5" style={{ ['--d' as string]: '490ms' }}>
                  {isUr ? (
                    <>
                      <span dir="rtl">تمام آئٹمز اور پینل لسٹ</span>
                      <span aria-hidden="true">→</span>
                    </>
                  ) : (
                    'ENTER THE COLLECTION →'
                  )}
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Floating OPEN THE PRODUCT pill on hover (desktop) or auto-centered on small screens */}
      <button
        type="button"
        onClick={onOpenFocused}
        className={`fixed z-25 rounded-full bg-[#F6EEDC] text-[#14213D] font-mono-gallery uppercase font-medium whitespace-nowrap transition-opacity duration-120 cursor-pointer ${
          hoverPill.visible && visible
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        style={{
          left: `${hoverPill.x}px`,
          top: `${hoverPill.y}px`,
          transform: 'translate(-50%, -50%)',
          padding: 'max(7px, calc(7 * var(--u))) max(13px, calc(13 * var(--u)))',
          fontSize: 'max(11px, calc(10 * var(--u)))',
          letterSpacing: '0.14em',
        }}
      >
        {isUr ? 'تفصیل دیکھیں' : 'OPEN PRODUCT'}
      </button>
    </>
  );
}
