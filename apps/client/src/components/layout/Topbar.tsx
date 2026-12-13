import { Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Button } from '../ui/Button';

interface TopbarProps {
  onMenuClick: () => void;
}

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/profile': 'My profile',
  '/subjects': 'My subjects',
  '/syllabus': 'Syllabus tracker',
  '/materials': 'Notes & PYQs',
  '/exams': 'Exam schedule',
  '/admin/exams': 'Exam schedules',
  '/tutor': 'AI doubt solver',
  '/practice': 'Practice & mock tests',
  '/admin': 'Admin console',
  '/admin/subjects': 'Subjects & syllabus',
  '/admin/practice': 'Question bank & tests'
};

export function Topbar({ onMenuClick }: TopbarProps) {
  const location = useLocation();
  const title = routeTitles[location.pathname] ?? (
    location.pathname.startsWith('/admin/subjects/') ? 'Syllabus editor' :
    location.pathname.startsWith('/practice/attempts/') ? 'Timed mock test' :
    location.pathname.startsWith('/subjects/') ? 'Subject syllabus' :
    'Workspace'
  );
  const date = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata'
  }).format(new Date());

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-xl">
      <div className="flex h-[72px] items-center justify-between px-5 sm:px-7 lg:px-10">
        <div className="flex items-center gap-3">
          <Button variant="ghost" className="-ml-2 h-10 min-h-10 w-10 px-0 lg:hidden" onClick={onMenuClick} aria-label="Open navigation menu">
            <Menu size={20} aria-hidden="true" />
          </Button>
          <div>
            <p className="text-sm font-bold text-slate-800">{title}</p>
            <p className="mt-0.5 text-xs text-slate-400">Your semester, in focus</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-500 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          {date}
        </div>
      </div>
    </header>
  );
}
