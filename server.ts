import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { firebaseConfig } from './src/firebaseConfig.ts';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_HERO_BANNERS,
  PRODUCTS as DEFAULT_PRODUCTS,
} from './src/data/products.ts';
import type {
  AdminCoupon,
  AdminCustomerSummary,
  AdminExpense,
  AdminModerator,
  CouponType,
  ExpenseCategory,
  HeroBannerActionType,
  HeroBannerSlide,
  HeroBannerTheme,
  ModeratorPermissions,
  OrderStatus,
  PanelAccessProfile,
  Product,
  PublicStoreSettings,
  StoreCategory,
  StoreSettings,
} from './src/types/store.ts';
import {
  AUTHORIZED_ADMIN_EMAIL,
  FULL_ADMIN_PERMISSIONS,
  isAuthorizedAdminEmail,
  normalizeModeratorIdentifier,
  sanitizeProductImageUrl,
  slugifyCategoryName,
  slugifyProductName,
} from './src/utils/admin.ts';
import {
  DEFAULT_SEO_DESC_BN,
  DEFAULT_SEO_DESC_EN,
  DEFAULT_SEO_KEYWORDS,
  DEFAULT_SEO_TITLE_BN,
  DEFAULT_SEO_TITLE_EN,
  buildCategorySeoMeta,
  buildHomeSeoMeta,
  buildProductSeoMeta,
  buildRobotsTxt,
  buildSitemapXml,
  injectHeadSeoIntoHtml,
  normalizeSiteOrigin,
  validateFacebookPixelId,
  validateGa4MeasurementId,
  validateGoogleSiteVerification,
} from './src/utils/seo.ts';

interface StoredAccount {
  id: string;
  identifierKey: string;
  identifierDisplay: string;
  identifierKind: 'phone' | 'username' | 'email';
  email?: string;
  fullName: string;
  phone: string;
  district: string;
  thana?: string;
  address: string;
  deliveryZone: 'brahmanbaria' | 'outside';
  wishlistIds: string[];
  passwordSalt: string;
  passwordHash: string;
  createdAtIso: string;
  updatedAtIso: string;
}

interface StoredOrder {
  orderId: string;
  userId: string;
  customerName: string;
  phone: string;
  district?: string;
  thana?: string;
  address: string;
  deliveryZone: 'brahmanbaria' | 'outside';
  deliveryCharge: number;
  subtotal: number;
  couponCode?: string;
  discountAmount?: number;
  total: number;
  itemCount: number;
  itemLines: string[];
  items: {
    productId: string;
    nameEn: string;
    nameBn: string;
    packEn: string;
    packBn: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  status: OrderStatus;
  source?: 'storefront' | 'manual';
  createdAtIso: string;
}

interface StoredModerator {
  id: string;
  fullName: string;
  identifierKey: string;
  identifierDisplay: string;
  identifierKind: 'email' | 'phone' | 'username';
  email: string;
  roleLabel: string;
  permissions: ModeratorPermissions;
  active: boolean;
  passwordSalt: string;
  passwordHash: string;
  createdAtIso: string;
  updatedAtIso: string;
}

interface StoreDatabase {
  accounts: StoredAccount[];
  orders: StoredOrder[];
  products: Product[];
  categories: StoreCategory[];
  banners: HeroBannerSlide[];
  expenses: AdminExpense[];
  coupons: AdminCoupon[];
  moderators: StoredModerator[];
  settings: StoreSettings;
}

interface AuthedRequest extends Request {
  authAccount?: StoredAccount;
  adminEmail?: string;
  panelAccess?: PanelAccessProfile;
}

function resolveServerPort(): number {
  const portArgIdx = process.argv.indexOf('--port');
  if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
    const parsed = Number(process.argv[portArgIdx + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolveServerPort();
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', 'ashol-data')
  : path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'accounts.json');

const ERP_DATA_FILE = path.resolve(DATA_DIR, 'erp.json');

const BD_PHONE_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,30}$/;
const ORDER_ID_REGEX = /^APS-\d{6}-\d{4}$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const VALID_BANNER_THEMES = new Set<HeroBannerTheme>(['dark', 'light', 'orange']);
const VALID_BANNER_ACTIONS = new Set<HeroBannerActionType>(['shop', 'category', 'whatsapp']);
const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'pending',
  'confirmed',
  'ready_to_ship',
  'hold',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
]);

const VALID_EXPENSE_CATEGORIES = new Set<ExpenseCategory>([
  'packaging',
  'marketing',
  'courier',
  'payment_gateway',
  'restock',
  'other',
]);
const COUPON_CODE_REGEX = /^[A-Z0-9_-]{3,20}$/;
const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Server-only default wholesale buy costs for seeded products (never sent to public storefront)
const DEFAULT_BUY_PRICES: Record<string, number> = {
  'sakura-sleeping-mask': 145,
  'rice-brightening-face-wash': 195,
  'niacinamide-10-serum': 340,
  'vitamin-c-glow-cream': 295,
  'uv-defense-sunscreen': 275,
  'daily-glow-combo': 860,
  'hyaluronic-sheet-mask': 210,
  'aloe-vera-soothing-gel': 165,
  'snail-mucin-barrier-cream': 385,
};

function createSeedProducts(): Product[] {
  return DEFAULT_PRODUCTS.map((p) => ({
    ...p,
    buyPrice: DEFAULT_BUY_PRICES[p.id] ?? Math.round(p.price * 0.62),
  }));
}

function createDefaultSettings(): StoreSettings {
  return {
    announcementEn: 'Authentic Cosmetics · Cash on Delivery · Brahmanbaria ৳70 · Outside ৳120',
    announcementBn: '১০০% আসল কসমেটিক্স · ক্যাশ অন ডেলিভারি · ব্রাহ্মণবাড়িয়া ৳৭০ · বাইরে ৳১২০',
    brahmanbariaDeliveryFee: 70,
    outsideDeliveryFee: 120,
    whatsappNumber: '01789631882',
    lowStockThreshold: 10,
    seoTitleEn: DEFAULT_SEO_TITLE_EN,
    seoTitleBn: DEFAULT_SEO_TITLE_BN,
    seoDescriptionEn: DEFAULT_SEO_DESC_EN,
    seoDescriptionBn: DEFAULT_SEO_DESC_BN,
    seoKeywords: DEFAULT_SEO_KEYWORDS,
    googleSiteVerification: '',
    googleAnalyticsId: '',
    facebookPixelId: '',
  };
}

function createSeedCoupons(): AdminCoupon[] {
  return [
    {
      id: 'cpn_ashol10',
      code: 'ASHOL10',
      type: 'percent',
      value: 10,
      minSubtotal: 400,
      active: true,
      usageCount: 0,
      description: '10% off authentic skincare orders ৳400+',
      createdAtIso: new Date().toISOString(),
    },
  ];
}

function toPublicSettings(settings: StoreSettings): PublicStoreSettings {
  return {
    announcementEn: settings.announcementEn,
    announcementBn: settings.announcementBn,
    brahmanbariaDeliveryFee: settings.brahmanbariaDeliveryFee,
    outsideDeliveryFee: settings.outsideDeliveryFee,
    whatsappNumber: settings.whatsappNumber,
    seoTitleEn: settings.seoTitleEn || DEFAULT_SEO_TITLE_EN,
    seoTitleBn: settings.seoTitleBn || DEFAULT_SEO_TITLE_BN,
    seoDescriptionEn: settings.seoDescriptionEn || DEFAULT_SEO_DESC_EN,
    seoDescriptionBn: settings.seoDescriptionBn || DEFAULT_SEO_DESC_BN,
    seoKeywords: settings.seoKeywords || DEFAULT_SEO_KEYWORDS,
    googleSiteVerification: settings.googleSiteVerification || '',
    googleAnalyticsId: settings.googleAnalyticsId || '',
    facebookPixelId: settings.facebookPixelId || '',
  };
}

function getRequestSiteOrigin(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
    return normalizeSiteOrigin(envUrl);
  }
  const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
  const hostHeader = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  if (hostHeader) {
    return normalizeSiteOrigin(`${protoHeader}://${hostHeader}`);
  }
  return normalizeSiteOrigin();
}

function stripBuyPrice(product: Product): Product {
  const { buyPrice: _omitted, ...publicProduct } = product;
  return publicProduct;
}

function loadFirebaseProjectId(): string | null {
  if (typeof firebaseConfig.projectId === 'string' && firebaseConfig.projectId.trim()) {
    return firebaseConfig.projectId.trim();
  }
  return null;
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();
let googleCertsCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  if (googleCertsCache && googleCertsCache.expiresAt > Date.now()) {
    return googleCertsCache.certs;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error('Could not fetch Google token certificates');
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const ttlSec = maxAgeMatch ? Math.min(3600, Math.max(60, Number(maxAgeMatch[1]))) : 600;
  googleCertsCache = {
    certs,
    expiresAt: Date.now() + ttlSec * 1000,
  };
  return certs;
}

async function verifyFirebaseVerifiedEmail(idToken: string): Promise<string | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      aud?: unknown;
      iss?: unknown;
      exp?: unknown;
      iat?: unknown;
      sub?: unknown;
      email?: unknown;
      email_verified?: unknown;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (typeof payload.sub !== 'string' || !payload.sub) return null;
    if (payload.email_verified !== true) return null;
    if (typeof payload.email !== 'string' || !payload.email.trim()) return null;

    const certs = await getGoogleSecureTokenCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signatureValid = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
    if (!signatureValid) return null;

    return payload.email.trim().toLowerCase();
  } catch {
    return null;
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadDatabase(): StoreDatabase {
  const defaults: StoreDatabase = {
    accounts: [],
    orders: [],
    products: createSeedProducts(),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, name: { ...c.name } })),
    banners: DEFAULT_HERO_BANNERS.map((b) => ({
      ...b,
      badge: { ...b.badge },
      title: { ...b.title },
      subtitle: { ...b.subtitle },
      ctaLabel: { ...b.ctaLabel },
      secondaryCtaLabel: b.secondaryCtaLabel ? { ...b.secondaryCtaLabel } : undefined,
    })),
    expenses: [],
    coupons: createSeedCoupons(),
    moderators: [],
    settings: createDefaultSettings(),
  };
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return defaults;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    const loadedProducts =
      Array.isArray(parsed.products) && parsed.products.length > 0
        ? parsed.products
        : defaults.products;
    const loadedCategories =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : defaults.categories;
    const loadedBanners =
      Array.isArray(parsed.banners) && parsed.banners.length > 0
        ? parsed.banners
        : defaults.banners;
    const loadedSettings: StoreSettings = {
      ...defaults.settings,
      ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
    };
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      products: loadedProducts,
      categories: loadedCategories,
      banners: loadedBanners,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : defaults.coupons,
      moderators: Array.isArray(parsed.moderators) ? parsed.moderators : [],
      settings: loadedSettings,
    };
  } catch {
    return defaults;
  }
}

