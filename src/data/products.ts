import type { CategoryId, HeroBannerSlide, Product, StoreCategory } from '../types/store';

export const DEFAULT_CATEGORIES: StoreCategory[] = [
  { id: 'face-wash', name: { en: 'Face Wash', bn: 'ফেস ওয়াশ' }, order: 1 },
  { id: 'masks', name: { en: 'Sleeping & Sheet Masks', bn: 'স্লিপিং ও শিট মাস্ক' }, order: 2 },
  { id: 'serums', name: { en: 'Serums', bn: 'সিরাম' }, order: 3 },
  { id: 'moisturizers', name: { en: 'Moisturizers', bn: 'ময়েশ্চারাইজার' }, order: 4 },
  { id: 'sunscreens', name: { en: 'Sunscreens', bn: 'সানস্ক্রিন' }, order: 5 },
  { id: 'combos', name: { en: 'Combos', bn: 'কম্বো প্যাক' }, order: 6 },
];

export const DEFAULT_HERO_BANNERS: HeroBannerSlide[] = [
  {
    id: 'hero-original-skincare',
    badge: {
      en: '100% Authentic · Sealed Import',
      bn: '১০০% অথেন্টিক · সিলড ইম্পোর্ট',
    },
    title: {
      en: 'Original Skincare & Cosmetics',
      bn: 'আসল স্কিনকেয়ার ও কসমেটিকস',
    },
    subtitle: {
      en: 'Trusted Quality with Fast Cash on Delivery',
      bn: 'বিশ্বস্ত মান ও দ্রুত ক্যাশ অন ডেলিভারি',
    },
    ctaLabel: {
      en: 'Shop Now',
      bn: 'এখনই কিনুন',
    },
    actionType: 'shop',
    imageUrl: '/src/assets/images/product_glow_combo_1797439571653.jpg',
    theme: 'dark',
    active: true,
    order: 1,
  },
  {
    id: 'hero-glow-combos',
    badge: {
      en: 'Ashol Product Shop · Brahmanbaria & All Over Bangladesh',
      bn: 'আসল প্রোডাক্ট শপ · ব্রাহ্মণবাড়িয়া ও সারা বাংলাদেশ',
    },
    title: {
      en: 'Glow Combos & Flash Deals',
      bn: 'গ্লো কম্বো ও ফ্ল্যাশ ডিলস',
    },
    subtitle: {
      en: 'Brahmanbaria ৳70 · All Bangladesh ৳120',
      bn: 'ব্রাহ্মণবাড়িয়া ৳৭০ · সারা বাংলাদেশ ৳১২০',
    },
    ctaLabel: {
      en: 'Order on WhatsApp',
      bn: 'হোয়াটসঅ্যাপে অর্ডার',
    },
    secondaryCtaLabel: {
      en: 'View Combos',
      bn: 'কম্বো দেখুন',
    },
    actionType: 'whatsapp',
    targetCategory: 'combos',
    imageUrl: '/src/assets/images/product_sakura_mask_1797439568975.jpg',
    theme: 'light',
    active: true,
    order: 2,
  },
];

export const CATEGORY_LIST: CategoryId[] = [
  'all',
  ...DEFAULT_CATEGORIES.map((c) => c.id),
];

