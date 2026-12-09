import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { hataMesaji } from '../api/istemci'
import { kayitOl } from '../api/kutuphane'
import { Hata } from '../bilesenler/Ortak'
import { useOturum } from '../hooks/useOturum'

export function OturumSayfasi({ kayit = false }: { kayit?: boolean }) {
  const { girisYap } = useOturum()
  const ilerle = useNavigate()
  const [ad, setAd] = useState('')
  const [sifre, setSifre] = useState('')
  const [mesaj, setMesaj] = useState('')
  const [bekliyor, setBekliyor] = useState(false)

  async function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault()
    setBekliyor(true)
    setMesaj('')
    try {
      if (kayit) await kayitOl(ad, sifre)
      await girisYap(ad, sifre)
      ilerle('/', { replace: true })
    } catch (hata) {
      setMesaj(hataMesaji(hata))
    } finally {
      setBekliyor(false)
    }
  }

  return <section className="panel dar">
    <h1>{kayit ? 'Üye kaydı' : 'Giriş yap'}</h1>
    <form onSubmit={(olay) => void gonder(olay)}>
      <label>Kullanıcı adı<input value={ad} autoComplete="username" required
        onChange={(olay) => setAd(olay.target.value)} /></label>
      <label>Şifre<input type="password" value={sifre} required minLength={kayit ? 8 : 1}
        autoComplete={kayit ? 'new-password' : 'current-password'} onChange={(olay) => setSifre(olay.target.value)} /></label>
      {mesaj && <Hata mesaj={mesaj} />}
      <button type="submit" disabled={bekliyor}>{kayit ? 'Kayıt ol' : 'Giriş yap'}</button>
    </form>
    <p>{kayit ? <Link to="/giris">Zaten hesabım var</Link> : <Link to="/kayit">Üye hesabı oluştur</Link>}</p>
  </section>
}
