import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          {/* Company Info */}
          <div className="footer-section">
            <div className="footer-logo">
              <i className="fas fa-briefcase"></i>
              <span>JobPortal</span>
            </div>
            <p className="footer-description">
              Connecting talented individuals with amazing opportunities. 
              Find your dream job or hire the perfect candidate.
            </p>
            <div className="social-links">
              <a href="#" className="social-link" aria-label="Facebook">
                <i className="fab fa-facebook-f"></i>
              </a>
              <a href="#" className="social-link" aria-label="Twitter">
                <i className="fab fa-twitter"></i>
              </a>
              <a href="#" className="social-link" aria-label="LinkedIn">
                <i className="fab fa-linkedin-in"></i>
              </a>
              <a href="#" className="social-link" aria-label="Instagram">
                <i className="fab fa-instagram"></i>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-section">
            <h3 className="footer-title">Quick Links</h3>
            <ul className="footer-links">
              <li>
                <Link to="/jobs">
                  <i className="fas fa-search"></i>
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link to="/register">
                  <i className="fas fa-user-plus"></i>
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/about">
                  <i className="fas fa-info-circle"></i>
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact">
                  <i className="fas fa-envelope"></i>
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* For Employers */}
          <div className="footer-section">
            <h3 className="footer-title">For Employers</h3>
            <ul className="footer-links">
              <li>
                <Link to="/register?role=recruiter">
                  <i className="fas fa-building"></i>
                  Post a Job
                </Link>
              </li>
              <li>
                <Link to="/pricing">
                  <i className="fas fa-dollar-sign"></i>
                  Pricing Plans
                </Link>
              </li>
              <li>
                <Link to="/resources">
                  <i className="fas fa-book"></i>
                  Resources
                </Link>
              </li>
              <li>
                <Link to="/support">
                  <i className="fas fa-headset"></i>
                  Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div className="footer-section">
            <h3 className="footer-title">Resources</h3>
            <ul className="footer-links">
              <li>
                <Link to="/career-advice">
                  <i className="fas fa-lightbulb"></i>
                  Career Advice
                </Link>
              </li>
              <li>
                <Link to="/resume-tips">
                  <i className="fas fa-file-alt"></i>
                  Resume Tips
                </Link>
              </li>
              <li>
                <Link to="/interview-guide">
                  <i className="fas fa-comments"></i>
                  Interview Guide
                </Link>
              </li>
              <li>
                <Link to="/salary-guide">
                  <i className="fas fa-chart-line"></i>
                  Salary Guide
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="footer-section">
            <h3 className="footer-title">Contact Info</h3>
            <div className="contact-info">
              <div className="contact-item">
                <i className="fas fa-map-marker-alt"></i>
                <span>123 Business Ave, Suite 100<br />New York, NY 10001</span>
              </div>
              <div className="contact-item">
                <i className="fas fa-phone"></i>
                <a href="tel:+1234567890">+1 (234) 567-8900</a>
              </div>
              <div className="contact-item">
                <i className="fas fa-envelope"></i>
                <a href="mailto:info@jobportal.com">info@jobportal.com</a>
              </div>
              <div className="contact-item">
                <i className="fas fa-clock"></i>
                <span>Mon - Fri: 9:00 AM - 6:00 PM</span>
              </div>
            </div>
          </div>
        </div>

        {/* Newsletter Signup */}
        <div className="newsletter-section">
          <div className="newsletter-content">
            <div className="newsletter-info">
              <h3>Stay Updated</h3>
              <p>Subscribe to our newsletter for the latest job opportunities and career tips.</p>
            </div>
            <form className="newsletter-form">
              <div className="input-group">
                <input 
                  type="email" 
                  placeholder="Enter your email address"
                  className="newsletter-input"
                  required
                />
                <button type="submit" className="newsletter-btn">
                  <i className="fas fa-paper-plane"></i>
                  Subscribe
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <div className="footer-bottom-content">
            <div className="copyright">
              <p>&copy; {currentYear} JobPortal. All rights reserved.</p>
            </div>
            <div className="footer-bottom-links">
              <Link to="/privacy-policy">Privacy Policy</Link>
              <Link to="/terms-of-service">Terms of Service</Link>
              <Link to="/cookie-policy">Cookie Policy</Link>
              <Link to="/accessibility">Accessibility</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;