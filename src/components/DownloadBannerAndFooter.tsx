import React from 'react';
import { Download, ExternalLink, Smartphone } from 'lucide-react';
import { BANNER_HORIZON_IMAGE } from '../constants/services';
import { SahayakLogo } from './SahayakLogo';

interface DownloadAppBannerProps {
  appVersionLabel?: string;
  onDownloadClick: () => void;
  onOpenWebAppClick?: () => void;
  hasLiveWebApp?: boolean;
}

export const DownloadAppBanner: React.FC<DownloadAppBannerProps> = ({
  appVersionLabel,
  onDownloadClick,
  onOpenWebAppClick,
  hasLiveWebApp = false,
}) => {
  const versionText = appVersionLabel?.trim() || 'v1.0 • 26.4 MB • Android';
  return (
    <section
      id="download-app"
      className="py-16 sm:py-24 scroll-mt-24"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden max-w-3xl mx-auto text-center rounded-[18px] border border-[#5EC2B1]/25 bg-[#171E26]">
          {/* Subtle Andaman coastal evening backdrop */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <img
              src={BANNER_HORIZON_IMAGE}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center opacity-22"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0F1419]/90 via-[#15242A]/90 to-[#0F1419]/95" />
          </div>

          <div className="relative px-6 py-11 sm:px-12 sm:py-14">
            <div className="inline-flex items-center justify-center gap-2 text-xs font-semibold tracking-[0.08em] text-[#5EC2B1] uppercase">
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Official Android App · Andaman &amp; Nicobar Islands</span>
            </div>

            <h2 className="mt-3 font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#F5F3EE] tracking-tight [text-wrap:balance]">
              Get the Sahayak App Today
            </h2>

            <p className="mt-3.5 text-sm sm:text-base leading-relaxed text-[#C4CFD9] max-w-xl mx-auto">
              Book ID-verified home workers, skilled technicians, patient caregivers, and access
              the emergency blood donor directory—all in one trusted app built for the Andaman
              &amp; Nicobar Islands.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onDownloadClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 min-h-[52px] rounded-2xl bg-[#5EC2B1] hover:bg-[#70D0BF] text-[#0B1116] font-display font-bold text-base whitespace-nowrap transition-colors cursor-pointer sahayak-glow-cta"
              >
                <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Download App</span>
              </button>

              {hasLiveWebApp && onOpenWebAppClick && (
                <button
                  type="button"
                  onClick={onOpenWebAppClick}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] rounded-2xl bg-[#0F1419]/75 hover:bg-[#0F1419] border border-white/[0.16] hover:border-[#5EC2B1]/55 text-[#F5F3EE] font-display font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer"
                >
                  <ExternalLink className="h-4 w-4 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                  <span>Open Web App</span>
                </button>
              )}
            </div>

            <p className="mt-4 text-xs font-medium text-[#5EC2B1]">{versionText}</p>
            <p className="mt-1 text-xs text-[#8E9CA9]">
              Free Android App <span aria-hidden="true" className="mx-1.5 text-white/25">·</span>
              Direct Install (.apk) <span aria-hidden="true" className="mx-1.5 text-white/25">·</span>
              Andaman &amp; Nicobar Islands
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

interface SiteFooterProps {
  customLogoUrl?: string;
  helperEnabled: boolean;
  onToggleHelper: () => void;
  onDownloadClick: () => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  customLogoUrl,
  helperEnabled,
  onToggleHelper,
  onDownloadClick,
}) => {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0C1014]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <SahayakLogo
            customLogoUrl={customLogoUrl}
            onNormalClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />

          <nav
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#9AA8B6]"
            aria-label="Footer navigation"
          >
            <a href="#home" className="hover:text-[#F5F3EE] transition-colors">
              Home
            </a>
            <a href="#inside-app" className="hover:text-[#F5F3EE] transition-colors">
              Inside App
            </a>
            <a href="#trust-safety" className="hover:text-[#F5F3EE] transition-colors">
              Trust &amp; Safety
            </a>
            <a href="#reviews" className="hover:text-[#F5F3EE] transition-colors">
              Feedback
            </a>
            <button
              type="button"
              onClick={onDownloadClick}
              className="text-[#5EC2B1] hover:text-[#70D0BF] font-medium transition-colors cursor-pointer"
            >
              Download App
            </button>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#7E8D9C]">
          <p>
            © {new Date().getFullYear()} Sahayak · Official Home Services &amp; Care App for the
            Andaman &amp; Nicobar Islands.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <p>
              Serving households and hospitals exclusively across the Andaman &amp; Nicobar Islands.
            </p>

            {/* Subtle Desktop 3D Mini Helper Toggle */}
            <button
              type="button"
              onClick={onToggleHelper}
              aria-pressed={helperEnabled}
              className={`hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-display font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                helperEnabled
                  ? 'bg-[#171E26] border-[#5EC2B1]/40 text-[#E5EDF4] hover:border-[#5EC2B1]/70'
                  : 'bg-[#131920] border-white/[0.1] text-[#8E9CA9] hover:text-[#D0DAE4] hover:border-white/[0.2]'
              }`}
              title="Toggle the interactive 3D mini Sahayak helper on desktop"
            >
              <span
                className={`w-2 h-2 rounded-full transition-colors ${
                  helperEnabled
                    ? 'bg-[#5EC2B1] shadow-[0_0_8px_rgba(94,194,177,0.75)]'
                    : 'bg-[#4F5D6B]'
                }`}
              />
              <span>3D Helper: {helperEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
