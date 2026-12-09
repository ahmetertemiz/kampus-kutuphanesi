import { useState, type FormEvent } from 'react'
import { hataMesaji, istek } from '../api/istemci'
import {
  iadeAl, kitapEkle, kitapGetir, kitapGuncelle, kitapSil,
  nushaEkle, nushaGuncelle, nushaSil, oduncVer,
} from '../api/kutuphane'
import { KitapFormu } from '../bilesenler/KitapFormu'
import { Hata, nushaEtiketleri, tarihYaz } from '../bilesenler/Ortak'
import { useOturum } from '../hooks/useOturum'
import { useVeri } from '../hooks/useVeri'
import type { Kitap, KitapDetay, Kullanici, Nusha, Odunc } from '../tipler'

function NushaSatiri({ nusha, bekliyor, kaydet, sil }: {
  nusha: Nusha
  bekliyor: boolean
  kaydet: (barkod: string, durum?: 'rafta' | 'kayip') => void
  sil: () => void
}) {
  const [barkod, setBarkod] = useState(nusha.barkod)
  const [durum, setDurum] = useState<'rafta' | 'kayip'>(nusha.durum === 'kayip' ? 'kayip' : 'rafta')
  return <li>
    <form className="satir-formu" onSubmit={(olay) => {
      olay.preventDefault()
      kaydet(barkod, nusha.durum === 'oduncte' ? undefined : durum)
    }}>
      <label>Barkod <input required maxLength={120} value={barkod} onChange={(o) => setBarkod(o.target.value)} /></label>
      {nusha.durum === 'oduncte'
        ? <span>{nushaEtiketleri.oduncte}</span>
        : <label>Durum <select value={durum} onChange={(o) => setDurum(o.target.value === 'kayip' ? 'kayip' : 'rafta')}>
          <option value="rafta">Rafta</option><option value="kayip">Kayıp</option>
        </select></label>}
      <button type="submit" className="ikincil" disabled={bekliyor}>Nüshayı güncelle</button>
      <button type="button" className="ikincil" disabled={bekliyor || nusha.durum === 'oduncte'} onClick={sil}>Nüshayı sil</button>
    </form>
  </li>
}

