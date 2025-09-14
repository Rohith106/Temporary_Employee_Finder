import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../utils/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

const ProfileManagement = () => {
  const { user, updateProfile } = useAuth();
  const { success: toastSuccess, error: toastError } = useToast();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('personal');
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    location: '',
    bio: '',
    experience: '',
    education: '',
    skills: '',
    linkedinUrl: '',
    githubUrl: '',
    websiteUrl: ''
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null); // preview URL
  const [resume, setResume] = useState(null);

  const computeCompletion = () => {
    if (!user) return 0;
    const fields = ['firstName','lastName','phone','location','bio','experience','education','skills','linkedinUrl','githubUrl'];
    const completed = fields.filter(f => !!user[f] && (Array.isArray(user[f]) ? user[f].length : String(user[f]).trim().length));
    return Math.round((completed.length / fields.length) * 100);
  };
  const profileCompletion = computeCompletion();

  useEffect(() => {
    if (user) {
      setProfileData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        location: user.location || '',
        bio: user.bio || '',
        experience: user.experience || '',
        education: user.education || '',
        skills: Array.isArray(user.skills) ? user.skills.join(', ') : (user.skills || ''),
        linkedinUrl: user.linkedinUrl || '',
        githubUrl: user.githubUrl || '',
        websiteUrl: user.websiteUrl || ''
      });
      // Set existing profile picture preview if available
      if (user.profilePicture) {
        setProfilePicturePreview(user.profilePicture);
      }
    }
  }, [user]);

  useEffect(() => {
    // cleanup object URL
    return () => {
      if (profilePicturePreview && profilePicturePreview.startsWith('blob:')) {
        URL.revokeObjectURL(profilePicturePreview);
      }
    };
  }, [profilePicturePreview]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e, fileType) => {
    const file = e.target.files[0];
    if (file) {
      if (fileType === 'profilePicture') {
        if (!file.type.startsWith('image/')) {
          setMessage('Please upload a valid image file');
          return;
        }
        if (file.size > 2 * 1024 * 1024) {
          setMessage('Image size must be less than 2MB');
          return;
        }
        setProfilePicture(file);
        const previewUrl = URL.createObjectURL(file);
        setProfilePicturePreview(previewUrl);
      } else if (fileType === 'resume') {
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
          setMessage('Please upload a PDF or Word document');
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          setMessage('File size must be less than 5MB');
          return;
        }
        setResume(file);
      }
      setMessage('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const formData = new FormData();
      Object.keys(profileData).forEach(key => {
        if (key === 'skills') {
          const skillsArray = profileData[key].split(',').map(s => s.trim()).filter(s => s);
          // Backend expects string; join with commas (or could send array if handled there)
            formData.append(key, skillsArray.join(','));
        } else {
          formData.append(key, profileData[key]);
        }
      });
      if (profilePicture) formData.append('profilePicture', profilePicture);
      if (resume) formData.append('resume', resume);

      // Accept both /auth/profile or /applicant/profile (auth route used primarily)
      const response = await api.put('/auth/profile', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (response.data.success) {
        const updatedUser = response.data.data?.user || response.data.user; // support either shape
        if (updateProfile && updatedUser) {
          updateProfile(updatedUser);
          if (updatedUser.profilePicture) setProfilePicturePreview(updatedUser.profilePicture);
        }
        setMessage('Profile updated successfully!');
        toastSuccess('Profile updated');
        setProfilePicture(null);
        setResume(null);
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to update profile';
      setMessage(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'personal', label: 'Personal Info', icon: '👤' },
    { id: 'professional', label: 'Professional', icon: '💼' },
    { id: 'files', label: 'Files', icon: '📄' },
    { id: 'social', label: 'Social Links', icon: '🔗' }
  ];

  return (
    <div className="profile-management">
      <div className="profile-header">
        <h2>Profile Management</h2>
        <p>Keep your profile up-to-date to attract the best job opportunities</p>
      </div>

      {message && (
        <div className={`message ${message.toLowerCase().includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="profile-container">
        <div className="profile-sidebar">
          <div className="profile-summary">
            <div className="profile-avatar">
              {profilePicturePreview ? (
                <img src={profilePicturePreview} alt="Profile" />
              ) : (
                <div className="avatar-placeholder">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </div>
              )}
            </div>
            <h3>{user?.firstName} {user?.lastName}</h3>
            <p>{user?.email}</p>
            <div className="profile-completion">
              <div className="completion-bar">
                <div className="completion-fill" style={{ width: `${profileCompletion}%` }}></div>
              </div>
              <span className="completion-text">Profile {profileCompletion}% complete</span>
            </div>
            {user?.resume && (
              <div className="resume-link">
                <a href={user.resume} target="_blank" rel="noopener noreferrer">View Current Resume</a>
              </div>
            )}
          </div>

          <div className="profile-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="tab-icon">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="profile-content">
          <form onSubmit={handleSubmit}>
            {activeTab === 'personal' && (
              <div className="tab-content">
                <h3>Personal Information</h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="firstName">First Name *</label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={profileData.firstName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="lastName">Last Name *</label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={profileData.lastName}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="email">Email *</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={profileData.email}
                      onChange={handleInputChange}
                      required
                      disabled
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="phone">Phone Number</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={profileData.phone}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label htmlFor="location">Location</label>
                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={profileData.location}
                      onChange={handleInputChange}
                      placeholder="City, State/Country"
                    />
                  </div>
                  <div className="form-group full-width">
                    <label htmlFor="bio">Professional Bio</label>
                    <textarea
                      id="bio"
                      name="bio"
                      value={profileData.bio}
                      onChange={handleInputChange}
                      rows="4"
                      placeholder="Write a brief description about yourself and your career goals..."
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'professional' && (
              <div className="tab-content">
                <h3>Professional Information</h3>
                <div className="form-group">
                  <label htmlFor="experience">Work Experience</label>
                  <textarea
                    id="experience"
                    name="experience"
                    value={profileData.experience}
                    onChange={handleInputChange}
                    rows="6"
                    placeholder="Describe your work experience, including company names, positions, and key achievements..."
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="education">Education</label>
                  <textarea
                    id="education"
                    name="education"
                    value={profileData.education}
                    onChange={handleInputChange}
                    rows="4"
                    placeholder="List your educational background, including degrees, institutions, and relevant coursework..."
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="skills">Skills</label>
                  <input
                    type="text"
                    id="skills"
                    name="skills"
                    value={profileData.skills}
                    onChange={handleInputChange}
                    placeholder="JavaScript, React, Node.js, Python (comma separated)"
                  />
                  <small>Enter skills separated by commas</small>
                </div>
              </div>
            )}

            {activeTab === 'files' && (
              <div className="tab-content">
                <h3>Files & Documents</h3>
                <div className="file-section">
                  <div className="form-group">
                    <label htmlFor="profilePicture">Profile Picture</label>
                    <div className="file-upload">
                      <input
                        type="file"
                        id="profilePicture"
                        accept="image/*"
                        onChange={(e) => handleFileChange(e, 'profilePicture')}
                      />
                      <div className="file-info">
                        {profilePicture ? (
                          <p>Selected: {profilePicture.name}</p>
                        ) : user?.profilePicture ? (
                          <p>Current profile picture uploaded</p>
                        ) : (
                          <p>No profile picture uploaded</p>
                        )}
                      </div>
                    </div>
                    {profilePicturePreview && (
                      <div className="image-preview">
                        <img src={profilePicturePreview} alt="Preview" />
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label htmlFor="resume">Resume/CV</label>
                    <div className="file-upload">
                      <input
                        type="file"
                        id="resume"
                        accept=".pdf,.doc,.docx"
                        onChange={(e) => handleFileChange(e, 'resume')}
                      />
                      <div className="file-info">
                        {resume ? (
                          <p>Selected: {resume.name}</p>
                        ) : user?.resume ? (
                          <p>Current resume uploaded</p>
                        ) : (
                          <p>No resume uploaded</p>
                        )}
                      </div>
                    </div>
                    {user?.resume && (
                      <div className="resume-link-inline">
                        <a href={user.resume} target="_blank" rel="noopener noreferrer">Open Resume</a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'social' && (
              <div className="tab-content">
                <h3>Social Links</h3>
                <div className="form-group">
                  <label htmlFor="linkedinUrl">LinkedIn Profile</label>
                  <input
                    type="url"
                    id="linkedinUrl"
                    name="linkedinUrl"
                    value={profileData.linkedinUrl}
                    onChange={handleInputChange}
                    placeholder="https://linkedin.com/in/your-profile"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="githubUrl">GitHub Profile</label>
                  <input
                    type="url"
                    id="githubUrl"
                    name="githubUrl"
                    value={profileData.githubUrl}
                    onChange={handleInputChange}
                    placeholder="https://github.com/your-username"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="websiteUrl">Personal Website</label>
                  <input
                    type="url"
                    id="websiteUrl"
                    name="websiteUrl"
                    value={profileData.websiteUrl}
                    onChange={handleInputChange}
                    placeholder="https://your-website.com"
                  />
                </div>
              </div>
            )}

            <div className="form-actions">
              <button type="submit" disabled={loading} className="btn btn-primary">
                {loading ? <LoadingSpinner size="small" /> : 'Save Changes'}
              </button>
              <button type="button" className="btn btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileManagement;