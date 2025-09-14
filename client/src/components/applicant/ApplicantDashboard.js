import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { applicantAPI } from '../../utils/api';
import { formatDate, formatCurrency, JOB_TYPES, EXPERIENCE_LEVELS } from '../../utils/helpers';
import LoadingSpinner from '../common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

const ApplicantDashboard = () => {
  const { user } = useAuth();
  const { success: toastSuccess, error: toastError, info: toastInfo } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalApplications: 0,
    profileCompletion: 0,
    totalJobs: 0,
    applicationsPending: 0,
    applicationsShortlisted: 0,
    applicationsHired: 0,
    applicationsRejected: 0
  });
  const [recentJobs, setRecentJobs] = useState([]);
  const [recentApplications, setRecentApplications] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [savingJobIds, setSavingJobIds] = useState(new Set());
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Try to fetch stats first, if it fails, provide fallback data
      try {
        const statsResponse = await applicantAPI.getDashboardStats();
        if (statsResponse.data?.success !== false) {
          const rawStats = statsResponse.data?.data || statsResponse.data || {};
          
          // Process applicationsByStatus array into individual counts
          const statusCounts = {
            applicationsPending: 0,
            applicationsShortlisted: 0,
            applicationsHired: 0,
            applicationsRejected: 0
          };
          
          if (rawStats.applicationsByStatus && Array.isArray(rawStats.applicationsByStatus)) {
            rawStats.applicationsByStatus.forEach(item => {
              switch (item.status) {
                case 'pending':
                  statusCounts.applicationsPending = item.count;
                  break;
                case 'shortlisted':
                  statusCounts.applicationsShortlisted = item.count;
                  break;
                case 'hired':
                  statusCounts.applicationsHired = item.count;
                  break;
                case 'rejected':
                  statusCounts.applicationsRejected = item.count;
                  break;
              }
            });
          }
          
          // Fallback compute profile completion if missing
          let profileCompletion = rawStats.profileCompletion || 0;
          if (!profileCompletion && user) {
            const fields = ['firstName','lastName','email','phone','location','bio','experience','education','skills'];
            const completed = fields.filter(f => !!user[f] && (Array.isArray(user[f]) ? user[f].length : true));
            profileCompletion = Math.round((completed.length / fields.length) * 100);
          }
          setStats(prev => ({
            ...prev,
            totalApplications: rawStats.totalApplications || 0,
            profileCompletion,
            totalJobs: rawStats.totalJobs || 0,
            ...statusCounts
          }));
        }
      } catch (statsError) {
        console.warn('Stats API not available, using fallback');
        setStats({
          totalApplications: 0,
          profileCompletion: user ? 50 : 0,
          totalJobs: 0,
          applicationsPending: 0,
          applicationsShortlisted: 0,
          applicationsHired: 0,
          applicationsRejected: 0
        });
      }

      // Try to fetch other data with fallbacks
      try {
        const jobsResponse = await applicantAPI.getRecentJobs();
        if (jobsResponse.data?.success !== false) {
          setRecentJobs(jobsResponse.data?.data || jobsResponse.data || []);
        }
      } catch (jobsError) {
        console.warn('Recent jobs API not available');
        setRecentJobs([]);
      }

      try {
        const applicationsResponse = await applicantAPI.getApplications({ limit: 5 });
        if (applicationsResponse.data?.success !== false) {
          setRecentApplications(applicationsResponse.data?.data?.applications || applicationsResponse.data?.applications || []);
        }
      } catch (appsError) {
        console.warn('Applications API not available');
        setRecentApplications([]);
      }

      try {
        const recommendedResponse = await applicantAPI.getRecommendedJobs({ limit: 4 });
        if (recommendedResponse.data?.success !== false) {
          setRecommendedJobs(recommendedResponse.data?.data || recommendedResponse.data || []);
        }
      } catch (recError) {
        console.warn('Recommended jobs API not available');
        setRecommendedJobs([]);
      }

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Some dashboard data may not be available. Please try refreshing the page.');
    } finally {
      setLoading(false);
    }
  };

  const getApplicationStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'warning', icon: 'clock', text: 'Pending' },
      reviewed: { class: 'info', icon: 'eye', text: 'Reviewed' },
      shortlisted: { class: 'primary', icon: 'star', text: 'Shortlisted' },
      interview: { class: 'info', icon: 'users', text: 'Interview' },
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

  // Removed saveJob functionality (API not implemented on backend). Placeholder to prevent errors.
  const handleSaveJob = async () => {
    console.warn('saveJob feature not implemented on backend yet');
  };

  const handleApplyJob = async (jobId) => {
    try {
      // The backend expects an application payload including jobId
      const response = await applicantAPI.applyForJob({ jobId });
      if (response.data?.success) {
        toastSuccess('Application submitted');
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Error applying for job:', err);
      toastError(err.response?.data?.message || 'Failed to apply');
    }
  };

  const toggleSaveJob = async (job) => {
    if (savingJobIds.has(job.id)) return; // prevent duplicate clicks
    setSavingJobIds(prev => new Set(prev).add(job.id));
    try {
      if (job.isSaved) {
        await applicantAPI.unsaveJob(job.id);
        toastInfo('Job removed from saved');
      } else {
        await applicantAPI.saveJob(job.id);
        toastSuccess('Job saved');
      }
      // Update local state
      setRecommendedJobs(prev => prev.map(j => j.id === job.id ? { ...j, isSaved: !job.isSaved } : j));
    } catch (e) {
      toastError('Failed to update saved job');
    } finally {
      setSavingJobIds(prev => { const n = new Set(prev); n.delete(job.id); return n; });
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <div className="applicant-dashboard">
      <div className="container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-content">
            <h1>Welcome back, {user?.firstName}!</h1>
            <p>Find your dream job and track your application progress.</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-primary" onClick={() => navigate('/jobs')}>
              <i className="fas fa-search"></i>
              Browse Jobs
            </button>
            <button 
              onClick={() => { toastInfo('Refreshing...'); fetchDashboardData(); }}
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
              <i className="fas fa-file-alt"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.totalApplications}</div>
              <div className="stat-label">Jobs Applied</div>
              <div className="stat-change">
                <i className="fas fa-clock"></i>
                {stats.applicationsPending} pending
              </div>
            </div>
          </div>

          <div className="stat-card success">
            <div className="stat-icon">
              <i className="fas fa-chart-line"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.profileCompletion}%</div>
              <div className="stat-label">Profile Complete</div>
              <div className="stat-change">
                <i className="fas fa-user"></i>
                Keep improving
              </div>
            </div>
          </div>

          <div className="stat-card info">
            <div className="stat-icon">
              <i className="fas fa-users"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.applicationsShortlisted}</div>
              <div className="stat-label">Shortlisted</div>
              <div className="stat-change positive">
                <i className="fas fa-star"></i>
                Great progress!
              </div>
            </div>
          </div>

          <div className="stat-card warning">
            <div className="stat-icon">
              <i className="fas fa-briefcase"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.totalJobs}</div>
              <div className="stat-label">Available Jobs</div>
              <div className="stat-change positive">
                <i className="fas fa-arrow-up"></i>
                Browse now
              </div>
            </div>
          </div>
        </div>

        {/* Application Status Breakdown */}
        <div className="application-status-bar">
          <div className="status-item">
            <div className="status-count">{stats.applicationsPending}</div>
            <div className="status-label">Pending</div>
            <div className="status-bar">
              <div 
                className="status-fill pending" 
                style={{ width: `${stats.totalApplications > 0 ? (stats.applicationsPending / stats.totalApplications) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
          <div className="status-item">
            <div className="status-count">{stats.applicationsShortlisted}</div>
            <div className="status-label">Shortlisted</div>
            <div className="status-bar">
              <div 
                className="status-fill shortlisted" 
                style={{ width: `${stats.totalApplications > 0 ? (stats.applicationsShortlisted / stats.totalApplications) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
          <div className="status-item">
            <div className="status-count">{stats.applicationsHired}</div>
            <div className="status-label">Hired</div>
            <div className="status-bar">
              <div 
                className="status-fill hired" 
                style={{ width: `${stats.totalApplications > 0 ? (stats.applicationsHired / stats.totalApplications) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
          <div className="status-item">
            <div className="status-count">{stats.applicationsRejected}</div>
            <div className="status-label">Rejected</div>
            <div className="status-bar">
              <div 
                className="status-fill rejected" 
                style={{ width: `${stats.totalApplications > 0 ? (stats.applicationsRejected / stats.totalApplications) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="dashboard-content">
          <div className="dashboard-row">
            {/* Recent Applications */}
            <div className="dashboard-section">
              <div className="section-header">
                <h2>
                  <i className="fas fa-file-alt"></i>
                  Recent Applications
                </h2>
                <div className="section-actions">
                  <button className="btn btn-sm btn-outline-primary" onClick={() => navigate('/applicant/applications')}>
                    View All Applications
                  </button>
                </div>
              </div>

              <div className="applications-list">
                {recentApplications.length === 0 ? (
                  <div className="empty-state">
                    <i className="fas fa-file-alt"></i>
                    <p>No applications found</p>
                    <button className="btn btn-primary" onClick={() => navigate('/jobs')}>
                      <i className="fas fa-search"></i>
                      Browse Jobs
                    </button>
                  </div>
                ) : (
                  recentApplications.map((application) => (
                    <div key={application.id} className="application-item">
                      <div className="application-header">
                        <h3>{application.job?.title}</h3>
                        {getApplicationStatusBadge(application.status)}
                      </div>
                      <div className="application-company">
                        <i className="fas fa-building"></i>
                        {application.job?.companyName || application.job?.company || 'Company'}
                      </div>
                      <div className="application-meta">
                        <span className="application-location">
                          <i className="fas fa-map-marker-alt"></i>
                          {application.job?.location}
                        </span>
                        <span className="application-date">
                          <i className="fas fa-calendar"></i>
                          Applied {formatDate(application.appliedAt || application.createdAt)}
                        </span>
                      </div>
                      <div className="application-actions">
                        <button className="btn btn-sm btn-outline-primary">
                          <i className="fas fa-eye"></i>
                          View Job
                        </button>
                        <button className="btn btn-sm btn-outline-secondary">
                          <i className="fas fa-edit"></i>
                          Edit Application
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recommended Jobs */}
            <div className="dashboard-section">
              <div className="section-header">
                <h2>
                  <i className="fas fa-star"></i>
                  Recommended for You
                </h2>
                <div className="section-actions">
                  <button className="btn btn-sm btn-outline-primary">
                    More Recommendations
                  </button>
                </div>
              </div>

              <div className="recommended-jobs">
                {recommendedJobs.length === 0 ? (
                  <div className="empty-state">
                    <i className="fas fa-star"></i>
                    <p>Complete your profile to get personalized recommendations</p>
                    <button className="btn btn-primary" onClick={() => navigate('/applicant/profile')}>
                      <i className="fas fa-user-edit"></i>
                      Update Profile
                    </button>
                  </div>
                ) : (
                  recommendedJobs.map((job) => (
                    <div key={job.id} className="job-card">
                      <div className="job-header">
                        <h3>{job.title}</h3>
                        <button
                          onClick={() => toggleSaveJob(job)}
                          className={`save-button ${job.isSaved ? 'saved' : ''}`}
                          disabled={savingJobIds.has(job.id)}
                          aria-label={job.isSaved ? 'Unsave job' : 'Save job'}
                        >
                          <i className={`${job.isSaved ? 'fas' : 'far'} fa-heart`}></i>
                        </button>
                      </div>
                      <div className="job-company">
                        <i className="fas fa-building"></i>
                        {job.companyName || job.company || 'Company'}
                      </div>
                      <div className="job-meta">
                        <span className="job-location">
                          <i className="fas fa-map-marker-alt"></i>
                          {job.location}
                        </span>
                        <span className="job-type">
                          <i className="fas fa-clock"></i>
                          {job.jobType || job.type}
                        </span>
                        <span className="job-salary">
                          <i className="fas fa-dollar-sign"></i>
                          {(job.salaryMin || job.salaryMax) ? `${formatCurrency(job.salaryMin)} - ${formatCurrency(job.salaryMax)}` : 'Salary N/A'}
                        </span>
                      </div>
                      <div className="job-tags">
                        {/* Backend provides skillsRequired as comma-separated string */}
                        {job.skillsRequired && job.skillsRequired.split(',').slice(0,3).map((skill, index) => (
                          <span key={index} className="job-tag">{skill.trim()}</span>
                        ))}
                      </div>
                      <div className="job-posted">
                        <i className="fas fa-clock"></i>
                        Posted {formatDate(job.createdAt)}
                      </div>
                      <div className="job-actions">
                        <button
                          onClick={() => handleApplyJob(job.id)}
                          className="btn btn-primary btn-full"
                          disabled={job.hasApplied}
                        >
                          {job.hasApplied ? (
                            <>
                              <i className="fas fa-check"></i>
                              Applied
                            </>
                          ) : (
                            <>
                              <i className="fas fa-paper-plane"></i>
                              Apply Now
                            </>
                          )}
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
                  <i className="fas fa-search"></i>
                </div>
                <div className="action-content">
                  <h3>Search Jobs</h3>
                  <p>Find jobs that match your skills and preferences</p>
                  <button className="btn btn-primary" onClick={() => navigate('/jobs')}>
                    <i className="fas fa-arrow-right"></i>
                    Start Searching
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-user-edit"></i>
                </div>
                <div className="action-content">
                  <h3>Update Profile</h3>
                  <p>Keep your profile updated to attract recruiters</p>
                  <button className="btn btn-primary" onClick={() => navigate('/applicant/profile')}>
                    <i className="fas fa-arrow-right"></i>
                    Edit Profile
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-file-upload"></i>
                </div>
                <div className="action-content">
                  <h3>Upload Resume</h3>
                  <p>Upload your latest resume for better job matches</p>
                  <button className="btn btn-primary" onClick={() => navigate('/applicant/profile')}>
                    <i className="fas fa-arrow-right"></i>
                    Upload Now
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-chart-line"></i>
                </div>
                <div className="action-content">
                  <h3>Profile Analytics</h3>
                  <p>See how your profile performs with recruiters</p>
                  <button className="btn btn-primary" onClick={() => navigate('/applicant/profile')}>
                    <i className="fas fa-arrow-right"></i>
                    View Analytics
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Completion */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>
                <i className="fas fa-user-circle"></i>
                Profile Completion
              </h2>
            </div>

            <div className="profile-completion">
              <div className="completion-header">
                <div className="completion-progress">
                  <div className="progress-circle">
                    <svg className="progress-ring" width="60" height="60">
                      <circle
                        className="progress-ring-circle"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="transparent"
                        r="26"
                        cx="30"
                        cy="30"
                        style={{
                          strokeDasharray: `${2 * Math.PI * 26}`,
                          strokeDashoffset: `${2 * Math.PI * 26 * (1 - 0.75)}`
                        }}
                      />
                    </svg>
                    <span className="progress-text">75%</span>
                  </div>
                </div>
                <div className="completion-info">
                  <h3>Your profile is 75% complete</h3>
                  <p>Complete your profile to get better job recommendations</p>
                </div>
              </div>

              <div className="completion-tasks">
                <div className="task-item completed">
                  <i className="fas fa-check-circle"></i>
                  <span>Basic information added</span>
                </div>
                <div className="task-item completed">
                  <i className="fas fa-check-circle"></i>
                  <span>Contact details added</span>
                </div>
                <div className="task-item completed">
                  <i className="fas fa-check-circle"></i>
                  <span>Work experience added</span>
                </div>
                <div className="task-item">
                  <i className="fas fa-circle"></i>
                  <span>Upload profile picture</span>
                </div>
                <div className="task-item">
                  <i className="fas fa-circle"></i>
                  <span>Add skills and certifications</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplicantDashboard;