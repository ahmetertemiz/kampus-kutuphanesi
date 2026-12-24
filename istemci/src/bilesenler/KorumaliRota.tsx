import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useOturum } from '../hooks/useOturum.ts';
import type { Rol } from '../tipler.ts';
import { HataMesaji } from './HataMesaji.tsx';

interface KorumaliRotaProps {
  rol: Rol;
  children: ReactNode;
}

export function KorumaliRota({ rol, children }: KorumaliRotaProps) {
  const { kullanici, yukleniyor } = useOturum();
  if (yukleniyor) return <p role="status">Oturum yükleniyor…</p>;
  if (!kullanici) return <Navigate to="/giris" replace />;
  if (kullanici.rol !== rol) return <HataMesaji mesaj="Bu sayfaya erişim yetkiniz yok." />;
  return children;
}
