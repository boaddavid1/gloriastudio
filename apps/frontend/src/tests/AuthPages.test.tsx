import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { AuthService } from '../services/authService';
import { UserRole } from '@elearning/shared';

describe('Authentication Interfaces', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(AuthService, 'me').mockRejectedValue(new Error('Unauthenticated'));
    vi.spyOn(AuthService, 'getProviders').mockResolvedValue({
      googleEnabled: true,
      googleRedirectEnabled: true,
      googleClientId: 'test-client-id',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('LoginPage', () => {
    it('renders login form with accessible labels and action button', () => {
      render(
        <MemoryRouter initialEntries={['/login']}>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Sign In to Your Workspace/i);
      expect(screen.getByLabelText(/Academic Email Address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Sign In$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sign in with Google/i })).toBeInTheDocument();
    });

    it('shows validation errors when submitting empty form', () => {
      render(
        <MemoryRouter initialEntries={['/login']}>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      const submitButton = screen.getByRole('button', { name: /^Sign In$/i });
      fireEvent.click(submitButton);

      expect(screen.getByText(/Email address is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
    });

    it('starts Google OAuth flow in login mode when Google button is clicked', async () => {
      const assignMock = vi.fn();
      vi.stubGlobal('location', {
        ...window.location,
        origin: 'http://localhost:5173',
        assign: assignMock,
      });

      render(
        <MemoryRouter initialEntries={['/login']}>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      const googleBtn = screen.getByRole('button', { name: /Sign in with Google/i });
      await waitFor(() => expect(AuthService.getProviders).toHaveBeenCalled());

      fireEvent.click(googleBtn);
      expect(assignMock).toHaveBeenCalledTimes(1);
      expect(assignMock.mock.calls[0][0]).toContain('/auth/google?mode=login');
    });

    it('shows configuration error when Google OAuth is not configured on backend', async () => {
      vi.spyOn(AuthService, 'getProviders').mockResolvedValue({
        googleEnabled: false,
        googleRedirectEnabled: false,
      });

      render(
        <MemoryRouter initialEntries={['/login']}>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await waitFor(() => expect(AuthService.getProviders).toHaveBeenCalled());
      fireEvent.click(screen.getByRole('button', { name: /Sign in with Google/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /Google Sign-In is not configured on the server yet/i
      );
    });

    it('completes Google callback on /login?google_auth=success', async () => {
      vi.spyOn(AuthService, 'me').mockResolvedValue({
        id: 55,
        email: 'google.learner@vanguard.org',
        fullName: 'Google Learner',
        role: UserRole.STUDENT,
        accountStatus: 'active',
        authProvider: 'google',
        createdAt: new Date().toISOString(),
      });

      render(
        <MemoryRouter initialEntries={['/login?google_auth=success']}>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(await screen.findByText(/You're Signed In/i)).toBeInTheDocument();
    });

    it('displays OAuth error message from auth_error query parameter', async () => {
      render(
        <MemoryRouter initialEntries={['/login?auth_error=Google%20sign-in%20was%20cancelled.']}>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(/Google sign-in was cancelled\./i);
    });
  });

  describe('RegisterPage', () => {
    it('renders registration form with learner profile inputs, Google button, and submit button', () => {
      render(
        <MemoryRouter initialEntries={['/register']}>
          <AuthProvider>
            <RegisterPage />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Create Your Learner Profile/i);
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Academic Email Address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Create Account$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sign up with Google/i })).toBeInTheDocument();
    });

    it('starts Google OAuth flow in register mode when Google button is clicked', async () => {
      const assignMock = vi.fn();
      vi.stubGlobal('location', {
        ...window.location,
        origin: 'http://localhost:5173',
        assign: assignMock,
      });

      render(
        <MemoryRouter initialEntries={['/register']}>
          <AuthProvider>
            <RegisterPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await waitFor(() => expect(AuthService.getProviders).toHaveBeenCalled());
      fireEvent.click(screen.getByRole('button', { name: /Sign up with Google/i }));

      expect(assignMock).toHaveBeenCalledTimes(1);
      expect(assignMock.mock.calls[0][0]).toContain('/auth/google?mode=register');
    });
  });

  describe('ForgotPasswordPage & ResetPasswordPage', () => {
    it('submits forgot-password email to AuthService and shows confirmation', async () => {
      const forgotSpy = vi.spyOn(AuthService, 'forgotPassword').mockResolvedValue({
        message: 'If an active account exists for learner@vanguardstudio.org, instructions have been sent.',
      });

      render(
        <MemoryRouter initialEntries={['/forgot-password']}>
          <AuthProvider>
            <ForgotPasswordPage />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Reset Account Password/i);
      fireEvent.change(screen.getByLabelText(/Registered Email Address/i), {
        target: { value: 'learner@vanguardstudio.org' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Send Recovery Instructions/i }));

      await waitFor(() => expect(forgotSpy).toHaveBeenCalledWith('learner@vanguardstudio.org'));
      expect(await screen.findByText(/Check Your Email/i)).toBeInTheDocument();
    });

    it('pre-fills token from query string and resets password on ResetPasswordPage', async () => {
      const resetSpy = vi.spyOn(AuthService, 'resetPassword').mockResolvedValue({
        message: 'Your password has been reset successfully.',
      });
      const mockToken = 'b'.repeat(64);

      render(
        <MemoryRouter initialEntries={[`/reset-password?token=${mockToken}`]}>
          <AuthProvider>
            <ResetPasswordPage />
          </AuthProvider>
        </MemoryRouter>
      );

      expect(screen.getByLabelText(/Recovery Token/i)).toHaveValue(mockToken);
      fireEvent.change(screen.getByLabelText(/^New Password/i), {
        target: { value: 'StrongNewPass123!' },
      });
      fireEvent.change(screen.getByLabelText(/Confirm New Password/i), {
        target: { value: 'StrongNewPass123!' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Update Password/i }));

      await waitFor(() =>
        expect(resetSpy).toHaveBeenCalledWith({
          token: mockToken,
          newPassword: 'StrongNewPass123!',
        })
      );
      expect(await screen.findByText(/Password Updated!/i)).toBeInTheDocument();
    });
  });
});

