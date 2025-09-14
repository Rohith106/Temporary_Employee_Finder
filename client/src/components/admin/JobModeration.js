import React, { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

const JobModeration = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedJob, setSelectedJob] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await api.get('/admin/jobs');
      setJobs(response.data.jobs || []);
    } catch (error) {
      setMessage('Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (jobId, newStatus, reason = '') => {
    try {
      const response = await api.put(`/admin/jobs/${jobId}/status`, {
        status: newStatus,
        moderationReason: reason
      });

      if (response.data.success) {
        setJobs(jobs.map(job =>
          job.id === jobId 
            ? { ...job, status: newStatus, moderationReason: reason }
            : job
        ));
        setMessage('Job status updated successfully');
        setSelectedJob(null);
      }
    } catch (error) {
      setMessage('Failed to update job status');
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job? This action cannot be undone.')) return;

    try {
      const response = await api.delete(`/admin/jobs/${jobId}`);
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
    if (filter === 'pending') return job.status === 'draft' || job.status === 'pending';
    if (filter === 'flagged') return job.flagged || job.reportCount > 0;
    return job.status === filter;
  });

  const getStatusBadge = (status) => {
    const statusMap = {
      draft: { class: 'status-draft', text: 'Draft' },
      active: { class: 'status-active', text: 'Active' },
      paused: { class: 'status-paused', text: 'Paused' },
      closed: { class: 'status-closed', text: 'Closed' },
      rejected: { class: 'status-rejected', text: 'Rejected' },
      flagged: { class: 'status-flagged', text: 'Flagged' }
    };
    const statusInfo = statusMap[status] || { class: 'status-unknown', text: status };
    return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.text}</span>;
  };

  const getPriorityLevel = (job) => {
    let priority = 0;
    if (job.reportCount > 0) priority += job.reportCount * 2;
    if (job.flagged) priority += 5;
    if (job.status === 'draft') priority += 1;
    
    if (priority >= 5) return { level: 'high', text: 'High Priority', class: 'priority-high' };
    if (priority >= 2) return { level: 'medium', text: 'Medium Priority', class: 'priority-medium' };
    return { level: 'low', text: 'Low Priority', class: 'priority-low' };
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="job-moderation">
      <div className="job-moderation-header">
        <h2>Job Moderation</h2>
        <div className="moderation-stats">
          <div className="stat-item">
            <span className="stat-number">{jobs.length}</span>
            <span className="stat-label">Total Jobs</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{jobs.filter(j => j.status === 'draft').length}</span>
            <span className="stat-label">Pending Review</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{jobs.filter(j => j.flagged || j.reportCount > 0).length}</span>
            <span className="stat-label">Flagged</span>
          </div>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="moderation-filters">
        <button 
          className={filter === 'all' ? 'active' : ''} 
          onClick={() => setFilter('all')}
        >
          All Jobs ({jobs.length})
        </button>
        <button 
          className={filter === 'pending' ? 'active' : ''} 
          onClick={() => setFilter('pending')}
        >
          Pending Review ({jobs.filter(j => j.status === 'draft').length})
        </button>
        <button 
          className={filter === 'flagged' ? 'active' : ''} 
          onClick={() => setFilter('flagged')}
        >
          Flagged ({jobs.filter(j => j.flagged || j.reportCount > 0).length})
        </button>
        <button 
          className={filter === 'active' ? 'active' : ''} 
          onClick={() => setFilter('active')}
        >
          Active ({jobs.filter(j => j.status === 'active').length})
        </button>
        <button 
          className={filter === 'rejected' ? 'active' : ''} 
          onClick={() => setFilter('rejected')}
        >
          Rejected ({jobs.filter(j => j.status === 'rejected').length})
        </button>
      </div>

      <div className="jobs-moderation-list">
        {filteredJobs.length === 0 ? (
          <div className="empty-state">
            <h3>No jobs found</h3>
            <p>No jobs match the selected filter criteria.</p>
          </div>
        ) : (
          filteredJobs.map(job => {
            const priority = getPriorityLevel(job);
            return (
              <div key={job.id} className={`job-moderation-card ${priority.class}`}>
                <div className="job-header">
                  <div className="job-title-section">
                    <h3>{job.title}</h3>
                    <div className="job-meta">
                      <span className="company-name">{job.User?.firstName} {job.User?.lastName}</span>
                      <span className="job-location">{job.location}</span>
                      <span className="job-posted">Posted {formatDate(job.createdAt)}</span>
                    </div>
                  </div>
                  <div className="job-status-section">
                    {getStatusBadge(job.status)}
                    <span className={`priority-badge ${priority.class}`}>
                      {priority.text}
                    </span>
                  </div>
                </div>

                <div className="job-content">
                  <p className="job-description">
                    {job.description.length > 200 
                      ? `${job.description.substring(0, 200)}...`
                      : job.description
                    }
                  </p>
                  
                  <div className="job-details-grid">
                    <div className="detail-item">
                      <span className="label">Category:</span>
                      <span className="value">{job.category}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Type:</span>
                      <span className="value">{job.type}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Experience:</span>
                      <span className="value">{job.experienceLevel}</span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Applications:</span>
                      <span className="value">{job.applicationsCount || 0}</span>
                    </div>
                  </div>

                  {(job.flagged || job.reportCount > 0) && (
                    <div className="moderation-alerts">
                      {job.flagged && (
                        <div className="alert alert-warning">
                          ⚠️ This job has been flagged for review
                        </div>
                      )}
                      {job.reportCount > 0 && (
                        <div className="alert alert-danger">
                          🚨 This job has {job.reportCount} user report(s)
                        </div>
                      )}
                    </div>
                  )}

                  {job.moderationReason && (
                    <div className="moderation-reason">
                      <strong>Moderation Note:</strong> {job.moderationReason}
                    </div>
                  )}
                </div>

                <div className="job-actions">
                  <button 
                    className="btn btn-link"
                    onClick={() => setSelectedJob(job)}
                  >
                    Review Details
                  </button>
                  
                  {job.status === 'draft' && (
                    <>
                      <button 
                        className="btn btn-success btn-small"
                        onClick={() => handleStatusUpdate(job.id, 'active')}
                      >
                        Approve
                      </button>
                      <button 
                        className="btn btn-danger btn-small"
                        onClick={() => setSelectedJob({ ...job, action: 'reject' })}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  
                  {job.status === 'active' && (
                    <button 
                      className="btn btn-warning btn-small"
                      onClick={() => handleStatusUpdate(job.id, 'paused')}
                    >
                      Pause
                    </button>
                  )}
                  
                  <button 
                    className="btn btn-danger btn-small"
                    onClick={() => handleDeleteJob(job.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {selectedJob && (
        <div className="modal-overlay">
          <div className="modal job-review-modal">
            <div className="modal-header">
              <h3>
                {selectedJob.action === 'reject' ? 'Reject Job' : 'Job Review'}
              </h3>
              <button className="close-btn" onClick={() => setSelectedJob(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="job-details-full">
                <h4>{selectedJob.title}</h4>
                <div className="job-info">
                  <p><strong>Company:</strong> {selectedJob.User?.firstName} {selectedJob.User?.lastName}</p>
                  <p><strong>Location:</strong> {selectedJob.location}</p>
                  <p><strong>Type:</strong> {selectedJob.type}</p>
                  <p><strong>Category:</strong> {selectedJob.category}</p>
                  <p><strong>Experience Level:</strong> {selectedJob.experienceLevel}</p>
                  {selectedJob.salary && <p><strong>Salary:</strong> {selectedJob.salary}</p>}
                </div>

                <div className="job-description-full">
                  <h5>Description:</h5>
                  <p>{selectedJob.description}</p>
                </div>

                <div className="job-requirements-full">
                  <h5>Requirements:</h5>
                  <p>{selectedJob.requirements}</p>
                </div>

                {selectedJob.skillsRequired && selectedJob.skillsRequired.length > 0 && (
                  <div className="skills-section">
                    <h5>Required Skills:</h5>
                    <div className="skills-list">
                      {selectedJob.skillsRequired.map((skill, index) => (
                        <span key={index} className="skill-tag">{skill}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {selectedJob.action === 'reject' && (
                <div className="rejection-form">
                  <h5>Rejection Reason:</h5>
                  <textarea
                    id="rejection-reason"
                    rows="4"
                    placeholder="Please provide a reason for rejecting this job posting..."
                  />
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary" 
                onClick={() => setSelectedJob(null)}
              >
                Close
              </button>
              
              {selectedJob.action === 'reject' ? (
                <button 
                  className="btn btn-danger"
                  onClick={() => {
                    const reason = document.getElementById('rejection-reason').value;
                    handleStatusUpdate(selectedJob.id, 'rejected', reason);
                  }}
                >
                  Confirm Rejection
                </button>
              ) : (
                <>
                  {selectedJob.status === 'draft' && (
                    <>
                      <button 
                        className="btn btn-success"
                        onClick={() => handleStatusUpdate(selectedJob.id, 'active')}
                      >
                        Approve Job
                      </button>
                      <button 
                        className="btn btn-danger"
                        onClick={() => setSelectedJob({ ...selectedJob, action: 'reject' })}
                      >
                        Reject Job
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobModeration;