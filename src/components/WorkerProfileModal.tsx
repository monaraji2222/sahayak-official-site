import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  MapPin,
  ShieldCheck,
  Smartphone,
  Star,
  X,
} from 'lucide-react';
import { CustomerReview, WorkerProfile } from '../types';

interface WorkerProfileModalProps {
  worker: WorkerProfile | null;
  reviews: CustomerReview[];
  onClose: () => void;
  onBookNow: (worker: WorkerProfile) => void;
}

function formatDate(raw: string): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const WorkerProfileModal: React.FC<WorkerProfileModalProps> = ({
  worker,
  reviews,
  onClose,
  onBookNow,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [worker?.id, worker?.photoUrl]);

  useEffect(() => {
    if (!worker) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [worker, onClose]);

  if (!worker) return null;

  const initials = worker.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  // Match real reviews specifically for this worker ID first, or same service category
  const matchingReviews = reviews
    .filter((r) => {
      if (r.rating < 4) return false;
      if (r.workerId && r.workerId.toUpperCase() === worker.workerId.toUpperCase()) {
        return true;
      }
      return r.serviceCategory.toLowerCase() === worker.category.toLowerCase();
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="worker-profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-[94vw] max-w-lg max-h-[88vh] flex flex-col rounded-[16px] bg-[#171E26] border border-white/[0.12] shadow-2xl overflow-hidden my-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/[0.08] bg-[#131920] shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#0F1419] border border-[#5EC2B1]/35 font-mono text-xs font-semibold text-[#5EC2B1] tabular-nums">
              ID: {worker.workerId}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/30 text-xs font-semibold text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ID Verified</span>
              <Check className="h-3 w-3" aria-hidden="true" />
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl text-[#9AA8B6] hover:text-[#F5F3EE] hover:bg-white/[0.06] cursor-pointer transition-colors shrink-0"
            aria-label="Close worker profile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Worker Identity Header */}
          <div className="flex items-center gap-4">
            {worker.photoUrl && !imgFailed ? (
              <img
                src={worker.photoUrl}
                alt={worker.fullName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-20 w-20 rounded-[16px] object-cover border border-white/10 shrink-0 bg-[#0F1419]"
              />
            ) : (
              <div className="h-20 w-20 rounded-[16px] bg-gradient-to-br from-[#1C3336] to-[#121921] border border-[#5EC2B1]/25 flex items-center justify-center font-display font-bold text-2xl text-[#5EC2B1] shrink-0">
                {initials || 'SH'}
              </div>
            )}

            <div className="min-w-0">
              <h2
                id="worker-profile-modal-title"
                className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]"
              >
                {worker.fullName}
              </h2>
              <p className="mt-0.5 text-sm font-semibold text-[#5EC2B1]">{worker.category}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#9AA8B6]">
                <MapPin className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                <span>
                  {worker.location
                    ? `${worker.location}, Andaman & Nicobar Islands`
                    : 'Andaman & Nicobar Islands'}
                </span>
              </p>
            </div>
          </div>

          {/* Key Verified Stats Strip */}
          <div className="grid grid-cols-3 gap-3 rounded-[14px] bg-[#0F1419] border border-white/[0.08] p-4">
            <div>
              <p className="text-[11px] text-[#8E9CA9] flex items-center gap-1">
                <Briefcase className="h-3 w-3 text-[#5EC2B1]" aria-hidden="true" />
                <span>Experience</span>
              </p>
              <p className="mt-1 font-display text-sm font-bold text-[#F5F3EE] tabular-nums">
                {worker.experience}
              </p>
            </div>

            <div>
              <p className="text-[11px] text-[#8E9CA9]">Standard Rate</p>
              <p className="mt-1 font-mono text-sm font-bold text-[#F5F3EE] tabular-nums">
                {worker.rateAmount > 0
                  ? `₹${worker.rateAmount.toLocaleString('en-IN')}/${worker.rateUnit}`
                  : 'On request'}
              </p>
            </div>

            <div>
              <p className="text-[11px] text-[#8E9CA9]">Verification</p>
              <p className="mt-1 font-display text-sm font-bold text-[#10B981]">Sahayak ID</p>
            </div>
          </div>

          {/* Bio / About */}
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5F3EE] mb-2">
              About &amp; Service Details
            </h3>
            <p className="text-sm leading-relaxed text-[#C6D2DE]">
              {worker.bio
                ? worker.bio
                : `${worker.fullName} is a physically ID-verified ${worker.category} specialist registered under Sahayak ID ${worker.workerId} serving households and establishments across the Andaman & Nicobar Islands.`}
            </p>
          </div>

          {/* Customer Reviews */}
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5F3EE] mb-3">
              Verified Customer Reviews
            </h3>
            {matchingReviews.length === 0 ? (
              <p className="rounded-[12px] bg-[#0F1419] border border-white/[0.07] px-4 py-3.5 text-xs sm:text-sm text-[#9AA8B6]">
                No customer reviews have been published for this service yet. Real 4★ and 5★
                feedback appears automatically after completed bookings.
              </p>
            ) : (
              <div className="space-y-2.5">
                {matchingReviews.map((rev) => (
                  <div
                    key={`${rev.source}-${rev.id}`}
                    className="rounded-[12px] bg-[#0F1419] border border-white/[0.07] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#F5F3EE]">
                        {rev.customerName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#5EC2B1] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-[#5EC2B1] text-[#5EC2B1]" />
                        {rev.rating}★
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#C8D3DE] leading-relaxed">
                      &ldquo;{rev.reviewText}&rdquo;
                    </p>
                    <p className="mt-1.5 text-[11px] text-[#7E8D9C]">{formatDate(rev.date)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Actions — Full-Width on Mobile, Right-Aligned on Desktop */}
        <div className="px-5 sm:px-6 py-4 border-t border-white/[0.08] bg-[#131920] grid grid-cols-1 sm:flex sm:items-center sm:justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl bg-transparent hover:bg-white/[0.05] border border-white/[0.12] text-sm font-medium text-[#C8D3DE] cursor-pointer transition-colors order-2 sm:order-1"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onBookNow(worker)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] text-[#0F1419] font-display font-bold text-sm whitespace-nowrap cursor-pointer transition-colors order-1 sm:order-2"
          >
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Book on Sahayak App</span>
          </button>
        </div>
      </div>
    </div>
  );
};
