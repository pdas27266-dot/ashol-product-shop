import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CheckCircle2, RotateCcw, SearchX, ShieldAlert, X } from 'lucide-react';
import { DEFAULT_CATEGORIES, DEFAULT_HERO_BANNERS, PRODUCTS } from './data/products';
import { TRANSLATIONS } from './data/translations';
import type {
  ActiveTab,
  AdminExpense,
  AdminModerator,
  AdminProductFormInput,
  CartItem,
  CategoryId,
  CheckoutFormInput,
  CmsPageRecord,
  CustomerReview,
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
  PasswordAccountSession,
  Product,
  PublicStoreSettings,
  StockMovementEntry,
  StoreCategory,
  StoreSettings,
  UserProfileData,
} from './types/store';
import {
  calculateOrderTotals,
  generateOrderId,
  getCategoryDisplayName,
  normalizeBangladeshPhone,
  resolveCartLines,
} from './utils/commerce';
import {
  buildSearchSuggestions,
  computeStockTransitionMultiplier,
  evaluateOrderFraudProtection,
  mapOrderStatusToSmsEvent,
  renderSmsTemplate,
  smartSearchProducts,
  type SearchSuggestionItem,
} from './utils/erpEngine';
import {
  fetchServerErpState,
  mergeWithDefaultErpState,
  pushPublicErpEvent,
  pushServerErpState,
  readLocalErpState,
  writeLocalErpState,
} from './utils/erpStore';
import {
  ensureGtmLoaded,
  pushDataLayerAddToCart,
  pushDataLayerPurchase,
  pushDataLayerViewContent,
  trackInitiateCheckout,
} from './utils/marketingPixels';
import {
  AUTHORIZED_ADMIN_EMAIL,
  FULL_ADMIN_PERMISSIONS,
  isAdminRouteUrl,
  isAuthorizedAdminEmail,
  isAuthorizedAdminSession,
} from './utils/admin';
import {
  addExpenseToFirestore,
  auth,
  cancelOrderInFirestore,
  createManualOrderInFirestore,
  createModeratorInFirestore,
  createOrderInFirestore,
  deleteBannerFromFirestore,
  deleteCategoryFromFirestore,
  deleteExpenseFromFirestore,
  deleteModeratorFromFirestore,
  deleteProductFromFirestore,
  ensureBannersSeededInFirestore,
  ensureCategoriesSeededInFirestore,
  ensureProductsSeededInFirestore,
  fetchAdminProductsFromFirestore,
  fetchAllOrdersForAdmin,
  fetchExpensesFromFirestore,
  fetchModeratorsFromFirestore,
  fetchMyModeratorAccessFromFirestore,
  fetchOrCreateUserProfile,
  fetchPublicSettingsFromFirestore,
  fetchStorefrontBannersFromFirestore,
  fetchStorefrontCategoriesFromFirestore,
  fetchStorefrontProductsFromFirestore,
  fetchUserOrders,
  loginWithFirebasePassword,
  lookupOrderInFirestore,
  registerWithFirebasePassword,
  saveAdminSettingsToFirestore,
  saveBannerToFirestore,
  saveCategoryToFirestore,
  saveUserDeliveryProfile,
  signInWithGooglePopup,
  signOutUser,
  syncProductToFirestore,
  syncWishlistToProfile,
  updateModeratorInFirestore,
  updateOrderStatusInFirestore,
} from './firebase';
import {
  type AdminBannerFormPayload,
  bulkUpdateAdminOrderStatus,
  cancelPasswordOrder,
  createAdminBanner,
  createAdminCategory,
  createAdminExpense,
  createAdminManualOrder,
  createAdminModerator,
  createAdminProduct,
  createPasswordOrder,
  deleteAdminBanner,
  deleteAdminCategory,
  deleteAdminExpense,
  deleteAdminModerator,
  deleteAdminProduct,
  fetchAdminBanners,
  fetchAdminCategories,
  fetchAdminExpenses,
  fetchAdminModerators,
  fetchAdminOrders,
  fetchAdminProducts,
  fetchAdminSettings,
  fetchPanelAccess,
  fetchPublicStoreSettings,
  fetchStorefrontBanners,
  fetchStorefrontCategories,
  fetchStorefrontProducts,
  loginPasswordAccount,
  recordStorefrontOrder,
  registerPasswordAccount,
  reorderAdminBanners,
  updateAdminBanner,
  updateAdminCategory,
  updateAdminModerator,
  updateAdminOrderStatus,
  updateAdminProduct,
  updateAdminSettings,
  updatePasswordProfile,
} from './utils/authApi';
import {
  DEFAULT_SEO_DESC_BN,
  DEFAULT_SEO_DESC_EN,
  DEFAULT_SEO_KEYWORDS,
  DEFAULT_SEO_TITLE_BN,
  DEFAULT_SEO_TITLE_EN,
  applyClientSeo,
  buildCategorySeoMeta,
  buildHomeSeoMeta,
  buildProductJsonLd,
  buildProductSeoMeta,
  buildStoreJsonLd,
} from './utils/seo';
import {
  ensureAnalyticsLoaded,
  trackAddToCart,
  trackOrderPlaced,
  trackViewProduct,
} from './utils/tracking';
import { AnnouncementBar } from './components/AnnouncementBar';
import { AuthModal, type AuthModalMode } from './components/AuthModal';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { FlashSaleCountdown } from './components/FlashSaleCountdown';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import {
  CartCheckoutDrawer,
  type CheckoutSubmissionPayload,
} from './components/CartCheckoutDrawer';
import { OrderReceiptModal } from './components/OrderReceiptModal';
import { OrderTrackingModal } from './components/OrderTrackingModal';
import { WishlistDrawer } from './components/WishlistDrawer';
import { MenuDrawer } from './components/MenuDrawer';
import { AccountView } from './components/AccountView';
import { AdminDashboard } from './components/AdminDashboard';
import { CategoriesView } from './components/CategoriesView';
import { StoreFaqSection } from './components/StoreFaqSection';
import { Footer } from './components/Footer';
import { BottomNav } from './components/BottomNav';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { CmsPageModal } from './components/CmsPageModal';
import { LandingPageView } from './components/LandingPageView';

const DEFAULT_PUBLIC_SETTINGS: PublicStoreSettings = {
  announcementEn: 'Authentic Cosmetics · Cash on Delivery · Brahmanbaria ৳70 · Outside ৳120',
  announcementBn: '১০০% আসল কসমেটিক্স · ক্যাশ অন ডেলিভারি · ব্রাহ্মণবাড়িয়া ৳৭০ · বাইরে ৳১২০',
  brahmanbariaDeliveryFee: 70,
  outsideDeliveryFee: 120,
  whatsappNumber: '01789631882',
  seoTitleEn: DEFAULT_SEO_TITLE_EN,
  seoTitleBn: DEFAULT_SEO_TITLE_BN,
  seoDescriptionEn: DEFAULT_SEO_DESC_EN,
  seoDescriptionBn: DEFAULT_SEO_DESC_BN,
  seoKeywords: DEFAULT_SEO_KEYWORDS,
  googleSiteVerification: '',
  googleAnalyticsId: '',
  facebookPixelId: '',
};

const DEFAULT_ADMIN_SETTINGS: StoreSettings = {
  ...DEFAULT_PUBLIC_SETTINGS,
  lowStockThreshold: 10,
};

function stripProductCost(product: Product): Product {
  const { buyPrice: _omitted, ...publicProduct } = product;
  return publicProduct;
}

