import React from 'react';

interface WordmarkProps {
  inverse?: boolean;
  collapsed?: boolean;
  logoText?: string;
  logoStyle?: 'classic' | 'tracked' | 'compact';
}

export const Wordmark: React.FC<WordmarkProps> = ({
  inverse = false,
  collapsed = false,
  logoText = 'Meridian Advisory',
  logoStyle = 'tracked',
}) => {
  const parts = logoText.trim().split(/\s+/);
  const primary = parts[0] || 'Meridian';
  const secondary = parts.slice(1).join(' ') || 'Advisory';
  const monogram = (primary[0] || 'M').toUpperCase();

  const letterSpacing =
    logoStyle === 'tracked'
      ? '0.12em'
      : logoStyle === 'compact'
      ? '0.01em'
      : '0.06em';

  return (
    <span className={`ma-wordmark ${inverse ? 'ma-wordmark--inverse' : ''}`}>
      <span className="ma-wordmark-mark" aria-hidden="true">
        {monogram}
      </span>
      {!collapsed && (
        <span className="ma-wordmark-text">
          <span
            className="ma-wordmark-primary"
            style={{
              letterSpacing,
              fontFamily:
                logoStyle === 'classic'
                  ? 'Georgia, "Times New Roman", serif'
                  : 'var(--ma-font-sans)',
              textTransform: logoStyle === 'classic' ? 'none' : 'uppercase',
              fontSize: logoStyle === 'classic' ? '15.5px' : '14px',
            }}
          >
            {primary}
          </span>
          {logoStyle !== 'compact' && (
            <span className="ma-wordmark-secondary">{secondary}</span>
          )}
        </span>
      )}
    </span>
  );
};
