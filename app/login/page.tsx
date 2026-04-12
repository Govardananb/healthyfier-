'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from '@/lib/firebase';
import { isOnboarded } from '@/lib/storage';

async function redirectAfterAuth(uid: string, router: ReturnType<typeof useRouter>) {
  const done = await isOnboarded(uid);
  router.replace(done ? '/home' : '/setup');
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        await redirectAfterAuth(cred.user.uid, router);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (name) await updateProfile(cred.user, { displayName: name });
        await redirectAfterAuth(cred.user.uid, router);
      }
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Authentication failed';
      setError(
        msg.includes('user-not-found') || msg.includes('wrong-password')
          ? 'Invalid email or password'
          : msg.includes('email-already-in-use')
          ? 'An account with this email already exists'
          : msg.includes('weak-password')
          ? 'Password must be at least 6 characters'
          : 'Authentication failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await redirectAfterAuth(cred.user.uid, router);
    } catch {
      setError('Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center relative overflow-hidden px-6">
      {/* Decorative blobs */}
      <div className="fixed -top-32 -right-32 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed -bottom-32 -left-32 w-96 h-96 bg-secondary-container/15 rounded-full blur-3xl pointer-events-none" />

      <main className="w-full max-w-sm animate-fade-up">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mb-5 shadow-xl shadow-primary/20">
            <span className="material-symbols-outlined text-white text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>eco</span>
          </div>
          <h2 className="text-primary text-xl font-extrabold tracking-tight">Healthyfier</h2>
        </div>

        {/* Headline */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-on-background tracking-tight mb-2">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p className="text-on-surface-variant font-medium">
            {mode === 'login' ? 'Please sign in to continue' : 'Start your nutrition journey'}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-surface-container rounded-2xl p-1 mb-7">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError(''); }}
              className={`flex-1 py-2-5 py-[10px] text-sm font-bold rounded-xl transition-all duration-200 ${
                mode === m ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {m === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-on-surface uppercase tracking-widest ml-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Alex Johnson"
                className="w-full h-14 px-5 bg-surface-container-lowest border border-outline-variant/20 rounded-2xl focus:outline-none focus:border-primary transition-all text-on-surface placeholder:text-outline"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface uppercase tracking-widest ml-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="hello@healthyfier.app"
              className="w-full h-14 px-5 bg-surface-container-lowest border border-outline-variant/20 rounded-2xl focus:outline-none focus:border-primary transition-all text-on-surface placeholder:text-outline"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-bold text-on-surface uppercase tracking-widest">Password</label>
              {mode === 'login' && (
                <button type="button" className="text-xs text-primary font-bold hover:opacity-80">Forgot?</button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
                placeholder="••••••••"
                className="w-full h-14 px-5 pr-14 bg-surface-container-lowest border border-outline-variant/20 rounded-2xl focus:outline-none focus:border-primary transition-all text-on-surface placeholder:text-outline"
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-outline hover:text-primary transition-colors"
              >
                <span className="material-symbols-outlined text-xl">{showPassword ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-error-container text-on-error-container text-sm font-medium px-4 py-3 rounded-2xl">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-14 gradient-primary text-on-primary font-bold rounded-full shadow-lg shadow-primary/20 active:scale-95 transition-all duration-150 mt-2 disabled:opacity-60"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center my-7">
          <div className="flex-1 h-px bg-surface-container-high" />
          <span className="mx-4 text-xs font-bold text-outline uppercase tracking-widest">Or</span>
          <div className="flex-1 h-px bg-surface-container-high" />
        </div>

        {/* Google Sign-in */}
        <button
          onClick={handleGoogle}
          disabled={loading}
          className="w-full h-14 bg-surface-container-lowest border border-outline-variant/20 rounded-2xl hover:bg-surface-container-low transition-colors active:scale-95 duration-150 flex items-center justify-center gap-3 disabled:opacity-60"
        >
          <svg width="20" height="20" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          <span className="font-bold text-on-surface text-sm">Continue with Google</span>
        </button>
      </main>
    </div>
  );
}
