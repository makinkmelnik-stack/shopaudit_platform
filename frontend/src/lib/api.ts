/**
 * Thin fetch wrapper around the backend REST API.
 *  - injects the JWT from localStorage
 *  - throws ApiError with the backend's message on non-2xx
 *  - returns parsed JSON
 */
const TOKEN_KEY = "shopaudit_token";
const WORKSPACE_KEY = "shopaudit_workspace";

export interface Workspace {
  ownerId: string;
  ownerName: string;
}

/** Active team workspace (Phase 4) — null = own workspace. */
export function getWorkspace(): Workspace | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    return raw ? (JSON.parse(raw) as Workspace) : null;
  } catch {
    return null;
  }
}
export function setWorkspace(ws: Workspace) {
  localStorage.setItem(WORKSPACE_KEY, JSON.stringify(ws));
}
export function clearWorkspace() {
  localStorage.removeItem(WORKSPACE_KEY);
}

/** Auth + workspace headers for raw fetch calls (file downloads etc.). */
export function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const ws = getWorkspace();
  if (ws) headers["X-Workspace"] = ws.ownerId;
  return headers;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  // query params object
  params?: Record<string, string | number | undefined>;
  auth?: boolean; // default true
}

function buildQuery(params?: RequestOptions["params"]): string {
  if (!params) return "";
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== null) usp.set(k, String(v));
  }
  const s = usp.toString();
  return s ? `?${s}` : "";
}

export async function apiFetch<T>(
  path: string,
  opts: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, params, auth = true } = opts;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    // Team workspace context — ignored by routes that don't support it.
    const ws = getWorkspace();
    if (ws) headers["X-Workspace"] = ws.ownerId;
  }

  const res = await fetch(`/api${path}${buildQuery(params)}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = (data as { error?: { message?: string; code?: string; details?: unknown } })
      .error;
    throw new ApiError(
      res.status,
      err?.message || "Помилка запиту",
      err?.code,
      err?.details
    );
  }
  return data as T;
}
