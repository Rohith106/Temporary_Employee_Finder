#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Job Portal Setup Script\n');

// Check if running in the correct directory
const serverDir = path.join(process.cwd(), 'server');
const clientDir = path.join(process.cwd(), 'client');

if (!fs.existsSync(serverDir) || !fs.existsSync(clientDir)) {
  console.error('❌ Please run this script from the job-portal root directory');
  process.exit(1);
}

console.log('📁 Project structure verified');

// Create .env file if it doesn't exist
const envPath = path.join(serverDir, '.env');
const envExamplePath = path.join(serverDir, '.env.example');

if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
  console.log('📝 Creating .env file from template...');
  fs.copyFileSync(envExamplePath, envPath);
  console.log('✅ .env file created! Please update it with your database credentials');
} else {
  console.log('📝 .env file already exists');
}

// Create uploads directory
const uploadsDir = path.join(serverDir, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  console.log('📁 Creating uploads directory...');
  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(path.join(uploadsDir, 'profiles'), { recursive: true });
  fs.mkdirSync(path.join(uploadsDir, 'resumes'), { recursive: true });
  console.log('✅ Uploads directories created');
} else {
  console.log('📁 Uploads directory already exists');
}

// Create logs directory
const logsDir = path.join(serverDir, 'logs');
if (!fs.existsSync(logsDir)) {
  console.log('📁 Creating logs directory...');
  fs.mkdirSync(logsDir, { recursive: true });
  console.log('✅ Logs directory created');
} else {
  console.log('📁 Logs directory already exists');
}

console.log('\n🎉 Setup complete!');
console.log('\n📋 Next steps:');
console.log('1. Update server/.env with your database credentials');
console.log('2. Install dependencies:');
console.log('   cd server && npm install');
console.log('   cd ../client && npm install');
console.log('3. Start the development servers:');
console.log('   cd server && npm run dev');
console.log('   cd ../client && npm run dev');
console.log('\n✨ Happy coding!');