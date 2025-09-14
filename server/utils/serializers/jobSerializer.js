// Central Job Serializer
// Normalizes Job sequelize instance (or plain object) into client contract.
// Provides backward-compatible alias fields temporarily.

function parseSkills(skillsRequired) {
  if (!skillsRequired) return [];
  if (Array.isArray(skillsRequired)) return skillsRequired.filter(Boolean);
  return skillsRequired
    .split(/[,;]\s*/)
    .map(s => s.trim())
    .filter(Boolean);
}

function buildSalary(job) {
  const min = job.salaryMin != null ? Number(job.salaryMin) : null;
  const max = job.salaryMax != null ? Number(job.salaryMax) : null;
  if (min == null && max == null) return null;
  return { min, max, currency: job.currency || 'USD' };
}

function syntheticStatus(job) {
  return job.isActive ? 'active' : 'inactive';
}

function serializeJob(jobInstance, options = {}) {
  if (!jobInstance) return null;
  const raw = typeof jobInstance.toJSON === 'function' ? jobInstance.toJSON() : jobInstance;

  const job = {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    requirements: raw.requirements,
    responsibilities: raw.responsibilities || '',
    skillsRequired: parseSkills(raw.skillsRequired),
    experienceLevel: raw.experienceLevel,
    experienceYears: raw.experienceYears,
    jobType: raw.jobType,
    workMode: raw.workMode,
    location: raw.location,
    salary: buildSalary(raw),
    benefits: raw.benefits || '',
    companyName: raw.companyName,
    companyLogo: raw.companyLogo || null,
    companyWebsite: raw.companyWebsite || null,
    contactEmail: raw.contactEmail || null,
    applicationDeadline: raw.applicationDeadline,
    isActive: !!raw.isActive,
    status: syntheticStatus(raw),
    featured: !!raw.featured,
    urgent: !!raw.urgent,
    views: raw.views || 0,
    applicationCount: raw.applicationCount || 0,
    recruiterId: raw.recruiterId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt
  };

  if (raw.recruiter && (options.includeRecruiter || options.deep)) {
    job.recruiter = {
      id: raw.recruiter.id,
      companyName: raw.recruiter.companyName,
      companyWebsite: raw.recruiter.companyWebsite
    };
  }

  if (raw.applications && (options.includeApplications || options.deep)) {
    job.applications = raw.applications.map(app => ({
      id: app.id,
      status: app.status,
      applicantId: app.applicantId,
      appliedAt: app.appliedAt,
      createdAt: app.createdAt
    }));
  }

  // Backward compatibility aliases (to be deprecated):
  job.type = job.jobType; // legacy
  job.viewCount = job.views; // legacy
  job.applicationsCount = job.applicationCount; // legacy

  return job;
}

function serializeJobs(list, options = {}) {
  if (!Array.isArray(list)) return [];
  return list.map(j => serializeJob(j, options));
}

module.exports = { serializeJob, serializeJobs };
