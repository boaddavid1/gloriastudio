import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AuthService } from '../../services/authService';

export interface AuthViewProps {
  initialMode?: 'login' | 'register';
}

function getDashboardRouteForUser(role?: string, email?: string): string {
  if (role === 'admin' || role === 'super_admin' || email?.toLowerCase() === 'dwamena@admin.com') {
    return '/admin/dashboard';
  }
  if (role === 'instructor') {
    return '/instructor/dashboard';
  }
  return '/student/dashboard';
}

export const AuthView: React.FC<AuthViewProps> = ({ initialMode = 'login' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isLoading: isAuthLoading, login, register, refreshSession } = useAuth();
  const [isRegister, setIsRegister] = useState(initialMode === 'register');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleRedirecting, setIsGoogleRedirecting] = useState(false);
  const [googleRedirectEnabled, setGoogleRedirectEnabled] = useState<boolean | null>(null);
  const [loggedInRole, setLoggedInRole] = useState<string>('student');
  const handledGoogleCallbackRef = useRef(false);

  useEffect(() => {
    setIsRegister(initialMode === 'register');
  }, [initialMode]);

  useEffect(() => {
    let active = true;
    AuthService.getProviders()
      .then((status) => {
        if (active) {
          setGoogleRedirectEnabled(Boolean(status.googleRedirectEnabled));
        }
      })
      .catch(() => {
        // Ignore if backend is unreachable on mount
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const oauthError = searchParams.get('auth_error');
    const googleSuccess = searchParams.get('google_auth') === 'success';
    const redirectTo = searchParams.get('redirect_to');

    if (oauthError) {
      setAuthError(oauthError);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('auth_error');
      setSearchParams(nextParams, { replace: true });
      return;
    }

    if (googleSuccess && !handledGoogleCallbackRef.current) {
      if (isAuthLoading) {
        return;
      }

      handledGoogleCallbackRef.current = true;
      let active = true;

      const completeGoogleSession = async () => {
        setIsSubmitting(true);
        try {
          let profile = user;
          if (!profile) {
            AuthService.clearLocalSession();
            profile = await refreshSession();
          }

          if (!active) return;

          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete('google_auth');
          nextParams.delete('redirect_to');
          setSearchParams(nextParams, { replace: true });

          if (!profile) {
            setAuthError(
              'Google authentication completed, but your session could not be restored. Please ensure cookies are enabled and try again.'
            );
            return;
          }

          setLoggedInRole(profile.role);
          setFullName(profile.fullName);
          setEmail(profile.email);
          setIsSubmitted(true);

          const targetPath =
            redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')
              ? redirectTo
              : getDashboardRouteForUser(profile.role, profile.email);

          setTimeout(() => {
            navigate(targetPath, { replace: true });
          }, 600);
        } finally {
          if (active) setIsSubmitting(false);
        }
      };

      void completeGoogleSession();

      return () => {
        active = false;
      };
    }
  }, [searchParams, setSearchParams, refreshSession, navigate, user, isAuthLoading]);

  const handleGoogleAuth = () => {
    setAuthError(null);
    setErrors({});

    if (googleRedirectEnabled === false) {
      setAuthError(
        'Google Sign-In is not configured on the server yet. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.'
      );
      return;
    }

    const fromState = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
    setIsGoogleRedirecting(true);
    const url = AuthService.getGoogleAuthUrl({
      mode: isRegister ? 'register' : 'login',
      redirectTo: fromState,
    });
    window.location.assign(url);
  };

  const toggleMode = (signUp: boolean) => {
    setIsRegister(signUp);
    setErrors({});
    setAuthError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const newErrors: Record<string, string> = {};

    if (isRegister && !fullName.trim()) {
      newErrors.fullName = 'Full legal or academic name is required';
    }

    if (!email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please provide a valid email format';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must contain at least 8 characters';
    }

    if (isRegister && !termsAccepted) {
      newErrors.terms = 'You must accept the academic participation terms';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);
      try {
        if (isRegister) {
          // Public registrations always create STUDENT accounts.
          const newUser = await register({
            fullName,
            email,
            password,
            role: 'student',
          });
          setLoggedInRole(newUser.role);
          setIsSubmitted(true);
          setTimeout(() => {
            navigate('/student/dashboard');
          }, 800);
        } else {
          const user = await login({
            email,
            password,
          });
          setLoggedInRole(user.role);
          setIsSubmitted(true);
          const targetDashboard = getDashboardRouteForUser(user.role, user.email);
          setTimeout(() => {
            navigate(targetDashboard);
          }, 800);
        }
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error
            ? err.message
            : 'Authentication service unavailable. Please check your network or try again.';
        setAuthError(errorMsg);
      } finally {
        setIsSubmitting(false);
      }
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
            Building the future with <span>AI and code</span>
          </h2>
          <p>
            {isRegister
              ? 'Join technical and creative learners across Africa. Access browser-native code labs, media pipelines, and mentor critiques.'
              : 'Sign in to your workspace and pick up where your code and media projects left off.'}
          </p>
        </div>

        <div className="auth-mini" aria-hidden="true">
          <div className="auth-c auth-c t">
            <b>Code Runs</b>
            <big>520k+</big>
          </div>
          <div className="auth-c auth-c d">
            <b>Active Labs</b>
            <big>120+</big>
          </div>
          <div className="auth-c auth-c l auth-c t">
            <b>Mastery</b>
            <big>100%</big>
          </div>
        </div>

        <div className="auth-quote">
          “Their browser-native code sandbox and AI mentorship completely reshaped how I architect systems. Resilient, practical, and fast.”
          <small>Rated 4.9/5 by 4,900+ learners across Africa</small>
        </div>
      </aside>

      {/* Right Form & Interactive Area */}
      <main className="auth-main">
        <div className="auth-top">
          <span className="mono">{isRegister ? 'Have an account?' : 'New here?'}</span>
          <a
            href={isRegister ? '/login' : '/register'}
            onClick={(e) => {
              e.preventDefault();
              toggleMode(!isRegister);
            }}
            className="mono"
          >
            {isRegister ? 'Sign in' : 'Create account'}
          </a>
        </div>

        <div className="auth-box">
          {/* Segmented Tab Controls */}
          <div className="auth-tabs mono" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => toggleMode(false)}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => toggleMode(true)}
            >
              Sign up
            </button>
          </div>

          {!isSubmitted ? (
            <div>
              {/* Heading level 1 with accessible titles for testing and screen readers */}
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-studio-ink mb-1">
                {isRegister ? 'Create Your Learner Profile' : 'Sign In to Your Workspace'}
              </h1>
              <p className="auth-lead">
                {isRegister
                  ? 'Start with a free learner workspace. No payment details required.'
                  : 'Enter your academic credentials to open your courses, code labs, and media tools.'}
              </p>

              {/* Social Login Buttons */}
              <div className="auth-social">
                <button
                  type="button"
                  className="auth-sb"
                  onClick={handleGoogleAuth}
                  disabled={isSubmitting || isGoogleRedirecting}
                  aria-label={isRegister ? 'Sign up with Google' : 'Sign in with Google'}
                  title={isRegister ? 'Continue with Google' : 'Sign in with Google'}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.3h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.6 14.7a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 7.3l3.8 3c.9-2.7 3.4-5.5 6.4-5.5z"
                    />
                  </svg>
                  <span>{isGoogleRedirecting ? 'Connecting...' : 'Google'}</span>
                </button>
                <button
                  type="button"
                  className="auth-sb"
                  onClick={() => {
                    setEmail('instructor@gloriastudio.org');
                    setPassword('Secret123!');
                  }}
                  title="Auto-fill Demo Instructor Credentials"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="#0d0d0d" aria-hidden="true">
                    <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.700-.3-5.500-1.300-5.500-5.800 0-1.300.5-2.300 1.200-3.100-.1-.3-.5-1.500.1-3.200 0 0 1-.3 3.300 1.200a11.500 11.500 0 0 1 6 0c2.300-1.500 3.300-1.200 3.300-1.200.7 1.700.2 2.900.1 3.200.8.800 1.200 1.900 1.200 3.100 0 4.500-2.800 5.500-5.500 5.800.4.400.8 1.100.8 2.200v3.300c0 .3.200.7.800.6A12 12 0 0 0 12 .3z" />
                  </svg>
                  <span>GitHub</span>
                </button>
              </div>

              <div className="auth-or mono">or with academic email</div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} noValidate>
                {/* Full Legal Name (Sign Up only) */}
                {isRegister && (
                  <label className="auth-field">
                    <span>
                      <span>Full Name</span>
                    </span>
                    <input
                      type="text"
                      id="name"
                      aria-label="Full Name"
                      className="auth-input"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) setErrors({ ...errors, fullName: '' });
                      }}
                      placeholder="Ama Mensah"
                      aria-invalid={!!errors.fullName}
                    />
                    {errors.fullName && <div className="auth-err">{errors.fullName}</div>}
                  </label>
                )}

                {/* Academic Email Address */}
                <label className="auth-field">
                  <span>
                    <span>Academic Email Address</span>
                  </span>
                  <input
                    type="email"
                    id="email"
                    aria-label="Academic Email Address"
                    className="auth-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors({ ...errors, email: '' });
                    }}
                    placeholder="learner@vanguardstudio.org"
                    aria-invalid={!!errors.email}
                  />
                  {errors.email && <div className="auth-err">{errors.email}</div>}
                </label>

                {/* Password with Show/Hide toggle */}
                <label className="auth-field">
                  <span>
                    <span>Password</span>
                    {!isRegister && (
                      <Link to="/forgot-password">Forgot password?</Link>
                    )}
                  </span>
                  <div className="auth-in">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="pw"
                      aria-label="Password"
                      className="auth-input"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors({ ...errors, password: '' });
                      }}
                      placeholder="••••••••"
                      aria-invalid={!!errors.password}
                    />
                    <button
                      type="button"
                      className="auth-eye"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {errors.password && <div className="auth-err">{errors.password}</div>}
                </label>

                {/* Terms and Honor Code Checkbox (Sign Up only) */}
                {isRegister && (
                  <div className="auth-chk">
                    <input
                      type="checkbox"
                      id="terms"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        if (errors.terms) setErrors({ ...errors, terms: '' });
                      }}
                    />
                    <label htmlFor="terms">
                      I agree to the Terms of Service, Academic Honor Code, and Privacy Policy.
                    </label>
                  </div>
                )}
                {isRegister && errors.terms && (
                  <div className="auth-err -mt-2 mb-3">{errors.terms}</div>
                )}

                {/* Submit Action Button */}
                <button
                  type="submit"
                  className="auth-go mt-2"
                  disabled={isSubmitting}
                  aria-label={isRegister ? 'Create Account' : 'Sign In'}
                >
                  <span>{isSubmitting ? 'Authenticating...' : isRegister ? 'Create Account' : 'Sign In'}</span>
                  <i>{isSubmitting ? <span className="ring sm" aria-hidden="true" /> : '↗'}</i>
                </button>
              </form>

              {/* Real error message from backend */}
              {authError && (
                <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-2" role="alert">
                  <div className="flex items-center space-x-1.5 font-semibold text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      {authError.toLowerCase().includes('database')
                        ? 'Database Service Offline'
                        : 'Authentication Error'}
                    </span>
                  </div>
                  <p className="text-[12px] leading-relaxed">{authError}</p>
                  {authError.toLowerCase().includes('database') && (
                    <div className="pt-2 border-t border-rose-200/70 text-[11px] text-rose-800 space-y-1">
                      <p className="font-semibold">Troubleshooting Steps:</p>
                      <ul className="list-disc list-inside space-y-0.5 text-rose-700">
                        <li>Ensure MySQL server is installed and running on port 3306.</li>
                        <li>Verify your database password and settings in <code className="font-mono bg-rose-100 px-1 py-0.5 rounded">.env</code>.</li>
                        <li>Run database migrations with: <code className="font-mono bg-rose-100 px-1 py-0.5 rounded">npm run db:migrate</code>.</li>
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Success confirmation state */
            <div className="auth-done">
              <div className="badge">✓</div>
              <h2 className="text-2xl font-bold text-studio-ink">
                {isRegister ? 'Profile Created!' : "You're Signed In"}
              </h2>
              <p className="auth-lead">
                {isRegister
                  ? `Welcome, ${fullName.trim() || 'Learner'}. Your student workspace is ready.`
                  : 'Welcome back. Redirecting you to your active learning workspace...'}
              </p>
              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  className="auth-go"
                  onClick={() =>
                    navigate(getDashboardRouteForUser(loggedInRole, email))
                  }
                >
                  <span>Enter Dashboard</span>
                  <i>↗</i>
                </button>
                <button
                  type="button"
                  className="w-full text-center text-xs text-studio-mute hover:text-studio-ink py-2"
                  onClick={() => setIsSubmitted(false)}
                >
                  Back to Sign In
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
