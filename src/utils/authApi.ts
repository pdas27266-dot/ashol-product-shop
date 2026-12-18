import type {
  AdminCoupon,
  AdminCustomerSummary,
  AdminExpense,
  AdminModerator,
  AdminProductFormInput,
  CouponType,
  DeliveryZone,
  ExpenseCategory,
  HeroBannerActionType,
  HeroBannerSlide,
  HeroBannerTheme,
  ModeratorPermissions,
  OrderRecord,
  OrderStatus,
  PanelAccessProfile,
  PasswordAccountSession,
  Product,
  PublicStoreSettings,
  StoreCategory,
  StoreSettings,
  UserProfileData,
} from '../types/store';

interface ServerAccountDto {
  id: string;
  fullName: string;
  identifier: string;
  identifierKind: 'phone' | 'username' | 'email';
  email?: string;
  phone: string;
  district: string;
  thana?: string;
  address: string;
  deliveryZone: DeliveryZone;
  wishlistIds: string[];
}

interface ServerAuthResponse {
  token: string;
  isAdmin?: boolean;
  panelAccess?: PanelAccessProfile | null;
  account: ServerAccountDto;
  orders: OrderRecord[];
}

function mapAccountToProfile(acc: ServerAccountDto): UserProfileData {
  return {
    uid: acc.id,
    displayName: acc.fullName,
    email: acc.email || '',
    identifier: acc.identifier,
    identifierKind: acc.identifierKind,
    provider: 'password',
    phone: acc.phone,
    district: acc.district,
    thana: acc.thana || '',
    address: acc.address,
    deliveryZone: acc.deliveryZone,
    wishlistIds: Array.isArray(acc.wishlistIds) ? acc.wishlistIds : [],
  };
}

function mapOrders(orders: OrderRecord[]): OrderRecord[] {
  return (Array.isArray(orders) ? orders : []).map((o) => ({
    ...o,
    syncedToCloud: true,
  }));
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('BACKEND_UNAVAILABLE');
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || 'Request failed. Please try again.');
  }
  return data;
}

export async function registerPasswordAccount(payload: {
  fullName: string;
  identifier: string;
  password: string;
  wishlistIds: string[];
}): Promise<PasswordAccountSession> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<ServerAuthResponse>(res);
  return {
    token: data.token,
    isAdmin: Boolean(data.isAdmin),
    panelAccess: data.panelAccess || null,
    profile: mapAccountToProfile(data.account),
    orders: mapOrders(data.orders),
  };
}

export async function loginPasswordAccount(payload: {
  identifier: string;
  password: string;
}): Promise<PasswordAccountSession> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<ServerAuthResponse>(res);
  return {
    token: data.token,
    isAdmin: Boolean(data.isAdmin),
    panelAccess: data.panelAccess || null,
    profile: mapAccountToProfile(data.account),
    orders: mapOrders(data.orders),
  };
}

export async function updatePasswordProfile(
  token: string,
  payload: {
    fullName?: string;
    phone?: string;
    district?: string;
    thana?: string;
    address?: string;
    deliveryZone?: DeliveryZone;
    wishlistIds?: string[];
  }
): Promise<UserProfileData> {
  const res = await fetch('/api/account/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ account: ServerAccountDto }>(res);
  return mapAccountToProfile(data.account);
}

export async function createPasswordOrder(
  token: string,
  order: OrderRecord
): Promise<OrderRecord> {
  const res = await fetch('/api/account/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(order),
  });
  const data = await parseJsonOrThrow<{ order: OrderRecord }>(res);
  return { ...data.order, syncedToCloud: true };
}

