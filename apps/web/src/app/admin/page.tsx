'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalJobs: number;
    activeJobs: number;
    totalApplications: number;
  };
  employers: Array<{
    id: string;
    email: string;
    fullName: string;
    isActive: boolean;
    employerProfile?: { companyName?: string | null; verified: boolean } | null;
    _count: { postedJobs: number };
  }>;
  users: Array<{
    id: string;
    email: string;
    fullName: string;
    role: string;
    isActive: boolean;
  }>;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<AdminOverview>('/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không có quyền truy cập');
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') {
      load();
    }
  }, [authLoading, user, load]);

  const toggleVerify = async (userId: string, verified: boolean) => {
    await apiFetch(`/admin/employers/${userId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verified }),
    });
    load();
  };

  const toggleUserStatus = async (userId: string, isActive: boolean) => {
    await apiFetch(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
    load();
  };

  if (authLoading) return <main className="mx-auto max-w-5xl px-4 py-10">Đang tải...</main>;
  if (user?.role !== 'admin') {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-red-600">{error ?? 'Chỉ Admin mới có quyền truy cập trang này.'}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Admin Portal</h1>

      {data && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs text-slate-500">Tổng người dùng</p>
              <p className="mt-1 text-2xl font-bold">{data.stats.totalUsers}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs text-slate-500">Tổng tin tuyển dụng</p>
              <p className="mt-1 text-2xl font-bold">{data.stats.totalJobs}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs text-slate-500">Tin đang mở</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600">{data.stats.activeJobs}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-xs text-slate-500">Tổng đơn ứng tuyển</p>
              <p className="mt-1 text-2xl font-bold text-indigo-600">{data.stats.totalApplications}</p>
            </div>
          </div>

          <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Kiểm duyệt Nhà tuyển dụng (KYC)</h2>
            <div className="mt-4 space-y-3">
              {data.employers.map((emp) => {
                const verified = emp.employerProfile?.verified ?? false;
                return (
                  <div
                    key={emp.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {emp.employerProfile?.companyName ?? emp.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {emp.email} • {emp._count.postedJobs} tin đăng
                      </p>
                    </div>

                    <button
                      onClick={() => toggleVerify(emp.id, !verified)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                        verified
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {verified ? 'Đã xác minh (Gỡ)' : 'Duyệt xác minh'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Quản lý Tài khoản Người dùng</h2>
            <div className="mt-4 space-y-2.5">
              {data.users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {u.fullName}{' '}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                        {u.role}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>

                  {u.role !== 'admin' && (
                    <button
                      onClick={() => toggleUserStatus(u.id, !u.isActive)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        u.isActive
                          ? 'bg-red-50 text-red-700 hover:bg-red-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
