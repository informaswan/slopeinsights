export const TIPS_NATIVE = false;

export interface Tip {
  id: string;
  price: string;
}

export type TipResult = 'thanks' | 'cancelled';

// The website has no app store, so it keeps the external Buy Me a Coffee / Venmo links.
export async function loadTips(): Promise<Tip[]> {
  return [];
}

export async function sendTip(_id: string): Promise<TipResult> {
  throw new Error('Tips are only available in the app');
}
