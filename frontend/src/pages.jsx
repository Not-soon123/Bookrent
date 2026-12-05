import { useState, useEffect, useMemo } from "react";
import { Search, LayoutGrid, List, Check, ArrowRight } from "lucide-react";
import { api, etb, todayStr, addDays, daysBetween } from "./api";
import { Cover, Badge, Condition, Skeleton, Empty, ErrorBox } from "./ui";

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

export const BookCard = ({ b, list }) => (
  <a
    href={`#/books/${b.id}`}
    className={`group overflow-hidden rounded bg-white  border transition hover:-translate-y-1 hover: ${list ? "flex" : ""}`}
  >
    <Cover book={b} className={list ? "h-40 w-28 shrink-0" : "h-44 w-full"} />
    <div className="space-y-1.5 p-4">
      <Badge book={b} />
      <h3 className="font-semibold text-navy">{b.title}</h3>
      <p className="text-xs text-slate-500">
        {b.author} · {b.course_code || b.subject}
      </p>
      <div className="flex items-center justify-between pt-1">
        <b>
          {etb(b.daily_price)}
          <span className="text-xs font-normal text-slate-500"> /day</span>
        </b>
        <span className="text-xs font-semibold text-navy group-hover:underline">
          View Details
        </span>
      </div>
    </div>
  </a>
);

export function Home() {
  const { data, loading, error } = useFetch("/books");
  const [q, setQ] = useState("");
  return (
    <div>
      <section className="border-b bg-white">
        <div className="mx-auto max-w-4xl px-4 py-14">
          <h1 className="text-3xl font-bold text-navy md:text-4xl">
            Your Next Study Book Is Just a Reservation Away.
          </h1>
          <p className="mt-3 max-w-xl text-slate-600">
            Rent university textbooks by the day. Choose your dates, reserve,
            pick up, and return.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              location.hash = `#/books?q=${encodeURIComponent(q)}`;
            }}
            className="mt-6 flex max-w-xl gap-2"
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Title, author, course or department"
              className="input"
            />
            <button className="btn whitespace-nowrap">Explore Books</button>
          </form>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="mb-6 text-2xl font-bold text-navy">Available Books</h2>
        {loading ? (
          <Skeleton n={3} />
        ) : error ? (
          <ErrorBox msg={error} />
        ) : data.length === 0 ? (
          <Empty text="No books yet." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.slice(0, 6).map((b) => (
              <BookCard key={b.id} b={b} />
            ))}
          </div>
        )}
      </section>
      <How />
      <Contact />
    </div>
  );
}

export const How = () => (
  <section id="how" className="bg-white py-14">
    <div className="mx-auto max-w-6xl px-4">
      <h2 className="mb-8 text-2xl font-bold text-navy">How It Works</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          "Browse available books",
          "Select your rental dates",
          "Reserve your textbook",
          "Pick up and start studying",
        ].map((t, i) => (
          <div key={t} className="rounded bg-stone-50 p-5">
            <span className="mb-3 flex h-8 w-8 items-center justify-center rounded bg-navy text-sm font-bold text-white">
              {i + 1}
            </span>
            <p className="font-medium">{t}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);
export const Contact = () => (
  <footer className="bg-navy py-10 text-sm text-blue-100">
    <div className="mx-auto max-w-6xl px-4">
      <h3 className="mb-2 font-semibold text-white">Contact</h3>
      <p>
        Reach us on WhatsApp or pick up books on campus. Update this section
        with your real phone, email and pickup point.
      </p>
      <p className="mt-6 text-xs opacity-60">
        © CampusShelf – textbook rentals, not sales.
      </p>
    </div>
  </footer>
);

export function Catalog() {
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
      <h1 className="mb-6 text-3xl font-bold text-navy">Browse Books</h1>
      <div className="mb-6 flex flex-wrap gap-3">
        <input
          className="input max-w-xs"
          placeholder="Search title, author, course…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="input max-w-[11rem]"
          value={subj}
          onChange={(e) => setSubj(e.target.value)}
        >
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="input max-w-[11rem]"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="new">Newest</option>
          <option value="lo">Price: low to high</option>
          <option value="hi">Price: high to low</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={avail}
            onChange={(e) => setAvail(e.target.checked)}
          />
          Available only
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
        <Empty text="No books match your search." />
      ) : (
        <div
          className={
            list ? "space-y-3" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          {rows.map((b) => (
            <BookCard key={b.id} b={b} list={list} />
          ))}
        </div>
      )}
    </div>
  );
}

