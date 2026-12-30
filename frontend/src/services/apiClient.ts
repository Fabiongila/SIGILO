export type ApiErrorBody = Record<string, unknown> | string;

export class ApiError extends Error {
  status: number;
  body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1').replace(/\/$/, '');

export function getAdminToken() {
  return sessionStorage.getItem('sivab.admin.token');
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, token = getAdminToken()): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Token ${token}`);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, 'network', 'Não foi possível contactar a API. Verifique a ligação e tente novamente.');
  }

  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get('content-type') || '';
  const body: ApiErrorBody = contentType.includes('application/json')
    ? await response.json() as ApiErrorBody
    : await response.text();
  if (!response.ok) {
    const message = typeof body === 'string'
      ? body
      : typeof body.error === 'string'
        ? body.error
        : Object.entries(body).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`).join(' · ') || `Erro HTTP ${response.status}`;
    throw new ApiError(response.status, body, message);
  }
  return body as T;
}

export { baseUrl as apiBaseUrl };
