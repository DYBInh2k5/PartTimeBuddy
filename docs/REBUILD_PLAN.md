# Định hướng & Kế hoạch Làm lại Toàn bộ Hệ thống (Rebuild Plan)

Tài liệu này đề xuất kiến trúc mới, công nghệ phù hợp và lộ trình triển khai để xây dựng lại **Part-Time Buddy** từ nền tảng vững chắc, khắc phục triệt để các giới hạn của phiên bản hiện tại.

---

## 1. Tại sao nên làm lại thay vì vá trực tiếp?

1. **Mã nguồn hiện tại thiếu đồng bộ giữa thiết kế và thực thi:**
   - Nhiều file tách đôi (`server.js` vs `server-simple.js`, `notifications.js` vs `notifications-simple.js`, `App.js` vs `App-simple.js`).
   - Mobile app thiếu 6 màn hình, Web app dùng Create React App (`react-scripts` đã ngừng bảo trì chính thức) và MUI v5 / React Query v3 bản cũ.
2. **Thiết kế dữ liệu ban đầu khó mở rộng:**
   - Nhúng `applications` vào `Job` và `reviews` vào `User` làm document phình to, khó phân trang, khó truy vấn thống kê và dễ conflict.
3. **Không có TypeScript & chia sẻ kiểu dữ liệu:**
   - Lỗi lệch schema như `coordinates: { lat, lng }` vs `[lng, lat]` xảy ra vì Backend, Web và Mobile không dùng chung schema/types.

---

## 2. Kiến trúc & Tech Stack Đề xuất

### 2.1. Cấu trúc Monorepo (Turborepo / pnpm workspaces)
Thống nhất toàn bộ mã nguồn vào một monorepo dùng **TypeScript** xuyên suốt:

```text
part-time-buddy/
├── apps/
│   ├── api/                 # Backend API (NestJS hoặc Fastify/Express + TypeScript)
│   ├── web/                 # Web App + Employer/Admin Portal (Next.js App Router)
│   └── mobile/              # Mobile App (Expo SDK mới nhất + Expo Router)
├── packages/
│   ├── shared/              # Zod schemas, TypeScript types, constants, utils dùng chung
│   ├── db/                  # Prisma / Drizzle schema + migrations (nếu dùng PostgreSQL)
│   └── ui/                  # Design tokens / shared components (nếu cần)
└── docker-compose.yml       # PostgreSQL (+ PostGIS), Redis, MinIO/S3 local
```

**Lợi ích cốt lõi:** Định nghĩa validation schema (bằng **Zod**) 1 lần ở `packages/shared` -> dùng chung cho Backend validation, Web form, và Mobile form -> triệt tiêu lỗi lệch payload giữa Client và Server.

### 2.2. Lựa chọn Database: PostgreSQL + PostGIS (Khuyến nghị) thay cho MongoDB
- **Lý do:** Nghiệp vụ của Part-Time Buddy mang tính **quan hệ chặt chẽ** (Users <-> Jobs <-> Applications <-> Shifts <-> Reviews <-> Notifications) và **truy vấn địa lý** (tìm việc quanh vị trí sinh viên).
- **PostgreSQL + PostGIS + Prisma (hoặc Drizzle ORM)** giúp:
  - Toàn vẹn dữ liệu (foreign keys, transactions khi nhận ứng viên / giới hạn `maxApplicants`).
  - Truy vấn bán kính/khoảng cách cực nhanh và chính xác với `PostGIS` (`ST_DWithin`, `ST_Distance`).
  - Dễ làm báo cáo thống kê (salary insights, funnel ứng tuyển) mà không cần pipeline aggregation phức tạp.

### 2.3. Tech Stack chi tiết cho từng tầng

| Tầng | Đề xuất | Lý do |
| :--- | :--- | :--- |
| **Backend API** | **NestJS** (hoặc **Fastify + Zod**) + TypeScript | Kiến trúc module rõ ràng (Auth, Jobs, Applications, Matching, Chat, Notifications), tích hợp sẵn OpenAPI/Swagger, DI, Guards phân quyền RBAC. |
| **Auth & Security** | Access Token (ngắn hạn, 15m) + Refresh Token (lưu DB/Redis để thu hồi được), RBAC (`student`, `employer`, `admin`) | Khắc phục lỗ hổng token 7 ngày không thu hồi được, bỏ kiểm tra admin bằng env email list. |
| **Web Frontend** | **Next.js (App Router)** + TypeScript + **Tailwind CSS + shadcn/ui** + **TanStack Query v5** | Thay thế CRA đã lỗi thời; hỗ trợ SEO cho trang danh sách việc làm công khai (`/jobs`), SSR nhanh, UI hiện đại. |
| **Mobile App** | **Expo (SDK 52+)** + **Expo Router** + NativeWind / Tamagui | File-based routing, dễ build OTA/EAS, đồng bộ cấu trúc với Next.js. |
| **Real-time & Queue** | **Socket.io** (hoặc WebSocket) + **BullMQ** (Redis) | Thông báo realtime khi có ứng viên mới / trạng thái đơn thay đổi; xử lý gửi email, push notification, matching bất đồng bộ. |
| **File Storage** | **Cloudflare R2** hoặc **AWS S3 / Cloudinary** (qua Presigned URL) | Client upload thẳng lên storage bằng presigned URL, không dồn tải file qua Node server. |
| **AI & Matching** | Giai đoạn 1: Scoring engine kết hợp SQL/PostGIS + trọng số kỹ năng & lịch rảnh.<br>Giai đoạn 2: Vector embedding (pgvector) gợi ý việc làm ngữ nghĩa. | Thực tế, ổn định, không phụ thuộc TensorFlow.js gây lỗi cài đặt trên Windows. |

