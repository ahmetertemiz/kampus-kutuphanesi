export type Rol = 'uye' | 'kutuphaneci';

export interface Kullanici {
  id: number;
  kullaniciAdi: string;
  rol: Rol;
}

export interface KitapGirdi {
  baslik: string;
  yazar: string;
  isbn: string;
  yayinYili: number;
  kategori: string;
}

export interface Kitap extends KitapGirdi {
  id: number;
}

export interface Nusha {
  id: number;
  kitapId: number;
  barkod: string;
  durum: 'rafta' | 'oduncte' | 'kayip';
}

export interface KitapDetay extends Kitap {
  nushalar: Nusha[];
  raftaSayisi: number;
}

export interface Odunc {
  id: number;
  nushaId: number;
  kullaniciId: number;
  kitapBasligi: string;
  barkod: string;
  alisTarihi: string;
  sonIadeTarihi: string;
  iadeTarihi: string | null;
  durum: 'aktif' | 'iade_edildi';
}

export interface Rezervasyon {
  id: number;
  kitapId: number;
  kullaniciId: number;
  kitapBasligi: string;
  olusturmaZamani: string;
  durum: 'bekliyor' | 'hazir' | 'iptal' | 'tamamlandi';
}

export type RezervasyonMesaji =
  { tip: 'baglandi' } | { tip: 'rezervasyon_hazir'; kitapId: number; kitapBasligi: string };
