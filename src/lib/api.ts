import { useKey } from "./keystore";

const withKey = (h: Record<string, string> = {}) => { const k = useKey.getState().key; return k ? { ...h, "x-cmc-key": k } : h; };

export async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: withKey() });
  if (!r.ok) throw new Error(`Request failed (${r.status})`);
  return r.json();
}
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: withKey({ "Content-Type": "application/json" }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`Request failed (${r.status})`);
  return r.json();
}
