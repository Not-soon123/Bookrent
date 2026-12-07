import { useState, useEffect, useMemo } from "react";
import { Search, LayoutGrid, List, Check, ArrowRight } from "lucide-react";
import { api, BRAND, etb, todayStr, addDays, daysBetween } from "./api";
import { Cover, Badge, Condition, Skeleton, Empty, ErrorBox, HUES } from "./ui";
import { useAuth } from "./auth";
import { useLanguage } from "./language";

function useFetch(path) {
  const [s, set] = useState({ loading: true });
  useEffect(() => {
    let on = true;
    set({ loading: true });
    api(path)
      .then((d) => on && set({ data: d }))
      .catch((e) => on && set({ error: e.message }));
    return () => {
      on = false;
    };
  }, [path]);
  return s;
}

export const BookCard = ({ b, list, className = "" }) => {
  const { t } = useLanguage();
  return (
    <a
    href={`#/books/${b.id}`}
    className={`group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-pop ${list ? "flex" : ""} ${className}`}
  >
    <div className={`overflow-hidden ${list ? "w-28 shrink-0" : ""}`}>
      <Cover
        book={b}
        className={`${list ? "h-full min-h-[10rem] w-full" : "h-48 w-full"} transition duration-300 group-hover:scale-[1.03]`}
      />
    </div>
    <div className="flex-1 space-y-2 p-5">
      <Badge book={b} />
      <h3 className="text-lg font-semibold leading-snug text-ink">{b.title}</h3>
      <p className="text-sm text-slate-600">
        {b.author} · {b.subject}
        {b.course_code && ` · ${b.course_code}`}
      </p>
      <div className="flex items-center justify-between pt-1">
        <b className="text-lg text-navy">
          {etb(b.daily_price)}
          <span className="text-sm font-normal text-slate-600"> /{t("day")}</span>
        </b>
        <span className="text-sm font-semibold text-navy group-hover:underline">{t("View details")}</span>
      </div>
    </div>
    </a>
  );
};

const Shelf = ({ books }) => (
  <div
    className="shelf-scroll flex w-full min-w-0 snap-x snap-mandatory items-end gap-2 overflow-x-auto overscroll-x-contain border-b-[6px] border-gold px-1 pb-1 md:justify-center md:overflow-visible"
    role="region"
    aria-label="Book shelf; scroll horizontally to browse"
    tabIndex={0}
  >
    {books.slice(0, 6).map((b, i) => {
      const h = 150 + ((i * 37) % 80);
      return (
        <a
          key={b.id}
          href={`#/books/${b.id}`}
          aria-label={b.title}
          title={b.title}
          className="shelf-book flex w-12 shrink-0 snap-start justify-center rounded-t-md px-1 py-4 text-xs font-semibold text-white shadow-card transition duration-200 hover:-translate-y-2"
          style={{ "--shelf-book-height": `${h}px`, background: `hsl(${HUES[b.id % 6]} 45% 28%)`, writingMode: "vertical-rl" }}
        >
          <span className="overflow-hidden text-ellipsis whitespace-nowrap" style={{ maxHeight: "calc(100% - 32px)" }}>
            {b.title}
          </span>
        </a>
      );
    })}
  </div>
);

