import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { query } from './db.js';
import {
  comparePassword,
  hashPassword,
  requireJWT,
  signToken
} from './auth.js';

import {
  createRawApiKey,
  hashApiKey,
  requireApiKey
} from './apiKey.js';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ======================================================
// RATE LIMIT
// ======================================================

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-8'
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8'
});

// ======================================================
// HEALTH CHECK
// ======================================================

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1');

    res.json({
      status: 'ok',
      service: 'WeatherHub API',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Health check error:', err);

    res.status(503).json({
      status: 'error',
      service: 'WeatherHub API',
      database: 'unavailable'
    });
  }
});

// ======================================================
// REGISTER
// ======================================================

app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const {
      name,
      email,
      password
    } = req.body || {};

    if (
      !name ||
      !email ||
      !password ||
      password.length < 8
    ) {
      return res.status(400).json({
        error:
          'name, email and password (minimum 8 characters) are required'
      });
    }

    const normalizedEmail = email
      .trim()
      .toLowerCase();

    const exists = await query(
      'SELECT id FROM users WHERE email=$1',
      [normalizedEmail]
    );

    if (exists.rowCount) {
      return res.status(409).json({
        error: 'Email already registered'
      });
    }

    const passwordHash =
      await hashPassword(password);

    const result = await query(
      `
      INSERT INTO users
      (name, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, name, email, created_at
      `,
      [
        name.trim(),
        normalizedEmail,
        passwordHash
      ]
    );

    const user = result.rows[0];

    const token = signToken(user);

    res.status(201).json({
      message: 'Registration successful',
      user,
      token
    });

  } catch (err) {
    console.error('Registration error:', err);

    res.status(500).json({
      error: 'Registration failed',
      detail: err.message
    });
  }
});

// ======================================================
// LOGIN
// ======================================================

app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const {
      email,
      password
    } = req.body || {};

    const normalizedEmail =
      email?.trim().toLowerCase();

    const result = await query(
      'SELECT * FROM users WHERE email=$1',
      [normalizedEmail]
    );

    if (
      !result.rowCount ||
      !(await comparePassword(
        password || '',
        result.rows[0].password_hash
      ))
    ) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    const user = result.rows[0];

    const token = signToken(user);

    res.json({
      message: 'Login successful',

      token,

      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });

  } catch (err) {
    console.error('Login error:', err);

    res.status(500).json({
      error: 'Login failed',
      detail: err.message
    });
  }
});

// ======================================================
// GET CURRENT USER
// ======================================================

app.get('/api/me', requireJWT, async (req, res) => {
  try {
    const result = await query(
      `
      SELECT
        id,
        name,
        email,
        created_at
      FROM users
      WHERE id=$1
      `,
      [req.user.sub]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      user: result.rows[0]
    });

  } catch (err) {
    console.error('Get current user error:', err);

    res.status(500).json({
      error: 'Failed to get user',
      detail: err.message
    });
  }
});

// ======================================================
// GET API KEYS
// ======================================================

app.get('/api/keys', requireJWT, async (req, res) => {
  try {
    const result = await query(
      `
      SELECT
        id,
        name,
        key_prefix,
        is_active,
        last_used_at,
        created_at
      FROM api_keys
      WHERE user_id=$1
      ORDER BY created_at DESC
      `,
      [req.user.sub]
    );

    res.json({
      count: result.rowCount,
      keys: result.rows
    });

  } catch (err) {
    console.error('Get API keys error:', err);

    res.status(500).json({
      error: 'Failed to get API keys',
      detail: err.message
    });
  }
});

// ======================================================
// CREATE API KEY
// ======================================================

app.post('/api/keys', requireJWT, async (req, res) => {
  try {

    // req.body bisa undefined jika Body = none
    const body = req.body || {};

    const name = String(
      body.name || 'Default Key'
    )
      .trim()
      .slice(0, 100);

    // Generate API key
    const rawApiKey = createRawApiKey();

    // Hash API key sebelum disimpan
    const apiKeyHash = hashApiKey(rawApiKey);

    // Prefix untuk identifikasi
    const apiKeyPrefix = rawApiKey.slice(0, 12);

    // Simpan ke database
    const result = await query(
      `
      INSERT INTO api_keys
      (
        user_id,
        name,
        key_hash,
        key_prefix
      )
      VALUES ($1, $2, $3, $4)
      RETURNING
        id,
        name,
        key_prefix,
        is_active,
        created_at
      `,
      [
        req.user.sub,
        name,
        apiKeyHash,
        apiKeyPrefix
      ]
    );

    const createdKey = result.rows[0];

    res.status(201).json({
      message: 'API key created successfully',

      id: createdKey.id,

      name: createdKey.name,

      key_prefix: createdKey.key_prefix,

      is_active: createdKey.is_active,

      created_at: createdKey.created_at,

      api_key: rawApiKey,

      warning:
        'Save this API key now. The full key is not stored in plaintext and cannot be shown again.'
    });

  } catch (err) {

    console.error(
      'Create API key error:',
      err
    );

    res.status(500).json({
      error: 'Failed to create API key',
      detail: err.message
    });
  }
});

// ======================================================
// REVOKE API KEY
// ======================================================

app.delete(
  '/api/keys/:id',
  requireJWT,
  async (req, res) => {

    try {

      const result = await query(
        `
        UPDATE api_keys
        SET is_active=false
        WHERE id=$1
        AND user_id=$2
        RETURNING id
        `,
        [
          req.params.id,
          req.user.sub
        ]
      );

      if (!result.rowCount) {
        return res.status(404).json({
          error: 'API key not found'
        });
      }

      res.json({
        message: 'API key revoked'
      });

    } catch (err) {

      console.error(
        'Revoke API key error:',
        err
      );

      res.status(500).json({
        error: 'Failed to revoke API key',
        detail: err.message
      });
    }
  }
);

