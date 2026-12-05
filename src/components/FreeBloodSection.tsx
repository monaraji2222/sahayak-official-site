import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Droplet,
  FilterX,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Slash,
  X,
} from 'lucide-react';
import {
  BLOOD_GROUPS,
  buildBloodTelUrl,
  buildBloodWhatsAppUrl,
  computeDonorEligibility,
} from '../lib/bloodEligibility';
import { BloodDonor, BloodGroup } from '../types';

interface FreeBloodSectionProps {
  donors: BloodDonor[];
  onOpenRegisterModal: () => void;
  onOpenUpdateModal: () => void;
}

export const FreeBloodSection: React.FC<FreeBloodSectionProps> = ({
  donors,
  onOpenRegisterModal,
  onOpenUpdateModal,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<'All' | BloodGroup>('All');
  const [areaQuery, setAreaQuery] = useState('');
  const [showAvailableOnly, setShowAvailableOnly] = useState(true);

  const enrichedDonors = useMemo(() => {
    return donors.map((donor) => ({
      donor,
      eligibility: computeDonorEligibility(donor),
    }));
  }, [donors]);

  // Count of currently eligible & available donors per blood group
  const availableCountByGroup = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    for (const group of BLOOD_GROUPS) {
      counts[group] = 0;
    }
    for (const item of enrichedDonors) {
      if (item.eligibility.status === 'available') {
        counts.All += 1;
        counts[item.donor.bloodGroup] = (counts[item.donor.bloodGroup] || 0) + 1;
      }
    }
    return counts;
  }, [enrichedDonors]);

  const filteredDonors = useMemo(() => {
    const q = areaQuery.trim().toLowerCase();
    return enrichedDonors
      .filter(({ donor, eligibility }) => {
        if (selectedGroup !== 'All' && donor.bloodGroup !== selectedGroup) {
          return false;
        }
        if (showAvailableOnly && eligibility.status !== 'available') {
          return false;
        }
        if (!q) return true;
        return (
          donor.area.toLowerCase().includes(q) ||
          donor.fullName.toLowerCase().includes(q) ||
          donor.bloodGroup.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Available first, then in_recovery, then unavailable
        const order = { available: 0, in_recovery: 1, unavailable: 2 };
        return order[a.eligibility.status] - order[b.eligibility.status];
      });
  }, [enrichedDonors, selectedGroup, areaQuery, showAvailableOnly]);

  const hasActiveFilters =
    selectedGroup !== 'All' || areaQuery.trim().length > 0 || showAvailableOnly;

  return (
    <section
      id="free-blood"
      className="py-16 sm:py-20 border-b border-white/[0.06] scroll-mt-24"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Section Header + Register / Update Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.06em] text-[#EF4444] uppercase">
              <Droplet className="h-4 w-4 fill-[#EF4444]/30 shrink-0" aria-hidden="true" />
              <span>Voluntary Emergency Blood Directory · Andaman &amp; Nicobar Islands</span>
            </div>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F5F3EE] tracking-tight">
              Free Blood Donors
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#A8B6C4] max-w-2xl">
              Connect directly with voluntary blood donors across the Andaman &amp; Nicobar Islands
              with automatic 90/120-day safe recovery tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={onOpenRegisterModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-display font-bold text-sm transition-colors cursor-pointer min-h-[44px]"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Register as Free Blood Donor</span>
            </button>

            <button
              type="button"
              onClick={onOpenUpdateModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#171E26] hover:bg-[#1E2732] border border-white/[0.12] hover:border-[#5EC2B1]/50 text-[#F5F3EE] font-display font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
              <span>Update Availability / Date</span>
            </button>
          </div>
        </div>

        {/* Blood Group Filter Pills + Area Search + Show Available Only Toggle */}
        <div className="sahayak-card p-4 sm:p-5 mb-7 space-y-4">
          {/* Horizontally Scrollable Blood Group Filter Pills on Mobile */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-2 flex-nowrap sm:flex-wrap sm:overflow-visible sm:pb-0 -mx-1 px-1"
            role="group"
            aria-label="Filter blood donors by blood group"
          >
            <button
              type="button"
              onClick={() => setSelectedGroup('All')}
              aria-pressed={selectedGroup === 'All'}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-display font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border min-h-[44px] ${
                selectedGroup === 'All'
                  ? 'bg-[#EF4444] border-[#EF4444] text-white'
                  : 'bg-[#0F1419] border-white/[0.1] text-[#D0DAE4] hover:border-[#EF4444]/50'
              }`}
            >
              <span>All</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  selectedGroup === 'All' ? 'text-white/90' : 'text-[#8E9CA9]'
                }`}
              >
                ({availableCountByGroup.All})
              </span>
            </button>

            {BLOOD_GROUPS.map((group) => {
              const active = selectedGroup === group;
              const availCount = availableCountByGroup[group] || 0;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedGroup(active ? 'All' : group)}
                  aria-pressed={active}
                  className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-mono font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border min-h-[44px] tabular-nums ${
                    active
                      ? 'bg-[#EF4444] border-[#EF4444] text-white'
                      : 'bg-[#0F1419] border-white/[0.1] text-[#D0DAE4] hover:border-[#EF4444]/50'
                  }`}
                >
                  <span>{group}</span>
                  <span className={active ? 'text-white/90' : 'text-[#8E9CA9]'}>
                    ({availCount})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Locality Search + Show Available Only Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-3 border-t border-white/[0.07]">
            <div className="relative flex-1 flex items-center rounded-[12px] bg-[#0F1419] border border-white/[0.1] focus-within:border-[#5EC2B1]/65 transition-colors">
              <Search className="h-4 w-4 text-[#5EC2B1] ml-3.5 shrink-0" aria-hidden="true" />
              <input
                type="text"
                value={areaQuery}
                onChange={(e) => setAreaQuery(e.target.value)}
                placeholder="Search area: Sri Vijaya Puram, Haddo, Aberdeen, Garacharma, Bambooflat, Rangat, Diglipur..."
                className="w-full bg-transparent px-3 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#7E8C9B] focus:outline-none"
                aria-label="Search blood donors by area or locality"
              />
              {areaQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setAreaQuery('')}
                  className="p-2 text-[#8E9CA9] hover:text-[#F5F3EE] cursor-pointer"
                  aria-label="Clear locality search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <label className="inline-flex items-center justify-between sm:justify-start gap-3 px-4 py-2.5 rounded-[12px] bg-[#0F1419] border border-white/[0.1] cursor-pointer select-none shrink-0 min-h-[44px]">
              <span className="text-xs sm:text-sm font-medium text-[#E0E7EE] whitespace-nowrap">
                Show Available Only
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={showAvailableOnly}
                onClick={() => setShowAvailableOnly((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  showAvailableOnly ? 'bg-[#10B981]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    showAvailableOnly ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </label>
          </div>
        </div>

        {/* Empty State A: 0 donors registered yet (Strict Zero-Fake-Data Rule) */}
        {donors.length === 0 ? (
          <div className="sahayak-card max-w-2xl mx-auto p-8 sm:p-11 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EF4444]/15 border border-[#EF4444]/35 text-[#EF4444]">
              <Droplet className="h-7 w-7 fill-[#EF4444]/20" aria-hidden="true" />
            </div>

            <h3 className="mt-5 font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
              Voluntary Blood Donor Directory
            </h3>

            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#B2C0CE] max-w-lg mx-auto">
              No voluntary blood donors registered yet — register below to help save lives in
              Andaman &amp; Nicobar Islands
            </p>

            <div className="mt-7 flex items-center justify-center">
              <button
                type="button"
                onClick={onOpenRegisterModal}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-display font-bold text-sm transition-colors cursor-pointer min-h-[46px]"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Register as Free Blood Donor</span>
              </button>
            </div>
          </div>
        ) : filteredDonors.length === 0 ? (
          /* Empty State B: Donors exist, but active filters hide all */
          <div className="sahayak-card max-w-2xl mx-auto p-6 sm:p-8 text-center">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F5F3EE]">
              No Matching Blood Donors Found
            </h3>
            <p className="mt-2 text-sm text-[#A8B6C4] max-w-md mx-auto">
              {showAvailableOnly
                ? 'No currently available donors match this filter. You can view donors in recovery or clear your blood group and area filters.'
                : 'Try selecting All blood groups or clearing your locality search.'}
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              {showAvailableOnly && (
                <button
                  type="button"
                  onClick={() => setShowAvailableOnly(false)}
                  className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl bg-[#171E26] border border-white/[0.15] hover:border-[#5EC2B1]/50 text-sm font-medium text-[#F5F3EE] cursor-pointer transition-colors"
                >
                  Show All Registered Donors
                </button>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedGroup('All');
                    setAreaQuery('');
                    setShowAvailableOnly(false);
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] text-[#0F1419] font-display font-bold text-sm cursor-pointer transition-colors"
                >
                  <FilterX className="h-4 w-4" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Real Blood Donors Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDonors.map(({ donor, eligibility }) => (
              <article
                key={`${donor.source}-${donor.id}`}
                className="sahayak-card p-5 flex flex-col justify-between hover:border-[#EF4444]/35 transition-colors duration-150"
              >
                <div>
                  {/* Top Row: Bold Circular Blood Group Badge + Identity */}
                  <div className="flex items-center gap-3.5">
                    <div
                      className="h-14 w-14 rounded-full bg-[#EF4444] text-white border-2 border-[#FCA5A5]/30 flex items-center justify-center font-mono font-bold text-lg shrink-0 shadow-sm tabular-nums"
                      aria-label={`Blood group ${donor.bloodGroup}`}
                    >
                      {donor.bloodGroup}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#F5F3EE] truncate">
                        {donor.fullName}
                      </h3>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#B8C5D2] max-w-full truncate">
                        <MapPin className="h-3.5 w-3.5 text-[#EF4444] shrink-0" aria-hidden="true" />
                        <span className="truncate">{donor.area}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#7E8D9C]">
                        Andaman &amp; Nicobar Islands · {donor.gender}
                      </p>
                    </div>
                  </div>

                  {/* Last Donation Date */}
                  <div className="mt-4 pt-3.5 border-t border-white/[0.07] space-y-2.5 text-xs sm:text-[13px]">
                    <p className="flex items-center gap-2 text-[#C8D3DE]">
                      <Calendar className="h-4 w-4 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                      <span>{eligibility.lastDonatedFormatted}</span>
                    </p>

                    {/* Automatic 90/120-Day Eligibility & Live Status Badge */}
                    <div>
                      {eligibility.status === 'available' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/30 text-xs font-semibold text-[#10B981]">
                          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Available Now ✓</span>
                        </span>
                      )}

                      {eligibility.status === 'in_recovery' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/12 border border-amber-400/35 text-xs font-semibold text-amber-300">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            In Recovery (Eligible on {eligibility.nextEligibleFormatted})
                          </span>
                        </span>
                      )}

                      {eligibility.status === 'unavailable' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-semibold text-[#9AA8B6]">
                          <Slash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Currently Unavailable</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Emergency Call & WhatsApp Buttons — Strictly Shown ONLY When Available */}
                {eligibility.status === 'available' && (
                  <div className="mt-5 pt-4 border-t border-white/[0.06] grid grid-cols-2 gap-2.5">
                    <a
                      href={buildBloodTelUrl(donor)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-sm whitespace-nowrap transition-colors min-h-[44px]"
                    >
                      <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Call</span>
                    </a>

                    <a
                      href={buildBloodWhatsAppUrl(donor)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-display font-bold text-sm whitespace-nowrap transition-colors min-h-[44px]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
