import crypto from 'crypto';

const SECRET = process.env.SESSION_SECRET || 'change-me-please';

export function signToken() {
  const ts = Date.now().toString();
  const sig = crypto.createHmac('sha256', SECRET).update(ts).digest('hex');
  return Buffer.from(`${ts}.${sig}`).toString('base64');
}

export function verifyToken(token) {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [ts, sig] = decoded.split('.');
    const expected = crypto.createHmac('sha256', SECRET).update(ts).digest('hex');
    if (sig !== expected) return false;
    const age = Date.now() - Number(ts);
    return age >= 0 && age < 1000 * 60 * 60 * 12; // sesión de 12 horas
  } catch {
    return false;
  }
}

export function requireAuth(req) {
  const header = req.headers.authorization || '';
  const token = header.replace('Bearer ', '');
  return verifyToken(token);
}
