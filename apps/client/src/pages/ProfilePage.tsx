import { ArrowLeft, CalendarDays, GraduationCap, Mail, School, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { formatDate } from '../lib/format';

function DetailRow({ label, value, icon: Icon }: { label: string; value: string; icon: typeof UserRound }) {
  return (
    <div className="flex items-start gap-3.5 border-b border-slate-100 py-4 last:border-0 last:pb-0">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-500">
        <Icon size={17} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  const isAdmin = user.role === 'admin';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link to="/" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-medium text-slate-500 hover:text-indigo-700">
          <ArrowLeft size={15} aria-hidden="true" /> Back to dashboard
        </Link>
        <div className="mt-5">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">Account</p>
          <h1 className="mt-2 text-3xl font-bold tracking-[-0.045em] text-slate-900">My profile</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Review the details associated with your Semester.ai account.</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
        <div className="flex flex-col gap-5 bg-gradient-to-r from-indigo-50/80 to-white px-5 py-6 sm:flex-row sm:items-center sm:px-7">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[20px] bg-indigo-600 text-xl font-bold text-white shadow-sm">
            {user.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold tracking-tight text-slate-900">{user.fullName}</h2>
            <p className="mt-1 truncate text-sm text-slate-500">{user.email}</p>
            <span className="mt-3 inline-flex rounded-full border border-indigo-100 bg-white px-2.5 py-1 text-xs font-semibold capitalize text-indigo-700">
              {user.role} account
            </span>
          </div>
        </div>

        <div className="px-5 py-2 sm:px-7">
          <DetailRow label="Full name" value={user.fullName} icon={UserRound} />
          <DetailRow label="Email address" value={user.email} icon={Mail} />
          {isAdmin ? (
            <DetailRow label="Access role" value="Platform administrator" icon={GraduationCap} />
          ) : (
            <>
              <DetailRow label="Branch" value={user.branch ?? 'Not provided'} icon={GraduationCap} />
              <DetailRow label="Semester" value={user.semester ? `Semester ${user.semester}` : 'Not provided'} icon={CalendarDays} />
              <DetailRow label="College" value={user.college ?? 'Not provided'} icon={School} />
            </>
          )}
          <DetailRow label="Account created" value={formatDate(user.createdAt)} icon={CalendarDays} />
        </div>
      </section>

      <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-6 text-slate-500">
        Profile editing is not enabled in this foundation phase. Student registration details are stored securely and are visible only to the signed-in account.
      </p>
    </div>
  );
}
