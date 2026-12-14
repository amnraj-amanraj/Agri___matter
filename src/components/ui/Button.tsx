'use client';

import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'amber' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyle = "inline-flex items-center justify-center rounded-xl font-bold shadow-sm transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:transform-none disabled:opacity-55 motion-reduce:transform-none motion-reduce:transition-none";

  const variantStyles = {
    primary: "bg-agri-green-700 text-white hover:bg-agri-green-800 focus-visible:ring-agri-green-600 shadow-emerald-900/10",
    secondary: "bg-agri-brown-700 text-white hover:bg-agri-brown-800 focus-visible:ring-agri-brown-600",
    outline: "border border-agri-green-700 bg-white text-agri-green-800 hover:bg-agri-green-50 focus-visible:ring-agri-green-600 dark:bg-slate-900 dark:text-emerald-300",
    amber: "bg-amber-400 text-slate-950 hover:bg-amber-500 focus-visible:ring-amber-500 shadow-amber-900/10",
    danger: "bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-600"
  };

  const sizeStyles = {
    sm: "min-h-10 px-3 py-2 text-xs font-semibold",
    md: "min-h-11 px-4 py-2.5 text-sm font-bold",
    lg: "min-h-[52px] px-6 py-3.5 text-base font-bold"
  };

  const widthStyle = fullWidth ? "w-full" : "";

  return (
    <button
      className={`${baseStyle} ${variantStyles[variant]} ${sizeStyles[size]} ${widthStyle} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};
