import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock } from 'lucide-react';

interface AuthLayoutProps {
  active: 'login' | 'register';
  children: ReactNode;
}

/** Split-screen layout shared by the login and register pages. */
export default function AuthLayout({ active, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eaf2fe] via-[#f4f1fd] to-[#fdeedd]">
      {/* Top bar */}
      <header className="mx-auto flex max-w-7xl items-center justify-between px-8 py-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-base font-bold text-white">
            Q
          </span>
          <span className="text-xl font-bold text-gray-900">MediQueue</span>
        </Link>

        <nav className="absolute left-1/2 flex -translate-x-1/2 items-center rounded-full bg-white p-1 shadow-sm">
          <Link
            to="/login"
            className={
              active === 'login'
                ? 'rounded-full bg-gray-900 px-6 py-2 text-sm font-medium text-white'
                : 'rounded-full px-6 py-2 text-sm font-medium text-gray-700 hover:text-gray-900'
            }
          >
            Log in
          </Link>
          <Link
            to="/register"
            className={
              active === 'register'
                ? 'rounded-full bg-gray-900 px-6 py-2 text-sm font-medium text-white'
                : 'rounded-full px-6 py-2 text-sm font-medium text-gray-700 hover:text-gray-900'
            }
          >
            Register
          </Link>
        </nav>

        <span className="hidden items-center gap-2 text-sm font-medium text-gray-700 lg:flex">
          <CalendarDays className="h-4 w-4 text-blue-600" />
          A little less waiting.
        </span>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-8 pb-16 pt-10 lg:grid-cols-2">
        {/* Left: marketing panel */}
        <section className="hidden lg:block">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-600">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            Your time, better spent
          </p>
          <h1 className="mt-4 text-5xl font-bold leading-tight text-gray-900">
            Less waiting.
            <br />
            <span className="text-blue-600">More living.</span>
          </h1>
          <p className="mt-4 max-w-sm text-gray-500">
            Appointments planned. Your place in line, clear. A simpler clinic visit starts with
            MediQueue.
          </p>

          <div className="mt-8 max-w-md rounded-3xl bg-white/70 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-900">A calmer kind of check-in</span>
              <span className="text-[10px] uppercase tracking-widest text-gray-400">Example</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-green-50 p-4">
                <div className="flex items-start justify-between">
                  <span className="text-sm text-gray-500">Your queue number</span>
                  <CalendarDays className="h-4 w-4 text-green-700" />
                </div>
                <p className="mt-2 text-3xl font-bold text-gray-900">A-024</p>
              </div>
              <div className="rounded-2xl bg-orange-50 p-4">
                <div className="flex items-start justify-between">
                  <span className="text-sm text-gray-500">Estimated wait</span>
                  <Clock className="h-4 w-4 text-orange-700" />
                </div>
                <p className="mt-2 text-3xl font-bold text-gray-900">12 min</p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-semibold text-purple-700">
                AL
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900">Your next appointment</p>
                <p className="text-xs text-gray-500">Mon, 24 May &middot; 10:30 AM</p>
              </div>
              <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                Confirmed
              </span>
            </div>

            <p className="mt-4 text-xs text-gray-400">
              Fictional preview &middot; Scheduling and queues only.
            </p>
          </div>

          <p className="mt-6 flex items-center gap-3 text-sm text-gray-600">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
            One place for appointments and queue updates.
          </p>
        </section>

        {/* Right: auth card */}
        <section className="mx-auto w-full max-w-md">
          <div className="rounded-3xl bg-white p-10 shadow-xl shadow-gray-200/60">{children}</div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-7xl flex-col gap-1 px-8 pb-8 text-xs text-gray-500 sm:flex-row sm:justify-between">
        <span>&copy; MediQueue &middot; Made for a smoother visit.</span>
        <span>Appointments. Queues. Peace of mind.</span>
      </footer>
    </div>
  );
}
