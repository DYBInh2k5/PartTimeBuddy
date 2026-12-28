'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DAY_LABELS,
  JOB_CATEGORIES,
  JOB_CATEGORY_LABELS,
  type JobCategory,
} from '@ptb/shared';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface JobShift {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

interface JobItem {
  id: string;
  title: string;
  category: JobCategory;
  city: string;
  district?: string | null;
  salaryType: string;
  salaryAmount: number;
  workScheduleType: string;
  shifts?: JobShift[];
  matchScore?: number;
  matchReasons?: string[];
  employer?: {
    fullName: string;
    employerProfile?: { companyName?: string | null; verified: boolean } | null;
  };
  _count?: { applications: number };
}

export default function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<'all' | 'recommended' | 'saved'>('all');
  const [category, setCategory] = useState<JobCategory | ''>('');
  const [search, setSearch] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [radiusKm, setRadiusKm] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'recommended' && user?.role === 'student') {
        const data = await apiFetch<{ jobs: JobItem[] }>('/jobs/recommended');
        setJobs(data.jobs);
      } else if (tab === 'saved' && user?.role === 'student') {
        const data = await apiFetch<{ jobs: JobItem[] }>('/users/saved-jobs');
        setJobs(data.jobs);
      } else {
        const params = new URLSearchParams();
        if (category) params.set('category', category);
        if (search.trim()) params.set('search', search.trim());
        if (showMap) {
          params.set('lat', '10.7769');
          params.set('lng', '106.7009');
          params.set('radiusKm', String(radiusKm));
        }
        const data = await apiFetch<{ jobs: JobItem[] }>(`/jobs?${params.toString()}`);
        setJobs(data.jobs);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh sách việc làm');
    } finally {
      setLoading(false);
    }
  }, [tab, category, search, showMap, radiusKm, user]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    if (user?.role === 'student') {
      apiFetch<{ jobs: Array<{ id: string }> }>('/users/saved-jobs')
        .then((d) => setSavedIds(new Set(d.jobs.map((j) => j.id))))
        .catch(() => undefined);
    }
  }, [user]);

  const toggleSave = async (jobId: string) => {
    if (!user) return;
    const isSaved = savedIds.has(jobId);
    try {
      await apiFetch(`/jobs/${jobId}/save`, { method: isSaved ? 'DELETE' : 'POST' });
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (isSaved) next.delete(jobId);
        else next.add(jobId);
        return next;
      });
    } catch {
      // ignore
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Khám phá việc làm</h1>
          <p className="text-sm text-slate-600">
            Lọc theo ngành nghề, từ khóa hoặc xem gợi ý phù hợp nhất với hồ sơ của bạn.
          </p>
        </div>

        {user?.role === 'student' && (
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
            <button
              onClick={() => setTab('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Tất cả việc làm
            </button>
            <button
              onClick={() => setTab('recommended')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'recommended' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Gợi ý cho tôi
            </button>
            <button
              onClick={() => setTab('saved')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'saved' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              Đã lưu ({savedIds.size})
            </button>
          </div>
        )}
      </div>

      {tab === 'all' && (
        <div className="mt-6 space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo vị trí, mô tả công việc..."
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <button
              onClick={loadJobs}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Tìm kiếm
            </button>
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
                showMap
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {showMap ? 'Ẩn bản đồ' : 'Bản đồ & Bán kính'}
            </button>
          </div>

          {showMap && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>Bán kính tìm quanh trung tâm TP.HCM: {radiusKm} km</span>
                <input
                  type="range"
                  min={2}
                  max={25}
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                  className="w-40 accent-indigo-600"
                />
              </div>
              <iframe
                title="Bản đồ khu vực việc làm"
                className="h-52 w-full rounded-lg border border-slate-200"
                src="https://www.openstreetmap.org/export/embed.html?bbox=106.64%2C10.74%2C106.73%2C10.81&layer=mapnik"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setCategory('')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                category === ''
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tất cả
            </button>
            {JOB_CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  category === c
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {JOB_CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-white p-10 text-center text-slate-600 ring-1 ring-slate-200">
          Không tìm thấy việc làm phù hợp.
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {jobs.map((job) => {
            const isSaved = savedIds.has(job.id);
            return (
              <div
                key={job.id}
                className="flex flex-col justify-between rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-indigo-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        {JOB_CATEGORY_LABELS[job.category] ?? job.category}
                      </span>
                      {job.matchScore !== undefined && (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                          {job.matchScore}% Match
                        </span>
                      )}
                    </div>

                    {user?.role === 'student' && (
                      <button
                        onClick={() => toggleSave(job.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          isSaved
                            ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {isSaved ? 'Đã lưu' : 'Lưu tin'}
                      </button>
                    )}
                  </div>

                  <Link href={`/jobs/${job.id}`} className="mt-2.5 block">
                    <h2 className="text-lg font-bold text-slate-900 hover:text-indigo-600">
                      {job.title}
                    </h2>
                  </Link>

                  <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                    <span>{job.employer?.employerProfile?.companyName ?? job.employer?.fullName}</span>
                    {job.employer?.employerProfile?.verified && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        Verified
                      </span>
                    )}
                  </div>

                  {job.shifts && job.shifts.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {job.shifts.slice(0, 3).map((s) => (
                        <span
                          key={s.id}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                        >
                          {DAY_LABELS[s.dayOfWeek]} {s.startTime}-{s.endTime}
                        </span>
                      ))}
                    </div>
                  )}

                  {job.matchReasons && job.matchReasons.length > 0 && (
                    <p className="mt-2 text-xs text-emerald-700">
                      {job.matchReasons.join(' • ')}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                  <span className="text-slate-500">
                    {job.district ? `${job.district}, ` : ''}
                    {job.city}
                  </span>
                  <span className="font-bold text-emerald-700">
                    {job.salaryAmount.toLocaleString('vi-VN')} đ / {job.salaryType}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
