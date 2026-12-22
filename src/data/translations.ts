import type { CategoryId, Language, OrderStatus } from '../types/store';

export interface StoreTranslations {
  brandFirst: string;
  brandSecond: string;
  brandFull: string;
  announcement: string;
  searchPlaceholder: string;
  searchButton: string;
  clearSearch: string;
  trackOrder: string;
  wishlist: string;
  openMenu: string;
  closeAnnouncement: string;
  heroSlide1Title: string;
  heroSlide1Subtitle: string;
  heroSlide1Cta: string;
  heroSlide2Title: string;
  heroSlide2Subtitle: string;
  heroSlide2Cta: string;
  heroSlide2Secondary: string;
  flashSaleTitle: string;
  endsIn: string;
  viewMore: string;
  viewLess: string;
  allProductsTitle: string;
  showingResults: string;
  noProductsTitle: string;
  noProductsSubtitle: string;
  resetFilters: string;
  inStockSuffix: string;
  addToCart: string;
  orderNow: string;
  addedToCartToast: string;
  wishlistAddedToast: string;
  wishlistRemovedToast: string;
  navHome: string;
  navCategories: string;
  navCart: string;
  navAccount: string;
  quantity: string;
  skinTypeLabel: string;
  usageGuideLabel: string;
  ingredientsLabel: string;
  originLabel: string;
  orderOnWhatsApp: string;
  cashOnDeliveryBtn: string;
  deliveryInfoNote: string;
  cartTitle: string;
  emptyCartTitle: string;
  emptyCartSubtitle: string;
  continueShopping: string;
  checkoutSectionTitle: string;
  customerNameLabel: string;
  customerNamePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  addressLabel: string;
  addressPlaceholder: string;
  deliveryZoneLabel: string;
  zoneBrahmanbariaTitle: string;
  zoneBrahmanbariaSub: string;
  zoneOutsideTitle: string;
  zoneOutsideSub: string;
  subtotalLabel: string;
  deliveryChargeLabel: string;
  totalPayableLabel: string;
  codNote: string;
  confirmOrderBtn: string;
  placingOrder: string;
  receiptTitle: string;
  receiptSubtitle: string;
  orderIdLabel: string;
  orderStatusLabel: string;
  customerDetailsLabel: string;
  itemsOrderedLabel: string;
  sendOrderWhatsApp: string;
  copyOrderId: string;
  copied: string;
  trackModalTitle: string;
  trackInputPlaceholder: string;
  trackSearchBtn: string;
  trackNotFound: string;
  trackRecentOrders: string;
  trackNoRecent: string;
  accountSignedOutTitle: string;
  accountSignedOutSubtitle: string;
  loginBtn: string;
  registerBtn: string;
  signingIn: string;
  signOutBtn: string;
  savedAddressTitle: string;
  districtLabel: string;
  districtPlaceholder: string;
  saveAddressBtn: string;
  addressSavedToast: string;
  authLoginHeading: string;
  authRegisterHeading: string;
  authCloseModal: string;
  authFullNameLabel: string;
  authFullNamePlaceholder: string;
  authIdentifierLoginLabel: string;
  authIdentifierRegisterLabel: string;
  authIdentifierPlaceholder: string;
  authPasswordLabel: string;
  authPasswordPlaceholder: string;
  authConfirmPasswordLabel: string;
  authConfirmPasswordPlaceholder: string;
  authShowPassword: string;
  authHidePassword: string;
  authShowConfirmPassword: string;
  authHideConfirmPassword: string;
  authCreateAccountBtn: string;
  authCreatingAccount: string;
  authLoggingIn: string;
  authOrDivider: string;
  authContinueGoogle: string;
  orderHistoryTitle: string;
  noOrdersYet: string;
  viewReceipt: string;
  cancelOrder: string;
  guestOrdersNote: string;
  footerLocation: string;
  footerSupportLabel: string;
  footerCodBadge: string;
  footerRights: string;
  categoriesHeading: string;
  categoriesSubtitle: string;
  itemsCountLabel: string;
  menuTitle: string;
  menuShopByCategory: string;
  menuLanguageLabel: string;
  menuDeliveryRates: string;
  wishlistEmptyTitle: string;
  wishlistEmptySubtitle: string;
  moveToCart: string;
  remove: string;
  whatsappFloatLabel: string;
  adminDashboardTitle: string;
  adminDashboardBtn: string;
  adminDashboardSubtitle: string;
  adminAccessDenied: string;
  categories: Record<CategoryId, string>;
  statuses: Record<OrderStatus, string>;
}

