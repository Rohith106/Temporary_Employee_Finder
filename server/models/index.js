const { sequelize } = require('../config/database');

// Import all models
const User = require('./User');
const Job = require('./Job');
const Application = require('./Application');
const SavedJob = require('./SavedJob');

// Define associations
const models = { User, Job, Application, SavedJob };

// Set up associations
Object.keys(models).forEach(modelName => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

// Sync models with database
const syncDatabase = async (force = false) => {
  try {
    await sequelize.sync({ force, alter: !force });
    console.log('✅ Database models synchronized successfully');
  } catch (error) {
    console.error('❌ Error synchronizing database models:', error);
    throw error;
  }
};

module.exports = {
  sequelize,
  models,
  syncDatabase,
  User,
  Job,
  Application,
  SavedJob
};