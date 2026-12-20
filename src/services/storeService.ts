import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  AdminEmailRecord,
  CheckoutFormInput,
  CartLine,
  CartTotals,
  DEFAULT_SETTINGS,
  OrderRecord,
  OrderStatus,
  ProductItem,
  StoreSettings,
} from '../types';
import {
  formatItemsSummary,
  sanitizeDocId,
  sanitizeWhatsappNumber,
} from '../utils/storeLogic';
import {
  getUserEmailInfo,
  isValidAdminEmail,
  normalizeAdminEmail,
} from '../utils/routing';
import {
  restBatchGetDoc,
  restQueryVisibleProducts,
} from './firestoreRest';
import type { User } from 'firebase/auth';

export async function checkUserIsAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  const emailInfo = getUserEmailInfo(user);
  if (emailInfo.email === normalizeAdminEmail(ADMIN_EMAIL) && emailInfo.isVerified) {
    return true;
  }
  try {
    const uidSnap = await getDoc(doc(db, 'admins', user.uid));
    if (uidSnap.exists()) return true;
  } catch {
    // Continue checking email authorization
  }
  if (emailInfo.email && emailInfo.isVerified && isValidAdminEmail(emailInfo.email)) {
    try {
      const emailSnap = await getDoc(doc(db, 'adminEmails', emailInfo.email));
      if (emailSnap.exists()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function loadAdminEmails(): Promise<AdminEmailRecord[]> {
  const path = 'adminEmails';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        email: typeof d.email === 'string' ? d.email : docSnap.id,
        label: typeof d.label === 'string' ? d.label : '',
        createdAtIso:
          d.createdAt instanceof Timestamp ? d.createdAt.toDate().toISOString() : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminEmail(emailRaw: string, labelRaw: string): Promise<AdminEmailRecord> {
  const email = normalizeAdminEmail(emailRaw);
  if (!isValidAdminEmail(email)) {
    throw new Error('Please enter a valid Gmail or email address.');
  }
  const label = labelRaw.trim().slice(0, 60);
  const path = `adminEmails/${email}`;
  try {
    await setDoc(doc(db, 'adminEmails', email), {
      email,
      label,
      createdAt: serverTimestamp(),
    });
    return { email, label, createdAtIso: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminEmail(emailRaw: string): Promise<void> {
  const email = normalizeAdminEmail(emailRaw);
  const path = `adminEmails/${email}`;
  try {
    await deleteDoc(doc(db, 'adminEmails', email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadStoreSettings(): Promise<StoreSettings> {
  try {
    const d = await restBatchGetDoc('settings', 'store');
    if (!d) {
      return DEFAULT_SETTINGS;
    }
    return {
      shopName: typeof d.shopName === 'string' && d.shopName ? d.shopName : DEFAULT_SETTINGS.shopName,
      shopNameUrdu: typeof d.shopNameUrdu === 'string' ? d.shopNameUrdu : DEFAULT_SETTINGS.shopNameUrdu,
      whatsappNumber: typeof d.whatsappNumber === 'string' && d.whatsappNumber ? d.whatsappNumber : DEFAULT_SETTINGS.whatsappNumber,
      phoneDisplay: typeof d.phoneDisplay === 'string' ? d.phoneDisplay : DEFAULT_SETTINGS.phoneDisplay,
      city: typeof d.city === 'string' ? d.city : DEFAULT_SETTINGS.city,
      address: typeof d.address === 'string' ? d.address : DEFAULT_SETTINGS.address,
      announcement: typeof d.announcement === 'string' ? d.announcement : DEFAULT_SETTINGS.announcement,
      currency:
        d.currency === 'USD' || d.currency === 'AED' || d.currency === 'SAR'
          ? d.currency
          : 'PKR',
      deliveryFee: typeof d.deliveryFee === 'number' && d.deliveryFee >= 0 ? d.deliveryFee : DEFAULT_SETTINGS.deliveryFee,
      freeDeliveryThreshold:
        typeof d.freeDeliveryThreshold === 'number' && d.freeDeliveryThreshold >= 0
          ? d.freeDeliveryThreshold
          : DEFAULT_SETTINGS.freeDeliveryThreshold,
      hiddenIds: typeof d.hiddenIds === 'string' ? d.hiddenIds : '',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  const payload = {
    shopName: settings.shopName.trim().slice(0, 80),
    shopNameUrdu: settings.shopNameUrdu.trim().slice(0, 80),
    whatsappNumber: sanitizeWhatsappNumber(settings.whatsappNumber) || '923090798027',
    phoneDisplay: settings.phoneDisplay.trim().slice(0, 28),
    city: settings.city.trim().slice(0, 60),
    address: settings.address.trim().slice(0, 220),
    announcement: settings.announcement.trim().slice(0, 160),
    currency: settings.currency,
    deliveryFee: Math.max(0, Math.min(100000, Math.round(settings.deliveryFee))),
    freeDeliveryThreshold: Math.max(
      0,
      Math.min(10000000, Math.round(settings.freeDeliveryThreshold))
    ),
    hiddenIds: (settings.hiddenIds || '').trim().slice(0, 4000),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'store'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapDocToProduct(id: string, d: Record<string, unknown>): ProductItem {
  return {
    id,
    title: typeof d.title === 'string' ? d.title : 'Untitled',
    category:
      d.category === 'panels' ||
      d.category === 'accessories' ||
      d.category === 'covers' ||
      d.category === 'speakers-mics' ||
      d.category === 'chargers' ||
      d.category === 'parts'
        ? d.category
        : 'accessories',
    brand: typeof d.brand === 'string' ? d.brand : 'Universal',
    panelType: typeof d.panelType === 'string' ? d.panelType : undefined,
    supplierList: typeof d.supplierList === 'string' ? d.supplierList : undefined,
    price: typeof d.price === 'number' ? d.price : 0,
    wholesalePrice: typeof d.wholesalePrice === 'number' ? d.wholesalePrice : undefined,
    inStock: typeof d.inStock === 'boolean' ? d.inStock : true,
    hidden: typeof d.hidden === 'boolean' ? d.hidden : false,
    imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : undefined,
    description: typeof d.description === 'string' ? d.description : undefined,
    sku: typeof d.sku === 'string' ? d.sku : undefined,
    hasOverride: true,
    updatedAt:
      d.updatedAt instanceof Timestamp
        ? d.updatedAt.toDate().toISOString()
        : typeof d.updatedAt === 'string'
        ? d.updatedAt
        : undefined,
  };
}

export async function loadPublicProductOverrides(): Promise<ProductItem[]> {
  try {
    const rows = await restQueryVisibleProducts(250);
    return rows.map((row) => mapDocToProduct(row.id, row.data));
  } catch {
    return [];
  }
}

export async function loadAdminProductOverrides(): Promise<ProductItem[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) =>
      mapDocToProduct(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProductOverride(
  product: Omit<ProductItem, 'hasOverride' | 'isBundled' | 'updatedAt'>,
  isExistingRemote: boolean
): Promise<string> {
  const docId = sanitizeDocId(product.id || product.title);
  const path = `products/${docId}`;

  const common = {
    title: product.title.trim().slice(0, 120),
    category: product.category,
    brand: product.brand.trim().slice(0, 40) || 'Universal',
    panelType: (product.panelType || '').trim().slice(0, 30),
    supplierList: (product.supplierList || '').trim().slice(0, 40),
    price: Math.max(0, Math.min(5000000, Math.round(product.price))),
    wholesalePrice: Math.max(
      0,
      Math.min(5000000, Math.round(product.wholesalePrice || 0))
    ),
    inStock: Boolean(product.inStock),
    hidden: Boolean(product.hidden),
    imageUrl: (product.imageUrl || '').trim().slice(0, 500),
    description: (product.description || '').trim().slice(0, 500),
    sku: (product.sku || '').trim().slice(0, 48),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExistingRemote) {
      await updateDoc(doc(db, 'products', docId), common);
    } else {
      await setDoc(doc(db, 'products', docId), {
        ...common,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(
      error,
      isExistingRemote ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteProductOverride(productId: string): Promise<void> {
  const docId = sanitizeDocId(productId);
  const path = `products/${docId}`;
  try {
    await deleteDoc(doc(db, 'products', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitCustomerOrder(params: {
  orderNumber: string;
  form: CheckoutFormInput;
  lines: CartLine[];
  totals: CartTotals;
  settings: StoreSettings;
}): Promise<{ saved: boolean; orderId: string }> {
  const orderId = sanitizeDocId(params.orderNumber);
  const path = `orders/${orderId}`;
  const itemsText = formatItemsSummary(params.lines, params.settings.currency);

  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderNumber: params.orderNumber.slice(0, 32),
      customerName: params.form.customerName.trim().slice(0, 80),
      customerPhone: params.form.customerPhone.trim().slice(0, 24),
      city: params.form.city.trim().slice(0, 60),
      address: params.form.address.trim().slice(0, 240),
      notes: params.form.notes.trim().slice(0, 300),
      paymentMethod: params.form.paymentMethod,
      itemsText: itemsText.slice(0, 2400),
      itemCount: Math.max(1, Math.min(500, params.totals.itemCount)),
      subtotal: Math.max(0, Math.round(params.totals.pricedSubtotal)),
      deliveryFee: Math.max(0, Math.round(params.totals.deliveryFee)),
      total: Math.max(0, Math.round(params.totals.grandTotal)),
      hasQuoteItems: Boolean(params.totals.hasQuoteItems),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { saved: true, orderId };
  } catch (error) {
    console.warn('Order saved locally only (Firestore unavailable):', error);
    return { saved: false, orderId };
  }
}

export async function loadOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        orderNumber: typeof d.orderNumber === 'string' ? d.orderNumber : docSnap.id,
        customerName: typeof d.customerName === 'string' ? d.customerName : '',
        customerPhone: typeof d.customerPhone === 'string' ? d.customerPhone : '',
        city: typeof d.city === 'string' ? d.city : '',
        address: typeof d.address === 'string' ? d.address : '',
        notes: typeof d.notes === 'string' ? d.notes : '',
        paymentMethod: d.paymentMethod === 'advance' ? 'advance' : 'cod',
        itemsText: typeof d.itemsText === 'string' ? d.itemsText : '',
        itemCount: typeof d.itemCount === 'number' ? d.itemCount : 0,
        subtotal: typeof d.subtotal === 'number' ? d.subtotal : 0,
        deliveryFee: typeof d.deliveryFee === 'number' ? d.deliveryFee : 0,
        total: typeof d.total === 'number' ? d.total : 0,
        hasQuoteItems: Boolean(d.hasQuoteItems),
        status:
          d.status === 'confirmed' ||
          d.status === 'shipped' ||
          d.status === 'delivered' ||
          d.status === 'cancelled'
            ? d.status
            : 'new',
        createdAtMs:
          d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusAdmin(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderAdmin(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
