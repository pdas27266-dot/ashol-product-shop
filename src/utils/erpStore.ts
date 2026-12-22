import type {
  AdminCoupon,
  CmsPageRecord,
  CourierAccountConfig,
  CustomerReview,
  ErpStateBundle,
  LandingPageRecord,
} from '../types/store';
import { DEFAULT_SMS_TEMPLATES } from './erpEngine';

const ERP_STORAGE_KEY = 'ashol_erp_state_v1';

export function createDefaultCmsPages(): CmsPageRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'cms_about',
      slug: 'about-us',
      titleEn: 'About Us',
      titleBn: 'আমাদের সম্পর্কে',
      contentEn:
        'Ashol Product Shop is a trusted Bangladesh skincare & cosmetics storefront based in Brahmanbaria. Every product is 100% authentic, sourced directly from verified importers and sealed with batch verification before dispatch. We deliver across all 64 districts with Cash on Delivery.',
      contentBn:
        'আসল প্রোডাক্ট শপ বাংলাদেশের একটি বিশ্বস্ত স্কিনকেয়ার ও কসমেটিক্স স্টোর (ব্রাহ্মণবাড়িয়া)। আমাদের প্রতিটি প্রোডাক্ট ১০০% অথেন্টিক ও সিলড। আমরা সারাদেশের ৬৪ জেলায় ক্যাশ অন ডেলিভারিতে দ্রুত পার্সেল পৌঁছে দিই।',
      isSystemPage: true,
      published: true,
      updatedAtIso: now,
    },
    {
      id: 'cms_contact',
      slug: 'contact-us',
      titleEn: 'Contact Us',
      titleBn: 'যোগাযোগ করুন',
      contentEn:
        'Need skincare advice or help with an order? Call or WhatsApp us at 01789631882 (10:00 AM – 10:00 PM daily). Store Desk: Brahmanbaria Sadar, Brahmanbaria, Bangladesh. Email: support@asholproductshop.xyz',
      contentBn:
        'প্রোডাক্ট পরামর্শ বা অর্ডার সংক্রান্ত যেকোনো সহায়তার জন্য কল বা হোয়াটসঅ্যাপ করুন: ০১৭৮৯৬৩১৮৮২ (প্রতিদিন সকাল ১০টা – রাত ১০টা)। ঠিকানা: ব্রাহ্মণবাড়িয়া সদর, ব্রাহ্মণবাড়িয়া। ইমেইল: support@asholproductshop.xyz',
      isSystemPage: true,
      published: true,
      updatedAtIso: now,
    },
    {
      id: 'cms_privacy',
      slug: 'privacy-policy',
      titleEn: 'Privacy Policy',
      titleBn: 'প্রাইভেসি পলিসি',
      contentEn:
        'We collect only the customer name, phone number, and delivery address needed to process and deliver your Cash on Delivery orders. Your personal details are never sold to third parties and are shared only with our courier partners (Steadfast, Pathao, RedX) for parcel delivery.',
      contentBn:
        'অর্ডার প্রসেস ও ডেলিভারির জন্য শুধু আপনার নাম, মোবাইল নম্বর এবং ঠিকানা সংগ্রহ করা হয়। আপনার ব্যক্তিগত তথ্য কখনোই তৃতীয় পক্ষের কাছে বিক্রি করা হয় না; শুধুমাত্র কুরিয়ার ডেলিভারির প্রয়োজনে ব্যবহার করা হয়।',
      isSystemPage: true,
      published: true,
      updatedAtIso: now,
    },
    {
      id: 'cms_terms',
      slug: 'terms-conditions',
      titleEn: 'Terms & Conditions',
      titleBn: 'শর্তাবলী',
      contentEn:
        'All prices are listed in Bangladeshi Taka (BDT). Orders are verified by phone or SMS before courier dispatch. Please inspect your parcel in front of the delivery rider upon arrival. Fake or abusive orders may be restricted to protect genuine shoppers.',
      contentBn:
        'সকল মূল্য বাংলাদেশি টাকায় (৳) প্রদর্শিত। কুরিয়ারে পাঠানোর আগে ফোন বা এসএমএস-এর মাধ্যমে অর্ডার নিশ্চিত করা হয়। ডেলিভারি ম্যানের সামনে পার্সেল চেক করে গ্রহণ করুন।',
      isSystemPage: true,
      published: true,
      updatedAtIso: now,
    },
    {
      id: 'cms_return',
      slug: 'return-refund-policy',
      titleEn: 'Return & Refund Policy',
      titleBn: 'রিটার্ন ও রিফান্ড পলিসি',
      contentEn:
        'If you receive a damaged, leaked, or wrong item, please notify us immediately in front of the delivery rider or within 24 hours with an unboxing photo/video. Eligible replacements or full refunds are processed within 2–3 working days.',
      contentBn:
        'ভুল বা ক্ষতিগ্রস্ত প্রোডাক্ট পেলে ডেলিভারি ম্যানের সামনে অথবা ২৪ ঘণ্টার মধ্যে আনবক্সিং ছবি/ভিডিও সহ আমাদের হোয়াটসঅ্যাপে জানান। যাচাই সাপেক্ষে ২-৩ কর্মদিবসের মধ্যে রিপ্লেসমেন্ট বা রিফান্ড দেওয়া হয়।',
      isSystemPage: true,
      published: true,
      updatedAtIso: now,
    },
    {
      id: 'cms_delivery',
      slug: 'delivery-policy',
      titleEn: 'Delivery Policy',
      titleBn: 'ডেলিভারি পলিসি',
      contentEn:
        'Inside Brahmanbaria: ৳70 delivery fee, usually delivered within 24 hours. Outside Brahmanbaria (all 64 districts): ৳120 delivery fee, delivered within 2–4 working days via Steadfast, Pathao, or RedX with Cash on Delivery.',
      contentBn:
        'ব্রাহ্মণবাড়িয়ার ভিতরে ডেলিভারি চার্জ ৳৭০ (সাধারণত ২৪ ঘণ্টার মধ্যে ডেলিভারি)। ব্রাহ্মণবাড়িয়ার বাইরে সারাদেশে ৳১২০ (২-৪ কর্মদিবসের মধ্যে Steadfast, Pathao বা RedX কুরিয়ারে ক্যাশ অন ডেলিভারি)।',
      isSystemPage: true,
      published: true,
      updatedAtIso: now,
    },
    {
      id: 'cms_faq',
      slug: 'faq',
      titleEn: 'Frequently Asked Questions',
      titleBn: 'সাধারণ জিজ্ঞাসা (FAQ)',
      contentEn:
        'Q: Are products 100% original? A: Yes, all items are authentic and sealed.\nQ: Do I need to pay in advance? A: No, pay Cash on Delivery after receiving your parcel.\nQ: How do I track my order? A: Click "Track Order" in the header and enter your Order ID (APS-XXXXXX-XXXX).',
      contentBn:
        'প্রশ্ন: প্রোডাক্টগুলো কি ১০০% আসল? উত্তর: হ্যাঁ, প্রতিটি প্রোডাক্ট আসল ও সিল করা।\nপ্রশ্ন: অগ্রিম টাকা দিতে হবে? উত্তর: না, হাতে পেয়ে ক্যাশ অন ডেলিভারি দিন।\nপ্রশ্ন: অর্ডার ট্র্যাক করবো কীভাবে? উত্তর: উপরের "অর্ডার ট্র্যাক" বাটনে ক্লিক করে Order ID দিন।',
      isSystemPage: true,
      published: true,
      updatedAtIso: now,
    },
  ];
}

