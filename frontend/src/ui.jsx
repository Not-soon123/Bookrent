import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { BookOpen, Menu, X, Send, ChevronDown } from "lucide-react";
import { useAuth } from "./auth";
import { assetUrl, BRAND } from "./api";
import { useLanguage } from "./language";
export const HUES = [215, 42, 225, 38, 205, 48];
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
      <span className="text-[10px] uppercase opacity-70">{book.subject}</span>
      <span className="text-sm font-bold leading-tight">{book.title}</span>
      <BookOpen size={16} className="opacity-70" />
    </div>
  );
export const Badge = ({ book }) => {
  const { t: translate } = useLanguage();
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
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c}`}>
      {translate(txt)} · {Math.max(a, 0)}/{t}
    </span>
  );
};
export const Condition = ({ c }) => {
  const { t } = useLanguage();
  const n = { New: 4, Good: 3, Fair: 2, Worn: 1 }[c] || 3;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
      {[1, 2, 3, 4].map((i) => (
        <i
          key={i}
          className={`h-1.5 w-4 rounded ${i <= n ? "bg-navy" : "bg-slate-200"}`}
        />
      ))}
      {t(c)}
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
    <p className="text-slate-600">{text}</p>
    {children}
  </div>
);
export const ErrorBox = ({ msg }) => (
  <div className="rounded-lg border border-red-100 bg-red-50 p-4 text-sm text-red-700">{msg}</div>
);
export function Toasts({ items }) {
  const { t: translate } = useLanguage();
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2" role="status" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          className={`animate-toast rounded-xl px-4 py-3 text-sm font-medium text-white shadow-pop ${t.err ? "bg-red-600" : "bg-navy"}`}
        >
          {translate(t.msg)}
        </div>
      ))}
    </div>
  );
}

const LINKS = [
  ["#/", "Home"],
  ["#/books", "Browse Books"],
  ["#/how", "How It Works"],
  ["#/contact", "Contact"],
  ["#/lookup", "Find Booking"],
];

export function Navbar({ path }) {
  const { user, logout } = useAuth();
  const { language, setLanguage, t: translate } = useLanguage();
  const [open, setOpen] = useState(false),
    [menu, setMenu] = useState(false),
    [scrolled, setScrolled] = useState(false),
    [pill, setPill] = useState(null);
  const nav = useRef(null),
    box = useRef(null);
  const active = path.startsWith("#/books") ? "#/books" : LINKS.find(([h]) => h === path)?.[0];

  useEffect(() => {
    const f = () => setScrolled(scrollY > 8);
    f();
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [path]);
  useEffect(() => {
    if (!menu) return;
    const f = (e) => !box.current?.contains(e.target) && setMenu(false);
    document.addEventListener("pointerdown", f);
    return () => document.removeEventListener("pointerdown", f);
  }, [menu]);
  // sliding highlight behind the active link
  useLayoutEffect(() => {
    const measure = () => {
      const el = nav.current?.querySelector('[data-active="true"]');
      setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => removeEventListener("resize", measure);
  }, [active]);

  const link = (h) =>
    `relative z-10 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${active === h ? "text-navy" : "text-slate-700 hover:text-navy"}`;
  const initial = (user?.name || "?").trim()[0].toUpperCase();
  const languageSelect = (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span className="sr-only">{translate("Language")}</span>
      <select
        aria-label={translate("Language")}
        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
      >
        <option value="en">English</option>
        <option value="am">አማርኛ</option>
      </select>
    </label>
  );

  return (
    <header
      className={`sticky top-0 z-40 border-b border-slate-200/70 backdrop-blur-md transition-all duration-300 ${scrolled ? "bg-white/90 shadow-card" : "bg-white/70"}`}
    >
      <div className={`mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 transition-all duration-300 ${scrolled ? "py-2" : "py-3.5"}`}>
        <a href="#/" className="flex items-center gap-2.5 font-display text-xl font-bold text-navy">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white">
            <BookOpen size={18} />
          </span>
          {BRAND}
        </a>

        <nav ref={nav} className="relative hidden items-center md:flex" aria-label="Main">
          <span
            aria-hidden="true"
            className="absolute left-0 top-0 h-full rounded-full bg-navy/10 transition-[transform,width,opacity] duration-300 ease-out"
            style={{ transform: `translateX(${pill?.x || 0}px)`, width: pill?.w || 0, opacity: pill ? 1 : 0 }}
          />
          {LINKS.map(([h, t]) => (
            <a key={h} href={h} data-active={active === h} className={link(h)} aria-current={active === h ? "page" : undefined}>
              {translate(t)}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {languageSelect}
          {user ? (
            <div ref={box} className="relative">
              <button
                onClick={() => setMenu(!menu)}
                aria-expanded={menu}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 text-sm font-medium transition hover:border-navy/40"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">{initial}</span>
                <span className="max-w-[8rem] truncate">{user.name.split(" ")[0]}</span>
                <ChevronDown size={14} className={`transition-transform duration-200 ${menu ? "rotate-180" : ""}`} />
              </button>
              <div
                className={`absolute right-0 top-full mt-2 w-56 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-pop transition duration-200 ${menu ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"}`}
              >
                <p className="truncate px-3 py-2 text-xs text-slate-600">{user.email}</p>
                <a href="#/account" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-50">{translate("My bookings")}</a>
                {user.role === "admin" && (
                  <a href="#/admin" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-50">{translate("Admin dashboard")}</a>
                )}
                <button
                  onClick={() => {
                    logout();
                    setMenu(false);
                    location.hash = "#/";
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  {translate("Sign out")}
                </button>
              </div>
            </div>
          ) : (
            <>
              <a href="#/login" className="rounded-full px-4 py-2 text-sm font-medium text-slate-700 transition hover:text-navy">{translate("Sign in")}</a>
              <a href="#/register" className="btn rounded-full">{translate("Create account")}</a>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 transition hover:bg-slate-100 md:hidden"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>

      <div
        className={`grid md:hidden ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        style={{ transition: `grid-template-rows .3s ease, visibility 0s linear ${open ? 0 : 0.3}s`, visibility: open ? "visible" : "hidden" }}
      >
        <nav className="overflow-hidden" aria-label="Mobile">
          <div className="flex flex-col gap-1 border-t border-slate-200 px-4 py-3">
            <div className="mb-2">{languageSelect}</div>
            {LINKS.map(([h, t]) => (
              <a key={h} href={h} className={`rounded-lg px-3 py-3 text-base font-medium ${active === h ? "bg-navy/10 text-navy" : "text-slate-700"}`}>
                {translate(t)}
              </a>
            ))}
            {user ? (
              <>
                <a href="#/account" className="rounded-lg px-3 py-3 text-base font-medium text-slate-700">{translate("My bookings")}</a>
                {user.role === "admin" && <a href="#/admin" className="rounded-lg px-3 py-3 text-base font-medium text-slate-700">{translate("Admin dashboard")}</a>}
                <button
                  onClick={() => {
                    logout();
                    location.hash = "#/";
                  }}
                  className="rounded-lg px-3 py-3 text-left text-base font-medium text-red-600"
                >
                  {translate("Sign out")}
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a href="#/login" className="btn2 py-3 text-sm">{translate("Sign in")}</a>
                <a href="#/register" className="btn py-3">{translate("Create account")}</a>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

export const Telegram = () => {
  const username = import.meta.env.VITE_TELEGRAM?.trim().replace(/^@/, "");
  if (!username) return null;

  return (
    <a
      href={`https://t.me/${username}`}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-pop transition hover:bg-sky-700"
    >
      <Send size={16} />
      Telegram
    </a>
  );
};
