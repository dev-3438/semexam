import { ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, School, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthPageLayout } from '../../components/auth/AuthPageLayout';
import { Button } from '../../components/ui/Button';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { getApiErrorMessage } from '../../lib/errors';
import { useAuth } from './AuthContext';

const fieldClassName = 'focus-ring block min-h-12 w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-400';

export function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState('');
  const [college, setCollege] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await signUp({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        branch: branch.trim(),
        semester: Number(semester),
        college: college.trim()
      });
      navigate('/', { replace: true });
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'We could not create your account. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthPageLayout>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Student registration</p>
        <h2 className="mt-3 text-3xl font-bold tracking-[-0.04em] text-slate-900">Create your account</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">A few details help tailor your semester workspace.</p>
      </div>

      <form className="mt-7 space-y-4" onSubmit={handleSubmit} noValidate>
        {error && <InlineAlert message={error} />}

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Full name</span>
          <span className="relative block">
            <UserRound size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input className={fieldClassName} type="text" autoComplete="name" placeholder="Your name" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={100} />
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">College email</span>
          <span className="relative block">
            <Mail size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input className={fieldClassName} type="email" autoComplete="email" placeholder="you@college.edu" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
          </span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Branch</span>
            <span className="relative block">
              <GraduationCap size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input className={fieldClassName} type="text" placeholder="e.g. Computer Science" value={branch} onChange={(event) => setBranch(event.target.value)} required minLength={2} maxLength={100} />
            </span>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Semester</span>
            <select
              className="focus-ring block min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-indigo-400"
              value={semester}
              onChange={(event) => setSemester(event.target.value)}
              required
            >
              <option value="" disabled>Select semester</option>
              {Array.from({ length: 12 }, (_, index) => index + 1).map((number) => (
                <option key={number} value={number}>Semester {number}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">College</span>
          <span className="relative block">
            <School size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input className={fieldClassName} type="text" autoComplete="organization" placeholder="College or university name" value={college} onChange={(event) => setCollege(event.target.value)} required minLength={2} maxLength={160} />
          </span>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Password</span>
          <span className="relative block">
            <LockKeyhole size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input className={`${fieldClassName} pr-12`} type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 10 characters" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={10} maxLength={72} />
            <button
              type="button"
              className="focus-ring absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </span>
          <span className="mt-1.5 block text-xs text-slate-400">Use at least 10 characters.</span>
        </label>

        <Button className="w-full" type="submit" isLoading={isSubmitting}>
          Create student account <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already registered?{' '}
        <Link className="focus-ring rounded font-semibold text-indigo-700 hover:text-indigo-800" to="/login">
          Sign in
        </Link>
      </p>
      <p className="mt-4 text-center text-xs text-slate-400">Public registration creates student accounts only.</p>
    </AuthPageLayout>
  );
}
