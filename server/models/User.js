const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  firstName: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 50]
    }
  },
  lastName: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 50]
    }
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [6, 255]
    }
  },
  phone: {
    type: DataTypes.STRING(15),
    allowNull: true,
    validate: {
      len: [10, 15]
    }
  },
  role: {
    type: DataTypes.ENUM('admin', 'recruiter', 'applicant'),
    allowNull: false,
    defaultValue: 'applicant'
  },
  profilePicture: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  companyName: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'For recruiters'
  },
  companyWebsite: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isUrl: true
    },
    comment: 'For recruiters'
  },
  skills: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'For applicants - comma separated skills'
  },
  experience: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 0,
      max: 50
    },
    comment: 'Years of experience for applicants'
  },
  education: {
    type: DataTypes.STRING(100),
    allowNull: true,
    comment: 'Highest education for applicants'
  },
  location: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  bio: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  resume: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'Resume file path for applicants'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'users',
  timestamps: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    }
  }
});

// Instance methods
User.prototype.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

User.prototype.getPublicProfile = function() {
  const { password, ...publicProfile } = this.toJSON();
  return publicProfile;
};

// Class methods
User.associate = function(models) {
  // A user can have many jobs (if recruiter)
  User.hasMany(models.Job, {
    foreignKey: 'recruiterId',
    as: 'postedJobs'
  });

  // A user can have many applications (if applicant)
  User.hasMany(models.Application, {
    foreignKey: 'applicantId',
    as: 'applications'
  });
};

module.exports = User;