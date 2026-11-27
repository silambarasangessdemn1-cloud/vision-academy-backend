import jwt from 'jsonwebtoken';
import {isDbConnected} from '../config/db.js';
import {User} from '../models/User.js';
import {memoryStore} from '../utils/memoryStore.js';

export async function protectUser(req, res, next) {
  let token = null;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized. Please login to access this resource.',
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_vision_academy_2026';
    const decoded = jwt.verify(token, secret);

    if (decoded.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Invalid session: please use user login.',
      });
    }

    if (isDbConnected()) {
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return res.status(401).json({success: false, message: 'User account not found.'});
      }
      req.user = user;
    } else {
      const user = memoryStore.users.find((u) => u._id === decoded.id);
      if (!user) {
        return res.status(401).json({success: false, message: 'User account not found.'});
      }
      const {password, ...safeUser} = user;
      req.user = safeUser;
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired user session token. Please login again.',
    });
  }
}
