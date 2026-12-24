import { Link } from 'react-router';
import type { Kitap } from '../tipler.ts';

interface KitapKartiProps {
  kitap: Kitap;
  sorgu: string;
}

export function KitapKarti({ kitap, sorgu }: KitapKartiProps) {
  return (
    <article className="kitap-karti">
      <div className="sirt" aria-hidden="true">
        {kitap.baslik.charAt(0)}
      </div>
      <div className="kitap-karti-icerik">
        <p className="soluk">
          {kitap.kategori} · {kitap.yayinYili}
        </p>
        <h2>
          <Link to={{ pathname: `/kitaplar/${kitap.id}`, search: sorgu }}>{kitap.baslik}</Link>
        </h2>
        <p>{kitap.yazar}</p>
      </div>
    </article>
  );
}