export function createDefaultCourierAccounts(): CourierAccountConfig[] {
  return [
    {
      id: 'cr_steadfast_main',
      provider: 'steadfast',
      accountName: 'Steadfast Main Merchant',
      envPrefix: 'STEADFAST',
      defaultChargeBrahmanbaria: 60,
      defaultChargeOutside: 110,
      active: true,
      sandboxMode: true,
      storeIdOrMerchant: 'ASHOL-SF-01',
    },
    {
      id: 'cr_pathao_main',
      provider: 'pathao',
      accountName: 'Pathao Parcel Express',
      envPrefix: 'PATHAO',
      defaultChargeBrahmanbaria: 65,
      defaultChargeOutside: 115,
      active: true,
      sandboxMode: true,
      storeIdOrMerchant: 'ASHOL-PT-01',
    },
    {
      id: 'cr_redx_main',
      provider: 'redx',
      accountName: 'RedX Nationwide COD',
      envPrefix: 'REDX',
      defaultChargeBrahmanbaria: 65,
      defaultChargeOutside: 120,
      active: true,
      sandboxMode: true,
      storeIdOrMerchant: 'ASHOL-RX-01',
    },
  ];
}

export function createDefaultCoupons(): AdminCoupon[] {
  return [
    {
      id: 'cpn_ashol10',
      code: 'ASHOL10',
      type: 'percent',
      value: 10,
      minSubtotal: 400,
      maxUsage: 500,
      expiresAtIso: '2027-12-31',
      active: true,
      usageCount: 12,
      description: '10% off orders ৳400+',
      createdAtIso: '2026-12-01T00:00:00.000Z',
    },
    {
      id: 'cpn_welcome50',
      code: 'WELCOME50',
      type: 'fixed',
      value: 50,
      minSubtotal: 500,
      maxUsage: 300,
      expiresAtIso: '2027-12-31',
      active: true,
      usageCount: 5,
      description: '৳50 instant off on orders ৳500+',
      createdAtIso: '2026-12-05T00:00:00.000Z',
    },
  ];
}

