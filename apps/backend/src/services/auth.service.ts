import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import {
  UserRole,
  RegisterRequest,
  LoginRequest,
  UserProfile,
  AccountStatus,
  AuthProvider,
  AuthSessionResponse,
} from '@elearning/shared';
import { executePrepared, pool } from '../db/pool';
import { env } from '../config/env';
import { AppError } from '../errors/app-error';
import { revokeUserSessions } from '../middlewares/auth.middleware';
import { emailService } from './email.service';

export interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string | null;
  google_id?: string | null;
  auth_provider?: AuthProvider;
  avatar_url?: string | null;
  full_name: string;
  role: UserRole;
  account_status: AccountStatus;
  created_at: Date;
  updated_at?: Date;
}

export interface RefreshTokenRow extends RowDataPacket {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  revoked: number;
}

export class AuthService {
  /**
   * Calculates token expiry in seconds based on env configuration.
   */
  public getExpiresInSeconds(): number {
    const raw = env.JWT_EXPIRES_IN || '7d';
    const match = raw.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 3600;
    const val = parseInt(match[1], 10);
    const unit = match[2];
    switch (unit) {
      case 's': return val;
      case 'm': return val * 60;
      case 'h': return val * 3600;
      case 'd': return val * 86400;
      default: return 7 * 24 * 3600;
    }
  }

