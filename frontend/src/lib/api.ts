export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  fieldErrors: FieldError[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldError[];

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.fieldErrors = payload.fieldErrors ?? [];
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

async function parseErrorResponse(response: Response): Promise<ApiErrorPayload> {
  try {
    const data = (await response.json()) as Partial<ApiErrorPayload>;
    return {
      code: data.code ?? `HTTP_${response.status}`,
      message: data.message ?? response.statusText ?? 'Request failed',
      fieldErrors: Array.isArray(data.fieldErrors) ? data.fieldErrors : [],
    };
  } catch {
    return {
      code: `HTTP_${response.status}`,
      message: response.statusText || 'Request failed',
      fieldErrors: [],
    };
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  if (typeof navigator !== 'undefined' && !navigator.onLine && method !== 'GET') {
    throw new ApiError(0, {
      code: 'OFFLINE',
      message: "You're offline. Please reconnect before saving changes.",
      fieldErrors: [],
    });
  }
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    const payload = await parseErrorResponse(response);
    throw new ApiError(response.status, payload);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
