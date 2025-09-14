import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { formatDate } from '../../utils/helpers';

const ApplicationHistory = () => {
  const [applications, setApplications] = useState([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedApplication, setSelectedApplication] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const response = await api.get('/applicant/applications');
      setApplications(response.data.applications || []);
    } catch (error) {
      console.error('Failed to fetch applications');
    } finally {
      setLoading(false);
    }
  };

  const filteredApplications = applications.filter(app => {
    if (filter === 'all') return true;
    return app.status === filter;
  });

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { class: 'status-pending', text: 'Pending', icon: '⏳' },
      reviewing: { class: 'status-reviewing', text: 'Under Review', icon: '👀' },
      shortlisted: { class: 'status-shortlisted', text: 'Shortlisted', icon: '⭐' },
      interviewed: { class: 'status-interviewed', text: 'Interviewed', icon: '🎤' },
      offered: { class: 'status-offered', text: 'Offered', icon: '🎉' },
      hired: { class: 'status-hired', text: 'Hired', icon: '✅' },
      rejected: { class: 'status-rejected', text: 'Rejected', icon: '❌' }
    };
    const statusInfo = statusMap[status] || { class: 'status-unknown', text: status, icon: '❓' };
    return (
      <span className={`status-badge ${statusInfo.class}`}>
        <span className="status-icon">{statusInfo.icon}</span>
        {statusInfo.text}
      </span>
    );
  };

  const getStatusProgress = (status) => {
    const progressMap = {
      pending: 10,
      reviewing: 30,
      shortlisted: 50,
      interviewed: 70,
      offered: 90,
      hired: 100,
      rejected: 0
    };
    return progressMap[status] || 0;
  };

  const handleWithdraw = async (applicationId) => {
    if (!window.confirm('Are you sure you want to withdraw this application?')) return;

    try {
      const response = await api.delete(`/applicant/applications/${applicationId}`);
      if (response.data.success) {
        setApplications(applications.filter(app => app.id !== applicationId));
      }
    } catch (error) {
      console.error('Failed to withdraw application');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="application-history">
      <div className="application-history-header">
        <h2>My Applications</h2>
        <div className="application-stats">
          <div className="stat-item">
            <span className="stat-number">{applications.length}</span>
            <span className="stat-label">Total Applications</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{applications.filter(a => a.status === 'pending').length}</span>
            <span className="stat-label">Pending</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{applications.filter(a => ['shortlisted', 'interviewed', 'offered'].includes(a.status)).length}</span>
            <span className="stat-label">In Progress</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{applications.filter(a => a.status === 'hired').length}</span>
            <span className="stat-label">Hired</span>
          </div>
        </div>
      </div>

      <div className="application-filters">
        <button 
          className={filter === 'all' ? 'active' : ''} 
          onClick={() => setFilter('all')}
        >
          All ({applications.length})
        </button>
        <button 
          className={filter === 'pending' ? 'active' : ''} 
          onClick={() => setFilter('pending')}
        >
          Pending ({applications.filter(a => a.status === 'pending').length})
        </button>
        <button 
          className={filter === 'reviewing' ? 'active' : ''} 
          onClick={() => setFilter('reviewing')}
        >
          Under Review ({applications.filter(a => a.status === 'reviewing').length})
        </button>
        <button 
          className={filter === 'shortlisted' ? 'active' : ''} 
          onClick={() => setFilter('shortlisted')}
        >
          Shortlisted ({applications.filter(a => a.status === 'shortlisted').length})
        </button>
        <button 
          className={filter === 'interviewed' ? 'active' : ''} 
          onClick={() => setFilter('interviewed')}
        >
          Interviewed ({applications.filter(a => a.status === 'interviewed').length})
        </button>
        <button 
          className={filter === 'offered' ? 'active' : ''} 
          onClick={() => setFilter('offered')}
        >
          Offered ({applications.filter(a => a.status === 'offered').length})
        </button>
        <button 
          className={filter === 'hired' ? 'active' : ''} 
          onClick={() => setFilter('hired')}
        >
          Hired ({applications.filter(a => a.status === 'hired').length})
        </button>
        <button 
          className={filter === 'rejected' ? 'active' : ''} 
          onClick={() => setFilter('rejected')}
        >
          Rejected ({applications.filter(a => a.status === 'rejected').length})
        </button>
      </div>

      <div className="applications-list">
        {filteredApplications.length === 0 ? (
          <div className="empty-state">
            <h3>No applications found</h3>
            <p>
              {filter === 'all' 
                ? "You haven't applied to any jobs yet. Start exploring opportunities!"
                : `No applications with status "${filter}"`
              }
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/jobs')}
            >
              Browse Jobs
            </button>
          </div>
        ) : (
          filteredApplications.map(application => (
            <div key={application.id} className="application-card">
              <div className="application-header">
                <div className="job-info">
                  <div className="company-logo">
                    {application.Job?.Company?.logo ? (
                      <img src={application.Job.Company.logo} alt="Company" />
                    ) : (
                      <div className="logo-placeholder">
                        {application.Job?.Company?.name?.[0] || 'C'}
                      </div>
                    )}
                  </div>
                  <div className="job-details">
                    <h3>{application.Job?.title}</h3>
                    <p className="company-name">{application.Job?.Company?.name}</p>
                    <p className="job-location">{application.Job?.location}</p>
                  </div>
                </div>
                <div className="application-meta">
                  {getStatusBadge(application.status)}
                  <span className="application-date">
                    Applied {formatDate(application.createdAt)}
                  </span>
                </div>
              </div>

              <div className="application-progress">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${getStatusProgress(application.status)}%` }}
                  ></div>
                </div>
                <div className="progress-steps">
                  <div className={`step ${['pending', 'reviewing', 'shortlisted', 'interviewed', 'offered', 'hired'].includes(application.status) ? 'completed' : ''}`}>
                    Applied
                  </div>
                  <div className={`step ${['reviewing', 'shortlisted', 'interviewed', 'offered', 'hired'].includes(application.status) ? 'completed' : ''}`}>
                    Reviewing
                  </div>
                  <div className={`step ${['shortlisted', 'interviewed', 'offered', 'hired'].includes(application.status) ? 'completed' : ''}`}>
                    Shortlisted
                  </div>
                  <div className={`step ${['interviewed', 'offered', 'hired'].includes(application.status) ? 'completed' : ''}`}>
                    Interview
                  </div>
                  <div className={`step ${['offered', 'hired'].includes(application.status) ? 'completed' : ''}`}>
                    Offer
                  </div>
                  <div className={`step ${application.status === 'hired' ? 'completed' : ''}`}>
                    Hired
                  </div>
                </div>
              </div>

              {application.reviewNotes && (
                <div className="review-notes">
                  <h5>Feedback from Recruiter:</h5>
                  <p>{application.reviewNotes}</p>
                </div>
              )}

              <div className="application-actions">
                <button 
                  className="btn btn-link"
                  onClick={() => setSelectedApplication(application)}
                >
                  View Details
                </button>
                <button 
                  className="btn btn-link"
                  onClick={() => navigate(`/jobs/${application.Job?.id}`)}
                >
                  View Job
                </button>
                {['pending', 'reviewing'].includes(application.status) && (
                  <button 
                    className="btn btn-link text-danger"
                    onClick={() => handleWithdraw(application.id)}
                  >
                    Withdraw Application
                  </button>
                )}
                {application.status === 'offered' && (
                  <>
                    <button className="btn btn-success btn-small">
                      Accept Offer
                    </button>
                    <button className="btn btn-danger btn-small">
                      Decline Offer
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {selectedApplication && (
        <div className="modal-overlay">
          <div className="modal application-detail-modal">
            <div className="modal-header">
              <h3>Application Details</h3>
              <button className="close-btn" onClick={() => setSelectedApplication(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="application-summary">
                <h4>{selectedApplication.Job?.title}</h4>
                <p>{selectedApplication.Job?.Company?.name}</p>
                <p>Applied on: {formatDate(selectedApplication.createdAt)}</p>
                <p>Status: {getStatusBadge(selectedApplication.status)}</p>
              </div>

              {selectedApplication.coverLetter && (
                <div className="cover-letter-section">
                  <h5>Your Cover Letter:</h5>
                  <div className="cover-letter-content">
                    {selectedApplication.coverLetter}
                  </div>
                </div>
              )}

              {selectedApplication.resumeUrl && (
                <div className="resume-section">
                  <h5>Resume:</h5>
                  <a 
                    href={selectedApplication.resumeUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-link"
                  >
                    📄 View Resume
                  </a>
                </div>
              )}

              {selectedApplication.portfolioUrl && (
                <div className="portfolio-section">
                  <h5>Portfolio:</h5>
                  <a 
                    href={selectedApplication.portfolioUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-link"
                  >
                    🔗 View Portfolio
                  </a>
                </div>
              )}

              {selectedApplication.reviewNotes && (
                <div className="feedback-section">
                  <h5>Recruiter Feedback:</h5>
                  <p>{selectedApplication.reviewNotes}</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button 
                className="btn btn-secondary" 
                onClick={() => setSelectedApplication(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationHistory;