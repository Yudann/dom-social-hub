# 02 JavaScript dari data sampai request

> Pembaruan 10 Desember 2026: bagian yang menjelaskan Xendit, login password/HMAC, RPC lama, atau fitur yang belum tersedia adalah pembahasan baseline historis, bukan instruksi setup aktif. Upgrade memakai Google Auth, Midtrans Snap sandbox, varian/pager dan laporan baru. Rujukan aktif: [setup](../SETUP.md), [addendum](../IMPLEMENTATION_ADDENDUM.md), dan [matriks](../KESESUAIAN_DOKUMEN.md).

## Tujuan

Bisa membaca bentuk data menu, perubahan item keranjang dan proses menunggu hasil API.

## Variabel, nilai dan perbandingan

Contoh belajar berikut dapat dicoba pada console browser.

```js
const price = 28000;
let quantity = 2;
const name = "Iced Latte";
const available = true;
const subtotal = price * quantity;
console.log(subtotal); // 56000

quantity = 3;
console.log(price * quantity); // 84000
```

const membuat binding yang tidak dapat ditunjuk ulang. Isi object yang disimpan dalam const masih dapat diubah. let dipakai ketika binding berubah. Operator === membandingkan nilai dan tipe tanpa konversi implisit. Kondisi stock === 0 berarti benar-benar angka nol.

## Object, array dan akses properti

```js
const product = { id: "demo", name: "Iced Latte", price: 28000, stock: 10 };
const items = [
  { product_id: product.id, quantity: 2, price: product.price },
  { product_id: "demo-food", quantity: 1, price: 25000 },
];
console.log(product.name);
console.log(items[0].quantity);
```

Object menyatukan atribut satu benda. Array menyimpan daftar. Pada checkout, items adalah array object. id yang dipakai produksi mengikuti format UUID, sedangkan string demo di atas hanya membantu belajar array.

## Fungsi dan pemrosesan array

```js
function subtotal(item) {
  return item.price * item.quantity;
}

const totals = items.map(subtotal); // [56000, 25000]
const total = totals.reduce((sum, n) => sum + n, 0); // 81000
const many = items.filter((item) => item.quantity > 1);
const selected = items.find((item) => item.product_id === "demo");
```

map menghasilkan array hasil transformasi. filter memilih banyak elemen. find mengambil satu elemen pertama atau undefined. reduce menggabungkan nilai menjadi satu hasil. Callback adalah fungsi yang diberikan kepada fungsi lain.

Destructuring mengambil properti ke variabel. Spread menyalin properti agar pembaruan menghasilkan object baru.

```js
const { price, stock } = product;
const updated = { ...product, stock: stock - 2 };
```

Pola ini terlihat saat cart store mengubah quantity. UI React memerlukan pembaruan state yang benar agar render mengikuti data. [CartProvider](../../src/stores/cart.tsx)

## Nilai kosong

null adalah nilai kosong yang disengaja. undefined biasanya berarti properti atau hasil belum tersedia. Optional chaining, misalnya order.product?.name, berhenti ketika object kosong. Operator ?? memakai nilai pengganti saat null atau undefined. Operator || juga mengganti nilai false, nol dan string kosong.

```js
const minimum = 0;
console.log(minimum ?? 10); // 0
console.log(minimum || 10); // 10
```

## async/await dan kegagalan

fetch menghasilkan Promise. await menunggu hasil di dalam fungsi async. Menunggu I/O tidak berarti semua request server berhenti. Respons HTTP 400 atau 500 biasanya tetap menghasilkan Response, sehingga periksa response.ok.

```js
async function loadHealth() {
  try {
    const response = await fetch("/api/health");
    const result = await response.json();
    if (!response.ok) throw new Error("Layanan belum tersedia");
    return result;
  } catch (error) {
    console.error(error);
    throw error;
  }
}
```

Contoh memakai endpoint baca aplikasi. POST checkout memakai JSON.stringify untuk mengubah object menjadi teks JSON, Content-Type application/json, lalu response.json untuk membaca respons. [createOrder](../../src/services/order.service.ts)

## Latihan

Hitung total dua item berharga 15000 sejumlah 2 dan 22000 sejumlah 1 dengan map dan reduce. Jelaskan mengapa fetch perlu memeriksa response.ok. Jawaban ada pada latihan B.
