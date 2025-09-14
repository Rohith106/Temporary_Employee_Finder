const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { Op } = require('sequelize');
const { User, Job, Application } = require('../models');
const { authenticateToken, requireRecruiter } = require('../middleware/auth');

const router = express.Router();

// Apply recruiter authentication to all routes
router.use(authenticateToken);
router.use(requireRecruiter);

// @route   GET /api/recruiter/dashboard
// @desc    Get recruiter dashboard statistics
// @access  Private (Recruiter/Admin only)
router.get('/dashboard', async (req, res) => {
  try {
    const recruiterId = req.user.id;

    // Get recruiter's job statistics
    const totalJobs = await Job.count({
      where: { recruiterId }
    });

    const activeJobs = await Job.count({
      where: { recruiterId, isActive: true }
    });

    const totalApplications = await Application.count({
      include: [
        {
          model: Job,
          as: 'job',
          where: { recruiterId },
          attributes: []
        }
      ]
    });

    // Get applications by status for recruiter's jobs
    const applicationsByStatus = await Application.findAll({
      attributes: ['status', [Application.sequelize.fn('COUNT', '*'), 'count']],
      include: [
        {
          model: Job,
          as: 'job',
          where: { recruiterId },
          attributes: []
        }
      ],
      group: ['status']
    });

    // Get recent applications (last 5)
    const recentApplications = await Application.findAll({
      include: [
        {
          model: Job,
          as: 'job',
          where: { recruiterId },
          attributes: ['id', 'title']
        },
        {
          model: User,
          as: 'applicant',
          attributes: ['id', 'firstName', 'lastName', 'email']
        }
      ],
      order: [['appliedAt', 'DESC']],
      limit: 5
    });

    // Get top performing jobs (by application count)
    const topJobs = await Job.findAll({
      where: { recruiterId },
      attributes: ['id', 'title', 'applicationCount', 'views'],
      order: [['applicationCount', 'DESC']],
      limit: 5
    });

    res.json({
      success: true,
      data: {
        overview: {
          totalJobs,
          activeJobs,
          totalApplications
        },
        applicationsByStatus: applicationsByStatus.map(item => ({
          status: item.status,
          count: parseInt(item.dataValues.count)
        })),
        recentApplications,
        topJobs
      }
    });
  } catch (error) {
    console.error('Recruiter dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
});

// @route   POST /api/recruiter/jobs
// @desc    Create a new job posting
// @access  Private (Recruiter/Admin only)
router.post('/jobs', [
  body('title').trim().isLength({ min: 3, max: 100 }).escape(),
  body('description').trim().isLength({ min: 50, max: 5000 }),
  body('requirements').trim().isLength({ min: 10 }),
  body('skillsRequired').trim().notEmpty(),
  body('experienceLevel').isIn(['entry', 'mid', 'senior', 'executive']),
  body('jobType').isIn(['full-time', 'part-time', 'contract', 'freelance', 'internship']),
  body('workMode').isIn(['onsite', 'remote', 'hybrid']),
  body('location').trim().notEmpty().escape(),
  body('companyName').trim().notEmpty().escape(),
  body('salaryMin').optional().isFloat({ min: 0 }),
  body('salaryMax').optional().isFloat({ min: 0 }),
  body('applicationDeadline').optional().isISO8601(),
  body('experienceYears').optional().isInt({ min: 0, max: 30 })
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

    let {
      title,
      description,
      requirements,
      responsibilities,
      skillsRequired,
      experienceLevel,
      experienceYears,
      jobType,
      workMode,
      location,
      salaryMin,
      salaryMax,
      currency,
      benefits,
      companyName,
      companyLogo,
      companyWebsite,
      contactEmail,
      applicationDeadline,
      featured,
      urgent
    } = req.body;

    // Normalize numeric salary Min/Max (may arrive as strings)
    if (salaryMin !== undefined && salaryMin !== null && salaryMin !== '') {
      salaryMin = parseFloat(salaryMin);
    }
    if (salaryMax !== undefined && salaryMax !== null && salaryMax !== '') {
      salaryMax = parseFloat(salaryMax);
    }

    // Normalize company website (ensure protocol & proper format) similar pattern to auth route sanitation
    if (companyWebsite) {
      companyWebsite = companyWebsite.trim();
      if (companyWebsite && !/^https?:\/\//i.test(companyWebsite)) {
        companyWebsite = 'https://' + companyWebsite.replace(/^\/+/, '');
      }
      // Fix malformed protocol like https:example.com
      companyWebsite = companyWebsite.replace(/^(https?:)([^/])/, (m, p1, p2) => p1 + '//' + p2);
    }

    // Validate salary range
    if (salaryMin !== undefined && salaryMax !== undefined && !isNaN(salaryMin) && !isNaN(salaryMax) && salaryMin > salaryMax) {
      return res.status(400).json({
        success: false,
        message: 'Minimum salary cannot be greater than maximum salary'
      });
    }

    // Create job (isActive defaults true; synthetic status emitted in serializer)
    const job = await Job.create({
      title,
      description,
      requirements,
      responsibilities,
      skillsRequired,
      experienceLevel,
      experienceYears,
      jobType,
      workMode,
      location,
      salaryMin,
      salaryMax,
      currency: currency || 'USD',
      benefits,
      companyName,
      companyLogo,
      companyWebsite,
      contactEmail,
      applicationDeadline,
      featured: featured || false,
      urgent: urgent || false,
      recruiterId: req.user.id
    });

    // Normalize job response
    const { serializeJob } = require('../utils/serializers/jobSerializer');
    const normalized = serializeJob(job);

    res.status(201).json({
      success: true,
      message: 'Job posted successfully',
      // legacy job field kept inside data.job; normalized includes status, salary, skills array
      data: { job: normalized }
    });
  } catch (error) {
    console.error('Job creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create job posting'
    });
  }
});

