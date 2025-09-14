import React, { useState, useEffect } from 'react';
import { recruiterAPI } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';
import { formatDate, formatSalary, normalizeSkills } from '../../utils/helpers';

const JobManagement = () => {
  const [jobs, setJobs] = useState([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [editingJob, setEditingJob] = useState(null);
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await recruiterAPI.getJobs({ limit: 50 });
      const data = response.data;
      const list = data?.data?.jobs || data?.jobs || [];
      setJobs(list);
    } catch (error) {
      setMessage('Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (jobId, isActiveFlag) => {
    try {
      const response = await recruiterAPI.updateJob(jobId, { isActive: isActiveFlag });
      if (response.data.success) {
        setJobs(jobs.map(job => job.id === jobId ? { ...job, isActive: isActiveFlag } : job));
        setMessage('Job status updated successfully');
      }
    } catch (error) {
      setMessage('Failed to update job status');
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job?')) return;

    try {
  const response = await recruiterAPI.deleteJob(jobId);
      if (response.data.success) {
        setJobs(jobs.filter(job => job.id !== jobId));
        setMessage('Job deleted successfully');
      }
    } catch (error) {
      setMessage('Failed to delete job');
    }
  };

  const filteredJobs = jobs.filter(job => {
    if (filter === 'all') return true;
    if (filter === 'active') return job.isActive;
    if (filter === 'paused') return !job.isActive; // treat paused as inactive for now
    if (filter === 'closed') return !job.isActive; // same placeholder
    return true;
  });

  const getStatusBadge = (isActive) => {
    return <span className={`status-badge ${isActive ? 'status-active' : 'status-closed'}`}>{isActive ? 'Active' : 'Inactive'}</span>;
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="job-management">
      <div className="job-management-header">
        <h2>Manage Jobs</h2>
        <div className="job-stats">
          <div className="stat-item">
            <span className="stat-number">{jobs.length}</span>
            <span className="stat-label">Total Jobs</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{jobs.filter(j => j.isActive).length}</span>
            <span className="stat-label">Active</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{jobs.reduce((sum, job) => sum + (job.applicationCount || 0), 0)}</span>
            <span className="stat-label">Applications</span>
          </div>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="job-filters">
        <button 
          className={filter === 'all' ? 'active' : ''} 
          onClick={() => setFilter('all')}
        >
          All ({jobs.length})
        </button>
        <button className={filter === 'active' ? 'active' : ''} onClick={() => setFilter('active')}>
          Active ({jobs.filter(j => j.isActive).length})
        </button>
        <button className={filter === 'paused' ? 'active' : ''} onClick={() => setFilter('paused')}>
          Inactive ({jobs.filter(j => !j.isActive).length})
        </button>
        <button className={filter === 'closed' ? 'active' : ''} onClick={() => setFilter('closed')}>
          Closed ({jobs.filter(j => !j.isActive).length})
        </button>
      </div>

      <div className="jobs-list">
        {filteredJobs.length === 0 ? (
          <div className="empty-state">
            <h3>No jobs found</h3>
            <p>Create your first job posting to get started.</p>
          </div>
        ) : (
          filteredJobs.map(job => (
            <div key={job.id} className="job-card">
              <div className="job-header">
                <div className="job-title-section">
                  <h3>{job.title}</h3>
                  {getStatusBadge(job.isActive)}
                </div>
                <div className="job-actions">
                  <select value={job.isActive ? 'active' : 'inactive'} onChange={(e) => handleStatusChange(job.id, e.target.value === 'active')} className="status-select">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  <button 
                    className="btn btn-small btn-secondary"
                    onClick={() => setEditingJob(job)}
                  >
                    Edit
                  </button>
                  <button 
                    className="btn btn-small btn-danger"
                    onClick={() => handleDelete(job.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="job-details">
                <div className="job-meta">
                  <span className="job-type">{job.jobType}</span>
                  <span className="job-location">{job.location}</span>
                  {(job.salaryMin || job.salaryMax) && (
                    <span className="job-salary">{formatSalary({ min: job.salaryMin, max: job.salaryMax })}</span>
                  )}
                </div>
                
                <div className="job-stats-row">
                  <div className="stat">
                    <strong>{job.applicationCount || 0}</strong> Applications
                  </div>
                  <div className="stat">
                    <strong>{job.views || 0}</strong> Views
                  </div>
                  <div className="stat">
                    Posted {formatDate(job.createdAt)}
                  </div>
                </div>

                <p className="job-description">{job.description?.substring(0, 200)}...</p>

                {(() => {
                  const skills = normalizeSkills(job.skillsRequired);
                  return skills.length > 0 ? (
                    <div className="job-skills">
                      {skills.slice(0, 5).map((skill, index) => (
                        <span key={index} className="skill-tag">{skill}</span>
                      ))}
                      {skills.length > 5 && (
                        <span className="skill-tag more">+{skills.length - 5} more</span>
                      )}
                    </div>
                  ) : null;
                })()}
              </div>

              <div className="job-footer">
                <button className="btn btn-link" onClick={() => navigate('/recruiter/applications')}>View Applications ({job.applicationCount || 0})</button>
                <button className="btn btn-link" onClick={() => navigate(`/recruiter/jobs/${job.id}`)}>View Job Details</button>
                <button className="btn btn-link" onClick={() => navigate('/recruiter/dashboard')}>Analytics</button>
              </div>
            </div>
          ))
        )}
      </div>

      {editingJob && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Edit Job: {editingJob.title}</h3>
              <button className="close-btn" onClick={() => setEditingJob(null)}>×</button>
            </div>
            <div className="modal-body">
              <p>Job editing functionality will be implemented here.</p>
              <p>This would include a form similar to JobPosting component.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingJob(null)}>
                Close
              </button>
              <button className="btn btn-primary">Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobManagement;