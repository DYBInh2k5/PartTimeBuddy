# Hướng dẫn Deploy Part-Time Buddy

## Tổng quan

Hướng dẫn này sẽ giúp bạn deploy Part-Time Buddy lên các platform phổ biến như Heroku, AWS, và Google Cloud Platform.

## Chuẩn bị

### 1. Environment Variables

Tạo file `.env` cho production với các biến sau:

```env
# Production Environment
NODE_ENV=production
PORT=3000
API_URL=https://your-api-domain.com

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/part-time-buddy

# JWT
JWT_SECRET=your-super-secure-jwt-secret-for-production
JWT_EXPIRES_IN=7d

# Redis (Production)
REDIS_URL=redis://username:password@host:port

# Firebase
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour production private key\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com

# External APIs
GOOGLE_MAPS_API_KEY=your-production-google-maps-key
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# Email
EMAIL_SERVICE=gmail
EMAIL_USER=your-production-email@gmail.com
EMAIL_PASS=your-app-password

# Admin
ADMIN_EMAILS=admin@yourdomain.com

# CORS
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

### 2. Database Setup

#### MongoDB Atlas (Khuyến nghị)

1. Tạo tài khoản tại [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Tạo cluster mới
3. Tạo database user
4. Whitelist IP addresses
5. Lấy connection string

#### Redis Cloud

1. Tạo tài khoản tại [Redis Cloud](https://redis.com/redis-enterprise-cloud/)
2. Tạo database mới
3. Lấy connection URL

## Deploy Backend

### Option 1: Heroku

#### Chuẩn bị

```bash
# Cài đặt Heroku CLI
npm install -g heroku

# Login
heroku login
```

#### Deploy

```bash
# Tạo Heroku app
heroku create your-app-name-api

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set MONGODB_URI=your-mongodb-uri
heroku config:set JWT_SECRET=your-jwt-secret
heroku config:set REDIS_URL=your-redis-url
# ... set all other environment variables

# Deploy
git add .
git commit -m "Deploy to Heroku"
git push heroku main

# Scale dynos
heroku ps:scale web=1 worker=1

# View logs
heroku logs --tail
```

#### Procfile

Tạo file `Procfile` trong thư mục `backend`:

```
web: node src/server.js
worker: node src/workers/queueWorker.js
```

### Option 2: AWS Elastic Beanstalk

#### Chuẩn bị

```bash
# Cài đặt EB CLI
pip install awsebcli
```

#### Deploy

```bash
cd backend

# Initialize EB application
eb init

# Create environment
eb create production

# Deploy
eb deploy

# Set environment variables
eb setenv NODE_ENV=production MONGODB_URI=your-mongodb-uri JWT_SECRET=your-jwt-secret

# Open application
eb open
```

### Option 3: Google Cloud Platform

#### Chuẩn bị

```bash
# Cài đặt gcloud CLI
# Follow instructions at https://cloud.google.com/sdk/docs/install

# Login
gcloud auth login

# Set project
gcloud config set project your-project-id
```

#### Deploy với App Engine

Tạo file `app.yaml` trong thư mục `backend`:

```yaml
runtime: nodejs18

env_variables:
  NODE_ENV: production
  MONGODB_URI: your-mongodb-uri
  JWT_SECRET: your-jwt-secret
  REDIS_URL: your-redis-url

automatic_scaling:
  min_instances: 1
  max_instances: 10
```

Deploy:

```bash
cd backend
gcloud app deploy
```

### Option 4: Docker + AWS ECS

#### Dockerfile

Tạo `Dockerfile` trong thư mục `backend`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Create logs directory
RUN mkdir -p logs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Start application
CMD ["node", "src/server.js"]
```

#### Docker Compose (Development)

```yaml
version: '3.8'

services:
  api:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - MONGODB_URI=mongodb://mongo:27017/part-time-buddy
      - REDIS_URL=redis://redis:6379
    depends_on:
      - mongo
      - redis
    volumes:
      - ./backend:/app
      - /app/node_modules

  mongo:
    image: mongo:6
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  mongo_data:
```

## Deploy Mobile App

### React Native (Expo)

#### Chuẩn bị

```bash
# Cài đặt EAS CLI
npm install -g @expo/eas-cli

# Login
eas login
```

#### Cấu hình

Tạo file `eas.json`:

```json
{
  "cli": {
    "version": ">= 3.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {}
  }
}
```

#### Build và Deploy

