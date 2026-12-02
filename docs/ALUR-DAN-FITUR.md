# Alur Sistem, Fitur & Panduan Showcase — Black Chicken

Dokumen ini menjelaskan alur kerja nyata aplikasi, inventaris fitur lengkap, arsitektur keamanan, serta panduan narasi yang siap dipakai untuk **Video Showcase YouTube** dan **Makalah Proyek (Bab 1–3)**.

---

## 1. Ringkasan Proyek

- **Nama Aplikasi**: Black Chicken — Online Food Delivery Web
- **Institusi**: XI PPLG A — SMK Negeri 3 Palu
- **Organisasi GitHub**: `https://github.com/XI-PPLG-A-SMK-Negeri-3-Palu`
- **Instagram Kelas**: `https://www.instagram.com/xi_pplga?jplx=ZDcwMmJ5bHJ3cmZt`
- **Arsitektur**: Monolit ringan berbasis **HTML5, CSS3, Vanilla JavaScript** di sisi klien dan **Node.js + Express 5** di sisi server dengan penyimpanan JSON lokal (`src/data/menus.json` & `src/data/orders.json`).

---

## 2. Alur Penggunaan Nyata (*End-to-End Workflow*)

### A. Sisi Pelanggan (`public/index.html`)
1. **Membuka Beranda**: Browser meminta katalog terbaru melalui `GET /api/menus`. Server mengirimkan seluruh 50 menu dari `menus.json`.
2. **Menjelajahi Menu & Promo**: Pelanggan melihat bagian **Menu Promo** (otomatis terisi dari menu yang memiliki `discount > 0`) atau berpindah cepat ke 15 kategori melalui bilah tab kategori *sticky* maupun *dropdown navbar*.
3. **Mengisi Keranjang**: Pelanggan menekan tombol **Tambah** atau mengatur jumlah (`+` / `-`). Harga otomatis memakai harga setelah diskon, dan bilah melayang di bawah layar langsung memperbarui jumlah item dan subtotal.
4. **Checkout di Aside Keranjang**:
   - Pelanggan mengisi **Nama Penerima** (huruf saja, minimal 2 karakter), **Alamat Pengantaran** (minimal 8 karakter berisi huruf), dan **Catatan untuk Dapur** (opsional).
   - Memilih **Opsi Pengiriman**:
     - *Tercepat* (15–20 mnt) — `Rp 34.000`
     - *Standar* (30–45 mnt) — `Rp 25.000`
     - *Hemat* (50–60 mnt) — `Rp 12.000`
   - Menentukan apakah membutuhkan **alat makan sekali pakai** (*cutlery*) dan memilih **metode pembayaran simulasi** (`Tunai (COD)`, `QRIS`, `Transfer Bank (VA)`, atau `E-Wallet`).
5. **Validasi & Pengiriman Pesanan**:
   - Jika keranjang kosong atau kolom belum valid, form menampilkan peringatan langsung di bawah kolom terkait dan menyorot kotak keranjang kosong dengan warna merah marun.
   - Saat valid, frontend mengirim `POST /api/orders`. Server memvalidasi ulang seluruh input, menghitung harga/diskon/ongkir langsung dari `menus.json` (bukan dari browser), membuat ID berurutan (`BC-1001`, dst.), lalu menyimpannya secara atomik ke `orders.json`.
6. **Konfirmasi Struk**: Modal struk menampilkan ID pesanan, status `Menunggu`, detail pengantaran, rincian menu, ongkir, dan total akhir. Keranjang otomatis dikosongkan.

### B. Sisi Admin / Dapur (`public/admin.html`)
1. **Login Admin**: Admin membuka `/admin.html` dan memasukkan `username` serta `password` yang tersimpan di file `.env`.
2. **Sesi Terautentikasi**: Endpoint `POST /api/admin/login` memverifikasi kredensial menggunakan perbandingan *constant-time* (`crypto.timingSafeEqual`) dan menerbitkan token sesi acak 64 karakter (*Bearer token*, masa berlaku 4 jam).
3. **Memantau & Memproses Pesanan**:
   - Di tab **Pesanan Masuk**, admin melihat ringkasan 4 status, menyaring berdasarkan status, dan memeriksa detail pengantaran, metode bayar, catatan dapur, serta permintaan alat makan.
   - Admin memindahkan status pesanan (`Menunggu` → `Diproses` → `Selesai`) via `PATCH /api/orders/:id`.
   - Pesanan yang selesai atau dibatalkan dapat dihapus lewat tombol **Hapus** (konfirmasi 2-klik) via `DELETE /api/orders/:id`.
4. **Mengatur Diskon Menu**:
   - Di tab **Atur Diskon Menu**, admin mencari menu atau memfilter kategori lalu mengubah nominal diskon (`Rp`).
   - Perubahan disimpan melalui `PATCH /api/menus/:id` ke `menus.json` dan **langsung berlaku di halaman pelanggan** (termasuk otomatis masuk/keluar dari seksi **Menu Promo**).
5. **Keluar Sesi**: Tombol **Keluar** memanggil `POST /api/admin/logout` untuk mencabut token aktif di server dan membersihkan `sessionStorage`.

---

