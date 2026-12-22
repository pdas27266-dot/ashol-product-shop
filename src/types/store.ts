export type Language = 'en' | 'bn';

export type CategoryId = string;

export interface StoreCategory {
  id: string;
  name: BilingualText;
  order: number;
  imageUrl?: string;
  description?: BilingualText;
}

export type HeroBannerTheme = 'dark' | 'light' | 'orange';
export type HeroBannerActionType = 'shop' | 'category' | 'whatsapp';

export interface HeroBannerSlide {
  id: string;
  badge: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  ctaLabel: BilingualText;
  secondaryCtaLabel?: BilingualText;
  actionType: HeroBannerActionType;
  targetCategory?: string;
  imageUrl?: string;
  theme: HeroBannerTheme;
  active: boolean;
  order: number;
}

export type ActiveTab = 'home' | 'categories' | 'cart' | 'account' | 'admin';

export type DeliveryZone = 'brahmanbaria' | 'outside';

export type CoreOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'ready_to_ship'
  | 'hold'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type OrderStatus = CoreOrderStatus | (string & {});

export interface CustomOrderStatusDef {
  id: string;
  labelEn: string;
  labelBn: string;
  color: 'slate' | 'amber' | 'blue' | 'purple' | 'emerald' | 'red' | 'orange';
}

export interface BilingualText {
  en: string;
  bn: string;
}

export type SvgArtworkVariant = 'hyaluronic-mask' | 'aloe-gel' | 'snail-cream';

export interface ProductVariants {
  sizes?: string[];
  colors?: string[];
}

export interface Product {
  id: string;
  slug: string;
  sku?: string;
  category: string;
  name: BilingualText;
  packInfo: BilingualText;
  buyPrice?: number;
  price: number;
  originalPrice: number;
  stock: number;
  maxStock: number;
  soldCount?: number;
  reorderLevel?: number;
  isFlashSale: boolean;
  published?: boolean;
  featured?: boolean;
  bestSeller?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  variants?: ProductVariants;
  galleryImages?: string[];
  authenticLabel: BilingualText;
  origin: BilingualText;
  skinType: BilingualText;
  usageGuide: BilingualText;
  ingredients: BilingualText;
  description: BilingualText;
  imageUrl?: string;
  svgVariant?: SvgArtworkVariant;
}

