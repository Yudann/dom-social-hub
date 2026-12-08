# 05 React dan Next.js

## Tujuan

Bisa menunjukkan pembentukan UI, data input, state keranjang dan route API.

## Komponen, JSX dan props

Komponen React adalah fungsi yang menghasilkan tampilan. JSX memungkinkan menuliskan struktur tampilan di dalam kode.

~~~tsx
type ProductCardProps = { name: string; price: number };

export function ProductCard({ name, price }: ProductCardProps) {
  return <article><h2>{name}</h2><p>Rp{price.toLocaleString("id-ID")}</p></article>;
}
~~~

Contoh belajar tersebut menerima props dari induk. Props adalah input komponen. State menyimpan data yang berubah dalam interaksi.

## State dan event handler

~~~tsx
"use client";
import { useState } from "react";

export function QuantityPicker() {
  const [quantity, setQuantity] = useState(1);
  return (
    <button onClick={() => setQuantity((current) => current + 1)}>
      Jumlah {quantity}
    </button>
  );
}
~~~

Saat tombol ditekan, setter memperbarui state lalu React menghitung tampilan berikutnya. Mengubah variabel biasa tidak meminta render seperti state. Functional updater menggunakan nilai state saat pembaruan diproses.

Pada cart store Dom, setItems memakai nilai lama untuk mencari produk. Jika sudah ada, quantity dinaikkan dengan batas product.stock. Jika belum, item ditambahkan. Context menyediakan items, add, change, remove dan total ke komponen yang memakainya. [CartProvider](../../src/stores/cart.tsx)

## useEffect dan localStorage

Effect menjalankan sinkronisasi dengan sistem di luar render, misalnya localStorage atau subscription Realtime. CartProvider membaca penyimpanan browser setelah komponen terpasang, lalu menyimpan perubahan ketika state siap.

localStorage berlaku untuk origin dan profil browser yang digunakan. Menghapus penyimpanan browser dapat menghapus keranjang atau riwayat perangkat. Penyimpanan ini bukan bukti pembayaran resmi. Status pembayaran tersimpan pada database.

Saat membuat subscription dalam effect, kembalikan fungsi cleanup untuk melepas subscription ketika komponen dibongkar atau dependency berubah. [OrderTrackingClient](../../src/components/customer/OrderTrackingClient.tsx)

## Konvensi Next.js pada repo

| Berkas | Tanggung jawab |
| --- | --- |
| page.tsx | Entry halaman berdasarkan folder |
| layout.tsx | Pembungkus halaman yang berbagi layout |
| loading.tsx | Tampilan tunggu untuk segmen yang mendukungnya |
| route.ts | Handler HTTP seperti GET atau POST |
| [id] | Segmen URL dinamis |
| proxy.ts | Pemeriksaan request halaman sesuai matcher |

Server Components dapat mengambil data di server. Client Components memungkinkan state, event dan API browser. Direktif use client membentuk batas modul client. Client Components juga dapat memiliki HTML awal yang dirender di server. Akses window/localStorage ditempatkan pada jalur browser yang sesuai.

## Contoh asli menu page

~~~tsx
export default async function MenuPage({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { table } = await searchParams;
  const products = await getProducts();
  const tableNumber = table?.trim().slice(0, 20) || null;
  return <CustomerMenuPage products={products} tableNumber={tableNumber} />;
}
~~~

Kode lengkap memiliki import dan konfigurasi halaman. Server membaca query URL, mengambil produk lalu meneruskan data sebagai props. Nomor meja berasal dari query table. [Menu page](../../src/app/menu/page.tsx)

## Cara belajar UI dari SDD

Cari nama layar di SDD, buka URL, lalu entry page dan komponen tampilannya. Cari teks tombol untuk menemukan handler. Ikuti handler ke service atau endpoint. Untuk contoh Menu Digital pada SDD, bandingkan home dan halaman menu karena gambar yang digunakan menampilkan greeting serta favorit. [Peta UI dokumen](../KESESUAIAN_DOKUMEN.md)

## Latihan

Jelaskan mengapa keranjang memakai Client Component dan menu page bisa async. Tunjukkan handler checkout dan effect tracking. Jawaban ada pada latihan E.
