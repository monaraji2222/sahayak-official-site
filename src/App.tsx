/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { BloodDonorModal } from './components/BloodDonorModal';
import { DownloadAppBanner, SiteFooter } from './components/DownloadBannerAndFooter';
import { DownloadAppModal } from './components/DownloadAppModal';
import { FreeBloodQuickBanner } from './components/FreeBloodQuickBanner';
import { FreeBloodSection } from './components/FreeBloodSection';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { OwnerPinModal } from './components/OwnerPinModal';

const OwnerAdminDashboard = lazy(() =>
  import('./components/OwnerAdminDashboard').then((module) => ({
    default: module.OwnerAdminDashboard,
  }))
);
import { ReviewsSection } from './components/ReviewsSection';
import { Sahayak3DMascot } from './components/Sahayak3DMascot';
import { VerifiedWorkersSection } from './components/VerifiedWorkersSection';
import { WorkerProfileModal } from './components/WorkerProfileModal';
import { DEFAULT_BRANDING } from './constants/services';
import { computeDonorEligibility, normalizeIndianMobile } from './lib/bloodEligibility';
import {
  deleteBloodDonorFromFirebase,
  deleteCategoryFromFirebase,
  deleteReviewFromFirebase,
  deleteWorkerFromFirebase,
  disconnectFirebaseSync,
  pushBloodDonorToFirebase,
  pushConfigToFirebase,
  pushReviewToFirebase,
  pushWorkerToFirebase,
  startFirebaseSync,
  syncCategoriesToFirebase,
  updateBloodDonorInFirebase,
  updateReviewInFirebase,
  updateWorkerInFirebase,
} from './lib/firebaseSync';
import {
  APK_DOWNLOAD_FILENAME,
  loadLocalBloodDonors,
  loadLocalCategories,
  loadLocalReviews,
  loadLocalWorkers,
  loadOwnerSettings,
  resolveApkDownloadUrl,
  sanitizeExternalUrl,
  saveLocalBloodDonors,
  saveLocalCategories,
  saveLocalReviews,
  saveLocalWorkers,
  saveOwnerSettings,
  triggerDirectApkDownload,
  triggerExternalNavigation,
} from './lib/storage';
import {
  BloodDonor,
  CustomerReview,
  DownloadModalContext,
  FirebaseSyncStatus,
  OwnerSettings,
  ServiceCategoryMeta,
  WorkerProfile,
} from './types';

