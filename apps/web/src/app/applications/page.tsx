'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface StudentApplication {
  id: string;
  status: string;
  matchScore: number;
  appliedAt: string;
  coverMessage?: string | null;
  job: {
    id: string;
    title: string;
    city: string;
    salaryAmount: number;
    salaryType: string;
    employer?: { id: string; fullName: string };
  };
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

interface AttendanceRecord {
  id: string;
  qrToken: string;
  status: string;
  hoursWorked: number;
  pointsAwarded: number;
  job: { id: string; title: string };
  student: { id: string; fullName: string };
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
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [qrInput, setQrInput] = useState('');
  const [reviewTarget, setReviewTarget] = useState<{
    userId: string;
    jobId: string;
    name: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [attRes] = await Promise.all([
        apiFetch<{ attendances: AttendanceRecord[] }>('/attendance').catch(() => ({
          attendances: [],
        })),
      ]);
      setAttendances(attRes.attendances);

      if (user.role === 'student') {
        const d = await apiFetch<{ applications: StudentApplication[] }>('/users/applications');
        setStudentApps(d.applications);
      } else if (user.role === 'employer') {
        const d = await apiFetch<{ applicants: EmployerApplicant[] }>('/users/applicants');
        setEmployerApps(d.applicants);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) {
      if (!authLoading) setLoading(false);
      return;
    }
    loadData();
  }, [authLoading, user, loadData]);

  const updateStatus = async (
    jobId: string,
    applicationId: string,
    status: 'shortlisted' | 'interview' | 'accepted' | 'rejected'
  ) => {
    setError(null);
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

  const issueQr = async (jobId: string, studentId: string) => {
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ attendance: AttendanceRecord }>('/attendance/issue', {
        method: 'POST',
        body: JSON.stringify({ jobId, studentId }),
      });
      setNotice(`Đã tạo mã chấm công ca làm: ${res.attendance.qrToken}`);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo mã');
    }
  };

  const handleCheckAction = async (type: 'check-in' | 'check-out') => {
    if (!qrInput.trim()) return;
    setError(null);
    setNotice(null);
    try {
      const res = await apiFetch<{ message: string }>(`/attendance/${type}`, {
        method: 'POST',
        body: JSON.stringify({ qrToken: qrInput.trim() }),
      });
      setNotice(res.message);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thao tác thất bại');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setError(null);
    try {
      await apiFetch(`/users/${reviewTarget.userId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          jobId: reviewTarget.jobId,
          rating,
          comment: reviewComment || undefined,
        }),
      });
      setNotice(`Đã gửi đánh giá ${rating}⭐ cho ${reviewTarget.name}!`);
      setReviewTarget(null);
      setReviewComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gửi đánh giá thất bại');
    }
  };

  const openChat = async (jobId: string, studentId: string) => {
    await apiFetch('/conversations', {
      method: 'POST',
      body: JSON.stringify({ jobId, recipientId: studentId }),
    });
    router.push('/messages');
  };

  const withdrawApp = async (jobId: string, applicationId: string) => {
    setError(null);
    try {
      await apiFetch(`/jobs/${jobId}/withdraw`, { method: 'PATCH' });
      setStudentApps((prev) =>
        prev.map((a) => (a.id === applicationId ? { ...a, status: 'withdrawn' } : a))
      );
      setNotice('Đã rút đơn ứng tuyển.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể rút đơn');
    }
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
        {user.role === 'employer' ? 'Pipeline Ứng viên & Chấm công' : 'Đơn ứng tuyển & Chấm công'}
      </h1>

      {notice && (
        <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
          {notice}
        </div>
      )}
      {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {user.role === 'student' && (
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Check-in / Check-out Ca làm (QR Code)</h2>
          <p className="mt-1 text-xs text-slate-500">
            Nhập mã chấm công do Nhà tuyển dụng cấp để tích giờ làm và nhận điểm uy tín.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value.toUpperCase())}
              placeholder="Ví dụ: PTB-A1B2C3D4"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <button
              onClick={() => handleCheckAction('check-in')}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Check-in
            </button>
            <button
              onClick={() => handleCheckAction('check-out')}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Check-out
            </button>
          </div>
        </section>
      )}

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
                  {app.status === 'accepted' && app.job.employer && (
                    <button
                      onClick={() =>
                        setReviewTarget({
                          userId: app.job.employer!.id,
                          jobId: app.job.id,
                          name: app.job.employer!.fullName,
                        })
                      }
                      className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"
                    >
                      Đánh giá NTD
                    </button>
                  )}
                  {['pending', 'shortlisted', 'interview'].includes(app.status) && (
                    <button
                      onClick={() => withdrawApp(app.job.id, app.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Rút đơn
                    </button>
                  )}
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

                  {app.status === 'accepted' && (
                    <>
                      <button
                        onClick={() => issueQr(app.job.id, app.student.id)}
                        className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        Cấp mã QR ca
                      </button>
                      <button
                        onClick={() =>
                          setReviewTarget({
                            userId: app.student.id,
                            jobId: app.job.id,
                            name: app.student.fullName,
                          })
                        }
                        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"
                      >
                        Đánh giá
                      </button>
                    </>
                  )}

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

      {attendances.length > 0 && (
        <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Lịch sử mã chấm công gần đây</h2>
          <div className="mt-3 space-y-2">
            {attendances.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-indigo-700">{a.qrToken}</span> •{' '}
                  {a.job.title} ({a.student.fullName})
                </div>
                <div className="flex items-center gap-2">
                  {a.hoursWorked > 0 && <span>{a.hoursWorked}h</span>}
                  {a.pointsAwarded > 0 && (
                    <span className="font-bold text-emerald-700">+{a.pointsAwarded}đ</span>
                  )}
                  <span className="rounded bg-white px-2 py-0.5 font-semibold ring-1 ring-slate-200">
                    {a.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={submitReview}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Đánh giá {reviewTarget.name}</h2>
            <div className="mt-4 flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                    rating >= star
                      ? 'bg-amber-400 text-slate-900'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {star}★
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Nhận xét về thái độ làm việc / môi trường..."
              className="mt-4 w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Gửi đánh giá
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
