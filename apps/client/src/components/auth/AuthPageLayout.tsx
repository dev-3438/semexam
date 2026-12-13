import { BookOpenText, Check, GraduationCap, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../ui/BrandMark';

export function AuthPageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(380px,0.9fr)_1.1fr]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-[#222052] px-10 py-10 text-white lg:flex lg:flex-col xl:px-14">
        <div className="absolute -right-36 -top-24 h-[27rem] w-[27rem] rounded-full border border-white/10" />
        <div className="absolute -right-20 -top-8 h-[21rem] w-[21rem] rounded-full border border-white/10" />
        <div className="absolute -bottom-36 -left-32 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl" />
        <Link to="/login" className="relative z-10 w-fit rounded-xl focus-ring">
          <BrandMark light />
        </Link>

        <div className="relative z-10 my-auto max-w-xl pb-16 pt-24">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            A calmer way to prepare
          </p>
          <h1 className="max-w-lg text-4xl font-semibold leading-[1.12] tracking-[-0.045em] xl:text-[3.25rem]">
            Make every study session count.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-indigo-100/80">
            One focused workspace for your semester, from the first topic to the final paper.
          </p>

          <div className="mt-11 space-y-3.5">
            {[
              { icon: GraduationCap, text: 'Built around your semester and branch' },
              { icon: BookOpenText, text: 'Keep study materials and practice in one place' },
              { icon: ShieldCheck, text: 'Private student accounts with secure access' }
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-indigo-50/90">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-indigo-100">
                  <Icon size={16} aria-hidden="true" />
                </span>
                {text}
              </div>
            ))}
          </div>

          <div className="mt-12 max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
            <p className="text-sm leading-6 text-indigo-50/90">
              “A clear plan turns exam preparation into a series of manageable steps.”
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs font-medium text-indigo-200">
              <Check size={14} aria-hidden="true" />
              Designed for focused academic work
            </div>
          </div>
        </div>
        <p className="relative z-10 text-xs text-indigo-200/60">Semester.ai · Your semester, in focus.</p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-[440px]">
          <Link to="/login" className="mb-9 inline-flex rounded-xl focus-ring lg:hidden">
            <BrandMark />
          </Link>
          {children}
          <p className="mt-8 text-center text-xs leading-5 text-slate-400">
            By continuing, you agree to use Semester.ai for academic preparation and learning.
          </p>
        </div>
      </main>
    </div>
  );
}