function saveDatabase(db: StoreDatabase): void {
  ensureDataDir();
  const resolved = path.resolve(DATA_FILE);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  const tmpFile = `${resolved}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, resolved);
}

const storeDb: StoreDatabase = loadDatabase();

function hashPassword(password: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, saltHex, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(derivedKey.toString('hex'));
    });
  });
}

async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  const actualHashHex = await hashPassword(password, saltHex);
  const a = Buffer.from(actualHashHex, 'hex');
  const b = Buffer.from(expectedHashHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function timingSafeStringMatch(input: string, secret: string): boolean {
  const hashA = crypto.createHmac('sha256', SESSION_SECRET).update(input).digest();
  const hashB = crypto.createHmac('sha256', SESSION_SECRET).update(secret).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signSessionToken(
  accountId: string,
  options?: { role?: 'customer' | 'admin' | 'moderator'; email?: string }
): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: accountId,
      role: options?.role || 'customer',
      email: options?.email || '',
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

interface VerifiedSessionClaims {
  sub: string;
  role: 'customer' | 'admin' | 'moderator';
  email: string;
}

function verifySessionToken(token: string): VerifiedSessionClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: unknown;
      role?: unknown;
      email?: unknown;
      exp?: unknown;
    };
    if (typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number') return null;
    if (decoded.exp < Date.now()) return null;
    const role: VerifiedSessionClaims['role'] =
      decoded.role === 'admin'
        ? 'admin'
        : decoded.role === 'moderator'
          ? 'moderator'
          : 'customer';
    return {
      sub: decoded.sub,
      role,
      email: typeof decoded.email === 'string' ? decoded.email : '',
    };
  } catch {
    return null;
  }
}

function toPublicModerator(mod: StoredModerator): AdminModerator {
  return {
    id: mod.id,
    fullName: mod.fullName,
    identifier: mod.identifierDisplay,
    identifierKind: mod.identifierKind,
    email: mod.email,
    roleLabel: mod.roleLabel,
    permissions: { ...mod.permissions },
    active: mod.active,
    hasPassword: Boolean(mod.passwordHash),
    createdAtIso: mod.createdAtIso,
    updatedAtIso: mod.updatedAtIso,
  };
}

function moderatorToPanelAccess(mod: StoredModerator): PanelAccessProfile {
  return {
    role: 'moderator',
    displayName: mod.fullName,
    identifier: mod.identifierDisplay,
    email: mod.email,
    permissions: { ...mod.permissions },
  };
}

function createSuperAdminPanelAccess(displayName = 'Ashol Product Shop Admin'): PanelAccessProfile {
  return {
    role: 'super_admin',
    displayName,
    identifier: AUTHORIZED_ADMIN_EMAIL,
    email: AUTHORIZED_ADMIN_EMAIL,
    permissions: { ...FULL_ADMIN_PERMISSIONS },
  };
}

function sanitizeModeratorPermissions(raw: unknown): ModeratorPermissions | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const perms: ModeratorPermissions = {
    manageOrders: Boolean(obj.manageOrders),
    manageProducts: Boolean(obj.manageProducts),
    viewFinance: Boolean(obj.viewFinance),
  };
  if (!perms.manageOrders && !perms.manageProducts && !perms.viewFinance) {
    return null;
  }
  return perms;
}

function normalizeIdentifierServer(
  raw: unknown
): { key: string; display: string; kind: 'phone' | 'username' } | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const compact = trimmed.replace(/[\s\-()]/g, '');
  if (/^(?:\+?88)?01\d+$/.test(compact)) {
    if (!BD_PHONE_REGEX.test(compact)) return null;
    let normalized = compact;
    if (normalized.startsWith('+88')) normalized = normalized.slice(3);
    else if (normalized.startsWith('8801') && normalized.length === 13) {
      normalized = normalized.slice(2);
    }
    return { key: `phone:${normalized}`, display: normalized, kind: 'phone' };
  }

  const lower = trimmed.toLowerCase();
  if (!USERNAME_REGEX.test(lower)) return null;
  return { key: `user:${lower}`, display: lower, kind: 'username' };
}

function toPublicAccount(acc: StoredAccount) {
  return {
    id: acc.id,
    fullName: acc.fullName,
    identifier: acc.identifierDisplay,
    identifierKind: acc.identifierKind,
    email: acc.email || '',
    phone: acc.phone,
    district: acc.district,
    thana: acc.thana || '',
    address: acc.address,
    deliveryZone: acc.deliveryZone,
    wishlistIds: acc.wishlistIds,
  };
}

function getOrCreateAdminProfileRecord(): StoredAccount {
  let adminAcc = storeDb.accounts.find((a) => a.id === 'admin_ashol_primary');
  if (!adminAcc) {
    const nowIso = new Date().toISOString();
    adminAcc = {
      id: 'admin_ashol_primary',
      identifierKey: `email:${AUTHORIZED_ADMIN_EMAIL}`,
      identifierDisplay: AUTHORIZED_ADMIN_EMAIL,
      identifierKind: 'email',
      email: AUTHORIZED_ADMIN_EMAIL,
      fullName: 'Ashol Product Shop Admin',
      phone: '01789631882',
      district: 'Brahmanbaria',
      address: 'Brahmanbaria Sadar, Brahmanbaria',
      deliveryZone: 'brahmanbaria',
      wishlistIds: [],
      passwordSalt: '',
      passwordHash: '',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
    storeDb.accounts.push(adminAcc);
    saveDatabase(storeDb);
  }
  return adminAcc;
}

function generateServerOrderId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomInt(1000, 10000);
  return `APS-${yy}${mm}${dd}-${rand}`;
}

function sanitizeIncomingOrder(
  body: Record<string, unknown>,
  userId: string,
  source: 'storefront' | 'manual' = 'storefront'
): { order: StoredOrder } | { error: string } {
  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  if (!ORDER_ID_REGEX.test(orderId)) {
    return { error: 'Invalid order ID.' };
  }

  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 80) : '';
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const district = typeof body.district === 'string' ? body.district.trim().slice(0, 60) : '';
  const thana = typeof body.thana === 'string' ? body.thana.trim().slice(0, 80) : '';
  const address = typeof body.address === 'string' ? body.address.trim().slice(0, 300) : '';
  const deliveryZone = body.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria';
  const deliveryCharge =
    deliveryZone === 'outside'
      ? storeDb.settings.outsideDeliveryFee
      : storeDb.settings.brahmanbariaDeliveryFee;
  const subtotal = Math.max(1, Math.min(500000, Math.round(Number(body.subtotal || 0))));
  const itemCount = Math.max(1, Math.min(100, Math.round(Number(body.itemCount || 1))));

  if (customerName.length < 2 || !BD_PHONE_REGEX.test(rawPhone) || address.length < 4) {
    return { error: 'Incomplete delivery details.' };
  }

  // Promo code system is disabled — always charge full subtotal + delivery
  const total = subtotal + deliveryCharge;

  const itemLines = Array.isArray(body.itemLines)
    ? body.itemLines
        .filter((l: unknown): l is string => typeof l === 'string' && l.trim().length > 0)
        .map((l: string) => l.trim().slice(0, 200))
        .slice(0, 25)
    : [];

  const items = Array.isArray(body.items)
    ? body.items.slice(0, 25).map((rawItem: unknown) => {
        const item = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as Record<
          string,
          unknown
        >;
        const unitPrice = Math.max(1, Math.min(100000, Math.round(Number(item.unitPrice || 1))));
        const quantity = Math.max(1, Math.min(50, Math.round(Number(item.quantity || 1))));
        return {
          productId:
            typeof item.productId === 'string' && SAFE_ID_REGEX.test(item.productId)
              ? item.productId
              : 'item',
          nameEn: typeof item.nameEn === 'string' ? item.nameEn.trim().slice(0, 120) : '',
          nameBn: typeof item.nameBn === 'string' ? item.nameBn.trim().slice(0, 120) : '',
          packEn: typeof item.packEn === 'string' ? item.packEn.trim().slice(0, 80) : '',
          packBn: typeof item.packBn === 'string' ? item.packBn.trim().slice(0, 80) : '',
          unitPrice,
          quantity,
          lineTotal: unitPrice * quantity,
        };
      })
    : [];

  return {
    order: {
      orderId,
      userId,
      customerName,
      phone: rawPhone.slice(0, 20),
      district: district || undefined,
      thana: thana || undefined,
      address,
      deliveryZone,
      deliveryCharge,
      subtotal,
      total,
      itemCount,
      itemLines,
      items,
      status: 'pending',
      source,
      createdAtIso: new Date().toISOString(),
    },
  };
}

function decrementStockForOrder(order: StoredOrder): void {
  for (const line of order.items) {
    const target = storeDb.products.find((p) => p.id === line.productId);
    if (target) {
      target.stock = Math.max(0, target.stock - Math.max(1, line.quantity));
    }
  }
}

function buildValidatedProduct(
  body: Record<string, unknown>,
  existingProduct?: Product
): Product | { error: string } {
  const nameEn = typeof body.nameEn === 'string' ? body.nameEn.trim().slice(0, 120) : '';
  const nameBn =
    typeof body.nameBn === 'string' && body.nameBn.trim()
      ? body.nameBn.trim().slice(0, 120)
      : nameEn;
  const packEn = typeof body.packEn === 'string' ? body.packEn.trim().slice(0, 80) : '';
  const packBn =
    typeof body.packBn === 'string' && body.packBn.trim()
      ? body.packBn.trim().slice(0, 80)
      : packEn;

  if (nameEn.length < 2) {
    return { error: 'Product name (English) must be at least 2 characters.' };
  }
  if (packEn.length < 1) {
    return { error: 'Pack / Size info is required.' };
  }

  const categoryRaw = typeof body.category === 'string' ? body.category.trim() : '';
  const categoryExists = storeDb.categories.some((c) => c.id === categoryRaw);
  if (!categoryRaw || !categoryExists) {
    return { error: 'Select a valid product category.' };
  }
  const category = categoryRaw;

  const buyPrice = Math.max(0, Math.min(200000, Math.round(Number(body.buyPrice ?? 0))));
  const price = Math.round(Number(body.price ?? 0));
  if (!Number.isFinite(price) || price < 1 || price > 200000) {
    return { error: 'Sell price must be between ৳1 and ৳200,000.' };
  }
  const rawOldPrice = Math.round(Number(body.originalPrice ?? price));
  const originalPrice = Math.max(price, Math.min(300000, Number.isFinite(rawOldPrice) ? rawOldPrice : price));
  const stock = Math.max(0, Math.min(10000, Math.round(Number(body.stock ?? 0))));
  const isFlashSale = Boolean(body.isFlashSale);

  const rawImageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  const safeImageUrl = sanitizeProductImageUrl(rawImageUrl);
  if (safeImageUrl === null) {
    return { error: 'Image URL must be a valid https:// link or PNG/JPG/WebP image upload.' };
  }

  const skinTypeEn =
    typeof body.skinTypeEn === 'string' && body.skinTypeEn.trim()
      ? body.skinTypeEn.trim().slice(0, 160)
      : existingProduct?.skinType.en || 'All skin types';
  const skinTypeBn =
    typeof body.skinTypeBn === 'string' && body.skinTypeBn.trim()
      ? body.skinTypeBn.trim().slice(0, 160)
      : existingProduct?.skinType.bn || 'সব ধরনের ত্বকের জন্য';

  const usageGuideEn =
    typeof body.usageGuideEn === 'string' && body.usageGuideEn.trim()
      ? body.usageGuideEn.trim().slice(0, 400)
      : existingProduct?.usageGuide.en ||
        'Apply gently on clean skin as part of your daily skincare routine.';
  const usageGuideBn =
    typeof body.usageGuideBn === 'string' && body.usageGuideBn.trim()
      ? body.usageGuideBn.trim().slice(0, 400)
      : existingProduct?.usageGuide.bn ||
        'প্রতিদিনের স্কিনকেয়ার রুটিনে পরিষ্কার ত্বকে আলতোভাবে ব্যবহার করুন।';

  const id = existingProduct ? existingProduct.id : slugifyProductName(nameEn);
  const slug = existingProduct ? existingProduct.slug : id;
  const maxStock = Math.max(existingProduct?.maxStock || 20, stock, 10);

  return {
    id,
    slug,
    category,
    name: { en: nameEn, bn: nameBn },
    packInfo: { en: packEn, bn: packBn },
    buyPrice,
    price,
    originalPrice,
    stock,
    maxStock,
    isFlashSale,
    authenticLabel: existingProduct?.authenticLabel || { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: existingProduct?.origin || {
      en: '100% Authentic · Ashol Product Shop Verified',
      bn: '১০০% আসল · আসল প্রোডাক্ট শপ ভেরিফায়েড',
    },
    skinType: { en: skinTypeEn, bn: skinTypeBn },
    usageGuide: { en: usageGuideEn, bn: usageGuideBn },
    ingredients: existingProduct?.ingredients || {
      en: 'Authentic dermatologically tested skincare actives',
      bn: 'অথেন্টিক ডার্মাটোলজিক্যালি টেস্টেড স্কিনকেয়ার উপাদান',
    },
    description: existingProduct?.description || {
      en: `${nameEn} (${packEn}) — 100% authentic skincare & cosmetics from Ashol Product Shop.`,
      bn: `${nameBn} (${packBn}) — আসল প্রোডাক্ট শপের ১০০% অথেন্টিক স্কিনকেয়ার প্রোডাক্ট।`,
    },
    imageUrl: safeImageUrl || existingProduct?.imageUrl || undefined,
    svgVariant: safeImageUrl ? undefined : existingProduct?.svgVariant,
  };
}

function requireBearerAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const claims = verifySessionToken(token);
  if (!claims) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  const account = storeDb.accounts.find((a) => a.id === claims.sub);
  if (!account) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.authAccount = account;
  next();
}

async function resolvePanelAccessFromToken(token: string): Promise<PanelAccessProfile | null> {
  // 1. Check HMAC-signed server session token (Super Admin or Password Moderator)
  const claims = verifySessionToken(token);
  if (claims) {
    if (claims.role === 'admin' && isAuthorizedAdminEmail(claims.email)) {
      return createSuperAdminPanelAccess();
    }
    if (claims.role === 'moderator') {
      // Re-verify live status & permissions on every request for instant revocation
      const liveMod = storeDb.moderators.find((m) => m.id === claims.sub && m.active);
      if (!liveMod) return null;
      return moderatorToPanelAccess(liveMod);
    }
    return null;
  }

  // 2. Check cryptographically verified Firebase Google ID token
  const verifiedEmail = await verifyFirebaseVerifiedEmail(token);
  if (!verifiedEmail) return null;

  if (isAuthorizedAdminEmail(verifiedEmail)) {
    return createSuperAdminPanelAccess();
  }

  // Check if this Google user is an active invited moderator
  const gmailMod = storeDb.moderators.find(
    (m) => m.active && m.email && m.email.toLowerCase() === verifiedEmail
  );
  if (gmailMod) {
    return moderatorToPanelAccess(gmailMod);
  }

  return null;
}

type RequiredPanelPermission =
  | 'any'
  | 'super_admin'
  | 'manageOrders'
  | 'manageProducts'
  | 'viewFinance';

function requirePanelPermission(permission: RequiredPanelPermission) {
  return async (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(403).json({ error: 'Access Denied. Authorized team access required.' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const access = await resolvePanelAccessFromToken(token);
    if (!access) {
      res.status(403).json({ error: 'Access Denied. Authorized team access required.' });
      return;
    }

    if (permission === 'super_admin') {
      if (access.role !== 'super_admin' || !isAuthorizedAdminEmail(access.email)) {
        res.status(403).json({ error: 'Access Denied. Super Admin (Owner) only.' });
        return;
      }
    } else if (permission !== 'any' && access.role !== 'super_admin') {
      if (!access.permissions[permission]) {
        res.status(403).json({ error: 'Access Denied. You do not have permission for this section.' });
        return;
      }
    }

    req.panelAccess = access;
    if (access.role === 'super_admin') {
      req.adminEmail = AUTHORIZED_ADMIN_EMAIL;
    }
    next();
  };
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '3mb' }));

  const authAttempts = new Map<string, number[]>();
  const AUTH_WINDOW_MS = 5 * 60 * 1000;
  const AUTH_MAX_ATTEMPTS = 30;

  function authRateLimit(req: Request, res: Response, next: NextFunction): void {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const recent = (authAttempts.get(ip) || []).filter((ts) => now - ts < AUTH_WINDOW_MS);
    if (recent.length >= AUTH_MAX_ATTEMPTS) {
      res.status(429).json({ error: 'Too many attempts. Please try again in a few minutes.' });
      return;
    }
    recent.push(now);
    authAttempts.set(ip, recent);
    next();
  }

  // GET /api/health (Fast liveness check)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // GET /api/products (Public Storefront Catalog — strictly omits wholesale buyPrice)
  app.get('/api/products', (_req: Request, res: Response) => {
    res.json({ products: storeDb.products.map(stripBuyPrice) });
  });

  // GET /api/categories (Public Storefront Categories sorted by order)
  app.get('/api/categories', (_req: Request, res: Response) => {
    const sorted = [...storeDb.categories].sort((a, b) => a.order - b.order);
    res.json({ categories: sorted });
  });

  // GET /api/banners (Public Storefront Hero Banners — only active slides sorted by order)
  app.get('/api/banners', (_req: Request, res: Response) => {
    const active = [...storeDb.banners]
      .filter((b) => b.active)
      .sort((a, b) => a.order - b.order);
    res.json({ banners: active });
  });

  // GET /api/settings (Public Storefront Settings — strictly omits admin-only config)
  app.get('/api/settings', (_req: Request, res: Response) => {
    res.json({ settings: toPublicSettings(storeDb.settings) });
  });

  function loadErpJson(): Record<string, unknown> {
    try {
      if (!fs.existsSync(ERP_DATA_FILE)) return {};
      const parsed = JSON.parse(fs.readFileSync(ERP_DATA_FILE, 'utf8')) as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }

  function saveErpJson(next: Record<string, unknown>): void {
    ensureDataDir();
    const resolved = path.resolve(ERP_DATA_FILE);
    if (!resolved.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid ERP storage path');
    }
    const tmp = `${resolved}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, resolved);
  }

  // GET /api/erp/state (Public-safe ERP subset for storefront, full bundle for authenticated admin/moderator)
  app.get('/api/erp/state', async (req: Request, res: Response) => {
    const raw = loadErpJson();
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const token = header.slice('Bearer '.length).trim();
      const access = await resolvePanelAccessFromToken(token);
      if (access) {
        res.json({ state: raw });
        return;
      }
    }
    res.json({
      state: {
        cmsPages: Array.isArray(raw.cmsPages) ? raw.cmsPages : undefined,
        landingPages: Array.isArray(raw.landingPages) ? raw.landingPages : undefined,
        reviews: Array.isArray(raw.reviews) ? raw.reviews : undefined,
        coupons: Array.isArray(raw.coupons) ? raw.coupons : undefined,
        extendedSettings:
          raw.extendedSettings && typeof raw.extendedSettings === 'object'
            ? raw.extendedSettings
            : undefined,
        productExtras:
          raw.productExtras && typeof raw.productExtras === 'object'
            ? raw.productExtras
            : undefined,
        categoryExtras:
          raw.categoryExtras && typeof raw.categoryExtras === 'object'
            ? raw.categoryExtras
            : undefined,
      },
    });
  });

  // PUT /api/erp/state (Authenticated panel persistence for extended ERP data)
  app.put('/api/erp/state', requirePanelPermission('any'), (req: AuthedRequest, res: Response) => {
    const incoming = req.body?.state;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      res.status(400).json({ error: 'Invalid ERP state payload.' });
      return;
    }
    saveErpJson(incoming as Record<string, unknown>);
    res.json({ ok: true });
  });

  // POST /api/erp/public-event (Records storefront reviews, incomplete orders, search logs, landing views)
  app.post('/api/erp/public-event', authRateLimit, (req: Request, res: Response) => {
    const kind = typeof req.body?.kind === 'string' ? req.body.kind : '';
    const payload =
      req.body?.payload && typeof req.body.payload === 'object'
        ? (req.body.payload as Record<string, unknown>)
        : null;
    if (!payload) {
      res.status(400).json({ error: 'Invalid event payload.' });
      return;
    }
    const raw = loadErpJson();
    if (kind === 'review' && typeof payload.id === 'string') {
      const list = Array.isArray(raw.reviews) ? [...raw.reviews] : [];
      list.unshift(payload);
      raw.reviews = list.slice(0, 300);
      saveErpJson(raw);
    } else if (kind === 'incomplete' && typeof payload.id === 'string') {
      const list = Array.isArray(raw.incompleteOrders)
        ? (raw.incompleteOrders as Record<string, unknown>[]).filter((x) => x.id !== payload.id)
        : [];
      list.unshift(payload);
      raw.incompleteOrders = list.slice(0, 200);
      saveErpJson(raw);
    } else if (kind === 'search' && typeof payload.query === 'string') {
      const list = Array.isArray(raw.searchLogs) ? [...raw.searchLogs] : [];
      list.unshift(payload);
      raw.searchLogs = list.slice(0, 500);
      saveErpJson(raw);
    } else if (kind === 'landing_view' && typeof payload.slug === 'string') {
      const list = Array.isArray(raw.landingPages)
        ? (raw.landingPages as Record<string, unknown>[]).map((lp) =>
            lp.slug === payload.slug ? { ...lp, views: Number(lp.views || 0) + 1 } : lp
          )
        : [];
      if (list.length > 0) {
        raw.landingPages = list;
        saveErpJson(raw);
      }
    }
    res.json({ ok: true });
  });

  // POST /api/admin/courier/book (Steadfast / Pathao / RedX parcel booking with env-key support)
  app.post(
    '/api/admin/courier/book',
    requirePanelPermission('manageOrders'),
    async (req: AuthedRequest, res: Response) => {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const provider =
        body.provider === 'pathao' || body.provider === 'redx' ? body.provider : 'steadfast';
      const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
      const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const address = typeof body.address === 'string' ? body.address.trim() : '';
      const codAmount = Math.max(0, Math.round(Number(body.codAmount || 0)));

      if (!orderId || !customerName || !phone || !address) {
        res.status(400).json({ error: 'Order ID, customer name, phone, and address are required.' });
        return;
      }

      // Optional live Steadfast API integration when server env vars are configured
      if (
        provider === 'steadfast' &&
        process.env.STEADFAST_API_KEY &&
        process.env.STEADFAST_SECRET_KEY &&
        body.sandboxMode !== true
      ) {
        try {
          const sfRes = await fetch('https://portal.packzy.com/api/v1/create_order', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Api-Key': process.env.STEADFAST_API_KEY,
              'Secret-Key': process.env.STEADFAST_SECRET_KEY,
            },
            body: JSON.stringify({
              invoice: orderId,
              recipient_name: customerName,
              recipient_phone: phone,
              recipient_address: address,
              cod_amount: codAmount,
              note: typeof body.note === 'string' ? body.note : '',
            }),
          });
          if (sfRes.ok) {
            const sfData = (await sfRes.json()) as {
              consignment?: { consignment_id?: string | number; tracking_code?: string };
            };
            const consignmentId = String(
              sfData.consignment?.consignment_id || `SF-${Date.now().toString(36).toUpperCase()}`
            );
            const trackingCode = String(sfData.consignment?.tracking_code || consignmentId);
            res.status(201).json({ liveApi: true, provider, consignmentId, trackingCode });
            return;
          }
        } catch {
          // Fallback to clean sandbox consignment below
        }
      }

      const prefix = provider === 'steadfast' ? 'SF' : provider === 'pathao' ? 'PT' : 'RX';
      const rand = crypto.randomInt(100000, 999999);
      const consignmentId = `${prefix}${rand}`;
      const trackingCode = `${prefix}-${orderId.slice(-4)}-${rand}`;
      res.status(201).json({ liveApi: false, provider, consignmentId, trackingCode });
    }
  );

  // GET /robots.txt (Search Engine Crawler Instructions — protects /api/ and /admin)
  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = getRequestSiteOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt(origin));
  });

  // GET /sitemap.xml (Dynamic XML Sitemap — updates automatically with catalog & categories)
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = getRequestSiteOrigin(req);
    const sortedCategories = [...storeDb.categories].sort((a, b) => a.order - b.order);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=900');
    res.send(buildSitemapXml(origin, storeDb.products, sortedCategories));
  });

  // POST /api/coupons/validate (Disabled — promo code system turned off)
  app.post('/api/coupons/validate', authRateLimit, (_req: Request, res: Response) => {
    res.status(410).json({ error: 'Promo codes are currently disabled.' });
  });

  // POST /api/orders (Public/Customer COD Order Placement — never returns other orders)
  app.post('/api/orders', authRateLimit, (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const rawUserId =
      typeof body.userId === 'string' && SAFE_ID_REGEX.test(body.userId)
        ? body.userId
        : 'guest';
    const parsed = sanitizeIncomingOrder(body, rawUserId, 'storefront');
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const existingOrder = storeDb.orders.find((o) => o.orderId === parsed.order.orderId);
    if (existingOrder) {
      res.status(200).json({ order: existingOrder });
      return;
    }

    storeDb.orders.unshift(parsed.order);
    decrementStockForOrder(parsed.order);
    saveDatabase(storeDb);
    res.status(201).json({ order: parsed.order });
  });

  // POST /api/auth/register
  app.post('/api/auth/register', authRateLimit, async (req: Request, res: Response) => {
    try {
      const { fullName, identifier, password, wishlistIds } = req.body ?? {};
      if (typeof identifier === 'string' && isAuthorizedAdminEmail(identifier)) {
        res.status(403).json({
          error: 'This email is reserved. Please sign in using Continue with Google.',
        });
        return;
      }

      const cleanName = typeof fullName === 'string' ? fullName.trim().slice(0, 80) : '';
      if (cleanName.length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }

      const norm = normalizeIdentifierServer(identifier);
      if (!norm) {
        res
          .status(400)
          .json({ error: 'Enter a valid username (3–30 chars) or Bangladesh phone number.' });
        return;
      }

      if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
        res.status(400).json({ error: 'Password must be between 6 and 100 characters.' });
        return;
      }

      const existing = storeDb.accounts.find((a) => a.identifierKey === norm.key);
      const existingMod = storeDb.moderators.find((m) => m.identifierKey === norm.key);
      if (existing || existingMod) {
        res.status(409).json({
          error:
            norm.kind === 'phone'
              ? 'An account with this phone number already exists. Please login.'
              : 'This username is already taken. Please login or choose another.',
        });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = await hashPassword(password, salt);
      const nowIso = new Date().toISOString();
      const safeWishlist = Array.isArray(wishlistIds)
        ? wishlistIds
            .filter((v): v is string => typeof v === 'string' && SAFE_ID_REGEX.test(v))
            .slice(0, 50)
        : [];

      const account: StoredAccount = {
        id: `usr_${crypto.randomBytes(12).toString('hex')}`,
        identifierKey: norm.key,
        identifierDisplay: norm.display,
        identifierKind: norm.kind,
        fullName: cleanName,
        phone: norm.kind === 'phone' ? norm.display : '',
        district: 'Brahmanbaria',
        address: '',
        deliveryZone: 'brahmanbaria',
        wishlistIds: safeWishlist,
        passwordSalt: salt,
        passwordHash,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };

      storeDb.accounts.push(account);
      saveDatabase(storeDb);

      const token = signSessionToken(account.id, { role: 'customer' });
      res.status(201).json({
        token,
        isAdmin: false,
        account: toPublicAccount(account),
        orders: [],
      });
    } catch {
      res.status(500).json({ error: 'Could not create account right now.' });
    }
  });

  // POST /api/auth/login
  app.post('/api/auth/login', authRateLimit, async (req: Request, res: Response) => {
    try {
      const { identifier, password } = req.body ?? {};
      if (typeof identifier !== 'string' || typeof password !== 'string' || password.length < 1 || password.length > 100) {
        res.status(401).json({ error: 'Invalid username/phone number or password.' });
        return;
      }

      // Optional server-configured email/password login strictly for pdas27266@gmail.com
      if (isAuthorizedAdminEmail(identifier)) {
        const configuredAdminPassword = (process.env.ADMIN_PASSWORD || '').trim();
        if (configuredAdminPassword.length < 6) {
          res.status(401).json({
            error:
              'Admin password login is not configured. Please click "Continue with Google" with pdas27266@gmail.com.',
          });
          return;
        }
        if (!timingSafeStringMatch(password, configuredAdminPassword)) {
          res.status(401).json({ error: 'Invalid credentials.' });
          return;
        }

        const adminAcc = getOrCreateAdminProfileRecord();
        const token = signSessionToken(adminAcc.id, {
          role: 'admin',
          email: AUTHORIZED_ADMIN_EMAIL,
        });
        const adminOrders = storeDb.orders
          .filter((o) => o.userId === adminAcc.id)
          .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

        res.json({
          token,
          isAdmin: true,
          panelAccess: createSuperAdminPanelAccess(adminAcc.fullName),
          account: toPublicAccount(adminAcc),
          orders: adminOrders,
        });
        return;
      }

      // Check Moderator login (supports Email, BD Phone, or Username + Password)
      const modIdent = normalizeModeratorIdentifier(identifier);
      if (modIdent) {
        const mod = storeDb.moderators.find(
          (m) =>
            m.identifierKey === modIdent.key ||
            (modIdent.kind === 'email' && m.email && m.email.toLowerCase() === modIdent.display)
        );
        if (mod) {
          if (!mod.active) {
            res.status(403).json({
              error: 'This moderator account is currently paused by the store owner.',
            });
            return;
          }
          if (!mod.passwordHash || !mod.passwordSalt) {
            res.status(401).json({
              error: 'This moderator uses Google Sign-In. Please click "Continue with Google".',
            });
            return;
          }
          const okMod = await verifyPassword(password, mod.passwordSalt, mod.passwordHash);
          if (!okMod) {
            res.status(401).json({ error: 'Invalid username/phone number or password.' });
            return;
          }

          const token = signSessionToken(mod.id, {
            role: 'moderator',
            email: mod.email || '',
          });
          res.json({
            token,
            isAdmin: false,
            panelAccess: moderatorToPanelAccess(mod),
            account: {
              id: mod.id,
              fullName: mod.fullName,
              identifier: mod.identifierDisplay,
              identifierKind: mod.identifierKind,
              email: mod.email || '',
              phone: mod.identifierKind === 'phone' ? mod.identifierDisplay : '',
              district: 'Brahmanbaria',
              address: '',
              deliveryZone: 'brahmanbaria',
              wishlistIds: [],
            },
            orders: [],
          });
          return;
        }
      }

      const norm = normalizeIdentifierServer(identifier);
      if (!norm) {
        res.status(401).json({ error: 'Invalid username/phone number or password.' });
        return;
      }

      const account = storeDb.accounts.find((a) => a.identifierKey === norm.key);
      if (!account || !account.passwordHash) {
        res.status(401).json({ error: 'Invalid username/phone number or password.' });
        return;
      }

      const ok = await verifyPassword(password, account.passwordSalt, account.passwordHash);
      if (!ok) {
        res.status(401).json({ error: 'Invalid username/phone number or password.' });
        return;
      }

      const token = signSessionToken(account.id, { role: 'customer' });
      const userOrders = storeDb.orders
        .filter((o) => o.userId === account.id)
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

      res.json({
        token,
        isAdmin: false,
        panelAccess: null,
        account: toPublicAccount(account),
        orders: userOrders,
      });
    } catch {
      res.status(500).json({ error: 'Could not sign in right now.' });
    }
  });

  // PUT /api/account/profile
  app.put('/api/account/profile', requireBearerAuth, (req: AuthedRequest, res: Response) => {
    const account = req.authAccount!;
    const { fullName, phone, district, thana, address, deliveryZone, wishlistIds } = req.body ?? {};

    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      account.fullName = fullName.trim().slice(0, 80);
    }

    if (typeof phone === 'string') {
      const cleaned = phone.trim().replace(/[\s\-()]/g, '');
      if (cleaned === '') {
        account.phone = '';
      } else if (BD_PHONE_REGEX.test(cleaned)) {
        let normalized = cleaned;
        if (normalized.startsWith('+88')) normalized = normalized.slice(3);
        else if (normalized.startsWith('8801') && normalized.length === 13) {
          normalized = normalized.slice(2);
        }
        account.phone = normalized;
      } else {
        res.status(400).json({ error: 'Enter a valid Bangladesh phone number.' });
        return;
      }
    }

    if (typeof district === 'string') {
      account.district = district.trim().slice(0, 60);
    }

    if (typeof thana === 'string') {
      account.thana = thana.trim().slice(0, 80);
    }

    if (typeof address === 'string') {
      account.address = address.trim().slice(0, 300);
    }

    if (deliveryZone === 'brahmanbaria' || deliveryZone === 'outside') {
      account.deliveryZone = deliveryZone;
    }

    if (Array.isArray(wishlistIds)) {
      account.wishlistIds = wishlistIds
        .filter((v): v is string => typeof v === 'string' && SAFE_ID_REGEX.test(v))
        .slice(0, 50);
    }

    account.updatedAtIso = new Date().toISOString();
    saveDatabase(storeDb);
    res.json({ account: toPublicAccount(account) });
  });

  // GET /api/account/orders
  app.get('/api/account/orders', requireBearerAuth, (req: AuthedRequest, res: Response) => {
    const account = req.authAccount!;
    const userOrders = storeDb.orders
      .filter((o) => o.userId === account.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    res.json({ orders: userOrders });
  });

  // POST /api/account/orders
  app.post('/api/account/orders', requireBearerAuth, (req: AuthedRequest, res: Response) => {
    const account = req.authAccount!;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const parsed = sanitizeIncomingOrder(body, account.id, 'storefront');
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    storeDb.orders.unshift(parsed.order);
    decrementStockForOrder(parsed.order);
    saveDatabase(storeDb);
    res.status(201).json({ order: parsed.order });
  });

  // PATCH /api/account/orders/:orderId/cancel
  app.patch(
    '/api/account/orders/:orderId/cancel',
    requireBearerAuth,
    (req: AuthedRequest, res: Response) => {
      const account = req.authAccount!;
      const orderId = String(req.params.orderId || '').trim();
      const target = storeDb.orders.find(
        (o) => o.orderId === orderId && o.userId === account.id
      );
      if (!target) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (target.status !== 'pending') {
        res.status(409).json({ error: 'Only pending orders can be cancelled.' });
        return;
      }
      target.status = 'cancelled';
      saveDatabase(storeDb);
      res.json({ order: target });
    }
  );

  // =========================================================================
  // ROLE-PROTECTED ADMIN & MODERATOR API ROUTES (Granular Live RBAC)
  // =========================================================================

  // GET /api/admin/me (Verifies active Super Admin or Moderator session & live permissions)
  app.get('/api/admin/me', requirePanelPermission('any'), (req: AuthedRequest, res: Response) => {
    res.json({ panelAccess: req.panelAccess });
  });

  // GET /api/admin/products (Includes wholesale buyPrice ONLY if caller can manage products or view finance)
  app.get(
    '/api/admin/products',
    requirePanelPermission('any'),
    (req: AuthedRequest, res: Response) => {
      const access = req.panelAccess!;
      const canSeeCost =
        access.role === 'super_admin' ||
        access.permissions.manageProducts ||
        access.permissions.viewFinance;
      res.json({
        products: canSeeCost ? storeDb.products : storeDb.products.map(stripBuyPrice),
      });
    }
  );

  // POST /api/admin/products (Create new product)
  app.post(
    '/api/admin/products',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const built = buildValidatedProduct(body);
      if ('error' in built) {
        res.status(400).json({ error: built.error });
        return;
      }

      // Ensure unique product ID
      let uniqueId = built.id;
      let suffix = 2;
      while (storeDb.products.some((p) => p.id === uniqueId)) {
        uniqueId = `${built.id}-${suffix}`.slice(0, 64);
        suffix += 1;
      }
      const created: Product = { ...built, id: uniqueId, slug: uniqueId };
      storeDb.products.unshift(created);
      saveDatabase(storeDb);
      res.status(201).json({ product: created });
    }
  );

  // PUT /api/admin/products/:productId (Update existing product)
  app.put(
    '/api/admin/products/:productId',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const productId = String(req.params.productId || '').trim();
      if (!SAFE_ID_REGEX.test(productId)) {
        res.status(400).json({ error: 'Invalid product ID.' });
        return;
      }
      const idx = storeDb.products.findIndex((p) => p.id === productId);
      if (idx === -1) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }

      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const built = buildValidatedProduct(body, storeDb.products[idx]);
      if ('error' in built) {
        res.status(400).json({ error: built.error });
        return;
      }

      storeDb.products[idx] = built;
      saveDatabase(storeDb);
      res.json({ product: built });
    }
  );

  // DELETE /api/admin/products/:productId
  app.delete(
    '/api/admin/products/:productId',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const productId = String(req.params.productId || '').trim();
      if (!SAFE_ID_REGEX.test(productId)) {
        res.status(400).json({ error: 'Invalid product ID.' });
        return;
      }
      const idx = storeDb.products.findIndex((p) => p.id === productId);
      if (idx === -1) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }
      storeDb.products.splice(idx, 1);
      saveDatabase(storeDb);
      res.json({ ok: true });
    }
  );

  // =========================================================================
  // DYNAMIC CATEGORY MANAGEMENT (Super Admin or Moderator with manageProducts)
  // =========================================================================

  // GET /api/admin/categories
  app.get(
    '/api/admin/categories',
    requirePanelPermission('any'),
    (_req: AuthedRequest, res: Response) => {
      const sorted = [...storeDb.categories].sort((a, b) => a.order - b.order);
      res.json({ categories: sorted });
    }
  );

  // POST /api/admin/categories
  app.post(
    '/api/admin/categories',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const nameEn = typeof body.nameEn === 'string' ? body.nameEn.trim().slice(0, 60) : '';
      const nameBnRaw = typeof body.nameBn === 'string' ? body.nameBn.trim().slice(0, 60) : '';
      const nameBn = nameBnRaw || nameEn;

      if (nameEn.length < 2) {
        res.status(400).json({ error: 'Category name must be at least 2 characters.' });
        return;
      }

      const duplicate = storeDb.categories.find(
        (c) =>
          c.name.en.toLowerCase() === nameEn.toLowerCase() ||
          c.name.bn.toLowerCase() === nameBn.toLowerCase()
      );
      if (duplicate) {
        res.status(409).json({ error: 'A category with this name already exists.' });
        return;
      }

      let id = slugifyCategoryName(nameEn);
      let suffix = 2;
      while (id === 'all' || storeDb.categories.some((c) => c.id === id)) {
        id = `${slugifyCategoryName(nameEn)}-${suffix}`.slice(0, 48);
        suffix += 1;
      }

      const maxOrder = storeDb.categories.reduce((max, c) => Math.max(max, c.order), 0);
      const created: StoreCategory = {
        id,
        name: { en: nameEn, bn: nameBn },
        order: maxOrder + 1,
      };

      storeDb.categories.push(created);
      saveDatabase(storeDb);
      res.status(201).json({ category: created });
    }
  );

  // PUT /api/admin/categories/:categoryId
  app.put(
    '/api/admin/categories/:categoryId',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const categoryId = String(req.params.categoryId || '').trim();
      if (!SAFE_ID_REGEX.test(categoryId)) {
        res.status(400).json({ error: 'Invalid category ID.' });
        return;
      }
      const target = storeDb.categories.find((c) => c.id === categoryId);
      if (!target) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }

      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const nameEn = typeof body.nameEn === 'string' ? body.nameEn.trim().slice(0, 60) : '';
      const nameBnRaw = typeof body.nameBn === 'string' ? body.nameBn.trim().slice(0, 60) : '';
      const nameBn = nameBnRaw || nameEn;

      if (nameEn.length < 2) {
        res.status(400).json({ error: 'Category name must be at least 2 characters.' });
        return;
      }

      target.name = { en: nameEn, bn: nameBn };
      saveDatabase(storeDb);
      res.json({ category: target });
    }
  );

  // DELETE /api/admin/categories/:categoryId
  app.delete(
    '/api/admin/categories/:categoryId',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const categoryId = String(req.params.categoryId || '').trim();
      if (!SAFE_ID_REGEX.test(categoryId)) {
        res.status(400).json({ error: 'Invalid category ID.' });
        return;
      }
      if (storeDb.categories.length <= 1) {
        res.status(400).json({ error: 'You must keep at least one category.' });
        return;
      }
      const idx = storeDb.categories.findIndex((c) => c.id === categoryId);
      if (idx === -1) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }

      storeDb.categories.splice(idx, 1);
      const fallbackCategoryId = storeDb.categories[0].id;
      for (const product of storeDb.products) {
        if (product.category === categoryId) {
          product.category = fallbackCategoryId;
        }
      }
      saveDatabase(storeDb);
      res.json({ ok: true, fallbackCategoryId });
    }
  );

  // =========================================================================
  // HERO BANNER CUSTOMIZER API (Super Admin or Moderator with manageProducts)
  // =========================================================================

  function buildValidatedBanner(
    body: Record<string, unknown>,
    existing?: HeroBannerSlide
  ): HeroBannerSlide | { error: string } {
    const titleEn = typeof body.titleEn === 'string' ? body.titleEn.trim().slice(0, 120) : '';
    const titleBnRaw = typeof body.titleBn === 'string' ? body.titleBn.trim().slice(0, 120) : '';
    const titleBn = titleBnRaw || titleEn;
    if (titleEn.length < 2) {
      return { error: 'Banner headline (English) must be at least 2 characters.' };
    }

    const subtitleEn =
      typeof body.subtitleEn === 'string' ? body.subtitleEn.trim().slice(0, 200) : '';
    const subtitleBnRaw =
      typeof body.subtitleBn === 'string' ? body.subtitleBn.trim().slice(0, 200) : '';
    const subtitleBn = subtitleBnRaw || subtitleEn;

    const badgeEn =
      typeof body.badgeEn === 'string' && body.badgeEn.trim()
        ? body.badgeEn.trim().slice(0, 80)
        : 'Ashol Product Shop';
    const badgeBn =
      typeof body.badgeBn === 'string' && body.badgeBn.trim()
        ? body.badgeBn.trim().slice(0, 80)
        : badgeEn;

    const ctaEn =
      typeof body.ctaLabelEn === 'string' && body.ctaLabelEn.trim()
        ? body.ctaLabelEn.trim().slice(0, 40)
        : 'Shop Now';
    const ctaBn =
      typeof body.ctaLabelBn === 'string' && body.ctaLabelBn.trim()
        ? body.ctaLabelBn.trim().slice(0, 40)
        : ctaEn;

    const secEn =
      typeof body.secondaryCtaLabelEn === 'string'
        ? body.secondaryCtaLabelEn.trim().slice(0, 40)
        : '';
    const secBn =
      typeof body.secondaryCtaLabelBn === 'string'
        ? body.secondaryCtaLabelBn.trim().slice(0, 40)
        : secEn;

    const rawTheme = typeof body.theme === 'string' ? body.theme.trim() : 'dark';
    const theme: HeroBannerTheme = VALID_BANNER_THEMES.has(rawTheme as HeroBannerTheme)
      ? (rawTheme as HeroBannerTheme)
      : 'dark';

    const rawAction = typeof body.actionType === 'string' ? body.actionType.trim() : 'shop';
    const actionType: HeroBannerActionType = VALID_BANNER_ACTIONS.has(
      rawAction as HeroBannerActionType
    )
      ? (rawAction as HeroBannerActionType)
      : 'shop';

    const rawTargetCat =
      typeof body.targetCategory === 'string' ? body.targetCategory.trim() : '';
    const targetCategory =
      rawTargetCat && storeDb.categories.some((c) => c.id === rawTargetCat)
        ? rawTargetCat
        : undefined;

    const rawImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const safeImageUrl = sanitizeProductImageUrl(rawImage);
    if (safeImageUrl === null) {
      return { error: 'Banner image must be a valid https:// URL or PNG/JPG/WebP upload.' };
    }

    const active = typeof body.active === 'boolean' ? body.active : existing?.active ?? true;
    const maxOrder = storeDb.banners.reduce((max, b) => Math.max(max, b.order), 0);

    return {
      id: existing ? existing.id : `bnr_${crypto.randomBytes(6).toString('hex')}`,
      badge: { en: badgeEn, bn: badgeBn },
      title: { en: titleEn, bn: titleBn },
      subtitle: { en: subtitleEn, bn: subtitleBn },
      ctaLabel: { en: ctaEn, bn: ctaBn },
      secondaryCtaLabel: secEn ? { en: secEn, bn: secBn || secEn } : undefined,
      actionType,
      targetCategory,
      imageUrl: safeImageUrl || undefined,
      theme,
      active,
      order: existing ? existing.order : maxOrder + 1,
    };
  }

  // GET /api/admin/banners
  app.get(
    '/api/admin/banners',
    requirePanelPermission('manageProducts'),
    (_req: AuthedRequest, res: Response) => {
      const sorted = [...storeDb.banners].sort((a, b) => a.order - b.order);
      res.json({ banners: sorted });
    }
  );

  // POST /api/admin/banners
  app.post(
    '/api/admin/banners',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      if (storeDb.banners.length >= 10) {
        res.status(400).json({ error: 'Maximum 10 hero banners allowed.' });
        return;
      }
      const built = buildValidatedBanner(body);
      if ('error' in built) {
        res.status(400).json({ error: built.error });
        return;
      }
      storeDb.banners.push(built);
      saveDatabase(storeDb);
      res.status(201).json({ banner: built });
    }
  );

  // PUT /api/admin/banners/:bannerId
  app.put(
    '/api/admin/banners/:bannerId',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const bannerId = String(req.params.bannerId || '').trim();
      if (!SAFE_ID_REGEX.test(bannerId)) {
        res.status(400).json({ error: 'Invalid banner ID.' });
        return;
      }
      const idx = storeDb.banners.findIndex((b) => b.id === bannerId);
      if (idx === -1) {
        res.status(404).json({ error: 'Banner not found.' });
        return;
      }
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const built = buildValidatedBanner(body, storeDb.banners[idx]);
      if ('error' in built) {
        res.status(400).json({ error: built.error });
        return;
      }
      storeDb.banners[idx] = built;
      saveDatabase(storeDb);
      res.json({ banner: built });
    }
  );

  // PATCH /api/admin/banners/reorder
  app.patch(
    '/api/admin/banners/reorder',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const rawIds = Array.isArray(req.body?.bannerIds) ? req.body.bannerIds : [];
      const orderMap = new Map<string, number>();
      rawIds.forEach((id: unknown, index: number) => {
        if (typeof id === 'string' && SAFE_ID_REGEX.test(id)) {
          orderMap.set(id, index + 1);
        }
      });
      if (orderMap.size === 0) {
        res.status(400).json({ error: 'Provide a valid banner order list.' });
        return;
      }
      storeDb.banners.forEach((b, idx) => {
        b.order = orderMap.get(b.id) ?? orderMap.size + idx + 1;
      });
      storeDb.banners.sort((a, b) => a.order - b.order);
      saveDatabase(storeDb);
      res.json({ banners: storeDb.banners });
    }
  );

  // DELETE /api/admin/banners/:bannerId
  app.delete(
    '/api/admin/banners/:bannerId',
    requirePanelPermission('manageProducts'),
    (req: AuthedRequest, res: Response) => {
      const bannerId = String(req.params.bannerId || '').trim();
      if (!SAFE_ID_REGEX.test(bannerId)) {
        res.status(400).json({ error: 'Invalid banner ID.' });
        return;
      }
      if (storeDb.banners.length <= 1) {
        res.status(400).json({ error: 'You must keep at least one hero banner.' });
        return;
      }
      const idx = storeDb.banners.findIndex((b) => b.id === bannerId);
      if (idx === -1) {
        res.status(404).json({ error: 'Banner not found.' });
        return;
      }
      storeDb.banners.splice(idx, 1);
      saveDatabase(storeDb);
      res.json({ ok: true });
    }
  );

  // GET /api/admin/orders (All incoming customer orders — permitted for manageOrders or viewFinance)
  app.get('/api/admin/orders', requirePanelPermission('any'), (req: AuthedRequest, res: Response) => {
    const access = req.panelAccess!;
    if (
      access.role !== 'super_admin' &&
      !access.permissions.manageOrders &&
      !access.permissions.viewFinance
    ) {
      res.status(403).json({ error: 'Access Denied. Orders permission required.' });
      return;
    }
    const sorted = [...storeDb.orders].sort((a, b) =>
      b.createdAtIso.localeCompare(a.createdAtIso)
    );
    res.json({ orders: sorted });
  });

  // PATCH /api/admin/orders/bulk-status (Update multiple orders at once)
  app.patch(
    '/api/admin/orders/bulk-status',
    requirePanelPermission('manageOrders'),
    (req: AuthedRequest, res: Response) => {
      const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
      if (!VALID_ORDER_STATUSES.has(nextStatus as OrderStatus)) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }
      const rawIds = Array.isArray(req.body?.orderIds) ? req.body.orderIds : [];
      const orderIdSet = new Set<string>(
        rawIds
          .filter((id: unknown): id is string => typeof id === 'string' && ORDER_ID_REGEX.test(id))
          .slice(0, 100)
      );
      if (orderIdSet.size === 0) {
        res.status(400).json({ error: 'Select at least one valid order.' });
        return;
      }

      let updatedCount = 0;
      for (const order of storeDb.orders) {
        if (orderIdSet.has(order.orderId)) {
          order.status = nextStatus as OrderStatus;
          updatedCount += 1;
        }
      }
      if (updatedCount > 0) {
        saveDatabase(storeDb);
      }
      const sorted = [...storeDb.orders].sort((a, b) =>
        b.createdAtIso.localeCompare(a.createdAtIso)
      );
      res.json({ updatedCount, orders: sorted });
    }
  );

  // POST /api/admin/orders (Manual COD Order Entry for WhatsApp / Phone / Facebook orders)
  app.post(
    '/api/admin/orders',
    requirePanelPermission('manageOrders'),
    (req: AuthedRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const customerName =
      typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 80) : '';
    const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 300) : '';
    const deliveryZone = body.deliveryZone === 'outside' ? 'outside' : 'brahmanbaria';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2 || !BD_PHONE_REGEX.test(rawPhone) || address.length < 8) {
      res.status(400).json({ error: 'Enter valid customer name, Bangladesh phone, and full address.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Add at least one product to the manual order.' });
      return;
    }

    const builtItems: StoredOrder['items'] = [];
    const builtItemLines: string[] = [];
    let subtotal = 0;
    let itemCount = 0;

    for (const rawLine of rawItems.slice(0, 25)) {
      const line = (rawLine && typeof rawLine === 'object' ? rawLine : {}) as Record<
        string,
        unknown
      >;
      const productId = typeof line.productId === 'string' ? line.productId.trim() : '';
      const qty = Math.max(1, Math.min(50, Math.round(Number(line.quantity || 1))));
      const catalogProduct = storeDb.products.find((p) => p.id === productId);
      if (!catalogProduct) {
        res.status(400).json({ error: `Product "${productId}" not found in catalog.` });
        return;
      }
      const lineTotal = catalogProduct.price * qty;
      subtotal += lineTotal;
      itemCount += qty;
      builtItems.push({
        productId: catalogProduct.id,
        nameEn: catalogProduct.name.en,
        nameBn: catalogProduct.name.bn,
        packEn: catalogProduct.packInfo.en,
        packBn: catalogProduct.packInfo.bn,
        unitPrice: catalogProduct.price,
        quantity: qty,
        lineTotal,
      });
      builtItemLines.push(`${catalogProduct.name.en} x${qty} — ৳${lineTotal}`);
    }

    let orderId = generateServerOrderId();
    while (storeDb.orders.some((o) => o.orderId === orderId)) {
      orderId = generateServerOrderId();
    }

    const district = typeof body.district === 'string' ? body.district.trim().slice(0, 60) : '';
    const thana = typeof body.thana === 'string' ? body.thana.trim().slice(0, 80) : '';

    const parsed = sanitizeIncomingOrder(
      {
        orderId,
        customerName,
        phone: rawPhone,
        district,
        thana,
        address,
        deliveryZone,
        subtotal,
        itemCount,
        itemLines: builtItemLines,
        items: builtItems,
      },
      'manual_admin',
      'manual'
    );
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const requestedStatus =
      typeof body.status === 'string' && VALID_ORDER_STATUSES.has(body.status as OrderStatus)
        ? (body.status as OrderStatus)
        : 'confirmed';
    parsed.order.status = requestedStatus;

    storeDb.orders.unshift(parsed.order);
    decrementStockForOrder(parsed.order);
    saveDatabase(storeDb);
    res.status(201).json({ order: parsed.order });
  });

  // PATCH /api/admin/orders/:orderId/status
  app.patch(
    '/api/admin/orders/:orderId/status',
    requirePanelPermission('manageOrders'),
    (req: AuthedRequest, res: Response) => {
      const orderId = String(req.params.orderId || '').trim();
      const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
      if (!VALID_ORDER_STATUSES.has(nextStatus as OrderStatus)) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }

      const target = storeDb.orders.find((o) => o.orderId === orderId);
      if (!target) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      target.status = nextStatus as OrderStatus;
      saveDatabase(storeDb);
      res.json({ order: target });
    }
  );

  // GET /api/admin/expenses
  app.get(
    '/api/admin/expenses',
    requirePanelPermission('viewFinance'),
    (_req: AuthedRequest, res: Response) => {
      const sorted = [...storeDb.expenses].sort(
        (a, b) => b.dateIso.localeCompare(a.dateIso) || b.createdAtIso.localeCompare(a.createdAtIso)
      );
      res.json({ expenses: sorted });
    }
  );

  // POST /api/admin/expenses
  app.post(
    '/api/admin/expenses',
    requirePanelPermission('viewFinance'),
    (req: AuthedRequest, res: Response) => {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 100) : '';
      const rawCat = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
      const amount = Math.round(Number(req.body?.amount ?? 0));
      const dateIso =
        typeof req.body?.dateIso === 'string' && ISO_DATE_ONLY_REGEX.test(req.body.dateIso.trim())
          ? req.body.dateIso.trim()
          : new Date().toISOString().slice(0, 10);
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : '';

      if (title.length < 2) {
        res.status(400).json({ error: 'Expense title must be at least 2 characters.' });
        return;
      }
      if (!VALID_EXPENSE_CATEGORIES.has(rawCat as ExpenseCategory)) {
        res.status(400).json({ error: 'Select a valid expense category.' });
        return;
      }
      if (!Number.isFinite(amount) || amount < 1 || amount > 500000) {
        res.status(400).json({ error: 'Expense amount must be between ৳1 and ৳500,000.' });
        return;
      }

      const expense: AdminExpense = {
        id: `exp_${crypto.randomBytes(8).toString('hex')}`,
        title,
        category: rawCat as ExpenseCategory,
        amount,
        dateIso,
        note,
        createdAtIso: new Date().toISOString(),
      };
      storeDb.expenses.unshift(expense);
      saveDatabase(storeDb);
      res.status(201).json({ expense });
    }
  );

  // DELETE /api/admin/expenses/:expenseId
  app.delete(
    '/api/admin/expenses/:expenseId',
    requirePanelPermission('viewFinance'),
    (req: AuthedRequest, res: Response) => {
      const expenseId = String(req.params.expenseId || '').trim();
      if (!SAFE_ID_REGEX.test(expenseId)) {
        res.status(400).json({ error: 'Invalid expense ID.' });
        return;
      }
      const idx = storeDb.expenses.findIndex((e) => e.id === expenseId);
      if (idx === -1) {
        res.status(404).json({ error: 'Expense not found.' });
        return;
      }
      storeDb.expenses.splice(idx, 1);
      saveDatabase(storeDb);
      res.json({ ok: true });
    }
  );

  // =========================================================================
  // MODERATOR & TEAM ACCESS MANAGEMENT (STRICTLY SUPER ADMIN pdas27266@gmail.com ONLY)
  // =========================================================================

  // GET /api/admin/moderators
  app.get(
    '/api/admin/moderators',
    requirePanelPermission('super_admin'),
    (_req: AuthedRequest, res: Response) => {
      const sorted = [...storeDb.moderators].sort((a, b) =>
        b.createdAtIso.localeCompare(a.createdAtIso)
      );
      res.json({ moderators: sorted.map(toPublicModerator) });
    }
  );

  // POST /api/admin/moderators
  app.post(
    '/api/admin/moderators',
    requirePanelPermission('super_admin'),
    async (req: AuthedRequest, res: Response) => {
      try {
        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;
        const fullName =
          typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 80) : '';
        if (fullName.length < 2) {
          res.status(400).json({ error: 'Moderator full name must be at least 2 characters.' });
          return;
        }

        const norm = normalizeModeratorIdentifier(
          typeof body.identifier === 'string' ? body.identifier : ''
        );
        if (!norm) {
          res.status(400).json({
            error: 'Enter a valid Gmail/email, Bangladesh phone number (01XXXXXXXXX), or username.',
          });
          return;
        }
        if (norm.kind === 'email' && isAuthorizedAdminEmail(norm.display)) {
          res.status(400).json({
            error: 'The primary owner email already has permanent Super Admin access.',
          });
          return;
        }

        const duplicate = storeDb.moderators.find(
          (m) =>
            m.identifierKey === norm.key ||
            (norm.kind === 'email' && m.email && m.email.toLowerCase() === norm.display)
        );
        if (duplicate) {
          res.status(409).json({ error: 'A moderator with this email, phone, or username already exists.' });
          return;
        }

        const roleLabelRaw =
          typeof body.roleLabel === 'string' ? body.roleLabel.trim().slice(0, 40) : '';
        const roleLabel = roleLabelRaw.length >= 2 ? roleLabelRaw : 'Moderator';

        const permissions = sanitizeModeratorPermissions(body.permissions);
        if (!permissions) {
          res.status(400).json({ error: 'Select at least one permission for the moderator.' });
          return;
        }

        const rawPassword = typeof body.password === 'string' ? body.password : '';
        if (norm.kind !== 'email' && (rawPassword.length < 6 || rawPassword.length > 100)) {
          res.status(400).json({
            error: 'Password (6–100 characters) is required for phone or username moderators.',
          });
          return;
        }
        if (rawPassword.length > 0 && (rawPassword.length < 6 || rawPassword.length > 100)) {
          res.status(400).json({ error: 'Password must be between 6 and 100 characters.' });
          return;
        }

        let passwordSalt = '';
        let passwordHash = '';
        if (rawPassword.length >= 6) {
          passwordSalt = crypto.randomBytes(16).toString('hex');
          passwordHash = await hashPassword(rawPassword, passwordSalt);
        }

        const nowIso = new Date().toISOString();
        const created: StoredModerator = {
          id: `mod_${crypto.randomBytes(8).toString('hex')}`,
          fullName,
          identifierKey: norm.key,
          identifierDisplay: norm.display,
          identifierKind: norm.kind,
          email: norm.kind === 'email' ? norm.display : '',
          roleLabel,
          permissions,
          active: true,
          passwordSalt,
          passwordHash,
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
        };
        storeDb.moderators.unshift(created);
        saveDatabase(storeDb);
        res.status(201).json({ moderator: toPublicModerator(created) });
      } catch {
        res.status(500).json({ error: 'Could not create moderator right now.' });
      }
    }
  );

  // PATCH /api/admin/moderators/:modId
  app.patch(
    '/api/admin/moderators/:modId',
    requirePanelPermission('super_admin'),
    async (req: AuthedRequest, res: Response) => {
      try {
        const modId = String(req.params.modId || '').trim();
        if (!SAFE_ID_REGEX.test(modId)) {
          res.status(400).json({ error: 'Invalid moderator ID.' });
          return;
        }
        const target = storeDb.moderators.find((m) => m.id === modId);
        if (!target) {
          res.status(404).json({ error: 'Moderator not found.' });
          return;
        }

        const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
          string,
          unknown
        >;

        if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
          target.fullName = body.fullName.trim().slice(0, 80);
        }
        if (typeof body.roleLabel === 'string' && body.roleLabel.trim().length >= 2) {
          target.roleLabel = body.roleLabel.trim().slice(0, 40);
        }
        if (typeof body.active === 'boolean') {
          target.active = body.active;
        }
        if (body.permissions !== undefined) {
          const nextPerms = sanitizeModeratorPermissions(body.permissions);
          if (!nextPerms) {
            res.status(400).json({ error: 'Moderator must have at least one active permission.' });
            return;
          }
          target.permissions = nextPerms;
        }
        if (typeof body.password === 'string' && body.password.length > 0) {
          if (body.password.length < 6 || body.password.length > 100) {
            res.status(400).json({ error: 'New password must be between 6 and 100 characters.' });
            return;
          }
          const salt = crypto.randomBytes(16).toString('hex');
          target.passwordSalt = salt;
          target.passwordHash = await hashPassword(body.password, salt);
        }

        target.updatedAtIso = new Date().toISOString();
        saveDatabase(storeDb);
        res.json({ moderator: toPublicModerator(target) });
      } catch {
        res.status(500).json({ error: 'Could not update moderator right now.' });
      }
    }
  );

  // DELETE /api/admin/moderators/:modId
  app.delete(
    '/api/admin/moderators/:modId',
    requirePanelPermission('super_admin'),
    (req: AuthedRequest, res: Response) => {
      const modId = String(req.params.modId || '').trim();
      if (!SAFE_ID_REGEX.test(modId)) {
        res.status(400).json({ error: 'Invalid moderator ID.' });
        return;
      }
      const idx = storeDb.moderators.findIndex((m) => m.id === modId);
      if (idx === -1) {
        res.status(404).json({ error: 'Moderator not found.' });
        return;
      }
      storeDb.moderators.splice(idx, 1);
      saveDatabase(storeDb);
      res.json({ ok: true });
    }
  );

  // Legacy super-admin-only endpoints (retained for compatibility, strictly Owner-only)
  app.get('/api/admin/coupons', requirePanelPermission('super_admin'), (_req: AuthedRequest, res: Response) => {
    res.json({ coupons: storeDb.coupons });
  });

  // POST /api/admin/coupons
  app.post('/api/admin/coupons', requirePanelPermission('super_admin'), (req: AuthedRequest, res: Response) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const type: CouponType = req.body?.type === 'fixed' ? 'fixed' : 'percent';
    const value = Math.round(Number(req.body?.value ?? 0));
    const minSubtotal = Math.max(0, Math.min(100000, Math.round(Number(req.body?.minSubtotal ?? 0))));
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 160) : '';

    if (!COUPON_CODE_REGEX.test(code)) {
      res
        .status(400)
        .json({ error: 'Promo code must be 3–20 uppercase letters, numbers, hyphens, or underscores.' });
      return;
    }
    if (storeDb.coupons.some((c) => c.code === code)) {
      res.status(409).json({ error: `Promo code "${code}" already exists.` });
      return;
    }
    if (type === 'percent' && (!Number.isFinite(value) || value < 1 || value > 90)) {
      res.status(400).json({ error: 'Percentage discount must be between 1% and 90%.' });
      return;
    }
    if (type === 'fixed' && (!Number.isFinite(value) || value < 1 || value > 10000)) {
      res.status(400).json({ error: 'Fixed discount must be between ৳1 and ৳10,000.' });
      return;
    }

    const coupon: AdminCoupon = {
      id: `cpn_${crypto.randomBytes(8).toString('hex')}`,
      code,
      type,
      value,
      minSubtotal,
      active: true,
      usageCount: 0,
      description:
        description ||
        (type === 'percent' ? `${value}% off orders ৳${minSubtotal}+` : `৳${value} off orders ৳${minSubtotal}+`),
      createdAtIso: new Date().toISOString(),
    };
    storeDb.coupons.unshift(coupon);
    saveDatabase(storeDb);
    res.status(201).json({ coupon });
  });

  // PATCH /api/admin/coupons/:couponId
  app.patch(
    '/api/admin/coupons/:couponId',
    requirePanelPermission('super_admin'),
    (req: AuthedRequest, res: Response) => {
      const couponId = String(req.params.couponId || '').trim();
      if (!SAFE_ID_REGEX.test(couponId)) {
        res.status(400).json({ error: 'Invalid coupon ID.' });
        return;
      }
      const target = storeDb.coupons.find((c) => c.id === couponId);
      if (!target) {
        res.status(404).json({ error: 'Promo code not found.' });
        return;
      }
      if (typeof req.body?.active === 'boolean') {
        target.active = req.body.active;
      }
      saveDatabase(storeDb);
      res.json({ coupon: target });
    }
  );

  // DELETE /api/admin/coupons/:couponId
  app.delete(
    '/api/admin/coupons/:couponId',
    requirePanelPermission('super_admin'),
    (req: AuthedRequest, res: Response) => {
      const couponId = String(req.params.couponId || '').trim();
      if (!SAFE_ID_REGEX.test(couponId)) {
        res.status(400).json({ error: 'Invalid coupon ID.' });
        return;
      }
      const idx = storeDb.coupons.findIndex((c) => c.id === couponId);
      if (idx === -1) {
        res.status(404).json({ error: 'Promo code not found.' });
        return;
      }
      storeDb.coupons.splice(idx, 1);
      saveDatabase(storeDb);
      res.json({ ok: true });
    }
  );

  // GET /api/admin/customers (CRM directory aggregated from accounts + COD orders)
  app.get('/api/admin/customers', requirePanelPermission('super_admin'), (_req: AuthedRequest, res: Response) => {
    const map = new Map<string, AdminCustomerSummary>();

    const normalizePhoneKey = (phone: string): string => {
      const compact = phone.trim().replace(/[\s\-()]/g, '');
      if (compact.startsWith('+88')) return compact.slice(3);
      if (compact.startsWith('8801') && compact.length === 13) return compact.slice(2);
      return compact;
    };

    // 1. Seed with registered customer accounts (exclude admin profile)
    for (const acc of storeDb.accounts) {
      if (acc.id === 'admin_ashol_primary' || isAuthorizedAdminEmail(acc.email)) continue;
      const key = acc.phone ? `phone:${normalizePhoneKey(acc.phone)}` : `acc:${acc.id}`;
      map.set(key, {
        id: acc.id,
        name: acc.fullName,
        phone: acc.phone || '',
        identifier: acc.identifierDisplay,
        accountType: 'registered',
        orderCount: 0,
        deliveredCount: 0,
        cancelledCount: 0,
        successRatePercent: 100,
        riskLevel: 'low',
        blocked: false,
        totalSpent: 0,
        preferredZone: acc.deliveryZone,
        lastOrderIso: acc.createdAtIso,
        address: acc.address || acc.district || '',
      });
    }

    // 2. Fold in all COD orders
    for (const order of storeDb.orders) {
      const phoneKey = normalizePhoneKey(order.phone);
      const byPhoneKey = phoneKey ? `phone:${phoneKey}` : '';
      let entry =
        (byPhoneKey ? map.get(byPhoneKey) : undefined) ||
        Array.from(map.values()).find((c) => c.id === order.userId);

      if (!entry) {
        const key = byPhoneKey || `guest:${order.orderId}`;
        entry = {
          id: order.userId && order.userId !== 'guest' ? order.userId : key,
          name: order.customerName,
          phone: order.phone,
          identifier: order.phone,
          accountType: 'guest',
          orderCount: 0,
          deliveredCount: 0,
          cancelledCount: 0,
          successRatePercent: 100,
          riskLevel: 'low',
          blocked: false,
          totalSpent: 0,
          preferredZone: order.deliveryZone,
          lastOrderIso: order.createdAtIso,
          address: order.address,
        };
        map.set(key, entry);
      }

      if (order.status === 'cancelled' || order.status === 'returned') {
        entry.cancelledCount += 1;
      } else {
        entry.orderCount += 1;
        entry.totalSpent += order.total;
      }
      if (order.status === 'delivered') {
        entry.deliveredCount += 1;
      }
      const finalized = entry.deliveredCount + entry.cancelledCount;
      entry.successRatePercent = finalized > 0 ? Math.round((entry.deliveredCount / finalized) * 100) : 100;
      entry.riskLevel =
        entry.cancelledCount >= 3 || (finalized >= 2 && entry.successRatePercent < 40)
          ? 'high'
          : entry.cancelledCount >= 1 && entry.successRatePercent < 75
            ? 'medium'
            : 'low';
      if (order.createdAtIso > entry.lastOrderIso) {
        entry.lastOrderIso = order.createdAtIso;
        entry.preferredZone = order.deliveryZone;
        if (order.address) entry.address = order.address;
      }
    }

    const customers = Array.from(map.values()).sort(
      (a, b) => b.totalSpent - a.totalSpent || b.lastOrderIso.localeCompare(a.lastOrderIso)
    );
    res.json({ customers });
  });

  // GET /api/admin/settings
  app.get('/api/admin/settings', requirePanelPermission('super_admin'), (_req: AuthedRequest, res: Response) => {
    res.json({ settings: storeDb.settings });
  });

  // PUT /api/admin/settings
  app.put('/api/admin/settings', requirePanelPermission('super_admin'), (req: AuthedRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const announcementEn =
      typeof body.announcementEn === 'string'
        ? body.announcementEn.trim().slice(0, 220)
        : storeDb.settings.announcementEn;
    const announcementBn =
      typeof body.announcementBn === 'string'
        ? body.announcementBn.trim().slice(0, 220)
        : storeDb.settings.announcementBn;
    const brahmanbariaDeliveryFee = Math.round(
      Number(body.brahmanbariaDeliveryFee ?? storeDb.settings.brahmanbariaDeliveryFee)
    );
    const outsideDeliveryFee = Math.round(
      Number(body.outsideDeliveryFee ?? storeDb.settings.outsideDeliveryFee)
    );
    const whatsappNumber =
      typeof body.whatsappNumber === 'string'
        ? body.whatsappNumber.trim().replace(/[\s\-()]/g, '')
        : storeDb.settings.whatsappNumber;
    const lowStockThreshold = Math.round(
      Number(body.lowStockThreshold ?? storeDb.settings.lowStockThreshold)
    );
    const seoTitleEn =
      typeof body.seoTitleEn === 'string'
        ? body.seoTitleEn.trim().slice(0, 80)
        : storeDb.settings.seoTitleEn || DEFAULT_SEO_TITLE_EN;
    const seoTitleBn =
      typeof body.seoTitleBn === 'string'
        ? body.seoTitleBn.trim().slice(0, 80)
        : storeDb.settings.seoTitleBn || DEFAULT_SEO_TITLE_BN;
    const seoDescriptionEn =
      typeof body.seoDescriptionEn === 'string'
        ? body.seoDescriptionEn.trim().slice(0, 180)
        : storeDb.settings.seoDescriptionEn || DEFAULT_SEO_DESC_EN;
    const seoDescriptionBn =
      typeof body.seoDescriptionBn === 'string'
        ? body.seoDescriptionBn.trim().slice(0, 180)
        : storeDb.settings.seoDescriptionBn || DEFAULT_SEO_DESC_BN;
    const seoKeywords =
      typeof body.seoKeywords === 'string'
        ? body.seoKeywords.trim().slice(0, 300)
        : storeDb.settings.seoKeywords || DEFAULT_SEO_KEYWORDS;

    const validVerification =
      body.googleSiteVerification !== undefined
        ? validateGoogleSiteVerification(body.googleSiteVerification)
        : storeDb.settings.googleSiteVerification || '';
    if (validVerification === null) {
      res.status(400).json({
        error: 'Google Search Console verification code must be 10–120 letters, numbers, dashes, or underscores.',
      });
      return;
    }

    const validGa4 =
      body.googleAnalyticsId !== undefined
        ? validateGa4MeasurementId(body.googleAnalyticsId)
        : storeDb.settings.googleAnalyticsId || '';
    if (validGa4 === null) {
      res.status(400).json({
        error: 'Google Analytics ID must match format G-XXXXXXXXXX (or leave empty).',
      });
      return;
    }

    const validPixel =
      body.facebookPixelId !== undefined
        ? validateFacebookPixelId(body.facebookPixelId)
        : storeDb.settings.facebookPixelId || '';
    if (validPixel === null) {
      res.status(400).json({
        error: 'Facebook Pixel ID must be 10–20 digits only (or leave empty).',
      });
      return;
    }

    if (announcementEn.length < 5 || announcementBn.length < 5) {
      res.status(400).json({ error: 'Announcement text (EN & BN) must be at least 5 characters.' });
      return;
    }
    if (
      !Number.isFinite(brahmanbariaDeliveryFee) ||
      brahmanbariaDeliveryFee < 0 ||
      brahmanbariaDeliveryFee > 1000 ||
      !Number.isFinite(outsideDeliveryFee) ||
      outsideDeliveryFee < 0 ||
      outsideDeliveryFee > 1000
    ) {
      res.status(400).json({ error: 'Delivery fees must be between ৳0 and ৳1,000.' });
      return;
    }
    if (!BD_PHONE_REGEX.test(whatsappNumber)) {
      res.status(400).json({ error: 'Enter a valid Bangladesh WhatsApp phone number.' });
      return;
    }
    if (!Number.isFinite(lowStockThreshold) || lowStockThreshold < 1 || lowStockThreshold > 500) {
      res.status(400).json({ error: 'Low stock alert threshold must be between 1 and 500.' });
      return;
    }

    storeDb.settings = {
      announcementEn,
      announcementBn,
      brahmanbariaDeliveryFee,
      outsideDeliveryFee,
      whatsappNumber,
      lowStockThreshold,
      seoTitleEn: seoTitleEn || DEFAULT_SEO_TITLE_EN,
      seoTitleBn: seoTitleBn || DEFAULT_SEO_TITLE_BN,
      seoDescriptionEn: seoDescriptionEn || DEFAULT_SEO_DESC_EN,
      seoDescriptionBn: seoDescriptionBn || DEFAULT_SEO_DESC_BN,
      seoKeywords: seoKeywords || DEFAULT_SEO_KEYWORDS,
      googleSiteVerification: validVerification,
      googleAnalyticsId: validGa4,
      facebookPixelId: validPixel,
    };
    saveDatabase(storeDb);
    res.json({ settings: storeDb.settings });
  });

