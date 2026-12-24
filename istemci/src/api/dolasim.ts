import type { Kullanici, Odunc, Rezervasyon } from '../tipler.ts';
import { istek } from './istemci.ts';

export function uyeleriGetir(token: string | null, signal: AbortSignal) {
  return istek<Kullanici[]>('/uyeler', { token, signal });
}

export function oduncleriGetir(gecikmis: boolean, token: string | null, signal: AbortSignal) {
  return istek<Odunc[]>(`/oduncler?gecikmis=${gecikmis}`, { token, signal });
}

export function odunclerimiGetir(token: string | null, signal: AbortSignal) {
  return istek<Odunc[]>('/oduncler/benim', { token, signal });
}

export function oduncVer(nushaId: number, kullaniciId: number, token: string) {
  return istek<Odunc>('/oduncler', { method: 'POST', veri: { nushaId, kullaniciId }, token });
}

export function iadeAl(id: number, token: string) {
  return istek<Odunc>(`/oduncler/${id}/iade`, { method: 'POST', token });
}

export function rezervasyonlarimiGetir(token: string | null, signal: AbortSignal) {
  return istek<Rezervasyon[]>('/rezervasyonlar/benim', { token, signal });
}

export function rezervasyonYap(kitapId: number, token: string) {
  return istek<Rezervasyon>('/rezervasyonlar', { method: 'POST', veri: { kitapId }, token });
}

export function rezervasyonIptal(id: number, token: string) {
  return istek<void>(`/rezervasyonlar/${id}`, { method: 'DELETE', token });
}
