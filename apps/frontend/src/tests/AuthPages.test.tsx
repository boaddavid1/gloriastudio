import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

describe('Authentication Interfaces', () => {
  describe('LoginPage', () => {
    it('renders login form with accessible labels and action button', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </BrowserRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Sign In to Your Workspace/i);
      expect(screen.getByLabelText(/Academic Email Address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Sign In$/i })).toBeInTheDocument();
    });

    it('shows validation errors when submitting empty form', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </BrowserRouter>
      );

      const submitButton = screen.getByRole('button', { name: /^Sign In$/i });
      fireEvent.click(submitButton);

      expect(screen.getByText(/Email address is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
    });
  });

  describe('RegisterPage', () => {
    it('renders registration form with learner profile inputs and submit button', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <RegisterPage />
          </AuthProvider>
        </BrowserRouter>
      );

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Create Your Learner Profile/i);
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Academic Email Address/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Create Account$/i })).toBeInTheDocument();
    });
  });
});

