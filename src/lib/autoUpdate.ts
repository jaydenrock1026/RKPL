import { Platform } from 'react-native';

/**
 * Web/home-screen app only: when the app comes back to the screen, compare the live
 * index.html's script with the one that's running and reload if a newer version is out.
 */
export function startAutoUpdate() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const current = () => document.querySelector<HTMLScriptElement>('script[src*="/entry-"]')?.getAttribute('src') ?? '';
  const running = current();
  if (!running) return;
  const base = running.split('/_expo/')[0] || '';
  let checking = false;
  const check = async () => {
    if (checking || document.visibilityState !== 'visible') return;
    checking = true;
    try {
      const res = await fetch(`${base}/index.html?v=${Date.now()}`, { cache: 'no-store' });
      const html = await res.text();
      const live = html.match(/src="([^"]*\/entry-[^"]+\.js)"/)?.[1];
      if (live && live !== running) window.location.reload();
    } catch {
      // offline — try again next time
    } finally {
      checking = false;
    }
  };
  document.addEventListener('visibilitychange', check);
  setInterval(check, 5 * 60 * 1000);
  setTimeout(check, 3000);
}
