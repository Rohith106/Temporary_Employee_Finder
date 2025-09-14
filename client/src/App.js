import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Header from './components/common/Header';
import Footer from './components/common/Footer';
import LoadingSpinner from './components/common/LoadingSpinner';
import './App.css';
import './component-styles.css';

// Lazy load components for better performance
const Login = lazy(() => import('./components/auth/Login'));
const Register = lazy(() => import('./components/auth/Register'));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const UserManagement = lazy(() => import('./components/admin/UserManagement'));
const RecruiterDashboard = lazy(() => import('./components/recruiter/RecruiterDashboard'));
// Recruiter feature pages
const JobPosting = lazy(() => import('./components/recruiter/JobPosting'));
const JobManagement = lazy(() => import('./components/recruiter/JobManagement'));
const ApplicationReview = lazy(() => import('./components/recruiter/ApplicationReview'));
const ApplicantDashboard = lazy(() => import('./components/applicant/ApplicantDashboard'));
// Applicant feature pages
const ProfileManagement = lazy(() => import('./components/applicant/ProfileManagement'));
const ApplicationHistory = lazy(() => import('./components/applicant/ApplicationHistory'));
const JobSearch = lazy(() => import('./components/applicant/JobSearch'));
const JobDetails = lazy(() => import('./components/applicant/JobDetails'));

// Protected Route component
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Checking authentication..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Public Route component (redirect if already authenticated)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Checking authentication..." />;
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Dashboard Router component
const DashboardRouter = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'recruiter':
      return <RecruiterDashboard />;
    case 'applicant':
      return <ApplicantDashboard />;
    default:
      return <ApplicantDashboard />;
  }
};

// Main App component
const AppContent = () => {
  const { user } = useAuth();

  return (
    <div className="app">
      <Header />
      <main className="main-content">
        <Suspense fallback={<LoadingSpinner message="Loading page..." />}>
          <Routes>
            {/* Public Routes */}
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <Register />
                </PublicRoute>
              }
            />

            {/* Protected Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardRouter />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UserManagement />
                </ProtectedRoute>
              }
            />

            {/* Recruiter Routes */}
            <Route
              path="/recruiter/dashboard"
              element={
                <ProtectedRoute allowedRoles={['recruiter']}>
                  <RecruiterDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/jobs/new"
              element={
                <ProtectedRoute allowedRoles={['recruiter']}>
                  <JobPosting />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/jobs"
              element={
                <ProtectedRoute allowedRoles={['recruiter']}>
                  <JobManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/recruiter/applications"
              element={
                <ProtectedRoute allowedRoles={['recruiter']}>
                  <ApplicationReview />
                </ProtectedRoute>
              }
            />

            {/* Applicant Routes */}
            <Route
              path="/applicant/dashboard"
              element={
                <ProtectedRoute allowedRoles={['applicant']}>
                  <ApplicantDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/applicant/profile"
              element={
                <ProtectedRoute allowedRoles={['applicant']}>
                  <ProfileManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/applicant/applications"
              element={
                <ProtectedRoute allowedRoles={['applicant']}>
                  <ApplicationHistory />
                </ProtectedRoute>
              }
            />

            {/* Public/Protected Mixed Routes */}
            <Route
              path="/jobs"
              element={
                <ProtectedRoute allowedRoles={['applicant','recruiter','admin']}>
                  <JobSearch />
                </ProtectedRoute>
              }
            />
            <Route
              path="/jobs/:jobId"
              element={
                <ProtectedRoute allowedRoles={['applicant','recruiter','admin']}>
                  <JobDetails />
                </ProtectedRoute>
              }
            />

            {/* Fallback Route */}
            <Route
              path="*"
              element={
                user ? (
                  <Navigate to="/" replace />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
};

// Root App component with Router and AuthProvider
const App = () => {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;