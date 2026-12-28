# Hướng dẫn cài đặt & Chạy Local (Setup Guide)

## 1. Yêu cầu môi trường

- **Node.js:** v18+ (khuyên dùng LTS)
- **npm:** v9+
- **MongoDB:** v6+ (chạy local hoặc MongoDB Atlas)
- **Redis (tùy chọn):** Chỉ cần nếu bật lại `cacheService` / `queueService` trong `backend/src/server.js`.

---

## 2. Cài đặt & Chạy Backend

```bash
cd backend
npm install
```

Tạo file `.env` từ mẫu:

```bash
cp .env.example .env
```

Các biến tối thiểu cần thiết để chạy dev (`server-simple.js`):

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/part-time-buddy
JWT_SECRET=thay-bang-chuoi-bi-mat-du-dai
```

Seed dữ liệu mẫu (tạo 4 user test + các job mẫu):

```bash
npm run seed
```

Khởi chạy server dev (dùng `nodemon src/server-simple.js`):

```bash
npm run dev
```

Kiểm tra:
- Health check: `http://localhost:3000/health`
- API status: `http://localhost:3000/api/status`

### Tài khoản test (từ `seedData.js`)

| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| Student 1 | `student1@example.com` | `password123` |
| Student 2 | `student2@example.com` | `password123` |
| Employer 1 | `employer1@example.com` | `password123` |
| Employer 2 | `employer2@example.com` | `password123` |

---

## 3. Cài đặt & Chạy Web App

```bash
cd web-app
npm install
```

Vì `backend` chạy ở port `3000` và `web-app` cấu hình `"proxy": "http://localhost:3000"` trong `package.json`, nên chạy `web-app` ở port `3001`:

- **Trên Windows PowerShell:**
  ```powershell
  $env:PORT=3001; npm start
  ```
- **Trên macOS/Linux:**
  ```bash
  PORT=3001 npm start
  ```

Truy cập: `http://localhost:3001`

---

## 4. Hiện trạng Mobile App (`mobile-app/`)

> [!WARNING]
> `mobile-app` hiện **chưa hoàn thiện để chạy ngay**:
> 1. `mobile-app/App.js` đang import 6 màn hình chưa tồn tại trong `mobile-app/src/screens/` (`RegisterScreen`, `JobListScreen`, `JobDetailScreen`, `ProfileScreen`, `CreateJobScreen`, `NotificationScreen`).
> 2. `mobile-app/src/services/api.js` đang đặt cứng `BASE_URL = 'http://localhost:3000/api'`, không hoạt động trên điện thoại thật hoặc Android Emulator (`10.0.2.2`).
> 3. Expo SDK 49 đã khá cũ so với các phiên bản Expo Go hiện tại.

Nếu muốn chạy thử để kiểm tra cấu trúc, cần tạo các màn hình placeholder hoặc chuyển sang kế hoạch làm lại trong [REBUILD_PLAN.md](REBUILD_PLAN.md).
