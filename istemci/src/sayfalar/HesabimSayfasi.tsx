import { useState } from 'react';
import { hataMesaji } from '../api/istemci.ts';
import { odunclerimiGetir, rezervasyonIptal, rezervasyonlarimiGetir } from '../api/dolasim.ts';
import { HataMesaji } from '../bilesenler/HataMesaji.tsx';
import { useOturum } from '../hooks/useOturum.ts';
import { useVeri } from '../hooks/useVeri.ts';
import { useWebSocket } from '../hooks/useWebSocket.ts';
import { geciktiMi, tarihYaz } from '../gosterim.ts';

const durumlar = {
  bekliyor: 'Bekliyor',
  hazir: 'Hazır',
  iptal: 'İptal edildi',
  tamamlandi: 'Tamamlandı',
};
const baglantiMetni = {
  baglaniyor: 'Canlı bildirimlere bağlanılıyor…',
  bagli: 'Canlı bildirimler açık',
  koptu: 'Bağlantı kesildi. Tekrar bağlanılacak.',
  yetkisiz: 'Canlı bildirimler için tekrar giriş yapın.',
};

function Odunclerim() {
  const { token } = useOturum();
  const oduncler = useVeri((signal) => odunclerimiGetir(token, signal), [token]);

  if (oduncler.tur === 'yukleniyor') return <p role="status">Ödünçler yükleniyor…</p>;
  if (oduncler.tur === 'hata') return <HataMesaji mesaj={oduncler.mesaj} />;
  if (oduncler.veri.length === 0) return <p>Henüz ödünç kitabınız yok.</p>;

  return (
    <ul className="kayitlar">
      {oduncler.veri.map((odunc) => (
        <li key={odunc.id}>
          <strong>{odunc.kitapBasligi}</strong>
          <span>Son iade: {tarihYaz(odunc.sonIadeTarihi)}</span>
          {geciktiMi(odunc) ? (
            <span className="gecikmis">Gecikmiş</span>
          ) : (
            <span className="soluk">{odunc.durum === 'aktif' ? 'Aktif' : 'İade edildi'}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Rezervasyonlarim() {
  const { token } = useOturum();
  const [yenilemeSayaci, setYenilemeSayaci] = useState(0);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState('');
  const { durum, sonMesaj } = useWebSocket(token);

  // Yeniden bağlanıldığında arada kaçan değişiklikleri de sunucudan al.
  const rezervasyonlar = useVeri(
    (signal) => rezervasyonlarimiGetir(token, signal),
    [token, yenilemeSayaci, sonMesaj],
  );

  async function iptalEt(id: number) {
    if (!token) return;
    setBekliyor(true);
    setHata('');
    try {
      await rezervasyonIptal(id, token);
      setYenilemeSayaci((onceki) => onceki + 1);
    } catch (sorun) {
      setHata(hataMesaji(sorun));
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <>
      <p className="soluk">{baglantiMetni[durum]}</p>
      {hata && <HataMesaji mesaj={hata} />}
      {rezervasyonlar.tur === 'yukleniyor' && <p role="status">Rezervasyonlar yükleniyor…</p>}
      {rezervasyonlar.tur === 'hata' && <HataMesaji mesaj={rezervasyonlar.mesaj} />}
      {rezervasyonlar.tur === 'basarili' && rezervasyonlar.veri.length === 0 && (
        <p>Henüz rezervasyonunuz yok.</p>
      )}
      {rezervasyonlar.tur === 'basarili' && (
        <ul className="kayitlar">
          {rezervasyonlar.veri.map((kayit) => (
            <li key={kayit.id}>
              <strong>{kayit.kitapBasligi}</strong>
              <span>{durumlar[kayit.durum]}</span>
              {(kayit.durum === 'bekliyor' || kayit.durum === 'hazir') && (
                <button className="ikincil" disabled={bekliyor} onClick={() => iptalEt(kayit.id)}>
                  İptal et
                </button>
              )}
              {kayit.durum === 'hazir' &&
                sonMesaj?.tip === 'rezervasyon_hazir' &&
                kayit.kitapId === sonMesaj.kitapId && (
                  <span className="bildirim" role="status">
                    {sonMesaj.kitapBasligi} için rezervasyonunuz hazır.
                  </span>
                )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function HesabimSayfasi() {
  const { kullanici } = useOturum();
  return (
    <>
      <h1>Hesabım</h1>
      <p className="soluk">{kullanici?.kullaniciAdi}</p>
      <section className="panel">
        <h2>Ödünçlerim</h2>
        <Odunclerim />
      </section>
      <section className="panel">
        <h2>Rezervasyonlarım</h2>
        <Rezervasyonlarim />
      </section>
    </>
  );
}
