import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTHORIZED_ADMIN_EMAIL,
  buildAdminOrderCopyText,
  calculateAdminMetrics,
  computeOldPriceFromDiscount,
  isAdminRouteUrl,
  isAuthorizedAdminEmail,
  isAuthorizedAdminSession,
  sanitizeProductImageUrl,
  slugifyProductName,
} from './admin.ts';
import type { OrderRecord, Product } from '../types/store.ts';

test('isAuthorizedAdminEmail strictly allows only pdas27266@gmail.com case-insensitively', () => {
  assert.equal(isAuthorizedAdminEmail('pdas27266@gmail.com'), true);
  assert.equal(isAuthorizedAdminEmail('  PDAS27266@GMAIL.COM  '), true);
  assert.equal(isAuthorizedAdminEmail('other@gmail.com'), false);
  assert.equal(isAuthorizedAdminEmail('pdas27266@gmail.com.attacker.com'), false);
  assert.equal(isAuthorizedAdminEmail('01789631882'), false);
  assert.equal(isAuthorizedAdminEmail(''), false);
  assert.equal(isAuthorizedAdminEmail(null), false);
  assert.equal(isAuthorizedAdminEmail(undefined), false);
  assert.equal(AUTHORIZED_ADMIN_EMAIL, 'pdas27266@gmail.com');
});

test('isAuthorizedAdminSession blocks unverified Google emails and non-admin sessions', () => {
  assert.equal(
    isAuthorizedAdminSession({
      firebaseUser: { email: 'pdas27266@gmail.com', emailVerified: true },
    }),
    true
  );
  assert.equal(
    isAuthorizedAdminSession({
      firebaseUser: { email: 'pdas27266@gmail.com', emailVerified: false },
    }),
    false
  );
  assert.equal(
    isAuthorizedAdminSession({
      firebaseUser: { email: 'customer@gmail.com', emailVerified: true },
    }),
    false
  );
  assert.equal(
    isAuthorizedAdminSession({
      passwordSession: { isAdmin: true, profile: { email: 'pdas27266@gmail.com' } },
    }),
    true
  );
  assert.equal(
    isAuthorizedAdminSession({
      passwordSession: { isAdmin: false, profile: { email: 'pdas27266@gmail.com' } },
    }),
    false
  );
  assert.equal(
    isAuthorizedAdminSession({
      passwordSession: { isAdmin: true, profile: { email: 'fake@gmail.com' } },
    }),
    false
  );
});

test('isAdminRouteUrl detects /admin and #admin attempts', () => {
  assert.equal(isAdminRouteUrl('/admin', ''), true);
  assert.equal(isAdminRouteUrl('/ADMIN/orders', ''), true);
  assert.equal(isAdminRouteUrl('/', '#admin'), true);
  assert.equal(isAdminRouteUrl('/', '#/admin/products'), true);
  assert.equal(isAdminRouteUrl('/', ''), false);
  assert.equal(isAdminRouteUrl('/products', '#account'), false);
});

