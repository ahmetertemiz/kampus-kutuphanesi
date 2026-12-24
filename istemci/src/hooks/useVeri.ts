import { useEffect, useState, type DependencyList } from 'react';
import { hataMesaji } from '../api/istemci.ts';

export type VeriDurumu<T> =
  { tur: 'yukleniyor' } | { tur: 'hata'; mesaj: string } | { tur: 'basarili'; veri: T };

export function useVeri<T>(
  cagri: (signal: AbortSignal) => Promise<T>,
  bagimliliklar: DependencyList,
): VeriDurumu<T> {
  const [durum, setDurum] = useState<VeriDurumu<T>>({ tur: 'yukleniyor' });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function veriyiGetir() {
      setDurum({ tur: 'yukleniyor' });
      try {
        const veri = await cagri(signal);
        if (!signal.aborted) setDurum({ tur: 'basarili', veri });
      } catch (hata) {
        if (!signal.aborted) setDurum({ tur: 'hata', mesaj: hataMesaji(hata) });
      }
    }

    veriyiGetir();
    // Örneğin kategori değiştiğinde önceki aramadan kalan isteği iptal et.
    return () => controller.abort();
  }, bagimliliklar);

  return durum;
}
