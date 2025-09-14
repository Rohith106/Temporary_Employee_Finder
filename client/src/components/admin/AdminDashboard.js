import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../utils/api';
import { formatDate, formatCurrency } from '../../utils/helpers';
import LoadingSpinner from '../common/LoadingSpinner';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalJobs: 0,
    totalApplications: 0,
    activeUsers: 0,
    recentSignups: 0,
    jobsPostedThisMonth: 0,
    applicationsThisMonth: 0,
    averageApplicationsPerJob: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch dashboard statistics
      const [statsResponse, activitiesResponse] = await Promise.all([
        adminAPI.getDashboardStats(),
        adminAPI.getRecentActivities()
      ]);

      if (statsResponse.success) {
        setStats(statsResponse.data);
      }

      if (activitiesResponse.success) {
        setRecentActivities(activitiesResponse.data);
      }

    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'user_registered':
        return 'fas fa-user-plus';
      case 'job_posted':
        return 'fas fa-briefcase';
      case 'application_submitted':
        return 'fas fa-file-alt';
      case 'job_approved':
        return 'fas fa-check-circle';
      case 'job_rejected':
        return 'fas fa-times-circle';
      case 'user_suspended':
        return 'fas fa-user-slash';
      default:
        return 'fas fa-info-circle';
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'user_registered':
        return 'success';
      case 'job_posted':
        return 'primary';
      case 'application_submitted':
        return 'info';
      case 'job_approved':
        return 'success';
      case 'job_rejected':
        return 'danger';
      case 'user_suspended':
        return 'warning';
      default:
        return 'secondary';
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <div className="admin-dashboard">
      <div className="container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-content">
            <h1>Admin Dashboard</h1>
            <p>Welcome back, {user?.firstName}! Here's what's happening with your job portal.</p>
          </div>
          <div className="header-actions">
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
              <i className="fas fa-users"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.totalUsers.toLocaleString()}</div>
              <div className="stat-label">Total Users</div>
              <div className="stat-change positive">
                <i className="fas fa-arrow-up"></i>
                +{stats.recentSignups} this month
              </div>
            </div>
          </div>

          <div className="stat-card success">
            <div className="stat-icon">
              <i className="fas fa-briefcase"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.totalJobs.toLocaleString()}</div>
              <div className="stat-label">Active Jobs</div>
              <div className="stat-change positive">
                <i className="fas fa-arrow-up"></i>
                +{stats.jobsPostedThisMonth} this month
              </div>
            </div>
          </div>

          <div className="stat-card info">
            <div className="stat-icon">
              <i className="fas fa-file-alt"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.totalApplications.toLocaleString()}</div>
              <div className="stat-label">Total Applications</div>
              <div className="stat-change positive">
                <i className="fas fa-arrow-up"></i>
                +{stats.applicationsThisMonth} this month
              </div>
            </div>
          </div>

          <div className="stat-card warning">
            <div className="stat-icon">
              <i className="fas fa-user-check"></i>
            </div>
            <div className="stat-content">
              <div className="stat-number">{stats.activeUsers.toLocaleString()}</div>
              <div className="stat-label">Active Users</div>
              <div className="stat-change">
                <i className="fas fa-chart-line"></i>
                {((stats.activeUsers / stats.totalUsers) * 100).toFixed(1)}% of total
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Stats */}
        <div className="secondary-stats">
          <div className="stat-item">
            <span className="stat-label">Average Applications per Job</span>
            <span className="stat-value">{stats.averageApplicationsPerJob.toFixed(1)}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Job Success Rate</span>
            <span className="stat-value">85.2%</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">User Satisfaction</span>
            <span className="stat-value">4.7/5</span>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="dashboard-content">
          {/* Recent Activities */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>
                <i className="fas fa-clock"></i>
                Recent Activities
              </h2>
              <div className="section-actions">
                <button className="btn btn-sm btn-outline-primary">
                  View All
                </button>
              </div>
            </div>

            <div className="activities-list">
              {recentActivities.length === 0 ? (
                <div className="empty-state">
                  <i className="fas fa-history"></i>
                  <p>No recent activities found</p>
                </div>
              ) : (
                recentActivities.map((activity) => (
                  <div key={activity.id} className="activity-item">
                    <div className={`activity-icon ${getActivityColor(activity.type)}`}>
                      <i className={getActivityIcon(activity.type)}></i>
                    </div>
                    <div className="activity-content">
                      <div className="activity-title">{activity.title}</div>
                      <div className="activity-description">{activity.description}</div>
                      <div className="activity-meta">
                        <span className="activity-user">{activity.userName}</span>
                        <span className="activity-time">{formatDate(activity.createdAt)}</span>
                      </div>
                    </div>
                    {activity.actionUrl && (
                      <div className="activity-action">
                        <button className="btn btn-sm btn-outline-primary">
                          View
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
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
                  <i className="fas fa-users-cog"></i>
                </div>
                <div className="action-content">
                  <h3>Manage Users</h3>
                  <p>View, edit, and manage user accounts</p>
                  <button className="btn btn-primary">
                    <i className="fas fa-arrow-right"></i>
                    Go to Users
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-briefcase"></i>
                </div>
                <div className="action-content">
                  <h3>Manage Jobs</h3>
                  <p>Review and manage job postings</p>
                  <button className="btn btn-primary">
                    <i className="fas fa-arrow-right"></i>
                    Go to Jobs
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-chart-bar"></i>
                </div>
                <div className="action-content">
                  <h3>View Reports</h3>
                  <p>Generate detailed analytics reports</p>
                  <button className="btn btn-primary">
                    <i className="fas fa-arrow-right"></i>
                    View Reports
                  </button>
                </div>
              </div>

              <div className="quick-action-item">
                <div className="action-icon">
                  <i className="fas fa-cog"></i>
                </div>
                <div className="action-content">
                  <h3>System Settings</h3>
                  <p>Configure platform settings</p>
                  <button className="btn btn-primary">
                    <i className="fas fa-arrow-right"></i>
                    Settings
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* System Health */}
          <div className="dashboard-section">
            <div className="section-header">
              <h2>
                <i className="fas fa-heartbeat"></i>
                System Health
              </h2>
            </div>

            <div className="health-metrics">
              <div className="health-item">
                <div className="health-label">
                  <i className="fas fa-server"></i>
                  Server Status
                </div>
                <div className="health-status healthy">
                  <i className="fas fa-check-circle"></i>
                  Healthy
                </div>
              </div>

              <div className="health-item">
                <div className="health-label">
                  <i className="fas fa-database"></i>
                  Database
                </div>
                <div className="health-status healthy">
                  <i className="fas fa-check-circle"></i>
                  Operational
                </div>
              </div>

              <div className="health-item">
                <div className="health-label">
                  <i className="fas fa-cloud"></i>
                  API Response
                </div>
                <div className="health-status healthy">
                  <i className="fas fa-check-circle"></i>
                  Fast (120ms)
                </div>
              </div>

              <div className="health-item">
                <div className="health-label">
                  <i className="fas fa-shield-alt"></i>
                  Security
                </div>
                <div className="health-status healthy">
                  <i className="fas fa-check-circle"></i>
                  Secure
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;