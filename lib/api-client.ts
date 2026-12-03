/**
 * Central API Client for CivicEye Punjab Flask Backend.
 * Reads NEXT_PUBLIC_API_BASE_URL (default: http://localhost:5000/api/v1).
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api/v1";

const ACCESS_TOKEN_KEY = "civiceye_access_token";
const REFRESH_TOKEN_KEY = "civiceye_refresh_token";

export function getStoredTokens(): {
  accessToken: string | null;
  refreshToken: string | null;
} {
  if (typeof window === "undefined") {
    return { accessToken: null, refreshToken: null };
  }
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      clearStoredTokens();
      return null;
    }
    const json = await res.json();
    const nextAccess = json?.data?.access_token;
    const nextRefresh = json?.data?.refresh_token;
    if (nextAccess && nextRefresh) {
      setStoredTokens(nextAccess, nextRefresh);
      return nextAccess;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<{ success: boolean; message: string; data: T; meta?: Record<string, unknown> }> {
  const { auth = true, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (!(rest.body instanceof FormData) && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      reqHeaders.set("Authorization", `Bearer ${accessToken}`);
    }
  }

  const executeFetch = async () => {
    try {
      return await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers: reqHeaders,
      });
    } catch (firstErr) {
      // Retry once after 1.5s if Render free tier was waking up or mobile connection blipped
      await new Promise((r) => setTimeout(r, 1500));
      try {
        return await fetch(`${API_BASE}${path}`, {
          ...rest,
          headers: reqHeaders,
        });
      } catch {
        const msg =
          firstErr instanceof Error && firstErr.message && firstErr.message !== "Load failed"
            ? firstErr.message
            : "Connection interrupted while reaching server. Please wait a moment and try again.";
        throw new ApiError(msg, "NETWORK_ERROR", 0);
      }
    }
  };

  let res = await executeFetch();

  if (res.status === 401 && auth) {
    const renewed = await refreshAccessToken();
    if (renewed) {
      reqHeaders.set("Authorization", `Bearer ${renewed}`);
      res = await executeFetch();
    }
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed (${res.status})`,
      payload?.error?.code || "API_ERROR",
      res.status,
      payload?.error?.details
    );
  }

  return payload;
}
