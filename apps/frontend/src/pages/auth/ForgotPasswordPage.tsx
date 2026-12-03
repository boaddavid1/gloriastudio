import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Mail, ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please provide a valid registered email address');
      return;
    }

    setError(null);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
    }, 600);
  };

  return (
    <div className="min-h-[80vh] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-4 text-center">
        <Link to="/" className="inline-flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-electric-600/10 border border-electric-500/20 text-electric-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <span className="text-xl font-extrabold text-white tracking-tight">VANGUARD STUDIO</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Reset Account Password
        </h1>
        <p className="text-xs text-slate-400">
          Enter your registered email address to receive secure recovery instructions.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-surface-900 border border-surface-700/80 rounded-2xl p-6 sm:p-8 shadow-card space-y-6">
          <div className="p-3.5 rounded-xl bg-surface-950/80 border border-surface-700/80 text-xs text-slate-300 flex items-start space-x-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Password Recovery Service: </span>
              <span className="text-slate-400">
                In Phase 3, password reset tokens and transactional email delivery (<code className="text-slate-300 font-mono">POST /api/v1/auth/forgot-password</code>) will be wired.
              </span>
            </div>
          </div>

          {isSubmitted ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Recovery Request Received</h3>
              <p className="text-xs text-slate-300 leading-relaxed max-w-xs mx-auto">
                If an account exists for <span className="font-semibold text-white">{email}</span>, password reset instructions will be dispatched.
              </p>
              <div className="pt-2">
                <Link to="/login">
                  <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
                    Return to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Registered Email Address"
                type="email"
                placeholder="name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                errorMessage={error || undefined}
                leftIcon={<Mail className="w-4 h-4" />}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                isLoading={isLoading}
              >
                Send Recovery Instructions
              </Button>
            </form>
          )}

          <div className="pt-4 border-t border-surface-800 text-center text-xs text-slate-400">
            <Link to="/login" className="inline-flex items-center space-x-1.5 text-slate-300 hover:text-white">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

