import { useState, type FormEvent } from 'react';
import { hataMesaji } from '../api/istemci.ts';
import { iadeAl, oduncVer, uyeleriGetir } from '../api/dolasim.ts';
import {
  katalogGetir,
  kitapEkle,
  kitapGetir,
  kitapGuncelle,
  kitapSil,
  nushaEkle,
  nushaGuncelle,
  nushaSil,
} from '../api/katalog.ts';
import { HataMesaji } from '../bilesenler/HataMesaji.tsx';
import { KitapFormu } from '../bilesenler/KitapFormu.tsx';
import { NushaSatiri } from '../bilesenler/NushaSatiri.tsx';
import { OduncFormu } from '../bilesenler/OduncFormu.tsx';
import { OduncListesi } from '../bilesenler/OduncListesi.tsx';
import { useOturum } from '../hooks/useOturum.ts';
import { useVeri } from '../hooks/useVeri.ts';
import type { KitapGirdi } from '../tipler.ts';

const SAYFA_BOYUTU = 20;

export function KutuphaneciPaneli() {
  const { token } = useOturum();
  const [kitapId, setKitapId] = useState(0);
  const [sayfa, setSayfa] = useState(1);
  const [yenilemeSayaci, setYenilemeSayaci] = useState(0);
  const [barkod, setBarkod] = useState('');
  const [hata, setHata] = useState('');
  const [bilgi, setBilgi] = useState('');
  const [bekliyor, setBekliyor] = useState(false);

  const kitaplar = useVeri(
    (signal) => katalogGetir({ sayfa, boyut: SAYFA_BOYUTU }, signal),
    [sayfa, yenilemeSayaci],
  );
  const detay = useVeri(
    async (signal) => (kitapId ? kitapGetir(kitapId, signal) : null),
    [kitapId, yenilemeSayaci],
  );
  const uyeler = useVeri((signal) => uyeleriGetir(token, signal), [token]);
  const secili = detay.tur === 'basarili' && detay.veri?.id === kitapId ? detay.veri : null;

  if (!token) return null;
  const aktifToken = token;

  // Ödünç ve iade hem listeyi hem seçili kitabın nüshalarını değiştirir.
  async function uygula(islem: () => Promise<unknown>, mesaj: string) {
    setHata('');
    setBilgi('');
    setBekliyor(true);
    try {
      await islem();
      setBilgi(mesaj);
      setYenilemeSayaci((onceki) => onceki + 1);
    } catch (sorun) {
      setHata(hataMesaji(sorun));
    } finally {
      setBekliyor(false);
      // Alt kısımdaki ödünç formundan sonra üstteki işlem sonucunu göster.
      if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function kitapSec(id: number) {
    setKitapId(id);
    setBarkod('');
    setHata('');
    setBilgi('');
  }

  function kitabiKaydet(veri: KitapGirdi, ilkBarkod: string) {
    if (kitapId) {
      return uygula(() => kitapGuncelle(kitapId, veri, aktifToken), 'Kitap güncellendi.');
    }
    return uygula(async () => {
      const yeni = await kitapEkle(veri, ilkBarkod, aktifToken);
      kitapSec(yeni.id);
    }, 'Kitap ve ilk nüshası eklendi.');
  }

  function kitabiSil() {
    if (!secili || !window.confirm(`“${secili.baslik}” katalogdan kaldırılsın mı?`)) return;
    return uygula(async () => {
      await kitapSil(secili.id, aktifToken);
      if (sayfa > 1 && kitaplar.tur === 'basarili' && kitaplar.veri.kitaplar.length === 1) {
        setSayfa(sayfa - 1);
      }
      kitapSec(0);
    }, 'Kitap katalogdan kaldırıldı.');
  }

  function yeniNusha(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    return uygula(async () => {
      await nushaEkle(kitapId, barkod, aktifToken);
      setBarkod('');
    }, 'Nüsha eklendi.');
  }

  function nushayiKaydet(id: number, yeniBarkod: string, durum?: 'rafta' | 'kayip') {
    return uygula(() => nushaGuncelle(id, yeniBarkod, durum, aktifToken), 'Nüsha güncellendi.');
  }

  function nushayiSil(id: number) {
    return uygula(() => nushaSil(id, aktifToken), 'Nüsha katalogdan kaldırıldı.');
  }

  function oduncKaydet(nushaId: number, uyeId: number) {
    return uygula(() => oduncVer(nushaId, uyeId, aktifToken), 'Ödünç kaydı oluşturuldu.');
  }

  function iadeKaydet(id: number) {
    return uygula(() => iadeAl(id, aktifToken), 'İade alındı. Nüsha rafa döndü.');
  }

  return (
    <>
      <h1>Kütüphaneci paneli</h1>
      {hata && <HataMesaji mesaj={hata} />}
      {bilgi && (
        <p className="bildirim" role="status">
          {bilgi}
        </p>
      )}
      <OduncListesi bekliyor={bekliyor} yenilemeSayaci={yenilemeSayaci} onIade={iadeKaydet} />
      <section className="panel">
        <h2>Katalog işlemleri</h2>
        {kitaplar.tur === 'yukleniyor' && <p role="status">Kitaplar yükleniyor…</p>}
        {kitaplar.tur === 'hata' && <HataMesaji mesaj={kitaplar.mesaj} />}
        {kitaplar.tur === 'basarili' && (
          <div className="satir-formu">
            <label>
              İşlem yapılacak kitap
              <select
                disabled={bekliyor}
                value={kitapId}
                onChange={(o) => kitapSec(Number(o.target.value))}
              >
                <option value="0">Yeni kitap</option>
                {secili && !kitaplar.veri.kitaplar.some((k) => k.id === secili.id) && (
                  <option value={secili.id}>{secili.baslik}</option>
                )}
                {kitaplar.veri.kitaplar.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.baslik}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="ikincil"
              disabled={sayfa === 1}
              onClick={() => setSayfa(sayfa - 1)}
            >
              Önceki kitaplar
            </button>
            <button
              type="button"
              className="ikincil"
              disabled={sayfa * SAYFA_BOYUTU >= kitaplar.veri.toplam}
              onClick={() => setSayfa(sayfa + 1)}
            >
              Sonraki kitaplar
            </button>
          </div>
        )}
        {kitapId === 0 && <KitapFormu bekliyor={bekliyor} onKaydet={kitabiKaydet} />}
        {kitapId !== 0 && detay.tur === 'yukleniyor' && (
          <p role="status">Kitap ayrıntısı yükleniyor…</p>
        )}
        {detay.tur === 'hata' && <HataMesaji mesaj={detay.mesaj} />}
        {secili && (
          <>
            <h3>{secili.baslik}</h3>
            <KitapFormu
              key={secili.id}
              baslangic={secili}
              bekliyor={bekliyor}
              onKaydet={kitabiKaydet}
            />
            <button type="button" className="ikincil" disabled={bekliyor} onClick={kitabiSil}>
              Kitabı sil
            </button>
            <h3>Nüshalar</h3>
            <ul className="kayitlar">
              {secili.nushalar.map((nusha) => (
                <NushaSatiri
                  key={nusha.id}
                  nusha={nusha}
                  bekliyor={bekliyor}
                  onKaydet={nushayiKaydet}
                  onSil={nushayiSil}
                />
              ))}
            </ul>
            <form className="satir-formu" onSubmit={yeniNusha}>
              <label>
                Yeni barkod
                <input
                  maxLength={120}
                  value={barkod}
                  onChange={(o) => setBarkod(o.target.value)}
                  required
                />
              </label>
              <button disabled={bekliyor}>Nüsha ekle</button>
            </form>
            <h3>Ödünç ver</h3>
            {uyeler.tur === 'yukleniyor' && <p role="status">Üyeler yükleniyor…</p>}
            {uyeler.tur === 'hata' && <HataMesaji mesaj={uyeler.mesaj} />}
            {uyeler.tur === 'basarili' && (
              <OduncFormu
                key={secili.id}
                nushalar={secili.nushalar}
                uyeler={uyeler.veri}
                bekliyor={bekliyor}
                onOduncVer={oduncKaydet}
              />
            )}
          </>
        )}
      </section>
    </>
  );
}
