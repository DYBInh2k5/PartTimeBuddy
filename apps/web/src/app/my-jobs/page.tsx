'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { JOB_CATEGORY_LABELS, type JobCategory } from '@ptb/shared';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface MyJob {
  id: string;
  title: string;
  category: JobCategory;
  city: string;
  salaryAmount: number;
  salaryType: string;
  status: 'active' | 'paused' | 'closed' | 'expired';
  views: number;
  _count: { applications: number };
}

export default function MyJobsPage() {
  const { user, loading: authLoading } = useAuth();
  const [jobs, setJobs] = useState<MyJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ jobs: MyJob[] }>('/jobs/mine');
      setJobs(data.jobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách tin');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === 'employer') {
      load();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, load]);

  const changeStatus = async (id: string, status: 'active' | 'paused' | 'closed') => {
    await apiFetch(`/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status } : j)));
  };

  const deleteJob = async (id: string) => {
    await apiFetch(`/jobs/${id}`, { method: 'DELETE' });
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  if (authLoading || loading) return <main className="mx-auto max-w-5xl px-4 py-10">Đang tải...</main>;
  if (user?.role !== 'employer') {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-red-600">Chỉ nhà tuyển dụng mới có quyền quản lý tin đăng.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Tin tuyển dụng đã đăng</h1>
        <Link
          href="/create-job"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Đăng tin mới
        </Link>
      </div>

      {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="mt-6 space-y-3">
        {jobs.length === 0 ? (
          <p className="text-slate-600">Bạn chưa đăng tin tuyển dụng nào.</p>
        ) : (
          jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                    {JOB_CATEGORY_LABELS[job.category] ?? job.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      job.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
                <Link href={`/jobs/${job.id}`} className="mt-1 block font-bold text-slate-900 hover:text-indigo-600">
                  {job.title}
                </Link>
                <p className="text-xs text-slate-500">
                  {job.city} • {job.salaryAmount.toLocaleString('vi-VN')} đ/{job.salaryType} •{' '}
                  {job._count.applications} ứng viên • {job.views} lượt xem
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {job.status !== 'active' && (
                  <button
                    onClick={() => changeStatus(job.id, 'active')}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Mở lại
                  </button>
                )}
                {job.status === 'active' && (
                  <button
                    onClick={() => changeStatus(job.id, 'paused')}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                  >
                    Tạm dừng
                  </button>
                )}
                {job.status !== 'closed' && (
                  <button
                    onClick={() => changeStatus(job.id, 'closed')}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Đóng tin
                  </button>
                )}
                <button
                  onClick={() => deleteJob(job.id)}
                  className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Xóa
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
