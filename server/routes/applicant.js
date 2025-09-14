const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { Op } = require('sequelize');
const { User, Job, Application, SavedJob } = require('../models');
const { authenticateToken, requireApplicant, optionalAuth } = require('../middleware/auth');
const { uploadResume, handleUploadError } = require('../middleware/upload');

const router = express.Router();

// @route   GET /api/applicant/jobs
// @desc    Get all jobs with search and filtering (public access)
// @access  Public/Private
router.get('/jobs', [
  optionalAuth,
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().trim(),
  query('location').optional().trim(),
  query('jobType').optional().isIn(['full-time', 'part-time', 'contract', 'freelance', 'internship']),
  query('workMode').optional().isIn(['onsite', 'remote', 'hybrid']),
  query('experienceLevel').optional().isIn(['entry', 'mid', 'senior', 'executive']),
  query('salaryMin').optional().isFloat({ min: 0 }),
  query('salaryMax').optional().isFloat({ min: 0 }),
  query('featured').optional().isBoolean(),
  query('urgent').optional().isBoolean()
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

    // Centralized reusable filters (active + search word logic)
    const { buildStandardJobFilters } = require('../utils/filters/jobFilters');
    const searchParams = { q: req.query.search, location: req.query.location };
    let whereClause = buildStandardJobFilters(searchParams);

    // Direct attribute filters
    if (req.query.jobType) whereClause.jobType = req.query.jobType;
    if (req.query.workMode) whereClause.workMode = req.query.workMode;
    if (req.query.experienceLevel) whereClause.experienceLevel = req.query.experienceLevel;
    if (req.query.featured) whereClause.featured = req.query.featured === 'true';
    if (req.query.urgent) whereClause.urgent = req.query.urgent === 'true';

    // Salary range: ensure both bounds logic remains (min desire vs max cap). Keep backward compatibility with previous semantics.
    if (req.query.salaryMin) whereClause.salaryMax = { [Op.gte]: req.query.salaryMin };
    if (req.query.salaryMax) whereClause.salaryMin = { [Op.lte]: req.query.salaryMax };

    const { count, rows: jobs } = await Job.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'recruiter',
          attributes: ['id', 'companyName', 'companyWebsite']
        }
      ],
      order: [
        ['featured', 'DESC'],
        ['urgent', 'DESC'],
        ['createdAt', 'DESC']
      ],
      limit,
      offset
    });

    // If user is authenticated, check which jobs they've applied to
    let appliedJobIds = [];
    if (req.user && req.user.role === 'applicant') {
      const applications = await Application.findAll({
        where: { applicantId: req.user.id },
        attributes: ['jobId']
      });
      appliedJobIds = applications.map(app => app.jobId);
    }

    const { serializeJobs } = require('../utils/serializers/jobSerializer');
    const normalized = serializeJobs(jobs).map(j => ({
      ...j,
      hasApplied: appliedJobIds.includes(j.id)
    }));

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      jobs: normalized, // legacy alias
      data: {
        jobs: normalized,
        pagination: {
          current: page,
          pages: totalPages,
          total: count,
          limit
        }
      }
    });
  } catch (error) {
    console.error('Jobs fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch jobs'
    });
  }
});