function OduncFormu({ detay, uyeler, bekliyor, ver }: {
  detay: KitapDetay
  uyeler: Kullanici[]
  bekliyor: boolean
  ver: (nusha: number, uye: number) => void
}) {
  const [nusha, setNusha] = useState('')
  const [uye, setUye] = useState('')

  function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault()
    if (nusha && uye) ver(Number(nusha), Number(uye))
  }

  return <form className="satir-formu" onSubmit={gonder}>
    <div className="secim"><label htmlFor="odunc-nusha">Nüsha barkodu</label>
    <select id="odunc-nusha" required value={nusha} onChange={(o) => setNusha(o.target.value)}>
      <option value="">Nüsha seçin</option>
      {detay.nushalar.map((n) => <option key={n.id} value={n.id}>
        {n.barkod} · {nushaEtiketleri[n.durum]}
      </option>)}
    </select></div>
    <div className="secim"><label htmlFor="odunc-uye">Üye</label>
    <select id="odunc-uye" required value={uye} onChange={(o) => setUye(o.target.value)}>
      <option value="">Üye seçin</option>
      {uyeler.map((u) => <option key={u.id} value={u.id}>{u.kullaniciAdi} (#{u.id})</option>)}
    </select></div>
    <button type="submit" disabled={bekliyor}>Ödünç ver</button>
  </form>
}

export function KutuphaneciPaneli() {
  const { token } = useOturum()
  const [kitapId, setKitapId] = useState(0)
  const [sayfa, setSayfa] = useState(1)
  const [surum, setSurum] = useState(0)
  const [barkod, setBarkod] = useState('')
  const [gecikmis, setGecikmis] = useState(false)
  const [hata, setHata] = useState('')
  const [bilgi, setBilgi] = useState('')
  const [bekliyor, setBekliyor] = useState(false)

  const kitaplar = useVeri((signal) => istek<Kitap[]>(`/kitaplar?sayfa=${sayfa}&boyut=20`, { signal }), [sayfa, surum])
  const detay = useVeri((signal) => kitapId ? kitapGetir(kitapId, signal).then((r) => r.veri) : Promise.resolve(null), [kitapId, surum])
  const uyeler = useVeri((signal) => istek<Kullanici[]>('/uyeler', { token, signal }).then((r) => r.veri), [token])
  const oduncler = useVeri((signal) => istek<Odunc[]>(`/oduncler?gecikmis=${gecikmis}`, { token, signal }), [token, surum, gecikmis])

  if (!token) return null
  const aktifToken = token

  async function uygula(islem: () => Promise<unknown>, mesaj: string) {
    setHata('')
    setBilgi('')
    setBekliyor(true)
    try {
      await islem()
      setBilgi(mesaj)
      setSurum((onceki) => onceki + 1)
    } catch (sorun) {
      setHata(hataMesaji(sorun))
    } finally {
      setBekliyor(false)
    }
  }

  const secili = detay.tur === 'basarili' ? detay.veri : null
  const aktifOduncler = oduncler.tur === 'basarili' ? oduncler.veri.veri.filter((o) => o.durum === 'aktif') : []

  return <>
    <h1>Kütüphaneci paneli</h1>
    {hata && <Hata mesaj={hata} />}
    {bilgi && <p className="bildirim" role="status">{bilgi}</p>}
    <section className="panel" aria-labelledby="dolasim">
      <div className="bolum-baslik">
        <h2 id="dolasim">Ödünçler ve iadeler</h2>
        <label className="onay"><input type="checkbox" checked={gecikmis}
          onChange={(o) => setGecikmis(o.target.checked)} /> Yalnız gecikenler</label>
      </div>
      {oduncler.tur === 'yukleniyor' && <p role="status">Ödünçler yükleniyor…</p>}
      {oduncler.tur === 'hata' && <Hata mesaj={oduncler.mesaj} />}
      {oduncler.tur === 'basarili' && aktifOduncler.length === 0 && <p>Bu görünümde aktif ödünç yok.</p>}
      {aktifOduncler.length > 0 && <ul className="kayitlar">
        {aktifOduncler.map((odunc) => <li key={odunc.id}>
          <strong>{odunc.kitapBasligi}</strong>
          <span>{odunc.barkod} · Üye #{odunc.kullaniciId}</span>
          <span className={new Date(odunc.sonIadeTarihi).getTime() < Date.now() ? 'gecikmis' : 'soluk'}>
            Son iade: {tarihYaz(odunc.sonIadeTarihi)}
          </span>
          <button type="button" className="ikincil" disabled={bekliyor}
            onClick={() => void uygula(() => iadeAl(odunc.id, aktifToken), 'İade alındı. Nüsha rafa döndü.')}>İade al</button>
        </li>)}
      </ul>}
    </section>
    <section className="panel">
      <h2>Katalog işlemleri</h2>
      {kitaplar.tur === 'yukleniyor' && <p role="status">Kitaplar yükleniyor…</p>}
      {kitaplar.tur === 'hata' && <Hata mesaj={kitaplar.mesaj} />}
      {kitaplar.tur === 'basarili' && <>
        <div className="satir-formu">
          <label>İşlem yapılacak kitap
            <select value={kitapId} onChange={(o) => setKitapId(Number(o.target.value))}>
              <option value="0">Yeni kitap</option>
              {secili && !kitaplar.veri.veri.some((k) => k.id === secili.id) &&
                <option value={secili.id}>{secili.baslik}</option>}
              {kitaplar.veri.veri.map((k) => <option key={k.id} value={k.id}>{k.baslik}</option>)}
            </select>
          </label>
          <button type="button" className="ikincil" disabled={sayfa === 1} onClick={() => setSayfa(sayfa - 1)}>Önceki kitaplar</button>
          <button type="button" className="ikincil" disabled={sayfa * 20 >= Number(kitaplar.veri.basliklar.get('X-Toplam-Kayit') ?? kitaplar.veri.veri.length)}
            onClick={() => setSayfa(sayfa + 1)}>Sonraki kitaplar</button>
        </div>
        {kitapId === 0 && <KitapFormu bekliyor={bekliyor} onKaydet={(veri, ilkNushaBarkodu) =>
          void uygula(async () => {
            const cevap = await kitapEkle({ ...veri, ilkNushaBarkodu }, aktifToken)
            setKitapId(cevap.veri.id)
          }, 'Kitap ve ilk nüshası eklendi.')} />}
      </>}
      {kitapId !== 0 && detay.tur === 'yukleniyor' && <p role="status">Kitap ayrıntısı yükleniyor…</p>}
      {detay.tur === 'hata' && <Hata mesaj={detay.mesaj} />}
      {secili && <>
        <h3>{secili.baslik}</h3>
        <KitapFormu key={secili.id} baslangic={secili} bekliyor={bekliyor}
          onKaydet={(veri) => void uygula(() => kitapGuncelle(secili.id, veri, aktifToken), 'Kitap güncellendi.')} />
        <button type="button" className="ikincil" disabled={bekliyor} onClick={() => {
          if (window.confirm(`“${secili.baslik}” katalogdan kaldırılsın mı?`)) {
            void uygula(async () => {
              await kitapSil(secili.id, aktifToken)
              setKitapId(0)
            }, 'Kitap katalogdan kaldırıldı.')
          }
        }}>Kitabı sil</button>
        <h3>Nüshalar</h3>
        <ul className="kayitlar">{secili.nushalar.map((nusha) => <NushaSatiri
          key={`${nusha.id}-${nusha.barkod}-${nusha.durum}`} nusha={nusha} bekliyor={bekliyor}
          kaydet={(yeni, durum) => void uygula(() => nushaGuncelle(nusha.id, { barkod: yeni, durum }, aktifToken), 'Nüsha güncellendi.')}
          sil={() => void uygula(() => nushaSil(nusha.id, aktifToken), 'Nüsha katalogdan kaldırıldı.')} />)}</ul>
        <form className="satir-formu" onSubmit={(olay) => {
          olay.preventDefault()
          void uygula(async () => {
            await nushaEkle(secili.id, barkod, aktifToken)
            setBarkod('')
          }, 'Nüsha eklendi.')
        }}>
          <label>Yeni barkod<input maxLength={120} value={barkod} onChange={(o) => setBarkod(o.target.value)} required /></label>
          <button disabled={bekliyor}>Nüsha ekle</button>
        </form>
        <h3>Ödünç ver</h3>
        {uyeler.tur === 'yukleniyor' && <p role="status">Üyeler yükleniyor…</p>}
        {uyeler.tur === 'hata' && <Hata mesaj={uyeler.mesaj} />}
        {uyeler.tur === 'basarili' && <OduncFormu key={secili.id} detay={secili} uyeler={uyeler.veri} bekliyor={bekliyor}
          ver={(nusha, uye) => void uygula(() => oduncVer(nusha, uye, aktifToken), 'Ödünç kaydı oluşturuldu.')} />}
      </>}
    </section>
  </>
}
