import { ApiErrorResponse, ApiSuccessResponse } from '@elearning/shared';

/**
 * Unwraps an API response whether apiClient already extracted `.data` or a mock returned `{ success, data }`.
 */
export function unwrapApiData<T>(payload: T | ApiSuccessResponse<T>): T {
  if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
    return (payload as ApiSuccessResponse<T>).data;
  }
  return payload as T;
}

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const STORAGE_TOKEN_KEY = 'gloria_auth_token';

let authToken: string | null =
  typeof window !== 'undefined' ? localStorage.getItem(STORAGE_TOKEN_KEY) : null;

export function setClientAuthToken(token: string | null): void {
  authToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem(STORAGE_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  }
}

export function getClientAuthToken(): string | null {
  if (!authToken && typeof window !== 'undefined') {
    authToken = localStorage.getItem(STORAGE_TOKEN_KEY);
  }
  return authToken;
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  let url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  if (typeof window !== 'undefined' && url.startsWith('/')) {
    const origin =
      window.location && window.location.origin && window.location.origin !== 'null'
        ? window.location.origin
        : 'http://localhost:5173';
    url = `${origin}${url}`;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string>),
  };

  // Add CSRF token header if present in cookies
  const xsrfToken = getCookie('XSRF-TOKEN');
  if (xsrfToken) {
    headers['X-XSRF-Token'] = xsrfToken;
  }

  // Bearer authorization token (stored or injected)
  const activeToken = getClientAuthToken();
  if (activeToken) {
    headers['Authorization'] = `Bearer ${activeToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const errorData = data as ApiErrorResponse | null;
    let message =
      errorData?.error?.message || `Request failed with HTTP status ${response.status}`;
    if (errorData?.error?.details && Array.isArray(errorData.error.details) && errorData.error.details.length > 0) {
      const detailsList = errorData.error.details
        .map((d: any) => `${d.field ? `${d.field}: ` : ''}${d.message}`)
        .join(', ');
      message = `${message}: ${detailsList}`;
    }
    const code = errorData?.error?.code || 'REQUEST_FAILED';
    const err = new Error(message) as Error & { code?: string; status?: number; details?: any };
    err.code = code;
    err.status = response.status;
    err.details = errorData?.error?.details;
    throw err;
  }

  return data?.data !== undefined ? data.data : data;
}