export function createDefaultReviews(): CustomerReview[] {
  return [
    {
      id: 'rev_seed_1',
      productId: 'sakura-sleeping-mask',
      productName: 'Sakura Sleeping Mask',
      customerName: 'Farhana Akter',
      rating: 5,
      comment:
        '100% original product! Skin feels super soft and hydrated the next morning. Fast delivery in Brahmanbaria.',
      verifiedPurchase: true,
      status: 'approved',
      adminReply: 'Thank you so much Farhana Apu! Happy to serve you authentic skincare.',
      repliedAtIso: '2026-12-18T10:00:00.000Z',
      createdAtIso: '2026-12-18T08:00:00.000Z',
    },
    {
      id: 'rev_seed_2',
      productId: 'niacinamide-10-serum',
      productName: 'Niacinamide 10% + Zinc Serum',
      customerName: 'Mim Chowdhury',
      rating: 5,
      comment: 'খুবই ভালো সিরাম, অয়েল কন্ট্রোল ও পোরস কমাতে দারুণ কাজ করছে। প্যাকিংও অনেক সুন্দর ছিল।',
      verifiedPurchase: true,
      status: 'approved',
      createdAtIso: '2026-12-20T12:30:00.000Z',
    },
  ];
}

export function createDefaultLandingPages(): LandingPageRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'lp_daily_glow',
      slug: 'daily-glow-offer',
      titleEn: 'Complete Daily Glow Skincare Routine — Special Combo Offer',
      titleBn: 'সম্পূর্ণ ডেইলি গ্লো স্কিনকেয়ার কম্বো — স্পেশাল অফার',
      subtitleEn:
        'Save ৳400 on our 4-step authentic routine. Cash on Delivery across all 64 districts of Bangladesh.',
      subtitleBn:
        '৪-স্টেপ অথেন্টিক স্কিনকেয়ার রুটিনে ৳৪০০ সাশ্রয়! সারাদেশের ৬৪ জেলায় ক্যাশ অন ডেলিভারি।',
      badgeText: 'LIMITED CAMPAIGN OFFER',
      productId: 'daily-glow-combo',
      highlights: [
        '100% Authentic Sealed Original Skincare Products',
        'Complete Cleanser + Serum + Glow Cream + SPF 50+ Protection',
        'No Advance Needed — Pay Cash on Delivery After Checking Parcel',
        'Fast 24h Delivery in Brahmanbaria & 2–4 Days Nationwide',
      ],
      ctaText: 'Order Combo Now (Cash on Delivery)',
      campaignTag: 'fb_glow_combo_q4',
      published: true,
      views: 148,
      ordersCount: 19,
      createdAtIso: now,
      updatedAtIso: now,
    },
  ];
}

export function createDefaultErpState(): ErpStateBundle {
  return {
    orderMeta: {},
    incompleteOrders: [],
    deletedCustomerPhones: [],
    reviews: createDefaultReviews(),
    coupons: createDefaultCoupons(),
    courierAccounts: createDefaultCourierAccounts(),
    courierBookings: [],
    landingPages: createDefaultLandingPages(),
    cmsPages: createDefaultCmsPages(),
    searchLogs: [
      {
        id: 'srch_seed_1',
        query: 'sakura mask',
        resultsCount: 1,
        lang: 'en',
        timestampIso: '2026-12-21T09:00:00.000Z',
      },
      {
        id: 'srch_seed_2',
        query: 'সানস্ক্রিন',
        resultsCount: 1,
        lang: 'bn',
        timestampIso: '2026-12-21T11:30:00.000Z',
      },
    ],
    stockHistory: [],
    activityLogs: [],
    smsTemplates: DEFAULT_SMS_TEMPLATES,
    smsLogs: [],
    notifications: [],
    extendedSettings: {
      storeNameEn: 'Ashol Product Shop',
      storeNameBn: 'আসল প্রোডাক্ট শপ',
      storeEmail: 'support@asholproductshop.xyz',
      storeAddressEn: 'Brahmanbaria Sadar, Brahmanbaria, Bangladesh',
      storeAddressBn: 'ব্রাহ্মণবাড়িয়া সদর, ব্রাহ্মণবাড়িয়া, বাংলাদেশ',
      facebookUrl: 'https://facebook.com',
      messengerUrl: 'https://m.me',
      instagramUrl: 'https://instagram.com',
      tiktokUrl: 'https://tiktok.com',
      currencySymbol: '৳',
      taxRatePercent: 0,
      hourlyOrderLimit: 4,
      duplicateWindowMinutes: 10,
      blockedPhones: [],
      customOrderStatuses: [],
      customSearchKeywords: {},
    },
    productExtras: {
      'sakura-sleeping-mask': {
        sku: 'APS-MSK-001',
        published: true,
        featured: true,
        bestSeller: true,
        reorderLevel: 10,
        variants: { sizes: ['50g Jar', '100g Family Pack'], colors: ['Sakura Pink'] },
      },
      'niacinamide-10-serum': {
        sku: 'APS-SRM-003',
        published: true,
        featured: true,
        bestSeller: true,
        reorderLevel: 8,
        variants: { sizes: ['30ml Dropper', '60ml Value Bottle'] },
      },
      'daily-glow-combo': {
        sku: 'APS-CMB-006',
        published: true,
        featured: true,
        bestSeller: true,
        reorderLevel: 5,
        variants: { sizes: ['4-Piece Routine Kit'] },
      },
    },
    categoryExtras: {},
  };
}

