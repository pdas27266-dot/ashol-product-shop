import type {
  CartItem,
  CartLineItem,
  CategoryId,
  CheckoutFormInput,
  CheckoutValidationErrors,
  DeliveryZone,
  Language,
  OrderRecord,
  Product,
} from '../types/store';

export const BRAND_LOGO_URL =
  '/assets/aistudio/file_00000000252482a7bc7896bb6ceb2111_4a6fc6e6.png';

export const WHATSAPP_DISPLAY_NUMBER = '01789631882';
export const WHATSAPP_INTL_NUMBER = '8801789631882';

export const DELIVERY_CHARGES: Record<DeliveryZone, number> = {
  brahmanbaria: 70,
  outside: 120,
};

export const BD_PHONE_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toLocalizedDigits(value: string | number, lang: Language): string {
  const str = String(value);
  if (lang !== 'bn') return str;
  return str.replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function formatBdt(amount: number, lang: Language): string {
  const safe = Math.max(0, Math.round(amount));
  const formatted = safe.toLocaleString('en-US');
  return `৳${toLocalizedDigits(formatted, lang)}`;
}

export function getDiscountPercent(price: number, originalPrice: number): number {
  if (originalPrice <= 0 || price >= originalPrice) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function getDeliveryCharge(zone: DeliveryZone): number {
  return DELIVERY_CHARGES[zone];
}

export function normalizeBangladeshPhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+88')) return cleaned.slice(3);
  if (cleaned.startsWith('8801') && cleaned.length === 13) return cleaned.slice(2);
  return cleaned;
}

export function isValidBangladeshPhone(raw: string): boolean {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  return BD_PHONE_REGEX.test(cleaned);
}

export function validateCheckoutForm(
  input: CheckoutFormInput,
  lang: Language,
  options?: { requireLocationFields?: boolean }
): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};
  const trimmedName = input.customerName.trim();
  const trimmedAddress = input.address.trim();
  const trimmedDistrict = (input.district || '').trim();
  const trimmedThana = (input.thana || '').trim();

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.customerName =
      lang === 'bn'
        ? 'অনুগ্রহ করে আপনার পুরো নাম লিখুন (কমপক্ষে ২ অক্ষর)।'
        : 'Please enter your full name (at least 2 characters).';
  }

  if (!isValidBangladeshPhone(input.phone)) {
    errors.phone =
      lang === 'bn'
        ? 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
        : 'Enter a valid 11-digit Bangladesh phone number (e.g. 017XXXXXXXX).';
  }

  if (options?.requireLocationFields) {
    if (!trimmedDistrict) {
      errors.district =
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার জেলা নির্বাচন করুন।'
          : 'Please select your district.';
    }
    if (!trimmedThana) {
      errors.thana =
        lang === 'bn'
          ? 'অনুগ্রহ করে আপনার থানা বা উপজেলা নির্বাচন করুন।'
          : 'Please select your thana or upazila.';
    }
    if (trimmedAddress.length < 4 || trimmedAddress.length > 260) {
      errors.address =
        lang === 'bn'
          ? 'বাসা, গ্রাম, রোড বা বাজারের নাম লিখুন (কমপক্ষে ৪ অক্ষর)।'
          : 'Please enter your house, village, road, or area name.';
    }
  } else if (trimmedAddress.length < 8 || trimmedAddress.length > 300) {
    errors.address =
      lang === 'bn'
        ? 'অনুগ্রহ করে বাসা, রোড, এলাকা ও জেলা সহ সম্পূর্ণ ঠিকানা লিখুন।'
        : 'Please enter your full delivery address (house, road, area, district).';
  }

  return errors;
}

export function formatFullDeliveryAddress(
  streetAddress: string,
  thana?: string,
  district?: string
): string {
  const parts: string[] = [];
  const cleanStreet = streetAddress.trim();
  const cleanThana = (thana || '').trim();
  const cleanDistrict = (district || '').trim();

  if (cleanStreet) parts.push(cleanStreet);
  if (cleanThana && !cleanStreet.toLowerCase().includes(cleanThana.toLowerCase())) {
    parts.push(cleanThana);
  }
  if (cleanDistrict && !cleanStreet.toLowerCase().includes(cleanDistrict.toLowerCase())) {
    parts.push(cleanDistrict);
  }
  return parts.join(', ');
}