```bash
cd mobile-app

# Configure project
eas build:configure

# Build for Android
eas build --platform android --profile production

# Build for iOS
eas build --platform ios --profile production

# Submit to stores
eas submit --platform android
eas submit --platform ios
```

### React Native CLI

#### Android

```bash
cd mobile-app

# Generate signed APK
cd android
./gradlew assembleRelease

# Generate AAB for Play Store
./gradlew bundleRelease
```

#### iOS

```bash
cd mobile-app

# Build for iOS
npx react-native run-ios --configuration Release

# Archive in Xcode for App Store
```

## CI/CD Pipeline

### GitHub Actions

Tạo `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: |
          cd backend
          npm ci
      - name: Run tests
        run: |
          cd backend
          npm test

  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Heroku
        uses: akhileshns/heroku-deploy@v3.12.12
        with:
          heroku_api_key: ${{secrets.HEROKU_API_KEY}}
          heroku_app_name: "your-app-name-api"
          heroku_email: "your-email@example.com"
          appdir: "backend"

  deploy-mobile:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Setup Expo
        uses: expo/expo-github-action@v7
        with:
          expo-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - name: Install dependencies
        run: |
          cd mobile-app
          npm ci
      - name: Build and deploy
        run: |
          cd mobile-app
          eas build --platform all --non-interactive
```

## Monitoring và Logging

### 1. Application Monitoring

#### Sentry (Error Tracking)

```bash
npm install @sentry/node @sentry/integrations
```

Cấu hình trong `server.js`:

```javascript
const Sentry = require('@sentry/node');

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});

// Error handler
app.use(Sentry.Handlers.errorHandler());
```

#### New Relic (Performance Monitoring)

```bash
npm install newrelic
```

### 2. Log Management

#### Winston + CloudWatch

```javascript
const winston = require('winston');
const CloudWatchTransport = require('winston-cloudwatch');

const logger = winston.createLogger({
  transports: [
    new CloudWatchTransport({
      logGroupName: 'part-time-buddy-api',
      logStreamName: 'production',
      awsRegion: 'us-east-1'
    })
  ]
});
```

## Security Checklist

### Backend Security

- [ ] HTTPS enabled
- [ ] Environment variables secured
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] Input validation implemented
- [ ] SQL injection protection
- [ ] XSS protection
- [ ] JWT secrets secured
- [ ] Database access restricted
- [ ] API documentation secured

### Mobile App Security

- [ ] API endpoints use HTTPS
- [ ] Sensitive data encrypted
- [ ] Certificate pinning implemented
- [ ] Biometric authentication
- [ ] App signing configured
- [ ] Obfuscation enabled
- [ ] Debug mode disabled in production

## Performance Optimization

### Backend

1. **Database Optimization**
   - Add proper indexes
   - Use connection pooling
   - Implement query optimization

2. **Caching**
   - Redis for session storage
   - Cache frequently accessed data
   - Implement CDN for static assets

3. **Load Balancing**
   - Use multiple server instances
   - Implement health checks
   - Configure auto-scaling

### Mobile App

1. **Bundle Optimization**
   - Code splitting
   - Tree shaking
   - Image optimization

2. **Performance**
   - Lazy loading
   - Memory management
   - Network optimization

## Backup và Recovery

### Database Backup

```bash
# MongoDB Atlas automatic backups
# Or manual backup
mongodump --uri="mongodb+srv://username:password@cluster.mongodb.net/part-time-buddy"
```

### File Storage Backup

```bash
# Cloudinary automatic backups
# Or sync to S3
aws s3 sync cloudinary-backup s3://your-backup-bucket
```

## Troubleshooting

### Common Issues

1. **Memory Issues**
   - Increase server memory
   - Optimize queries
   - Implement pagination

2. **Database Connection**
   - Check connection string
   - Verify network access
   - Monitor connection pool

3. **Mobile App Crashes**
   - Check error logs
   - Verify API endpoints
   - Test on different devices

### Health Checks

```bash
# API health check
curl https://your-api-domain.com/health

# Database connection
curl https://your-api-domain.com/api/status
```

## Support và Maintenance

### Regular Tasks

- [ ] Monitor server performance
- [ ] Check error logs
- [ ] Update dependencies
- [ ] Backup verification
- [ ] Security updates
- [ ] Performance optimization

### Emergency Procedures

1. **Server Down**
   - Check server status
   - Review error logs
   - Restart services
   - Scale up if needed

2. **Database Issues**
   - Check connection
   - Review slow queries
   - Restore from backup if needed

3. **Mobile App Issues**
   - Check API status
   - Review crash reports
   - Push hotfix if needed