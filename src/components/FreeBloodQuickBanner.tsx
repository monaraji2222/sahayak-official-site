import React from 'react';
import { ArrowRight, Droplet, Plus } from 'lucide-react';

interface FreeBloodQuickBannerProps {
  availableDonorCount: number;
  totalDonorCount: number;
  onJumpToBlood: () => void;
  onRegisterDonor: () => void;
}

export const FreeBloodQuickBanner: React.FC<FreeBloodQuickBannerProps> = ({
  availableDonorCount,
  totalDonorCount,
  onJumpToBlood,
  onRegisterDonor,
}) => {
  return (
    <section className="py-6 sm:py-8 border-b border-white/[0.06]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="rounded-[16px] bg-gradient-to-r from-[#1E1418] via-[#171E26] to-[#171E26] border border-[#EF4444]/25 px-5 py-4 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#EF4444]/15 border border-[#EF4444]/35 text-[#EF4444]">
              <Droplet className="h-5 w-5 fill-[#EF4444]/25" aria-hidden="true" />
            </span>

            <div>
              <p className="font-display text-sm sm:text-base font-bold text-[#F5F3EE]">
                Free Blood Help · Emergency Donor List
              </p>
              <p className="mt-0.5 text-xs sm:text-sm text-[#B8C4D0]">
                {totalDonorCount > 0 ? (
                  <>
                    <span className="font-mono font-semibold text-[#10B981] tabular-nums">
                      {availableDonorCount}
                    </span>{' '}
                    available voluntary {availableDonorCount === 1 ? 'donor' : 'donors'} ready for
                    emergency blood help in Andaman &amp; Nicobar Islands.
                  </>
                ) : (
                  'Voluntary emergency blood donor directory for Andaman & Nicobar Islands — 100% free community support.'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:flex md:items-center gap-2.5 w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={onJumpToBlood}
              className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white font-display font-bold text-sm whitespace-nowrap transition-colors cursor-pointer min-h-[44px]"
            >
              <span>Find Blood Donors</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onRegisterDonor}
              className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F1419] hover:bg-white/[0.06] border border-white/[0.12] hover:border-[#EF4444]/45 text-[#F5F3EE] font-display font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer min-h-[44px]"
            >
              <Plus className="h-4 w-4 text-[#EF4444] shrink-0" aria-hidden="true" />
              <span>Register Donor</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
