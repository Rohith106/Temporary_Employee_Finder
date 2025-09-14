import React, { useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { api } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';

const ApplicationForm = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [applicationData, setApplicationData] = useState({
    coverLetter: '',
    resume: null,
    portfolioUrl: '',
    availabilityDate: '',
    salaryExpectation: '',
    additionalInfo: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setApplicationData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type and size
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        setMessage('Please upload a PDF or Word document for your resume.');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setMessage('File size must be less than 5MB.');
        return;
      }

      setApplicationData(prev => ({
        ...prev,
        resume: file
      }));
      setMessage('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('jobId', jobId);
      formData.append('coverLetter', applicationData.coverLetter);
      formData.append('portfolioUrl', applicationData.portfolioUrl);
      formData.append('availabilityDate', applicationData.availabilityDate);
      formData.append('salaryExpectation', applicationData.salaryExpectation);
      formData.append('additionalInfo', applicationData.additionalInfo);
      
      if (applicationData.resume) {
        formData.append('resume', applicationData.resume);
      }

      const response = await api.post('/applicant/apply', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        setMessage('Application submitted successfully!');
        setTimeout(() => {
          navigate('/applications');
        }, 2000);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="application-form">
        <div className="auth-required">
          <h2>Login Required</h2>
          <p>Please log in to apply for this job.</p>
          <button 
            className="btn btn-primary"
            onClick={() => navigate('/login')}
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="application-form">
      <div className="application-form-header">
        <h2>Apply for Job</h2>
        <p>Fill out the form below to submit your application</p>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="application-container">
        <div className="applicant-info-section">
          <h3>Your Information</h3>
          <div className="info-summary">
            <div className="info-item">
              <span className="label">Name:</span>
              <span className="value">{user.firstName} {user.lastName}</span>
            </div>
            <div className="info-item">
              <span className="label">Email:</span>
              <span className="value">{user.email}</span>
            </div>
            <div className="info-item">
              <span className="label">Phone:</span>
              <span className="value">{user.phone || 'Not provided'}</span>
            </div>
          </div>
          <button 
            className="btn btn-link"
            onClick={() => navigate('/profile')}
          >
            Update Profile Information
          </button>
        </div>

        <form onSubmit={handleSubmit} className="application-details-form">
          <div className="form-section">
            <h3>Application Details</h3>
            
            <div className="form-group">
              <label htmlFor="coverLetter">Cover Letter *</label>
              <textarea
                id="coverLetter"
                name="coverLetter"
                value={applicationData.coverLetter}
                onChange={handleInputChange}
                required
                rows="8"
                placeholder="Write a compelling cover letter explaining why you're interested in this position and how your skills and experience make you a great fit..."
              />
              <div className="character-count">
                {applicationData.coverLetter.length} characters
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="resume">Resume/CV *</label>
              <div className="file-upload-section">
                <input
                  type="file"
                  id="resume"
                  name="resume"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx"
                  required
                />
                <div className="file-upload-info">
                  <p>Upload your resume in PDF or Word format (max 5MB)</p>
                  {applicationData.resume && (
                    <p className="selected-file">
                      Selected: {applicationData.resume.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="portfolioUrl">Portfolio/Website URL</label>
              <input
                type="url"
                id="portfolioUrl"
                name="portfolioUrl"
                value={applicationData.portfolioUrl}
                onChange={handleInputChange}
                placeholder="https://your-portfolio.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="availabilityDate">Availability Date</label>
              <input
                type="date"
                id="availabilityDate"
                name="availabilityDate"
                value={applicationData.availabilityDate}
                onChange={handleInputChange}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="form-group">
              <label htmlFor="salaryExpectation">Salary Expectation</label>
              <input
                type="text"
                id="salaryExpectation"
                name="salaryExpectation"
                value={applicationData.salaryExpectation}
                onChange={handleInputChange}
                placeholder="e.g., $70,000 - $90,000 or Negotiable"
              />
            </div>

            <div className="form-group">
              <label htmlFor="additionalInfo">Additional Information</label>
              <textarea
                id="additionalInfo"
                name="additionalInfo"
                value={applicationData.additionalInfo}
                onChange={handleInputChange}
                rows="4"
                placeholder="Any additional information you'd like to share (certifications, achievements, etc.)"
              />
            </div>
          </div>

          <div className="form-section">
            <h3>Application Checklist</h3>
            <div className="checklist">
              <div className="checklist-item">
                <input type="checkbox" id="confirm-info" required />
                <label htmlFor="confirm-info">
                  I confirm that all the information provided is accurate and complete
                </label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="confirm-eligibility" required />
                <label htmlFor="confirm-eligibility">
                  I confirm that I am eligible to work in the location specified for this job
                </label>
              </div>
              <div className="checklist-item">
                <input type="checkbox" id="agree-terms" required />
                <label htmlFor="agree-terms">
                  I agree to the terms and conditions and privacy policy
                </label>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="btn btn-secondary"
              onClick={() => navigate(-1)}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? <LoadingSpinner size="small" /> : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>

      <div className="application-tips">
        <h3>💡 Application Tips</h3>
        <ul>
          <li>Tailor your cover letter to the specific job and company</li>
          <li>Highlight relevant skills and experiences that match the job requirements</li>
          <li>Ensure your resume is up-to-date and properly formatted</li>
          <li>Double-check all information before submitting</li>
          <li>Include a portfolio link if you have relevant work samples</li>
        </ul>
      </div>
    </div>
  );
};

export default ApplicationForm;