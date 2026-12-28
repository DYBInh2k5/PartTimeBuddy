# Thiết kế Hệ thống Hoàn chỉnh — Part-Time Buddy v3

Tài liệu này mô tả bản thiết kế lại toàn bộ hệ thống **Part-Time Buddy** từ nghiệp vụ, kiến trúc dữ liệu, API, UI/UX cho đến hạ tầng triển khai và tích hợp plugin/CLI.

---

## 1. Phân tích Nghiệp vụ Toàn diện (3 Vai trò)

### 1.1. Sinh viên (`student`)
1. **Hồ sơ năng lực & Lịch rảnh (`StudentProfile` + `StudentAvailability`):**
   - Khai báo trường đại học, ngành học, năm học, kỹ năng (`skills[]`), giới thiệu bản thân (`bio`).
   - Thiết lập **Lịch rảnh theo tuần** (thứ 2–CN, nhiều khung giờ trong ngày `startTime`–`endTime`).
2. **Tìm việc & Gợi ý Thông minh (Smart Matching):**
   - Tìm kiếm theo từ khóa, ngành nghề, thành phố/quận, mức lương, loại ca làm (`flexible` / `fixed`), bán kính địa lý (km).
   - **Matching Engine** chấm điểm độ phù hợp `0–100%` dựa trên:
     - **45%** Kỹ năng trùng khớp (`requiredSkills` vs `student.skills`)
     - **25%** Lịch rảnh trùng ca làm (`JobShift` vs `StudentAvailability`)
     - **20%** Khoảng cách địa lý (`Haversine` từ tọa độ sinh viên tới địa điểm làm việc)
     - **10%** Độ tin cậy nhà tuyển dụng (đã xác minh KYC + đánh giá)
3. **Lưu tin & Ứng tuyển (`SavedJob` + `Application`):**
   - Đánh dấu việc làm yêu thích (`SavedJob`).
   - Nộp đơn kèm lời nhắn, theo dõi pipeline trạng thái: `pending` → `shortlisted` → `interview` → `accepted` / `rejected`, hoặc chủ động rút đơn (`withdrawn`).
4. **Nhắn tin 1-1 & Thông báo (`Conversation` / `Message` + `Notification`):**
   - Trao đổi trực tiếp với nhà tuyển dụng trong từng tin tuyển dụng.
   - Nhận thông báo khi trạng thái đơn thay đổi hoặc có tin nhắn mới.
5. **Đánh giá & Gamification (`Review` + `points/level/badges`):**
   - Đánh giá nhà tuyển dụng (1–5 sao) sau khi hoàn thành công việc.
   - Tích điểm uy tín (`points`), lên cấp (`level`) và nhận huy hiệu (`badges`).

### 1.2. Nhà tuyển dụng (`employer`)
1. **Hồ sơ Doanh nghiệp & Xác minh KYC (`EmployerProfile`):**
   - Thông tin cửa hàng/doanh nghiệp, quy mô, ngành nghề, mô tả, website.
   - Trạng thái xác minh `verified` (do Admin duyệt) giúp tăng độ tin cậy trên tin tuyển dụng.
2. **Quản lý Tin tuyển dụng & Ca làm (`Job` + `JobShift`):**
   - Đăng tin kèm **danh sách ca làm cụ thể** (`dayOfWeek`, `startTime`, `endTime`, `slotsNeeded`) thay vì chỉ ghi chung chung.
   - Tạm dừng (`paused`), đóng (`closed`), chỉnh sửa hoặc xóa tin.
3. **Pipeline Tuyển dụng:**
   - Xem danh sách ứng viên theo từng job kèm `% Match` của từng sinh viên.
   - Chuyển trạng thái ứng viên (`shortlisted` → `interview` → `accepted` / `rejected`) — tự động tạo thông báo cho sinh viên.
   - Nhắn tin hẹn lịch phỏng vấn/đi làm trực tiếp với ứng viên.

### 1.3. Quản trị viên (`admin`)
- **Dashboard Tổng quan:** Theo dõi số lượng người dùng, tin tuyển dụng, đơn ứng tuyển, tỷ lệ duyệt.
- **Kiểm duyệt Doanh nghiệp (KYC):** Duyệt / hủy xác minh (`verified`) cho nhà tuyển dụng.
- **Quản lý Người dùng & Tin đăng:** Khóa/mở tài khoản vi phạm, đóng tin tuyển dụng không hợp lệ.

---

## 2. Kiến trúc Hệ thống & Tích hợp Plugin / CLI

```text
+-------------------------------------------------------------------+
|                     DESIGN & TOOLING LAYER                        |
|  Google Stitch (StitchMCP) -> Design System & UI Screens          |
|  GitHub CLI (gh) -> Source Control & Branches (main, rebuild/v2)  |
+-------------------------------------------------------------------+
                                  |
        +-------------------------+-------------------------+
        v                                                   v
+-----------------------+                         +-----------------------+
|  apps/web (Next.js 15)|                         | apps/mobile (Expo 58) |
|  Tailwind v4 + React  |                         | Expo Router + Secure  |
|  Deployed: Vercel     |                         | Build: EAS Cloud APK  |
+-----------+-----------+                         +-----------+-----------+
            |                                                 |
            +------------------------+------------------------+
                                     | HTTPS REST + JWT (Access + Refresh)
                                     v
                     +-------------------------------+
                     |  apps/api (Fastify 5 + TS)    |
                     |  Shared Zod + Matching Engine |
                     |  Deployed: Vercel Functions   |
                     +---------------+---------------+
                                     | Prisma ORM
                                     v
                     +-------------------------------+
                     |  Neon PostgreSQL (Cloud)      |
                     |  Users, Profiles, Jobs,       |
                     |  JobShifts, Applications,     |
                     |  SavedJobs, Conversations,    |
                     |  Messages, Reviews, Notifs    |
                     +-------------------------------+
```

---

## 3. Thiết kế UI/UX Mới (Design System)

- **Phong cách:** *Clean Modern Marketplace* — tối ưu độ tương phản, dễ quét thông tin mức lương/ca làm/khoảng cách trong 2 giây.
- **Bảng màu chuẩn:**
  - **Primary:** Indigo (`#4F46E5`) — hành động chính, liên kết, tab active.
  - **Accent / Salary:** Emerald (`#059669`) — mức lương, badge Match cao, trạng thái `accepted`.
  - **Surface / Background:** Slate (`#F8FAFC` nền, `#FFFFFF` card, `#E2E8F0` viền mảnh).
  - **Warning / Urgent:** Amber (`#D97706`) — ca gấp, chờ duyệt (`pending`).
- **Component cốt lõi:**
  - **Job Card:** Title + Badge ngành nghề + Badge `% Match` (nếu đã đăng nhập student) + Tên công ty (kèm tick xanh `Verified`) + Ca làm tóm tắt + Mức lương nổi bật + Nút Lưu (`Bookmark`).
  - **Role-based Dashboard:** Giao diện riêng cho Student / Employer / Admin.
  - **Inbox Chat:** Giao diện 2 cột (danh sách hội thoại + khung chat) trên Web và màn hình chat gọn trên Mobile.
