import Link from 'next/link';
import { JOB_CATEGORIES, JOB_CATEGORY_LABELS } from '@ptb/shared';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-8 py-14 text-white shadow-lg">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            Nền tảng việc làm bán thời gian thông minh cho sinh viên
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
            Tìm ca làm khớp lịch học, gần trường & minh bạch lương
          </h1>
          <p className="mt-4 text-base text-indigo-100 sm:text-lg">
            Tự động tính điểm phù hợp theo kỹ năng, khung giờ rảnh và vị trí. Kết nối trực tiếp với
            nhà tuyển dụng đã xác minh.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/jobs"
              className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm hover:bg-indigo-50"
            >
              Khám phá việc làm
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20"
            >
              Tạo hồ sơ ngay
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Smart Matching
          </p>
          <h2 className="mt-2 text-lg font-bold text-slate-900">Gợi ý theo ca rảnh & kỹ năng</h2>
          <p className="mt-1 text-sm text-slate-600">
            Chấm điểm độ phù hợp 0–100% dựa trên lịch học, kỹ năng và khoảng cách di chuyển.
          </p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
            Verified Employers
          </p>
          <h2 className="mt-2 text-lg font-bold text-slate-900">Nhà tuyển dụng xác minh KYC</h2>
          <p className="mt-1 text-sm text-slate-600">
            Thông tin cửa hàng, mức lương theo giờ/ca và địa điểm được kiểm duyệt rõ ràng.
          </p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">
            Direct Chat & Pipeline
          </p>
          <h2 className="mt-2 text-lg font-bold text-slate-900">Nhắn tin & theo dõi đơn</h2>
          <p className="mt-1 text-sm text-slate-600">
            Trao đổi lịch phỏng vấn trực tiếp và cập nhật trạng thái đơn theo thời gian thực.
          </p>
        </div>
      </section>

      <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Ngành nghề phổ biến</h2>
          <Link href="/jobs" className="text-sm font-medium text-indigo-600 hover:underline">
            Xem tất cả →
          </Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {JOB_CATEGORIES.map((category) => (
            <Link
              key={category}
              href={`/jobs?category=${category}`}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              {JOB_CATEGORY_LABELS[category]}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
