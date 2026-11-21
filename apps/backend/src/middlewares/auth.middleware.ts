import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole, Permission, hasRolePermission, AccountStatus } from '@elearning/shared';
import { env } from '../config/env';
import { AppError } from '../errors/app-error';

export interface AuthenticatedUserPayload {
  id: number;
  email: string;
  role: UserRole;
  fullName: string;
  accountStatus: AccountStatus;
}

// Augment Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUserPayload;
    }
  }
}

/**
 * Middleware that verifies the JWT access token from HTTP-only cookie or Authorization header.
 * Enforces account status checks.
 */
export function authenticateToken(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const headerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const cookieToken = req.cookies?.accessToken || null;
  const token = cookieToken || headerToken;

  if (!token) {
    return next(AppError.unauthorized('Authentication token required'));
  }

  try {
    const decoded = (jwt.verify(token, env.JWT_SECRET) as unknown) as {
      sub: number;
      email: string;
      role: UserRole;
      fullName: string;
      accountStatus?: AccountStatus;
    };

    const status = decoded.accountStatus || 'active';
    if (status !== 'active') {
      return next(
        AppError.forbidden(
          'Your account has been disabled or suspended. Please contact platform administration.',
          'ACCOUNT_DISABLED'
        )
      );
    }

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      fullName: decoded.fullName,
      accountStatus: status,
    };

    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(AppError.unauthorized('Authentication token has expired', 'TOKEN_EXPIRED'));
    }
    return next(AppError.unauthorized('Invalid authentication token', 'TOKEN_INVALID'));
  }
}

export const authenticate = authenticateToken;

/**
 * Optional middleware that extracts and verifies JWT access token if present.
 * Does not block unauthenticated requests.
 */
export function optionalAuthenticateToken(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const headerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const cookieToken = req.cookies?.accessToken || null;
  const token = cookieToken || headerToken;

  if (!token) {
    return next();
  }

  try {
    const decoded = (jwt.verify(token, env.JWT_SECRET) as unknown) as {
      sub: number;
      email: string;
      role: UserRole;
      fullName: string;
      accountStatus?: AccountStatus;
    };

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      fullName: decoded.fullName,
      accountStatus: decoded.accountStatus || 'active',
    };
  } catch {
    // Silently continue for unauthenticated/expired visitors on public routes
  }

  next();
}

/**
 * Middleware enforcing that the authenticated user possesses one of the allowed roles.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden(
          `Access restricted: requires one of [${allowedRoles.join(', ')}] role`,
          'ROLE_FORBIDDEN'
        )
      );
    }

    next();
  };
}

/**
 * Middleware enforcing fine-grained permission control using the role-permission matrix.
 */
export function requirePermission(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }

    const permitted = hasRolePermission(req.user.role, permission);
    if (!permitted) {
      return next(
        AppError.forbidden(
          `Access denied: role '${req.user.role}' lacks permission '${permission}'`,
          'PERMISSION_DENIED'
        )
      );
    }

    next();
  };
}

/**
 * Middleware enforcing User Isolation:
 * Prevents a user from accessing another user's private data by altering URL or body identifiers.
 * Only the owner of the resource or a system administrator can access the resource.
 */
export function requireSelfOrAdmin(paramKey = 'id') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }

    const rawId = req.params[paramKey] ?? req.body?.[paramKey];
    const targetUserId = parseInt(String(rawId), 10);

    if (isNaN(targetUserId)) {
      return next(AppError.badRequest(`Invalid user identifier in parameter '${paramKey}'`));
    }

    if (req.user.role !== UserRole.ADMIN && req.user.id !== targetUserId) {
      return next(
        AppError.forbidden(
          "Access denied: You cannot access or modify another user's private records",
          'USER_ISOLATION_VIOLATION'
        )
      );
    }

    next();
  };
}
