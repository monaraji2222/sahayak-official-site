import React, { useEffect, useRef, useState } from 'react';
import {
  KeyRound,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Type,
  Upload,
} from 'lucide-react';
import { DEFAULT_BRANDING } from '../../constants/services';
import { compressImageFileToDataUrl } from '../../lib/storage';
import { OwnerSettings } from '../../types';
import { SahayakLogo } from '../SahayakLogo';

interface BrandingSecurityTabProps {
  settings: OwnerSettings;
  onSaveSettings: (next: OwnerSettings) => Promise<void>;
  onToast: (message: string) => void;
}

export const BrandingSecurityTab: React.FC<BrandingSecurityTabProps> = ({
  settings,
  onSaveSettings,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [customLogoUrl, setCustomLogoUrl] = useState(
    settings.branding.customLogoUrl
  );
  const [primaryAccent, setPrimaryAccent] = useState(
    settings.branding.primaryAccent
  );
  const [backgroundColor, setBackgroundColor] = useState(
    settings.branding.backgroundColor
  );
  const [cardSurfaceColor, setCardSurfaceColor] = useState(
    settings.branding.cardSurfaceColor
  );
  const [heroHeadline, setHeroHeadline] = useState(
    settings.branding.heroHeadline
  );
  const [heroSubtitle, setHeroSubtitle] = useState(
    settings.branding.heroSubtitle
  );
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);

  // PIN change state
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  useEffect(() => {
    setCustomLogoUrl(settings.branding.customLogoUrl);
    setPrimaryAccent(settings.branding.primaryAccent);
    setBackgroundColor(settings.branding.backgroundColor);
    setCardSurfaceColor(settings.branding.cardSurfaceColor);
    setHeroHeadline(settings.branding.heroHeadline);
    setHeroSubtitle(settings.branding.heroSubtitle);
  }, [settings.branding]);

  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const compressed = await compressImageFileToDataUrl(file, 220, 0.9);
      setCustomLogoUrl(compressed);
      await onSaveSettings({
        ...settings,
        branding: {
          ...settings.branding,
          customLogoUrl: compressed,
          primaryAccent,
          backgroundColor,
          cardSurfaceColor,
          heroHeadline,
          heroSubtitle,
        },
      });
      onToast('Custom Sahayak logo uploaded and applied');
    } catch {
      onToast('Unable to process selected logo image');
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetLogo = async () => {
    setCustomLogoUrl('');
    await onSaveSettings({
      ...settings,
      branding: {
        ...settings.branding,
        customLogoUrl: '',
        primaryAccent,
        backgroundColor,
        cardSurfaceColor,
        heroHeadline,
        heroSubtitle,
      },
    });
    onToast('Restored default Sahayak Sea-Turtle logo');
  };

  const handleResetColors = async () => {
    setPrimaryAccent(DEFAULT_BRANDING.primaryAccent);
    setBackgroundColor(DEFAULT_BRANDING.backgroundColor);
    setCardSurfaceColor(DEFAULT_BRANDING.cardSurfaceColor);
    await onSaveSettings({
      ...settings,
      branding: {
        ...settings.branding,
        customLogoUrl,
        primaryAccent: DEFAULT_BRANDING.primaryAccent,
        backgroundColor: DEFAULT_BRANDING.backgroundColor,
        cardSurfaceColor: DEFAULT_BRANDING.cardSurfaceColor,
        heroHeadline,
        heroSubtitle,
      },
    });
    onToast('Restored default Obsidian & Coastal Mint-Teal colors');
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBranding(true);
    try {
      await onSaveSettings({
        ...settings,
        branding: {
          customLogoUrl,
          primaryAccent: primaryAccent || DEFAULT_BRANDING.primaryAccent,
          backgroundColor: backgroundColor || DEFAULT_BRANDING.backgroundColor,
          cardSurfaceColor:
            cardSurfaceColor || DEFAULT_BRANDING.cardSurfaceColor,
          heroHeadline: heroHeadline.trim() || DEFAULT_BRANDING.heroHeadline,
          heroSubtitle: heroSubtitle.trim() || DEFAULT_BRANDING.heroSubtitle,
        },
      });
      onToast('Branding, theme colors, and hero copy saved');
    } finally {
      setSavingBranding(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');

    if (currentPin !== settings.ownerPin) {
      setPinError('Current 6-digit Owner PIN is incorrect.');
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
      onToast('6-digit Owner PIN updated securely');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#F5F3EE]">
          Branding &amp; Security
        </h2>
        <p className="text-sm text-[#94A3B8] mt-1">
          Customize your Sahayak logo, live website theme palette, Home page headline, and 6-digit Owner PIN.
        </p>
      </div>

      {/* Logo Upload Section */}
      <div
        className="rounded-2xl border border-white/[0.08] p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: 'var(--sahayak-surface)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[#F5F3EE]">
              Sahayak Official Logo
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1">
              Upload a square PNG/JPG emblem (auto-compressed) or keep the signature Coastal Mint-Teal Sea-Turtle emblem.
            </p>
          </div>
          <div className="rounded-xl bg-[#0F1419] border border-white/[0.08] px-4 py-3">
            <SahayakLogo customLogoUrl={customLogoUrl} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingLogo}
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-[#0F1419] bg-[#F5F3EE] hover:bg-white transition-colors cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-4 h-4 shrink-0" />
            {uploadingLogo ? 'Compressing Logo...' : 'Upload Custom Logo'}
          </button>

          {customLogoUrl && (
            <button
              type="button"
              onClick={() => void handleResetLogo()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-[#CBD5E1] bg-[#0F1419] border border-white/[0.1] hover:border-white/[0.2] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              Reset Default Turtle Logo
            </button>
          )}
        </div>
      </div>

      {/* Live Theme Colors & Hero Copy Form */}
      <form
        onSubmit={handleSaveBranding}
        className="rounded-2xl border border-white/[0.08] p-5 sm:p-6 space-y-6"
        style={{ backgroundColor: 'var(--sahayak-surface)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-[#5EC2B1]" />
            <div>
              <h3 className="text-base font-semibold text-[#F5F3EE]">
                Live Theme Color Pickers
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Adjust primary accent, main background, and card surface colors.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleResetColors()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-[#CBD5E1] bg-[#0F1419] border border-white/[0.1] hover:border-white/[0.2] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            Reset Default Colors
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Primary Accent */}
          <div className="rounded-xl bg-[#0F1419] border border-white/[0.08] p-3.5 space-y-2">
            <label className="block text-xs font-medium text-[#94A3B8]">
              Primary Brand Accent
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={primaryAccent}
                onChange={(e) => setPrimaryAccent(e.target.value)}
                className="w-10 h-10 rounded-lg border border-white/[0.15] bg-transparent cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={primaryAccent}
                onChange={(e) => setPrimaryAccent(e.target.value)}
                className="w-full rounded-lg bg-white/[0.04] border border-white/[0.1] px-2.5 py-2 text-xs font-mono text-[#F5F3EE] uppercase"
              />
            </div>
          </div>

          {/* Background Color */}
          <div className="rounded-xl bg-[#0F1419] border border-white/[0.08] p-3.5 space-y-2">
            <label className="block text-xs font-medium text-[#94A3B8]">
              Main Background
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="w-10 h-10 rounded-lg border border-white/[0.15] bg-transparent cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="w-full rounded-lg bg-white/[0.04] border border-white/[0.1] px-2.5 py-2 text-xs font-mono text-[#F5F3EE] uppercase"
              />
            </div>
          </div>

          {/* Card Surface */}
          <div className="rounded-xl bg-[#0F1419] border border-white/[0.08] p-3.5 space-y-2">
            <label className="block text-xs font-medium text-[#94A3B8]">
              Card Surface
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={cardSurfaceColor}
                onChange={(e) => setCardSurfaceColor(e.target.value)}
                className="w-10 h-10 rounded-lg border border-white/[0.15] bg-transparent cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={cardSurfaceColor}
                onChange={(e) => setCardSurfaceColor(e.target.value)}
                className="w-full rounded-lg bg-white/[0.04] border border-white/[0.1] px-2.5 py-2 text-xs font-mono text-[#F5F3EE] uppercase"
              />
            </div>
          </div>
        </div>

        {/* Hero Copy Editor */}
        <div className="pt-4 border-t border-white/[0.08] space-y-4">
          <div className="flex items-center gap-2.5">
            <Type className="w-5 h-5 text-[#5EC2B1]" />
            <div>
              <h3 className="text-base font-semibold text-[#F5F3EE]">
                Home Page Hero Headline &amp; Subtitle
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Always keep the full name &ldquo;Andaman &amp; Nicobar Islands&rdquo; visible to island visitors.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Hero Headline
            </label>
            <input
              type="text"
              value={heroHeadline}
              onChange={(e) => setHeroHeadline(e.target.value)}
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Hero Subtitle
            </label>
            <textarea
              rows={2}
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingBranding}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-[#0F1419] transition-opacity disabled:opacity-60 cursor-pointer"
            style={{ backgroundColor: 'var(--sahayak-accent)' }}
          >
            <Save className="w-4 h-4 shrink-0" />
            {savingBranding ? 'Saving...' : 'Save Branding & Copy'}
          </button>
        </div>
      </form>

      {/* Change 6-Digit Owner PIN */}
      <form
        onSubmit={handleChangePin}
        className="rounded-2xl border border-white/[0.08] p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: 'var(--sahayak-surface)' }}
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-[#5EC2B1]" />
          <div>
            <h3 className="text-base font-semibold text-[#F5F3EE]">
              Change 6-Digit Owner PIN
            </h3>
            <p className="text-xs text-[#94A3B8]">
              Protects Mohan Prakash&apos;s Owner Admin Dashboard on this device and synced Firestore config.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Current 6-Digit PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm font-mono tracking-[0.25em] text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              New 6-Digit PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm font-mono tracking-[0.25em] text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Confirm New PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm font-mono tracking-[0.25em] text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
              required
            />
          </div>
        </div>

        {pinError && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2">
            {pinError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPin}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-[#0F1419] bg-[#F5F3EE] hover:bg-white transition-colors disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {savingPin ? 'Updating PIN...' : 'Update Owner PIN'}
          </button>
        </div>
      </form>
    </div>
  );
};
