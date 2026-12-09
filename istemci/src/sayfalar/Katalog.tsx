import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { istek, hataMesaji } from '../api/istemci'
import { katalogGetir, kitapGetir, rezervasyonYap } from '../api/kutuphane'
import { Hata, nushaEtiketleri } from '../bilesenler/Ortak'
import { useOturum } from '../hooks/useOturum'
import { useVeri } from '../hooks/useVeri'

const SAYFA_BOYUTU = 6

export function KatalogSayfasi() {
  const [parametreler, ayarla] = useSearchParams()
  const kategori = parametreler.get('kategori') ?? ''
  const q = parametreler.get('q') ?? ''
  const sayi = Number(parametreler.get('sayfa') ?? 1)
  const sayfa = Number.isInteger(sayi) && sayi > 0 ? sayi : 1
  const [arama, setArama] = useState(q)
  const kategoriler = useVeri((signal) => istek<string[]>('/kategoriler', { signal }), [])
  const sonuc = useVeri((signal) => {
    const sorgu = new URLSearchParams({ sayfa: String(sayfa), boyut: String(SAYFA_BOYUTU) })
    if (kategori) sorgu.set('kategori', kategori)
    if (q) sorgu.set('q', q)
    return katalogGetir(sorgu, signal)
  }, [kategori, q, sayfa])

  function goster(yeniSayfa: number, yeniKategori = kategori, yeniArama = q) {
    const sorgu = new URLSearchParams()
    if (yeniArama) sorgu.set('q', yeniArama)
    if (yeniKategori) sorgu.set('kategori', yeniKategori)
    if (yeniSayfa > 1) sorgu.set('sayfa', String(yeniSayfa))
    ayarla(sorgu)
  }

  function ara(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault()
    goster(1, kategori, arama.trim())
  }

  return <>
    <section className="manset">
      <h1>Kitap kataloğu</h1>
      <p>Bir kitap bulun, nüshalarını inceleyin ve rafta yoksa rezervasyon yapın.</p>
      <form className="arama" onSubmit={ara}>
        <label>Başlık veya yazar
          <input type="search" placeholder="Örn. web programlama" maxLength={120}
            value={arama} onChange={(olay) => setArama(olay.target.value)} />
        </label>
        <label>Kategori
          <select value={kategori} onChange={(olay) => goster(1, olay.target.value)}>
            <option value="">Tüm kategoriler</option>
            {kategoriler.tur === 'basarili' && kategoriler.veri.veri.map((ad) => <option key={ad}>{ad}</option>)}
          </select>
        </label>
        <button type="submit">Kitap ara</button>
      </form>
    </section>
    {sonuc.tur === 'yukleniyor' && <p role="status">Katalog yükleniyor…</p>}
    {sonuc.tur === 'hata' && <Hata mesaj={sonuc.mesaj} />}
    {sonuc.tur === 'basarili' && <section aria-label="Arama sonuçları">
      <p className="soluk" role="status">{sonuc.veri.toplam} kitap</p>
      {sonuc.veri.kitaplar.length === 0 && <p className="bildirim">Bu sayfada aramanıza uyan kitap yok.</p>}
      <ul className="kartlar">
        {sonuc.veri.kitaplar.map((kitap) => <li key={kitap.id}>
          <article className="kitap-karti">
            <div className="sirt" aria-hidden="true">{kitap.baslik.charAt(0)}</div>
            <div className="kitap-karti-icerik">
              <p className="soluk">{kitap.kategori} · {kitap.yayinYili}</p>
              <h2><Link to={`/kitaplar/${kitap.id}`}>{kitap.baslik}</Link></h2>
              <p>{kitap.yazar}</p>
            </div>
          </article>
        </li>)}
      </ul>
      <div className="sayfalama">
        <button type="button" className="ikincil" disabled={sayfa <= 1} onClick={() => goster(sayfa - 1)}>Önceki</button>
        <span>Sayfa {sayfa}</span>
        <button type="button" className="ikincil" disabled={sayfa * SAYFA_BOYUTU >= sonuc.veri.toplam}
          onClick={() => goster(sayfa + 1)}>Sonraki</button>
      </div>
    </section>}
  </>
}

export function KitapDetaySayfasi() {
  const { id } = useParams()
  const kitapId = Number(id)
  const { token, kullanici } = useOturum()
  const [sonuc, setSonuc] = useState('')
  const [hata, setHata] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const kitap = useVeri((signal) => kitapGetir(kitapId, signal), [kitapId])

  async function rezerveEt() {
    if (!token) return
    setBekliyor(true)
    setHata('')
    try {
      await rezervasyonYap(kitapId, token)
      setSonuc('Rezervasyon oluşturuldu. Hesabım sayfasından takip edebilirsiniz.')
    } catch (sorun) {
      setHata(hataMesaji(sorun))
    } finally {
      setBekliyor(false)
    }
  }

  if (kitap.tur === 'yukleniyor') return <p role="status">Kitap yükleniyor…</p>
  if (kitap.tur === 'hata') return <Hata mesaj={kitap.mesaj} />
  const detay = kitap.veri.veri

  return <>
    <Link to="/">← Kataloğa dön</Link>
    <section className="panel detay">
      <p className="soluk">{detay.kategori} · {detay.yayinYili}</p>
      <h1>{detay.baslik}</h1>
      <p>{detay.yazar} · ISBN {detay.isbn}</p>
      <h2>Nüshalar</h2>
      <p>{detay.raftaSayisi} nüsha rafta</p>
      <table>
        <thead><tr><th scope="col">Barkod</th><th scope="col">Durum</th></tr></thead>
        <tbody>{detay.nushalar.map((nusha) => <tr key={nusha.id}>
          <td>{nusha.barkod}</td><td>{nushaEtiketleri[nusha.durum]}</td>
        </tr>)}</tbody>
      </table>
      {detay.raftaSayisi === 0 && kullanici?.rol === 'uye' &&
        <button disabled={bekliyor || !!sonuc} onClick={() => void rezerveEt()}>Rezerve et</button>}
      {detay.raftaSayisi === 0 && !kullanici && <p><Link to="/giris">Rezervasyon için giriş yapın</Link></p>}
      {hata && <Hata mesaj={hata} />}
      {sonuc && <p className="bildirim" role="status">{sonuc}</p>}
    </section>
  </>
}
