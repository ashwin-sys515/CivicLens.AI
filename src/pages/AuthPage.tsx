import React, { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AuthFlowError, MultiFactorRequiredError, AuthService } from '../services/authService';
import type { MultiFactorResolver } from 'firebase/auth';

type AuthView = 'login' | 'register' | 'reset' | 'mfa';

function errorMessage(error: unknown): string {
  if (error instanceof AuthFlowError) {
    if (error.code === 'email-verification-required') return error.message;
    if (error.code === 'mfa-failed') return error.message;
  }

  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/unsupported-first-factor') {
    return 'Email/Password sign-in is not enabled for this Firebase project.';
  }
  if (code === 'auth/weak-password') {
    return 'Choose a strong password with at least 11 characters.';
  }
  if (code === 'auth/invalid-verification-code') {
    return 'Invalid authenticator code. Check your TOTP app and try again.';
  }
  if (code === 'auth/code-expired') {
    return 'Authenticator code expired. Generate a new code from your TOTP app.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Wait a little while before trying again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'We could not create this account. Try signing in or resetting the password.';
  }
  return 'We could not complete that request. Check your details and connection, then try again.';
}

export const AuthPage: React.FC = () => {
  const [view, setView] = useState<AuthView>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const changeView = (next: AuthView) => {
    setError(null);
    setNotice(null);
    setPassword('');
    setMfaCode('');
    setMfaResolver(null);
    setView(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setNotice(null);

    try {
      if (view === 'mfa') {
        if (!mfaResolver) throw new Error('No pending authenticator challenge found.');
        await AuthService.resolveMfaSignIn(mfaResolver, mfaCode);
        setMfaCode('');
        setMfaResolver(null);
      } else if (view === 'register') {
        await AuthService.register(email, password, name);
        setPassword('');
        setView('login');
        setNotice('If the address can be registered, a verification link is on its way. Verify it before signing in.');
      } else if (view === 'reset') {
        await AuthService.requestPasswordReset(email);
        setNotice('If an account uses that address, password reset instructions are on their way.');
      } else {
        await AuthService.signIn(email, password);
        setPassword('');
      }
    } catch (submitError) {
      if (submitError instanceof MultiFactorRequiredError) {
        setMfaResolver(submitError.resolver);
        setView('mfa');
        setNotice('Enter the 6-digit code from your authenticator app to complete sign-in.');
      } else if (
        view === 'login'
        && submitError
        && typeof submitError === 'object'
        && 'code' in submitError
        && ['auth/user-not-found', 'auth/invalid-credential'].includes(String(submitError.code))
      ) {
        setPassword('');
        setView('register');
        setNotice('We could not sign you in. If you are new to CivicLens, create an account here. If you already have an account, return to sign in or reset your password.');
      } else {
        setError(errorMessage(submitError));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const title = view === 'mfa'
    ? 'Two-Factor Authentication'
    : view === 'register'
    ? 'Create your account'
    : view === 'reset'
    ? 'Reset your password'
    : 'Welcome back';

  return (
    <main className="min-h-[100dvh] bg-[#080D16] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-40 -top-32 h-96 w-96 rounded-full bg-[#FFD200]/10 blur-[110px]" />
        <div className="absolute -bottom-48 -right-24 h-[30rem] w-[30rem] rounded-full bg-cyan-400/10 blur-[130px]" />
        <div className="absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100dvh-4rem)] max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
        <section className="hidden max-w-xl lg:block">
          <div className="mb-10 inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD200] text-slate-950 shadow-lg shadow-amber-300/10">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-black tracking-tight">CivicLens</p>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">RoadRadar</p>
            </div>
          </div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold text-emerald-200">
            <ShieldCheck className="h-4 w-4" /> Protected community access
          </p>
          <h1 className="max-w-lg text-5xl font-black leading-[1.05] tracking-tight xl:text-6xl">
            Safer streets start with <span className="text-[#FFD200]">trusted reports.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-300">
            Sign in to see nearby road hazards, share verified updates, and help your community travel safely.
          </p>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <LockKeyhole className="mb-3 h-5 w-5 text-[#FFD200]" />
              <p className="text-xs font-bold">Private session</p>
              <p className="mt-1 text-[11px] leading-4 text-slate-400">Clears when this browser session ends</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <Mail className="mb-3 h-5 w-5 text-cyan-300" />
              <p className="text-xs font-bold">Verified email</p>
              <p className="mt-1 text-[11px] leading-4 text-slate-400">Confirms account ownership</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <ShieldCheck className="mb-3 h-5 w-5 text-emerald-300" />
              <p className="text-xs font-bold">Secure account</p>
              <p className="mt-1 text-[11px] leading-4 text-slate-400">Protected by Firebase Authentication</p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFD200] text-slate-950">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="font-black tracking-tight">CivicLens</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">RoadRadar</p>
            </div>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-[#111827]/95 p-6 shadow-[0_30px_100px_rgba(0,0,0,.45)] backdrop-blur-xl sm:p-8">
            <div className="mb-7">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#FFD200]/20 bg-[#FFD200]/10 text-[#FFD200]">
                {view === 'reset'
                  ? <KeyRound className="h-5 w-5" />
                  : <ShieldCheck className="h-5 w-5" />}
              </div>
              <h2 className="text-2xl font-black tracking-tight">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {view === 'mfa'
                  ? 'Enter the 6-digit verification code from your authenticator app.'
                  : view === 'register'
                  ? 'Create a commuter account. Authority access is granted separately by an administrator.'
                  : view === 'reset'
                  ? 'We’ll send reset instructions if an account is registered with this address.'
                  : 'Sign in with your email and password. Your email must be verified.'}
              </p>
            </div>

            {error && (
              <div role="alert" className="mb-5 flex gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-400/10 p-3.5 text-sm text-rose-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div role="status" aria-live="polite" className="mb-5 flex gap-2.5 rounded-2xl border border-emerald-300/25 bg-emerald-300/10 p-3.5 text-sm leading-5 text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                <span>{notice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                {view === 'mfa' ? (
                  <label className="block">
                    <span className="mb-2 block text-xs font-bold text-slate-300">6-Digit Authenticator Code</span>
                    <span className="relative block">
                      <KeyRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={6}
                        value={mfaCode}
                        onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, ''))}
                        required
                        autoFocus
                        className="w-full rounded-2xl border border-white/10 bg-slate-950/70 py-3.5 pl-11 pr-4 text-center font-mono text-lg tracking-[0.3em] text-white outline-none transition placeholder:tracking-normal placeholder:text-slate-600 focus:border-[#FFD200]/70 focus:ring-4 focus:ring-[#FFD200]/10"
                        placeholder="000000"
                      />
                    </span>
                    <span className="mt-2 block text-[11px] leading-4 text-slate-400">
                      Enter the temporary code from Google Authenticator, Authy, or your password manager.
                    </span>
                  </label>
                ) : (
                  <>
                    {view === 'register' && (
                      <label className="block">
                        <span className="mb-2 block text-xs font-bold text-slate-300">Full name</span>
                        <input
                          autoComplete="name"
                          maxLength={100}
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          required
                          className="w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#FFD200]/70 focus:ring-4 focus:ring-[#FFD200]/10"
                          placeholder="Your name"
                        />
                      </label>
                    )}
                    <label className="block">
                      <span className="mb-2 block text-xs font-bold text-slate-300">Email address</span>
                      <span className="relative block">
                        <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="email"
                          autoComplete="email"
                          maxLength={254}
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          required
                          className="w-full rounded-2xl border border-white/10 bg-slate-950/70 py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#FFD200]/70 focus:ring-4 focus:ring-[#FFD200]/10"
                          placeholder="you@example.com"
                        />
                      </span>
                    </label>
                    {view !== 'reset' && (
                      <label className="block">
                        <span className="mb-2 block text-xs font-bold text-slate-300">Password</span>
                        <span className="relative block">
                          <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            autoComplete={view === 'register' ? 'new-password' : 'current-password'}
                            minLength={view === 'register' ? 11 : undefined}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            className="w-full rounded-2xl border border-white/10 bg-slate-950/70 py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#FFD200]/70 focus:ring-4 focus:ring-[#FFD200]/10"
                            placeholder={view === 'register' ? 'At least 11 characters' : 'Your password'}
                          />
                          <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-white" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </span>
                        {view === 'register' && <span className="mt-2 block text-[11px] leading-4 text-slate-500">Choose a strong passphrase of at least 11 characters.</span>}
                      </label>
                    )}
                  </>
                )}

                <button disabled={isLoading} type="submit" className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FFD200] px-4 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-amber-300/10 transition hover:bg-amber-300 disabled:cursor-wait disabled:opacity-60">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : view === 'reset' ? <Mail className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                  {view === 'mfa' ? 'Verify Authenticator Code' : view === 'register' ? 'Create commuter account' : view === 'reset' ? 'Send reset instructions' : 'Continue securely'}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs font-semibold text-slate-400">
                  {view === 'mfa' ? (
                    <button type="button" onClick={() => changeView('login')} className="hover:text-white">Cancel & back to sign in</button>
                  ) : view === 'register' ? (
                    <button type="button" onClick={() => changeView('login')} className="hover:text-white">Already registered? Sign in</button>
                  ) : (
                    <button type="button" onClick={() => changeView('register')} className="hover:text-white">Create commuter account</button>
                  )}
                  {view !== 'mfa' && (view === 'reset' ? (
                    <button type="button" onClick={() => changeView('login')} className="hover:text-white">Back to sign in</button>
                  ) : view === 'login' ? (
                    <button type="button" onClick={() => changeView('reset')} className="hover:text-[#FFD200]">Forgot password?</button>
                  ) : null)}
                </div>
            </form>
          </div>

          <p className="mx-auto mt-5 max-w-sm text-center text-[11px] leading-5 text-slate-500">
            Your session lasts only while this browser session is open. Verify your email before signing in.
          </p>
        </section>
      </div>
    </main>
  );
};
