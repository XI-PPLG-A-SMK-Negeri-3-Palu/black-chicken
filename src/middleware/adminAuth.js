const crypto = require('crypto');

const SESSION_TTL_MS = 4 * 60 * 60 * 1000;
const MAX_ACTIVE_SESSIONS = 50;
const sessions = new Map();

const sessionCleanup = setInterval(() => {
  const now = Date.now();
  for (const [token, expiresAt] of sessions.entries()) {
    if (now >= expiresAt) {
      sessions.delete(token);
    }
  }
}, 15 * 60 * 1000);

sessionCleanup.unref();

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyAdminCredentials(username, password) {
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedPass = process.env.ADMIN_PASSWORD || process.env.ADMIN_KEY;
  if (!expectedPass) return null;

  return safeEqual(username, expectedUser) && safeEqual(password, expectedPass);
}

function createAdminSession() {
  if (sessions.size >= MAX_ACTIVE_SESSIONS) {
    const oldestToken = sessions.keys().next().value;
    if (oldestToken) sessions.delete(oldestToken);
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  return { token, expiresInMs: SESSION_TTL_MS };
}

function revokeAdminSession(token) {
  if (token) {
    sessions.delete(token);
  }
}

function extractBearerToken(req) {
  const header = String(req.headers.authorization || '');
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function adminAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ message: 'Sesi admin diperlukan.' });
  }

  const expiresAt = sessions.get(token);
  if (!expiresAt || Date.now() >= expiresAt) {
    sessions.delete(token);
    return res.status(401).json({ message: 'Sesi admin tidak valid atau telah berakhir.' });
  }

  req.adminToken = token;
  return next();
}

module.exports = {
  adminAuth,
  verifyAdminCredentials,
  createAdminSession,
  revokeAdminSession,
  extractBearerToken
};
