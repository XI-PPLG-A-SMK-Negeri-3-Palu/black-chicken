# Black Chicken — Food Ordering Web

Website pemesanan makanan sederhana bergaya landing page dengan halaman pelanggan dan halaman admin/dapur.

## Stack Teknologi
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js + Express.js
- **Data**: JSON lokal (`src/data/menus.json` & `src/data/orders.json`)

## Struktur Folder
```text
black-chicken/
├── docs/
│   └── flowchart/          # Flowchart sistem (PNG, PDF, SVG, Draw.io)
├── public/                 # Frontend (disajikan oleh Express)
│   ├── index.html          # Halaman pelanggan (menu, keranjang, checkout)
│   ├── admin.html          # Halaman admin/dapur (dilindungi PIN)
│   ├── css/
│   ├── js/
│   └── images/
├── src/                    # Backend Node.js
│   ├── server.js           # Entry point Express
│   ├── middleware/
│   │   └── adminAuth.js    # Validasi PIN admin via header x-admin-key
│   ├── routes/
│   │   ├── menuRoutes.js   # Endpoint /api/menus
│   │   └── orderRoutes.js  # Endpoint /api/orders
│   └── data/
│       ├── menus.json      # Data daftar menu
│       └── orders.json     # Data pesanan masuk
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Cara Menjalankan Proyek
Pastikan **Node.js v20+** sudah terpasang.

1. Clone repositori dan masuk ke folder proyek:
   ```bash
   git clone <url-repo-github>
   cd black-chicken
   ```
2. Install dependency:
   ```bash
   npm install
   ```
3. Salin file `.env.example` menjadi `.env`, lalu isi `ADMIN_USERNAME` dan `ADMIN_PASSWORD`:
   ```bash
   cp .env.example .env
   ```
   *(Di PowerShell Windows: `Copy-Item .env.example .env`)*
4. Jalankan server:
   ```bash
   npm run dev
   ```
5. Buka di browser:
   - Pelanggan: `http://localhost:3000`
   - Admin: `http://localhost:3000/admin.html`

## Daftar Endpoint API
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/menus` | Publik | Mengambil daftar menu |
| `POST` | `/api/orders` | Publik (rate-limited) | Mengirim pesanan baru |
| `POST` | `/api/admin/login` | Publik (anti brute-force) | Login admin (`username`, `password`) → token sesi |
| `POST` | `/api/admin/logout` | Admin (`Bearer token`) | Mengakhiri sesi admin |
| `GET` | `/api/orders` | Admin (`Bearer token`) | Mengambil daftar pesanan masuk |
| `PATCH` | `/api/orders/:id` | Admin (`Bearer token`) | Mengubah status pesanan (`Menunggu`, `Diproses`, `Selesai`) |

## Pembagian Tugas Tim (4 Orang)
1. **Anggota 1**: Setup repo GitHub, `src/server.js`, `src/middleware/adminAuth.js`, `src/routes/orderRoutes.js`, review PR.
2. **Anggota 2**: `src/data/menus.json`, `src/routes/menuRoutes.js`, `public/admin.html`, `public/js/admin.js`.
3. **Anggota 3**: Desain visual, `public/index.html`, `public/css/style.css`, aset di `public/images/`.
4. **Anggota 4**: `public/js/app.js` (render menu, filter kategori, keranjang, hitung total, checkout ke API).

## Alur Kerja GitHub
1. `git checkout -b feat/nama-fitur`
2. Kerjakan tugas sesuai pembagian (tanpa komentar di source code dan jangan *hardcode* `ADMIN_KEY`).
3. `git add .` lalu `git commit -m "feat: deskripsi singkat"`
4. `git push origin feat/nama-fitur` dan buat **Pull Request** ke `main`.
