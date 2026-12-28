const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api").replace(/\/$/, "");
const ACCESS_KEY = "northstar-access-token";
const REFRESH_KEY = "northstar-refresh-token";

export type ApiError = Error & { status?: number; details?: unknown };
export type ApiRequestOptions = RequestInit & { auth?: boolean; retry?: boolean };

/**
 * The NestJS API wraps successful JSON responses in a standard envelope:
 * { success: true, data, timestamp, path }. Keep that transport detail here
 * so every frontend feature receives the endpoint's actual data shape.
 */
function unwrapApiResponse<T>(payload: unknown): T {
  if (
    payload !== null &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    (payload as { success?: unknown }).success === true &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

export function getAccessToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_KEY);
}
export function getRefreshToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_KEY);
}
export function saveSession(accessToken: string, refreshToken: string) {
  window.localStorage.setItem(ACCESS_KEY, accessToken);
  window.localStorage.setItem(REFRESH_KEY, refreshToken);
}
export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

async function refreshSession(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
    if (!response.ok) { clearSession(); return false; }
    const payload: unknown = await response.json();
    const data = unwrapApiResponse<{ accessToken: string; refreshToken: string }>(payload);
    if (!data.accessToken || !data.refreshToken) { clearSession(); return false; }
    saveSession(data.accessToken, data.refreshToken);
    return true;
  } catch { return false; }
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { auth = false, retry = true, headers: inputHeaders, ...init } = options;
  const headers = new Headers(inputHeaders);
  if (!(init.body instanceof FormData) && init.body !== undefined) headers.set("Content-Type", "application/json");
  if (auth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init, headers, cache: "no-store",
    });
  } catch {
    const error = new Error("Unable to reach the API. Check the backend URL and network connection.") as ApiError;
    throw error;
  }
  if (response.status === 401 && auth && retry && await refreshSession()) {
    return apiRequest<T>(path, { ...options, retry: false });
  }
  if (!response.ok) {
    let payload: unknown;
    try { payload = await response.json(); } catch { payload = undefined; }
    const body = payload as { message?: string | string[]; error?: string } | undefined;
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message || body?.error || `Request failed (${response.status}).`;
    const error = new Error(message) as ApiError;
    error.status = response.status;
    error.details = payload;
    throw error;
  }
  if (response.status === 204) return undefined as T;
  const payload: unknown = await response.json();
  return unwrapApiResponse<T>(payload);
}

export const api = {
  get: <T>(path: string, auth = false) => apiRequest<T>(path, { method: "GET", auth }),
  post: <T>(path: string, body?: unknown, auth = false) => apiRequest<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body), auth }),
  patch: <T>(path: string, body?: unknown, auth = false) => apiRequest<T>(path, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body), auth }),
  delete: <T>(path: string, auth = false) => apiRequest<T>(path, { method: "DELETE", auth }),
};
