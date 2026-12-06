CREATE TABLE
  IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMPTZ DEFAULT now ()
  );

CREATE TABLE
  IF NOT EXISTS books (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    description TEXT DEFAULT '',
    subject TEXT NOT NULL,
    course_code TEXT,
    cover_image TEXT,
    total_copies INT NOT NULL CHECK (total_copies >= 0),
    daily_price NUMERIC(10, 2) NOT NULL CHECK (daily_price >= 0),
    condition TEXT NOT NULL DEFAULT 'Good' CHECK (condition IN ('New', 'Good', 'Fair', 'Worn')),
    created_at TIMESTAMPTZ DEFAULT now ()
  );

CREATE TABLE
  IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    booking_reference TEXT UNIQUE NOT NULL,
    book_id INT NOT NULL REFERENCES books (id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    email TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL CHECK (end_date > start_date),
    daily_price_snapshot NUMERIC(10, 2) NOT NULL,
    total_price NUMERIC(10, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
      status IN (
        'pending',
        'confirmed',
        'active',
        'returned',
        'cancelled'
      )
    ),
    created_at TIMESTAMPTZ DEFAULT now ()
  );

CREATE INDEX IF NOT EXISTS bookings_book_dates ON bookings (book_id, start_date, end_date);

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users (id) ON DELETE SET NULL;