export const TRANSLATIONS: Record<Language, StoreTranslations> = {
  en: {
    brandFirst: 'Ashol Product',
    brandSecond: 'Shop',
    brandFull: 'Ashol Product Shop',
    announcement: 'Authentic Cosmetics · Cash on Delivery · Brahmanbaria ৳70 · Outside ৳120',
    searchPlaceholder: 'Search Sakura Mask, Face Wash, Serum, Cream...',
    searchButton: 'Search',
    clearSearch: 'Clear search',
    trackOrder: 'Track Order',
    wishlist: 'Wishlist',
    openMenu: 'Open menu',
    closeAnnouncement: 'Dismiss announcement',
    heroSlide1Title: 'Original Skincare & Cosmetics',
    heroSlide1Subtitle: 'Trusted Quality with Fast Cash on Delivery',
    heroSlide1Cta: 'Shop Now',
    heroSlide2Title: 'Glow Combos & Flash Deals',
    heroSlide2Subtitle: 'Brahmanbaria ৳70 · All Bangladesh ৳120',
    heroSlide2Cta: 'Order on WhatsApp',
    heroSlide2Secondary: 'View Combos',
    flashSaleTitle: 'Flash Sale ⚡',
    endsIn: 'Ends in',
    viewMore: 'View More >',
    viewLess: 'Show Less',
    allProductsTitle: 'Authentic Skincare Collection',
    showingResults: 'Showing results',
    noProductsTitle: 'No matching products found',
    noProductsSubtitle: 'Try searching for Sakura Mask, Face Wash, Serum, or browse all categories.',
    resetFilters: 'Show All Products',
    inStockSuffix: 'in stock',
    addToCart: 'Add to Cart',
    orderNow: 'Order Now',
    addedToCartToast: 'Added to your cart',
    wishlistAddedToast: 'Saved to wishlist',
    wishlistRemovedToast: 'Removed from wishlist',
    navHome: 'Home',
    navCategories: 'Categories',
    navCart: 'Cart',
    navAccount: 'Account',
    quantity: 'Quantity',
    skinTypeLabel: 'Suitable Skin Type',
    usageGuideLabel: 'How to Use',
    ingredientsLabel: 'Key Ingredients',
    originLabel: 'Authenticity & Origin',
    orderOnWhatsApp: 'Order on WhatsApp',
    cashOnDeliveryBtn: 'Cash on Delivery',
    deliveryInfoNote: 'Pay cash when you receive your parcel. Brahmanbaria ৳70 · Outside ৳120.',
    cartTitle: 'Cart & Cash on Delivery',
    emptyCartTitle: 'Your cart is empty',
    emptyCartSubtitle: 'Add authentic skincare and cosmetics to place a fast Cash on Delivery order.',
    continueShopping: 'Continue Shopping',
    checkoutSectionTitle: 'Cash on Delivery Details',
    customerNameLabel: 'Customer Name',
    customerNamePlaceholder: 'e.g. Tasnim Akter',
    phoneLabel: 'Phone Number (Bangladesh)',
    phonePlaceholder: 'e.g. 017XXXXXXXX',
    addressLabel: 'House / Village / Road / Area',
    addressPlaceholder: 'e.g. House 12, Road 4, College Para',
    deliveryZoneLabel: 'Select Delivery Zone',
    zoneBrahmanbariaTitle: 'Inside Brahmanbaria - ৳70',
    zoneBrahmanbariaSub: 'Fast 24-hour doorstep delivery',
    zoneOutsideTitle: 'Outside Brahmanbaria - ৳120',
    zoneOutsideSub: '2–3 days nationwide courier',
    subtotalLabel: 'Subtotal',
    deliveryChargeLabel: 'Delivery Charge',
    totalPayableLabel: 'Total Payable (COD)',
    codNote: '100% Authentic Seal · Pay Cash Upon Delivery',
    confirmOrderBtn: 'Confirm Cash on Delivery Order',
    placingOrder: 'Confirming Order...',
    receiptTitle: 'Order Confirmation Receipt',
    receiptSubtitle: 'Thank you for shopping with Ashol Product Shop!',
    orderIdLabel: 'Order ID',
    orderStatusLabel: 'Status',
    customerDetailsLabel: 'Delivery Information',
    itemsOrderedLabel: 'Order Summary',
    sendOrderWhatsApp: 'Send Order on WhatsApp',
    copyOrderId: 'Copy Order ID',
    copied: 'Copied!',
    trackModalTitle: 'Track Your Order',
    trackInputPlaceholder: 'Enter Order ID (e.g. APS-261216-4821)',
    trackSearchBtn: 'Track',
    trackNotFound: 'No order found with this ID on your account or device. Contact us on WhatsApp 01789631882 for instant help.',
    trackRecentOrders: 'Your Recent Orders',
    trackNoRecent: 'No orders placed yet. Place an order to track it here.',
    accountSignedOutTitle: 'Sign in to view your account',
    accountSignedOutSubtitle:
      'Manage your profile, saved Bangladesh delivery address, order history, and tracking.',
    loginBtn: 'Login',
    registerBtn: 'Register',
    signingIn: 'Connecting with Google...',
    signOutBtn: 'Sign Out',
    savedAddressTitle: 'Saved Bangladesh Delivery Address',
    districtLabel: 'District / Area',
    districtPlaceholder: 'e.g. Brahmanbaria, Dhaka, Chattogram',
    saveAddressBtn: 'Save Delivery Details',
    addressSavedToast: 'Delivery address saved to your profile',
    authLoginHeading: 'Welcome Back',
    authRegisterHeading: 'Create Your Account',
    authCloseModal: 'Close login modal',
    authFullNameLabel: 'Full Name',
    authFullNamePlaceholder: 'e.g. Nusrat Jahan',
    authIdentifierLoginLabel: 'Username, Email or Phone Number',
    authIdentifierRegisterLabel: 'Username or Bangladesh Phone Number',
    authIdentifierPlaceholder: 'e.g. 01XXXXXXXXX or username',
    authPasswordLabel: 'Password',
    authPasswordPlaceholder: 'Enter your password',
    authConfirmPasswordLabel: 'Confirm Password',
    authConfirmPasswordPlaceholder: 'Re-enter your password',
    authShowPassword: 'Show password',
    authHidePassword: 'Hide password',
    authShowConfirmPassword: 'Show confirm password',
    authHideConfirmPassword: 'Hide confirm password',
    authCreateAccountBtn: 'Create Account',
    authCreatingAccount: 'Creating Account...',
    authLoggingIn: 'Signing In...',
    authOrDivider: 'OR',
    authContinueGoogle: 'Continue with Google',
    orderHistoryTitle: 'Order History & Tracking',
    noOrdersYet: 'You have not placed any orders yet.',
    viewReceipt: 'View Receipt',
    cancelOrder: 'Cancel Order',
    guestOrdersNote: 'Recent Orders on This Device',
    footerLocation: 'Brahmanbaria & All Over Bangladesh',
    footerSupportLabel: 'WhatsApp Support',
    footerCodBadge: '100% Authentic · Cash on Delivery',
    footerRights: 'All rights reserved.',
    categoriesHeading: 'Shop by Category',
    categoriesSubtitle: 'Curated original skincare routines for every skin concern.',
    itemsCountLabel: 'products',
    menuTitle: 'Store Menu',
    menuShopByCategory: 'Browse Categories',
    menuLanguageLabel: 'Language / ভাষা',
    menuDeliveryRates: 'Delivery Charges: Brahmanbaria ৳70 · Outside ৳120',
    wishlistEmptyTitle: 'Your wishlist is empty',
    wishlistEmptySubtitle: 'Tap the heart icon on any skincare product to save it for later.',
    moveToCart: 'Add to Cart',
    remove: 'Remove',
    whatsappFloatLabel: 'Chat on WhatsApp',
    adminDashboardTitle: 'Admin Dashboard',
    adminDashboardBtn: 'Admin Dashboard',
    adminDashboardSubtitle: 'Manage products, categories, hero banners, COD orders, and profit.',
    adminAccessDenied: 'Access Denied: You do not have permission to view this page.',
    categories: {
      all: 'All',
      'face-wash': 'Face Wash',
      masks: 'Sleeping & Sheet Masks',
      serums: 'Serums',
      moisturizers: 'Moisturizers',
      sunscreens: 'Sunscreens',
      combos: 'Combos',
    },
    statuses: {
      pending: 'Order Confirmed · Preparing Shipment',
      confirmed: 'Verified & Packed',
      ready_to_ship: 'Ready to Ship',
      shipped: 'Out for Delivery',
      delivered: 'Delivered',
      hold: 'On Hold',
      returned: 'Returned',
      cancelled: 'Cancelled',
    },
  },
  bn: {
    brandFirst: 'আসল প্রোডাক্ট',
    brandSecond: 'শপ',
    brandFull: 'আসল প্রোডাক্ট শপ',
    announcement: 'অথেন্টিক কসমেটিকস · ক্যাশ অন ডেলিভারি · ব্রাহ্মণবাড়িয়া ৳৭০ · বাইরে ৳১২০',
    searchPlaceholder: 'সাকুরা মাস্ক, ফেস ওয়াশ, সিরাম, ক্রিম খুঁজুন...',
    searchButton: 'খুঁজুন',
    clearSearch: 'সার্চ মুছুন',
    trackOrder: 'অর্ডার ট্র্যাক',
    wishlist: 'উইশলিস্ট',
    openMenu: 'মেনু খুলুন',
    closeAnnouncement: 'বার্তা বন্ধ করুন',
    heroSlide1Title: 'আসল স্কিনকেয়ার ও কসমেটিকস',
    heroSlide1Subtitle: 'বিশ্বস্ত মান ও দ্রুত ক্যাশ অন ডেলিভারি',
    heroSlide1Cta: 'এখনই কিনুন',
    heroSlide2Title: 'গ্লো কম্বো ও ফ্ল্যাশ ডিলস',
    heroSlide2Subtitle: 'ব্রাহ্মণবাড়িয়া ৳৭০ · সারা বাংলাদেশ ৳১২০',
    heroSlide2Cta: 'হোয়াটসঅ্যাপে অর্ডার',
    heroSlide2Secondary: 'কম্বো দেখুন',
    flashSaleTitle: 'ফ্ল্যাশ সেল ⚡',
    endsIn: 'শেষ হতে বাকি',
    viewMore: 'আরও দেখুন >',
    viewLess: 'কম দেখুন',
    allProductsTitle: 'অথেন্টিক স্কিনকেয়ার কালেকশন',
    showingResults: 'ফলাফল দেখানো হচ্ছে',
    noProductsTitle: 'কোনো প্রোডাক্ট পাওয়া যায়নি',
    noProductsSubtitle: 'সাকুরা মাস্ক, ফেস ওয়াশ বা সিরাম লিখে খুঁজুন অথবা সব প্রোডাক্ট দেখুন।',
    resetFilters: 'সব প্রোডাক্ট দেখুন',
    inStockSuffix: 'টি স্টকে আছে',
    addToCart: 'কার্টে যোগ করুন',
    orderNow: 'অর্ডার করুন',
    addedToCartToast: 'কার্টে যোগ করা হয়েছে',
    wishlistAddedToast: 'উইশলিস্টে সেভ হয়েছে',
    wishlistRemovedToast: 'উইশলিস্ট থেকে সরানো হয়েছে',
    navHome: 'হোম',
    navCategories: 'ক্যাটাগরি',
    navCart: 'কার্ট',
    navAccount: 'অ্যাকাউন্ট',
    quantity: 'পরিমাণ',
    skinTypeLabel: 'উপযোগী ত্বকের ধরন',
    usageGuideLabel: 'ব্যবহারের নিয়ম',
    ingredientsLabel: 'মূল উপাদানসমূহ',
    originLabel: 'অথেন্টিসিটি ও অরিজিন',
    orderOnWhatsApp: 'হোয়াটসঅ্যাপে অর্ডার করুন',
    cashOnDeliveryBtn: 'ক্যাশ অন ডেলিভারি',
    deliveryInfoNote: 'পণ্য হাতে পেয়ে টাকা পরিশোধ করুন। ব্রাহ্মণবাড়িয়া ৳৭০ · বাইরে ৳১২০।',
    cartTitle: 'কার্ট ও ক্যাশ অন ডেলিভারি',
    emptyCartTitle: 'আপনার কার্ট খালি',
    emptyCartSubtitle: 'দ্রুত ক্যাশ অন ডেলিভারি অর্ডার করতে আসল স্কিনকেয়ার পণ্য কার্টে যোগ করুন।',
    continueShopping: 'শপিং চালিয়ে যান',
    checkoutSectionTitle: 'ক্যাশ অন ডেলিভারি তথ্য',
    customerNameLabel: 'ক্রেতার নাম',
    customerNamePlaceholder: 'যেমন: তাসনিম আক্তার',
    phoneLabel: 'মোবাইল নম্বর (বাংলাদেশ)',
    phonePlaceholder: 'যেমন: 017XXXXXXXX',
    addressLabel: 'বাসা / গ্রাম / রোড / এলাকা',
    addressPlaceholder: 'যেমন: বাসা ১২, কলেজ পাড়া, বাজার রোড',
    deliveryZoneLabel: 'ডেলিভারি জোন নির্বাচন করুন',
    zoneBrahmanbariaTitle: 'ব্রাহ্মণবাড়িয়ার ভিতরে - ৳৭০',
    zoneBrahmanbariaSub: 'দ্রুত ২৪ ঘণ্টার হোম ডেলিভারি',
    zoneOutsideTitle: 'ব্রাহ্মণবাড়িয়ার বাইরে - ৳১২০',
    zoneOutsideSub: '২–৩ দিনে সারা বাংলাদেশে কুরিয়ার',
    subtotalLabel: 'সাবটোটাল',
    deliveryChargeLabel: 'ডেলিভারি চার্জ',
    totalPayableLabel: 'মোট পরিশোধযোগ্য (COD)',
    codNote: '১০০% অথেন্টিক গ্যারান্টি · পণ্য হাতে পেয়ে পেমেন্ট',
    confirmOrderBtn: 'ক্যাশ অন ডেলিভারি অর্ডার কনফার্ম করুন',
    placingOrder: 'অর্ডার কনফার্ম হচ্ছে...',
    receiptTitle: 'অর্ডার কনফার্মেশন রিসিট',
    receiptSubtitle: 'আসল প্রোডাক্ট শপ থেকে কেনাকাটার জন্য ধন্যবাদ!',
    orderIdLabel: 'অর্ডার আইডি',
    orderStatusLabel: 'অবস্থা',
    customerDetailsLabel: 'ডেলিভারি তথ্য',
    itemsOrderedLabel: 'অর্ডার বিবরণ',
    sendOrderWhatsApp: 'হোয়াটসঅ্যাপে অর্ডার পাঠান',
    copyOrderId: 'আইডি কপি করুন',
    copied: 'কপি হয়েছে!',
    trackModalTitle: 'অর্ডার ট্র্যাক করুন',
    trackInputPlaceholder: 'অর্ডার আইডি লিখুন (যেমন: APS-261216-4821)',
    trackSearchBtn: 'খুঁজুন',
    trackNotFound: 'এই আইডিতে কোনো অর্ডার পাওয়া যায়নি। দ্রুত সহায়তার জন্য হোয়াটসঅ্যাপে যোগাযোগ করুন: 01789631882।',
    trackRecentOrders: 'আপনার সাম্প্রতিক অর্ডারসমূহ',
    trackNoRecent: 'এখনো কোনো অর্ডার করা হয়নি। অর্ডার করলে এখানে ট্র্যাক করতে পারবেন।',
    accountSignedOutTitle: 'অ্যাকাউন্ট দেখতে সাইন ইন করুন',
    accountSignedOutSubtitle:
      'আপনার প্রোফাইল, সেভ করা ডেলিভারি ঠিকানা, অর্ডার হিস্ট্রি ও ট্র্যাকিং সহজে পরিচালনা করুন।',
    loginBtn: 'লগইন',
    registerBtn: 'রেজিস্টার',
    signingIn: 'গুগল দিয়ে যুক্ত হচ্ছে...',
    signOutBtn: 'সাইন আউট',
    savedAddressTitle: 'সেভ করা ডেলিভারি ঠিকানা',
    districtLabel: 'জেলা / এলাকা',
    districtPlaceholder: 'যেমন: ব্রাহ্মণবাড়িয়া, ঢাকা, চট্টগ্রাম',
    saveAddressBtn: 'ঠিকানা সেভ করুন',
    addressSavedToast: 'ডেলিভারি ঠিকানা প্রোফাইলে সেভ হয়েছে',
    authLoginHeading: 'অ্যাকাউন্টে লগইন করুন',
    authRegisterHeading: 'নতুন অ্যাকাউন্ট তৈরি করুন',
    authCloseModal: 'লগইন ফর্ম বন্ধ করুন',
    authFullNameLabel: 'পুরো নাম',
    authFullNamePlaceholder: 'যেমন: নুসরাত জাহান',
    authIdentifierLoginLabel: 'ইউজারনেম, ইমেইল বা মোবাইল নম্বর',
    authIdentifierRegisterLabel: 'ইউজারনেম অথবা বাংলাদেশি মোবাইল নম্বর',
    authIdentifierPlaceholder: 'যেমন: 01XXXXXXXXX অথবা username',
    authPasswordLabel: 'পাসওয়ার্ড',
    authPasswordPlaceholder: 'আপনার পাসওয়ার্ড লিখুন',
    authConfirmPasswordLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
    authConfirmPasswordPlaceholder: 'পুনরায় পাসওয়ার্ড লিখুন',
    authShowPassword: 'পাসওয়ার্ড দেখুন',
    authHidePassword: 'পাসওয়ার্ড লুকান',
    authShowConfirmPassword: 'নিশ্চিত পাসওয়ার্ড দেখুন',
    authHideConfirmPassword: 'নিশ্চিত পাসওয়ার্ড লুকান',
    authCreateAccountBtn: 'অ্যাকাউন্ট তৈরি করুন',
    authCreatingAccount: 'অ্যাকাউন্ট তৈরি হচ্ছে...',
    authLoggingIn: 'লগইন হচ্ছে...',
    authOrDivider: 'অথবা',
    authContinueGoogle: 'গুগল দিয়ে চালিয়ে যান',
    orderHistoryTitle: 'অর্ডার হিস্ট্রি ও ট্র্যাকিং',
    noOrdersYet: 'আপনার এখনো কোনো অর্ডার নেই।',
    viewReceipt: 'রিসিট দেখুন',
    cancelOrder: 'অর্ডার বাতিল',
    guestOrdersNote: 'এই ডিভাইসের সাম্প্রতিক অর্ডারসমূহ',
    footerLocation: 'ব্রাহ্মণবাড়িয়া ও সারা বাংলাদেশ',
    footerSupportLabel: 'হোয়াটসঅ্যাপ সাপোর্ট',
    footerCodBadge: '১০০% অথেন্টিক · ক্যাশ অন ডেলিভারি',
    footerRights: 'সর্বস্বত্ব সংরক্ষিত।',
    categoriesHeading: 'ক্যাটাগরি অনুযায়ী শপিং',
    categoriesSubtitle: 'প্রতিটি ত্বকের যত্নে বাছাইকৃত ১০০% আসল কসমেটিকস।',
    itemsCountLabel: 'টি প্রোডাক্ট',
    menuTitle: 'স্টোর মেনু',
    menuShopByCategory: 'ক্যাটাগরি দেখুন',
    menuLanguageLabel: 'ভাষা / Language',
    menuDeliveryRates: 'ডেলিভারি চার্জ: ব্রাহ্মণবাড়িয়া ৳৭০ · বাইরে ৳১২০',
    wishlistEmptyTitle: 'আপনার উইশলিস্ট খালি',
    wishlistEmptySubtitle: 'পছন্দের যেকোনো পণ্যের হার্ট আইকনে ট্যাপ করে সেভ করে রাখুন।',
    moveToCart: 'কার্টে যোগ করুন',
    remove: 'মুছুন',
    whatsappFloatLabel: 'হোয়াটসঅ্যাপে চ্যাট করুন',
    adminDashboardTitle: 'অ্যাডমিন ড্যাশবোর্ড',
    adminDashboardBtn: 'অ্যাডমিন ড্যাশবোর্ড',
    adminDashboardSubtitle: 'প্রোডাক্ট, ক্যাটাগরি, হিরো ব্যানার, COD অর্ডার এবং লাভ-খরচ পরিচালনা করুন।',
    adminAccessDenied: 'অ্যাক্সেস ডিনাইড: এই পেজে প্রবেশের অনুমতি আপনার নেই।',
    categories: {
      all: 'সব',
      'face-wash': 'ফেস ওয়াশ',
      masks: 'স্লিপিং ও শিট মাস্ক',
      serums: 'সিরাম',
      moisturizers: 'ময়েশ্চারাইজার',
      sunscreens: 'সানস্ক্রিন',
      combos: 'কম্বো প্যাক',
    },
    statuses: {
      pending: 'অর্ডার কনফার্ম · প্যাকিং চলছে',
      confirmed: 'ভেরিফায়েড ও প্যাকড',
      ready_to_ship: 'শিপের জন্য প্রস্তুত',
      shipped: 'ডেলিভারির পথে',
      delivered: 'ডেলিভারি সম্পন্ন',
      hold: 'হোল্ড',
      returned: 'রিটার্ন হয়েছে',
      cancelled: 'বাতিল হয়েছে',
    },
  },
};
