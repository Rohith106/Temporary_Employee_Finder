import React, { createContext, useContext, useCallback, useState, useRef } from 'react';

const ToastContext = createContext();

let idCounter = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    if (timers.current[id]) {
      clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
  }, []);

  const addToast = useCallback((message, { type = 'info', duration = 4000 } = {}) => {
    const id = ++idCounter;
    const toast = { id, message, type };
    setToasts(prev => [...prev, toast]);
    timers.current[id] = setTimeout(() => removeToast(id), duration);
    return id;
  }, [removeToast]);

  const value = {
    toasts,
    addToast,
    removeToast,
    success: (msg, opts) => addToast(msg, { type: 'success', ...opts }),
    error: (msg, opts) => addToast(msg, { type: 'error', ...opts }),
    info: (msg, opts) => addToast(msg, { type: 'info', ...opts }),
    warning: (msg, opts) => addToast(msg, { type: 'warning', ...opts })
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.type}`} onClick={() => removeToast(t.id)}>
            <span>{t.message}</span>
            <button className="toast-close" aria-label="Close">×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);

export default ToastContext;