# WeatherHub SaaS API

WeatherHub is a small SaaS API platform inspired by services such as OpenRouter/API providers. Users create an account, log in with JWT, generate an API key, and use that key to access weather data. The project uses Express.js, PostgreSQL/Supabase, JWT, API-key authentication and Vercel.

## Main features
- Register and login with JWT.
- Password hashing with bcrypt.
- Generate/revoke API keys.
- API-key protected weather endpoints.
- 50 seeded weather records across Indonesian and international cities.
- API usage logging per key.
- Dashboard UI for login, API key creation, and API documentation.
- PostgreSQL/Supabase database.
- Vercel-ready Express serverless deployment.
- Rate limiting, Helmet and CORS.

## Tech stack
Express.js + Node.js + PostgreSQL/Supabase + JWT + Vercel + vanilla HTML/CSS/JS.

## Local setup
1. Install Node.js 20+.
2. Create a Supabase project and copy its Postgres connection string.
3. Run `cp .env.example .env` and fill in `DATABASE_URL` and `JWT_SECRET`.
4. Run the SQL in `migrations/001_init.sql` in Supabase SQL Editor.
5. Run `npm install`.
6. Run `npm run dev`.
7. Open `http://localhost:3000`.

## API
### Auth
- `POST /api/auth/register` body `{ "name", "email", "password" }`
- `POST /api/auth/login` body `{ "email", "password" }`

### Dashboard JWT
Send `Authorization: Bearer <JWT>`.
- `GET /api/me`
- `GET /api/keys`
- `POST /api/keys`
- `DELETE /api/keys/:id`
- `GET /api/usage`

### Public API with API key
Send `X-API-Key: wh_live_...`.
- `GET /api/v1/weather?city=Yogyakarta`
- `GET /api/v1/weather/:city`
- `GET /api/v1/cities`

## Vercel deployment
1. Push this folder to GitHub.
2. Import the repository into Vercel.
3. Add environment variables `DATABASE_URL`, `JWT_SECRET`, and optionally `API_KEY_PREFIX`.
4. Deploy.
5. Test `https://YOUR-APP.vercel.app/api/health`.

## Important
The SQL seed inserts 50 records. Do not commit a real `.env` file or Supabase password to GitHub.

## Project report
See `docs/PROJECT_REPORT.md` for the report content and diagrams source. A PDF report is also supplied separately in the final project package.
