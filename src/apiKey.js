import crypto from 'crypto';
import { query } from './db.js';

const PREFIX = process.env.API_KEY_PREFIX || 'wh_live_';

export function createRawApiKey() {
  return `${PREFIX}${crypto.randomBytes(24).toString('hex')}`;
}

export function hashApiKey(raw) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function requireApiKey(req, res, next) {
  const raw = req.get('X-API-Key') || req.query.api_key;
  if (!raw) return res.status(401).json({ error: 'X-API-Key header is required' });

  const hash = hashApiKey(raw);
  const result = await query(
    `select id, user_id, name from api_keys where key_hash = $1 and is_active = true`,
    [hash]
  );
  if (!result.rowCount) return res.status(401).json({ error: 'Invalid or revoked API key' });

  req.apiKey = result.rows[0];
  req.apiKeyId = result.rows[0].id;
  next();
}