// @route   GET /api/applicant/jobs/:id
// @desc    Get single job details (numeric id only to avoid conflict with /jobs/recent, /jobs/recommended)
// @access  Public/Private
// Using an express regex on :id so non-numeric slugs like 'recent' won't match here.
router.get('/jobs/:id(\d+)', optionalAuth, async (req, res) => {
  try {
    const job = await Job.findOne({
      where: {
        id: req.params.id,
        isActive: true
      },
      include: [
        {
          model: User,
          as: 'recruiter',
          attributes: ['id', 'firstName', 'lastName', 'companyName', 'companyWebsite', 'email']
        }
      ]
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Increment view count
    await job.incrementViews();

    // Check if user has applied (if authenticated)
    let hasApplied = false;
    let application = null;
    if (req.user && req.user.role === 'applicant') {
      application = await Application.findOne({
        where: {
          applicantId: req.user.id,
          jobId: job.id
        }
      });
      hasApplied = !!application;
    }

    const { serializeJob } = require('../utils/serializers/jobSerializer');
    const normalized = serializeJob(job, { includeRecruiter: true });
    res.json({
      success: true,
      data: {
        job: {
          ...normalized,
          hasApplied,
          application
        }
      }
    });
  } catch (error) {
    console.error('Job fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job'
    });
  }
});

// Apply authentication for the following routes
router.use(authenticateToken);
router.use(requireApplicant);

// @route   GET /api/applicant/dashboard
// @desc    Get applicant dashboard statistics
// @access  Private (Applicant/Admin only)
router.get('/dashboard', async (req, res) => {
  try {
    const applicantId = req.user.id;

    // Get application statistics
    const totalApplications = await Application.count({
      where: { applicantId }
    });

    const applicationsByStatus = await Application.findAll({
      attributes: ['status', [Application.sequelize.fn('COUNT', '*'), 'count']],
      where: { applicantId },
      group: ['status']
    });

    // Get recent applications
    const recentApplications = await Application.findAll({
      where: { applicantId },
      include: [
        {
          model: Job,
          as: 'job',
          attributes: ['id', 'title', 'companyName', 'location'],
          include: [
            {
              model: User,
              as: 'recruiter',
              attributes: ['id', 'firstName', 'lastName']
            }
          ]
        }
      ],
      order: [['appliedAt', 'DESC']],
      limit: 5
    });

    // Get profile completion percentage
    const user = req.user;
    const profileFields = [
      'firstName', 'lastName', 'email', 'phone', 'location',
      'bio', 'skills', 'experience', 'education', 'resume'
    ];
    const completedFields = profileFields.filter(field => user[field]);
    const profileCompletion = Math.round((completedFields.length / profileFields.length) * 100);

    res.json({
      success: true,
      data: {
        overview: {
          totalApplications,
          profileCompletion
        },
        applicationsByStatus: applicationsByStatus.map(item => ({
          status: item.status,
          count: parseInt(item.dataValues.count)
        })),
        recentApplications
      }
    });
  } catch (error) {
    console.error('Applicant dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// @route   GET /api/applicant/dashboard/stats
// @desc    Get applicant dashboard statistics only
// @access  Private (Applicant/Admin only)
router.get('/dashboard/stats', async (req, res) => {
  try {
    const applicantId = req.user.id;

    // Get application statistics
    const totalApplications = await Application.count({
      where: { applicantId }
    });

    const applicationsByStatus = await Application.findAll({
      attributes: ['status', [Application.sequelize.fn('COUNT', '*'), 'count']],
      where: { applicantId },
      group: ['status']
    });

    // Get profile completion percentage
    const user = req.user;
    const profileFields = [
      'firstName', 'lastName', 'email', 'phone', 'location',
      'bio', 'skills', 'experience', 'education', 'resume'
    ];
    const completedFields = profileFields.filter(field => user[field]);
    const profileCompletion = Math.round((completedFields.length / profileFields.length) * 100);

    // Get total jobs available
    const totalJobs = await Job.count({
      where: { isActive: true }
    });

    res.json({
      success: true,
      data: {
        totalApplications,
        profileCompletion,
        totalJobs,
        applicationsByStatus: applicationsByStatus.map(item => ({
          status: item.status,
          count: parseInt(item.dataValues.count)
        }))
      }
    });
  } catch (error) {
    console.error('Applicant dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
});

// @route   GET /api/applicant/jobs/recent
// @desc    Get recent jobs for applicant
// @access  Private (Applicant/Admin only)
router.get('/jobs/recent', [
  query('limit').optional().isInt({ min: 1, max: 20 })
], async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const recentJobs = await Job.findAll({
      where: { isActive: true },
      include: [
        {
          model: User,
          as: 'recruiter',
          attributes: ['id', 'firstName', 'lastName', 'companyName']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit
    });

    const { serializeJobs } = require('../utils/serializers/jobSerializer');
    const normalized = serializeJobs(recentJobs);
    res.json({
      success: true,
      jobs: normalized, // legacy alias
      data: normalized
    });
  } catch (error) {
    console.error('Recent jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent jobs'
    });
  }
});

// @route   GET /api/applicant/jobs/recommended
// @desc    Get recommended jobs for applicant
// @access  Private (Applicant/Admin only)
router.get('/jobs/recommended', [
  query('limit').optional().isInt({ min: 1, max: 20 })
], async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const applicantId = req.user.id;

    // Get user skills for basic matching
    const userSkills = req.user.skills ? req.user.skills.toLowerCase() : '';
    const userExperience = req.user.experience || 0;

    // Build query for job recommendations
    let whereClause = {
      isActive: true,
      id: {
        [Op.notIn]: await Application.findAll({
          where: { applicantId },
          attributes: ['jobId']
        }).then(apps => apps.map(app => app.jobId))
      }
    };

    // Add experience level matching
    if (userExperience >= 0 && userExperience < 2) {
      whereClause.experienceLevel = 'entry';
    } else if (userExperience >= 2 && userExperience < 5) {
      whereClause.experienceLevel = { [Op.in]: ['entry', 'mid'] };
    } else if (userExperience >= 5) {
      whereClause.experienceLevel = { [Op.in]: ['mid', 'senior', 'executive'] };
    }

    const recommendedJobs = await Job.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'recruiter',
          attributes: ['id', 'firstName', 'lastName', 'companyName']
        }
      ],
      order: [['createdAt', 'DESC']],
      limit
    });

    const { serializeJobs } = require('../utils/serializers/jobSerializer');
    const normalized = serializeJobs(recommendedJobs);
    res.json({
      success: true,
      jobs: normalized, // legacy alias
      data: normalized
    });
  } catch (error) {
    console.error('Recommended jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recommended jobs'
    });
  }
});

