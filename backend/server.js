require("dotenv").config();
const express = require("express"),
  cors = require("cors"),
  { Pool, types } = require("pg");
const { createClient } = require("@supabase/supabase-js");
const bcrypt = require("bcryptjs"),
  jwt = require("jsonwebtoken");
if (!process.env.JWT_SECRET) {
  console.error("Missing JWT_SECRET in backend/.env");
  process.exit(1);
}
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1700, parseFloat); // DATE stays 'YYYY-MM-DD' (no timezone shifts)
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const supabaseUrl = process.env.SUPABASE_URL,
  supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (Boolean(supabaseUrl) !== Boolean(supabaseKey)) {
  console.error("Set both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to enable Supabase Storage");
  process.exit(1);
}
const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;
const coverBucket = process.env.SUPABASE_STORAGE_BUCKET || "book-covers";
const app = express();
app.use(
  cors({ origin: process.env.CLIENT_ORIGIN || true }),
  express.json({ limit: "4mb" }),
);
const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
const isDate = (d) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(Date.parse(d));
const nDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const wrap = (f) => (q, s, n) => f(q, s, n).catch(n);
app.get(
  "/api/health",
  wrap(async (q, s) => {
    await pool.query("SELECT 1");
    s.json({ ok: true });
  }),
);
class HttpError extends Error {
  constructor(s, m) {
    super(m);
    this.status = s;
  }
}
// ---------- Authentication ----------
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });
const sign = (u) => jwt.sign({ sub: u.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const fails = new Map(); // simple in-memory brute-force guard: 10 failed logins / 15 min per ip+email
const recent = (k) => (fails.get(k) || []).filter((t) => Date.now() - t < 15 * 60e3);
const DUMMY = bcrypt.hashSync("not-a-real-password", 10);
const requireAuth = wrap(async (q, s, n) => {
  const m = /^Bearer (.+)$/.exec(q.headers.authorization || "");
  let id;
  try {
    id = m && jwt.verify(m[1], process.env.JWT_SECRET).sub;
  } catch {}
  const u = id && (await pool.query("SELECT id,name,email,phone,role FROM users WHERE id=$1", [id])).rows[0];
  if (!u) throw new HttpError(401, "Please sign in to continue");
  q.user = u;
  n();
});
const requireAdmin = (q, s, n) =>
  requireAuth(q, s, (e) =>
    e ? n(e) : q.user.role === "admin" ? n() : n(new HttpError(403, "Admin access required")),
  );
app.post(
  "/api/auth/register",
  wrap(async (q, s) => {
    const t = (x) => (x ?? "").toString().trim();
    const name = t(q.body.name), email = t(q.body.email).toLowerCase(), pw = (q.body.password ?? "").toString();
    const phone = t(q.body.phone).replace(/[\s-]/g, "");
    if (!name) throw new HttpError(400, "Name is required");
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a valid email");
    if (phone && !/^\+?\d{9,15}$/.test(phone)) throw new HttpError(400, "Enter a valid phone number");
    if (pw.length < 8 || pw.length > 72) throw new HttpError(400, "Password must be 8 to 72 characters");
    try {
      const u = (
        await pool.query(
          "INSERT INTO users(name,email,phone,password_hash) VALUES($1,$2,$3,$4) RETURNING *",
          [name, email, phone || null, await bcrypt.hash(pw, 10)],
        )
      ).rows[0];
      s.status(201).json({ token: sign(u), user: publicUser(u) });
    } catch (e) {
      if (e.code === "23505") throw new HttpError(409, "An account with this email already exists");
      throw e;
    }
  }),
);
app.post(
  "/api/auth/login",
  wrap(async (q, s) => {
    const email = (q.body.email ?? "").toString().trim().toLowerCase(), pw = (q.body.password ?? "").toString();
    const key = q.ip + "|" + email;
    if (recent(key).length >= 10) throw new HttpError(429, "Too many failed attempts. Try again in a few minutes.");
    const u = (await pool.query("SELECT * FROM users WHERE email=$1", [email])).rows[0];
    const ok = await bcrypt.compare(pw, u ? u.password_hash : DUMMY);
    if (!u || !ok) {
      fails.set(key, [...recent(key), Date.now()]);
      throw new HttpError(401, "Incorrect email or password");
    }
    fails.delete(key);
    s.json({ token: sign(u), user: publicUser(u) });
  }),
);
app.get("/api/auth/me", requireAuth, (q, s) => s.json({ user: publicUser(q.user) }));
async function ensureAdmin() {
  const e = (process.env.ADMIN_EMAIL || "").trim().toLowerCase(), p = process.env.ADMIN_PASSWORD;
  if (!e || !p) return console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account created");
  const x = (await pool.query("SELECT id FROM users WHERE email=$1", [e])).rows[0];
  if (x) await pool.query("UPDATE users SET role='admin', password_hash=$1 WHERE id=$2", [await bcrypt.hash(p, 10), x.id]);
  else await pool.query("INSERT INTO users(name,email,password_hash,role) VALUES('Admin',$1,$2,'admin')", [e, await bcrypt.hash(p, 10)]);
}

// Only confirmed/active bookings consume inventory. Pending ones do not.
const used = async (c, id, s, e, exclude = 0) =>
  (
    await c.query(
      `SELECT count(*)::int n FROM bookings WHERE book_id=$1 AND status IN('confirmed','active') AND start_date<$3 AND end_date>$2 AND id<>$4`,
      [id, s, e, exclude],
    )
  ).rows[0].n;
const withTx = async (fn) => {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
};
const dates = (q) => {
  const s = isDate(q.start) ? q.start : today();
  const e =
    isDate(q.end) && q.end > s
      ? q.end
      : new Date(Date.parse(s) + 864e5).toISOString().slice(0, 10);
  return [s, e];
};
const SEL = `SELECT b.*, b.total_copies-(SELECT count(*) FROM bookings k WHERE k.book_id=b.id AND k.status IN('confirmed','active') AND k.start_date<$2 AND k.end_date>$1)::int AS available_copies FROM books b`;

app.get(
  "/api/books",
  wrap(async (q, s) => {
    const [a, b] = dates(q.query);
    s.json(
      (await pool.query(SEL + " ORDER BY created_at DESC,id DESC", [a, b]))
        .rows,
    );
  }),
);
app.get(
  "/api/books/:id",
  wrap(async (q, s) => {
    const [a, b] = dates(q.query);
    const r = await pool.query(SEL + " WHERE b.id=$3", [a, b, q.params.id]);
    r.rows[0]
      ? s.json(r.rows[0])
      : s.status(404).json({ error: "Book not found" });
  }),
);

const bookBody = (b) => {
  const t = (x) => (x ?? "").toString().trim();
  const o = {
    title: t(b.title),
    author: t(b.author),
    description: t(b.description),
    subject: t(b.subject),
    course_code: t(b.course_code) || null,
    cover_image: t(b.cover_image) || null,
    total_copies: parseInt(b.total_copies),
    daily_price: Number(b.daily_price),
    condition: t(b.condition) || "Good",
  };
  if (!o.title || !o.author || !o.subject)
    throw new HttpError(400, "Title, author and subject are required");
  if (!Number.isInteger(o.total_copies) || o.total_copies < 0)
    throw new HttpError(400, "Copies must be 0 or more");
  if (!(o.daily_price >= 0)) throw new HttpError(400, "Invalid price");
  if (
    o.cover_image &&
    !/^\/uploads\/[^/?#]+$/.test(o.cover_image) &&
    !/^https?:\/\/[^ ]+$/.test(o.cover_image) &&
    !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(
      o.cover_image,
    )
  )
    throw new HttpError(400, "Invalid cover image");
  if (!["New", "Good", "Fair", "Worn"].includes(o.condition))
    throw new HttpError(400, "Invalid condition");
  return o;
};
const cols = [
  "title",
  "author",
  "description",
  "subject",
  "course_code",
  "cover_image",
  "total_copies",
  "daily_price",
  "condition",
];
app.post(
  "/api/books",
  requireAdmin,
  wrap(async (q, s) => {
    const o = bookBody(q.body);
    s.status(201).json(
      (
        await pool.query(
          `INSERT INTO books(${cols}) VALUES(${cols.map((_, i) => "$" + (i + 1))}) RETURNING *`,
          cols.map((c) => o[c]),
        )
      ).rows[0],
    );
  }),
);
app.put(
  "/api/books/:id",
  requireAdmin,
  wrap(async (q, s) => {
    const o = bookBody(q.body);
    const previous = await pool.query(
      "SELECT cover_image FROM books WHERE id=$1",
      [q.params.id],
    );
    if (!previous.rows[0]) throw new HttpError(404, "Book not found");
    const r = await pool.query(
      `UPDATE books SET ${cols.map((c, i) => `${c}=$${i + 1}`)} WHERE id=$${cols.length + 1} RETURNING *`,
      [...cols.map((c) => o[c]), q.params.id],
    );
    if (previous.rows[0].cover_image !== r.rows[0].cover_image)
      await removeCover(previous.rows[0].cover_image);
    s.json(r.rows[0]);
  }),
);
app.delete(
  "/api/books/:id",
  requireAdmin,
  wrap(async (q, s) => {
    const previous = await pool.query(
      "SELECT cover_image FROM books WHERE id=$1",
      [q.params.id],
    );
    const r = await pool.query("DELETE FROM books WHERE id=$1", [q.params.id]);
    if (!r.rowCount) throw new HttpError(404, "Book not found");
    if (previous.rows[0]) await removeCover(previous.rows[0].cover_image);
    s.status(204).end();
  }),
);

app.post(
  "/api/bookings",
  requireAuth,
  wrap(async (q, s) => {
    const {
      book_id,
      customer_name,
      phone_number,
      email,
      start_date,
      end_date,
    } = q.body;
    const name = (customer_name || "").trim(),
      phone = (phone_number || "").replace(/[\s-]/g, "");
    if (!name) throw new HttpError(400, "Name is required");
    if (!/^\+?\d{9,15}$/.test(phone))
      throw new HttpError(400, "Enter a valid phone number");
    if (email && !/^\S+@\S+\.\S+$/.test(email))
      throw new HttpError(400, "Invalid email");
    if (!isDate(start_date) || !isDate(end_date))
      throw new HttpError(400, "Invalid dates");
    if (start_date < today())
      throw new HttpError(400, "Start date cannot be in the past");
    if (end_date <= start_date)
      throw new HttpError(400, "Return date must be after start date");
    const ref =
      "BK-" +
      Date.now().toString(36).toUpperCase().slice(-5) +
      Math.random().toString(36).slice(2, 5).toUpperCase();
    const row = await withTx(async (c) => {
      const b = (
        await c.query("SELECT * FROM books WHERE id=$1 FOR UPDATE", [book_id])
      ).rows[0]; // row lock serialises concurrent reservations
      if (!b) throw new HttpError(404, "Book not found");
      if ((await used(c, b.id, start_date, end_date)) >= b.total_copies)
        throw new HttpError(409, "No copies available for the selected dates");
      const n = nDays(start_date, end_date);
      return (
        await c.query(
          `INSERT INTO bookings(booking_reference,book_id,customer_name,phone_number,email,start_date,end_date,daily_price_snapshot,total_price,user_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
          [
            ref,
            b.id,
            name,
            phone,
            email || null,
            start_date,
            end_date,
            b.daily_price,
            n * b.daily_price,
            q.user.id,
          ],
        )
      ).rows[0];
    });
    s.status(201).json(row);
  }),
);
app.get(
  "/api/bookings/mine",
  requireAuth,
  wrap(async (q, s) =>
    s.json(
      (
        await pool.query(
          `SELECT k.*,b.title,b.author FROM bookings k JOIN books b ON b.id=k.book_id WHERE k.user_id=$1 ORDER BY k.created_at DESC`,
          [q.user.id],
        )
      ).rows,
    ),
  ),
);
app.get(
  "/api/bookings/lookup",
  wrap(async (q, s) => {
    const r = await pool.query(
      `SELECT k.*,b.title,b.author FROM bookings k JOIN books b ON b.id=k.book_id WHERE k.booking_reference=$1 AND k.phone_number=$2`,
      [
        (q.query.ref || "").trim().toUpperCase(),
        (q.query.phone || "").replace(/[\s-]/g, ""),
      ],
    );
    r.rows[0]
      ? s.json(r.rows[0])
      : s
          .status(404)
          .json({
            error: "No booking matches that reference and phone number",
          });
  }),
);

app.use("/api/admin", requireAdmin); // everything under /api/admin needs an admin login
const multer = require("multer"),
  path = require("path"),
  fs = require("fs");
const UP = path.join(__dirname, "uploads");
fs.mkdirSync(UP, { recursive: true });
app.use("/uploads", express.static(UP));
const removeCover = async (url) => {
  if (!url) return;
  try {
    if (url.startsWith("/uploads/")) {
      const filename = url.slice("/uploads/".length);
      if (filename && path.basename(filename) === filename)
        await fs.promises.unlink(path.join(UP, filename)).catch((e) => {
          if (e.code !== "ENOENT") throw e;
        });
      return;
    }
    if (!supabase) return;
    const parsed = new URL(url);
    const base = new URL(supabaseUrl);
    const prefix = `/storage/v1/object/public/${coverBucket}/`;
    if (parsed.origin !== base.origin || !parsed.pathname.startsWith(prefix))
      return;
    const objectPath = decodeURIComponent(parsed.pathname.slice(prefix.length));
    const { error } = await supabase.storage.from(coverBucket).remove([objectPath]);
    if (error) throw error;
  } catch (e) {
    console.warn("Could not remove previous cover image:", e.message);
  }
};
const upload = multer({
  storage: supabase
    ? multer.memoryStorage()
    : multer.diskStorage({
    destination: UP,
    filename: (q, f, cb) =>
      cb(
        null,
        Date.now() +
          "-" +
          Math.random().toString(36).slice(2, 7) +
          path.extname(f.originalname).toLowerCase(),
      ),
      }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (q, f, cb) =>
    /^image\/(jpeg|png|webp)$/.test(f.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, "Use a JPG, PNG or WebP image")),
});
app.post(
  "/api/admin/upload",
  upload.single("cover"),
  wrap(async (q, s) => {
    if (!q.file) throw new HttpError(400, "No image received");
    if (!supabase) {
      s.status(201).json({ url: "/uploads/" + q.file.filename });
      return;
    }
    const filename =
      Date.now() +
      "-" +
      Math.random().toString(36).slice(2, 9) +
      path.extname(q.file.originalname).toLowerCase();
    const { error } = await supabase.storage
      .from(coverBucket)
      .upload(filename, q.file.buffer, {
        contentType: q.file.mimetype,
        cacheControl: "3600",
        upsert: false,
      });
    if (error) {
      console.error("Supabase cover upload failed:", error.message);
      throw new HttpError(502, "Cover upload failed");
    }
    const { data } = supabase.storage.from(coverBucket).getPublicUrl(filename);
    s.status(201).json({ url: data.publicUrl });
  }),
);
// ---- Admin (protected by requireAdmin above) ----
app.get(
  "/api/admin/bookings",
  wrap(async (q, s) =>
    s.json(
      (
        await pool.query(
          `SELECT k.*,b.title FROM bookings k JOIN books b ON b.id=k.book_id ORDER BY k.created_at DESC`,
        )
      ).rows,
    ),
  ),
);
app.get(
  "/api/admin/stats",
  wrap(async (q, s) => {
    const r = await pool.query(`SELECT
 (SELECT count(*) FROM books)::int total_books,(SELECT coalesce(sum(total_copies),0) FROM books)::int total_copies,
 (SELECT count(*) FROM bookings WHERE status='active')::int rented_copies,
 (SELECT count(*) FROM bookings WHERE status='pending')::int pending,
 (SELECT count(*) FROM bookings WHERE status='active')::int active,
 (SELECT coalesce(sum(total_price),0) FROM bookings WHERE status IN('active','returned'))::float revenue`);
    const x = r.rows[0];
    x.available_copies = x.total_copies - x.rented_copies;
    s.json(x);
  }),
);
const NEXT = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["active", "cancelled"],
  active: ["returned"],
};
app.patch(
  "/api/admin/bookings/:id/status",
  wrap(async (q, s) => {
    const to = q.body.status;
    s.json(
      await withTx(async (c) => {
        const k = (
          await c.query("SELECT * FROM bookings WHERE id=$1 FOR UPDATE", [
            q.params.id,
          ])
        ).rows[0];
        if (!k) throw new HttpError(404, "Booking not found");
        if (!(NEXT[k.status] || []).includes(to))
          throw new HttpError(409, `Cannot change ${k.status} to ${to}`);
        if (to === "confirmed") {
          const b = (
            await c.query("SELECT * FROM books WHERE id=$1 FOR UPDATE", [
              k.book_id,
            ])
          ).rows[0];
          if (
            (await used(c, k.book_id, k.start_date, k.end_date, k.id)) >=
            b.total_copies
          )
            throw new HttpError(409, "No free copy for these dates");
        }
        return (
          await c.query(
            "UPDATE bookings SET status=$1 WHERE id=$2 RETURNING *",
            [to, k.id],
          )
        ).rows[0];
      }),
    );
  }),
);

app.use((e, q, s, n) => {
  if (e.code === "LIMIT_FILE_SIZE")
    e = new HttpError(400, "Image must be under 3 MB");
  if (!e.status) console.error(e);
  s.status(e.status || 500).json({
    error: e.status ? e.message : "Server error",
  });
});
app.listen(process.env.PORT || 4000, () => {
  console.log("API running");
  ensureAdmin().catch((e) => console.error("ensureAdmin failed (run npm run db:init first?)", e.message));
});
