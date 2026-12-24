import { useState } from 'react';
import { oduncleriGetir } from '../api/dolasim.ts';
import { useOturum } from '../hooks/useOturum.ts';
import { useVeri } from '../hooks/useVeri.ts';
import { geciktiMi, tarihYaz } from '../gosterim.ts';
import { HataMesaji } from './HataMesaji.tsx';

interface OduncListesiProps {
  bekliyor: boolean;
  yenilemeSayaci: number;
  onIade: (id: number) => void;
}

export function OduncListesi({ bekliyor, yenilemeSayaci, onIade }: OduncListesiProps) {
  const { token } = useOturum();
  const [gecikmis, setGecikmis] = useState(false);
  const oduncler = useVeri(
    (signal) => oduncleriGetir(gecikmis, token, signal),
    [token, yenilemeSayaci, gecikmis],
  );

  const aktifOduncler =
    oduncler.tur === 'basarili' ? oduncler.veri.filter((odunc) => odunc.durum === 'aktif') : [];

  return (
    <section className="panel" aria-labelledby="dolasim">
      <div className="bolum-baslik">
        <h2 id="dolasim">Ödünçler ve iadeler</h2>
        <label className="onay">
          <input
            type="checkbox"
            checked={gecikmis}
            onChange={(o) => setGecikmis(o.target.checked)}
          />
          Yalnız gecikenler
        </label>
      </div>
      {oduncler.tur === 'yukleniyor' && <p role="status">Ödünçler yükleniyor…</p>}
      {oduncler.tur === 'hata' && <HataMesaji mesaj={oduncler.mesaj} />}
      {oduncler.tur === 'basarili' && aktifOduncler.length === 0 && (
        <p>Bu görünümde aktif ödünç yok.</p>
      )}
      {aktifOduncler.length > 0 && (
        <ul className="kayitlar">
          {aktifOduncler.map((odunc) => (
            <li key={odunc.id}>
              <strong>{odunc.kitapBasligi}</strong>
              <span>
                {odunc.barkod} · Üye #{odunc.kullaniciId}
              </span>
              <span className={geciktiMi(odunc) ? 'gecikmis' : 'soluk'}>
                Son iade: {tarihYaz(odunc.sonIadeTarihi)}
              </span>
              <button
                type="button"
                className="ikincil"
                disabled={bekliyor}
                onClick={() => onIade(odunc.id)}
              >
                İade al
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
