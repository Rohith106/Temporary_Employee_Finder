const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Application = sequelize.define('Application', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  coverLetter: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  resume: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Path to uploaded resume file'
  },
  status: {
    type: DataTypes.ENUM('pending', 'reviewing', 'shortlisted', 'interviewed', 'rejected', 'hired'),
    allowNull: false,
    defaultValue: 'pending'
  },
  appliedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  reviewedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  reviewNotes: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Notes from recruiter during review'
  },
  interviewDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  interviewNotes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  rejectionReason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  salaryExpectation: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    validate: {
      min: 0
    }
  },
  availabilityDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  portfolio: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isUrl: true
    }
  },
  linkedinProfile: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isUrl: true
    }
  },
  githubProfile: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isUrl: true
    }
  },
  additionalInfo: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  applicantId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  jobId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'jobs',
      key: 'id'
    }
  }
}, {
  tableName: 'applications',
  timestamps: true,
  indexes: [
    {
      fields: ['status']
    },
    {
      fields: ['appliedAt']
    },
    {
      fields: ['applicantId']
    },
    {
      fields: ['jobId']
    },
    {
      unique: true,
      fields: ['applicantId', 'jobId'],
      name: 'unique_application_per_job'
    }
  ]
});

// Instance methods
Application.prototype.updateStatus = function(newStatus, notes = null) {
  this.status = newStatus;
  this.reviewedAt = new Date();
  if (notes) {
    this.reviewNotes = notes;
  }
  return this.save();
};

Application.prototype.scheduleInterview = function(interviewDate, notes = null) {
  this.status = 'interviewed';
  this.interviewDate = interviewDate;
  if (notes) {
    this.interviewNotes = notes;
  }
  return this.save();
};

Application.prototype.reject = function(reason = null) {
  this.status = 'rejected';
  this.reviewedAt = new Date();
  if (reason) {
    this.rejectionReason = reason;
  }
  return this.save();
};

Application.prototype.hire = function() {
  this.status = 'hired';
  this.reviewedAt = new Date();
  return this.save();
};

// Class methods
Application.associate = function(models) {
  // An application belongs to an applicant (user)
  Application.belongsTo(models.User, {
    foreignKey: 'applicantId',
    as: 'applicant'
  });

  // An application belongs to a job
  Application.belongsTo(models.Job, {
    foreignKey: 'jobId',
    as: 'job'
  });
};

module.exports = Application;