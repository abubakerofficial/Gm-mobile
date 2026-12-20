import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './firebase';
import { BUNDLED_CATALOG, FEATURED_GALLERY_IDS } from './data/panelCatalog';
import {
  CartLine,
  DEFAULT_SETTINGS,
  LanguageCode,
  ProductCategory,
  ProductItem,
  StoreSettings,
} from './types';
import {
  checkUserIsAdmin,
  loadPublicProductOverrides,
  loadStoreSettings,
} from './services/storeService';
import { mergeCatalogWithOverrides } from './utils/storeLogic';
import { isAdminRoute, pushRoute } from './utils/routing';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  Gallery3D,
  Gallery3DHandle,
  GalleryHoverPill,
  GalleryRect,
} from './components/Gallery3D';
import { GalleryNav } from './components/GalleryNav';
import { GalleryHud } from './components/GalleryHud';
import { ProductPage } from './components/ProductPage';
import { CatalogSection } from './components/CatalogSection';
import { CartDrawer } from './components/CartDrawer';
import { AdminPanel } from './components/AdminPanel';

const CART_STORAGE_KEY = 'gm_mobile_cart_v1';

function loadInitialCart(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (line) =>
        line &&
        typeof line.quantity === 'number' &&
        line.quantity > 0 &&
        line.product &&
        typeof line.product.id === 'string'
    );
  } catch {
    return [];
  }
}

type AppMode = 'gallery' | 'list' | 'product' | 'admin';

