# 🚀 Quick Start Guide - Job Portal Application

## ✅ Your Complete Application is Ready!

You now have a **full-stack job portal application** with:

### 🎯 **Features Included:**
- ✅ **User Authentication** (Login/Register with JWT)
- ✅ **Role-based Access** (Admin, Recruiter, Applicant)
- ✅ **Job Management** (Post, Edit, Delete jobs)
- ✅ **Application System** (Apply to jobs, track applications)
- ✅ **File Uploads** (Profile pictures, resumes)
- ✅ **Admin Dashboard** (User management, statistics)
- ✅ **Responsive Design** (Mobile-friendly UI)
- ✅ **Security Features** (Rate limiting, CORS, input validation)

---

## 🛠️ **Setup Instructions:**

### **Step 1: Install Dependencies**
```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### **Step 2: Database Setup**
1. **Create MySQL Database:**
   ```sql
   CREATE DATABASE job_portal;
   ```

2. **Update Environment Variables:**
   - Edit `server/.env` file
   - Update database credentials:
   ```env
   DB_HOST=localhost
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_NAME=job_portal
   ```

### **Step 3: Start Development Servers**
```bash
# Start backend server (Terminal 1)
cd server
npm run dev

# Start frontend server (Terminal 2) 
cd client
npm run dev
```

### **Step 4: Access Your Application**
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/health

---

## 👥 **Default User Roles:**

### **Admin Account:**
- Can manage all users
- View system statistics
- Access admin dashboard

### **Recruiter Account:**
- Post and manage jobs
- View applications
- Manage company profile

### **Applicant Account:**
- Browse and apply to jobs
- Upload resume
- Track application status

---

## 📋 **Available Scripts:**

### **Root Directory:**
- `npm run setup` - Initialize project structure
- `npm run install-all` - Install all dependencies
- `npm run dev` - Start both servers concurrently
- `npm run build` - Build for production

### **Server Directory:**
- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server
- `npm test` - Run tests

### **Client Directory:**
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

---

## 🗂️ **Project Structure:**
```
job-portal/
├── server/                 # Backend (Express.js)
│   ├── config/            # Database configuration
│   ├── models/            # Sequelize models
│   ├── routes/            # API routes
│   ├── middleware/        # Authentication & validation
│   ├── uploads/           # File upload storage
│   └── server.js          # Main server file
├── client/                # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── context/       # React context
│   │   ├── utils/         # Helper functions
│   │   └── styles/        # CSS files
│   └── package.json
└── README.md
```

---

## 🔧 **Troubleshooting:**

### **Database Connection Issues:**
1. Ensure MySQL is running
2. Check credentials in `.env` file
3. Verify database exists

### **Port Conflicts:**
- Backend: Change `PORT` in `.env`
- Frontend: Change `port` in `vite.config.js`

### **File Upload Issues:**
- Check `uploads/` directory permissions
- Verify file size limits in configuration

---

## 🚀 **Production Deployment:**

### **Backend Deployment:**
1. Set `NODE_ENV=production` in `.env`
2. Update CORS origins for production domain
3. Use production database credentials
4. Set secure JWT secret

### **Frontend Deployment:**
1. Update API base URL in `client/src/utils/api.js`
2. Run `npm run build`
3. Deploy `dist/` folder to web server

---

## 📊 **API Endpoints:**

### **Authentication:**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile

### **Jobs:**
- `GET /api/recruiter/jobs` - Get jobs (recruiter)
- `POST /api/recruiter/jobs` - Create job
- `GET /api/applicant/jobs` - Browse jobs (applicant)
- `POST /api/applicant/apply` - Apply to job

### **Admin:**
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/users/:id` - Update user
- `GET /api/admin/stats` - Get statistics

---

## 🎉 **You're All Set!**

Your complete job portal application is ready to use. The application includes:

✅ **Production-ready backend** with security features  
✅ **Modern React frontend** with responsive design  
✅ **Complete user management** system  
✅ **File upload capabilities**  
✅ **Role-based access control**  
✅ **Professional UI/UX design**  

Start the servers and begin using your application immediately!