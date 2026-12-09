import type { Kitap, KitapDetay, KitapGirdi, Kullanici, Nusha, Odunc, Rezervasyon } from '../tipler'
import { istek } from './istemci'

export async function katalogGetir(parametreler: URLSearchParams, signal: AbortSignal) {
  const { veri, basliklar } = await istek<Kitap[]>('/kitaplar?' + parametreler, { signal })
  return { kitaplar: veri, toplam: Number(basliklar.get('X-Toplam-Kayit') ?? veri.length) }
}

export async function oturumAc(kullaniciAdi: string, sifre: string) {
  const form = new URLSearchParams({ username: kullaniciAdi, password: sifre })
  const cevap = await istek<{ access_token: string }>('/auth/token', { method: 'POST', form })
  return cevap.veri.access_token
}

export const kullaniciGetir = (token: string, signal?: AbortSignal) =>
  istek<Kullanici>('/auth/benim', { token, signal })

export const kayitOl = (kullaniciAdi: string, sifre: string) =>
  istek<Kullanici>('/auth/kayit', { method: 'POST', veri: { kullaniciAdi, sifre } })

export const kitapGetir = (id: number, signal: AbortSignal) =>
  istek<KitapDetay>(`/kitaplar/${id}`, { signal })

export const kitapEkle = (veri: KitapGirdi & { ilkNushaBarkodu: string }, token: string) =>
  istek<Kitap>('/kitaplar', { method: 'POST', veri, token })

export const kitapGuncelle = (id: number, veri: KitapGirdi, token: string) =>
  istek<Kitap>(`/kitaplar/${id}`, { method: 'PUT', veri, token })

export const kitapSil = (id: number, token: string) =>
  istek<void>(`/kitaplar/${id}`, { method: 'DELETE', token })

export const nushaEkle = (id: number, barkod: string, token: string) =>
  istek<Nusha>(`/kitaplar/${id}/nushalar`, { method: 'POST', veri: { barkod }, token })

export const nushaGuncelle = (id: number, veri: { barkod: string; durum?: 'rafta' | 'kayip' }, token: string) =>
  istek<Nusha>(`/nushalar/${id}`, { method: 'PATCH', veri, token })

export const nushaSil = (id: number, token: string) =>
  istek<void>(`/nushalar/${id}`, { method: 'DELETE', token })

export const rezervasyonYap = (kitapId: number, token: string) =>
  istek<Rezervasyon>('/rezervasyonlar', { method: 'POST', veri: { kitapId }, token })

export const rezervasyonIptal = (id: number, token: string) =>
  istek<void>(`/rezervasyonlar/${id}`, { method: 'DELETE', token })

export const oduncVer = (nushaId: number, kullaniciId: number, token: string) =>
  istek<Odunc>('/oduncler', { method: 'POST', veri: { nushaId, kullaniciId }, token })

export const iadeAl = (id: number, token: string) =>
  istek<Odunc>(`/oduncler/${id}/iade`, { method: 'POST', token })
