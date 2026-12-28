# Part-Time Buddy

Nền tảng kết nối sinh viên với việc làm bán thời gian (part-time) dựa trên kỹ năng, lịch trình rảnh và vị trí địa lý.

> [!NOTE]
> Bộ tài liệu này đã được viết lại để phản ánh **đúng hiện trạng mã nguồn thực tế** trong repository, đồng thời làm nền tảng cho kế hoạch tái cấu trúc / làm lại toàn bộ hệ thống.

---

## Tổng quan kiến trúc hiện tại

Repository hiện tại gồm 3 thành phần chính (cấu trúc multi-folder chưa dùng workspace monorepo):

```text
Part_Time_Buddy/
├── backend/                 # REST API Server (Node.js + Express + MongoDB/Mongoose)
│   ├── src/
│   │   ├── server.js        # Entrypoint đầy đủ (production-intended, một số module đang comment)
│   │   ├── server-simple.js # Entrypoint rút gọn đang dùng cho `npm run dev`
│   │   ├── middleware/      # auth.js (JWT), adminAuth.js
│   │   ├── models/          # User.js, Job.js (+ Notification định nghĩa trong route/service)
│   │   ├── routes/          # auth, jobs, users, notifications, notifications-simple, admin, analytics
│   │   ├── services/        # aiService, cacheService, queueService, emailService, notificationService, uploadService
│   │   └── scripts/         # seedData.js
│   └── .env.example
├── web-app/                 # Web Frontend (React 18 + CRA + MUI v5 + React Query v3)
│   └── src/
│       ├── contexts/        # AuthContext.js
│       ├── services/        # api.js (Axios)
│       ├── components/      # JobCard, JobFilters, Layout, LoadingSpinner
│       └── pages/           # Home, Jobs, JobDetail, CreateJob, Applications, Profile, Login, Register
├── mobile-app/              # Mobile App (React Native + Expo ~49 + React Native Paper)
│   └── src/                 # Mới hoàn thiện khung Auth/API/Home/Login; một số màn hình import trong App.js chưa tạo
├── docs/                    # Tài liệu hệ thống
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── SETUP_GUIDE.md
│   ├── DEPLOYMENT_GUIDE.md
│   └── REBUILD_PLAN.md
├── demo.html                # Trang demo tĩnh
└── package.json             # Script gốc dùng concurrently chạy backend + mobile
```

---

## Công nghệ đang sử dụng

| Thành phần | Công nghệ chính | Ghi chú hiện trạng |
| :--- | :--- | :--- |
| **Backend** | Node.js, Express 4, MongoDB (Mongoose 8), JWT, Joi | `npm run dev` chạy `server-simple.js`; Redis/Bull/Admin/Analytics bị tắt trong `server.js`. |
| **Web App** | React 18, Create React App (`react-scripts`), Material UI 5, React Router 6, React Query 3 | Đầy đủ các trang cơ bản; proxy tới `http://localhost:3000`. |
| **Mobile App** | Expo ~49, React Native 0.72, React Navigation 6, React Native Paper | Mới có `HomeScreen`, `LoginScreen`, `JobCard`, hooks & `api.js`; thiếu 6 screen được import trong `App.js`. |
| **Dịch vụ tích hợp** | Firebase Admin (FCM), Cloudinary, Nodemailer, Redis/Bull, Swagger | Phần lớn mới ở mức cấu hình/stub hoặc chưa nối vào luồng route chính. |

---

## Tài liệu chi tiết

- **[Kiến trúc hệ thống & Đánh giá kỹ thuật](docs/SYSTEM_ARCHITECTURE.md)** — Mô tả chi tiết models, services, luồng dữ liệu và danh sách các lỗi/điểm nghẽn hiện tại.
- **[Tài liệu API](docs/API_DOCUMENTATION.md)** — Danh sách endpoint thực tế, schema request/response và các điểm cần lưu ý.
- **[Hướng dẫn cài đặt & Chạy local](docs/SETUP_GUIDE.md)** — Hướng dẫn chạy `backend`, `web-app`, `mobile-app` và seed dữ liệu mẫu.
- **[Hướng dẫn Deploy](docs/DEPLOYMENT_GUIDE.md)** — Tham khảo cấu hình deploy (Heroku, AWS, GCP).
- **[Kế hoạch & Định hướng làm lại toàn bộ](docs/REBUILD_PLAN.md)** — Đề xuất kiến trúc mới, tech stack, thiết kế database, bảo mật và lộ trình triển khai từng giai đoạn.

---

## Chạy nhanh (Quick Start)

Xem hướng dẫn đầy đủ tại [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md). Tóm tắt:

```bash
# 1. Cài dependencies cho backend và web-app
cd backend && npm install
cd ../web-app && npm install

# 2. Tạo file .env cho backend và seed dữ liệu mẫu (yêu cầu MongoDB đang chạy)
cd ../backend
cp .env.example .env
npm run seed

# 3. Chạy Backend (port 3000) và Web App (port 3001)
npm run dev
# Mở terminal khác:
cd ../web-app && PORT=3001 npm start
```
