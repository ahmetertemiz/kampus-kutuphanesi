import { useEffect, useState } from 'react';
import { wsUrl } from '../api/ws.ts';
import type { RezervasyonMesaji } from '../tipler.ts';

type BaglantiDurumu = 'baglaniyor' | 'bagli' | 'koptu' | 'yetkisiz';

export function useWebSocket(token: string | null) {
  const [durum, setDurum] = useState<BaglantiDurumu>('baglaniyor');
  const [sonMesaj, setSonMesaj] = useState<RezervasyonMesaji | null>(null);

  useEffect(() => {
    if (!token) return;
    let soket: WebSocket;
    let zamanlayici: number;
    let kapatildi = false;
    let gecikme = 1000;

    function baglan() {
      setDurum('baglaniyor');
      soket = new WebSocket(wsUrl('/ws/rezervasyonlar'));

      soket.onopen = () => {
        // Token adres çubuğuna ve sunucunun istek yoluna yazılmaz.
        soket.send(JSON.stringify({ tip: 'kimlik', token }));
      };

      soket.onmessage = (olay) => {
        const mesaj: RezervasyonMesaji = JSON.parse(olay.data);
        if (mesaj.tip === 'baglandi') {
          gecikme = 1000;
          setDurum('bagli');
        }
        setSonMesaj(mesaj);
      };

      soket.onclose = (olay) => {
        if (kapatildi) return;
        if (olay.code === 4401 || olay.code === 4403) {
          setDurum('yetkisiz');
          return;
        }
        setDurum('koptu');
        zamanlayici = window.setTimeout(baglan, gecikme);
        gecikme = Math.min(2 * gecikme, 30_000);
      };
    }

    baglan();
    return () => {
      kapatildi = true;
      window.clearTimeout(zamanlayici);
      soket.onopen = null;
      soket.onmessage = null;
      soket.close();
    };
  }, [token]);

  return { durum, sonMesaj };
}
