import React from 'react';
import { IconSun, IconColumns, IconLayers } from './Icons';
import type { ThemeId } from '../lib/diagnosticData';

interface ThemeSwitcherProps {
  theme: ThemeId;
  onChange: (theme: ThemeId) => void;
}

const THEMES: {
  id: ThemeId;
  label: string;
  swatch: string;
  icon: React.ReactNode;
  title: string;
}[] = [
  {
    id: 'light',
    label: 'Horizon',
    swatch: '#0d9488',
    icon: <IconSun size={13} />,
    title: 'Horizon Light — Midnight Slate & Precision Teal',
  },
  {
    id: 'limestone',
    label: 'Warm Ivory',
    swatch: '#b45309',
    icon: <IconColumns size={13} />,
    title: 'Warm Ivory — Alabaster & Burnished Amber Gold',
  },
  {
    id: 'slate',
    label: 'Cobalt',
    swatch: '#2563eb',
    icon: <IconLayers size={13} />,
    title: 'Nordic Cobalt — Cool Fintech Mist & Cobalt Blue',
  },
];

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  theme,
  onChange,
}) => {
  return (
    <div
      className="ma-theme-switcher"
      role="radiogroup"
      aria-label="Choose visual theme"
    >
      {THEMES.map((t) => {
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={active}
            title={t.title}
            onClick={() => onChange(t.id)}
            className={`ma-theme-btn ${active ? 'is-active' : ''}`}
          >
            <span
              className="ma-theme-swatch"
              style={{ backgroundColor: t.swatch }}
              aria-hidden="true"
            />
            {t.icon}
            <span className="ma-theme-btn-label">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
};
