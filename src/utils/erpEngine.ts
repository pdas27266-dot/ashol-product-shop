import type {
  AdminCoupon,
  AdminCustomerSummary,
  AdminExpense,
  CourierProviderId,
  CustomOrderStatusDef,
  ErpStateBundle,
  OrderRecord,
  OrderStatus,
  Product,
  SearchLogEntry,
  SmsEventType,
  SmsTemplateConfig,
} from '../types/store';
import { escapeCsvCell } from './admin.ts';
import { normalizeBangladeshPhone } from './commerce.ts';

// ---------------------------------------------------------------------------
// 1. Typo-Tolerant Smart Search (Bangla & English) + Suggestions + Analytics
// ---------------------------------------------------------------------------

export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;
  if (Math.abs(s.length - t.length) > 3) return Math.abs(s.length - t.length);

  const prev = new Array<number>(t.length + 1);
  const curr = new Array<number>(t.length + 1);
  for (let j = 0; j <= t.length; j += 1) prev[j] = j;

  for (let i = 1; i <= s.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j += 1) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= t.length; j += 1) prev[j] = curr[j];
  }
  return prev[t.length];
}

const BUILTIN_BILINGUAL_SYNONYMS: Record<string, string[]> = {
  mask: ['মাস্ক', 'ফেস মাস্ক', 'শিট মাস্ক', 'sleeping', 'sheet'],
  facewash: ['ফেসওয়াশ', 'ফেস ওয়াশ', 'ফেইসওয়াশ', 'cleanser', 'face wash', 'রাইস'],
  serum: ['সিরাম', 'নিয়াসিনামাইড', 'niacinamide', 'glow'],
  cream: ['ক্রিম', 'ময়েশ্চারাইজার', 'ভিটামিন সি', 'স্নাইল', 'snail', 'vitamin'],
  sunscreen: ['সানস্ক্রিন', 'সানব্লক', 'spf', 'uv', 'রোদ'],
  combo: ['কম্বো', 'প্যাকেজ', 'সেট', 'অফার', 'set', 'pack'],
  aloe: ['অ্যালোভেরা', 'জেল', 'gel', 'soothing'],
  sakura: ['সাকুরা', 'স্যাকুরা', 'গোলাপি', 'sleeping'],
};

function tokenizeText(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()|[\]]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

