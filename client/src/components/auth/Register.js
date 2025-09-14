import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail, isValidPhone, validatePassword } from '../../utils/helpers';
import LoadingSpinner from '../common/LoadingSpinner';

const Register = () => {
  const { register, loading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    role: searchParams.get('role') || 'applicant',
    companyName: '',
    companyWebsite: '',
    agreedToTerms: false
  });

  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: [] });

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const inputValue = type === 'checkbox' ? checked : value;

    setFormData(prev => ({
      ...prev,
      [name]: inputValue
    }));

    // Clear field error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    // Check password strength in real-time
    if (name === 'password') {
      const passwordValidation = validatePassword(value);
      setPasswordStrength({
        score: passwordValidation.isValid ? 4 : Math.max(0, 4 - passwordValidation.errors.length),
        feedback: passwordValidation.errors
      });
    }
  };

  const validateForm = () => {
    const errors = {};

    // First name validation
    if (!formData.firstName.trim()) {
      errors.firstName = 'First name is required';
    } else if (formData.firstName.trim().length < 2) {
      errors.firstName = 'First name must be at least 2 characters long';
    }

    // Last name validation
    if (!formData.lastName.trim()) {
      errors.lastName = 'Last name is required';
    } else if (formData.lastName.trim().length < 2) {
      errors.lastName = 'Last name must be at least 2 characters long';
    }

    // Email validation
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Phone validation (optional but must be valid if provided)
    if (formData.phone && !isValidPhone(formData.phone)) {
      errors.phone = 'Please enter a valid phone number';
    }

    // Password validation
    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      errors.password = passwordValidation.errors[0]; // Show first error
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    // Role-specific validation
    if (formData.role === 'recruiter') {
      if (!formData.companyName.trim()) {
        errors.companyName = 'Company name is required for recruiters';
      }
      if (formData.companyWebsite && !formData.companyWebsite.startsWith('http')) {
        errors.companyWebsite = 'Please enter a valid website URL (starting with http:// or https://)';
      }
    }

    // Terms agreement validation
    if (!formData.agreedToTerms) {
      errors.agreedToTerms = 'You must agree to the terms and conditions';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      // Prepare data for submission
      const submitData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        role: formData.role,
        phone: formData.phone.trim() || undefined
      };

      // Add recruiter-specific fields
      if (formData.role === 'recruiter') {
        submitData.companyName = formData.companyName.trim();
        if (formData.companyWebsite.trim()) {
          submitData.companyWebsite = formData.companyWebsite.trim();
        }
      }

      const result = await register(submitData);

      if (result.success) {
        navigate('/');
      }
    } catch (err) {
      console.error('Registration error:', err);
    }
  };

  const getPasswordStrengthClass = () => {
    if (passwordStrength.score <= 1) return 'weak';
    if (passwordStrength.score <= 2) return 'fair';
    if (passwordStrength.score <= 3) return 'good';
    return 'strong';
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength.score <= 1) return 'Weak';
    if (passwordStrength.score <= 2) return 'Fair';
    if (passwordStrength.score <= 3) return 'Good';
    return 'Strong';
  };

  if (loading) {
    return <LoadingSpinner message="Creating your account..." />;
  }

  return (
    <div className="auth-page">
      <div className="container">
        <div className="auth-container">
          <div className="auth-card register-card">
            {/* Header */}
            <div className="auth-header">
              <div className="auth-logo">
                <i className="fas fa-briefcase"></i>
                <span>JobPortal</span>
              </div>
              <h1>Create Your Account</h1>
              <p>Join our community and start your career journey</p>
            </div>

            {/* Role Selection */}
            <div className="role-selection">
              <h3>I want to:</h3>
              <div className="role-options">
                <label className={`role-option ${formData.role === 'applicant' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="role"
                    value="applicant"
                    checked={formData.role === 'applicant'}
                    onChange={handleInputChange}
                  />
                  <div className="role-content">
                    <i className="fas fa-user"></i>
                    <span>Find Jobs</span>
                    <small>I'm looking for job opportunities</small>
                  </div>
                </label>
                <label className={`role-option ${formData.role === 'recruiter' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="role"
                    value="recruiter"
                    checked={formData.role === 'recruiter'}
                    onChange={handleInputChange}
                  />
                  <div className="role-content">
                    <i className="fas fa-building"></i>
                    <span>Hire Talent</span>
                    <small>I'm looking to hire employees</small>
                  </div>
                </label>
              </div>
            </div>

            {/* Registration Form */}
            <form onSubmit={handleSubmit} className="auth-form">
              {/* Display general error */}
              {error && (
                <div className="alert alert-error">
                  <i className="fas fa-exclamation-circle"></i>
                  <span>{error}</span>
                </div>
              )}

              {/* Name Fields */}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="firstName" className="form-label">
                    <i className="fas fa-user"></i>
                    First Name *
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={`form-input ${formErrors.firstName ? 'error' : ''}`}
                    placeholder="Enter your first name"
                    autoComplete="given-name"
                  />
                  {formErrors.firstName && (
                    <span className="form-error">
                      <i className="fas fa-exclamation-triangle"></i>
                      {formErrors.firstName}
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="lastName" className="form-label">
                    <i className="fas fa-user"></i>
                    Last Name *
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={`form-input ${formErrors.lastName ? 'error' : ''}`}
                    placeholder="Enter your last name"
                    autoComplete="family-name"
                  />
                  {formErrors.lastName && (
                    <span className="form-error">
                      <i className="fas fa-exclamation-triangle"></i>
                      {formErrors.lastName}
                    </span>
                  )}
                </div>
              </div>

              {/* Email Field */}
              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  <i className="fas fa-envelope"></i>
                  Email Address *
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`form-input ${formErrors.email ? 'error' : ''}`}
                  placeholder="Enter your email address"
                  autoComplete="email"
                />
                {formErrors.email && (
                  <span className="form-error">
                    <i className="fas fa-exclamation-triangle"></i>
                    {formErrors.email}
                  </span>
                )}
              </div>

              {/* Phone Field */}
              <div className="form-group">
                <label htmlFor="phone" className="form-label">
                  <i className="fas fa-phone"></i>
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className={`form-input ${formErrors.phone ? 'error' : ''}`}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                />
                {formErrors.phone && (
                  <span className="form-error">
                    <i className="fas fa-exclamation-triangle"></i>
                    {formErrors.phone}
                  </span>
                )}
              </div>

              {/* Company Fields (for recruiters) */}
              {formData.role === 'recruiter' && (
                <>
                  <div className="form-group">
                    <label htmlFor="companyName" className="form-label">
                      <i className="fas fa-building"></i>
                      Company Name *
                    </label>
                    <input
                      type="text"
                      id="companyName"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleInputChange}
                      className={`form-input ${formErrors.companyName ? 'error' : ''}`}
                      placeholder="Enter your company name"
                      autoComplete="organization"
                    />
                    {formErrors.companyName && (
                      <span className="form-error">
                        <i className="fas fa-exclamation-triangle"></i>
                        {formErrors.companyName}
                      </span>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="companyWebsite" className="form-label">
                      <i className="fas fa-globe"></i>
                      Company Website
                    </label>
                    <input
                      type="url"
                      id="companyWebsite"
                      name="companyWebsite"
                      value={formData.companyWebsite}
                      onChange={handleInputChange}
                      className={`form-input ${formErrors.companyWebsite ? 'error' : ''}`}
                      placeholder="https://yourcompany.com"
                      autoComplete="url"
                    />
                    {formErrors.companyWebsite && (
                      <span className="form-error">
                        <i className="fas fa-exclamation-triangle"></i>
                        {formErrors.companyWebsite}
                      </span>
                    )}
                  </div>
                </>
              )}

              {/* Password Fields */}
              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  <i className="fas fa-lock"></i>
                  Password *
                </label>
                <div className="password-input-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={`form-input ${formErrors.password ? 'error' : ''}`}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
                
                {/* Password Strength Indicator */}
                {formData.password && (
                  <div className="password-strength">
                    <div className="strength-bar">
                      <div 
                        className={`strength-fill ${getPasswordStrengthClass()}`}
                        style={{ width: `${(passwordStrength.score / 4) * 100}%` }}
                      ></div>
                    </div>
                    <span className={`strength-text ${getPasswordStrengthClass()}`}>
                      {getPasswordStrengthText()}
                    </span>
                  </div>
                )}

                {formErrors.password && (
                  <span className="form-error">
                    <i className="fas fa-exclamation-triangle"></i>
                    {formErrors.password}
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword" className="form-label">
                  <i className="fas fa-lock"></i>
                  Confirm Password *
                </label>
                <div className="password-input-container">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className={`form-input ${formErrors.confirmPassword ? 'error' : ''}`}
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`fas ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
                {formErrors.confirmPassword && (
                  <span className="form-error">
                    <i className="fas fa-exclamation-triangle"></i>
                    {formErrors.confirmPassword}
                  </span>
                )}
              </div>

              {/* Terms Agreement */}
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="agreedToTerms"
                    checked={formData.agreedToTerms}
                    onChange={handleInputChange}
                    className="checkbox-input"
                  />
                  <span className="checkbox-custom"></span>
                  <span className="checkbox-text">
                    I agree to the{' '}
                    <Link to="/terms-of-service" target="_blank" className="link">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy-policy" target="_blank" className="link">
                      Privacy Policy
                    </Link>
                  </span>
                </label>
                {formErrors.agreedToTerms && (
                  <span className="form-error">
                    <i className="fas fa-exclamation-triangle"></i>
                    {formErrors.agreedToTerms}
                  </span>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Creating Account...
                  </>
                ) : (
                  <>
                    <i className="fas fa-user-plus"></i>
                    Create Account
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="auth-footer">
              <p>
                Already have an account?{' '}
                <Link to="/login" className="auth-link">
                  Sign in here
                </Link>
              </p>
            </div>
          </div>

          {/* Side Content */}
          <div className="auth-side-content">
            <div className="side-content-inner">
              <h2>Join Our Community</h2>
              <p>
                Start your journey with us and discover endless opportunities 
                for career growth and professional development.
              </p>
              
              <div className="stats-grid">
                <div className="stat-item">
                  <div className="stat-number">10K+</div>
                  <div className="stat-label">Active Jobs</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">50K+</div>
                  <div className="stat-label">Job Seekers</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">5K+</div>
                  <div className="stat-label">Companies</div>
                </div>
                <div className="stat-item">
                  <div className="stat-number">95%</div>
                  <div className="stat-label">Success Rate</div>
                </div>
              </div>

              <div className="benefits-list">
                <div className="benefit-item">
                  <i className="fas fa-rocket"></i>
                  <div>
                    <h4>Fast & Easy</h4>
                    <p>Quick registration process to get you started</p>
                  </div>
                </div>
                <div className="benefit-item">
                  <i className="fas fa-shield-alt"></i>
                  <div>
                    <h4>Secure & Private</h4>
                    <p>Your data is protected with industry-standard security</p>
                  </div>
                </div>
                <div className="benefit-item">
                  <i className="fas fa-users"></i>
                  <div>
                    <h4>Community Driven</h4>
                    <p>Join a thriving community of professionals</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;