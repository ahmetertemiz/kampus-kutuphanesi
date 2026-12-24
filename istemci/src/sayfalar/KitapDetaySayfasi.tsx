import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { hataMesaji } from '../api/istemci.ts';
import { kitapGetir } from '../api/katalog.ts';
import { rezervasyonYap } from '../api/dolasim.ts';
import { HataMesaji } from '../bilesenler/HataMesaji.tsx';
import { nushaEtiketleri } from '../gosterim.ts';
import { useOturum } from '../hooks/useOturum.ts';
import { useVeri } from '../hooks/useVeri.ts';

export function KitapDetaySayfasi() {
  const { id } = useParams();
  const { search } = useLocation();
  const kitapId = Number(id);
  const { token, kullanici } = useOturum();
  const [sonuc, setSonuc] = useState('');
  const [hata, setHata] = useState('');
  const [bekliyor, setBekliyor] = useState(false);
  const kitap = useVeri((signal) => kitapGetir(kitapId, signal), [kitapId]);

  async function rezerveEt() {
    if (!token) return;
    setBekliyor(true);
    setHata('');
    try {
      await rezervasyonYap(kitapId, token);
      setSonuc('Rezervasyon oluşturuldu. Hesabım sayfasından takip edebilirsiniz.');
    } catch (sorun) {
      setHata(hataMesaji(sorun));
    } finally {
      setBekliyor(false);
    }
  }

  if (kitap.tur === 'yukleniyor') return <p role="status">Kitap yükleniyor…</p>;
  if (kitap.tur === 'hata') return <HataMesaji mesaj={kitap.mesaj} />;
  const detay = kitap.veri;

  return (
    <>
      <Link to={'/' + search}>← Kataloğa dön</Link>
      <section className="panel detay">
        <p className="soluk">
          {detay.kategori} · {detay.yayinYili}
        </p>
        <h1>{detay.baslik}</h1>
        <p>
          {detay.yazar} · ISBN {detay.isbn}
        </p>
        <h2>Nüshalar</h2>
        <p>{detay.raftaSayisi} nüsha rafta</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Barkod</th>
              <th scope="col">Durum</th>
            </tr>
          </thead>
          <tbody>
            {detay.nushalar.map((nusha) => (
              <tr key={nusha.id}>
                <td>{nusha.barkod}</td>
                <td>{nushaEtiketleri[nusha.durum]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {detay.raftaSayisi === 0 && kullanici?.rol === 'uye' && (
          <button disabled={bekliyor || !!sonuc} onClick={rezerveEt}>
            Rezerve et
          </button>
        )}
        {detay.raftaSayisi === 0 && !kullanici && (
          <p>
            <Link to="/giris">Rezervasyon için giriş yapın</Link>
          </p>
        )}
        {hata && <HataMesaji mesaj={hata} />}
        {sonuc && (
          <p className="bildirim" role="status">
            {sonuc}
          </p>
        )}
      </section>
    </>
  );
}
