import {
  initConnection, fetchProducts, requestPurchase, finishTransaction,
  purchaseUpdatedListener, purchaseErrorListener, ErrorCode,
} from 'expo-iap';

/** Tips are real in-app purchases on iOS and Android. The web build links to external pages instead. */
export const TIPS_NATIVE = true;

// Consumable in-app products. Create these three IDs in App Store Connect and Play Console.
export const TIP_SKUS = ['tip_small', 'tip_medium', 'tip_large'];

export interface Tip {
  id: string;
  price: string;
}

export type TipResult = 'thanks' | 'cancelled';

let pending: { resolve: (r: TipResult) => void; reject: (e: Error) => void } | null = null;
let listening = false;
let tipsPromise: Promise<Tip[]> | null = null;

// requestPurchase is event-based: the outcome arrives through these two listeners.
function listen() {
  if (listening) return;
  listening = true;
  purchaseUpdatedListener(async (purchase) => {
    if (!TIP_SKUS.includes(purchase.productId)) return;
    const waiting = pending;
    pending = null;
    try {
      // Consumable, so the same tip can be sent again. Also clears any unfinished transaction replayed at launch.
      await finishTransaction({ purchase, isConsumable: true });
      waiting?.resolve('thanks');
    } catch (e) {
      waiting?.reject(e instanceof Error ? e : new Error('Could not finish the tip'));
    }
  });
  purchaseErrorListener((error) => {
    const waiting = pending;
    pending = null;
    if (!waiting) return;
    if (error.code === ErrorCode.UserCancelled) waiting.resolve('cancelled');
    else waiting.reject(new Error(error.message));
  });
}

/** The tip amounts the store offers, cheapest first. Empty if the store or the products aren't available. */
export function loadTips(): Promise<Tip[]> {
  if (!tipsPromise) {
    tipsPromise = (async () => {
      await initConnection();
      listen();
      const products = await fetchProducts({ skus: TIP_SKUS, type: 'in-app' });
      return (products ?? [])
        .filter((p) => TIP_SKUS.includes(p.id))
        .sort((a, b) => TIP_SKUS.indexOf(a.id) - TIP_SKUS.indexOf(b.id))
        .map((p) => ({ id: p.id, price: p.displayPrice }));
    })().catch((e) => {
      tipsPromise = null; // let a later screen try again
      throw e;
    });
  }
  return tipsPromise;
}

export function sendTip(id: string): Promise<TipResult> {
  if (pending) return Promise.reject(new Error('A tip is already in progress'));
  return new Promise<TipResult>((resolve, reject) => {
    pending = { resolve, reject };
    requestPurchase({
      request: { apple: { sku: id }, google: { skus: [id] } },
      type: 'in-app',
    }).catch((e) => {
      pending = null;
      reject(e instanceof Error ? e : new Error('Could not start the tip'));
    });
  });
}
