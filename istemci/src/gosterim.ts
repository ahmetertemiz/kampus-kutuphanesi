import type { Odunc } from './tipler.ts';

export function tarihYaz(metin: string) {
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'medium',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(metin));
}

export function geciktiMi(odunc: Odunc) {
  return odunc.durum === 'aktif' && new Date(odunc.sonIadeTarihi).getTime() < Date.now();
}

export const nushaEtiketleri = { rafta: 'Rafta', oduncte: 'Ödünçte', kayip: 'Kayıp' };