export function Detail({ id, toast, onBooked }) {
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
  const [f, setF] = useState({ name: "", phone: "", email: "" }),
    [busy, setBusy] = useState(false);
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
      ? "Start date is in the past"
      : end <= start
        ? "Return date must be after start date"
        : !can
          ? "Unavailable for selected dates"
          : "";
  const submit = async (e) => {
    e.preventDefault();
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
      <Cover book={b} className="h-80 w-full rounded " />
      <div>
        <Badge book={b} />
        <h1 className="mt-2 text-3xl font-bold text-navy">{b.title}</h1>
        <p className="text-slate-500">{b.author}</p>
        <p className="mt-3 text-sm">{b.description}</p>
        <p className="mt-2 text-sm text-slate-500">
          {b.subject}
          {b.course_code && ` · ${b.course_code}`}
        </p>
        <div className="mt-2">
          <Condition c={b.condition} />
        </div>
        <form
          onSubmit={submit}
          className="mt-6 space-y-3 rounded bg-white p-5 border"
        >
          <p className="font-semibold">{etb(b.daily_price)} per day</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs">
              Start
              <input
                type="date"
                className="input"
                min={todayStr()}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label className="text-xs">
              Return
              <input
                type="date"
                className="input"
                min={addDays(start, 1)}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
            <label className="text-xs">
              Days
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
              {n} day{n === 1 ? "" : "s"} × {etb(b.daily_price)}
            </span>
            <b className="text-lg text-navy">{etb(n * b.daily_price)}</b>
          </div>
          {err && <p className="text-sm text-red-600">{err}</p>}
          <input
            className="input"
            required
            placeholder="Full name"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className="input"
              required
              placeholder="Phone (e.g. 0911223344)"
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
            />
            <input
              className="input"
              type="email"
              placeholder="Email (optional)"
              value={f.email}
              onChange={(e) => setF({ ...f, email: e.target.value })}
            />
          </div>
          <button className="btn w-full" disabled={!can || busy}>
            {busy ? "Reserving…" : "Reserve This Book"}
          </button>
          <p className="text-xs text-slate-500">
            Your reservation stays pending until the owner approves it. No
            payment online.
          </p>
        </form>
      </div>
    </div>
  );
}

export const Success = ({ k, book }) =>
  !k ? (
    <Empty text="No booking to show." />
  ) : (
    <div className="mx-auto max-w-lg px-4 py-14 text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded bg-emerald-100 text-emerald-600">
        <Check />
      </span>
      <h1 className="text-2xl font-bold text-navy">Reservation received</h1>
      <p className="mt-1 text-slate-500">
        Status: <b className="text-orange-500">Pending approval</b>
      </p>
      <div className="my-6 rounded bg-white p-5 text-left text-sm border">
        <p className="text-center text-2xl font-mono font-bold  text-navy">
          {k.booking_reference}
        </p>
        {[
          ["Book", book?.title || k.title],
          ["Dates", `${k.start_date} → ${k.end_date}`],
          ["Total", etb(k.total_price)],
        ].map(([a, b]) => (
          <p key={a} className="mt-2 flex justify-between">
            <span className="text-slate-500">{a}</span>
            <b>{b}</b>
          </p>
        ))}
      </div>
      <p className="mb-4 text-sm text-slate-500">
        Save your reference and phone number to look up this booking later.
      </p>
      <a className="btn" href="#/lookup">
        Look up a booking
      </a>
    </div>
  );

export function Lookup() {
  const [ref, setRef] = useState(""),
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
      <h1 className="mb-4 text-2xl font-bold text-navy">Find your booking</h1>
      <form onSubmit={go} className="space-y-3">
        <input
          className="input"
          required
          placeholder="Booking reference"
          value={ref}
          onChange={(e) => setRef(e.target.value)}
        />
        <input
          className="input"
          required
          placeholder="Phone number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <button className="btn w-full">Look up</button>
      </form>
      {err && (
        <div className="mt-4">
          <ErrorBox msg={err} />
        </div>
      )}
      {r && (
        <div className="mt-4 rounded bg-white p-5 text-sm border">
          <b>{r.title}</b>
          <p>
            {r.start_date} → {r.end_date} · {etb(r.total_price)}
          </p>
          <p className="mt-1 capitalize">
            Status: <b>{r.status}</b>
          </p>
        </div>
      )}
    </div>
  );
}
