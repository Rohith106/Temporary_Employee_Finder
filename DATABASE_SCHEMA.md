# Database Schema and Table Creation Scripts

## Overview
This document contains the complete database schema for the Job Portal application. The database uses MySQL and includes all necessary tables, relationships, indexes, and constraints.

## Database Setup

### 1. Create Database
```sql
CREATE DATABASE job_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE job_portal;
```

## Table Creation Scripts

### 1. Users Table
```sql
CREATE TABLE Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    firstName VARCHAR(100) NOT NULL,
    lastName VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'recruiter', 'applicant') NOT NULL DEFAULT 'applicant',
    phone VARCHAR(20),
    location VARCHAR(255),
    bio TEXT,
    experience TEXT,
    education TEXT,
    skills JSON,
    profilePicture VARCHAR(500),
    resumeUrl VARCHAR(500),
    linkedinUrl VARCHAR(500),
    githubUrl VARCHAR(500),
    websiteUrl VARCHAR(500),
    isVerified BOOLEAN DEFAULT FALSE,
    isActive BOOLEAN DEFAULT TRUE,
    lastLoginAt DATETIME,
    emailVerifiedAt DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_active (isActive),
    INDEX idx_created (createdAt)
);
```

### 2. Companies Table
```sql
CREATE TABLE Companies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    website VARCHAR(500),
    logo VARCHAR(500),
    industry VARCHAR(100),
    size ENUM('startup', 'small', 'medium', 'large', 'enterprise') DEFAULT 'small',
    location VARCHAR(255),
    foundedYear YEAR,
    isVerified BOOLEAN DEFAULT FALSE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_name (name),
    INDEX idx_industry (industry),
    INDEX idx_verified (isVerified)
);
```

### 3. Jobs Table
```sql
CREATE TABLE Jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT NOT NULL,
    location VARCHAR(255) NOT NULL,
    salary VARCHAR(100),
    type ENUM('full-time', 'part-time', 'contract', 'freelance', 'internship') NOT NULL,
    category VARCHAR(100) NOT NULL,
    experienceLevel ENUM('entry', 'mid', 'senior', 'lead', 'executive') NOT NULL,
    skillsRequired JSON,
    benefits TEXT,
    applicationDeadline DATE,
    status ENUM('draft', 'active', 'paused', 'closed', 'rejected') DEFAULT 'draft',
    viewCount INT DEFAULT 0,
    applicationsCount INT DEFAULT 0,
    flagged BOOLEAN DEFAULT FALSE,
    reportCount INT DEFAULT 0,
    moderationReason TEXT,
    userId INT NOT NULL,
    companyId INT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (companyId) REFERENCES Companies(id) ON DELETE SET NULL,
    
    INDEX idx_title (title),
    INDEX idx_category (category),
    INDEX idx_type (type),
    INDEX idx_location (location),
    INDEX idx_status (status),
    INDEX idx_experience (experienceLevel),
    INDEX idx_user (userId),
    INDEX idx_company (companyId),
    INDEX idx_created (createdAt),
    INDEX idx_deadline (applicationDeadline),
    
    FULLTEXT INDEX ft_search (title, description, requirements)
);
```

### 4. Applications Table
```sql
CREATE TABLE Applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NOT NULL,
    jobId INT NOT NULL,
    coverLetter TEXT,
    resumeUrl VARCHAR(500),
    portfolioUrl VARCHAR(500),
    availabilityDate DATE,
    salaryExpectation VARCHAR(100),
    additionalInfo TEXT,
    status ENUM('pending', 'reviewing', 'shortlisted', 'interviewed', 'offered', 'hired', 'rejected') DEFAULT 'pending',
    reviewNotes TEXT,
    appliedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewedAt DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (jobId) REFERENCES Jobs(id) ON DELETE CASCADE,
    
    UNIQUE KEY unique_user_job (userId, jobId),
    INDEX idx_user (userId),
    INDEX idx_job (jobId),
    INDEX idx_status (status),
    INDEX idx_applied (appliedAt),
    INDEX idx_reviewed (reviewedAt)
);
```

### 5. User Sessions Table (for JWT token management)
```sql
CREATE TABLE UserSessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NOT NULL,
    token VARCHAR(500) NOT NULL,
    deviceInfo TEXT,
    ipAddress VARCHAR(45),
    isActive BOOLEAN DEFAULT TRUE,
    expiresAt DATETIME NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
    
    INDEX idx_user (userId),
    INDEX idx_token (token),
    INDEX idx_active (isActive),
    INDEX idx_expires (expiresAt)
);
```

### 6. Job Views Table (for analytics)
```sql
CREATE TABLE JobViews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jobId INT NOT NULL,
    userId INT,
    ipAddress VARCHAR(45),
    userAgent TEXT,
    referrer VARCHAR(500),
    viewedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (jobId) REFERENCES Jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE SET NULL,
    
    INDEX idx_job (jobId),
    INDEX idx_user (userId),
    INDEX idx_viewed (viewedAt),
    INDEX idx_ip (ipAddress)
);
```

