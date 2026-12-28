'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface StudentApplication {
  id: string;
  status: string;
  appliedAt: string;
  coverMessage?: string | null;
  job: { id: string; title: string; city: string; salaryAmount: number; salaryType: string };
}

interface EmployerApplicant {
  id: string;
  status: string;
  appliedAt: string;
  coverMessage?: string | null;
  job: { id: string; title: string };
  student: { id: string; fullName: string; email: string; phone?: string | null };
}

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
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

  const updateStatus = async (jobId: string, applicationId: string, status: 'accepted' | 'rejected') => {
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

  if (authLoading || loading) {
    return <main className="mx-auto max-w-4xl px-6 py-10">Đang tải...</main>;
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p className="text-slate-600">Vui lòng đăng nhập để xem đơn ứng tuyển.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-2xl font-bold text-slate-900">
        {user.role === 'employer' ? 'Quản lý ứng viên' : 'Đơn ứng tuyển của tôi'}
      </h1>

      {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {user.role === 'student' && (
        <div className="mt-6 space-y-3">
          {studentApps.length === 0 ? (
            <p className="text-slate-600">Bạn chưa ứng tuyển công việc nào.</p>
          ) : (
            studentApps.map((app) => (
              <div
                key={app.id}
                className="flex items-center justify-between rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
              >
                <div>
                  <h2 className="font-semibold text-slate-900">{app.job.title}</h2>
                  <p className="text-sm text-slate-600">
                    {app.job.city} • {app.job.salaryAmount.toLocaleString('vi-VN')} đ /{' '}
                    {app.job.salaryType}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {app.status}
                </span>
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
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
              >
                <div>
                  <p className="text-xs font-medium text-blue-600">{app.job.title}</p>
                  <h2 className="font-semibold text-slate-900">{app.student.fullName}</h2>
                  <p className="text-sm text-slate-600">
                    {app.student.email} {app.student.phone ? `• ${app.student.phone}` : ''}
                  </p>
                  {app.coverMessage && (
                    <p className="mt-1 text-sm text-slate-500">“{app.coverMessage}”</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {app.status}
                  </span>
                  {app.status === 'pending' && (
                    <>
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
