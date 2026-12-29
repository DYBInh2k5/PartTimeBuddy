'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface DashboardData {
  role: string;
  stats: Record<string, number | boolean>;
}

interface LeaderItem {
  userId: string;
  points: number;
  level: number;
  completedJobs: number;
  user: { id: string; fullName: string; city?: string | null };
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [leaders, setLeaders] = useState<LeaderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !user) {
      setLoading(false);
      return;
    }
    Promise.all([
      apiFetch<DashboardData>('/users/dashboard'),
      apiFetch<{ leaders: LeaderItem[] }>('/users/leaderboard').catch(() => ({ leaders: [] })),
    ])
      .then(([dash, lb]) => {
        setData(dash);
        setLeaders(lb.leaders);
      })
      .finally(() => setLoading(false));
  }, [authLoading, user]);

  if (authLoading || loading) {
    return <main className="mx-auto max-w-5xl px-4 py-10">Đang tải dashboard...</main>;
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-slate-600">Vui lòng đăng nhập để xem Dashboard.</p>
      </main>
    );
  }

  const s = data?.stats ?? {};

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Xin chào, {user.fullName}</h1>
          <p className="text-sm text-slate-600">Tổng quan hoạt động của bạn trên Part-Time Buddy.</p>
        </div>
        <div className="flex gap-2">
          {user.role === 'student' && (
            <Link
              href="/jobs"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Tìm việc ngay
            </Link>
          )}
          {user.role === 'employer' && (
            <Link
              href="/create-job"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              + Đăng tin mới
            </Link>
          )}
          {user.role === 'admin' && (
            <Link
              href="/admin"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Mở Admin Portal
            </Link>
          )}
        </div>
      </div>

      {user.role === 'student' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Đơn đã nộp</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{String(s.applicationsCount ?? 0)}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Đã được nhận</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{String(s.acceptedCount ?? 0)}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Việc đã lưu</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{String(s.savedCount ?? 0)}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Điểm uy tín (Lv.{String(s.level ?? 1)})</p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">{String(s.points ?? 0)}</p>
          </div>
        </div>
      )}

      {user.role === 'employer' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Tin đã đăng</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{String(s.jobsCount ?? 0)}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Đang tuyển</p>
            <p className="mt-1 text-2xl font-bold text-indigo-600">{String(s.activeJobsCount ?? 0)}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Tổng ứng viên</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{String(s.totalApplicants ?? 0)}</p>
          </div>
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-xs font-medium text-slate-500">Chờ duyệt</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{String(s.pendingApplicants ?? 0)}</p>
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/profile"
          className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 hover:ring-indigo-300"
        >
          <h2 className="font-bold text-slate-900">Cập nhật Hồ sơ & Kỹ năng</h2>
          <p className="mt-1 text-sm text-slate-600">
            Chỉnh sửa thông tin cá nhân, lịch rảnh theo tuần để tăng điểm Match.
          </p>
        </Link>
        <Link
          href="/messages"
          className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 hover:ring-indigo-300"
        >
          <h2 className="font-bold text-slate-900">Hộp thư Tin nhắn</h2>
          <p className="mt-1 text-sm text-slate-600">
            Trao đổi trực tiếp với nhà tuyển dụng hoặc ứng viên về ca làm.
          </p>
        </Link>
      </div>

      {leaders.length > 0 && (
        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-base font-bold text-slate-900">Bảng xếp hạng Sinh viên Uy tín</h2>
          <div className="mt-4 space-y-2">
            {leaders.map((l, idx) => (
              <div
                key={l.userId}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-900">{l.user.fullName}</span>
                  <span className="text-xs text-slate-500">Lv.{l.level}</span>
                </div>
                <span className="font-bold text-emerald-700">
                  {l.points} điểm • {l.completedJobs} ca
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
