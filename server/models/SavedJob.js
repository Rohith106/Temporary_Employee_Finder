const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const SavedJob = sequelize.define('SavedJob', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  jobId: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'saved_jobs',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['userId','jobId'] },
    { fields: ['userId'] },
    { fields: ['jobId'] }
  ]
});

SavedJob.associate = function(models) {
  SavedJob.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  SavedJob.belongsTo(models.Job, { foreignKey: 'jobId', as: 'job' });
};

module.exports = SavedJob;