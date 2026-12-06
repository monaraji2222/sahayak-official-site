/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AppShowcaseSection } from './components/AppShowcaseSection';
import { DownloadAppBanner, SiteFooter } from './components/DownloadBannerAndFooter';
import { DownloadAppModal } from './components/DownloadAppModal';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { OwnerPinModal } from './components/OwnerPinModal';
import { ReviewsSection } from './components/ReviewsSection';
import { Sahayak3DMascot } from './components/Sahayak3DMascot';
import { TrustSafetySection } from './components/TrustSafetySection';
import { DEFAULT_BRANDING } from './constants/services';
import {
  deleteReviewFromFirebase,
  disconnectFirebaseSync,
  pushReviewToFirebase,
  startFirebaseSync,
  updateReviewInFirebase,
  verifyAndSyncConfigToFirebase,
} from './lib/firebaseSync';
import {
  APK_DOWNLOAD_FILENAME,
  loadLocalReviews,
  loadOwnerSettings,
  resolveApkDownloadUrl,
  sanitizeExternalUrl,
  saveLocalReviews,
  saveOwnerSettings,
  triggerDirectApkDownload,
  triggerExternalNavigation,
} from './lib/storage';
import {
  CustomerReview,
  DownloadModalContext,
  FirebaseSyncStatus,
  OwnerSettings,
  WorkerProfile,
} from './types';

const OwnerAdminDashboard = lazy(() =>
  import('./components/OwnerAdminDashboard').then((module) => ({
    default: module.OwnerAdminDashboard,
  }))
);

