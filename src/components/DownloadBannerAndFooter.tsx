import React from 'react';
import { Download, ExternalLink, Smartphone } from 'lucide-react';
import { BANNER_HORIZON_IMAGE } from '../constants/services';
import { SahayakLogo } from './SahayakLogo';

interface DownloadAppBannerProps {
  onDownloadClick: () => void;
  onOpenWebAppClick: () => void;
}

export const DownloadAppBanner: React.FC<DownloadAppBannerProps> = ({
  onDownloadClick,
  onOpenWebAppClick,
}) => {
  return (
    <section
      id="download-app"
      className="py-16 sm:py-20 border-b border-white/[0.06] scroll-mt-24"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden max-w-3xl mx-auto text-center rounded-[16px] border border-[#5EC2B1]/25 bg-[#171E26]">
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

          <div className="relative px-6 py-10 sm:px-10 sm:py-12">
            <div className="inline-flex items-center justify-center gap-2 text-xs font-semibold tracking-[0.06em] text-[#5EC2B1] uppercase">
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sahayak Mobile App · Andaman &amp; Nicobar Islands</span>
            </div>

            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-[#F5F3EE] tracking-tight [text-wrap:balance]">
              Book Instantly on the Sahayak App
            </h2>

            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#C4CFD9] max-w-xl mx-auto">
              Download the official Sahayak mobile app to book ID-verified workers, share live GPS
              location on WhatsApp, and track your service.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={onDownloadClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-sm whitespace-nowrap transition-colors cursor-pointer min-h-[48px] sahayak-glow-cta"
              >
                <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Download Sahayak App</span>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenWebAppClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#0F1419]/70 hover:bg-[#0F1419] border border-white/[0.16] hover:border-[#5EC2B1]/55 text-[#F5F3EE] font-display font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer min-h-[48px]"
              >
                <ExternalLink className="h-4 w-4 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                <span>Open Web App</span>
              </button>
            </div>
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
            <a href="#verified-workers" className="hover:text-[#F5F3EE] transition-colors">
              Verified Workers
            </a>
            <a href="#free-blood" className="text-[#FCA5A5] hover:text-white transition-colors">
              Free Blood
            </a>
            <a href="#services" className="hover:text-[#F5F3EE] transition-colors">
              Services
            </a>
            <a href="#reviews" className="hover:text-[#F5F3EE] transition-colors">
              Reviews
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
            © {new Date().getFullYear()} Sahayak · Official Home Services Directory for Andaman
            &amp; Nicobar Islands.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <p>
              Serving households and hospitals exclusively across the Andaman &amp; Nicobar Islands.
            </p>

            {/* Subtle Desktop 3D Mini Helper Toggle Pill */}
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
