const Admin = require('../models/AdminModel');
const tokenUtils = require('../utils/tokenUtils');
const ErrorResponseDTO = require('../dto/ErrorResponseDTO');

// Middleware to authenticate admin
const authenticateAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json(
        new ErrorResponseDTO('Access token is required', 401)
      );
    }
    
    const token = authHeader.substring(7);
    
    let decoded;
    try {
      decoded = tokenUtils.verifyAccessToken(token, 'admin');
    } catch (error) {
      return res.status(401).json(
        new ErrorResponseDTO('Invalid or expired access token', 401)
      );
    }
    
    const admin = await Admin.findById(decoded.id);
    
    if (!admin) {
      return res.status(401).json(
        new ErrorResponseDTO('Admin not found', 401)
      );
    }
    
    if (!admin.isActive) {
      return res.status(403).json(
        new ErrorResponseDTO('Account is deactivated', 403)
      );
    }
    
    if (decoded.version !== admin.tokenVersion) {
      return res.status(401).json(
        new ErrorResponseDTO('Token has been revoked', 401)
      );
    }
    
    // Attach admin to request
    req.admin = {
      id: admin._id,
      email: admin.email,
      firstName: admin.firstName,
      lastName: admin.lastName,
      fullName: admin.fullName,
      role: admin.role,
      permissions: admin.permissions
    };
    
    next();
  } catch (error) {
    console.error('Admin authentication error:', error);
    return res.status(500).json(
      new ErrorResponseDTO('Authentication error', 500)
    );
  }
};

// Middleware to require super admin role
const requireSuperAdmin = (req, res, next) => {
  try {
    if (!req.admin) {
      return res.status(401).json(
        new ErrorResponseDTO('Authentication required', 401)
      );
    }
    
    if (req.admin.role !== 'super_admin') {
      return res.status(403).json(
        new ErrorResponseDTO('Super admin access required', 403)
      );
    }
    
    next();
  } catch (error) {
    console.error('Super admin check error:', error);
    return res.status(500).json(
      new ErrorResponseDTO('Authorization error', 500)
    );
  }
};

// Middleware to check specific permission
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    try {
      if (!req.admin) {
        return res.status(401).json(
          new ErrorResponseDTO('Authentication required', 401)
        );
      }
      
      // Super admin has all permissions
      if (req.admin.role === 'super_admin') {
        return next();
      }
      
      // Check if admin has the required permission
      const hasPermission = req.admin.permissions[resource] && 
                           req.admin.permissions[resource][action];
      
      if (!hasPermission) {
        return res.status(403).json(
          new ErrorResponseDTO(
            `You do not have permission to ${action} ${resource}`,
            403
          )
        );
      }
      
      next();
    } catch (error) {
      console.error('Permission check error:', error);
      return res.status(500).json(
        new ErrorResponseDTO('Authorization error', 500)
      );
    }
  };
};

// Middleware to check if admin has any permission for a resource
const canAccessResource = (resource) => {
  return (req, res, next) => {
    try {
      if (!req.admin) {
        return res.status(401).json(
          new ErrorResponseDTO('Authentication required', 401)
        );
      }
      
      // Super admin has all permissions
      if (req.admin.role === 'super_admin') {
        return next();
      }
      
      // Check if admin has any permission for this resource
      const resourcePermissions = req.admin.permissions[resource];
      if (!resourcePermissions) {
        return res.status(403).json(
          new ErrorResponseDTO(
            `You do not have access to ${resource}`,
            403
          )
        );
      }
      
      const hasAnyPermission = Object.values(resourcePermissions).some(perm => perm === true);
      
      if (!hasAnyPermission) {
        return res.status(403).json(
          new ErrorResponseDTO(
            `You do not have access to ${resource}`,
            403
          )
        );
      }
      
      next();
    } catch (error) {
      console.error('Resource access check error:', error);
      return res.status(500).json(
        new ErrorResponseDTO('Authorization error', 500)
      );
    }
  };
};

module.exports = {
  authenticateAdmin,
  requireSuperAdmin,
  checkPermission,
  canAccessResource
};
