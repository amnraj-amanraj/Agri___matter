'use client';

import React from 'react';
import { AlertTriangle, Info, CheckCircle, XCircle } from 'lucide-react';

interface AlertProps {
  type?: 'info' | 'warning' | 'success' | 'error';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({ type = 'warning', title, children, className = '' }) => {
  const config = {
    info: {
      bg: 'bg-sky-50 border-sky-200 text-sky-950 dark:bg-sky-950/30 dark:border-sky-800 dark:text-sky-100',
      icon: <Info className="h-5 w-5 text-sky-600 flex-shrink-0" />
    },
    warning: {
      bg: 'bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-100',
      icon: <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
    },
    success: {
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-100',
      icon: <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0" />
    },
    error: {
      bg: 'bg-red-50 border-red-200 text-red-950 dark:bg-red-950/30 dark:border-red-800 dark:text-red-100',
      icon: <XCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
    }
  };

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${config[type].bg} ${className}`}
    >
      <span aria-hidden="true">{config[type].icon}</span>
      <div className="flex-1 text-sm">
        {title && <h4 className="font-bold text-base mb-1">{title}</h4>}
        <div>{children}</div>
      </div>
    </div>
  );
};
