# Vision Academy - Backend API & Administrative Server

A Node.js & Express.js backend with MongoDB (Mongoose) persistence, Cloudinary cloud media storage, and JWT-authenticated administrative & student API endpoints.

## Tech Stack
- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB & Mongoose
- **Image Storage:** Cloudinary (via Multer)
- **Authentication:** JWT (JSON Web Tokens) & bcryptjs

## API Endpoints

### 1. User Authentication
- `POST /api/auth/signup` - Register a student account
- `POST /api/auth/login` - Authenticate via phone and password/PIN
- `GET /api/auth/me` - Authenticated student profile
- `POST /api/auth/logout` - User sign out

### 2. Admin Authentication & Analytics
- `POST /api/admin/login` - Admin credential authentication
- `GET /api/admin/stats` - Total counts of courses, programs, gallery items, and admissions

### 3. Courses Management
- `GET /api/courses` - Published courses (public)
- `GET /api/courses?all=true` - All courses (admin)
- `GET /api/courses/:id` - Course details by ID or code
- `POST /api/admin/courses` - Create new course with Cloudinary image upload
- `PUT /api/admin/courses/:id` - Update course and replace image
- `DELETE /api/admin/courses/:id` - Delete course and remove image from Cloudinary

### 4. Programs Management
- `GET /api/programs` - Published programs (public)
- `GET /api/programs?all=true` - All programs (admin)
- `GET /api/programs/:id` - Program details by ID or code
- `POST /api/admin/programs` - Create program track with image
- `PUT /api/admin/programs/:id` - Update program and replace image
- `DELETE /api/admin/programs/:id` - Delete program and remove image

### 5. Gallery Management
- `GET /api/gallery` - Published gallery photos (supports `?category=Classrooms`, etc.)
- `POST /api/admin/gallery` - Upload single or multiple images to Cloudinary (`website/gallery`)
- `PUT /api/admin/gallery/:id` - Update title, caption, and replace image
- `DELETE /api/admin/gallery/:id` - Delete image and destroy from Cloudinary

### 6. Admission & Payments
- `GET /api/admission` - Published admission notices and deadlines
- `POST /api/admin/admission` - Create or update admission notices
- `POST /api/payments/cashfree/create-order` - Create payment session
- `POST /api/payments/cashfree/verify` - Verify payment and issue receipt

## Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   Copy `.env.example` to `.env` and fill in:
   ```env
   PORT=5001
   MONGODB_URI=your_mongodb_uri
   JWT_SECRET=your_jwt_secret
   ADMIN_JWT_SECRET=your_admin_jwt_secret
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```

3. Run server:
   ```bash
   npm start
   # or with live reloading:
   npm run dev
   ```