  /**
   * Generates a signed JWT access token.
   */
  public generateAccessToken(user: {
    id: number;
    email: string;
    role: UserRole;
    fullName: string;
    accountStatus: AccountStatus;
  }): string {
    return jwt.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        accountStatus: user.accountStatus,
      },
      env.JWT_SECRET,
      {
        expiresIn: (env.JWT_EXPIRES_IN as any) || '7d',
      }
    );
  }

  /**
   * Generates an opaque random refresh token and hashes it for storage.
   */
  public generateRefreshToken(): { rawToken: string; hashedToken: string } {
    const rawToken = crypto.randomBytes(40).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    return { rawToken, hashedToken };
  }

  private isMissingOAuthColumnsError(err: unknown): boolean {
    const code = (err as { code?: string; errno?: number })?.code;
    const errno = (err as { errno?: number })?.errno;
    return code === 'ER_BAD_FIELD_ERROR' || errno === 1054 || code === 'ER_BAD_NULL_ERROR' || errno === 1048;
  }

  private mapUserRowToProfile(user: UserRow): UserProfile {
    return {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      accountStatus: user.account_status,
      ...(user.auth_provider ? { authProvider: user.auth_provider } : {}),
      ...(user.avatar_url !== undefined ? { avatarUrl: user.avatar_url } : {}),
      createdAt: new Date(user.created_at).toISOString(),
      updatedAt: user.updated_at ? new Date(user.updated_at).toISOString() : undefined,
    };
  }

  private async issueSession(userProfile: UserProfile, ignoreRefreshInsertError = false): Promise<AuthSessionResponse> {
    const accessToken = this.generateAccessToken(userProfile);
    const { rawToken, hashedToken } = this.generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_EXPIRES_DAYS);

    try {
      await executePrepared(
        'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
        [userProfile.id, hashedToken, expiresAt]
      );
    } catch (err) {
      if (!ignoreRefreshInsertError) {
        throw err;
      }
    }

    return {
      user: userProfile,
      tokens: {
        accessToken,
        refreshToken: rawToken,
        expiresInSeconds: this.getExpiresInSeconds(),
      },
    };
  }

  /**
   * Registers a new student.
   * Public registration always assigns the STUDENT role.
   * Administrative or Instructor roles cannot be granted via public registration.
   */
  public async register(payload: RegisterRequest): Promise<AuthSessionResponse> {
    const normalizedEmail = payload.email.toLowerCase().trim();

    // 1. Check if email is already taken
    const [existing] = await executePrepared<UserRow[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    if (existing.length > 0) {
      throw AppError.conflict('An account with this email address already exists');
    }

    // 2. Hash password with bcrypt
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(payload.password, saltRounds);

    // 3. Strictly enforce STUDENT role and active status for public registration
    const assignedRole = UserRole.STUDENT;
    const accountStatus: AccountStatus = 'active';

    // 4. Insert user into database with prepared statement
    const [result] = await executePrepared<ResultSetHeader>(
      'INSERT INTO users (email, password_hash, full_name, role, account_status) VALUES (?, ?, ?, ?, ?)',
      [normalizedEmail, passwordHash, payload.fullName.trim(), assignedRole, accountStatus]
    );

    const userId = result.insertId;

    const userProfile: UserProfile = {
      id: userId,
      email: normalizedEmail,
      fullName: payload.fullName.trim(),
      role: assignedRole,
      accountStatus,
      authProvider: 'local',
      createdAt: new Date().toISOString(),
    };

    const session = await this.issueSession(userProfile);
    await emailService
      .sendWelcomeEmail({
        to: userProfile.email,
        fullName: userProfile.fullName,
        authProvider: 'local',
      })
      .catch((err) => console.warn('[AuthService] Welcome email skipped:', (err as Error).message));

    return session;
  }

  /**
   * Authenticates user via email and password.
   * Employs generic error messaging to avoid disclosing account existence.
   */
  public async login(payload: LoginRequest): Promise<AuthSessionResponse> {
    const normalizedEmail = payload.email.toLowerCase().trim();

    const [rows] = await executePrepared<UserRow[]>(
      'SELECT id, email, password_hash, full_name, role, account_status, created_at, updated_at FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    // Generic error when user not found
    if (rows.length === 0) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const user = rows[0];
    if (!user.password_hash) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(payload.password, user.password_hash);

    // Generic error on password mismatch
    if (!passwordValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    // Check account status
    if (user.account_status !== 'active') {
      throw AppError.forbidden(
        'Your account has been disabled or suspended. Please contact platform administration.',
        'ACCOUNT_DISABLED'
      );
    }

    const userProfile = this.mapUserRowToProfile(user);
    return this.issueSession(userProfile);
  }

  /**
   * Authenticates or creates a student account from a verified Google OAuth profile.
   * Existing accounts matched by email retain their assigned role unless disabled.
   */
  public async authenticateWithGoogle(profile: {
    googleId: string;
    email: string;
    fullName: string;
    avatarUrl?: string | null;
  }): Promise<AuthSessionResponse> {
    const normalizedEmail = profile.email.toLowerCase().trim();
    const displayName = profile.fullName.trim() || normalizedEmail.split('@')[0];
    const avatarUrl = profile.avatarUrl || null;

    let rows: UserRow[] = [];
    let supportsOAuthColumns = true;

    try {
      const [dbRows] = await executePrepared<UserRow[]>(
        `SELECT id, email, password_hash, google_id, auth_provider, avatar_url, full_name, role, account_status, created_at, updated_at
         FROM users
         WHERE google_id = ? OR email = ?
         LIMIT 1`,
        [profile.googleId, normalizedEmail]
      );
      rows = dbRows;
    } catch (err) {
      if (!this.isMissingOAuthColumnsError(err)) {
        throw err;
      }
      supportsOAuthColumns = false;
      const [dbRows] = await executePrepared<UserRow[]>(
        `SELECT id, email, password_hash, full_name, role, account_status, created_at, updated_at
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [normalizedEmail]
      );
      rows = dbRows;
    }

    let userProfile: UserProfile;

    if (rows.length > 0) {
      const existing = rows[0];
      if (existing.account_status !== 'active') {
        throw AppError.forbidden(
          'Your account has been disabled or suspended. Please contact platform administration.',
          'ACCOUNT_DISABLED'
        );
      }

      if (supportsOAuthColumns && (!existing.google_id || (!existing.avatar_url && avatarUrl))) {
        await executePrepared(
          `UPDATE users
           SET google_id = COALESCE(google_id, ?),
               avatar_url = COALESCE(avatar_url, ?)
           WHERE id = ?`,
          [profile.googleId, avatarUrl, existing.id]
        );
        existing.google_id = existing.google_id || profile.googleId;
        existing.avatar_url = existing.avatar_url || avatarUrl;
      }

      userProfile = this.mapUserRowToProfile(existing);
    } else {
      const assignedRole = UserRole.STUDENT;
      const accountStatus: AccountStatus = 'active';
      let userId: number;

      if (supportsOAuthColumns) {
        try {
          const [result] = await executePrepared<ResultSetHeader>(
            `INSERT INTO users (email, password_hash, google_id, auth_provider, avatar_url, full_name, role, account_status)
             VALUES (?, NULL, ?, 'google', ?, ?, ?, ?)`,
            [normalizedEmail, profile.googleId, avatarUrl, displayName, assignedRole, accountStatus]
          );
          userId = result.insertId;
        } catch (err) {
          if (!this.isMissingOAuthColumnsError(err)) {
            throw err;
          }
          const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
          const [result] = await executePrepared<ResultSetHeader>(
            'INSERT INTO users (email, password_hash, full_name, role, account_status) VALUES (?, ?, ?, ?, ?)',
            [normalizedEmail, randomPasswordHash, displayName, assignedRole, accountStatus]
          );
          userId = result.insertId;
        }
      } else {
        const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
        const [result] = await executePrepared<ResultSetHeader>(
          'INSERT INTO users (email, password_hash, full_name, role, account_status) VALUES (?, ?, ?, ?, ?)',
          [normalizedEmail, randomPasswordHash, displayName, assignedRole, accountStatus]
        );
        userId = result.insertId;
      }

      userProfile = {
        id: userId,
        email: normalizedEmail,
        fullName: displayName,
        role: assignedRole,
        accountStatus,
        authProvider: 'google',
        avatarUrl,
        createdAt: new Date().toISOString(),
      };

      await emailService
        .sendWelcomeEmail({
          to: userProfile.email,
          fullName: userProfile.fullName,
          authProvider: 'google',
        })
        .catch((err) => console.warn('[AuthService] Google welcome email skipped:', (err as Error).message));
    }

    return this.issueSession(userProfile);
  }

  /**
   * Fetches user profile by ID.
   */
  public async getUserById(userId: number): Promise<UserProfile | null> {
    let rows: UserRow[] = [];
    try {
      const [dbRows] = await executePrepared<UserRow[]>(
        'SELECT id, email, full_name, auth_provider, avatar_url, role, account_status, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
        [userId]
      );
      rows = dbRows;
    } catch (err) {
      if (this.isMissingOAuthColumnsError(err)) {
        try {
          const [dbRows] = await executePrepared<UserRow[]>(
            'SELECT id, email, full_name, role, account_status, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
            [userId]
          );
          rows = dbRows;
        } catch {
          // Offline fallback
        }
      }
    }

    if (rows.length === 0) {
      return null;
    }

    return this.mapUserRowToProfile(rows[0]);
  }

  /**
   * Revokes a refresh token on logout.
   */
  public async revokeRefreshToken(rawToken: string): Promise<void> {
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    await executePrepared('UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?', [
      hashedToken,
    ]);
  }

  /**
   * Creates a short-lived password reset token (15 min) and dispatches recovery email if configured.
   * Uses generic response messaging to avoid disclosing account existence.
   */
  public async requestPasswordReset(
    email: string,
    frontendOrigin: string
  ): Promise<{ message: string }> {
    if (env.NODE_ENV === 'production' && !emailService.isConfigured()) {
      throw AppError.serviceUnavailable(
        'Email delivery is not configured on the server yet. Please configure SMTP or Resend credentials in environment variables.',
        'EMAIL_SERVICE_UNCONFIGURED'
      );
    }

    const genericResponse = {
      message:
        'If an active account exists for that email address, password recovery instructions have been sent.',
    };

    const normalizedEmail = email.toLowerCase().trim();
    const [rows] = await executePrepared<UserRow[]>(
      'SELECT id, email, full_name, account_status FROM users WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    if (rows.length === 0 || rows[0].account_status !== 'active') {
      return genericResponse;
    }

    const user = rows[0];
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await executePrepared('UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0', [
      user.id,
    ]);
    await executePrepared(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [user.id, tokenHash, expiresAt]
    );

    const resetUrl = `${frontendOrigin.replace(/\/+$/, '')}/reset-password?token=${encodeURIComponent(rawToken)}`;
    const delivery = await emailService.sendPasswordResetEmail({
      to: user.email,
      fullName: user.full_name,
      resetUrl,
    });

    if (!delivery.sent && env.NODE_ENV !== 'production') {
      console.info(`[PasswordReset] Recovery link for ${user.email}: ${resetUrl}`);
    }

    return genericResponse;
  }

  /**
   * Validates a password reset token, updates the user's password, and revokes existing sessions.
   */
  public async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const [tokenRows] = await executePrepared<RowDataPacket[]>(
      `SELECT id, user_id, expires_at, used
       FROM password_reset_tokens
       WHERE token_hash = ?
       LIMIT 1`,
      [tokenHash]
    );

    if (tokenRows.length === 0) {
      throw AppError.badRequest(
        'This password recovery token is invalid or has expired. Please request a new link.',
        undefined,
        'RESET_TOKEN_INVALID'
      );
    }

    const record = tokenRows[0];
    if (Boolean(record.used) || new Date(record.expires_at).getTime() < Date.now()) {
      throw AppError.badRequest(
        'This password recovery token is invalid or has expired. Please request a new link.',
        undefined,
        'RESET_TOKEN_EXPIRED'
      );
    }

    const [userRows] = await executePrepared<UserRow[]>(
      'SELECT id, account_status FROM users WHERE id = ? LIMIT 1',
      [record.user_id]
    );

    if (userRows.length === 0 || userRows[0].account_status !== 'active') {
      throw AppError.forbidden(
        'Your account is not eligible for password reset. Please contact platform administration.',
        'ACCOUNT_DISABLED'
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute('UPDATE users SET password_hash = ? WHERE id = ?', [
        passwordHash,
        record.user_id,
      ]);
      await conn.execute('UPDATE password_reset_tokens SET used = 1 WHERE id = ?', [record.id]);
      await conn.execute('UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?', [
        record.user_id,
      ]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }

    revokeUserSessions(Number(record.user_id));

    return {
      message: 'Your password has been reset successfully. You can now sign in with your new password.',
    };
  }
}

export const authService = new AuthService();

