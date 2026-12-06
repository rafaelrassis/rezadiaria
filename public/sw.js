/**
 * O nome do cache vem da query com que o sw é registrado (?v=<build>).
 * Sem isso o cache fica preso num nome fixo: depois de um deploy o navegador
 * servia o HTML antigo, que aponta para chunks que a Vercel já apagou, e o
 * app abria em branco até recarregar duas vezes.
 */
const VERSAO = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = `terco-${VERSAO}`;
const ESSENCIAIS = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENCIAIS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const ehDocumento = (req) =>
  req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");

self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;

  // Medição da Vercel: o nome não tem hash de build e não serve para nada
  // offline. Deixa passar direto — no cache-first abaixo um script velho
  // ficaria preso para sempre.
  if (u.pathname.startsWith("/_vercel/")) return;

  // API: rede, e uma resposta de offline quando não houver
  if (u.pathname.startsWith("/api/")) {
    e.respondWith(
      fetch(e.request).catch(
        () => new Response(JSON.stringify({ erro: "offline" }), { headers: { "content-type": "application/json" } })
      )
    );
    return;
  }

  // HTML: rede primeiro. O documento é o que aponta para os chunks do build,
  // então servi-lo do cache depois de um deploy quebra o app inteiro.
  if (ehDocumento(e.request)) {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, r.clone())).catch(() => {});
          return r;
        })
        .catch(async () => (await caches.match(e.request)) || (await caches.match("/")) || Response.error())
    );
    return;
  }

  // resto (JS, CSS, imagem, áudio): cache primeiro, com atualização em segundo
  // plano. Os nomes já vêm com hash do build, então cache velho não atrapalha.
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const rede = fetch(e.request)
        .then((r) => {
          if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, r.clone())).catch(() => {});
          return r;
        })
        .catch(() => hit);
      return hit || rede;
    })
  );
});

self.addEventListener("push", (e) => {
  let d = { title: "Hora do terço", body: "Dez minutos com Nossa Senhora.", url: "/rezar/terco" };
  try { d = { ...d, ...e.data.json() }; } catch {}
  // a tag vem do servidor: com uma tag fixa, o aviso da sala substituía o
  // lembrete diário na bandeja, e um sobre o outro saía calado
  const tag = d.tag || "terco-diario";
  // urgente = convite para rezar agora: fica na tela até a pessoa tocar e
  // vibra mais, porque visto meia hora depois ele não serve para nada
  const urgente = d.urgente === true;
  e.waitUntil(
    self.registration.showNotification(d.title, {
      body: d.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: d.url },
      vibrate: urgente ? [120, 60, 120, 60, 240] : [60, 40, 60],
      tag,
      renotify: true,
      requireInteraction: urgente,
      actions: urgente ? [{ action: "entrar", title: "Entrar" }] : undefined,
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
      for (const c of cs) if ("focus" in c) return c.navigate(url).then(() => c.focus());
      return self.clients.openWindow(url);
    })
  );
});
