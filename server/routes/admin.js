const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { Op } = require('sequelize');
const { User, Job, Application } = require('../models');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply admin authentication to all routes
router.use(authenticateToken);
router.use(requireAdmin);

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard', async (req, res) => {
  try {
    const today = new Date();
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);

    // Get overall statistics
    const totalUsers = await User.count();
    const totalJobs = await Job.count();
    const totalApplications = await Application.count();

    const activeUsers = await User.count({ where: { isActive: true } });
    const activeJobs = await Job.count({ where: { isActive: true } });

    // Get this month's statistics
    const thisMonthUsers = await User.count({
      where: { createdAt: { [Op.gte]: thisMonth } }
    });
    const thisMonthJobs = await Job.count({
      where: { createdAt: { [Op.gte]: thisMonth } }
    });
    const thisMonthApplications = await Application.count({
      where: { createdAt: { [Op.gte]: thisMonth } }
    });

    // Get last month's statistics for comparison
    const lastMonthUsers = await User.count({
      where: {
        createdAt: {
          [Op.gte]: lastMonth,
          [Op.lt]: thisMonth
        }
      }
    });
    const lastMonthJobs = await Job.count({
      where: {
        createdAt: {
          [Op.gte]: lastMonth,
          [Op.lt]: thisMonth
        }
      }
    });
    const lastMonthApplications = await Application.count({
      where: {
        createdAt: {
          [Op.gte]: lastMonth,
          [Op.lt]: thisMonth
        }
      }
    });

    // Calculate growth percentages
    const userGrowth = lastMonthUsers > 0 ? ((thisMonthUsers - lastMonthUsers) / lastMonthUsers * 100) : 0;
    const jobGrowth = lastMonthJobs > 0 ? ((thisMonthJobs - lastMonthJobs) / lastMonthJobs * 100) : 0;
    const applicationGrowth = lastMonthApplications > 0 ? ((thisMonthApplications - lastMonthApplications) / lastMonthApplications * 100) : 0;

    // Get user distribution by role
    const usersByRole = await User.findAll({
      attributes: ['role', [User.sequelize.fn('COUNT', '*'), 'count']],
      group: ['role']
    });

    // Get job distribution by type
    const jobsByType = await Job.findAll({
      attributes: ['jobType', [Job.sequelize.fn('COUNT', '*'), 'count']],
      group: ['jobType']
    });

    // Get application status distribution
    const applicationsByStatus = await Application.findAll({
      attributes: ['status', [Application.sequelize.fn('COUNT', '*'), 'count']],
      group: ['status']
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalJobs,
          totalApplications,
          activeUsers,
          activeJobs
        },
        thisMonth: {
          users: thisMonthUsers,
          jobs: thisMonthJobs,
          applications: thisMonthApplications
        },
        growth: {
          users: Math.round(userGrowth * 100) / 100,
          jobs: Math.round(jobGrowth * 100) / 100,
          applications: Math.round(applicationGrowth * 100) / 100
        },
        distributions: {
          usersByRole: usersByRole.map(item => ({
            role: item.role,
            count: parseInt(item.dataValues.count)
          })),
          jobsByType: jobsByType.map(item => ({
            type: item.jobType,
            count: parseInt(item.dataValues.count)
          })),
          applicationsByStatus: applicationsByStatus.map(item => ({
            status: item.status,
            count: parseInt(item.dataValues.count)
          }))
        }
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users with pagination and filtering
// @access  Private (Admin only)
router.get('/users', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('role').optional().isIn(['admin', 'recruiter', 'applicant']),
  query('status').optional().isIn(['active', 'inactive']),
  query('search').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Build where clause
    const whereClause = {};

    if (req.query.role) {
      whereClause.role = req.query.role;
    }

    if (req.query.status) {
      whereClause.isActive = req.query.status === 'active';
    }

    if (req.query.search) {
      whereClause[Op.or] = [
        { firstName: { [Op.like]: `%${req.query.search}%` } },
        { lastName: { [Op.like]: `%${req.query.search}%` } },
        { email: { [Op.like]: `%${req.query.search}%` } },
        { companyName: { [Op.like]: `%${req.query.search}%` } }
      ];
    }

    const { count, rows: users } = await User.findAndCountAll({
      where: whereClause,
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']],
      limit,
      offset
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      data: {
        users: users.map(user => user.getPublicProfile()),
        pagination: {
          current: page,
          pages: totalPages,
          total: count,
          limit
        }
      }
    });
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// @route   PUT /api/admin/users/:id/status
// @desc    Update user status (activate/deactivate)
// @access  Private (Admin only)
router.put('/users/:id/status', [
  body('isActive').isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const userId = req.params.id;
    const { isActive } = req.body;

    // Prevent admin from deactivating themselves
    if (userId == req.user.id && !isActive) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account'
      });
    }

    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    await user.update({ isActive });

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: {
        user: user.getPublicProfile()
      }
    });
  } catch (error) {
    console.error('Admin user status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
});

