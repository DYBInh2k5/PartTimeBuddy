import Link from 'next/link';
import { JOB_CATEGORIES } from '@ptb/shared';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          Part-Time Buddy v2 (Next.js + Fastify + PostgreSQL)
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Tìm việc làm bán thời gian phù hợp lịch học của bạn
        </h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Nền tảng kết nối sinh viên và nhà tuyển dụng theo vị trí địa lý, kỹ năng và khung giờ
          rảnh trong tuần.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/jobs"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Khám phá việc làm
          </Link>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Ngành nghề phổ biến
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {JOB_CATEGORIES.map((category) => (
              <span
                key={category}
                className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
              >
                {category}
              </span>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
