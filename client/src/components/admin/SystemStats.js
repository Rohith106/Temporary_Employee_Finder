import React, { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

const SystemStats = () => {
  const [stats, setStats] = useState({
    users: { total: 0, admins: 0, recruiters: 0, applicants: 0, newThisMonth: 0 },
    jobs: { total: 0, active: 0, closed: 0, newThisMonth: 0 },
    applications: { total: 0, pending: 0, shortlisted: 0, hired: 0, newThisMonth: 0 },
    companies: { total: 0, verified: 0, newThisMonth: 0 }
  });
  const [loading, setLoading] = useState(true);
  const [recentActivities, setRecentActivities] = useState([]);
  const [dateRange, setDateRange] = useState('30days');

  useEffect(() => {
    fetchStats();
    fetchRecentActivities();
  }, [dateRange]);

  const fetchStats = async () => {
    try {
      const response = await api.get(`/admin/stats?range=${dateRange}`);
      setStats(response.data.stats || {});
    } catch (error) {
      console.error('Failed to fetch stats');
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentActivities = async () => {
    try {
      const response = await api.get('/admin/recent-activities');
      setRecentActivities(response.data.activities || []);
    } catch (error) {
      console.error('Failed to fetch recent activities');
    }
  };

  const StatCard = ({ title, value, subtitle, icon, trend, color = 'primary' }) => (
    <div className={`stat-card stat-card-${color}`}>
      <div className="stat-header">
        <div className="stat-icon">{icon}</div>
        <div className="stat-trend">
          {trend && (
            <span className={`trend ${trend > 0 ? 'positive' : 'negative'}`}>
              {trend > 0 ? '↗' : '↘'} {Math.abs(trend)}%
            </span>
          )}
        </div>
      </div>
      <div className="stat-content">
        <h3 className="stat-value">{value.toLocaleString()}</h3>
        <p className="stat-title">{title}</p>
        {subtitle && <p className="stat-subtitle">{subtitle}</p>}
      </div>
    </div>
  );

  if (loading) return <LoadingSpinner />;

  return (
    <div className="system-stats">
      <div className="stats-header">
        <h2>System Analytics</h2>
        <div className="stats-controls">
          <select 
            value={dateRange} 
            onChange={(e) => setDateRange(e.target.value)}
            className="date-range-select"
          >
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
            <option value="1year">Last Year</option>
          </select>
          <button className="btn btn-secondary" onClick={fetchStats}>
            Refresh
          </button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="stats-overview">
        <h3>Overview</h3>
        <div className="stats-grid">
          <StatCard
            title="Total Users"
            value={stats.users?.total || 0}
            subtitle={`${stats.users?.newThisMonth || 0} new this month`}
            icon="👥"
            trend={15}
            color="blue"
          />
          <StatCard
            title="Active Jobs"
            value={stats.jobs?.active || 0}
            subtitle={`${stats.jobs?.total || 0} total jobs`}
            icon="💼"
            trend={8}
            color="green"
          />
          <StatCard
            title="Applications"
            value={stats.applications?.total || 0}
            subtitle={`${stats.applications?.pending || 0} pending review`}
            icon="📄"
            trend={22}
            color="orange"
          />
          <StatCard
            title="Companies"
            value={stats.companies?.total || 0}
            subtitle={`${stats.companies?.verified || 0} verified`}
            icon="🏢"
            trend={5}
            color="purple"
          />
        </div>
      </div>

      {/* Detailed Stats */}
      <div className="detailed-stats">
        <div className="stats-section">
          <h3>User Statistics</h3>
          <div className="stats-grid">
            <StatCard
              title="Administrators"
              value={stats.users?.admins || 0}
              icon="👨‍💼"
              color="red"
            />
            <StatCard
              title="Recruiters"
              value={stats.users?.recruiters || 0}
              icon="🕴️"
              color="blue"
            />
            <StatCard
              title="Job Seekers"
              value={stats.users?.applicants || 0}
              icon="👨‍💻"
              color="green"
            />
          </div>
        </div>

        <div className="stats-section">
          <h3>Job Statistics</h3>
          <div className="stats-grid">
            <StatCard
              title="Active Jobs"
              value={stats.jobs?.active || 0}
              icon="📈"
              color="green"
            />
            <StatCard
              title="Closed Jobs"
              value={stats.jobs?.closed || 0}
              icon="📉"
              color="gray"
            />
            <StatCard
              title="New This Month"
              value={stats.jobs?.newThisMonth || 0}
              icon="🆕"
              color="blue"
            />
          </div>
        </div>

        <div className="stats-section">
          <h3>Application Statistics</h3>
          <div className="stats-grid">
            <StatCard
              title="Pending Review"
              value={stats.applications?.pending || 0}
              icon="⏳"
              color="orange"
            />
            <StatCard
              title="Shortlisted"
              value={stats.applications?.shortlisted || 0}
              icon="⭐"
              color="yellow"
            />
            <StatCard
              title="Hired"
              value={stats.applications?.hired || 0}
              icon="✅"
              color="green"
            />
            <StatCard
              title="New This Month"
              value={stats.applications?.newThisMonth || 0}
              icon="📊"
              color="blue"
            />
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="recent-activities">
        <h3>Recent System Activities</h3>
        <div className="activities-list">
          {recentActivities.length === 0 ? (
            <div className="empty-state">
              <p>No recent activities to display</p>
            </div>
          ) : (
            recentActivities.map((activity, index) => (
              <div key={index} className="activity-item">
                <div className="activity-icon">
                  {activity.type === 'user_registered' && '👤'}
                  {activity.type === 'job_posted' && '💼'}
                  {activity.type === 'application_submitted' && '📄'}
                  {activity.type === 'user_hired' && '🎉'}
                </div>
                <div className="activity-content">
                  <p className="activity-description">{activity.description}</p>
                  <span className="activity-time">{formatDate(activity.createdAt)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="performance-metrics">
        <h3>Performance Metrics</h3>
        <div className="metrics-grid">
          <div className="metric-card">
            <h4>Conversion Rates</h4>
            <div className="metric-list">
              <div className="metric-item">
                <span className="metric-label">Application to Interview:</span>
                <span className="metric-value">15.2%</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Interview to Offer:</span>
                <span className="metric-value">28.5%</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Offer to Hire:</span>
                <span className="metric-value">85.7%</span>
              </div>
            </div>
          </div>

          <div className="metric-card">
            <h4>Average Time to Hire</h4>
            <div className="metric-list">
              <div className="metric-item">
                <span className="metric-label">Technology:</span>
                <span className="metric-value">21 days</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Marketing:</span>
                <span className="metric-value">18 days</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Sales:</span>
                <span className="metric-value">14 days</span>
              </div>
            </div>
          </div>

          <div className="metric-card">
            <h4>User Engagement</h4>
            <div className="metric-list">
              <div className="metric-item">
                <span className="metric-label">Daily Active Users:</span>
                <span className="metric-value">1,247</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Job Views per Day:</span>
                <span className="metric-value">3,856</span>
              </div>
              <div className="metric-item">
                <span className="metric-label">Applications per Day:</span>
                <span className="metric-value">127</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemStats;