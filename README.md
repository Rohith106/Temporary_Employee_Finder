# Job Portal - Complete Full-Stack Application

A comprehensive job portal application built with React.js frontend and Express.js backend, featuring role-based access control for administrators, recruiters, and job applicants.

## 🌟 Features

### For Job Seekers (Applicants)
- **User Registration & Authentication** - Secure signup/login with JWT tokens
- **Profile Management** - Complete profile with resume upload
- **Job Search & Filtering** - Advanced search with location, salary, and skill filters
- **Job Applications** - One-click apply with application tracking
- **Dashboard Analytics** - Track application status and profile views
- **Saved Jobs** - Bookmark interesting opportunities
- **Interview Scheduling** - Calendar integration for interviews

### For Recruiters
- **Company Profile Management** - Detailed company information and branding
- **Job Posting** - Rich job descriptions with requirements and benefits
- **Candidate Management** - View applicants, screen resumes, and manage pipeline
- **Application Tracking** - Track candidates through hiring stages
- **Analytics Dashboard** - Job performance metrics and hiring statistics
- **Bulk Actions** - Efficiently manage multiple applications

### For Administrators
- **User Management** - Manage all user accounts and permissions
- **Content Moderation** - Review and approve job postings
- **System Analytics** - Platform-wide statistics and insights
- **User Support** - Handle user inquiries and issues
- **System Configuration** - Manage platform settings and features

## 🛠️ Technology Stack

### Frontend
- **React 18** - Modern React with hooks and context API
- **React Router** - Client-side routing with protected routes
- **Axios** - HTTP client for API communications
- **CSS3** - Custom responsive styling with CSS variables
- **Font Awesome** - Comprehensive icon library

### Backend
- **Node.js** - JavaScript runtime environment
- **Express.js** - Web application framework
- **MySQL** - Relational database management
- **Sequelize ORM** - Database object-relational mapping
- **JWT** - JSON Web Tokens for authentication
- **bcryptjs** - Password hashing and security
- **Multer** - File upload handling
- **CORS** - Cross-origin resource sharing
- **Express Rate Limit** - API rate limiting
- **Helmet** - Security middleware

## 📁 Project Structure

```
job-portal/
├── client/                 # React frontend application
│   ├── public/            # Static files
│   ├── src/
│   │   ├── components/    # React components
│   │   │   ├── admin/     # Admin dashboard components
│   │   │   ├── applicant/ # Job seeker components
│   │   │   ├── auth/      # Authentication components
│   │   │   ├── common/    # Shared components
│   │   │   └── recruiter/ # Recruiter dashboard components
│   │   ├── context/       # React context providers
│   │   ├── utils/         # Utility functions and API
│   │   ├── App.js         # Main application component
│   │   ├── App.css        # Global styles
│   │   └── index.js       # Application entry point
│   ├── package.json       # Frontend dependencies
│   └── vite.config.js     # Vite build configuration
└── server/                # Express backend application
    ├── config/            # Database and app configuration
    ├── middleware/        # Custom middleware functions
    ├── models/           # Sequelize database models
    ├── routes/           # API route handlers
    ├── uploads/          # File upload directory
    ├── server.js         # Server entry point
    └── package.json      # Backend dependencies
```

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v16.0 or higher)
- **MySQL** (v8.0 or higher)
- **npm** or **yarn** package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repository-url>
   cd job-portal
   ```

2. **Install backend dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../client
   npm install
   ```

4. **Configure environment variables**
   
   Create `.env` file in the `server` directory:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=job_portal_db
   DB_PORT=3306

   # JWT Configuration
   JWT_SECRET=your_super_secure_jwt_secret_key_here
   JWT_EXPIRES_IN=24h

   # Server Configuration
   PORT=5000
   NODE_ENV=development

   # CORS Configuration
   CLIENT_URL=http://localhost:3000
   ```

5. **Set up MySQL database**
   ```sql
   CREATE DATABASE job_portal_db;
   ```

6. **Start the backend server**
   ```bash
   cd server
   npm run dev
   ```
   The server will start on `http://localhost:5000`

7. **Start the frontend application**
   ```bash
   cd client
   npm run dev
   ```
   The application will open at `http://localhost:3000`

## 💾 Database Schema

### Users Table
- `id` (Primary Key)
- `firstName`, `lastName`
- `email` (Unique)
- `password` (Hashed)
- `role` (admin, recruiter, applicant)
- `phone`, `profilePicture`
- `companyName`, `companyWebsite` (for recruiters)
- `status` (active, suspended, inactive)
- `emailVerified`, `lastLogin`
- Timestamps

### Jobs Table
- `id` (Primary Key)
- `title`, `description`
- `company`, `location`
- `type` (full-time, part-time, contract, freelance)
- `experience` (entry, mid, senior, executive)
- `salaryMin`, `salaryMax`
- `skills` (JSON array)
- `status` (active, closed, draft)
- `postedBy` (Foreign Key to Users)
- Timestamps

### Applications Table
- `id` (Primary Key)
- `applicantId` (Foreign Key to Users)
- `jobId` (Foreign Key to Jobs)
- `status` (pending, reviewed, shortlisted, rejected, hired)
- `coverLetter`
- `resumePath`
- Timestamps

## 🔐 Authentication & Authorization

### JWT Token Structure
```javascript
{
  "userId": "user_id",
  "email": "user@example.com",
  "role": "applicant|recruiter|admin",
  "iat": timestamp,
  "exp": timestamp
}
```