export function mergeWithDefaultErpState(raw?: Partial<ErpStateBundle> | null): ErpStateBundle {
  const defaults = createDefaultErpState();
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    orderMeta: raw.orderMeta && typeof raw.orderMeta === 'object' ? raw.orderMeta : defaults.orderMeta,
    incompleteOrders: Array.isArray(raw.incompleteOrders) ? raw.incompleteOrders : defaults.incompleteOrders,
    deletedCustomerPhones: Array.isArray(raw.deletedCustomerPhones)
      ? raw.deletedCustomerPhones
      : defaults.deletedCustomerPhones,
    reviews: Array.isArray(raw.reviews) ? raw.reviews : defaults.reviews,
    coupons: Array.isArray(raw.coupons) ? raw.coupons : defaults.coupons,
    courierAccounts:
      Array.isArray(raw.courierAccounts) && raw.courierAccounts.length > 0
        ? raw.courierAccounts
        : defaults.courierAccounts,
    courierBookings: Array.isArray(raw.courierBookings) ? raw.courierBookings : defaults.courierBookings,
    landingPages:
      Array.isArray(raw.landingPages) && raw.landingPages.length > 0
        ? raw.landingPages
        : defaults.landingPages,
    cmsPages:
      Array.isArray(raw.cmsPages) && raw.cmsPages.length > 0 ? raw.cmsPages : defaults.cmsPages,
    searchLogs: Array.isArray(raw.searchLogs) ? raw.searchLogs : defaults.searchLogs,
    stockHistory: Array.isArray(raw.stockHistory) ? raw.stockHistory : defaults.stockHistory,
    activityLogs: Array.isArray(raw.activityLogs) ? raw.activityLogs : defaults.activityLogs,
    smsTemplates:
      Array.isArray(raw.smsTemplates) && raw.smsTemplates.length > 0
        ? raw.smsTemplates
        : defaults.smsTemplates,
    smsLogs: Array.isArray(raw.smsLogs) ? raw.smsLogs : defaults.smsLogs,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : defaults.notifications,
    extendedSettings: {
      ...defaults.extendedSettings,
      ...(raw.extendedSettings && typeof raw.extendedSettings === 'object' ? raw.extendedSettings : {}),
    },
    productExtras: {
      ...defaults.productExtras,
      ...(raw.productExtras && typeof raw.productExtras === 'object' ? raw.productExtras : {}),
    },
    categoryExtras: {
      ...defaults.categoryExtras,
      ...(raw.categoryExtras && typeof raw.categoryExtras === 'object' ? raw.categoryExtras : {}),
    },
  };
}

export function readLocalErpState(): ErpStateBundle {
  try {
    const raw = window.localStorage.getItem(ERP_STORAGE_KEY);
    if (!raw) return createDefaultErpState();
    return mergeWithDefaultErpState(JSON.parse(raw) as Partial<ErpStateBundle>);
  } catch {
    return createDefaultErpState();
  }
}

export function writeLocalErpState(state: ErpStateBundle): void {
  try {
    window.localStorage.setItem(ERP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchServerErpState(token?: string | null): Promise<Partial<ErpStateBundle> | null> {
  try {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/api/erp/state', { headers });
    if (!res.ok) return null;
    const data = (await res.json()) as { state?: Partial<ErpStateBundle> };
    return data.state || null;
  } catch {
    return null;
  }
}

export async function pushServerErpState(
  state: ErpStateBundle,
  token?: string | null
): Promise<boolean> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/api/erp/state', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ state }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pushPublicErpEvent(
  kind: 'review' | 'incomplete' | 'search' | 'landing_view',
  payload: Record<string, unknown>
): Promise<void> {
  try {
    await fetch('/api/erp/public-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, payload }),
    });
  } catch {
    // Local persistence still works seamlessly on static deployments
  }
}
