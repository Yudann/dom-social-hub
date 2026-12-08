# 03 TypeScript dan bentuk data

## Tujuan

Bisa membaca tipe parameter, nilai kembalian, union dan data opsional pada kode Dom.

## Tipe membantu sebelum program dijalankan

~~~ts
const price: number = 28000;
const title: string = "Iced Latte";
const active: boolean = true;

function lineTotal(price: number, quantity: number): number {
  return price * quantity;
}
~~~

Editor akan menandai pemanggilan lineTotal("28000", 2) sebagai salah tipe. TypeScript mengompilasi kode menjadi JavaScript. Pemeriksaan tipe sendiri tidak memvalidasi JSON dari jaringan saat runtime.

## type dan interface

Kode asli mendefinisikan status sebagai union.

~~~ts
export type OrderStatus = "pending" | "processing" | "ready" | "completed" | "cancelled";
export type StaffRole = "admin" | "cashier" | "kitchen" | "bar";
~~~

Union membatasi pilihan saat kode diperiksa. Interface mendeskripsikan properti object. Contoh belajar berikut menyederhanakan Order asli.

~~~ts
interface OrderSummary {
  id: string;
  status: OrderStatus;
  customer_name: string | null;
  table_number?: string | null;
}
~~~

Tanda ? berarti properti boleh tidak diberikan. string | null berarti nilainya boleh teks atau null. Array OrderSummary[] berarti daftar object dengan bentuk tersebut. Definisi lengkap ada di [types/order.ts](../../src/types/order.ts).

## unknown, narrowing dan assertion

Request bisa membawa angka, array atau object. unknown memaksa kita memeriksa sebelum menggunakan nilai. any melewati banyak pemeriksaan tipe.

~~~ts
function readName(value: unknown): string {
  if (typeof value !== "string") throw new Error("Nama wajib teks");
  return value.trim();
}
~~~

Pemeriksaan typeof menyempitkan tipe. Penulisan value as Order merupakan assertion untuk compiler. Itu tidak membuktikan isi value benar. Route /api/orders menggunakan pemeriksaan bentuk object, UUID, integer, daftar metode dan panjang nama sebelum memanggil RPC. [Order route](../../src/app/api/orders/route.ts)

## Generic dan Record

Record<OrderStatus, number> menyatakan setiap status mempunyai nilai angka. Pada tracking, angka dipakai untuk menentukan posisi timeline. Promise<Order> menunjukkan fungsi async menghasilkan Order ketika berhasil.

Readonly, optional dan tipe TypeScript mengatur penggunaan dalam kode. Database masih perlu constraint dan backend masih perlu validasi request.

## Latihan

Rancang tipe untuk produk dengan id, name, price, stock, dan station yang dapat kitchen, bar, atau null. Jelaskan perbedaan pemeriksaan tipe dan validasi runtime. Jawaban ada pada latihan C.
