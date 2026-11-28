"use client";
export default function Sheet({
  aberto, fechar, titulo, children,
}: { aberto: boolean; fechar: () => void; titulo: string; children: React.ReactNode }) {
  if (!aberto) return null;
  return (
    <div className="sheet" onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="sheet-in">
        <h3>{titulo}</h3>
        {children}
      </div>
    </div>
  );
}
