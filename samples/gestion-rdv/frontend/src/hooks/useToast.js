import { useState, useCallback } from 'react';

let n = 0;

export const useToast = () => {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((message, type = 'info', ms = 3500) => {
    const id = ++n;
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), ms);
  }, []);

  const toast = {
    success: (m) => add(m, 'success'),
    error:   (m) => add(m, 'error'),
    info:    (m) => add(m, 'info'),
  };

  return { toasts, toast };
};

const ICON = { success: '✓', error: '✕', info: 'i' };

export const ToastContainer = ({ toasts }) => (
  <div className="toast-container">
    {toasts.map(t => (
      <div key={t.id} className={`toast toast-${t.type}`}>
        <div className="toast-icon">{ICON[t.type]}</div>
        <span className="toast-msg">{t.message}</span>
      </div>
    ))}
  </div>
);