test('sanitizeProductImageUrl allows safe URLs and raster data URIs while blocking XSS schemes', () => {
  assert.equal(
    sanitizeProductImageUrl('https://cdn.example.com/mask.jpg'),
    'https://cdn.example.com/mask.jpg'
  );
  assert.equal(
    sanitizeProductImageUrl('/src/assets/images/product_sakura_mask.jpg'),
    '/src/assets/images/product_sakura_mask.jpg'
  );
  assert.equal(
    sanitizeProductImageUrl('data:image/png;base64,iVBORw0KGgo='),
    'data:image/png;base64,iVBORw0KGgo='
  );
  assert.equal(sanitizeProductImageUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeProductImageUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
  assert.equal(sanitizeProductImageUrl('data:text/html;base64,PHNjcmlwdD4='), null);
  assert.equal(sanitizeProductImageUrl('/src/assets/../../etc/passwd'), null);
});

test('calculateAdminMetrics computes gross sales, pending COD, net profit, and 50-50 partner split', () => {
  const products: Product[] = [
    {
      id: 'sakura-sleeping-mask',
      slug: 'sakura-sleeping-mask',
      category: 'masks',
      name: { en: 'Sakura Sleeping Mask', bn: 'সাকুরা' },
      packInfo: { en: '12-pc', bn: '১২ পিস' },
      buyPrice: 140,
      price: 240,
      originalPrice: 300,
      stock: 20,
      maxStock: 30,
      isFlashSale: true,
      authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
      origin: { en: 'JP', bn: 'JP' },
      skinType: { en: 'All', bn: 'সব' },
      usageGuide: { en: 'Use', bn: 'ব্যবহার' },
      ingredients: { en: 'Sakura', bn: 'সাকুরা' },
      description: { en: 'Mask', bn: 'মাস্ক' },
    },
  ];

  const orders: OrderRecord[] = [
    {
      orderId: 'APS-261216-1001',
      customerName: 'Nusrat',
      phone: '01712345678',
      address: 'College Para, Brahmanbaria',
      deliveryZone: 'brahmanbaria',
      deliveryCharge: 70,
      subtotal: 480,
      total: 550,
      itemCount: 2,
      itemLines: ['Sakura Sleeping Mask x2 — ৳480'],
      items: [
        {
          productId: 'sakura-sleeping-mask',
          nameEn: 'Sakura Sleeping Mask',
          nameBn: 'সাকুরা',
          packEn: '12-pc',
          packBn: '১২ পিস',
          unitPrice: 240,
          quantity: 2,
          lineTotal: 480,
        },
      ],
      status: 'pending',
      createdAtIso: '2026-12-16T10:00:00.000Z',
      syncedToCloud: true,
    },
    {
      orderId: 'APS-261216-1002',
      customerName: 'Farhana',
      phone: '01812345678',
      address: 'Mirpur, Dhaka',
      deliveryZone: 'outside',
      deliveryCharge: 120,
      subtotal: 240,
      total: 360,
      itemCount: 1,
      itemLines: ['Sakura Sleeping Mask x1 — ৳240'],
      items: [
        {
          productId: 'sakura-sleeping-mask',
          nameEn: 'Sakura Sleeping Mask',
          nameBn: 'সাকুরা',
          packEn: '12-pc',
          packBn: '১২ পিস',
          unitPrice: 240,
          quantity: 1,
          lineTotal: 240,
        },
      ],
      status: 'delivered',
      createdAtIso: '2026-12-16T11:00:00.000Z',
      syncedToCloud: true,
    },
    {
      orderId: 'APS-261216-1003',
      customerName: 'Cancelled',
      phone: '01912345678',
      address: 'Sylhet',
      deliveryZone: 'outside',
      deliveryCharge: 120,
      subtotal: 240,
      total: 360,
      itemCount: 1,
      itemLines: ['Sakura Sleeping Mask x1 — ৳240'],
      items: [],
      status: 'cancelled',
      createdAtIso: '2026-12-16T12:00:00.000Z',
      syncedToCloud: true,
    },
  ];

  const active = calculateAdminMetrics(orders, products, {
    scope: 'active',
    deductDeliveryCost: false,
    extraExpenses: 50,
  });

  assert.equal(active.totalOrders, 3);
  assert.equal(active.activeOrdersCount, 2);
  assert.equal(active.pendingOrdersCount, 1);
  assert.equal(active.pendingCodTotal, 550);
  assert.equal(active.deliveredOrdersCount, 1);
  assert.equal(active.cancelledOrdersCount, 1);
  assert.equal(active.grossProductSales, 720);
  assert.equal(active.totalDeliveryFees, 190);
  assert.equal(active.estimatedProductCost, 420); // 3 * 140
  assert.equal(active.netProfit, 250); // 720 - 420 - 50
  assert.equal(active.partnerShareEach, 125); // 50-50 split

  const deliveredOnly = calculateAdminMetrics(orders, products, {
    scope: 'delivered',
    deductDeliveryCost: true,
    extraExpenses: 0,
  });
  assert.equal(deliveredOnly.grossProductSales, 240);
  assert.equal(deliveredOnly.estimatedProductCost, 140);
  assert.equal(deliveredOnly.deductedDeliveryCost, 120);
  assert.equal(deliveredOnly.netProfit, -20);
  assert.equal(deliveredOnly.partnerShareEach, -10);

  assert.equal(computeOldPriceFromDiscount(240, 20), 300);
  assert.equal(slugifyProductName('Sakura Glow Serum 30ml!'), 'sakura-glow-serum-30ml');
  assert.ok(buildAdminOrderCopyText(orders[0], 'en').includes('APS-261216-1001'));
});

test('CSV export neutralizes spreadsheet formula injection and formats columns cleanly', async () => {
  const { escapeCsvCell, buildOrdersCsv } = await import('./admin.ts');
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)");
  assert.equal(escapeCsvCell('-1+1'), "'-1+1");
  assert.equal(escapeCsvCell('@evil'), "'@evil");
  assert.equal(escapeCsvCell('House 4, Road 2'), '"House 4, Road 2"');

  const csv = buildOrdersCsv([
    {
      orderId: 'APS-261216-7777',
      customerName: '=HYPERLINK("http://x")',
      phone: '01711112222',
      address: 'Road 1, Brahmanbaria',
      deliveryZone: 'brahmanbaria',
      deliveryCharge: 70,
      subtotal: 240,
      total: 310,
      itemCount: 1,
      itemLines: ['Sakura Mask x1'],
      items: [],
      status: 'pending',
      createdAtIso: '2026-12-16T10:00:00.000Z',
      syncedToCloud: true,
    },
  ]);
  assert.ok(csv.includes(`"'=HYPERLINK(""http://x"")"`));
  assert.ok(csv.includes('APS-261216-7777'));
});

