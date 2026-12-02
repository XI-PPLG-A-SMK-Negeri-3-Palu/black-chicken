# Panduan Desain — Black Chicken

Dokumen ini merangkum identitas visual, sistem warna, tipografi, tata letak, serta keputusan desain antarmuka (*UI/UX*) pada aplikasi web **Black Chicken** untuk bahan laporan proyek dan presentasi *showcase*.

---

## 1. Identitas Merek (*Brand Identity*)

- **Nama Merek**: Black Chicken
- **Konsep**: Gerai pesan antar (*online food delivery*) yang mengkhususkan diri pada olahan ayam krispi lada hitam dan ayam asap modern.
- **Karakter Visual**: Editorial modern, bersih, kontras tegas antara permukaan gelap (*charcoal*) dan kanvas terang (*warm ivory*), dengan aksen emas (*warm gold*) yang terkendali.
- **Aset Logo**:
  - `public/images/logo.svg` — Versi terang (*ivory + gold*) untuk latar gelap (*navbar*, *footer*, dan *favicon*).
  - `public/images/logo-dark.svg` — Versi gelap (*charcoal + gold*) untuk dokumen cetak, laporan, dan latar terang.
- **Wordmark**: Menggabungkan `BLACK` (*Plus Jakarta Sans* tebal, kapital, spasi lebar `0.14em`) dengan `chicken` (*Parisienne* kaligrafi warna emas lembut `#c8a267`).

---

## 2. Sistem Warna (*Color Tokens*)

Seluruh warna diatur terpusat melalui CSS Custom Properties di `public/css/style.css` agar konsisten di halaman pelanggan, panel admin, dan halaman 404.

### Permukaan & Aksen Utama
| Token | Nilai Hex | Peran Penggunaan |
| :--- | :--- | :--- |
| `--dark` | `#141413` | Latar *navbar*, *hero*, *footer*, dan panel login admin |
| `--dark-elevated` | `#1e1e1c` | Permukaan tombol gelap, input form gelap, dan komponen di atas `--dark` |
| `--bg` | `#f6f4ef` | Latar halaman utama (*warm ivory*) |
| `--surface` | `#ffffff` | Kartu menu, panel keranjang, modal struk, dan kartu dashboard |
| `--surface-subtle` | `#eeebe4` | Area *disclaimer* dan isian input halus pada latar terang |
| `--accent` | `#b3833e` | Aksen emas utama (tombol primer, badge diskon, indikator kategori aktif) |
| `--accent-hover` | `#996e31` | Status *hover* tombol primer |
| `--accent-light` | `#c8a267` | Aksen emas terang untuk teks/ikon di atas latar gelap |

### Hierarki Teks & Status
| Token | Nilai Hex | Peran Penggunaan |
| :--- | :--- | :--- |
| `--ink` | `#1c1c1a` | Teks utama di atas latar terang |
| `--ink-soft` | `#57554f` | Deskripsi menu dan paragraf sekunder |
| `--ink-muted` | `#848179` | Label kecil, *placeholder*, dan keterangan non-utama |
| `--on-dark` | `#f6f4ef` | Teks utama di atas latar gelap |
| `--on-dark-muted` | `#b8b4ac` | Teks sekunder di atas latar gelap |
| `--success` / `--success-bg` | `#1f6b48` / `#e8f3ed` | Status *Selesai* dan ikon konfirmasi struk |
| `--warning` / `--warning-bg` | `#8f5b14` / `#f8efe0` | Status *Menunggu* |
| `--info` / `--info-bg` | `#1d4ed8` / `#eaf0fb` | Status *Diproses* |
| `--danger` / `--danger-bg` | `#991b1b` / `#fdf2f2` | Validasi input, keranjang kosong, dan konfirmasi hapus pesanan |

---

## 3. Tipografi (*Typography*)

Menggunakan tiga jenis huruf dari Google Fonts dengan pembagian peran yang tegas:

