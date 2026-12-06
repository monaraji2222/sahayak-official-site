import React, { useState } from 'react';
import { CheckCircle2, KeyRound, MapPin, ShieldCheck } from 'lucide-react';
import { SAHAYAK_FIREBASE_PROJECT_ID } from '../../lib/storage';
import { OwnerSettings } from '../../types';
import { SahayakLogo } from '../SahayakLogo';

interface BrandingSecurityTabProps {
  settings: OwnerSettings;
  onSaveSettings: (
    next: OwnerSettings
  ) => Promise<{ cloudSynced: boolean; error?: string }>;
  onToast: (message: string) => void;
}

export const BrandingSecurityTab: React.FC<BrandingSecurityTabProps> = ({
  settings,
  onSaveSettings,
  onToast,
}) => {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');

    if (currentPin !== settings.ownerPin) {
      setPinError('Current 6-digit Owner PIN does not match.');
      return;
    }
    if (!/^\d{6}$/.test(newPin)) {
      setPinError('New Owner PIN must be exactly 6 numeric digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('New PIN and confirmation PIN do not match.');
      return;
    }

    setSavingPin(true);
    try {
      await onSaveSettings({
        ...settings,
        ownerPin: newPin,
      });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      onToast('6-digit Owner PIN updated securely.');
    } finally {
      setSavingPin(false);
    }
  };

  const activeProjectId = settings.firebaseConfig?.projectId || SAHAYAK_FIREBASE_PROJECT_ID;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
          Security &amp; PIN
        </h2>
        <p className="text-sm text-[#9AA8B6] mt-1">
          Manage your 6-digit Owner PIN and verify official regional branding for the Andaman
          &amp; Nicobar Islands.
        </p>
      </div>

      {/* Card 1: Change 6-Digit Owner PIN */}
      <form onSubmit={handleChangePin} className="sahayak-card p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5EC2B1]/12 border border-[#5EC2B1]/25 text-[#5EC2B1]">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#F5F3EE]">
              Change 6-Digit Owner PIN
            </h3>
            <p className="text-xs text-[#9AA8B6] mt-0.5">
              Protects Mohan Prakash&apos;s Owner Admin Dashboard on this browser and synced{' '}
              <code className="font-mono text-[#5EC2B1]">sahayak_config</code>. Default PIN is{' '}
              <code className="font-mono text-[#F5F3EE]">123456</code> until changed.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="security-current-pin"
              className="block text-xs font-semibold text-[#C5D1DD] mb-1.5"
            >
              Current 6-Digit PIN
            </label>
            <input
              id="security-current-pin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm font-mono tracking-[0.25em] text-[#F5F3EE]"
              required
            />
          </div>

          <div>
            <label
              htmlFor="security-new-pin"
              className="block text-xs font-semibold text-[#C5D1DD] mb-1.5"
            >
              New 6-Digit PIN
            </label>
            <input
              id="security-new-pin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm font-mono tracking-[0.25em] text-[#F5F3EE]"
              required
            />
          </div>

          <div>
            <label
              htmlFor="security-confirm-pin"
              className="block text-xs font-semibold text-[#C5D1DD] mb-1.5"
            >
              Confirm New PIN
            </label>
            <input
              id="security-confirm-pin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm font-mono tracking-[0.25em] text-[#F5F3EE]"
              required
            />
          </div>
        </div>

        {pinError && (
          <p className="text-xs text-amber-200 bg-amber-400/10 border border-amber-400/25 rounded-xl px-4 py-2.5">
            {pinError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPin}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-display font-bold text-[#0F1419] bg-[#5EC2B1] hover:bg-[#70D0BF] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{savingPin ? 'Updating PIN...' : 'Update Owner PIN'}</span>
          </button>
        </div>
      </form>

      {/* Card 2: Official Region & Brand Verification */}
      <div className="sahayak-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/12 border border-[#10B981]/25 text-[#10B981]">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#F5F3EE]">
                Region &amp; Brand Verification
              </h3>
              <p className="text-xs text-[#9AA8B6] mt-0.5">
                Official full region branding and unified database identity locked across Sahayak.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#0F1419] border border-white/[0.08] px-4 py-3 self-start sm:self-auto">
            <SahayakLogo customLogoUrl={settings.branding.customLogoUrl} />
          </div>
        </div>

        <div className="divide-y divide-white/[0.07] border-y border-white/[0.07] text-sm">
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-[#9AA8B6]">Owner Display Name</span>
            <span className="font-semibold text-[#F5F3EE] inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              Mohan Prakash
            </span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-[#9AA8B6]">Official Region Branding</span>
            <span className="font-semibold text-[#F5F3EE] inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              Andaman &amp; Nicobar Islands (Full Name Enforced)
            </span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-[#9AA8B6]">Unified Firebase Project</span>
            <span className="font-mono text-xs sm:text-sm text-[#5EC2B1]">
              {activeProjectId} · sahayak_config &amp; sahayak_reviews
            </span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-[#9AA8B6]">Admin Access Trigger</span>
            <span className="text-xs sm:text-sm text-[#CBD5E1]">
              5 quick taps on top-left Sahayak logo + 6-digit PIN
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
