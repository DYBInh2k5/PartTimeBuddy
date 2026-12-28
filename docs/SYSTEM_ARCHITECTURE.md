# Kiến trúc hệ thống & Đánh giá kỹ thuật (System Architecture & Audit)

Tài liệu này mô tả chi tiết cấu trúc hiện tại của **Part-Time Buddy** dựa trên mã nguồn thực tế, đồng thời chỉ ra các lỗi kỹ thuật, lỗ hổng bảo mật và khoảng trống giữa thiết kế ban đầu với code hiện có.

---

## 1. Sơ đồ tổng quan hiện tại

```text
+-------------------+       HTTP/REST (JWT)       +---------------------------+
|   Web App (CRA)   | --------------------------> |   Backend Express API     |
| React 18 + MUI v5 |     proxy /api -> :3000     | server-simple.js /        |
+-------------------+                             | server.js                 |
                                                  +-------------+-------------+
+-------------------+       HTTP/REST (JWT)                     |
| Mobile App (Expo) | ------------------------------------------+
| RN 0.72 (chưa đủ) |     http://localhost:3000/api             |
+-------------------+                                           v
                                                  +-------------+-------------+
                                                  |      MongoDB (Mongoose)   |
                                                  |  Users, Jobs,             |
                                                  |  Notifications            |
                                                  +---------------------------+
```

*Các thành phần phụ trợ đã viết code service nhưng **chưa kích hoạt** trong `server-simple.js` và đang bị comment trong `server.js`: Redis (`cacheService`), Bull (`queueService`), Admin routes, Analytics routes.*

---

## 2. Backend (`backend/`)

### 2.1. Entrypoints
- **`src/server-simple.js`** (chạy mặc định khi `npm run dev`):
  - Khởi tạo Express, `helmet`, `cors`, `express-rate-limit`, kết nối MongoDB (cho phép chạy tiếp kể cả khi MongoDB lỗi).
  - Mount 4 nhóm route: `/api/auth`, `/api/jobs`, `/api/users`, `/api/notifications` (dùng `notifications-simple.js` trả về mảng rỗng).
- **`src/server.js`** (chạy khi `npm start`):
  - Bổ sung `compression`, `express-slow-down`, `express-mongo-sanitize`, `xss`, `hpp`, `winston` logger, Swagger UI (`/api-docs`), và `node-cron` (dọn dẹp lúc 2h sáng & gợi ý việc làm lúc 8h sáng).
  - Tuy nhiên `adminRoutes`, `analyticsRoutes`, `queueService`, `cacheService` đều đang bị comment (`Disabled for development`).

### 2.2. Data Models (`src/models/`)

1. **`User` (`src/models/User.js`)**:
   - Trường chung: `email` (unique), `password` (bcrypt hash salt 12), `role` (`student` | `employer`), `profile` (`fullName`, `phone`, `avatar`, `dateOfBirth`, `gender`, `address` với `coordinates: [lng, lat]` index `2dsphere`), `ratings` (nhúng mảng `reviews`), `fcmToken`, `isActive`, `lastLogin`.
   - `studentProfile`: `university`, `major`, `year`, `skills[]`, `availability` (7 ngày trong tuần), `cv` (`education[]`, `experience[]`, `achievements[]`), `gamification` (`points`, `badges[]`, `level`, `completedJobs`).
   - `employerProfile`: `companyName`, `companySize`, `industry`, `description`, `website`, `verified`.
2. **`Job` (`src/models/Job.js`)**:
   - Trường chính: `title`, `description`, `employer` (ref `User`), `category` (`food-service`, `retail`, `tutoring`, `delivery`, `office-work`, `event-staff`, `other`), `location` (`address`, `city`, `district`, `coordinates: [lng, lat]` index `2dsphere`), `salary` (`type`: `hourly` | `daily` | `fixed`, `amount`, `currency`), `workingHours`, `requirements`, `benefits[]`, `applicationDeadline`, `startDate`, `duration`, `maxApplicants`, `status` (`active`, `paused`, `closed`, `expired`), `tags[]`, `urgency`, `views`, `featured`.
   - **Ứng tuyển nhúng trực tiếp**: `applications: [{ applicant, status, appliedAt, message }]`.
3. **`Notification`**:
   - **Lưu ý**: Model `Notification` bị định nghĩa trùng lặp ở 2 nơi (`src/routes/notifications.js` và `src/services/notificationService.js`). Nếu import cả hai sẽ gây lỗi Mongoose `OverwriteModelError`.

### 2.3. Services (`src/services/`)
- **`aiService.js`**: Đã loại bỏ TensorFlow.js ("without TensorFlow for Windows compatibility"), thực chất là thuật toán rule-based + chấm điểm trọng số (`skills: 0.4`, `location: 0.3`, `salary: 0.2`, `schedule: 0.1`) và keyword matching.
- **`cacheService.js`**: Kết nối Redis (`redis` v4) cho jobs, recommendations, trends.
- **`queueService.js`**: Dùng `bull` tạo 4 queue (`email`, `notification`, `ai`, `analytics`).
- **`emailService.js`**: Dùng `nodemailer` đọc template HTML từ `src/templates/email/` (thư mục template chưa tồn tại, sẽ rơi về `getDefaultTemplate`).
- **`notificationService.js`**: Tạo notification trong MongoDB và gửi push qua `firebase-admin`.
- **`uploadService.js`**: Cấu hình Cloudinary + `multer-storage-cloudinary` cho avatar, document, company logo (nhưng `package.json` chưa khai báo `multer-storage-cloudinary`, và `routes/users.js` vẫn đang mock URL).

