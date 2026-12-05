import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  CloudOff,
  Droplet,
  Grid2x2,
  HardDrive,
  MessageSquareQuote,
  Palette,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  BloodDonor,
  CustomerReview,
  FirebaseSyncStatus,
  OwnerSettings,
  ServiceCategoryMeta,
  WorkerProfile,
} from '../types';
import { SahayakLogo } from './SahayakLogo';
import { AppSyncTab } from './admin/AppSyncTab';
import { BloodDonorsTab } from './admin/BloodDonorsTab';
import { BrandingSecurityTab } from './admin/BrandingSecurityTab';
import { CategoriesTab } from './admin/CategoriesTab';
import { ReviewsTab } from './admin/ReviewsTab';
import { WorkersKycTab } from './admin/WorkersKycTab';

type AdminTabId =
  | 'sync'
  | 'workers'
  | 'blood'
  | 'reviews'
  | 'categories'
  | 'branding';

interface OwnerAdminDashboardProps {
  settings: OwnerSettings;
  allWorkers: WorkerProfile[];
  allReviews: CustomerReview[];
  allBloodDonors: BloodDonor[];
  categories: ServiceCategoryMeta[];
  firebaseStatus: FirebaseSyncStatus;
  firebaseError: string;
  onBackToWebsite: () => void;
  onSaveSettings: (next: OwnerSettings) => Promise<void>;
  onAddWorker: (worker: Omit<WorkerProfile, 'id' | 'source'>) => Promise<void>;
  onUpdateWorker: (
    worker: WorkerProfile,
    updates: Partial<Omit<WorkerProfile, 'id' | 'source'>>
  ) => Promise<void>;
  onDeleteWorker: (worker: WorkerProfile) => Promise<void>;
  onUpdateBloodDonor: (
    donor: BloodDonor,
    updates: Partial<Omit<BloodDonor, 'id' | 'source'>>
  ) => Promise<void>;
  onDeleteBloodDonor: (donor: BloodDonor) => Promise<void>;
  onAddReview: (review: Omit<CustomerReview, 'id' | 'source'>) => Promise<void>;
  onToggleReviewPin: (review: CustomerReview) => Promise<void>;
  onReorderReviews: (orderedReviews: CustomerReview[]) => Promise<void>;
  onDeleteReview: (review: CustomerReview) => Promise<void>;
  onSaveCategories: (categories: ServiceCategoryMeta[]) => Promise<void>;
  onDeleteCategory: (catId: string) => Promise<void>;
  onTestDownloadModal: () => void;
}

