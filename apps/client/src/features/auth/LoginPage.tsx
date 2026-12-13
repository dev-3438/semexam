import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthPageLayout } from '../../components/auth/AuthPageLayout';
import { Button } from '../../components/ui/Button';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { getApiErrorMessage } from '../../lib/errors';
import { useAuth } from './AuthContext';

interface LocationState {
  from?: {
    pathname?: string;
  };
}

const inputClassName = 'focus-ring block min-h-12 w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const destination = (location.state as LocationState | null)?.from?.pathname ?? '/';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
      navigate(destination, { replace: true });
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'We could not sign you in. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthPageLayout>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Welcome back</p>
        <h2 className="mt-3 text-3xl font-bold tracking-[-0.04em] text-slate-900">Sign in to Semester.ai</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Pick up where you left off and keep your preparation moving.</p>
      </div>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
        {error && <InlineAlert message={error} />}

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Email address</span>
          <span className="relative block">
            <Mail size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              className={inputClassName}
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
              autoFocus
            />
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Password</span>
          <span className="relative block">
            <LockKeyhole size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              className={`${inputClassName} pr-12`}
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              maxLength={72}
            />
            <button
              type="button"
              className="focus-ring absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
        </label>

        <Button className="w-full" type="submit" isLoading={isSubmitting}>
          Sign in <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-slate-500">
        New to Semester.ai?{' '}
        <Link className="focus-ring rounded font-semibold text-indigo-700 hover:text-indigo-800" to="/register">
          Create a student account
        </Link>
      </p>
      <p className="mt-5 text-center text-xs text-slate-400">Admin accounts are provisioned securely by the platform administrator.</p>
    </AuthPageLayout>
  );
}
