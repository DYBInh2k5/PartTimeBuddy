'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface StudentApplication {
  id: string;
  status: string;
  matchScore: number;
  appliedAt: string;
  coverMessage?: string | null;
  job: { id: string; title: string; city: string; salaryAmount: number; salaryType: string };
}

interface EmployerApplicant {
  id: string;
  status: string;
  matchScore: number;
  appliedAt: string;
  coverMessage?: string | null;
  job: { id: string; title: string };
  student: { id: string; fullName: string; email: string; phone?: string | null };
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  shortlisted: 'bg-indigo-50 text-indigo-700',
  interview: 'bg-purple-50 text-purple-700',
  accepted: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
  withdrawn: 'bg-slate-100 text-slate-600',
};

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [studentApps, setStudentApps] = useState<StudentApplication[]>([]);
  const [employerApps, setEmployerApps] = useState<EmployerApplicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user) {
      setLoading(false);
      return;
    }

    if (user.role === 'student') {
      apiFetch<{ applications: StudentApplication[] }>('/users/applications')
        .then((d) => setStudentApps(d.applications))
        .catch((err) => setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu'))
        .finally(() => setLoading(false));
    } else if (user.role === 'employer') {
      apiFetch<{ applicants: EmployerApplicant[] }>('/users/applicants')
        .then((d) => setEmployerApps(d.applicants))
        .catch((err) => setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [authLoading, user]);

  const updateStatus = async (
    jobId: string,
    applicationId: string,
    status: 'shortlisted' | 'interview' | 'accepted' | 'rejected'
  ) => {
    try {
      await apiFetch(`/jobs/${jobId}/applications/${applicationId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setEmployerApps((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status } : a))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cập nhật thất bại');
    }
  };

  const openChat = async (jobId: string, studentId: string) => {
    await apiFetch('/conversations', {
      method: 'POST',
      body: JSON.stringify({ jobId, recipientId: studentId }),
    });
    router.push('/messages');
  };

  if (authLoading || loading) {
    return <main className="mx-auto max-w-5xl px-4 py-10">Đang tải...</main>;
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <p className="text-slate-600">Vui lòng đăng nhập để xem đơn ứng tuyển.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">
        {user.role === 'employer' ? 'Pipeline Ứng viên' : 'Đơn ứng tuyển của tôi'}
      </h1>

      {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {user.role === 'student' && (
        <div className="mt-6 space-y-3">
          {studentApps.length === 0 ? (
            <p className="text-slate-600">Bạn chưa ứng tuyển công việc nào.</p>
          ) : (
            studentApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
              >
                <div>
                  <h2 className="font-bold text-slate-900">{app.job.title}</h2>
                  <p className="text-sm text-slate-600">
                    {app.job.city} • {app.job.salaryAmount.toLocaleString('vi-VN')} đ /{' '}
                    {app.job.salaryType}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    {app.matchScore}% Match
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      STATUS_COLORS[app.status] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {user.role === 'employer' && (
        <div className="mt-6 space-y-3">
          {employerApps.length === 0 ? (
            <p className="text-slate-600">Chưa có ứng viên nào nộp đơn.</p>
          ) : (
            employerApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-indigo-600">{app.job.title}</span>
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                      {app.matchScore}% Match
                    </span>
                  </div>
                  <h2 className="mt-1 font-bold text-slate-900">{app.student.fullName}</h2>
                  <p className="text-sm text-slate-600">
                    {app.student.email} {app.student.phone ? `• ${app.student.phone}` : ''}
                  </p>
                  {app.coverMessage && (
                    <p className="mt-1 text-sm text-slate-500">“{app.coverMessage}”</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      STATUS_COLORS[app.status] ?? 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {app.status}
                  </span>

                  <button
                    onClick={() => openChat(app.job.id, app.student.id)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Nhắn tin
                  </button>

                  {['pending', 'shortlisted', 'interview'].includes(app.status) && (
                    <>
                      {app.status === 'pending' && (
                        <button
                          onClick={() => updateStatus(app.job.id, app.id, 'interview')}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                        >
                          Mời PV
                        </button>
                      )}
                      <button
                        onClick={() => updateStatus(app.job.id, app.id, 'accepted')}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Nhận
                      </button>
                      <button
                        onClick={() => updateStatus(app.job.id, app.id, 'rejected')}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Từ chối
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </main>
  );
}
