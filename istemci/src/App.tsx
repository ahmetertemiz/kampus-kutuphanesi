import { Link, Route, Routes } from 'react-router'
import { Duzen, KorumaliRota } from './bilesenler/Ortak'
import { HesabimSayfasi } from './sayfalar/Hesabim'
import { KatalogSayfasi, KitapDetaySayfasi } from './sayfalar/Katalog'
import { KutuphaneciPaneli } from './sayfalar/Kutuphaneci'
import { OturumSayfasi } from './sayfalar/Oturum'

export function App() {
  return <Routes>
    <Route element={<Duzen />}>
      <Route index element={<KatalogSayfasi />} />
      <Route path="kitaplar/:id" element={<KitapDetaySayfasi />} />
      <Route path="giris" element={<OturumSayfasi key="giris" />} />
      <Route path="kayit" element={<OturumSayfasi key="kayit" kayit />} />
      <Route path="hesabim" element={<KorumaliRota rol="uye"><HesabimSayfasi /></KorumaliRota>} />
      <Route path="kutuphaneci" element={<KorumaliRota rol="kutuphaneci"><KutuphaneciPaneli /></KorumaliRota>} />
      <Route path="*" element={<><h1>Sayfa bulunamadı</h1><Link to="/">Kataloğa dön</Link></>} />
    </Route>
  </Routes>
}
