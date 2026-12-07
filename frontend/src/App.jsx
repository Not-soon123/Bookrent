import { useState, useEffect, useCallback } from "react";
import { Navbar, Toasts, Telegram } from "./ui";
import { Home, Catalog, Detail, Success, Lookup, How, Contact } from "./pages";
import { AuthProvider } from "./auth";
import { AuthPage, Account, RequireLogin, RequireAdmin } from "./authpages";
import Admin from "./Admin";
import { LanguageProvider } from "./language";
export default function App() {
  const [hash, setHash] = useState(location.hash || "#/"),
    [toasts, setToasts] = useState([]),
    [done, setDone] = useState();
  useEffect(() => {
    const f = () => {
      setHash(location.hash || "#/");
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  const toast = useCallback((msg, err) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, err }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const path = hash.split("?")[0],
    m = path.match(/^#\/books\/(\d+)$/);
  let page = <Home />;
  if (m)
    page = (
      <Detail
        key={m[1]}
        id={m[1]}
        toast={toast}
        onBooked={(k, b) => {
          localStorage.setItem("lastBookingReference", k.booking_reference);
          setDone({ k, b });
          toast("Reservation created");
          location.hash = "#/success";
        }}
      />
    );
  else if (path === "#/books") page = <Catalog />;
  else if (path === "#/success") page = <Success k={done?.k} book={done?.b} />;
  else if (path === "#/lookup") page = <Lookup />;
  else if (path === "#/how") page = <How />;
  else if (path === "#/contact") page = <Contact />;
  else if (path === "#/login") page = <AuthPage mode="login" toast={toast} />;
  else if (path === "#/register") page = <AuthPage mode="register" toast={toast} />;
  else if (path === "#/account")
    page = (
      <RequireLogin>
        <Account />
      </RequireLogin>
    );
  else if (path === "#/admin")
    page = (
      <RequireAdmin>
        <Admin toast={toast} />
      </RequireAdmin>
    );
  return (
    <LanguageProvider>
      <AuthProvider>
        <Navbar path={path} />
        <main key={path} className="min-h-[70vh] animate-page">
          {page}
        </main>
        <Telegram />
        <Toasts items={toasts} />
      </AuthProvider>
    </LanguageProvider>
  );
}
