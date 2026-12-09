import type { ReactNode } from 'react'
import { Link, Navigate, NavLink, Outlet } from 'react-router'
import { useOturum } from '../hooks/useOturum'
import type { Rol } from '../tipler'

export function Duzen() {
  const { kullanici, yukleniyor, cikisYap } = useOturum()
  return <>
    <a className="atla" href="#icerik">İçeriğe geç</a>
    <header className="ust">
      <div className="ust-icerik">
        <Link className="marka" to="/"><span aria-hidden="true" className="marka-simge">K</span>Kampüs Kütüphanesi</Link>
        <nav aria-label="Ana menü">
          <NavLink to="/" end>Katalog</NavLink>
          {kullanici?.rol === 'uye' && <NavLink to="/hesabim">Hesabım</NavLink>}
          {kullanici?.rol === 'kutuphaneci' && <NavLink to="/kutuphaneci">Kütüphaneci paneli</NavLink>}
          {!yukleniyor && !kullanici && <NavLink to="/giris">Giriş yap</NavLink>}
          {kullanici && <button className="ikincil" type="button" onClick={cikisYap}>Çıkış yap</button>}
        </nav>
      </div>
    </header>
    <main id="icerik" className="kapsayici"><Outlet /></main>
  </>
}

export function KorumaliRota({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { kullanici, yukleniyor } = useOturum()
  if (yukleniyor) return <p role="status">Oturum yükleniyor…</p>
  if (!kullanici) return <Navigate to="/giris" replace />
  if (kullanici.rol !== rol) return <Hata mesaj="Bu sayfaya erişim yetkiniz yok." />
  return <>{children}</>
}

export function Hata({ mesaj }: { mesaj: string }) {
  return <p className="bildirim hata" role="alert">{mesaj}</p>
}

export function tarihYaz(metin: string) {
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeZone: 'Europe/Istanbul' })
    .format(new Date(metin))
}

export const nushaEtiketleri = { rafta: 'Rafta', oduncte: 'Ödünçte', kayip: 'Kayıp' }
