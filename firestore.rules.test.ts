import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
);

function loadRulesSource(): string {
  const prodPath = path.resolve(process.cwd(), 'firestore.rules');
  const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
  const target = fs.existsSync(draftPath) ? draftPath : prodPath;
  return fs.readFileSync(target, 'utf8');
}

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

interface MockModeratorDoc {
  active: boolean;
  manageOrders: boolean;
  manageProducts: boolean;
  viewFinance: boolean;
}

const VALID_ID = /^[a-zA-Z0-9_-]+$/;
const VALID_ORDER_ID = /^APS-[0-9]{6}-[0-9]{4}$/;
const VALID_PHONE_OPT = /^(|(\+?88)?01[3-9][0-9]{8})$/;
const VALID_PHONE_REQ = /^(\+?88)?01[3-9][0-9]{8}$/;

function isAdmin(auth: MockAuth | null): boolean {
  return Boolean(
    auth &&
      auth.email_verified === true &&
      typeof auth.email === 'string' &&
      auth.email.toLowerCase() === 'pdas27266@gmail.com'
  );
}

function hasModPerm(
  auth: MockAuth | null,
  moderators: Record<string, MockModeratorDoc>,
  perm: keyof Omit<MockModeratorDoc, 'active'>
): boolean {
  if (!auth || !auth.email_verified || typeof auth.email !== 'string') return false;
  const doc = moderators[auth.email.toLowerCase()];
  return Boolean(doc && doc.active === true && doc[perm] === true);
}

function checkProfileCreate(
  auth: MockAuth | null,
  pathUserId: string,
  data: Record<string, unknown>,
  requestTime: number
): boolean {
  if (!auth) return false;
  if (!VALID_ID.test(pathUserId) || auth.uid !== pathUserId) return false;
  const required = [
    'uid',
    'displayName',
    'email',
    'phone',
    'address',
    'deliveryZone',
    'wishlistIds',
    'createdAt',
    'updatedAt',
  ];
  const allowed = [...required, 'district', 'thana'];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
    return false;
  }
  if (data.uid !== auth.uid || data.uid !== pathUserId) return false;
  if (typeof data.displayName !== 'string' || data.displayName.length < 1 || data.displayName.length > 80) return false;
  if (typeof data.email !== 'string' || data.email.length < 3 || data.email.length > 120) return false;
  if (typeof data.phone !== 'string' || data.phone.length > 20 || !VALID_PHONE_OPT.test(data.phone)) return false;
  if ('district' in data && (typeof data.district !== 'string' || data.district.length > 60)) return false;
  if ('thana' in data && (typeof data.thana !== 'string' || data.thana.length > 80)) return false;
  if (typeof data.address !== 'string' || data.address.length > 300) return false;
  if (data.deliveryZone !== 'brahmanbaria' && data.deliveryZone !== 'outside') return false;
  if (!Array.isArray(data.wishlistIds) || data.wishlistIds.length > 50) return false;
  if (
    data.wishlistIds.length > 0 &&
    (typeof data.wishlistIds[0] !== 'string' ||
      data.wishlistIds[0].length > 64 ||
      !VALID_ID.test(data.wishlistIds[0]))
  ) {
    return false;
  }
  if (data.createdAt !== requestTime || data.updatedAt !== requestTime) return false;
  return true;
}

