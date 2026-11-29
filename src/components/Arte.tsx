"use client";
import { useEffect, useState } from "react";
import type { Conjunto } from "@/lib/oracoes";
import { arquivoDaArte, obraDe } from "@/lib/arte";

/**
 * Arte do mistério. Some sozinha se o arquivo não existir — é assim que o app
 * continua funcionando sem nenhuma imagem comitada.
 * Não entra no precache do service worker; é guardada sob demanda, na
 * primeira vez que aparece, como qualquer outro arquivo do app.
 */
export default function Arte({ conj, dez }: { conj: Conjunto; dez: number }) {
  const [falhou, setFalhou] = useState(false);
  const obra = obraDe(conj, dez);

  useEffect(() => { setFalhou(false); }, [conj, dez]);
  if (!obra || falhou) return null;

  return (
    <figure className="arte">
      <img src={arquivoDaArte(conj, dez)} alt={`${obra.titulo}, de ${obra.autor}`}
        loading="lazy" decoding="async" onError={() => setFalhou(true)} />
      <figcaption>{obra.titulo} · {obra.autor}</figcaption>
    </figure>
  );
}
