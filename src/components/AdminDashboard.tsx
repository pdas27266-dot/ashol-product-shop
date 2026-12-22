import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminExpense,
  AdminModerator,
  AdminProductFormInput,
  AdminSectionId,
  CourierBookingRecord,
  DeliveryZone,
  ErpStateBundle,
  ExpenseCategory,
  HeroBannerSlide,
  IncompleteOrder,
  Language,
  ModeratorPermissions,
  OrderRecord,
  OrderStatus,
  PanelAccessProfile,
  Product,
  StockMovementEntry,
  StoreCategory,
  StoreSettings,
} from '../types/store';
import type { StoreTranslations } from '../data/translations';
import type { AdminBannerFormPayload } from '../utils/authApi';
import {
  calculateAdminMetrics,
  canAccessAdminSection,
  getDefaultAdminSection,
  isAuthorizedAdminEmail,
} from '../utils/admin';
import { BRAND_LOGO_URL, toLocalizedDigits } from '../utils/commerce';
import { AdminProductModal } from './AdminProductModal';
import { AdminParcelSlipModal } from './AdminParcelSlipModal';
import { AdminManualOrderModal } from './admin/AdminManualOrderModal';
import { AdminOverviewSection } from './admin/AdminOverviewSection';
import { AdminOrdersSection } from './admin/AdminOrdersSection';
import { AdminIncompleteOrdersSection } from './admin/AdminIncompleteOrdersSection';
import { AdminCustomersSection } from './admin/AdminCustomersSection';
import { AdminCourierSection } from './admin/AdminCourierSection';
import { AdminInventorySection } from './admin/AdminInventorySection';
import { AdminReviewsSection } from './admin/AdminReviewsSection';
import { AdminMarketingSection } from './admin/AdminMarketingSection';
import { AdminContentSettingsSection } from './admin/AdminContentSettingsSection';
import { AdminFinanceSection } from './admin/AdminFinanceSection';
import { AdminSmsSection } from './admin/AdminSmsSection';
import { AdminSeoSection } from './admin/AdminSeoSection';
import { AdminSystemSection } from './admin/AdminSystemSection';

interface AdminDashboardProps {
  panelAccess: PanelAccessProfile;
  lang: Language;
  t: StoreTranslations;
  products: Product[];
  categories: StoreCategory[];
  banners: HeroBannerSlide[];
  orders: OrderRecord[];
  deletedOrders: OrderRecord[];
  expenses: AdminExpense[];
  moderators: AdminModerator[];
  settings: StoreSettings;
  erpState: ErpStateBundle;
  loading: boolean;
  onToggleLanguage: (next: Language) => void;
  onRefresh: () => Promise<void>;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onUpdateErpState: (updater: (prev: ErpStateBundle) => ErpStateBundle) => void;
  onCreateProduct: (input: AdminProductFormInput) => Promise<void>;
  onUpdateProduct: (
    productId: string,
    input: AdminProductFormInput,
    stockReason?: StockMovementEntry['reason']
  ) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onCreateCategory: (payload: {
    nameEn: string;
    nameBn: string;
    imageUrl?: string;
    descriptionEn?: string;
    descriptionBn?: string;
  }) => Promise<StoreCategory>;
  onUpdateCategory: (
    categoryId: string,
    payload: {
      nameEn: string;
      nameBn: string;
      imageUrl?: string;
      descriptionEn?: string;
      descriptionBn?: string;
    }
  ) => Promise<StoreCategory>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onCreateBanner: (payload: AdminBannerFormPayload) => Promise<void>;
  onUpdateBanner: (bannerId: string, payload: AdminBannerFormPayload) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onReorderBanners: (bannerIds: string[]) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onBulkUpdateOrderStatus: (orderIds: string[], status: OrderStatus) => Promise<void>;
  onEditOrderMeta: (
    orderId: string,
    patch: { customerName: string; phone: string; address: string; orderNote: string }
  ) => void;
  onSoftDeleteOrder: (orderId: string) => void;
  onRestoreOrder: (orderId: string) => void;
  onPermanentlyDeleteOrder: (orderId: string) => void;
  onConvertIncompleteOrder: (record: IncompleteOrder) => Promise<void>;
  onCreateManualOrder: (payload: {
    customerName: string;
    phone: string;
    district?: string;
    thana?: string;
    address: string;
    deliveryZone: DeliveryZone;
    items: { productId: string; quantity: number }[];
    status?: OrderStatus;
  }) => Promise<void>;
  onAddExpense: (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    dateIso: string;
    note: string;
  }) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
  onCreateModerator: (payload: {
    fullName: string;
    identifier: string;
    roleLabel: string;
    password?: string;
    permissions: ModeratorPermissions;
  }) => Promise<void>;
  onUpdateModerator: (
    modId: string,
    payload: {
      fullName?: string;
      roleLabel?: string;
      active?: boolean;
      permissions?: ModeratorPermissions;
      password?: string;
    }
  ) => Promise<void>;
  onDeleteModerator: (modId: string) => Promise<void>;
  onNotify: (message: string) => void;
  onBackToStore: () => void;
  onSignOut: () => Promise<void>;
}