export function smartSearchProducts(
  products: Product[],
  category: string,
  rawQuery: string,
  customKeywords?: Record<string, string[]>,
  includeUnpublished = false
): Product[] {
  const visible = products.filter((p) => includeUnpublished || p.published !== false);
  const byCategory =
    category === 'all' ? visible : visible.filter((p) => p.category === category);

  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return byCategory;

  const mergedSynonyms: Record<string, string[]> = { ...BUILTIN_BILINGUAL_SYNONYMS };
  if (customKeywords) {
    for (const [key, vals] of Object.entries(customKeywords)) {
      const k = key.trim().toLowerCase();
      if (!k) continue;
      mergedSynonyms[k] = Array.from(new Set([...(mergedSynonyms[k] || []), ...vals]));
    }
  }

  const queryTokens = tokenizeText(trimmed);
  const expandedTokens = new Set<string>(queryTokens);
  for (const token of queryTokens) {
    for (const [root, syns] of Object.entries(mergedSynonyms)) {
      const allTerms = [root, ...syns.map((s) => s.toLowerCase())];
      const matchesGroup = allTerms.some(
        (term) =>
          term.includes(token) ||
          token.includes(term) ||
          (token.length >= 4 && levenshteinDistance(token, term) <= 1)
      );
      if (matchesGroup) {
        allTerms.forEach((term) => expandedTokens.add(term));
      }
    }
  }

  const scored: { product: Product; score: number }[] = [];

  for (const product of byCategory) {
    const haystack = [
      product.name.en,
      product.name.bn,
      product.sku || '',
      product.category,
      product.packInfo.en,
      product.packInfo.bn,
      product.description.en,
      product.description.bn,
      product.skinType.en,
      product.skinType.bn,
      product.ingredients.en,
      product.ingredients.bn,
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;

    // Exact substring match on full query
    if (product.name.en.toLowerCase().includes(trimmed) || product.name.bn.toLowerCase().includes(trimmed)) {
      score += 100;
    } else if (haystack.includes(trimmed)) {
      score += 65;
    }

    // Token + synonym + typo-tolerant Levenshtein matching
    const haystackWords = tokenizeText(haystack);
    for (const qt of queryTokens) {
      if (haystack.includes(qt)) {
        score += 35;
        continue;
      }
      const maxEdits = qt.length >= 6 ? 2 : qt.length >= 4 ? 1 : 0;
      if (maxEdits > 0) {
        const fuzzyHit = haystackWords.some((hw) => levenshteinDistance(qt, hw) <= maxEdits);
        if (fuzzyHit) {
          score += 22;
        }
      }
    }

    // Expanded bilingual synonym hits
    for (const exp of expandedTokens) {
      if (exp.length >= 2 && haystack.includes(exp)) {
        score += 12;
      }
    }

    if (score > 0) {
      scored.push({ product, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || b.product.stock - a.product.stock);
  return scored.map((item) => item.product);
}

export interface SearchSuggestionItem {
  label: string;
  query: string;
  productId?: string;
  price?: number;
}

export function buildSearchSuggestions(
  products: Product[],
  rawQuery: string,
  lang: 'en' | 'bn',
  customKeywords?: Record<string, string[]>,
  limit = 6
): SearchSuggestionItem[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return products
      .filter((p) => p.published !== false)
      .slice(0, limit)
      .map((p) => ({
        label: p.name[lang],
        query: p.name[lang],
        productId: p.id,
        price: p.price,
      }));
  }

  const matched = smartSearchProducts(products, 'all', trimmed, customKeywords, false);
  return matched.slice(0, limit).map((p) => ({
    label: p.name[lang],
    query: p.name[lang],
    productId: p.id,
    price: p.price,
  }));
}

export interface SearchAnalyticsSummary {
  totalSearches: number;
  uniqueQueries: number;
  zeroResultCount: number;
  topKeywords: { query: string; count: number; avgResults: number }[];
  zeroResultQueries: { query: string; count: number; lastSeenIso: string }[];
}

export function summarizeSearchAnalytics(logs: SearchLogEntry[]): SearchAnalyticsSummary {
  const map = new Map<string, { count: number; resultsSum: number; zeroCount: number; lastSeenIso: string }>();

  let zeroResultCount = 0;
  for (const log of logs) {
    const key = log.query.trim().toLowerCase();
    if (!key) continue;
    const prev = map.get(key) || { count: 0, resultsSum: 0, zeroCount: 0, lastSeenIso: log.timestampIso };
    prev.count += 1;
    prev.resultsSum += Math.max(0, log.resultsCount);
    if (log.resultsCount === 0) {
      prev.zeroCount += 1;
      zeroResultCount += 1;
    }
    if (log.timestampIso > prev.lastSeenIso) prev.lastSeenIso = log.timestampIso;
    map.set(key, prev);
  }

  const topKeywords = Array.from(map.entries())
    .map(([query, stat]) => ({
      query,
      count: stat.count,
      avgResults: Math.round((stat.resultsSum / stat.count) * 10) / 10,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  const zeroResultQueries = Array.from(map.entries())
    .filter(([, stat]) => stat.zeroCount > 0)
    .map(([query, stat]) => ({
      query,
      count: stat.zeroCount,
      lastSeenIso: stat.lastSeenIso,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  return {
    totalSearches: logs.length,
    uniqueQueries: map.size,
    zeroResultCount,
    topKeywords,
    zeroResultQueries,
  };
}

// ---------------------------------------------------------------------------
// 2. Customer Management & Fake Order Protection
// ---------------------------------------------------------------------------

export function buildCustomerDirectory(
  orders: OrderRecord[],
  blockedPhones: string[] = [],
  deletedCustomerPhones: string[] = []
): AdminCustomerSummary[] {
  const blockedSet = new Set(blockedPhones.map((p) => normalizeBangladeshPhone(p)));
  const deletedSet = new Set(deletedCustomerPhones.map((p) => normalizeBangladeshPhone(p)));
  const map = new Map<string, AdminCustomerSummary>();

  for (const order of orders) {
    if (order.deletedAtIso) continue;
    const normPhone = normalizeBangladeshPhone(order.phone || '');
    const key = normPhone || `guest:${order.orderId}`;

    let entry = map.get(key);
    if (!entry) {
      entry = {
        id: key,
        name: order.customerName,
        phone: normPhone || order.phone,
        identifier: normPhone || order.phone,
        accountType: order.userId && order.userId !== 'guest' && order.userId !== 'manual_admin' ? 'registered' : 'guest',
        orderCount: 0,
        deliveredCount: 0,
        cancelledCount: 0,
        successRatePercent: 100,
        riskLevel: 'low',
        blocked: blockedSet.has(normPhone),
        totalSpent: 0,
        preferredZone: order.deliveryZone,
        lastOrderIso: order.createdAtIso,
        address: order.address,
        deletedAtIso: deletedSet.has(normPhone) ? 'deleted' : undefined,
      };
      map.set(key, entry);
    }

    entry.orderCount += 1;
    if (order.status === 'delivered') {
      entry.deliveredCount += 1;
      entry.totalSpent += order.total;
    } else if (order.status === 'cancelled' || order.status === 'returned') {
      entry.cancelledCount += 1;
    } else {
      entry.totalSpent += order.total;
    }

    if (order.createdAtIso > entry.lastOrderIso) {
      entry.lastOrderIso = order.createdAtIso;
      entry.name = order.customerName || entry.name;
      entry.address = order.address || entry.address;
      entry.preferredZone = order.deliveryZone;
    }
  }

  for (const customer of map.values()) {
    const finalized = customer.deliveredCount + customer.cancelledCount;
    customer.successRatePercent =
      finalized > 0
        ? Math.round((customer.deliveredCount / finalized) * 100)
        : customer.orderCount > 0
          ? 100
          : 0;

    if (
      customer.blocked ||
      customer.cancelledCount >= 3 ||
      (finalized >= 2 && customer.successRatePercent < 40)
    ) {
      customer.riskLevel = 'high';
    } else if (
      customer.cancelledCount >= 1 &&
      finalized >= 1 &&
      customer.successRatePercent < 75
    ) {
      customer.riskLevel = 'medium';
    } else {
      customer.riskLevel = 'low';
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.totalSpent - a.totalSpent || b.lastOrderIso.localeCompare(a.lastOrderIso)
  );
}

export interface FraudCheckResult {
  allowed: boolean;
  reasonCode?: 'blocked_phone' | 'duplicate_order' | 'hourly_limit';
  messageEn?: string;
  messageBn?: string;
}

export function evaluateOrderFraudProtection(params: {
  phone: string;
  subtotal: number;
  existingOrders: OrderRecord[];
  blockedPhones?: string[];
  hourlyOrderLimit?: number;
  duplicateWindowMinutes?: number;
  nowMs?: number;
}): FraudCheckResult {
  const normPhone = normalizeBangladeshPhone(params.phone);
  const nowMs = params.nowMs ?? Date.now();
  const blockedSet = new Set((params.blockedPhones || []).map((p) => normalizeBangladeshPhone(p)));

  if (blockedSet.has(normPhone)) {
    return {
      allowed: false,
      reasonCode: 'blocked_phone',
      messageEn: 'This phone number is restricted from placing orders. Contact support on WhatsApp.',
      messageBn: 'এই ফোন নম্বরটি অর্ডার করার জন্য সীমাবদ্ধ করা হয়েছে। অনুগ্রহ করে হোয়াটসঅ্যাপে যোগাযোগ করুন।',
    };
  }

  const dupWindowMs = Math.max(1, params.duplicateWindowMinutes ?? 10) * 60 * 1000;
  const hourlyLimit = Math.max(1, params.hourlyOrderLimit ?? 4);
  const oneHourMs = 60 * 60 * 1000;

  let ordersInLastHour = 0;

  for (const order of params.existingOrders) {
    if (order.deletedAtIso || order.status === 'cancelled') continue;
    if (normalizeBangladeshPhone(order.phone) !== normPhone) continue;
    const createdMs = Date.parse(order.createdAtIso);
    if (!Number.isFinite(createdMs)) continue;
    const ageMs = nowMs - createdMs;
    if (ageMs < 0) continue;

    if (ageMs <= dupWindowMs && order.subtotal === params.subtotal) {
      return {
        allowed: false,
        reasonCode: 'duplicate_order',
        messageEn: 'A similar order was just placed from this number. Please wait a few minutes.',
        messageBn: 'এই নম্বর থেকে কিছুক্ষণ আগেই একই ধরনের অর্ডার করা হয়েছে। অনুগ্রহ করে কয়েক মিনিট অপেক্ষা করুন।',
      };
    }

    if (ageMs <= oneHourMs) {
      ordersInLastHour += 1;
    }
  }

  if (ordersInLastHour >= hourlyLimit) {
    return {
      allowed: false,
      reasonCode: 'hourly_limit',
      messageEn: `Hourly order limit (${hourlyLimit}) reached for this phone number. Try again shortly.`,
      messageBn: `এই নম্বরের জন্য প্রতি ঘণ্টার অর্ডার সীমা (${hourlyLimit}টি) পূর্ণ হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।`,
    };
  }

  return { allowed: true };
}

// ---------------------------------------------------------------------------
// 3. Extended Coupon Evaluation (Active, Min Order, Expiry Date, Max Usage)
// ---------------------------------------------------------------------------

export function evaluateExtendedCoupon(
  coupons: AdminCoupon[],
  rawCode: string,
  subtotal: number,
  nowIso: string = new Date().toISOString()
): { valid: boolean; coupon?: AdminCoupon; discountAmount: number; reasonEn?: string; reasonBn?: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      discountAmount: 0,
      reasonEn: 'Enter a coupon code.',
      reasonBn: 'একটি কুপন কোড লিখুন।',
    };
  }

  const coupon = coupons.find((c) => c.code.toUpperCase() === code);
  if (!coupon) {
    return {
      valid: false,
      discountAmount: 0,
      reasonEn: `Coupon "${code}" was not found.`,
      reasonBn: `"${code}" কুপন কোডটি পাওয়া যায়নি।`,
    };
  }

  if (!coupon.active) {
    return {
      valid: false,
      discountAmount: 0,
      reasonEn: `Coupon "${code}" is currently inactive.`,
      reasonBn: `"${code}" কুপনটি বর্তমানে নিষ্ক্রিয় আছে।`,
    };
  }

  if (coupon.expiresAtIso) {
    const expDate = coupon.expiresAtIso.slice(0, 10);
    const todayDate = nowIso.slice(0, 10);
    if (todayDate > expDate) {
      return {
        valid: false,
        discountAmount: 0,
        reasonEn: `Coupon "${code}" expired on ${expDate}.`,
        reasonBn: `"${code}" কুপনটির মেয়াদ ${expDate} তারিখে শেষ হয়েছে।`,
      };
    }
  }

  if (typeof coupon.maxUsage === 'number' && coupon.maxUsage > 0 && coupon.usageCount >= coupon.maxUsage) {
    return {
      valid: false,
      discountAmount: 0,
      reasonEn: `Coupon "${code}" has reached its maximum usage limit.`,
      reasonBn: `"${code}" কুপনটির সর্বোচ্চ ব্যবহারের সীমা পূর্ণ হয়েছে।`,
    };
  }

  const safeSubtotal = Math.max(0, Math.round(subtotal));
  if (safeSubtotal < coupon.minSubtotal) {
    return {
      valid: false,
      discountAmount: 0,
      reasonEn: `Minimum order of ৳${coupon.minSubtotal} is required for ${coupon.code}.`,
      reasonBn: `${coupon.code} ব্যবহার করতে ন্যূনতম ৳${coupon.minSubtotal} অর্ডার করতে হবে।`,
    };
  }

  const rawDiscount =
    coupon.type === 'percent'
      ? Math.round((safeSubtotal * Math.min(90, Math.max(1, coupon.value))) / 100)
      : Math.round(Math.max(1, coupon.value));

  const discountAmount = Math.max(0, Math.min(safeSubtotal - 1, rawDiscount));
  return { valid: true, coupon, discountAmount };
}

// ---------------------------------------------------------------------------
// 4. Stock Transitions & Dead Stock / Best Sellers Analytics
// ---------------------------------------------------------------------------

export function isStockRestoringStatus(status: OrderStatus): boolean {
  return status === 'cancelled' || status === 'returned';
}

export function computeStockTransitionMultiplier(
  prevStatus: OrderStatus,
  nextStatus: OrderStatus
): -1 | 0 | 1 {
  const wasRestored = isStockRestoringStatus(prevStatus);
  const willRestore = isStockRestoringStatus(nextStatus);
  if (!wasRestored && willRestore) return 1; // Restore stock
  if (wasRestored && !willRestore) return -1; // Re-deduct stock
  return 0;
}

export interface ProductSalesPerformance {
  productId: string;
  nameEn: string;
  nameBn: string;
  category: string;
  stock: number;
  reorderLevel: number;
  soldUnits: number;
  revenue: number;
  cogs: number;
  profit: number;
  isDeadStock: boolean;
}

export function buildProductProfitAndStockReport(
  products: Product[],
  orders: OrderRecord[]
): ProductSalesPerformance[] {
  const soldByProduct = new Map<string, { units: number; revenue: number }>();

  for (const order of orders) {
    if (order.deletedAtIso || isStockRestoringStatus(order.status)) continue;
    for (const item of order.items || []) {
      const prev = soldByProduct.get(item.productId) || { units: 0, revenue: 0 };
      prev.units += Math.max(1, item.quantity);
      prev.revenue += Math.max(0, item.lineTotal);
      soldByProduct.set(item.productId, prev);
    }
  }

  return products
    .map((p) => {
      const stats = soldByProduct.get(p.id) || { units: p.soldCount || 0, revenue: 0 };
      const unitCost = p.buyPrice ?? Math.round(p.price * 0.62);
      const cogs = stats.units * unitCost;
      const profit = stats.revenue - cogs;
      return {
        productId: p.id,
        nameEn: p.name.en,
        nameBn: p.name.bn,
        category: p.category,
        stock: p.stock,
        reorderLevel: p.reorderLevel ?? 10,
        soldUnits: stats.units,
        revenue: stats.revenue,
        cogs,
        profit,
        isDeadStock: stats.units === 0 && p.stock > 0,
      };
    })
    .sort((a, b) => b.soldUnits - a.soldUnits || b.revenue - a.revenue);
}

// ---------------------------------------------------------------------------
// 5. Financial Reports: Order Profit, Daily/Monthly Sales & P&L CSV
// ---------------------------------------------------------------------------

export function calculateIndividualOrderProfit(
  order: OrderRecord,
  products: Product[]
): { revenue: number; cogs: number; profit: number; marginPercent: number } {
  if (isStockRestoringStatus(order.status) || order.deletedAtIso) {
    return { revenue: 0, cogs: 0, profit: 0, marginPercent: 0 };
  }
  const costMap = new Map<string, number>();
  for (const p of products) {
    if (typeof p.buyPrice === 'number') costMap.set(p.id, p.buyPrice);
  }
  const discount = Math.max(0, Math.round(Number(order.discountAmount) || 0));
  const revenue = Math.max(0, order.subtotal - discount);

  let cogs = 0;
  if (order.items && order.items.length > 0 && order.items[0].unitPrice > 0) {
    for (const item of order.items) {
      const unitCost = costMap.get(item.productId) ?? Math.round(item.unitPrice * 0.62);
      cogs += unitCost * Math.max(1, item.quantity);
    }
  } else {
    cogs = Math.round(order.subtotal * 0.62);
  }

  const profit = revenue - cogs;
  const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 1000) / 10 : 0;
  return { revenue, cogs, profit, marginPercent };
}

export interface PeriodSalesSummary {
  todayOrders: number;
  todaySales: number;
  todayProfit: number;
  monthOrders: number;
  monthSales: number;
  monthProfit: number;
  monthlySeries: { monthKey: string; label: string; orders: number; sales: number; profit: number }[];
}

export function buildPeriodSalesSummary(
  orders: OrderRecord[],
  products: Product[],
  nowDate: Date = new Date()
): PeriodSalesSummary {
  const yyyy = nowDate.getFullYear();
  const mm = String(nowDate.getMonth() + 1).padStart(2, '0');
  const dd = String(nowDate.getDate()).padStart(2, '0');
  const todayKey = `${yyyy}-${mm}-${dd}`;
  const monthPrefix = `${yyyy}-${mm}`;

  let todayOrders = 0;
  let todaySales = 0;
  let todayProfit = 0;
  let monthOrders = 0;
  let monthSales = 0;
  let monthProfit = 0;

  const monthBuckets = new Map<string, { label: string; orders: number; sales: number; profit: number }>();
  const orderedMonths: string[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    orderedMonths.push(key);
    monthBuckets.set(key, { label, orders: 0, sales: 0, profit: 0 });
  }

  for (const order of orders) {
    if (order.deletedAtIso || isStockRestoringStatus(order.status)) continue;
    const calc = calculateIndividualOrderProfit(order, products);
    const dateKey = (order.createdAtIso || '').slice(0, 10);
    const mKey = dateKey.slice(0, 7);

    if (dateKey === todayKey) {
      todayOrders += 1;
      todaySales += calc.revenue;
      todayProfit += calc.profit;
    }
    if (mKey === monthPrefix) {
      monthOrders += 1;
      monthSales += calc.revenue;
      monthProfit += calc.profit;
    }
    const bucket = monthBuckets.get(mKey);
    if (bucket) {
      bucket.orders += 1;
      bucket.sales += calc.revenue;
      bucket.profit += calc.profit;
    }
  }

  return {
    todayOrders,
    todaySales,
    todayProfit,
    monthOrders,
    monthSales,
    monthProfit,
    monthlySeries: orderedMonths.map((monthKey) => ({
      monthKey,
      ...monthBuckets.get(monthKey)!,
    })),
  };
}

export function buildFinancialReportCsv(
  orders: OrderRecord[],
  products: Product[],
  expenses: AdminExpense[]
): string {
  const header = [
    'Record Type',
    'Date',
    'Reference / Title',
    'Category / Status',
    'Revenue (BDT)',
    'COGS / Expense (BDT)',
    'Net Impact (BDT)',
  ];

  const rows: (string | number)[][] = [];
  for (const order of orders) {
    if (order.deletedAtIso || isStockRestoringStatus(order.status)) continue;
    const p = calculateIndividualOrderProfit(order, products);
    rows.push([
      'Order',
      order.createdAtIso.slice(0, 10),
      `${order.orderId} (${order.customerName})`,
      order.status,
      p.revenue,
      p.cogs,
      p.profit,
    ]);
  }
  for (const exp of expenses) {
    rows.push(['Expense', exp.dateIso, exp.title, exp.category, 0, exp.amount, -exp.amount]);
  }

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

// ---------------------------------------------------------------------------
// 6. SMS Template Interpolation & Courier Tracking Generation
// ---------------------------------------------------------------------------

export function renderSmsTemplate(
  templateBody: string,
  vars: {
    customerName: string;
    orderId: string;
    amount: number;
    trackingCode?: string;
    storeName?: string;
  }
): string {
  return templateBody
    .replace(/\{\{customerName\}\}/g, vars.customerName || 'Customer')
    .replace(/\{\{orderId\}\}/g, vars.orderId || '')
    .replace(/\{\{amount\}\}/g, `৳${Math.round(vars.amount)}`)
    .replace(/\{\{trackingCode\}\}/g, vars.trackingCode || 'Pending')
    .replace(/\{\{storeName\}\}/g, vars.storeName || 'Ashol Product Shop');
}

export function mapOrderStatusToSmsEvent(status: OrderStatus): SmsEventType | null {
  switch (status) {
    case 'pending':
      return 'new_order';
    case 'confirmed':
      return 'order_confirmed';
    case 'shipped':
      return 'order_shipped';
    case 'delivered':
      return 'order_delivered';
    case 'cancelled':
      return 'order_cancelled';
    default:
      return null;
  }
}

export function generateCourierTrackingCode(provider: CourierProviderId, orderId: string): string {
  const prefix = provider === 'steadfast' ? 'SF' : provider === 'pathao' ? 'PT' : 'RX';
  const suffix = orderId.replace(/[^A-Z0-9]/gi, '').slice(-6).toUpperCase();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${suffix}-${rand}`;
}

export function validateBackupJson(rawText: string): { valid: boolean; data?: Partial<ErpStateBundle>; error?: string } {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: 'Backup file must contain a valid JSON object.' };
    }
    const obj = parsed as Record<string, unknown>;
    const hasKnownKey =
      'cmsPages' in obj ||
      'smsTemplates' in obj ||
      'coupons' in obj ||
      'reviews' in obj ||
      'landingPages' in obj ||
      'courierAccounts' in obj ||
      'orderMeta' in obj;
    if (!hasKnownKey) {
      return { valid: false, error: 'JSON file does not look like an Ashol Product Shop backup.' };
    }
    return { valid: true, data: obj as Partial<ErpStateBundle> };
  } catch {
    return { valid: false, error: 'Could not parse JSON backup file.' };
  }
}

export const CORE_ORDER_STATUS_DEFS: CustomOrderStatusDef[] = [
  { id: 'pending', labelEn: 'Pending', labelBn: 'পেন্ডিং', color: 'amber' },
  { id: 'confirmed', labelEn: 'Confirmed', labelBn: 'কনফার্মড', color: 'blue' },
  { id: 'ready_to_ship', labelEn: 'Ready to Ship', labelBn: 'শিপের জন্য প্রস্তুত', color: 'orange' },
  { id: 'hold', labelEn: 'On Hold', labelBn: 'হোল্ড', color: 'slate' },
  { id: 'shipped', labelEn: 'Shipped', labelBn: 'শিপড', color: 'purple' },
  { id: 'delivered', labelEn: 'Delivered', labelBn: 'ডেলিভার্ড', color: 'emerald' },
  { id: 'cancelled', labelEn: 'Cancelled', labelBn: 'ক্যান্সেল্ড', color: 'red' },
  { id: 'returned', labelEn: 'Returned', labelBn: 'রিটার্নড', color: 'red' },
];

export const DEFAULT_SMS_TEMPLATES: SmsTemplateConfig[] = [
  {
    event: 'new_order',
    labelEn: 'New Order SMS',
    labelBn: 'নতুন অর্ডার SMS',
    enabled: true,
    body: 'Assalamu Alaikum {{customerName}}, your order {{orderId}} ({{amount}} COD) at {{storeName}} has been received!',
  },
  {
    event: 'order_confirmed',
    labelEn: 'Order Confirmation SMS',
    labelBn: 'অর্ডার কনফার্মেশন SMS',
    enabled: true,
    body: 'Hello {{customerName}}, order {{orderId}} is CONFIRMED! Payable COD: {{amount}}. We are preparing your parcel.',
  },
  {
    event: 'order_shipped',
    labelEn: 'Order Shipped SMS',
    labelBn: 'অর্ডার শিপড SMS',
    enabled: true,
    body: 'Great news {{customerName}}! Order {{orderId}} has been handed to courier. Tracking: {{trackingCode}}. COD: {{amount}}.',
  },
  {
    event: 'order_delivered',
    labelEn: 'Order Delivered SMS',
    labelBn: 'অর্ডার ডেলিভার্ড SMS',
    enabled: true,
    body: 'Thank you {{customerName}} for shopping with {{storeName}}! Order {{orderId}} is delivered. Enjoy your authentic skincare!',
  },
  {
    event: 'order_cancelled',
    labelEn: 'Order Cancelled SMS',
    labelBn: 'অর্ডার ক্যান্সেল্ড SMS',
    enabled: true,
    body: 'Hello {{customerName}}, order {{orderId}} has been cancelled. Need help? Message us anytime on WhatsApp.',
  },
];