// @route   GET /api/recruiter/jobs
// @desc    Get recruiter's job postings
// @access  Private (Recruiter/Admin only)
router.get('/jobs', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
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

    // Centralized filters (search across words) but we want to include expired if status filter is inactive
    const { buildStandardJobFilters } = require('../utils/filters/jobFilters');
    const includeExpired = req.query.status === 'inactive';
    let whereClause = buildStandardJobFilters({ q: req.query.search }, new Date(), { includeExpired });

    // Scope to recruiter always
    whereClause.recruiterId = req.user.id;

    if (req.query.status) {
      whereClause.isActive = req.query.status === 'active';
    }

    const { count, rows: jobs } = await Job.findAndCountAll({
      where: whereClause,
      order: [['createdAt', 'DESC']],
      limit,
      offset
    });

    const totalPages = Math.ceil(count / limit);

    const { serializeJobs } = require('../utils/serializers/jobSerializer');
    const normalized = serializeJobs(jobs);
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
    console.error('Recruiter jobs fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch jobs'
    });
  }
});

// @route   GET /api/recruiter/jobs/:id
// @desc    Get single job posting with applications
// @access  Private (Recruiter/Admin only)
router.get('/jobs/:id', async (req, res) => {
  try {
    const job = await Job.findOne({
      where: {
        id: req.params.id,
        recruiterId: req.user.id
      },
      include: [
        {
          model: Application,
          as: 'applications',
          include: [
            {
              model: User,
              as: 'applicant',
              attributes: ['id', 'firstName', 'lastName', 'email', 'phone', 'skills', 'experience']
            }
          ]
        }
      ]
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    const { serializeJob } = require('../utils/serializers/jobSerializer');
    const normalized = serializeJob(job, { includeApplications: true });
    res.json({
      success: true,
      data: { job: normalized }
    });
  } catch (error) {
    console.error('Job fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job'
    });
  }
});

// @route   PUT /api/recruiter/jobs/:id
// @desc    Update job posting
// @access  Private (Recruiter/Admin only)
router.put('/jobs/:id', [
  body('title').optional().trim().isLength({ min: 3, max: 100 }).escape(),
  body('description').optional().trim().isLength({ min: 50, max: 5000 }),
  body('requirements').optional().trim().isLength({ min: 10 }),
  body('skillsRequired').optional().trim().notEmpty(),
  body('experienceLevel').optional().isIn(['entry', 'mid', 'senior', 'executive']),
  body('jobType').optional().isIn(['full-time', 'part-time', 'contract', 'freelance', 'internship']),
  body('workMode').optional().isIn(['onsite', 'remote', 'hybrid']),
  body('location').optional().trim().notEmpty().escape(),
  body('salaryMin').optional().isFloat({ min: 0 }),
  body('salaryMax').optional().isFloat({ min: 0 }),
  body('applicationDeadline').optional().isISO8601(),
  body('isActive').optional().isBoolean()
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

    const job = await Job.findOne({
      where: {
        id: req.params.id,
        recruiterId: req.user.id
      }
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Validate salary range if both are provided
    const { salaryMin, salaryMax } = req.body;
    if (salaryMin && salaryMax && salaryMin > salaryMax) {
      return res.status(400).json({
        success: false,
        message: 'Minimum salary cannot be greater than maximum salary'
      });
    }

    await job.update(req.body);

    res.json({
      success: true,
      message: 'Job updated successfully',
      data: { job }
    });
  } catch (error) {
    console.error('Job update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update job'
    });
  }
});

// @route   DELETE /api/recruiter/jobs/:id
// @desc    Delete job posting
// @access  Private (Recruiter/Admin only)
router.delete('/jobs/:id', async (req, res) => {
  try {
    const job = await Job.findOne({
      where: {
        id: req.params.id,
        recruiterId: req.user.id
      }
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Delete associated applications first
    await Application.destroy({ where: { jobId: job.id } });

    // Delete the job
    await job.destroy();

    res.json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    console.error('Job delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete job'
    });
  }
});

// @route   GET /api/recruiter/applications
// @desc    Get applications for recruiter's jobs
// @access  Private (Recruiter/Admin only)
router.get('/applications', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['pending', 'reviewing', 'shortlisted', 'interviewed', 'rejected', 'hired']),
  query('jobId').optional().isInt()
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

    if (req.query.jobId) {
      whereClause.jobId = req.query.jobId;
    }

    const { count, rows: applications } = await Application.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Job,
          as: 'job',
          where: { recruiterId: req.user.id },
          attributes: ['id', 'title', 'location']
        },
        {
          model: User,
          as: 'applicant',
          attributes: ['id', 'firstName', 'lastName', 'email', 'phone', 'skills', 'experience', 'education']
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

// @route   PUT /api/recruiter/applications/:id/status
// @desc    Update application status
// @access  Private (Recruiter/Admin only)
router.put('/applications/:id/status', [
  body('status').isIn(['reviewing', 'shortlisted', 'interviewed', 'rejected', 'hired']),
  body('reviewNotes').optional().trim(),
  body('rejectionReason').optional().trim()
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

    const { status, reviewNotes, rejectionReason } = req.body;

    const application = await Application.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: Job,
          as: 'job',
          where: { recruiterId: req.user.id }
        }
      ]
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    const updateData = {
      status,
      reviewedAt: new Date()
    };

    if (reviewNotes) {
      updateData.reviewNotes = reviewNotes;
    }

    if (status === 'rejected' && rejectionReason) {
      updateData.rejectionReason = rejectionReason;
    }

    await application.update(updateData);

    res.json({
      success: true,
      message: 'Application status updated successfully',
      data: { application }
    });
  } catch (error) {
    console.error('Application status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update application status'
    });
  }
});

// @route   PUT /api/recruiter/applications/:id/interview
// @desc    Schedule interview for application
// @access  Private (Recruiter/Admin only)
router.put('/applications/:id/interview', [
  body('interviewDate').isISO8601(),
  body('interviewNotes').optional().trim()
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

    const { interviewDate, interviewNotes } = req.body;

    const application = await Application.findOne({
      where: { id: req.params.id },
      include: [
        {
          model: Job,
          as: 'job',
          where: { recruiterId: req.user.id }
        }
      ]
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    await application.update({
      status: 'interviewed',
      interviewDate: new Date(interviewDate),
      interviewNotes,
      reviewedAt: new Date()
    });

    res.json({
      success: true,
      message: 'Interview scheduled successfully',
      data: { application }
    });
  } catch (error) {
    console.error('Interview scheduling error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to schedule interview'
    });
  }
});

module.exports = router;