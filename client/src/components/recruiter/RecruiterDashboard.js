import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { recruiterAPI } from '../../utils/api';
import { formatDate, formatCurrency } from '../../utils/helpers';
import LoadingSpinner from '../common/LoadingSpinner';

const RecruiterDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalApplications: 0,
    newApplications: 0,
    shortlistedCandidates: 0,
    hiredCandidates: 0,
    averageApplicationsPerJob: 0,
    jobsThisMonth: 0
  });
  const [recentJobs, setRecentJobs] = useState([]);
  const [recentApplications, setRecentApplications] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch raw axios responses
      const [statsRes, jobsRes, appsRes] = await Promise.all([
        recruiterAPI.getDashboardStats(),
        recruiterAPI.getRecentJobs({ limit: 5 }),
        recruiterAPI.getRecentApplications({ limit: 5 })
      ]);
      // Extract API payloads
      const statsData = statsRes.data;
      const jobsData = jobsRes.data;
      const appsData = appsRes.data;
      // Update stats if successful
      if (statsData.success && statsData.data) {
        // Merge overview into default stats to preserve missing keys
        const overview = statsData.data.overview || statsData.data;
        setStats(prev => ({ ...prev, ...overview }));
      }
      // Update recent jobs
      if (jobsData.success && jobsData.data) {
        // backend: data.jobs
        const jobs = jobsData.data.jobs || [];
        setRecentJobs(jobs.slice(0,5));
      } else if (Array.isArray(jobsData)) {
        setRecentJobs(jobsData.slice(0,5));
      }
      // Update recent applications
      if (appsData.success && appsData.data) {
        const apps = appsData.data.applications || [];
        setRecentApplications(apps.slice(0,5));
      } else if (Array.isArray(appsData)) {
        setRecentApplications(appsData.slice(0,5));
      }

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getJobStatusBadge = (status) => {
    const statusConfig = {
      active: { class: 'success', icon: 'check-circle', text: 'Active' },
      draft: { class: 'secondary', icon: 'edit', text: 'Draft' },
      closed: { class: 'danger', icon: 'times-circle', text: 'Closed' },
      paused: { class: 'warning', icon: 'pause-circle', text: 'Paused' }
    };

    const config = statusConfig[status] || statusConfig.active;
    
    return (
      <span className={`badge badge-${config.class}`}>
        <i className={`fas fa-${config.icon}`}></i>
        {config.text}
      </span>
    );
  };

  const getApplicationStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'warning', icon: 'clock', text: 'Pending' },
      reviewed: { class: 'info', icon: 'eye', text: 'Reviewed' },
      shortlisted: { class: 'primary', icon: 'star', text: 'Shortlisted' },
      rejected: { class: 'danger', icon: 'times', text: 'Rejected' },
      hired: { class: 'success', icon: 'check-circle', text: 'Hired' }
    };

    const config = statusConfig[status] || statusConfig.pending;
    
    return (
      <span className={`badge badge-${config.class}`}>
        <i className={`fas fa-${config.icon}`}></i>
        {config.text}
      </span>
    );
  };

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <div className="recruiter-dashboard">
      <div className="container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-content">
            <h1>Recruiter Dashboard</h1>
            <p>Welcome back, {user?.firstName}! Manage your job postings and track applications.</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-primary" onClick={() => navigate('/recruiter/jobs/new')}>
              <i className="fas fa-plus"></i>
              Post New Job
            </button>
            <button 
              onClick={fetchDashboardData}
              className="btn btn-outline-primary"
              disabled={loading}
            >
              <i className="fas fa-sync-alt"></i>
              Refresh
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="alert alert-error">
            <i className="fas fa-exclamation-triangle"></i>
            <span>{error}</span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card primary">
            <div className="stat-icon">
              <i className="fas fa-briefcase"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.totalJobs}</div>
              <div className="stat-label">Total Jobs Posted</div>
              <div className="stat-change positive">
                <i className="fas fa-arrow-up"></i>
                +{stats.jobsThisMonth} this month
              </div>
            </div>
          </div>

          <div className="stat-card success">
            <div className="stat-icon">
              <i className="fas fa-play-circle"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.activeJobs}</div>
              <div className="stat-label">Active Jobs</div>
              <div className="stat-change">
                <i className="fas fa-chart-line"></i>
                {stats.totalJobs > 0 ? ((stats.activeJobs / stats.totalJobs) * 100).toFixed(1) : 0}% of total
              </div>
            </div>
          </div>

          <div className="stat-card info">
            <div className="stat-icon">
              <i className="fas fa-file-alt"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.totalApplications}</div>
              <div className="stat-label">Total Applications</div>
              <div className="stat-change positive">
                <i className="fas fa-arrow-up"></i>
                +{stats.newApplications} new
              </div>
            </div>
          </div>

          <div className="stat-card warning">
            <div className="stat-icon">
              <i className="fas fa-user-check"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.hiredCandidates}</div>
              <div className="stat-label">Hired Candidates</div>
              <div className="stat-change">
                <i className="fas fa-star"></i>
                {stats.shortlistedCandidates} shortlisted
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Stats */}
        <div className="secondary-stats">
          <div className="stat-item">
            <span className="stat-label">Average Applications per Job</span>
            <span className="stat-value">{(stats.averageApplicationsPerJob ?? 0).toFixed(1)}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Success Rate</span>
            <span className="stat-value">
              {stats.totalApplications > 0 ? ((stats.hiredCandidates / stats.totalApplications) * 100).toFixed(1) : 0}%
            </span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Response Rate</span>
            <span className="stat-value">92.5%</span>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="dashboard-content">
          <div className="dashboard-row">
            {/* Recent Jobs */}
            <div className="dashboard-section">
              <div className="section-header">
                <h2>
                  <i className="fas fa-briefcase"></i>
                  Recent Job Postings
                </h2>
                <div className="section-actions">
                  <button className="btn btn-sm btn-outline-primary" onClick={() => navigate('/recruiter/jobs')}>
                    View All Jobs
                  </button>
                </div>
              </div>

              <div className="jobs-list">
                {recentJobs.length === 0 ? (
                  <div className="empty-state">
                    <i className="fas fa-briefcase"></i>
                    <p>No job postings found</p>
                    <button className="btn btn-primary" onClick={() => navigate('/recruiter/jobs/new')}>
                      <i className="fas fa-plus"></i>
                      Post Your First Job
                    </button>
                  </div>
                ) : (
                  recentJobs.map((job) => (
                    <div key={job.id} className="job-item">
                      <div className="job-header">
                        <h3>{job.title}</h3>
                        {getJobStatusBadge(job.status)}
                      </div>
                      <div className="job-meta">
                        <span className="job-location">
                          <i className="fas fa-map-marker-alt"></i>
                          {job.location}
                        </span>
                        <span className="job-type">
                          <i className="fas fa-clock"></i>
                          {job.type}
                        </span>
                        <span className="job-salary">
                          <i className="fas fa-dollar-sign"></i>
                          {formatCurrency(job.salaryMin)} - {formatCurrency(job.salaryMax)}
                        </span>
                      </div>
                      <div className="job-stats">
                        <div className="stat">
                          <span className="stat-number">{job.applicationCount || 0}</span>
                          <span className="stat-label">Applications</span>
                        </div>
                        <div className="stat">
                          <span className="stat-number">{job.viewCount || 0}</span>
                          <span className="stat-label">Views</span>
                        </div>
                      </div>
                      <div className="job-actions">
                        <button className="btn btn-sm btn-outline-primary" onClick={() => navigate(`/recruiter/jobs/${job.id}`)}>
                          <i className="fas fa-eye"></i>
                          View
                        </button>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => navigate('/recruiter/jobs')}>
                          <i className="fas fa-edit"></i>
                          Edit
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Applications */}
            <div className="dashboard-section">
              <div className="section-header">
                <h2>
                  <i className="fas fa-file-alt"></i>
                  Recent Applications
                </h2>
                <div className="section-actions">
                  <button className="btn btn-sm btn-outline-primary" onClick={() => navigate('/recruiter/applications')}>
                    View All Applications
                  </button>
                </div>
              </div>

              <div className="applications-list">
                {recentApplications.length === 0 ? (
                  <div className="empty-state">
                    <i className="fas fa-file-alt"></i>
                    <p>No applications found</p>
                  </div>
                ) : (
                  recentApplications.map((application) => (
                    <div key={application.id} className="application-item">
                      <div className="applicant-info">
                        <div className="applicant-avatar">
                          {application.applicant.profilePicture ? (
                            <img src={application.applicant.profilePicture} alt={application.applicant.firstName} />
                          ) : (
                            <div className="avatar-placeholder">
                              {application.applicant.firstName.charAt(0)}{application.applicant.lastName.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="applicant-details">
                          <h4>{application.applicant.firstName} {application.applicant.lastName}</h4>
                          <p>Applied for: {application.job.title}</p>
                          <span className="application-date">
                            <i className="fas fa-calendar"></i>
                            {formatDate(application.createdAt)}
                          </span>
                        </div>
                      </div>
                      <div className="application-status">
                        {getApplicationStatusBadge(application.status)}
                      </div>
                      <div className="application-actions">
                        <button className="btn btn-sm btn-outline-primary" onClick={() => navigate(`/recruiter/applications`)}>
                          <i className="fas fa-eye"></i>
                          View Profile
                        </button>
                        <button className="btn btn-sm btn-outline-success" onClick={() => navigate('/recruiter/applications')}>
                          <i className="fas fa-check"></i>
                          Review
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>
                <i className="fas fa-bolt"></i>
                Quick Actions
              </h2>
            </div>

            <div className="quick-actions-grid">
              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-plus-circle"></i>
                </div>
                <div className="action-content">
                  <h3>Post a New Job</h3>
                  <p>Create and publish a new job posting</p>
                  <button className="btn btn-primary" onClick={() => navigate('/recruiter/jobs/new')}>
                    <i className="fas fa-arrow-right"></i>
                    Get Started
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-search"></i>
                </div>
                <div className="action-content">
                  <h3>Search Candidates</h3>
                  <p>Browse and search for potential candidates</p>
                  <button className="btn btn-primary" onClick={() => navigate('/recruiter/applications')}>
                    <i className="fas fa-arrow-right"></i>
                    Search Now
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-chart-line"></i>
                </div>
                <div className="action-content">
                  <h3>View Analytics</h3>
                  <p>Analyze your job posting performance</p>
                  <button className="btn btn-primary" onClick={() => navigate('/recruiter/dashboard')}>
                    <i className="fas fa-arrow-right"></i>
                    View Reports
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-building"></i>
                </div>
                <div className="action-content">
                  <h3>Company Profile</h3>
                  <p>Update your company information</p>
                  <button className="btn btn-primary" onClick={() => navigate('/recruiter/dashboard')}>
                    <i className="fas fa-arrow-right"></i>
                    Edit Profile
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>
                <i className="fas fa-chart-bar"></i>
                Performance Overview
              </h2>
            </div>

            <div className="performance-metrics">
              <div className="metric-card">
                <div className="metric-header">
                  <h4>Job Views</h4>
                  <i className="fas fa-eye"></i>
                </div>
                <div className="metric-value">2,345</div>
                <div className="metric-change positive">
                  <i className="fas fa-arrow-up"></i>
                  +12% from last month
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <h4>Application Rate</h4>
                  <i className="fas fa-percentage"></i>
                </div>
                <div className="metric-value">18.5%</div>
                <div className="metric-change positive">
                  <i className="fas fa-arrow-up"></i>
                  +2.3% from last month
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <h4>Time to Fill</h4>
                  <i className="fas fa-clock"></i>
                </div>
                <div className="metric-value">14 days</div>
                <div className="metric-change negative">
                  <i className="fas fa-arrow-down"></i>
                  -3 days improvement
                </div>
              </div>

              <div className="metric-card">
                <div className="metric-header">
                  <h4>Quality Score</h4>
                  <i className="fas fa-star"></i>
                </div>
                <div className="metric-value">4.7/5</div>
                <div className="metric-change positive">
                  <i className="fas fa-arrow-up"></i>
                  +0.2 from last month
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecruiterDashboard;