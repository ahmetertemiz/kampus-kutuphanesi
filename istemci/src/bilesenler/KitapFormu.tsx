import { useState, type FormEvent } from 'react';
import type { KitapGirdi } from '../tipler.ts';

const BOS: KitapGirdi = {
  baslik: '',
  yazar: '',
  isbn: '',
  kategori: '',
  yayinYili: new Date().getFullYear(),
};

interface Props {
  baslangic?: KitapGirdi;
  bekliyor: boolean;
  onKaydet: (veri: KitapGirdi, barkod: string) => void;
}

export function KitapFormu({ baslangic, bekliyor, onKaydet }: Props) {
  const [form, setForm] = useState(() =>
    baslangic
      ? {
          baslik: baslangic.baslik,
          yazar: baslangic.yazar,
          isbn: baslangic.isbn,
          kategori: baslangic.kategori,
          yayinYili: baslangic.yayinYili,
        }
      : BOS,
  );
  const [barkod, setBarkod] = useState('');

  function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    onKaydet(form, barkod);
  }

  return (
    <form className="alanlar" onSubmit={gonder}>
      <label>
        Başlık
        <input
          required
          maxLength={120}
          value={form.baslik}
          onChange={(o) => setForm({ ...form, baslik: o.target.value })}
        />
      </label>
      <label>
        Yazar
        <input
          required
          maxLength={120}
          value={form.yazar}
          onChange={(o) => setForm({ ...form, yazar: o.target.value })}
        />
      </label>
      <label>
        ISBN
        <input
          required
          maxLength={24}
          placeholder="10 veya 13 hane"
          pattern="(?:[0-9][\- ]*){9}[0-9Xx]|(?:[0-9][\- ]*){12}[0-9]"
          title="10 veya 13 haneli ISBN girin. Arada boşluk veya kısa çizgi kullanabilirsiniz."
          value={form.isbn}
          onChange={(o) => setForm({ ...form, isbn: o.target.value })}
        />
      </label>
      <label>
        Yayın yılı
        <input
          type="number"
          required
          min={1}
          max={2100}
          value={form.yayinYili || ''}
          onChange={(o) => setForm({ ...form, yayinYili: Number(o.target.value) })}
        />
      </label>
      <label>
        Kategori
        <input
          required
          maxLength={120}
          value={form.kategori}
          onChange={(o) => setForm({ ...form, kategori: o.target.value })}
        />
      </label>
      {!baslangic && (
        <label>
          İlk nüshanın barkodu
          <input
            required
            maxLength={120}
            placeholder="Örn. KTU-009"
            value={barkod}
            onChange={(o) => setBarkod(o.target.value)}
          />
        </label>
      )}
      <div>
        <button type="submit" disabled={bekliyor}>
          {baslangic ? 'Kitabı güncelle' : 'Kitap ekle'}
        </button>
      </div>
    </form>
  );
}
