import Link from 'next/link';
import { apiFetch } from '@/lib/api';

interface JobItem {
  id: string;
  title: string;
  category: string;
  city: string;
  district?: string | null;
  salaryType: string;
  salaryAmount: number;
  employer?: {
    fullName: string;
    employerProfile?: { companyName?: string | null; verified: boolean } | null;
  };
}

export const dynamic = 'force-dynamic';

export default async function JobsPage() {
  let jobs: JobItem[] = [];
  let apiError = false;

  try {
    const data = await apiFetch<{ jobs: JobItem[] }>('/jobs');
    jobs = data.jobs;
  } catch {
    apiError = true;
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Việc làm bán thời gian</h1>
        <Link href="/" className="text-sm font-medium text-blue-600 hover:underline">
          ← Trang chủ
        </Link>
      </div>

      {apiError ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Không thể kết nối tới API (<code>http://localhost:3000/api/jobs</code>). Hãy khởi động
          PostgreSQL và chạy <code>npm run dev:api</code>.
        </div>
      ) : jobs.length === 0 ? (
        <p className="mt-6 text-slate-600">Chưa có tin tuyển dụng nào.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {jobs.map((job) => (
            <Link
              key={job.id}
              href={`/jobs/${job.id}`}
              className="block rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:ring-blue-400"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold text-slate-900">{job.title}</h2>
                <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  {job.category}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {job.employer?.employerProfile?.companyName ?? job.employer?.fullName}
              </p>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-slate-500">
                  {job.district ? `${job.district}, ` : ''}
                  {job.city}
                </span>
                <span className="font-semibold text-emerald-700">
                  {job.salaryAmount.toLocaleString('vi-VN')} đ / {job.salaryType}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
