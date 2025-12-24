const User = require("../models/UserModel");
const tokenUtils = require("../utils/tokenUtils");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");

// Protect routes (authentication required)
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Check if token exists in headers
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res
        .status(401)
        .json(
          new ErrorResponseDTO(
            "No token provided. Authorization required.",
            401
          )
        );
    }

    // Verify the token
    let decoded;
    try {
      decoded = tokenUtils.verifyAccessToken(token);
    } catch (error) {
      console.error("Token verification error:", error.message);
      return res
        .status(401)
        .json(new ErrorResponseDTO("Invalid or expired access token", 401));
    }

    // Get user from database
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json(new ErrorResponseDTO("User not found", 401));
    }

    if (!user.isActive) {
      return res
        .status(403)
        .json(new ErrorResponseDTO("Account is deactivated", 403));
    }

    // Check if token version matches (for token invalidation on password change)
    if (decoded.version !== user.tokenVersion) {
      return res
        .status(401)
        .json(new ErrorResponseDTO("Token has been revoked", 401));
    }

    // Add user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    return res
      .status(401)
      .json(new ErrorResponseDTO("Authentication failed", 401));
  }
};

// Authorize specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res
        .status(401)
        .json(new ErrorResponseDTO("User not authenticated", 401));
    }

    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json(
          new ErrorResponseDTO(
            `Role '${req.user.role}' is not authorized to access this resource`,
            403
          )
        );
    }
    next();
  };
};

// ✅ NOUVEAU : Authentification optionnelle (pour le panier)
// Permet de continuer même si l'utilisateur n'est pas connecté
const extractToken = (req) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    return req.headers.authorization.split(" ")[1];
  }
  return null;
};

// Helper function to authenticate user from token
const authenticateFromToken = async (token) => {
  if (!token) {
    return null;
  }

  try {
    // Verify the token
    const decoded = tokenUtils.verifyAccessToken(token);

    // Get user from database
    const user = await User.findById(decoded.id);

    // Validate user
    if (!user || !user.isActive) {
      return null;
    }

    // Check token version
    if (decoded.version !== user.tokenVersion) {
      return null;
    }

    return user;
  } catch (error) {
    // Token verification failed or any other error
    return null;
  }
};

// Optional authentication (for routes that work with or without authentication)
// This middleware NEVER blocks the request - it always calls next()
exports.optionalAuth = async (req, res, next) => {
  try {
    // Extract token
    const token = extractToken(req);

    // Attempt to authenticate
    const user = await authenticateFromToken(token);

    // Set user (will be null if not authenticated)
    req.user = user;

    // Always continue
    next();
  } catch (error) {
    // Even if there's an unexpected error, continue without blocking
    console.error("[optionalAuth] Unexpected error:", error);
    req.user = null;
    next();
  }
};
