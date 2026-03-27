import React, { useId } from 'react';

function FieldMindMark({ className = '' }) {
  const gradientId = useId();
  const accentId = useId();
  const strokeId = useId();

  return (
    <svg
      className={className}
      viewBox="0 0 72 72"
      role="img"
      aria-label="FieldMind"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradientId} x1="12" y1="10" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--neutral-800, #2f2a24)" />
          <stop offset="0.55" stopColor="var(--neutral-900, #14120f)" />
          <stop offset="1" stopColor="var(--neutral-950, #050505)" />
        </linearGradient>
        <radialGradient id={accentId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(52 18) rotate(134.809) scale(24.7587)">
          <stop stopColor="var(--danger-strong, #ffb29c)" />
          <stop offset="1" stopColor="var(--danger, #ff8a6b)" />
        </radialGradient>
        <linearGradient id={strokeId} x1="12" y1="9" x2="55" y2="57" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--neutral-0, #ffffff)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--neutral-0, #ffffff)" stopOpacity="0.05" />
        </linearGradient>
      </defs>

      <rect x="4" y="4" width="64" height="64" rx="22" fill={`url(#${gradientId})`} />
      <rect x="4.75" y="4.75" width="62.5" height="62.5" rx="21.25" stroke={`url(#${strokeId})`} strokeWidth="1.5" />
      <path
        d="M21 49V22H39M21 35H33"
        stroke="var(--neutral-50, #f4f1ea)"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M35 49V24L44 38.5L53 24V49"
        stroke="var(--neutral-50, #f4f1ea)"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 15.5C25.4 13.2 30.7 12 36.9 12C43.6 12 49 13.4 53 16.2"
        stroke="var(--neutral-0, #ffffff)"
        strokeOpacity="0.08"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="53" cy="18" r="3.4" fill={`url(#${accentId})`} />
      <path
        d="M47.8 17.1C49.2 15.2 50.9 14.2 52.8 14.2C55.3 14.2 56.9 15.7 56.9 18.3C56.9 21.1 54.8 22.8 51.3 23"
        stroke="var(--neutral-0, #ffffff)"
        strokeOpacity="0.12"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function FieldMindLogo({
  className = '',
  variant = 'full',
  showKicker = false,
  showSubtitle = false,
  kicker = 'Операционная система клуба',
  subtitle = 'операционная система клуба',
}) {
  const normalizedKicker = String(kicker || '').trim().toLowerCase();
  const normalizedSubtitle = String(subtitle || '').trim().toLowerCase();
  const shouldRenderSubtitle = showSubtitle && (!showKicker || normalizedKicker !== normalizedSubtitle);

  if (variant === 'mark') {
    return (
      <span className={`fieldmind-logo fieldmind-logo--mark ${className}`}>
        <FieldMindMark className="fieldmind-logo-mark-svg" />
      </span>
    );
  }

  return (
    <div className={`fieldmind-logo fieldmind-logo--full ${className}`}>
      <span className="fieldmind-logo-mark-shell">
        <FieldMindMark className="fieldmind-logo-mark-svg" />
      </span>
      <span className="fieldmind-logo-copy">
        {showKicker && <span className="fieldmind-logo-kicker">{kicker}</span>}
        <span className="fieldmind-logo-wordmark" aria-label="FieldMind">
          <span className="fieldmind-logo-word fieldmind-logo-word--field">Field</span>
          <span className="fieldmind-logo-word fieldmind-logo-word--mind">Mind</span>
        </span>
        {shouldRenderSubtitle && <span className="fieldmind-logo-subtitle">{subtitle}</span>}
      </span>
    </div>
  );
}
