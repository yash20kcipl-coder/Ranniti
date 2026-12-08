import React from 'react';

export const BoothTeamIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 12,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
      {/* Primary Team Member */}
    <circle
      cx="9.5"
      cy="8"
      r="3.2"
      fill="currentColor"
      fillOpacity="0.25"
      stroke="currentColor"
      strokeWidth="2.1"
    />
    <path
      d="M3.5 19.5c.4-3.2 2.9-5 6-5s5.6 1.8 6 5"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Secondary Team Member */}
    <circle cx="16.8" cy="9.2" r="2.3" stroke="currentColor" strokeWidth="2" />
    <path
      d="M16.8 14.5c2.2.3 3.7 1.7 4 4.2"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const VillageLeaderIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 12,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    {/* Leader Ribbon / Crown */}
    <path
      d="M6 9.5L8 4.5l4 2.8 4-2.8 2 5H6z"
      fill="currentColor"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Village House / Landmark Base */}
    <path
      d="M4.5 13.5L12 9l7.5 4.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 13v6.5h11V13"
      fill="currentColor"
      fillOpacity="0.15"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10.5 19.5v-3.2h3v3.2"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const VoterTagIcon: React.FC<{
  tag: string;
  size?: number;
  className?: string;
}> = ({ tag, size = 12, className = '' }) => {
  if (tag === 'booth_team') {
    return <BoothTeamIcon size={size} className={className} />;
  }
  return <VillageLeaderIcon size={size} className={className} />;
};
