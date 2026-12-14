import React from 'react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-light-inverse-surface text-light-inverse-on-surface px-gutter-md py-gutter-sm rounded-full shadow-md flex items-center gap-gutter-xs max-w-[90vw]"
    >
      <span
        className="material-symbols-outlined text-title-md text-light-tertiary-container shrink-0"
        aria-hidden="true"
      >
        check_circle
      </span>
      <span className="font-label text-label-lg whitespace-nowrap truncate">{message}</span>
    </div>
  );
};
