const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { User } = require('../models');
const { authenticateToken } = require('../middleware/auth');
const { uploadMultiple, handleUploadError } = require('../middleware/upload');
const path = require('path');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', [
  body('firstName').trim().isLength({ min: 2, max: 50 }).escape(),
  body('lastName').trim().isLength({ min: 2, max: 50 }).escape(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('role').isIn(['applicant', 'recruiter']),
  body('phone').optional().isMobilePhone(),
  body('companyName').optional().trim().isLength({ max: 100 }).escape(),
  body('companyWebsite')
    .optional({ checkFalsy: true })
    .trim()
    .customSanitizer(value => {
      let v = value;
      // If protocol prefix present but missing slashes: https:example.com -> https://example.com
      if (/^https?:[^\/]/i.test(v)) {
        v = v.replace(/^https?:/i, match => match + '//');
      }
      // If no protocol at all: example.com -> https://example.com
      if (!/^https?:\/\//i.test(v)) {
        v = 'https://' + v;
      }
      return v;
    })
    .isURL({ protocols: ['http','https'], require_protocol: true })
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      firstName,
      lastName,
      email,
      password,
      role,
      phone,
      companyName,
      companyWebsite
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Create user data object
    const userData = {
      firstName,
      lastName,
      email,
      password,
      role,
      phone
    };

    // Add company details for recruiters
    if (role === 'recruiter') {
      userData.companyName = companyName;
      userData.companyWebsite = companyWebsite;
    }

    // Create new user
    const user = await User.create(userData);

    // Generate token
    const token = generateToken(user.id);

    // Update last login
    await user.update({ lastLogin: new Date() });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        token,
        user: user.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate token
    const token = generateToken(user.id);

    // Update last login
    await user.update({ lastLogin: new Date() });

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: user.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/auth/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        user: req.user
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [
  authenticateToken,
  (req, res, next) => uploadMultiple(req, res, (err) => handleUploadError(err, req, res, next)),
  body('firstName').optional({ checkFalsy: true }).trim().isLength({ min: 2, max: 50 }).escape(),
  body('lastName').optional({ checkFalsy: true }).trim().isLength({ min: 2, max: 50 }).escape(),
  body('phone').optional({ checkFalsy: true }).isMobilePhone(),
  body('location').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).escape(),
  body('bio').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).escape(),
  body('skills').optional({ checkFalsy: true }).trim(),
  body('experience').optional({ checkFalsy: true }).isInt({ min: 0, max: 50 }),
  body('education').optional({ checkFalsy: true }).trim().isLength({ max: 300 }).escape(),
  body('companyName').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).escape(),
  body('companyWebsite').optional({ checkFalsy: true }).isURL()
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const allowedFields = [
      'firstName', 'lastName', 'phone', 'location', 'bio',
      'skills', 'experience', 'education', 'companyName', 'companyWebsite'
    ];

    const updateData = {};
    allowedFields.forEach(field => {
      const val = req.body[field];
      // include only if provided and non-empty (skip empty strings)
      if (val !== undefined && val !== '') {
        updateData[field] = val;
      }
    });

    // Handle files (multer places them in req.files)
    if (req.files) {
      if (req.files.profilePicture && req.files.profilePicture[0]) {
        const profileFile = req.files.profilePicture[0];
        // Store relative path for serving
        updateData.profilePicture = `/uploads/profiles/${path.basename(profileFile.path)}`;
      }
      if (req.files.resume && req.files.resume[0]) {
        const resumeFile = req.files.resume[0];
        updateData.resume = `/uploads/resumes/${path.basename(resumeFile.path)}`;
      }
    }

    // Update user
    await req.user.update(updateData);

    // Fetch updated user
    const updatedUser = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });

    const publicUser = updatedUser.getPublicProfile();
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: publicUser
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// @route   PUT /api/auth/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password', [
  authenticateToken,
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 })
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findByPk(req.user.id);

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    await user.update({ password: newPassword });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (client-side token removal)
// @access  Private
router.post('/logout', authenticateToken, (req, res) => {
  res.json({
    success: true,
    message: 'Logout successful'
  });
});

// @route   POST /api/auth/verify-token
// @desc    Verify if token is valid
// @access  Private
router.post('/verify-token', authenticateToken, (req, res) => {
  res.json({
    success: true,
    message: 'Token is valid',
    data: {
      user: req.user
    }
  });
});

module.exports = router;