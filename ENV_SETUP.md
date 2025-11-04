# Environment Variables Setup

Create a `.env` file in the root directory with the following variables:

```
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=anand
DB_NAME=resume_builder
DB_PORT=3306

# JWT Configuration (REQUIRED - Generate a secure random string)
# You can generate one by running: node generate-jwt-secret.js
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# Cashfree Configuration
CASHFREE_APP_ID=your_cashfree_app_id
CASHFREE_SECRET_KEY=your_cashfree_secret_key
CASHFREE_API_URL=https://api.cashfree.com
CASHFREE_MODE=TEST

# Frontend/Backend URLs (for payment callbacks)
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:3000
```

## Instructions

1. Copy this content into a new file named `.env` in the root directory
2. Replace all placeholder values with your actual credentials
3. For Cashfree, sign up at https://www.cashfree.com and get your API credentials from the dashboard
4. Make sure `.env` is in your `.gitignore` (it already is)

