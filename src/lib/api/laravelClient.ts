const DEFAULT_API_BASE = "http://127.0.0.1:8000";

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.LARAVEL_API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      DEFAULT_API_BASE
    ).replace(/\/+$/, "");
  }
  return (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE).replace(/\/+$/, "");
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  const mergedHeaders = new Headers(headers);
  mergedHeaders.set("Accept", "application/json");
  if (rest.body && !(rest.body instanceof FormData) && !mergedHeaders.has("Content-Type")) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    mergedHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${baseUrl}${normalizedPath}`, {
    ...rest,
    headers: mergedHeaders,
    cache: "no-store",
  });

  const text = await response.text();
  let payload: Record<string, unknown> = {};
  if (text) {
    try {
      payload = JSON.parse(text) as Record<string, unknown>;
    } catch {
      payload = { message: text };
    }
  }

  if (!response.ok) {
    const errors = payload.errors as Record<string, string[]> | undefined;
    const firstFieldError = errors ? Object.values(errors).flat()[0] : undefined;
    const message =
      firstFieldError ||
      (typeof payload.message === "string" ? payload.message : null) ||
      (typeof payload.error === "string" ? payload.error : null) ||
      `Permintaan gagal (${response.status})`;
    throw new ApiError(message, response.status, errors);
  }

  return payload as T;
}

export async function apiDownloadFile(
  path: string,
  token: string,
  fallbackFilename: string
): Promise<void> {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  const response = await fetch(`${baseUrl}${normalizedPath}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "*/*",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    let msg = `Gagal mengunduh file (${response.status})`;
    try {
      const parsed = JSON.parse(text) as { message?: string };
      if (parsed.message) msg = parsed.message;
    } catch {
      // Abaikan
    }
    throw new ApiError(msg, response.status);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
