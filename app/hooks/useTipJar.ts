import { useCallback, useEffect, useState } from 'react';
import { TIPS_NATIVE, loadTips, sendTip, type Tip } from '../lib/tipJar';

export interface TipJar {
  /** True in the iOS/Android app, where tips go through In-App Purchase. False on the web. */
  native: boolean;
  /** Empty until the store answers, and stays empty if the products aren't set up. */
  tips: Tip[];
  sending: boolean;
  thanked: boolean;
  failed: boolean;
  send: (id: string) => Promise<void>;
}

export function useTipJar(): TipJar {
  const [tips, setTips] = useState<Tip[]>([]);
  const [sending, setSending] = useState(false);
  const [thanked, setThanked] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!TIPS_NATIVE) return;
    let alive = true;
    loadTips().then((t) => { if (alive) setTips(t); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const send = useCallback(async (id: string) => {
    setSending(true);
    setThanked(false);
    setFailed(false);
    try {
      const result = await sendTip(id);
      setThanked(result === 'thanks');
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }, []);

  return { native: TIPS_NATIVE, tips, sending, thanked, failed, send };
}
