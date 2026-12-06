import React from 'react';
import { Download } from 'lucide-react';
import { SahayakLogo } from './SahayakLogo';

interface NavbarProps {
  customLogoUrl?: string;
  onDownloadClick: () => void;
  onSecretLogoTrigger: () => void;
}

const NAV_LINKS = [
  { label: 'Inside App', href: '#inside-app' },
  { label: 'Trust & Safety', href: '#trust-safety' },
  { label: 'Feedback', href: '#reviews' },
];

export const Navbar: React.FC<NavbarProps> = ({
  customLogoUrl,
  onDownloadClick,
  onSecretLogoTrigger,
}) => {
  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 w-full bg-[#0F1419]/92 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4 lg:gap-8">
        {/* Left: Sahayak Sea-Turtle Logo + Andaman & Nicobar Islands (5 taps opens Owner PIN) */}
        <SahayakLogo
          customLogoUrl={customLogoUrl}
          onSecretTrigger={onSecretLogoTrigger}
          onNormalClick={handleScrollTop}
        />

        {/* Center: Clean Minimal Anchor Links (Desktop >= 768px) */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#C5CED8]"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1.5 hover:text-[#F5F3EE] transition-colors duration-150 relative after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 hover:after:w-full after:bg-[#5EC2B1] after:transition-all after:duration-150"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Prominent Download Sahayak App Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadClick}
            style={{ backgroundColor: 'var(--sahayak-accent)' }}
            className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-5 py-2.5 min-h-[42px] rounded-xl hover:brightness-110 text-[#0F1419] font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">Download Sahayak App</span>
            <span className="xs:hidden sm:hidden">Download App</span>
          </button>
        </div>
      </div>
    </header>
  );
};
