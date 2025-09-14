import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { api, applicationAPI } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { formatDate, formatSalary } from '../../utils/helpers';

const JobDetails = () => {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchJobDetails();
    checkApplicationStatus();
  }, [jobId]);

  const fetchJobDetails = async () => {
    try {
      const response = await api.get(`/applicant/jobs/${jobId}`);
      // Backend wraps job inside data.job
      const jobData = response.data?.data?.job || response.data?.job;
      if (jobData) {
        // Normalize counters (backend uses applicationCount & views)
        const normalized = {
          ...jobData,
          applicationCount: jobData.applicationCount ?? jobData.applicationsCount ?? 0,
          views: jobData.views ?? jobData.viewCount ?? 0,
          jobType: jobData.jobType || jobData.type
        };
        if (typeof normalized.hasApplied === 'boolean') {
          setHasApplied(normalized.hasApplied);
        }
        setJob(normalized);
      }
    } catch (error) {
      setMessage('Failed to fetch job details');
    } finally {
      setLoading(false);
    }
  };

  const checkApplicationStatus = async () => {
    // There is no dedicated /applications/status route implemented; derive from job fetch if present
    try {
      const response = await api.get(`/applicant/jobs/${jobId}`);
      const jobData = response.data?.data?.job || response.data?.job;
      if (jobData && typeof jobData.hasApplied === 'boolean') {
        setHasApplied(jobData.hasApplied);
      }
    } catch (_) {
      // ignore
    }
  };

  const handleQuickApply = async () => {
    setApplying(true);
    setMessage('');
    try {
      const formData = {
        jobId: jobId,
        coverLetter: 'Quick application submitted through job details page.'
      };
      const response = await applicationAPI.applyForJob(formData);
      if (response.data?.success) {
        setMessage('Application submitted successfully!');
        setHasApplied(true);
        setJob(prev => prev ? { ...prev, applicationCount: (prev.applicationCount || 0) + 1 } : prev);
      } else {
        setMessage(response.data?.message || 'Failed to submit application');
      }
    } catch (error) {
      if (error.response?.status === 401) {
        setMessage('Please log in to apply for jobs.');
      } else {
        setMessage(error.response?.data?.message || 'Failed to submit application');
      }
    } finally {
      setApplying(false);
    }
  };

  // Optimistic single "Apply Now" action (replaces Quick Apply UX requirement)
  const handleApplyNow = async () => {
    if (hasApplied || applying) return;
    setApplying(true);
    setMessage('');
    // Optimistic UI update
    setHasApplied(true);
    setJob(prev => prev ? { ...prev, applicationCount: (prev.applicationCount || 0) + 1 } : prev);
    try {
      const payload = { jobId: jobId, coverLetter: 'Applied via Apply Now button.' };
      const response = await applicationAPI.applyForJob(payload);
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Application failed');
      }
      setMessage('Application submitted successfully!');
    } catch (error) {
      // Rollback optimistic changes on failure
      setHasApplied(false);
      setJob(prev => prev ? { ...prev, applicationCount: Math.max((prev.applicationCount || 1) - 1, 0) } : prev);
      if (error.response?.status === 401) {
        setMessage('Please log in to apply for jobs.');
      } else {
        setMessage(error.response?.data?.message || error.message || 'Failed to submit application');
      }
    } finally {
      setApplying(false);
    }
  };

  const handleDetailedApply = () => {
    window.location.href = `/apply/${jobId}`;
  };

  if (loading) return <LoadingSpinner />;

  if (!job) {
    return (
      <div className="job-details error-state">
        <h2>Job Not Found</h2>
        <p>The job you're looking for doesn't exist or has been removed.</p>
        <button className="btn btn-primary" onClick={() => window.history.back()}>
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="job-details">
      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="job-details-header">
        <div className="company-section">
          <div className="company-logo">
            {job.Company?.logo ? (
              <img src={job.Company.logo} alt={job.Company.name} />
            ) : (
              <div className="logo-placeholder">
                {job.Company?.name?.[0] || 'C'}
              </div>
            )}
          </div>
          <div className="job-title-section">
            <h1>{job.title}</h1>
            <h2 className="company-name">{job.Company?.name || 'Company Name'}</h2>
            <div className="job-meta">
              <span className="job-location">📍 {job.location}</span>
              <span className="job-type">💼 {job.type || job.jobType}</span>
              <span className="experience-level">🎯 {job.experienceLevel} level</span>
              <span className="job-posted">🕒 Posted {formatDate(job.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="job-salary-section">
          {job.salary && (
            <div className="salary-info">
              <span className="salary-label">Salary</span>
              <span className="salary-amount">{formatSalary(job.salary)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="job-details-content">
        <div className="job-main-content">
          <div className="job-description-section">
            <h3>Job Description</h3>
            <div className="job-description">
              {job.description.split('\n').map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="job-requirements-section">
            <h3>Requirements</h3>
            <div className="job-requirements">
              {job.requirements.split('\n').map((requirement, index) => (
                <p key={index}>{requirement}</p>
              ))}
            </div>
          </div>

          {job.skillsRequired && job.skillsRequired.length > 0 && (
            <div className="skills-section">
              <h3>Required Skills</h3>
              <div className="skills-list">
                {job.skillsRequired.map((skill, index) => (
                  <span key={index} className="skill-tag">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {job.benefits && (
            <div className="benefits-section">
              <h3>Benefits & Perks</h3>
              <div className="benefits-content">
                {job.benefits.split('\n').map((benefit, index) => (
                  <p key={index}>{benefit}</p>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="job-sidebar">
          <div className="application-section">
            {hasApplied ? (
              <div className="already-applied">
                <h3>✅ Application Submitted</h3>
                <p>You have already applied for this position.</p>
                <button
                  className="btn btn-success btn-large"
                  disabled
                >
                  Applied
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => window.location.href = '/applications'}
                >
                  View My Applications
                </button>
              </div>
            ) : (
              <div className="apply-section">
                <h3>Apply for this Job</h3>
                <div className="apply-buttons">
                  <button
                    className="btn btn-primary btn-large"
                    onClick={handleApplyNow}
                    disabled={applying}
                  >
                    {applying ? <LoadingSpinner size="small" /> : 'Apply Now'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    onClick={handleDetailedApply}
                    disabled={applying}
                  >
                    Apply with Cover Letter
                  </button>
                </div>
                <p className="apply-note">Apply Now uses your saved profile & resume instantly.</p>
              </div>
            )}
          </div>

          <div className="job-info-section">
            <h3>Job Information</h3>
            <div className="job-info-list">
              <div className="info-item">
                <span className="info-label">Category:</span>
                <span className="info-value">{job.category}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Job Type:</span>
                <span className="info-value">{job.type}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Experience Level:</span>
                <span className="info-value">{job.experienceLevel}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Location:</span>
                <span className="info-value">{job.location}</span>
              </div>
              {job.applicationDeadline && (
                <div className="info-item">
                  <span className="info-label">Application Deadline:</span>
                  <span className="info-value">{formatDate(job.applicationDeadline)}</span>
                </div>
              )}
              <div className="info-item">
                <span className="info-label">Posted:</span>
                <span className="info-value">{formatDate(job.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="job-stats-section">
            <h3>Job Statistics</h3>
            <div className="stats-list">
              <div className="stat-item">
                <span className="stat-number">{job.applicationCount || job.applicationsCount || 0}</span>
                <span className="stat-label">Applications</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{job.views || job.viewCount || 0}</span>
                <span className="stat-label">Views</span>
              </div>
            </div>
          </div>

          {job.Company && (
            <div className="company-info-section">
              <h3>About the Company</h3>
              <div className="company-details">
                <h4>{job.Company.name}</h4>
                {job.Company.description && (
                  <p>{job.Company.description}</p>
                )}
                {job.Company.website && (
                  <a 
                    href={job.Company.website} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="company-website"
                  >
                    Visit Company Website
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="action-section">
            <button className="btn btn-link" onClick={() => window.print()}>
              🖨️ Print Job Details
            </button>
            <button className="btn btn-link" onClick={() => {
              navigator.share?.({
                title: job.title,
                text: `Check out this job: ${job.title} at ${job.Company?.name}`,
                url: window.location.href
              }) || navigator.clipboard.writeText(window.location.href);
            }}>
              📤 Share Job
            </button>
            <button className="btn btn-link">
              ❤️ Save Job
            </button>
          </div>
        </div>
      </div>

      <div className="similar-jobs-section">
        <h3>Similar Jobs</h3>
        <p>More opportunities that might interest you will be displayed here.</p>
      </div>
    </div>
  );
};

export default JobDetails;