import {
  RegisterRequest,
  LoginRequest,
  ResetPasswordRequest,
  AuthSessionResponse,
  AuthProvidersStatus,
  UserProfile,
  UserRole,
} from '@elearning/shared';
import { API_BASE_URL, apiClient, setClientAuthToken } from './apiClient';

export class AuthService {
  public static async register(payload: RegisterRequest): Promise<AuthSessionResponse> {
    const session = await apiClient<AuthSessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (session.tokens?.accessToken) {
      setClientAuthToken(session.tokens.accessToken);
    }
    return session;
  }

  public static async login(payload: LoginRequest): Promise<AuthSessionResponse> {
    const session = await apiClient<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    if (session.tokens?.accessToken) {
      setClientAuthToken(session.tokens.accessToken);
    }
    try {
      localStorage.setItem('gloria_auth_user', JSON.stringify(session.user));
    } catch {}
    return session;
  }

  public static async me(): Promise<UserProfile> {
    try {
      const profile = await apiClient<UserProfile>('/auth/me', {
        method: 'GET',
      });
      try {
        localStorage.setItem('gloria_auth_user', JSON.stringify(profile));
      } catch {}
      return profile;
    } catch (err: any) {
      // If server explicitly rejected authentication with 401/403, do not keep stale auth state
      if (err?.status === 401 || err?.status === 403) {
        setClientAuthToken(null);
        try {
          localStorage.removeItem('gloria_auth_user');
        } catch {}
        throw err;
      }

      // Offline network resilience fallback only when backend is unreachable
      try {
        const stored = localStorage.getItem('gloria_auth_user');
        if (stored) {
          return JSON.parse(stored);
        }
      } catch {}
      throw err;
    }
  }

  public static async logout(): Promise<void> {
    try {
      await apiClient('/auth/logout', { method: 'POST' });
    } catch {
      // Non-blocking
    } finally {
      this.clearLocalSession();
    }
  }

  public static clearLocalSession(): void {
    setClientAuthToken(null);
    try {
      localStorage.removeItem('gloria_auth_user');
    } catch {}
  }

  public static async getProviders(): Promise<AuthProvidersStatus> {
    return apiClient<AuthProvidersStatus>('/auth/providers', {
      method: 'GET',
    });
  }

  public static getGoogleAuthUrl(options?: {
    mode?: 'login' | 'register';
    redirectTo?: string;
  }): string {
    const base = API_BASE_URL.replace(/\/+$/, '');
    const params = new URLSearchParams();
    params.set('mode', options?.mode === 'register' ? 'register' : 'login');

    if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
      params.set('origin', window.location.origin);
    }

    if (options?.redirectTo && options.redirectTo.startsWith('/') && !options.redirectTo.startsWith('//')) {
      params.set('redirect_to', options.redirectTo);
    }

    return `${base}/auth/google?${params.toString()}`;
  }

  public static async loginWithGoogleCredential(credential: string): Promise<AuthSessionResponse> {
    const session = await apiClient<AuthSessionResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });

    if (session.tokens?.accessToken) {
      setClientAuthToken(session.tokens.accessToken);
    }
    try {
      localStorage.setItem('gloria_auth_user', JSON.stringify(session.user));
    } catch {}

    return session;
  }

  public static async forgotPassword(email: string): Promise<{ message: string }> {
    return apiClient<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  }

  public static async resetPassword(payload: ResetPasswordRequest): Promise<{ message: string }> {
    return apiClient<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}

