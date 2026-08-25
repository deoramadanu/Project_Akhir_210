# Deployment Checklist

## Supabase
- Create a Supabase project.
- Open SQL Editor.
- Paste and run `migrations/001_init.sql`.
- Run `npm run seed` locally with the Supabase connection string, OR execute equivalent INSERT statements from `src/seed.js`.
- Copy the connection string into Vercel as `DATABASE_URL`.

## GitHub
```bash
git init
git add .
git commit -m "feat: initial WeatherHub SaaS API"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/weatherhub-saas-api.git
git push -u origin main
```

## Vercel
- Import the GitHub repository.
- Add `DATABASE_URL`.
- Add a strong `JWT_SECRET`.
- Add `API_KEY_PREFIX=wh_live_` if desired.
- Deploy.
- Verify `https://YOUR-PROJECT.vercel.app/api/health`.