export interface AdminProductFormInput {
  id?: string;
  sku?: string;
  slug?: string;
  nameEn: string;
  nameBn: string;
  category: string;
  packEn: string;
  packBn: string;
  buyPrice: number;
  price: number;
  originalPrice: number;
  stock: number;
  reorderLevel?: number;
  isFlashSale: boolean;
  published?: boolean;
  featured?: boolean;
  bestSeller?: boolean;
  imageUrl: string;
  galleryImages?: string[];
  sizes?: string[];
  colors?: string[];
  seoTitle?: string;
  seoDescription?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  skinTypeEn?: string;
  skinTypeBn?: string;
  usageGuideEn?: string;
  usageGuideBn?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface CartLineItem {
  product: Product;
  quantity: number;
  lineTotal: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface CheckoutFormInput {
  customerName: string;
  phone: string;
  district?: string;
  thana?: string;
  address: string;
  deliveryZone: DeliveryZone;
  couponCode?: string;
  orderNote?: string;
}

export interface CheckoutValidationErrors {
  customerName?: string;
  phone?: string;
  district?: string;
  thana?: string;
  address?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  nameEn: string;
  nameBn: string;
  packEn: string;
  packBn: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  selectedSize?: string;
  selectedColor?: string;
}

export interface OrderTimelineEvent {
  id: string;
  status: string;
  note: string;
  actor: string;
  timestampIso: string;
}

export type CourierProviderId = 'steadfast' | 'pathao' | 'redx';

export interface CourierBookingRecord {
  id: string;
  orderId: string;
  provider: CourierProviderId;
  accountName: string;
  trackingCode: string;
  consignmentId: string;
  customerName: string;
  phone: string;
  address: string;
  codAmount: number;
  weightKg: number;
  parcelQty: number;
  deliveryCharge: number;
  status: 'booked' | 'picked' | 'in_transit' | 'delivered' | 'returned' | 'cancelled';
  bookedAtIso: string;
  updatedAtIso: string;
}

export interface CourierAccountConfig {
  id: string;
  provider: CourierProviderId;
  accountName: string;
  envPrefix: string;
  defaultChargeBrahmanbaria: number;
  defaultChargeOutside: number;
  active: boolean;
  sandboxMode: boolean;
  storeIdOrMerchant?: string;
}

export interface OrderRecord {
  orderId: string;
  userId?: string;
  customerName: string;
  phone: string;
  district?: string;
  thana?: string;
  address: string;
  deliveryZone: DeliveryZone;
  deliveryCharge: number;
  subtotal: number;
  couponCode?: string;
  discountAmount?: number;
  taxAmount?: number;
  total: number;
  itemCount: number;
  itemLines: string[];
  items: OrderItemSnapshot[];
  status: OrderStatus;
  source?: 'storefront' | 'manual' | 'incomplete_converted' | 'landing_page';
  orderNote?: string;
  timeline?: OrderTimelineEvent[];
  courierBooking?: {
    provider: CourierProviderId;
    trackingCode: string;
    consignmentId: string;
    status: CourierBookingRecord['status'];
    bookedAtIso: string;
  };
  deletedAtIso?: string;
  createdAtIso: string;
  syncedToCloud: boolean;
}

export interface IncompleteOrder {
  id: string;
  customerName: string;
  phone: string;
  district?: string;
  thana?: string;
  address?: string;
  deliveryZone: DeliveryZone;
  items: OrderItemSnapshot[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  contacted: boolean;
  followUpNote: string;
  convertedOrderId?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CustomerReview {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  phone?: string;
  rating: number; // 1-5
  comment: string;
  verifiedPurchase: boolean;
  status: 'pending' | 'approved' | 'hidden';
  adminReply?: string;
  repliedAtIso?: string;
  createdAtIso: string;
}

export interface LandingPageRecord {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  badgeText: string;
  productId: string;
  heroImageUrl?: string;
  highlights: string[];
  ctaText: string;
  campaignTag: string;
  published: boolean;
  views: number;
  ordersCount: number;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CmsPageRecord {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  contentEn: string;
  contentBn: string;
  isSystemPage: boolean;
  published: boolean;
  updatedAtIso: string;
}

export interface SearchLogEntry {
  id: string;
  query: string;
  resultsCount: number;
  lang: Language;
  timestampIso: string;
}

export interface StockMovementEntry {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  previousStock: number;
  newStock: number;
  reason: 'order_deduct' | 'cancel_restore' | 'manual_adjust' | 'restock';
  note: string;
  actor: string;
  timestampIso: string;
}

export interface ActivityLogEntry {
  id: string;
  category: 'order' | 'product' | 'customer' | 'courier' | 'finance' | 'security' | 'staff' | 'settings';
  action: string;
  detail: string;
  actor: string;
  timestampIso: string;
}

export type SmsEventType =
  | 'new_order'
  | 'order_confirmed'
  | 'order_shipped'
  | 'order_delivered'
  | 'order_cancelled';

export interface SmsTemplateConfig {
  event: SmsEventType;
  labelEn: string;
  labelBn: string;
  enabled: boolean;
  body: string;
}

export interface SmsDispatchLog {
  id: string;
  orderId: string;
  phone: string;
  event: SmsEventType;
  message: string;
  status: 'queued' | 'sent' | 'simulated';
  timestampIso: string;
}

export interface AdminNotificationItem {
  id: string;
  kind: 'new_order' | 'new_review' | 'low_stock' | 'system';
  title: string;
  detail: string;
  read: boolean;
  timestampIso: string;
  targetSection?: AdminSectionId;
}

export type AuthProviderKind = 'password' | 'google';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  identifier?: string;
  identifierKind?: 'phone' | 'username' | 'email';
  provider?: AuthProviderKind;
  phone: string;
  district?: string;
  thana?: string;
  address: string;
  deliveryZone: DeliveryZone;
  wishlistIds: string[];
}

export type PanelRole = 'super_admin' | 'moderator';

export interface ModeratorPermissions {
  manageOrders: boolean;
  manageProducts: boolean;
  viewFinance: boolean;
}

export interface PanelAccessProfile {
  role: PanelRole;
  displayName: string;
  identifier: string;
  email?: string;
  permissions: ModeratorPermissions;
}

export interface AdminModerator {
  id: string;
  fullName: string;
  identifier: string;
  identifierKind: 'email' | 'phone' | 'username';
  email?: string;
  roleLabel: string;
  permissions: ModeratorPermissions;
  active: boolean;
  hasPassword: boolean;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface PasswordAccountSession {
  token: string;
  isAdmin?: boolean;
  panelAccess?: PanelAccessProfile | null;
  profile: UserProfileData;
  orders: OrderRecord[];
}

export type AdminSectionId =
  | 'overview'
  | 'orders'
  | 'incomplete'
  | 'customers'
  | 'courier'
  | 'products'
  | 'reviews'
  | 'marketing'
  | 'banners'
  | 'content'
  | 'finance'
  | 'sms'
  | 'seo'
  | 'moderators'
  | 'system'
  | 'help';

export type ExpenseCategory =
  | 'packaging'
  | 'marketing'
  | 'courier'
  | 'payment_gateway'
  | 'restock'
  | 'other';

export interface AdminExpense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  dateIso: string;
  note: string;
  createdAtIso: string;
}

export type CouponType = 'percent' | 'fixed';

export interface AdminCoupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minSubtotal: number;
  maxUsage?: number;
  expiresAtIso?: string;
  active: boolean;
  usageCount: number;
  description: string;
  createdAtIso: string;
}

export interface PublicStoreSettings {
  storeNameEn?: string;
  storeNameBn?: string;
  logoUrl?: string;
  faviconUrl?: string;
  storeEmail?: string;
  storeAddressEn?: string;
  storeAddressBn?: string;
  facebookUrl?: string;
  messengerUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  currencySymbol?: string;
  taxRatePercent?: number;
  announcementEn: string;
  announcementBn: string;
  brahmanbariaDeliveryFee: number;
  outsideDeliveryFee: number;
  whatsappNumber: string;
  seoTitleEn?: string;
  seoTitleBn?: string;
  seoDescriptionEn?: string;
  seoDescriptionBn?: string;
  seoKeywords?: string;
  googleSiteVerification?: string;
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  facebookPixelId?: string;
}

export interface StoreSettings extends PublicStoreSettings {
  lowStockThreshold: number;
  hourlyOrderLimit?: number;
  duplicateWindowMinutes?: number;
  blockedPhones?: string[];
  customOrderStatuses?: CustomOrderStatusDef[];
  customSearchKeywords?: Record<string, string[]>;
  partnerOneName?: string;
  partnerTwoName?: string;
}

export interface AdminCustomerSummary {
  id: string;
  name: string;
  phone: string;
  identifier: string;
  accountType: 'registered' | 'guest';
  orderCount: number;
  deliveredCount: number;
  cancelledCount: number;
  successRatePercent: number;
  riskLevel: 'low' | 'medium' | 'high';
  blocked: boolean;
  totalSpent: number;
  preferredZone: DeliveryZone;
  lastOrderIso: string;
  address: string;
  deletedAtIso?: string;
}

export interface ErpStateBundle {
  orderMeta: Record<
    string,
    {
      statusOverride?: OrderStatus;
      orderNote?: string;
      customerName?: string;
      phone?: string;
      district?: string;
      thana?: string;
      address?: string;
      timeline?: OrderTimelineEvent[];
      courierBooking?: OrderRecord['courierBooking'];
      deletedAtIso?: string;
    }
  >;
  incompleteOrders: IncompleteOrder[];
  deletedCustomerPhones: string[];
  reviews: CustomerReview[];
  coupons: AdminCoupon[];
  courierAccounts: CourierAccountConfig[];
  courierBookings: CourierBookingRecord[];
  landingPages: LandingPageRecord[];
  cmsPages: CmsPageRecord[];
  searchLogs: SearchLogEntry[];
  stockHistory: StockMovementEntry[];
  activityLogs: ActivityLogEntry[];
  smsTemplates: SmsTemplateConfig[];
  smsLogs: SmsDispatchLog[];
  notifications: AdminNotificationItem[];
  extendedSettings: Partial<StoreSettings>;
  productExtras: Record<
    string,
    {
      sku?: string;
      published?: boolean;
      featured?: boolean;
      bestSeller?: boolean;
      reorderLevel?: number;
      seoTitle?: string;
      seoDescription?: string;
      variants?: ProductVariants;
      galleryImages?: string[];
      soldCount?: number;
    }
  >;
  categoryExtras: Record<
    string,
    {
      imageUrl?: string;
      description?: BilingualText;
    }
  >;
}
