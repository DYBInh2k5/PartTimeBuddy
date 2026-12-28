'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

export function Navbar() {
  const { user, loading, logout } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold text-blue-600">
            Part-Time Buddy
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
            <Link href="/jobs" className="hover:text-slate-900">
              Việc làm
            </Link>
            {user?.role === 'employer' && (
              <Link href="/create-job" className="hover:text-slate-900">
                Đăng tin
              </Link>
            )}
            {user && (
              <Link href="/applications" className="hover:text-slate-900">
                {user.role === 'employer' ? 'Ứng viên' : 'Đơn đã nộp'}
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3 text-sm">
          {loading ? (
            <span className="text-slate-400">...</span>
          ) : user ? (
            <>
              <span className="hidden text-slate-700 sm:inline">
                {user.fullName}{' '}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                  {user.role}
                </span>
              </span>
              <button
                onClick={logout}
                className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="font-medium text-slate-700 hover:text-slate-900">
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-blue-600 px-3.5 py-1.5 font-medium text-white hover:bg-blue-700"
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
