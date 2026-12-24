import { createContext, useEffect, useState, type ReactNode } from 'react';
import { ApiHatasi } from '../api/istemci.ts';
import { kullaniciGetir, oturumAc } from '../api/auth.ts';
import type { Kullanici } from '../tipler.ts';

interface OturumBaglami {
  token: string | null;
  kullanici: Kullanici | null;
  yukleniyor: boolean;
  girisYap: (ad: string, sifre: string) => Promise<void>;
  cikisYap: () => void;
}

export const OturumContext = createContext<OturumBaglami | null>(null);
const ANAHTAR = 'kampus-kutuphanesi.oturum';

export function OturumProvider({ children }: { children: ReactNode }) {
  const [baslangicToken] = useState(() => localStorage.getItem(ANAHTAR));
  const [token, setToken] = useState<string | null>(null);
  const [kullanici, setKullanici] = useState<Kullanici | null>(null);
  const [yukleniyor, setYukleniyor] = useState(baslangicToken !== null);

  useEffect(() => {
    if (!baslangicToken) return;
    const controller = new AbortController();
    kullaniciGetir(baslangicToken, controller.signal)
      .then((veri) => {
        if (controller.signal.aborted) return;
        setToken(baslangicToken);
        setKullanici(veri);
      })
      .catch((hata: unknown) => {
        if (!controller.signal.aborted && hata instanceof ApiHatasi && hata.status === 401) {
          localStorage.removeItem(ANAHTAR);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setYukleniyor(false);
      });
    return () => controller.abort();
  }, [baslangicToken]);

  async function girisYap(ad: string, sifre: string) {
    const yeniToken = await oturumAc(ad, sifre);
    const veri = await kullaniciGetir(yeniToken);
    localStorage.setItem(ANAHTAR, yeniToken);
    setToken(yeniToken);
    setKullanici(veri);
  }

  function cikisYap() {
    localStorage.removeItem(ANAHTAR);
    setToken(null);
    setKullanici(null);
  }

  return (
    <OturumContext.Provider value={{ token, kullanici, yukleniyor, girisYap, cikisYap }}>
      {children}
    </OturumContext.Provider>
  );
}
