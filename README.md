# CampusShelf – textbook rental platform
Backend: `cd backend && cp .env.example .env && npm i && createdb bookrent && npm run db:init && npm run dev`
Frontend: `cd frontend && cp .env.example .env && npm i && npm run dev` (http://localhost:5173, admin at `#/admin`)
Rules: only confirmed/active bookings consume inventory; reservations and approvals run in transactions with a row lock on the book.
Cover images: upload JPG, PNG, or WebP files up to 3 MB in Admin > Books. Uploaded files are stored in `backend/uploads/`, and their `/uploads/...` paths are saved with the book.
