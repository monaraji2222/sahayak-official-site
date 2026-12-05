import React, { useMemo, useState } from 'react';
import { Calendar, Check, Clock, MapPin, Phone, Save, Search, Slash, Trash2, X } from 'lucide-react';
import { computeDonorEligibility } from '../../lib/bloodEligibility';
import { BloodDonor } from '../../types';

interface BloodDonorsTabProps {
  donors: BloodDonor[];
  onUpdateDonor: (
    donor: BloodDonor,
    updates: Partial<Omit<BloodDonor, 'id' | 'source'>>
  ) => Promise<void>;
  onDeleteDonor: (donor: BloodDonor) => Promise<void>;
  onToast: (message: string) => void;
}

export const BloodDonorsTab: React.FC<BloodDonorsTabProps> = ({
  donors,
  onUpdateDonor,
  onDeleteDonor,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editNever, setEditNever] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return donors;
    return donors.filter(
      (d) =>
        d.fullName.toLowerCase().includes(q) ||
        d.bloodGroup.toLowerCase().includes(q) ||
        d.area.toLowerCase().includes(q) ||
        d.mobile.includes(q)
    );
  }, [donors, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
            Free Blood Donors
          </h2>
          <p className="mt-1 text-sm text-[#9AA8B6]">
            Manage voluntary blood donors synced with{' '}
            <code className="font-mono text-[#5EC2B1]">sahayak_blood_donors</code>. Editing a
            donation date automatically recalculates the 90/120-day recovery window.
          </p>
        </div>

        <div className="relative w-full sm:w-72 flex items-center rounded-[11px] bg-[#171E26] border border-white/[0.1] focus-within:border-[#5EC2B1]/65">
          <Search className="h-4 w-4 text-[#5EC2B1] ml-3.5 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, blood group, area..."
            className="w-full bg-transparent px-3 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#6E7D8C] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-2 text-[#8E9CA9] hover:text-[#F5F3EE] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="sahayak-card p-10 text-center">
          <p className="font-display text-base font-bold text-[#F5F3EE]">
            {donors.length === 0
              ? 'No Voluntary Blood Donors Registered Yet'
              : 'No Donors Match Your Search'}
          </p>
          <p className="mt-1.5 text-sm text-[#9AA8B6]">
            Real blood donors registered from the Sahayak Website or Mobile App appear here
            automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((donor) => {
            const eligibility = computeDonorEligibility(donor);
            const isEditing = editingId === donor.id;

            return (
              <div
                key={`${donor.source}-${donor.id}`}
                className="sahayak-card p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="h-13 w-13 rounded-full bg-[#EF4444] text-white font-mono font-bold text-base flex items-center justify-center shrink-0 tabular-nums">
                      {donor.bloodGroup}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base sm:text-lg font-bold text-[#F5F3EE] truncate">
                          {donor.fullName}
                        </h3>
                        <span className="text-xs text-[#8E9CA9]">· {donor.gender}</span>

                        {eligibility.status === 'available' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#10B981]/12 border border-[#10B981]/30 text-xs font-semibold text-[#10B981]">
                            <Check className="h-3 w-3" />
                            Available Now
                          </span>
                        )}
                        {eligibility.status === 'in_recovery' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/12 border border-amber-400/35 text-xs font-semibold text-amber-300">
                            <Clock className="h-3 w-3" />
                            In Recovery (Eligible {eligibility.nextEligibleFormatted})
                          </span>
                        )}
                        {eligibility.status === 'unavailable' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-semibold text-[#9AA8B6]">
                            <Slash className="h-3 w-3" />
                            Unavailable
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#A8B6C4]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#EF4444]" />
                          {donor.area}, Andaman &amp; Nicobar Islands
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-[#F5F3EE] tabular-nums">
                          <Phone className="h-3.5 w-3.5 text-[#5EC2B1]" />
                          +91 {donor.mobile}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs">
                          <Calendar className="h-3.5 w-3.5 text-[#5EC2B1]" />
                          {eligibility.lastDonatedFormatted}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Inline Edit Last Donation Date */}
                {isEditing && (
                  <div className="rounded-[12px] bg-[#0F1419] border border-[#5EC2B1]/30 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <input
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      disabled={editNever}
                      value={editNever ? '' : editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="rounded-[10px] bg-[#171E26] border border-white/[0.12] disabled:opacity-45 px-3.5 py-2 text-sm text-[#F5F3EE]"
                    />
                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#D6E0EA] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editNever}
                        onChange={(e) => {
                          setEditNever(e.target.checked);
                          if (e.target.checked) setEditDate('');
                        }}
                        className="accent-[#5EC2B1] h-4 w-4"
                      />
                      <span>Never Donated</span>
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateDonor(donor, {
                          neverDonated: editNever,
                          lastDonationDate: editNever ? null : editDate || null,
                        });
                        setEditingId(null);
                        onToast(`Updated donation date for ${donor.fullName}.`);
                      }}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] text-[#0F1419] font-display font-bold text-sm cursor-pointer"
                    >
                      <Save className="h-4 w-4 shrink-0" />
                      <span>Save Date</span>
                    </button>
                  </div>
                )}

                {/* Action Controls — Clean 2-Column Grid on Mobile, Flex Row on Desktop */}
                <div className="pt-3.5 border-t border-white/[0.07] grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateDonor(donor, { isAvailable: !donor.isAvailable });
                      onToast(
                        `${donor.fullName} set to ${
                          !donor.isAvailable ? 'Available' : 'Unavailable'
                        }.`
                      );
                    }}
                    className={`inline-flex items-center justify-center px-3.5 py-2.5 min-h-[42px] rounded-xl border text-xs sm:text-sm font-semibold text-center cursor-pointer transition-colors ${
                      donor.isAvailable
                        ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                        : 'bg-[#0F1419] border-white/[0.12] text-[#C8D3DE]'
                    }`}
                  >
                    {donor.isAvailable ? 'Set Unavailable' : 'Set Available'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        setEditingId(null);
                      } else {
                        setEditingId(donor.id);
                        setEditDate(donor.lastDonationDate || '');
                        setEditNever(donor.neverDonated);
                      }
                    }}
                    className="inline-flex items-center justify-center px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] hover:bg-white/[0.06] border border-white/[0.12] text-xs sm:text-sm font-medium text-[#D6E0EA] text-center cursor-pointer transition-colors"
                  >
                    {isEditing ? 'Close Date Editor' : 'Edit Donation Date'}
                  </button>

                  {confirmDeleteId === donor.id ? (
                    <div className="col-span-2 sm:col-span-1 grid grid-cols-2 sm:inline-flex items-center gap-2 sm:ml-auto">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteDonor(donor);
                          setConfirmDeleteId(null);
                          onToast(`Deleted donor ${donor.fullName}.`);
                        }}
                        className="px-3.5 py-2.5 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.12] text-xs sm:text-sm text-[#B8C5D2] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(donor.id)}
                      className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs sm:text-sm font-semibold text-rose-300 cursor-pointer transition-colors sm:ml-auto"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                      <span>Delete Donor</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
