import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {isDbConnected} from '../config/db.js';
import {User} from '../models/User.js';
import {memoryStore} from '../utils/memoryStore.js';

function generateUserToken(userId, role = 'user') {
  const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_vision_academy_2026';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({id: userId, role}, secret, {expiresIn});
}

// @desc    Register new user
// @route   POST /api/auth/signup
// @access  Public
export async function signup(req, res) {
  try {
    const {name, phone, password} = req.body || {};

    // Validate inputs
    if (!name || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide full name, mobile phone number, and password/PIN.',
      });
    }

    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number.',
      });
    }

    if (String(password).length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Password or PIN must be at least 4 characters long.',
      });
    }

    if (isDbConnected()) {
      // Check existing user in MongoDB
      const existingUser = await User.findOne({phone: cleanPhone});
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'An account with this phone number already exists. Please login instead.',
        });
      }

      // Create user (password hashed automatically by User model pre-save hook)
      const user = await User.create({
        name: String(name).trim(),
        phone: cleanPhone,
        password: String(password),
        role: 'user',
      });

      const token = generateUserToken(user._id, user.role);

      return res.status(201).json({
        success: true,
        message: 'Account created successfully!',
        token,
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
        },
      });
    }

    // Fallback: In-memory store
    const existing = memoryStore.users.find((u) => u.phone === cleanPhone);
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this phone number already exists. Please login instead.',
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const newId = `usr_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newUser = {
      _id: newId,
      name: String(name).trim(),
      phone: cleanPhone,
      password: hashedPassword,
      role: 'user',
      createdAt: new Date().toISOString(),
    };
    memoryStore.users.push(newUser);

    const token = generateUserToken(newUser._id, newUser.role);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        phone: newUser.phone,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error('[Signup Error]', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error creating user account.',
    });
  }
}

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export async function login(req, res) {
  try {
    const {phone, password} = req.body || {};

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both mobile number and password/PIN.',
      });
    }

    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);

    if (isDbConnected()) {
      const user = await User.findOne({phone: cleanPhone}).select('+password');
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'No account found with this phone number. Please check or sign up.',
        });
      }

      const isMatch = await user.comparePassword(String(password));
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid password or PIN. Please try again.',
        });
      }

      const token = generateUserToken(user._id, user.role);

      return res.json({
        success: true,
        message: 'Login successful!',
        token,
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
        },
      });
    }

    // In-memory fallback
    const user = memoryStore.users.find((u) => u.phone === cleanPhone);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'No account found with this phone number. Please check or sign up.',
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid password or PIN. Please try again.',
      });
    }

    const token = generateUserToken(user._id, user.role);

    return res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('[Login Error]', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Error authenticating user.',
    });
  }
}

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private (User)
export async function getMe(req, res) {
  try {
    return res.json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching user profile.',
    });
  }
}

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Public / Private
export async function logout(_req, res) {
  return res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}
