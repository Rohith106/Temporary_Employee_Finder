import React, { useState, useEffect } from 'react';
import { recruiterAPI } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

const ApplicationReview = () => {
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [applicationsRes, jobsRes] = await Promise.all([
        recruiterAPI.getApplications({ limit: 100 }),
        recruiterAPI.getJobs({ limit: 100 })
      ]);
      const appsData = applicationsRes.data;
      const jobsData = jobsRes.data;
      setApplications(appsData?.data?.applications || appsData?.applications || []);
      setJobs(jobsData?.data?.jobs || jobsData?.jobs || []);
    } catch (error) {
      setMessage('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (applicationId, newStatus, notes = '') => {
    try {
      const response = await recruiterAPI.updateApplicationStatus(applicationId, { status: newStatus, reviewNotes: notes });

      if (response.data.success) {
        setApplications(applications.map(app =>
          app.id === applicationId 
            ? { ...app, status: newStatus, reviewNotes: notes }
            : app
        ));
        setMessage('Application status updated successfully');
        setSelectedApplication(null);
      }
    } catch (error) {
      setMessage('Failed to update application status');
    }
  };

  const filteredApplications = applications.filter(app => {
    if (selectedJob !== 'all' && app.jobId !== parseInt(selectedJob)) return false;
    if (selectedStatus !== 'all' && app.status !== selectedStatus) return false;
    return true;
  });

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { class: 'status-pending', text: 'Pending' },
      reviewing: { class: 'status-reviewing', text: 'Under Review' },
      shortlisted: { class: 'status-shortlisted', text: 'Shortlisted' },
      interviewed: { class: 'status-interviewed', text: 'Interviewed' },
      offered: { class: 'status-offered', text: 'Offered' },
      hired: { class: 'status-hired', text: 'Hired' },
      rejected: { class: 'status-rejected', text: 'Rejected' }
    };
    const statusInfo = statusMap[status] || { class: 'status-unknown', text: status };
    return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.text}</span>;
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="application-review">
      <div className="application-review-header">
        <h2>Review Applications</h2>
        <div className="application-stats">
          <div className="stat-item">
            <span className="stat-number">{applications.length}</span>
            <span className="stat-label">Total Applications</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{applications.filter(a => a.status === 'pending').length}</span>
            <span className="stat-label">Pending Review</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{applications.filter(a => a.status === 'shortlisted').length}</span>
            <span className="stat-label">Shortlisted</span>
          </div>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="application-filters">
        <div className="filter-group">
          <label htmlFor="job-filter">Filter by Job:</label>
          <select 
            id="job-filter"
            value={selectedJob} 
            onChange={(e) => setSelectedJob(e.target.value)}
          >
            <option value="all">All Jobs ({applications.length})</option>
            {jobs.map(job => (
              <option key={job.id} value={job.id}>
                {job.title} ({applications.filter(a => a.jobId === job.id).length})
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="status-filter">Filter by Status:</label>
          <select 
            id="status-filter"
            value={selectedStatus} 
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="reviewing">Under Review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interviewed">Interviewed</option>
            <option value="offered">Offered</option>
            <option value="hired">Hired</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="applications-list">
        {filteredApplications.length === 0 ? (
          <div className="empty-state">
            <h3>No applications found</h3>
            <p>No applications match the selected filters.</p>
          </div>
        ) : (
          filteredApplications.map(application => (
            <div key={application.id} className="application-card">
              <div className="application-header">
                <div className="applicant-info">
                  <div className="applicant-avatar">
                    {application.applicant?.profilePicture ? (
                      <img src={application.applicant.profilePicture} alt="Profile" />
                    ) : (
                      <div className="avatar-placeholder">
                        {application.applicant?.firstName?.[0]}{application.applicant?.lastName?.[0]}
                      </div>
                    )}
                  </div>
                  <div className="applicant-details">
                    <h4>{application.applicant?.firstName} {application.applicant?.lastName}</h4>
                    <p className="applicant-email">{application.applicant?.email}</p>
                    <p className="job-title">Applied for: {application.job?.title}</p>
                  </div>
                </div>
                <div className="application-meta">
                  {getStatusBadge(application.status)}
                  <span className="application-date">
                    Applied {formatDate(application.createdAt)}
                  </span>
                </div>
              </div>

              <div className="application-content">
                {application.coverLetter && (
                  <div className="cover-letter">
                    <h5>Cover Letter:</h5>
                    <p>{application.coverLetter}</p>
                  </div>
                )}

                {application.resumeUrl && (
                  <div className="resume-section">
                    <a 
                      href={application.resumeUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-link"
                    >
                      📄 View Resume
                    </a>
                  </div>
                )}

                {application.reviewNotes && (
                  <div className="review-notes">
                    <h5>Review Notes:</h5>
                    <p>{application.reviewNotes}</p>
                  </div>
                )}
              </div>

              <div className="application-actions">
                <button 
                  className="btn btn-small btn-primary"
                  onClick={() => setSelectedApplication(application)}
                >
                  Review Application
                </button>
                <button 
                  className="btn btn-small btn-success"
                  onClick={() => handleStatusUpdate(application.id, 'shortlisted')}
                  disabled={application.status === 'shortlisted'}
                >
                  Shortlist
                </button>
                <button 
                  className="btn btn-small btn-danger"
                  onClick={() => handleStatusUpdate(application.id, 'rejected')}
                  disabled={application.status === 'rejected'}
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedApplication && (
        <div className="modal-overlay">
          <div className="modal review-modal">
            <div className="modal-header">
              <h3>Review Application</h3>
              <button className="close-btn" onClick={() => setSelectedApplication(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="applicant-summary">
                <h4>{selectedApplication.applicant?.firstName} {selectedApplication.applicant?.lastName}</h4>
                <p>Applied for: {selectedApplication.job?.title}</p>
                <p>Current Status: {getStatusBadge(selectedApplication.status)}</p>
              </div>

              <div className="review-form">
                <div className="status-options">
                  <h5>Update Status:</h5>
                  <div className="status-buttons">
                    <button 
                      className="btn btn-small btn-secondary"
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'reviewing')}
                    >
                      Under Review
                    </button>
                    <button 
                      className="btn btn-small btn-success"
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'shortlisted')}
                    >
                      Shortlist
                    </button>
                    <button 
                      className="btn btn-small btn-info"
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'interviewed')}
                    >
                      Interviewed
                    </button>
                    <button 
                      className="btn btn-small btn-warning"
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'offered')}
                    >
                      Offer Extended
                    </button>
                    <button 
                      className="btn btn-small btn-primary"
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'hired')}
                    >
                      Hired
                    </button>
                    <button 
                      className="btn btn-small btn-danger"
                      onClick={() => handleStatusUpdate(selectedApplication.id, 'rejected')}
                    >
                      Reject
                    </button>
                  </div>
                </div>

                <div className="notes-section">
                  <label htmlFor="review-notes">Review Notes:</label>
                  <textarea
                    id="review-notes"
                    rows="4"
                    placeholder="Add notes about this application..."
                    defaultValue={selectedApplication.reviewNotes || ''}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary" 
                onClick={() => setSelectedApplication(null)}
              >
                Close
              </button>
              <button 
                className="btn btn-primary"
                onClick={() => {
                  const notes = document.getElementById('review-notes').value;
                  handleStatusUpdate(selectedApplication.id, selectedApplication.status, notes);
                }}
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationReview;