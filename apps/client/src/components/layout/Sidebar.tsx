import { BookOpenCheck, BrainCircuit, CalendarDays, ClipboardCheck, ClipboardList, FileText, LayoutDashboard, LogOut, ShieldCheck, Sparkles, UserRound, X } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BrandMark } from '../ui/BrandMark';
import { getInitials } from '../../lib/format';
import { useAuth } from '../../features/auth/AuthContext';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const baseNavClass = 'group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors';

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    onClose();
    navigate('/login', { replace: true });
  }

  if (!user) return null;

  return (
    <>
      <button
        type="button"
        className={`fixed inset-0 z-40 bg-slate-950/40 transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={onClose}
        aria-label="Close navigation menu"
        tabIndex={open ? 0 : -1}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-slate-200/80 bg-white px-4 py-5 transition-transform duration-200 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Primary navigation"
      >
        <div className="flex items-center justify-between px-2 pb-7 pt-1">
          <NavLink to="/" onClick={onClose} className="focus-ring rounded-xl">
            <BrandMark />
          </NavLink>
          <button type="button" onClick={onClose} className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 lg:hidden" aria-label="Close menu">
            <X size={19} />
          </button>
        </div>

        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
        <nav className="space-y-1" aria-label="Workspace">
          <NavLink
            to="/"
            end
            onClick={onClose}
            className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <LayoutDashboard size={18} className="shrink-0" aria-hidden="true" />
            Dashboard
          </NavLink>
          {user.role === 'student' ? (
            <>
              <NavLink
                to="/subjects"
                onClick={onClose}
                className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                <BookOpenCheck size={18} className="shrink-0" aria-hidden="true" />
                My subjects
              </NavLink>
              <NavLink
                to="/syllabus"
                onClick={onClose}
                className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                <ClipboardList size={18} className="shrink-0" aria-hidden="true" />
                Syllabus tracker
              </NavLink>
            </>
          ) : (
            <NavLink
              to="/admin/subjects"
              onClick={onClose}
              className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <BookOpenCheck size={18} className="shrink-0" aria-hidden="true" />
              Subjects & syllabus
            </NavLink>
          )}
          <NavLink
            to="/materials"
            onClick={onClose}
            className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <FileText size={18} className="shrink-0" aria-hidden="true" />
            Notes &amp; PYQs
          </NavLink>
          {user.role === 'student' ? (
            <NavLink
              to="/exams"
              onClick={onClose}
              className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <CalendarDays size={18} className="shrink-0" aria-hidden="true" />
              Exam schedule
            </NavLink>
          ) : (
            <NavLink
              to="/admin/exams"
              onClick={onClose}
              className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <CalendarDays size={18} className="shrink-0" aria-hidden="true" />
              Exam schedules
            </NavLink>
          )}
          {user.role === 'student' && (
            <NavLink
              to="/tutor"
              onClick={onClose}
              className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <Sparkles size={18} className="shrink-0" aria-hidden="true" />
              Ask AI tutor
            </NavLink>
          )}
          {user.role === 'student' ? (
            <NavLink
              to="/practice"
              onClick={onClose}
              className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <BrainCircuit size={18} className="shrink-0" aria-hidden="true" />
              Practice &amp; mock tests
            </NavLink>
          ) : (
            <NavLink
              to="/admin/practice"
              onClick={onClose}
              className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <ClipboardCheck size={18} className="shrink-0" aria-hidden="true" />
              Question bank &amp; tests
            </NavLink>
          )}
          <NavLink
            to="/profile"
            onClick={onClose}
            className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <UserRound size={18} className="shrink-0" aria-hidden="true" />
            My profile
          </NavLink>
          {user.role === 'admin' && (
            <NavLink
              to="/admin"
              end
              onClick={onClose}
              className={({ isActive }) => `${baseNavClass} ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <ShieldCheck size={18} className="shrink-0" aria-hidden="true" />
              Admin console
              <span className="ml-auto rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500">Admin</span>
            </NavLink>
          )}
        </nav>

        <div className="mt-auto border-t border-slate-100 pt-4">
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700" aria-hidden="true">
              {getInitials(user.fullName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800">{user.fullName}</span>
              <span className="mt-0.5 block text-xs capitalize text-slate-500">{user.role} account</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="focus-ring flex min-h-10 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <LogOut size={17} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
