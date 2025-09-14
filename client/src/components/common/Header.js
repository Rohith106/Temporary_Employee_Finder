import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Header = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
    setIsUserDropdownOpen(false);
  };

  const toggleUserDropdown = () => {
    setIsUserDropdownOpen(prev => !prev);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDashboardLink = () => {
    if (!user) return '/';
    
    switch (user.role) {
      case 'admin':
        return '/admin/dashboard';
      case 'recruiter':
        return '/recruiter/dashboard';
      case 'applicant':
        return '/applicant/dashboard';
      default:
        return '/';
    }
  };

  return (
    <header className="header">
      <div className="header-container">
        {/* Logo */}
        <Link to="/" className="header-logo" onClick={closeMenu}>
          <i className="fas fa-briefcase"></i>
          <span>JobPortal</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="header-nav">
          <ul className="nav-menu">
            <li className="nav-item">
              <Link to="/jobs" className="nav-link">
                <i className="fas fa-search"></i>
                Find Jobs
              </Link>
            </li>
              
            {!isAuthenticated() ? (
              <>
                <li className="nav-item">
                  <Link to="/login" className="nav-link">
                    <i className="fas fa-sign-in-alt"></i>
                    Login
                  </Link>
                </li>
                <li className="nav-item">
                  <Link to="/register" className="btn btn-primary">
                    <i className="fas fa-user-plus"></i>
                    Sign Up
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <Link to={getDashboardLink()} className="nav-link">
                    <i className="fas fa-tachometer-alt"></i>
                    Dashboard
                  </Link>
                </li>
                  
                {/* Role-specific navigation */}
                {user.role === 'admin' && (
                  <>
                    <li className="nav-item">
                      <Link to="/admin/users" className="nav-link">
                        <i className="fas fa-users"></i>
                        Users
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/admin/jobs" className="nav-link">
                        <i className="fas fa-briefcase"></i>
                        Jobs
                      </Link>
                    </li>
                  </>
                )}
                
                {user.role === 'recruiter' && (
                  <>
                    <li className="nav-item">
                      <Link to="/recruiter/post-job" className="nav-link">
                        <i className="fas fa-plus"></i>
                        Post Job
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/recruiter/my-jobs" className="nav-link">
                        <i className="fas fa-list"></i>
                        My Jobs
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/recruiter/applications" className="nav-link">
                        <i className="fas fa-file-alt"></i>
                        Applications
                      </Link>
                    </li>
                  </>
                )}
                
                {user.role === 'applicant' && (
                  <>
                    <li className="nav-item">
                      <Link to="/applicant/profile" className="nav-link">
                        <i className="fas fa-user"></i>
                        Profile
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link to="/applicant/applications" className="nav-link">
                        <i className="fas fa-file-alt"></i>
                        My Applications
                      </Link>
                    </li>
                  </>
                )}
                
                {/* Always-visible logout link */}
                <li className="nav-item">
                  <button onClick={handleLogout} className="nav-link logout">
                    <i className="fas fa-sign-out-alt"></i>
                    Logout
                  </button>
                </li>
                {/* User dropdown */}
                <li className={`nav-item nav-dropdown ${isUserDropdownOpen ? 'open' : ''}`} ref={dropdownRef}>
                  <button className="nav-link dropdown-toggle" onClick={toggleUserDropdown} aria-expanded={isUserDropdownOpen}>
                    <div className="user-avatar">
                      {user.profilePicture ? (
                        <img src={user.profilePicture} alt="Profile" />
                      ) : (
                        <i className="fas fa-user"></i>
                      )}
                    </div>
                    <span>{user.firstName}</span>
                    <i className="fas fa-chevron-down"></i>
                  </button>
                  <div className={`dropdown-menu ${isUserDropdownOpen ? 'show' : ''}`}>
                    <div className="dropdown-header">
                      <p className="user-name">{user.firstName} {user.lastName}</p>
                      <p className="user-email">{user.email}</p>
                      <span className="user-role badge">{user.role}</span>
                    </div>
                    
                    <div className="dropdown-divider"></div>
                    
                    <Link to="/profile" className="dropdown-item" onClick={closeMenu}>
                      <i className="fas fa-user-edit"></i>
                      Edit Profile
                    </Link>
                    
                    <Link to="/settings" className="dropdown-item" onClick={closeMenu}>
                      <i className="fas fa-cog"></i>
                      Settings
                    </Link>
                    
                    <div className="dropdown-divider"></div>
                    
                    <button onClick={handleLogout} className="dropdown-item logout">
                      <i className="fas fa-sign-out-alt"></i>
                      Logout
                    </button>
                  </div>
                </li>
              </>
            )}
          </ul>
        </nav>

        {/* Mobile Menu Button */}
        <button 
          className={`mobile-menu-btn ${isMenuOpen ? 'active' : ''}`}
          onClick={toggleMenu}
          aria-label="Toggle mobile menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      {/* Mobile Navigation */}
      <nav className={`mobile-nav ${isMenuOpen ? 'active' : ''}`}>
        <div className="mobile-nav-content">
          <div className="mobile-nav-links">
            <Link to="/jobs" className="mobile-nav-link" onClick={closeMenu}>
              <i className="fas fa-search"></i>
              Find Jobs
            </Link>
              
            {!isAuthenticated() ? (
              <>
                <Link to="/login" className="mobile-nav-link" onClick={closeMenu}>
                  <i className="fas fa-sign-in-alt"></i>
                  Login
                </Link>
                <Link to="/register" className="mobile-nav-link primary" onClick={closeMenu}>
                  <i className="fas fa-user-plus"></i>
                  Sign Up
                </Link>
              </>
            ) : (
              <>
                <Link to={getDashboardLink()} className="mobile-nav-link" onClick={closeMenu}>
                  <i className="fas fa-tachometer-alt"></i>
                  Dashboard
                </Link>
                  
                {/* Role-specific mobile navigation */}
                {user.role === 'admin' && (
                  <>
                    <Link to="/admin/users" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-users"></i>
                      Users
                    </Link>
                    <Link to="/admin/jobs" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-briefcase"></i>
                      Jobs
                    </Link>
                  </>
                )}
                
                {user.role === 'recruiter' && (
                  <>
                    <Link to="/recruiter/post-job" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-plus"></i>
                      Post Job
                    </Link>
                    <Link to="/recruiter/my-jobs" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-list"></i>
                      My Jobs
                    </Link>
                    <Link to="/recruiter/applications" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-file-alt"></i>
                      Applications
                    </Link>
                  </>
                )}
                
                {user.role === 'applicant' && (
                  <>
                    <Link to="/applicant/profile" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-user"></i>
                      Profile
                    </Link>
                    <Link to="/applicant/applications" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-file-alt"></i>
                      My Applications
                    </Link>
                  </>
                )}
                
                <div className="mobile-user-section">
                  <div className="mobile-user-info">
                    <div className="user-avatar">
                      {user.profilePicture ? (
                        <img src={user.profilePicture} alt="Profile" />
                      ) : (
                        <i className="fas fa-user"></i>
                      )}
                    </div>
                    <div className="user-details">
                      <p className="user-name">{user.firstName} {user.lastName}</p>
                      <p className="user-email">{user.email}</p>
                      <span className="user-role badge">{user.role}</span>
                    </div>
                  </div>
                  
                  <div className="mobile-user-actions">
                    <Link to="/profile" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-user-edit"></i>
                      Edit Profile
                    </Link>
                    
                    <Link to="/settings" className="mobile-nav-link" onClick={closeMenu}>
                      <i className="fas fa-cog"></i>
                      Settings
                    </Link>
                    
                    <button onClick={handleLogout} className="mobile-nav-link logout">
                      <i className="fas fa-sign-out-alt"></i>
                      Logout
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;