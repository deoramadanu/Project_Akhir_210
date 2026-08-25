import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const secret = process.env.JWT_SECRET;
if (!secret) console.warn('JWT_SECRET is not set.');

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, name: user.name }, secret, { expiresIn: '2h' });
}

export function requireJWT(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'JWT token required' });
    req.user = jwt.verify(header.slice(7), secret);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired JWT' });
  }
}
