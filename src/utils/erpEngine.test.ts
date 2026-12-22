import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/products';
import type { AdminCoupon, AdminExpense, OrderRecord } from '../types/store';
import {
  buildCustomerDirectory,
  buildFinancialReportCsv,
  buildPeriodSalesSummary,
  buildProductProfitAndStockReport,
  buildSearchSuggestions,
  calculateIndividualOrderProfit,
  computeStockTransitionMultiplier,
  evaluateExtendedCoupon,
  evaluateOrderFraudProtection,
  generateCourierTrackingCode,
  levenshteinDistance,
  renderSmsTemplate,
  smartSearchProducts,
  summarizeSearchAnalytics,
  validateBackupJson,
} from './erpEngine';

function makeOrder(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    orderId: 'APS-261222-1001',
    customerName: 'Nusrat Jahan',
    phone: '01711223344',
    address: 'Kandirpar, Cumilla',
    deliveryZone: 'outside',
    deliveryCharge: 120,
    subtotal: 500,
    total: 620,
    itemCount: 2,
    itemLines: ['Sakura Sleeping Mask x2 — ৳500'],
    items: [
      {
        productId: 'sakura-sleeping-mask',
        nameEn: 'Sakura Sleeping Mask',
        nameBn: 'সাকুরা স্লিপিং মাস্ক',
        packEn: '50g',
        packBn: '৫০ গ্রাম',
        unitPrice: 250,
        quantity: 2,
        lineTotal: 500,
      },
    ],
    status: 'delivered',
    createdAtIso: '2026-12-22T06:00:00.000Z',
    syncedToCloud: true,
    ...overrides,
  };
}

test('smartSearchProducts handles English typos, Bangla queries, and custom keywords', () => {
  assert.equal(levenshteinDistance('sakura', 'sakur'), 1);

  const typoHits = smartSearchProducts(PRODUCTS, 'all', 'sakur');
  assert.ok(typoHits.some((p) => p.id === 'sakura-sleeping-mask'));

  const banglaHits = smartSearchProducts(PRODUCTS, 'all', 'সানস্ক্রিন');
  assert.ok(banglaHits.some((p) => p.id === 'uv-defense-sunscreen'));

  const customHits = smartSearchProducts(PRODUCTS, 'all', 'winterglow', {
    sakura: ['winterglow'],
  });
  assert.ok(customHits.length > 0);

  const suggestions = buildSearchSuggestions(PRODUCTS, 'niacin', 'en');
  assert.ok(suggestions.some((s) => s.productId === 'niacinamide-10-serum'));
});

test('summarizeSearchAnalytics counts top and zero-result queries', () => {
  const summary = summarizeSearchAnalytics([
    { id: '1', query: 'Sakura', resultsCount: 2, lang: 'en', timestampIso: '2026-12-22T01:00:00Z' },
    { id: '2', query: 'sakura', resultsCount: 2, lang: 'en', timestampIso: '2026-12-22T02:00:00Z' },
    { id: '3', query: 'lipstick', resultsCount: 0, lang: 'en', timestampIso: '2026-12-22T03:00:00Z' },
  ]);
  assert.equal(summary.totalSearches, 3);
  assert.equal(summary.uniqueQueries, 2);
  assert.equal(summary.zeroResultCount, 1);
  assert.equal(summary.topKeywords[0].query, 'sakura');
  assert.equal(summary.zeroResultQueries[0].query, 'lipstick');
});

test('buildCustomerDirectory calculates success rate and risk levels accurately', () => {
  const orders = [
    makeOrder({ orderId: 'APS-261222-1001', phone: '01711111111', status: 'delivered' }),
    makeOrder({ orderId: 'APS-261222-1002', phone: '01711111111', status: 'delivered' }),
    makeOrder({ orderId: 'APS-261222-1003', phone: '01722222222', status: 'cancelled' }),
    makeOrder({ orderId: 'APS-261222-1004', phone: '01722222222', status: 'cancelled' }),
    makeOrder({ orderId: 'APS-261222-1005', phone: '01722222222', status: 'cancelled' }),
  ];

  const directory = buildCustomerDirectory(orders, ['01799999999']);
  const good = directory.find((c) => c.phone === '01711111111')!;
  const risky = directory.find((c) => c.phone === '01722222222')!;

  assert.equal(good.successRatePercent, 100);
  assert.equal(good.riskLevel, 'low');
  assert.equal(risky.cancelledCount, 3);
  assert.equal(risky.successRatePercent, 0);
  assert.equal(risky.riskLevel, 'high');
});