---

## 3. Frontend Web (`web-app/`)

- Xây dựng bằng **Create React App (`react-scripts` 5.0.1)**, **Material UI v5**, **React Router v6**, **React Query v3**, **React Hook Form**.
- `src/services/api.js`: Dùng Axios với `baseURL: '/api'` (nhờ `"proxy": "http://localhost:3000"` trong `package.json`). Tự động gắn `Authorization: Bearer <token>` từ `localStorage` và redirect về `/login` khi gặp `401`.
- Có đủ các màn hình luồng cơ bản: `LoginPage`, `RegisterPage`, `HomePage`, `JobsPage`, `JobDetailPage`, `CreateJobPage`, `ApplicationsPage`, `ProfilePage`.

---

## 4. Mobile App (`mobile-app/`)

- Khởi tạo bằng **Expo ~49**, **React Native 0.72.6**, **React Navigation 6**, **React Native Paper 5**.
- Hiện trạng thực tế:
  - Mới có: `App.js`, `src/context/AuthContext.js`, `src/services/api.js`, `src/components/JobCard.js`, `src/hooks/` (`useAuth`, `useJobs`, `useLocation`), `src/utils/helpers.js`, và chỉ 2 màn hình (`HomeScreen.js`, `LoginScreen.js`).
  - `App.js` import 6 màn hình **chưa tồn tại**: `RegisterScreen`, `JobListScreen`, `JobDetailScreen`, `ProfileScreen`, `CreateJobScreen`, `NotificationScreen` -> App sẽ **không thể build/chạy** nếu chưa tạo hoặc gỡ các import này.

---

## 5. Đánh giá kỹ thuật: Các lỗi & Điểm nghẽn nghiêm trọng

Đây là danh sách các vấn đề thực tế cần giải quyết (hoặc tránh lặp lại khi làm lại hệ thống):

### 5.1. Lỗi Logic & Dữ liệu (Critical Bugs)
1. **Sai lệch định dạng tọa độ GeoJSON (`jobs.js` vs `Job.js`)**:
   - `Job.js` schema định nghĩa `location.coordinates` là `[Number]` (mảng `[lng, lat]` chuẩn MongoDB `2dsphere`).
   - Nhưng `createJobSchema` trong `routes/jobs.js` lại validate `coordinates` là object `{ lat: number, lng: number }`. Khi tạo job mới sẽ bị lỗi cast/validation hoặc hỏng tìm kiếm `$near`.
2. **Thiếu API cập nhật / xóa / duyệt đơn**:
   - `web-app/src/services/api.js` và `mobile-app/src/services/api.js` đều gọi `PUT /api/jobs/:id` và `DELETE /api/jobs/:id`, nhưng `routes/jobs.js` **chưa có** 2 endpoint này.
   - Chưa có endpoint để nhà tuyển dụng **chấp nhận / từ chối** (`accepted` / `rejected`) đơn ứng tuyển trong `Job.applications`.
3. **Trùng lặp định nghĩa Model `Notification`**:
   - Định nghĩa ở cả `routes/notifications.js` và `services/notificationService.js`.
4. **Thiếu dependency & lỗi runtime tiềm ẩn**:
   - `uploadService.js` require `multer-storage-cloudinary` nhưng không có trong `backend/package.json`.
   - `emailService.js` gọi `nodemailer.createTransporter(...)` (sai tên hàm của nodemailer, đúng là `nodemailer.createTransport(...)`).
   - `routes/users.js` `POST /avatar` trả về URL giả `https://api.example.com/avatars/...` thay vì lưu file thật.
5. **Mobile App không chạy được ngay**:
   - Thiếu 6 screen được import trực tiếp trong `mobile-app/App.js`.
   - `BASE_URL` hardcode `http://localhost:3000/api` (trên thiết bị thật/Android Emulator sẽ không gọi được `localhost`).

### 5.2. Vấn đề Thiết kế Database & Hiệu năng
- **Nhúng `applications` vào `Job` và `reviews` vào `User`**: Khi một tin tuyển dụng có nhiều ứng viên hoặc user có nhiều đánh giá, document phình to, khó phân trang/lọc độc lập, khó query lịch sử ứng tuyển, và dễ xung đột ghi đồng thời. Nên tách thành collection/bảng riêng (`Application`, `Review`).
- **Tài liệu & Code không đồng bộ**: `README.md` và `PROJECT_STATUS.md` mô tả hệ thống có TensorFlow.js, PWA, offline support, admin panel, video interview... nhưng thực tế nhiều phần chỉ là placeholder hoặc đã bị comment.

### 5.3. Vấn đề Bảo mật
- **JWT Secret fallback yếu**: `process.env.JWT_SECRET || 'your-secret-key'` ở nhiều file — nếu quên set env, kẻ tấn công có thể giả mạo token.
- **Lưu JWT ở `localStorage` (Web)** và không có cơ chế Refresh Token / thu hồi token khi đổi mật khẩu hoặc bị khóa tài khoản (chỉ check `isActive` ở DB).
- **Phân quyền Admin sơ sài**: `adminAuth.js` kiểm tra bằng danh sách `ADMIN_EMAILS` trong `.env` thay vì role/RBAC chuẩn.
- **Mass assignment khi update profile**: `routes/users.js` `PUT /profile` merge trực tiếp `req.body` vào `user[key]` sau khi Joi validate, vẫn tiềm ẩn rủi ro ghi đè các field nhạy cảm nếu mở rộng schema không cẩn thận.
