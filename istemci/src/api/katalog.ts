import type { Kitap, KitapDetay, KitapGirdi, Nusha } from '../tipler.ts';
import { istek, istekGonder } from './istemci.ts';

export function kategorileriGetir(signal: AbortSignal) {
  return istek<string[]>('/kategoriler', { signal });
}

interface KatalogSorgusu {
  sayfa: number;
  boyut: number;
  kategori?: string;
  q?: string;
}

export async function katalogGetir(
  { sayfa, boyut, kategori, q }: KatalogSorgusu,
  signal: AbortSignal,
) {
  const sorgu = new URLSearchParams({ sayfa: String(sayfa), boyut: String(boyut) });
  if (kategori) sorgu.set('kategori', kategori);
  if (q) sorgu.set('q', q);

  // Gövde tek sayfa içerir. Toplam sayıyı ayrıca yanıt başlığından okuruz.
  const cevap = await istekGonder('/kitaplar?' + sorgu, { signal });
  const kitaplar: Kitap[] = await cevap.json();
  const toplam = Number(cevap.headers.get('X-Toplam-Kayit') ?? kitaplar.length);
  return { kitaplar, toplam };
}

export function kitapGetir(id: number, signal: AbortSignal) {
  return istek<KitapDetay>(`/kitaplar/${id}`, { signal });
}

export function kitapEkle(veri: KitapGirdi, ilkNushaBarkodu: string, token: string) {
  return istek<Kitap>('/kitaplar', { method: 'POST', veri: { ...veri, ilkNushaBarkodu }, token });
}

export function kitapGuncelle(id: number, veri: KitapGirdi, token: string) {
  return istek<Kitap>(`/kitaplar/${id}`, { method: 'PUT', veri, token });
}

export function kitapSil(id: number, token: string) {
  return istek<void>(`/kitaplar/${id}`, { method: 'DELETE', token });
}

export function nushaEkle(kitapId: number, barkod: string, token: string) {
  return istek<Nusha>(`/kitaplar/${kitapId}/nushalar`, { method: 'POST', veri: { barkod }, token });
}

export function nushaGuncelle(
  id: number,
  barkod: string,
  durum: 'rafta' | 'kayip' | undefined,
  token: string,
) {
  return istek<Nusha>(`/nushalar/${id}`, { method: 'PATCH', veri: { barkod, durum }, token });
}

export function nushaSil(id: number, token: string) {
  return istek<void>(`/nushalar/${id}`, { method: 'DELETE', token });
}
