import React from 'react';

interface PageTransitionProps {
  visible: boolean;
  label?: string;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  visible,
  label = 'Loading workspace…',
}) => {
  if (!visible) return null;

  return (
    <div
      className="ma-page-transition"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="ma-transition-bar" />
      <div className="ma-spinner" />
      <span
        style={{
          fontSize: '12.5px',
          fontWeight: 500,
          color: 'var(--ma-ink-secondary)',
          letterSpacing: '0.02em',
        }}
      >
        {label}
      </span>
    </div>
  );
};
