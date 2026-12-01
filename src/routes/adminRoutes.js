const express = require('express');
const {
  verifyAdminCredentials,
  createAdminSession,
  revokeAdminSession,
  extractBearerToken
} = require('../middleware/adminAuth');
const { createRateLimiter } = require('../middleware/security');

const router = express.Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.'
});

router.post('/login', loginLimiter, (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  if (!username || !password) {
    return res.status(400).json({ message: 'Username dan password wajib diisi.' });
  }

  const isValid = verifyAdminCredentials(username, password);
  if (isValid === null) {
    return res.status(500).json({ message: 'Konfigurasi kredensial admin belum diatur.' });
  }

  if (!isValid) {
    return res.status(401).json({ message: 'Username atau password admin salah.' });
  }

  const session = createAdminSession();
  return res.json(session);
});

router.post('/logout', (req, res) => {
  const token = extractBearerToken(req);
  revokeAdminSession(token);
  return res.json({ ok: true });
});

module.exports = router;
