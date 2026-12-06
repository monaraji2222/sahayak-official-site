import React from 'react';
import { Download, Smartphone } from 'lucide-react';
import { DEFAULT_BRANDING, HERO_COAST_IMAGE } from '../constants/services';

interface HeroSectionProps {
  heroHeadline?: string;
  heroSubtitle?: string;
  appVersionLabel?: string;
  onDownloadClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  heroHeadline,
  heroSubtitle,
  appVersionLabel,
  onDownloadClick,
}) => {
  const headline = heroHeadline?.trim() || DEFAULT_BRANDING.heroHeadline;
  const subtitle = heroSubtitle?.trim() || DEFAULT_BRANDING.heroSubtitle;
  const versionText = appVersionLabel?.trim() || 'v1.0 • 26.4 MB • Android';

  return (
    <section
      id="home"
      className="relative overflow-hidden pt-32 pb-20 sm:pt-36 sm:pb-24 md:pt-40 md:pb-28 border-b border-white/[0.06]"
    >
      {/* Subtle Andaman twilight coastline atmosphere behind dark obsidian scrim */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src={HERO_COAST_IMAGE}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-20"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(15,20,25,0.88) 0%, rgba(15,20,25,0.80) 45%, rgba(15,20,25,0.97) 100%)',
          }}
        />
        <div
          className="absolute left-1/2 top-16 -translate-x-1/2 h-[340px] w-[680px] max-w-full rounded-full opacity-25 blur-[110px]"
          style={{ backgroundColor: 'var(--sahayak-accent)' }}
        />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
        {/* Quiet Unboxed Regional Kicker */}
        <p className="text-xs sm:text-sm font-medium tracking-[0.04em] text-[#5EC2B1]">
          Official Android App · Exclusively for Andaman &amp; Nicobar Islands
        </p>

        {/* Primary Display Headline */}
        <h1 className="mt-5 font-display text-[clamp(2.15rem,4.4vw,3.65rem)] font-extrabold text-[#F5F3EE] tracking-[-0.025em] leading-[1.12] [text-wrap:balance]">
          {headline}
        </h1>

        {/* Clear Value Proposition */}
        <p className="mt-6 text-base sm:text-lg leading-[1.68] text-[#C6D2DE] max-w-2xl mx-auto">
          {subtitle}
        </p>

        {/* Single Dominant Primary CTA */}
        <div className="mt-9 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={onDownloadClick}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 min-h-[52px] rounded-2xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-base whitespace-nowrap transition-all duration-150 active:scale-[0.98] cursor-pointer sahayak-glow-cta"
          >
            <Smartphone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Download Sahayak App (.apk)</span>
            <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>

          <p className="mt-4 text-xs sm:text-sm font-medium text-[#5EC2B1]">
            {versionText}
          </p>
          <p className="mt-1.5 text-xs text-[#9AA8B6]">
            Free Android App &bull; Direct Install &bull; Built for Andaman &amp; Nicobar Islands
          </p>
        </div>
      </div>
    </section>
  );
};
