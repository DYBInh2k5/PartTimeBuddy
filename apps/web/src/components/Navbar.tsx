'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiFetch<{ notifications: NotificationItem[]; unreadCount: number }>(
        '/notifications'
      );
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadNotifications();
      const timer = setInterval(loadNotifications, 15000);
      return () => clearInterval(timer);
    }
  }, [user, loadNotifications]);

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' }).catch(() => undefined);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' }).catch(() => undefined);
    setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
    setUnreadCount(0);
  };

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
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Part-Time Buddy"
              className="h-8 w-8 rounded-lg object-cover shadow-sm"
            />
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
            {user?.role === 'employer' && (
              <Link href="/my-jobs" className={navClass('/my-jobs')}>
                Tin đã đăng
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

        <div className="relative flex items-center gap-2.5 text-sm">
          {loading ? (
            <span className="text-slate-400">...</span>
          ) : user ? (
            <>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
                title="Thông báo"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="ml-1 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 z-40 w-80 rounded-2xl bg-white p-3 shadow-xl ring-1 ring-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">Thông báo</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs font-medium text-indigo-600 hover:underline"
                      >
                        Đọc tất cả
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">Chưa có thông báo.</p>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => !n.readAt && markRead(n.id)}
                          className={`block w-full rounded-xl p-2.5 text-left transition ${
                            n.readAt ? 'bg-white text-slate-500' : 'bg-indigo-50/70 text-slate-900'
                          }`}
                        >
                          <p className="text-xs font-semibold">{n.title}</p>
                          <p className="mt-0.5 text-xs">{n.body}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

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
