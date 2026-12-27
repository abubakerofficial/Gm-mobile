import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  CurrencyCode,
  DEFAULT_SETTINGS,
  LanguageCode,
  ORDER_STATUS_LABELS,
  OrderRecord,
  OrderStatus,
  ProductCategory,
  ProductItem,
  StoreSettings,
} from '../types';
import { BUNDLED_CATALOG, IMAGE_ASSETS } from '../data/panelCatalog';
import {
  deleteOrderAdmin,
  deleteProductOverride,
  exportStoreSnapshot,
  importStoreSnapshot,
  loadAdminProductOverrides,
  loadOrdersAdmin,
  resetLocalStoreData,
  saveProductOverride,
  saveStoreSettings,
  syncPublishedSnapshot,
  updateOrderStatusAdmin,
} from '../services/storeService';
import {
  buildWhatsappUrl,
  formatMoney,
  mergeCatalogWithOverrides,
  parseHiddenIds,
  sanitizeDocId,
  sanitizeWhatsappNumber,
  serializeHiddenIds,
} from '../utils/storeLogic';
import { compressImageFile } from '../utils/imageUpload';
import { ProductImage } from './ProductImage';

interface AdminPanelProps {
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
  settings,
  lang,
  onBackToStore,
  onSettingsUpdated,
  onCatalogUpdated,
}: AdminPanelProps) {
  const isUr = lang === 'ur';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const productImageInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [overrides, setOverrides] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productCat, setProductCat] = useState<ProductCategory | 'all'>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageStatus, setImageStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const closeProductEditor = () => {
    setEditingProduct(null);
    setImageStatus(null);
  };

  const handleProductImageUpload = async (file: File) => {
    setUploadingImage(true);
    setImageStatus(null);
    try {
      const result = await compressImageFile(file);
      setEditingProduct((prev) =>
        prev ? { ...prev, imageUrl: result.dataUrl } : null
      );
      setImageStatus({
        type: 'ok',
        text: `Picture ready (${result.sizeKb} KB · ${result.width}×${result.height}). Tap Save Product to apply.`,
      });
    } catch (error) {
      setImageStatus({
        type: 'err',
        text:
          error instanceof Error
            ? error.message
            : 'Could not process this picture. Try a JPG or PNG image.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const adminUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/admin` : '/admin';

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadAdminData = useCallback(async (forceSync = false) => {
    setLoading(true);
    try {
      if (forceSync) {
        await syncPublishedSnapshot(true);
      }
      const [localProducts, localOrders] = await Promise.all([
        loadAdminProductOverrides(),
        loadOrdersAdmin(),
      ]);
      setOverrides(localProducts);
      setOrders(localOrders);
      onCatalogUpdated(localProducts);
    } catch {
      setNotice({
        type: 'err',
        text: 'Could not load store records.',
      });
    } finally {
      setLoading(false);
    }
  }, [onCatalogUpdated]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleExportJson = async () => {
    try {
      const snapshot = await exportStoreSnapshot();
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'store-data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice({
        type: 'ok',
        text: 'Downloaded store-data.json. Upload it into InfinityFree htdocs/ (or GitHub public/) to sync live across both sites.',
      });
    } catch {
      setNotice({ type: 'err', text: 'Could not export store-data.json.' });
    }
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const snapshot = importStoreSnapshot(text);
      onSettingsUpdated(snapshot.settings);
      onCatalogUpdated(snapshot.overrides);
      setSettingsDraft(snapshot.settings);
      await loadAdminData();
      setNotice({
        type: 'ok',
        text: `Imported ${snapshot.overrides.length} product update${snapshot.overrides.length === 1 ? '' : 's'} and store settings.`,
      });
    } catch {
      setNotice({
        type: 'err',
        text: 'Invalid JSON file. Select a valid store-data.json exported from GM Mobile Admin.',
      });
    }
  };

  const handleResetAll = async () => {
    resetLocalStoreData();
    setConfirmReset(false);
    const freshSettings = { ...DEFAULT_SETTINGS };
    onSettingsUpdated(freshSettings);
    setSettingsDraft(freshSettings);
    setOverrides([]);
    setOrders([]);
    onCatalogUpdated([]);
    setNotice({
      type: 'ok',
      text: 'Reset local changes back to the default GM Mobile catalog.',
    });
  };

  const handleCopyAdminLink = async () => {
    try {
      await navigator.clipboard.writeText(adminUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const allProducts = useMemo(
    () => mergeCatalogWithOverrides(BUNDLED_CATALOG, overrides, settings.hiddenIds),
    [overrides, settings.hiddenIds]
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

  const syncHiddenId = async (id: string, shouldHide: boolean) => {
    const nextHidden = parseHiddenIds(settings.hiddenIds);
    const had = nextHidden.has(id);
    if (shouldHide === had) return;
    if (shouldHide) nextHidden.add(id);
    else nextHidden.delete(id);
    const nextSettings: StoreSettings = {
      ...settings,
      hiddenIds: serializeHiddenIds(nextHidden),
    };
    await saveStoreSettings(nextSettings);
    onSettingsUpdated(nextSettings);
  };

  const handleQuickToggle = async (
    item: ProductItem,
    patch: { inStock?: boolean; hidden?: boolean }
  ) => {
    setNotice(null);
    const nextInStock = patch.inStock ?? item.inStock;
    const nextHidden = patch.hidden ?? item.hidden;
    try {
      await saveProductOverride({
        id: item.id,
        title: item.title,
        category: item.category,
        brand: item.brand,
        panelType: item.panelType,
        supplierList: item.supplierList,
        price: Number(item.price) || 0,
        wholesalePrice: Number(item.wholesalePrice) || 0,
        inStock: nextInStock,
        hidden: nextHidden,
        imageUrl: item.imageUrl,
        description: item.description,
        sku: item.sku,
      });
      if (patch.hidden !== undefined) {
        await syncHiddenId(item.id, nextHidden);
      }
      setNotice({
        type: 'ok',
        text:
          patch.hidden !== undefined
            ? nextHidden
              ? `Hidden "${item.title}" from the store.`
              : `Restored "${item.title}" on the store.`
            : `"${item.title}" marked ${nextInStock ? 'In stock' : 'Out of stock'}.`,
      });
      await loadAdminData();
    } catch {
      setNotice({
        type: 'err',
        text: 'Could not update product right now.',
      });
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

      await saveProductOverride({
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
      });

      if (!isNewProduct) {
        await syncHiddenId(id, editingProduct.hidden);
      }

      setEditingProduct(null);
      setIsNewProduct(false);
      setNotice({ type: 'ok', text: isUr ? 'آئٹم محفوظ ہو گیا۔' : 'Product saved directly to your store.' });
      await loadAdminData();
    } catch {
      setNotice({
        type: 'err',
        text: 'Failed to save product.',
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteOverride = async (id: string) => {
    setNotice(null);
    try {
      await deleteProductOverride(id);
      await syncHiddenId(id, false);
      setConfirmDeleteId(null);
      setNotice({ type: 'ok', text: isUr ? 'آئٹم ہٹا دیا گیا۔' : 'Product change removed.' });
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

  const pricedCount = allProducts.filter((p) => p.price > 0).length;
  const newOrderCount = orders.filter((o) => o.status === 'new').length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 text-[#F6EEDC]">
      {/* Hidden file input for JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void handleImportJson(file);
            e.target.value = '';
          }
        }}
      />

      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[rgba(246,238,220,0.2)]">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 font-mono-gallery text-[11px] uppercase tracking-[0.1em] text-[#D9A441] hover:text-[#F6EEDC] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Gallery</span>
          </button>
          <h1 className="font-condensed font-semibold uppercase text-3xl text-[#F6EEDC]">
            Admin Panel — GM Mobile
          </h1>
          <p className="font-mono-gallery text-xs text-[rgba(246,238,220,0.65)] mt-1">
            Direct Dashboard · Vercel &amp; InfinityFree Sync Ready
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-2 bg-[#D9A441] text-[#14213D] hover:bg-[#F6EEDC] px-4 py-2 font-mono-gallery text-xs uppercase font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 border border-[rgba(246,238,220,0.35)] px-4 py-2 font-mono-gallery text-xs uppercase text-[#F6EEDC] hover:border-[#D9A441] hover:text-[#D9A441] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
        </div>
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
          <p className="mb-4 text-sm text-slate-600">Loading store records...</p>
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
              <button
                type="button"
                onClick={() => void loadAdminData(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="bg-[#14213D] text-[#F6EEDC] rounded-xl border border-[#C9A24A]/60 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono-gallery text-[11px] uppercase tracking-[0.12em] text-[#D9A441]">
                Simple Dashboard · Zero Login Setup
              </p>
              <p className="text-sm text-[rgba(246,238,220,0.85)]">
                Changes save instantly in this browser. To publish the same updates on InfinityFree or another device, click <strong>Download store-data.json</strong> and upload it into <code className="text-[#D9A441]">htdocs/</code>.
                {' '}
                <strong className="text-white tabular-nums">{overrides.length}</strong> saved item{overrides.length === 1 ? '' : 's'}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleExportJson()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D9A441] text-[#14213D] px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] hover:bg-[#F6EEDC] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download store-data.json</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyAdminLink()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[rgba(246,238,220,0.35)] text-[#F6EEDC] px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] hover:border-[#D9A441] cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy /admin URL'}</span>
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
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewProduct(false);
                                setImageStatus(null);
                                setEditingProduct({ ...item });
                              }}
                              title="Change picture or edit product"
                              className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 cursor-pointer hover:border-amber-500 transition-colors"
                            >
                              <ProductImage
                                src={item.imageUrl}
                                alt={item.title}
                                category={item.category}
                                className="w-full h-full object-cover"
                              />
                            </button>
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900">
                                {item.title}
                              </div>
                              <div className="text-xs text-slate-500">
                                {item.panelType || 'Standard'}
                                {item.hidden ? ' · Hidden' : ''}
                                {isRemote ? ' · Edited' : ''}
                              </div>
                            </div>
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
                          <button
                            type="button"
                            onClick={() => void handleQuickToggle(item, { inStock: !item.inStock })}
                            title="Click to toggle stock status"
                            className={`px-2 py-1 rounded border cursor-pointer transition-colors ${
                              item.inStock
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            {item.inStock ? 'In stock' : 'Out'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => void handleQuickToggle(item, { hidden: !item.hidden })}
                            title={item.hidden ? 'Show on live store' : 'Hide from live store'}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-amber-700 cursor-pointer"
                          >
                            {item.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            <span>{item.hidden ? 'Show' : 'Hide'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsNewProduct(false);
                              setImageStatus(null);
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
        <>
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

        {/* Dedicated /admin Link & Vercel/InfinityFree JSON Sync */}
        <div className="mt-6 max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Admin Link &amp; InfinityFree Sync
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Open this direct link anytime — no login needed. Hidden from the public storefront navbar.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={adminUrl}
              className="flex-1 h-10 px-3 rounded-lg border border-slate-300 bg-slate-50 text-xs font-mono text-slate-800"
            />
            <button
              type="button"
              onClick={() => void handleCopyAdminLink()}
              className="h-10 px-4 rounded-lg bg-[#14213D] text-[#F6EEDC] hover:bg-[#1E2D4F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-500 font-mono">
            Backup URL: {typeof window !== 'undefined' ? `${window.location.origin}/#/admin` : '/#/admin'}
          </p>

          <div className="pt-5 border-t border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Sync Changes Between Vercel &amp; InfinityFree
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Download <strong>store-data.json</strong> after editing products or prices, then upload it straight into InfinityFree <strong>htdocs/</strong> (or your GitHub <code className="text-slate-800">public/</code> folder for Vercel) so both sites show the exact same catalog.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void handleExportJson()}
                className="h-10 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download store-data.json</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import store-data.json</span>
              </button>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="h-10 px-4 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Local Changes</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleResetAll()}
                    className="h-10 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="h-10 px-3 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        </>
      )}

      {/* PRODUCT EDITOR MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={closeProductEditor}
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
                onClick={closeProductEditor}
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

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-300 bg-white shrink-0">
                  <ProductImage
                    src={editingProduct.imageUrl}
                    alt={editingProduct.title || 'Product preview'}
                    category={editingProduct.category}
                    className="w-full h-full object-cover"
                    eager
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <label className="block text-xs font-semibold text-slate-800">
                    Product Picture
                  </label>
                  <input
                    ref={productImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void handleProductImageUpload(file);
                        e.target.value = '';
                      }
                    }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => productImageInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#14213D] hover:bg-[#1E2D4F] text-[#F6EEDC] px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <ImagePlus className="w-4 h-4 text-[#D9A441]" />
                      <span>{uploadingImage ? 'Compressing...' : 'Upload Picture'}</span>
                    </button>
                    {editingProduct.imageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageStatus(null);
                          setEditingProduct((p) => (p ? { ...p, imageUrl: '' } : null));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Choose a photo from your phone gallery, camera, or computer — auto-resized for fast loading.
                  </p>
                </div>
              </div>

              {imageStatus && (
                <p
                  className={`text-xs px-3 py-2 rounded-lg border ${
                    imageStatus.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {imageStatus.text}
                </p>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Or paste image link (optional)
                </label>
                <input
                  type="text"
                  value={
                    editingProduct.imageUrl?.startsWith('data:image/')
                      ? ''
                      : editingProduct.imageUrl || ''
                  }
                  onChange={(e) => {
                    setImageStatus(null);
                    setEditingProduct((p) =>
                      p ? { ...p, imageUrl: e.target.value } : null
                    );
                  }}
                  placeholder={
                    editingProduct.imageUrl?.startsWith('data:image/')
                      ? 'Custom photo uploaded — paste URL here to replace it'
                      : 'https://...'
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {IMAGE_PRESETS.map((preset) => {
                  const selected = editingProduct.imageUrl === preset.url;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setImageStatus(null);
                        setEditingProduct((p) =>
                          p ? { ...p, imageUrl: preset.url } : null
                        );
                      }}
                      className={`text-[11px] px-2.5 py-1 rounded-md border cursor-pointer transition-colors ${
                        selected
                          ? 'border-amber-600 bg-amber-50 text-amber-900 font-semibold'
                          : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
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
