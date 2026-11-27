import jwt from 'jsonwebtoken';

function generateAdminToken(username) {
  const secret = process.env.ADMIN_JWT_SECRET || 'admin_secret_jwt_key_vision_academy_2026';
  const expiresIn = process.env.ADMIN_JWT_EXPIRES_IN || '2d';
  return jwt.sign({username, role: 'admin'}, secret, {expiresIn});
}

// @desc    Admin Login
// @route   POST /api/admin/login
// @access  Public (Isolated Admin Gateway)
export async function adminLogin(req, res) {
  try {
    const {username, password, phone, pin} = req.body || {};

    const configuredUsername = process.env.ADMIN_USERNAME || 'admin';
    const configuredPhone = process.env.ADMIN_PHONE || '9999999999';
    const configuredPassword = process.env.ADMIN_PASSWORD || 'admin@vision2026';
    const configuredPin = process.env.ADMIN_PIN || '2026';

    const inputUser = String(username || phone || '').trim();
    const inputPass = String(password || pin || '').trim();

    if (!inputUser || !inputPass) {
      return res.status(400).json({
        success: false,
        message: 'Please provide administrator username/phone and password/PIN.',
      });
    }

    const isUserValid = inputUser === configuredUsername || inputUser === configuredPhone;
    const isPassValid = inputPass === configuredPassword || inputPass === configuredPin;

    if (!isUserValid || !isPassValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrative credentials.',
      });
    }

    const token = generateAdminToken(configuredUsername);

    return res.json({
      success: true,
      message: 'Admin authentication verified.',
      token,
      admin: {
        username: configuredUsername,
        role: 'admin',
      },
    });
  } catch (error) {
    console.error('[Admin Login Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Error during administrative authentication.',
    });
  }
}

// @desc    Verify current admin session
// @route   GET /api/admin/me
// @access  Private (Admin)
export async function getAdminMe(req, res) {
  return res.json({
    success: true,
    admin: req.admin,
  });
}

// @desc    Admin Logout
// @route   POST /api/admin/logout
// @access  Private (Admin)
export async function adminLogout(_req, res) {
  return res.json({
    success: true,
    message: 'Admin session terminated.',
  });
}
