import { useEffect, useState, type DependencyList } from 'react'
import { hataMesaji } from '../api/istemci'

export type VeriDurumu<T> =
  | { tur: 'yukleniyor' }
  | { tur: 'hata'; mesaj: string }
  | { tur: 'basarili'; veri: T }

export function useVeri<T>(
  yukle: (signal: AbortSignal) => Promise<T>, bagimliliklar: DependencyList,
): VeriDurumu<T> {
  const [durum, setDurum] = useState<VeriDurumu<T>>({ tur: 'yukleniyor' })

  useEffect(() => {
    const istek = new AbortController()
    setDurum({ tur: 'yukleniyor' })
    yukle(istek.signal).then(
      (veri) => {
        if (!istek.signal.aborted) setDurum({ tur: 'basarili', veri })
      },
      (hata: unknown) => {
        if (!istek.signal.aborted) setDurum({ tur: 'hata', mesaj: hataMesaji(hata) })
      },
    )
    return () => istek.abort()
  }, bagimliliklar)

  return durum
}
