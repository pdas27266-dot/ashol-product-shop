import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Globe,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminExpense,
  AdminModerator,
  AdminProductFormInput,
  AdminSectionId,
  DeliveryZone,
  ExpenseCategory,
  HeroBannerSlide,
  Language,
  ModeratorPermissions,
  OrderRecord,
  OrderStatus,
  PanelAccessProfile,
  Product,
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
import { AdminInventorySection } from './admin/AdminInventorySection';
import { AdminBannersSection } from './admin/AdminBannersSection';
import { AdminFinanceSection } from './admin/AdminFinanceSection';
import { AdminSeoSection } from './admin/AdminSeoSection';
import { AdminModeratorsSection } from './admin/AdminModeratorsSection';

interface AdminDashboardProps {
  panelAccess: PanelAccessProfile;
  lang: Language;
  t: StoreTranslations;
  products: Product[];
  categories: StoreCategory[];
  banners: HeroBannerSlide[];
  orders: OrderRecord[];
  expenses: AdminExpense[];
  moderators: AdminModerator[];
  settings: StoreSettings;
  loading: boolean;
  onToggleLanguage: (next: Language) => void;
  onRefresh: () => Promise<void>;
  onSaveSettings: (next: StoreSettings) => Promise<void>;
  onCreateProduct: (input: AdminProductFormInput) => Promise<void>;
  onUpdateProduct: (productId: string, input: AdminProductFormInput) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onCreateCategory: (payload: { nameEn: string; nameBn: string }) => Promise<StoreCategory>;
  onUpdateCategory: (
    categoryId: string,
    payload: { nameEn: string; nameBn: string }
  ) => Promise<StoreCategory>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onCreateBanner: (payload: AdminBannerFormPayload) => Promise<void>;
  onUpdateBanner: (bannerId: string, payload: AdminBannerFormPayload) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onReorderBanners: (bannerIds: string[]) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onBulkUpdateOrderStatus: (orderIds: string[], status: OrderStatus) => Promise<void>;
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

const DEFAULT_PANEL_SETTINGS: StoreSettings = {
  announcementEn: 'Authentic Cosmetics · Cash on Delivery · Brahmanbaria ৳70 · Outside ৳120',
  announcementBn: '১০০% আসল কসমেটিক্স · ক্যাশ অন ডেলিভারি · ব্রাহ্মণবাড়িয়া ৳৭০ · বাইরে ৳১২০',
  brahmanbariaDeliveryFee: 70,
  outsideDeliveryFee: 120,
  whatsappNumber: '01789631882',
  lowStockThreshold: 10,
};

const NAV_ITEMS: {
  id: AdminSectionId;
  en: string;
  bn: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', en: 'Overview', bn: 'ওভারভিউ', icon: LayoutDashboard },
  { id: 'orders', en: 'Orders & Dispatch', bn: 'অর্ডার ও ডিসপ্যাচ', icon: ShoppingBag },
  { id: 'products', en: 'Products & Categories', bn: 'প্রোডাক্ট ও ক্যাটাগরি', icon: Package },
  { id: 'banners', en: 'Hero Banners', bn: 'হিরো ব্যানার', icon: ImageIcon },
  { id: 'finance', en: 'Profit & Expenses', bn: 'লাভ ও খরচ', icon: Calculator },
  { id: 'seo', en: 'SEO & Google', bn: 'SEO ও Google', icon: Globe },
  { id: 'moderators', en: 'Moderators', bn: 'মডারেটর ও টিম', icon: Users },
];

export function AdminDashboard({
  panelAccess,
  lang,
  t,
  products,
  categories,
  banners,
  orders,
  expenses,
  moderators,
  settings,
  loading,
  onToggleLanguage,
  onRefresh,
  onSaveSettings,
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
  // Defense-in-depth strict RBAC guard — never render panel DOM without valid access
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

  // Enforce allowed section whenever permissions change live
  useEffect(() => {
    if (!canAccessAdminSection(panelAccess, section)) {
      setSection(getDefaultAdminSection(panelAccess));
    }
  }, [panelAccess, section]);

  // Profit calculator configuration
  const [splitScope, setSplitScope] = useState<'active' | 'delivered'>('active');
  const [deductDeliveryCost, setDeductDeliveryCost] = useState(false);

  // Modals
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
  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= DEFAULT_PANEL_SETTINGS.lowStockThreshold).length,
    [products]
  );
  const activeBannersCount = useMemo(
    () => banners.filter((b) => b.active).length,
    [banners]
  );
  const activeModeratorsCount = useMemo(
    () => moderators.filter((m) => m.active).length,
    [moderators]
  );

  const currentNav =
    allowedNavItems.find((item) => item.id === section) || allowedNavItems[0] || NAV_ITEMS[0];

