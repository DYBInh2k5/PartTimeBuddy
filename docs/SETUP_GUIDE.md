# Hướng dẫn cài đặt Part-Time Buddy

## Yêu cầu hệ thống

- Node.js 16+ 
- MongoDB 4.4+
- React Native CLI hoặc Expo CLI
- Android Studio (cho Android development)
- Xcode (cho iOS development - chỉ trên macOS)

## Cài đặt Backend

1. **Clone repository và cài đặt dependencies:**
```bash
git clone <repository-url>
cd part-time-buddy
npm run install:all
```

2. **Cấu hình MongoDB:**
- Cài đặt MongoDB Community Server
- Tạo database `part-time-buddy`
- Hoặc sử dụng MongoDB Atlas (cloud)

3. **Cấu hình environment variables:**
```bash
cd backend
cp .env.example .env
```

Chỉnh sửa file `.env`:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/part-time-buddy
JWT_SECRET=your-super-secret-jwt-key-here

# Firebase (cho push notifications)
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY=your-firebase-private-key
FIREBASE_CLIENT_EMAIL=your-firebase-client-email

# Google Maps API
GOOGLE_MAPS_API_KEY=your-google-maps-api-key
```

4. **Chạy backend server:**
```bash
cd backend
npm run dev
```

Server sẽ chạy tại `http://localhost:3000`

## Cài đặt Mobile App

### Sử dụng Expo (Khuyến nghị cho development)

1. **Cài đặt Expo CLI:**
```bash
npm install -g @expo/cli
```

2. **Chạy app:**
```bash
cd mobile-app
npm start
```

3. **Test trên thiết bị:**
- Cài đặt Expo Go app trên điện thoại
- Scan QR code từ terminal/browser

### Sử dụng React Native CLI

1. **Cài đặt React Native CLI:**
```bash
npm install -g react-native-cli
```

2. **Setup Android development:**
- Cài đặt Android Studio
- Cấu hình Android SDK
- Tạo Android Virtual Device (AVD)

3. **Chạy app:**
```bash
cd mobile-app
# Cho Android
npx react-native run-android

# Cho iOS (chỉ trên macOS)
npx react-native run-ios
```

## Cấu hình Firebase (Push Notifications)

1. **Tạo Firebase project:**
- Truy cập [Firebase Console](https://console.firebase.google.com)
- Tạo project mới
- Thêm Android/iOS app

2. **Cấu hình Firebase Admin SDK:**
- Vào Project Settings > Service Accounts
- Generate private key
- Copy thông tin vào file `.env`

3. **Cấu hình mobile app:**
- Download `google-services.json` (Android) và `GoogleService-Info.plist` (iOS)
- Đặt vào thư mục tương ứng trong mobile app

## Cấu hình Google Maps

1. **Tạo Google Cloud Project:**
- Truy cập [Google Cloud Console](https://console.cloud.google.com)
- Tạo project mới
- Enable Maps JavaScript API, Places API, Geocoding API

2. **Tạo API Key:**
- Vào APIs & Services > Credentials
- Create API Key
- Restrict key cho security

3. **Cấu hình mobile app:**
- Thêm API key vào `app.json` (Expo) hoặc native config

## Testing

### Backend Testing
```bash
cd backend
npm test
```

### API Testing với Postman
- Import collection từ `docs/postman_collection.json`
- Test các endpoints

## Deployment

### Backend Deployment (Heroku)
```bash
# Cài đặt Heroku CLI
heroku create part-time-buddy-api
heroku config:set MONGODB_URI=<mongodb-atlas-uri>
heroku config:set JWT_SECRET=<your-secret>
git push heroku main
```

### Mobile App Deployment

#### Android (Google Play Store)
```bash
cd mobile-app
expo build:android
# Hoặc
npx react-native run-android --variant=release
```

#### iOS (App Store)
```bash
cd mobile-app
expo build:ios
# Hoặc
npx react-native run-ios --configuration Release
```

## Troubleshooting

### Lỗi thường gặp:

1. **MongoDB connection error:**
   - Kiểm tra MongoDB service đang chạy
   - Verify connection string trong `.env`

2. **React Native build errors:**
   - Clean cache: `npx react-native start --reset-cache`
   - Rebuild: `cd android && ./gradlew clean`

3. **Expo errors:**
   - Clear cache: `expo start -c`
   - Update Expo CLI: `npm install -g @expo/cli@latest`

4. **API connection từ mobile:**
   - Đảm bảo backend đang chạy
   - Kiểm tra BASE_URL trong `mobile-app/src/services/api.js`
   - Với Android emulator: sử dụng `10.0.2.2:3000` thay vì `localhost:3000`

## Development Tips

1. **Hot reload:** Backend sử dụng nodemon, mobile app có hot reload tự động
2. **Debugging:** Sử dụng React Native Debugger hoặc Flipper
3. **Database GUI:** MongoDB Compass để quản lý database
4. **API testing:** Postman hoặc Insomnia

## Support

Nếu gặp vấn đề, vui lòng:
1. Kiểm tra logs trong terminal
2. Xem documentation tại `docs/`
3. Tạo issue trên GitHub repository