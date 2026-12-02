const express = require('express');
const path = require('path');
const { securityHeaders, noStoreCache, createRateLimiter } = require('./middleware/security');
const adminRoutes = require('./routes/adminRoutes');
const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const port = Number(process.env.PORT) || 3000;
const publicDir = path.join(__dirname, '..', 'public');
const notFoundPage = path.join(publicDir, '404.html');

const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Terlalu banyak permintaan. Silakan coba lagi sebentar lagi.'
});

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(securityHeaders);
app.use(express.json({ limit: '16kb' }));
app.use(express.static(publicDir));

app.use('/api', noStoreCache, apiLimiter);
app.get('/api/health', (req, res) => {
  return res.json({ status: 'ok' });
});
app.use('/api/admin', adminRoutes);
app.use('/api/menus', menuRoutes);
app.use('/api/orders', orderRoutes);

app.use('/api', (req, res) => {
  return res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
});

app.use((req, res) => {
  return res.status(404).sendFile(notFoundPage);
});

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Ukuran data terlalu besar.' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON tidak valid.' });
  }
  return res.status(500).json({ message: 'Terjadi gangguan pada server.' });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log('Black Chicken server berjalan di http://localhost:' + port);
  });
}

module.exports = app;
