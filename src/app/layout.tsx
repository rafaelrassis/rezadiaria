import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegistrarSW from "@/components/RegistrarSW";

/**
 * Base das URLs absolutas das prévias (Open Graph). O WhatsApp só mostra a
 * imagem do convite com URL absoluta, e na Vercel o host vem do ambiente.
 */
const base = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null)
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: "Reza Diária",
  description: "Terço, Misericórdia, Ladainha, Angelus e novenas — com contador, meditações e áudio guiado.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Reza Diária" },
};

export const viewport: Viewport = {
  themeColor: "#0e1116",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        {/*
          beforeinstallprompt dispara antes do React hidratar. Se o listener só
          for registrado num useEffect, o evento já passou e o convite de
          instalação nunca aparece. Por isso ele é capturado aqui, antes de tudo.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{
              window.__bip=null;
              window.addEventListener('beforeinstallprompt',function(e){
                e.preventDefault();window.__bip=e;
                window.dispatchEvent(new Event('bip-pronto'));
              });
              window.addEventListener('appinstalled',function(){
                window.__bip=null;window.dispatchEvent(new Event('bip-instalado'));
              });
            }catch(_){}})();`,
          }}
        />
      </head>
      <body>
        {children}
        <RegistrarSW />
        {/*
          Web Analytics da Vercel: conta visitas por rota, sem cookie e sem id
          de pessoa. Serve para saber quantos chegam e quais devoções abrem —
          /rezar/terco contra /rezar/misericordia. Não diz quantos terminam a
          reza: o fim é estado de cliente, não troca de rota, e evento próprio
          exige plano pago. Se essa conta importar, o caminho é um endpoint
          nosso gravando um contador no Postgres que já existe.

          Entra como script e não como @vercel/analytics de propósito: o pacote
          arrasta peers de svelte que batem com o vite do vitest, e o build da
          Vercel roda npm install puro — quebraria o deploy por causa de duas
          linhas de medição.
        */}
        <script defer src="/_vercel/insights/script.js" />
      </body>
    </html>
  );
}
