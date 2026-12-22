import type {
  AdminCoupon,
  AdminSectionId,
  CategoryId,
  Language,
  ModeratorPermissions,
  OrderRecord,
  PanelAccessProfile,
  Product,
} from '../types/store';
import { WHATSAPP_INTL_NUMBER, formatBdt, toLocalizedDigits } from './commerce.ts';

export const AUTHORIZED_ADMIN_EMAIL = 'pdas27266@gmail.com';

export const FULL_ADMIN_PERMISSIONS: ModeratorPermissions = {
  manageOrders: true,
  manageProducts: true,
  viewFinance: true,
};

const MOD_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOD_BD_PHONE_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;
const MOD_USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,30}$/;

export function normalizeModeratorIdentifier(
  raw: string
): { key: string; display: string; kind: 'email' | 'phone' | 'username'; email?: string } | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 120) return null;

  if (trimmed.includes('@')) {
    const lower = trimmed.toLowerCase();
    if (!MOD_EMAIL_REGEX.test(lower)) return null;
    return { key: `email:${lower}`, display: lower, kind: 'email', email: lower };
  }

  const compact = trimmed.replace(/[\s\-()]/g, '');
  if (/^(?:\+?88)?01\d+$/.test(compact)) {
    if (!MOD_BD_PHONE_REGEX.test(compact)) return null;
    let normalized = compact;
    if (normalized.startsWith('+88')) normalized = normalized.slice(3);
    else if (normalized.startsWith('8801') && normalized.length === 13) {
      normalized = normalized.slice(2);
    }
    return { key: `phone:${normalized}`, display: normalized, kind: 'phone' };
  }

  const lower = trimmed.toLowerCase();
  if (!MOD_USERNAME_REGEX.test(lower)) return null;
  return { key: `user:${lower}`, display: lower, kind: 'username' };
}

export function canAccessAdminSection(
  access: PanelAccessProfile | null | undefined,
  section: AdminSectionId
): boolean {
  if (!access) return false;
  if (access.role === 'super_admin') {
    return isAuthorizedAdminEmail(access.email || access.identifier);
  }
  switch (section) {
    case 'overview':
    case 'help':
      return (
        access.permissions.manageOrders ||
        access.permissions.manageProducts ||
        access.permissions.viewFinance
      );
    case 'orders':
    case 'incomplete':
    case 'customers':
    case 'courier':
      return access.permissions.manageOrders;
    case 'products':
    case 'banners':
    case 'reviews':
    case 'marketing':
      return access.permissions.manageProducts;
    case 'finance':
      return access.permissions.viewFinance;
    case 'moderators':
    case 'seo':
    case 'content':
    case 'sms':
    case 'system':
      return false; // Strictly Super Admin (pdas27266@gmail.com) ONLY
    default:
      return false;
  }
}

export function getDefaultAdminSection(
  access: PanelAccessProfile | null | undefined
): AdminSectionId {
  if (!access) return 'overview';
  if (access.role === 'super_admin') return 'overview';
  if (access.permissions.manageOrders) return 'overview';
  if (access.permissions.manageProducts) return 'products';
  if (access.permissions.viewFinance) return 'finance';
  return 'overview';
}

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (typeof email !== 'string') return false;
  return email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL;
}

export function isAuthorizedAdminSession(params: {
  firebaseUser?: { email?: string | null; emailVerified?: boolean } | null;
  passwordSession?: { isAdmin?: boolean; profile?: { email?: string | null } } | null;
}): boolean {
  const { firebaseUser, passwordSession } = params;
  if (
    firebaseUser &&
    firebaseUser.emailVerified === true &&
    isAuthorizedAdminEmail(firebaseUser.email)
  ) {
    return true;
  }
  if (
    passwordSession &&
    passwordSession.isAdmin === true &&
    isAuthorizedAdminEmail(passwordSession.profile?.email)
  ) {
    return true;
  }
  return false;
}

export function isAdminRouteUrl(pathname: string, hash: string): boolean {
  const cleanPath = pathname.trim().toLowerCase();
  const cleanHash = hash.trim().toLowerCase();
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) return true;
  if (
    cleanHash === '#admin' ||
    cleanHash.startsWith('#admin/') ||
    cleanHash === '#/admin' ||
    cleanHash.startsWith('#/admin/')
  ) {
    return true;
  }
  return false;
}

const SAFE_DATA_IMAGE_REGEX = /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;

export function sanitizeProductImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    if (trimmed.includes('..')) return null;
    return trimmed;
  }
  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
    if (trimmed.length > 2_000_000) return null;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function slugifyProductName(nameEn: string): string {
  const slug = nameEn
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || `product-${Date.now()}`;
}

