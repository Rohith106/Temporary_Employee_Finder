// Date formatting utilities
export const formatDate = (dateString, options = {}) => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  };
  
  return date.toLocaleDateString('en-US', { ...defaultOptions, ...options });
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const getTimeAgo = (dateString) => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) {
    return 'Just now';
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  } else if (diffInSeconds < 2592000) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  } else {
    return formatDate(dateString);
  }
};

// String utilities
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  
  if (text.length <= maxLength) return text;
  
  return text.slice(0, maxLength).trim() + '...';
};

export const capitalizeFirstLetter = (string) => {
  if (!string) return '';
  return string.charAt(0).toUpperCase() + string.slice(1);
};

export const capitalizeWords = (string) => {
  if (!string) return '';
  return string
    .split(' ')
    .map(word => capitalizeFirstLetter(word))
    .join(' ');
};

export const slugify = (text) => {
  if (!text) return '';
  
  return text
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .replace(/ +/g, '-');
};

// Number formatting utilities
export const formatCurrency = (amount, currency = 'USD', locale = 'en-US') => {
  if (amount === null || amount === undefined) return '';
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

// Salary formatting utility (handles single values, ranges, objects, arrays, and strings)
// Accepted inputs:
//  - number or numeric string: 75000
//  - range string: "60000-80000" or "60000 – 80000"
//  - object: { min: 60000, max: 80000 } or { salaryMin: 60000, salaryMax: 80000 }
//  - array: [60000, 80000]
//  - object with only one side present -> returns that side
export const formatSalary = (salary, currency = 'USD', locale = 'en-US') => {
  if (salary === null || salary === undefined || salary === '') return '';

  const toCurrency = (val) => typeof val === 'number' ? formatCurrency(val, currency, locale) : '';

  // If primitive number or numeric string
  if (typeof salary === 'number') return toCurrency(salary);
  if (typeof salary === 'string') {
    const numeric = parseFloat(salary.replace(/[^0-9.\-]/g, ''));
    if (!isNaN(numeric) && !/[-–].*[-–]/.test(salary)) {
      return toCurrency(numeric);
    }
    // Try range string split on hyphen or en dash
    const parts = salary.split(/[-–]/).map(p => parseFloat(p.trim())).filter(n => !isNaN(n));
    if (parts.length === 2) {
      const [min, max] = parts;
      if (min === max) return toCurrency(min);
      return `${toCurrency(min)} - ${toCurrency(max)}`;
    }
    return '';
  }

  // If array treated as [min, max]
  if (Array.isArray(salary)) {
    const [min, max] = salary;
    if (min != null && max != null && !isNaN(min) && !isNaN(max)) {
      if (min === max) return toCurrency(min);
      return `${toCurrency(min)} - ${toCurrency(max)}`;
    }
    if (min != null && !isNaN(min)) return toCurrency(min);
    if (max != null && !isNaN(max)) return toCurrency(max);
    return '';
  }

  // Object forms
  if (typeof salary === 'object') {
    const min = salary.min ?? salary.salaryMin ?? salary.from ?? null;
    const max = salary.max ?? salary.salaryMax ?? salary.to ?? null;

    const minNum = (min !== null && min !== undefined) ? parseFloat(min) : null;
    const maxNum = (max !== null && max !== undefined) ? parseFloat(max) : null;

    const validMin = minNum !== null && !isNaN(minNum);
    const validMax = maxNum !== null && !isNaN(maxNum);

    if (validMin && validMax) {
      if (minNum === maxNum) return toCurrency(minNum);
      return `${toCurrency(minNum)} - ${toCurrency(maxNum)}`;
    }
    if (validMin) return toCurrency(minNum);
    if (validMax) return toCurrency(maxNum);
  }

  return '';
};

// Skills normalization utility
export const normalizeSkills = (skills) => {
  if (!skills) return [];
  if (Array.isArray(skills)) return skills.filter(Boolean).map(s => String(s).trim()).filter(s => s.length);
  if (typeof skills === 'string') {
    // If already JSON-like array try to parse
    try {
      if (skills.startsWith('[') && skills.endsWith(']')) {
        const parsed = JSON.parse(skills);
        if (Array.isArray(parsed)) return parsed.filter(Boolean).map(s => String(s).trim()).filter(s => s.length);
      }
    } catch {}
    return skills.split(/[,;]|\n/).map(s => s.trim()).filter(s => s.length);
  }
  return [];
};

export const formatNumber = (number, locale = 'en-US') => {
  if (number === null || number === undefined) return '';
  
  return new Intl.NumberFormat(locale).format(number);
};

// Array utilities
export const removeDuplicates = (array, key) => {
  if (!key) {
    return [...new Set(array)];
  }
  
  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
};

export const sortBy = (array, key, order = 'asc') => {
  return [...array].sort((a, b) => {
    const aVal = typeof a[key] === 'string' ? a[key].toLowerCase() : a[key];
    const bVal = typeof b[key] === 'string' ? b[key].toLowerCase() : b[key];
    
    if (order === 'desc') {
      return bVal > aVal ? 1 : -1;
    }
    
    return aVal > bVal ? 1 : -1;
  });
};

// Validation utilities
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidPhone = (phone) => {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

export const isValidURL = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const validatePassword = (password) => {
  const errors = [];
  
  if (password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

// Form utilities
export const serializeForm = (formData) => {
  const result = {};
  
  for (let [key, value] of formData.entries()) {
    // Handle multiple values for the same key
    if (result[key]) {
      if (Array.isArray(result[key])) {
        result[key].push(value);
      } else {
        result[key] = [result[key], value];
      }
    } else {
      result[key] = value;
    }
  }
  
  return result;
};

export const createFormData = (data) => {
  const formData = new FormData();
  
  Object.keys(data).forEach(key => {
    if (data[key] !== null && data[key] !== undefined) {
      if (data[key] instanceof File) {
        formData.append(key, data[key]);
      } else if (Array.isArray(data[key])) {
        data[key].forEach(item => formData.append(key, item));
      } else {
        formData.append(key, data[key]);
      }
    }
  });
  
  return formData;
};

// Local storage utilities
export const setLocalStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Error setting localStorage:', error);
    return false;
  }
};

export const getLocalStorage = (key, defaultValue = null) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Error getting localStorage:', error);
    return defaultValue;
  }
};