test('evaluateOrderFraudProtection blocks banned phones, duplicates, and hourly floods', () => {
  const nowMs = Date.parse('2026-12-22T10:00:00.000Z');

  const blockedRes = evaluateOrderFraudProtection({
    phone: '+8801711223344',
    subtotal: 500,
    existingOrders: [],
    blockedPhones: ['01711223344'],
    nowMs,
  });
  assert.equal(blockedRes.allowed, false);
  assert.equal(blockedRes.reasonCode, 'blocked_phone');

  const dupRes = evaluateOrderFraudProtection({
    phone: '01711223344',
    subtotal: 500,
    existingOrders: [makeOrder({ createdAtIso: '2026-12-22T09:56:00.000Z', subtotal: 500 })],
    duplicateWindowMinutes: 10,
    nowMs,
  });
  assert.equal(dupRes.allowed, false);
  assert.equal(dupRes.reasonCode, 'duplicate_order');

  const floodRes = evaluateOrderFraudProtection({
    phone: '01711223344',
    subtotal: 900,
    existingOrders: [
      makeOrder({ orderId: 'A1', subtotal: 300, createdAtIso: '2026-12-22T09:20:00.000Z' }),
      makeOrder({ orderId: 'A2', subtotal: 400, createdAtIso: '2026-12-22T09:30:00.000Z' }),
    ],
    hourlyOrderLimit: 2,
    nowMs,
  });
  assert.equal(floodRes.allowed, false);
  assert.equal(floodRes.reasonCode, 'hourly_limit');
});

test('evaluateExtendedCoupon enforces expiry date, max usage, and min subtotal', () => {
  const coupons: AdminCoupon[] = [
    {
      id: 'c1',
      code: 'ASHOL10',
      type: 'percent',
      value: 10,
      minSubtotal: 400,
      maxUsage: 5,
      usageCount: 2,
      expiresAtIso: '2026-12-31',
      active: true,
      description: '10% off',
      createdAtIso: '2026-12-01T00:00:00Z',
    },
    {
      id: 'c2',
      code: 'OLD50',
      type: 'fixed',
      value: 50,
      minSubtotal: 200,
      maxUsage: 10,
      usageCount: 1,
      expiresAtIso: '2026-12-01',
      active: true,
      description: 'Expired',
      createdAtIso: '2026-11-01T00:00:00Z',
    },
  ];

  const ok = evaluateExtendedCoupon(coupons, 'ashol10', 600, '2026-12-22T00:00:00Z');
  assert.equal(ok.valid, true);
  assert.equal(ok.discountAmount, 60);

  const expired = evaluateExtendedCoupon(coupons, 'OLD50', 600, '2026-12-22T00:00:00Z');
  assert.equal(expired.valid, false);
});

test('stock transition multiplier restores on cancel/return and re-deducts on reactivate', () => {
  assert.equal(computeStockTransitionMultiplier('pending', 'cancelled'), 1);
  assert.equal(computeStockTransitionMultiplier('shipped', 'returned'), 1);
  assert.equal(computeStockTransitionMultiplier('cancelled', 'confirmed'), -1);
  assert.equal(computeStockTransitionMultiplier('pending', 'confirmed'), 0);
});

test('profit calculations, period summary, and financial CSV work deterministically', () => {
  const productsWithCost = PRODUCTS.map((p) => ({ ...p, buyPrice: Math.round(p.price * 0.6) }));
  const order = makeOrder({ subtotal: 500, createdAtIso: '2026-12-22T08:00:00.000Z' });
  const orderProfit = calculateIndividualOrderProfit(order, productsWithCost);
  assert.ok(orderProfit.revenue === 500);
  assert.ok(orderProfit.profit > 0);

  const period = buildPeriodSalesSummary([order], productsWithCost, new Date('2026-12-22T12:00:00Z'));
  assert.equal(period.todayOrders, 1);
  assert.equal(period.monthOrders, 1);
  assert.equal(period.monthlySeries.length, 6);

  const report = buildProductProfitAndStockReport(productsWithCost, [order]);
  assert.ok(report.some((r) => r.productId === 'sakura-sleeping-mask' && r.soldUnits === 2));
  assert.ok(report.some((r) => r.isDeadStock));

  const expenses: AdminExpense[] = [
    {
      id: 'e1',
      title: 'FB Boost',
      category: 'marketing',
      amount: 100,
      dateIso: '2026-12-22',
      note: 'Promo',
      createdAtIso: '2026-12-22T09:00:00Z',
    },
  ];
  const csv = buildFinancialReportCsv([order], productsWithCost, expenses);
  assert.ok(csv.includes('APS-261222-1001'));
  assert.ok(csv.includes('FB Boost'));
});

test('SMS template interpolation, courier tracking generation, and backup validator', () => {
  const msg = renderSmsTemplate('Hi {{customerName}}, {{orderId}} COD {{amount}} Track: {{trackingCode}}', {
    customerName: 'Rahim',
    orderId: 'APS-261222-1234',
    amount: 720,
    trackingCode: 'SF-1234',
  });
  assert.equal(msg, 'Hi Rahim, APS-261222-1234 COD ৳720 Track: SF-1234');

  const track = generateCourierTrackingCode('steadfast', 'APS-261222-1234');
  assert.ok(track.startsWith('SF-'));

  assert.equal(validateBackupJson('{"cmsPages":[]}').valid, true);
  assert.equal(validateBackupJson('not json').valid, false);
});
