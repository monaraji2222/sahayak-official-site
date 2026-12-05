import React, { useEffect, useState } from 'react';
import { CheckCircle2, Droplet, RefreshCw, Search, ShieldCheck, X } from 'lucide-react';
import {
  ANDAMAN_LOCALITIES,
  BLOOD_GROUPS,
  computeDonorEligibility,
  normalizeIndianMobile,
} from '../lib/bloodEligibility';
import { BloodDonor, BloodGroup, DonorGender } from '../types';

interface BloodDonorModalProps {
  open: boolean;
  initialMode: 'register' | 'update';
  donors: BloodDonor[];
  onRegisterDonor: (donor: Omit<BloodDonor, 'id' | 'source'>) => Promise<void>;
  onUpdateDonor: (
    donor: BloodDonor,
    updates: Partial<Omit<BloodDonor, 'id' | 'source'>>
  ) => Promise<void>;
  onClose: () => void;
}

export const BloodDonorModal: React.FC<BloodDonorModalProps> = ({
  open,
  initialMode,
  donors,
  onRegisterDonor,
  onUpdateDonor,
  onClose,
}) => {
  const [mode, setMode] = useState<'register' | 'update'>(initialMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Register fields
  const [fullName, setFullName] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [gender, setGender] = useState<DonorGender>('Male');
  const [mobile, setMobile] = useState('');
  const [area, setArea] = useState('');
  const [neverDonated, setNeverDonated] = useState(false);
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  // Update lookup fields
  const [lookupMobile, setLookupMobile] = useState('');
  const [matchedDonor, setMatchedDonor] = useState<BloodDonor | null>(null);
  const [updArea, setUpdArea] = useState('');
  const [updNeverDonated, setUpdNeverDonated] = useState(false);
  const [updLastDonationDate, setUpdLastDonationDate] = useState('');
  const [updIsAvailable, setUpdIsAvailable] = useState(true);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setError('');
    setSuccessMsg('');
    setMatchedDonor(null);
    setLookupMobile('');
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const todayIso = new Date().toISOString().slice(0, 10);

  const previewEligibility = computeDonorEligibility({
    id: 'preview',
    fullName: fullName || 'Donor',
    bloodGroup,
    gender,
    mobile: '0000000000',
    area: area || 'Sri Vijaya Puram',
    lastDonationDate: neverDonated ? null : lastDonationDate || null,
    neverDonated,
    isAvailable,
    source: 'local',
  });

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanedName = fullName.trim();
    const normalizedPhone = normalizeIndianMobile(mobile);
    const cleanedArea = area.trim();

    if (cleanedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (normalizedPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number for emergency Call & WhatsApp.');
      return;
    }
    if (cleanedArea.length < 2) {
      setError('Please enter your area or locality in the Andaman & Nicobar Islands.');
      return;
    }
    if (!neverDonated && !lastDonationDate) {
      setError(
        'Please select your last blood donation date or check "I have never donated blood before".'
      );
      return;
    }

    const existing = donors.find(
      (d) => normalizeIndianMobile(d.mobile) === normalizedPhone
    );
    if (existing) {
      setError(
        'This mobile number is already registered. Use "Update My Availability / Donation Date" to update your details.'
      );
      return;
    }

    setSaving(true);
    try {
      await onRegisterDonor({
        fullName: cleanedName,
        bloodGroup,
        gender,
        mobile: normalizedPhone,
        area: cleanedArea,
        lastDonationDate: neverDonated ? null : lastDonationDate,
        neverDonated,
        isAvailable,
      });

      setSuccessMsg(
        `Thank you, ${cleanedName}! You are now registered as a ${bloodGroup} voluntary blood donor for the Andaman & Nicobar Islands.`
      );
      setFullName('');
      setMobile('');
      setArea('');
      setLastDonationDate('');
      setNeverDonated(false);
      setIsAvailable(true);
    } finally {
      setSaving(false);
    }
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const normalizedPhone = normalizeIndianMobile(lookupMobile);
    if (normalizedPhone.length !== 10) {
      setError('Please enter your registered 10-digit mobile number.');
      return;
    }

    const found = donors.find(
      (d) => normalizeIndianMobile(d.mobile) === normalizedPhone
    );
    if (!found) {
      setMatchedDonor(null);
      setError(
        'No registered blood donor found with that mobile number. You can register as a new donor instead.'
      );
      return;
    }

    setMatchedDonor(found);
    setUpdArea(found.area);
    setUpdNeverDonated(found.neverDonated);
    setUpdLastDonationDate(found.lastDonationDate || '');
    setUpdIsAvailable(found.isAvailable);
  };

  const handleUpdateSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedDonor) return;
    setError('');
    setSuccessMsg('');

    if (!updNeverDonated && !updLastDonationDate) {
      setError(
        'Please enter your last donation date or check "I have never donated blood before".'
      );
      return;
    }

    setSaving(true);
    try {
      await onUpdateDonor(matchedDonor, {
        area: updArea.trim() || matchedDonor.area,
        neverDonated: updNeverDonated,
        lastDonationDate: updNeverDonated ? null : updLastDonationDate,
        isAvailable: updIsAvailable,
      });
      setSuccessMsg(
        'Your blood donor availability and donation date have been updated successfully.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blood-donor-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[94vw] max-w-lg max-h-[88vh] flex flex-col rounded-[16px] bg-[#171E26] border border-white/[0.12] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/[0.08] bg-[#131920] shrink-0">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] uppercase tracking-[0.05em]">
              <Droplet className="h-3.5 w-3.5 fill-[#EF4444]/30 shrink-0" aria-hidden="true" />
              <span className="truncate">Free Blood · Andaman &amp; Nicobar Islands</span>
            </p>
            <h2
              id="blood-donor-modal-title"
              className="mt-1 font-display text-lg sm:text-xl font-bold text-[#F5F3EE]"
            >
              {mode === 'register'
                ? 'Register as Free Blood Donor'
                : 'Update Availability / Donation Date'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl text-[#9AA8B6] hover:text-[#F5F3EE] hover:bg-white/[0.06] cursor-pointer transition-colors shrink-0"
            aria-label="Close blood donor modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 sm:px-6 pt-4 shrink-0">
          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#0F1419] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-2.5 px-3 min-h-[42px] rounded-lg text-xs sm:text-sm font-display font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#EF4444] text-white'
                  : 'text-[#A8B6C4] hover:text-[#F5F3EE]'
              }`}
            >
              Register New Donor
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('update');
                setError('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-2.5 px-3 min-h-[42px] rounded-lg text-xs sm:text-sm font-display font-semibold transition-colors cursor-pointer ${
                mode === 'update'
                  ? 'bg-[#5EC2B1] text-[#0F1419]'
                  : 'text-[#A8B6C4] hover:text-[#F5F3EE]'
              }`}
            >
              Update My Status
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {successMsg && (
            <div className="rounded-[12px] bg-[#10B981]/12 border border-[#10B981]/30 p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-[#10B981] shrink-0 mt-0.5" />
              <div className="text-sm text-[#D8F3E8]">
                <p>{successMsg}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2.5 text-xs font-bold text-[#5EC2B1] hover:underline cursor-pointer"
                >
                  Return to Blood Donor Directory
                </button>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-[11px] bg-rose-500/12 border border-rose-500/30 px-4 py-3 text-xs sm:text-sm text-rose-200"
            >
              {error}
            </div>
          )}

          {mode === 'register' ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="donor-full-name"
                    className="block text-xs font-medium text-[#C5D1DD] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="donor-full-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    required
                    className="w-full rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="donor-mobile"
                    className="block text-xs font-medium text-[#C5D1DD] mb-1.5"
                  >
                    Mobile Number (Call &amp; WhatsApp) *
                  </label>
                  <input
                    id="donor-mobile"
                    type="tel"
                    inputMode="numeric"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    required
                    className="w-full rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE] placeholder:text-[#667584]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="donor-blood-group"
                    className="block text-xs font-medium text-[#C5D1DD] mb-1.5"
                  >
                    Blood Group *
                  </label>
                  <select
                    id="donor-blood-group"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                    className="w-full rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE]"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                    Gender (Safe Gap: 90d Male / 120d Female) *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Male', 'Female'] as DonorGender[]).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`py-2.5 px-3 rounded-[11px] border text-sm font-medium transition-colors cursor-pointer ${
                          gender === g
                            ? 'bg-[#5EC2B1]/15 border-[#5EC2B1] text-[#5EC2B1] font-semibold'
                            : 'bg-[#0F1419] border-white/[0.1] text-[#C5D1DD] hover:border-white/25'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="donor-area"
                  className="block text-xs font-medium text-[#C5D1DD] mb-1.5"
                >
                  Area / Locality in Andaman &amp; Nicobar Islands *
                </label>
                <input
                  id="donor-area"
                  type="text"
                  list="andaman-localities-list"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Sri Vijaya Puram, Haddo, Aberdeen, Garacharma, Bambooflat..."
                  required
                  className="w-full rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
                />
                <datalist id="andaman-localities-list">
                  {ANDAMAN_LOCALITIES.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>

              {/* Last Donation Date + Never Donated Checkbox */}
              <div className="rounded-[12px] bg-[#0F1419] border border-white/[0.08] p-4 space-y-3">
                <div>
                  <label
                    htmlFor="donor-last-date"
                    className="block text-xs font-medium text-[#C5D1DD] mb-1.5"
                  >
                    Last Blood Donation Date
                  </label>
                  <input
                    id="donor-last-date"
                    type="date"
                    max={todayIso}
                    disabled={neverDonated}
                    value={neverDonated ? '' : lastDonationDate}
                    onChange={(e) => setLastDonationDate(e.target.value)}
                    className="w-full rounded-[10px] bg-[#171E26] border border-white/[0.1] disabled:opacity-45 px-3.5 py-2 text-sm text-[#F5F3EE]"
                  />
                </div>

                <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-[#D6E0EA] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={neverDonated}
                    onChange={(e) => {
                      setNeverDonated(e.target.checked);
                      if (e.target.checked) setLastDonationDate('');
                    }}
                    className="accent-[#5EC2B1] h-4 w-4"
                  />
                  <span>I have never donated blood before</span>
                </label>

                {!neverDonated && lastDonationDate && (
                  <p className="text-xs text-[#9AA8B6]">
                    {previewEligibility.status === 'in_recovery'
                      ? `Safe recovery notice (${previewEligibility.cooldownDays} days for ${gender}): Your status will show In Recovery until ${previewEligibility.nextEligibleFormatted}.`
                      : `Eligible to donate now (${previewEligibility.cooldownDays}-day safe gap completed).`}
                  </p>
                )}
              </div>

              {/* Availability Toggle */}
              <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[#0F1419] border border-white/[0.08] px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[#F5F3EE]">
                    {isAvailable ? 'Available for Emergency' : 'Not Available Right Now'}
                  </p>
                  <p className="text-xs text-[#8E9CA9]">
                    Only available &amp; eligible donors display Call and WhatsApp buttons.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isAvailable}
                  onClick={() => setIsAvailable((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    isAvailable ? 'bg-[#10B981]' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isAvailable ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-[12px] bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white font-display font-bold text-sm transition-colors cursor-pointer min-h-[48px]"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{saving ? 'Registering Donor...' : 'Submit Free Blood Donor Registration'}</span>
              </button>
            </form>
          ) : (
            /* UPDATE MY AVAILABILITY / DONATION DATE TAB */
            <div className="space-y-5">
              <form onSubmit={handleLookupSubmit} className="space-y-3">
                <label
                  htmlFor="lookup-donor-mobile"
                  className="block text-xs font-medium text-[#C5D1DD]"
                >
                  Enter Your Registered 10-Digit Mobile Number
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="lookup-donor-mobile"
                    type="tel"
                    inputMode="numeric"
                    value={lookupMobile}
                    onChange={(e) => setLookupMobile(e.target.value)}
                    placeholder="e.g. 94342XXXXX"
                    required
                    className="flex-1 rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE] placeholder:text-[#667584]"
                  />
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-sm whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>Find My Record</span>
                  </button>
                </div>
              </form>

              {matchedDonor && (
                <form
                  onSubmit={handleUpdateSave}
                  className="rounded-[14px] bg-[#0F1419] border border-[#5EC2B1]/25 p-4 sm:p-5 space-y-4"
                >
                  <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08]">
                    <span className="h-11 w-11 rounded-full bg-[#EF4444] text-white font-mono font-bold text-sm flex items-center justify-center shrink-0">
                      {matchedDonor.bloodGroup}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-[#F5F3EE] truncate">
                        {matchedDonor.fullName}
                      </p>
                      <p className="text-xs text-[#9AA8B6]">
                        {matchedDonor.gender} · +91 {matchedDonor.mobile}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                      Area / Locality
                    </label>
                    <input
                      type="text"
                      list="andaman-localities-list-update"
                      value={updArea}
                      onChange={(e) => setUpdArea(e.target.value)}
                      className="w-full rounded-[10px] bg-[#171E26] border border-white/[0.1] px-3.5 py-2 text-sm text-[#F5F3EE]"
                    />
                    <datalist id="andaman-localities-list-update">
                      {ANDAMAN_LOCALITIES.map((loc) => (
                        <option key={loc} value={loc} />
                      ))}
                    </datalist>
                  </div>

                  <div className="space-y-2.5">
                    <label className="block text-xs font-medium text-[#C5D1DD]">
                      Last Blood Donation Date
                    </label>
                    <input
                      type="date"
                      max={todayIso}
                      disabled={updNeverDonated}
                      value={updNeverDonated ? '' : updLastDonationDate}
                      onChange={(e) => setUpdLastDonationDate(e.target.value)}
                      className="w-full rounded-[10px] bg-[#171E26] border border-white/[0.1] disabled:opacity-45 px-3.5 py-2 text-sm text-[#F5F3EE]"
                    />
                    <label className="inline-flex items-center gap-2 text-xs text-[#D6E0EA] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={updNeverDonated}
                        onChange={(e) => {
                          setUpdNeverDonated(e.target.checked);
                          if (e.target.checked) setUpdLastDonationDate('');
                        }}
                        className="accent-[#5EC2B1] h-4 w-4"
                      />
                      <span>I have never donated blood before</span>
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-[11px] bg-[#171E26] border border-white/[0.08] px-3.5 py-3">
                    <span className="text-sm font-medium text-[#F5F3EE]">
                      {updIsAvailable ? 'Available for Emergency' : 'Not Available Right Now'}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={updIsAvailable}
                      onClick={() => setUpdIsAvailable((prev) => !prev)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        updIsAvailable ? 'bg-[#10B981]' : 'bg-white/15'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          updIsAvailable ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] disabled:opacity-60 text-[#0F1419] font-display font-bold text-sm cursor-pointer transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>{saving ? 'Updating...' : 'Save Updated Donor Status'}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