export const removeLocalStorage = (key) => {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Error removing localStorage:', error);
    return false;
  }
};

// Debounce utility
export const debounce = (func, wait) => {
  let timeout;
  
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Throttle utility
export const throttle = (func, limit) => {
  let inThrottle;
  
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// File utilities
export const getFileExtension = (filename) => {
  return filename.split('.').pop().toLowerCase();
};

export const isValidFileType = (file, allowedTypes) => {
  const fileExtension = getFileExtension(file.name);
  const mimeType = file.type;
  
  return allowedTypes.some(type => {
    if (type.startsWith('.')) {
      return type.substring(1) === fileExtension;
    }
    return type === mimeType;
  });
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// URL utilities
export const getQueryParams = (url = window.location.search) => {
  const params = new URLSearchParams(url);
  const result = {};
  
  for (let [key, value] of params.entries()) {
    result[key] = value;
  }
  
  return result;
};

export const buildQueryString = (params) => {
  const searchParams = new URLSearchParams();
  
  Object.keys(params).forEach(key => {
    if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
      searchParams.append(key, params[key]);
    }
  });
  
  return searchParams.toString();
};

// Error utilities
export const getErrorMessage = (error) => {
  if (typeof error === 'string') {
    return error;
  }
  
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error?.message) {
    return error.message;
  }
  
  return 'An unexpected error occurred';
};

// Color utilities
export const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

export const getContrastColor = (hexColor) => {
  const rgb = hexToRgb(hexColor);
  if (!rgb) return '#000000';
  
  const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
  return brightness > 128 ? '#000000' : '#ffffff';
};

// Constants for job-related data
export const JOB_TYPES = [
  { value: 'full-time', label: 'Full Time' },
  { value: 'part-time', label: 'Part Time' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'internship', label: 'Internship' }
];

export const WORK_MODES = [
  { value: 'onsite', label: 'On-site' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' }
];

export const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry Level' },
  { value: 'mid', label: 'Mid Level' },
  { value: 'senior', label: 'Senior Level' },
  { value: 'executive', label: 'Executive' }
];

export const APPLICATION_STATUSES = [
  { value: 'pending', label: 'Pending', color: '#fbbf24' },
  { value: 'reviewing', label: 'Under Review', color: '#3b82f6' },
  { value: 'shortlisted', label: 'Shortlisted', color: '#8b5cf6' },
  { value: 'interviewed', label: 'Interviewed', color: '#06b6d4' },
  { value: 'rejected', label: 'Rejected', color: '#ef4444' },
  { value: 'hired', label: 'Hired', color: '#10b981' }
];

export const USER_ROLES = [
  { value: 'admin', label: 'Administrator' },
  { value: 'recruiter', label: 'Recruiter' },
  { value: 'applicant', label: 'Job Seeker' }
];