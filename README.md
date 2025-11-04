# Resume Builder Backend API

A Node.js backend API for a resume builder application with authentication, project management, and Cashfree payment gateway integration.

## Features

- ✅ User Authentication (Registration & Login with JWT)
- ✅ Project/Resume CRUD Operations
- ✅ Cashfree Payment Gateway Integration
- ✅ MySQL Database
- ✅ RESTful API Design
- ✅ Secure Password Hashing
- ✅ Input Validation

## Tech Stack

- **Node.js** with Express.js
- **MySQL** database
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Cashfree** payment gateway
- **express-validator** for input validation

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ResumeBackend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env`
   - Fill in your database credentials and Cashfree API keys:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=resume_builder
   DB_PORT=3306
   JWT_SECRET=your_super_secret_jwt_key
   JWT_EXPIRE=7d
   CASHFREE_APP_ID=your_cashfree_app_id
   CASHFREE_SECRET_KEY=your_cashfree_secret_key
   CASHFREE_MODE=TEST
   FRONTEND_URL=http://localhost:3000
   BACKEND_URL=http://localhost:3000
   ```

4. **Create database and tables**
   - Create a MySQL database
   - Run the SQL script in `migrations/createTables.sql`:
   ```bash
   mysql -u root -p < migrations/createTables.sql
   ```
   Or import it using MySQL Workbench or phpMyAdmin

## Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on `http://localhost:3000` (or your configured PORT).

## API Documentation (Swagger)

Interactive API docs are available after starting the server:

- Open: `http://localhost:3000/api/docs`
- Auth routes, Projects, Payments, and Wallet endpoints are grouped by tags


## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "full_name": "John Doe",
    "phone": "1234567890"
  }
  ```

- `POST /api/auth/login` - Login user
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```

- `GET /api/auth/profile` - Get current user profile (requires authentication)

### Projects/Resumes

- `POST /api/projects` - Create a new project/resume (requires authentication)
  ```json
  {
    "title": "My Resume",
    "template_type": "modern",
    "resume_data": {
      "personal": {},
      "experience": [],
      "education": []
    },
    "is_premium": false
  }
  ```

- `GET /api/projects` - Get all projects for authenticated user
  - Query params: `?status=draft|completed|archived`

- `GET /api/projects/:id` - Get a specific project

- `PUT /api/projects/:id` - Update a project

- `DELETE /api/projects/:id` - Delete a project

### Payments

- `POST /api/payments` - Create a payment order (requires authentication)
  ```json
  {
    "amount": 299.00,
    "currency": "INR",
    "project_id": 1
  }
  ```

- `GET /api/payments` - Get all payments for authenticated user

- `GET /api/payments/:order_id` - Get payment status

- `POST /api/payments/webhook` - Cashfree webhook endpoint (no auth required)

### Wallet

- `GET /api/wallet` - Get current wallet balance (auth required)
- `GET /api/wallet/transactions` - List wallet transactions (auth required)
- `POST /api/wallet/debit` - Debit wallet for purchases (auth required)
  - Body:
  ```json
  {
    "amount": 199.00,
    "reference_type": "purchase",
    "reference_id": "PROJECT_123",
    "description": "Premium template"
  }
  ```

Wallet is automatically credited when a Cashfree payment succeeds (via webhook). A per-user wallet is created on first use.

## Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Database Schema

### Users Table
- `id` (Primary Key)
- `email` (Unique)
- `password` (Hashed)
- `full_name`
- `phone`
- `created_at`, `updated_at`

### Projects Table
- `id` (Primary Key)
- `user_id` (Foreign Key)
- `title`
- `template_type`
- `resume_data` (JSON)
- `is_premium` (Boolean)
- `status` (draft/completed/archived)
- `created_at`, `updated_at`

### Payments Table
- `id` (Primary Key)
- `user_id` (Foreign Key)
- `project_id` (Foreign Key, nullable)
- `payment_id` (Unique)
- `order_id` (Unique)
- `amount`
- `currency`
- `status` (pending/success/failed/cancelled)
- `cashfree_payment_id`
- `payment_method`
- `created_at`, `updated_at`

## Cashfree Integration

The application integrates with Cashfree payment gateway:

1. **Create Payment**: Generates a payment order and returns a payment URL
2. **Payment Status**: Check payment status by order ID
3. **Webhook**: Handles Cashfree payment notifications and updates payment status

### Cashfree Setup

1. Sign up at [Cashfree](https://www.cashfree.com)
2. Get your App ID and Secret Key from the dashboard
3. Set `CASHFREE_MODE=TEST` for sandbox or `CASHFREE_MODE=PRODUCTION` for live
4. Configure webhook URL in Cashfree dashboard: `https://yourdomain.com/api/payments/webhook`

## Error Handling

All API responses follow this format:

**Success:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**Error:**
```json
{
  "success": false,
  "message": "Error message",
  "errors": []
}
```

## Security Considerations

- Passwords are hashed using bcrypt
- JWT tokens are used for authentication
- Input validation on all endpoints
- SQL injection protection using parameterized queries
- CORS enabled for cross-origin requests

## License

ISC

