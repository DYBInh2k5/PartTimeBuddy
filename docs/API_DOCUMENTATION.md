# Tài liệu API — Part-Time Buddy

Tài liệu này mô tả chính xác các API endpoint đang có trong `backend/src/routes/`.

- **Base URL (Local):** `http://localhost:3000/api`
- **Swagger UI (chỉ bật khi chạy `server.js`):** `http://localhost:3000/api-docs`
- **Xác thực:** JWT Bearer Token trong header:
  ```http
  Authorization: Bearer <token>
  ```

---

## 1. Hệ thống & Health Check

| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Không | Trả về trạng thái server, kết nối MongoDB (`connected` / `disconnected`), version. |
| `GET` | `/api/status` | Không | Trả về tên API, version, `NODE_ENV`, timestamp. |

---

## 2. Authentication (`/api/auth`)

Nguồn: `backend/src/routes/auth.js`

### `POST /api/auth/register`
Đăng ký tài khoản mới (`student` hoặc `employer`).

- **Body (Joi validated):**
  ```json
  {
    "email": "student@example.com",
    "password": "password123",
    "role": "student",
    "fullName": "Nguyễn Văn A",
    "phone": "0123456789"
  }
  ```
- **Response (`201 Created`):** Trả về `message`, `token` (JWT hạn `7d`), `user` (`id`, `email`, `role`, `profile`).

### `POST /api/auth/login`
Đăng nhập và cập nhật `lastLogin`.

- **Body:** `{ "email": "...", "password": "..." }`
- **Response (`200 OK`):** `{ message, token, user }`. Trả về `401` nếu sai email/mật khẩu.

### `GET /api/auth/me`
Lấy thông tin chi tiết user hiện tại (bỏ trường `password`). Yêu cầu `Authorization: Bearer <token>`.

---

## 3. Jobs (`/api/jobs`)

Nguồn: `backend/src/routes/jobs.js`

### `GET /api/jobs`
Lấy danh sách việc làm có `status: 'active'` kèm phân trang và bộ lọc.

- **Query Parameters:**
  - `page` (mặc định `1`), `limit` (mặc định `10`)
  - `category`: `food-service` | `retail` | `tutoring` | `delivery` | `office-work` | `event-staff` | `other`
  - `city`: tìm gần đúng (case-insensitive regex) theo `location.city`
  - `salaryMin`, `salaryMax`: lọc theo `salary.amount`
  - `lat`, `lng`, `radius` (km, mặc định `10`): tìm kiếm địa lý `$near` trên `location.coordinates`
  - `search`: `$text` search trên `title`, `description`, `tags`
- **Response (`200 OK`):** `{ jobs: [...], pagination: { page, limit, total, pages } }`

### `GET /api/jobs/:id`
Lấy chi tiết 1 việc làm (populate `employer` và `applications.applicant`), đồng thời tự động tăng `views` lên 1.

### `POST /api/jobs`
Tạo việc làm mới. Yêu cầu JWT + `role === 'employer'`.

- **Body (Joi validated):** `title`, `description`, `category`, `location` (`address`, `city`, `district?`, `coordinates`), `salary` (`type`: `hourly` | `daily` | `fixed`, `amount`), `workingHours` (`type`: `flexible` | `fixed`, `totalHoursPerWeek?`), `requirements?`, `applicationDeadline?`, `startDate?`.
- **Lỗi hiện tại cần lưu ý:** `createJobSchema` đang validate `location.coordinates` dạng `{ lat, lng }`, trong khi Mongoose schema `Job.js` định nghĩa `coordinates` là mảng `[Number]` (`[lng, lat]`).

### `POST /api/jobs/:id/apply`
Ứng tuyển vào việc làm. Yêu cầu JWT + `role === 'student'`.

- **Body:** `{ "message": "Lời nhắn ứng tuyển (optional)" }`
- **Lưu ý:** Chặn ứng tuyển trùng lặp trên cùng 1 job (`400 Bad Request`).

> [!WARNING]
> **Endpoint còn thiếu:** `web-app/src/services/api.js` và `mobile-app/src/services/api.js` có gọi `PUT /api/jobs/:id` và `DELETE /api/jobs/:id`, nhưng `backend/src/routes/jobs.js` chưa triển khai 2 route này, cũng như chưa có route duyệt/từ chối ứng viên.

---

## 4. Users (`/api/users`)

Nguồn: `backend/src/routes/users.js`

| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :--- | :--- |
| `PUT` | `/api/users/profile` | JWT | Cập nhật `profile`, `studentProfile`, `employerProfile`. |
| `POST` | `/api/users/avatar` | JWT | Upload field `avatar` (ảnh tối đa 5MB qua Multer memoryStorage). **Hiện tại đang mock URL** `https://api.example.com/avatars/<userId>.jpg`. |
| `GET` | `/api/users/applications` | JWT (`student`) | Lấy danh sách các job mà sinh viên đã ứng tuyển kèm trạng thái. |
| `GET` | `/api/users/applicants` | JWT (`employer`) | Lấy danh sách toàn bộ ứng viên đã nộp đơn vào các job của nhà tuyển dụng. |
| `POST` | `/api/users/:userId/rate` | JWT | Đánh giá user (`rating` từ 1–5, `comment`). |

---

## 5. Notifications (`/api/notifications`)

- Khi chạy `npm run dev` (`server-simple.js`), hệ thống dùng `notifications-simple.js`:
  - `GET /api/notifications` -> luôn trả về `{ notifications: [], unreadCount: 0, pagination: { page: 1, limit: 20 } }`.
  - `PUT /api/notifications/:id/read` -> trả về thông báo thành công giả lập.
  - `POST /api/notifications/fcm-token` -> trả về thông báo thành công giả lập.
- Khi chạy `npm start` (`server.js`), hệ thống dùng `notifications.js` (lưu MongoDB + Firebase Cloud Messaging, có thêm `PUT /api/notifications/read-all`).

---

## 6. Admin & Analytics (Đang tắt trong `server.js`)

Các file route đã được viết sẵn nhưng **đang bị comment** trong `server.js` (chưa mount):
- `backend/src/routes/admin.js` (`/api/admin/*`): Yêu cầu `auth` + `adminAuth` (email nằm trong `ADMIN_EMAILS`). Có `/dashboard`, `/users`, `/users/:id/toggle-status`, `/jobs`, v.v.
- `backend/src/routes/analytics.js` (`/api/analytics/*`): Có `/job-trends`, `/salary-insights`, `/user-activity`, `/location-heatmap` (phụ thuộc `cacheService` Redis và `aiService`).