### 7. Notifications Table
```sql
CREATE TABLE Notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NOT NULL,
    type ENUM('application_status', 'new_job', 'message', 'system') NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSON,
    isRead BOOLEAN DEFAULT FALSE,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    readAt DATETIME,
    
    FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
    
    INDEX idx_user (userId),
    INDEX idx_type (type),
    INDEX idx_read (isRead),
    INDEX idx_created (createdAt)
);
```

### 8. Saved Jobs Table
```sql
CREATE TABLE SavedJobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NOT NULL,
    jobId INT NOT NULL,
    savedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (jobId) REFERENCES Jobs(id) ON DELETE CASCADE,
    
    UNIQUE KEY unique_user_saved_job (userId, jobId),
    INDEX idx_user (userId),
    INDEX idx_job (jobId),
    INDEX idx_saved (savedAt)
);
```

### 9. Job Reports Table (for flagging inappropriate content)
```sql
CREATE TABLE JobReports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jobId INT NOT NULL,
    reporterId INT NOT NULL,
    reason ENUM('spam', 'inappropriate', 'fake', 'duplicate', 'other') NOT NULL,
    description TEXT,
    status ENUM('pending', 'reviewed', 'resolved') DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewedAt DATETIME,
    reviewedBy INT,
    
    FOREIGN KEY (jobId) REFERENCES Jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (reporterId) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewedBy) REFERENCES Users(id) ON DELETE SET NULL,
    
    INDEX idx_job (jobId),
    INDEX idx_reporter (reporterId),
    INDEX idx_status (status),
    INDEX idx_created (createdAt)
);
```

### 10. Email Verification Table
```sql
CREATE TABLE EmailVerifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    isUsed BOOLEAN DEFAULT FALSE,
    expiresAt DATETIME NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
    
    INDEX idx_user (userId),
    INDEX idx_token (token),
    INDEX idx_email (email),
    INDEX idx_expires (expiresAt)
);
```

### 11. Password Resets Table
```sql
CREATE TABLE PasswordResets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    token VARCHAR(255) NOT NULL,
    isUsed BOOLEAN DEFAULT FALSE,
    expiresAt DATETIME NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_email (email),
    INDEX idx_token (token),
    INDEX idx_expires (expiresAt)
);
```

### 12. System Settings Table
```sql
CREATE TABLE SystemSettings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    settingKey VARCHAR(100) UNIQUE NOT NULL,
    settingValue TEXT,
    description TEXT,
    type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    isPublic BOOLEAN DEFAULT FALSE,
    updatedBy INT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (updatedBy) REFERENCES Users(id) ON DELETE SET NULL,
    
    INDEX idx_key (settingKey),
    INDEX idx_public (isPublic)
);
```

## Sample Data Insertion

### Insert Admin User
```sql
INSERT INTO Users (firstName, lastName, email, password, role, isVerified, isActive) 
VALUES (
    'Admin', 
    'User', 
    'admin@jobportal.com', 
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewMhyWBbmFNe9.C2', -- password: admin123
    'admin', 
    TRUE, 
    TRUE
);
```

### Insert Sample Company
```sql
INSERT INTO Companies (name, description, website, industry, size, location, isVerified) 
VALUES (
    'TechCorp Solutions', 
    'Leading technology company specializing in innovative software solutions', 
    'https://techcorp.com', 
    'Technology', 
    'large', 
    'San Francisco, CA', 
    TRUE
);
```

### Insert Sample Job
```sql
INSERT INTO Jobs (
    title, 
    description, 
    requirements, 
    location, 
    salary, 
    type, 
    category, 
    experienceLevel, 
    skillsRequired, 
    status, 
    userId, 
    companyId
) VALUES (
    'Senior Software Engineer',
    'We are looking for a Senior Software Engineer to join our dynamic team. You will be responsible for designing and developing scalable web applications.',
    'Bachelor\'s degree in Computer Science or related field. 5+ years of experience in software development. Strong knowledge of JavaScript, React, Node.js.',
    'San Francisco, CA',
    '$120,000 - $150,000',
    'full-time',
    'technology',
    'senior',
    '["JavaScript", "React", "Node.js", "PostgreSQL", "AWS"]',
    'active',
    1,
    1
);
```

## Database Indexes and Performance

### Additional Indexes for Performance
```sql
-- Composite indexes for common queries
CREATE INDEX idx_jobs_search ON Jobs (status, category, type, experienceLevel);
CREATE INDEX idx_applications_user_status ON Applications (userId, status);
CREATE INDEX idx_jobs_location_salary ON Jobs (location, salary);
CREATE INDEX idx_users_role_active ON Users (role, isActive);

-- Indexes for date range queries
CREATE INDEX idx_jobs_created_status ON Jobs (createdAt, status);
CREATE INDEX idx_applications_created_status ON Applications (createdAt, status);
```