export function slugifyCategoryName(nameEn: string): string {
  const slug = nameEn
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  if (!slug || slug === 'all') return `cat-${Date.now().toString(36)}`;
  return slug;
}

export function computeOldPriceFromDiscount(sellPrice: number, discountPercent: number): number {
  const safeSell = Math.max(1, Math.round(sellPrice));
  const safeDiscount = Math.max(0, Math.min(90, Math.round(discountPercent)));
  if (safeDiscount <= 0) return safeSell;
  return Math.max(safeSell, Math.round(safeSell / (1 - safeDiscount / 100)));
}

export function formatSignedBdt(amount: number, lang: Language): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const hasFraction = Math.abs(abs - Math.round(abs)) > 0.001;
  const formatted = hasFraction
    ? abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : Math.round(abs).toLocaleString('en-US');
  return `${isNegative ? '-' : ''}৳${toLocalizedDigits(formatted, lang)}`;
}

export interface AdminSplitConfig {
  scope: 'active' | 'delivered';
  deductDeliveryCost: boolean;
  extraExpenses: number;
}

export interface AdminMetricsSummary {
  totalOrders: number;
  activeOrdersCount: number;
  pendingOrdersCount: number;
  pendingCodTotal: number;
  deliveredOrdersCount: number;
  cancelledOrdersCount: number;
  grossProductSales: number;
  totalDiscounts: number;
  totalDeliveryFees: number;
  grossWithDelivery: number;
  estimatedProductCost: number;
  deductedDeliveryCost: number;
  extraExpenses: number;
  netProfit: number;
  profitMarginPercent: number;
  partnerShareEach: number;
}

export function calculateAdminMetrics(
  orders: OrderRecord[],
  products: Product[],
  config: AdminSplitConfig
): AdminMetricsSummary {
  const productCostById = new Map<string, number>();
  for (const p of products) {
    if (typeof p.buyPrice === 'number' && p.buyPrice >= 0) {
      productCostById.set(p.id, p.buyPrice);
    }
  }

  let activeOrdersCount = 0;
  let pendingOrdersCount = 0;
  let pendingCodTotal = 0;
  let deliveredOrdersCount = 0;
  let cancelledOrdersCount = 0;

  let grossProductSales = 0;
  let totalDiscounts = 0;
  let totalDeliveryFees = 0;
  let estimatedProductCost = 0;

  for (const order of orders) {
    if (order.status === 'cancelled') {
      cancelledOrdersCount += 1;
      continue;
    }

    activeOrdersCount += 1;
    if (order.status === 'pending') {
      pendingOrdersCount += 1;
      pendingCodTotal += order.total;
    }
    if (order.status === 'delivered') {
      deliveredOrdersCount += 1;
    }

    const includedInFinancials =
      config.scope === 'delivered' ? order.status === 'delivered' : true;
    if (!includedInFinancials) continue;

    const orderDiscount = Math.max(0, Math.round(Number(order.discountAmount) || 0));
    const netOrderProductRevenue = Math.max(0, order.subtotal - orderDiscount);

    grossProductSales += netOrderProductRevenue;
    totalDiscounts += orderDiscount;
    totalDeliveryFees += order.deliveryCharge;

    if (Array.isArray(order.items) && order.items.length > 0 && order.items[0].unitPrice > 0) {
      for (const item of order.items) {
        const knownCost = productCostById.get(item.productId);
        const unitCost =
          knownCost !== undefined ? knownCost : Math.round(item.unitPrice * 0.62);
        estimatedProductCost += unitCost * Math.max(1, item.quantity);
      }
    } else {
      estimatedProductCost += Math.round(order.subtotal * 0.62);
    }
  }

  const deductedDeliveryCost = config.deductDeliveryCost ? totalDeliveryFees : 0;
  const extraExpenses = Math.max(0, Math.round(Number(config.extraExpenses) || 0));
  const netProfit =
    grossProductSales - estimatedProductCost - deductedDeliveryCost - extraExpenses;
  const profitMarginPercent =
    grossProductSales > 0 ? Math.round((netProfit / grossProductSales) * 1000) / 10 : 0;
  const partnerShareEach = Math.round((netProfit / 2) * 100) / 100;

  return {
    totalOrders: orders.length,
    activeOrdersCount,
    pendingOrdersCount,
    pendingCodTotal,
    deliveredOrdersCount,
    cancelledOrdersCount,
    grossProductSales,
    totalDiscounts,
    totalDeliveryFees,
    grossWithDelivery: grossProductSales + totalDeliveryFees,
    estimatedProductCost,
    deductedDeliveryCost,
    extraExpenses,
    netProfit,
    profitMarginPercent,
    partnerShareEach,
  };
}

