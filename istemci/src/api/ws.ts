import { TABAN_URL } from './istemci.ts';

export function wsUrl(yol: string) {
  // nginx, /api/ ve /ws/ isteklerini aynı sunucuya ayrı yollardan aktarır.
  const adres = new URL(yol, new URL(TABAN_URL, window.location.origin));
  adres.protocol = adres.protocol === 'https:' ? 'wss:' : 'ws:';
  return adres.href;
}
