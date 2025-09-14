import React, { useState, useEffect, createContext, useContext } from 'react';

// Create Notification Context
const NotificationContext = createContext();

// Custom hook to use notifications
export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

// Notification Provider Component
export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = (notification) => {
    const id = Date.now() + Math.random();
    const newNotification = {
      id,
      type: 'info', // default type
      autoClose: true,
      duration: 5000,
      ...notification
    };

    setNotifications(prev => [...prev, newNotification]);

    // Auto remove notification after duration
    if (newNotification.autoClose) {
      setTimeout(() => {
        removeNotification(id);
      }, newNotification.duration);
    }

    return id;
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  // Convenience methods
  const showSuccess = (message, options = {}) => {
    return addNotification({
      type: 'success',
      message,
      ...options
    });
  };

  const showError = (message, options = {}) => {
    return addNotification({
      type: 'error',
      message,
      autoClose: false, // Errors should be manually dismissed
      ...options
    });
  };

  const showWarning = (message, options = {}) => {
    return addNotification({
      type: 'warning',
      message,
      ...options
    });
  };

  const showInfo = (message, options = {}) => {
    return addNotification({
      type: 'info',
      message,
      ...options
    });
  };

  const value = {
    notifications,
    addNotification,
    removeNotification,
    clearAllNotifications,
    showSuccess,
    showError,
    showWarning,
    showInfo
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <NotificationContainer />
    </NotificationContext.Provider>
  );
};

// Individual Notification Component
const Notification = ({ notification, onRemove }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Trigger enter animation
    setTimeout(() => setIsVisible(true), 10);
  }, []);

  const handleRemove = () => {
    setIsExiting(true);
    setTimeout(() => {
      onRemove(notification.id);
    }, 300);
  };

  const getIcon = () => {
    switch (notification.type) {
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'info':
      default:
        return 'ℹ️';
    }
  };

  return (
    <div 
      className={`notification notification-${notification.type} ${
        isVisible ? 'notification-enter' : ''
      } ${isExiting ? 'notification-exit' : ''}`}
    >
      <div className="notification-content">
        <div className="notification-icon">
          {getIcon()}
        </div>
        <div className="notification-message">
          {typeof notification.message === 'string' ? (
            <p>{notification.message}</p>
          ) : (
            notification.message
          )}
          {notification.description && (
            <p className="notification-description">{notification.description}</p>
          )}
        </div>
        <button
          className="notification-close"
          onClick={handleRemove}
          aria-label="Close notification"
        >
          ×
        </button>
      </div>
      
      {notification.actions && (
        <div className="notification-actions">
          {notification.actions.map((action, index) => (
            <button
              key={index}
              className={`btn btn-small ${action.variant || 'btn-secondary'}`}
              onClick={() => {
                action.onClick?.();
                if (action.closeOnClick !== false) {
                  handleRemove();
                }
              }}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}

      {notification.autoClose && notification.duration && (
        <div 
          className="notification-progress"
          style={{
            animation: `notification-progress ${notification.duration}ms linear`
          }}
        />
      )}
    </div>
  );
};

// Notification Container Component
const NotificationContainer = () => {
  const { notifications, removeNotification } = useNotifications();

  return (
    <div className="notification-container">
      {notifications.map(notification => (
        <Notification
          key={notification.id}
          notification={notification}
          onRemove={removeNotification}
        />
      ))}
    </div>
  );
};

// Standalone Notification System Component (for manual usage)
const NotificationSystem = ({ 
  position = 'top-right',
  maxNotifications = 5,
  children 
}) => {
  return (
    <NotificationProvider>
      <div className={`notification-system notification-position-${position}`}>
        {children}
      </div>
    </NotificationProvider>
  );
};

// Hook for common notification patterns
export const useNotificationHelpers = () => {
  const { showSuccess, showError, showWarning, showInfo } = useNotifications();

  const notifyApiSuccess = (message = 'Operation completed successfully') => {
    showSuccess(message);
  };

  const notifyApiError = (error) => {
    const message = error?.response?.data?.message || 
                   error?.message || 
                   'An unexpected error occurred';
    showError(message);
  };

  const notifyFormValidation = (errors) => {
    if (Array.isArray(errors)) {
      errors.forEach(error => showError(error));
    } else {
      showError(errors);
    }
  };

  const notifyNetworkError = () => {
    showError('Network error. Please check your connection and try again.');
  };

  const notifyUnsavedChanges = () => {
    return showWarning('You have unsaved changes. Please save before leaving.', {
      autoClose: false,
      actions: [
        {
          label: 'Save',
          variant: 'btn-primary',
          onClick: () => {
            // This would be handled by the component using this hook
            console.log('Save action triggered');
          }
        },
        {
          label: 'Discard',
          variant: 'btn-secondary',
          onClick: () => {
            console.log('Discard action triggered');
          }
        }
      ]
    });
  };

  const notifyLoginRequired = () => {
    showWarning('Please log in to continue', {
      actions: [
        {
          label: 'Login',
          variant: 'btn-primary',
          onClick: () => {
            window.location.href = '/login';
          }
        }
      ]
    });
  };

  return {
    notifyApiSuccess,
    notifyApiError,
    notifyFormValidation,
    notifyNetworkError,
    notifyUnsavedChanges,
    notifyLoginRequired
  };
};

export default NotificationSystem;