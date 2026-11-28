"use client";
import { useEffect } from "react";
import type { Cfg } from "@/lib/store";

/** Aplica tema, escala de fonte e modo família no <body>. */
export default function Tema({ cfg }: { cfg: Cfg }) {
  useEffect(() => {
    const b = document.body;
    b.classList.toggle("claro", cfg.tema === "claro");
    b.classList.toggle("familia", cfg.familia);
    b.classList.toggle("fonte1", cfg.fonte === 1);
    b.classList.toggle("fonte2", cfg.fonte === 2);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", cfg.tema === "claro" ? "#f7f4ee" : "#0e1116");
  }, [cfg.tema, cfg.familia, cfg.fonte]);
  return null;
}
