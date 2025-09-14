import axios from 'axios';

// Create axios instance
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Log request in development
    if (import.meta.env.DEV) {
      console.log(`🔄 ${config.method?.toUpperCase()} ${config.url}`, config.data);
    }

    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Log response in development
    if (import.meta.env.DEV) {
      console.log(`✅ ${response.config.method?.toUpperCase()} ${response.config.url}`, response.data);
    }

    return response;
  },
  (error) => {
    // Log error in development
    if (import.meta.env.DEV) {
      console.error(`❌ ${error.config?.method?.toUpperCase()} ${error.config?.url}`, error.response?.data);
    }

    // Handle specific error cases
    if (error.response?.status === 401) {
      // Unauthorized - redirect to login
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// Auth API functions
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
  changePassword: (passwordData) => api.put('/auth/change-password', passwordData),
  verifyToken: () => api.post('/auth/verify-token')
};

// Job API functions
export const jobAPI = {
  getAllJobs: (params) => api.get('/applicant/jobs', { params }),
  getJob: (id) => api.get(`/applicant/jobs/${id}`),
  createJob: (jobData) => api.post('/recruiter/jobs', jobData),
  updateJob: (id, jobData) => api.put(`/recruiter/jobs/${id}`, jobData),
  deleteJob: (id) => api.delete(`/recruiter/jobs/${id}`),
  getRecruiterJobs: (params) => api.get('/recruiter/jobs', { params }),
  getRecruiterJob: (id) => api.get(`/recruiter/jobs/${id}`)
};

// Application API functions
export const applicationAPI = {
  applyForJob: (applicationData) => {
    const formData = new FormData();
    
    // Append all fields to FormData
    Object.keys(applicationData).forEach(key => {
      if (applicationData[key] !== undefined && applicationData[key] !== null) {
        formData.append(key, applicationData[key]);
      }
    });

    return api.post('/applicant/applications', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },
  getApplications: (params) => api.get('/applicant/applications', { params }),
  getApplication: (id) => api.get(`/applicant/applications/${id}`),
  updateApplication: (id, applicationData) => {
    const formData = new FormData();
    
    Object.keys(applicationData).forEach(key => {
      if (applicationData[key] !== undefined && applicationData[key] !== null) {
        formData.append(key, applicationData[key]);
      }
    });

    return api.put(`/applicant/applications/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
  },
  withdrawApplication: (id) => api.delete(`/applicant/applications/${id}`),
  getRecruiterApplications: (params) => api.get('/recruiter/applications', { params }),
  updateApplicationStatus: (id, statusData) => api.put(`/recruiter/applications/${id}/status`, statusData),
  scheduleInterview: (id, interviewData) => api.put(`/recruiter/applications/${id}/interview`, interviewData)
};

// Admin API functions
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, statusData) => api.put(`/admin/users/${id}/status`, statusData),
  getJobs: (params) => api.get('/admin/jobs', { params }),
  updateJobStatus: (id, statusData) => api.put(`/admin/jobs/${id}/status`, statusData),
  deleteJob: (id) => api.delete(`/admin/jobs/${id}`),
  getApplications: (params) => api.get('/admin/applications', { params })
};

// Recruiter API functions
export const recruiterAPI = {
  getDashboard: () => api.get('/recruiter/dashboard'),
  // alias for dashboard stats endpoint
  getDashboardStats: () => api.get('/recruiter/dashboard'),
  getJobs: (params) => api.get('/recruiter/jobs', { params }),
  getJob: (id) => api.get(`/recruiter/jobs/${id}`),
  createJob: (jobData) => api.post('/recruiter/jobs', jobData),
  updateJob: (id, jobData) => api.put(`/recruiter/jobs/${id}`, jobData),
  deleteJob: (id) => api.delete(`/recruiter/jobs/${id}`),
  getApplications: (params) => api.get('/recruiter/applications', { params }),
  updateApplicationStatus: (id, statusData) => api.put(`/recruiter/applications/${id}/status`, statusData),
  scheduleInterview: (id, interviewData) => api.put(`/recruiter/applications/${id}/interview`, interviewData),
  // shortcuts for dashboard
  getRecentJobs: (params) => api.get('/recruiter/jobs', { params }),
  getRecentApplications: (params) => api.get('/recruiter/applications', { params })
};

// Applicant API functions
export const applicantAPI = {
  getDashboard: () => api.get('/applicant/dashboard'),
  getDashboardStats: () => api.get('/applicant/dashboard/stats'),
  getJobs: (params) => api.get('/applicant/jobs', { params }),
  getRecentJobs: (params) => api.get('/applicant/jobs/recent', { params }),
  getRecommendedJobs: (params) => api.get('/applicant/jobs/recommended', { params }),
  getJob: (id) => api.get(`/applicant/jobs/${id}`),
  applyForJob: (applicationData) => applicationAPI.applyForJob(applicationData),
  getApplications: (params) => api.get('/applicant/applications', { params }),
  getApplication: (id) => api.get(`/applicant/applications/${id}`),
  updateApplication: (id, applicationData) => applicationAPI.updateApplication(id, applicationData),
  withdrawApplication: (id) => api.delete(`/applicant/applications/${id}`),
  saveJob: (jobId) => api.post(`/applicant/jobs/${jobId}/save`),
  unsaveJob: (jobId) => api.delete(`/applicant/jobs/${jobId}/save`),
  getSavedJobs: () => api.get('/applicant/saved-jobs'),
};

// File upload helper
export const uploadFile = async (file, endpoint) => {
  const formData = new FormData();
  formData.append('file', file);

  return api.post(endpoint, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

// Error handler helper
export const handleAPIError = (error) => {
  if (error.response) {
    // Server responded with error status
    return {
      message: error.response.data?.message || 'An error occurred',
      status: error.response.status,
      data: error.response.data
    };
  } else if (error.request) {
    // Request was made but no response received
    return {
      message: 'Network error - please check your connection',
      status: 0,
      data: null
    };
  } else {
    // Something else happened
    return {
      message: error.message || 'An unexpected error occurred',
      status: 0,
      data: null
    };
  }
};

export default api;