  const handleQuickStockDelta = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, Math.min(10000, product.stock + delta));
    await onUpdateProduct(product.id, {
      id: product.id,
      nameEn: product.name.en,
      nameBn: product.name.bn,
      category: product.category,
      packEn: product.packInfo.en,
      packBn: product.packInfo.bn,
      buyPrice: product.buyPrice ?? Math.round(product.price * 0.62),
      price: product.price,
      originalPrice: product.originalPrice,
      stock: nextStock,
      isFlashSale: product.isFlashSale,
      imageUrl: product.imageUrl || '',
      skinTypeEn: product.skinType.en,
      skinTypeBn: product.skinType.bn,
      usageGuideEn: product.usageGuide.en,
      usageGuideBn: product.usageGuide.bn,
    });
  };

  const handleToggleFlashSale = async (product: Product) => {
    await onUpdateProduct(product.id, {
      id: product.id,
      nameEn: product.name.en,
      nameBn: product.name.bn,
      category: product.category,
      packEn: product.packInfo.en,
      packBn: product.packInfo.bn,
      buyPrice: product.buyPrice ?? Math.round(product.price * 0.62),
      price: product.price,
      originalPrice: product.originalPrice,
      stock: product.stock,
      isFlashSale: !product.isFlashSale,
      imageUrl: product.imageUrl || '',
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
    if (!canAccessAdminSection(panelAccess, id)) return;
    setSection(id);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#111827] text-white w-64">
      {/* Brand Lockup */}
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={BRAND_LOGO_URL}
            alt="Ashol Product Shop"
            className="w-9 h-9 rounded-full bg-white object-contain border border-white/20 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-extrabold tracking-tight truncate">
              Ashol Product <span className="text-[#F97316]">Shop</span>
            </p>
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
              {isValidSuperAdmin
                ? lang === 'bn'
                  ? 'অ্যাডমিন কনসোল'
                  : 'Admin Console'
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

      {/* Role-Filtered Navigation Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Panel Navigation">
        {allowedNavItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          const badgeCount =
            item.id === 'orders'
              ? pendingCount
              : item.id === 'products'
                ? lowStockCount
                : item.id === 'banners'
                  ? activeBannersCount
                  : item.id === 'moderators'
                    ? activeModeratorsCount
                    : 0;

          return (
            <button
              key={item.id}
              type="button"
              data-testid={`admin-nav-${item.id}`}
              onClick={() => handleSelectNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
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

      {/* Verified Identity & Sign Out Footer */}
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
      {/* Print-Hidden Workspace Chrome */}
      <div className="flex flex-1 min-w-0 print:hidden">
        {/* Desktop Persistent 256px Left Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
          {SidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar Drawer */}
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

        {/* Main Workspace Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Breadcrumb & Controls Header */}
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
              {/* Bilingual EN / বাংলা Switch */}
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

          {/* Main Section Canvas */}
          <div className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            {section === 'overview' && (
              <AdminOverviewSection
                lang={lang}
                orders={orders}
                products={products}
                metrics={metrics}
                settings={DEFAULT_PANEL_SETTINGS}
                permissions={panelAccess.permissions}
                onNavigateSection={handleSelectNav}
                onQuickRestock={handleQuickStockDelta}
                onOpenManualOrder={() => setManualOrderOpen(true)}
              />
            )}

            {section === 'orders' && canAccessAdminSection(panelAccess, 'orders') && (
              <AdminOrdersSection
                lang={lang}
                orders={orders}
                initialSearchQuery=""
                onClearInitialSearch={() => undefined}
                onUpdateOrderStatus={onUpdateOrderStatus}
                onBulkUpdateStatus={onBulkUpdateOrderStatus}
                onOpenManualOrder={() => setManualOrderOpen(true)}
                onOpenParcelSlip={(order) => setParcelSlipOrder(order)}
                onNotify={onNotify}
              />
            )}

            {section === 'products' && canAccessAdminSection(panelAccess, 'products') && (
              <AdminInventorySection
                lang={lang}
                products={products}
                categories={categories}
                settings={DEFAULT_PANEL_SETTINGS}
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

            {section === 'banners' && canAccessAdminSection(panelAccess, 'banners') && (
              <AdminBannersSection
                lang={lang}
                banners={banners}
                categories={categories}
                onCreateBanner={onCreateBanner}
                onUpdateBanner={onUpdateBanner}
                onDeleteBanner={onDeleteBanner}
                onReorderBanners={onReorderBanners}
              />
            )}

            {section === 'finance' && canAccessAdminSection(panelAccess, 'finance') && (
              <AdminFinanceSection
                lang={lang}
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

            {section === 'seo' &&
              isValidSuperAdmin &&
              canAccessAdminSection(panelAccess, 'seo') && (
                <AdminSeoSection
                  lang={lang}
                  settings={settings || DEFAULT_PANEL_SETTINGS}
                  productsCount={products.length}
                  categoriesCount={categories.length}
                  onSaveSettings={onSaveSettings}
                />
              )}

            {section === 'moderators' &&
              isValidSuperAdmin &&
              canAccessAdminSection(panelAccess, 'moderators') && (
                <AdminModeratorsSection
                  lang={lang}
                  moderators={moderators}
                  onCreateModerator={onCreateModerator}
                  onUpdateModerator={onUpdateModerator}
                  onDeleteModerator={onDeleteModerator}
                />
              )}
          </div>
        </div>
      </div>

      {/* Modals (Parcel Slip stays OUTSIDE print:hidden so Courier Slip prints cleanly!) */}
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
            settings={DEFAULT_PANEL_SETTINGS}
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
