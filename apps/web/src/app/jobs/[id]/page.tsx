'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DAY_LABELS, JOB_CATEGORY_LABELS, type JobCategory } from '@ptb/shared';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface JobDetail {
  id: string;
  title: string;
  description: string;
  category: JobCategory;
  address: string;
  city: string;
  district?: string | null;
  salaryType: string;
  salaryAmount: number;
  workScheduleType: string;
  totalHoursPerWeek?: number | null;
  requiredSkills: string[];
  benefits: string[];
  shifts: Array<{ id: string; dayOfWeek: number; startTime: string; endTime: string; slotsNeeded: number }>;
  employer?: {
    id: string;
    fullName: string;
    employerProfile?: { companyName?: string | null; verified: boolean; description?: string | null } | null;
  };
}

interface ReviewSummary {
  average: number;
  count: number;
  reviews: Array<{
    id: string;
    rating: number;
    comment?: string | null;
    reviewer: { fullName: string };
  }>;
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [reviewsData, setReviewsData] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverMessage, setCoverMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    apiFetch<{ job: JobDetail }>(`/jobs/${id}`)
      .then((d) => {
        setJob(d.job);
        if (d.job.employer?.id) {
          apiFetch<ReviewSummary>(`/users/${d.job.employer.id}/reviews`)
            .then(setReviewsData)
            .catch(() => undefined);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tải được việc làm'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setApplying(true);
    try {
      await apiFetch(`/jobs/${id}/apply`, {
        method: 'POST',
        body: JSON.stringify({ coverMessage: coverMessage || undefined }),
      });
      setStatusMsg('Ứng tuyển thành công! Nhà tuyển dụng đã nhận được thông báo.');
      setCoverMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ứng tuyển thất bại');
    } finally {
      setApplying(false);
    }
  };

  const handleStartChat = async () => {
    try {
      await apiFetch('/conversations', {
        method: 'POST',
        body: JSON.stringify({
          jobId: id,
          initialMessage: `Chào anh/chị, em quan tâm đến vị trí "${job?.title}".`,
        }),
      });
      router.push('/messages');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể mở hội thoại');
    }
  };

  if (loading) return <main className="mx-auto max-w-4xl px-4 py-10">Đang tải...</main>;
  if (!job) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-red-600">{error ?? 'Không tìm thấy việc làm'}</p>
        <Link href="/jobs" className="mt-4 inline-block text-sm text-indigo-600 hover:underline">
          ← Quay lại danh sách
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/jobs" className="text-sm font-medium text-indigo-600 hover:underline">
        ← Danh sách việc làm
      </Link>

      <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {JOB_CATEGORY_LABELS[job.category] ?? job.category}
              </span>
              {job.employer?.employerProfile?.verified && (
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  NTD Đã xác minh
                </span>
              )}
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-slate-900">{job.title}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {job.employer?.employerProfile?.companyName ?? job.employer?.fullName} • {job.address},{' '}
              {job.district ? `${job.district}, ` : ''}
              {job.city}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-right">
            <p className="text-lg font-bold text-emerald-700">
              {job.salaryAmount.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-xs text-emerald-800">
              {job.salaryType} • {job.workScheduleType}
            </p>
          </div>
        </div>

        {job.shifts && job.shifts.length > 0 && (
          <div className="mt-6 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <h2 className="text-sm font-semibold text-slate-900">Ca làm việc cần tuyển</h2>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
              {job.shifts.map((s) => (
                <div key={s.id} className="rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-slate-200">
                  <span className="font-bold text-indigo-700">{DAY_LABELS[s.dayOfWeek]}</span> •{' '}
                  {s.startTime} – {s.endTime} ({s.slotsNeeded} bạn)
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-6">
          <h2 className="text-sm font-semibold text-slate-900">Mô tả công việc</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {job.description}
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {job.requiredSkills.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Kỹ năng yêu cầu</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.requiredSkills.map((s) => (
                  <span key={s} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {job.benefits.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Quyền lợi</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.benefits.map((b) => (
                  <span
                    key={b}
                    className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {reviewsData && reviewsData.count > 0 && (
          <div className="mt-8 border-t border-slate-100 pt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Đánh giá Nhà tuyển dụng</h2>
              <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                {reviewsData.average}★ ({reviewsData.count} đánh giá)
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {reviewsData.reviews.slice(0, 4).map((r) => (
                <div key={r.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>{r.reviewer.fullName}</span>
                    <span className="text-amber-600">{r.rating}★</span>
                  </div>
                  {r.comment && <p className="mt-1 text-slate-600">{r.comment}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {user?.role === 'student' && (
          <form onSubmit={handleApply} className="mt-8 border-t border-slate-100 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Ứng tuyển ngay</h2>
              <button
                type="button"
                onClick={handleStartChat}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Nhắn tin cho Nhà tuyển dụng
              </button>
            </div>
            {statusMsg && (
              <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                {statusMsg}
              </div>
            )}
            {error && (
              <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
            )}
            <textarea
              rows={3}
              value={coverMessage}
              onChange={(e) => setCoverMessage(e.target.value)}
              placeholder="Giới thiệu bản thân và các ca bạn có thể làm..."
              className="mt-3 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={applying}
              className="mt-3 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {applying ? 'Đang gửi...' : 'Nộp đơn ứng tuyển'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
