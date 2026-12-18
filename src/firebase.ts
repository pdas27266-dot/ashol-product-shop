import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  AdminExpense,
  AdminModerator,
  DeliveryZone,
  ExpenseCategory,
  HeroBannerActionType,
  HeroBannerSlide,
  HeroBannerTheme,
  OrderItemSnapshot,
  OrderRecord,
  OrderStatus,
  PanelAccessProfile,
  Product,
  StoreCategory,
  StoreSettings,
  UserProfileData,
} from './types/store';
import { BD_PHONE_REGEX, normalizeBangladeshPhone } from './utils/commerce';
import { isAuthorizedAdminEmail } from './utils/admin';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

// Blueprint-synchronized sanitization helpers
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SAFE_CAT_ID_REGEX = /^[a-z0-9_-]{1,48}$/;
const SAFE_EMAIL_ID_REGEX = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const ORDER_ID_REGEX = /^APS-\d{6}-\d{4}$/;

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function sanitizeSlug(raw: string, fallback: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return clean || fallback;
}

function sanitizeCategoryId(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return SAFE_CAT_ID_REGEX.test(clean) ? clean : 'skincare';
}

function sanitizeWishlistIds(ids: string[]): string[] {
  const unique = new Set<string>();
  for (const raw of ids) {
    const clean = raw.trim().slice(0, 64);
    if (clean && SAFE_ID_REGEX.test(clean)) {
      unique.add(clean);
    }
    if (unique.size >= 50) break;
  }
  return Array.from(unique);
}

function sanitizePhoneOrEmpty(raw: string): string {
  const normalized = normalizeBangladeshPhone(raw.trim()).slice(0, 20);
  if (!normalized) return '';
  return BD_PHONE_REGEX.test(normalized) ? normalized : '';
}

function timestampToIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value) {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapOrderItems(rawItems: unknown, itemLines: string[]): OrderItemSnapshot[] {
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    return rawItems.slice(0, 25).map((entry, idx) => {
      const item = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      return {
        productId: String(item.productId || `line-${idx}`),
        nameEn: String(item.nameEn || itemLines[idx] || 'Product'),
        nameBn: String(item.nameBn || item.nameEn || itemLines[idx] || 'প্রোডাক্ট'),
        packEn: String(item.packEn || ''),
        packBn: String(item.packBn || item.packEn || ''),
        unitPrice: Number(item.unitPrice || 0),
        quantity: Math.max(1, Number(item.quantity || 1)),
        lineTotal: Number(item.lineTotal || 0),
      };
    });
  }
  return itemLines.map((line, index) => ({
    productId: `line-${index}`,
    nameEn: line,
    nameBn: line,
    packEn: '',
    packBn: '',
    unitPrice: 0,
    quantity: 1,
    lineTotal: 0,
  }));
}

function mapOrderDoc(docId: string, data: Record<string, unknown>, fallbackUid = ''): OrderRecord {
  const itemLines: string[] = Array.isArray(data.itemLines)
    ? data.itemLines.map(String)
    : [];
  return {
    orderId: String(data.orderId || docId),
    userId: String(data.userId || fallbackUid),
    customerName: String(data.customerName || ''),
    phone: String(data.phone || ''),
    district: typeof data.district === 'string' && data.district ? data.district : undefined,
    thana: typeof data.thana === 'string' && data.thana ? data.thana : undefined,
    address: String(data.address || ''),
    deliveryZone: data.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria',
    deliveryCharge: Number(data.deliveryCharge ?? 70),
    subtotal: Number(data.subtotal || 0),
    total: Number(data.total || 0),
    itemCount: Number(data.itemCount || itemLines.length || 1),
    itemLines,
    items: mapOrderItems(data.items, itemLines),
    status: (data.status as OrderStatus) || 'pending',
    source: data.source === 'manual' ? 'manual' : 'storefront',
    createdAtIso: timestampToIso(data.createdAt),
    syncedToCloud: true,
  };
}

