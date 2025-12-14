# Part-Time Buddy API Documentation

## Base URL
```
http://localhost:3000/api
```

## Authentication
Sử dụng JWT Bearer token trong header:
```
Authorization: Bearer <token>
```

## Endpoints

### Authentication

#### POST /auth/register
Đăng ký tài khoản mới

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "role": "student", // hoặc "employer"
  "fullName": "Nguyễn Văn A",
  "phone": "0123456789"
}
```

**Response:**
```json
{
  "message": "Đăng ký thành công",
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "role": "student",
    "profile": {
      "fullName": "Nguyễn Văn A",
      "phone": "0123456789"
    }
  }
}
```

#### POST /auth/login
Đăng nhập

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

#### GET /auth/me
Lấy thông tin user hiện tại (yêu cầu authentication)

### Jobs

#### GET /jobs
Lấy danh sách việc làm

**Query Parameters:**
- `page`: Trang (default: 1)
- `limit`: Số lượng mỗi trang (default: 10)
- `category`: Loại công việc
- `city`: Thành phố
- `salaryMin`: Lương tối thiểu
- `salaryMax`: Lương tối đa
- `lat`, `lng`: Tọa độ để tìm kiếm theo vị trí
- `radius`: Bán kính tìm kiếm (km, default: 10)
- `search`: Từ khóa tìm kiếm

**Response:**
```json
{
  "jobs": [
    {
      "_id": "job_id",
      "title": "Nhân viên bán hàng part-time",
      "description": "Mô tả công việc...",
      "category": "retail",
      "location": {
        "address": "123 Đường ABC",
        "city": "Hồ Chí Minh",
        "coordinates": { "lat": 10.762622, "lng": 106.660172 }
      },
      "salary": {
        "type": "hourly",
        "amount": 50000,
        "currency": "VND"
      },
      "employer": {
        "profile": { "fullName": "Công ty ABC" },
        "employerProfile": { "companyName": "ABC Store" }
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "pages": 5
  }
}
```

#### POST /jobs
Tạo việc làm mới (chỉ employer)

**Request Body:**
```json
{
  "title": "Nhân viên bán hàng part-time",
  "description": "Mô tả công việc chi tiết...",
  "category": "retail",
  "location": {
    "address": "123 Đường ABC, Quận 1",
    "city": "Hồ Chí Minh",
    "coordinates": { "lat": 10.762622, "lng": 106.660172 }
  },
  "salary": {
    "type": "hourly",
    "amount": 50000
  },
  "workingHours": {
    "type": "flexible",
    "totalHoursPerWeek": 20
  },
  "requirements": {
    "skills": ["bán hàng", "giao tiếp"],
    "experience": "Không yêu cầu kinh nghiệm"
  },
  "applicationDeadline": "2024-02-01T00:00:00.000Z",
  "startDate": "2024-02-05T00:00:00.000Z"
}
```

#### GET /jobs/:id
Lấy chi tiết việc làm

#### POST /jobs/:id/apply
Ứng tuyển việc làm (chỉ student)

**Request Body:**
```json
{
  "message": "Tôi rất quan tâm đến vị trí này..."
}
```

### Users

#### PUT /users/profile
Cập nhật thông tin cá nhân

#### POST /users/avatar
Upload avatar

#### GET /users/applications
Lấy danh sách đơn ứng tuyển của user

#### POST /users/:id/rate
Đánh giá user

### Notifications

#### GET /notifications
Lấy danh sách thông báo

#### PUT /notifications/:id/read
Đánh dấu thông báo đã đọc

#### POST /notifications/fcm-token
Cập nhật FCM token cho push notification

## Error Responses

Tất cả lỗi sẽ trả về format:
```json
{
  "error": "Mô tả lỗi"
}
```

**HTTP Status Codes:**
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Internal Server Error