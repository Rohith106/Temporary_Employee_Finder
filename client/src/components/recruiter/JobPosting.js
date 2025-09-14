import React, { useState } from 'react';
import { api } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../common/LoadingSpinner';

const JobPosting = () => {
  const navigate = useNavigate();
  const [jobData, setJobData] = useState({
    title: '',
    description: '',
    requirements: '',
    responsibilities: '',
    location: '',
    salaryMin: '',
    salaryMax: '',
    currency: 'USD',
    jobType: 'full-time',
    workMode: 'onsite',
    experienceLevel: 'mid',
    experienceYears: '',
    skillsRequired: '',
    benefits: '',
    companyName: '',
    companyWebsite: '',
    contactEmail: '',
    applicationDeadline: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [validationErrors, setValidationErrors] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setJobData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setValidationErrors([]);

    try {
      const cleanedSkills = jobData.skillsRequired
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .join(', ');

      const payload = {
        ...jobData,
        skillsRequired: cleanedSkills,
        salaryMin: jobData.salaryMin || undefined,
        salaryMax: jobData.salaryMax || undefined,
        experienceYears: jobData.experienceYears || undefined,
        applicationDeadline: jobData.applicationDeadline || undefined
      };
      const response = await api.post('/recruiter/jobs', payload);

      if (response.data.success) {
        setMessage('Job posted successfully!');
        setTimeout(() => navigate('/recruiter/jobs'), 800);
        setJobData({
          title: '', description: '', requirements: '', responsibilities: '', location: '', salaryMin: '', salaryMax: '', currency: 'USD', jobType: 'full-time', workMode: 'onsite', experienceLevel: 'mid', experienceYears: '', skillsRequired: '', benefits: '', companyName: '', companyWebsite: '', contactEmail: '', applicationDeadline: ''
        });
      }
    } catch (error) {
      if (error.response?.data?.errors) {
        setValidationErrors(error.response.data.errors);
      }
      setMessage(error.response?.data?.message || 'Failed to post job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="job-posting">
      <div className="job-posting-header">
        <h2>Post New Job</h2>
        <p>Fill in the details to post a new job opening</p>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}
      {validationErrors.length > 0 && (
        <div className="validation-errors">
          <ul>
            {validationErrors.map((err, idx) => (
              <li key={idx}>{(err.path || err.param)}: {err.msg}</li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={handleSubmit} className="job-posting-form">
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="title">Job Title *</label>
            <input type="text" id="title" name="title" value={jobData.title} onChange={handleChange} required placeholder="e.g. Senior Software Engineer" />
          </div>

            <div className="form-group">
            <label htmlFor="jobType">Job Type *</label>
            <select id="jobType" name="jobType" value={jobData.jobType} onChange={handleChange} required>
              <option value="full-time">Full Time</option>
              <option value="part-time">Part Time</option>
              <option value="contract">Contract</option>
              <option value="freelance">Freelance</option>
              <option value="internship">Internship</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="workMode">Work Mode *</label>
            <select id="workMode" name="workMode" value={jobData.workMode} onChange={handleChange} required>
              <option value="onsite">Onsite</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="experienceLevel">Experience Level *</label>
            <select id="experienceLevel" name="experienceLevel" value={jobData.experienceLevel} onChange={handleChange} required>
              <option value="entry">Entry Level</option>
              <option value="mid">Mid Level</option>
              <option value="senior">Senior Level</option>
              <option value="executive">Executive</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <input type="text" id="location" name="location" value={jobData.location} onChange={handleChange} required placeholder="e.g. New York, NY or Remote" />
          </div>

          <div className="form-group">
            <label htmlFor="salaryMin">Salary Min</label>
            <input type="number" id="salaryMin" name="salaryMin" value={jobData.salaryMin} onChange={handleChange} placeholder="50000" />
          </div>
          <div className="form-group">
            <label htmlFor="salaryMax">Salary Max</label>
            <input type="number" id="salaryMax" name="salaryMax" value={jobData.salaryMax} onChange={handleChange} placeholder="120000" />
          </div>
          <div className="form-group">
            <label htmlFor="currency">Currency</label>
            <input type="text" id="currency" name="currency" value={jobData.currency} onChange={handleChange} maxLength={3} />
          </div>

          <div className="form-group">
            <label htmlFor="applicationDeadline">Application Deadline</label>
            <input type="date" id="applicationDeadline" name="applicationDeadline" value={jobData.applicationDeadline} onChange={handleChange} min={new Date().toISOString().split('T')[0]} />
          </div>

          <div className="form-group">
            <label htmlFor="skillsRequired">Required Skills (comma separated)</label>
            <input type="text" id="skillsRequired" name="skillsRequired" value={jobData.skillsRequired} onChange={handleChange} placeholder="React, Node.js, SQL" />
          </div>

          <div className="form-group">
            <label htmlFor="companyName">Company Name *</label>
            <input type="text" id="companyName" name="companyName" value={jobData.companyName} onChange={handleChange} required placeholder="Acme Corp" />
          </div>
          <div className="form-group">
            <label htmlFor="companyWebsite">Company Website</label>
            <input type="url" id="companyWebsite" name="companyWebsite" value={jobData.companyWebsite} onChange={handleChange} placeholder="https://example.com" />
          </div>
          <div className="form-group">
            <label htmlFor="contactEmail">Contact Email</label>
            <input type="email" id="contactEmail" name="contactEmail" value={jobData.contactEmail} onChange={handleChange} placeholder="hr@example.com" />
          </div>
          <div className="form-group">
            <label htmlFor="experienceYears">Experience Years</label>
            <input type="number" id="experienceYears" name="experienceYears" value={jobData.experienceYears} onChange={handleChange} min={0} max={30} />
          </div>
        </div>

        <div className="form-group full-width">
          <label htmlFor="description">Job Description *</label>
          <textarea id="description" name="description" value={jobData.description} onChange={handleChange} required rows="6" placeholder="Provide a detailed description of the role, responsibilities, and what the candidate will be doing..." />
        </div>

        <div className="form-group full-width">
          <label htmlFor="requirements">Requirements *</label>
            <textarea id="requirements" name="requirements" value={jobData.requirements} onChange={handleChange} required rows="4" placeholder="List the required qualifications, education, experience, and skills..." />
        </div>

        <div className="form-group full-width">
          <label htmlFor="responsibilities">Key Responsibilities</label>
            <textarea id="responsibilities" name="responsibilities" value={jobData.responsibilities} onChange={handleChange} rows="4" placeholder="List main responsibilities..." />
        </div>
        <div className="form-group full-width">
          <label htmlFor="benefits">Benefits & Perks</label>
          <textarea id="benefits" name="benefits" value={jobData.benefits} onChange={handleChange} rows="3" placeholder="Health insurance, flexible hours..." />
        </div>

        <div className="form-actions">
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? <LoadingSpinner size="small" /> : 'Post Job'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setJobData({ title: '', description: '', requirements: '', responsibilities: '', location: '', salaryMin: '', salaryMax: '', currency: 'USD', jobType: 'full-time', workMode: 'onsite', experienceLevel: 'mid', experienceYears: '', skillsRequired: '', benefits: '', companyName: '', companyWebsite: '', contactEmail: '', applicationDeadline: '' })}>Reset Form</button>
        </div>
      </form>
    </div>
  );
};

export default JobPosting;