export const OwnerAdminDashboard: React.FC<OwnerAdminDashboardProps> = ({
  settings,
  allWorkers,
  allReviews,
  allBloodDonors,
  categories,
  firebaseStatus,
  firebaseError,
  onBackToWebsite,
  onSaveSettings,
  onAddWorker,
  onUpdateWorker,
  onDeleteWorker,
  onUpdateBloodDonor,
  onDeleteBloodDonor,
  onAddReview,
  onToggleReviewPin,
  onReorderReviews,
  onDeleteReview,
  onSaveCategories,
  onDeleteCategory,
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

  const pendingWorkersCount = allWorkers.filter(
    (w) => w.status === 'pending'
  ).length;

  const navItems: Array<{
    id: AdminTabId;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    count?: number;
    badgeTone?: 'amber' | 'crimson' | 'neutral';
  }> = [
    {
      id: 'sync',
      label: 'App Download & Sync',
      shortLabel: 'App & Sync',
      icon: <Smartphone className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'workers',
      label: 'Workers & KYC',
      shortLabel: 'Workers',
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
      count: allWorkers.length,
      badgeTone: pendingWorkersCount > 0 ? 'amber' : 'neutral',
    },
    {
      id: 'blood',
      label: 'Free Blood Donors',
      shortLabel: 'Free Blood',
      icon: <Droplet className="w-4 h-4 shrink-0 text-red-400" />,
      count: allBloodDonors.length,
      badgeTone: 'crimson',
    },
    {
      id: 'reviews',
      label: 'Happy Customers Reviews',
      shortLabel: 'Reviews',
      icon: <MessageSquareQuote className="w-4 h-4 shrink-0" />,
      count: allReviews.length,
    },
    {
      id: 'categories',
      label: 'Service Categories',
      shortLabel: 'Categories',
      icon: <Grid2x2 className="w-4 h-4 shrink-0" />,
      count: categories.length,
    },
    {
      id: 'branding',
      label: 'Branding & Security',
      shortLabel: 'Branding',
      icon: <Palette className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden text-[#F5F3EE] flex flex-col"
      style={{ backgroundColor: 'var(--sahayak-bg)' }}
    >
      {/* Sticky Top Admin Header — Cleanly Wraps on Narrow Mobile Screens */}
      <header
        className="sticky top-0 z-40 w-full border-b border-white/[0.08] backdrop-blur-md"
        style={{ backgroundColor: 'rgba(15, 20, 25, 0.94)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SahayakLogo
              compact
              customLogoUrl={settings.branding.customLogoUrl}
            />
            <div className="h-7 w-px bg-white/[0.1] hidden sm:block" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-[#F5F3EE] leading-snug">
                Welcome Owner, Mohan Prakash
              </h1>
              <p className="text-[11px] sm:text-xs text-[#94A3B8] truncate">
                Sahayak Master Control &middot; Andaman &amp; Nicobar Islands
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-end">
            {/* Live Sync Status Pill */}
            {firebaseStatus === 'connected' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 min-h-[34px]">
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span>Cloud Synced</span>
              </span>
            ) : firebaseStatus === 'connecting' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/25 min-h-[34px]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Syncing...</span>
              </span>
            ) : firebaseStatus === 'error' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/25 min-h-[34px]">
                <CloudOff className="w-3.5 h-3.5 shrink-0" />
                <span>Sync Error</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/[0.06] text-[#CBD5E1] border border-white/[0.1] min-h-[34px]">
                <HardDrive className="w-3.5 h-3.5 text-[#5EC2B1] shrink-0" />
                <span>Local Mode</span>
              </span>
            )}

            {/* Back to Website Button */}
            <button
              type="button"
              onClick={onBackToWebsite}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold text-[#0F1419] bg-[#F5F3EE] hover:bg-white transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back to Website</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet 6-Tab Grid Navigation (< 1024px) — 100% Readable Without Awkward Tiny Scrolling */}
      <div className="lg:hidden border-b border-white/[0.08] bg-[#131920]/70 px-4 py-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#5EC2B1]/15 text-[#F5F3EE] border-[#5EC2B1]/45'
                    : 'bg-[#171E26] text-[#B8C5D2] border-white/[0.07] hover:text-[#F5F3EE]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {item.icon}
                  <span className="leading-tight line-clamp-2">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums shrink-0 ${
                      item.badgeTone === 'amber'
                        ? 'bg-amber-500/20 text-amber-300'
                        : item.badgeTone === 'crimson'
                        ? 'bg-red-500/15 text-red-300'
                        : 'bg-white/[0.08] text-[#CBD5E1]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Desktop Workspace */}
      <div className="flex-1 w-full max-w-7xl mx-auto lg:flex">
        {/* Left Fixed Desktop Sidebar (>= 1024px) */}
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-white/[0.08] p-4 gap-1.5 sticky top-[72px] h-[calc(100vh-72px)] overflow-y-auto">
          <p className="px-3 pt-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Master Controls
          </p>

          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-3 min-h-[44px] rounded-xl text-sm font-medium transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-[#5EC2B1]/15 text-[#F5F3EE] border border-[#5EC2B1]/35 shadow-sm'
                    : 'text-[#94A3B8] border border-transparent hover:text-[#F5F3EE] hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-mono tabular-nums shrink-0 ${
                      item.badgeTone === 'amber'
                        ? 'bg-amber-500/20 text-amber-300'
                        : item.badgeTone === 'crimson'
                        ? 'bg-red-500/15 text-red-300'
                        : 'bg-white/[0.07] text-[#CBD5E1]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          {/* Summary Card at Bottom of Sidebar */}
          <div className="mt-auto pt-4">
            <div
              className="rounded-xl border border-white/[0.08] p-3.5 space-y-2"
              style={{ backgroundColor: 'var(--sahayak-surface)' }}
            >
              <p className="text-xs font-semibold text-[#F5F3EE]">
                Quick Status
              </p>
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Verified Workers</span>
                <span className="font-mono text-emerald-400">
                  {allWorkers.filter((w) => w.status === 'verified').length}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Pending KYC</span>
                <span className="font-mono text-amber-300">
                  {pendingWorkersCount}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span>Blood Donors</span>
                <span className="font-mono text-red-300">
                  {allBloodDonors.length}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Spacious Content Panel */}
        <main className="flex-1 min-w-0 max-w-5xl p-4 sm:p-6 lg:p-8">
          {activeTab === 'sync' && (
            <AppSyncTab
              settings={settings}
              firebaseStatus={firebaseStatus}
              firebaseError={firebaseError}
              onSaveSettings={onSaveSettings}
              onTestDownloadModal={onTestDownloadModal}
              onToast={showToast}
            />
          )}

          {activeTab === 'workers' && (
            <WorkersKycTab
              workers={allWorkers}
              categories={categories}
              onAddWorker={onAddWorker}
              onUpdateWorker={onUpdateWorker}
              onDeleteWorker={onDeleteWorker}
              onToast={showToast}
            />
          )}

          {activeTab === 'blood' && (
            <BloodDonorsTab
              donors={allBloodDonors}
              onUpdateDonor={onUpdateBloodDonor}
              onDeleteDonor={onDeleteBloodDonor}
              onToast={showToast}
            />
          )}

          {activeTab === 'reviews' && (
            <ReviewsTab
              reviews={allReviews}
              categories={categories}
              onAddReview={onAddReview}
              onTogglePin={onToggleReviewPin}
              onReorderReviews={onReorderReviews}
              onDeleteReview={onDeleteReview}
              onToast={showToast}
            />
          )}

          {activeTab === 'categories' && (
            <CategoriesTab
              categories={categories}
              onSaveCategories={onSaveCategories}
              onDeleteCategory={onDeleteCategory}
              onToast={showToast}
            />
          )}

          {activeTab === 'branding' && (
            <BrandingSecurityTab
              settings={settings}
              onSaveSettings={onSaveSettings}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Floating Green Confirmation Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-500 text-[#0F1419] font-semibold text-sm shadow-2xl shadow-emerald-500/20">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
};