function mapProductDoc(docId: string, data: Record<string, unknown>, buyPrice?: number): Product {
  const nameEn = String(data.nameEn || 'Cosmetics Product');
  const nameBn = String(data.nameBn || nameEn);
  const packEn = String(data.packEn || 'Standard Pack');
  const packBn = String(data.packBn || packEn);
  const price = Math.max(1, Number(data.price || 1));
  const originalPrice = Math.max(price, Number(data.originalPrice || price));
  const stock = Math.max(0, Math.round(Number(data.stock ?? 0)));
  const maxStock = Math.max(1, Math.round(Number(data.maxStock ?? Math.max(stock, 20))));

  const mapped: Product = {
    id: String(data.id || docId),
    slug: String(data.slug || docId),
    category: String(data.category || 'skincare'),
    name: { en: nameEn, bn: nameBn },
    packInfo: { en: packEn, bn: packBn },
    price,
    originalPrice,
    stock,
    maxStock,
    isFlashSale: Boolean(data.isFlashSale),
    authenticLabel: { en: '100% Authentic Product', bn: '১০০% আসল প্রোডাক্ট' },
    origin: { en: 'Imported Authentic Cosmetics', bn: 'আমদানিকৃত আসল কসমেটিক্স' },
    skinType: {
      en: typeof data.skinTypeEn === 'string' && data.skinTypeEn ? data.skinTypeEn : 'All Skin Types',
      bn: typeof data.skinTypeBn === 'string' && data.skinTypeBn ? data.skinTypeBn : 'সব ধরনের ত্বকের জন্য উপযোগী',
    },
    usageGuide: {
      en:
        typeof data.usageGuideEn === 'string' && data.usageGuideEn
          ? data.usageGuideEn
          : 'Apply gently on clean skin as part of your daily skincare routine.',
      bn:
        typeof data.usageGuideBn === 'string' && data.usageGuideBn
          ? data.usageGuideBn
          : 'পরিষ্কার ত্বকে নিয়মিত স্কিনকেয়ার রুটিনের অংশ হিসেবে ব্যবহার করুন।',
    },
    ingredients: {
      en: 'Dermatologically tested authentic cosmetic formulation.',
      bn: 'ত্বকের জন্য নিরাপদ আসল কসমেটিক্স ফর্মুলা।',
    },
    description: {
      en:
        typeof data.descriptionEn === 'string' && data.descriptionEn
          ? data.descriptionEn
          : `${nameEn} (${packEn}) — 100% authentic product from Ashol Product Shop with nationwide Cash on Delivery.`,
      bn:
        typeof data.descriptionBn === 'string' && data.descriptionBn
          ? data.descriptionBn
          : `${nameBn} (${packBn}) — আসল প্রোডাক্ট শপের ১০০% অরিজিনাল পণ্য, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।`,
    },
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
  };

  if (typeof buyPrice === 'number') {
    mapped.buyPrice = buyPrice;
  }

  return mapped;
}

function mapCategoryDoc(docId: string, data: Record<string, unknown>): StoreCategory {
  return {
    id: String(data.id || docId),
    name: {
      en: String(data.nameEn || docId),
      bn: String(data.nameBn || data.nameEn || docId),
    },
    order: Math.max(0, Math.round(Number(data.order ?? 0))),
  };
}

function mapBannerDoc(docId: string, data: Record<string, unknown>): HeroBannerSlide {
  const actionRaw = String(data.actionType || 'shop');
  const actionType: HeroBannerActionType =
    actionRaw === 'category' || actionRaw === 'whatsapp' ? actionRaw : 'shop';
  const themeRaw = String(data.theme || 'dark');
  const theme: HeroBannerTheme =
    themeRaw === 'light' || themeRaw === 'orange' ? themeRaw : 'dark';

  const slide: HeroBannerSlide = {
    id: String(data.id || docId),
    badge: {
      en: String(data.badgeEn || ''),
      bn: String(data.badgeBn || ''),
    },
    title: {
      en: String(data.titleEn || 'Ashol Product Shop'),
      bn: String(data.titleBn || 'আসল প্রোডাক্ট শপ'),
    },
    subtitle: {
      en: String(data.subtitleEn || ''),
      bn: String(data.subtitleBn || ''),
    },
    ctaLabel: {
      en: String(data.ctaEn || 'Shop Now'),
      bn: String(data.ctaBn || 'এখনই কিনুন'),
    },
    actionType,
    targetCategory:
      typeof data.targetCategory === 'string' && data.targetCategory
        ? data.targetCategory
        : undefined,
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    theme,
    active: data.active !== false,
    order: Math.max(0, Math.round(Number(data.order ?? 0))),
  };

  if (typeof data.secondaryCtaEn === 'string' && data.secondaryCtaEn.trim()) {
    slide.secondaryCtaLabel = {
      en: data.secondaryCtaEn,
      bn:
        typeof data.secondaryCtaBn === 'string' && data.secondaryCtaBn.trim()
          ? data.secondaryCtaBn
          : data.secondaryCtaEn,
    };
  }

  return slide;
}

// =========================================================================
// Auth Helpers
// =========================================================================

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function identifierToSyntheticEmail(identifier: string): string {
  const trimmed = identifier.trim().toLowerCase();
  if (SAFE_EMAIL_ID_REGEX.test(trimmed)) return trimmed;
  const phone = normalizeBangladeshPhone(trimmed);
  if (BD_PHONE_REGEX.test(phone)) {
    return `${phone.replace(/[^0-9]/g, '')}@asholproduct.local`;
  }
  const safeUser = trimmed.replace(/[^a-z0-9._-]/g, '');
  return `${safeUser || 'user'}@asholproduct.local`;
}