## Database Triggers

### Update Application Count Trigger
```sql
DELIMITER $$
CREATE TRIGGER update_job_application_count
    AFTER INSERT ON Applications
    FOR EACH ROW
BEGIN
    UPDATE Jobs 
    SET applicationsCount = (
        SELECT COUNT(*) 
        FROM Applications 
        WHERE jobId = NEW.jobId
    )
    WHERE id = NEW.jobId;
END$$
DELIMITER ;
```

### Update Job View Count Trigger
```sql
DELIMITER $$
CREATE TRIGGER update_job_view_count
    AFTER INSERT ON JobViews
    FOR EACH ROW
BEGIN
    UPDATE Jobs 
    SET viewCount = (
        SELECT COUNT(*) 
        FROM JobViews 
        WHERE jobId = NEW.jobId
    )
    WHERE id = NEW.jobId;
END$$
DELIMITER ;
```

## Database Views

### Active Jobs View
```sql
CREATE VIEW ActiveJobs AS
SELECT 
    j.*,
    c.name as companyName,
    c.logo as companyLogo,
    u.firstName as recruiterFirstName,
    u.lastName as recruiterLastName
FROM Jobs j
LEFT JOIN Companies c ON j.companyId = c.id
LEFT JOIN Users u ON j.userId = u.id
WHERE j.status = 'active'
AND (j.applicationDeadline IS NULL OR j.applicationDeadline >= CURDATE());
```

### User Statistics View
```sql
CREATE VIEW UserStatistics AS
SELECT 
    u.id,
    u.firstName,
    u.lastName,
    u.email,
    u.role,
    COUNT(DISTINCT j.id) as jobsPosted,
    COUNT(DISTINCT a.id) as applicationsSubmitted,
    u.createdAt
FROM Users u
LEFT JOIN Jobs j ON u.id = j.userId
LEFT JOIN Applications a ON u.id = a.userId
GROUP BY u.id;
```

## Stored Procedures

### Get Job Recommendations
```sql
DELIMITER $$
CREATE PROCEDURE GetJobRecommendations(IN user_id INT, IN limit_count INT)
BEGIN
    DECLARE user_skills JSON;
    DECLARE user_experience VARCHAR(50);
    
    SELECT skills, experience INTO user_skills, user_experience
    FROM Users WHERE id = user_id;
    
    SELECT DISTINCT j.*, 
           c.name as companyName,
           c.logo as companyLogo,
           CASE 
               WHEN JSON_OVERLAPS(j.skillsRequired, user_skills) THEN 2
               ELSE 1
           END as relevanceScore
    FROM Jobs j
    LEFT JOIN Companies c ON j.companyId = c.id
    WHERE j.status = 'active'
    AND j.id NOT IN (
        SELECT jobId FROM Applications WHERE userId = user_id
    )
    ORDER BY relevanceScore DESC, j.createdAt DESC
    LIMIT limit_count;
END$$
DELIMITER ;
```

## Database Maintenance

### Cleanup Old Sessions
```sql
-- Remove expired sessions
DELETE FROM UserSessions WHERE expiresAt < NOW();
```

### Cleanup Old Job Views
```sql
-- Remove job views older than 1 year
DELETE FROM JobViews WHERE viewedAt < DATE_SUB(NOW(), INTERVAL 1 YEAR);
```

### Archive Old Jobs
```sql
-- Create archived jobs table
CREATE TABLE ArchivedJobs LIKE Jobs;

-- Move old closed jobs to archive
INSERT INTO ArchivedJobs SELECT * FROM Jobs 
WHERE status = 'closed' AND updatedAt < DATE_SUB(NOW(), INTERVAL 6 MONTH);

DELETE FROM Jobs 
WHERE status = 'closed' AND updatedAt < DATE_SUB(NOW(), INTERVAL 6 MONTH);
```

## Security Considerations

1. **Password Hashing**: All passwords are hashed using bcrypt with salt rounds of 12
2. **SQL Injection Prevention**: All queries use parameterized statements
3. **Data Validation**: Input validation at application and database level
4. **Access Control**: Role-based access control with proper foreign key constraints
5. **Session Management**: Secure session handling with expiration
6. **Data Encryption**: Sensitive data should be encrypted at rest

## Backup Strategy

```sql
-- Daily backup command
mysqldump --user=username --password --host=localhost --routines --triggers job_portal > job_portal_backup_$(date +%Y%m%d).sql

-- Restore command
mysql --user=username --password --host=localhost job_portal < job_portal_backup_20231214.sql
```

This database schema provides a robust foundation for the job portal application with proper relationships, indexes, and security measures.