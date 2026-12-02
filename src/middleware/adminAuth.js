const crypto = require('crypto');

const SESSION_TTL_MS = 4 * 60 * 60 * 1000;
const MAX_REVOKED_TOKENS = 200;
const revokedTokens = new Map();

const revokeCleanup = setInterval(() => {
  const now = Date.now();
  for (const [jti, expiresAt] of revokedTokens.entries()) {
    if (now >= expiresAt) {
      revokedTokens.delete(jti);
    }
  }
}, 15 * 60 * 1000);

revokeCleanup.unref();

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getSigningSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.ADMIN_KEY || '';
}

function signPayload(encodedPayload, secret) {
  return crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

function verifyAdminCredentials(username, password) {
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedPass = process.env.ADMIN_PASSWORD || process.env.ADMIN_KEY;
  if (!expectedPass) return null;

  return safeEqual(username, expectedUser) && safeEqual(password, expectedPass);
}

function createAdminSession() {
  const secret = getSigningSecret();
  const payload = {
    jti: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + SESSION_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = signPayload(encoded, secret);
  return { token: encoded + '.' + signature, expiresInMs: SESSION_TTL_MS };
}

function parseAndVerifyToken(token) {
  const secret = getSigningSecret();
  if (!secret || !token) return null;

  const parts = String(token).split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = signPayload(encoded, secret);
  if (!safeEqual(signature, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
    if (!payload || typeof payload.exp !== 'number' || !payload.jti) return null;
    if (Date.now() >= payload.exp) return null;
    if (revokedTokens.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function revokeAdminSession(token) {
  const payload = parseAndVerifyToken(token);
  if (!payload) return;
  if (revokedTokens.size >= MAX_REVOKED_TOKENS) {
    const oldest = revokedTokens.keys().next().value;
    if (oldest) revokedTokens.delete(oldest);
  }
  revokedTokens.set(payload.jti, payload.exp);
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

  const payload = parseAndVerifyToken(token);
  if (!payload) {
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
