export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public payload?: unknown,
  ) {
    super(message);
  }
}

interface RequestOptions extends RequestInit {
  json?: unknown;
}

export async function api<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { json, headers, ...rest } = options;
  const token = localStorage.getItem('rd_token');

  const res = await fetch(`/api/v1${path}`, {
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });

  if (res.status === 401) {
    clearSessionSafe();
    if (location.pathname !== '/login') location.href = '/login';
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (data as { message?: string } | null)?.message ?? `Erreur ${res.status}`;
    throw new ApiError(res.status, message, data);
  }
  return data as T;
}

function clearSessionSafe() {
  localStorage.removeItem('rd_token');
  localStorage.removeItem('rd_user');
}