function mountProductionStatic(targetApp: express.Express): void {
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndexPath = path.resolve(distDir, 'index.html');
  const baseIndexHtml = fs.existsSync(distIndexPath)
    ? fs.readFileSync(distIndexPath, 'utf8')
    : '';
  targetApp.use(express.static(distDir, { index: false }));
  targetApp.get('*', (req, res) => {
    if (!baseIndexHtml) {
      if (fs.existsSync(distIndexPath)) {
        res.sendFile(distIndexPath);
        return;
      }
      res.status(404).send('Build output not found. Run npm run build.');
      return;
    }
    const origin = getRequestSiteOrigin(req);
    const pubSettings = toPublicSettings(storeDb.settings);
    const productQuery =
      typeof req.query.product === 'string' ? req.query.product.trim().toLowerCase() : '';
    const categoryQuery =
      typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';

    const matchedProduct = productQuery
      ? storeDb.products.find(
          (p) =>
            p.id.toLowerCase() === productQuery ||
            (p.slug && p.slug.toLowerCase() === productQuery)
        )
      : undefined;
    const matchedCategory = !matchedProduct && categoryQuery
      ? storeDb.categories.find((c) => c.id.toLowerCase() === categoryQuery)
      : undefined;

    const meta = matchedProduct
      ? buildProductSeoMeta(matchedProduct, 'en', pubSettings, origin)
      : matchedCategory
        ? buildCategorySeoMeta(matchedCategory, 'en', pubSettings, origin)
        : buildHomeSeoMeta('en', pubSettings, origin);

    if (req.path.toLowerCase().startsWith('/admin')) {
      meta.robots = 'noindex, nofollow';
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(injectHeadSeoIntoHtml(baseIndexHtml, meta));
  });
}

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    let viteMiddleware: express.RequestHandler | null = null;
    let viteInitError: Error | null = null;

    const httpServer = app.listen(PORT, '0.0.0.0', () => {
      console.log(`Ashol Product Shop server listening on http://0.0.0.0:${PORT}`);
    });

    const viteReady = (async () => {
      try {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
          server: {
            middlewareMode: true,
            hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
          },
          appType: 'spa',
        });
        viteMiddleware = vite.middlewares;
      } catch (err) {
        viteInitError = err instanceof Error ? err : new Error(String(err));
        console.error('Failed to initialize Vite dev middleware:', viteInitError);
      }
    })();

    app.use((req, res, next) => {
      if (viteMiddleware) {
        viteMiddleware(req, res, next);
        return;
      }
      viteReady
        .then(() => {
          if (viteMiddleware) {
            viteMiddleware(req, res, next);
          } else {
            res.status(503).send(viteInitError?.message || 'Dev server initializing...');
          }
        })
        .catch(next);
    });
  } else {
    mountProductionStatic(app);
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Ashol Product Shop server listening on http://0.0.0.0:${PORT}`);
    });
  }
}

if (process.env.VERCEL) {
  mountProductionStatic(app);
} else {
  void startServer();
}

export default app;
