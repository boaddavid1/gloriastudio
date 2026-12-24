import { UserRole } from './roles';

export type AccountStatus = 'active' | 'suspended' | 'pending' | 'deactivated';
export type AuthProvider = 'local' | 'google';

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  authProvider?: AuthProvider;
  avatarUrl?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthProvidersStatus {
  googleEnabled: boolean;
  googleRedirectEnabled: boolean;
  googleClientId?: string;
  emailConfigured?: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresInSeconds: number;
}

export interface AuthSessionResponse {
  user: UserProfile;
  tokens: AuthTokens;
}

