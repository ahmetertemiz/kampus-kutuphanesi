import { useState, type FormEvent } from 'react';
import { nushaEtiketleri } from '../gosterim.ts';
import type { Nusha, Kullanici } from '../tipler.ts';

interface OduncFormuProps {
  nushalar: Nusha[];
  uyeler: Kullanici[];
  bekliyor: boolean;
  onOduncVer: (nushaId: number, uyeId: number) => void;
}

export function OduncFormu({ nushalar, uyeler, bekliyor, onOduncVer }: OduncFormuProps) {
  const [nusha, setNusha] = useState('');
  const [uye, setUye] = useState('');

  function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    if (nusha && uye) onOduncVer(Number(nusha), Number(uye));
  }

  return (
    <form className="satir-formu" onSubmit={gonder}>
      <div className="secim">
        <label htmlFor="odunc-nusha">Nüsha barkodu</label>
        <select id="odunc-nusha" required value={nusha} onChange={(o) => setNusha(o.target.value)}>
          <option value="">Nüsha seçin</option>
          {nushalar.map((n) => (
            <option key={n.id} value={n.id}>
              {n.barkod} · {nushaEtiketleri[n.durum]}
            </option>
          ))}
        </select>
      </div>
      <div className="secim">
        <label htmlFor="odunc-uye">Üye</label>
        <select id="odunc-uye" required value={uye} onChange={(o) => setUye(o.target.value)}>
          <option value="">Üye seçin</option>
          {uyeler.map((u) => (
            <option key={u.id} value={u.id}>
              {u.kullaniciAdi} (#{u.id})
            </option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={bekliyor}>
        Ödünç ver
      </button>
    </form>
  );
}
