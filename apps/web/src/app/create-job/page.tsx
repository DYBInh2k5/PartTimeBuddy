'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DAY_LABELS,
  JOB_CATEGORIES,
  JOB_CATEGORY_LABELS,
  SALARY_TYPES,
  WORK_SCHEDULE_TYPES,
} from '@ptb/shared';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api';

interface ShiftDraft {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotsNeeded: number;
}

export default function CreateJobPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: JOB_CATEGORIES[0] as string,
    address: '',
    city: 'Hồ Chí Minh',
    district: '',
    salaryType: SALARY_TYPES[0] as string,
    salaryAmount: '35000',
    workScheduleType: WORK_SCHEDULE_TYPES[0] as string,
    skillsText: '',
    benefitsText: '',
  });
  const [shifts, setShifts] = useState<ShiftDraft[]>([
    { dayOfWeek: 2, startTime: '18:00', endTime: '22:00', slotsNeeded: 1 },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user && user.role !== 'employer') {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-red-600">Chỉ nhà tuyển dụng mới có thể đăng tin.</p>
      </main>
    );
  }

  const addShift = () => {
    setShifts((prev) => [
      ...prev,
      { dayOfWeek: 6, startTime: '09:00', endTime: '17:00', slotsNeeded: 1 },
    ]);
  };

  const updateShift = (idx: number, patch: Partial<ShiftDraft>) => {
    setShifts((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const removeShift = (idx: number) => {
    setShifts((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const requiredSkills = form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const benefits = form.benefitsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiFetch<{ job: { id: string } }>('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          category: form.category,
          address: form.address,
          city: form.city,
          district: form.district || undefined,
          salaryType: form.salaryType,
          salaryAmount: Number(form.salaryAmount),
          workScheduleType: form.workScheduleType,
          requiredSkills,
          benefits,
          shifts,
        }),
      });
      router.push(`/jobs/${res.job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng tin thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Đăng tin tuyển dụng</h1>
        <p className="mt-1 text-sm text-slate-600">
          Khai báo ca làm cụ thể giúp hệ thống tự động ghép nối sinh viên có lịch rảnh phù hợp.
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Tiêu đề</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Ví dụ: Nhân viên phục vụ ca tối"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Ngành nghề</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {JOB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {JOB_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Lịch làm việc</label>
              <select
                value={form.workScheduleType}
                onChange={(e) => setForm((f) => ({ ...f, workScheduleType: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {WORK_SCHEDULE_TYPES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Hình thức lương</label>
              <select
                value={form.salaryType}
                onChange={(e) => setForm((f) => ({ ...f, salaryType: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {SALARY_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Mức lương (VND)</label>
              <input
                type="number"
                required
                min={1000}
                value={form.salaryAmount}
                onChange={(e) => setForm((f) => ({ ...f, salaryAmount: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Địa chỉ</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Thành phố</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Quận / Huyện</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Ca làm việc cần tuyển</span>
              <button
                type="button"
                onClick={addShift}
                className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                + Thêm ca
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {shifts.map((shift, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2">
                  <select
                    value={shift.dayOfWeek}
                    onChange={(e) => updateShift(idx, { dayOfWeek: Number(e.target.value) })}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                      <option key={d} value={d}>
                        {DAY_LABELS[d]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={shift.startTime}
                    onChange={(e) => updateShift(idx, { startTime: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  />
                  <span className="text-xs text-slate-500">–</span>
                  <input
                    type="time"
                    value={shift.endTime}
                    onChange={(e) => updateShift(idx, { endTime: e.target.value })}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={shift.slotsNeeded}
                    onChange={(e) => updateShift(idx, { slotsNeeded: Number(e.target.value) })}
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    title="Số lượng"
                  />
                  <button
                    type="button"
                    onClick={() => removeShift(idx)}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Kỹ năng (cách nhau dấu phẩy)
              </label>
              <input
                type="text"
                value={form.skillsText}
                onChange={(e) => setForm((f) => ({ ...f, skillsText: e.target.value }))}
                placeholder="Giao tiếp, Nhanh nhẹn"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Quyền lợi (cách nhau dấu phẩy)
              </label>
              <input
                type="text"
                value={form.benefitsText}
                onChange={(e) => setForm((f) => ({ ...f, benefitsText: e.target.value }))}
                placeholder="Bao ăn ca, Thưởng tip"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Mô tả công việc</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Đang đăng...' : 'Đăng tin tuyển dụng'}
          </button>
        </form>
      </div>
    </main>
  );
}