export async function cancelPasswordOrder(
  token: string,
  orderId: string
): Promise<OrderRecord> {
  const res = await fetch(`/api/account/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await parseJsonOrThrow<{ order: OrderRecord }>(res);
  return { ...data.order, syncedToCloud: true };
}

// Public Storefront Catalog & COD Order Recording
export async function fetchStorefrontProducts(): Promise<Product[]> {
  const res = await fetch('/api/products');
  const data = await parseJsonOrThrow<{ products: Product[] }>(res);
  return Array.isArray(data.products) ? data.products : [];
}

export async function recordStorefrontOrder(order: OrderRecord): Promise<OrderRecord> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  const data = await parseJsonOrThrow<{ order: OrderRecord }>(res);
  return { ...data.order, syncedToCloud: true };
}

export async function fetchStorefrontCategories(): Promise<StoreCategory[]> {
  const res = await fetch('/api/categories');
  const data = await parseJsonOrThrow<{ categories: StoreCategory[] }>(res);
  return Array.isArray(data.categories) ? data.categories : [];
}

export async function fetchStorefrontBanners(): Promise<HeroBannerSlide[]> {
  const res = await fetch('/api/banners');
  const data = await parseJsonOrThrow<{ banners: HeroBannerSlide[] }>(res);
  return Array.isArray(data.banners) ? data.banners : [];
}

export async function fetchPublicStoreSettings(): Promise<PublicStoreSettings> {
  const res = await fetch('/api/settings');
  const data = await parseJsonOrThrow<{ settings: PublicStoreSettings }>(res);
  return data.settings;
}

// Role-Protected Admin & Moderator APIs (verified server-side with live RBAC)
export async function fetchPanelAccess(bearerToken: string): Promise<PanelAccessProfile | null> {
  const res = await fetch('/api/admin/me', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { panelAccess?: PanelAccessProfile | null };
  return data.panelAccess || null;
}

export async function fetchAdminProducts(bearerToken: string): Promise<Product[]> {
  const res = await fetch('/api/admin/products', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ products: Product[] }>(res);
  return Array.isArray(data.products) ? data.products : [];
}

export async function createAdminProduct(
  bearerToken: string,
  payload: AdminProductFormInput
): Promise<Product> {
  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ product: Product }>(res);
  return data.product;
}

export async function updateAdminProduct(
  bearerToken: string,
  productId: string,
  payload: AdminProductFormInput
): Promise<Product> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ product: Product }>(res);
  return data.product;
}

export async function deleteAdminProduct(
  bearerToken: string,
  productId: string
): Promise<void> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

// Dynamic Category CRUD (Admin / Moderator with manageProducts)
export async function fetchAdminCategories(bearerToken: string): Promise<StoreCategory[]> {
  const res = await fetch('/api/admin/categories', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ categories: StoreCategory[] }>(res);
  return Array.isArray(data.categories) ? data.categories : [];
}

export async function createAdminCategory(
  bearerToken: string,
  payload: { nameEn: string; nameBn: string }
): Promise<StoreCategory> {
  const res = await fetch('/api/admin/categories', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ category: StoreCategory }>(res);
  return data.category;
}

export async function updateAdminCategory(
  bearerToken: string,
  categoryId: string,
  payload: { nameEn: string; nameBn: string }
): Promise<StoreCategory> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(categoryId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ category: StoreCategory }>(res);
  return data.category;
}

export async function deleteAdminCategory(
  bearerToken: string,
  categoryId: string
): Promise<{ ok: boolean; fallbackCategoryId?: string }> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(categoryId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  return parseJsonOrThrow<{ ok: boolean; fallbackCategoryId?: string }>(res);
}

// Hero Banner Customizer CRUD (Admin / Moderator with manageProducts)
export interface AdminBannerFormPayload {
  badgeEn: string;
  badgeBn: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  ctaLabelEn: string;
  ctaLabelBn: string;
  secondaryCtaLabelEn?: string;
  secondaryCtaLabelBn?: string;
  actionType: HeroBannerActionType;
  targetCategory?: string;
  imageUrl: string;
  theme: HeroBannerTheme;
  active: boolean;
}

export async function fetchAdminBanners(bearerToken: string): Promise<HeroBannerSlide[]> {
  const res = await fetch('/api/admin/banners', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ banners: HeroBannerSlide[] }>(res);
  return Array.isArray(data.banners) ? data.banners : [];
}

export async function createAdminBanner(
  bearerToken: string,
  payload: AdminBannerFormPayload
): Promise<HeroBannerSlide> {
  const res = await fetch('/api/admin/banners', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ banner: HeroBannerSlide }>(res);
  return data.banner;
}

export async function updateAdminBanner(
  bearerToken: string,
  bannerId: string,
  payload: AdminBannerFormPayload
): Promise<HeroBannerSlide> {
  const res = await fetch(`/api/admin/banners/${encodeURIComponent(bannerId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ banner: HeroBannerSlide }>(res);
  return data.banner;
}

export async function reorderAdminBanners(
  bearerToken: string,
  bannerIds: string[]
): Promise<HeroBannerSlide[]> {
  const res = await fetch('/api/admin/banners/reorder', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({ bannerIds }),
  });
  const data = await parseJsonOrThrow<{ banners: HeroBannerSlide[] }>(res);
  return Array.isArray(data.banners) ? data.banners : [];
}

export async function deleteAdminBanner(bearerToken: string, bannerId: string): Promise<void> {
  const res = await fetch(`/api/admin/banners/${encodeURIComponent(bannerId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function fetchAdminOrders(bearerToken: string): Promise<OrderRecord[]> {
  const res = await fetch('/api/admin/orders', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ orders: OrderRecord[] }>(res);
  return mapOrders(data.orders);
}

export async function updateAdminOrderStatus(
  bearerToken: string,
  orderId: string,
  status: OrderStatus
): Promise<OrderRecord> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({ status }),
  });
  const data = await parseJsonOrThrow<{ order: OrderRecord }>(res);
  return { ...data.order, syncedToCloud: true };
}

export async function bulkUpdateAdminOrderStatus(
  bearerToken: string,
  orderIds: string[],
  status: OrderStatus
): Promise<{ updatedCount: number; orders: OrderRecord[] }> {
  const res = await fetch('/api/admin/orders/bulk-status', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({ orderIds, status }),
  });
  const data = await parseJsonOrThrow<{ updatedCount: number; orders: OrderRecord[] }>(res);
  return { updatedCount: data.updatedCount, orders: mapOrders(data.orders) };
}

export async function createAdminManualOrder(
  bearerToken: string,
  payload: {
    customerName: string;
    phone: string;
    district?: string;
    thana?: string;
    address: string;
    deliveryZone: DeliveryZone;
    items: { productId: string; quantity: number }[];
    status?: OrderStatus;
  }
): Promise<OrderRecord> {
  const res = await fetch('/api/admin/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ order: OrderRecord }>(res);
  return { ...data.order, syncedToCloud: true };
}

export async function fetchAdminExpenses(bearerToken: string): Promise<AdminExpense[]> {
  const res = await fetch('/api/admin/expenses', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ expenses: AdminExpense[] }>(res);
  return Array.isArray(data.expenses) ? data.expenses : [];
}

export async function createAdminExpense(
  bearerToken: string,
  payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    dateIso: string;
    note: string;
  }
): Promise<AdminExpense> {
  const res = await fetch('/api/admin/expenses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ expense: AdminExpense }>(res);
  return data.expense;
}

export async function deleteAdminExpense(
  bearerToken: string,
  expenseId: string
): Promise<void> {
  const res = await fetch(`/api/admin/expenses/${encodeURIComponent(expenseId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function fetchAdminCoupons(bearerToken: string): Promise<AdminCoupon[]> {
  const res = await fetch('/api/admin/coupons', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ coupons: AdminCoupon[] }>(res);
  return Array.isArray(data.coupons) ? data.coupons : [];
}

export async function createAdminCoupon(
  bearerToken: string,
  payload: {
    code: string;
    type: CouponType;
    value: number;
    minSubtotal: number;
    description: string;
  }
): Promise<AdminCoupon> {
  const res = await fetch('/api/admin/coupons', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ coupon: AdminCoupon }>(res);
  return data.coupon;
}

export async function toggleAdminCoupon(
  bearerToken: string,
  couponId: string,
  active: boolean
): Promise<AdminCoupon> {
  const res = await fetch(`/api/admin/coupons/${encodeURIComponent(couponId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify({ active }),
  });
  const data = await parseJsonOrThrow<{ coupon: AdminCoupon }>(res);
  return data.coupon;
}

export async function deleteAdminCoupon(
  bearerToken: string,
  couponId: string
): Promise<void> {
  const res = await fetch(`/api/admin/coupons/${encodeURIComponent(couponId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function fetchAdminCustomers(bearerToken: string): Promise<AdminCustomerSummary[]> {
  const res = await fetch('/api/admin/customers', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ customers: AdminCustomerSummary[] }>(res);
  return Array.isArray(data.customers) ? data.customers : [];
}

export async function fetchAdminModerators(bearerToken: string): Promise<AdminModerator[]> {
  const res = await fetch('/api/admin/moderators', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ moderators: AdminModerator[] }>(res);
  return Array.isArray(data.moderators) ? data.moderators : [];
}

export async function createAdminModerator(
  bearerToken: string,
  payload: {
    fullName: string;
    identifier: string;
    roleLabel: string;
    password?: string;
    permissions: ModeratorPermissions;
  }
): Promise<AdminModerator> {
  const res = await fetch('/api/admin/moderators', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ moderator: AdminModerator }>(res);
  return data.moderator;
}

export async function updateAdminModerator(
  bearerToken: string,
  modId: string,
  payload: {
    fullName?: string;
    roleLabel?: string;
    active?: boolean;
    permissions?: ModeratorPermissions;
    password?: string;
  }
): Promise<AdminModerator> {
  const res = await fetch(`/api/admin/moderators/${encodeURIComponent(modId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ moderator: AdminModerator }>(res);
  return data.moderator;
}

export async function deleteAdminModerator(
  bearerToken: string,
  modId: string
): Promise<void> {
  const res = await fetch(`/api/admin/moderators/${encodeURIComponent(modId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function fetchAdminSettings(bearerToken: string): Promise<StoreSettings> {
  const res = await fetch('/api/admin/settings', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await parseJsonOrThrow<{ settings: StoreSettings }>(res);
  return data.settings;
}

export async function updateAdminSettings(
  bearerToken: string,
  payload: StoreSettings
): Promise<StoreSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<{ settings: StoreSettings }>(res);
  return data.settings;
}
