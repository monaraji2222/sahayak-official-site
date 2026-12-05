import React, { useState } from 'react';
import {
  Briefcase,
  Check,
  Download,
  Eye,
  FilterX,
  MapPin,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { WorkerProfile } from '../types';

interface VerifiedWorkersSectionProps {
  workers: WorkerProfile[];
  totalVerifiedCount: number;
  selectedCategory: string | null;
  searchQuery: string;
  onClearFilters: () => void;
  onViewProfile: (worker: WorkerProfile) => void;
  onBookNow: (worker: WorkerProfile) => void;
  onDownloadApp: () => void;
}

const WorkerAvatar: React.FC<{ worker: WorkerProfile }> = ({ worker }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = worker.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (worker.photoUrl && !imgFailed) {
    return (
      <img
        src={worker.photoUrl}
        alt={`${worker.fullName} — ${worker.category}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-16 w-16 rounded-[14px] object-cover border border-white/10 shrink-0 bg-[#0F1419]"
      />
    );
  }

  return (
    <div
      className="h-16 w-16 rounded-[14px] bg-gradient-to-br from-[#1C3336] to-[#121921] border border-[#5EC2B1]/25 flex items-center justify-center font-display font-bold text-lg text-[#5EC2B1] shrink-0"
      aria-hidden="true"
    >
      {initials || 'SH'}
    </div>
  );
};

export const VerifiedWorkersSection: React.FC<VerifiedWorkersSectionProps> = ({
  workers,
  totalVerifiedCount,
  selectedCategory,
  searchQuery,
  onClearFilters,
  onViewProfile,
  onBookNow,
  onDownloadApp,
}) => {
  const hasActiveFilter = Boolean(selectedCategory || searchQuery.trim());

  return (
    <section
      id="verified-workers"
      className="pt-4 sm:pt-6 pb-16 sm:pb-20 border-b border-white/[0.06] scroll-mt-24"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Compact Centered Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7 pb-4 border-b border-white/[0.07]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE] tracking-tight">
              Verified Workers{' '}
              {totalVerifiedCount > 0 && (
                <span className="font-mono text-sm font-medium text-[#5EC2B1] tabular-nums">
                  ({workers.length})
                </span>
              )}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#9AA8B6]">
              ID-checked local professionals across the Andaman &amp; Nicobar Islands
            </p>
          </div>

          {hasActiveFilter && (
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span className="text-[#9AA8B6]">
                Filtered:{' '}
                <strong className="text-[#5EC2B1] font-medium">
                  {[selectedCategory, searchQuery.trim() ? `"${searchQuery.trim()}"` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </strong>
              </span>
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#171E26] border border-white/[0.12] hover:border-[#5EC2B1]/50 text-[#F5F3EE] font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                <FilterX className="h-3.5 w-3.5 text-[#5EC2B1]" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Empty State A: Zero verified workers synced/added yet (Strict Zero-Fake-Data) */}
        {totalVerifiedCount === 0 ? (
          <div className="sahayak-card max-w-2xl mx-auto p-8 sm:p-11 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#5EC2B1]/12 border border-[#5EC2B1]/25 text-[#5EC2B1]">
              <UserCheck className="h-7 w-7" aria-hidden="true" />
            </div>

            <h3 className="mt-5 font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
              Verified Workers Appear Here Automatically
            </h3>

            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#A8B6C4] max-w-lg mx-auto">
              Sahayak lists only 100% real, physically ID-verified workers across the Andaman &amp;
              Nicobar Islands. No placeholder profiles are shown.
            </p>

            <div className="mt-7 flex items-center justify-center">
              <button
                type="button"
                onClick={onDownloadApp}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-sm transition-colors cursor-pointer min-h-[46px]"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Download Sahayak App to Join or Book</span>
              </button>
            </div>
          </div>
        ) : workers.length === 0 ? (
          /* Empty State B: Workers exist, but active filter has no matches */
          <div className="sahayak-card max-w-2xl mx-auto p-6 sm:p-10 text-center">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#F5F3EE]">
              No Verified Workers Match This Filter Yet
            </h3>
            <p className="mt-2 text-sm text-[#A8B6C4] max-w-md mx-auto">
              Clear your search or service filter to view all {totalVerifiedCount} verified{' '}
              {totalVerifiedCount === 1 ? 'worker' : 'workers'} currently listed.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClearFilters}
                className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] text-[#0F1419] font-display font-bold text-sm cursor-pointer transition-colors"
              >
                Show All Verified Workers
              </button>
            </div>
          </div>
        ) : (
          /* Real Verified Workers Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {workers.map((worker) => (
              <article
                key={`${worker.source}-${worker.id}`}
                className="sahayak-card p-5 flex flex-col justify-between hover:border-[#5EC2B1]/40 transition-colors duration-150"
              >
                <div>
                  {/* Top Corner Row: Worker ID Pill + Green ID Verified ✓ Badge */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#0F1419] border border-[#5EC2B1]/35 font-mono text-[11px] font-semibold text-[#5EC2B1] tabular-nums whitespace-nowrap">
                      ID: {worker.workerId}
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/30 text-[11px] font-semibold text-[#10B981] whitespace-nowrap">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>ID Verified</span>
                      <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </span>
                  </div>

                  {/* Worker Identity */}
                  <div className="flex items-center gap-3.5">
                    <WorkerAvatar worker={worker} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-lg font-bold text-[#F5F3EE] truncate">
                        {worker.fullName}
                      </h3>
                      <p className="mt-0.5 text-sm font-medium text-[#5EC2B1] truncate">
                        {worker.category}
                      </p>
                      {worker.location && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#9AA8B6] max-w-full truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#7E8D9C]" aria-hidden="true" />
                          <span className="truncate">{worker.location}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Key Metrics: Experience & Rate */}
                  <div className="mt-5 pt-4 border-t border-white/[0.07] grid grid-cols-2 gap-3 text-xs sm:text-sm">
                    <div>
                      <p className="text-[11px] text-[#8E9CA9] flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5 text-[#5EC2B1]" aria-hidden="true" />
                        <span>Experience</span>
                      </p>
                      <p className="mt-0.5 font-medium text-[#E8EDF2] tabular-nums truncate">
                        {worker.experience}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-[#8E9CA9]">Rate</p>
                      <p className="mt-0.5 font-mono text-sm sm:text-[15px] font-semibold text-[#F5F3EE] tabular-nums">
                        {worker.rateAmount > 0
                          ? `₹${worker.rateAmount.toLocaleString('en-IN')}/${worker.rateUnit}`
                          : 'On request'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Two Clean Side-by-Side Full-Width Action Buttons */}
                <div className="mt-5 pt-4 border-t border-white/[0.06] grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onViewProfile(worker)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-transparent hover:bg-white/[0.05] border border-white/[0.15] hover:border-[#5EC2B1]/60 text-[#F5F3EE] font-display font-semibold text-xs sm:text-[13px] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                    <span className="truncate">View Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBookNow(worker)}
                    style={{ backgroundColor: 'var(--sahayak-accent)' }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl hover:brightness-110 text-[#0F1419] font-display font-bold text-xs sm:text-[13px] leading-tight text-center transition-all cursor-pointer min-h-[44px]"
                  >
                    <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Book on Sahayak App</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