// Profile update alias (applicant specific) with file upload handling
// Mirrors /api/auth/profile so frontend can safely call either endpoint.
const path = require('path');
const { uploadMultiple } = require('../middleware/upload');
router.put('/profile', [
  (req, res, next) => uploadMultiple(req, res, (err) => handleUploadError(err, req, res, next)),
  body('firstName').optional({ checkFalsy: true }).trim().isLength({ min: 2, max: 50 }).escape(),
  body('lastName').optional({ checkFalsy: true }).trim().isLength({ min: 2, max: 50 }).escape(),
  body('phone').optional({ checkFalsy: true }).isMobilePhone(),
  body('location').optional({ checkFalsy: true }).trim().isLength({ max: 100 }).escape(),
  body('bio').optional({ checkFalsy: true }).trim().isLength({ max: 500 }).escape(),
  body('skills').optional({ checkFalsy: true }).trim(),
  body('experience').optional({ checkFalsy: true }).isInt({ min: 0, max: 50 }),
  body('education').optional({ checkFalsy: true }).trim().isLength({ max: 300 }).escape(),
  body('linkedinUrl').optional({ checkFalsy: true }).isURL(),
  body('githubUrl').optional({ checkFalsy: true }).isURL(),
  body('websiteUrl').optional({ checkFalsy: true }).isURL()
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

    const allowedFields = [
      'firstName','lastName','phone','location','bio','skills','experience','education',
      'linkedinUrl','githubUrl','websiteUrl'
    ];
    const updateData = {};
    allowedFields.forEach(f => { if (req.body[f] !== undefined) updateData[f] = req.body[f]; });

    // Handle uploaded files (multer stores in req.files)
    if (req.files) {
      if (req.files.profilePicture && req.files.profilePicture[0]) {
        const profileFile = req.files.profilePicture[0];
        updateData.profilePicture = `/uploads/profiles/${path.basename(profileFile.path)}`;
      }
      if (req.files.resume && req.files.resume[0]) {
        const resumeFile = req.files.resume[0];
        updateData.resume = `/uploads/resumes/${path.basename(resumeFile.path)}`;
      }
    }

    await req.user.update(updateData);
    const refreshed = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] }});
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: refreshed.getPublicProfile ? refreshed.getPublicProfile() : refreshed }
    });
  } catch (err) {
    console.error('Applicant profile alias update error:', err);
    res.status(500).json({ success:false, message:'Failed to update profile' });
  }
});

// @route POST /api/applicant/jobs/:id/save
// @desc Save a job
router.post('/jobs/:id/save', async (req, res) => {
  try {
    const job = await Job.findByPk(req.params.id);
    if (!job) return res.status(404).json({ success:false, message:'Job not found'});
    await SavedJob.findOrCreate({ where: { userId: req.user.id, jobId: job.id }});
    res.json({ success:true, message:'Job saved'});
  } catch (err) {
    console.error('Save job error', err);
    res.status(500).json({ success:false, message:'Failed to save job'});
  }
});

// @route DELETE /api/applicant/jobs/:id/save
// @desc Unsave a job
router.delete('/jobs/:id/save', async (req, res) => {
  try {
    const deleted = await SavedJob.destroy({ where: { userId: req.user.id, jobId: req.params.id }});
    if (!deleted) return res.status(404).json({ success:false, message:'Saved job not found'});
    res.json({ success:true, message:'Job unsaved'});
  } catch (err) {
    console.error('Unsave job error', err);
    res.status(500).json({ success:false, message:'Failed to unsave job'});
  }
});

// @route GET /api/applicant/saved-jobs
// @desc List saved jobs
router.get('/saved-jobs', async (req, res) => {
  try {
    const saved = await SavedJob.findAll({
      where: { userId: req.user.id },
      include: [{ model: Job, as: 'job' }],
      order: [['createdAt','DESC']]
    });
    res.json({ success:true, data: saved });
  } catch (err) {
    console.error('List saved jobs error', err);
    res.status(500).json({ success:false, message:'Failed to fetch saved jobs'});
  }
});

