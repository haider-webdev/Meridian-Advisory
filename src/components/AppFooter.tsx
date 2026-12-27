import React from 'react';

export const AppFooter: React.FC<{ companyName?: string }> = ({
  companyName = 'Meridian Advisory',
}) => {
  return (
    <footer className="ma-app-footer" aria-label="Footer">
      <span>
        <strong>{companyName}</strong> — Business Health Diagnostic Prototype
      </span>
      <span>
        Client-side demo · All data stored locally in browser localStorage
      </span>
    </footer>
  );
};
