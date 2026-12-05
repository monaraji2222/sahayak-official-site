import React from 'react';
import { LayoutGrid, Search, ShieldCheck, X } from 'lucide-react';
import { HERO_COAST_IMAGE } from '../constants/services';
import { ServiceCategoryMeta, WorkerProfile } from '../types';
import { ServiceCategoryIcon } from './ServiceCategoryIcon';

interface HeroSectionProps {
  heroHeadline: string;
  heroSubtitle: string;
  categories: ServiceCategoryMeta[];
  searchQuery: string;
  selectedCategory: string | null;
  verifiedWorkers: WorkerProfile[];
  matchedWorkerCount: number;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onSelectCategory: (categoryName: string | null) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  heroHeadline,
  heroSubtitle,
  categories,
  searchQuery,
  selectedCategory,
  verifiedWorkers,
  matchedWorkerCount,
  onSearchChange,
  onSearchSubmit,
  onSelectCategory,
}) => {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  const activeCategories = categories
    .filter((c) => c.active)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const getWorkerCount = (categoryName: string) =>
    verifiedWorkers.filter(
      (w) => w.category.toLowerCase() === categoryName.toLowerCase()
    ).length;

  return (
    <section id="home" className="relative overflow-hidden">
      {/* Subtle Andaman & Nicobar Islands twilight seascape atmosphere */}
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
              'linear-gradient(to bottom, color-mix(in srgb, var(--sahayak-bg) 80%, transparent), color-mix(in srgb, var(--sahayak-bg) 88%, transparent), var(--sahayak-bg))',
          }}
        />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-28 md:pt-32 pb-8 sm:pb-10 text-center">
        {/* Verified Location Eyebrow */}
        <div
          className="inline-flex items-center justify-center gap-2 text-xs sm:text-[13px] font-semibold tracking-[0.06em] mb-4"
          style={{ color: 'var(--sahayak-accent)' }}
        >
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>ID-VERIFIED HOME SERVICES · ANDAMAN &amp; NICOBAR ISLANDS</span>
        </div>

        {/* Centered Headline */}
        <h1 className="mx-auto font-display text-[clamp(2.15rem,4.3vw,3.55rem)] font-extrabold leading-[1.09] tracking-[-0.025em] text-[#F5F3EE] [text-wrap:balance] max-w-4xl">
          {heroHeadline}
        </h1>

        {/* Centered Subtitle */}
        <p className="mx-auto mt-4 sm:mt-5 text-base sm:text-[17px] leading-[1.65] text-[#C2CCD6] max-w-2xl">
          {heroSubtitle}
        </p>

        {/* Centered Live Search Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="mt-8 w-full max-w-2xl mx-auto"
          role="search"
          aria-label="Search Sahayak services and verified workers"
        >
          <div className="sahayak-card flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2.5 border-white/[0.12] focus-within:border-[#5EC2B1]/75 shadow-lg transition-colors w-full">
            <div className="relative flex-1 flex items-center min-h-[44px]">
              <Search
                className="h-5 w-5 ml-2.5 shrink-0"
                style={{ color: 'var(--sahayak-accent)' }}
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search AC repair, hospital attendant, builder, maid, or Worker ID..."
                className="w-full bg-transparent px-3 py-2.5 text-sm sm:text-[15px] text-[#F5F3EE] placeholder:text-[#7E8C9B] focus:outline-none"
                aria-label="Search services or verified workers"
              />
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="p-2.5 text-[#8C9AA8] hover:text-[#F5F3EE] transition-colors cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-sm whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer min-h-[44px]"
            >
              Search
            </button>
          </div>

          {searchQuery.trim() && (
            <p className="mt-2.5 text-xs text-[#9AA8B6] tabular-nums">
              {verifiedWorkers.length > 0
                ? `Showing ${matchedWorkerCount} verified ${
                    matchedWorkerCount === 1 ? 'worker' : 'workers'
                  } matching "${searchQuery.trim()}" below.`
                : `Searching verified directory for "${searchQuery.trim()}".`}
            </p>
          )}
        </form>

        {/* Centered Interactive Dynamic Service Category Pills */}
        <div id="services" className="mt-7 sm:mt-8 scroll-mt-24">
          <div
            className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 max-w-5xl mx-auto"
            role="group"
            aria-label="Filter verified workers by service category"
          >
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              aria-pressed={selectedCategory === null}
              style={
                selectedCategory === null
                  ? {
                      backgroundColor: 'var(--sahayak-accent)',
                      borderColor: 'var(--sahayak-accent)',
                    }
                  : undefined
              }
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-150 cursor-pointer min-h-[44px] border ${
                selectedCategory === null
                  ? 'text-[#0F1419] font-semibold'
                  : 'bg-[#171E26] border-white/[0.1] text-[#CDD7E2] hover:border-[#5EC2B1]/50 hover:text-[#F5F3EE]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>All Services</span>
            </button>

            {activeCategories.map((category) => {
              const isSelected = selectedCategory === category.name;
              const count = getWorkerCount(category.name);

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onSelectCategory(isSelected ? null : category.name)}
                  aria-pressed={isSelected}
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--sahayak-accent)',
                          borderColor: 'var(--sahayak-accent)',
                        }
                      : undefined
                  }
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-150 cursor-pointer min-h-[44px] border ${
                    isSelected
                      ? 'text-[#0F1419] font-semibold'
                      : 'bg-[#171E26] border-white/[0.1] text-[#CDD7E2] hover:border-[#5EC2B1]/50 hover:text-[#F5F3EE]'
                  }`}
                >
                  <span style={{ color: isSelected ? '#0F1419' : 'var(--sahayak-accent)' }}>
                    <ServiceCategoryIcon iconKey={category.iconKey} className="h-3.5 w-3.5 shrink-0" />
                  </span>
                  <span>{category.name}</span>
                  {count > 0 && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isSelected ? 'text-[#0F1419]/80' : 'text-[#8E9CA9]'
                      }`}
                    >
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