export const PRODUCTS: Product[] = [
  {
    id: 'sakura-sleeping-mask',
    slug: 'sakura-sleeping-mask',
    category: 'masks',
    name: {
      en: 'Sakura Sleeping Mask',
      bn: 'সাকুরা স্লিপিং মাস্ক',
    },
    packInfo: {
      en: '12-pc Pack (3g × 12)',
      bn: '১২ পিস প্যাক (৩ গ্রাম × ১২)',
    },
    price: 240,
    originalPrice: 300,
    stock: 20,
    maxStock: 30,
    isFlashSale: true,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: 'Imported Japanese Formula · Sealed Box', bn: 'ইম্পোর্টেড জাপানিজ ফর্মুলা · সিলড প্যাক' },
    skinType: { en: 'All skin types, dull & dehydrated skin', bn: 'সব ধরনের ত্বক, নিষ্প্রভ ও শুষ্ক ত্বকের জন্য' },
    usageGuide: {
      en: 'After cleansing at night, apply 1 sachet evenly over face and neck. Leave overnight and rinse gently with lukewarm water in the morning.',
      bn: 'রাতে মুখ ধোয়ার পর ১টি স্যাশে পুরো মুখ ও গলায় সমানভাবে লাগান। সারারাত রেখে সকালে হালকা গরম পানি দিয়ে ধুয়ে ফেলুন।',
    },
    ingredients: {
      en: 'Prunus Lannesiana (Sakura) Flower Extract, Hyaluronic Acid, Niacinamide, Vitamin E',
      bn: 'সাকুরা ফুলের নির্যাস, হায়ালুরোনিক অ্যাসিড, নায়াসিনামাইড, ভিটামিন ই',
    },
    description: {
      en: 'Overnight moisture-lock gel sleeping mask infused with cherry blossom extract to wake up with soft, bouncy, radiant morning skin.',
      bn: 'চেরি ব্লসম নির্যাসসমৃদ্ধ ওভারনাইট স্লিপিং মাস্ক যা ঘুমের মধ্যেই ত্বককে গভীর থেকে হাইড্রেট ও উজ্জ্বল করে তোলে।',
    },
    imageUrl: '/src/assets/images/product_sakura_mask_1797439568975.jpg',
  },
  {
    id: 'rice-brightening-face-wash',
    slug: 'rice-brightening-face-wash',
    category: 'face-wash',
    name: {
      en: 'Rice Brightening Face Wash',
      bn: 'রাইস ব্রাইটেনিং ফেস ওয়াশ',
    },
    packInfo: {
      en: '150ml Foaming Tube',
      bn: '১৫০ মি.লি. ফোমিং টিউব',
    },
    price: 320,
    originalPrice: 400,
    stock: 18,
    maxStock: 25,
    isFlashSale: true,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: 'Korean Rice Water Extract · Original Seal', bn: 'কোরিয়ান রাইস ওয়াটার এক্সট্র্যাক্ট · অরিজিনাল সিল' },
    skinType: { en: 'Normal, combination & uneven skin tone', bn: 'স্বাভাবিক, কম্বিনেশন ও অসম ত্বকের রঙের জন্য' },
    usageGuide: {
      en: 'Take a pea-sized amount on damp palms, lather into soft foam, massage gently for 45 seconds, and rinse thoroughly twice daily.',
      bn: 'ভেজা হাতে সামান্য ফেস ওয়াশ নিয়ে ফেনা তৈরি করুন, ৪৫ সেকেন্ড আলতোভাবে ম্যাসাজ করে পরিষ্কার পানি দিয়ে ধুয়ে ফেলুন।',
    },
    ingredients: {
      en: 'Fermented Rice Bran Water, Ceramide NP, Glycerin, Vitamin B3',
      bn: 'ফার্মেন্টেড রাইস ওয়াটার, সিরামাইড এনপি, গ্লিসারিন, ভিটামিন বি৩',
    },
    description: {
      en: 'Creamy micro-foam daily cleanser that lifts excess oil, pollution, and sunscreen while leaving your skin barrier calm and naturally brighter.',
      bn: 'কোমল মাইক্রো-ফোম ক্লিনজার যা ত্বকের অতিরিক্ত তেল ও ময়লা পরিষ্কার করে এবং ত্বককে নরম ও উজ্জ্বল রাখে।',
    },
    imageUrl: '/src/assets/images/product_rice_facewash_1797439570267.jpg',
  },
  {
    id: 'niacinamide-10-serum',
    slug: 'niacinamide-10-serum',
    category: 'serums',
    name: {
      en: 'Niacinamide 10% Serum',
      bn: 'নায়াসিনামাইড ১০% সিরাম',
    },
    packInfo: {
      en: '30ml Glass Dropper',
      bn: '৩০ মি.লি. গ্লাস ড্রপার',
    },
    price: 550,
    originalPrice: 680,
    stock: 14,
    maxStock: 25,
    isFlashSale: true,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: 'Dermatologist Tested · Batch Verified', bn: 'ডার্মাটোলজিস্ট টেস্টেড · ব্যাচ ভেরিফায়েড' },
    skinType: { en: 'Oily, acne-prone, enlarged pores & dark spots', bn: 'তৈলাক্ত, ব্রণপ্রবণ, বড় পোরস ও কালো দাগের জন্য' },
    usageGuide: {
      en: 'Apply 2–3 drops onto clean, slightly damp skin morning and evening before moisturizer. Follow with SPF 50+ during daytime.',
      bn: 'সকাল ও রাতে মুখ পরিষ্কারের পর ২–৩ ফোঁটা সিরাম লাগিয়ে আলতো করে ট্যাপ করুন। দিনের বেলা অবশ্যই সানস্ক্রিন ব্যবহার করুন।',
    },
    ingredients: {
      en: 'Niacinamide 10%, Zinc PCA 1%, Panthenol (B5), Sodium Hyaluronate',
      bn: 'নায়াসিনামাইড ১০%, জিঙ্ক পিসিএ ১%, প্যান্থেনল, সোডিয়াম হায়ালুরোনেট',
    },
    description: {
      en: 'Lightweight water-based clarifying serum formulated to minimize visible pores, regulate excess sebum, and fade post-blemish marks.',
      bn: 'হালকা ওয়াটার-বেজড সিরাম যা পোরস কমাতে, অতিরিক্ত তৈলাক্ততা নিয়ন্ত্রণে এবং ব্রণের দাগ হালকা করতে সাহায্য করে।',
    },
    imageUrl: '/src/assets/images/product_niacinamide_serum_1797439568723.jpg',
  },
  {
    id: 'vitamin-c-glow-cream',
    slug: 'vitamin-c-glow-cream',
    category: 'moisturizers',
    name: {
      en: 'Vitamin C Glow Cream',
      bn: 'ভিটামিন সি গ্লো ক্রিম',
    },
    packInfo: {
      en: '50ml Frosted Jar',
      bn: '৫০ মি.লি. গ্লাস জার',
    },
    price: 480,
    originalPrice: 600,
    stock: 12,
    maxStock: 20,
    isFlashSale: true,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: 'Stabilized Vitamin C · Fresh Batch', bn: 'স্ট্যাবিলাইজড ভিটামিন সি · ফ্রেশ ব্যাচ' },
    skinType: { en: 'Normal, dry & dull skin needing radiance', bn: 'স্বাভাবিক, শুষ্ক ও উজ্জ্বলতাহীন ত্বকের জন্য' },
    usageGuide: {
      en: 'Smooth a small pearl-sized amount over face and neck after serum every morning and night. Absorbs quickly without greasy residue.',
      bn: 'সিরাম ব্যবহারের পর সকাল ও রাতে সামান্য ক্রিম মুখ ও গলায় লাগিয়ে ম্যাসাজ করুন। কোনো চিটচিটে ভাব ছাড়াই দ্রুত মিশে যায়।',
    },
    ingredients: {
      en: '3-O-Ethyl Ascorbic Acid (Vitamin C), Hyaluronic Acid, Niacinamide, Citrus Peel Extract',
      bn: 'ভিটামিন সি (ইথাইল অ্যাসকরবিক অ্যাসিড), হায়ালুরোনিক অ্যাসিড, নায়াসিনামাইড',
    },
    description: {
      en: 'Silky citrus-brightening daily moisturizer that locks in 24-hour hydration while restoring luminous even tone.',
      bn: 'হালকা টেক্সচারের ডেইলি ময়েশ্চারাইজার যা ২৪ ঘণ্টা আর্দ্রতা ধরে রেখে ত্বকে প্রাকৃতিক গ্লো এনে দেয়।',
    },
    imageUrl: '/src/assets/images/product_vitaminc_cream_1797439571857.jpg',
  },
  {
    id: 'uv-defense-sunscreen',
    slug: 'uv-defense-sunscreen',
    category: 'sunscreens',
    name: {
      en: 'UV Defense Sunscreen SPF 50+',
      bn: 'ইউভি ডিফেন্স সানস্ক্রিন এসপিএফ ৫০+',
    },
    packInfo: {
      en: '50ml Zero White-Cast',
      bn: '৫০ মি.লি. জিরো হোয়াইট-কাস্ট',
    },
    price: 450,
    originalPrice: 550,
    stock: 24,
    maxStock: 30,
    isFlashSale: true,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: 'PA++++ Broad Spectrum · Humidity Proof', bn: 'PA++++ ব্রড স্পেকট্রাম · ঘাম-প্রতিরোধী' },
    skinType: { en: 'All skin types, ideal for Bangladesh humid climate', bn: 'সব ধরনের ত্বকের জন্য, বাংলাদেশের গরমে ব্যবহারের উপযোগী' },
    usageGuide: {
      en: 'Apply two finger-lengths evenly over face, ears, and neck 15 minutes before sun exposure. Reapply every 3 hours outdoors.',
      bn: 'রোদে যাওয়ার ১৫ মিনিট আগে দুই আঙুল পরিমাণ সানস্ক্রিন মুখ ও গলায় লাগান। বাইরে থাকলে প্রতি ৩ ঘণ্টা পর পুনরায় ব্যবহার করুন।',
    },
    ingredients: {
      en: 'UV Filters SPF 50+ PA++++, Centella Asiatica, Vitamin E, Green Tea Extract',
      bn: 'এসপিএফ ৫০+ পিএ++++ ফিল্টার, সেন্টেলা এশিয়াটিকা, ভিটামিন ই, গ্রিন টি',
    },
    description: {
      en: 'Feather-light sheer sunscreen gel-cream that protects against harsh UVA/UVB rays with zero white cast and zero stickiness.',
      bn: 'কোনো সাদা ভাব বা চিটচিটে অনুভূতি ছাড়াই সূর্যের ক্ষতিকর UVA/UVB রশ্মি থেকে ত্বককে সুরক্ষা দেয়।',
    },
    imageUrl: '/src/assets/images/product_sunscreen_gel_1797439570558.jpg',
  },
  {
    id: 'daily-glow-combo',
    slug: 'daily-glow-combo',
    category: 'combos',
    name: {
      en: 'Daily Glow Combo (4-Step Set)',
      bn: 'ডেইলি গ্লো কম্বো (৪-স্টেপ সেট)',
    },
    packInfo: {
      en: 'Face Wash + Serum + Cream + Mask',
      bn: 'ফেস ওয়াশ + সিরাম + ক্রিম + মাস্ক',
    },
    price: 1390,
    originalPrice: 1790,
    stock: 9,
    maxStock: 15,
    isFlashSale: true,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: 'Best-Value Curated Bundle · Save ৳400', bn: 'সেরা সাশ্রয়ী কম্বো · ৪০০ টাকা সাশ্রয়' },
    skinType: { en: 'All skin types seeking a complete AM/PM routine', bn: 'সকাল ও রাতের সম্পূর্ণ স্কিনকেয়ার রুটিনের জন্য' },
    usageGuide: {
      en: 'Step 1: Cleanse with Rice Face Wash. Step 2: Apply 2–3 drops Niacinamide Serum. Step 3: Moisturize with Vitamin C Cream. Night Step 4: Seal with Sakura Sleeping Mask.',
      bn: 'ধাপ ১: ফেস ওয়াশ দিয়ে মুখ ধোন। ধাপ ২: সিরাম লাগান। ধাপ ৩: গ্লো ক্রিম ব্যবহার করুন। রাতে ধাপ ৪: সাকুরা স্লিপিং মাস্ক দিন।',
    },
    ingredients: {
      en: 'Rice Extract, Niacinamide 10%, Vitamin C, Sakura Extract & Hyaluronic Acid',
      bn: 'রাইস এক্সট্র্যাক্ট, নায়াসিনামাইড ১০%, ভিটামিন সি, সাকুরা ও হায়ালুরোনিক অ্যাসিড',
    },
    description: {
      en: 'Our best-selling complete 4-piece authentic skincare kit packaged together at a special flash bundle price.',
      bn: 'আমাদের সর্বাধিক বিক্রিত ৪টি আসল স্কিনকেয়ার প্রোডাক্টের সম্পূর্ণ রুটিন সেট বিশেষ ফ্ল্যাশ ছাড়ে।',
    },
    imageUrl: '/src/assets/images/product_glow_combo_1797439571653.jpg',
  },
  {
    id: 'hyaluronic-sheet-mask',
    slug: 'hyaluronic-sheet-mask',
    category: 'masks',
    name: {
      en: 'Hyaluronic Hydrating Sheet Mask',
      bn: 'হায়ালুরোনিক হাইড্রেটিং শিট মাস্ক',
    },
    packInfo: {
      en: '5-pc Value Pack (25ml × 5)',
      bn: '৫ পিস ভ্যালু প্যাক (২৫ মি.লি. × ৫)',
    },
    price: 350,
    originalPrice: 440,
    stock: 26,
    maxStock: 35,
    isFlashSale: false,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: 'Ultra-Thin Tencel Sheet · K-Beauty Spec', bn: 'আল্ট্রা-থিন টেনসেল শিট · কে-বিউটি মান' },
    skinType: { en: 'Dry, tight, sensitive & sun-tired skin', bn: 'শুষ্ক, সংবেদনশীল ও ক্লান্ত ত্বকের জন্য' },
    usageGuide: {
      en: 'Unfold mask onto clean skin, relax for 15–20 minutes, remove sheet, and gently pat remaining essence into face and neck.',
      bn: 'পরিষ্কার মুখে শিট মাস্ক ১৫–২০ মিনিট রেখে তুলে ফেলুন এবং অবশিষ্ট এসেন্স আলতোভাবে ত্বকে মিশিয়ে দিন।',
    },
    ingredients: {
      en: 'Triple-Weight Hyaluronic Acid, Vitamin B5, Chamomile Extract, Betaine',
      bn: 'ট্রিপল হায়ালুরোনিক অ্যাসিড, ভিটামিন বি৫, ক্যামোমাইল, বিটেইন',
    },
    description: {
      en: 'Drenched in cooling hyaluronic essence to instantly plump fine dryness lines and restore dewy hydration in 15 minutes.',
      bn: 'মাত্র ১৫ মিনিটে ত্বকে গভীর আর্দ্রতা ফিরিয়ে আনে এবং ত্বককে সতেজ ও প্রাণবন্ত করে তোলে।',
    },
    svgVariant: 'hyaluronic-mask',
  },
  {
    id: 'aloe-vera-soothing-gel',
    slug: 'aloe-vera-soothing-gel',
    category: 'moisturizers',
    name: {
      en: 'Aloe Vera 99% Soothing Gel',
      bn: 'অ্যালোভেরা ৯৯% সুদিং জেল',
    },
    packInfo: {
      en: '300ml Cooling Tub',
      bn: '৩০০ মি.লি. কুলিং টাব',
    },
    price: 280,
    originalPrice: 350,
    stock: 30,
    maxStock: 40,
    isFlashSale: false,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: '99% Pure Aloe Leaf Juice · Paraben Free', bn: '৯৯% খাঁটি অ্যালোভেরা · প্যারাবেন ফ্রি' },
    skinType: { en: 'All skin types, oily & sun-exposed skin', bn: 'সব ধরনের ত্বক, তৈলাক্ত ও রোদে পোড়া ত্বকের জন্য' },
    usageGuide: {
      en: 'Apply liberally on face, body, or hair tips whenever skin feels heated, dry, or irritated. Keep chilled for extra cooling relief.',
      bn: 'মুখ, শরীর বা চুলের আগায় প্রয়োজনমতো ব্যবহার করুন। ফ্রিজে রেখে ব্যবহার করলে রোদে পোড়া ত্বকে দারুণ আরাম দেয়।',
    },
    ingredients: {
      en: 'Aloe Barbadensis Leaf Extract (99%), Cucumber Extract, Vitamin E, Allantoin',
      bn: 'অ্যালোভেরা পাতার নির্যাস (৯৯%), শসার নির্যাস, ভিটামিন ই, অ্যালানটয়িন',
    },
    description: {
      en: 'Multi-purpose translucent soothing gel that cools sun-exposed skin, calms redness, and doubles as an oil-free summer moisturizer.',
      bn: 'মাল্টি-পারপাস কুলিং জেল যা রোদে পোড়া ভাব কমায়, লালচে ভাব দূর করে এবং গরমে অয়েল-ফ্রি ময়েশ্চারাইজার হিসেবে কাজ করে।',
    },
    svgVariant: 'aloe-gel',
  },
  {
    id: 'snail-mucin-barrier-cream',
    slug: 'snail-mucin-barrier-cream',
    category: 'moisturizers',
    name: {
      en: 'Snail Mucin Barrier Cream',
      bn: 'স্নেইল মিউসিন ব্যারিয়ার ক্রিম',
    },
    packInfo: {
      en: '60ml Repair Jar',
      bn: '৬০ মি.লি. রিপেয়ার জার',
    },
    price: 620,
    originalPrice: 750,
    stock: 11,
    maxStock: 20,
    isFlashSale: false,
    authenticLabel: { en: 'Authentic', bn: 'অথেন্টিক' },
    origin: { en: '92% Snail Secretion Filtrate · Authentic Box', bn: '৯২% স্নেইল ফিল্ট্রেট · অথেন্টিক বক্স' },
    skinType: { en: 'Damaged barrier, acne scars & dehydrated skin', bn: 'ড্যামেজড স্কিন ব্যারিয়ার, ব্রণের দাগ ও শুষ্ক ত্বকের জন্য' },
    usageGuide: {
      en: 'Gently pat a small amount onto face after serum morning and night to cushion and repair skin overnight.',
      bn: 'সকাল ও রাতে সিরামের পর সামান্য ক্রিম নিয়ে আলতোভাবে মুখে লাগান। নিয়মিত ব্যবহারে ত্বকের ব্যারিয়ার মজবুত হয়।',
    },
    ingredients: {
      en: 'Snail Secretion Filtrate, Adenosine, Panthenol, Allantoin',
      bn: 'স্নেইল সিক্রেশন ফিল্ট্রেট, অ্যাডেনোসিন, প্যান্থেনল, অ্যালানটয়িন',
    },
    description: {
      en: 'Deeply restorative bouncy gel-cream that repairs compromised moisture barriers and smooths uneven skin texture.',
      bn: 'ত্বকের ক্ষতিগ্রস্ত ব্যারিয়ার রিপেয়ার করে এবং ত্বককে মসৃণ, কোমল ও স্বাস্থ্যকর করে তোলে।',
    },
    svgVariant: 'snail-cream',
  },
];