test('evaluateCouponDiscount, buildRevenueSeries, and calculateInventoryValuation work accurately', async () => {
  const {
    buildRevenueSeries,
    calculateInventoryValuation,
    evaluateCouponDiscount,
    formatSignedBdt,
  } = await import('./admin.ts');

  const pctOk = evaluateCouponDiscount(
    { code: 'GLOW10', type: 'percent', value: 10, minSubtotal: 300, active: true },
    500
  );
  assert.equal(pctOk.valid, true);
  assert.equal(pctOk.discountAmount, 50);

  const belowMin = evaluateCouponDiscount(
    { code: 'GLOW10', type: 'percent', value: 10, minSubtotal: 300, active: true },
    240
  );
  assert.equal(belowMin.valid, false);
  assert.equal(belowMin.discountAmount, 0);

  const inactive = evaluateCouponDiscount(
    { code: 'OFF50', type: 'fixed', value: 50, minSubtotal: 0, active: false },
    500
  );
  assert.equal(inactive.valid, false);

  assert.equal(formatSignedBdt(47.5, 'en'), '৳47.50');
  assert.equal(formatSignedBdt(-25, 'en'), '-৳25');

  const sampleProducts: Product[] = [
    {
      id: 'p1',
      slug: 'p1',
      category: 'masks',
      name: { en: 'Mask', bn: 'মাস্ক' },
      packInfo: { en: '12-pc', bn: '১২ পিস' },
      buyPrice: 100,
      price: 200,
      originalPrice: 250,
      stock: 4,
      maxStock: 20,
      isFlashSale: true,
      authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
      origin: { en: 'JP', bn: 'JP' },
      skinType: { en: 'All', bn: 'সব' },
      usageGuide: { en: 'Use', bn: 'ব্যবহার' },
      ingredients: { en: 'A', bn: 'A' },
      description: { en: 'D', bn: 'D' },
    },
    {
      id: 'p2',
      slug: 'p2',
      category: 'serums',
      name: { en: 'Serum', bn: 'সিরাম' },
      packInfo: { en: '30ml', bn: '৩০ মিলি' },
      buyPrice: 300,
      price: 500,
      originalPrice: 600,
      stock: 0,
      maxStock: 10,
      isFlashSale: false,
      authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
      origin: { en: 'KR', bn: 'KR' },
      skinType: { en: 'All', bn: 'সব' },
      usageGuide: { en: 'Use', bn: 'ব্যবহার' },
      ingredients: { en: 'B', bn: 'B' },
      description: { en: 'D', bn: 'D' },
    },
  ];

  const inv = calculateInventoryValuation(sampleProducts, 5);
  assert.equal(inv.totalSkus, 2);
  assert.equal(inv.totalUnits, 4);
  assert.equal(inv.wholesaleValue, 400);
  assert.equal(inv.retailValue, 800);
  assert.equal(inv.outOfStockCount, 1);
  assert.equal(inv.lowStockProducts.length, 2);

  const series = buildRevenueSeries(
    [
      {
        orderId: 'APS-261216-9001',
        customerName: 'A',
        phone: '01700000001',
        address: 'Brahmanbaria',
        deliveryZone: 'brahmanbaria',
        deliveryCharge: 70,
        subtotal: 400,
        total: 470,
        itemCount: 2,
        itemLines: ['Mask x2'],
        items: [
          {
            productId: 'p1',
            nameEn: 'Mask',
            nameBn: 'মাস্ক',
            packEn: '12-pc',
            packBn: '১২ পিস',
            unitPrice: 200,
            quantity: 2,
            lineTotal: 400,
          },
        ],
        status: 'confirmed',
        createdAtIso: '2026-12-16T08:00:00.000Z',
        syncedToCloud: true,
      },
    ],
    sampleProducts,
    7,
    new Date('2026-12-16T12:00:00.000Z')
  );
  assert.equal(series.length, 7);
  assert.equal(series[6].revenue, 400);
  assert.equal(series[6].profit, 200);
});

