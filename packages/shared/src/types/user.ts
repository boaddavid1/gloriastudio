import { UserRole } from './roles';

export type AccountStatus = 'active' | 'suspended' | 'pending' | 'deactivated';

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt?: string;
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