export default function App() {
  const [ownerSettings, setOwnerSettings] = useState<OwnerSettings>(() => loadOwnerSettings());
  const [localWorkers, setLocalWorkers] = useState<WorkerProfile[]>(() => loadLocalWorkers());
  const [localReviews, setLocalReviews] = useState<CustomerReview[]>(() => loadLocalReviews());
  const [localBloodDonors, setLocalBloodDonors] = useState<BloodDonor[]>(() =>
    loadLocalBloodDonors()
  );
  const [localCategories, setLocalCategories] = useState<ServiceCategoryMeta[]>(() =>
    loadLocalCategories()
  );

  const [firebaseWorkers, setFirebaseWorkers] = useState<WorkerProfile[]>([]);
  const [firebaseReviews, setFirebaseReviews] = useState<CustomerReview[]>([]);
  const [firebaseBloodDonors, setFirebaseBloodDonors] = useState<BloodDonor[]>([]);
  const [firebaseCategories, setFirebaseCategories] = useState<ServiceCategoryMeta[]>([]);
  const [firebaseStatus, setFirebaseStatus] = useState<FirebaseSyncStatus>('idle');
  const [firebaseError, setFirebaseError] = useState<string>('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Public Worker Profile Modal
  const [viewingWorker, setViewingWorker] = useState<WorkerProfile | null>(null);

  // Direct App Download & Booking Redirect Modal
  const [downloadModal, setDownloadModal] = useState<DownloadModalContext>({
    open: false,
    intent: 'download',
    worker: null,
    autoTriggeredUrl: null,
  });

  // Free Blood Donor Register / Update Modal (No Login Required)
  const [bloodModal, setBloodModal] = useState<{
    open: boolean;
    mode: 'register' | 'update';
  }>({
    open: false,
    mode: 'register',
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

  // Live Firebase Firestore Sync (sahayak_workers, sahayak_blood_donors, sahayak_reviews, sahayak_categories, sahayak_config)
  useEffect(() => {
    const cfg = ownerSettings.firebaseConfig;
    if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.appId) {
      setFirebaseWorkers([]);
      setFirebaseReviews([]);
      setFirebaseBloodDonors([]);
      setFirebaseCategories([]);
      setFirebaseStatus('idle');
      setFirebaseError('');
      void disconnectFirebaseSync();
      return;
    }

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    startFirebaseSync(cfg, {
      onWorkers: (workers) => {
        if (!cancelled) setFirebaseWorkers(workers);
      },
      onReviews: (reviews) => {
        if (!cancelled) setFirebaseReviews(reviews);
      },
      onBloodDonors: (donors) => {
        if (!cancelled) setFirebaseBloodDonors(donors);
      },
      onCategories: (categories) => {
        if (!cancelled) setFirebaseCategories(categories);
      },
      onCloudConfig: (cloud) => {
        if (cancelled) return;
        setOwnerSettings((prev) => {
          const merged: OwnerSettings = {
            ...prev,
            liveAppUrl: cloud.liveAppUrl !== undefined ? cloud.liveAppUrl : prev.liveAppUrl,
            apkDownloadUrl:
              cloud.apkDownloadUrl !== undefined ? cloud.apkDownloadUrl : prev.apkDownloadUrl,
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
  }, [firebaseConfigKey]);

  // Active service categories (Firestore takes priority when synced and populated)
  const categories = useMemo(() => {
    const list = firebaseCategories.length > 0 ? firebaseCategories : localCategories;
    return [...list].sort((a, b) => a.orderIndex - b.orderIndex);
  }, [firebaseCategories, localCategories]);

  // Combine real Firebase + real Local workers (strict zero fake data)
  const allWorkers = useMemo(() => {
    const seenKeys = new Set<string>();
    const combined: WorkerProfile[] = [];
    for (const w of firebaseWorkers) {
      const key =
        w.workerId && w.workerId !== 'PENDING'
          ? w.workerId.toUpperCase()
          : `fb:${w.id}`;
      seenKeys.add(key);
      combined.push(w);
    }
    for (const w of localWorkers) {
      const key =
        w.workerId && w.workerId !== 'PENDING'
          ? w.workerId.toUpperCase()
          : `local:${w.id}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        combined.push(w);
      }
    }
    return combined;
  }, [firebaseWorkers, localWorkers]);

  const verifiedWorkers = useMemo(
    () => allWorkers.filter((w) => w.status === 'verified' && w.verified),
    [allWorkers]
  );

  const filteredVerifiedWorkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return verifiedWorkers.filter((worker) => {
      if (
        selectedCategory &&
        worker.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        worker.fullName.toLowerCase().includes(q) ||
        worker.category.toLowerCase().includes(q) ||
        worker.workerId.toLowerCase().includes(q) ||
        worker.experience.toLowerCase().includes(q) ||
        (worker.location ? worker.location.toLowerCase().includes(q) : false)
      );
    });
  }, [verifiedWorkers, selectedCategory, searchQuery]);

  // Combine real Firebase + real Local reviews (strict zero fake data)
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

  // Combine real Firebase (sahayak_blood_donors) + real Local blood donors (strict zero fake data)
  const allBloodDonors = useMemo(() => {
    const seenMobiles = new Set<string>();
    const combined: BloodDonor[] = [];
    for (const d of firebaseBloodDonors) {
      seenMobiles.add(normalizeIndianMobile(d.mobile));
      combined.push(d);
    }
    for (const d of localBloodDonors) {
      const mobileKey = normalizeIndianMobile(d.mobile);
      if (!seenMobiles.has(mobileKey)) {
        seenMobiles.add(mobileKey);
        combined.push(d);
      }
    }
    return combined;
  }, [firebaseBloodDonors, localBloodDonors]);

  const availableBloodDonorCount = useMemo(() => {
    return allBloodDonors.filter(
      (donor) => computeDonorEligibility(donor).status === 'available'
    ).length;
  }, [allBloodDonors]);

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectCategory = (categoryName: string | null) => {
    setSelectedCategory(categoryName);
  };

  const handleHeroSearchSubmit = () => {
    scrollToElement('verified-workers');
  };

  const handleClearFilters = () => {
    setSelectedCategory(null);
    setSearchQuery('');
  };

  // Direct APK Download / Open Web App / Book on Sahayak App Handler (No Blank Tabs)
  const handleAppAction = (
    intent: 'download' | 'webapp' | 'book',
    worker?: WorkerProfile | null
  ) => {
    if (intent === 'book') {
      setViewingWorker(null);
    }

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

    // Trigger immediate direct APK download without opening blank tabs
    triggerDirectApkDownload(resolvedApk, APK_DOWNLOAD_FILENAME);

    setDownloadModal({
      open: true,
      intent,
      worker: worker || null,
      autoTriggeredUrl: resolvedApk,
    });
  };

  // Blood Donor Register / Update / Delete Handlers
  const handleRegisterBloodDonor = async (donorInput: Omit<BloodDonor, 'id' | 'source'>) => {
    if (ownerSettings.firebaseConfig && firebaseStatus === 'connected') {
      const pushed = await pushBloodDonorToFirebase(donorInput);
      if (pushed) return;
    }

    const newLocal: BloodDonor = {
      ...donorInput,
      id: `donor-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      source: 'local',
    };
    const updated = [newLocal, ...localBloodDonors];
    setLocalBloodDonors(updated);
    saveLocalBloodDonors(updated);
  };

  const handleUpdateBloodDonor = async (
    donor: BloodDonor,
    updates: Partial<Omit<BloodDonor, 'id' | 'source'>>
  ) => {
    if (donor.source === 'firebase' && ownerSettings.firebaseConfig) {
      await updateBloodDonorInFirebase(donor.id, updates);
      return;
    }
    const updated = localBloodDonors.map((d) =>
      d.id === donor.id
        ? { ...d, ...updates, updatedAt: new Date().toISOString() }
        : d
    );
    setLocalBloodDonors(updated);
    saveLocalBloodDonors(updated);
  };

  const handleDeleteBloodDonor = async (donor: BloodDonor) => {
    if (donor.source === 'firebase' && ownerSettings.firebaseConfig) {
      await deleteBloodDonorFromFirebase(donor.id);
      return;
    }
    const updated = localBloodDonors.filter((d) => d.id !== donor.id);
    setLocalBloodDonors(updated);
    saveLocalBloodDonors(updated);
  };

  // Owner Settings Persistence Handler (localStorage + sahayak_config)
  const handleSaveOwnerSettings = async (next: OwnerSettings) => {
    setOwnerSettings(next);
    saveOwnerSettings(next);
    if (next.firebaseConfig && firebaseStatus === 'connected') {
      await pushConfigToFirebase(next);
    }
  };

  // Workers CRUD Handlers
  const handleAddWorker = async (workerInput: Omit<WorkerProfile, 'id' | 'source'>) => {
    if (ownerSettings.firebaseConfig && firebaseStatus === 'connected') {
      const pushed = await pushWorkerToFirebase(workerInput);
      if (pushed) return;
    }

    const newLocal: WorkerProfile = {
      ...workerInput,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      source: 'local',
    };
    const updated = [newLocal, ...localWorkers];
    setLocalWorkers(updated);
    saveLocalWorkers(updated);
  };

  const handleUpdateWorker = async (
    worker: WorkerProfile,
    updates: Partial<Omit<WorkerProfile, 'id' | 'source'>>
  ) => {
    const normalizedUpdates = {
      ...updates,
      ...(updates.status ? { verified: updates.status === 'verified' } : {}),
    };

    if (worker.source === 'firebase' && ownerSettings.firebaseConfig) {
      await updateWorkerInFirebase(worker.id, normalizedUpdates);
      return;
    }
    const updated = localWorkers.map((w) =>
      w.id === worker.id ? { ...w, ...normalizedUpdates } : w
    );
    setLocalWorkers(updated);
    saveLocalWorkers(updated);
  };

  const handleDeleteWorker = async (worker: WorkerProfile) => {
    if (worker.source === 'firebase' && ownerSettings.firebaseConfig) {
      await deleteWorkerFromFirebase(worker.id);
      return;
    }
    const updated = localWorkers.filter((w) => w.id !== worker.id);
    setLocalWorkers(updated);
    saveLocalWorkers(updated);
  };

  // Reviews CRUD & Reorder Handlers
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

  const handleToggleReviewPin = async (review: CustomerReview) => {
    const nextPinned = !review.pinned;
    if (review.source === 'firebase' && ownerSettings.firebaseConfig) {
      await updateReviewInFirebase(review.id, { pinned: nextPinned });
      return;
    }
    const updated = localReviews.map((r) =>
      r.id === review.id ? { ...r, pinned: nextPinned } : r
    );
    setLocalReviews(updated);
    saveLocalReviews(updated);
  };

  const handleReorderReviews = async (orderedReviews: CustomerReview[]) => {
    const orderMap = new Map<string, number>();
    orderedReviews.forEach((rev, idx) => orderMap.set(rev.id, idx));

    const updatedLocal = localReviews.map((r) =>
      orderMap.has(r.id) ? { ...r, orderIndex: orderMap.get(r.id) } : r
    );
    setLocalReviews(updatedLocal);
    saveLocalReviews(updatedLocal);

    if (ownerSettings.firebaseConfig && firebaseStatus === 'connected') {
      const fbUpdates = orderedReviews
        .filter((r) => r.source === 'firebase')
        .map((r) =>
          updateReviewInFirebase(r.id, { orderIndex: orderMap.get(r.id) ?? 0 })
        );
      await Promise.all(fbUpdates);
    }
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

  // Service Categories CRUD Handlers
  const handleSaveCategories = async (nextCategories: ServiceCategoryMeta[]) => {
    const normalized = nextCategories.map((cat, idx) => ({
      ...cat,
      orderIndex: idx,
    }));
    setLocalCategories(normalized);
    saveLocalCategories(normalized);

    if (ownerSettings.firebaseConfig && firebaseStatus === 'connected') {
      await syncCategoriesToFirebase(normalized);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    const remaining = categories
      .filter((c) => c.id !== catId)
      .map((c, idx) => ({ ...c, orderIndex: idx }));
    setLocalCategories(remaining);
    saveLocalCategories(remaining);

    if (ownerSettings.firebaseConfig && firebaseStatus === 'connected') {
      await deleteCategoryFromFirebase(catId);
      await syncCategoriesToFirebase(remaining);
    }
  };

  // Full-Page Owner Admin Dashboard View (Mohan Prakash)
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
            allWorkers={allWorkers}
            allReviews={allReviews}
            allBloodDonors={allBloodDonors}
            categories={categories}
            firebaseStatus={firebaseStatus}
            firebaseError={firebaseError}
            onBackToWebsite={() => setOwnerPanelOpen(false)}
            onSaveSettings={handleSaveOwnerSettings}
            onAddWorker={handleAddWorker}
            onUpdateWorker={handleUpdateWorker}
            onDeleteWorker={handleDeleteWorker}
            onUpdateBloodDonor={handleUpdateBloodDonor}
            onDeleteBloodDonor={handleDeleteBloodDonor}
            onAddReview={handleAddReview}
            onToggleReviewPin={handleToggleReviewPin}
            onReorderReviews={handleReorderReviews}
            onDeleteReview={handleDeleteReview}
            onSaveCategories={handleSaveCategories}
            onDeleteCategory={handleDeleteCategory}
            onTestDownloadModal={() => handleAppAction('download')}
          />
        </Suspense>

        {/* Allow Owner to test the live APK download guide modal from Tab 1 */}
        <DownloadAppModal
          context={downloadModal}
          settings={ownerSettings}
          onClose={() => setDownloadModal((prev) => ({ ...prev, open: false }))}
        />
      </>
    );
  }

  // Public Sahayak Official Website (Andaman & Nicobar Islands)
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
        {/* Centered Hero + Live Search + Dynamic Clickable Service Category Pills */}
        <HeroSection
          heroHeadline={ownerSettings.branding.heroHeadline}
          heroSubtitle={ownerSettings.branding.heroSubtitle}
          categories={categories}
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          verifiedWorkers={verifiedWorkers}
          matchedWorkerCount={filteredVerifiedWorkers.length}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleHeroSearchSubmit}
          onSelectCategory={handleSelectCategory}
        />

        {/* Verified Workers Grid Immediately Below Search Bar & Category Pills */}
        <VerifiedWorkersSection
          workers={filteredVerifiedWorkers}
          totalVerifiedCount={verifiedWorkers.length}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          onClearFilters={handleClearFilters}
          onViewProfile={(worker) => setViewingWorker(worker)}
          onBookNow={(worker) => handleAppAction('book', worker)}
          onDownloadApp={() => handleAppAction('download')}
        />

        {/* Compact Free Blood Help Quick-Access Banner right below Verified Workers */}
        <FreeBloodQuickBanner
          availableDonorCount={availableBloodDonorCount}
          totalDonorCount={allBloodDonors.length}
          onJumpToBlood={() => scrollToElement('free-blood')}
          onRegisterDonor={() => setBloodModal({ open: true, mode: 'register' })}
        />

        {/* Centered Main "Download Sahayak App" Section in the Middle of the Page */}
        <DownloadAppBanner
          onDownloadClick={() => handleAppAction('download')}
          onOpenWebAppClick={() => handleAppAction('webapp')}
        />

        {/* Free Blood Voluntary Emergency Donor Directory */}
        <FreeBloodSection
          donors={allBloodDonors}
          onOpenRegisterModal={() => setBloodModal({ open: true, mode: 'register' })}
          onOpenUpdateModal={() => setBloodModal({ open: true, mode: 'update' })}
        />

        {/* Real 4-Star & 5-Star Customer Reviews */}
        <ReviewsSection reviews={allReviews} />
      </main>

      <SiteFooter
        customLogoUrl={ownerSettings.branding.customLogoUrl}
        helperEnabled={helperEnabled}
        onToggleHelper={handleToggleHelper}
        onDownloadClick={() => handleAppAction('download')}
      />

      {/* Interactive Desktop 3D Mini Cartoon Sahayak Worker (Zero Click Blocking) */}
      <Sahayak3DMascot enabled={helperEnabled} />

      {/* Public Worker Profile Modal */}
      <WorkerProfileModal
        worker={viewingWorker}
        reviews={allReviews}
        onClose={() => setViewingWorker(null)}
        onBookNow={(worker) => handleAppAction('book', worker)}
      />

      {/* Register / Update Free Blood Donor Modal (No Login Required) */}
      <BloodDonorModal
        open={bloodModal.open}
        initialMode={bloodModal.mode}
        donors={allBloodDonors}
        onRegisterDonor={handleRegisterBloodDonor}
        onUpdateDonor={handleUpdateBloodDonor}
        onClose={() => setBloodModal((prev) => ({ ...prev, open: false }))}
      />

      {/* Smart "Get the Sahayak App" / Install Guide Modal */}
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