export interface DailyRevenuePoint {
  dateKey: string;
  label: string;
  ordersCount: number;
  revenue: number;
  profit: number;
}

export function buildRevenueSeries(
  orders: OrderRecord[],
  products: Product[],
  days = 7,
  nowDate: Date = new Date()
): DailyRevenuePoint[] {
  const safeDays = Math.max(1, Math.min(30, Math.round(days)));
  const costMap = new Map<string, number>();
  for (const p of products) {
    if (typeof p.buyPrice === 'number') costMap.set(p.id, p.buyPrice);
  }

  const buckets = new Map<string, DailyRevenuePoint>();
  const orderedKeys: string[] = [];

  for (let i = safeDays - 1; i >= 0; i -= 1) {
    const d = new Date(nowDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    orderedKeys.push(key);
    buckets.set(key, {
      dateKey: key,
      label,
      ordersCount: 0,
      revenue: 0,
      profit: 0,
    });
  }

  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const key = (order.createdAtIso || '').slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;

    const discount = Math.max(0, Math.round(Number(order.discountAmount) || 0));
    const revenue = Math.max(0, order.subtotal - discount);
    let cost = 0;
    if (Array.isArray(order.items) && order.items.length > 0 && order.items[0].unitPrice > 0) {
      for (const item of order.items) {
        const unitCost = costMap.get(item.productId) ?? Math.round(item.unitPrice * 0.62);
        cost += unitCost * Math.max(1, item.quantity);
      }
    } else {
      cost = Math.round(order.subtotal * 0.62);
    }

    bucket.ordersCount += 1;
    bucket.revenue += revenue;
    bucket.profit += revenue - cost;
  }

  return orderedKeys.map((k) => buckets.get(k)!);
}

export interface CategorySalesItem {
  category: Exclude<CategoryId, 'all'>;
  revenue: number;
  unitsSold: number;
  sharePercent: number;
}

