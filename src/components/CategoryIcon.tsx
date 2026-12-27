import React from 'react';
import {
  IconCompass,
  IconCog,
  IconDollar,
  IconAward,
  IconAlertTriangle,
  IconTrendingUp,
  IconHeartPulse,
  IconCpu,
} from './Icons';
import type { CategoryId } from '../lib/diagnosticData';

export const CategoryIcon: React.FC<{ id: CategoryId; size?: number }> = ({
  id,
  size = 18,
}) => {
  switch (id) {
    case 'strategy':
      return <IconCompass size={size} />;
    case 'operations':
      return <IconCog size={size} />;
    case 'financial':
      return <IconDollar size={size} />;
    case 'leadership':
      return <IconAward size={size} />;
    case 'risk':
      return <IconAlertTriangle size={size} />;
    case 'sales':
      return <IconTrendingUp size={size} />;
    case 'customer':
      return <IconHeartPulse size={size} />;
    case 'technology':
      return <IconCpu size={size} />;
  }
};
