import crypto from 'crypto';
import { Request } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../errors/app-error';

export interface GoogleVerifiedProfile {
  googleId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
}

export interface GoogleOAuthStatePayload {
  nonce: string;
  mode: 'login' | 'register';
  frontendOrigin: string;
  redirectTo?: string;
  purpose: 'google_oauth_state';
}

interface GoogleTokenResponse {
  access_token?: string;
  id_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenInfoResponse {
  sub?: string;
  aud?: string;
  iss?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  picture?: string;
  exp?: string | number;
  error?: string;
  error_description?: string;
}

interface GoogleUserInfoResponse {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_TOKENINFO_ENDPOINT = 'https://oauth2.googleapis.com/tokeninfo';
const GOOGLE_USERINFO_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/userinfo';
const ALLOWED_GOOGLE_ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

function isConfiguredValue(value?: string): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !lower.startsWith('your_') && !lower.includes('placeholder');
}

export function getGoogleClientId(): string | undefined {
  return isConfiguredValue(env.GOOGLE_CLIENT_ID) ? env.GOOGLE_CLIENT_ID!.trim() : undefined;
}

export function getGoogleClientSecret(): string | undefined {
  return isConfiguredValue(env.GOOGLE_CLIENT_SECRET) ? env.GOOGLE_CLIENT_SECRET!.trim() : undefined;
}

export function isGoogleIdTokenConfigured(): boolean {
  return Boolean(getGoogleClientId());
}

export function isGoogleRedirectConfigured(): boolean {
  return Boolean(getGoogleClientId() && getGoogleClientSecret());
}

export function sanitizeRedirectPath(redirectTo?: unknown): string | undefined {
  if (typeof redirectTo !== 'string') return undefined;
  const trimmed = redirectTo.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return undefined;
  }
  return trimmed;
}

function getAllowedOrigins(): string[] {
  const vercelOrigins = [
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
  ];

  const rawList = [
    ...(env.FRONTEND_URL ? [env.FRONTEND_URL] : []),
    ...vercelOrigins,
    ...env.CORS_ORIGIN.split(','),
  ]
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter((o) => o && o !== '*');

  return Array.from(new Set(rawList));
}

export function isAllowedFrontendOrigin(origin?: string): boolean {
  if (!origin) return false;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  const normalized = parsed.origin;
  const allowed = getAllowedOrigins();
  if (allowed.includes(normalized)) {
    return true;
  }
  if (
    env.NODE_ENV !== 'production' &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
  ) {
    return true;
  }
  return false;
}

export function resolveFrontendOrigin(requestedOrigin?: unknown, refererHeader?: string): string {
  if (typeof requestedOrigin === 'string' && isAllowedFrontendOrigin(requestedOrigin)) {
    return new URL(requestedOrigin).origin;
  }

  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (isAllowedFrontendOrigin(refOrigin)) {
        return refOrigin;
      }
    } catch {
      // Ignore malformed referer
    }
  }

  const allowed = getAllowedOrigins();
  if (allowed.length > 0) {
    return allowed[0];
  }

  return 'http://localhost:5173';
}

export function resolveGoogleCallbackUrl(req: Request): string {
  if (isConfiguredValue(env.GOOGLE_CALLBACK_URL)) {
    return env.GOOGLE_CALLBACK_URL!.trim();
  }

  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = forwardedProto || req.protocol || 'http';
  const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)?.split(',')[0]?.trim();
  const host = forwardedHost || req.get('host') || `localhost:${env.PORT}`;
  return `${proto}://${host}/api/v1/auth/google/callback`;
}

export class GoogleOAuthService {
  public createOAuthState(payload: {
    nonce: string;
    mode: 'login' | 'register';
    frontendOrigin: string;
    redirectTo?: string;
  }): string {
    const statePayload: GoogleOAuthStatePayload = {
      nonce: payload.nonce,
      mode: payload.mode,
      frontendOrigin: payload.frontendOrigin,
      redirectTo: payload.redirectTo,
      purpose: 'google_oauth_state',
    };
    return jwt.sign(statePayload, env.JWT_SECRET, { expiresIn: '10m' });
  }

  public verifyOAuthState(stateToken: string, cookieNonce?: string): GoogleOAuthStatePayload {
    if (!stateToken || !cookieNonce) {
      throw AppError.unauthorized('Invalid or expired Google OAuth session state', 'OAUTH_STATE_INVALID');
    }

    let decoded: GoogleOAuthStatePayload;
    try {
      decoded = jwt.verify(stateToken, env.JWT_SECRET) as GoogleOAuthStatePayload;
    } catch {
      throw AppError.unauthorized('Google OAuth state expired or invalid. Please try again.', 'OAUTH_STATE_INVALID');
    }

    if (decoded.purpose !== 'google_oauth_state' || !decoded.nonce) {
      throw AppError.unauthorized('Invalid Google OAuth state payload', 'OAUTH_STATE_INVALID');
    }

    const expectedBuf = Buffer.from(decoded.nonce, 'utf8');
    const actualBuf = Buffer.from(cookieNonce, 'utf8');
    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      throw AppError.unauthorized('Google OAuth state mismatch. Please try again.', 'OAUTH_STATE_MISMATCH');
    }

