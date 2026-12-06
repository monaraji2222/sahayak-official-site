import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  HardDrive,
  MessageSquareQuote,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { SAHAYAK_FIREBASE_PROJECT_ID } from '../lib/storage';
import {
  CustomerReview,
  FirebaseSyncStatus,
  OwnerSettings,
} from '../types';
import { SahayakLogo } from './SahayakLogo';
import { AppSyncTab } from './admin/AppSyncTab';
import { BrandingSecurityTab } from './admin/BrandingSecurityTab';
import { ReviewsTab } from './admin/ReviewsTab';

type AdminTabId = 'sync' | 'reviews' | 'security';

interface OwnerAdminDashboardProps {
  settings: OwnerSettings;
  allReviews: CustomerReview[];
  firebaseStatus: FirebaseSyncStatus;
  firebaseError: string;
  onBackToWebsite: () => void;
  onSaveSettings: (
    next: OwnerSettings
  ) => Promise<{ cloudSynced: boolean; error?: string }>;
  onRetrySync: () => void;
  onAddReview: (review: Omit<CustomerReview, 'id' | 'source'>) => Promise<void>;
  onUpdateReview: (
    review: CustomerReview,
    updates: Partial<Omit<CustomerReview, 'id' | 'source'>>
  ) => Promise<void>;
  onDeleteReview: (review: CustomerReview) => Promise<void>;
  onTestDownloadModal: () => void;
}

export const OwnerAdminDashboard: React.FC<OwnerAdminDashboardProps> = ({
  settings,
  allReviews,
  firebaseStatus,
  firebaseError,
  onBackToWebsite,
  onSaveSettings,
  onRetrySync,
  onAddReview,
  onUpdateReview,
  onDeleteReview,
  onTestDownloadModal,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>('sync');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const approvedFeedbackCount = allReviews.filter(
    (r) => r.approved !== false && r.rating >= 4
  ).length;

  const projectId = settings.firebaseConfig?.projectId || SAHAYAK_FIREBASE_PROJECT_ID;

  const navItems: Array<{
    id: AdminTabId;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: 'sync',
      label: 'App Download & Sync',
      shortLabel: 'App & Sync',
      icon: <Smartphone className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'reviews',
      label: 'Customer Feedback',
      shortLabel: 'Feedback',
      icon: <MessageSquareQuote className="w-4 h-4 shrink-0" />,
      count: allReviews.length,
    },
    {
      id: 'security',
      label: 'Security & PIN',
      shortLabel: 'Security',
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden text-[#F5F3EE] flex flex-col"
      style={{ backgroundColor: 'var(--sahayak-bg)' }}
    >
      {/* Sticky Top Admin Header */}
      <header
        className="sticky top-0 z-40 w-full border-b border-white/[0.08] backdrop-blur-md"
        style={{ backgroundColor: 'rgba(15, 20, 25, 0.94)' }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SahayakLogo
              compact
              customLogoUrl={settings.branding.customLogoUrl}
            />
            <div className="h-7 w-px bg-white/[0.1] hidden sm:block" />
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-[#F5F3EE] leading-snug">
                Welcome Owner, Mohan Prakash
              </h1>
              <p className="text-[11px] sm:text-xs text-[#94A3B8] truncate">
                Sahayak Master Control &middot; Andaman &amp; Nicobar Islands
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
            {/* Live Connection Status Badge */}
            {firebaseStatus === 'connected' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30 min-h-[34px]">
                <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Connected to {projectId}</span>
              </span>
            ) : firebaseStatus === 'connecting' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#5EC2B1]/15 text-[#5EC2B1] border border-[#5EC2B1]/30 min-h-[34px]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>Checking {projectId}...</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-400/12 text-amber-200 border border-amber-400/25 min-h-[34px]">
                <HardDrive className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Local Backup Active</span>
              </span>
            )}

            {/* Back to Website Button */}
            <button
              type="button"
              onClick={onBackToWebsite}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-display font-bold text-[#0F1419] bg-[#F5F3EE] hover:bg-white transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back to Website</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Clean 3-Tab Navigation (< 1024px) */}
      <div className="lg:hidden border-b border-white/[0.08] bg-[#131920]/75 px-4 py-3">
        <div className="grid grid-cols-3 gap-2 max-w-6xl mx-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex flex-col sm:flex-row items-center justify-center gap-1.5 px-2.5 py-2.5 min-h-[46px] rounded-xl text-xs font-semibold text-center transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#5EC2B1]/15 text-[#F5F3EE] border-[#5EC2B1]/45'
                    : 'bg-[#171E26] text-[#B8C5D2] border-white/[0.07] hover:text-[#F5F3EE]'
                }`}
              >
                <span className={isActive ? 'text-[#5EC2B1]' : 'text-[#8E9CA9]'}>
                  {item.icon}
                </span>
                <span className="leading-tight truncate max-w-full">
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Desktop Workspace */}
      <div className="flex-1 w-full max-w-6xl mx-auto lg:flex">
        {/* Left Clean 3-Tab Desktop Sidebar (>= 1024px) */}
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-white/[0.08] p-4 gap-1.5 sticky top-[72px] h-[calc(100vh-72px)] overflow-y-auto">
          <p className="px-3 pt-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
            Admin Controls
          </p>

          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-3 min-h-[46px] rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-[#5EC2B1]/15 text-[#F5F3EE] border border-[#5EC2B1]/35'
                    : 'text-[#94A3B8] border border-transparent hover:text-[#F5F3EE] hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={isActive ? 'text-[#5EC2B1]' : 'text-[#8E9CA9]'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="px-2 py-0.5 rounded-md text-xs font-mono tabular-nums bg-white/[0.07] text-[#CBD5E1] shrink-0">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          {/* Compact Unified Sync Summary Card */}
          <div className="mt-auto pt-4">
            <div
              className="rounded-xl border border-white/[0.08] p-4 space-y-2.5"
              style={{ backgroundColor: 'var(--sahayak-surface)' }}
            >
              <p className="text-xs font-semibold text-[#F5F3EE]">
                Unified Sync Summary
              </p>
              <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                <span>Firebase Project</span>
                <span className="font-mono text-[#5EC2B1] truncate">{projectId}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
                <span>Live Feedback</span>
                <span className="font-mono text-[#10B981] tabular-nums">
                  {approvedFeedbackCount}
                </span>
              </div>
              <div className="pt-2 border-t border-white/[0.06]">
                <p className="text-[11px] text-[#7E8D9C] leading-snug">
                  {settings.appVersionLabel}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Spacious Content Panel */}
        <main className="flex-1 min-w-0 max-w-4xl p-4 sm:p-6 lg:p-8">
          {activeTab === 'sync' && (
            <AppSyncTab
              settings={settings}
              firebaseStatus={firebaseStatus}
              firebaseError={firebaseError}
              onSaveSettings={onSaveSettings}
              onRetrySync={onRetrySync}
              onTestDownloadModal={onTestDownloadModal}
              onToast={showToast}
            />
          )}

          {activeTab === 'reviews' && (
            <ReviewsTab
              reviews={allReviews}
              onAddReview={onAddReview}
              onUpdateReview={onUpdateReview}
              onDeleteReview={onDeleteReview}
              onToast={showToast}
            />
          )}

          {activeTab === 'security' && (
            <BrandingSecurityTab
              settings={settings}
              onSaveSettings={onSaveSettings}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Floating Emerald Confirmation Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#10B981] text-[#0F1419] font-semibold text-sm shadow-2xl shadow-emerald-500/20">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
};
