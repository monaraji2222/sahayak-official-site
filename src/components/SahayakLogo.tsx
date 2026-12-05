import React, { useRef, useState } from 'react';

interface SahayakLogoProps {
  customLogoUrl?: string;
  onSecretTrigger?: () => void;
  onNormalClick?: () => void;
  compact?: boolean;
}

export const SahayakLogo: React.FC<SahayakLogoProps> = ({
  customLogoUrl,
  onSecretTrigger,
  onNormalClick,
  compact = false,
}) => {
  const tapTimestampsRef = useRef<number[]>([]);
  const [customImgFailed, setCustomImgFailed] = useState(false);

  const handleClick = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 2400);
    recent.push(now);
    tapTimestampsRef.current = recent;

    if (recent.length >= 5 && onSecretTrigger) {
      tapTimestampsRef.current = [];
      onSecretTrigger();
      return;
    }

    if (recent.length === 1 && onNormalClick) {
      onNormalClick();
    }
  };

  const showCustomLogo = Boolean(customLogoUrl && !customImgFailed);

  return (
    <button
      type="button"
      onClick={handleClick}
      className="group flex items-center gap-2 sm:gap-3 text-left select-none focus-visible:outline-2 focus-visible:outline-[#5EC2B1] rounded-xl py-1 pr-1 min-w-0 shrink cursor-pointer"
      aria-label="Sahayak — Andaman & Nicobar Islands"
    >
      {/* Rounded-square Coastal Mint-Teal Emblem with custom logo or default "S" + Sea-Turtle */}
      <span
        className="relative flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-[11px] sm:rounded-[12px] text-[#0F1419] shadow-sm transition-transform duration-150 group-active:scale-95 overflow-hidden"
        style={{ backgroundColor: showCustomLogo ? '#171E26' : 'var(--sahayak-accent)' }}
      >
        {showCustomLogo ? (
          <img
            src={customLogoUrl}
            alt="Sahayak logo"
            referrerPolicy="no-referrer"
            onError={() => setCustomImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <svg
            viewBox="0 0 44 44"
            className="h-full w-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect width="44" height="44" rx="12" fill="var(--sahayak-accent)" />
            <path
              d="M0 0H44V18C32 22 14 14 0 20V0Z"
              fill="#FFFFFF"
              fillOpacity="0.16"
            />
            <text
              x="9.5"
              y="29.5"
              fill="#0F1419"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="21"
              letterSpacing="-0.04em"
            >
              S
            </text>
            <g transform="translate(23, 9) scale(0.78)" fill="#0F1419">
              <ellipse cx="10.5" cy="3.2" rx="2.3" ry="2.7" />
              <path d="M5.5 7.2C2.2 6.2 0.8 8.3 1.4 10.6C2.2 10.2 4.3 9.7 6.2 9.9L5.5 7.2Z" />
              <path d="M15.5 7.2C18.8 6.2 20.2 8.3 19.6 10.6C18.8 10.2 16.7 9.7 14.8 9.9L15.5 7.2Z" />
              <path d="M7.3 16.5C5.5 17.8 5.2 19.6 6.5 20.2C7.6 19.4 8.5 18.4 9.1 17.3L7.3 16.5Z" />
              <path d="M13.7 16.5C15.5 17.8 15.8 19.6 14.5 20.2C13.4 19.4 12.5 18.4 11.9 17.3L13.7 16.5Z" />
              <ellipse cx="10.5" cy="12" rx="5.1" ry="6.2" />
              <path
                d="M10.5 7.5V16.5M7.5 10.2L10.5 11.6L13.5 10.2M7.6 14L10.5 12.8L13.4 14"
                stroke="var(--sahayak-accent)"
                strokeWidth="1.15"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        )}
      </span>

      <span className="flex flex-col leading-tight min-w-0">
        <span className="font-display text-base sm:text-[19px] font-bold tracking-tight text-[#F5F3EE] whitespace-nowrap">
          Sahayak
        </span>
        {!compact && (
          <span
            className="text-[10px] sm:text-xs font-medium tracking-[0.01em] truncate"
            style={{ color: 'var(--sahayak-accent)' }}
          >
            Andaman &amp; Nicobar Islands
          </span>
        )}
      </span>
    </button>
  );
};
