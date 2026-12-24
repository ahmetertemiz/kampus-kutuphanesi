import { Link, NavLink, Outlet } from 'react-router';
import { useOturum } from '../hooks/useOturum.ts';

export function Duzen() {
  const { kullanici, yukleniyor, cikisYap } = useOturum();
  return (
    <>
      <a className="atla" href="#icerik">
        İçeriğe geç
      </a>
      <header className="ust">
        <div className="ust-icerik">
          <Link className="marka" to="/">
            <span aria-hidden="true" className="marka-simge">
              K
            </span>
            Kampüs Kütüphanesi
          </Link>
          <nav aria-label="Ana menü">
            <NavLink to="/" end>
              Katalog
            </NavLink>
            {kullanici?.rol === 'uye' && <NavLink to="/hesabim">Hesabım</NavLink>}
            {kullanici?.rol === 'kutuphaneci' && (
              <NavLink to="/kutuphaneci">Kütüphaneci paneli</NavLink>
            )}
            {!yukleniyor && !kullanici && <NavLink to="/giris">Giriş yap</NavLink>}
            {kullanici && (
              <button className="ikincil" type="button" onClick={cikisYap}>
                Çıkış yap
              </button>
            )}
          </nav>
        </div>
      </header>
      <main id="icerik" className="kapsayici">
        <Outlet />
      </main>
    </>
  );
}
