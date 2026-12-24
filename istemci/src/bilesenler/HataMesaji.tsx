export function HataMesaji({ mesaj }: { mesaj: string }) {
  return (
    <p className="bildirim hata" role="alert">
      {mesaj}
    </p>
  );
}