export function getCategoryDisplayName(
  categoryId: string,
  categories: Array<{ id: string; name: { en: string; bn: string } }>,
  lang: Language,
  fallbackMap?: Record<string, string>
): string {
  if (categoryId === 'all') {
    return lang === 'bn' ? 'সব' : 'All';
  }
  const found = categories.find((c) => c.id === categoryId);
  if (found) return found.name[lang] || found.name.en;
  if (fallbackMap && fallbackMap[categoryId]) return fallbackMap[categoryId];
  return categoryId
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

export function resolveCartLines(cart: CartItem[], catalog: Product[]): CartLineItem[] {
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const lines: CartLineItem[] = [];
  for (const item of cart) {
    const product = byId.get(item.productId);
    if (!product || item.quantity <= 0) continue;
    const clampedQty = Math.min(item.quantity, product.stock);
    lines.push({
      product,
      quantity: clampedQty,
      lineTotal: product.price * clampedQty,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
    });
  }
  return lines;
}

export function calculateOrderTotals(
  lines: CartLineItem[],
  zone: DeliveryZone
): { subtotal: number; deliveryCharge: number; total: number; itemCount: number } {
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const deliveryCharge = lines.length > 0 ? getDeliveryCharge(zone) : 0;
  return {
    subtotal,
    deliveryCharge,
    total: subtotal + deliveryCharge,
    itemCount,
  };
}

export function filterProducts(
  catalog: Product[],
  category: CategoryId,
  searchQuery: string
): Product[] {
  const q = searchQuery.trim().toLowerCase();
  return catalog.filter((product) => {
    const categoryMatch = category === 'all' || product.category === category;
    if (!categoryMatch) return false;
    if (!q) return true;
    const haystack = [
      product.name.en,
      product.name.bn,
      product.packInfo.en,
      product.packInfo.bn,
      product.description.en,
      product.description.bn,
      product.ingredients.en,
      product.category,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function generateOrderId(now: Date = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `APS-${yy}${mm}${dd}-${randomPart}`;
}

export function buildWhatsAppDirectUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_INTL_NUMBER}`;
  if (!message || !message.trim()) return base;
  return `${base}?text=${encodeURIComponent(message.trim())}`;
}

export function buildProductWhatsAppUrl(
  product: Product,
  quantity: number,
  lang: Language
): string {
  const safeQty = Math.max(1, quantity);
  const lineTotal = product.price * safeQty;
  const text =
    lang === 'bn'
      ? `আসসালামু আলাইকুম আসল প্রোডাক্ট শপ!\nআমি নিচের প্রোডাক্টটি অর্ডার করতে চাই:\n• ${product.name.bn} (${product.packInfo.bn})\n• পরিমাণ: ${toLocalizedDigits(safeQty, 'bn')}টি\n• মূল্য: ${formatBdt(lineTotal, 'bn')} (+ ডেলিভারি চার্জ)\nক্যাশ অন ডেলিভারিতে অর্ডার কনফার্ম করতে চাই।`
      : `Assalamu Alaikum Ashol Product Shop!\nI would like to order:\n• ${product.name.en} (${product.packInfo.en})\n• Quantity: ${safeQty}\n• Subtotal: ৳${lineTotal} (+ delivery charge)\nPlease confirm my Cash on Delivery order.`;
  return buildWhatsAppDirectUrl(text);
}

export function buildOrderWhatsAppUrl(order: OrderRecord, lang: Language): string {
  const zoneLabel =
    order.deliveryZone === 'brahmanbaria'
      ? lang === 'bn'
        ? 'ব্রাহ্মণবাড়িয়ার ভিতরে (৳৭০)'
        : 'Inside Brahmanbaria (৳70)'
      : lang === 'bn'
        ? 'ব্রাহ্মণবাড়িয়ার বাইরে (৳১২০)'
        : 'Outside Brahmanbaria (৳120)';

  const itemsText = order.items
    .map((item, idx) =>
      lang === 'bn'
        ? `${toLocalizedDigits(idx + 1, 'bn')}. ${item.nameBn} (${item.packBn}) × ${toLocalizedDigits(item.quantity, 'bn')} = ${formatBdt(item.lineTotal, 'bn')}`
        : `${idx + 1}. ${item.nameEn} (${item.packEn}) × ${item.quantity} = ৳${item.lineTotal}`
    )
    .join('\n');

  const summary =
    lang === 'bn'
      ? `আসল প্রোডাক্ট শপ — নতুন ক্যাশ অন ডেলিভারি অর্ডার\nঅর্ডার আইডি: ${order.orderId}\n\nপ্রোডাক্ট তালিকা:\n${itemsText}\n\nসাবটোটাল: ${formatBdt(order.subtotal, 'bn')}\nডেলিভারি জোন: ${zoneLabel}\nমোট বিল (COD): ${formatBdt(order.total, 'bn')}\n\nক্রেতার নাম: ${order.customerName}\nমোবাইল: ${order.phone}\nঠিকানা: ${order.address}`
      : `Ashol Product Shop — New Cash on Delivery Order\nOrder ID: ${order.orderId}\n\nItems:\n${itemsText}\n\nSubtotal: ৳${order.subtotal}\nDelivery Zone: ${zoneLabel}\nTotal Payable (COD): ৳${order.total}\n\nCustomer: ${order.customerName}\nPhone: ${order.phone}\nAddress: ${order.address}`;

  return buildWhatsAppDirectUrl(summary);
}

export function formatCountdownParts(secondsRemaining: number): {
  hours: string;
  minutes: string;
  seconds: string;
} {
  const safe = Math.max(0, Math.floor(secondsRemaining));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return {
    hours: String(hrs).padStart(2, '0'),
    minutes: String(mins).padStart(2, '0'),
    seconds: String(secs).padStart(2, '0'),
  };
}
