import React from 'react';
import {
  Baby,
  Car,
  Hammer,
  HardHat,
  HeartHandshake,
  HeartPulse,
  Home,
  Laptop,
  Leaf,
  PaintRoller,
  Ruler,
  Scissors,
  Shield,
  Stethoscope,
  Truck,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { ServiceIconKey } from '../types';

interface ServiceCategoryIconProps {
  iconKey: ServiceIconKey;
  className?: string;
}

export const ServiceCategoryIcon: React.FC<ServiceCategoryIconProps> = ({
  iconKey,
  className = 'h-4 w-4 shrink-0',
}) => {
  const props = { className, 'aria-hidden': true as const };
  switch (iconKey) {
    case 'heart-pulse':
      return <HeartPulse {...props} />;
    case 'wind':
      return <Wind {...props} />;
    case 'home':
      return <Home {...props} />;
    case 'hard-hat':
      return <HardHat {...props} />;
    case 'hammer':
      return <Hammer {...props} />;
    case 'heart-handshake':
      return <HeartHandshake {...props} />;
    case 'baby':
      return <Baby {...props} />;
    case 'wrench':
      return <Wrench {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'ruler':
      return <Ruler {...props} />;
    case 'paint-roller':
      return <PaintRoller {...props} />;
    case 'truck':
      return <Truck {...props} />;
    case 'car':
      return <Car {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'leaf':
      return <Leaf {...props} />;
    case 'scissors':
      return <Scissors {...props} />;
    case 'stethoscope':
      return <Stethoscope {...props} />;
    case 'laptop':
      return <Laptop {...props} />;
    default:
      return <Wrench {...props} />;
  }
};
