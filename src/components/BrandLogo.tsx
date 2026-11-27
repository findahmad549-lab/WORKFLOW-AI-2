import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom SVG Logo (<BrandLogo />):
 * Vibrant indigo-to-emerald gradient rounded squircle badge containing a glowing
 * checkmark integrated with a pulse wave and an AI spark icon.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      aria-label="WorkFlow Logo"
    >
      <defs>
        <linearGradient id="tp-bg-grad" x1="8" y1="8" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="52%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id="tp-inner-glow" x1="20" y1="16" x2="108" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
        </linearGradient>
        <filter id="tp-check-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#020617" floodOpacity="0.35" />
        </filter>
      </defs>

      {/* Outer Rounded Squircle Badge */}
      <rect x="6" y="6" width="116" height="116" rx="30" fill="url(#tp-bg-grad)" />

      {/* Subtle Top-Left Glass Highlight */}
      <rect
        x="9"
        y="9"
        width="110"
        height="110"
        rx="27"
        stroke="url(#tp-inner-glow)"
        strokeWidth="3"
      />

      {/* Integrated Pulse Wave + Checkmark Path */}
      <path
        d="M22 68H36L45 48L56 86L68 60L78 72L104 38"
        stroke="#FFFFFF"
        strokeWidth="9.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#tp-check-glow)"
      />

      {/* AI Spark Star in Top Right */}
      <path
        d="M96 20L98.8 27.2L106 30L98.8 32.8L96 40L93.2 32.8L86 30L93.2 27.2L96 20Z"
        fill="#A7F3D0"
      />
      <circle cx="32" cy="34" r="3.5" fill="#E0E7FF" fillOpacity="0.8" />
    </svg>
  );
};
