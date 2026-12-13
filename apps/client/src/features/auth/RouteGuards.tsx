import { ArrowRight, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { LoadingScreen } from '../../components/ui/LoadingScreen';
import type { UserRole } from '../../types/auth';
import { useAuth } from './AuthContext';

function ConnectionProblem({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-card sm:p-9">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700">
          <RotateCw size={21} aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-bold tracking-tight text-slate-900">Can’t reach your workspace</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          The session service did not respond. Check that the API and database are running, then try again.
        </p>
        <Button className="mt-6 w-full" onClick={onRetry} leadingIcon={<RotateCw size={16} aria-hidden="true" />}>
          Try again
        </Button>
      </section>
    </div>
  );
}

export function RequireAuth() {
  const { status, user, refreshUser } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <LoadingScreen />;
  if (status === 'error') return <ConnectionProblem onRetry={() => void refreshUser()} />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { status } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}

export function RequireRole({ children, role }: { children: ReactNode; role: UserRole }) {
  const { user } = useAuth();
  if (user?.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function NotFoundRoute() {
  const { status, user } = useAuth();
  const destination = status === 'authenticated' && user ? '/' : '/login';
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12">
      <section className="w-full max-w-md text-center">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-600">404 · Not found</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">This page isn’t here.</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">The address may have changed, or you may not have access to it.</p>
        <Link
          to={destination}
          className="focus-ring mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          Back to your workspace <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
