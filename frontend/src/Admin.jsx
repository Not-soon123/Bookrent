import { useState, useEffect, useCallback, useRef } from "react";
import { api, etb, assetUrl, uploadCover } from "./api";
import { ErrorBox, Empty } from "./ui";
const blank = {
  title: "",
  author: "",
  description: "",
  subject: "",
  course_code: "",
  cover_image: "",
  total_copies: 1,
  daily_price: 30,
  condition: "Good",
};
const NEXT = {
  pending: [
    ["confirmed", "Confirm"],
    ["cancelled", "Reject"],
  ],
  confirmed: [
    ["active", "Mark rented"],
    ["cancelled", "Cancel"],
  ],
  active: [["returned", "Mark returned"]],
};
const COLOR = {
  pending: "bg-orange-50 text-orange-600",
  confirmed: "bg-blue-50 text-blue-700",
  active: "bg-emerald-50 text-emerald-700",
  returned: "bg-slate-100 text-slate-600",
  cancelled: "bg-red-50 text-red-700",
};

export default function Admin({ toast }) {
  const [tab, setTab] = useState("bookings"),
    [stats, setStats] = useState(),
    [books, setBooks] = useState([]),
    [bk, setBk] = useState([]),
    [form, setForm] = useState(null),
    [uploadingCover, setUploadingCover] = useState(false),
    [err, setErr] = useState("");
  const fileInput = useRef(null),
    cameraInput = useRef(null);
  const load = useCallback(async () => {
    try {
      const [s, b, k] = await Promise.all([
        api("/admin/stats"),
        api("/books"),
        api("/admin/bookings"),
      ]);
      setStats(s);
      setBooks(b);
      setBk(k);
    } catch (e) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const act = async (fn, ok) => {
    try {
      await fn();
      toast(ok);
      load();
    } catch (e) {
      toast(e.message, true);
    }
  };
  const save = (e) => {
    e.preventDefault();
    act(async () => {
      await api(form.id ? `/books/${form.id}` : "/books", {
        method: form.id ? "PUT" : "POST",
        body: form,
      });
      setForm(null);
    }, "Book saved");
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const handleCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    try {
      const cover_image = await uploadCover(file);
      setForm((current) => (current ? { ...current, cover_image } : current));
    } catch (x) {
      toast(x.message, true);
    } finally {
      setUploadingCover(false);
    }
  };
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-4 rounded bg-amber-50 px-4 py-2 text-xs text-amber-800">
        Demo mode: no login yet. Do not deploy publicly before adding
        authentication.
      </div>
      {err && <ErrorBox msg={err} />}
      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-6">
          {[
            ["Books", stats.total_books],
            ["Available copies", stats.available_copies],
            ["Rented copies", stats.rented_copies],
            ["Pending", stats.pending],
            ["Active rentals", stats.active],
            ["Revenue", etb(stats.revenue)],
          ].map(([a, b]) => (
            <div key={a} className="rounded bg-white p-4 border">
              <p className="text-xs text-slate-500">{a}</p>
              <p className="text-xl font-bold text-navy">{b}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mb-4 flex gap-2">
        {["bookings", "books"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded px-4 py-1.5 text-sm font-semibold capitalize ${tab === t ? "bg-navy text-white" : "bg-white"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "bookings" ? (
        bk.length === 0 ? (
          <Empty text="No reservations yet." />
        ) : (
          <div className="overflow-x-auto rounded bg-white border">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  {[
                    "Ref",
                    "Book",
                    "Customer",
                    "Dates",
                    "Total",
                    "Status",
                    "",
                  ].map((h) => (
                    <th key={h} className="p-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bk.map((k) => (
                  <tr key={k.id} className="border-t">
                    <td className="p-3 font-mono">{k.booking_reference}</td>
                    <td className="p-3">{k.title}</td>
                    <td className="p-3">
                      {k.customer_name}
                      <br />
                      <span className="text-xs text-slate-500">
                        {k.phone_number}
                      </span>
                    </td>
                    <td className="p-3">
                      {k.start_date} → {k.end_date}
                    </td>
                    <td className="p-3">{etb(k.total_price)}</td>
                    <td className="p-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold capitalize ${COLOR[k.status]}`}
                      >
                        {k.status}
                      </span>
                    </td>
                    <td className="flex gap-1 p-3">
                      {(NEXT[k.status] || []).map(([s, l]) => (
                        <button
                          key={s}
                          className="btn2"
                          onClick={() =>
                            act(
                              () =>
                                api(`/admin/bookings/${k.id}/status`, {
                                  method: "PATCH",
                                  body: { status: s },
                                }),
                              `Booking ${s}`,
                            )
                          }
                        >
                          {l}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div>
          <button className="btn mb-3" onClick={() => setForm(blank)}>
            Add book
          </button>
          {form && (
            <form
              onSubmit={save}
              className="mb-4 grid gap-3 rounded bg-white p-4 border sm:grid-cols-2"
            >
              {[
                ["title", "Title"],
                ["author", "Author"],
                ["subject", "Subject"],
                ["course_code", "Course code"],
                ["description", "Description"],
              ].map(([k, l]) => (
                <input
                  key={k}
                  className="input"
                  required={["title", "author", "subject"].includes(k)}
                  placeholder={l}
                  value={form[k] || ""}
                  onChange={set(k)}
                />
              ))}
              <div className="sm:col-span-2 flex items-center gap-3">
                {form.cover_image ? (
                  <img
                    src={assetUrl(form.cover_image)}
                    alt=""
                    className="h-24 w-16 border object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-16 items-center justify-center border text-[10px] text-slate-400">
                    No cover
                  </div>
                )}
                <div className="space-y-2">
                  <p className="text-sm text-slate-600">
                    Book cover (JPG, PNG or WebP, max 3 MB)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn2"
                      disabled={uploadingCover}
                      onClick={() => fileInput.current?.click()}
                    >
                      Choose photo
                    </button>
                    <button
                      type="button"
                      className="btn2"
                      disabled={uploadingCover}
                      onClick={() => cameraInput.current?.click()}
                    >
                      Take photo
                    </button>
                    {form.cover_image && (
                      <button
                        type="button"
                        className="btn2 text-red-600"
                        disabled={uploadingCover}
                        onClick={() => setForm({ ...form, cover_image: "" })}
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                  {uploadingCover && (
                    <p className="text-xs text-slate-500">Uploading photo...</p>
                  )}
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleCover}
                  />
                  <input
                    ref={cameraInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    className="hidden"
                    onChange={handleCover}
                  />
                </div>
              </div>
              <input
                className="input"
                type="number"
                min="0"
                placeholder="Copies"
                value={form.total_copies}
                onChange={set("total_copies")}
              />
              <input
                className="input"
                type="number"
                min="0"
                step="0.5"
                placeholder="Daily price (ETB)"
                value={form.daily_price}
                onChange={set("daily_price")}
              />
              <select
                className="input"
                value={form.condition}
                onChange={set("condition")}
              >
                {["New", "Good", "Fair", "Worn"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <button className="btn" disabled={uploadingCover}>
                  Save
                </button>
                <button
                  type="button"
                  className="btn2"
                  onClick={() => setForm(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          <div className="overflow-x-auto rounded bg-white border">
            <table className="w-full text-left text-sm">
              <tbody>
                {books.map((b) => (
                  <tr key={b.id} className="border-t first:border-0">
                    <td className="p-3 font-medium">{b.title}</td>
                    <td className="p-3">{etb(b.daily_price)}/day</td>
                    <td className="p-3">
                      {b.available_copies}/{b.total_copies} free today
                    </td>
                    <td className="p-3">{b.condition}</td>
                    <td className="flex gap-1 p-3">
                      <button className="btn2" onClick={() => setForm(b)}>
                        Edit
                      </button>
                      <button
                        className="btn2 text-red-600"
                        onClick={() =>
                          confirm("Delete this book and its bookings?") &&
                          act(
                            () => api(`/books/${b.id}`, { method: "DELETE" }),
                            "Book deleted",
                          )
                        }
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
