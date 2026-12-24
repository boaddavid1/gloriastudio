import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { AuthService } from '../../services/authService';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(() => searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const queryToken = searchParams.get('token');
    if (queryToken && !token) {
      setToken(queryToken);
    }
  }, [searchParams, token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors: Record<string, string> = {};

    if (!token.trim() || token.trim().length < 16) {
      nextErrors.token = 'Please provide a valid recovery token';
    }
    if (!newPassword) {
      nextErrors.newPassword = 'New password is required';
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = 'Password must contain at least 8 characters';
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await AuthService.resetPassword({
        token: token.trim(),
        newPassword,
      });
      setIsSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 1200);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to reset password. The recovery token may be invalid or expired.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap font-tight selection:bg-studio-lime selection:text-studio-ink">
      <aside className="auth-side">
        <Link to="/" className="auth-logo">
          <svg width="22" height="18" viewBox="0 0 22 18" fill="#fff" aria-hidden="true">
            <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
          </svg>
          <span className="font-extrabold tracking-tight">VANGUARD</span>
          <span className="mono text-[10px] px-1.5 py-0.5 rounded bg-white/20 ml-1">STUDIO</span>
        </Link>

        <div>
          <h2 className="auth-side-title">
            Set a fresh <span>password</span>
          </h2>
          <p>
            Choose a strong password of at least 8 characters. Active sessions will be refreshed
            automatically once updated.
          </p>
        </div>

        <div className="auth-mini" aria-hidden="true">
          <div className="auth-c auth-c t">
            <b>Min Length</b>
            <big>8+</big>
          </div>
          <div className="auth-c auth-c d">
            <b>Single-Use</b>
            <big>1x</big>
          </div>
          <div className="auth-c auth-c l auth-c t">
            <b>Encrypted</b>
            <big>bcrypt</big>
          </div>
        </div>

        <div className="auth-quote">
          “Security tokens expire in 15 minutes and invalidate previous sessions as soon as your
          password is updated.”
          <small>Vanguard Studio Account Security</small>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-top">
          <span className="mono">Need a new link?</span>
          <Link to="/forgot-password" className="mono">
            Request reset
          </Link>
        </div>

        <div className="auth-box">
          {!isSuccess ? (
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-studio-ink mb-1">
                Create New Password
              </h1>
              <p className="auth-lead">
                Enter your recovery token and choose a new password for your Vanguard Studio account.
              </p>

              <form onSubmit={handleSubmit} noValidate>
                <label className="auth-field">
                  <span>
                    <span>Recovery Token</span>
                  </span>
                  <input
                    type="text"
                    id="reset-token"
                    aria-label="Recovery Token"
                    className="auth-input font-mono text-xs"
                    value={token}
                    onChange={(e) => {
                      setToken(e.target.value);
                      if (errors.token) setErrors({ ...errors, token: '' });
                    }}
                    placeholder="Paste the token from your recovery link"
                    aria-invalid={!!errors.token}
                  />
                  {errors.token && <div className="auth-err">{errors.token}</div>}
                </label>

                <label className="auth-field">
                  <span>
                    <span>New Password</span>
                  </span>
                  <div className="auth-in">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="new-password"
                      aria-label="New Password"
                      className="auth-input"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (errors.newPassword) setErrors({ ...errors, newPassword: '' });
                      }}
                      placeholder="••••••••"
                      aria-invalid={!!errors.newPassword}
                    />
                    <button
                      type="button"
                      className="auth-eye"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {errors.newPassword && <div className="auth-err">{errors.newPassword}</div>}
                </label>

                <label className="auth-field">
                  <span>
                    <span>Confirm New Password</span>
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="confirm-password"
                    aria-label="Confirm New Password"
                    className="auth-input"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
                    }}
                    placeholder="••••••••"
                    aria-invalid={!!errors.confirmPassword}
                  />
                  {errors.confirmPassword && (
                    <div className="auth-err">{errors.confirmPassword}</div>
                  )}
                </label>

                <button
                  type="submit"
                  className="auth-go mt-2"
                  disabled={isSubmitting}
                  aria-label="Update Password"
                >
                  <span>{isSubmitting ? 'Updating...' : 'Update Password'}</span>
                  <i>{isSubmitting ? <span className="ring sm" aria-hidden="true" /> : '↗'}</i>
                </button>
              </form>

              {submitError && (
                <div
                  className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5"
                  role="alert"
                >
                  <div className="flex items-center space-x-1.5 font-semibold text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Reset Error</span>
                  </div>
                  <p className="text-[12px] leading-relaxed">{submitError}</p>
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-200 text-center text-xs text-studio-mute">
                <Link to="/login" className="hover:text-studio-ink font-medium">
                  &larr; Back to Sign In
                </Link>
              </div>
            </div>
          ) : (
            <div className="auth-done">
              <div className="badge">✓</div>
              <h1 className="text-2xl font-bold text-studio-ink">Password Updated!</h1>
              <p className="auth-lead">
                Your password has been updated successfully. Redirecting you to Sign In...
              </p>
              <div className="space-y-3 pt-2">
                <Link to="/login" className="auth-go">
                  <span>Continue to Sign In</span>
                  <i>↗</i>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ResetPasswordPage;
