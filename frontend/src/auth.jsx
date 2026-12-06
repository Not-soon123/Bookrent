import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [ready, setReady] = useState(!getToken());
  useEffect(() => {
    if (!getToken()) return;
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    const f = () => setUser(null);
    addEventListener("auth:expired", f);
    return () => removeEventListener("auth:expired", f);
  }, []);
  const finish = (d) => {
    setToken(d.token);
    setUser(d.user);
    return d.user;
  };
  const value = {
    user,
    ready,
    login: async (email, password) => finish(await api("/auth/login", { method: "POST", body: { email, password } })),
    register: async (f) => finish(await api("/auth/register", { method: "POST", body: f })),
    logout: () => {
      setToken(null);
      setUser(null);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
