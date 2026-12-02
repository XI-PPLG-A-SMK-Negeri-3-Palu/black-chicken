# Black Chicken — Online Food Delivery Web

Aplikasi web pemesanan makanan pesan antar (*online food delivery*) untuk proyek kelompok **XI PPLG A — SMK Negeri 3 Palu**, dibangun dengan arsitektur ringan tanpa *framework* tambahan yang rumit agar mudah dipelajari dan dipresentasikan.

## Fitur Utama
- **Katalog Pelanggan (`index.html`)**: 50 menu lintas 15 kategori + seksi otomatis **Menu Promo**, *hero* dinamis, bilah tab kategori *sticky*, dan bilah keranjang melayang.
- **Checkout Pesan Antar**: Laci keranjang (*aside drawer*) dengan pilihan pengiriman (*Tercepat*, *Standar*, *Hemat*), opsi alat makan, 4 metode pembayaran simulasi, validasi *inline*, dan struk nomor pesanan (`BC-xxxx`).
- **Panel Admin / Dapur (`admin.html`)**: Login *split-screen* berproteksi *Bearer token*, manajemen status pesanan (`Menunggu` → `Diproses` → `Selesai`), hapus pesanan 2-klik, serta pengaturan nominal diskon menu secara *real-time*.
- **Keamanan & Keandalan**: Perhitungan harga/ongkir di server, *rate limiter* anti-spam & anti-brute-force, *security headers* (CSP, anti-clickjacking, `no-store` API), penulisan JSON atomik, dan halaman `404` khusus.

## Stack Teknologi
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js (v20+) + Express 5
- **Penyimpanan**: File JSON lokal (`src/data/menus.json` & `src/data/orders.json`) dengan antrean tulis atomik

## Dokumentasi Proyek
- [Panduan Desain & Identitas Visual](docs/DESIGN.md)
- [Alur Sistem, Fitur & Panduan Showcase / Makalah](docs/ALUR-DAN-FITUR.md)
- [Flowchart Sistem (PNG)](docs/flowchart/flowchart-black-chicken.png) · [PDF](docs/flowchart/flowchart-black-chicken.pdf) · [SVG](docs/flowchart/flowchart-black-chicken.svg) · [Draw.io](docs/flowchart/flowchart-black-chicken.drawio)

## Struktur Folder
```text
black-chicken/
├── docs/
│   ├── DESIGN.md                  # Panduan warna, tipografi, dan sistem UI/UX
│   ├── ALUR-DAN-FITUR.md          # Alur lengkap, keamanan, dan panduan showcase/makalah
│   └── flowchart/                 # Flowchart sistem (PNG, PDF, SVG, Draw.io)
├── public/                        # Frontend statis yang disajikan Express
│   ├── index.html                 # Halaman pelanggan (katalog, keranjang, checkout)
│   ├── admin.html                 # Halaman admin/dapur (login, pesanan, atur diskon)
│   ├── 404.html                   # Halaman rute tidak ditemukan
│   ├── css/style.css              # Stylesheet terpusat (tema Black & Gold)
│   ├── js/app.js                  # Logika halaman pelanggan
│   ├── js/admin.js                # Logika panel admin & manajemen diskon
│   └── images/                    # Logo SVG & foto menu
├── src/                           # Backend Node.js + Express
│   ├── server.js                  # Entry point server Express
│   ├── middleware/
│   │   ├── adminAuth.js           # Verifikasi kredensial & sesi Bearer token
│   │   └── security.js            # Header keamanan, no-store cache & rate limiter
│   ├── routes/
│   │   ├── adminRoutes.js         # Endpoint /api/admin/login & /logout
│   │   ├── menuRoutes.js          # Endpoint /api/menus & ubah diskon
│   │   └── orderRoutes.js         # Endpoint /api/orders (buat, lihat, ubah, hapus)
│   ├── utils/
│   │   └── jsonStore.js           # Pembacaan & penulisan JSON terantre secara atomik
│   └── data/
│       ├── menus.json             # 52 data menu & nominal diskon
│       └── orders.json            # Data pesanan masuk
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Cara Menjalankan Proyek
Pastikan **Node.js v20+** sudah terpasang.

1. Clone repositori dan masuk ke folder proyek:
   ```bash
   git clone https://github.com/XI-PPLG-A-SMK-Negeri-3-Palu/black-chicken.git
   cd black-chicken
   ```
2. Install dependency:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu atur `ADMIN_USERNAME` dan `ADMIN_PASSWORD`:
   ```bash
   cp .env.example .env
   ```
   *(Di PowerShell Windows: `Copy-Item .env.example .env`)*
4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
   *(Untuk mode produksi / Render: `npm start`)*
5. Buka di browser:
   - Pelanggan: `http://localhost:3000`
   - Admin: `http://localhost:3000/admin.html`

## Daftar Endpoint API
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Cek status kesehatan server |
| `GET` | `/api/menus` | Publik | Mengambil daftar 50 menu & diskon aktif |
| `POST` | `/api/orders` | Publik *(rate-limited)* | Mengirim pesanan baru |
| `POST` | `/api/admin/login` | Publik *(anti brute-force)* | Login admin (`username`, `password`) → *Bearer token* |
| `POST` | `/api/admin/logout` | Admin (`Bearer token`) | Mengakhiri sesi admin aktif |
| `GET` | `/api/orders` | Admin (`Bearer token`) | Mengambil daftar pesanan masuk |
| `PATCH` | `/api/orders/:id` | Admin (`Bearer token`) | Mengubah status pesanan (`Menunggu`, `Diproses`, `Selesai`) |
| `DELETE` | `/api/orders/:id` | Admin (`Bearer token`) | Menghapus pesanan |
| `PATCH` | `/api/menus/:id` | Admin (`Bearer token`) | Mengatur nominal diskon menu |

## Pembagian Tugas Tim (4 Orang)
1. **Anggota 1**: Setup repo GitHub, `src/server.js`, `src/middleware/`, `src/utils/jsonStore.js`, `src/routes/orderRoutes.js`, review PR.
2. **Anggota 2**: `src/data/menus.json`, `src/routes/menuRoutes.js`, `src/routes/adminRoutes.js`, `public/admin.html`, `public/js/admin.js`.
3. **Anggota 3**: Desain visual, `public/index.html`, `public/404.html`, `public/css/style.css`, aset `public/images/`, dan dokumentasi.
4. **Anggota 4**: `public/js/app.js` (katalog kategori, *scroll-spy*, keranjang, hitung total/ongkir, validasi & checkout ke API).

## Alur Kerja GitHub
1. `git checkout -b feat/nama-fitur`
2. Kerjakan tugas sesuai pembagian (tanpa komentar di *source code* dan jangan *hardcode* kredensial di luar `.env`).
3. `git add .` lalu `git commit -m "feat: deskripsi singkat"`
4. `git push origin feat/nama-fitur` dan buat **Pull Request** ke `main`.
