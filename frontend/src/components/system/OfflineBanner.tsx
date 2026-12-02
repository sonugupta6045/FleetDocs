import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-amber-950 flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <WifiOff className="w-4 h-4 text-[#B45309] shrink-0" />
        <span>
          You&apos;re offline. Changes will be saved when you reconnect. Form submissions are paused
          until connection returns.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setOffline(!navigator.onLine)}
        className="min-h-[36px] px-3 rounded-[8px] bg-[#B45309] text-white text-xs font-semibold inline-flex items-center gap-1.5"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Retry Connection</span>
      </button>
    </div>
  );
}