// @route   GET /api/admin/jobs
// @desc    Get all jobs with pagination and filtering
// @access  Private (Admin only)
router.get('/jobs', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['active', 'inactive']),
  query('jobType').optional().isIn(['full-time', 'part-time', 'contract', 'freelance', 'internship']),
  query('search').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Build where clause
    const whereClause = {};

    if (req.query.status) {
      whereClause.isActive = req.query.status === 'active';
    }

    if (req.query.jobType) {
      whereClause.jobType = req.query.jobType;
    }

    if (req.query.search) {
      whereClause[Op.or] = [
        { title: { [Op.like]: `%${req.query.search}%` } },
        { companyName: { [Op.like]: `%${req.query.search}%` } },
        { location: { [Op.like]: `%${req.query.search}%` } }
      ];
    }

    const { count, rows: jobs } = await Job.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'recruiter',
          attributes: ['id', 'firstName', 'lastName', 'email', 'companyName']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit,
      offset
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      data: {
        jobs,
        pagination: {
          current: page,
          pages: totalPages,
          total: count,
          limit
        }
      }
    });
  } catch (error) {
    console.error('Admin jobs fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch jobs'
    });
  }
});

// @route   PUT /api/admin/jobs/:id/status
// @desc    Update job status (activate/deactivate)
// @access  Private (Admin only)
router.put('/jobs/:id/status', [
  body('isActive').isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const jobId = req.params.id;
    const { isActive } = req.body;

    const job = await Job.findByPk(jobId, {
      include: [
        {
          model: User,
          as: 'recruiter',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ]
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    await job.update({ isActive });

    res.json({
      success: true,
      message: `Job ${isActive ? 'activated' : 'deactivated'} successfully`,
      data: { job }
    });
  } catch (error) {
    console.error('Admin job status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update job status'
    });
  }
});

// @route   DELETE /api/admin/jobs/:id
// @desc    Delete a job
// @access  Private (Admin only)
router.delete('/jobs/:id', async (req, res) => {
  try {
    const jobId = req.params.id;

    const job = await Job.findByPk(jobId);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Delete associated applications first
    await Application.destroy({ where: { jobId } });

    // Delete the job
    await job.destroy();

    res.json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    console.error('Admin job delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete job'
    });
  }
});

// @route   GET /api/admin/applications
// @desc    Get all applications with pagination and filtering
// @access  Private (Admin only)
router.get('/applications', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['pending', 'reviewing', 'shortlisted', 'interviewed', 'rejected', 'hired'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Build where clause
    const whereClause = {};

    if (req.query.status) {
      whereClause.status = req.query.status;
    }

    const { count, rows: applications } = await Application.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'applicant',
          attributes: ['id', 'firstName', 'lastName', 'email', 'phone']
        },
        {
          model: Job,
          as: 'job',
          attributes: ['id', 'title', 'companyName', 'location'],
          include: [
            {
              model: User,
              as: 'recruiter',
              attributes: ['id', 'firstName', 'lastName', 'email']
            }
          ]
        }
      ],
      order: [['appliedAt', 'DESC']],
      limit,
      offset
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      data: {
        applications,
        pagination: {
          current: page,
          pages: totalPages,
          total: count,
          limit
        }
      }
    });
  } catch (error) {
    console.error('Admin applications fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch applications'
    });
  }
});

module.exports = router;