const NAV_ITEMS: {
  id: AdminSectionId;
  en: string;
  bn: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', en: 'Overview', bn: 'ওভারভিউ', icon: LayoutDashboard },
  { id: 'orders', en: 'Orders & Dispatch', bn: 'অর্ডার ও ডিসপ্যাচ', icon: ShoppingBag },
  { id: 'incomplete', en: 'Incomplete Orders', bn: 'অসম্পূর্ণ অর্ডার', icon: ShoppingCart },
  { id: 'customers', en: 'Customers & Guard', bn: 'কাস্টমার ও গার্ড', icon: Users },
  { id: 'courier', en: 'Courier & Parcels', bn: 'কুরিয়ার ও পার্সেল', icon: Truck },
  { id: 'products', en: 'Products & Stock', bn: 'প্রোডাক্ট ও স্টক', icon: Package },
  { id: 'reviews', en: 'Customer Reviews', bn: 'কাস্টমার রিভিউ', icon: Star },
  { id: 'marketing', en: 'Marketing & Coupons', bn: 'মার্কেটিং ও কুপন', icon: Megaphone },
  { id: 'content', en: 'Content & Settings', bn: 'কন্টেন্ট ও সেটিংস', icon: FileText },
  { id: 'finance', en: 'Finance & Profit', bn: 'ফিন্যান্স ও লাভ', icon: Calculator },
  { id: 'sms', en: 'SMS & Alerts', bn: 'SMS ও নোটিফিকেশন', icon: MessageSquare },
  { id: 'seo', en: 'SEO & Google', bn: 'SEO ও Google', icon: Globe },
  { id: 'system', en: 'System, Staff & Trash', bn: 'সিস্টেম, টিম ও ট্র্যাশ', icon: Settings },
  { id: 'help', en: 'Help & Guide', bn: 'হেল্প ও গাইড', icon: BookOpen },
];

