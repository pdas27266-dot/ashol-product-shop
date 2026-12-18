import type { OrderRecord, Product } from '../types/store';
import { validateFacebookPixelId, validateGa4MeasurementId } from './seo';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[][];
      loaded?: boolean;
      version?: string;
      push?: (...args: unknown[]) => void;
    };
  }
}

let loadedGa4Id = '';
let loadedFbPixelId = '';

/**
 * Safely initializes Google Analytics 4 ONLY when a strictly valid G-XXXXXXXX ID is configured
 * and NEVER on Admin screens. Zero eval, zero innerHTML.
 */
export function ensureAnalyticsLoaded(params: {
  googleAnalyticsId?: string;
  facebookPixelId?: string;
  isAdminMode: boolean;
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (params.isAdminMode) return;

  const validGa4 = validateGa4MeasurementId(params.googleAnalyticsId);
  if (validGa4 && loadedGa4Id !== validGa4) {
    loadedGa4Id = validGa4;
    if (!document.getElementById('ashol-ga4-script')) {
      const script = document.createElement('script');
      script.id = 'ashol-ga4-script';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(validGa4)}`;
      document.head.appendChild(script);
    }
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
    }
    window.gtag('js', new Date());
    window.gtag('config', validGa4, { anonymize_ip: true });
  }

  const validPixel = validateFacebookPixelId(params.facebookPixelId);
  if (validPixel && loadedFbPixelId !== validPixel) {
    loadedFbPixelId = validPixel;
    if (typeof window.fbq !== 'function') {
      const fbqFn: NonNullable<Window['fbq']> = function (...args: unknown[]) {
        if (fbqFn.callMethod) {
          fbqFn.callMethod(...args);
        } else {
          fbqFn.queue?.push(args);
        }
      };
      fbqFn.push = fbqFn;
      fbqFn.loaded = true;
      fbqFn.version = '2.0';
      fbqFn.queue = [];
      window.fbq = fbqFn;
    }
    if (!document.getElementById('ashol-fb-pixel-script')) {
      const script = document.createElement('script');
      script.id = 'ashol-fb-pixel-script';
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    window.fbq('init', validPixel);
    window.fbq('track', 'PageView');
  }
}

export function trackViewProduct(product: Product): void {
  if (typeof window === 'undefined') return;
  if (loadedGa4Id && typeof window.gtag === 'function') {
    window.gtag('event', 'view_item', {
      currency: 'BDT',
      value: product.price,
      items: [{ item_id: product.id, item_name: product.name.en, price: product.price }],
    });
  }
  if (loadedFbPixelId && typeof window.fbq === 'function') {
    window.fbq('track', 'ViewContent', {
      content_ids: [product.id],
      content_name: product.name.en,
      content_type: 'product',
      value: product.price,
      currency: 'BDT',
    });
  }
}

export function trackAddToCart(product: Product, quantity: number): void {
  if (typeof window === 'undefined') return;
  const value = product.price * Math.max(1, quantity);
  if (loadedGa4Id && typeof window.gtag === 'function') {
    window.gtag('event', 'add_to_cart', {
      currency: 'BDT',
      value,
      items: [
        {
          item_id: product.id,
          item_name: product.name.en,
          price: product.price,
          quantity: Math.max(1, quantity),
        },
      ],
    });
  }
  if (loadedFbPixelId && typeof window.fbq === 'function') {
    window.fbq('track', 'AddToCart', {
      content_ids: [product.id],
      content_name: product.name.en,
      content_type: 'product',
      value,
      currency: 'BDT',
    });
  }
}

export function trackOrderPlaced(order: OrderRecord): void {
  if (typeof window === 'undefined') return;
  if (loadedGa4Id && typeof window.gtag === 'function') {
    window.gtag('event', 'purchase', {
      transaction_id: order.orderId,
      currency: 'BDT',
      value: order.total,
      shipping: order.deliveryCharge,
      items: order.items.map((item) => ({
        item_id: item.productId,
        item_name: item.nameEn,
        price: item.unitPrice,
        quantity: item.quantity,
      })),
    });
  }
  if (loadedFbPixelId && typeof window.fbq === 'function') {
    window.fbq('track', 'Purchase', {
      value: order.total,
      currency: 'BDT',
      content_type: 'product',
      num_items: order.itemCount,
    });
  }
}
