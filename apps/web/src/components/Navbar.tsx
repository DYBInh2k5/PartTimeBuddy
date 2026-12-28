'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();

  const navClass = (href: string) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      pathname === href
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-sm">
              PB
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Part-Time Buddy
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link href="/jobs" className={navClass('/jobs')}>
              Việc làm
            </Link>
            {user && (
              <Link href="/dashboard" className={navClass('/dashboard')}>
                Dashboard
              </Link>
            )}
            {user && user.role !== 'admin' && (
              <Link href="/applications" className={navClass('/applications')}>
                {user.role === 'employer' ? 'Ứng viên' : 'Đơn đã nộp'}
              </Link>
            )}
            {user && user.role !== 'admin' && (
              <Link href="/messages" className={navClass('/messages')}>
                Tin nhắn
              </Link>
            )}
            {user?.role === 'employer' && (
              <Link href="/create-job" className={navClass('/create-job')}>
                Đăng tin
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link href="/admin" className={navClass('/admin')}>
                Quản trị
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 text-sm">
          {loading ? (
            <span className="text-slate-400">...</span>
          ) : user ? (
            <>
              <Link
                href="/profile"
                className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50 sm:flex"
              >
                <span className="font-medium">{user.fullName}</span>
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {user.role}
                </span>
              </Link>
              <button
                onClick={logout}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-indigo-600 px-4 py-1.5 font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