### Protected Routes
- **Admin Routes**: `/admin/*` - Requires admin role
- **Recruiter Routes**: `/recruiter/*` - Requires recruiter role
- **Applicant Routes**: `/applicant/*` - Requires applicant role
- **Public Routes**: `/login`, `/register` - Accessible to all

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Admin APIs
- `GET /api/admin/dashboard-stats` - Dashboard statistics
- `GET /api/admin/users` - Get all users with filtering
- `PUT /api/admin/users/:id/status` - Update user status
- `DELETE /api/admin/users/:id` - Delete user account

### Recruiter APIs
- `GET /api/recruiter/dashboard-stats` - Recruiter dashboard data
- `POST /api/recruiter/jobs` - Create new job posting
- `GET /api/recruiter/jobs` - Get recruiter's job postings
- `PUT /api/recruiter/jobs/:id` - Update job posting
- `GET /api/recruiter/applications` - Get job applications

### Applicant APIs
- `GET /api/applicant/dashboard-stats` - Applicant dashboard data
- `GET /api/applicant/jobs` - Search and filter jobs
- `POST /api/applicant/applications` - Apply for a job
- `GET /api/applicant/applications` - Get user's applications
- `POST /api/applicant/jobs/:id/save` - Save job for later

## 🎨 UI/UX Features

### Responsive Design
- **Mobile-first approach** with breakpoints at 576px, 768px, and 1024px
- **Flexible grid systems** for optimal layout on all devices
- **Touch-friendly interface** with minimum 44px touch targets

### Accessibility
- **WCAG 2.1 compliant** with proper ARIA labels
- **Keyboard navigation** support throughout the application
- **Screen reader friendly** with semantic HTML structure
- **High contrast mode** support with CSS custom properties

### User Experience
- **Loading states** with beautiful spinners and skeleton screens
- **Error handling** with user-friendly error messages
- **Form validation** with real-time feedback
- **Progressive enhancement** with graceful degradation

## 🔧 Development

### Available Scripts

#### Backend (server/)
```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
npm test          # Run backend tests
```

#### Frontend (client/)
```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run preview   # Preview production build
npm test          # Run frontend tests
```

### Code Quality
- **ESLint** - JavaScript linting with recommended rules
- **Prettier** - Code formatting for consistent style
- **Husky** - Git hooks for pre-commit validation
- **JSDoc** - Comprehensive code documentation

## 🚀 Deployment

### Backend Deployment
1. **Environment Setup**
   ```bash
   NODE_ENV=production
   DB_HOST=your_production_db_host
   JWT_SECRET=your_production_jwt_secret
   ```

2. **Database Migration**
   ```bash
   npm run migrate
   npm run seed:production
   ```

3. **Start Production Server**
   ```bash
   npm start
   ```

### Frontend Deployment
1. **Build for Production**
   ```bash
   npm run build
   ```

2. **Deploy to Static Hosting**
   - Upload `dist/` folder to your hosting provider
   - Configure routing for SPA (Single Page Application)

### Docker Deployment
```dockerfile
# Dockerfile example for backend
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## 📊 Performance Optimization

### Frontend Optimizations
- **Code Splitting** - Lazy loading of route components
- **Bundle Analysis** - Webpack bundle analyzer for optimization
- **Image Optimization** - WebP format with fallbacks
- **CDN Integration** - Static asset delivery optimization

### Backend Optimizations
- **Database Indexing** - Optimized queries with proper indexes
- **Caching Strategy** - Redis integration for session management
- **Rate Limiting** - API protection against abuse
- **Compression** - Gzip compression for responses

## 🔒 Security Features

### Authentication Security
- **Password Hashing** - bcrypt with salt rounds
- **JWT Security** - Secure token generation and validation
- **Session Management** - Automatic token refresh
- **CORS Protection** - Configured cross-origin policies

### Input Validation
- **SQL Injection Prevention** - Parameterized queries with Sequelize
- **XSS Protection** - Input sanitization and output encoding
- **CSRF Protection** - Token-based request validation
- **File Upload Security** - Type and size validation

## 🧪 Testing

### Frontend Testing
```bash
npm test                    # Run all tests
npm run test:coverage      # Run tests with coverage
npm run test:watch         # Run tests in watch mode
```

### Backend Testing
```bash
npm test                   # Run API tests
npm run test:integration   # Run integration tests
npm run test:unit          # Run unit tests
```

## 📈 Monitoring & Analytics

### Application Monitoring
- **Error Tracking** - Centralized error logging
- **Performance Monitoring** - Response time tracking
- **User Analytics** - Behavior tracking and insights
- **Health Checks** - Automated system health monitoring

## 🤝 Contributing

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Commit your changes** (`git commit -m 'Add amazing feature'`)
4. **Push to the branch** (`git push origin feature/amazing-feature`)
5. **Open a Pull Request**

### Development Guidelines
- Follow the existing code style and conventions
- Write comprehensive tests for new features
- Update documentation for any API changes
- Ensure all tests pass before submitting PR

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

## 🙋‍♂️ Support

For support and questions:
- **Email**: support@jobportal.com
- **Documentation**: [Wiki](https://github.com/your-repo/wiki)
- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)

## 🎯 Roadmap

### Upcoming Features
- [ ] **Real-time Notifications** - WebSocket integration
- [ ] **Video Interviews** - Integrated video calling
- [ ] **AI Resume Matching** - Machine learning job matching
- [ ] **Mobile Applications** - React Native apps
- [ ] **Advanced Analytics** - Business intelligence dashboard
- [ ] **API Integration** - Third-party job board connections

---

**Built with ❤️ by [Your Name]**

*A comprehensive solution for modern recruitment needs*