test('Moderator RBAC strictly restricts Moderators tab to Super Admin and enforces granular permissions', async () => {
  const {
    canAccessAdminSection,
    FULL_ADMIN_PERMISSIONS,
    getDefaultAdminSection,
    normalizeModeratorIdentifier,
  } = await import('./admin.ts');

  const superAdmin = {
    role: 'super_admin' as const,
    displayName: 'Owner',
    identifier: 'pdas27266@gmail.com',
    email: 'pdas27266@gmail.com',
    permissions: FULL_ADMIN_PERMISSIONS,
  };
  assert.equal(canAccessAdminSection(superAdmin, 'overview'), true);
  assert.equal(canAccessAdminSection(superAdmin, 'orders'), true);
  assert.equal(canAccessAdminSection(superAdmin, 'products'), true);
  assert.equal(canAccessAdminSection(superAdmin, 'finance'), true);
  assert.equal(canAccessAdminSection(superAdmin, 'moderators'), true);

  // Forged super_admin with wrong email is blocked
  assert.equal(
    canAccessAdminSection(
      { ...superAdmin, email: 'attacker@gmail.com', identifier: 'attacker@gmail.com' },
      'moderators'
    ),
    false
  );

  // Moderator with Orders only
  const ordersMod = {
    role: 'moderator' as const,
    displayName: 'Karim',
    identifier: '01722334455',
    permissions: { manageOrders: true, manageProducts: false, viewFinance: false },
  };
  assert.equal(canAccessAdminSection(ordersMod, 'overview'), true);
  assert.equal(canAccessAdminSection(ordersMod, 'orders'), true);
  assert.equal(canAccessAdminSection(ordersMod, 'products'), false);
  assert.equal(canAccessAdminSection(ordersMod, 'finance'), false);
  assert.equal(canAccessAdminSection(ordersMod, 'moderators'), false);
  assert.equal(getDefaultAdminSection(ordersMod), 'overview');

  // Moderator with Products only
  const productsMod = {
    role: 'moderator' as const,
    displayName: 'Rafi',
    identifier: 'rafi_mod',
    permissions: { manageOrders: false, manageProducts: true, viewFinance: false },
  };
  assert.equal(canAccessAdminSection(productsMod, 'products'), true);
  assert.equal(canAccessAdminSection(productsMod, 'banners'), true);
  assert.equal(canAccessAdminSection(productsMod, 'orders'), false);
  assert.equal(canAccessAdminSection(productsMod, 'moderators'), false);
  assert.equal(getDefaultAdminSection(productsMod), 'products');

  // Orders-only moderator cannot access Hero Banners
  assert.equal(canAccessAdminSection(ordersMod, 'banners'), false);
  assert.equal(canAccessAdminSection(superAdmin, 'banners'), true);

  // Category slugifier works cleanly
  const { slugifyCategoryName, buildOrdersCsv } = await import('./admin.ts');
  assert.equal(slugifyCategoryName('Lip Care & Balms!'), 'lip-care-balms');

  const csvOut = buildOrdersCsv([
    {
      orderId: 'APS-261217-1234',
      customerName: 'Nusrat',
      phone: '01712345678',
      district: 'Sylhet',
      thana: 'Beanibazar',
      address: 'Main Road',
      deliveryZone: 'outside',
      deliveryCharge: 120,
      subtotal: 240,
      total: 360,
      itemCount: 1,
      itemLines: ['Sakura Mask x1'],
      items: [],
      status: 'pending',
      createdAtIso: '2026-12-17T10:00:00.000Z',
      syncedToCloud: true,
    },
  ]);
  assert.ok(csvOut.includes('District,Thana'));
  assert.ok(csvOut.includes('Sylhet,Beanibazar'));
  assert.equal(csvOut.includes('Promo Code'), false);

  // Identifier normalizer supports email, BD phone, and username
  assert.deepEqual(normalizeModeratorIdentifier('  Staff@Gmail.com '), {
    key: 'email:staff@gmail.com',
    display: 'staff@gmail.com',
    kind: 'email',
    email: 'staff@gmail.com',
  });
  assert.deepEqual(normalizeModeratorIdentifier('+8801712345678'), {
    key: 'phone:01712345678',
    display: '01712345678',
    kind: 'phone',
  });
  assert.deepEqual(normalizeModeratorIdentifier('Karim_Mod'), {
    key: 'user:karim_mod',
    display: 'karim_mod',
    kind: 'username',
  });
  assert.equal(normalizeModeratorIdentifier('bad email@'), null);
  assert.equal(normalizeModeratorIdentifier('ab'), null);
});


