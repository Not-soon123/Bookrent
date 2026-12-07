# NatBook Rentals

A personal book-rental catalog for Amharic and English fiction, psychology, and other categories you add. Customers can browse the collection, reserve books for dates, and manage their bookings.

## Run it
Backend:
```
cd backend
cp .env.example .env      # then set JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm i
createdb bookrent
npm run db:init           # safe to re-run for the schema; seed.sql adds sample books
npm run dev
```
Frontend: `cd frontend && cp .env.example .env && npm i && npm run dev` (http://localhost:5173)

## Deploy with Supabase
The app uses Supabase Postgres for its database and Supabase Storage for cover images. Keep the service-role key and database password on the backend only.

1. Create a Supabase project. In **SQL Editor**, run `backend/schema.sql`; run `backend/seed.sql` only if you want the sample books.
2. In **Storage**, create a **public** bucket named `book-covers`. Limit uploads to 3 MB and `image/jpeg`, `image/png`, and `image/webp`.
3. Push this repository to GitHub and create a Render Blueprint from the repository using the root `render.yaml`. Set the prompted values in Render. For `DATABASE_URL`, use the Supabase **Session pooler** connection string (recommended for Render's IPv4 networking). Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Supabase project settings. Set a strong `ADMIN_PASSWORD` and the admin email you want to use.
4. Deploy the frontend on Vercel with the project root set to `frontend`. Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api` and `VITE_TELEGRAM` to your Telegram username. Build command: `npm run build`; output directory: `dist`.
5. Copy the deployed Vercel origin (for example, `https://your-site.vercel.app`) into the Render `CLIENT_ORIGIN` environment variable, then redeploy the API. Check `https://<your-render-service>.onrender.com/api/health` returns `{"ok":true}`.

For an existing local database, migrate its data to Supabase before switching the deployed app; running the schema creates tables but does not copy local records. Existing files in `backend/uploads/` are local and are not deployed: upload those covers again through the admin page after deployment, or copy them into the `book-covers` bucket and update their `cover_image` URLs. After a successful book edit, the old local or Supabase cover is removed. Never put the Supabase service-role key in the frontend or commit it to Git.

## Accounts
- Anyone can browse. Reserving a book requires an account (Create account in the menu).
- The admin account comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`; it is created (or promoted) and its password is synchronized every time the server starts. Sign in, then open Admin dashboard from the user menu.
- Passwords are hashed with bcrypt; sessions are 7-day JWTs. All `/api/admin/*` routes and book create/edit/delete need an admin token.
- Existing database? Re-run `psql $DATABASE_URL -f backend/schema.sql` to add the `users` table and `bookings.user_id`.

## Rules
Only confirmed/active bookings consume inventory; reservations and approvals run in transactions with a row lock on the book.
Cover images: JPG, PNG or WebP up to 3 MB, uploaded in Admin > Books, stored in the local `backend/uploads/` folder during development or in Supabase Storage when configured.
