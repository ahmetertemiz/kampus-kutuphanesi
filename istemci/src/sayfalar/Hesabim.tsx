import { useState } from 'react'
import { istek, hataMesaji } from '../api/istemci'
import { rezervasyonIptal } from '../api/kutuphane'
import { Hata, tarihYaz } from '../bilesenler/Ortak'
import { useOturum } from '../hooks/useOturum'
import { useVeri } from '../hooks/useVeri'
import type { Odunc, Rezervasyon } from '../tipler'

const durumlar = { bekliyor: 'Bekliyor', hazir: 'Hazır', iptal: 'İptal edildi', tamamlandi: 'Tamamlandı' }

export function HesabimSayfasi() {
  const { token, kullanici } = useOturum()
  const [surum, setSurum] = useState(0)
  const [bekleyen, setBekleyen] = useState<number | null>(null)
  const [hata, setHata] = useState('')
  const oduncler = useVeri((signal) => istek<Odunc[]>('/oduncler/benim', { token, signal }), [token])
  const rezervasyonlar = useVeri(
    (signal) => istek<Rezervasyon[]>('/rezervasyonlar/benim', { token, signal }),
    [token, surum],
  )

  async function iptal(id: number) {
    if (!token) return
    setBekleyen(id)
    setHata('')
    try {
      await rezervasyonIptal(id, token)
      setSurum((onceki) => onceki + 1)
    } catch (sorun) {
      setHata(hataMesaji(sorun))
    } finally {
      setBekleyen(null)
    }
  }

  return <>
    <h1>Hesabım</h1>
    <p className="soluk">{kullanici?.kullaniciAdi}</p>
    <section className="panel">
      <h2>Ödünçlerim</h2>
      {oduncler.tur === 'yukleniyor' && <p role="status">Ödünçler yükleniyor…</p>}
      {oduncler.tur === 'hata' && <Hata mesaj={oduncler.mesaj} />}
      {oduncler.tur === 'basarili' && (oduncler.veri.veri.length === 0
        ? <p>Henüz ödünç kitabınız yok.</p>
        : <ul className="kayitlar">{oduncler.veri.veri.map((odunc) => {
          const gecikti = odunc.durum === 'aktif' && new Date(odunc.sonIadeTarihi).getTime() < Date.now()
          return <li key={odunc.id}><strong>{odunc.kitapBasligi}</strong>
            <span>Son iade: {tarihYaz(odunc.sonIadeTarihi)}</span>
            <span className={gecikti ? 'gecikmis' : 'soluk'}>
              {gecikti ? 'Gecikmiş' : odunc.durum === 'aktif' ? 'Aktif' : 'İade edildi'}
            </span>
          </li>
        })}</ul>)}
    </section>
    <section className="panel">
      <h2>Rezervasyonlarım</h2>
      {hata && <Hata mesaj={hata} />}
      {rezervasyonlar.tur === 'yukleniyor' && <p role="status">Rezervasyonlar yükleniyor…</p>}
      {rezervasyonlar.tur === 'hata' && <Hata mesaj={rezervasyonlar.mesaj} />}
      {rezervasyonlar.tur === 'basarili' && (rezervasyonlar.veri.veri.length === 0
        ? <p>Henüz rezervasyonunuz yok.</p>
        : <ul className="kayitlar">{rezervasyonlar.veri.veri.map((kayit) => <li key={kayit.id}>
          <strong>{kayit.kitapBasligi}</strong><span>{durumlar[kayit.durum]}</span>
          {(kayit.durum === 'bekliyor' || kayit.durum === 'hazir') &&
            <button className="ikincil" disabled={bekleyen !== null} onClick={() => void iptal(kayit.id)}>İptal et</button>}
        </li>)}</ul>)}
    </section>
  </>
}
