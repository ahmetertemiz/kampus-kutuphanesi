export const TABAN_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export class ApiHatasi extends Error {
  status: number;

  constructor(status: number, mesaj: string) {
    super(mesaj);
    this.status = status;
  }
}

interface IstekSecenekleri {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string | null;
  signal?: AbortSignal;
  veri?: object;
}

export async function istekGonder(
  yol: string,
  { method = 'GET', token, signal, veri }: IstekSecenekleri = {},
): Promise<Response> {
  const headers = new Headers();
  if (token) headers.set('Authorization', 'Bearer ' + token);

  let body;
  if (veri instanceof URLSearchParams) {
    // OAuth2 giriş formunun alanları JSON olarak gönderilmez.
    body = veri;
  } else if (veri) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(veri);
  }

  const cevap = await fetch(TABAN_URL + yol, { method, headers, signal, body });
  if (!cevap.ok) {
    const hata = await cevap.json().catch(() => null);
    let mesaj = 'İşlem tamamlanamadı.';
    if (typeof hata?.detail === 'string') {
      mesaj = hata.detail;
    } else if (cevap.status === 422) {
      mesaj = 'Form alanlarını kontrol edin.';
    }
    throw new ApiHatasi(cevap.status, mesaj);
  }
  return cevap;
}

export async function istek<T>(yol: string, secenekler?: IstekSecenekleri): Promise<T> {
  const cevap = await istekGonder(yol, secenekler);
  // Silme ve iptal işlemleri 204 döner, okunacak JSON yoktur.
  if (cevap.status === 204) return undefined as T;
  return cevap.json();
}

export function hataMesaji(hata: unknown): string {
  return hata instanceof ApiHatasi ? hata.message : 'Sunucuya bağlanılamadı. Tekrar deneyin.';
}
