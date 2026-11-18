import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '../../utils/formatters';

interface ButtonStyleProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

type ButtonProps = ButtonStyleProps & (
  | ({ as?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ as: typeof Link; to: LinkProps['to'] } & Omit<LinkProps, 'to'>)
);

const baseStyles = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

const variants = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500 dark:bg-primary-600 dark:hover:bg-primary-700',
  secondary: 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200 focus:ring-gray-500 dark:bg-dark-700 dark:text-gray-200 dark:border-dark-600 dark:hover:bg-dark-600',
  danger: 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 focus:ring-red-500 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-900/50',
  ghost: 'bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-500 dark:text-gray-400 dark:hover:bg-dark-800',
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

function ButtonContent({ loading, icon, children }: Pick<ButtonStyleProps, 'loading' | 'icon'> & { children: React.ReactNode }) {
  if (loading) {
    return (
      <>
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l-2.647-2.647z" />
        </svg>
        {children}
      </>
    );
  }
  return <>{icon}{children}</>;
}

export function Button(props: ButtonProps) {
  const { variant = 'primary', size = 'md', loading, icon, className, children } = props;
  const classes = cn(baseStyles, variants[variant], sizes[size], className);

  if ('to' in props) {
    const { variant: _variant, size: _size, loading: _loading, icon: _icon, className: _className, children: _children, as: _as, to, ...linkProps } = props;
    return (
      <Link {...linkProps} to={to} className={classes} aria-disabled={loading || undefined}>
        <ButtonContent loading={loading} icon={icon}>{children}</ButtonContent>
      </Link>
    );
  }

  const { variant: _variant, size: _size, loading: _loading, icon: _icon, className: _className, children: _children, as: _as, ...buttonProps } = props;
  return (
    <button
      {...buttonProps}
      className={classes}
      disabled={buttonProps.disabled || loading}
    >
      <ButtonContent loading={loading} icon={icon}>{children}</ButtonContent>
    </button>
  );
}