const STORAGE_KEYS = {
  lang: 'ashol_shop_lang_v1',
  cart: 'ashol_shop_cart_v1',
  wishlist: 'ashol_shop_wishlist_v1',
  localOrders: 'ashol_shop_orders_v1',
};

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Language & top banner
  const [lang, setLang] = useState<Language>(() => {
    const saved = window.localStorage.getItem(STORAGE_KEYS.lang);
    return saved === 'bn' ? 'bn' : 'en';
  });
  const [showAnnouncement, setShowAnnouncement] = useState(true);

  // Navigation & filtering
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Live storefront product catalog, categories & hero banners
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [categories, setCategories] = useState<StoreCategory[]>(DEFAULT_CATEGORIES);
  const [banners, setBanners] = useState<HeroBannerSlide[]>(DEFAULT_HERO_BANNERS);

  // Store state (persisted locally + synced to Firestore when signed in)
  const [cart, setCart] = useState<CartItem[]>(() => readStorageJson(STORAGE_KEYS.cart, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStorageJson(STORAGE_KEYS.wishlist, [])
  );
  const [localOrders, setLocalOrders] = useState<OrderRecord[]>(() =>
    readStorageJson(STORAGE_KEYS.localOrders, [])
  );
  const [cloudOrders, setCloudOrders] = useState<OrderRecord[]>([]);

  // Firebase Google Auth & Password Auth state (Bearer token kept strictly in memory)
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [passwordSession, setPasswordSession] = useState<PasswordAccountSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Public storefront settings (live announcement bar + delivery fees)
  const [publicSettings, setPublicSettings] =
    useState<PublicStoreSettings>(DEFAULT_PUBLIC_SETTINGS);

  // Role-Protected Admin & Moderator state (never populated for regular customers; wiped on logout)
  const [googleModeratorAccess, setGoogleModeratorAccess] = useState<PanelAccessProfile | null>(
    null
  );
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminBanners, setAdminBanners] = useState<HeroBannerSlide[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [adminExpenses, setAdminExpenses] = useState<AdminExpense[]>([]);
  const [adminModerators, setAdminModerators] = useState<AdminModerator[]>([]);
  const [adminSettings, setAdminSettings] = useState<StoreSettings>(DEFAULT_ADMIN_SETTINGS);
  const [adminLoading, setAdminLoading] = useState(false);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState<string | null>(null);
  const deepLinkAppliedRef = useRef(false);

  // Overlays & modals
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [trackingInitialId, setTrackingInitialId] = useState('');
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);

  // Unified 23-Module ERP State (persisted locally + synced to backend /api/erp/state)
  const [erpState, setErpState] = useState<ErpStateBundle>(() => readLocalErpState());
  const [activeCmsPage, setActiveCmsPage] = useState<CmsPageRecord | null>(null);
  const [activeLandingSlug, setActiveLandingSlug] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('page')?.trim().toLowerCase() || null;
  });
  const [checkoutFraudError, setCheckoutFraudError] = useState<string | null>(null);
  const erpSyncTimerRef = useRef<number | null>(null);
  const lastLoggedSearchRef = useRef<string>('');
  const trackedLandingSlugRef = useRef<string | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const catalogSectionRef = useRef<HTMLElement | null>(null);

  const t = TRANSLATIONS[lang];

  // Strictly authorized Super Admin check (pdas27266@gmail.com verified ONLY)
  const isAdmin = useMemo(
    () => isAuthorizedAdminSession({ firebaseUser: user, passwordSession }),
    [user, passwordSession]
  );

  // Unified role-protected panel access (Super Admin OR Active Moderator; null for regular customers)
  const panelAccess: PanelAccessProfile | null = useMemo(() => {
    if (isAdmin) {
      return {
        role: 'super_admin',
        displayName:
          passwordSession?.profile.displayName ||
          user?.displayName ||
          'Ashol Product Shop Admin',
        identifier: AUTHORIZED_ADMIN_EMAIL,
        email: AUTHORIZED_ADMIN_EMAIL,
        permissions: { ...FULL_ADMIN_PERMISSIONS },
      };
    }
    if (passwordSession?.panelAccess?.role === 'moderator') {
      return passwordSession.panelAccess;
    }
    if (googleModeratorAccess?.role === 'moderator') {
      return googleModeratorAccess;
    }
    return null;
  }, [googleModeratorAccess, isAdmin, passwordSession, user]);

  const hasPanelAccess = Boolean(panelAccess);

  // Hydrate live public product catalog, categories, hero banners & settings on mount (Firestore-first for Vercel)
  useEffect(() => {
    let active = true;

    void fetchStorefrontProductsFromFirestore()
      .then((cloudProducts) => {
        if (!active) return;
        if (cloudProducts.length > 0) {
          setProducts(cloudProducts.map(stripProductCost));
          return;
        }
        return fetchStorefrontProducts()
          .then((liveProducts) => {
            if (active && liveProducts.length > 0) {
              setProducts(liveProducts.map(stripProductCost));
            }
          })
          .catch(() => undefined);
      })
      .catch(() => undefined);

    void fetchStorefrontCategoriesFromFirestore()
      .then((cloudCategories) => {
        if (!active) return;
        if (cloudCategories.length > 0) {
          setCategories(cloudCategories);
          return;
        }
        return fetchStorefrontCategories()
          .then((liveCategories) => {
            if (active && liveCategories.length > 0) {
              setCategories(liveCategories);
            }
          })
          .catch(() => undefined);
      })
      .catch(() => undefined);

    void fetchStorefrontBannersFromFirestore()
      .then((cloudBanners) => {
        if (!active) return;
        const activeCloud = cloudBanners.filter((b) => b.active).sort((a, b) => a.order - b.order);
        if (activeCloud.length > 0) {
          setBanners(activeCloud);
          return;
        }
        return fetchStorefrontBanners()
          .then((liveBanners) => {
            if (active && liveBanners.length > 0) {
              setBanners(liveBanners);
            }
          })
          .catch(() => undefined);
      })
      .catch(() => undefined);

    void fetchPublicSettingsFromFirestore()
      .then((cloudSettings) => {
        if (!active) return;
        if (cloudSettings) {
          setPublicSettings({
            ...DEFAULT_PUBLIC_SETTINGS,
            ...cloudSettings,
          });
          return;
        }
        return fetchPublicStoreSettings()
          .then((liveSettings) => {
            if (active && liveSettings) {
              setPublicSettings({ ...DEFAULT_PUBLIC_SETTINGS, ...liveSettings });
            }
          })
          .catch(() => undefined);
      })
      .catch(() => undefined);

    void fetchServerErpState()
      .then((serverErp) => {
        if (!active || !serverErp) return;
        setErpState((prev) => {
          const merged = mergeWithDefaultErpState({
            ...prev,
            ...serverErp,
            extendedSettings: { ...prev.extendedSettings, ...(serverErp.extendedSettings || {}) },
          });
          writeLocalErpState(merged);
          return merged;
        });
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  // Sync HTML lang attribute and localStorage
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // Ignore storage quota errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.localOrders, JSON.stringify(localOrders));
    } catch {
      // Ignore storage quota errors
    }
  }, [localOrders]);

  // Firebase Auth listener + Firestore data hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setCloudOrders([]);
        setGoogleModeratorAccess(null);
        return;
      }

      // Check if this Google user is an invited active moderator (Firestore-first for Vercel, Express fallback)
      if (!isAuthorizedAdminEmail(nextUser.email) && nextUser.emailVerified) {
        try {
          let modAccess = await fetchMyModeratorAccessFromFirestore(nextUser);
          if (!modAccess) {
            const idToken = await nextUser.getIdToken();
            modAccess = await fetchPanelAccess(idToken).catch(() => null);
          }
          setGoogleModeratorAccess(modAccess?.role === 'moderator' ? modAccess : null);
        } catch {
          setGoogleModeratorAccess(null);
        }
      } else {
        setGoogleModeratorAccess(null);
      }

      try {
        const localSavedWishlist = readStorageJson<string[]>(STORAGE_KEYS.wishlist, []);
        const loadedProfile = await fetchOrCreateUserProfile(nextUser, localSavedWishlist);
        setProfile(loadedProfile);

        // Merge local & cloud wishlists
        if (loadedProfile.wishlistIds.length > 0) {
          setWishlistIds((prev) => Array.from(new Set([...prev, ...loadedProfile.wishlistIds])));
        }

        const fetchedOrders = await fetchUserOrders(nextUser.uid);
        setCloudOrders(fetchedOrders);
      } catch (err) {
        console.error('Failed to load user profile/orders:', err);
      }
    });

    return () => unsubscribe();
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const clearAdminMemoryState = useCallback(() => {
    setAdminProducts([]);
    setAdminBanners([]);
    setAdminOrders([]);
    setAdminExpenses([]);
    setAdminModerators([]);
    setAdminLoading(false);
  }, []);

  // Strict route & access protection for /admin and #admin
  const blockUnauthorizedAdminAccess = useCallback(() => {
    clearAdminMemoryState();
    setActiveTab('home');
    if (isAdminRouteUrl(window.location.pathname, window.location.hash)) {
      window.history.replaceState(null, '', '/');
    }
    setAccessDeniedMessage(t.adminAccessDenied);
    showToast(t.adminAccessDenied);
  }, [clearAdminMemoryState, showToast, t.adminAccessDenied]);

  useEffect(() => {
    const enforceRouteGuard = () => {
      if (!isAdminRouteUrl(window.location.pathname, window.location.hash)) {
        return;
      }
      if (hasPanelAccess) {
        setAccessDeniedMessage(null);
        setActiveTab('admin');
        return;
      }
      if (authReady || passwordSession !== null) {
        blockUnauthorizedAdminAccess();
      }
    };

    enforceRouteGuard();
    window.addEventListener('popstate', enforceRouteGuard);
    window.addEventListener('hashchange', enforceRouteGuard);
    return () => {
      window.removeEventListener('popstate', enforceRouteGuard);
      window.removeEventListener('hashchange', enforceRouteGuard);
    };
  }, [authReady, blockUnauthorizedAdminAccess, hasPanelAccess, passwordSession]);

  // Immediately clear and unmount Panel state whenever access is revoked or signed out
  useEffect(() => {
    if (!hasPanelAccess) {
      clearAdminMemoryState();
      setActiveTab((prev) => (prev === 'admin' ? 'home' : prev));
      if (authReady && isAdminRouteUrl(window.location.pathname, window.location.hash)) {
        window.history.replaceState(null, '', '/');
      }
    }
  }, [authReady, clearAdminMemoryState, hasPanelAccess]);

  // Helper to get verified Panel Bearer token (Super Admin or Active Moderator ONLY)
  const getAdminBearerToken = useCallback(async (): Promise<string | null> => {
    if (!hasPanelAccess) return null;
    if (
      passwordSession &&
      ((passwordSession.isAdmin && isAuthorizedAdminEmail(passwordSession.profile.email)) ||
        passwordSession.panelAccess?.role === 'moderator')
    ) {
      return passwordSession.token;
    }
    if (
      user &&
      user.emailVerified &&
      (isAuthorizedAdminEmail(user.email) || googleModeratorAccess?.role === 'moderator')
    ) {
      try {
        return await user.getIdToken();
      } catch {
        return null;
      }
    }
    return null;
  }, [googleModeratorAccess, hasPanelAccess, passwordSession, user]);

  const isFirebasePanelSession = Boolean(user && user.emailVerified && !passwordSession);

  const refreshAdminData = useCallback(async () => {
    if (!hasPanelAccess) return;

    setAdminLoading(true);
    try {
      // Cloud-first path for Vercel & Google-signed-in Owner/Moderators (zero Express dependency)
      if (isFirebasePanelSession && user) {
        const isOwner = isAuthorizedAdminEmail(user.email);
        let liveAccess: PanelAccessProfile | null = null;
        if (isOwner) {
          liveAccess = {
            role: 'super_admin',
            displayName: user.displayName || 'Ashol Product Shop Admin',
            identifier: AUTHORIZED_ADMIN_EMAIL,
            email: AUTHORIZED_ADMIN_EMAIL,
            permissions: { ...FULL_ADMIN_PERMISSIONS },
          };
        } else {
          liveAccess = await fetchMyModeratorAccessFromFirestore(user);
          if (!liveAccess) {
            setGoogleModeratorAccess(null);
            blockUnauthorizedAdminAccess();
            return;
          }
          setGoogleModeratorAccess(liveAccess);
        }

        const canOrders =
          isOwner || liveAccess.permissions.manageOrders || liveAccess.permissions.viewFinance;
        const canProducts = isOwner || liveAccess.permissions.manageProducts;
        const canFinance = isOwner || liveAccess.permissions.viewFinance;

        const [
          cloudProducts,
          cloudCategories,
          cloudBanners,
          cloudOrdersList,
          cloudExpenses,
          cloudModerators,
          cloudSettings,
        ] = await Promise.all([
          fetchAdminProductsFromFirestore().catch(() => [] as Product[]),
          fetchStorefrontCategoriesFromFirestore().catch(() => [] as StoreCategory[]),
          canProducts
            ? fetchStorefrontBannersFromFirestore().catch(() => [] as HeroBannerSlide[])
            : Promise.resolve<HeroBannerSlide[]>([]),
          canOrders
            ? fetchAllOrdersForAdmin().catch(() => [] as OrderRecord[])
            : Promise.resolve<OrderRecord[]>([]),
          canFinance
            ? fetchExpensesFromFirestore().catch(() => [] as AdminExpense[])
            : Promise.resolve<AdminExpense[]>([]),
          isOwner
            ? fetchModeratorsFromFirestore().catch(() => [] as AdminModerator[])
            : Promise.resolve<AdminModerator[]>([]),
          isOwner
            ? fetchPublicSettingsFromFirestore().catch(() => null)
            : Promise.resolve<StoreSettings | null>(null),
        ]);

        const effectiveProducts = cloudProducts.length > 0 ? cloudProducts : PRODUCTS;
        setAdminProducts(effectiveProducts);
        setProducts(effectiveProducts.map(stripProductCost));
        if (cloudCategories.length > 0) {
          setCategories(cloudCategories);
        }
        if (canProducts) {
          const effectiveBanners =
            cloudBanners.length > 0 ? cloudBanners : DEFAULT_HERO_BANNERS;
          setAdminBanners(effectiveBanners);
          const activeLive = effectiveBanners
            .filter((b) => b.active)
            .sort((a, b) => a.order - b.order);
          if (activeLive.length > 0) setBanners(activeLive);
        }
        setAdminOrders(cloudOrdersList);
        setAdminExpenses(cloudExpenses);
        setAdminModerators(cloudModerators);
        if (isOwner && cloudSettings) {
          const mergedSettings: StoreSettings = { ...DEFAULT_ADMIN_SETTINGS, ...cloudSettings };
          setAdminSettings(mergedSettings);
          setPublicSettings({ ...DEFAULT_PUBLIC_SETTINGS, ...cloudSettings });
        }
        return;
      }

      // Local Express password-session fallback (dev mode)
      const token = await getAdminBearerToken();
      if (!token) return;

      const liveAccess = await fetchPanelAccess(token);
      if (!liveAccess) {
        setGoogleModeratorAccess(null);
        setPasswordSession((cur) => (cur ? { ...cur, panelAccess: null, isAdmin: false } : null));
        blockUnauthorizedAdminAccess();
        return;
      }

      if (liveAccess.role === 'moderator' && passwordSession?.panelAccess?.role === 'moderator') {
        setPasswordSession((cur) => (cur ? { ...cur, panelAccess: liveAccess } : null));
      }

      const isOwner =
        liveAccess.role === 'super_admin' && isAuthorizedAdminEmail(liveAccess.email);
      const canOrders =
        isOwner || liveAccess.permissions.manageOrders || liveAccess.permissions.viewFinance;
      const canProducts = isOwner || liveAccess.permissions.manageProducts;
      const canFinance = isOwner || liveAccess.permissions.viewFinance;

      const [
        fetchedProducts,
        fetchedCategories,
        fetchedBanners,
        fetchedServerOrders,
        fetchedExpenses,
        fetchedModerators,
        fetchedSettings,
      ] = await Promise.all([
        fetchAdminProducts(token),
        fetchAdminCategories(token).catch(() => categories),
        canProducts
          ? fetchAdminBanners(token).catch(() => banners)
          : Promise.resolve<HeroBannerSlide[]>([]),
        canOrders ? fetchAdminOrders(token) : Promise.resolve<OrderRecord[]>([]),
        canFinance ? fetchAdminExpenses(token) : Promise.resolve<AdminExpense[]>([]),
        isOwner ? fetchAdminModerators(token) : Promise.resolve<AdminModerator[]>([]),
        isOwner
          ? fetchAdminSettings(token).catch(() => adminSettings)
          : Promise.resolve(adminSettings),
      ]);

      setAdminProducts(fetchedProducts);
      setProducts(fetchedProducts.map(stripProductCost));
      if (fetchedCategories.length > 0) {
        setCategories(fetchedCategories);
      }
      if (canProducts && fetchedBanners.length > 0) {
        setAdminBanners(fetchedBanners);
        const activeLive = fetchedBanners
          .filter((b) => b.active)
          .sort((a, b) => a.order - b.order);
        if (activeLive.length > 0) setBanners(activeLive);
      }
      setAdminOrders(fetchedServerOrders);
      setAdminExpenses(fetchedExpenses);
      setAdminModerators(fetchedModerators);
      if (isOwner && fetchedSettings) {
        setAdminSettings(fetchedSettings);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load panel data.');
    } finally {
      setAdminLoading(false);
    }
  }, [
    adminSettings,
    banners,
    blockUnauthorizedAdminAccess,
    categories,
    getAdminBearerToken,
    hasPanelAccess,
    isFirebasePanelSession,
    passwordSession?.panelAccess?.role,
    showToast,
    user,
  ]);

  useEffect(() => {
    if (hasPanelAccess && activeTab === 'admin') {
      void refreshAdminData();
    }
  }, [activeTab, hasPanelAccess, refreshAdminData]);

  // Open shared ?product=..., ?category=..., or ?q=... deep links automatically
  useEffect(() => {
    if (deepLinkAppliedRef.current || products.length === 0) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get('product')?.trim().toLowerCase();
    const categoryParam = params.get('category')?.trim().toLowerCase();
    const queryParam = params.get('q')?.trim();

    if (productParam) {
      const matched = products.find(
        (p) =>
          p.id.toLowerCase() === productParam ||
          (p.slug && p.slug.toLowerCase() === productParam)
      );
      if (matched) {
        setSelectedProduct(matched);
        deepLinkAppliedRef.current = true;
        return;
      }
    }
    if (categoryParam) {
      const matchedCat = categories.find((c) => c.id.toLowerCase() === categoryParam);
      if (matchedCat) {
        setSelectedCategory(matchedCat.id);
      }
    }
    if (queryParam) {
      setSearchQuery(queryParam.slice(0, 80));
    }
    if (!productParam) {
      deepLinkAppliedRef.current = true;
    }
  }, [categories, products]);

  const prevSelectedProductIdRef = useRef<string | null>(null);

  // Keep shareable URL ?product=<slug> synced when viewing or closing a product
  useEffect(() => {
    if (typeof window === 'undefined' || activeTab === 'admin') return;
    const url = new URL(window.location.href);
    const desired = selectedProduct ? selectedProduct.slug || selectedProduct.id : null;
    const current = url.searchParams.get('product');
    if (desired && current !== desired) {
      url.searchParams.set('product', desired);
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    } else if (!desired && prevSelectedProductIdRef.current && current) {
      url.searchParams.delete('product');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
    prevSelectedProductIdRef.current = selectedProduct ? selectedProduct.id : null;
  }, [activeTab, selectedProduct]);

  // Live dynamic SEO head metadata + Schema.org JSON-LD (protects Admin/Account with noindex)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin;

    if (activeTab === 'admin' || activeTab === 'account') {
      const base = buildHomeSeoMeta(lang, publicSettings, origin);
      applyClientSeo({ ...base, robots: 'noindex, nofollow' }, null, lang);
      return;
    }

    if (selectedProduct) {
      const meta = buildProductSeoMeta(selectedProduct, lang, publicSettings, origin);
      const ld = buildProductJsonLd(origin, lang, selectedProduct, publicSettings);
      applyClientSeo(meta, ld, lang);
      trackViewProduct(selectedProduct);
      return;
    }

    if (selectedCategory !== 'all') {
      const activeCat = categories.find((c) => c.id === selectedCategory);
      if (activeCat) {
        const meta = buildCategorySeoMeta(activeCat, lang, publicSettings, origin);
        const ld = buildStoreJsonLd(origin, lang, publicSettings, products);
        applyClientSeo(meta, ld, lang);
        return;
      }
    }

    const meta = buildHomeSeoMeta(lang, publicSettings, origin);
    const ld = buildStoreJsonLd(origin, lang, publicSettings, products);
    applyClientSeo(meta, ld, lang);
  }, [activeTab, categories, lang, products, publicSettings, selectedCategory, selectedProduct]);

  // Update ERP state helper (localStorage immediate + debounced server sync for admin)
  const updateErpState = useCallback(
    (updater: (prev: ErpStateBundle) => ErpStateBundle) => {
      setErpState((prev) => {
        const next = updater(prev);
        writeLocalErpState(next);
        if (hasPanelAccess) {
          if (erpSyncTimerRef.current) window.clearTimeout(erpSyncTimerRef.current);
          erpSyncTimerRef.current = window.setTimeout(() => {
            void getAdminBearerToken().then((token) => pushServerErpState(next, token));
          }, 500);
        }
        return next;
      });
    },
    [getAdminBearerToken, hasPanelAccess]
  );

  // Merged Settings, Products, Categories & Orders enriched with ERP extras
  const effectivePublicSettings: PublicStoreSettings = useMemo(
    () => ({
      ...publicSettings,
      ...erpState.extendedSettings,
    }),
    [erpState.extendedSettings, publicSettings]
  );

  const effectiveAdminSettings: StoreSettings = useMemo(
    () => ({
      ...adminSettings,
      ...erpState.extendedSettings,
    }),
    [adminSettings, erpState.extendedSettings]
  );

  const mergedProducts = useMemo(
    () =>
      products.map((p) => {
        const extra = erpState.productExtras[p.id];
        return extra ? { ...p, ...extra } : p;
      }),
    [erpState.productExtras, products]
  );

  const mergedAdminProducts = useMemo(() => {
    const base = adminProducts.length > 0 ? adminProducts : products;
    return base.map((p) => {
      const extra = erpState.productExtras[p.id];
      return extra ? { ...p, ...extra } : p;
    });
  }, [adminProducts, erpState.productExtras, products]);

  const mergedCategories = useMemo(
    () =>
      categories.map((c) => {
        const extra = erpState.categoryExtras[c.id];
        return extra ? { ...c, ...extra } : c;
      }),
    [categories, erpState.categoryExtras]
  );

  const mergedAdminOrdersAll = useMemo(() => {
    const map = new Map<string, OrderRecord>();
    for (const o of adminOrders) map.set(o.orderId, o);
    for (const o of localOrders) {
      if (!map.has(o.orderId)) map.set(o.orderId, o);
    }
    return Array.from(map.values())
      .map((o) => {
        const meta = erpState.orderMeta[o.orderId];
        if (!meta) return o;
        return {
          ...o,
          status: meta.statusOverride ?? o.status,
          orderNote: meta.orderNote ?? o.orderNote,
          customerName: meta.customerName ?? o.customerName,
          phone: meta.phone ?? o.phone,
          address: meta.address ?? o.address,
          timeline: meta.timeline ?? o.timeline,
          courierBooking: meta.courierBooking ?? o.courierBooking,
          deletedAtIso: meta.deletedAtIso ?? o.deletedAtIso,
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [adminOrders, erpState.orderMeta, localOrders]);

  const activeAdminOrders = useMemo(
    () => mergedAdminOrdersAll.filter((o) => !o.deletedAtIso),
    [mergedAdminOrdersAll]
  );

  const deletedAdminOrders = useMemo(
    () => mergedAdminOrdersAll.filter((o) => Boolean(o.deletedAtIso)),
    [mergedAdminOrdersAll]
  );

  const activeLandingPage = useMemo(() => {
    if (!activeLandingSlug) return null;
    return (
      erpState.landingPages.find(
        (lp) => lp.published && lp.slug.toLowerCase() === activeLandingSlug
      ) || null
    );
  }, [activeLandingSlug, erpState.landingPages]);

  // Increment campaign landing page views once per slug
  useEffect(() => {
    if (!activeLandingPage || trackedLandingSlugRef.current === activeLandingPage.slug) return;
    trackedLandingSlugRef.current = activeLandingPage.slug;
    setErpState((prev) => {
      const next = {
        ...prev,
        landingPages: prev.landingPages.map((lp) =>
          lp.id === activeLandingPage.id ? { ...lp, views: lp.views + 1 } : lp
        ),
      };
      writeLocalErpState(next);
      return next;
    });
    void pushPublicErpEvent('landing_view', { slug: activeLandingPage.slug });
  }, [activeLandingPage]);

  // Optional strictly-validated GA4 / Meta Pixel / GTM loader (never runs on Admin mode; no-op when blank)
  useEffect(() => {
    ensureAnalyticsLoaded({
      googleAnalyticsId: effectivePublicSettings.googleAnalyticsId,
      facebookPixelId: effectivePublicSettings.facebookPixelId,
      isAdminMode: activeTab === 'admin',
    });
    ensureGtmLoaded(effectivePublicSettings.googleTagManagerId, activeTab === 'admin');
  }, [
    activeTab,
    effectivePublicSettings.facebookPixelId,
    effectivePublicSettings.googleAnalyticsId,
    effectivePublicSettings.googleTagManagerId,
  ]);

  // Push ViewContent to GTM dataLayer when product opens
  useEffect(() => {
    if (selectedProduct && activeTab !== 'admin') {
      pushDataLayerViewContent(selectedProduct);
    }
  }, [activeTab, selectedProduct]);

  // Derived data (uses live merged storefront products)
  const cartLines = useMemo(() => resolveCartLines(cart, mergedProducts), [cart, mergedProducts]);
  const cartCount = useMemo(
    () => cartLines.reduce((sum, item) => sum + item.quantity, 0),
    [cartLines]
  );

  const wishlistProducts = useMemo(
    () => mergedProducts.filter((p) => wishlistIds.includes(p.id) && p.published !== false),
    [mergedProducts, wishlistIds]
  );

  const filteredProducts = useMemo(
    () =>
      smartSearchProducts(
        mergedProducts,
        selectedCategory,
        searchQuery,
        effectiveAdminSettings.customSearchKeywords,
        false
      ),
    [
      effectiveAdminSettings.customSearchKeywords,
      mergedProducts,
      searchQuery,
      selectedCategory,
    ]
  );

  const searchSuggestions: SearchSuggestionItem[] = useMemo(
    () =>
      buildSearchSuggestions(
        mergedProducts,
        searchQuery,
        lang,
        effectiveAdminSettings.customSearchKeywords,
        6
      ),
    [effectiveAdminSettings.customSearchKeywords, lang, mergedProducts, searchQuery]
  );

  // Record smart search analytics (debounced)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2 || q.toLowerCase() === lastLoggedSearchRef.current) return;
    const timer = window.setTimeout(() => {
      lastLoggedSearchRef.current = q.toLowerCase();
      const entry = {
        id: `srch_${Date.now()}`,
        query: q,
        resultsCount: filteredProducts.length,
        lang,
        timestampIso: new Date().toISOString(),
      };
      setErpState((prev) => {
        const next = { ...prev, searchLogs: [entry, ...prev.searchLogs].slice(0, 200) };
        writeLocalErpState(next);
        return next;
      });
      void pushPublicErpEvent('search', entry as unknown as Record<string, unknown>);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [filteredProducts.length, lang, searchQuery]);

  // Unified active profile & merged order history (Google Firestore OR Password server account)
  const activeProfile: UserProfileData | null = passwordSession?.profile ?? profile;
  const isSignedIn = Boolean(passwordSession || user);

  const allOrders = useMemo(() => {
    const map = new Map<string, OrderRecord>();
    for (const o of localOrders) map.set(o.orderId, o);
    const serverOrders = passwordSession ? passwordSession.orders : cloudOrders;
    for (const o of serverOrders) {
      const existingLocal = map.get(o.orderId);
      map.set(o.orderId, {
        ...o,
        items: existingLocal?.items?.length ? existingLocal.items : o.items,
      });
    }
    return Array.from(map.values()).sort((a, b) =>
      b.createdAtIso.localeCompare(a.createdAtIso)
    );
  }, [localOrders, cloudOrders, passwordSession]);

  // Cart & Wishlist handlers (with Size/Color variant support + GTM AddToCart)
  const addToCart = useCallback(
    (
      product: Product,
      qty: number = 1,
      variants?: { selectedSize?: string; selectedColor?: string }
    ) => {
      trackAddToCart(product, qty);
      pushDataLayerAddToCart(product, qty);
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        if (existing) {
          return prev.map((item) =>
            item.productId === product.id
              ? {
                  ...item,
                  quantity: Math.min(product.stock, item.quantity + qty),
                  selectedSize: variants?.selectedSize ?? item.selectedSize,
                  selectedColor: variants?.selectedColor ?? item.selectedColor,
                }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            quantity: Math.min(product.stock, qty),
            selectedSize: variants?.selectedSize,
            selectedColor: variants?.selectedColor,
          },
        ];
      });
      showToast(`${t.addedToCartToast}: ${product.name[lang]}`);
    },
    [lang, showToast, t.addedToCartToast]
  );

  const updateCartQty = useCallback((productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, quantity: nextQty } : item))
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const handleOrderNow = useCallback(
    (
      product: Product,
      qty: number = 1,
      variants?: { selectedSize?: string; selectedColor?: string }
    ) => {
      trackAddToCart(product, qty);
      pushDataLayerAddToCart(product, qty);
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        if (existing) {
          return prev.map((item) =>
            item.productId === product.id
              ? {
                  ...item,
                  quantity: Math.min(product.stock, existing.quantity + qty),
                  selectedSize: variants?.selectedSize ?? item.selectedSize,
                  selectedColor: variants?.selectedColor ?? item.selectedColor,
                }
              : item
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            quantity: Math.min(product.stock, qty),
            selectedSize: variants?.selectedSize,
            selectedColor: variants?.selectedColor,
          },
        ];
      });
      setSelectedProduct(null);
      setCheckoutFraudError(null);
      setCartOpen(true);
      trackInitiateCheckout(
        [
          {
            product,
            quantity: qty,
            lineTotal: product.price * qty,
            selectedSize: variants?.selectedSize,
            selectedColor: variants?.selectedColor,
          },
        ],
        product.price * qty
      );
    },
    []
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast(exists ? t.wishlistRemovedToast : t.wishlistAddedToast);
        if (user) {
          void syncWishlistToProfile(user.uid, next).catch((err) =>
            console.error('Wishlist sync failed:', err)
          );
        } else if (passwordSession) {
          void updatePasswordProfile(passwordSession.token, { wishlistIds: next })
            .then((updated) =>
              setPasswordSession((cur) => (cur ? { ...cur, profile: updated } : null))
            )
            .catch((err) => console.error('Wishlist sync failed:', err));
        }
        return next;
      });
    },
    [passwordSession, showToast, t.wishlistAddedToast, t.wishlistRemovedToast, user]
  );

  // Capture abandoned / incomplete checkout leads
  const handleCaptureIncompleteOrder = useCallback(
    (draft: {
      customerName: string;
      phone: string;
      district?: string;
      thana?: string;
      address?: string;
      deliveryZone: DeliveryZone;
      subtotal: number;
      deliveryCharge: number;
      total: number;
      lines: ReturnType<typeof resolveCartLines>;
    }) => {
      const normPhone = normalizeBangladeshPhone(draft.phone);
      const now = new Date().toISOString();
      const record: IncompleteOrder = {
        id: `inc_${normPhone}`,
        customerName: draft.customerName,
        phone: normPhone,
        district: draft.district,
        thana: draft.thana,
        address: draft.address,
        deliveryZone: draft.deliveryZone,
        items: draft.lines.map(({ product, quantity, lineTotal, selectedSize, selectedColor }) => ({
          productId: product.id,
          nameEn: product.name.en,
          nameBn: product.name.bn,
          packEn: product.packInfo.en,
          packBn: product.packInfo.bn,
          unitPrice: product.price,
          quantity,
          lineTotal,
          selectedSize,
          selectedColor,
        })),
        subtotal: draft.subtotal,
        deliveryCharge: draft.deliveryCharge,
        total: draft.total,
        contacted: false,
        followUpNote: '',
        createdAtIso: now,
        updatedAtIso: now,
      };

      setErpState((prev) => {
        const existing = prev.incompleteOrders.find((i) => i.phone === normPhone && !i.convertedOrderId);
        const updatedList = existing
          ? prev.incompleteOrders.map((i) =>
              i.id === existing.id
                ? { ...record, id: existing.id, contacted: existing.contacted, followUpNote: existing.followUpNote, createdAtIso: existing.createdAtIso }
                : i
            )
          : [record, ...prev.incompleteOrders].slice(0, 100);
        const next = { ...prev, incompleteOrders: updatedList };
        writeLocalErpState(next);
        return next;
      });
      void pushPublicErpEvent('incomplete', record as unknown as Record<string, unknown>);
    },
    []
  );

  // Customer product review submission
  const handleSubmitCustomerReview = useCallback(
    (payload: {
      productId: string;
      productName: string;
      customerName: string;
      phone?: string;
      rating: number;
      comment: string;
    }) => {
      const normPhone = payload.phone ? normalizeBangladeshPhone(payload.phone) : '';
      const verifiedPurchase = Boolean(
        normPhone &&
          allOrders.some(
            (o) =>
              normalizeBangladeshPhone(o.phone) === normPhone &&
              o.items.some((item) => item.productId === payload.productId)
          )
      );
      const now = new Date().toISOString();
      const review: CustomerReview = {
        id: `rev_${Date.now()}`,
        productId: payload.productId,
        productName: payload.productName,
        customerName: payload.customerName,
        phone: normPhone || undefined,
        rating: payload.rating,
        comment: payload.comment,
        verifiedPurchase,
        status: 'approved',
        createdAtIso: now,
      };
      setErpState((prev) => {
        const next: ErpStateBundle = {
          ...prev,
          reviews: [review, ...prev.reviews].slice(0, 300),
          notifications: [
            {
              id: `notif_${Date.now()}`,
              kind: 'new_review' as const,
              title: `New ${review.rating}★ Review`,
              detail: `${review.customerName} reviewed ${review.productName}`,
              read: false,
              timestampIso: now,
              targetSection: 'reviews' as const,
            },
            ...prev.notifications,
          ].slice(0, 50),
        };
        writeLocalErpState(next);
        return next;
      });
      void pushPublicErpEvent('review', review as unknown as Record<string, unknown>);
      showToast(
        lang === 'bn'
          ? 'আপনার রিভিউয়ের জন্য ধন্যবাদ!'
          : 'Thank you for submitting your review!'
      );
    },
    [allOrders, lang, showToast]
  );

  // COD Order submission (auto delivery fee, coupon discount, tax, fraud guard, auto stock deduction & SMS log)
  const handlePlaceOrder = async (form: CheckoutSubmissionPayload) => {
    if (cartLines.length === 0) return;
    setCheckoutFraudError(null);

    const baseTotals = calculateOrderTotals(cartLines, form.deliveryZone);
    const fraudCheck = evaluateOrderFraudProtection({
      phone: form.phone,
      subtotal: baseTotals.subtotal,
      existingOrders: [...activeAdminOrders, ...localOrders],
      blockedPhones: effectiveAdminSettings.blockedPhones,
      hourlyOrderLimit: effectiveAdminSettings.hourlyOrderLimit,
      duplicateWindowMinutes: effectiveAdminSettings.duplicateWindowMinutes,
    });
    if (!fraudCheck.allowed) {
      setCheckoutFraudError(lang === 'bn' ? fraudCheck.messageBn || 'Order blocked.' : fraudCheck.messageEn || 'Order blocked.');
      return;
    }

    setPlacingOrder(true);
    try {
      const deliveryCharge =
        form.deliveryZone === 'outside'
          ? effectivePublicSettings.outsideDeliveryFee
          : effectivePublicSettings.brahmanbariaDeliveryFee;
      const discountAmount = Math.max(0, Math.round(Number(form.discountAmount) || 0));
      const taxAmount = Math.max(0, Math.round(Number(form.taxAmount) || 0));
      const finalTotal = Math.max(1, baseTotals.subtotal - discountAmount + taxAmount + deliveryCharge);
      const orderId = generateOrderId();
      const normalizedPhone = normalizeBangladeshPhone(form.phone);
      const nowIso = new Date().toISOString();

      const itemsSnapshot = cartLines.map(
        ({ product, quantity, lineTotal, selectedSize, selectedColor }) => ({
          productId: product.id,
          nameEn: product.name.en,
          nameBn: product.name.bn,
          packEn: product.packInfo.en,
          packBn: product.packInfo.bn,
          unitPrice: product.price,
          quantity,
          lineTotal,
          selectedSize,
          selectedColor,
        })
      );

      const itemLines = itemsSnapshot.map((item) => {
        const variantPart = [item.selectedSize, item.selectedColor].filter(Boolean).join('/');
        return `${item.nameEn}${variantPart ? ` [${variantPart}]` : ''} (${item.packEn}) x${item.quantity} — ৳${item.lineTotal}`;
      });

      let syncedToCloud = false;
      const newOrder: OrderRecord = {
        orderId,
        userId: user?.uid,
        customerName: form.customerName.trim(),
        phone: normalizedPhone,
        district: form.district?.trim() || undefined,
        thana: form.thana?.trim() || undefined,
        address: form.address.trim(),
        deliveryZone: form.deliveryZone,
        deliveryCharge,
        subtotal: baseTotals.subtotal,
        couponCode: form.couponCode || undefined,
        discountAmount: discountAmount || undefined,
        taxAmount: taxAmount || undefined,
        total: finalTotal,
        itemCount: baseTotals.itemCount,
        itemLines,
        items: itemsSnapshot,
        status: 'pending',
        source: activeLandingPage ? 'landing_page' : 'storefront',
        orderNote: form.orderNote?.trim() || undefined,
        createdAtIso: nowIso,
        syncedToCloud: false,
      };

      let authoritativeOrder: OrderRecord = newOrder;

      if (user) {
        try {
          await createOrderInFirestore(newOrder, user.uid);
          syncedToCloud = true;
          setCloudOrders((prev) => [{ ...newOrder, syncedToCloud: true }, ...prev]);
        } catch (err) {
          console.error('Cloud order save failed, retaining local receipt:', err);
        }
        void recordStorefrontOrder(newOrder).catch(() => undefined);
      } else if (passwordSession) {
        try {
          const saved = await createPasswordOrder(passwordSession.token, newOrder);
          authoritativeOrder = saved;
          syncedToCloud = true;
          setPasswordSession((cur) =>
            cur ? { ...cur, orders: [saved, ...cur.orders] } : null
          );
        } catch (err) {
          console.error('Account order save failed, retaining local receipt:', err);
        }
      } else {
        try {
          await createOrderInFirestore(newOrder, 'guest');
          syncedToCloud = true;
        } catch (err) {
          console.error('Cloud guest order save failed:', err);
        }
        void recordStorefrontOrder(newOrder).catch(() => undefined);
      }

      const finalOrder: OrderRecord = { ...authoritativeOrder, syncedToCloud };
      trackOrderPlaced(finalOrder);
      pushDataLayerPurchase(finalOrder);

      // Automatic stock deduction & stock movement ledger + SMS dispatch + coupon usage + notification
      const movements: StockMovementEntry[] = [];
      setProducts((prev) =>
        prev.map((p) => {
          const orderedQty = itemsSnapshot
            .filter((i) => i.productId === p.id)
            .reduce((s, i) => s + i.quantity, 0);
          if (orderedQty <= 0) return p;
          const nextStock = Math.max(0, p.stock - orderedQty);
          movements.push({
            id: `stk_${Date.now()}_${p.id}`,
            productId: p.id,
            productName: p.name.en,
            delta: -orderedQty,
            previousStock: p.stock,
            newStock: nextStock,
            reason: 'order_deduct',
            note: `Order ${finalOrder.orderId}`,
            actor: 'checkout',
            timestampIso: nowIso,
          });
          return { ...p, stock: nextStock };
        })
      );

      setErpState((prev) => {
        const newOrderTpl = prev.smsTemplates.find((tpl) => tpl.event === 'new_order' && tpl.enabled);
        const smsLog = newOrderTpl
          ? {
              id: `sms_${Date.now()}`,
              orderId: finalOrder.orderId,
              phone: finalOrder.phone,
              event: 'new_order' as const,
              message: renderSmsTemplate(newOrderTpl.body, {
                customerName: finalOrder.customerName,
                orderId: finalOrder.orderId,
                amount: finalOrder.total,
                storeName: effectivePublicSettings.storeNameEn || 'Ashol Product Shop',
              }),
              status: 'queued' as const,
              timestampIso: nowIso,
            }
          : null;

        const next: ErpStateBundle = {
          ...prev,
          orderMeta: {
            ...prev.orderMeta,
            [finalOrder.orderId]: {
              ...prev.orderMeta[finalOrder.orderId],
              orderNote: finalOrder.orderNote,
              timeline: [
                {
                  id: `tl_${Date.now()}`,
                  status: 'pending',
                  note: `Order placed (${finalOrder.source || 'storefront'})`,
                  actor: finalOrder.customerName,
                  timestampIso: nowIso,
                },
              ],
            },
          },
          incompleteOrders: prev.incompleteOrders.filter(
            (inc) => normalizeBangladeshPhone(inc.phone) !== normalizedPhone || Boolean(inc.convertedOrderId)
          ),
          coupons: form.couponCode
            ? prev.coupons.map((c) =>
                c.code.toUpperCase() === form.couponCode?.toUpperCase()
                  ? { ...c, usageCount: c.usageCount + 1 }
                  : c
              )
            : prev.coupons,
          landingPages: activeLandingPage
            ? prev.landingPages.map((lp) =>
                lp.id === activeLandingPage.id ? { ...lp, ordersCount: lp.ordersCount + 1 } : lp
              )
            : prev.landingPages,
          stockHistory: [...movements, ...prev.stockHistory].slice(0, 200),
          smsLogs: smsLog ? [smsLog, ...prev.smsLogs].slice(0, 150) : prev.smsLogs,
          notifications: [
            {
              id: `notif_${Date.now()}`,
              kind: 'new_order' as const,
              title: `New Order ${finalOrder.orderId}`,
              detail: `${finalOrder.customerName} · ৳${finalOrder.total} COD`,
              read: false,
              timestampIso: nowIso,
              targetSection: 'orders' as const,
            },
            ...prev.notifications,
          ].slice(0, 50),
        };
        writeLocalErpState(next);
        return next;
      });

      setLocalOrders((prev) => [finalOrder, ...prev].slice(0, 30));
      setCart([]);
      setCartOpen(false);
      setReceiptOrder(finalOrder);
    } finally {
      setPlacingOrder(false);
    }
  };

  // Auth handlers
  const handleOpenAuthModal = useCallback((mode: AuthModalMode) => {
    setAuthError(null);
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleClearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const handlePasswordRegister = async (
    fullName: string,
    identifier: string,
    password: string
  ) => {
    setAuthError(null);
    try {
      const session = await registerPasswordAccount({
        fullName,
        identifier,
        password,
        wishlistIds,
      });
      setPasswordSession(session);
      setAuthModalOpen(false);
      showToast(
        lang === 'bn'
          ? `স্বাগতম, ${session.profile.displayName}!`
          : `Welcome, ${session.profile.displayName}!`
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'BACKEND_UNAVAILABLE') {
        try {
          const fbUser = await registerWithFirebasePassword(fullName, identifier, password);
          setAuthModalOpen(false);
          showToast(
            lang === 'bn'
              ? `স্বাগতম, ${fbUser.displayName || fullName}!`
              : `Welcome, ${fbUser.displayName || fullName}!`
          );
          return;
        } catch (fbErr) {
          const code = fbErr instanceof Error ? fbErr.message : '';
          if (code.includes('email-already-in-use')) {
            setAuthError(
              lang === 'bn'
                ? 'এই নম্বর বা ইউজারনেম দিয়ে আগেই অ্যাকাউন্ট তৈরি করা আছে। লগইন করুন।'
                : 'An account with this phone/username already exists. Please log in.'
            );
            return;
          }
          setAuthError(
            lang === 'bn'
              ? 'দ্রুত অ্যাকাউন্ট খুলতে নিচের "Continue with Google" বাটনে ক্লিক করুন।'
              : 'Please click "Continue with Google" below for instant one-tap sign in.'
          );
          return;
        }
      }
      setAuthError(err instanceof Error ? err.message : 'Could not create account.');
    }
  };

  const handlePasswordLogin = async (identifier: string, password: string) => {
    setAuthError(null);
    try {
      const session = await loginPasswordAccount({ identifier, password });
      setPasswordSession(session);
      if (session.profile.wishlistIds.length > 0) {
        setWishlistIds((prev) => Array.from(new Set([...prev, ...session.profile.wishlistIds])));
      }
      setAuthModalOpen(false);
      showToast(
        lang === 'bn'
          ? `স্বাগতম, ${session.profile.displayName}!`
          : `Welcome back, ${session.profile.displayName}!`
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'BACKEND_UNAVAILABLE') {
        try {
          const fbUser = await loginWithFirebasePassword(identifier, password);
          setAuthModalOpen(false);
          showToast(
            lang === 'bn'
              ? `স্বাগতম, ${fbUser.displayName || 'Customer'}!`
              : `Welcome back, ${fbUser.displayName || 'Customer'}!`
          );
          return;
        } catch (fbErr) {
          const code = fbErr instanceof Error ? fbErr.message : '';
          if (code.includes('invalid-credential') || code.includes('wrong-password')) {
            setAuthError(
              lang === 'bn'
                ? 'ভুল নম্বর/ইউজারনেম অথবা পাসওয়ার্ড। আবার চেষ্টা করুন।'
                : 'Invalid phone/username or password. Please try again.'
            );
            return;
          }
          setAuthError(
            lang === 'bn'
              ? 'দ্রুত লগইন করতে নিচের "Continue with Google" বাটনে ক্লিক করুন।'
              : 'Please click "Continue with Google" below for instant one-tap sign in.'
          );
          return;
        }
      }
      setAuthError(err instanceof Error ? err.message : 'Invalid login credentials.');
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGooglePopup();
      setPasswordSession(null);
      setAuthModalOpen(false);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : '';
      const combined = `${code} ${msg}`;
      if (combined.includes('popup-closed-by-user') || combined.includes('cancelled-popup-request')) {
        // User intentionally closed the popup
      } else if (combined.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          lang === 'bn'
            ? `এই ডোমেইন (${host}) Firebase-এ অনুমোদিত নয়। আপনার নিজস্ব Firebase প্রজেক্টের Authorized Domains-এ শুধু "${host}" (https:// ছাড়া) যুক্ত করুন।`
            : `This domain (${host}) is not authorized in Firebase Auth. Add "${host}" (without https://) to Authorized Domains in your own Firebase project.`
        );
      } else if (combined.includes('popup-blocked')) {
        setAuthError(
          lang === 'bn'
            ? 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ চালু করে আবার চেষ্টা করুন।'
            : 'Browser blocked the sign-in popup. Please allow popups and try again.'
        );
      } else {
        setAuthError(
          lang === 'bn'
            ? 'গুগল সাইন ইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।'
            : 'Google sign in could not be completed. Please try again.'
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setPasswordSession(null);
    setGoogleModeratorAccess(null);
    clearAdminMemoryState();
    setActiveTab((prev) => (prev === 'admin' ? 'home' : prev));
    if (isAdminRouteUrl(window.location.pathname, window.location.hash)) {
      window.history.replaceState(null, '', '/');
    }
    if (user) {
      await signOutUser();
    }
  };

  // Role-Protected Admin & Moderator Panel handlers
  const handleOpenAdmin = useCallback(() => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }
    setAccessDeniedMessage(null);
    setActiveTab('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [blockUnauthorizedAdminAccess, hasPanelAccess]);

  const handleAdminCreateProduct = async (input: AdminProductFormInput) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const baseCatalog = adminProducts.length > 0 ? adminProducts : products;
      await ensureProductsSeededInFirestore(baseCatalog);

      const cleanSlugBase = input.nameEn
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);
      const id = `${cleanSlugBase || 'product'}-${Date.now().toString(36).slice(-4)}`;
      const safePrice = Math.max(1, Math.round(Number(input.price) || 1));
      const safeOriginal = Math.max(safePrice, Math.round(Number(input.originalPrice) || safePrice));
      const safeStock = Math.max(0, Math.round(Number(input.stock) || 0));

      const created: Product = {
        id,
        slug: id,
        category: input.category || categories[0]?.id || 'skincare',
        name: { en: input.nameEn.trim(), bn: input.nameBn.trim() || input.nameEn.trim() },
        packInfo: { en: input.packEn.trim() || '1 Pack', bn: input.packBn.trim() || input.packEn.trim() || '১ প্যাক' },
        buyPrice: Math.max(0, Math.round(Number(input.buyPrice) || 0)),
        price: safePrice,
        originalPrice: safeOriginal,
        stock: safeStock,
        maxStock: Math.max(safeStock, 20),
        isFlashSale: Boolean(input.isFlashSale),
        authenticLabel: { en: '100% Authentic Product', bn: '১০০% আসল প্রোডাক্ট' },
        origin: { en: 'Imported Authentic Cosmetics', bn: 'আমদানিকৃত আসল কসমেটিক্স' },
        skinType: {
          en: input.skinTypeEn?.trim() || 'All Skin Types',
          bn: input.skinTypeBn?.trim() || 'সব ধরনের ত্বকের জন্য উপযোগী',
        },
        usageGuide: {
          en: input.usageGuideEn?.trim() || 'Apply gently on clean skin as part of your daily skincare routine.',
          bn: input.usageGuideBn?.trim() || 'পরিষ্কার ত্বকে নিয়মিত স্কিনকেয়ার রুটিনের অংশ হিসেবে ব্যবহার করুন।',
        },
        ingredients: {
          en: 'Dermatologically tested authentic cosmetic formulation.',
          bn: 'ত্বকের জন্য নিরাপদ আসল কসমেটিক্স ফর্মুলা।',
        },
        description: {
          en: `${input.nameEn.trim()} (${input.packEn.trim() || '1 Pack'}) — 100% authentic product from Ashol Product Shop.`,
          bn: `${input.nameBn.trim() || input.nameEn.trim()} (${input.packBn.trim() || '১ প্যাক'}) — আসল প্রোডাক্ট শপের ১০০% অরিজিনাল পণ্য।`,
        },
        imageUrl: input.imageUrl?.trim() || undefined,
      };

      await syncProductToFirestore(created);
      updateErpState((prev) => ({
        ...prev,
        productExtras: {
          ...prev.productExtras,
          [created.id]: {
            sku: input.sku,
            published: input.published !== false,
            featured: Boolean(input.featured),
            bestSeller: Boolean(input.bestSeller),
            reorderLevel: input.reorderLevel ?? 10,
            seoTitle: input.seoTitle,
            seoDescription: input.seoDescription,
            variants: { sizes: input.sizes, colors: input.colors },
            galleryImages: input.galleryImages,
          },
        },
      }));
      setAdminProducts((prev) => [created, ...(prev.length > 0 ? prev : baseCatalog)]);
      setProducts((prev) => [stripProductCost(created), ...prev]);
      showToast(
        lang === 'bn'
          ? `নতুন প্রোডাক্ট যোগ হয়েছে: ${created.name.bn}`
          : `Product added: ${created.name.en}`
      );
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const created = await createAdminProduct(token, input);
    updateErpState((prev) => ({
      ...prev,
      productExtras: {
        ...prev.productExtras,
        [created.id]: {
          sku: input.sku,
          published: input.published !== false,
          featured: Boolean(input.featured),
          bestSeller: Boolean(input.bestSeller),
          reorderLevel: input.reorderLevel ?? 10,
          seoTitle: input.seoTitle,
          seoDescription: input.seoDescription,
          variants: { sizes: input.sizes, colors: input.colors },
          galleryImages: input.galleryImages,
        },
      },
    }));
    setAdminProducts((prev) => [created, ...prev]);
    setProducts((prev) => [stripProductCost(created), ...prev]);
    showToast(
      lang === 'bn'
        ? `নতুন প্রোডাক্ট যোগ হয়েছে: ${created.name.bn}`
        : `Product added: ${created.name.en}`
    );
  };

  const handleAdminUpdateProduct = async (
    productId: string,
    input: AdminProductFormInput,
    stockReason: StockMovementEntry['reason'] = 'manual_adjust'
  ) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    const prevProd = (adminProducts.length > 0 ? adminProducts : products).find(
      (p) => p.id === productId
    );
    const prevStock = prevProd?.stock ?? input.stock;
    const nextStockVal = Math.max(0, Math.round(Number(input.stock) || 0));

    const recordProductErpExtras = (updatedName: string) => {
      const nowIso = new Date().toISOString();
      updateErpState((prev) => {
        const delta = nextStockVal - prevStock;
        const nextHistory =
          delta !== 0
            ? [
                {
                  id: `stk_${Date.now()}`,
                  productId,
                  productName: updatedName,
                  delta,
                  previousStock: prevStock,
                  newStock: nextStockVal,
                  reason: stockReason,
                  note: stockReason === 'restock' ? 'Quick restock' : 'Admin inventory update',
                  actor: panelAccess?.identifier || 'admin',
                  timestampIso: nowIso,
                },
                ...prev.stockHistory,
              ].slice(0, 200)
            : prev.stockHistory;
        return {
          ...prev,
          stockHistory: nextHistory,
          productExtras: {
            ...prev.productExtras,
            [productId]: {
              ...prev.productExtras[productId],
              sku: input.sku,
              published: input.published !== false,
              featured: Boolean(input.featured),
              bestSeller: Boolean(input.bestSeller),
              reorderLevel: input.reorderLevel ?? prev.productExtras[productId]?.reorderLevel ?? 10,
              seoTitle: input.seoTitle,
              seoDescription: input.seoDescription,
              variants: { sizes: input.sizes, colors: input.colors },
              galleryImages: input.galleryImages,
            },
          },
        };
      });
    };

    if (isFirebasePanelSession) {
      const baseCatalog = adminProducts.length > 0 ? adminProducts : products;
      await ensureProductsSeededInFirestore(baseCatalog);
      const existing = baseCatalog.find((p) => p.id === productId);
      if (!existing) return;

      const safePrice = Math.max(1, Math.round(Number(input.price) || existing.price));
      const safeOriginal = Math.max(
        safePrice,
        Math.round(Number(input.originalPrice) || safePrice)
      );
      const safeStock = Math.max(0, Math.round(Number(input.stock) || 0));

      const updated: Product = {
        ...existing,
        category: input.category || existing.category,
        name: {
          en: input.nameEn.trim() || existing.name.en,
          bn: input.nameBn.trim() || input.nameEn.trim() || existing.name.bn,
        },
        packInfo: {
          en: input.packEn.trim() || existing.packInfo.en,
          bn: input.packBn.trim() || input.packEn.trim() || existing.packInfo.bn,
        },
        buyPrice: Math.max(0, Math.round(Number(input.buyPrice) || 0)),
        price: safePrice,
        originalPrice: safeOriginal,
        stock: safeStock,
        maxStock: Math.max(existing.maxStock || 20, safeStock, 1),
        isFlashSale: Boolean(input.isFlashSale),
        imageUrl: input.imageUrl?.trim() || existing.imageUrl,
        skinType: {
          en: input.skinTypeEn?.trim() || existing.skinType.en,
          bn: input.skinTypeBn?.trim() || existing.skinType.bn,
        },
        usageGuide: {
          en: input.usageGuideEn?.trim() || existing.usageGuide.en,
          bn: input.usageGuideBn?.trim() || existing.usageGuide.bn,
        },
      };

      await syncProductToFirestore(updated);
      recordProductErpExtras(updated.name.en);
      const publicUpdated = stripProductCost(updated);
      setAdminProducts((prev) =>
        (prev.length > 0 ? prev : baseCatalog).map((p) => (p.id === productId ? updated : p))
      );
      setProducts((prev) => prev.map((p) => (p.id === productId ? publicUpdated : p)));
      setSelectedProduct((cur) => (cur && cur.id === productId ? publicUpdated : cur));
      showToast(
        lang === 'bn'
          ? `প্রোডাক্ট আপডেট হয়েছে: ${updated.name.bn}`
          : `Product updated: ${updated.name.en}`
      );
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const updated = await updateAdminProduct(token, productId, input);
    recordProductErpExtras(updated.name.en);
    const publicUpdated = stripProductCost(updated);
    setAdminProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
    setProducts((prev) => prev.map((p) => (p.id === productId ? publicUpdated : p)));
    setSelectedProduct((cur) => (cur && cur.id === productId ? publicUpdated : cur));
    showToast(
      lang === 'bn'
        ? `প্রোডাক্ট আপডেট হয়েছে: ${updated.name.bn}`
        : `Product updated: ${updated.name.en}`
    );
  };

  const handleAdminDeleteProduct = async (productId: string) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const baseCatalog = adminProducts.length > 0 ? adminProducts : products;
      await ensureProductsSeededInFirestore(baseCatalog);
      await deleteProductFromFirestore(productId);
      setAdminProducts((prev) =>
        (prev.length > 0 ? prev : baseCatalog).filter((p) => p.id !== productId)
      );
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      setWishlistIds((prev) => prev.filter((id) => id !== productId));
      setSelectedProduct((cur) => (cur && cur.id === productId ? null : cur));
      showToast(lang === 'bn' ? 'প্রোডাক্ট মুছে ফেলা হয়েছে।' : 'Product deleted from store.');
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    await deleteAdminProduct(token, productId);
    setAdminProducts((prev) => prev.filter((p) => p.id !== productId));
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((c) => c.productId !== productId));
    setWishlistIds((prev) => prev.filter((id) => id !== productId));
    setSelectedProduct((cur) => (cur && cur.id === productId ? null : cur));
    showToast(lang === 'bn' ? 'প্রোডাক্ট মুছে ফেলা হয়েছে।' : 'Product deleted from store.');
  };

  const handleAdminUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    const existingOrder = mergedAdminOrdersAll.find((o) => o.orderId === orderId);
    const prevStatus: OrderStatus = existingOrder?.status || 'pending';
    const firestoreSupported =
      status === 'pending' ||
      status === 'confirmed' ||
      status === 'shipped' ||
      status === 'delivered' ||
      status === 'cancelled';

    if (firestoreSupported) {
      if (isFirebasePanelSession) {
        await updateOrderStatusInFirestore(orderId, status).catch(() => undefined);
      } else {
        const token = await getAdminBearerToken();
        if (token) {
          await updateAdminOrderStatus(token, orderId, status).catch(() => undefined);
        }
      }
    }

    // Automatic stock restoration on cancel/return (or re-deduction on reactivate)
    const stockMult = computeStockTransitionMultiplier(prevStatus, status);
    const nowIso = new Date().toISOString();
    const stockMovements: StockMovementEntry[] = [];
    if (stockMult !== 0 && existingOrder?.items?.length) {
      const updateList = (list: Product[]) =>
        list.map((p) => {
          const qty = existingOrder.items
            .filter((i) => i.productId === p.id)
            .reduce((s, i) => s + i.quantity, 0);
          if (qty <= 0) return p;
          const delta = stockMult * qty;
          const nextStock = Math.max(0, p.stock + delta);
          stockMovements.push({
            id: `stk_${Date.now()}_${p.id}`,
            productId: p.id,
            productName: p.name.en,
            delta,
            previousStock: p.stock,
            newStock: nextStock,
            reason: stockMult > 0 ? 'cancel_restore' : 'order_deduct',
            note: `Order ${orderId} → ${status}`,
            actor: panelAccess?.identifier || 'admin',
            timestampIso: nowIso,
          });
          return { ...p, stock: nextStock };
        });
      setProducts(updateList);
      setAdminProducts((prev) => (prev.length > 0 ? updateList(prev) : prev));
    }

    // Record timeline, status override, activity log, and SMS dispatch log
    updateErpState((prev) => {
      const smsEvent = mapOrderStatusToSmsEvent(status);
      const tpl = smsEvent
        ? prev.smsTemplates.find((tItem) => tItem.event === smsEvent && tItem.enabled)
        : null;
      const smsEntry =
        tpl && existingOrder
          ? {
              id: `sms_${Date.now()}`,
              orderId,
              phone: existingOrder.phone,
              event: tpl.event,
              message: renderSmsTemplate(tpl.body, {
                customerName: existingOrder.customerName,
                orderId,
                amount: existingOrder.total,
                trackingCode: existingOrder.courierBooking?.trackingCode,
                storeName: effectivePublicSettings.storeNameEn || 'Ashol Product Shop',
              }),
              status: 'queued' as const,
              timestampIso: nowIso,
            }
          : null;

      return {
        ...prev,
        orderMeta: {
          ...prev.orderMeta,
          [orderId]: {
            ...prev.orderMeta[orderId],
            statusOverride: status,
            timeline: [
              ...(prev.orderMeta[orderId]?.timeline || []),
              {
                id: `tl_${Date.now()}`,
                status,
                note: `Status updated from ${prevStatus} to ${status}`,
                actor: panelAccess?.displayName || 'Admin',
                timestampIso: nowIso,
              },
            ],
          },
        },
        stockHistory: [...stockMovements, ...prev.stockHistory].slice(0, 200),
        smsLogs: smsEntry ? [smsEntry, ...prev.smsLogs].slice(0, 150) : prev.smsLogs,
        activityLogs: [
          {
            id: `act_${Date.now()}`,
            category: 'order' as const,
            action: 'Updated Order Status',
            detail: `${orderId}: ${prevStatus} → ${status}`,
            actor: panelAccess?.identifier || 'admin',
            timestampIso: nowIso,
          },
          ...prev.activityLogs,
        ].slice(0, 120),
      };
    });

    setAdminOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, status } : o))
    );
    setLocalOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, status } : o))
    );
    setCloudOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, status } : o))
    );
    setPasswordSession((cur) =>
      cur
        ? {
            ...cur,
            orders: cur.orders.map((o) => (o.orderId === orderId ? { ...o, status } : o)),
          }
        : null
    );
    showToast(
      lang === 'bn'
        ? `অর্ডার ${orderId} আপডেট হয়েছে: ${status}`
        : `Order ${orderId} marked as ${status}`
    );
  };

  const handleAdminBulkOrderStatus = async (orderIds: string[], status: OrderStatus) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    const firestoreSupported =
      status === 'pending' ||
      status === 'confirmed' ||
      status === 'shipped' ||
      status === 'delivered' ||
      status === 'cancelled';

    if (firestoreSupported) {
      if (isFirebasePanelSession) {
        await Promise.all(orderIds.map((id) => updateOrderStatusInFirestore(id, status).catch(() => undefined)));
      } else {
        const token = await getAdminBearerToken();
        if (token) {
          await bulkUpdateAdminOrderStatus(token, orderIds, status).catch(() => undefined);
        }
      }
    }

    const nowIso = new Date().toISOString();
    updateErpState((prev) => {
      const nextMeta = { ...prev.orderMeta };
      for (const id of orderIds) {
        nextMeta[id] = {
          ...nextMeta[id],
          statusOverride: status,
          timeline: [
            ...(nextMeta[id]?.timeline || []),
            {
              id: `tl_${Date.now()}_${id}`,
              status,
              note: `Bulk updated to ${status}`,
              actor: panelAccess?.displayName || 'Admin',
              timestampIso: nowIso,
            },
          ],
        };
      }
      return { ...prev, orderMeta: nextMeta };
    });

    const idSet = new Set(orderIds);
    setAdminOrders((prev) => prev.map((o) => (idSet.has(o.orderId) ? { ...o, status } : o)));
    showToast(
      lang === 'bn'
        ? `${orderIds.length} টি অর্ডার আপডেট হয়েছে: ${status}`
        : `Updated ${orderIds.length} order(s) to ${status}`
    );
  };

  const handleAdminEditOrderMeta = (
    orderId: string,
    patch: { customerName: string; phone: string; address: string; orderNote: string }
  ) => {
    const nowIso = new Date().toISOString();
    updateErpState((prev) => ({
      ...prev,
      orderMeta: {
        ...prev.orderMeta,
        [orderId]: {
          ...prev.orderMeta[orderId],
          customerName: patch.customerName,
          phone: patch.phone,
          address: patch.address,
          orderNote: patch.orderNote,
          timeline: [
            ...(prev.orderMeta[orderId]?.timeline || []),
            {
              id: `tl_${Date.now()}`,
              status: 'edited',
              note: 'Order details / notes updated',
              actor: panelAccess?.displayName || 'Admin',
              timestampIso: nowIso,
            },
          ],
        },
      },
    }));
    showToast(lang === 'bn' ? `অর্ডার ${orderId} আপডেট হয়েছে` : `Order ${orderId} updated`);
  };

  const handleAdminSoftDeleteOrder = (orderId: string) => {
    const nowIso = new Date().toISOString();
    updateErpState((prev) => ({
      ...prev,
      orderMeta: {
        ...prev.orderMeta,
        [orderId]: { ...prev.orderMeta[orderId], deletedAtIso: nowIso },
      },
      activityLogs: [
        {
          id: `act_${Date.now()}`,
          category: 'order' as const,
          action: 'Moved Order to Trash',
          detail: orderId,
          actor: panelAccess?.identifier || 'admin',
          timestampIso: nowIso,
        },
        ...prev.activityLogs,
      ].slice(0, 120),
    }));
    showToast(lang === 'bn' ? `অর্ডার ${orderId} ট্র্যাশে পাঠানো হয়েছে` : `Order ${orderId} moved to trash`);
  };

  const handleAdminRestoreOrder = (orderId: string) => {
    updateErpState((prev) => {
      const existing = { ...(prev.orderMeta[orderId] || {}) };
      delete existing.deletedAtIso;
      return {
        ...prev,
        orderMeta: { ...prev.orderMeta, [orderId]: existing },
      };
    });
    showToast(lang === 'bn' ? `অর্ডার ${orderId} রিস্টোর হয়েছে` : `Order ${orderId} restored`);
  };

  const handleAdminPermanentDeleteOrder = (orderId: string) => {
    setAdminOrders((prev) => prev.filter((o) => o.orderId !== orderId));
    setLocalOrders((prev) => prev.filter((o) => o.orderId !== orderId));
    updateErpState((prev) => {
      const nextMeta = { ...prev.orderMeta };
      delete nextMeta[orderId];
      return { ...prev, orderMeta: nextMeta };
    });
    showToast(lang === 'bn' ? `অর্ডার ${orderId} স্থায়ীভাবে মুছে ফেলা হয়েছে` : `Order ${orderId} permanently deleted`);
  };

  const handleConvertIncompleteOrder = async (record: IncompleteOrder) => {
    await handleAdminCreateManualOrder({
      customerName: record.customerName || 'Converted Customer',
      phone: record.phone,
      district: record.district,
      thana: record.thana,
      address: record.address || 'Confirmed via phone follow-up',
      deliveryZone: record.deliveryZone,
      items: record.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      status: 'confirmed',
    });
    updateErpState((prev) => ({
      ...prev,
      incompleteOrders: prev.incompleteOrders.map((item) =>
        item.id === record.id
          ? { ...item, contacted: true, convertedOrderId: 'CONFIRMED', updatedAtIso: new Date().toISOString() }
          : item
      ),
    }));
  };

  const handleAdminCreateCategory = async (payload: {
    nameEn: string;
    nameBn: string;
    imageUrl?: string;
    descriptionEn?: string;
    descriptionBn?: string;
  }): Promise<StoreCategory> => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      throw new Error('Unauthorized');
    }

    const saveCatExtra = (catId: string) => {
      if (payload.imageUrl || payload.descriptionEn) {
        updateErpState((prev) => ({
          ...prev,
          categoryExtras: {
            ...prev.categoryExtras,
            [catId]: {
              imageUrl: payload.imageUrl,
              description: payload.descriptionEn
                ? { en: payload.descriptionEn, bn: payload.descriptionBn || payload.descriptionEn }
                : undefined,
            },
          },
        }));
      }
    };

    if (isFirebasePanelSession) {
      await ensureCategoriesSeededInFirestore(categories);
      const baseSlug = payload.nameEn
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 36);
      let nextId = baseSlug || `cat-${Date.now().toString(36).slice(-4)}`;
      if (categories.some((c) => c.id === nextId)) {
        nextId = `${nextId}-${Date.now().toString(36).slice(-3)}`;
      }
      const maxOrder = categories.reduce((m, c) => Math.max(m, c.order), 0);
      const created: StoreCategory = {
        id: nextId,
        name: {
          en: payload.nameEn.trim(),
          bn: payload.nameBn.trim() || payload.nameEn.trim(),
        },
        order: maxOrder + 1,
      };
      await saveCategoryToFirestore(created);
      saveCatExtra(created.id);
      setCategories((prev) => [...prev, created].sort((a, b) => a.order - b.order));
      showToast(
        lang === 'bn'
          ? `নতুন ক্যাটাগরি যোগ হয়েছে: ${created.name.bn}`
          : `Category added: ${created.name.en}`
      );
      return created;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      throw new Error('Unauthorized');
    }
    const created = await createAdminCategory(token, payload);
    saveCatExtra(created.id);
    setCategories((prev) => [...prev, created].sort((a, b) => a.order - b.order));
    showToast(
      lang === 'bn'
        ? `নতুন ক্যাটাগরি যোগ হয়েছে: ${created.name.bn}`
        : `Category added: ${created.name.en}`
    );
    return created;
  };

  const handleAdminUpdateCategory = async (
    categoryId: string,
    payload: {
      nameEn: string;
      nameBn: string;
      imageUrl?: string;
      descriptionEn?: string;
      descriptionBn?: string;
    }
  ): Promise<StoreCategory> => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      throw new Error('Unauthorized');
    }

    const saveCatExtra = () => {
      updateErpState((prev) => ({
        ...prev,
        categoryExtras: {
          ...prev.categoryExtras,
          [categoryId]: {
            imageUrl: payload.imageUrl,
            description: payload.descriptionEn
              ? { en: payload.descriptionEn, bn: payload.descriptionBn || payload.descriptionEn }
              : undefined,
          },
        },
      }));
    };

    if (isFirebasePanelSession) {
      await ensureCategoriesSeededInFirestore(categories);
      const existing = categories.find((c) => c.id === categoryId);
      const updated: StoreCategory = {
        id: categoryId,
        name: {
          en: payload.nameEn.trim(),
          bn: payload.nameBn.trim() || payload.nameEn.trim(),
        },
        order: existing?.order ?? categories.length + 1,
      };
      await saveCategoryToFirestore(updated);
      saveCatExtra();
      setCategories((prev) => prev.map((c) => (c.id === categoryId ? updated : c)));
      showToast(
        lang === 'bn'
          ? `ক্যাটাগরি আপডেট হয়েছে: ${updated.name.bn}`
          : `Category updated: ${updated.name.en}`
      );
      return updated;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      throw new Error('Unauthorized');
    }
    const updated = await updateAdminCategory(token, categoryId, payload);
    saveCatExtra();
    setCategories((prev) => prev.map((c) => (c.id === categoryId ? updated : c)));
    showToast(
      lang === 'bn'
        ? `ক্যাটাগরি আপডেট হয়েছে: ${updated.name.bn}`
        : `Category updated: ${updated.name.en}`
    );
    return updated;
  };

  const handleAdminDeleteCategory = async (categoryId: string) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      if (categories.length <= 1) {
        showToast(
          lang === 'bn'
            ? 'কমপক্ষে একটি ক্যাটাগরি রাখতে হবে।'
            : 'At least one category must remain.'
        );
        return;
      }
      await ensureCategoriesSeededInFirestore(categories);
      const remaining = categories.filter((c) => c.id !== categoryId);
      const fallbackCat = remaining[0]?.id || 'skincare';
      await deleteCategoryFromFirestore(categoryId);

      // Remap products belonging to the deleted category
      const baseCatalog = adminProducts.length > 0 ? adminProducts : products;
      const affected = baseCatalog.filter((p) => p.category === categoryId);
      if (affected.length > 0) {
        await ensureProductsSeededInFirestore(baseCatalog);
        await Promise.all(
          affected.map((p) => syncProductToFirestore({ ...p, category: fallbackCat }))
        );
        const remapped = baseCatalog.map((p) =>
          p.category === categoryId ? { ...p, category: fallbackCat } : p
        );
        setAdminProducts(remapped);
        setProducts(remapped.map(stripProductCost));
      }

      setCategories(remaining);
      if (selectedCategory === categoryId) setSelectedCategory('all');
      showToast(lang === 'bn' ? 'ক্যাটাগরি মুছে ফেলা হয়েছে।' : 'Category removed.');
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    await deleteAdminCategory(token, categoryId);
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    if (selectedCategory === categoryId) setSelectedCategory('all');
    const freshProducts = await fetchAdminProducts(token);
    setAdminProducts(freshProducts);
    setProducts(freshProducts.map(stripProductCost));
    showToast(lang === 'bn' ? 'ক্যাটাগরি মুছে ফেলা হয়েছে।' : 'Category removed.');
  };

  const syncLiveBanners = (nextAll: HeroBannerSlide[]) => {
    const sorted = [...nextAll].sort((a, b) => a.order - b.order);
    setAdminBanners(sorted);
    const activeSlides = sorted.filter((b) => b.active);
    setBanners(activeSlides.length > 0 ? activeSlides : DEFAULT_HERO_BANNERS);
  };

  const handleAdminCreateBanner = async (payload: AdminBannerFormPayload) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const base = adminBanners.length > 0 ? adminBanners : banners;
      await ensureBannersSeededInFirestore(base);
      const maxOrder = base.reduce((m, b) => Math.max(m, b.order), 0);
      const created: HeroBannerSlide = {
        id: `banner-${Date.now().toString(36)}`,
        badge: { en: payload.badgeEn.trim(), bn: payload.badgeBn.trim() },
        title: { en: payload.titleEn.trim(), bn: payload.titleBn.trim() || payload.titleEn.trim() },
        subtitle: { en: payload.subtitleEn.trim(), bn: payload.subtitleBn.trim() },
        ctaLabel: {
          en: payload.ctaLabelEn.trim() || 'Shop Now',
          bn: payload.ctaLabelBn.trim() || 'এখনই কিনুন',
        },
        secondaryCtaLabel: payload.secondaryCtaLabelEn?.trim()
          ? {
              en: payload.secondaryCtaLabelEn.trim(),
              bn: payload.secondaryCtaLabelBn?.trim() || payload.secondaryCtaLabelEn.trim(),
            }
          : undefined,
        actionType: payload.actionType,
        targetCategory: payload.targetCategory?.trim() || undefined,
        imageUrl: payload.imageUrl?.trim() || undefined,
        theme: payload.theme,
        active: payload.active !== false,
        order: maxOrder + 1,
      };
      await saveBannerToFirestore(created);
      syncLiveBanners([...base, created]);
      showToast(
        lang === 'bn'
          ? `নতুন হিরো ব্যানার যোগ হয়েছে: ${created.title.bn}`
          : `Hero banner added: ${created.title.en}`
      );
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const created = await createAdminBanner(token, payload);
    const base = adminBanners.length > 0 ? adminBanners : banners;
    syncLiveBanners([...base, created]);
    showToast(
      lang === 'bn'
        ? `নতুন হিরো ব্যানার যোগ হয়েছে: ${created.title.bn}`
        : `Hero banner added: ${created.title.en}`
    );
  };

  const handleAdminUpdateBanner = async (bannerId: string, payload: AdminBannerFormPayload) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const base = adminBanners.length > 0 ? adminBanners : banners;
      await ensureBannersSeededInFirestore(base);
      const existing = base.find((b) => b.id === bannerId);
      if (!existing) return;
      const updated: HeroBannerSlide = {
        ...existing,
        badge: { en: payload.badgeEn.trim(), bn: payload.badgeBn.trim() },
        title: { en: payload.titleEn.trim(), bn: payload.titleBn.trim() || payload.titleEn.trim() },
        subtitle: { en: payload.subtitleEn.trim(), bn: payload.subtitleBn.trim() },
        ctaLabel: {
          en: payload.ctaLabelEn.trim() || 'Shop Now',
          bn: payload.ctaLabelBn.trim() || 'এখনই কিনুন',
        },
        secondaryCtaLabel: payload.secondaryCtaLabelEn?.trim()
          ? {
              en: payload.secondaryCtaLabelEn.trim(),
              bn: payload.secondaryCtaLabelBn?.trim() || payload.secondaryCtaLabelEn.trim(),
            }
          : undefined,
        actionType: payload.actionType,
        targetCategory: payload.targetCategory?.trim() || undefined,
        imageUrl: payload.imageUrl?.trim() || undefined,
        theme: payload.theme,
        active: payload.active !== false,
      };
      await saveBannerToFirestore(updated);
      syncLiveBanners(base.map((b) => (b.id === bannerId ? updated : b)));
      showToast(
        lang === 'bn'
          ? `হিরো ব্যানার আপডেট হয়েছে: ${updated.title.bn}`
          : `Hero banner updated: ${updated.title.en}`
      );
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const updated = await updateAdminBanner(token, bannerId, payload);
    const base = adminBanners.length > 0 ? adminBanners : banners;
    syncLiveBanners(base.map((b) => (b.id === bannerId ? updated : b)));
    showToast(
      lang === 'bn'
        ? `হিরো ব্যানার আপডেট হয়েছে: ${updated.title.bn}`
        : `Hero banner updated: ${updated.title.en}`
    );
  };

  const handleAdminDeleteBanner = async (bannerId: string) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const base = adminBanners.length > 0 ? adminBanners : banners;
      await ensureBannersSeededInFirestore(base);
      await deleteBannerFromFirestore(bannerId);
      syncLiveBanners(base.filter((b) => b.id !== bannerId));
      showToast(lang === 'bn' ? 'হিরো ব্যানার মুছে ফেলা হয়েছে।' : 'Hero banner deleted.');
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    await deleteAdminBanner(token, bannerId);
    const base = adminBanners.length > 0 ? adminBanners : banners;
    syncLiveBanners(base.filter((b) => b.id !== bannerId));
    showToast(lang === 'bn' ? 'হিরো ব্যানার মুছে ফেলা হয়েছে।' : 'Hero banner deleted.');
  };

  const handleAdminReorderBanners = async (bannerIds: string[]) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const base = adminBanners.length > 0 ? adminBanners : banners;
      await ensureBannersSeededInFirestore(base);
      const map = new Map(base.map((b) => [b.id, b]));
      const reordered: HeroBannerSlide[] = [];
      bannerIds.forEach((id, idx) => {
        const b = map.get(id);
        if (b) {
          reordered.push({ ...b, order: idx + 1 });
          map.delete(id);
        }
      });
      for (const leftover of map.values()) {
        reordered.push({ ...leftover, order: reordered.length + 1 });
      }
      await Promise.all(reordered.map((b) => saveBannerToFirestore(b)));
      syncLiveBanners(reordered);
      showToast(lang === 'bn' ? 'ব্যানারের ক্রম আপডেট হয়েছে।' : 'Banner order updated.');
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const reordered = await reorderAdminBanners(token, bannerIds);
    syncLiveBanners(reordered);
    showToast(lang === 'bn' ? 'ব্যানারের ক্রম আপডেট হয়েছে।' : 'Banner order updated.');
  };

  const handleAdminCreateManualOrder = async (payload: {
    customerName: string;
    phone: string;
    district?: string;
    thana?: string;
    address: string;
    deliveryZone: DeliveryZone;
    items: { productId: string; quantity: number }[];
    status?: OrderStatus;
  }) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const catalog = adminProducts.length > 0 ? adminProducts : products;
      const resolvedItems = payload.items
        .map(({ productId, quantity }) => {
          const prod = catalog.find((p) => p.id === productId);
          if (!prod) return null;
          const qty = Math.max(1, Math.min(50, Math.round(quantity)));
          return {
            productId: prod.id,
            nameEn: prod.name.en,
            nameBn: prod.name.bn,
            packEn: prod.packInfo.en,
            packBn: prod.packInfo.bn,
            unitPrice: prod.price,
            quantity: qty,
            lineTotal: prod.price * qty,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (resolvedItems.length === 0) {
        throw new Error('Select at least one valid product.');
      }

      const subtotal = resolvedItems.reduce((sum, item) => sum + item.lineTotal, 0);
      const itemCount = resolvedItems.reduce((sum, item) => sum + item.quantity, 0);
      const deliveryCharge =
        payload.deliveryZone === 'outside'
          ? publicSettings.outsideDeliveryFee
          : publicSettings.brahmanbariaDeliveryFee;
      const orderId = generateOrderId();
      const created: OrderRecord = {
        orderId,
        userId: 'manual',
        customerName: payload.customerName.trim(),
        phone: normalizeBangladeshPhone(payload.phone),
        district: payload.district?.trim() || undefined,
        thana: payload.thana?.trim() || undefined,
        address: payload.address.trim(),
        deliveryZone: payload.deliveryZone,
        deliveryCharge,
        subtotal,
        total: subtotal + deliveryCharge,
        itemCount,
        itemLines: resolvedItems.map(
          (i) => `${i.nameEn} (${i.packEn}) x${i.quantity} — ৳${i.lineTotal}`
        ),
        items: resolvedItems,
        status: payload.status || 'confirmed',
        source: 'manual',
        createdAtIso: new Date().toISOString(),
        syncedToCloud: true,
      };

      await createManualOrderInFirestore(created);
      setAdminOrders((prev) => [created, ...prev]);

      // Best-effort stock deduction if panel user also has product permission
      if (isAdmin || panelAccess?.permissions.manageProducts) {
        const updatedCatalog = catalog.map((p) => {
          const ordered = resolvedItems.find((i) => i.productId === p.id);
          return ordered ? { ...p, stock: Math.max(0, p.stock - ordered.quantity) } : p;
        });
        const changed = updatedCatalog.filter((p) =>
          resolvedItems.some((i) => i.productId === p.id)
        );
        if (changed.length > 0) {
          void ensureProductsSeededInFirestore(catalog)
            .then(() => Promise.all(changed.map((p) => syncProductToFirestore(p))))
            .catch(() => undefined);
          setAdminProducts(updatedCatalog);
          setProducts(updatedCatalog.map(stripProductCost));
        }
      }

      showToast(
        lang === 'bn'
          ? `ম্যানুয়াল অর্ডার ${created.orderId} তৈরি হয়েছে`
          : `Manual order ${created.orderId} created`
      );
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const created = await createAdminManualOrder(token, payload);
    setAdminOrders((prev) => [created, ...prev]);
    const freshProducts = await fetchAdminProducts(token);
    setAdminProducts(freshProducts);
    setProducts(freshProducts.map(stripProductCost));
    showToast(
      lang === 'bn'
        ? `ম্যানুয়াল অর্ডার ${created.orderId} তৈরি হয়েছে`
        : `Manual order ${created.orderId} created`
    );
  };

  const handleAdminAddExpense = async (payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    dateIso: string;
    note: string;
  }) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const created: AdminExpense = {
        id: `exp-${Date.now().toString(36)}`,
        title: payload.title.trim(),
        category: payload.category,
        amount: Math.max(1, Math.round(payload.amount)),
        dateIso: payload.dateIso || new Date().toISOString().slice(0, 10),
        note: payload.note.trim(),
        createdAtIso: new Date().toISOString(),
      };
      await addExpenseToFirestore(created);
      setAdminExpenses((prev) => [created, ...prev]);
      showToast(lang === 'bn' ? 'ব্যবসায়িক খরচ যোগ করা হয়েছে' : 'Expense recorded in ledger');
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const created = await createAdminExpense(token, payload);
    setAdminExpenses((prev) => [created, ...prev]);
    showToast(lang === 'bn' ? 'ব্যবসায়িক খরচ যোগ করা হয়েছে' : 'Expense recorded in ledger');
  };

  const handleAdminDeleteExpense = async (expenseId: string) => {
    if (!hasPanelAccess) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      await deleteExpenseFromFirestore(expenseId);
      setAdminExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      showToast(lang === 'bn' ? 'খরচ মুছে ফেলা হয়েছে' : 'Expense removed');
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    await deleteAdminExpense(token, expenseId);
    setAdminExpenses((prev) => prev.filter((e) => e.id !== expenseId));
    showToast(lang === 'bn' ? 'খরচ মুছে ফেলা হয়েছে' : 'Expense removed');
  };

  // Strictly Super-Admin-Only Moderator CRUD handlers
  const handleAdminCreateModerator = async (payload: {
    fullName: string;
    identifier: string;
    roleLabel: string;
    password?: string;
    permissions: ModeratorPermissions;
  }) => {
    if (!isAdmin) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      const emailClean = payload.identifier.trim().toLowerCase();
      if (!emailClean.includes('@')) {
        throw new Error(
          lang === 'bn'
            ? 'লাইভ ওয়েবসাইটে (Vercel) মডারেটর যোগ করতে তাদের Gmail অ্যাড্রেস দিন (তারা Continue with Google দিয়ে লগইন করবে)।'
            : 'For live cloud access, please enter the moderator’s Gmail address (they will sign in via Continue with Google).'
        );
      }
      if (isAuthorizedAdminEmail(emailClean)) {
        throw new Error(
          lang === 'bn'
            ? 'মালিকের Gmail আগেই সুপার অ্যাডমিন হিসেবে আছে।'
            : 'Owner email is already Super Admin.'
        );
      }
      const nowIso = new Date().toISOString();
      const created: AdminModerator = {
        id: emailClean,
        fullName: payload.fullName.trim(),
        identifier: emailClean,
        identifierKind: 'email',
        email: emailClean,
        roleLabel: payload.roleLabel.trim() || 'Moderator',
        permissions: payload.permissions,
        active: true,
        hasPassword: false,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };
      await createModeratorInFirestore(created);
      setAdminModerators((prev) => [created, ...prev.filter((m) => m.id !== created.id)]);
      showToast(
        lang === 'bn'
          ? `নতুন মডারেটর যোগ হয়েছে: ${created.fullName}`
          : `Moderator added: ${created.fullName}`
      );
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const created = await createAdminModerator(token, payload);
    setAdminModerators((prev) => [created, ...prev]);
    showToast(
      lang === 'bn'
        ? `নতুন মডারেটর যোগ হয়েছে: ${created.fullName}`
        : `Moderator added: ${created.fullName}`
    );
  };

  const handleAdminUpdateModerator = async (
    modId: string,
    payload: {
      fullName?: string;
      roleLabel?: string;
      active?: boolean;
      permissions?: ModeratorPermissions;
      password?: string;
    }
  ) => {
    if (!isAdmin) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      await updateModeratorInFirestore(modId, {
        fullName: payload.fullName,
        roleLabel: payload.roleLabel,
        active: payload.active,
        manageOrders: payload.permissions?.manageOrders,
        manageProducts: payload.permissions?.manageProducts,
        viewFinance: payload.permissions?.viewFinance,
      });
      setAdminModerators((prev) =>
        prev.map((m) =>
          m.id === modId
            ? {
                ...m,
                fullName: payload.fullName ?? m.fullName,
                roleLabel: payload.roleLabel ?? m.roleLabel,
                active: payload.active ?? m.active,
                permissions: payload.permissions ?? m.permissions,
                updatedAtIso: new Date().toISOString(),
              }
            : m
        )
      );
      showToast(
        lang === 'bn' ? 'মডারেটরের এক্সেস আপডেট হয়েছে' : 'Moderator access updated'
      );
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    const updated = await updateAdminModerator(token, modId, payload);
    setAdminModerators((prev) => prev.map((m) => (m.id === modId ? updated : m)));
    showToast(
      lang === 'bn'
        ? `${updated.fullName} এর এক্সেস আপডেট হয়েছে`
        : `Updated access for ${updated.fullName}`
    );
  };

  const handleAdminDeleteModerator = async (modId: string) => {
    if (!isAdmin) {
      blockUnauthorizedAdminAccess();
      return;
    }

    if (isFirebasePanelSession) {
      await deleteModeratorFromFirestore(modId);
      setAdminModerators((prev) => prev.filter((m) => m.id !== modId));
      showToast(lang === 'bn' ? 'মডারেটর মুছে ফেলা হয়েছে' : 'Moderator removed');
      return;
    }

    const token = await getAdminBearerToken();
    if (!token) {
      blockUnauthorizedAdminAccess();
      return;
    }
    await deleteAdminModerator(token, modId);
    setAdminModerators((prev) => prev.filter((m) => m.id !== modId));
    showToast(lang === 'bn' ? 'মডারেটর মুছে ফেলা হয়েছে' : 'Moderator removed');
  };

  const handleSaveProfile = async (payload: {
    displayName: string;
    phone: string;
    district: string;
    thana?: string;
    address: string;
    deliveryZone: DeliveryZone;
  }) => {
    if (passwordSession) {
      const updated = await updatePasswordProfile(passwordSession.token, {
        fullName: payload.displayName,
        phone: payload.phone,
        district: payload.district,
        thana: payload.thana,
        address: payload.address,
        deliveryZone: payload.deliveryZone,
      });
      setPasswordSession((cur) => (cur ? { ...cur, profile: updated } : null));
      return;
    }

    if (!user) return;
    await saveUserDeliveryProfile(user.uid, payload);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: payload.displayName,
            phone: normalizeBangladeshPhone(payload.phone),
            district: payload.district,
            thana: payload.thana || '',
            address: payload.address,
            deliveryZone: payload.deliveryZone,
          }
        : null
    );
  };

  const handleCancelOrder = async (orderId: string) => {
    const target = allOrders.find((o) => o.orderId === orderId);
    if (!target || target.status !== 'pending') return;

    if (user && target.syncedToCloud) {
      await cancelOrderInFirestore(orderId);
      setCloudOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, status: 'cancelled' } : o))
      );
    } else if (passwordSession && target.syncedToCloud) {
      await cancelPasswordOrder(passwordSession.token, orderId);
      setPasswordSession((cur) =>
        cur
          ? {
              ...cur,
              orders: cur.orders.map((o) =>
                o.orderId === orderId ? { ...o, status: 'cancelled' } : o
              ),
            }
          : null
      );
    }
    setLocalOrders((prev) =>
      prev.map((o) => (o.orderId === orderId ? { ...o, status: 'cancelled' } : o))
    );
  };

  // Navigation helpers
  const scrollToCatalog = () => {
    setActiveTab('home');
    window.setTimeout(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSelectCategoryFromAnywhere = (category: CategoryId) => {
    setSelectedCategory(category);
    setActiveTab('home');
    window.setTimeout(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab !== 'home') {
      setActiveTab('home');
    }
    window.setTimeout(() => {
      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const initialCheckoutForm: CheckoutFormInput = useMemo(
    () => ({
      customerName: activeProfile?.displayName || user?.displayName || '',
      phone: activeProfile?.phone || '',
      district: activeProfile?.district || '',
      thana: activeProfile?.thana || '',
      address: activeProfile?.address || '',
      deliveryZone: activeProfile?.deliveryZone || 'brahmanbaria',
    }),
    [activeProfile, user]
  );

  const handleAdminSaveSettings = async (next: StoreSettings) => {
    if (!isAdmin) return;
    let saved = next;
    try {
      if (isFirebasePanelSession) {
        await saveAdminSettingsToFirestore(next);
      } else {
        const token = await getAdminBearerToken();
        if (token) {
          saved = await updateAdminSettings(token, next);
        }
      }
    } catch {
      // Extended ERP settings still persist cleanly below
    }
    updateErpState((prev) => ({
      ...prev,
      extendedSettings: {
        ...prev.extendedSettings,
        ...next,
      },
    }));
    setAdminSettings({ ...saved, ...next });
    setPublicSettings({
      announcementEn: next.announcementEn,
      announcementBn: next.announcementBn,
      brahmanbariaDeliveryFee: next.brahmanbariaDeliveryFee,
      outsideDeliveryFee: next.outsideDeliveryFee,
      whatsappNumber: next.whatsappNumber,
      seoTitleEn: next.seoTitleEn,
      seoTitleBn: next.seoTitleBn,
      seoDescriptionEn: next.seoDescriptionEn,
      seoDescriptionBn: next.seoDescriptionBn,
      seoKeywords: next.seoKeywords,
      googleSiteVerification: next.googleSiteVerification,
      googleAnalyticsId: next.googleAnalyticsId,
      googleTagManagerId: next.googleTagManagerId,
      facebookPixelId: next.facebookPixelId,
    });
    showToast(lang === 'bn' ? 'সেটিংস সেভ হয়েছে।' : 'Settings saved.');
  };

  // Dedicated Full-Viewport Admin & Moderator Console (Strictly verified Owner or Active Moderator)
  if (panelAccess && activeTab === 'admin') {
    return (
      <>
        <AdminDashboard
          panelAccess={panelAccess}
          lang={lang}
          t={t}
          products={mergedAdminProducts}
          categories={mergedCategories}
          banners={adminBanners.length > 0 ? adminBanners : banners}
          orders={activeAdminOrders}
          deletedOrders={deletedAdminOrders}
          expenses={adminExpenses}
          moderators={adminModerators}
          settings={effectiveAdminSettings}
          erpState={erpState}
          loading={adminLoading}
          onToggleLanguage={setLang}
          onRefresh={refreshAdminData}
          onSaveSettings={handleAdminSaveSettings}
          onUpdateErpState={updateErpState}
          onCreateProduct={handleAdminCreateProduct}
          onUpdateProduct={handleAdminUpdateProduct}
          onDeleteProduct={handleAdminDeleteProduct}
          onCreateCategory={handleAdminCreateCategory}
          onUpdateCategory={handleAdminUpdateCategory}
          onDeleteCategory={handleAdminDeleteCategory}
          onCreateBanner={handleAdminCreateBanner}
          onUpdateBanner={handleAdminUpdateBanner}
          onDeleteBanner={handleAdminDeleteBanner}
          onReorderBanners={handleAdminReorderBanners}
          onUpdateOrderStatus={handleAdminUpdateOrderStatus}
          onBulkUpdateOrderStatus={handleAdminBulkOrderStatus}
          onEditOrderMeta={handleAdminEditOrderMeta}
          onSoftDeleteOrder={handleAdminSoftDeleteOrder}
          onRestoreOrder={handleAdminRestoreOrder}
          onPermanentlyDeleteOrder={handleAdminPermanentDeleteOrder}
          onConvertIncompleteOrder={handleConvertIncompleteOrder}
          onCreateManualOrder={handleAdminCreateManualOrder}
          onAddExpense={handleAdminAddExpense}
          onDeleteExpense={handleAdminDeleteExpense}
          onCreateModerator={handleAdminCreateModerator}
          onUpdateModerator={handleAdminUpdateModerator}
          onDeleteModerator={handleAdminDeleteModerator}
          onNotify={showToast}
          onBackToStore={() => {
            setActiveTab('home');
            if (isAdminRouteUrl(window.location.pathname, window.location.hash)) {
              window.history.replaceState(null, '', '/');
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSignOut={handleSignOut}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#111827] text-white text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2 max-w-[90vw] print:hidden"
          >
            <CheckCircle2 className="w-4 h-4 text-[#F97316] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111827]">
      {/* 1. Jet Black Top Announcement Bar */}
      <div className="print:hidden">
        <AnnouncementBar
          visible={showAnnouncement}
          lang={lang}
          t={t}
          customText={
            lang === 'bn'
              ? effectivePublicSettings.announcementBn
              : effectivePublicSettings.announcementEn
          }
          onToggleLanguage={setLang}
          onDismiss={() => setShowAnnouncement(false)}
        />
      </div>

      {/* 2. Sticky Header & Smart Search Bar */}
      <Header
        lang={lang}
        t={t}
        activeTab={activeTab}
        searchQuery={searchQuery}
        searchSuggestions={searchSuggestions}
        storeLogoUrl={effectivePublicSettings.logoUrl}
        wishlistCount={wishlistIds.length}
        cartCount={cartCount}
        panelRole={panelAccess?.role || null}
        onSearchChange={(val) => {
          setSearchQuery(val);
          if (val.trim() && activeTab !== 'home') setActiveTab('home');
        }}
        onSearchSubmit={handleSearchSubmit}
        onSelectSuggestion={(item) => {
          if (item.productId) {
            const matched = mergedProducts.find((p) => p.id === item.productId);
            if (matched) {
              setSelectedProduct(matched);
              return;
            }
          }
          setSearchQuery(item.query);
          if (activeTab !== 'home') setActiveTab('home');
        }}
        onSelectTab={(tab) => {
          if (tab === 'admin') {
            handleOpenAdmin();
            return;
          }
          setActiveLandingSlug(null);
          setAccessDeniedMessage(null);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdmin={handleOpenAdmin}
        onOpenTracking={() => {
          setTrackingInitialId('');
          setTrackingOpen(true);
        }}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenCart={() => {
          setCheckoutFraudError(null);
          setCartOpen(true);
        }}
        onOpenMenu={() => setMenuOpen(true)}
        onBrandClick={() => {
          setActiveLandingSlug(null);
          if (window.location.search.includes('page=')) {
            window.history.replaceState(null, '', '/');
          }
          setSelectedCategory('all');
          setSearchQuery('');
          setAccessDeniedMessage(null);
          setActiveTab('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Access Denied Alert Banner (shown if a non-admin attempts to open /admin) */}
      {accessDeniedMessage && (
        <div
          role="alert"
          data-testid="access-denied-banner"
          className="max-w-7xl w-full mx-auto px-3 sm:px-6 pt-3 print:hidden"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-bold">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
              <span>{accessDeniedMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setAccessDeniedMessage(null)}
              aria-label="Dismiss access denied alert"
              className="p-1 rounded-full hover:bg-red-100 text-red-600 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6">
        {activeLandingPage ? (
          <LandingPageView
            page={activeLandingPage}
            product={mergedProducts.find((p) => p.id === activeLandingPage.productId)}
            lang={lang}
            onOrderNow={(p) => handleOrderNow(p, 1)}
            onBackToStore={() => {
              setActiveLandingSlug(null);
              window.history.replaceState(null, '', '/');
            }}
          />
        ) : (
        <>
        {activeTab === 'home' && (
          <>
            {/* 3. Hero Promotional Carousel */}
            {!searchQuery.trim() && (
              <HeroCarousel
                lang={lang}
                t={t}
                banners={banners}
                onShopNow={scrollToCatalog}
                onSelectCategory={handleSelectCategoryFromAnywhere}
              />
            )}

            {/* 4. Category Strip & Flash Sale Product Grid */}
            <section ref={catalogSectionRef} className="pt-5 sm:pt-7 space-y-4 sm:space-y-5">
              {/* Horizontal Scrollable Category Filter Chips */}
              <div
                role="tablist"
                aria-label="Product categories"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'all'}
                  onClick={() => setSelectedCategory('all')}
                  className={`min-h-[38px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#F97316] text-white shadow-xs shadow-orange-500/25'
                      : 'bg-[#F8FAFC] text-[#111827] border border-slate-200 hover:border-orange-300 hover:text-[#EA580C]'
                  }`}
                >
                  {t.categories.all}
                </button>
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`min-h-[38px] px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#F97316] text-white shadow-xs shadow-orange-500/25'
                          : 'bg-[#F8FAFC] text-[#111827] border border-slate-200 hover:border-orange-300 hover:text-[#EA580C]'
                      }`}
                    >
                      {cat.name[lang] || cat.name.en}
                    </button>
                  );
                })}
              </div>

              {/* Flash Sale Section Header with Live Countdown Timer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <h2 className="text-lg sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                    {searchQuery.trim()
                      ? `${t.showingResults}: "${searchQuery.trim()}"`
                      : selectedCategory === 'all'
                        ? t.flashSaleTitle
                        : getCategoryDisplayName(selectedCategory, categories, lang, t.categories)}
                  </h2>

                  {!searchQuery.trim() && selectedCategory === 'all' && (
                    <FlashSaleCountdown lang={lang} endsInLabel={t.endsIn} />
                  )}
                </div>

                {selectedCategory === 'all' && !searchQuery.trim() ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('categories');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-xs sm:text-sm font-extrabold text-[#F97316] hover:text-[#EA580C] whitespace-nowrap cursor-pointer"
                  >
                    {t.viewMore}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#F97316] hover:text-[#EA580C] whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.resetFilters}</span>
                  </button>
                )}
              </div>

              {/* 2-Column Mobile / 3-4 Column Desktop Product Grid */}
              {filteredProducts.length === 0 ? (
                <div className="py-12 px-6 rounded-3xl bg-[#F8FAFC] border border-slate-200 text-center">
                  <SearchX className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                  <h3 className="text-base font-extrabold text-[#111827]">
                    {t.noProductsTitle}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                    {t.noProductsSubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                    }}
                    className="mt-4 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-bold cursor-pointer"
                  >
                    {t.resetFilters}
                  </button>
                </div>
              ) : (
                <div
                  data-testid="product-grid"
                  className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5"
                >
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      lang={lang}
                      t={t}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onOpenDetail={setSelectedProduct}
                      onToggleWishlist={toggleWishlist}
                      onAddToCart={(p) => addToCart(p, 1)}
                      onOrderNow={(p) => handleOrderNow(p, 1)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* 5b. Authenticity, Delivery & Return FAQ (Synchronized with FAQPage JSON-LD) */}
            <StoreFaqSection lang={lang} settings={publicSettings} />
          </>
        )}

        {activeTab === 'categories' && (
          <CategoriesView
            lang={lang}
            t={t}
            products={mergedProducts.filter((p) => p.published !== false)}
            categories={mergedCategories}
            selectedCategory={selectedCategory}
            wishlistIds={wishlistIds}
            onSelectCategory={setSelectedCategory}
            onOpenDetail={setSelectedProduct}
            onToggleWishlist={toggleWishlist}
            onAddToCart={(p) => addToCart(p, 1)}
            onOrderNow={(p) => handleOrderNow(p, 1)}
          />
        )}

        {activeTab === 'account' && (
          <AccountView
            lang={lang}
            t={t}
            authReady={authReady}
            isSignedIn={isSignedIn}
            panelRole={panelAccess?.role || null}
            photoURL={user?.photoURL}
            profile={activeProfile}
            orders={allOrders}
            onOpenAuth={handleOpenAuthModal}
            onOpenAdmin={handleOpenAdmin}
            onSignOut={handleSignOut}
            onSaveProfile={handleSaveProfile}
            onViewReceipt={(order) => setReceiptOrder(order)}
            onCancelOrder={handleCancelOrder}
          />
        )}
        </>
        )}
      </main>

      {/* 6. Store Footer with CMS Policy Pages & Store Info */}
      <Footer
        lang={lang}
        t={t}
        categories={mergedCategories}
        cmsPages={erpState.cmsPages}
        storeSettings={effectivePublicSettings}
        onSelectCategory={handleSelectCategoryFromAnywhere}
        onOpenTracking={() => {
          setTrackingInitialId('');
          setTrackingOpen(true);
        }}
        onOpenCmsPage={(page) => setActiveCmsPage(page)}
      />

      {/* 7. Floating WhatsApp Button & Fixed 4-Tab Mobile Bottom Nav */}
      {activeTab !== 'admin' && (
        <div className="print:hidden">
          <FloatingWhatsApp t={t} />
        </div>
      )}
      <BottomNav
        activeTab={cartOpen ? 'cart' : activeTab}
        cartCount={cartCount}
        lang={lang}
        t={t}
        onSelectTab={(tab) => {
          setCartOpen(false);
          setActiveLandingSlug(null);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCart={() => {
          setCheckoutFraudError(null);
          setCartOpen(true);
        }}
      />

      {/* 5. Product Detail Bottom-Sheet Modal (Gallery + Variants + Reviews) */}
      <ProductDetailModal
        product={selectedProduct}
        lang={lang}
        t={t}
        isWishlisted={selectedProduct ? wishlistIds.includes(selectedProduct.id) : false}
        reviews={
          selectedProduct
            ? erpState.reviews.filter(
                (r) => r.productId === selectedProduct.id && r.status === 'approved'
              )
            : []
        }
        defaultReviewerName={activeProfile?.displayName || user?.displayName || ''}
        onClose={() => setSelectedProduct(null)}
        onToggleWishlist={toggleWishlist}
        onAddToCart={addToCart}
        onOrderCod={handleOrderNow}
        onSubmitReview={handleSubmitCustomerReview}
      />

      {/* CMS & Policy Page Reader Modal */}
      <CmsPageModal
        page={activeCmsPage}
        lang={lang}
        onClose={() => setActiveCmsPage(null)}
      />

      {/* Slide-Over Cart & COD Checkout Drawer (Coupons + Tax + Incomplete Capture + Fraud Guard) */}
      <CartCheckoutDrawer
        open={cartOpen}
        lang={lang}
        t={t}
        lines={cartLines}
        initialForm={initialCheckoutForm}
        deliveryFees={{
          brahmanbaria: effectivePublicSettings.brahmanbariaDeliveryFee,
          outside: effectivePublicSettings.outsideDeliveryFee,
        }}
        coupons={erpState.coupons}
        taxRatePercent={effectivePublicSettings.taxRatePercent ?? 0}
        fraudError={checkoutFraudError}
        submitting={placingOrder}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeFromCart}
        onCaptureIncompleteOrder={handleCaptureIncompleteOrder}
        onSubmitOrder={handlePlaceOrder}
      />

      {/* Order Confirmation Receipt Modal */}
      <OrderReceiptModal
        order={receiptOrder}
        lang={lang}
        t={t}
        onClose={() => setReceiptOrder(null)}
        onTrackOrder={(orderId) => {
          setReceiptOrder(null);
          setTrackingInitialId(orderId);
          setTrackingOpen(true);
        }}
      />

      {/* Order Tracking Modal */}
      <OrderTrackingModal
        open={trackingOpen}
        initialOrderId={trackingInitialId}
        lang={lang}
        t={t}
        orders={allOrders}
        onLookupCloudOrder={lookupOrderInFirestore}
        onSelectReceipt={(order) => setReceiptOrder(order)}
        onClose={() => setTrackingOpen(false)}
      />

      {/* Wishlist Slide-Over Drawer */}
      <WishlistDrawer
        open={wishlistOpen}
        lang={lang}
        t={t}
        products={wishlistProducts}
        onClose={() => setWishlistOpen(false)}
        onRemove={toggleWishlist}
        onAddToCart={(p) => addToCart(p, 1)}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      {/* Navigation Menu Drawer */}
      <MenuDrawer
        open={menuOpen}
        lang={lang}
        t={t}
        categories={categories}
        selectedCategory={selectedCategory}
        panelRole={panelAccess?.role || null}
        onClose={() => setMenuOpen(false)}
        onSelectCategory={handleSelectCategoryFromAnywhere}
        onToggleLanguage={setLang}
        onOpenTracking={() => {
          setTrackingInitialId('');
          setTrackingOpen(true);
        }}
        onOpenAdmin={handleOpenAdmin}
      />

      {/* Login / Register Modal (Username/Phone + Password & Separate Google Sign-In) */}
      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        lang={lang}
        t={t}
        googleLoading={authLoading}
        serverError={authError}
        onClose={() => setAuthModalOpen(false)}
        onLoginSubmit={handlePasswordLogin}
        onRegisterSubmit={handlePasswordRegister}
        onGoogleSignIn={handleGoogleSignIn}
        onClearError={handleClearAuthError}
      />

      {/* Polite Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 left-1/2 -translate-x-1/2 md:bottom-6 z-50 px-4 py-2.5 rounded-full bg-[#111827] text-white text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2 max-w-[90vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-[#F97316] shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