    return decoded;
  }

  public buildAuthorizationUrl(params: {
    clientId: string;
    redirectUri: string;
    state: string;
  }): string {
    const query = new URLSearchParams({
      client_id: params.clientId,
      redirect_uri: params.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state: params.state,
      prompt: 'select_account',
      access_type: 'online',
    });
    return `${GOOGLE_AUTH_ENDPOINT}?${query.toString()}`;
  }

  public async exchangeCodeForProfile(code: string, redirectUri: string): Promise<GoogleVerifiedProfile> {
    const clientId = getGoogleClientId();
    const clientSecret = getGoogleClientSecret();
    if (!clientId || !clientSecret) {
      throw AppError.serviceUnavailable(
        'Google OAuth is not configured on the server',
        'GOOGLE_OAUTH_NOT_CONFIGURED'
      );
    }

    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });

    const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    const tokenData = (await tokenRes.json().catch(() => ({}))) as GoogleTokenResponse;
    if (!tokenRes.ok || tokenData.error) {
      throw AppError.unauthorized(
        tokenData.error_description || 'Failed to exchange Google authorization code',
        'GOOGLE_TOKEN_EXCHANGE_FAILED'
      );
    }

    if (tokenData.id_token) {
      return this.verifyGoogleIdToken(tokenData.id_token);
    }

    if (!tokenData.access_token) {
      throw AppError.unauthorized('Google did not return a valid identity token', 'GOOGLE_TOKEN_MISSING');
    }

    const userInfoRes = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const userInfo = (await userInfoRes.json().catch(() => ({}))) as GoogleUserInfoResponse;

    if (!userInfoRes.ok || !userInfo.sub || !userInfo.email) {
      throw AppError.unauthorized('Failed to retrieve Google account profile', 'GOOGLE_PROFILE_FAILED');
    }

    if (!userInfo.email_verified) {
      throw AppError.forbidden('Your Google email address must be verified before signing in', 'EMAIL_NOT_VERIFIED');
    }

    return {
      googleId: userInfo.sub,
      email: userInfo.email,
      fullName: userInfo.name?.trim() || userInfo.email.split('@')[0],
      avatarUrl: userInfo.picture || null,
      emailVerified: true,
    };
  }

  public async verifyGoogleIdToken(idToken: string): Promise<GoogleVerifiedProfile> {
    const clientId = getGoogleClientId();
    if (!clientId) {
      throw AppError.serviceUnavailable(
        'Google Sign-In is not configured on the server',
        'GOOGLE_OAUTH_NOT_CONFIGURED'
      );
    }

    const url = `${GOOGLE_TOKENINFO_ENDPOINT}?id_token=${encodeURIComponent(idToken)}`;
    const res = await fetch(url);
    const info = (await res.json().catch(() => ({}))) as GoogleTokenInfoResponse;

    if (!res.ok || info.error) {
      throw AppError.unauthorized(
        info.error_description || 'Invalid Google ID token',
        'GOOGLE_TOKEN_INVALID'
      );
    }

    if (info.aud !== clientId) {
      throw AppError.unauthorized('Google token audience mismatch', 'GOOGLE_AUDIENCE_MISMATCH');
    }

    if (info.iss && !ALLOWED_GOOGLE_ISSUERS.has(info.iss)) {
      throw AppError.unauthorized('Invalid Google token issuer', 'GOOGLE_ISSUER_INVALID');
    }

    if (info.exp && Number(info.exp) * 1000 < Date.now()) {
      throw AppError.unauthorized('Google ID token has expired', 'GOOGLE_TOKEN_EXPIRED');
    }

    const emailVerified = info.email_verified === true || info.email_verified === 'true';
    if (!info.sub || !info.email || !emailVerified) {
      throw AppError.forbidden(
        'A verified Google email address is required to sign in',
        'GOOGLE_EMAIL_UNVERIFIED'
      );
    }

    return {
      googleId: info.sub,
      email: info.email,
      fullName: info.name?.trim() || info.email.split('@')[0],
      avatarUrl: info.picture || null,
      emailVerified: true,
    };
  }
}

export const googleOAuthService = new GoogleOAuthService();