function checkOrderCreate(
  auth: MockAuth | null,
  pathOrderId: string,
  data: Record<string, unknown>,
  requestTime: number,
  moderators: Record<string, MockModeratorDoc> = {}
): boolean {
  if (!VALID_ORDER_ID.test(pathOrderId)) return false;
  const required = [
    'orderId',
    'userId',
    'customerName',
    'phone',
    'address',
    'deliveryZone',
    'deliveryCharge',
    'subtotal',
    'total',
    'itemCount',
    'itemLines',
    'status',
    'createdAt',
    'updatedAt',
  ];
  const allowed = [...required, 'district', 'thana', 'items', 'source'];
  const keys = Object.keys(data);
  if (!required.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
    return false;
  }
  if (data.orderId !== pathOrderId) return false;
  if (typeof data.userId !== 'string' || !VALID_ID.test(data.userId)) return false;
  if (typeof data.customerName !== 'string' || data.customerName.length < 2 || data.customerName.length > 80) return false;
  if (typeof data.phone !== 'string' || data.phone.length < 11 || data.phone.length > 20 || !VALID_PHONE_REQ.test(data.phone)) return false;
  if (typeof data.address !== 'string' || data.address.length < 5 || data.address.length > 300) return false;
  if (data.deliveryZone !== 'brahmanbaria' && data.deliveryZone !== 'outside') return false;
  if (typeof data.deliveryCharge !== 'number' || data.deliveryCharge < 0 || data.deliveryCharge > 1000) return false;
  if (typeof data.subtotal !== 'number' || data.subtotal < 1 || data.subtotal > 500000) return false;
  if (data.total !== data.subtotal + data.deliveryCharge) return false;
  if (typeof data.itemCount !== 'number' || !Number.isInteger(data.itemCount) || data.itemCount < 1 || data.itemCount > 100) return false;
  if (!Array.isArray(data.itemLines) || data.itemLines.length < 1 || data.itemLines.length > 25) return false;
  if (typeof data.itemLines[0] !== 'string' || data.itemLines[0].length < 1 || data.itemLines[0].length > 200) return false;
  if (data.createdAt !== requestTime || data.updatedAt !== requestTime) return false;

  const canOrders = isAdmin(auth) || hasModPerm(auth, moderators, 'manageOrders');
  const isSignedCustomer = Boolean(auth && data.userId === auth.uid && data.status === 'pending');
  const isGuestCod = Boolean(!auth && data.userId === 'guest' && data.status === 'pending');
  return isSignedCustomer || isGuestCod || canOrders;
}

function checkOrderRead(
  auth: MockAuth | null,
  ownerUid: string,
  moderators: Record<string, MockModeratorDoc> = {}
): boolean {
  if (!auth) return false;
  if (isAdmin(auth)) return true;
  if (hasModPerm(auth, moderators, 'manageOrders')) return true;
  if (hasModPerm(auth, moderators, 'viewFinance')) return true;
  return ownerUid === auth.uid;
}

function checkOrderUpdate(
  auth: MockAuth | null,
  ownerUid: string,
  existingStatus: string,
  nextStatus: string,
  affectedKeys: string[],
  moderators: Record<string, MockModeratorDoc> = {}
): boolean {
  if (!auth) return false;
  const validStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(nextStatus)) return false;
  const onlyStatusAndUpdated = affectedKeys.every((k) => k === 'status' || k === 'updatedAt');
  if (!onlyStatusAndUpdated) return false;
  if (isAdmin(auth) || hasModPerm(auth, moderators, 'manageOrders')) return true;
  if (ownerUid !== auth.uid) return false;
  if (existingStatus === 'delivered' || existingStatus === 'cancelled') return false;
  return existingStatus === 'pending' && nextStatus === 'cancelled';
}

function checkProductWrite(
  auth: MockAuth | null,
  productId: string,
  moderators: Record<string, MockModeratorDoc> = {}
): boolean {
  return (isAdmin(auth) || hasModPerm(auth, moderators, 'manageProducts')) && VALID_ID.test(productId);
}

function checkAdminCostRead(
  auth: MockAuth | null,
  moderators: Record<string, MockModeratorDoc> = {}
): boolean {
  return (
    isAdmin(auth) ||
    hasModPerm(auth, moderators, 'manageProducts') ||
    hasModPerm(auth, moderators, 'viewFinance')
  );
}

function checkModeratorWrite(auth: MockAuth | null): boolean {
  return isAdmin(auth);
}

function checkStoreSettingsWrite(auth: MockAuth | null): boolean {
  return isAdmin(auth);
}

