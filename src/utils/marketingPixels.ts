import type { CartLineItem, OrderRecord, Product } from '../types/store';

interface TrackingWindow {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
}

function getTrackingWindow(): TrackingWindow | null {
  if (typeof window === 'undefined') return null;
  return window as unknown as TrackingWindow;
}

const GTM_ID_REGEX = /^GTM-[A-Z0-9]{4,12}$/i;
let loadedGtmId = '';

export function ensureGtmLoaded(gtmId?: string, isAdminMode = false): void {
  const win = getTrackingWindow();
  if (!win || typeof document === 'undefined' || isAdminMode) return;
  const clean = (gtmId || '').trim().toUpperCase();
  if (!clean || !GTM_ID_REGEX.test(clean) || loadedGtmId === clean) return;

  loadedGtmId = clean;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(clean)}`;
  document.head.appendChild(script);
}

export function trackInitiateCheckout(cartLines: CartLineItem[], total: number): void {
  const win = getTrackingWindow();
  if (!win || cartLines.length === 0) return;
  const contentIds = cartLines.map((c) => c.product.id);
  const numItems = cartLines.reduce((sum, c) => sum + c.quantity, 0);

  if (typeof win.fbq === 'function') {
    win.fbq('track', 'InitiateCheckout', {
      content_ids: contentIds,
      content_type: 'product',
      num_items: numItems,
      value: total,
      currency: 'BDT',
    });
  }
  if (typeof win.gtag === 'function') {
    win.gtag('event', 'begin_checkout', {
      currency: 'BDT',
      value: total,
      items: cartLines.map((c) => ({
        item_id: c.product.id,
        item_name: c.product.name.en,
        price: c.product.price,
        quantity: c.quantity,
      })),
    });
  }
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: 'InitiateCheckout',
    currency: 'BDT',
    value: total,
    num_items: numItems,
    content_ids: contentIds,
  });
}

export function pushDataLayerViewContent(product: Product): void {
  const win = getTrackingWindow();
  if (!win) return;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: 'ViewContent',
    content_id: product.id,
    content_name: product.name.en,
    value: product.price,
    currency: 'BDT',
  });
}

export function pushDataLayerAddToCart(product: Product, quantity: number): void {
  const win = getTrackingWindow();
  if (!win) return;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: 'AddToCart',
    content_id: product.id,
    content_name: product.name.en,
    quantity,
    value: product.price * quantity,
    currency: 'BDT',
  });
}

export function pushDataLayerPurchase(order: OrderRecord): void {
  const win = getTrackingWindow();
  if (!win) return;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({
    event: 'Purchase',
    transaction_id: order.orderId,
    value: order.total,
    currency: 'BDT',
    item_count: order.itemCount,
  });
}