export function AdminDashboard({
  panelAccess,
  lang,
  t,
  products,
  categories,
  banners,
  orders,
  deletedOrders,
  expenses,
  moderators,
  settings,
  erpState,
  loading,
  onToggleLanguage,
  onRefresh,
  onSaveSettings,
  onUpdateErpState,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onCreateBanner,
  onUpdateBanner,
  onDeleteBanner,
  onReorderBanners,
  onUpdateOrderStatus,
  onBulkUpdateOrderStatus,
  onEditOrderMeta,
  onSoftDeleteOrder,
  onRestoreOrder,
  onPermanentlyDeleteOrder,
  onConvertIncompleteOrder,
  onCreateManualOrder,
  onAddExpense,
  onDeleteExpense,
  onCreateModerator,
  onUpdateModerator,
  onDeleteModerator,
  onNotify,
  onBackToStore,
  onSignOut,
}: AdminDashboardProps) {
  const isValidSuperAdmin =
    panelAccess?.role === 'super_admin' && isAuthorizedAdminEmail(panelAccess.email);
  const isValidModerator =
    panelAccess?.role === 'moderator' &&
    Boolean(
      panelAccess.permissions.manageOrders ||
        panelAccess.permissions.manageProducts ||
        panelAccess.permissions.viewFinance
    );

  if (!isValidSuperAdmin && !isValidModerator) {
    return null;
  }

  const allowedNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => canAccessAdminSection(panelAccess, item.id)),
    [panelAccess]
  );

  const [section, setSection] = useState<AdminSectionId>(() =>
    getDefaultAdminSection(panelAccess)
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [courierPreselectOrderId, setCourierPreselectOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!canAccessAdminSection(panelAccess, section)) {
      setSection(getDefaultAdminSection(panelAccess));
    }
  }, [panelAccess, section]);

  const [splitScope, setSplitScope] = useState<'active' | 'delivered'>('active');
  const [deductDeliveryCost, setDeductDeliveryCost] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productSaving, setProductSaving] = useState(false);
  const [manualOrderOpen, setManualOrderOpen] = useState(false);
  const [parcelSlipOrder, setParcelSlipOrder] = useState<OrderRecord | null>(null);

  const ledgerExpensesTotal = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const metrics = useMemo(
    () =>
      calculateAdminMetrics(orders, products, {
        scope: splitScope,
        deductDeliveryCost,
        extraExpenses: ledgerExpensesTotal,
      }),
    [orders, products, splitScope, deductDeliveryCost, ledgerExpensesTotal]
  );

  const pendingCount = metrics.pendingOrdersCount;
  const incompleteActiveCount = useMemo(
    () => erpState.incompleteOrders.filter((i) => !i.convertedOrderId).length,
    [erpState.incompleteOrders]
  );
  const pendingReviewsCount = useMemo(
    () => erpState.reviews.filter((r) => r.status === 'pending').length,
    [erpState.reviews]
  );
  const lowStockCount = useMemo(
    () =>
      products.filter((p) => p.stock <= (p.reorderLevel ?? settings.lowStockThreshold ?? 10))
        .length,
    [products, settings.lowStockThreshold]
  );
  const trashCount = deletedOrders.length + erpState.deletedCustomerPhones.length;

  const currentNav =
    allowedNavItems.find((item) => item.id === section) || allowedNavItems[0] || NAV_ITEMS[0];

  const handleQuickStockDelta = async (
    product: Product,
    delta: number,
    reason: StockMovementEntry['reason'] = 'manual_adjust'
  ) => {
    const nextStock = Math.max(0, Math.min(10000, product.stock + delta));
    await onUpdateProduct(
      product.id,
      {
        id: product.id,
        sku: product.sku,
        slug: product.slug,
        nameEn: product.name.en,
        nameBn: product.name.bn,
        category: product.category,
        packEn: product.packInfo.en,
        packBn: product.packInfo.bn,
        buyPrice: product.buyPrice ?? Math.round(product.price * 0.62),
        price: product.price,
        originalPrice: product.originalPrice,
        stock: nextStock,
        reorderLevel: product.reorderLevel,
        isFlashSale: product.isFlashSale,
        published: product.published !== false,
        featured: Boolean(product.featured),
        bestSeller: Boolean(product.bestSeller),
        imageUrl: product.imageUrl || '',
        galleryImages: product.galleryImages,
        sizes: product.variants?.sizes,
        colors: product.variants?.colors,
        seoTitle: product.seoTitle,
        seoDescription: product.seoDescription,
        skinTypeEn: product.skinType.en,
        skinTypeBn: product.skinType.bn,
        usageGuideEn: product.usageGuide.en,
        usageGuideBn: product.usageGuide.bn,
      },
      reason
    );
  };

  const handleToggleFlashSale = async (product: Product) => {
    await onUpdateProduct(product.id, {
      id: product.id,
      sku: product.sku,
      slug: product.slug,
      nameEn: product.name.en,
      nameBn: product.name.bn,
      category: product.category,
      packEn: product.packInfo.en,
      packBn: product.packInfo.bn,
      buyPrice: product.buyPrice ?? Math.round(product.price * 0.62),
      price: product.price,
      originalPrice: product.originalPrice,
      stock: product.stock,
      reorderLevel: product.reorderLevel,
      isFlashSale: !product.isFlashSale,
      published: product.published !== false,
      featured: Boolean(product.featured),
      bestSeller: Boolean(product.bestSeller),
      imageUrl: product.imageUrl || '',
      galleryImages: product.galleryImages,
      sizes: product.variants?.sizes,
      colors: product.variants?.colors,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
      skinTypeEn: product.skinType.en,
      skinTypeBn: product.skinType.bn,
      usageGuideEn: product.usageGuide.en,
      usageGuideBn: product.usageGuide.bn,
    });
  };

  const handleProductModalSave = async (input: AdminProductFormInput) => {
    setProductSaving(true);
    try {
      if (editingProduct) {
        await onUpdateProduct(editingProduct.id, input);
      } else {
        await onCreateProduct(input);
      }
      setProductModalOpen(false);
      setEditingProduct(null);
    } finally {
      setProductSaving(false);
    }
  };

  const handleSelectNav = (id: AdminSectionId) => {
    const resolvedId: AdminSectionId =
      id === 'banners' ? 'content' : id === 'moderators' ? 'system' : id;
    if (!canAccessAdminSection(panelAccess, resolvedId)) return;
    setSection(resolvedId);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCourierBooking = (booking: CourierBookingRecord) => {
    onUpdateErpState((prev) => ({
      ...prev,
      courierBookings: [booking, ...prev.courierBookings],
      orderMeta: {
        ...prev.orderMeta,
        [booking.orderId]: {
          ...prev.orderMeta[booking.orderId],
          courierBooking: {
            provider: booking.provider,
            trackingCode: booking.trackingCode,
            consignmentId: booking.consignmentId,
            status: booking.status,
            bookedAtIso: booking.bookedAtIso,
          },
          timeline: [
            ...(prev.orderMeta[booking.orderId]?.timeline || []),
            {
              id: `tl_${Date.now()}`,
              status: 'shipped',
              note: `Booked via ${booking.provider.toUpperCase()} (${booking.trackingCode})`,
              actor: panelAccess.displayName,
              timestampIso: booking.bookedAtIso,
            },
          ],
        },
      },
      activityLogs: [
        {
          id: `act_${Date.now()}`,
          category: 'courier' as const,
          action: 'Booked Parcel',
          detail: `${booking.orderId} → ${booking.provider.toUpperCase()} (${booking.trackingCode})`,
          actor: panelAccess.identifier,
          timestampIso: booking.bookedAtIso,
        },
        ...prev.activityLogs,
      ].slice(0, 120),
    }));
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#111827] text-white w-64">
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={settings.logoUrl || BRAND_LOGO_URL}
            alt="Ashol Product Shop"
            className="w-9 h-9 rounded-full bg-white object-contain border border-white/20 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-extrabold tracking-tight truncate">
              {settings.storeNameEn || 'Ashol Product Shop'}
            </p>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
              {isValidSuperAdmin
                ? lang === 'bn'
                  ? 'সম্পূর্ণ ERP কনসোল'
                  : 'Complete ERP Console'
                : lang === 'bn'
                  ? 'মডারেটর প্যানেল'
                  : 'Moderator Panel'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Panel Navigation">
        {allowedNavItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          const badgeCount =
            item.id === 'orders'
              ? pendingCount
              : item.id === 'incomplete'
                ? incompleteActiveCount
                : item.id === 'products'
                  ? lowStockCount
                  : item.id === 'reviews'
                    ? pendingReviewsCount
                    : item.id === 'system'
                      ? trashCount
                      : 0;

          return (
            <button
              key={item.id}
              type="button"
              data-testid={`admin-nav-${item.id}`}
              onClick={() => handleSelectNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#F97316] text-white'
                  : 'text-gray-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item[lang]}</span>
              </span>
              {badgeCount > 0 && (
                <span
                  className={`text-[11px] font-extrabold tabular-nums px-1.5 py-0.5 rounded ${
                    active ? 'bg-black/20 text-white' : 'bg-white/10 text-orange-300'
                  }`}
                >
                  {toLocalizedDigits(badgeCount, lang)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="px-2.5 py-2 rounded-lg bg-white/5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-orange-400 flex items-center gap-1">
            {isValidSuperAdmin ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'সুপার অ্যাডমিন (মালিক)' : 'Super Admin (Owner)'}
              </>
            ) : (
              <>
                <UserCog className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'অ্যাক্টিভ মডারেটর' : 'Active Moderator'}
              </>
            )}
          </p>
          <p className="text-[11px] text-gray-300 font-mono truncate mt-0.5">
            {panelAccess.identifier}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToStore}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/15 text-xs font-bold text-gray-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {lang === 'bn' ? 'স্টোরফ্রন্ট দেখুন' : 'View Storefront'}
        </button>

        <button
          type="button"
          onClick={() => void onSignOut()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-red-300 hover:text-white hover:bg-red-600/80 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          {lang === 'bn' ? 'সাইন আউট' : 'Sign Out'}
        </button>
      </div>
    </div>
  );

  return (
    <section
      data-testid="admin-dashboard"
      data-panel-role={panelAccess.role}
      className="min-h-screen bg-[#F8FAFC] text-[#111827] flex"
    >
      <div className="flex flex-1 min-w-0 print:hidden">
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {SidebarContent}
        </aside>

        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 h-full">{SidebarContent}</div>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-14 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-gray-600 hover:bg-gray-100"
                aria-label="Open panel navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="hidden sm:inline font-semibold">
                    {isValidSuperAdmin
                      ? lang === 'bn'
                        ? 'অ্যাডমিন'
                        : 'Admin'
                      : lang === 'bn'
                        ? 'মডারেটর'
                        : 'Moderator'}
                  </span>
                  <span className="hidden sm:inline">/</span>
                  <h1 className="text-sm sm:text-base font-extrabold text-[#111827] truncate">
                    {currentNav[lang]}
                  </h1>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="Panel language switch"
                className="inline-flex rounded-lg border border-gray-200 bg-[#F8FAFC] p-0.5 text-[11px] font-bold"
              >
                <button
                  type="button"
                  onClick={() => onToggleLanguage('en')}
                  className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                    lang === 'en' ? 'bg-[#F97316] text-white' : 'text-gray-600 hover:text-[#111827]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLanguage('bn')}
                  className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                    lang === 'bn' ? 'bg-[#F97316] text-white' : 'text-gray-600 hover:text-[#111827]'
                  }`}
                >
                  বাংলা
                </button>
              </div>

              <button
                type="button"
                onClick={() => void onRefresh()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#111827] disabled:opacity-50 cursor-pointer"
                aria-label={lang === 'bn' ? 'রিফ্রেশ' : 'Refresh data'}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
              </button>

              <button
                type="button"
                onClick={onBackToStore}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-gray-800 text-white text-xs font-bold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'স্টোর দেখুন' : 'Storefront'}
              </button>
            </div>
          </header>

          <div className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            {section === 'overview' && (
              <AdminOverviewSection
                lang={lang}
                orders={orders}
                products={products}
                metrics={metrics}
                settings={settings}
                permissions={panelAccess.permissions}
                notifications={erpState.notifications}
                pendingReviewsCount={pendingReviewsCount}
                incompleteOrdersCount={incompleteActiveCount}
                onMarkAllNotificationsRead={() =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                  }))
                }
                onNavigateSection={handleSelectNav}
                onQuickRestock={(p, qty) => handleQuickStockDelta(p, qty, 'restock')}
                onOpenManualOrder={() => setManualOrderOpen(true)}
              />
            )}

            {section === 'orders' && canAccessAdminSection(panelAccess, 'orders') && (
              <AdminOrdersSection
                lang={lang}
                orders={orders}
                customStatuses={settings.customOrderStatuses || []}
                onUpdateOrderStatus={onUpdateOrderStatus}
                onBulkUpdateStatus={onBulkUpdateOrderStatus}
                onEditOrderMeta={onEditOrderMeta}
                onSoftDeleteOrder={onSoftDeleteOrder}
                onBookCourier={(order) => {
                  setCourierPreselectOrderId(order.orderId);
                  setSection('courier');
                }}
                onOpenManualOrder={() => setManualOrderOpen(true)}
                onOpenParcelSlip={(order) => setParcelSlipOrder(order)}
                onNotify={onNotify}
              />
            )}

            {section === 'incomplete' && canAccessAdminSection(panelAccess, 'incomplete') && (
              <AdminIncompleteOrdersSection
                lang={lang}
                incompleteOrders={erpState.incompleteOrders}
                onToggleContacted={(id, contacted) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    incompleteOrders: prev.incompleteOrders.map((item) =>
                      item.id === id ? { ...item, contacted } : item
                    ),
                  }))
                }
                onUpdateFollowUpNote={(id, followUpNote) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    incompleteOrders: prev.incompleteOrders.map((item) =>
                      item.id === id ? { ...item, followUpNote } : item
                    ),
                  }))
                }
                onConvertToOrder={onConvertIncompleteOrder}
                onDeleteIncomplete={(id) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    incompleteOrders: prev.incompleteOrders.filter((item) => item.id !== id),
                  }))
                }
              />
            )}

            {section === 'customers' && canAccessAdminSection(panelAccess, 'customers') && (
              <AdminCustomersSection
                lang={lang}
                orders={orders}
                blockedPhones={settings.blockedPhones || []}
                deletedCustomerPhones={erpState.deletedCustomerPhones}
                settings={settings}
                onToggleBlockPhone={(phone) => {
                  const list = settings.blockedPhones || [];
                  const exists = list.includes(phone);
                  const next = exists ? list.filter((p) => p !== phone) : [...list, phone];
                  onUpdateErpState((prev) => ({
                    ...prev,
                    extendedSettings: { ...prev.extendedSettings, blockedPhones: next },
                    activityLogs: [
                      {
                        id: `act_${Date.now()}`,
                        category: 'security' as const,
                        action: exists ? 'Unblocked Customer' : 'Blocked Customer',
                        detail: phone,
                        actor: panelAccess.identifier,
                        timestampIso: new Date().toISOString(),
                      },
                      ...prev.activityLogs,
                    ].slice(0, 120),
                  }));
                  onNotify(exists ? `Unblocked ${phone}` : `Blocked ${phone}`);
                }}
                onSoftDeleteCustomer={(phone) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    deletedCustomerPhones: Array.from(new Set([...prev.deletedCustomerPhones, phone])),
                  }))
                }
                onSaveFraudSettings={(patch) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    extendedSettings: { ...prev.extendedSettings, ...patch },
                  }))
                }
                onNotify={onNotify}
              />
            )}

            {section === 'courier' && canAccessAdminSection(panelAccess, 'courier') && (
              <AdminCourierSection
                lang={lang}
                orders={orders}
                accounts={erpState.courierAccounts}
                bookings={erpState.courierBookings}
                preselectedOrderId={courierPreselectOrderId}
                onClearPreselectedOrder={() => setCourierPreselectOrderId(null)}
                onAddBooking={handleAddCourierBooking}
                onUpdateBookingStatus={(bookingId, status) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    courierBookings: prev.courierBookings.map((b) =>
                      b.id === bookingId
                        ? { ...b, status, updatedAtIso: new Date().toISOString() }
                        : b
                    ),
                  }))
                }
                onSaveAccounts={(courierAccounts) =>
                  onUpdateErpState((prev) => ({ ...prev, courierAccounts }))
                }
                onNotify={onNotify}
              />
            )}

            {section === 'products' && canAccessAdminSection(panelAccess, 'products') && (
              <AdminInventorySection
                lang={lang}
                products={products}
                categories={categories}
                orders={orders}
                stockHistory={erpState.stockHistory}
                settings={settings}
                onAddProduct={() => {
                  setEditingProduct(null);
                  setProductModalOpen(true);
                }}
                onEditProduct={(p) => {
                  setEditingProduct(p);
                  setProductModalOpen(true);
                }}
                onDeleteProduct={onDeleteProduct}
                onQuickStockDelta={handleQuickStockDelta}
                onToggleFlashSale={handleToggleFlashSale}
                onCreateCategory={onCreateCategory}
                onUpdateCategory={onUpdateCategory}
                onDeleteCategory={onDeleteCategory}
                onNotify={onNotify}
              />
            )}

            {section === 'reviews' && canAccessAdminSection(panelAccess, 'reviews') && (
              <AdminReviewsSection
                lang={lang}
                reviews={erpState.reviews}
                onUpdateStatus={(reviewId, status) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    reviews: prev.reviews.map((r) => (r.id === reviewId ? { ...r, status } : r)),
                  }))
                }
                onReplyReview={(reviewId, adminReply) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    reviews: prev.reviews.map((r) =>
                      r.id === reviewId
                        ? { ...r, adminReply, repliedAtIso: new Date().toISOString() }
                        : r
                    ),
                  }))
                }
                onDeleteReview={(reviewId) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    reviews: prev.reviews.filter((r) => r.id !== reviewId),
                  }))
                }
              />
            )}

            {section === 'marketing' && canAccessAdminSection(panelAccess, 'marketing') && (
              <AdminMarketingSection
                lang={lang}
                products={products}
                coupons={erpState.coupons}
                landingPages={erpState.landingPages}
                searchLogs={erpState.searchLogs}
                settings={settings}
                onSaveCoupons={(coupons) => onUpdateErpState((prev) => ({ ...prev, coupons }))}
                onSaveLandingPages={(landingPages) =>
                  onUpdateErpState((prev) => ({ ...prev, landingPages }))
                }
                onSaveTrackingSettings={async (patch) => {
                  await onSaveSettings({ ...settings, ...patch });
                }}
                onSaveCustomKeywords={(customSearchKeywords) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    extendedSettings: { ...prev.extendedSettings, customSearchKeywords },
                  }))
                }
                onNotify={onNotify}
              />
            )}

            {section === 'content' &&
              isValidSuperAdmin &&
              canAccessAdminSection(panelAccess, 'content') && (
                <AdminContentSettingsSection
                  lang={lang}
                  cmsPages={erpState.cmsPages}
                  banners={banners}
                  categories={categories}
                  settings={settings}
                  onSaveCmsPages={(cmsPages) => onUpdateErpState((prev) => ({ ...prev, cmsPages }))}
                  onSaveGeneralSettings={onSaveSettings}
                  onCreateBanner={onCreateBanner}
                  onUpdateBanner={onUpdateBanner}
                  onDeleteBanner={onDeleteBanner}
                  onReorderBanners={onReorderBanners}
                  onNotify={onNotify}
                />
              )}

            {section === 'finance' && canAccessAdminSection(panelAccess, 'finance') && (
              <AdminFinanceSection
                lang={lang}
                orders={orders}
                products={products}
                metrics={metrics}
                expenses={expenses}
                splitScope={splitScope}
                onChangeSplitScope={setSplitScope}
                deductDeliveryCost={deductDeliveryCost}
                onChangeDeductDeliveryCost={setDeductDeliveryCost}
                onAddExpense={onAddExpense}
                onDeleteExpense={onDeleteExpense}
              />
            )}

            {section === 'sms' &&
              isValidSuperAdmin &&
              canAccessAdminSection(panelAccess, 'sms') && (
                <AdminSmsSection
                  lang={lang}
                  templates={erpState.smsTemplates}
                  smsLogs={erpState.smsLogs}
                  storeName={settings.storeNameEn || 'Ashol Product Shop'}
                  onSaveTemplates={(smsTemplates) =>
                    onUpdateErpState((prev) => ({ ...prev, smsTemplates }))
                  }
                  onSendTestSms={(log) =>
                    onUpdateErpState((prev) => ({
                      ...prev,
                      smsLogs: [log, ...prev.smsLogs].slice(0, 150),
                    }))
                  }
                  onNotify={onNotify}
                />
              )}

            {section === 'seo' &&
              isValidSuperAdmin &&
              canAccessAdminSection(panelAccess, 'seo') && (
                <AdminSeoSection
                  lang={lang}
                  settings={settings}
                  productsCount={products.length}
                  categoriesCount={categories.length}
                  onSaveSettings={onSaveSettings}
                />
              )}

            {(section === 'system' || section === 'help') && (
              <AdminSystemSection
                key={section}
                lang={lang}
                initialSubTab={section === 'help' ? 'help' : 'trash'}
                isSuperAdmin={isValidSuperAdmin}
                deletedOrders={deletedOrders}
                deletedCustomerPhones={erpState.deletedCustomerPhones}
                customStatuses={settings.customOrderStatuses || []}
                moderators={moderators}
                activityLogs={erpState.activityLogs}
                erpState={erpState}
                onRestoreOrder={onRestoreOrder}
                onPermanentlyDeleteOrder={onPermanentlyDeleteOrder}
                onRestoreCustomerPhone={(phone) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    deletedCustomerPhones: prev.deletedCustomerPhones.filter((p) => p !== phone),
                  }))
                }
                onPermanentlyDeleteCustomerPhone={(phone) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    deletedCustomerPhones: prev.deletedCustomerPhones.filter((p) => p !== phone),
                  }))
                }
                onSaveCustomStatuses={(customOrderStatuses) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    extendedSettings: { ...prev.extendedSettings, customOrderStatuses },
                  }))
                }
                onRestoreBackup={(data) =>
                  onUpdateErpState((prev) => ({
                    ...prev,
                    ...data,
                    extendedSettings: {
                      ...prev.extendedSettings,
                      ...(data.extendedSettings || {}),
                    },
                  }))
                }
                onCreateModerator={onCreateModerator}
                onUpdateModerator={onUpdateModerator}
                onDeleteModerator={onDeleteModerator}
                onNotify={onNotify}
              />
            )}
          </div>
        </div>
      </div>

      {canAccessAdminSection(panelAccess, 'products') && (
        <AdminProductModal
          open={productModalOpen}
          editingProduct={editingProduct}
          categories={categories}
          lang={lang}
          t={t}
          saving={productSaving}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={handleProductModalSave}
          onQuickCreateCategory={onCreateCategory}
        />
      )}

      {canAccessAdminSection(panelAccess, 'orders') && (
        <>
          <AdminManualOrderModal
            open={manualOrderOpen}
            lang={lang}
            products={products}
            settings={settings}
            onClose={() => setManualOrderOpen(false)}
            onCreateManualOrder={onCreateManualOrder}
          />

          <AdminParcelSlipModal
            order={parcelSlipOrder}
            lang={lang}
            t={t}
            onClose={() => setParcelSlipOrder(null)}
          />
        </>
      )}
    </section>
  );
}
