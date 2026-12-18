import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderWhatsAppUrl,
  calculateOrderTotals,
  filterProducts,
  formatBdt,
  formatCountdownParts,
  generateOrderId,
  getDeliveryCharge,
  getDiscountPercent,
  isValidBangladeshPhone,
  normalizeBangladeshPhone,
  resolveCartLines,
  toLocalizedDigits,
  validateCheckoutForm,
} from './commerce';
import { PRODUCTS } from '../data/products';
import type { OrderRecord } from '../types/store';

test('delivery charges match Brahmanbaria ৳70 and Outside ৳120', () => {
  assert.equal(getDeliveryCharge('brahmanbaria'), 70);
  assert.equal(getDeliveryCharge('outside'), 120);
});

test('discount percentage computes accurately and guards edge cases', () => {
  assert.equal(getDiscountPercent(240, 300), 20);
  assert.equal(getDiscountPercent(300, 300), 0);
  assert.equal(getDiscountPercent(350, 300), 0);
  assert.equal(getDiscountPercent(200, 0), 0);
});

test('Bangladesh phone validator accepts valid BD mobile numbers and rejects invalid ones', () => {
  assert.equal(isValidBangladeshPhone('01789631882'), true);
  assert.equal(isValidBangladeshPhone('+8801789631882'), true);
  assert.equal(isValidBangladeshPhone('8801912345678'), true);
  assert.equal(isValidBangladeshPhone('017-8963-1882'), true);
  assert.equal(isValidBangladeshPhone('01234567890'), false);
  assert.equal(isValidBangladeshPhone('0178963'), false);
  assert.equal(isValidBangladeshPhone(''), false);
  assert.equal(normalizeBangladeshPhone('+8801789631882'), '01789631882');
});

test('checkout form validation rejects empty inputs and passes valid COD inputs', () => {
  const invalidErrors = validateCheckoutForm(
    {
      customerName: 'A',
      phone: '12345',
      address: 'Short',
      deliveryZone: 'brahmanbaria',
    },
    'en'
  );
  assert.ok(invalidErrors.customerName);
  assert.ok(invalidErrors.phone);
  assert.ok(invalidErrors.address);

  const validErrors = validateCheckoutForm(
    {
      customerName: 'Nusrat Jahan',
      phone: '01789631882',
      address: 'House 14, College Para, Brahmanbaria Sadar',
      deliveryZone: 'brahmanbaria',
    },
    'en'
  );
  assert.deepEqual(validErrors, {});

  const missingLocationErrors = validateCheckoutForm(
    {
      customerName: 'Nusrat Jahan',
      phone: '01789631882',
      district: '',
      thana: '',
      address: 'House 14',
      deliveryZone: 'brahmanbaria',
    },
    'en',
    { requireLocationFields: true }
  );
  assert.ok(missingLocationErrors.district);
  assert.ok(missingLocationErrors.thana);

  const validWithLocation = validateCheckoutForm(
    {
      customerName: 'Nusrat Jahan',
      phone: '01789631882',
      district: 'Sylhet',
      thana: 'Beanibazar',
      address: 'Station Road, Ward 3',
      deliveryZone: 'outside',
    },
    'en',
    { requireLocationFields: true }
  );
  assert.deepEqual(validWithLocation, {});
});

test('cart line resolution and COD totals update dynamically by zone', () => {
  const sakura = PRODUCTS.find((p) => p.slug === 'sakura-sleeping-mask');
  const riceWash = PRODUCTS.find((p) => p.slug === 'rice-brightening-face-wash');
  assert.ok(sakura && riceWash);

  const lines = resolveCartLines(
    [
      { productId: sakura.id, quantity: 2 },
      { productId: riceWash.id, quantity: 1 },
    ],
    PRODUCTS
  );

  const bbaria = calculateOrderTotals(lines, 'brahmanbaria');
  assert.equal(bbaria.subtotal, 240 * 2 + 320);
  assert.equal(bbaria.deliveryCharge, 70);
  assert.equal(bbaria.total, 870);
  assert.equal(bbaria.itemCount, 3);

  const outside = calculateOrderTotals(lines, 'outside');
  assert.equal(outside.deliveryCharge, 120);
  assert.equal(outside.total, 920);
});

test('filtering works across English and Bangla queries and categories', () => {
  const serums = filterProducts(PRODUCTS, 'serums', '');
  assert.ok(serums.length >= 1);
  assert.ok(serums.every((p) => p.category === 'serums'));

  const sakuraMatches = filterProducts(PRODUCTS, 'all', 'sakura');
  assert.ok(sakuraMatches.length >= 1);
  assert.equal(sakuraMatches[0].slug, 'sakura-sleeping-mask');
  assert.equal(sakuraMatches[0].price, 240);

  const banglaMatches = filterProducts(PRODUCTS, 'all', 'সাকুরা');
  assert.ok(banglaMatches.length >= 1);
  assert.equal(banglaMatches[0].slug, 'sakura-sleeping-mask');
});

test('localized digits, BDT formatting, countdown, order ID, and WhatsApp URL work', () => {
  assert.equal(toLocalizedDigits('120', 'bn'), '১২০');
  assert.equal(formatBdt(240, 'en'), '৳240');
  assert.equal(formatBdt(240, 'bn'), '৳২৪০');
  assert.deepEqual(formatCountdownParts(3661), { hours: '01', minutes: '01', seconds: '01' });

  const id = generateOrderId(new Date('2026-12-16T10:00:00Z'));
  assert.match(id, /^APS-261216-\d{4}$/);

  const order: OrderRecord = {
    orderId: 'APS-261216-4821',
    customerName: 'Mim Akter',
    phone: '01789631882',
    address: 'Kandipara, Brahmanbaria',
    deliveryZone: 'brahmanbaria',
    deliveryCharge: 70,
    subtotal: 240,
    total: 310,
    itemCount: 1,
    itemLines: ['Sakura Sleeping Mask (12-pc Pack) x1 — ৳240'],
    items: [
      {
        productId: 'sakura-sleeping-mask',
        nameEn: 'Sakura Sleeping Mask',
        nameBn: 'সাকুরা স্লিপিং মাস্ক',
        packEn: '12-pc Pack',
        packBn: '১২ পিস প্যাক',
        unitPrice: 240,
        quantity: 1,
        lineTotal: 240,
      },
    ],
    status: 'pending',
    createdAtIso: '2026-12-16T10:00:00Z',
    syncedToCloud: false,
  };

  const url = buildOrderWhatsAppUrl(order, 'en');
  assert.ok(url.startsWith('https://wa.me/8801789631882?text='));
  assert.ok(decodeURIComponent(url).includes('APS-261216-4821'));
  assert.ok(decodeURIComponent(url).includes('৳310'));
});