export function buildCategorySalesBreakdown(
  orders: OrderRecord[],
  products: Product[]
): CategorySalesItem[] {
  const categoryByProductId = new Map<string, Exclude<CategoryId, 'all'>>();
  for (const p of products) {
    categoryByProductId.set(p.id, p.category);
  }

  const totals = new Map<Exclude<CategoryId, 'all'>, { revenue: number; unitsSold: number }>();
  let totalRev = 0;

  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const item of order.items || []) {
      if (item.lineTotal <= 0) continue;
      const cat = categoryByProductId.get(item.productId) || 'masks';
      const existing = totals.get(cat) || { revenue: 0, unitsSold: 0 };
      existing.revenue += item.lineTotal;
      existing.unitsSold += Math.max(1, item.quantity);
      totals.set(cat, existing);
      totalRev += item.lineTotal;
    }
  }

  return Array.from(totals.entries())
    .map(([category, val]) => ({
      category,
      revenue: val.revenue,
      unitsSold: val.unitsSold,
      sharePercent: totalRev > 0 ? Math.round((val.revenue / totalRev) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export interface InventoryValuationSummary {
  totalSkus: number;
  totalUnits: number;
  wholesaleValue: number;
  retailValue: number;
  outOfStockCount: number;
  lowStockProducts: Product[];
}

export function calculateInventoryValuation(
  products: Product[],
  lowStockThreshold = 10
): InventoryValuationSummary {
  const threshold = Math.max(1, Math.round(lowStockThreshold));
  let totalUnits = 0;
  let wholesaleValue = 0;
  let retailValue = 0;
  let outOfStockCount = 0;
  const lowStockProducts: Product[] = [];

  for (const p of products) {
    const qty = Math.max(0, p.stock);
    const buyCost = p.buyPrice ?? Math.round(p.price * 0.62);
    totalUnits += qty;
    wholesaleValue += qty * buyCost;
    retailValue += qty * p.price;
    if (qty === 0) outOfStockCount += 1;
    if (qty <= threshold) lowStockProducts.push(p);
  }

  lowStockProducts.sort((a, b) => a.stock - b.stock);

  return {
    totalSkus: products.length,
    totalUnits,
    wholesaleValue,
    retailValue,
    outOfStockCount,
    lowStockProducts,
  };
}

export function evaluateCouponDiscount(
  coupon: Pick<AdminCoupon, 'code' | 'type' | 'value' | 'minSubtotal' | 'active'>,
  subtotal: number
): { valid: boolean; discountAmount: number; reason?: string } {
  const safeSubtotal = Math.max(0, Math.round(subtotal));
  if (!coupon.active) {
    return { valid: false, discountAmount: 0, reason: 'This promo code is currently inactive.' };
  }
  if (safeSubtotal < coupon.minSubtotal) {
    return {
      valid: false,
      discountAmount: 0,
      reason: `Minimum order of ৳${coupon.minSubtotal} required for ${coupon.code}.`,
    };
  }
  const rawDiscount =
    coupon.type === 'percent'
      ? Math.round((safeSubtotal * Math.min(90, Math.max(1, coupon.value))) / 100)
      : Math.round(Math.max(1, coupon.value));

  // Never discount below ৳1 subtotal
  const cappedDiscount = Math.max(0, Math.min(safeSubtotal - 1, rawDiscount));
  return { valid: true, discountAmount: cappedDiscount };
}

/**
 * Neutralizes CSV formula injection (=, +, -, @, tab, CR) and quotes RFC-4180 cells.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildOrdersCsv(orders: OrderRecord[]): string {
  const header = [
    'Order ID',
    'Date',
    'Status',
    'Source',
    'Customer Name',
    'Phone',
    'District',
    'Thana',
    'Delivery Zone',
    'Address',
    'Items',
    'Subtotal (BDT)',
    'Delivery Fee (BDT)',
    'Total COD (BDT)',
  ];
  const rows = orders.map((o) => [
    o.orderId,
    o.createdAtIso,
    o.status,
    o.source || 'storefront',
    o.customerName,
    o.phone,
    o.district || '',
    o.thana || '',
    o.deliveryZone === 'brahmanbaria' ? 'Brahmanbaria' : 'Outside Brahmanbaria',
    o.address,
    o.itemLines.join(' | '),
    o.subtotal,
    o.deliveryCharge,
    o.total,
  ]);

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function buildProductsCsv(products: Product[]): string {
  const header = [
    'Product ID',
    'Name (EN)',
    'Name (BN)',
    'Category',
    'Pack/Size',
    'Buy Price (BDT)',
    'Sell Price (BDT)',
    'Old Price (BDT)',
    'Unit Profit (BDT)',
    'Stock',
    'Flash Sale',
  ];
  const rows = products.map((p) => {
    const buy = p.buyPrice ?? Math.round(p.price * 0.62);
    return [
      p.id,
      p.name.en,
      p.name.bn,
      p.category,
      p.packInfo.en,
      buy,
      p.price,
      p.originalPrice,
      p.price - buy,
      p.stock,
      p.isFlashSale ? 'Yes' : 'No',
    ];
  });

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function buildAdminOrderCopyText(order: OrderRecord, lang: Language): string {
  const zoneLabel =
    order.deliveryZone === 'brahmanbaria'
      ? lang === 'bn'
        ? `ব্রাহ্মণবাড়িয়া (৳${toLocalizedDigits(order.deliveryCharge, 'bn')})`
        : `Brahmanbaria (৳${order.deliveryCharge})`
      : lang === 'bn'
        ? `ব্রাহ্মণবাড়িয়ার বাইরে (৳${toLocalizedDigits(order.deliveryCharge, 'bn')})`
        : `Outside Brahmanbaria (৳${order.deliveryCharge})`;

  const itemsBlock =
    order.itemLines.length > 0
      ? order.itemLines.map((line) => `• ${line}`).join('\n')
      : order.items
          .map((item) => `• ${item.nameEn} x${item.quantity} — ৳${item.lineTotal}`)
          .join('\n');

  const lines = [
    `Ashol Product Shop — COD Parcel Order`,
    `Order ID: ${order.orderId}`,
    `Status: ${order.status.toUpperCase()}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.phone}`,
    `Zone: ${zoneLabel}`,
    `Address: ${order.address}`,
    `Items:`,
    itemsBlock,
    `Subtotal: ${formatBdt(order.subtotal, 'en')}`,
    `Delivery Fee: ${formatBdt(order.deliveryCharge, 'en')}`,
    `Total Payable (COD): ${formatBdt(order.total, 'en')}`,
  ];

  return lines.join('\n');
}

export function buildAdminWhatsAppOrderUrl(order: OrderRecord, lang: Language): string {
  const text = buildAdminOrderCopyText(order, lang);
  return `https://wa.me/${WHATSAPP_INTL_NUMBER}?text=${encodeURIComponent(text)}`;
}

