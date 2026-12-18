export type Language = 'en' | 'bn';

export type CategoryId = string;

export interface StoreCategory {
  id: string;
  name: BilingualText;
  order: number;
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

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface BilingualText {
  en: string;
  bn: string;
}

export type SvgArtworkVariant = 'hyaluronic-mask' | 'aloe-gel' | 'snail-cream';

export interface Product {
  id: string;
  slug: string;
  category: string;
  name: BilingualText;
  packInfo: BilingualText;
  buyPrice?: number;
  price: number;
  originalPrice: number;
  stock: number;
  maxStock: number;
  isFlashSale: boolean;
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
  nameEn: string;
  nameBn: string;
  category: string;
  packEn: string;
  packBn: string;
  buyPrice: number;
  price: number;
  originalPrice: number;
  stock: number;
  isFlashSale: boolean;
  imageUrl: string;
  skinTypeEn?: string;
  skinTypeBn?: string;
  usageGuideEn?: string;
  usageGuideBn?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartLineItem {
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface CheckoutFormInput {
  customerName: string;
  phone: string;
  district?: string;
  thana?: string;
  address: string;
  deliveryZone: DeliveryZone;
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
  total: number;
  itemCount: number;
  itemLines: string[];
  items: OrderItemSnapshot[];
  status: OrderStatus;
  source?: 'storefront' | 'manual';
  createdAtIso: string;
  syncedToCloud: boolean;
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
  | 'products'
  | 'banners'
  | 'finance'
  | 'seo'
  | 'moderators';

export type ExpenseCategory = 'packaging' | 'marketing' | 'courier' | 'restock' | 'other';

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
  active: boolean;
  usageCount: number;
  description: string;
  createdAtIso: string;
}

export interface PublicStoreSettings {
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
  facebookPixelId?: string;
}

export interface StoreSettings extends PublicStoreSettings {
  lowStockThreshold: number;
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
  totalSpent: number;
  preferredZone: DeliveryZone;
  lastOrderIso: string;
  address: string;
}

