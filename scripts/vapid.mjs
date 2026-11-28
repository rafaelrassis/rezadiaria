import webpush from "web-push";
const k = webpush.generateVAPIDKeys();
console.log("\nAdicione ao .env (e às variáveis do projeto na Vercel):\n");
console.log(`VAPID_PUBLIC_KEY=${k.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${k.privateKey}`);
console.log(`VAPID_SUBJECT=mailto:seu@email.com`);
console.log(`CRON_SECRET=${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}\n`);
