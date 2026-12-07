import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "./auth";
import { api, BRAND, etb } from "./api";
import { Empty, ErrorBox, Skeleton } from "./ui";
import { useLanguage } from "./language";

const nextOf = () => {
  const n = new URLSearchParams(location.hash.split("?")[1] || "").get("next");
  return n && n.startsWith("#/") && !/^#\/(login|register)/.test(n) ? n : "#/";
};

export function RequireLogin({ children }) {
  const { user, ready } = useAuth();
  useEffect(() => {
    if (ready && !user)
      location.hash = "#/login?next=" + encodeURIComponent(location.hash.split("?")[0]);
  }, [ready, user]);
  return ready && user ? (
    children
  ) : (
    <div className="mx-auto max-w-6xl p-10">
      <Skeleton n={1} />
    </div>
  );
}

export function RequireAdmin({ children }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  return (
    <RequireLogin>
      {user?.role === "admin" ? (
        children
      ) : (
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-navy">{t("Admins only")}</h1>
          <p className="mt-2 text-slate-600">{t("Your account does not have access to this page.")}</p>
          <a href="#/" className="btn mt-5">{t("Back to home")}</a>
        </div>
      )}
    </RequireLogin>
  );
}

function FormLabel({ t, children }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      <span className="mb-1 block">{t}</span>
      {children}
    </label>
  );
}

export function AuthPage({ mode, toast }) {
  const { t } = useLanguage();
  const reg = mode === "register";
  const { user, login, register } = useAuth();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" }),
    [show, setShow] = useState(false),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user) location.hash = nextOf();
  }, [user]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      reg ? await register(f) : await login(f.email, f.password);
      toast(reg ? "Account created" : "Signed in");
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-12 md:py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card">
        <h1 className="text-3xl font-bold text-navy">{t(reg ? "Create your account" : "Welcome back")}</h1>
        <p className="mt-1 text-slate-600">
          {t(reg ? "Create an account to rent books and keep track of your bookings." : "Sign in to rent books and see your bookings.")}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {reg && (
            <FormLabel t={t("Full name")}>
              <input className="input" required autoComplete="name" value={f.name} onChange={set("name")} />
            </FormLabel>
          )}
          <FormLabel t={t("Email")}>
            <input className="input" type="email" required autoComplete="email" value={f.email} onChange={set("email")} />
          </FormLabel>
          {reg && (
            <FormLabel t={t("Phone (optional)")}>
              <input className="input" autoComplete="tel" placeholder="0911223344" value={f.phone} onChange={set("phone")} />
            </FormLabel>
          )}
          <FormLabel t={t("Password")}>
            <div className="relative">
              <input
                className="input pr-11"
                type={show ? "text" : "password"}
                required
                minLength={reg ? 8 : undefined}
                autoComplete={reg ? "new-password" : "current-password"}
                value={f.password}
                onChange={set("password")}
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={t(show ? "Hide password" : "Show password")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-500 hover:text-navy"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {reg && <span className="mt-1 block text-xs text-slate-600">{t("At least 8 characters.")}</span>}
          </FormLabel>
          {err && <ErrorBox msg={err} />}
          <button className="btn w-full py-3" disabled={busy}>
            {busy ? t("Please wait…") : t(reg ? "Create account" : "Sign in")}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          {reg ? t("Already have an account? ") : `${t("New to")} ${BRAND}? `}
          <a
            className="font-semibold text-navy hover:underline"
            href={(reg ? "#/login" : "#/register") + (location.hash.includes("?") ? "?" + location.hash.split("?")[1] : "")}
          >
            {t(reg ? "Sign in" : "Create an account")}
          </a>
        </p>
      </div>
    </div>
  );
}

const STATUS = {
  pending: "bg-orange-50 text-orange-700",
  confirmed: "bg-blue-50 text-blue-700",
  active: "bg-emerald-50 text-emerald-700",
  returned: "bg-slate-100 text-slate-700",
  cancelled: "bg-red-50 text-red-700",
};
export function Account() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [rows, setRows] = useState(),
    [err, setErr] = useState("");
  useEffect(() => {
    api("/bookings/mine").then(setRows).catch((e) => setErr(e.message));
  }, []);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-navy">{t("My bookings")}</h1>
      <p className="mt-1 text-slate-600">{user.name} · {user.email}</p>
      <div className="mt-6 space-y-3">
        {err ? (
          <ErrorBox msg={err} />
        ) : !rows ? (
          <Skeleton n={1} />
        ) : rows.length === 0 ? (
          <Empty text={t("You have not reserved any books yet.")}>
            <a href="#/books" className="btn mt-4">{t("Browse books")}</a>
          </Empty>
        ) : (
          rows.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div>
                <p className="font-semibold">{k.title}</p>
                <p className="text-sm text-slate-600">{k.start_date} → {k.end_date} · {etb(k.total_price)}</p>
                <p className="font-mono text-xs text-slate-600">{k.booking_reference}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${STATUS[k.status]}`}>{t(k.status)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
