require('dotenv').config();

module.exports = {
  DB_URI: process.env.MONGODB_URI,
  // Existing config
  HostAPIAssuranceUrl: process.env.ASSURANCE_API_URL,
  HostBackendUrl: process.env.BACKEND_URL,
  
  // JWT Secrets (IMPORTANT: Use strong random strings)
  token_secret: process.env.ACCESS_TOKEN_SECRET,
  refresh_token_secret: process.env.REFRESH_TOKEN_SECRET,

  // Token expiration
  access_token_expiry: '15m',      // 15 minutes
  refresh_token_expiry: '7d',      // 7 days
  
  // Security settings
  max_refresh_tokens: 5,           // Max devices per user
  bcrypt_rounds: 12,               // Password hashing strength
  
  // Account lockout
  max_login_attempts: 5,
  lock_time: 2 * 60 * 60 * 1000,  // 2 hours
  
  // Password reset
  reset_token_expiry: 3600000      // 1 hour
};