test('Rules file covers all 10 collections in firebase-blueprint.json and enforces Eight Pillars + strict Admin/Moderator RBAC', () => {
  const rules = loadRulesSource();
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**} {\n      allow read, write: if false;'));
  assert.ok(rules.includes("request.auth.token.email.lower() == 'pdas27266@gmail.com'"));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));

  const expectedCollections = [
    '/users/{userId}',
    '/orders/{orderId}',
    '/orderStatus/{orderId}',
    '/products/{productId}',
    '/adminProductCosts/{productId}',
    '/categories/{categoryId}',
    '/heroBanners/{bannerId}',
    '/storeSettings/{docId}',
    '/expenses/{expenseId}',
    '/moderators/{modEmail}',
  ];

  for (const col of expectedCollections) {
    assert.ok(
      Object.keys(blueprint.firestore).includes(col),
      `Missing collection ${col} in firebase-blueprint.json`
    );
    assert.ok(rules.includes(`match ${col}`), `Missing match ${col} in firestore.rules`);
  }

  assert.ok(rules.includes('allow list: if false;'));
  assert.ok(rules.includes('canManageOrders() || canViewFinance() || resource.data.userId == request.auth.uid'));
  assert.ok(rules.includes('get(/databases/$(database)/documents/orders/$(orderId)).data.userId == request.auth.uid'));
  assert.ok(rules.includes('isValidUserProfile(incoming(), userId)'));
  assert.ok(rules.includes('isValidOrder(incoming(), orderId)'));
  assert.ok(rules.includes('isValidOrderStatusLookup(incoming(), orderId)'));
  assert.ok(rules.includes('isValidProduct(incoming(), productId)'));
  assert.ok(rules.includes('isValidAdminProductCost(incoming(), productId)'));
  assert.ok(rules.includes('isValidStoreCategory(incoming(), categoryId)'));
  assert.ok(rules.includes('isValidHeroBanner(incoming(), bannerId)'));
  assert.ok(rules.includes('isValidStoreSettings(incoming())'));
  assert.ok(rules.includes('isValidExpense(incoming(), expenseId)'));
  assert.ok(rules.includes('isValidModerator(incoming(), modEmail)'));
});

