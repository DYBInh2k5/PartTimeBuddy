import Link from 'next/link';
import { JOB_CATEGORIES, JOB_CATEGORY_LABELS } from '@ptb/shared';

const CATEGORY_HINTS: Record<string, { emoji: string; desc: string }> = {
  'food-service': { emoji: '☕', desc: 'Barista, phục vụ, phụ bếp' },
  retail: { emoji: '🛍️', desc: 'Thu ngân, bán hàng, kho' },
  tutoring: { emoji: '📚', desc: 'Gia sư, trợ giảng, ngoại ngữ' },
  delivery: { emoji: '🛵', desc: 'Giao hàng nội thành linh hoạt' },
  'office-work': { emoji: '💻', desc: 'Admin, nhập liệu, CSKH' },
  'event-staff': { emoji: '🎤', desc: 'PG/PB, hỗ trợ sự kiện' },
  other: { emoji: '✨', desc: 'Nhiều công việc bán thời gian khác' },
};

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-10 text-white shadow-lg sm:px-10 sm:py-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <img src="/logo.png" alt="Logo" className="h-4 w-4 rounded-sm object-cover" />
              <span>Nền tảng việc làm bán thời gian thông minh cho sinh viên</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Tìm ca làm khớp lịch học, gần trường & minh bạch lương
            </h1>
            <p className="mt-4 text-base text-indigo-100 sm:text-lg">
              Tự động tính điểm phù hợp theo kỹ năng, khung giờ rảnh và vị trí. Kết nối trực tiếp
              với nhà tuyển dụng đã xác minh.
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

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl bg-white/10 p-2 shadow-2xl ring-1 ring-white/20 backdrop-blur">
              <img
                src="/images/hero-illustration.jpg"
                alt="Sinh viên làm việc bán thời gian linh hoạt cùng Part-Time Buddy"
                className="aspect-video w-full rounded-xl object-cover"
              />
            </div>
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
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {JOB_CATEGORIES.map((category) => {
            const info = CATEGORY_HINTS[category] ?? { emoji: '💼', desc: '' };
            return (
              <Link
                key={category}
                href={`/jobs?category=${category}`}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-lg shadow-sm ring-1 ring-slate-200">
                  {info.emoji}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {JOB_CATEGORY_LABELS[category]}
                  </p>
                  <p className="text-xs text-slate-500">{info.desc}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