export function Home() {
  const { t } = useLanguage();
  const { data, loading, error } = useFetch("/books");
  const [q, setQ] = useState("");
  return (
    <div>
      <section className="relative isolate overflow-hidden border-b border-slate-200">
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(247,245,239,.98) 0%, rgba(247,245,239,.94) 44%, rgba(23,59,104,.58) 100%), linear-gradient(rgba(23,59,104,.18), rgba(23,59,104,.18)), url('/bookshelf-background.svg')",
          }}
        />
        <div className="relative z-10 mx-auto grid max-w-6xl items-end gap-10 px-4 pt-12 md:grid-cols-[1.15fr_1fr] md:pt-16">
          <div className="pb-12 md:pb-16">
            <h1 className="text-4xl font-bold text-navy md:text-5xl">
              {t("Your next favorite read is ready to rent.")}
            </h1>
            <p className="mt-4 max-w-lg text-lg text-slate-600">
              {t("I rent books from my collection, including Amharic and English fiction, psychology, and more. Choose your dates, reserve a book, and arrange pickup.")}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                location.hash = `#/books?q=${encodeURIComponent(q)}`;
              }}
              className="mt-7 flex max-w-lg gap-2"
            >
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("Search by title, author, category, or language")}
                aria-label={t("Search books")}
                className="input"
              />
              <button className="btn whitespace-nowrap px-6">{t("Search")}</button>
            </form>
          </div>
          {data && <Shelf books={data} />}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-3xl font-bold text-navy">{t("Available books")}</h2>
          <a href="#/books" className="text-sm font-semibold text-navy hover:underline">{t("View all")}</a>
        </div>
        {loading ? (
          <Skeleton n={3} />
        ) : error ? (
          <ErrorBox msg={error} />
        ) : data.length === 0 ? (
          <Empty text={t("No books yet.")} />
        ) : (
          <div
            className="shelf-scroll flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-3 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3"
            role="region"
            aria-label="Available books; swipe horizontally to browse"
          >
            {data.slice(0, 6).map((b) => (
              <BookCard
                key={b.id}
                b={b}
                className="w-[min(84vw,20rem)] shrink-0 snap-start sm:w-auto sm:shrink"
              />
            ))}
          </div>
        )}
      </section>
      <How />
      <Contact />
    </div>
  );
}