// ======================================================
// API USAGE
// ======================================================

app.get('/api/usage', requireJWT, async (req, res) => {
  try {

    const result = await query(
      `
      SELECT
        u.id,
        u.endpoint,
        u.method,
        u.status_code,
        u.response_ms,
        u.requested_at,
        k.name AS key_name
      FROM api_usage u
      JOIN api_keys k
        ON k.id = u.api_key_id
      WHERE k.user_id=$1
      ORDER BY u.requested_at DESC
      LIMIT 100
      `,
      [req.user.sub]
    );

    res.json({
      count: result.rowCount,
      usage: result.rows
    });

  } catch (err) {

    console.error(
      'Get usage error:',
      err
    );

    res.status(500).json({
      error: 'Failed to get usage',
      detail: err.message
    });
  }
});

// ======================================================
// LOG API USAGE
// ======================================================

async function logUsage(
  req,
  statusCode,
  startedAt
) {

  if (!req.apiKeyId) {
    return;
  }

  try {

    const responseMs =
      Date.now() - startedAt;

    await query(
      `
      INSERT INTO api_usage
      (
        api_key_id,
        endpoint,
        method,
        status_code,
        response_ms
      )
      VALUES ($1, $2, $3, $4, $5)
      `,
      [
        req.apiKeyId,
        req.originalUrl,
        req.method,
        statusCode,
        responseMs
      ]
    );

    await query(
      `
      UPDATE api_keys
      SET last_used_at=NOW()
      WHERE id=$1
      `,
      [req.apiKeyId]
    );

  } catch (err) {

    console.error(
      'Usage logging error:',
      err
    );
  }
}

// ======================================================
// PUBLIC API - API KEY REQUIRED
// ======================================================

app.use(
  '/api/v1',
  apiLimiter,
  requireApiKey,
  async (req, res, next) => {

    req._startedAt = Date.now();

    res.on(
      'finish',
      () => {
        logUsage(
          req,
          res.statusCode,
          req._startedAt
        );
      }
    );

    next();
  }
);

// ======================================================
// GET CITIES
// ======================================================

app.get(
  '/api/v1/cities',
  async (_req, res) => {

    try {

      const result = await query(
        `
        SELECT
          city,
          country,
          latitude,
          longitude
        FROM weather_data
        ORDER BY country, city
        `
      );

      res.json({
        count: result.rowCount,
        data: result.rows
      });

    } catch (err) {

      console.error(
        'Get cities error:',
        err
      );

      res.status(500).json({
        error: 'Failed to get cities',
        detail: err.message
      });
    }
  }
);

// ======================================================
// GET WEATHER
// ======================================================

app.get(
  '/api/v1/weather',
  async (req, res) => {

    try {

      const city = req.query.city;
      const country = req.query.country;

      const limit = Math.min(
        Math.max(
          Number(req.query.limit) || 20,
          1
        ),
        50
      );

      let sql = `
        SELECT
          id,
          city,
          country,
          latitude,
          longitude,
          temperature_c,
          feels_like_c,
          humidity_percent,
          wind_kph,
          condition,
          pressure_hpa,
          visibility_km,
          recorded_at
        FROM weather_data
      `;

      const params = [];
      const conditions = [];

      if (city) {

        params.push(`%${city}%`);

        conditions.push(
          `LOWER(city) LIKE LOWER($${params.length})`
        );
      }

      if (country) {

        params.push(`%${country}%`);

        conditions.push(
          `LOWER(country) LIKE LOWER($${params.length})`
        );
      }

      if (conditions.length) {

        sql +=
          ' WHERE ' +
          conditions.join(' AND ');
      }

      params.push(limit);

      sql +=
        ` ORDER BY country, city LIMIT $${params.length}`;

      const result = await query(
        sql,
        params
      );

      res.json({
        count: result.rowCount,
        data: result.rows
      });

    } catch (err) {

      console.error(
        'Get weather error:',
        err
      );

      res.status(500).json({
        error: 'Failed to get weather data',
        detail: err.message
      });
    }
  }
);

// ======================================================
// GET WEATHER BY CITY
// ======================================================

app.get(
  '/api/v1/weather/:city',
  async (req, res) => {

    try {

      const result = await query(
        `
        SELECT
          id,
          city,
          country,
          latitude,
          longitude,
          temperature_c,
          feels_like_c,
          humidity_percent,
          wind_kph,
          condition,
          pressure_hpa,
          visibility_km,
          recorded_at
        FROM weather_data
        WHERE LOWER(city)=LOWER($1)
        LIMIT 1
        `,
        [req.params.city]
      );

      if (!result.rowCount) {

        return res.status(404).json({
          error: 'City not found'
        });
      }

      res.json({
        data: result.rows[0]
      });

    } catch (err) {

      console.error(
        'Get weather city error:',
        err
      );

      res.status(500).json({
        error: 'Failed to get weather data',
        detail: err.message
      });
    }
  }
);

// ======================================================
// GLOBAL ERROR HANDLER
// ======================================================

app.use(
  (err, _req, res, _next) => {

    console.error(
      'Unhandled server error:',
      err
    );

    res.status(500).json({
      error: 'Internal server error',
      detail: err.message
    });
  }
);

// ======================================================
// START SERVER
// ======================================================

const port =
  process.env.PORT || 3000;

if (process.env.VERCEL !== '1') {

  app.listen(
    port,
    () => {
      console.log(
        `WeatherHub running on http://localhost:${port}`
      );
    }
  );
}

export default app;