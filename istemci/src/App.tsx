import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { OturumProvider } from './context/OturumContext.tsx';
import { Duzen } from './bilesenler/Duzen.tsx';
import { KorumaliRota } from './bilesenler/KorumaliRota.tsx';
import { HesabimSayfasi } from './sayfalar/HesabimSayfasi.tsx';
import { KatalogSayfasi } from './sayfalar/KatalogSayfasi.tsx';
import { KitapDetaySayfasi } from './sayfalar/KitapDetaySayfasi.tsx';
import { KutuphaneciPaneli } from './sayfalar/KutuphaneciPaneli.tsx';
import { OturumSayfasi } from './sayfalar/OturumSayfasi.tsx';

export function App() {
  return (
    <BrowserRouter>
      <OturumProvider>
        <Routes>
          <Route element={<Duzen />}>
            <Route index element={<KatalogSayfasi />} />
            <Route path="kitaplar/:id" element={<KitapDetaySayfasi />} />
            <Route path="giris" element={<OturumSayfasi key="giris" />} />
            <Route path="kayit" element={<OturumSayfasi key="kayit" kayit />} />
            <Route
              path="hesabim"
              element={
                <KorumaliRota rol="uye">
                  <HesabimSayfasi />
                </KorumaliRota>
              }
            />
            <Route
              path="kutuphaneci"
              element={
                <KorumaliRota rol="kutuphaneci">
                  <KutuphaneciPaneli />
                </KorumaliRota>
              }
            />
            <Route
              path="*"
              element={
                <>
                  <h1>Sayfa bulunamadı</h1>
                  <Link to="/">Kataloğa dön</Link>
                </>
              }
            />
          </Route>
        </Routes>
      </OturumProvider>
    </BrowserRouter>
  );
}
