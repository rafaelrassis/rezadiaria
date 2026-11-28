import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegistrarSW from "@/components/RegistrarSW";

export const metadata: Metadata = {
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
      </body>
    </html>
  );
}
