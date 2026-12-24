import { useState, type FormEvent } from 'react';
import type { Nusha } from '../tipler.ts';

interface NushaSatiriProps {
  nusha: Nusha;
  bekliyor: boolean;
  onKaydet: (id: number, barkod: string, durum?: 'rafta' | 'kayip') => void;
  onSil: (id: number) => void;
}

export function NushaSatiri({ nusha, bekliyor, onKaydet, onSil }: NushaSatiriProps) {
  const [barkod, setBarkod] = useState(nusha.barkod);
  const [durum, setDurum] = useState<'rafta' | 'kayip'>(
    nusha.durum === 'kayip' ? 'kayip' : 'rafta',
  );
  const oduncte = nusha.durum === 'oduncte';

  function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    // Ödünçteki bir nüsha, ancak iade alındığında rafa dönebilir.
    onKaydet(nusha.id, barkod, oduncte ? undefined : durum);
  }

  return (
    <li>
      <form className="satir-formu" onSubmit={gonder}>
        <label>
          Barkod
          <input
            required
            maxLength={120}
            value={barkod}
            onChange={(o) => setBarkod(o.target.value)}
          />
        </label>
        {oduncte ? (
          <span>Ödünçte</span>
        ) : (
          <label>
            Durum
            <select
              value={durum}
              onChange={(o) => setDurum(o.target.value === 'kayip' ? 'kayip' : 'rafta')}
            >
              <option value="rafta">Rafta</option>
              <option value="kayip">Kayıp</option>
            </select>
          </label>
        )}
        <button type="submit" className="ikincil" disabled={bekliyor}>
          Nüshayı güncelle
        </button>
        <button
          type="button"
          className="ikincil"
          disabled={bekliyor || oduncte}
          onClick={() => onSil(nusha.id)}
        >
          Nüshayı sil
        </button>
      </form>
    </li>
  );
}
