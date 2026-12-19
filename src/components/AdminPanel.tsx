import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { ADMIN_EMAIL, auth, googleProvider, isQuotaError } from '../firebase';
import {
  CATEGORY_OPTIONS,
  CurrencyCode,
  LanguageCode,
  ORDER_STATUS_LABELS,
  OrderRecord,
  OrderStatus,
  ProductCategory,
  ProductItem,
  StoreSettings,
} from '../types';
import { IMAGE_ASSETS } from '../data/panelCatalog';
import {
  deleteOrderAdmin,
  deleteProductOverride,
  loadAdminProductOverrides,
  loadOrdersAdmin,
  saveProductOverride,
  saveStoreSettings,
  updateOrderStatusAdmin,
} from '../services/storeService';
import {
  buildWhatsappUrl,
  formatMoney,
  mergeCatalogWithOverrides,
  sanitizeDocId,
  sanitizeWhatsappNumber,
} from '../utils/storeLogic';
import { BUNDLED_CATALOG } from '../data/panelCatalog';

interface AdminPanelProps {
  user: User | null;
  isAdmin: boolean;
  authReady: boolean;
  settings: StoreSettings;
  lang: LanguageCode;
  onBackToStore: () => void;
  onSettingsUpdated: (next: StoreSettings) => void;
  onCatalogUpdated: (overrides: ProductItem[]) => void;
}

type AdminTab = 'overview' | 'products' | 'orders' | 'settings';

const IMAGE_PRESETS = [
  { label: 'iPhone OLED Panel', url: IMAGE_ASSETS.iphoneOled },
  { label: 'Samsung AMOLED Panel', url: IMAGE_ASSETS.samsungAmoled },
  { label: 'Android INCELL Panels', url: IMAGE_ASSETS.androidIncell },
  { label: 'Infinix / Tecno LCD', url: IMAGE_ASSETS.infinixTecno },
  { label: 'Luxury Phone Covers', url: IMAGE_ASSETS.covers },
  { label: 'Speakers & Mics', url: IMAGE_ASSETS.speakers },
  { label: 'Fast Chargers & Cables', url: IMAGE_ASSETS.chargers },
  { label: 'Wireless Earbuds', url: IMAGE_ASSETS.earbuds },
  { label: 'Repair Tools & Parts', url: IMAGE_ASSETS.parts },
];

