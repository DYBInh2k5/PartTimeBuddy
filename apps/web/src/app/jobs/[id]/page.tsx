'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface JobDetail {
  id: string;
  title: string;
  description: string;
  category: string;
  address: string;
  city: string;
  district?: string | null;
  salaryType: string;
  salaryAmount: number;
  workScheduleType: string;
  totalHoursPerWeek?: number | null;
  requiredSkills: string[];
  benefits: string[];
  employer?: {
    fullName: string;
    employerProfile?: { companyName?: string | null; verified: boolean } | null;
  };
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverMessage, setCoverMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    apiFetch<{ job: JobDetail }>(`/jobs/${id}`)
      .then((d) => setJob(d.job))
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
      setStatusMsg('Ứng tuyển thành công!');
      setCoverMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ứng tuyển thất bại');
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <main className="mx-auto max-w-3xl px-6 py-10">Đang tải...</main>;
  if (!job) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-red-600">{error ?? 'Không tìm thấy việc làm'}</p>
        <Link href="/jobs" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          ← Quay lại danh sách
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/jobs" className="text-sm font-medium text-blue-600 hover:underline">
        ← Danh sách việc làm
      </Link>

      <div className="mt-4 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="rounded bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
              {job.category}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{job.title}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {job.employer?.employerProfile?.companyName ?? job.employer?.fullName} • {job.address},{' '}
              {job.district ? `${job.district}, ` : ''}
              {job.city}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-emerald-700">
              {job.salaryAmount.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-xs text-slate-500">trả theo {job.salaryType}</p>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-6">
          <h2 className="text-sm font-semibold text-slate-900">Mô tả công việc</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {job.description}
          </p>
        </div>

        {job.requiredSkills.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-slate-900">Kỹ năng yêu cầu</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.requiredSkills.map((s) => (
                <span key={s} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {user?.role === 'student' && (
          <form onSubmit={handleApply} className="mt-8 border-t border-slate-100 pt-6">
            <h2 className="text-sm font-semibold text-slate-900">Ứng tuyển ngay</h2>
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
              placeholder="Lời nhắn giới thiệu bản thân hoặc lịch rảnh..."
              className="mt-3 w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
            <button
              type="submit"
              disabled={applying}
              className="mt-3 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {applying ? 'Đang gửi...' : 'Nộp đơn ứng tuyển'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
