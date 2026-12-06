import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  HardDrive,
  Info,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Tag,
  Unplug,
} from 'lucide-react';
import { parseFirebaseConfigSnippet } from '../../lib/firebaseSync';
import {
  DEFAULT_APP_VERSION_LABEL,
  DEFAULT_FIRESTORE_DATABASE_ID,
  DEFAULT_GITHUB_APK_URL,
  getEnvFirebaseConfig,
  normalizeApkDownloadUrl,
  resolveApkDownloadUrl,
  SAHAYAK_FIREBASE_PROJECT_ID,
  sanitizeExternalUrl,
} from '../../lib/storage';
import { FirebaseConfigInput, FirebaseSyncStatus, OwnerSettings } from '../../types';

interface AppSyncTabProps {
  settings: OwnerSettings;
  firebaseStatus: FirebaseSyncStatus;
  firebaseError: string;
  onSaveSettings: (
    next: OwnerSettings
  ) => Promise<{ cloudSynced: boolean; error?: string }>;
  onRetrySync: () => void;
  onTestDownloadModal: () => void;
  onToast: (message: string) => void;
}

export const AppSyncTab: React.FC<AppSyncTabProps> = ({
  settings,
  firebaseStatus,
  firebaseError,
  onSaveSettings,
  onRetrySync,
  onTestDownloadModal,
  onToast,
}) => {
  const [apkDownloadUrl, setApkDownloadUrl] = useState(() =>
    resolveApkDownloadUrl(settings.apkDownloadUrl)
  );
  const [appVersionLabel, setAppVersionLabel] = useState(
    settings.appVersionLabel || DEFAULT_APP_VERSION_LABEL
  );
  const [liveAppUrl, setLiveAppUrl] = useState(settings.liveAppUrl || '');

  const [showFirebaseConfigForm, setShowFirebaseConfigForm] = useState(
    !settings.firebaseConfig
  );
  const [rawSnippet, setRawSnippet] = useState('');
  const [fbApiKey, setFbApiKey] = useState(settings.firebaseConfig?.apiKey || '');
  const [fbAuthDomain, setFbAuthDomain] = useState(
    settings.firebaseConfig?.authDomain || `${SAHAYAK_FIREBASE_PROJECT_ID}.firebaseapp.com`
  );
  const [fbProjectId, setFbProjectId] = useState(
    settings.firebaseConfig?.projectId || SAHAYAK_FIREBASE_PROJECT_ID
  );
  const [fbStorageBucket, setFbStorageBucket] = useState(
    settings.firebaseConfig?.storageBucket || `${SAHAYAK_FIREBASE_PROJECT_ID}.firebasestorage.app`
  );
  const [fbMessagingSenderId, setFbMessagingSenderId] = useState(
    settings.firebaseConfig?.messagingSenderId || ''
  );
  const [fbAppId, setFbAppId] = useState(settings.firebaseConfig?.appId || '');
  const [fbDatabaseId, setFbDatabaseId] = useState(
    settings.firebaseConfig?.firestoreDatabaseId ||
      settings.firebaseConfig?.databaseId ||
      DEFAULT_FIRESTORE_DATABASE_ID
  );

  const [apkInlineError, setApkInlineError] = useState('');
  const [webAppInlineError, setWebAppInlineError] = useState('');
  const [firebaseFormError, setFirebaseFormError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [firebaseSaveFeedback, setFirebaseSaveFeedback] = useState<{
    tone: 'synced' | 'local';
    text: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savingApk, setSavingApk] = useState(false);
  const [savingFirebase, setSavingFirebase] = useState(false);

  const envFirebaseConfigured = Boolean(getEnvFirebaseConfig());

  useEffect(() => {
    setApkDownloadUrl(resolveApkDownloadUrl(settings.apkDownloadUrl));
    setAppVersionLabel(settings.appVersionLabel || DEFAULT_APP_VERSION_LABEL);
    setLiveAppUrl(settings.liveAppUrl || '');
    setApkInlineError('');
    setWebAppInlineError('');
    setFbApiKey(settings.firebaseConfig?.apiKey || '');
    setFbAuthDomain(
      settings.firebaseConfig?.authDomain || `${SAHAYAK_FIREBASE_PROJECT_ID}.firebaseapp.com`
    );
    setFbProjectId(settings.firebaseConfig?.projectId || SAHAYAK_FIREBASE_PROJECT_ID);
    setFbStorageBucket(
      settings.firebaseConfig?.storageBucket || `${SAHAYAK_FIREBASE_PROJECT_ID}.firebasestorage.app`
    );
    setFbMessagingSenderId(settings.firebaseConfig?.messagingSenderId || '');
    setFbAppId(settings.firebaseConfig?.appId || '');
    setFbDatabaseId(
      settings.firebaseConfig?.firestoreDatabaseId ||
        settings.firebaseConfig?.databaseId ||
        DEFAULT_FIRESTORE_DATABASE_ID
    );
  }, [settings]);

  const effectiveApkUrl = resolveApkDownloadUrl(settings.apkDownloadUrl);
  const isDefaultGithubApk = effectiveApkUrl === DEFAULT_GITHUB_APK_URL;
  const activeProjectId = settings.firebaseConfig?.projectId || SAHAYAK_FIREBASE_PROJECT_ID;
  const activeDatabaseId =
    settings.firebaseConfig?.firestoreDatabaseId ||
    settings.firebaseConfig?.databaseId ||
    DEFAULT_FIRESTORE_DATABASE_ID;

  const handleCopyActiveLink = async () => {
    const linkToCopy = apkDownloadUrl.trim() || effectiveApkUrl;
    try {
      await navigator.clipboard.writeText(linkToCopy);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
      onToast('APK download link copied to clipboard.');
    } catch {
      onToast('Copy not supported in this browser—select the URL directly.');
    }
  };

  const buildValidatedDownloadFields = () => {
    setApkInlineError('');
    setWebAppInlineError('');

    const trimmedApkInput = apkDownloadUrl.trim();
    const apkResult = trimmedApkInput
      ? normalizeApkDownloadUrl(trimmedApkInput)
      : { url: DEFAULT_GITHUB_APK_URL, convertedFromDrive: false };

    if (trimmedApkInput && !apkResult.url) {
      setApkInlineError(
        'That does not look like a complete link. Enter a full https:// URL (such as your GitHub Release .apk or Google Drive link) or /sahayak.apk.'
      );
      return null;
    }

    const cleanedLive = liveAppUrl.trim() ? sanitizeExternalUrl(liveAppUrl) : '';
    if (liveAppUrl.trim() && !cleanedLive) {
      setWebAppInlineError('Please enter a valid https:// URL for the optional Web App link.');
      return null;
    }

    const finalApkUrl = apkResult.url || DEFAULT_GITHUB_APK_URL;
    const finalVersionLabel = appVersionLabel.trim() || DEFAULT_APP_VERSION_LABEL;
    const nextSourceType: OwnerSettings['apkSourceType'] =
      finalApkUrl === DEFAULT_GITHUB_APK_URL
        ? 'builtin'
        : finalApkUrl.includes('firebasestorage.googleapis.com')
        ? 'firebase-storage'
        : 'custom-url';

    return {
      finalApkUrl,
      finalVersionLabel,
      cleanedLive,
      nextSourceType,
      convertedFromDrive: apkResult.convertedFromDrive,
    };
  };

  const handleSaveDownloadSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice('');

    const validated = buildValidatedDownloadFields();
    if (!validated) return;

    setSavingApk(true);
    try {
      setApkDownloadUrl(validated.finalApkUrl);
      setAppVersionLabel(validated.finalVersionLabel);
      const syncResult = await onSaveSettings({
        ...settings,
        apkDownloadUrl: validated.finalApkUrl,
        appVersionLabel: validated.finalVersionLabel,
        liveAppUrl: validated.cleanedLive,
        apkSourceType: validated.nextSourceType,
      });

      const notice = validated.convertedFromDrive
        ? 'APK link & version label saved to sahayak_config (Google Drive link auto-converted).'
        : 'APK link & version label saved to sahayak_config';
      setSavedNotice(notice);
      onToast(
        syncResult.cloudSynced
          ? 'APK link & version label saved to sahayak_config'
          : notice
      );
    } finally {
      setSavingApk(false);
    }
  };

  const handleResetToDefaultApk = async () => {
    setApkInlineError('');
    setWebAppInlineError('');
    setSavedNotice('');
    setApkDownloadUrl(DEFAULT_GITHUB_APK_URL);
    await onSaveSettings({
      ...settings,
      apkDownloadUrl: DEFAULT_GITHUB_APK_URL,
      apkSourceType: 'builtin',
    });
    const notice = 'APK link & version label saved to sahayak_config';
    setSavedNotice(notice);
    onToast(notice);
  };

  const handleExtractSnippet = () => {
    setFirebaseFormError('');
    setFirebaseSaveFeedback(null);
    const parsed = parseFirebaseConfigSnippet(rawSnippet);
    if (!parsed) {
      setFirebaseFormError(
        'Could not detect Firebase keys in the pasted snippet. Paste the firebaseConfig JSON or JS object.'
      );
      return;
    }
    if (parsed.apiKey) setFbApiKey(parsed.apiKey);
    if (parsed.authDomain) setFbAuthDomain(parsed.authDomain);
    if (parsed.projectId) setFbProjectId(parsed.projectId);
    if (parsed.storageBucket) setFbStorageBucket(parsed.storageBucket);
    if (parsed.messagingSenderId) setFbMessagingSenderId(parsed.messagingSenderId);
    if (parsed.appId) setFbAppId(parsed.appId);
    const extractedDbId = (parsed.firestoreDatabaseId || parsed.databaseId || '').trim();
    if (extractedDbId) setFbDatabaseId(extractedDbId);
    onToast('Firebase config fields extracted. Click Save App & Sync Settings.');
  };

  const handleSaveAppAndSyncSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setFirebaseFormError('');
    setFirebaseSaveFeedback(null);

    const validated = buildValidatedDownloadFields();
    if (!validated) return;

    let nextApiKey = fbApiKey.trim();
    let nextAuthDomain = fbAuthDomain.trim();
    let nextProjectId = fbProjectId.trim() || SAHAYAK_FIREBASE_PROJECT_ID;
    let nextStorageBucket = fbStorageBucket.trim();
    let nextMessagingSenderId = fbMessagingSenderId.trim();
    let nextAppId = fbAppId.trim();
    let nextDatabaseId = fbDatabaseId.trim();

    if (rawSnippet.trim() && (!nextApiKey || !nextAppId)) {
      const parsed = parseFirebaseConfigSnippet(rawSnippet);
      if (parsed) {
        nextApiKey = nextApiKey || parsed.apiKey || '';
        nextAuthDomain = parsed.authDomain || nextAuthDomain;
        nextProjectId = parsed.projectId || nextProjectId;
        nextStorageBucket = parsed.storageBucket || nextStorageBucket;
        nextMessagingSenderId = parsed.messagingSenderId || nextMessagingSenderId;
        nextAppId = nextAppId || parsed.appId || '';
        const parsedDbId = (parsed.firestoreDatabaseId || parsed.databaseId || '').trim();
        if (parsedDbId && (!nextDatabaseId || nextDatabaseId === '(default)')) {
          nextDatabaseId = parsedDbId;
        }
        setFbApiKey(nextApiKey);
        setFbAuthDomain(nextAuthDomain);
        setFbProjectId(nextProjectId);
        setFbStorageBucket(nextStorageBucket);
        setFbMessagingSenderId(nextMessagingSenderId);
        setFbAppId(nextAppId);
        if (nextDatabaseId) setFbDatabaseId(nextDatabaseId);
      }
    }

    if (!nextApiKey || !nextProjectId || !nextAppId) {
      setFirebaseFormError(
        'API Key, Project ID (sahayak-andaman), and App ID are required to sync with Firestore.'
      );
      return;
    }

    const normalizedDbId = nextDatabaseId || DEFAULT_FIRESTORE_DATABASE_ID;

    const nextFirebaseConfig: FirebaseConfigInput = {
      apiKey: nextApiKey,
      authDomain: nextAuthDomain || `${nextProjectId}.firebaseapp.com`,
      projectId: nextProjectId,
      storageBucket: nextStorageBucket || `${nextProjectId}.firebasestorage.app`,
      messagingSenderId: nextMessagingSenderId,
      appId: nextAppId,
      databaseId: normalizedDbId,
      firestoreDatabaseId: normalizedDbId,
    };

    setSavingFirebase(true);
    try {
      setApkDownloadUrl(validated.finalApkUrl);
      setAppVersionLabel(validated.finalVersionLabel);
      setFbDatabaseId(normalizedDbId);

      const syncResult = await onSaveSettings({
        ...settings,
        apkDownloadUrl: validated.finalApkUrl,
        appVersionLabel: validated.finalVersionLabel,
        liveAppUrl: validated.cleanedLive,
        apkSourceType: validated.nextSourceType,
        firebaseConfig: nextFirebaseConfig,
      });

      if (syncResult.cloudSynced) {
        const msg = `Connected to ${nextProjectId} · Synced (${normalizedDbId})`;
        setFirebaseSaveFeedback({ tone: 'synced', text: msg });
        onToast(`Synced with ${nextProjectId}`);
      } else {
        const msg =
          syncResult.error ||
          'Saved locally — check Firestore rules/database to enable cloud sync';
        setFirebaseSaveFeedback({ tone: 'local', text: msg });
        onToast('Saved locally — check Firestore rules/database to enable cloud sync');
      }
    } finally {
      setSavingFirebase(false);
    }
  };

  const handleDisconnectFirebase = async () => {
    setFbApiKey('');
    setFbAuthDomain(`${SAHAYAK_FIREBASE_PROJECT_ID}.firebaseapp.com`);
    setFbProjectId(SAHAYAK_FIREBASE_PROJECT_ID);
    setFbStorageBucket(`${SAHAYAK_FIREBASE_PROJECT_ID}.firebasestorage.app`);
    setFbMessagingSenderId('');
    setFbAppId('');
    setFbDatabaseId(DEFAULT_FIRESTORE_DATABASE_ID);
    setRawSnippet('');
    setFirebaseSaveFeedback(null);
    await onSaveSettings({
      ...settings,
      firebaseConfig: null,
    });
    onToast('Switched to Local Backup mode.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
          App Download &amp; Sync
        </h2>
        <p className="mt-1 text-sm text-[#9AA8B6]">
          Manage the live Android <code className="font-mono text-[#5EC2B1]">.apk</code> link,
          public version badge, and unified{' '}
          <code className="font-mono text-[#5EC2B1]">sahayak-andaman</code> database sync for the
          Andaman &amp; Nicobar Islands.
        </p>
      </div>

      {/* Card 1: Android APK Download & Version Label */}
      <form
        onSubmit={handleSaveDownloadSettings}
        noValidate
        className="sahayak-card p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <Download className="h-5 w-5 text-[#5EC2B1] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-[#F5F3EE]">
                Android APK Download &amp; Version Label
              </h3>
              <p className="text-xs text-[#8E9CA9] mt-0.5">
                Synced to <code className="font-mono text-[#5EC2B1]">sahayak_config</code> and
                applied to every Download button on the website.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isDefaultGithubApk && (
              <button
                type="button"
                onClick={handleResetToDefaultApk}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.1] hover:border-[#5EC2B1]/45 text-xs font-medium text-[#CBD5E1] cursor-pointer transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                <span>Default Release APK</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTestDownloadModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.14] hover:border-[#5EC2B1]/55 text-xs sm:text-sm font-semibold text-[#F5F3EE] cursor-pointer transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
              <span>Test Download Flow</span>
            </button>
          </div>
        </div>

        {/* Clean Active APK Download Path Status Box */}
        <div className="rounded-xl bg-[#0F1419] border border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-semibold text-[#10B981] inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Active APK Download Path</span>
            </p>
            <p className="font-mono text-xs text-[#D6E0EA] break-all leading-relaxed">
              {effectiveApkUrl}
            </p>
          </div>
          <div className="shrink-0 sm:text-right sm:pl-4 sm:border-l sm:border-white/[0.08] pt-2.5 sm:pt-0 border-t sm:border-t-0 border-white/[0.06]">
            <p className="text-[11px] uppercase tracking-[0.05em] text-[#7E8D9C]">
              Website Version Label
            </p>
            <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#5EC2B1] whitespace-nowrap">
              {settings.appVersionLabel || DEFAULT_APP_VERSION_LABEL}
            </p>
          </div>
        </div>

        {/* Direct APK Download URL Input + Save Link & Copy Link */}
        <div className="space-y-4">
          <div>
            <label
              htmlFor="admin-apk-url"
              className="block text-xs font-semibold text-[#D6E0EA] mb-1.5"
            >
              Direct APK Download URL
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                id="admin-apk-url"
                type="text"
                value={apkDownloadUrl}
                onChange={(e) => {
                  setApkDownloadUrl(e.target.value);
                  if (apkInlineError) setApkInlineError('');
                  if (savedNotice) setSavedNotice('');
                }}
                placeholder={DEFAULT_GITHUB_APK_URL}
                className="flex-1 min-w-0 rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 min-h-[46px] text-sm text-[#F5F3EE] placeholder:text-[#667584]"
              />
              <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  disabled={savingApk}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] disabled:opacity-60 text-[#0F1419] font-display font-bold text-sm whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{savingApk ? 'Saving...' : 'Save Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyActiveLink}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[46px] rounded-xl bg-[#0F1419] border border-white/[0.14] hover:border-[#5EC2B1]/55 text-[#F5F3EE] font-display font-semibold text-sm whitespace-nowrap cursor-pointer transition-colors"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4 text-[#10B981] shrink-0" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {apkInlineError && (
              <p
                role="alert"
                className="mt-2 text-xs text-amber-200 bg-amber-400/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5"
              >
                {apkInlineError}
              </p>
            )}

            <p className="mt-1.5 text-xs text-[#8E9CA9] leading-relaxed">
              Accepts GitHub Releases <code className="font-mono text-[#5EC2B1]">.apk</code> links,
              direct <code className="font-mono text-[#5EC2B1]">https://</code> URLs, Google Drive
              share links (auto-converted on Save), or{' '}
              <code className="font-mono text-[#5EC2B1]">/sahayak.apk</code>.
            </p>
          </div>

          {/* Balanced 2-Column Grid: App Version & Size Label + Optional Web App URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.06]">
            <div className="min-w-0">
              <label
                htmlFor="admin-version-label"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#D6E0EA] mb-1.5"
              >
                <Tag className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                <span>App Version &amp; Size Label</span>
              </label>
              <input
                id="admin-version-label"
                type="text"
                value={appVersionLabel}
                onChange={(e) => {
                  setAppVersionLabel(e.target.value);
                  if (savedNotice) setSavedNotice('');
                }}
                placeholder="v1.0 • 26.4 MB • Android"
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 min-h-[46px] text-sm text-[#F5F3EE] placeholder:text-[#667584]"
              />
              <p className="mt-1.5 text-xs text-[#8E9CA9] leading-relaxed">
                Displayed cleanly beneath the Download Sahayak App button on the landing page.
              </p>
            </div>

            <div className="min-w-0">
              <label
                htmlFor="admin-live-url"
                className="flex items-center gap-1.5 text-xs font-semibold text-[#D6E0EA] mb-1.5"
              >
                <Smartphone className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                <span>Optional Web App URL</span>
              </label>
              <input
                id="admin-live-url"
                type="text"
                value={liveAppUrl}
                onChange={(e) => {
                  setLiveAppUrl(e.target.value);
                  if (webAppInlineError) setWebAppInlineError('');
                  if (savedNotice) setSavedNotice('');
                }}
                placeholder="Leave blank for Android APK only"
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 min-h-[46px] text-sm text-[#F5F3EE] placeholder:text-[#667584]"
              />
              {webAppInlineError ? (
                <p role="alert" className="mt-1.5 text-xs text-amber-200">
                  {webAppInlineError}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-[#8E9CA9] leading-relaxed">
                  Optional. If provided, shows a secondary Open Web App button in the bottom banner.
                </p>
              )}
            </div>
          </div>

          {savedNotice && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981]"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{savedNotice}</span>
            </p>
          )}
        </div>
      </form>

      {/* Card 2: Unified Firebase Connection (sahayak-andaman) */}
      <div className="sahayak-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Database className="h-5 w-5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-[#F5F3EE]">
                Firebase Connection ({activeProjectId})
              </h3>
              <p className="text-xs text-[#8E9CA9]">
                Unified live sync with the mobile app for{' '}
                <code className="font-mono text-[#5EC2B1]">sahayak_config</code> &amp;{' '}
                <code className="font-mono text-[#5EC2B1]">sahayak_reviews</code>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {firebaseStatus === 'connected' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 text-xs font-semibold text-[#34D399]">
                <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Connected to {activeProjectId}</span>
              </span>
            ) : firebaseStatus === 'connecting' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#5EC2B1]/15 border border-[#5EC2B1]/35 text-xs font-semibold text-[#5EC2B1]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>Checking {activeProjectId}...</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/12 border border-amber-400/25 text-xs font-semibold text-amber-200">
                <HardDrive className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                <span>Local Backup Active</span>
              </span>
            )}

            <button
              type="button"
              disabled={firebaseStatus === 'connecting'}
              onClick={() => {
                setFirebaseSaveFeedback(null);
                if (!settings.firebaseConfig) {
                  setShowFirebaseConfigForm(true);
                  onToast('Enter your sahayak-andaman Firebase config below to connect.');
                  return;
                }
                onRetrySync();
                onToast(`Checking ${activeProjectId}...`);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[#0F1419] border border-white/[0.14] hover:border-[#5EC2B1]/55 disabled:opacity-60 text-xs font-semibold text-[#F5F3EE] cursor-pointer transition-colors"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#5EC2B1] shrink-0 ${
                  firebaseStatus === 'connecting' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span>Retry Sync</span>
            </button>
          </div>
        </div>

        {/* Live Status Explanation Banner */}
        <div
          className={`rounded-xl border p-4 flex items-start gap-3 ${
            firebaseStatus === 'connected'
              ? 'bg-[#10B981]/10 border-[#10B981]/30'
              : firebaseStatus === 'connecting'
              ? 'bg-[#5EC2B1]/10 border-[#5EC2B1]/30'
              : 'bg-[#0F1419] border-white/[0.08]'
          }`}
        >
          {firebaseStatus === 'connected' ? (
            <CheckCircle2
              className="h-4 w-4 text-[#34D399] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : firebaseStatus === 'connecting' ? (
            <RefreshCw
              className="h-4 w-4 text-[#5EC2B1] animate-spin shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <Info className="h-4 w-4 text-[#5EC2B1] shrink-0 mt-0.5" aria-hidden="true" />
          )}

          <div className="space-y-1 text-xs leading-relaxed text-[#C5D1DD] min-w-0">
            {firebaseStatus === 'connected' ? (
              <>
                <p className="text-[#E6F9F1] font-medium">
                  Live sync active between website and Sahayak Android app via{' '}
                  <code className="font-mono text-[#5EC2B1]">{activeProjectId}</code>.
                </p>
                <p className="font-mono text-[11px] text-[#9EDBC5] break-all">
                  Active Database ID: {activeDatabaseId}
                </p>
              </>
            ) : firebaseStatus === 'connecting' ? (
              <p className="text-[#E2F6F2] font-medium break-words">
                Checking <code className="font-mono text-[#5EC2B1]">{activeProjectId}</code>{' '}
                Firestore database <code className="font-mono text-[#5EC2B1]">{activeDatabaseId}</code>{' '}
                (<code className="font-mono">sahayak_config</code> &amp;{' '}
                <code className="font-mono">sahayak_reviews</code>)...
              </p>
            ) : (
              <>
                <p className="text-[#F5F3EE] font-medium">
                  Local Backup Active — all changes are safely saved on this device.
                </p>
                <p className="text-[#9AA8B6] break-words">
                  {firebaseError
                    ? firebaseError
                    : `To enable live cloud sync between your website and the Sahayak Android app, paste your ${activeProjectId} Firebase Web Config below and ensure Cloud Firestore + security rules are enabled in Firebase Console, then click Retry Sync.`}
                </p>
                {settings.firebaseConfig && (
                  <p className="font-mono text-[11px] text-[#7E8D9C] break-all">
                    Configured Database ID: {activeDatabaseId}
                  </p>
                )}
              </>
            )}

            {envFirebaseConfigured && (
              <p className="text-[#5EC2B1] font-mono text-[11px] pt-0.5">
                Environment config active for {SAHAYAK_FIREBASE_PROJECT_ID}.
              </p>
            )}
          </div>
        </div>

        {firebaseSaveFeedback && (
          <p
            role="status"
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              firebaseSaveFeedback.tone === 'synced' ? 'text-[#34D399]' : 'text-amber-200'
            }`}
          >
            {firebaseSaveFeedback.tone === 'synced' ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{firebaseSaveFeedback.text}</span>
          </p>
        )}

        {firebaseFormError && (
          <div
            role="alert"
            className="rounded-xl bg-amber-400/10 border border-amber-400/30 px-4 py-3 text-xs text-amber-200"
          >
            {firebaseFormError}
          </div>
        )}

        {/* Toggleable Firebase Web Config Panel */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowFirebaseConfigForm((prev) => !prev)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#5EC2B1] hover:text-[#70D0BF] transition-colors cursor-pointer"
          >
            {showFirebaseConfigForm ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {showFirebaseConfigForm
                ? 'Hide Firebase Web Config'
                : settings.firebaseConfig
                ? `Edit ${activeProjectId} Firebase Config`
                : `Configure ${SAHAYAK_FIREBASE_PROJECT_ID} Firebase Config`}
            </span>
          </button>

          {showFirebaseConfigForm && (
            <form
              onSubmit={handleSaveAppAndSyncSettings}
              noValidate
              className="mt-4 pt-4 border-t border-white/[0.08] space-y-4"
            >
              {/* Quick Paste firebaseConfig Snippet */}
              <div className="rounded-xl bg-[#0F1419] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label
                    htmlFor="admin-fb-snippet"
                    className="text-xs font-semibold text-[#5EC2B1]"
                  >
                    Quick Paste firebaseConfig Snippet
                  </label>
                  <button
                    type="button"
                    onClick={handleExtractSnippet}
                    className="px-3.5 py-2 min-h-[38px] rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs font-semibold text-[#F5F3EE] cursor-pointer transition-colors"
                  >
                    Extract Fields
                  </button>
                </div>
                <textarea
                  id="admin-fb-snippet"
                  rows={3}
                  value={rawSnippet}
                  onChange={(e) => setRawSnippet(e.target.value)}
                  placeholder={
                    'const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "sahayak-andaman.firebaseapp.com",\n  projectId: "sahayak-andaman",\n  storageBucket: "sahayak-andaman.firebasestorage.app",\n  messagingSenderId: "...",\n  appId: "..."\n};'
                  }
                  className="w-full rounded-xl bg-[#171E26] border border-white/[0.08] px-3.5 py-2.5 font-mono text-xs text-[#E4ECF2] placeholder:text-[#667584]"
                />
              </div>

              {/* Cleanly Aligned Firebase Web Config Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                    API Key *
                  </label>
                  <input
                    type="text"
                    value={fbApiKey}
                    onChange={(e) => setFbApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] focus:border-[#5EC2B1] px-3.5 py-2.5 min-h-[42px] font-mono text-xs text-[#F5F3EE]"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                    Project ID *
                  </label>
                  <input
                    type="text"
                    value={fbProjectId}
                    onChange={(e) => setFbProjectId(e.target.value)}
                    placeholder="sahayak-andaman"
                    className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] focus:border-[#5EC2B1] px-3.5 py-2.5 min-h-[42px] font-mono text-xs text-[#F5F3EE]"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                    Auth Domain
                  </label>
                  <input
                    type="text"
                    value={fbAuthDomain}
                    onChange={(e) => setFbAuthDomain(e.target.value)}
                    placeholder="sahayak-andaman.firebaseapp.com"
                    className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] focus:border-[#5EC2B1] px-3.5 py-2.5 min-h-[42px] font-mono text-xs text-[#F5F3EE]"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                    App ID *
                  </label>
                  <input
                    type="text"
                    value={fbAppId}
                    onChange={(e) => setFbAppId(e.target.value)}
                    placeholder="1:1234567890:web:abcdef"
                    className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] focus:border-[#5EC2B1] px-3.5 py-2.5 min-h-[42px] font-mono text-xs text-[#F5F3EE]"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                    Storage Bucket
                  </label>
                  <input
                    type="text"
                    value={fbStorageBucket}
                    onChange={(e) => setFbStorageBucket(e.target.value)}
                    placeholder="sahayak-andaman.firebasestorage.app"
                    className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] focus:border-[#5EC2B1] px-3.5 py-2.5 min-h-[42px] font-mono text-xs text-[#F5F3EE]"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                    Messaging Sender ID
                  </label>
                  <input
                    type="text"
                    value={fbMessagingSenderId}
                    onChange={(e) => setFbMessagingSenderId(e.target.value)}
                    placeholder="1234567890"
                    className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] focus:border-[#5EC2B1] px-3.5 py-2.5 min-h-[42px] font-mono text-xs text-[#F5F3EE]"
                  />
                </div>
                <div className="sm:col-span-2 min-w-0">
                  <label
                    htmlFor="admin-fb-database-id"
                    className="block text-xs font-medium text-[#C5D1DD] mb-1.5"
                  >
                    Firestore Database ID (default:{' '}
                    <code className="font-mono text-[#5EC2B1]">
                      {DEFAULT_FIRESTORE_DATABASE_ID}
                    </code>
                    )
                  </label>
                  <input
                    id="admin-fb-database-id"
                    type="text"
                    value={fbDatabaseId}
                    onChange={(e) => setFbDatabaseId(e.target.value)}
                    placeholder={DEFAULT_FIRESTORE_DATABASE_ID}
                    className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] focus:border-[#5EC2B1] px-3.5 py-2.5 min-h-[42px] font-mono text-xs text-[#F5F3EE]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={savingFirebase}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] disabled:opacity-60 text-[#0F1419] font-display font-bold text-sm cursor-pointer transition-colors"
                >
                  <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {savingFirebase
                      ? `Checking ${fbProjectId.trim() || SAHAYAK_FIREBASE_PROJECT_ID}...`
                      : 'Save App & Sync Settings'}
                  </span>
                </button>

                {settings.firebaseConfig && (
                  <button
                    type="button"
                    onClick={handleDisconnectFirebase}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-sm font-medium text-[#CBD5E1] cursor-pointer transition-colors"
                  >
                    <Unplug className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Use Local Backup Only</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