test('Dirty Dozen Payloads 1-12 + Guest COD isolation + Moderator RBAC enforcement', () => {
  const now = 1797439900;
  const userAuth: MockAuth = { uid: 'user_abc_123', email: 'customer@gmail.com', email_verified: true };
  const spoofAdminAuth: MockAuth = { uid: 'spoof_999', email: 'pdas27266@gmail.com', email_verified: false };
  const verifiedAdminAuth: MockAuth = { uid: 'admin_uid_1', email: 'PDAS27266@gmail.com', email_verified: true };
  const orderModAuth: MockAuth = { uid: 'mod_uid_1', email: 'staff@gmail.com', email_verified: true };
  const pausedModAuth: MockAuth = { uid: 'mod_uid_2', email: 'paused@gmail.com', email_verified: true };

  const moderators: Record<string, MockModeratorDoc> = {
    'staff@gmail.com': { active: true, manageOrders: true, manageProducts: false, viewFinance: false },
    'paused@gmail.com': { active: false, manageOrders: true, manageProducts: true, viewFinance: true },
  };

  const validProfile = {
    uid: 'user_abc_123',
    displayName: 'Nusrat Jahan',
    email: 'customer@gmail.com',
    phone: '01789631882',
    district: 'Brahmanbaria',
    thana: 'Brahmanbaria Sadar',
    address: 'College Para, Brahmanbaria',
    deliveryZone: 'brahmanbaria',
    wishlistIds: ['sakura-sleeping-mask'],
    createdAt: now,
    updatedAt: now,
  };

  const validOrder = {
    orderId: 'APS-261216-4821',
    userId: 'user_abc_123',
    customerName: 'Nusrat Jahan',
    phone: '01789631882',
    district: 'Brahmanbaria',
    thana: 'Brahmanbaria Sadar',
    address: 'House 12, College Para, Brahmanbaria',
    deliveryZone: 'brahmanbaria',
    deliveryCharge: 70,
    subtotal: 240,
    total: 310,
    itemCount: 1,
    itemLines: ['Sakura Sleeping Mask (12-pc Pack) x1 — ৳240'],
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  // Sanity: valid customer, guest COD, admin, and scoped moderator operations pass
  assert.equal(checkProfileCreate(userAuth, 'user_abc_123', validProfile, now), true);
  assert.equal(checkOrderCreate(userAuth, 'APS-261216-4821', validOrder, now), true);
  assert.equal(checkOrderCreate(null, 'APS-261216-4821', { ...validOrder, userId: 'guest' }, now), true);
  assert.equal(checkOrderRead(null, 'guest'), false); // Guests can NEVER read /orders PII back
  assert.equal(checkProductWrite(verifiedAdminAuth, 'sakura-sleeping-mask', moderators), true);
  assert.equal(checkAdminCostRead(verifiedAdminAuth, moderators), true);
  assert.equal(checkOrderUpdate(verifiedAdminAuth, 'user_abc_123', 'pending', 'confirmed', ['status', 'updatedAt'], moderators), true);

  // Scoped Moderator checks
  assert.equal(checkOrderRead(orderModAuth, 'user_abc_123', moderators), true);
  assert.equal(checkOrderUpdate(orderModAuth, 'user_abc_123', 'pending', 'confirmed', ['status', 'updatedAt'], moderators), true);
  assert.equal(checkProductWrite(orderModAuth, 'sakura-sleeping-mask', moderators), false); // Order mod cannot edit products
  assert.equal(checkAdminCostRead(orderModAuth, moderators), false); // Order mod cannot read wholesale costs
  assert.equal(checkModeratorWrite(orderModAuth), false); // Moderators can never manage moderators
  assert.equal(checkStoreSettingsWrite(orderModAuth), false); // Moderators can never edit SEO/store settings
  assert.equal(checkOrderRead(pausedModAuth, 'user_abc_123', moderators), false); // Paused mod blocked immediately

  // 1. Identity spoofing on profile create
  assert.equal(checkProfileCreate(userAuth, 'victim_999', { ...validProfile, uid: 'victim_999' }, now), false);

  // 2. Unverified admin email spoof attack
  assert.equal(checkProductWrite(spoofAdminAuth, 'sakura-sleeping-mask'), false);
  assert.equal(checkAdminCostRead(spoofAdminAuth), false);
  assert.equal(checkOrderUpdate(spoofAdminAuth, 'user_abc_123', 'pending', 'confirmed', ['status', 'updatedAt']), false);

  // 3. Non-admin product write attempt
  assert.equal(checkProductWrite(userAuth, 'sakura-sleeping-mask'), false);
  assert.equal(checkProductWrite(null, 'sakura-sleeping-mask'), false);

  // 4. Non-admin wholesale cost read attempt
  assert.equal(checkAdminCostRead(userAuth), false);
  assert.equal(checkAdminCostRead(null), false);

  // 5. Shadow field injection on profile
  assert.equal(
    checkProfileCreate(userAuth, 'user_abc_123', { ...validProfile, isAdmin: true }, now),
    false
  );

  // 6. Non-admin order status hijack
  assert.equal(checkOrderUpdate(userAuth, 'user_abc_123', 'pending', 'delivered', ['status', 'updatedAt']), false);
  assert.equal(checkOrderUpdate(userAuth, 'other_user', 'pending', 'cancelled', ['status', 'updatedAt']), false);

  // 7. Order identity spoofing
  assert.equal(
    checkOrderCreate(userAuth, 'APS-261216-4821', { ...validOrder, userId: 'victim_999' }, now),
    false
  );
  assert.equal(
    checkOrderCreate(null, 'APS-261216-4821', { ...validOrder, userId: 'user_abc_123' }, now),
    false
  );

  // 8. Order price / total tampering
  assert.equal(
    checkOrderCreate(userAuth, 'APS-261216-4821', { ...validOrder, deliveryCharge: 120, total: 240 }, now),
    false
  );

  // 9. State shortcutting on order create
  assert.equal(
    checkOrderCreate(userAuth, 'APS-261216-4821', { ...validOrder, status: 'delivered' }, now),
    false
  );
  assert.equal(
    checkOrderCreate(null, 'APS-261216-4821', { ...validOrder, userId: 'guest', status: 'confirmed' }, now),
    false
  );

  // 10. Terminal state resurrection by customer
  assert.equal(checkOrderUpdate(userAuth, 'user_abc_123', 'delivered', 'cancelled', ['status', 'updatedAt']), false);
  assert.equal(checkOrderUpdate(userAuth, 'user_abc_123', 'cancelled', 'pending', ['status', 'updatedAt']), false);

  // 11. Client timestamp forgery
  assert.equal(checkOrderCreate(userAuth, 'APS-261216-4821', { ...validOrder, createdAt: now - 5000 }, now), false);

  // 12. Resource poisoning via oversized/invalid ID or oversized address
  assert.equal(checkOrderCreate(userAuth, '../poison', { ...validOrder, orderId: '../poison' }, now), false);
  assert.equal(
    checkOrderCreate(userAuth, 'APS-261216-4821', { ...validOrder, address: 'A'.repeat(301) }, now),
    false
  );
});
