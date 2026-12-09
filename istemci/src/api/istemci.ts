const TABAN_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export class ApiHatasi extends Error {
  readonly durum: number

  constructor(durum: number, mesaj: string) {
    super(mesaj)
    this.durum = durum
  }
}

interface IstekSecenekleri {
  method?: string
  token?: string | null
  signal?: AbortSignal
  veri?: object
  form?: URLSearchParams
}

export async function istek<T>(
  yol: string, { method = 'GET', token, signal, veri, form }: IstekSecenekleri = {},
): Promise<{ veri: T; basliklar: Headers }> {
  const headers = new Headers()
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (veri) headers.set('Content-Type', 'application/json')
  const cevap = await fetch(TABAN_URL + yol, {
    method, headers, signal, body: form ?? (veri && JSON.stringify(veri)),
  })

  if (!cevap.ok) {
    const hata = await cevap.json().catch(() => null) as { detail?: unknown } | null
    const mesaj = typeof hata?.detail === 'string'
      ? hata.detail
      : cevap.status === 422 ? 'Form alanlarını kontrol edin.' : 'İşlem tamamlanamadı.'
    throw new ApiHatasi(cevap.status, mesaj)
  }
  const govde = cevap.status === 204 ? undefined : await cevap.json()
  return { veri: govde as T, basliklar: cevap.headers }
}

export function hataMesaji(hata: unknown) {
  return hata instanceof ApiHatasi ? hata.message : 'Sunucuya bağlanılamadı. Tekrar deneyin.'
}
