const passport = require('passport');
const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const User = require('../models/UserModel'); // Adjust path as needed
const config = require('../config/DB');

const options = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: config.token_secret, // Use your access token secret
  issuer: 'hm-app',
  audience: 'hm-users'
};

passport.use(
  new JwtStrategy(options, async (payload, done) => {
    try {
      // Verify token type
      if (payload.type !== 'client') {
        return done(null, false);
      }

      // Find user by ID from JWT payload
      const user = await User.findById(payload.id);
      
      if (!user) {
        return done(null, false);
      }

      // Check if user account is active
      if (!user.isActive) {
        return done(null, false);
      }

      // Check if account is locked
      if (user.isLocked) {
        return done(null, false);
      }

      // Check token version (for logout-all functionality)
      if (payload.version !== user.tokenVersion) {
        return done(null, false);
      }

      // Return user object (password won't be included due to select: false in schema)
      return done(null, user);
    } catch (error) {
      return done(error, false);
    }
  })
);

module.exports = passport;