## 3. Daftar Fitur & Endpoint API

| Method | Endpoint | Akses | Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Pengecekan status kesehatan server (`{ status: "ok" }`) |
| `GET` | `/api/menus` | Publik | Mengambil daftar 50 menu beserta nominal diskon aktif |
| `POST` | `/api/orders` | Publik *(rate-limited)* | Membuat pesanan pesan antar baru dengan perhitungan harga di server |
| `POST` | `/api/admin/login` | Publik *(anti brute-force)* | Verifikasi kredensial admin & penerbitan *Bearer token* |
| `POST` | `/api/admin/logout` | Admin (`Bearer`) | Mencabut sesi admin aktif |
| `GET` | `/api/orders` | Admin (`Bearer`) | Mengambil daftar seluruh pesanan (terbaru di atas) |
| `PATCH` | `/api/orders/:id` | Admin (`Bearer`) | Memperbarui status pesanan (`Menunggu`, `Diproses`, `Selesai`) |
| `DELETE` | `/api/orders/:id` | Admin (`Bearer`) | Menghapus pesanan berdasarkan ID |
| `PATCH` | `/api/menus/:id` | Admin (`Bearer`) | Memperbarui nominal diskon menu (`0` hingga di bawah harga menu) |

---

## 4. Lapisan Keamanan & Keandalan

1. **Anti-XSS & HTTP Security Headers (`src/middleware/security.js`)**:
   - Seluruh teks pengguna yang dirender ke DOM melewati fungsi `escapeHtml()`.
   - Header `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` (saat HTTPS), serta `Cache-Control: no-store` untuk semua rute `/api`.
2. **Anti-Brute-Force & Anti-DoS**:
   - *Rate limiter* dengan batas memori IP (`MAX_TRACKED_IPS = 5000`): global API (`60 req / menit`), pembuatan pesanan (`10 req / 10 menit`), dan login admin (`5 req / 15 menit`).
   - Pembatasan ukuran *payload* JSON maksimal `16kb` serta *timeout* `fetch` 15 detik (`AbortController`) di sisi klien.
3. **Integritas Harga & Data (`src/routes/orderRoutes.js` & `src/utils/jsonStore.js`)**:
   - Harga, diskon, deduplikasi item, dan ongkir selalu dihitung ulang di server dari `menus.json` — manipulasi harga di sisi browser tidak berpengaruh.
   - Penulisan file JSON memakai antrean tulis per file (*write queue*) dan penulisan atomik via file sementara `.tmp` + `rename` agar data tidak rusak saat ada permintaan bersamaan.
4. **Halaman 404 Khusus (`public/404.html`)**:
   - Semua rute tidak dikenal di luar `/api` diarahkan ke halaman 404 bermerek Black Chicken dengan status HTTP `404`.

---

## 5. Panduan Struktur Makalah (Bab 1–3) & Video Showcase YouTube

### Kerangka Makalah
- **Bab 1 (Pendahuluan)**: Latar belakang kebutuhan pemesanan makanan online yang cepat dan terstruktur bagi gerai kuliner; rumusan masalah (pencatatan manual rawan salah hitung & antrean tidak terpantau); tujuan dan batasan proyek (fokus pesan antar online, penyimpanan JSON lokal, pembayaran simulasi).
- **Bab 2 (Landasan Teori & Perancangan)**: Pengenalan HTML5/CSS3/Vanilla JS, Node.js + Express REST API, format JSON, serta lampiran **Flowchart Sistem** (`docs/flowchart/flowchart-black-chicken.png`) dan **Panduan Desain** (`docs/DESIGN.md`).
- **Bab 3 (Implementasi & Pengujian)**: Struktur folder proyek, penjelasan kode utama (*routing*, validasi server, *atomic JSON store*, sistem keranjang & admin), tangkapan layar aplikasi (*Beranda*, *Aside Keranjang*, *Struk*, *Login Admin*, *Dashboard Pesanan & Diskon*), serta tabel hasil pengujian (*black-box testing*).

### Alur Demo Video Showcase (3–5 Menit)
1. **Pembukaan (±30 detik)**: Perkenalan tim XI PPLG A SMK Negeri 3 Palu, tujuan aplikasi Black Chicken, dan gambaran *stack* teknologi.
2. **Demo Pelanggan (±90 detik)**: Tunjukkan *Hero* dinamis, navigasi 15 kategori + *Menu Promo*, tambah beberapa menu ke keranjang, demo validasi form kosong/invalid, lalu lengkapi checkout (pilih ongkir, alat makan, pembayaran) hingga struk `BC-xxxx` muncul.
3. **Demo Admin & Dapur (±90 detik)**: Buka `/admin.html`, login dengan kredensial dapur, tunjukkan pesanan baru yang barusan masuk, ubah status (`Menunggu → Diproses → Selesai`), lalu pindah ke tab **Atur Diskon Menu** untuk memberi diskon pada 1 menu dan kembali ke beranda untuk membuktikan harga + seksi **Menu Promo** langsung terbarui.
4. **Penutup (±30 detik)**: Sorot lapisan keamanan singkat (perhitungan harga di server, *rate limiting*, *atomic JSON*), *deployment* ke Render, dan penutup tim.
