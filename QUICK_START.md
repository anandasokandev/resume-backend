# Quick Start Guide

## Prerequisites Checklist

Before running the server, make sure:

- [ ] Node.js is installed (v14+)
- [ ] MySQL is installed and running
- [ ] `.env` file exists in root directory with correct credentials
- [ ] Database `resume_builder` is created
- [ ] Database tables are created (run `migrations/createTables.sql`)

## Step-by-Step Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Create `.env` File
Create a `.env` file in the root directory with:
```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=anand
DB_NAME=resume_builder
DB_PORT=3306
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d
CASHFREE_APP_ID=your_cashfree_app_id
CASHFREE_SECRET_KEY=your_cashfree_secret_key
CASHFREE_MODE=TEST
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3000
```

### 3. Create Database
Run MySQL and execute:
```sql
CREATE DATABASE IF NOT EXISTS resume_builder;
USE resume_builder;
```
Then run the SQL script:
```bash
mysql -u root -p resume_builder < migrations/createTables.sql
```

### 4. Start the Server

**Development mode (with auto-restart):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

### 5. Verify Server is Running
Visit: `http://localhost:3000/health`

You should see:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "..."
}
```

## Common Issues & Fixes

### Issue 1: Port Already in Use
**Error:** `EADDRINUSE: address already in use :::3000`

**Fix:**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or change PORT in .env file
```

### Issue 2: Database Connection Failed
**Error:** `Database connection error`

**Fix:**
1. Check MySQL is running
2. Verify database `resume_builder` exists
3. Check `.env` file has correct credentials
4. Test connection: `mysql -u root -p`

### Issue 3: Missing Dependencies
**Error:** `Cannot find module 'xyz'`

**Fix:**
```bash
npm install
```

### Issue 4: Database Tables Don't Exist
**Error:** `Table 'resume_builder.users' doesn't exist`

**Fix:**
```bash
mysql -u root -p resume_builder < migrations/createTables.sql
```

## Testing the API

### Register a User
```bash
POST http://localhost:3000/api/auth/register
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "password123",
  "full_name": "Test User"
}
```

### Login
```bash
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "password123"
}
```

### Create Project (with auth token)
```bash
POST http://localhost:3000/api/projects
Authorization: Bearer <your_jwt_token>
Content-Type: application/json

{
  "title": "My Resume",
  "template_type": "modern",
  "resume_data": {}
}
```

## API Endpoints

- `GET /health` - Health check
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get profile (auth required)
- `POST /api/projects` - Create project (auth required)
- `GET /api/projects` - List projects (auth required)
- `GET /api/projects/:id` - Get project (auth required)
- `PUT /api/projects/:id` - Update project (auth required)
- `DELETE /api/projects/:id` - Delete project (auth required)
- `POST /api/payments` - Create payment (auth required)
- `GET /api/payments` - List payments (auth required)
- `GET /api/payments/:order_id` - Get payment status (auth required)
- `POST /api/payments/webhook` - Cashfree webhook (no auth)

