import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { hataMesaji } from '../api/istemci.ts';
import { kayitOl } from '../api/auth.ts';
import { HataMesaji } from '../bilesenler/HataMesaji.tsx';
import { useOturum } from '../hooks/useOturum.ts';

export function OturumSayfasi({ kayit = false }: { kayit?: boolean }) {
  const { girisYap, yukleniyor } = useOturum();
  const ilerle = useNavigate();
  const [ad, setAd] = useState('');
  const [sifre, setSifre] = useState('');
  const [mesaj, setMesaj] = useState('');
  const [bekliyor, setBekliyor] = useState(false);

  async function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    if (kayit && !/^[a-zA-Z0-9_.-]{3,40}$/.test(ad.trim())) {
      setMesaj('Kullanıcı adı için 3–40 karakter kullanın. Boşluk ve Türkçe harf kullanmayın.');
      return;
    }
    if (kayit && (Array.from(sifre).length < 8 || new TextEncoder().encode(sifre).length > 72)) {
      setMesaj('Şifre en az 8 karakter, en fazla 72 bayt olmalı.');
      return;
    }

    setBekliyor(true);
    setMesaj('');
    try {
      if (kayit) await kayitOl(ad.trim(), sifre);
      await girisYap(ad.trim(), sifre);
      ilerle('/', { replace: true });
    } catch (hata) {
      setMesaj(hataMesaji(hata));
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <section className="panel dar">
      <h1>{kayit ? 'Üye kaydı' : 'Giriş yap'}</h1>
      <form onSubmit={gonder}>
        <label>
          Kullanıcı adı
          <input
            value={ad}
            autoComplete="username"
            required
            maxLength={40}
            aria-describedby={kayit ? 'ad-kurali' : undefined}
            onChange={(olay) => setAd(olay.target.value)}
          />
        </label>
        {kayit && (
          <small id="ad-kurali" className="soluk">
            3–40 karakter. İngilizce harf, rakam, nokta, alt çizgi ve kısa çizgi kullanabilirsiniz.
          </small>
        )}
        <label>
          Şifre
          <input
            type="password"
            value={sifre}
            required
            minLength={kayit ? 8 : 1}
            aria-describedby={kayit ? 'sifre-kurali' : undefined}
            autoComplete={kayit ? 'new-password' : 'current-password'}
            onChange={(olay) => setSifre(olay.target.value)}
          />
        </label>
        {kayit && (
          <small id="sifre-kurali" className="soluk">
            En az 8 karakter, en fazla 72 bayt. Türkçe harfler iki bayt yer kaplar.
          </small>
        )}
        {mesaj && <HataMesaji mesaj={mesaj} />}
        <button type="submit" disabled={bekliyor || yukleniyor}>
          {kayit ? 'Kayıt ol' : 'Giriş yap'}
        </button>
      </form>
      <p>
        {kayit ? (
          <Link to="/giris">Zaten hesabım var</Link>
        ) : (
          <Link to="/kayit">Üye hesabı oluştur</Link>
        )}
      </p>
    </section>
  );
}