// @route   POST /api/applicant/applications
// @desc    Apply for a job
// @access  Private (Applicant/Admin only)
router.post('/applications', [
  uploadResume,
  body('jobId').isInt(),
  body('coverLetter').optional().trim().isLength({ max: 2000 }),
  body('salaryExpectation').optional().isFloat({ min: 0 }),
  body('availabilityDate').optional().isISO8601(),
  body('portfolio').optional().isURL(),
  body('linkedinProfile').optional().isURL(),
  body('githubProfile').optional().isURL(),
  body('additionalInfo').optional().trim().isLength({ max: 1000 })
], handleUploadError, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      jobId,
      coverLetter,
      salaryExpectation,
      availabilityDate,
      portfolio,
      linkedinProfile,
      githubProfile,
      additionalInfo
    } = req.body;

    // Check if job exists and is active
    const job = await Job.findOne({
      where: {
        id: jobId,
        isActive: true
      }
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found or is no longer active'
      });
    }

    // Check if application deadline has passed
    if (job.applicationDeadline && new Date() > new Date(job.applicationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Application deadline has passed'
      });
    }

    // Check if user has already applied
    const existingApplication = await Application.findOne({
      where: {
        applicantId: req.user.id,
        jobId
      }
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied for this job'
      });
    }

    // Create application
    const applicationData = {
      applicantId: req.user.id,
      jobId,
      coverLetter,
      salaryExpectation,
      availabilityDate,
      portfolio,
      linkedinProfile,
      githubProfile,
      additionalInfo
    };

    // Add resume if uploaded
    if (req.file) {
      applicationData.resume = req.file.path;
    }

    const application = await Application.create(applicationData);

    // Increment job application count
    await job.incrementApplicationCount();

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: { application }
    });
  } catch (error) {
    console.error('Application creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit application'
    });
  }
});

// @route   GET /api/applicant/applications
// @desc    Get applicant's applications
// @access  Private (Applicant/Admin only)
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
    const whereClause = { applicantId: req.user.id };

    if (req.query.status) {
      whereClause.status = req.query.status;
    }

    const { count, rows: applications } = await Application.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Job,
          as: 'job',
          attributes: ['id', 'title', 'companyName', 'location', 'jobType', 'workMode'],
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
    console.error('Applications fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch applications'
    });
  }
});

// @route   GET /api/applicant/applications/:id
// @desc    Get single application details
// @access  Private (Applicant/Admin only)
router.get('/applications/:id', async (req, res) => {
  try {
    const application = await Application.findOne({
      where: {
        id: req.params.id,
        applicantId: req.user.id
      },
      include: [
        {
          model: Job,
          as: 'job',
          include: [
            {
              model: User,
              as: 'recruiter',
              attributes: ['id', 'firstName', 'lastName', 'email', 'companyName']
            }
          ]
        }
      ]
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.json({
      success: true,
      data: { application }
    });
  } catch (error) {
    console.error('Application fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch application'
    });
  }
});

// @route   PUT /api/applicant/applications/:id
// @desc    Update application (only if status is pending)
// @access  Private (Applicant/Admin only)
router.put('/applications/:id', [
  uploadResume,
  body('coverLetter').optional().trim().isLength({ max: 2000 }),
  body('salaryExpectation').optional().isFloat({ min: 0 }),
  body('availabilityDate').optional().isISO8601(),
  body('portfolio').optional().isURL(),
  body('linkedinProfile').optional().isURL(),
  body('githubProfile').optional().isURL(),
  body('additionalInfo').optional().trim().isLength({ max: 1000 })
], handleUploadError, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const application = await Application.findOne({
      where: {
        id: req.params.id,
        applicantId: req.user.id
      }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update application that has been reviewed'
      });
    }

    const updateData = {};
    const allowedFields = [
      'coverLetter', 'salaryExpectation', 'availabilityDate',
      'portfolio', 'linkedinProfile', 'githubProfile', 'additionalInfo'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    // Add resume if uploaded
    if (req.file) {
      updateData.resume = req.file.path;
    }

    await application.update(updateData);

    res.json({
      success: true,
      message: 'Application updated successfully',
      data: { application }
    });
  } catch (error) {
    console.error('Application update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update application'
    });
  }
});

// @route   DELETE /api/applicant/applications/:id
// @desc    Withdraw application (only if status is pending)
// @access  Private (Applicant/Admin only)
router.delete('/applications/:id', async (req, res) => {
  try {
    const application = await Application.findOne({
      where: {
        id: req.params.id,
        applicantId: req.user.id
      },
      include: [
        {
          model: Job,
          as: 'job'
        }
      ]
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot withdraw application that has been reviewed'
      });
    }

    // Decrement job application count
    await application.job.decrement('applicationCount');

    // Delete the application
    await application.destroy();

    res.json({
      success: true,
      message: 'Application withdrawn successfully'
    });
  } catch (error) {
    console.error('Application withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to withdraw application'
    });
  }
});

module.exports = router;