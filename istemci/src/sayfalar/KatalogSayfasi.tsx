import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { katalogGetir, kategorileriGetir } from '../api/katalog.ts';
import { HataMesaji } from '../bilesenler/HataMesaji.tsx';
import { KitapKarti } from '../bilesenler/KitapKarti.tsx';
import { useVeri } from '../hooks/useVeri.ts';

const SAYFA_BOYUTU = 6;

export function KatalogSayfasi() {
  const [parametreler, setParametreler] = useSearchParams();
  const kategori = parametreler.get('kategori') ?? '';
  const q = parametreler.get('q') ?? '';
  const sayi = Number(parametreler.get('sayfa') ?? 1);
  const sayfa = Number.isInteger(sayi) && sayi > 0 ? sayi : 1;
  const [arama, setArama] = useState(q);
  const kategoriler = useVeri(kategorileriGetir, []);
  const sonuc = useVeri(
    (signal) => katalogGetir({ sayfa, boyut: SAYFA_BOYUTU, kategori, q }, signal),
    [kategori, q, sayfa],
  );

  // Tarayıcının geri ve ileri düğmeleri arama kutusunu da güncellesin.
  useEffect(() => {
    setArama(q);
  }, [q]);

  function goster(yeniSayfa: number, yeniKategori = kategori, yeniArama = q) {
    const sorgu = new URLSearchParams();
    if (yeniArama) sorgu.set('q', yeniArama);
    if (yeniKategori) sorgu.set('kategori', yeniKategori);
    if (yeniSayfa > 1) sorgu.set('sayfa', String(yeniSayfa));
    setParametreler(sorgu);
  }

  function ara(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    goster(1, kategori, arama.trim());
  }

  return (
    <>
      <section className="manset">
        <h1>Kitap kataloğu</h1>
        <p>Bir kitap bulun, nüshalarını inceleyin ve rafta yoksa rezervasyon yapın.</p>
        <form className="arama" onSubmit={ara}>
          <label>
            Başlık veya yazar
            <input
              type="search"
              placeholder="Örn. web programlama"
              maxLength={120}
              value={arama}
              onChange={(olay) => setArama(olay.target.value)}
            />
          </label>
          <label>
            Kategori
            <select
              value={kategori}
              disabled={kategoriler.tur === 'yukleniyor'}
              onChange={(olay) => goster(1, olay.target.value, arama.trim())}
            >
              <option value="">Tüm kategoriler</option>
              {kategoriler.tur === 'basarili' &&
                kategoriler.veri.map((ad) => <option key={ad}>{ad}</option>)}
              {kategori &&
                (kategoriler.tur !== 'basarili' || !kategoriler.veri.includes(kategori)) && (
                  <option value={kategori}>{kategori}</option>
                )}
            </select>
          </label>
          <button type="submit">Kitap ara</button>
        </form>
        {kategoriler.tur === 'hata' && (
          <HataMesaji mesaj={`Kategoriler yüklenemedi. ${kategoriler.mesaj}`} />
        )}
      </section>
      {sonuc.tur === 'yukleniyor' && <p role="status">Katalog yükleniyor…</p>}
      {sonuc.tur === 'hata' && <HataMesaji mesaj={sonuc.mesaj} />}
      {sonuc.tur === 'basarili' && (
        <section aria-label="Arama sonuçları">
          <p className="soluk" role="status">
            {sonuc.veri.toplam} kitap
          </p>
          {sonuc.veri.kitaplar.length === 0 && (
            <p className="bildirim">Bu sayfada aramanıza uyan kitap yok.</p>
          )}
          <ul className="kartlar">
            {sonuc.veri.kitaplar.map((kitap) => (
              <li key={kitap.id}>
                <KitapKarti kitap={kitap} sorgu={parametreler.toString()} />
              </li>
            ))}
          </ul>
          <div className="sayfalama">
            <button
              type="button"
              className="ikincil"
              disabled={sayfa <= 1}
              onClick={() => goster(sayfa - 1)}
            >
              Önceki
            </button>
            <span>Sayfa {sayfa}</span>
            <button
              type="button"
              className="ikincil"
              disabled={sayfa * SAYFA_BOYUTU >= sonuc.veri.toplam}
              onClick={() => goster(sayfa + 1)}
            >
              Sonraki
            </button>
          </div>
        </section>
      )}
    </>
  );
}
