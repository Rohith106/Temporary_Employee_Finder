const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Job = sequelize.define('Job', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [3, 100]
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [50, 5000]
    }
  },
  requirements: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  responsibilities: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  skillsRequired: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Comma separated skills'
  },
  experienceLevel: {
    type: DataTypes.ENUM('entry', 'mid', 'senior', 'executive'),
    allowNull: false,
    defaultValue: 'mid'
  },
  experienceYears: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 0,
      max: 30
    }
  },
  jobType: {
    type: DataTypes.ENUM('full-time', 'part-time', 'contract', 'freelance', 'internship'),
    allowNull: false,
    defaultValue: 'full-time'
  },
  workMode: {
    type: DataTypes.ENUM('onsite', 'remote', 'hybrid'),
    allowNull: false,
    defaultValue: 'onsite'
  },
  location: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  salaryMin: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    validate: {
      min: 0
    }
  },
  salaryMax: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    validate: {
      min: 0
    }
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: true,
    defaultValue: 'USD'
  },
  benefits: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  companyName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  companyLogo: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  companyWebsite: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isUrl: true
    }
  },
  contactEmail: {
    type: DataTypes.STRING(100),
    allowNull: true,
    validate: {
      isEmail: true
    }
  },
  applicationDeadline: {
    type: DataTypes.DATE,
    allowNull: true
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  featured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  urgent: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  views: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  applicationCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  recruiterId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
  }
}, {
  tableName: 'jobs',
  timestamps: true,
  indexes: [
    {
      fields: ['title']
    },
    {
      fields: ['location']
    },
    {
      fields: ['jobType']
    },
    {
      fields: ['experienceLevel']
    },
    {
      fields: ['isActive']
    },
    {
      fields: ['featured']
    },
    {
      fields: ['recruiterId']
    }
  ]
});

// Instance methods
Job.prototype.incrementViews = function() {
  return this.increment('views');
};

Job.prototype.incrementApplicationCount = function() {
  return this.increment('applicationCount');
};

Job.prototype.isDeadlinePassed = function() {
  if (!this.applicationDeadline) return false;
  return new Date() > new Date(this.applicationDeadline);
};

// Class methods
Job.associate = function(models) {
  // A job belongs to a recruiter (user)
  Job.belongsTo(models.User, {
    foreignKey: 'recruiterId',
    as: 'recruiter'
  });

  // A job can have many applications
  Job.hasMany(models.Application, {
    foreignKey: 'jobId',
    as: 'applications'
  });
};

module.exports = Job;