export default function App() {
  const [ownerSettings, setOwnerSettings] = useState<OwnerSettings>(() => loadOwnerSettings());
  const [localReviews, setLocalReviews] = useState<CustomerReview[]>(() => loadLocalReviews());

  const [firebaseReviews, setFirebaseReviews] = useState<CustomerReview[]>([]);
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseSyncStatus>(() =>
    ownerSettings.firebaseConfig ? 'connecting' : 'idle'
  );
  const [firebaseError, setFirebaseError] = useState<string>('');
  const [syncRetryNonce, setSyncRetryNonce] = useState(0);

  // Direct App Download Modal
  const [downloadModal, setDownloadModal] = useState<DownloadModalContext>({
    open: false,
    intent: 'download',
    worker: null,
    autoTriggeredUrl: null,
  });

  // Secret 6-Digit PIN Owner Master Control Dashboard (Mohan Prakash)
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [ownerPanelOpen, setOwnerPanelOpen] = useState(false);

  // Interactive 3D Mini Cartoon Sahayak Helper (Desktop ON by default)
  const [helperEnabled, setHelperEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sahayak_3d_helper_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const handleToggleHelper = () => {
    setHelperEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sahayak_3d_helper_enabled', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Apply Live Branding CSS Variables
  useEffect(() => {
    const b = ownerSettings.branding || DEFAULT_BRANDING;
    const root = document.documentElement;
    root.style.setProperty('--sahayak-bg', b.backgroundColor || DEFAULT_BRANDING.backgroundColor);
    root.style.setProperty(
      '--sahayak-surface',
      b.cardSurfaceColor || DEFAULT_BRANDING.cardSurfaceColor
    );
    root.style.setProperty(
      '--sahayak-accent',
      b.primaryAccent || DEFAULT_BRANDING.primaryAccent
    );
  }, [ownerSettings.branding]);

  const firebaseConfigKey = useMemo(
    () => JSON.stringify(ownerSettings.firebaseConfig || null),
    [ownerSettings.firebaseConfig]
  );

  // Unified sahayak-andaman Firestore Sync (sahayak_config + sahayak_reviews) with localStorage fallback
  useEffect(() => {
    const cfg = ownerSettings.firebaseConfig;
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.appId) {
      setFirebaseReviews([]);
      setFirebaseStatus('idle');
      setFirebaseError('');
      void disconnectFirebaseSync();
      return;
    }

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    startFirebaseSync(cfg, {
      onReviews: (reviews) => {
        if (!cancelled) setFirebaseReviews(reviews);
      },
      onCloudConfig: (cloud) => {
        if (cancelled) return;
        setOwnerSettings((prev) => {
          const merged: OwnerSettings = {
            ...prev,
            liveAppUrl: cloud.liveAppUrl !== undefined ? cloud.liveAppUrl : prev.liveAppUrl,
            apkDownloadUrl:
              cloud.apkDownloadUrl !== undefined
                ? resolveApkDownloadUrl(cloud.apkDownloadUrl)
                : prev.apkDownloadUrl,
            appVersionLabel:
              cloud.appVersionLabel !== undefined && cloud.appVersionLabel.trim()
                ? cloud.appVersionLabel.trim()
                : prev.appVersionLabel,
            apkFileName: cloud.apkFileName !== undefined ? cloud.apkFileName : prev.apkFileName,
            apkFileSizeBytes:
              cloud.apkFileSizeBytes !== undefined
                ? cloud.apkFileSizeBytes
                : prev.apkFileSizeBytes,
            apkUploadedAt:
              cloud.apkUploadedAt !== undefined ? cloud.apkUploadedAt : prev.apkUploadedAt,
            apkSourceType:
              cloud.apkSourceType !== undefined ? cloud.apkSourceType : prev.apkSourceType,
            ownerPin: cloud.ownerPin !== undefined ? cloud.ownerPin : prev.ownerPin,
            branding: cloud.branding
              ? {
                  ...prev.branding,
                  ...cloud.branding,
                }
              : prev.branding,
          };
          saveOwnerSettings(merged);
          return merged;
        });
      },
      onStatus: (status, message) => {
        if (!cancelled) {
          setFirebaseStatus(status);
          setFirebaseError(message || '');
        }
      },
    }).then((unsub) => {
      if (cancelled) {
        unsub();
      } else {
        cleanup = unsub;
      }
    });

    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseConfigKey, syncRetryNonce]);

  // Combine real Firebase (sahayak_reviews) + Local Backup reviews (strict zero fake data)
  const allReviews = useMemo(() => {
    const seen = new Set<string>();
    const combined: CustomerReview[] = [];
    for (const r of firebaseReviews) {
      seen.add(r.id);
      combined.push(r);
    }
    for (const r of localReviews) {
      if (!seen.has(r.id)) {
        combined.push(r);
      }
    }
    return combined;
  }, [firebaseReviews, localReviews]);

  const hasLiveWebApp = Boolean(sanitizeExternalUrl(ownerSettings.liveAppUrl));

  // Safe Direct APK Download / Open Web App Handler (No Page Replacement or Blank Screens)
  const handleAppAction = (
    intent: 'download' | 'webapp' | 'book',
    worker?: WorkerProfile | null
  ) => {
    const safeLive = sanitizeExternalUrl(ownerSettings.liveAppUrl);
    const resolvedApk = resolveApkDownloadUrl(ownerSettings.apkDownloadUrl);

    if (intent === 'webapp' && safeLive) {
      triggerExternalNavigation(safeLive);
      setDownloadModal({
        open: true,
        intent: 'webapp',
        worker: null,
        autoTriggeredUrl: safeLive,
      });
      return;
    }

    // Trigger immediate direct APK download safely without replacing the website
    triggerDirectApkDownload(resolvedApk, APK_DOWNLOAD_FILENAME);

    setDownloadModal({
      open: true,
      intent,
      worker: worker || null,
      autoTriggeredUrl: resolvedApk,
    });
  };

  // Owner Settings Persistence Handler (instant localStorage + verified sahayak-andaman Firestore sync)
  const handleSaveOwnerSettings = async (
    next: OwnerSettings
  ): Promise<{ cloudSynced: boolean; error?: string }> => {
    setOwnerSettings(next);
    saveOwnerSettings(next);

    if (!next.firebaseConfig) {
      setFirebaseStatus('idle');
      setFirebaseError('');
      return { cloudSynced: false };
    }

    setFirebaseStatus('connecting');
    setFirebaseError('');
    const result = await verifyAndSyncConfigToFirebase(next);
    if (result.synced) {
      setFirebaseStatus('connected');
      setFirebaseError('');
      return { cloudSynced: true };
    }

    setFirebaseStatus('error');
    setFirebaseError(result.error || '');
    return { cloudSynced: false, error: result.error };
  };

  const handleRetrySync = () => {
    if (!ownerSettings.firebaseConfig) {
      setFirebaseStatus('idle');
      return;
    }
    setFirebaseStatus('connecting');
    setFirebaseError('');
    setSyncRetryNonce((n) => n + 1);
  };

  // Customer Feedback CRUD Handlers (instant localStorage + sahayak_reviews sync)
  const handleAddReview = async (reviewInput: Omit<CustomerReview, 'id' | 'source'>) => {
    if (ownerSettings.firebaseConfig && firebaseStatus === 'connected') {
      const pushed = await pushReviewToFirebase(reviewInput);
      if (pushed) return;
    }

    const newLocal: CustomerReview = {
      ...reviewInput,
      id: `local-rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      source: 'local',
    };
    const updated = [newLocal, ...localReviews];
    setLocalReviews(updated);
    saveLocalReviews(updated);
  };

  const handleUpdateReview = async (
    review: CustomerReview,
    updates: Partial<Omit<CustomerReview, 'id' | 'source'>>
  ) => {
    if (review.source === 'firebase' && ownerSettings.firebaseConfig) {
      const synced = await updateReviewInFirebase(review.id, updates);
      if (synced) return;
    }
    const updated = localReviews.map((r) =>
      r.id === review.id ? { ...r, ...updates } : r
    );
    setLocalReviews(updated);
    saveLocalReviews(updated);
  };

  const handleDeleteReview = async (review: CustomerReview) => {
    if (review.source === 'firebase' && ownerSettings.firebaseConfig) {
      await deleteReviewFromFirebase(review.id);
      return;
    }
    const updated = localReviews.filter((r) => r.id !== review.id);
    setLocalReviews(updated);
    saveLocalReviews(updated);
  };

  // Full-Page Streamlined 3-Tab Owner Admin Dashboard (Mohan Prakash)
  if (ownerPanelOpen) {
    return (
      <>
        <Suspense
          fallback={
            <div
              className="min-h-screen w-full flex items-center justify-center px-4 text-[#F5F3EE]"
              style={{ backgroundColor: 'var(--sahayak-bg)' }}
            >
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="h-9 w-9 rounded-full border-2 border-[#5EC2B1]/30 border-t-[#5EC2B1] animate-spin" />
                <p className="text-sm font-medium text-[#CBD5E1]">
                  Loading Owner Control Dashboard...
                </p>
              </div>
            </div>
          }
        >
          <OwnerAdminDashboard
            settings={ownerSettings}
            allReviews={allReviews}
            firebaseStatus={firebaseStatus}
            firebaseError={firebaseError}
            onBackToWebsite={() => setOwnerPanelOpen(false)}
            onSaveSettings={handleSaveOwnerSettings}
            onRetrySync={handleRetrySync}
            onAddReview={handleAddReview}
            onUpdateReview={handleUpdateReview}
            onDeleteReview={handleDeleteReview}
            onTestDownloadModal={() => handleAppAction('download')}
          />
        </Suspense>

        {/* Safe Download Confirmation Modal when Owner tests download flow */}
        <DownloadAppModal
          context={downloadModal}
          settings={ownerSettings}
          onClose={() => setDownloadModal((prev) => ({ ...prev, open: false }))}
        />
      </>
    );
  }

  // Public Sahayak Official App Download Landing Page (Andaman & Nicobar Islands)
  return (
    <div
      className="min-h-screen w-full overflow-x-hidden text-[#F5F3EE] flex flex-col"
      style={{ backgroundColor: 'var(--sahayak-bg)' }}
    >
      <Navbar
        customLogoUrl={ownerSettings.branding.customLogoUrl}
        onDownloadClick={() => handleAppAction('download')}
        onSecretLogoTrigger={() => setPinModalOpen(true)}
      />

      <main className="flex-1">
        {/* 1. High-Focus App Download Hero */}
        <HeroSection
          heroHeadline={ownerSettings.branding.heroHeadline}
          heroSubtitle={ownerSettings.branding.heroSubtitle}
          appVersionLabel={ownerSettings.appVersionLabel}
          onDownloadClick={() => handleAppAction('download')}
        />

        {/* 2. Inside the Sahayak App (4-Card Showcase & 3-Step Install Guide) */}
        <AppShowcaseSection onDownloadClick={() => handleAppAction('download')} />

        {/* 3. Built for Safety & Trust in Andaman & Nicobar Islands */}
        <TrustSafetySection />

        {/* 4. Happy Customer Feedback (Synced from sahayak-andaman, Zero Fake Data) */}
        <ReviewsSection
          reviews={allReviews}
          onDownloadClick={() => handleAppAction('download')}
        />

        {/* 5. Centered Bottom "Get the Sahayak App Today" CTA Banner */}
        <DownloadAppBanner
          appVersionLabel={ownerSettings.appVersionLabel}
          onDownloadClick={() => handleAppAction('download')}
          onOpenWebAppClick={() => handleAppAction('webapp')}
          hasLiveWebApp={hasLiveWebApp}
        />
      </main>

      <SiteFooter
        customLogoUrl={ownerSettings.branding.customLogoUrl}
        helperEnabled={helperEnabled}
        onToggleHelper={handleToggleHelper}
        onDownloadClick={() => handleAppAction('download')}
      />

      {/* Interactive Desktop 3D Mini Cartoon Sahayak Worker (Zero Click Blocking) */}
      <Sahayak3DMascot enabled={helperEnabled} />

      {/* Sleek Dark "Downloading Sahayak App" Install Guide Modal */}
      <DownloadAppModal
        context={downloadModal}
        settings={ownerSettings}
        onClose={() => setDownloadModal((prev) => ({ ...prev, open: false }))}
      />

      {/* Secret 6-Digit PIN Gate for Owner Admin Dashboard (Mohan Prakash) */}
      <OwnerPinModal
        open={pinModalOpen}
        expectedPin={ownerSettings.ownerPin}
        onSuccess={() => {
          setPinModalOpen(false);
          setOwnerPanelOpen(true);
        }}
        onClose={() => setPinModalOpen(false)}
      />
    </div>
  );
}
