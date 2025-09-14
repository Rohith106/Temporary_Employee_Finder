import React, { useState, useEffect } from 'react';
import { api, applicationAPI } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { formatDate, formatSalary, normalizeSkills } from '../../utils/helpers';

const JobSearch = () => {
  const [jobs, setJobs] = useState([]);
  const [applyingJobIds, setApplyingJobIds] = useState(new Set());
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    type: '',
    location: '',
    experienceLevel: '',
    salaryRange: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const jobsPerPage = 10;

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    filterJobs();
  }, [jobs, searchQuery, filters]);

  const fetchJobs = async () => {
    try {
      const response = await api.get('/applicant/jobs');
      const list = response.data?.data?.jobs || response.data.jobs || [];
      // Normalize hasApplied flag pass-through; ensure skills array present
      const normalized = list.map(j => ({
        ...j,
        applicationCount: j.applicationCount ?? j.applicationsCount ?? 0,
        views: j.views ?? j.viewCount ?? 0,
        jobType: j.jobType || j.type,
        hasApplied: !!j.hasApplied,
        skillsRequired: Array.isArray(j.skillsRequired) ? j.skillsRequired : normalizeSkills(j.skillsRequired)
      }));
      setJobs(normalized);
    } catch (error) {
      console.error('Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  const filterJobs = () => {
    let filtered = jobs.filter(job => job.status ? job.status === 'active' : (job.isActive !== false));

    // Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(job =>
        job.title.toLowerCase().includes(query) ||
        job.description.toLowerCase().includes(query) ||
        job.skillsRequired?.some(skill => skill.toLowerCase().includes(query))
      );
    }

    // Category filter
    if (filters.category) {
      filtered = filtered.filter(job => job.category === filters.category);
    }

    // Type filter
    if (filters.type) {
  filtered = filtered.filter(job => (job.type || job.jobType) === filters.type);
    }

    // Location filter
    if (filters.location) {
      filtered = filtered.filter(job => 
        job.location.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    // Experience level filter
    if (filters.experienceLevel) {
      filtered = filtered.filter(job => job.experienceLevel === filters.experienceLevel);
    }

    // Normalize each job before storing (skills array, salary unified)
    const mapped = filtered.map(job => {
      const skills = Array.isArray(job.skillsRequired) ? job.skillsRequired : normalizeSkills(job.skillsRequired);
      const salaryValue = job.salary != null ? job.salary : (job.salaryMin || job.salaryMax ? { min: job.salaryMin, max: job.salaryMax } : null);
      return { ...job, skillsRequired: skills, _displaySalary: salaryValue, type: job.type || job.jobType };
    });
    setFilteredJobs(mapped);
    setCurrentPage(1);
  };

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      type: '',
      location: '',
      experienceLevel: '',
      salaryRange: ''
    });
    setSearchQuery('');
  };

  // Pagination
  const indexOfLastJob = currentPage * jobsPerPage;
  const indexOfFirstJob = indexOfLastJob - jobsPerPage;
  const currentJobs = filteredJobs.slice(indexOfFirstJob, indexOfLastJob);
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);

  const handleApply = async (job) => {
    if (job.hasApplied || applyingJobIds.has(job.id)) return;
    // Optimistic path: mark applying & applied
    setApplyingJobIds(prev => new Set([...prev, job.id]));
    setJobs(prev => prev.map(j => j.id === job.id ? { ...j, hasApplied: true, applicationCount: (j.applicationCount || 0) + 1 } : j));
    setFilteredJobs(prev => prev.map(j => j.id === job.id ? { ...j, hasApplied: true, applicationCount: (j.applicationCount || 0) + 1 } : j));
    try {
      const payload = { jobId: job.id, coverLetter: 'Applied via list view quick apply.' };
      const resp = await applicationAPI.applyForJob(payload);
      if (!resp.data?.success) throw new Error(resp.data?.message || 'Apply failed');
      // Reconcile count with authoritative backend by refetching the single job (silent)
      try {
        const fresh = await api.get(`/applicant/jobs/${job.id}`);
        const jobData = fresh.data?.data?.job || fresh.data?.job;
        if (jobData) {
          setJobs(prev => prev.map(j => j.id === job.id ? { ...j, applicationCount: jobData.applicationCount ?? jobData.applicationsCount ?? j.applicationCount } : j));
          setFilteredJobs(prev => prev.map(j => j.id === job.id ? { ...j, applicationCount: jobData.applicationCount ?? jobData.applicationsCount ?? j.applicationCount } : j));
        }
      } catch (_) { /* ignore reconciliation errors */ }
    } catch (e) {
      // Rollback
      setJobs(prev => prev.map(j => j.id === job.id ? { ...j, hasApplied: false, applicationCount: Math.max((j.applicationCount || 1) - 1, 0) } : j));
      setFilteredJobs(prev => prev.map(j => j.id === job.id ? { ...j, hasApplied: false, applicationCount: Math.max((j.applicationCount || 1) - 1, 0) } : j));
      console.error('Apply failed', e);
    } finally {
      setApplyingJobIds(prev => { const n = new Set(prev); n.delete(job.id); return n; });
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="job-search">
      <div className="job-search-header">
        <h2>Find Your Dream Job</h2>
        <p>Discover opportunities that match your skills and interests</p>
      </div>

      {/* Search Bar */}
      <div className="search-bar">
        <div className="search-input-container">
          <input
            type="text"
            placeholder="Search jobs by title, skills, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          <button className="search-btn">🔍</button>
        </div>
      </div>

      {/* Filters */}
      <div className="job-filters">
        <div className="filter-grid">
          <select
            value={filters.category}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="technology">Technology</option>
            <option value="finance">Finance</option>
            <option value="healthcare">Healthcare</option>
            <option value="education">Education</option>
            <option value="marketing">Marketing</option>
            <option value="sales">Sales</option>
            <option value="operations">Operations</option>
            <option value="design">Design</option>
          </select>

          <select
            value={filters.type}
            onChange={(e) => handleFilterChange('type', e.target.value)}
          >
            <option value="">All Types</option>
            <option value="full-time">Full Time</option>
            <option value="part-time">Part Time</option>
            <option value="contract">Contract</option>
            <option value="freelance">Freelance</option>
            <option value="internship">Internship</option>
          </select>

          <input
            type="text"
            placeholder="Location"
            value={filters.location}
            onChange={(e) => handleFilterChange('location', e.target.value)}
          />

          <select
            value={filters.experienceLevel}
            onChange={(e) => handleFilterChange('experienceLevel', e.target.value)}
          >
            <option value="">All Experience Levels</option>
            <option value="entry">Entry Level</option>
            <option value="mid">Mid Level</option>
            <option value="senior">Senior Level</option>
            <option value="lead">Lead/Manager</option>
            <option value="executive">Executive</option>
          </select>

          <button className="btn btn-secondary" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      </div>

      {/* Results Summary */}
      <div className="search-results-summary">
        <p>
          Showing {indexOfFirstJob + 1}-{Math.min(indexOfLastJob, filteredJobs.length)} of {filteredJobs.length} jobs
          {searchQuery && ` for "${searchQuery}"`}
        </p>
      </div>

      {/* Job Listings */}
      <div className="job-listings">
        {currentJobs.length === 0 ? (
          <div className="empty-state">
            <h3>No jobs found</h3>
            <p>Try adjusting your search criteria or filters.</p>
          </div>
        ) : (
          currentJobs.map(job => (
            <div key={job.id} className="job-card">
              <div className="job-header">
                <div className="company-info">
                  <div className="company-logo">
                    {job.Company?.logo ? (
                      <img src={job.Company.logo} alt={job.Company.name} />
                    ) : (
                      <div className="logo-placeholder">
                        {job.Company?.name?.[0] || 'C'}
                      </div>
                    )}
                  </div>
                  <div className="job-title-info">
                    <h3>{job.title}</h3>
                    <p className="company-name">{job.Company?.name || 'Company Name'}</p>
                    <div className="job-meta">
                      <span className="job-location">📍 {job.location}</span>
                      <span className="job-type">💼 {job.type}</span>
                      <span className="job-posted">🕒 {formatDate(job.createdAt)}</span>
                    </div>
                  </div>
                </div>
                {job.salary && (
                  <div className="job-salary">
                    <span className="salary-amount">{formatSalary(job.salary)}</span>
                  </div>
                )}
              </div>

              <div className="job-content">
                <p className="job-description">
                  {job.description.length > 200 
                    ? `${job.description.substring(0, 200)}...`
                    : job.description
                  }
                </p>

                {job.skillsRequired && job.skillsRequired.length > 0 && (
                  <div className="job-skills">
                    <span className="skills-label">Skills:</span>
                    <div className="skills-list">
                      {job.skillsRequired.slice(0, 5).map((skill, index) => (
                        <span key={index} className="skill-tag">{skill}</span>
                      ))}
                      {job.skillsRequired.length > 5 && (
                        <span className="skill-tag more">+{job.skillsRequired.length - 5} more</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="job-footer">
                <div className="job-stats">
                  <span className="stat">{job.applicationCount || job.applicationsCount || 0} applicants</span>
                  <span className="stat">{job.views || job.viewCount || 0} views</span>
                  <span className="experience-level">{job.experienceLevel} level</span>
                </div>
                <div className="job-actions">
                  <button 
                    className="btn btn-link"
                    onClick={() => window.location.href = `/jobs/${job.id}`}
                  >
                    View Details
                  </button>
                  {job.hasApplied ? (
                    <button className="btn btn-success" disabled>
                      Applied
                    </button>
                  ) : (
                    <button 
                      className="btn btn-primary"
                      disabled={applyingJobIds.has(job.id)}
                      onClick={() => handleApply(job)}
                    >
                      {applyingJobIds.has(job.id) ? 'Applying...' : 'Apply Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-secondary"
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          
          <div className="page-numbers">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                className={`page-btn ${currentPage === page ? 'active' : ''}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            className="btn btn-secondary"
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default JobSearch;