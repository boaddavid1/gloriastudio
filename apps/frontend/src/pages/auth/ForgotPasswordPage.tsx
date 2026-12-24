import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { AuthService } from '../../services/authService';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    AuthService.getProviders()
      .then((status) => {
        if (active && typeof status.emailConfigured === 'boolean') {
          setEmailConfigured(status.emailConfigured);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestError(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Email address is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please provide a valid registered email address');
      return;
    }

    setEmailError(null);
    setIsSubmitting(true);
    try {
      const res = await AuthService.forgotPassword(trimmed);
      setServerMessage(
        res?.message ||
          `If an active account exists for ${trimmed}, password recovery instructions have been sent.`
      );
      setIsSubmitted(true);
    } catch (err: unknown) {
      setRequestError(
        err instanceof Error
          ? err.message
          : 'Unable to process password recovery request right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap font-tight selection:bg-studio-lime selection:text-studio-ink">
      {/* Left Branding & Highlights Panel */}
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
            Recover access to your <span>workspace</span>
          </h2>
          <p>
            Request a time-limited recovery link to set a new password and get straight back to your
            courses, labs, and assessments.
          </p>
        </div>

        <div className="auth-mini" aria-hidden="true">
          <div className="auth-c auth-c t">
            <b>Link Expiry</b>
            <big>15m</big>
          </div>
          <div className="auth-c auth-c d">
            <b>Token Hash</b>
            <big>SHA-256</big>
          </div>
          <div className="auth-c auth-c l auth-c t">
            <b>Protected</b>
            <big>100%</big>
          </div>
        </div>

        <div className="auth-quote">
          “Signed up with Google? You can skip password recovery anytime and sign straight back in
          using the Google button on the Sign In page.”
          <small>Vanguard Studio Account Security</small>
        </div>
      </aside>

      {/* Right Recovery Form */}
      <main className="auth-main">
        <div className="auth-top">
          <span className="mono">Remembered your password?</span>
          <Link to="/login" className="mono">
            Sign in
          </Link>
        </div>

        <div className="auth-box">
          {!isSubmitted ? (
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-studio-ink mb-1">
                Reset Account Password
              </h1>
              <p className="auth-lead">
                Enter your registered academic email address and we will send secure password
                recovery instructions.
              </p>

              {emailConfigured === false && (
                <div
                  className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1"
                  role="status"
                >
                  <div className="flex items-center space-x-1.5 font-semibold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Email Delivery Not Configured</span>
                  </div>
                  <p className="text-[12px] leading-relaxed">
                    The server has not configured SMTP or Resend environment variables yet. Add{' '}
                    <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">SMTP_HOST</code>,{' '}
                    <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">SMTP_USER</code>,{' '}
                    and{' '}
                    <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">SMTP_PASS</code>{' '}
                    in your deployment environment and redeploy.
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                <label className="auth-field">
                  <span>
                    <span>Registered Email Address</span>
                  </span>
                  <input
                    type="email"
                    id="recovery-email"
                    aria-label="Registered Email Address"
                    className="auth-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    placeholder="learner@vanguardstudio.org"
                    aria-invalid={!!emailError}
                  />
                  {emailError && <div className="auth-err">{emailError}</div>}
                </label>

                <button
                  type="submit"
                  className="auth-go mt-2"
                  disabled={isSubmitting}
                  aria-label="Send Recovery Instructions"
                >
                  <span>{isSubmitting ? 'Sending...' : 'Send Recovery Instructions'}</span>
                  <i>{isSubmitting ? <span className="ring sm" aria-hidden="true" /> : '↗'}</i>
                </button>
              </form>

              {requestError && (
                <div
                  className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5"
                  role="alert"
                >
                  <div className="flex items-center space-x-1.5 font-semibold text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Recovery Request Failed</span>
                  </div>
                  <p className="text-[12px] leading-relaxed">{requestError}</p>
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-studio-mute">
                <Link to="/login" className="hover:text-studio-ink font-medium">
                  &larr; Back to Sign In
                </Link>
                <Link to="/reset-password" className="hover:text-studio-ink font-medium">
                  Have a reset token?
                </Link>
              </div>
            </div>
          ) : (
            <div className="auth-done">
              <div className="badge">✓</div>
              <h1 className="text-2xl font-bold text-studio-ink">Check Your Email</h1>
              <p className="auth-lead">
                {serverMessage ||
                  `If an active account exists for ${email.trim()}, password recovery instructions have been sent.`}
              </p>
              <div className="space-y-3 pt-2">
                <Link to="/reset-password" className="auth-go">
                  <span>Enter Recovery Token</span>
                  <i>↗</i>
                </Link>
                <Link
                  to="/login"
                  className="block w-full text-center text-xs text-studio-mute hover:text-studio-ink py-2"
                >
                  Return to Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ForgotPasswordPage;