---

## 3. Thiết kế Database mới (Chuẩn hóa các bảng chính)

Tách các thực thể nhúng thành bảng độc lập:

1. **`users`**: `id`, `email`, `passwordHash`, `role` (`student` | `employer` | `admin`), `fullName`, `phone`, `avatarUrl`, `isActive`, `isVerified`, `createdAt`.
2. **`student_profiles`**: `userId` (PK/FK), `university`, `major`, `year`, `skills[]`, `bio`, `cvUrl`, `location` (`PostGIS Point`), `points`, `level`.
3. **`student_availabilities`**: `id`, `studentId`, `dayOfWeek` (`0-6`), `startTime`, `endTime` -> dễ query trùng lịch làm việc với ca làm của Job.
4. **`employer_profiles`**: `userId` (PK/FK), `companyName`, `taxCode`, `industry`, `website`, `verifiedStatus`.
5. **`jobs`**: `id`, `employerId`, `title`, `description`, `category`, `salaryType`, `salaryAmount`, `address`, `city`, `district`, `location` (`PostGIS Point`), `workScheduleType`, `maxApplicants`, `status`, `deadline`, `createdAt`.
6. **`applications`** *(tách riêng)*: `id`, `jobId`, `studentId`, `status` (`pending`, `shortlisted`, `accepted`, `rejected`, `withdrawn`), `coverMessage`, `appliedAt`, `reviewedAt`. Unique constraint `(jobId, studentId)`.
7. **`reviews`** *(tách riêng)*: `id`, `jobId`, `reviewerId`, `targetUserId`, `rating` (`1-5`), `comment`, `createdAt`.
8. **`notifications`**: `id`, `recipientId`, `type`, `title`, `body`, `payload` (JSON), `readAt`, `createdAt`.

---

## 4. Lộ trình Triển khai (4 Giai đoạn)

### Giai đoạn 1: Nền tảng & Core API (Tuần 1–2)
- Khởi tạo monorepo (`pnpm` + `Turborepo`), `docker-compose.yml` (PostgreSQL + PostGIS + Redis).
- Xây dựng `packages/shared` (Zod schemas, enums, error codes).
- Xây dựng `apps/api`: Auth (Register, Login, Refresh Token, Logout, RBAC), User Profile, Presigned Upload.
- Viết unit/integration test ngay cho các luồng Auth & Permissions.

### Giai đoạn 2: Core Nghiệp vụ Tuyển dụng (Tuần 3–4)
- CRUD Jobs đầy đủ (`GET`, `POST`, `PUT`, `DELETE`, tìm kiếm theo bán kính PostGIS + filter lương/ngành/lịch rảnh).
- Luồng Application hoàn chỉnh: Sinh viên nộp đơn/rút đơn -> Nhà tuyển dụng xem danh sách, lọc, duyệt (`accepted` / `rejected`) trong database transaction.
- Hệ thống Notification (lưu DB + WebSocket/FCM) khi có đơn mới hoặc đơn được duyệt.

### Giai đoạn 3: Web App & Mobile App (Tuần 5–7)
- **Web (`apps/web`):** Trang tìm việc công khai (SEO-friendly), Dashboard Sinh viên (hồ sơ, lịch rảnh, theo dõi đơn), Dashboard Nhà tuyển dụng (đăng tin, quản lý ứng viên theo trạng thái), Admin Panel (duyệt doanh nghiệp, khóa tài khoản, thống kê).
- **Mobile (`apps/mobile`):** Hoàn thiện toàn bộ luồng cốt lõi cho Sinh viên (tìm việc gần đây trên bản đồ, ứng tuyển nhanh, nhận push notification).

### Giai đoạn 4: Tối ưu, Matching & Triển khai (Tuần 8+)
- Matching Engine (chấm điểm độ phù hợp dựa trên khoảng cách + kỹ năng + lịch rảnh trùng khớp).
- Hệ thống đánh giá hai chiều sau khi hoàn thành công việc + Gamification (điểm/huy hiệu chỉ cộng qua event hợp lệ phía server).
- CI/CD (GitHub Actions: lint, typecheck, test, build Docker image) và deploy production.
