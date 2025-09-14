import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Header = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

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
  };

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
        <div className="header-logo">
          <Link to="/" className="header-logo" onClick={closeMenu}>
            <i className="fas fa-briefcase"></i>
            <span>JobPortal</span>
          </Link>
        </div>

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
                      <Link to="/admin/users" className="nav-link">
                        <i className="fas fa-users"></i>
                        Users
                      </Link>
                      <Link to="/admin/jobs" className="nav-link">
                        <i className="fas fa-briefcase"></i>
                        Jobs
                      </Link>
                    </>
                  )}
                  
                  {user.role === 'recruiter' && (
                    <>
                      <Link to="/recruiter/post-job" className="nav-link">
                        <i className="fas fa-plus"></i>
                        Post Job
                      </Link>
                      <Link to="/recruiter/my-jobs" className="nav-link">
                        <i className="fas fa-list"></i>
                        My Jobs
                      </Link>
                      <Link to="/recruiter/applications" className="nav-link">
                        <i className="fas fa-file-alt"></i>
                        Applications
                      </Link>
                    </>
                  )}
                  
                  {user.role === 'applicant' && (
                    <>
                      <Link to="/applicant/profile" className="nav-link">
                        <i className="fas fa-user"></i>
                        Profile
                      </Link>
                      <Link to="/applicant/applications" className="nav-link">
                        <i className="fas fa-file-alt"></i>
                        My Applications
                      </Link>
                    </>
                  )}
                  
                  {/* User dropdown */}
                  <div className="user-dropdown">
                    <button className="user-button">
                      <div className="user-avatar">
                        {user.profilePicture ? (
                          <img src={user.profilePicture} alt="Profile" />
                        ) : (
                          <i className="fas fa-user"></i>
                        )}
                      </div>
                      <span className="user-name">
                        {user.firstName} {user.lastName}
                      </span>
                      <i className="fas fa-chevron-down"></i>
                    </button>
                    
                    <div className="dropdown-menu">
                      <div className="dropdown-header">
                        <div className="user-info">
                          <p className="user-full-name">{user.firstName} {user.lastName}</p>
                          <p className="user-email">{user.email}</p>
                          <span className="user-role">{user.role}</span>
                        </div>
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
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Mobile Menu Button */}
          <button 
            className={`mobile-menu-btn ${isMenuOpen ? 'active' : ''}`}
            onClick={toggleMenu}
            aria-label="Toggle menu"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>

        {/* Mobile Navigation */}
        <nav className={`nav-mobile ${isMenuOpen ? 'active' : ''}`}>
          <div className="mobile-nav-content">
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
                <Link to="/register" className="mobile-nav-link" onClick={closeMenu}>
                  <i className="fas fa-user-plus"></i>
                  Sign Up
                </Link>
              </>
            ) : (
              <>
                <div className="mobile-user-info">
                  <div className="mobile-user-avatar">
                    {user.profilePicture ? (
                      <img src={user.profilePicture} alt="Profile" />
                    ) : (
                      <i className="fas fa-user"></i>
                    )}
                  </div>
                  <div className="mobile-user-details">
                    <p className="mobile-user-name">{user.firstName} {user.lastName}</p>
                    <p className="mobile-user-email">{user.email}</p>
                    <span className="mobile-user-role">{user.role}</span>
                  </div>
                </div>
                
                <div className="mobile-nav-divider"></div>
                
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
                
                <div className="mobile-nav-divider"></div>
                
                <Link to="/profile" className="mobile-nav-link" onClick={closeMenu}>
                  <i className="fas fa-user-edit"></i>
                  Edit Profile
                </Link>
                
                <button onClick={handleLogout} className="mobile-nav-link logout">
                  <i className="fas fa-sign-out-alt"></i>
                  Logout
                </button>
              </>
            )}
          </div>
        </nav>

        {/* Mobile Menu Overlay */}
        {isMenuOpen && (
          <div className="mobile-menu-overlay" onClick={closeMenu}></div>
        )}
      </div>
    </header>
  );
};

export default Header;