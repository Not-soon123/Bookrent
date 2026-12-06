export const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
export const BRAND = "NatBook Rentals";
const TK = "campusshelf_token";
export const getToken = () => {
  try { return localStorage.getItem(TK); } catch { return null; }
};
export const setToken = (t) => {
  try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch {}
};
const authHeader = () => (getToken() ? { Authorization: `Bearer ${getToken()}` } : {});
export async function api(path, { method = "GET", body } = {}) {
  const r = await fetch(API + path, {
    method,
    headers: { "Content-Type": "application/json", ...authHeader() },
    body: body && JSON.stringify(body),
  });
  const d = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (r.status === 401 && getToken()) {
    setToken(null);
    dispatchEvent(new Event("auth:expired"));
  }
  if (!r.ok) throw new Error(d.error || "Request failed");
  return d;
}
export const etb = (n) => `${Number(n).toLocaleString()} ETB`;
export const todayStr = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
export const addDays = (d, n) =>
  new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const assetUrl = (u) =>
  !u ? u : u.startsWith("/") ? API.replace(/\/api$/, "") + u : u;
export async function uploadCover(file) {
  const fd = new FormData();
  fd.append("cover", file);
  const r = await fetch(API + "/admin/upload", { method: "POST", headers: authHeader(), body: fd });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Upload failed");
  return d.url;
}