export default function App() {
  const galleryRef = useRef<Gallery3DHandle>(null);

  const lang: LanguageCode = 'en';
  const [mode, setMode] = useState<AppMode>(() =>
    typeof window !== 'undefined' && isAdminRoute(window.location)
      ? 'admin'
      : 'gallery'
  );
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>('all');
  const [autoFocusSearch, setAutoFocusSearch] = useState(false);

  const [galleryReady, setGalleryReady] = useState(false);
  const [focusedProduct, setFocusedProduct] = useState<ProductItem | null>(null);
  const [hoverPill, setHoverPill] = useState<GalleryHoverPill>({
    visible: false,
    x: 0,
    y: 0,
    productId: null,
  });

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [remoteOverrides, setRemoteOverrides] = useState<ProductItem[]>([]);
  const [cart, setCart] = useState<CartLine[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [selectedRect, setSelectedRect] = useState<GalleryRect | null>(null);
  const [lastOpenedProductId, setLastOpenedProductId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      void checkUserIsAdmin(currentUser).then((adminOk) => {
        setIsAdmin(adminOk);
        setAuthReady(true);
      });
    });
    return unsubscribe;
  }, []);

  const handleRefreshAdmin = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) {
      setUser(null);
      setIsAdmin(false);
      return false;
    }
    await current.reload();
    await current.getIdToken(true);
    setUser(current);
    const adminOk = await checkUserIsAdmin(current);
    setIsAdmin(adminOk);
    return adminOk;
  }, []);

  useEffect(() => {
    void Promise.all([loadStoreSettings(), loadPublicProductOverrides()]).then(
      ([loadedSettings, loadedOverrides]) => {
        setSettings(loadedSettings);
        setRemoteOverrides(loadedOverrides);
      }
    );
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      if (isAdminRoute(window.location)) {
        setSelectedProduct(null);
        setMode('admin');
      } else {
        setMode((prev) => (prev === 'admin' ? 'gallery' : prev));
      }
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const products = useMemo(
    () => mergeCatalogWithOverrides(BUNDLED_CATALOG, remoteOverrides, settings.hiddenIds),
    [remoteOverrides, settings.hiddenIds]
  );

  // Curated 9 exhibits displayed inside the 3D curved gallery corridor
  const exhibits = useMemo(() => {
    const visible = products.filter((p) => !p.hidden);
    const chosen: ProductItem[] = [];
    for (const id of FEATURED_GALLERY_IDS) {
      const match = visible.find((p) => p.id === id);
      if (match) chosen.push(match);
    }
    if (chosen.length < 9) {
      for (const p of visible) {
        if (!chosen.some((c) => c.id === p.id)) {
          chosen.push(p);
        }
        if (chosen.length >= 9) break;
      }
    }
    return chosen;
  }, [products]);

  const cartCount = useMemo(
    () => cart.reduce((sum, line) => sum + line.quantity, 0),
    [cart]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  const handleAddToCart = useCallback(
    (product: ProductItem, quantity = 1, variantLabel?: string, openDrawer = false) => {
      setCart((prev) => {
        const existing = prev.find((line) => line.product.id === product.id);
        if (existing) {
          return prev.map((line) =>
            line.product.id === product.id
              ? {
                  ...line,
                  product,
                  variantLabel: variantLabel || line.variantLabel,
                  quantity: Math.min(99, line.quantity + quantity),
                }
              : line
          );
        }
        return [
          ...prev,
          { product, quantity: Math.max(1, quantity), variantLabel },
        ];
      });

      if (openDrawer) {
        setToast(null);
        setCartOpen(true);
      } else {
        showToast(`Added ${product.title} to bag`);
      }
    },
    [lang, showToast]
  );

  const handleUpdateQty = useCallback((productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) =>
          line.product.id === productId
            ? { ...line, quantity: line.quantity + delta }
            : line
        )
        .filter((line) => line.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((line) => line.product.id !== productId));
  }, []);

  const handleOpenProduct = useCallback(
    (product: ProductItem, rect: GalleryRect | null) => {
      setHoverPill({ visible: false, x: 0, y: 0, productId: null });
      setSelectedProduct(product);
      setSelectedRect(rect);
      setLastOpenedProductId(product.id);
      setMode('product');
    },
    []
  );

  const handleOpenList = useCallback(
    (cat: ProductCategory | 'all' = 'all', focusSearch = false) => {
      setHoverPill({ visible: false, x: 0, y: 0, productId: null });
      setActiveCategory(cat);
      setAutoFocusSearch(focusSearch);
      setMode('list');
    },
    []
  );

  const handleGoGallery = useCallback(() => {
    setSelectedProduct(null);
    setMode('gallery');
    if (typeof window !== 'undefined' && isAdminRoute(window.location)) {
      pushRoute('/');
    }
    if (lastOpenedProductId) {
      window.setTimeout(() => {
        galleryRef.current?.focusProduct(lastOpenedProductId);
      }, 40);
    }
  }, [lastOpenedProductId]);

  return (
    <ErrorBoundary>
      <div className="relative w-full h-full bg-[#1B2A4A] text-[#F6EEDC] overflow-hidden">
        {/* Persistent 3D Curved Gallery Canvas */}
        <main id="gallery" className="fixed inset-0 z-0">
          <Gallery3D
            ref={galleryRef}
            exhibits={exhibits}
            currency={settings.currency}
            active={mode === 'gallery' && !cartOpen}
            onReady={() => setGalleryReady(true)}
            onFocusChange={setFocusedProduct}
            onOpenProduct={handleOpenProduct}
            onHoverPillChange={setHoverPill}
          />

          {/* Midnight-navy opening fade veil */}
          <div
            id="veil"
            aria-hidden="true"
            className={`fixed inset-0 z-10 bg-[#1B2A4A] pointer-events-none transition-opacity duration-900 ease-out ${
              galleryReady ? 'opacity-0' : 'opacity-100'
            }`}
          />
        </main>

        {/* Top Wyrmhall Navigation */}
        <GalleryNav
          settings={settings}
          lang={lang}
          mode={mode}
          cartCount={cartCount}
          entered={galleryReady}
          onGoGallery={handleGoGallery}
          onOpenList={handleOpenList}
          onOpenCart={() => {
            setToast(null);
            setCartOpen(true);
          }}
        />

        {/* Gallery HUD Overlay (arrows, hint, toggle, oversized GM MOBILE caption) */}
        <GalleryHud
          visible={mode === 'gallery'}
          entered={galleryReady}
          lang={lang}
          focusedProduct={focusedProduct}
          hoverPill={hoverPill}
          onStepPrev={() => galleryRef.current?.step(-1)}
          onStepNext={() => galleryRef.current?.step(1)}
          onOpenList={() => handleOpenList('all', false)}
          onOpenFocused={() => {
            const fp = galleryRef.current?.getFocusedProduct();
            if (fp) {
              handleOpenProduct(fp, galleryRef.current?.getFocusedRect() ?? null);
            }
          }}
        />

        {/* Full Catalog / Rate List View */}
        {mode === 'list' && (
          <CatalogSection
            products={products}
            settings={settings}
            lang={lang}
            activeCategory={activeCategory}
            autoFocusSearch={autoFocusSearch}
            onChangeCategory={setActiveCategory}
            onAddToCart={(product) => handleAddToCart(product, 1, undefined, false)}
            onInspectProduct={handleOpenProduct}
            onBackToGallery={handleGoGallery}
          />
        )}

        {/* Full Wyrmhall Product Detail Page with Flyer Animation */}
        {mode === 'product' && (
          <ProductPage
            product={selectedProduct}
            sourceRect={selectedRect}
            allProducts={products}
            settings={settings}
            lang={lang}
            onCloseToGallery={handleGoGallery}
            onCloseToList={() => handleOpenList(activeCategory, false)}
            onSelectRelated={handleOpenProduct}
            onAddToBag={(prod, qty, variant) =>
              handleAddToCart(prod, qty, variant, true)
            }
          />
        )}

        {/* Admin Panel (Midnight-Navy Theme Wrapper) */}
        {mode === 'admin' && (
          <div className="fixed inset-0 z-14 bg-[#15203A] gallery-scroll pt-[64px]">
            <AdminPanel
              user={user}
              isAdmin={isAdmin}
              authReady={authReady}
              settings={settings}
              lang={lang}
              onBackToStore={handleGoGallery}
              onSettingsUpdated={setSettings}
              onCatalogUpdated={setRemoteOverrides}
              onRefreshAdmin={handleRefreshAdmin}
            />
          </div>
        )}

        {/* Bag Drawer sliding in over 0.45s */}
        <CartDrawer
          open={cartOpen}
          lines={cart}
          settings={settings}
          lang={lang}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClearCart={() => setCart([])}
        />

        {/* Subtle Cream/Gold Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#1E2D4F] border border-[#C9A24A] text-[#F6EEDC] text-sm px-5 py-2.5 shadow-2xl flex items-center gap-3 whitespace-nowrap max-w-[92vw]"
          >
            <span className="truncate font-serif-gallery">{toast}</span>
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setCartOpen(true);
              }}
              className="text-[#D9A441] hover:text-[#F6EEDC] font-mono-gallery text-xs uppercase shrink-0 cursor-pointer"
            >
              View
            </button>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