export const How = () => {
  const { t } = useLanguage();
  return (
    <section id="how" className="bg-white py-14">
    <div className="mx-auto max-w-6xl px-4">
      <h2 className="mb-8 text-2xl font-bold text-navy">{t("How It Works")}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          t("Browse available books"),
          t("Select your rental dates"),
          t("Reserve the books you want"),
          t("Arrange pickup and enjoy reading"),
        ].map((t, i) => (
          <div key={t} className="rounded-xl border border-gold/20 bg-white/90 p-5 shadow-card">
            <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-gold text-sm font-bold text-navy">
              {i + 1}
            </span>
            <p className="font-medium">{t}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
  );
};
export const Contact = () => {
  const { t } = useLanguage();
  return (
    <footer className="bg-navy py-10 text-sm text-white/80">
    <div className="mx-auto max-w-6xl px-4">
      <h3 className="mb-2 font-semibold text-white">{t("Contact")}</h3>
      <p>
        {t("Message me on Telegram to ask about a book, arrange pickup, or get help with a rental.")}
      </p>
      <p className="mt-6 text-xs opacity-60">
        © {BRAND} · {t("Book rentals, not sales.")}
      </p>
    </div>
  </footer>
  );
};

export function Catalog() {
  const { t } = useLanguage();
  const { data, loading, error } = useFetch("/books");
  const init = new URLSearchParams(location.hash.split("?")[1] || "");
  const [q, setQ] = useState(init.get("q") || ""),
    [subj, setSubj] = useState(""),
    [avail, setAvail] = useState(false),
    [sort, setSort] = useState("new"),
    [list, setList] = useState(false);
  const subjects = useMemo(
    () => [...new Set((data || []).map((b) => b.subject))],
    [data],
  );
  const rows = useMemo(() => {
    if (!data) return [];
    const t = q.toLowerCase();
    return data
      .filter(
        (b) =>
          (!t ||
            [b.title, b.author, b.course_code, b.subject].some((x) =>
              (x || "").toLowerCase().includes(t),
            )) &&
          (!subj || b.subject === subj) &&
          (!avail || b.available_copies > 0),
      )
      .sort((a, b) =>
        sort === "lo"
          ? a.daily_price - b.daily_price
          : sort === "hi"
            ? b.daily_price - a.daily_price
            : new Date(b.created_at) - new Date(a.created_at),
      );
  }, [data, q, subj, avail, sort]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-navy">{t("Browse Books")}</h1>
      <div className="mb-6 flex flex-wrap gap-3">
        <input
          className="input max-w-xs"
          placeholder={t("Search title, author, category, or language…")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="input max-w-[11rem]"
          value={subj}
          onChange={(e) => setSubj(e.target.value)}
        >
          <option value="">{t("All categories")}</option>
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="input max-w-[11rem]"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="new">{t("Newest")}</option>
          <option value="lo">{t("Price: low to high")}</option>
          <option value="hi">{t("Price: high to low")}</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={avail}
            onChange={(e) => setAvail(e.target.checked)}
          />
          {t("Available only")}
        </label>
        <div className="ml-auto flex gap-1">
          <button className="btn2" onClick={() => setList(false)}>
            <LayoutGrid size={14} />
          </button>
          <button className="btn2" onClick={() => setList(true)}>
            <List size={14} />
          </button>
        </div>
      </div>
      {loading ? (
        <Skeleton />
      ) : error ? (
        <ErrorBox msg={error} />
      ) : rows.length === 0 ? (
        <Empty text={t("No books match your search.")} />
      ) : (
        <div
          className={
            list
              ? "space-y-3"
              : "shelf-scroll flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-3 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-3"
          }
          role={!list ? "region" : undefined}
          aria-label={!list ? "Book catalog; swipe horizontally to browse" : undefined}
        >
            {rows.map((b) => (
              <BookCard
                key={b.id}
                b={b}
                list={list}
                className={
                  list ? "" : "w-[min(84vw,20rem)] shrink-0 snap-start sm:w-auto sm:shrink"
                }
              />
            ))}
        </div>
      )}
    </div>
  );
}

export function Detail({ id, toast, onBooked }) {
  const { t } = useLanguage();
  const [start, setStart] = useState(todayStr()),
    [end, setEnd] = useState(addDays(todayStr(), 5));
  const valid = start >= todayStr() && end > start;
  const {
    data: b,
    loading,
    error,
  } = useFetch(
    `/books/${id}?start=${valid ? start : todayStr()}&end=${valid ? end : addDays(todayStr(), 1)}`,
  );
  const { user } = useAuth();
  const [f, setF] = useState({ name: "", phone: "", email: "" }),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user)
      setF((p) => ({ name: p.name || user.name, phone: p.phone || user.phone || "", email: p.email || user.email }));
  }, [user]);
  if (loading && !b)
    return (
      <div className="mx-auto max-w-5xl p-10">
        <Skeleton n={1} />
      </div>
    );
  if (error)
    return (
      <div className="mx-auto max-w-5xl p-10">
        <ErrorBox msg={error} />
      </div>
    );
  const n = valid ? daysBetween(start, end) : 0,
    can = valid && b.available_copies > 0;
  const err =
    start < todayStr()
      ? t("Start date is in the past")
      : end <= start
        ? t("Return date must be after start date")
        : !can
          ? t("Unavailable for selected dates")
          : "";
  const submit = async (e) => {
    e.preventDefault();
    if (!user) {
      location.hash = "#/login?next=" + encodeURIComponent(location.hash);
      return;
    }
    setBusy(true);
    try {
      onBooked(
        await api("/bookings", {
          method: "POST",
          body: {
            book_id: b.id,
            customer_name: f.name,
            phone_number: f.phone,
            email: f.email,
            start_date: start,
            end_date: end,
          },
        }),
        b,
      );
    } catch (x) {
      toast(x.message, true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-[260px_1fr]">
      <Cover book={b} className="h-80 w-full rounded-2xl shadow-pop" />
      <div>
        <Badge book={b} />
        <h1 className="mt-2 text-3xl font-bold text-navy">{b.title}</h1>
        <p className="text-slate-600">{b.author}</p>
        <p className="mt-3 text-sm">{b.description}</p>
        <p className="mt-2 text-sm text-slate-600">
          {b.subject}
          {b.course_code && ` · ${b.course_code}`}
        </p>
        <div className="mt-2">
          <Condition c={b.condition} />
        </div>
        <form
          onSubmit={submit}
          className="mt-6 space-y-3 rounded-xl bg-white p-5 border shadow-card"
        >
          <p className="font-semibold">{etb(b.daily_price)} {t("per day")}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs">
              {t("Start")}
              <input
                type="date"
                className="input"
                min={todayStr()}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label className="text-xs">
              {t("Return")}
              <input
                type="date"
                className="input"
                min={addDays(start, 1)}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
            <label className="text-xs">
              {t("Days")}
              <input
                type="number"
                min="1"
                className="input"
                value={n || ""}
                onChange={(e) =>
                  setEnd(addDays(start, Math.max(1, +e.target.value || 1)))
                }
              />
            </label>
          </div>
          <div className="flex items-center justify-between rounded bg-slate-100 px-4 py-3">
            <span className="text-sm">
              {n} {t(n === 1 ? "day" : "days")} × {etb(b.daily_price)}
            </span>
            <b className="text-lg text-navy">{etb(n * b.daily_price)}</b>
          </div>
          {err && <p className="text-sm text-red-600">{err}</p>}
          {!user && (
            <p className="rounded-lg bg-sky-soft px-4 py-3 text-sm text-navy">
              {t("You need an account to reserve a book.")}{" "}
              <a className="font-semibold underline" href={"#/login?next=" + encodeURIComponent(location.hash)}>{t("Sign in")}</a>{" "}{t("or")}{" "}
              <a className="font-semibold underline" href={"#/register?next=" + encodeURIComponent(location.hash)}>{t("create one")}</a>.
            </p>
          )}
          <input
            className="input"
            required
            placeholder={t("Full name")}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className="input"
              required
              placeholder={t("Phone (e.g. 0911223344)")}
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
            <input
              className="input"
              type="email"
              placeholder={t("Email (optional)")}
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
            />
          </div>
          <button className="btn w-full" disabled={!can || busy}>
            {busy ? t("Reserving…") : user ? t("Reserve this book") : t("Sign in to reserve")}
          </button>
          <p className="text-xs text-slate-600">
            {t("Your reservation stays pending until the owner approves it. No payment online.")}
          </p>
        </form>
      </div>
    </div>
  );
}

export const Success = ({ k, book }) => {
  const { t } = useLanguage();
  return !k ? (
    <Empty text={t("No booking to show.")} />
  ) : (
    <div className="mx-auto max-w-lg px-4 py-14 text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded bg-emerald-100 text-emerald-600">
        <Check />
      </span>
      <h1 className="text-2xl font-bold text-navy">{t("Reservation received")}</h1>
      <p className="mt-1 text-slate-600">
        {t("Status:")} <b className="text-orange-500">{t("Pending approval")}</b>
      </p>
      <div className="my-6 rounded-xl bg-white p-5 text-left text-sm border shadow-card">
        <p className="text-center text-2xl font-mono font-bold  text-navy">
          {k.booking_reference}
        </p>
        {[
          [t("Book"), book?.title || k.title],
          [t("Dates"), `${k.start_date} → ${k.end_date}`],
          [t("Total"), etb(k.total_price)],
        ].map(([a, b]) => (
          <p key={a} className="mt-2 flex justify-between">
            <span className="text-slate-600">{a}</span>
            <b>{b}</b>
          </p>
        ))}
      </div>
      <p className="mb-4 text-sm text-slate-600">
        {t("Save your reference and phone number to look up this booking later.")}
      </p>
      <a
        className="btn"
        href={`#/lookup?ref=${encodeURIComponent(k.booking_reference)}`}
      >
        {t("Look up a booking")}
      </a>
    </div>
  );
};

export function Lookup() {
  const { t } = useLanguage();
  const search = new URLSearchParams(location.hash.split("?")[1] || "");
  const [ref, setRef] = useState(
      () => search.get("ref") || localStorage.getItem("lastBookingReference") || "",
    ),
    [phone, setPhone] = useState(""),
    [r, setR] = useState(),
    [err, setErr] = useState("");
  const go = async (e) => {
    e.preventDefault();
    setErr("");
    setR();
    try {
      setR(
        await api(
          `/bookings/lookup?ref=${encodeURIComponent(ref)}&phone=${encodeURIComponent(phone)}`,
        ),
      );
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-4 text-2xl font-bold text-navy">{t("Find your booking")}</h1>
      <p className="mb-4 text-sm text-slate-600">
        {t(ref
          ? "Your latest booking reference is filled in. Enter the phone number used for that booking."
          : "After you make a reservation, its reference will be filled in here. Enter the phone number used for that booking.")}
      </p>
      <form onSubmit={go} className="space-y-3">
        <input
          className="input"
          required
          placeholder={t("Booking reference")}
          value={ref}
          onChange={(e) => setRef(e.target.value)}
        />
        <input
          className="input"
          required
          placeholder={t("Phone number")}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <button className="btn w-full">{t("Look up")}</button>
      </form>
      {err && (
        <div className="mt-4">
          <ErrorBox msg={err} />
        </div>
      )}
      {r && (
        <div className="mt-4 rounded-xl bg-white p-5 text-sm border shadow-card">
          <b>{r.title}</b>
          <p>
            {r.start_date} → {r.end_date} · {etb(r.total_price)}
          </p>
          <p className="mt-1 capitalize">
            {t("Status:")} <b>{t(r.status)}</b>
          </p>
        </div>
      )}
    </div>
  );
}