| Token | Font Family | Peran |
| :--- | :--- | :--- |
| `--font-display` | `Fraunces` (500, 600) | Judul *Hero*, *Masuk Admin*, angka `01–04` Standar Dapur, dan judul *error* |
| `--font-script` | `Parisienne` (400) | Kata `chicken` pada *wordmark* di *navbar* dan *footer* |
| `--font-sans` | `Plus Jakarta Sans` (400–700) | Seluruh teks antarmuka, nama menu, harga, tombol, form, dan tabel |

---

## 4. Sistem Tata Letak & Pola UI/UX

### A. Halaman Pelanggan (`public/index.html`)
1. **Header & Navigasi Transparan-ke-Solid**:
   - Di posisi puncak halaman (`scrollY <= 64`), *navbar* transparan menyatu dengan *hero*; saat digulir, berubah mulus menjadi `#141413` semi-transparan dengan *backdrop blur*.
   - Tiga menu utama (*Menu*, *Promo*, *Tentang*) dilengkapi *mega-dropdown* dengan logika *single-active* agar perpindahan kursor cepat tidak saling tumpang tindih.
2. **Hero Full-Bleed Dinamis**:
   - Memenuhi tinggi layar (`100vh`) saat pertama dibuka, lalu menyusut halus hanya pada tingginya (`560px`) saat pengguna menggulir ke bawah.
   - Menampilkan foto hidangan dengan transisi kurva lengkung di kanan, rating gerai (`4.9`), informasi layanan *Pesan Antar*, pemberitahuan estimasi waktu, *Jam Buka*, *Waktu Persiapan*, dan *Estimasi Pengantaran*.
3. **Navigasi Kategori & Katalog 50 Menu**:
   - Bilah kategori *sticky* berisi **Menu Promo** + **15 kategori** lengkap dengan tombol geser (`<` `>`), indikator garis aktif yang meluncur halus (`.cat-ink-bar`), dan *scroll-spy* terkunci saat gulir terprogram agar tab tidak memantul.
   - Kartu menu tersusun dalam grid 4 kolom desktop dengan garis sorot emas `2px` saat *hover*, lencana *Hemat Rp ...*, harga coret, dan harga akhir tebal.
4. **Floating Cart Bar & Aside Keranjang Pesanan**:
   - Bilah keranjang mengambang di bagian bawah layar muncul setelah keluar dari area *hero* penuh dan otomatis bersembunyi saat laci keranjang dibuka.
   - Laci keranjang (*Aside Drawer*) menampilkan thumbnail `52×52px`, pengatur jumlah item, **opsi pengiriman** (*Tercepat*, *Standar*, *Hemat*), **opsi alat makan** ramah lingkungan, **4 metode pembayaran simulasi**, serta validasi *inline* per kolom.
5. **Tentang, Standar Dapur, Disclaimer & Footer**:
   - Bagian *Tentang* bergaya editorial dua kolom diikuti 4 poin *Standar Dapur* bernomor `01–04` tanpa kotak berlebihan.
   - Strip *disclaimer* proyek sekolah diletakkan rapi di atas *footer*.
   - *Footer* bergaya modern-editorial dengan logo `51px`, tautan sosial (*GitHub* & *Instagram* kelas), 4 kolom navigasi nyata, dan *wordmark* besar di bagian bawah.

### B. Panel Admin (`public/admin.html`)
1. **Halaman Login Split-Screen 60/40**:
   - Sisi kiri `60%` menampilkan foto hidangan dengan animasi masuk halus dan keterangan dapur; sisi kanan `40%` menampilkan form login gelap dengan spasi lega, tombol tampil/sembunyi *password* (ikon mata aktif), dan umpan balik *error* selaras warna marun.
2. **Dashboard Dua Tab**:
   - **Pesanan Masuk**: Kartu ringkasan 4 metrik (*Total*, *Menunggu*, *Diproses*, *Selesai*), filter status, detail pengiriman/pembayaran/alat makan per kartu pesanan, tombol ubah status instan, dan tombol *Hapus* dengan konfirmasi 2-klik.
   - **Atur Diskon Menu**: Pencarian nama menu, *custom dropdown* kategori bertema Black & Gold, serta pembaruan nominal diskon langsung ke `menus.json`.
