import React, { useState } from 'react';
import { Download, Droplet, Menu, X } from 'lucide-react';
import { SahayakLogo } from './SahayakLogo';

interface NavbarProps {
  customLogoUrl?: string;
  onDownloadClick: () => void;
  onSecretLogoTrigger: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home', isBlood: false },
  { label: 'Verified Workers', href: '#verified-workers', isBlood: false },
  { label: 'Free Blood', href: '#free-blood', isBlood: true },
  { label: 'Services', href: '#services', isBlood: false },
  { label: 'Reviews', href: '#reviews', isBlood: false },
];

export const Navbar: React.FC<NavbarProps> = ({
  customLogoUrl,
  onDownloadClick,
  onSecretLogoTrigger,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 w-full bg-[#0F1419]/92 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-[72px] flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Left: Sahayak Sea-Turtle Logo + Andaman & Nicobar Islands */}
        <SahayakLogo
          customLogoUrl={customLogoUrl}
          onSecretTrigger={onSecretLogoTrigger}
          onNormalClick={handleScrollTop}
        />

        {/* Center: Clean Minimal Navigation Links (PC Desktop >= 768px) */}
        <nav
          className="hidden md:flex items-center gap-4 lg:gap-7 text-xs lg:text-sm font-medium text-[#C5CED8]"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 relative after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 hover:after:w-full after:transition-all after:duration-150 ${
                link.isBlood
                  ? 'text-[#FCA5A5] hover:text-white after:bg-[#EF4444]'
                  : 'hover:text-[#F5F3EE] after:bg-[#5EC2B1]'
              }`}
            >
              {link.isBlood && (
                <Droplet
                  className="h-3.5 w-3.5 text-[#EF4444] fill-[#EF4444]/35 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{link.label}</span>
            </a>
          ))}
        </nav>

        {/* Right: Clean Mint-Teal Download App CTA + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownloadClick}
            style={{ backgroundColor: 'var(--sahayak-accent)' }}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl hover:brightness-110 text-[#0F1419] font-display font-bold text-xs sm:text-sm whitespace-nowrap shrink-0 transition-all duration-150 active:scale-[0.98] cursor-pointer min-h-[40px] sm:min-h-[44px]"
          >
            <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            <span>Download App</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center h-[44px] w-[44px] rounded-xl bg-[#171E26] border border-white/[0.08] text-[#F5F3EE] hover:border-[#5EC2B1]/40 transition-colors cursor-pointer shrink-0"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Full-Width Mobile Navigation Drawer (< 768px) */}
      {mobileMenuOpen && (
        <nav
          className="md:hidden border-t border-white/[0.08] bg-[#0F1419] px-4 py-3 shadow-2xl"
          aria-label="Mobile navigation"
        >
          <div className="max-w-6xl mx-auto flex flex-col gap-1.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`w-full inline-flex items-center gap-2.5 px-4 py-3 min-h-[44px] rounded-xl text-sm font-medium bg-[#171E26]/60 hover:bg-[#171E26] border border-white/[0.05] transition-colors ${
                  link.isBlood
                    ? 'text-[#FCA5A5] hover:text-white'
                    : 'text-[#D6DEE6] hover:text-[#F5F3EE]'
                }`}
              >
                {link.isBlood && (
                  <Droplet
                    className="h-4 w-4 text-[#EF4444] fill-[#EF4444]/30 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{link.label}</span>
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
};
