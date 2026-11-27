import jwt from 'jsonwebtoken';

export function protectAdmin(req, res, next) {
  let token = null;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.headers['x-admin-token']) {
    token = req.headers['x-admin-token'];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied: Admin authentication required.',
    });
  }

  try {
    const secret = process.env.ADMIN_JWT_SECRET || 'admin_secret_jwt_key_vision_academy_2026';
    const decoded = jwt.verify(token, secret);

    if (!decoded || decoded.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not possess administrative privileges.',
      });
    }

    req.admin = {
      username: decoded.username,
      role: 'admin',
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Admin session expired or invalid. Please login again.',
    });
  }
}
