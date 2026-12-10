// Never print credential values, lengths, prefixes, or authorization headers.
const required = [
  "MIDTRANS_SERVER_KEY",
  "MIDTRANS_SIGNATURE_SECRET_KEY",
  "NEXT_PUBLIC_MIDTRANS_CLIENT_KEY",
];
let problems = 0;
for (const name of required) {
  const value = process.env[name]?.trim();
  const present = Boolean(value && !/^(your-|replace|isi[_ -]|placeholder)/i.test(value));
  console.log(`${name}: ${present ? "SET (nilai disembunyikan)" : "MISSING"}`);
  if (!present) problems++;
}
if (process.env.MIDTRANS_ENVIRONMENT !== "sandbox") {
  console.log("MIDTRANS_ENVIRONMENT: harus sandbox");
  problems++;
} else console.log("MIDTRANS_ENVIRONMENT: sandbox");

try {
  const target = new URL(process.env.NEXT_PUBLIC_APP_URL || "");
  if (target.username || target.password || !["http:", "https:"].includes(target.protocol) ||
      (target.protocol === "http:" && target.hostname !== "localhost")) throw new Error();
  console.log("NEXT_PUBLIC_APP_URL: origin valid");
  if (target.hostname === "localhost")
    console.log("Webhook: localhost tidak dapat dijangkau Midtrans; siapkan URL HTTPS publik untuk uji notifikasi.");
  else console.log("Webhook: URL harus terbuka bagi Midtrans tanpa login atau deployment protection.");
} catch {
  console.log("NEXT_PUBLIC_APP_URL: MISSING atau tidak valid (gunakan HTTPS, atau http://localhost:3000 untuk lokal)");
  problems++;
}

if (problems) {
  console.log("BELUM SIAP: isi konfigurasi pada environment yang tepat; jangan kirim key ke chat.");
  process.exitCode = 1;
} else {
  console.log("KONFIGURASI LOKAL LENGKAP. Ini belum membuktikan key sandbox valid, permission gateway, migration, webhook, atau pembayaran berhasil.");
  console.log("Restart dev server setelah perubahan environment. Jangan mengaktifkan transaksi uang nyata.");
}
