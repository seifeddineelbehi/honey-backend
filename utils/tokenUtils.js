const jwt = require('jsonwebtoken');
const config = require('../config/DB');
const crypto = require('crypto');

class TokenUtils {
  generateAccessToken(user, type = 'client') {
    const payload = {
      id: user._id,
      type: type,
      version: user.tokenVersion
    };

    const audience = type === 'admin' ? 'hm-admins' : 'hm-users';

    return jwt.sign(payload, config.token_secret, {
      expiresIn: '30m',
      issuer: 'hm-app',
      audience: audience
    });
  }

  generateRefreshToken(user, type = 'client') {
    const payload = {
      id: user._id,
      type: type === 'admin' ? 'admin-refresh' : 'refresh',
      version: user.tokenVersion,
      jti: crypto.randomBytes(16).toString('hex')
    };

    const audience = type === 'admin' ? 'hm-admins' : 'hm-users';

    return jwt.sign(payload, config.refresh_token_secret, {
      expiresIn: '7d',
      issuer: 'hm-app',
      audience: audience
    });
  }

  verifyAccessToken(token, type = 'client') {
    const audience = type === 'admin' ? 'hm-admins' : 'hm-users';
    
    try {
      return jwt.verify(token, config.token_secret, {
        issuer: 'hm-app',
        audience: audience
      });
    } catch (error) {
      throw new Error('Invalid access token');
    }
  }

  verifyRefreshToken(token, type = 'client') {
    const audience = type === 'admin' ? 'hm-admins' : 'hm-users';
    try {
      return jwt.verify(token, config.refresh_token_secret, {
        issuer: 'hm-app',
        audience: audience
      });
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  getAccessTokenExpiry() {
    return new Date(Date.now() + 30 * 60 * 1000);
  }

  getRefreshTokenExpiry() {
    return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }
}

module.exports = new TokenUtils();