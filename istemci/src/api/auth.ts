import type { Kullanici } from '../tipler.ts';
import { istek } from './istemci.ts';

export async function oturumAc(kullaniciAdi: string, sifre: string) {
  const veri = new URLSearchParams({ username: kullaniciAdi, password: sifre });
  const cevap = await istek<{ access_token: string }>('/auth/token', { method: 'POST', veri });
  return cevap.access_token;
}

export function kullaniciGetir(token: string, signal?: AbortSignal) {
  return istek<Kullanici>('/auth/benim', { token, signal });
}

export function kayitOl(kullaniciAdi: string, sifre: string) {
  return istek<Kullanici>('/auth/kayit', {
    method: 'POST',
    veri: { kullaniciAdi, sifre },
  });
}