export function AdminPanel({
  user,
  isAdmin,
  authReady,
  settings,
  lang,
  onBackToStore,
  onSettingsUpdated,
  onCatalogUpdated,
}: AdminPanelProps) {
  const isUr = lang === 'ur';
  const [tab, setTab] = useState<AdminTab>('overview');
  const [authError, setAuthError] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const [overrides, setOverrides] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productCat, setProductCat] = useState<ProductCategory | 'all'>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [remoteProducts, remoteOrders] = await Promise.all([
        loadAdminProductOverrides(),
        loadOrdersAdmin(),
      ]);
      setOverrides(remoteProducts);
      setOrders(remoteOrders);
      onCatalogUpdated(remoteProducts);
    } catch (error) {
      setNotice({
        type: 'err',
        text: isQuotaError(error)
          ? 'Firestore daily quota reached. Please try again tomorrow.'
          : 'Could not load admin records. Check your Firestore rules and connection.',
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, onCatalogUpdated]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const allProducts = useMemo(
    () => mergeCatalogWithOverrides(BUNDLED_CATALOG, overrides),
    [overrides]
  );

  const remoteIdSet = useMemo(
    () => new Set(overrides.map((item) => item.id)),
    [overrides]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (productCat !== 'all' && p.category !== productCat) return false;
      if (!q) return true;
      return `${p.title} ${p.brand} ${p.panelType || ''} ${p.supplierList || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [allProducts, productSearch, productCat]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setAuthError(
          isUr
            ? `یہ ڈومین (${host}) ابھی Firebase میں اجازت یافتہ نہیں ہے۔ Firebase Console → Authentication → Settings → Authorized domains میں "${host}" شامل کریں، پھر دوبارہ لاگ ان کریں۔`
            : `Domain "${host}" is not authorized in Firebase yet. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains, then sign in again.`
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          isUr
            ? 'براؤزر نے Google لاگ ان پاپ اپ روک دیا ہے۔ براہِ کرم پاپ اپ Allow کریں اور دوبارہ کوشش کریں۔'
            : 'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError(
          isUr
            ? 'لاگ ان ونڈو بند ہو گئی۔ دوبارہ کوشش کریں۔'
            : 'Sign-in window was closed. Please try again.'
        );
      } else {
        setAuthError(
          error instanceof Error ? error.message : 'Google sign-in failed.'
        );
      }
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (editingProduct.title.trim().length < 2) {
      setNotice({ type: 'err', text: 'Product title must be at least 2 characters.' });
      return;
    }

    setSavingProduct(true);
    setNotice(null);
    try {
      const id = isNewProduct
        ? sanitizeDocId(`${editingProduct.brand}-${editingProduct.title}-${Date.now().toString(36)}`)
        : editingProduct.id;
      const isRemote = !isNewProduct && remoteIdSet.has(id);

      await saveProductOverride(
        {
          id,
          title: editingProduct.title,
          category: editingProduct.category,
          brand: editingProduct.brand,
          panelType: editingProduct.panelType,
          supplierList: editingProduct.supplierList,
          price: Number(editingProduct.price) || 0,
          wholesalePrice: Number(editingProduct.wholesalePrice) || 0,
          inStock: editingProduct.inStock,
          hidden: editingProduct.hidden,
          imageUrl: editingProduct.imageUrl,
          description: editingProduct.description,
          sku: editingProduct.sku,
        },
        isRemote
      );

      setEditingProduct(null);
      setIsNewProduct(false);
      setNotice({ type: 'ok', text: isUr ? 'آئٹم محفوظ ہو گیا۔' : 'Product saved successfully.' });
      await loadAdminData();
    } catch (error) {
      setNotice({
        type: 'err',
        text: isQuotaError(error)
          ? 'Firestore daily write quota exceeded.'
          : 'Failed to save product.',
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteOverride = async (id: string) => {
    setNotice(null);
    try {
      await deleteProductOverride(id);
      setConfirmDeleteId(null);
      setNotice({ type: 'ok', text: isUr ? 'آئٹم ہٹا دیا گیا۔' : 'Removed from database.' });
      await loadAdminData();
    } catch {
      setNotice({ type: 'err', text: 'Could not delete item.' });
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedWa = sanitizeWhatsappNumber(settingsDraft.whatsappNumber);
    if (cleanedWa.length < 7) {
      setNotice({
        type: 'err',
        text: 'Enter a valid WhatsApp number with country code (e.g. 923001234567).',
      });
      return;
    }

    setSavingSettings(true);
    setNotice(null);
    try {
      const next: StoreSettings = {
        ...settingsDraft,
        whatsappNumber: cleanedWa,
        deliveryFee: Math.max(0, Number(settingsDraft.deliveryFee) || 0),
        freeDeliveryThreshold: Math.max(
          0,
          Number(settingsDraft.freeDeliveryThreshold) || 0
        ),
      };
      await saveStoreSettings(next);
      onSettingsUpdated(next);
      setNotice({
        type: 'ok',
        text: isUr
          ? 'اسٹور کی سیٹنگز محفوظ ہو گئیں۔'
          : 'Store settings updated.',
      });
    } catch {
      setNotice({ type: 'err', text: 'Could not save store settings.' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateOrderStatusAdmin(orderId, status);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      setNotice({ type: 'ok', text: 'Order status updated.' });
    } catch {
      setNotice({ type: 'err', text: 'Failed to update order status.' });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await deleteOrderAdmin(orderId);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      setNotice({ type: 'ok', text: 'Order deleted.' });
    } catch {
      setNotice({ type: 'err', text: 'Failed to delete order.' });
    }
  };

  // Sign-in gate for non-admin visitors
  if (!authReady) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center font-mono-gallery text-xs uppercase tracking-[0.12em] text-[rgba(246,238,220,0.65)]">
        Loading admin access...
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main
        dir={isUr ? 'rtl' : 'ltr'}
        className="max-w-lg mx-auto px-5 py-16"
      >
        <div
          className="bg-[#1E2D4F] border border-[rgba(201,162,74,0.55)] p-8 text-center text-[#F6EEDC]"
          style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.45)' }}
        >
          <p
            dir="ltr"
            className="font-mono-gallery text-[11px] uppercase tracking-[0.14em] text-[#D9A441] mb-2"
          >
            GM Mobile · Owner Access
          </p>
          <h1 className="font-condensed font-semibold uppercase text-3xl text-[#F6EEDC]">
            {isUr ? 'ایڈمن پینل — جی ایم موبائل' : 'Admin Panel'}
          </h1>
          <p className="mt-3 text-sm text-[rgba(246,238,220,0.72)] leading-relaxed">
            {user && !isAdmin ? (
              <>
                {isUr ? (
                  <>
                    آپ <bdi dir="ltr">{user.email}</bdi> سے لاگ ان ہیں۔ براہِ کرم مالک کے{' '}
                    <bdi dir="ltr">Google</bdi> اکاؤنٹ (<bdi dir="ltr">{ADMIN_EMAIL}</bdi>) سے سائن ان کریں۔
                  </>
                ) : (
                  `Signed in as ${user.email}, which does not have admin permission. Please sign in with the store owner Google account (${ADMIN_EMAIL}).`
                )}
              </>
            ) : isUr ? (
              <>
                پروڈکٹس، قیمتیں، تصاویر، واٹس ایپ نمبر اور کسٹمر آرڈرز تبدیل کرنے کے لیے اپنے{' '}
                <bdi dir="ltr">Google</bdi> اکاؤنٹ (<bdi dir="ltr">{ADMIN_EMAIL}</bdi>) سے سائن ان کریں۔
              </>
            ) : (
              `Sign in with your authorized Google account (${ADMIN_EMAIL}) to manage panels, accessories, pricing, WhatsApp settings, and orders.`
            )}
          </p>

          {authError && (
            <p className="mt-4 text-xs text-rose-200 bg-rose-950/60 border border-rose-400/40 p-3 leading-relaxed">
              {authError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="w-full h-[46px] bg-[#F6EEDC] text-[#14213D] font-condensed uppercase tracking-[0.1em] text-sm font-medium hover:bg-[#E9DCC0] cursor-pointer transition-colors"
              >
                {isUr ? 'سائن آؤٹ کریں اور دوسرا اکاؤنٹ لگائیں' : 'Sign out & switch account'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className="w-full h-[48px] bg-[#D9A441] text-[#14213D] font-condensed uppercase tracking-[0.06em] text-base font-semibold hover:bg-[#F6EEDC] cursor-pointer transition-colors"
              >
                {isUr ? (
                  <>
                    <bdi dir="ltr">Google</bdi> سے سائن ان کریں
                  </>
                ) : (
                  'Sign in with Google'
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onBackToStore}
              className="w-full h-[44px] border border-[rgba(246,238,220,0.35)] text-[#F6EEDC] hover:border-[#F6EEDC] font-mono-gallery text-xs uppercase tracking-[0.06em] cursor-pointer transition-colors"
            >
              {isUr ? (
                <>
                  واپس <bdi dir="ltr">3D</bdi> گیلری پر جائیں
                </>
              ) : (
                'Back to 3D Gallery'
              )}
            </button>
          </div>
        </div>
      </main>
    );
  }

  const pricedCount = allProducts.filter((p) => p.price > 0).length;
  const newOrderCount = orders.filter((o) => o.status === 'new').length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 text-[#F6EEDC]">
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[rgba(246,238,220,0.2)]">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 font-mono-gallery text-[11px] uppercase tracking-[0.1em] text-[#D9A441] hover:text-[#F6EEDC] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isUr ? 'واپس 3D گیلری' : 'Back to Gallery'}</span>
          </button>
          <h1 className="font-condensed font-semibold uppercase text-3xl text-[#F6EEDC]">
            {isUr ? 'ایڈمن پینل — جی ایم موبائل' : 'Admin Panel — GM Mobile'}
          </h1>
          <p className="font-mono-gallery text-xs text-[rgba(246,238,220,0.6)] mt-1">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="inline-flex items-center gap-2 border border-[rgba(246,238,220,0.35)] px-4 py-2 font-mono-gallery text-xs uppercase text-[#F6EEDC] hover:border-[#D9A441] hover:text-[#D9A441] self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{isUr ? 'سائن آؤٹ' : 'Sign out'}</span>
        </button>
      </div>

      {/* Notice Feedback */}
      {notice && (
        <div
          className={`mt-5 rounded-lg border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar pb-4">
        {(
          [
            { id: 'overview', label: isUr ? 'خلاصہ' : 'Overview', icon: Package },
            { id: 'products', label: isUr ? 'پینلز اور پروڈکٹس' : 'Products & Panels', icon: Edit3 },
            {
              id: 'orders',
              label: `${isUr ? 'آرڈرز' : 'Orders'} (${orders.length})`,
              icon: ShoppingCart,
            },
            { id: 'settings', label: isUr ? 'اسٹور سیٹنگز' : 'Settings', icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono-gallery uppercase tracking-[0.08em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#D9A441] text-[#14213D] border-[#D9A441] font-medium'
                  : 'border-[rgba(246,238,220,0.3)] text-[#F6EEDC] hover:border-[#F6EEDC]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* High-contrast warm cream workspace for crisp management tables & forms */}
      <div className="mt-2 bg-[#F6EEDC] text-[#14213D] border-2 border-[#C9A24A] p-4 sm:p-6 shadow-2xl">
        {loading && (
          <p className="mb-4 text-sm text-slate-600">Loading records from Firestore...</p>
        )}

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                {isUr ? 'کل پروڈکٹس اور پینلز' : 'Total Catalog Items'}
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {allProducts.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                {isUr ? 'قیمت والے آئٹمز' : 'Priced Items'}
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
                {pricedCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                {isUr ? 'نئے آرڈرز' : 'New Orders'}
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-700">
                {newOrderCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                {isUr ? 'واٹس ایپ نمبر' : 'Active WhatsApp'}
              </p>
              <p className="mt-2 text-base font-bold font-mono text-slate-900">
                +{settings.whatsappNumber}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {isUr ? 'فوری ایکشن' : 'Quick Actions'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {isUr
                  ? 'نئی اسیسری شامل کریں، کسی بھی پینل کی قیمت اپ ڈیٹ کریں یا واٹس ایپ نمبر بدلیں۔'
                  : 'Add new accessories, set daily panel prices, or update your WhatsApp order number.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setTab('products');
                  setIsNewProduct(true);
                  setEditingProduct({
                    id: '',
                    title: '',
                    category: 'accessories',
                    brand: 'Universal',
                    panelType: '',
                    price: 0,
                    wholesalePrice: 0,
                    inStock: true,
                    hidden: false,
                    imageUrl: IMAGE_ASSETS.speakers,
                    description: '',
                  });
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isUr ? 'نیا آئٹم شامل کریں' : 'Add Product'}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('settings')}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                {isUr ? 'واٹس ایپ سیٹنگ' : 'Update WhatsApp'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS & PANELS TAB */}
      {tab === 'products' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="flex flex-1 gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search product or panel model..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <select
                value={productCat}
                onChange={(e) =>
                  setProductCat(e.target.value as ProductCategory | 'all')
                }
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsNewProduct(true);
                setEditingProduct({
                  id: '',
                  title: '',
                  category: 'accessories',
                  brand: 'Universal',
                  panelType: '',
                  price: 0,
                  wholesalePrice: 0,
                  inStock: true,
                  hidden: false,
                  imageUrl: IMAGE_ASSETS.speakers,
                  description: '',
                });
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isUr ? 'نیا پروڈکٹ' : 'Add Product'}</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Brand</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredProducts.slice(0, 80).map((item) => {
                    const isRemote = remoteIdSet.has(item.id);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">
                            {item.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {item.panelType || 'Standard'}
                            {item.hidden ? ' · Hidden' : ''}
                            {isRemote ? ' · Saved in DB' : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {item.brand}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap text-xs">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-semibold whitespace-nowrap">
                          {item.price > 0
                            ? formatMoney(item.price, settings.currency)
                            : 'Quote'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                          <span
                            className={
                              item.inStock ? 'text-emerald-700' : 'text-rose-700'
                            }
                          >
                            {item.inStock ? 'In stock' : 'Out'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewProduct(false);
                              setEditingProduct({ ...item });
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {isRemote && (
                            confirmDeleteId === item.id ? (
                              <button
                                type="button"
                                onClick={() => void handleDeleteOverride(item.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Confirm</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredProducts.length > 80 && (
              <p className="px-4 py-3 text-xs text-slate-500 border-t border-slate-100">
                Showing first 80 of {filteredProducts.length} matches. Use search to find a specific model.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(['all', 'new', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                    orderStatusFilter === st
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st === 'all' ? 'All' : ORDER_STATUS_LABELS[st].en}
                </button>
              )
            )}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              No orders in this status yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const replyUrl = buildWhatsappUrl(
                  order.customerPhone,
                  `Assalam-o-Alaikum ${order.customerName}, regarding your ${settings.shopName} order ${order.orderNumber}.`
                );
                return (
                  <div
                    key={order.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900 font-mono">
                          {order.orderNumber}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 mt-0.5">
                          {order.customerName} · {order.customerPhone}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.city} — {order.address}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            void handleOrderStatus(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          aria-label={`Order status for ${order.orderNumber}`}
                          className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                        >
                          {(['new', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const).map(
                            (st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st].en}
                              </option>
                            )
                          )}
                        </select>
                        <a
                          href={replyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleDeleteOrder(order.id)}
                          aria-label={`Delete order ${order.orderNumber}`}
                          className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <pre className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs text-slate-700 whitespace-pre-wrap font-mono">
                      {order.itemsText}
                    </pre>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <span>
                        Payment:{' '}
                        <strong className="text-slate-900">
                          {order.paymentMethod === 'cod'
                            ? 'Cash on Delivery'
                            : 'Advance / Bank'}
                        </strong>
                        {order.notes ? ` · Note: ${order.notes}` : ''}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        Total:{' '}
                        {order.total > 0
                          ? formatMoney(order.total, settings.currency)
                          : 'Quote Needed'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">
            {isUr ? 'اسٹور اور واٹس ایپ سیٹنگز' : 'Store & WhatsApp Settings'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Shop Name (English)
              </label>
              <input
                type="text"
                value={settingsDraft.shopName}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, shopName: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Shop Name (Urdu)
              </label>
              <input
                type="text"
                value={settingsDraft.shopNameUrdu}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, shopNameUrdu: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                WhatsApp Number (digits + country code) *
              </label>
              <input
                type="text"
                value={settingsDraft.whatsappNumber}
                onChange={(e) =>
                  setSettingsDraft((s) => ({
                    ...s,
                    whatsappNumber: e.target.value,
                  }))
                }
                placeholder="923001234567"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Display Phone
              </label>
              <input
                type="text"
                value={settingsDraft.phoneDisplay}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, phoneDisplay: e.target.value }))
                }
                placeholder="+92 300 1234567"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Currency
              </label>
              <select
                value={settingsDraft.currency}
                onChange={(e) =>
                  setSettingsDraft((s) => ({
                    ...s,
                    currency: e.target.value as CurrencyCode,
                  }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="PKR">PKR</option>
                <option value="USD">USD</option>
                <option value="AED">AED</option>
                <option value="SAR">SAR</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Delivery Fee
              </label>
              <input
                type="number"
                min={0}
                value={settingsDraft.deliveryFee}
                onChange={(e) =>
                  setSettingsDraft((s) => ({
                    ...s,
                    deliveryFee: Number(e.target.value),
                  }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Free Delivery Over
              </label>
              <input
                type="number"
                min={0}
                value={settingsDraft.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettingsDraft((s) => ({
                    ...s,
                    freeDeliveryThreshold: Number(e.target.value),
                  }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                City
              </label>
              <input
                type="text"
                value={settingsDraft.city}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, city: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Shop Address
              </label>
              <input
                type="text"
                value={settingsDraft.address}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, address: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Top Announcement (optional)
            </label>
            <input
              type="text"
              value={settingsDraft.announcement}
              onChange={(e) =>
                setSettingsDraft((s) => ({ ...s, announcement: e.target.value }))
              }
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="rounded-lg bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            {savingSettings ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}

      {/* PRODUCT EDITOR MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => setEditingProduct(null)}
          role="dialog"
          aria-modal="true"
          aria-label={isNewProduct ? 'Add product' : 'Edit product'}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {isNewProduct ? 'Add New Product' : 'Edit Product / Panel Rate'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product / Model Title *
              </label>
              <input
                type="text"
                required
                value={editingProduct.title}
                onChange={(e) =>
                  setEditingProduct((p) =>
                    p ? { ...p, title: e.target.value } : null
                  )
                }
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct((p) =>
                      p
                        ? { ...p, category: e.target.value as ProductCategory }
                        : null
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {CATEGORY_OPTIONS.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Brand *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.brand}
                  onChange={(e) =>
                    setEditingProduct((p) =>
                      p ? { ...p, brand: e.target.value } : null
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Grade / Type
                </label>
                <input
                  type="text"
                  value={editingProduct.panelType || ''}
                  onChange={(e) =>
                    setEditingProduct((p) =>
                      p ? { ...p, panelType: e.target.value } : null
                    )
                  }
                  placeholder="OLED / ZY / OEM"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Retail Price ({settings.currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.price}
                  onChange={(e) =>
                    setEditingProduct((p) =>
                      p ? { ...p, price: Number(e.target.value) } : null
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Wholesale Price
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.wholesalePrice || 0}
                  onChange={(e) =>
                    setEditingProduct((p) =>
                      p ? { ...p, wholesalePrice: Number(e.target.value) } : null
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Image URL or Choose Studio Preset
              </label>
              <input
                type="text"
                value={editingProduct.imageUrl || ''}
                onChange={(e) =>
                  setEditingProduct((p) =>
                    p ? { ...p, imageUrl: e.target.value } : null
                  )
                }
                placeholder="https://... or /src/assets/images/..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setEditingProduct((p) =>
                        p ? { ...p, imageUrl: preset.url } : null
                      )
                    }
                    className="text-xs px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Description / Notes
              </label>
              <textarea
                rows={2}
                value={editingProduct.description || ''}
                onChange={(e) =>
                  setEditingProduct((p) =>
                    p ? { ...p, description: e.target.value } : null
                  )
                }
                className="w-full p-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex items-center gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.inStock}
                  onChange={(e) =>
                    setEditingProduct((p) =>
                      p ? { ...p, inStock: e.target.checked } : null
                    )
                  }
                  className="w-4 h-4 rounded border-slate-300 text-emerald-700"
                />
                <span>In stock</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.hidden}
                  onChange={(e) =>
                    setEditingProduct((p) =>
                      p ? { ...p, hidden: e.target.checked } : null
                    )
                  }
                  className="w-4 h-4 rounded border-slate-300 text-emerald-700"
                />
                <span>Hide from storefront</span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {savingProduct ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
      </div>
    </main>
  );
}