export async function registerWithFirebasePassword(
  fullName: string,
  identifier: string,
  password: string
): Promise<User> {
  const email = identifierToSyntheticEmail(identifier);
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (fullName.trim()) {
    await updateProfile(cred.user, { displayName: clampString(fullName, 80) }).catch(() => undefined);
  }
  return cred.user;
}

export async function loginWithFirebasePassword(
  identifier: string,
  password: string
): Promise<User> {
  const email = identifierToSyntheticEmail(identifier);
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

// =========================================================================
// Public Storefront Cloud Reads (Zero Auth Required — Works 100% on Vercel)
// =========================================================================

export async function fetchStorefrontProductsFromFirestore(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function fetchStorefrontCategoriesFromFirestore(): Promise<StoreCategory[]> {
  try {
    const q = query(collection(db, 'categories'), orderBy('order', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCategoryDoc(d.id, d.data() as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function fetchStorefrontBannersFromFirestore(): Promise<HeroBannerSlide[]> {
  try {
    const q = query(collection(db, 'heroBanners'), orderBy('order', 'asc'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapBannerDoc(d.id, d.data() as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function fetchPublicSettingsFromFirestore(): Promise<StoreSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'public'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      announcementEn: String(data.announcementEn || ''),
      announcementBn: String(data.announcementBn || ''),
      brahmanbariaDeliveryFee: Number(data.brahmanbariaDeliveryFee ?? 70),
      outsideDeliveryFee: Number(data.outsideDeliveryFee ?? 120),
      whatsappNumber: String(data.whatsappNumber || '01789631882'),
      lowStockThreshold: Math.max(1, Math.round(Number(data.lowStockThreshold ?? 10))),
      seoTitleEn: typeof data.seoTitleEn === 'string' ? data.seoTitleEn : undefined,
      seoTitleBn: typeof data.seoTitleBn === 'string' ? data.seoTitleBn : undefined,
      seoDescriptionEn: typeof data.seoDescriptionEn === 'string' ? data.seoDescriptionEn : undefined,
      seoDescriptionBn: typeof data.seoDescriptionBn === 'string' ? data.seoDescriptionBn : undefined,
      seoKeywords: typeof data.seoKeywords === 'string' ? data.seoKeywords : undefined,
      googleSiteVerification:
        typeof data.googleSiteVerification === 'string' ? data.googleSiteVerification : undefined,
      googleAnalyticsId:
        typeof data.googleAnalyticsId === 'string' ? data.googleAnalyticsId : undefined,
      facebookPixelId:
        typeof data.facebookPixelId === 'string' ? data.facebookPixelId : undefined,
    };
  } catch {
    return null;
  }
}

// =========================================================================
// Customer Profile, Wishlist, COD Orders & Public Order Tracking
// =========================================================================

export async function fetchOrCreateUserProfile(
  user: User,
  localWishlistIds: string[]
): Promise<UserProfileData> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'Customer').slice(0, 80),
        email: String(data.email || user.email || '').slice(0, 120),
        phone: String(data.phone || '').slice(0, 20),
        district: typeof data.district === 'string' ? data.district.slice(0, 60) : 'Brahmanbaria',
        thana: typeof data.thana === 'string' ? data.thana.slice(0, 80) : '',
        address: String(data.address || '').slice(0, 300),
        deliveryZone: data.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria',
        wishlistIds: Array.isArray(data.wishlistIds)
          ? sanitizeWishlistIds(data.wishlistIds.map(String))
          : [],
      };
    }

    const sanitizedWishlist = sanitizeWishlistIds(localWishlistIds);
    const initialProfile: UserProfileData = {
      uid: user.uid,
      displayName: clampString(user.displayName || 'Customer', 80) || 'Customer',
      email: clampString(user.email || 'customer@asholproductshop.com', 120),
      phone: '',
      district: 'Brahmanbaria',
      thana: '',
      address: '',
      deliveryZone: 'brahmanbaria',
      wishlistIds: sanitizedWishlist,
    };

    await setDoc(ref, {
      uid: initialProfile.uid,
      displayName: initialProfile.displayName,
      email: initialProfile.email,
      phone: initialProfile.phone,
      district: initialProfile.district,
      thana: initialProfile.thana,
      address: initialProfile.address,
      deliveryZone: initialProfile.deliveryZone,
      wishlistIds: initialProfile.wishlistIds,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserDeliveryProfile(
  uid: string,
  payload: {
    displayName: string;
    phone: string;
    district?: string;
    thana?: string;
    address: string;
    deliveryZone: DeliveryZone;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safeName = clampString(payload.displayName, 80) || 'Customer';
  const safePhone = sanitizePhoneOrEmpty(payload.phone);
  const safeDistrict = clampString(payload.district || 'Brahmanbaria', 60);
  const safeThana = clampString(payload.thana || '', 80);
  const safeAddress = clampString(payload.address, 300);
  const safeZone: DeliveryZone = payload.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria';

  try {
    await updateDoc(ref, {
      displayName: safeName,
      phone: safePhone,
      district: safeDistrict,
      thana: safeThana,
      address: safeAddress,
      deliveryZone: safeZone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncWishlistToProfile(uid: string, wishlistIds: string[]): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      wishlistIds: sanitizeWishlistIds(wishlistIds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function buildFirestoreOrderPayload(order: OrderRecord, uidOrGuest: string): Record<string, unknown> {
  const safeItemLines = order.itemLines
    .map((line) => clampString(line, 200))
    .filter(Boolean)
    .slice(0, 25);

  const safePhone = normalizeBangladeshPhone(order.phone).slice(0, 20);
  const safeDeliveryCharge = Math.max(0, Math.min(1000, Math.round(order.deliveryCharge)));
  const safeSubtotal = Math.max(1, Math.min(500000, Math.round(order.subtotal)));
  const safeTotal = safeSubtotal + safeDeliveryCharge;
  const safeItemCount = Math.max(1, Math.min(100, Math.round(order.itemCount)));
  const rawAddress = clampString(order.address, 300);
  const safeAddress = rawAddress.length >= 5 ? rawAddress : `${rawAddress} (BD)`.trim();
  const safeName = clampString(order.customerName, 80);

  const payload: Record<string, unknown> = {
    orderId: order.orderId,
    userId: uidOrGuest,
    customerName: safeName.length >= 2 ? safeName : 'Customer',
    phone: safePhone,
    address: safeAddress,
    deliveryZone: order.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria',
    deliveryCharge: safeDeliveryCharge,
    subtotal: safeSubtotal,
    total: safeTotal,
    itemCount: safeItemCount,
    itemLines: safeItemLines.length > 0 ? safeItemLines : ['Order Item'],
    items: (order.items || []).slice(0, 25).map((item) => ({
      productId: clampString(item.productId, 64),
      nameEn: clampString(item.nameEn, 120),
      nameBn: clampString(item.nameBn, 120),
      packEn: clampString(item.packEn, 80),
      packBn: clampString(item.packBn, 80),
      unitPrice: Math.max(0, Math.round(item.unitPrice)),
      quantity: Math.max(1, Math.round(item.quantity)),
      lineTotal: Math.max(0, Math.round(item.lineTotal)),
    })),
    source: order.source === 'manual' ? 'manual' : 'storefront',
    status: order.status || 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (order.district && order.district.trim()) {
    payload.district = clampString(order.district, 60);
  }
  if (order.thana && order.thana.trim()) {
    payload.thana = clampString(order.thana, 80);
  }

  return payload;
}

export async function createOrderInFirestore(
  order: OrderRecord,
  uidOrGuest: string = 'guest'
): Promise<void> {
  if (!ORDER_ID_REGEX.test(order.orderId)) {
    throw new Error('Invalid order ID format.');
  }
  const path = `orders/${order.orderId}`;
  const orderPayload = buildFirestoreOrderPayload(order, uidOrGuest);

  try {
    await setDoc(doc(db, 'orders', order.orderId), orderPayload);
    // Write PII-free public status mirror for order tracking
    await setDoc(doc(db, 'orderStatus', order.orderId), {
      orderId: order.orderId,
      status: orderPayload.status,
      deliveryZone: orderPayload.deliveryZone,
      total: orderPayload.total,
      itemCount: orderPayload.itemCount,
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) =>
      mapOrderDoc(docSnap.id, docSnap.data() as Record<string, unknown>, uid)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelOrderInFirestore(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  const ref = doc(db, 'orders', orderId);
  try {
    await updateDoc(ref, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'orderStatus', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupOrderInFirestore(orderId: string): Promise<OrderRecord | null> {
  const cleanId = orderId.trim().toUpperCase();
  if (!ORDER_ID_REGEX.test(cleanId)) {
    return null;
  }

  // Signed-in customer/admin gets full order doc if authorized
  if (auth.currentUser) {
    try {
      const snap = await getDoc(doc(db, 'orders', cleanId));
      if (snap.exists()) {
        return mapOrderDoc(snap.id, snap.data() as Record<string, unknown>);
      }
    } catch {
      // Fall through to PII-free public status lookup
    }
  }

  // Guest / public exact-ID lookup via PII-free /orderStatus/{orderId}
  try {
    const statusSnap = await getDoc(doc(db, 'orderStatus', cleanId));
    if (!statusSnap.exists()) return null;
    const data = statusSnap.data() as Record<string, unknown>;
    return {
      orderId: String(data.orderId || cleanId),
      customerName: '',
      phone: '',
      address: '',
      deliveryZone: data.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria',
      deliveryCharge: data.deliveryZone === 'outside' ? 120 : 70,
      subtotal: Math.max(0, Number(data.total || 0) - (data.deliveryZone === 'outside' ? 120 : 70)),
      total: Number(data.total || 0),
      itemCount: Number(data.itemCount || 1),
      itemLines: [],
      items: [],
      status: (data.status as OrderStatus) || 'pending',
      createdAtIso: timestampToIso(data.updatedAt),
      syncedToCloud: true,
    };
  } catch {
    return null;
  }
}

// =========================================================================
// Moderator Self-Verification (Cloud RBAC — Works 100% on Vercel)
// =========================================================================

export async function fetchMyModeratorAccessFromFirestore(
  fbUser: User
): Promise<PanelAccessProfile | null> {
  if (!fbUser.emailVerified || !fbUser.email) return null;
  const normalizedEmail = fbUser.email.trim().toLowerCase();
  if (isAuthorizedAdminEmail(normalizedEmail) || !SAFE_EMAIL_ID_REGEX.test(normalizedEmail)) {
    return null;
  }

  try {
    const snap = await getDoc(doc(db, 'moderators', normalizedEmail));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    if (data.active !== true) return null;
    return {
      role: 'moderator',
      displayName: String(data.fullName || fbUser.displayName || 'Moderator'),
      identifier: normalizedEmail,
      email: normalizedEmail,
      permissions: {
        manageOrders: Boolean(data.manageOrders),
        manageProducts: Boolean(data.manageProducts),
        viewFinance: Boolean(data.viewFinance),
      },
    };
  } catch {
    return null;
  }
}

// =========================================================================
// Role-Protected Admin & Moderator Cloud CRUD (Rules-Enforced on Server)
// =========================================================================

function assertVerifiedFirebaseUser(): User {
  const cur = auth.currentUser;
  if (!cur || !cur.emailVerified) {
    throw new Error('Access Denied: verified Google account required.');
  }
  return cur;
}

function assertCurrentFirebaseAdmin(): User {
  const cur = assertVerifiedFirebaseUser();
  if (!isAuthorizedAdminEmail(cur.email)) {
    throw new Error('Access Denied: authorized super admin required.');
  }
  return cur;
}

export async function fetchAllOrdersForAdmin(): Promise<OrderRecord[]> {
  assertVerifiedFirebaseUser();
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) =>
      mapOrderDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  assertVerifiedFirebaseUser();
  if (!ORDER_ID_REGEX.test(orderId)) return;
  const path = `orders/${orderId}`;
  const ref = doc(db, 'orders', orderId);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) return;
    await updateDoc(ref, {
      status,
      updatedAt: serverTimestamp(),
    });
    const statusRef = doc(db, 'orderStatus', orderId);
    const statusSnap = await getDoc(statusRef).catch(() => null);
    if (statusSnap && statusSnap.exists()) {
      await updateDoc(statusRef, {
        status,
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    } else {
      const orderData = existing.data() as Record<string, unknown>;
      await setDoc(statusRef, {
        orderId,
        status,
        deliveryZone: orderData.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria',
        total: Number(orderData.total || 1),
        itemCount: Math.max(1, Math.round(Number(orderData.itemCount || 1))),
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createManualOrderInFirestore(order: OrderRecord): Promise<void> {
  assertVerifiedFirebaseUser();
  await createOrderInFirestore({ ...order, source: 'manual' }, 'manual');
}

export async function fetchAdminProductsFromFirestore(): Promise<Product[]> {
  assertVerifiedFirebaseUser();
  try {
    const [prodSnap, costSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), limit(100))),
      getDocs(query(collection(db, 'adminProductCosts'), limit(100))).catch(() => null),
    ]);
    const costMap = new Map<string, number>();
    if (costSnap) {
      for (const c of costSnap.docs) {
        const d = c.data() as Record<string, unknown>;
        costMap.set(c.id, Number(d.buyPrice ?? 0));
      }
    }
    return prodSnap.docs.map((d) =>
      mapProductDoc(d.id, d.data() as Record<string, unknown>, costMap.get(d.id))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function syncProductToFirestore(product: Product): Promise<void> {
  assertVerifiedFirebaseUser();
  if (!SAFE_ID_REGEX.test(product.id)) return;
  const productPath = `products/${product.id}`;
  const costPath = `adminProductCosts/${product.id}`;

  const safeNameEn = clampString(product.name.en, 120);
  const safeNameBn = clampString(product.name.bn || product.name.en, 120);
  const safePackEn = clampString(product.packInfo.en || '1 Pack', 80);
  const safePackBn = clampString(product.packInfo.bn || safePackEn, 80);
  const safePrice = Math.max(1, Math.min(200000, Math.round(product.price)));
  const safeOriginalPrice = Math.max(
    safePrice,
    Math.min(300000, Math.round(product.originalPrice || safePrice))
  );
  const safeStock = Math.max(0, Math.min(10000, Math.round(product.stock)));
  const safeMaxStock = Math.max(1, Math.min(10000, Math.round(product.maxStock || Math.max(safeStock, 20))));

  const publicDoc: Record<string, unknown> = {
    id: product.id,
    slug: sanitizeSlug(product.slug || product.id, product.id.toLowerCase()),
    category: sanitizeCategoryId(product.category),
    nameEn: safeNameEn.length >= 2 ? safeNameEn : `${safeNameEn} Item`.trim(),
    nameBn: safeNameBn.length >= 2 ? safeNameBn : `${safeNameBn} পণ্য`.trim(),
    packEn: safePackEn || '1 Pack',
    packBn: safePackBn || '১ প্যাক',
    price: safePrice,
    originalPrice: safeOriginalPrice,
    stock: safeStock,
    maxStock: safeMaxStock,
    isFlashSale: Boolean(product.isFlashSale),
    updatedAt: serverTimestamp(),
  };

  if (product.imageUrl && product.imageUrl.length <= 490000) {
    publicDoc.imageUrl = product.imageUrl;
  }
  if (product.skinType?.en) publicDoc.skinTypeEn = clampString(product.skinType.en, 200);
  if (product.skinType?.bn) publicDoc.skinTypeBn = clampString(product.skinType.bn, 200);
  if (product.usageGuide?.en) publicDoc.usageGuideEn = clampString(product.usageGuide.en, 400);
  if (product.usageGuide?.bn) publicDoc.usageGuideBn = clampString(product.usageGuide.bn, 400);
  if (product.description?.en) publicDoc.descriptionEn = clampString(product.description.en, 500);
  if (product.description?.bn) publicDoc.descriptionBn = clampString(product.description.bn, 500);

  try {
    await setDoc(doc(db, 'products', product.id), publicDoc);
    await setDoc(doc(db, 'adminProductCosts', product.id), {
      productId: product.id,
      buyPrice: Math.max(0, Math.min(200000, Math.round(product.buyPrice ?? 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${productPath}|${costPath}`);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  assertVerifiedFirebaseUser();
  if (!SAFE_ID_REGEX.test(productId)) return;
  try {
    await deleteDoc(doc(db, 'products', productId));
    await deleteDoc(doc(db, 'adminProductCosts', productId)).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function ensureProductsSeededInFirestore(seedProducts: Product[]): Promise<void> {
  assertVerifiedFirebaseUser();
  const snap = await getDocs(query(collection(db, 'products'), limit(1)));
  if (!snap.empty) return;
  await Promise.all(seedProducts.map((p) => syncProductToFirestore(p)));
}

// Categories CRUD
export async function saveCategoryToFirestore(category: StoreCategory): Promise<void> {
  assertVerifiedFirebaseUser();
  const safeId = sanitizeCategoryId(category.id);
  const path = `categories/${safeId}`;
  try {
    await setDoc(doc(db, 'categories', safeId), {
      id: safeId,
      nameEn: clampString(category.name.en, 60) || safeId,
      nameBn: clampString(category.name.bn || category.name.en, 60) || safeId,
      order: Math.max(0, Math.min(500, Math.round(category.order))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  assertVerifiedFirebaseUser();
  const safeId = sanitizeCategoryId(categoryId);
  try {
    await deleteDoc(doc(db, 'categories', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${safeId}`);
  }
}

export async function ensureCategoriesSeededInFirestore(
  seedCategories: StoreCategory[]
): Promise<void> {
  assertVerifiedFirebaseUser();
  const snap = await getDocs(query(collection(db, 'categories'), limit(1)));
  if (!snap.empty) return;
  await Promise.all(seedCategories.map((c) => saveCategoryToFirestore(c)));
}

// Hero Banners CRUD
export async function saveBannerToFirestore(banner: HeroBannerSlide): Promise<void> {
  assertVerifiedFirebaseUser();
  if (!SAFE_ID_REGEX.test(banner.id)) return;
  const path = `heroBanners/${banner.id}`;
  const titleEn = clampString(banner.title.en, 120);
  const titleBn = clampString(banner.title.bn || banner.title.en, 120);

  const payload: Record<string, unknown> = {
    id: banner.id,
    badgeEn: clampString(banner.badge.en, 120),
    badgeBn: clampString(banner.badge.bn, 120),
    titleEn: titleEn.length >= 2 ? titleEn : 'Ashol Product Shop',
    titleBn: titleBn.length >= 2 ? titleBn : 'আসল প্রোডাক্ট শপ',
    subtitleEn: clampString(banner.subtitle.en, 200),
    subtitleBn: clampString(banner.subtitle.bn, 200),
    ctaEn: clampString(banner.ctaLabel.en, 60) || 'Shop Now',
    ctaBn: clampString(banner.ctaLabel.bn || banner.ctaLabel.en, 60) || 'এখনই কিনুন',
    actionType: banner.actionType,
    theme: banner.theme,
    active: Boolean(banner.active),
    order: Math.max(0, Math.min(100, Math.round(banner.order))),
    updatedAt: serverTimestamp(),
  };

  if (banner.secondaryCtaLabel?.en?.trim()) {
    payload.secondaryCtaEn = clampString(banner.secondaryCtaLabel.en, 60);
    payload.secondaryCtaBn = clampString(
      banner.secondaryCtaLabel.bn || banner.secondaryCtaLabel.en,
      60
    );
  }
  if (banner.targetCategory?.trim()) {
    payload.targetCategory = sanitizeCategoryId(banner.targetCategory);
  }
  if (banner.imageUrl && banner.imageUrl.length <= 490000) {
    payload.imageUrl = banner.imageUrl;
  }

  try {
    await setDoc(doc(db, 'heroBanners', banner.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBannerFromFirestore(bannerId: string): Promise<void> {
  assertVerifiedFirebaseUser();
  if (!SAFE_ID_REGEX.test(bannerId)) return;
  try {
    await deleteDoc(doc(db, 'heroBanners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `heroBanners/${bannerId}`);
  }
}

export async function ensureBannersSeededInFirestore(
  seedBanners: HeroBannerSlide[]
): Promise<void> {
  assertVerifiedFirebaseUser();
  const snap = await getDocs(query(collection(db, 'heroBanners'), limit(1)));
  if (!snap.empty) return;
  await Promise.all(seedBanners.map((b) => saveBannerToFirestore(b)));
}

// Storefront & SEO Settings (Super Admin Only)
export async function saveAdminSettingsToFirestore(settings: StoreSettings): Promise<void> {
  assertCurrentFirebaseAdmin();
  const path = 'storeSettings/public';
  const annEn = clampString(settings.announcementEn, 220);
  const annBn = clampString(settings.announcementBn, 220);
  const whatsapp = clampString(settings.whatsappNumber || '01789631882', 20);

  const payload: Record<string, unknown> = {
    announcementEn: annEn.length >= 5 ? annEn : 'Authentic Cosmetics · Cash on Delivery',
    announcementBn: annBn.length >= 5 ? annBn : '১০০% আসল কসমেটিক্স · ক্যাশ অন ডেলিভারি',
    brahmanbariaDeliveryFee: Math.max(0, Math.min(1000, Math.round(settings.brahmanbariaDeliveryFee))),
    outsideDeliveryFee: Math.max(0, Math.min(1000, Math.round(settings.outsideDeliveryFee))),
    whatsappNumber: whatsapp.length >= 11 ? whatsapp : '01789631882',
    lowStockThreshold: Math.max(1, Math.min(500, Math.round(settings.lowStockThreshold || 10))),
    seoTitleEn: clampString(settings.seoTitleEn || '', 80),
    seoTitleBn: clampString(settings.seoTitleBn || '', 80),
    seoDescriptionEn: clampString(settings.seoDescriptionEn || '', 180),
    seoDescriptionBn: clampString(settings.seoDescriptionBn || '', 180),
    seoKeywords: clampString(settings.seoKeywords || '', 300),
    googleSiteVerification: clampString(settings.googleSiteVerification || '', 120),
    googleAnalyticsId: clampString(settings.googleAnalyticsId || '', 30),
    facebookPixelId: clampString(settings.facebookPixelId || '', 30),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'storeSettings', 'public'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Business Expenses Ledger (Admin or Finance Mod)
export async function fetchExpensesFromFirestore(): Promise<AdminExpense[]> {
  assertVerifiedFirebaseUser();
  try {
    const q = query(collection(db, 'expenses'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        title: String(data.title || ''),
        category: (data.category as ExpenseCategory) || 'other',
        amount: Number(data.amount || 0),
        dateIso: String(data.dateIso || new Date().toISOString().slice(0, 10)),
        note: String(data.note || ''),
        createdAtIso: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'expenses');
  }
}

export async function addExpenseToFirestore(expense: AdminExpense): Promise<void> {
  assertVerifiedFirebaseUser();
  const path = `expenses/${expense.id}`;
  const safeTitle = clampString(expense.title, 120);
  try {
    await setDoc(doc(db, 'expenses', expense.id), {
      id: expense.id,
      title: safeTitle.length >= 2 ? safeTitle : 'Expense',
      category: expense.category,
      amount: Math.max(1, Math.min(5000000, Math.round(expense.amount))),
      dateIso: clampString(expense.dateIso || new Date().toISOString().slice(0, 10), 32),
      note: clampString(expense.note || '', 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteExpenseFromFirestore(expenseId: string): Promise<void> {
  assertVerifiedFirebaseUser();
  if (!SAFE_ID_REGEX.test(expenseId)) return;
  try {
    await deleteDoc(doc(db, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `expenses/${expenseId}`);
  }
}

// Moderators Directory (Super Admin Only — Keyed by lowercase Gmail for O(1) Cloud RBAC)
export async function fetchModeratorsFromFirestore(): Promise<AdminModerator[]> {
  assertCurrentFirebaseAdmin();
  try {
    const q = query(collection(db, 'moderators'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        const email = String(data.email || d.id).toLowerCase();
        return {
          id: email,
          fullName: String(data.fullName || 'Moderator'),
          identifier: email,
          identifierKind: 'email' as const,
          email,
          roleLabel: String(data.roleLabel || 'Moderator'),
          permissions: {
            manageOrders: Boolean(data.manageOrders),
            manageProducts: Boolean(data.manageProducts),
            viewFinance: Boolean(data.viewFinance),
          },
          active: data.active !== false,
          hasPassword: false,
          createdAtIso: timestampToIso(data.createdAt),
          updatedAtIso: timestampToIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'moderators');
  }
}

export async function createModeratorInFirestore(mod: AdminModerator): Promise<void> {
  assertCurrentFirebaseAdmin();
  const emailKey = (mod.email || mod.identifier).trim().toLowerCase();
  if (!SAFE_EMAIL_ID_REGEX.test(emailKey)) {
    throw new Error('Cloud moderators require a valid Gmail / email address.');
  }
  const path = `moderators/${emailKey}`;
  try {
    await setDoc(doc(db, 'moderators', emailKey), {
      id: emailKey,
      email: emailKey,
      fullName: clampString(mod.fullName, 80),
      roleLabel: clampString(mod.roleLabel || 'Moderator', 60),
      active: Boolean(mod.active),
      manageOrders: Boolean(mod.permissions.manageOrders),
      manageProducts: Boolean(mod.permissions.manageProducts),
      viewFinance: Boolean(mod.permissions.viewFinance),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateModeratorInFirestore(
  emailKey: string,
  updates: {
    fullName?: string;
    roleLabel?: string;
    active?: boolean;
    manageOrders?: boolean;
    manageProducts?: boolean;
    viewFinance?: boolean;
  }
): Promise<void> {
  assertCurrentFirebaseAdmin();
  const cleanEmail = emailKey.trim().toLowerCase();
  if (!SAFE_EMAIL_ID_REGEX.test(cleanEmail)) return;
  const path = `moderators/${cleanEmail}`;
  const ref = doc(db, 'moderators', cleanEmail);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const prev = snap.data() as Record<string, unknown>;
    await updateDoc(ref, {
      fullName:
        updates.fullName !== undefined ? clampString(updates.fullName, 80) : String(prev.fullName || 'Moderator'),
      roleLabel:
        updates.roleLabel !== undefined ? clampString(updates.roleLabel, 60) : String(prev.roleLabel || 'Moderator'),
      active: updates.active !== undefined ? Boolean(updates.active) : Boolean(prev.active),
      manageOrders:
        updates.manageOrders !== undefined ? Boolean(updates.manageOrders) : Boolean(prev.manageOrders),
      manageProducts:
        updates.manageProducts !== undefined ? Boolean(updates.manageProducts) : Boolean(prev.manageProducts),
      viewFinance:
        updates.viewFinance !== undefined ? Boolean(updates.viewFinance) : Boolean(prev.viewFinance),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteModeratorFromFirestore(emailKey: string): Promise<void> {
  assertCurrentFirebaseAdmin();
  const cleanEmail = emailKey.trim().toLowerCase();
  if (!SAFE_EMAIL_ID_REGEX.test(cleanEmail)) return;
  try {
    await deleteDoc(doc(db, 'moderators', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `moderators/${cleanEmail}`);
  }
}
