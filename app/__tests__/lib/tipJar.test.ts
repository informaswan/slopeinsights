// The store module is mocked virtually so this runs whether or not expo-iap is installed.
const mockListeners: { updated?: (p: any) => void; error?: (e: any) => void } = {};
jest.mock('expo-iap', () => ({
  initConnection: jest.fn(async () => true),
  fetchProducts: jest.fn(async () => [
    { id: 'tip_large', displayPrice: '$9.99' },
    { id: 'tip_small', displayPrice: '$1.99' },
    { id: 'something_else', displayPrice: '$0.99' },
  ]),
  requestPurchase: jest.fn(async () => undefined),
  finishTransaction: jest.fn(async () => undefined),
  purchaseUpdatedListener: jest.fn((cb) => { mockListeners.updated = cb; return { remove: jest.fn() }; }),
  purchaseErrorListener: jest.fn((cb) => { mockListeners.error = cb; return { remove: jest.fn() }; }),
  ErrorCode: { UserCancelled: 'user-cancelled' },
}), { virtual: true });

import { loadTips, sendTip, TIP_SKUS } from '../../lib/tipJar';

const mockStore = jest.requireMock('expo-iap');

describe('tip jar', () => {
  it('lists only our tip products, cheapest first, with the store price', async () => {
    const tips = await loadTips();
    expect(mockStore.fetchProducts).toHaveBeenCalledWith({ skus: TIP_SKUS, type: 'in-app' });
    expect(tips).toEqual([
      { id: 'tip_small', price: '$1.99' },
      { id: 'tip_large', price: '$9.99' },
    ]);
  });

  it('finishes the purchase as a consumable so the same tip can be sent again', async () => {
    await loadTips();
    const result = sendTip('tip_small');
    expect(mockStore.requestPurchase).toHaveBeenCalledWith({
      request: { apple: { sku: 'tip_small' }, google: { skus: ['tip_small'] } },
      type: 'in-app',
    });
    const purchase = { productId: 'tip_small' };
    mockListeners.updated!(purchase);
    await expect(result).resolves.toBe('thanks');
    expect(mockStore.finishTransaction).toHaveBeenCalledWith({ purchase, isConsumable: true });
  });

  it('treats backing out of the payment sheet as a cancel, not an error', async () => {
    await loadTips();
    const result = sendTip('tip_small');
    mockListeners.error!({ code: 'user-cancelled', message: 'cancelled' });
    await expect(result).resolves.toBe('cancelled');
  });

  it('reports a real store failure', async () => {
    await loadTips();
    const result = sendTip('tip_small');
    mockListeners.error!({ code: 'network-error', message: 'Network down' });
    await expect(result).rejects.toThrow('Network down');
  });
});
