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

## Accounts
- Anyone can browse. Reserving a book requires an account (Create account in the menu).
- The admin account comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`; it is created (or promoted) and its password is synchronized every time the server starts. Sign in, then open Admin dashboard from the user menu.
- Passwords are hashed with bcrypt; sessions are 7-day JWTs. All `/api/admin/*` routes and book create/edit/delete need an admin token.
- Existing database? Re-run `psql $DATABASE_URL -f backend/schema.sql` to add the `users` table and `bookings.user_id`.

## Rules
Only confirmed/active bookings consume inventory; reservations and approvals run in transactions with a row lock on the book.
Cover images: JPG, PNG or WebP up to 3 MB, uploaded in Admin > Books, stored in `backend/uploads/`.
