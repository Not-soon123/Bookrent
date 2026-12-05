import { useState, useEffect } from "react";
import { BookOpen, Menu, X, MessageCircle } from "lucide-react";
import { assetUrl } from "./api";
const HUES = [215, 160, 25, 280, 340, 190];
export const Cover = ({ book, className = "" }) =>
  book.cover_image ? (
    <img
      src={assetUrl(book.cover_image)}
      alt={book.title}
      className={`object-cover ${className}`}
    />
  ) : (
    <div
      className={`flex flex-col justify-between p-3 text-white ${className}`}
      style={{ background: `hsl(${HUES[book.id % 6]} 35% 32%)` }}
    >
      <span className="text-[10px] uppercase  opacity-70">
        {book.course_code || book.subject}
      </span>
      <span className="text-sm font-bold leading-tight">{book.title}</span>
      <BookOpen size={16} className="opacity-70" />
    </div>
  );
export const Badge = ({ book }) => {
  const a = book.available_copies,
    t = book.total_copies;
  const [txt, c] =
    t === 0
      ? ["Unavailable", "bg-slate-100 text-slate-600"]
      : a <= 0
        ? ["Currently rented", "bg-red-50 text-red-700"]
        : a < t
          ? ["Partially available", "bg-amber-50 text-amber-700"]
          : ["Available", "bg-emerald-50 text-emerald-700"];
  return (
    <span className={`rounded px-2.5 py-0.5 text-xs font-semibold ${c}`}>
      {txt} · {Math.max(a, 0)}/{t}
    </span>
  );
};
export const Condition = ({ c }) => {
  const n = { New: 4, Good: 3, Fair: 2, Worn: 1 }[c] || 3;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
      {[1, 2, 3, 4].map((i) => (
        <i
          key={i}
          className={`h-1.5 w-4 rounded ${i <= n ? "bg-navy" : "bg-slate-200"}`}
        />
      ))}
      {c}
    </span>
  );
};
export const Skeleton = ({ n = 6 }) => (
  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="h-72 animate-pulse rounded bg-slate-200/70" />
    ))}
  </div>
);
export const Empty = ({ text, children }) => (
  <div className="rounded border border-dashed border-slate-300 py-16 text-center">
    <BookOpen className="mx-auto mb-3 text-slate-300" size={44} />
    <p className="text-slate-500">{text}</p>
    {children}
  </div>
);
export const ErrorBox = ({ msg }) => (
  <div className="rounded bg-red-50 p-4 text-sm text-red-700">{msg}</div>
);
export function Toasts({ items }) {
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {items.map((t) => (
        <div
          key={t.id}
          className={`rounded px-4 py-2 text-sm text-white  ${t.err ? "bg-red-600" : "bg-navy"}`}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}
export function Navbar() {
  const [open, setOpen] = useState(false);
  const L = [
    ["#/", "Home"],
    ["#/books", "Browse Books"],
    ["#/how", "How It Works"],
    ["#/contact", "Contact"],
    ["#/lookup", "My Booking"],
  ];
  return (
    <header className="sticky top-0 z-40 border-b bg-white ">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <a href="#/" className="flex items-center gap-2 font-bold text-navy">
          CampusShelf
        </a>
        <nav className="hidden gap-6 text-sm font-medium md:flex">
          {L.map(([h, t]) => (
            <a key={h} href={h} className="hover:text-navy">
              {t}
            </a>
          ))}
          <a href="#/admin" className="text-slate-400">
            Admin
          </a>
        </nav>
        <button
          className="md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="menu"
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav
          className="flex flex-col gap-3 border-t px-4 py-3 md:hidden"
          onClick={() => setOpen(false)}
        >
          {L.map(([h, t]) => (
            <a key={h} href={h}>
              {t}
            </a>
          ))}
          <a href="#/admin">Admin</a>
        </nav>
      )}
    </header>
  );
}
export const WhatsApp = () => (
  <a
    href={`https://wa.me/${import.meta.env.VITE_WHATSAPP || ""}`}
    target="_blank"
    rel="noreferrer"
    className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded bg-emerald-600 px-3 py-2 text-sm text-white "
  >
    <MessageCircle size={16} />
    WhatsApp
  </a>
);
