import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  Unplug,
  Upload,
} from 'lucide-react';
import {
  APK_STORAGE_PATH,
  parseFirebaseConfigSnippet,
  uploadApkToFirebaseStorage,
} from '../../lib/firebaseSync';
import {
  DEFAULT_APK_PATH,
  formatFileSizeMb,
  normalizeApkDownloadUrl,
  sanitizeExternalUrl,
} from '../../lib/storage';
import { FirebaseConfigInput, FirebaseSyncStatus, OwnerSettings } from '../../types';

interface AppSyncTabProps {
  settings: OwnerSettings;
  firebaseStatus: FirebaseSyncStatus;
  firebaseError: string;
  onSaveSettings: (next: OwnerSettings) => Promise<void>;
  onTestDownloadModal: () => void;
  onToast: (message: string) => void;
}

const SYNCED_COLLECTIONS = [
  'sahayak_workers',
  'sahayak_blood_donors',
  'sahayak_reviews',
  'sahayak_categories',
  'sahayak_config',
];

export const AppSyncTab: React.FC<AppSyncTabProps> = ({
  settings,
  firebaseStatus,
  firebaseError,
  onSaveSettings,
  onTestDownloadModal,
  onToast,
}) => {
  const [apkDownloadUrl, setApkDownloadUrl] = useState(
    settings.apkDownloadUrl || DEFAULT_APK_PATH
  );
  const [liveAppUrl, setLiveAppUrl] = useState(settings.liveAppUrl);

  const [rawSnippet, setRawSnippet] = useState('');
  const [fbApiKey, setFbApiKey] = useState(settings.firebaseConfig?.apiKey || '');
  const [fbAuthDomain, setFbAuthDomain] = useState(settings.firebaseConfig?.authDomain || '');
  const [fbProjectId, setFbProjectId] = useState(settings.firebaseConfig?.projectId || '');
  const [fbStorageBucket, setFbStorageBucket] = useState(
    settings.firebaseConfig?.storageBucket || ''
  );
  const [fbMessagingSenderId, setFbMessagingSenderId] = useState(
    settings.firebaseConfig?.messagingSenderId || ''
  );
  const [fbAppId, setFbAppId] = useState(settings.firebaseConfig?.appId || '');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Direct APK File Uploader State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingApk, setIsDraggingApk] = useState(false);
  const [uploadingApk, setUploadingApk] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFileMeta, setUploadingFileMeta] = useState<{
    name: string;
    sizeBytes: number;
  } | null>(null);
  const [localFolderHelper, setLocalFolderHelper] = useState<{
    selectedFileName: string;
    sizeBytes: number;
  } | null>(null);
  const [copiedApkName, setCopiedApkName] = useState(false);

  useEffect(() => {
    setApkDownloadUrl(settings.apkDownloadUrl || DEFAULT_APK_PATH);
    setLiveAppUrl(settings.liveAppUrl);
    setFbApiKey(settings.firebaseConfig?.apiKey || '');
    setFbAuthDomain(settings.firebaseConfig?.authDomain || '');
    setFbProjectId(settings.firebaseConfig?.projectId || '');
    setFbStorageBucket(settings.firebaseConfig?.storageBucket || '');
    setFbMessagingSenderId(settings.firebaseConfig?.messagingSenderId || '');
    setFbAppId(settings.firebaseConfig?.appId || '');
  }, [settings]);

  const getActiveStorageConfig = (): FirebaseConfigInput | null => {
    const apiKey = fbApiKey.trim() || settings.firebaseConfig?.apiKey?.trim() || '';
    const projectId = fbProjectId.trim() || settings.firebaseConfig?.projectId?.trim() || '';
    const appId = fbAppId.trim() || settings.firebaseConfig?.appId?.trim() || '';
    const storageBucket =
      fbStorageBucket.trim() || settings.firebaseConfig?.storageBucket?.trim() || '';

    if (!apiKey || !projectId || !appId || !storageBucket) {
      return null;
    }

    return {
      apiKey,
      authDomain:
        fbAuthDomain.trim() ||
        settings.firebaseConfig?.authDomain?.trim() ||
        `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket,
      messagingSenderId:
        fbMessagingSenderId.trim() || settings.firebaseConfig?.messagingSenderId?.trim() || '',
      appId,
    };
  };

  const hasFirebaseStorage = Boolean(getActiveStorageConfig());

  const handleCopyStandardApkName = async () => {
    try {
      await navigator.clipboard.writeText('sahayak.apk');
      setCopiedApkName(true);
      setTimeout(() => setCopiedApkName(false), 2200);
      onToast('Copied filename: sahayak.apk');
    } catch {
      onToast('Rename your file to sahayak.apk inside public/');
    }
  };

  const handleApkFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    setFormError('');

    const isApk =
      file.name.toLowerCase().endsWith('.apk') ||
      file.type === 'application/vnd.android.package-archive';

    if (!isApk) {
      setFormError('Please select a valid Android .apk file (ending in .apk).');
      return;
    }

    const storageConfig = getActiveStorageConfig();

    // Case A: Firebase Storage is NOT yet configured -> switch to built-in /sahayak.apk & show helper card
    if (!storageConfig) {
      setLocalFolderHelper({
        selectedFileName: file.name,
        sizeBytes: file.size,
      });
      setApkDownloadUrl(DEFAULT_APK_PATH);

      await onSaveSettings({
        ...settings,
        apkDownloadUrl: DEFAULT_APK_PATH,
        apkFileName: file.name,
        apkFileSizeBytes: file.size,
        apkUploadedAt: new Date().toISOString(),
        apkSourceType: 'builtin',
      });

      onToast('Active path set to /sahayak.apk — place sahayak.apk in public/ before deploying.');
      return;
    }

    // Case B: Firebase Storage IS configured -> upload directly to sahayak-releases/sahayak.apk
    setLocalFolderHelper(null);
    setUploadingApk(true);
    setUploadProgress(0);
    setUploadingFileMeta({ name: file.name, sizeBytes: file.size });

    try {
      const directDownloadUrl = await uploadApkToFirebaseStorage(
        file,
        storageConfig,
        (pct) => setUploadProgress(pct)
      );

      setApkDownloadUrl(directDownloadUrl);
      await onSaveSettings({
        ...settings,
        apkDownloadUrl: directDownloadUrl,
        apkFileName: file.name,
        apkFileSizeBytes: file.size,
        apkUploadedAt: new Date().toISOString(),
        apkSourceType: 'firebase-storage',
        firebaseConfig: storageConfig,
      });

      onToast(`Uploaded ${file.name} (${formatFileSizeMb(file.size)}) to Firebase Storage.`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to upload .apk to Firebase Storage. Verify Storage rules or use public/sahayak.apk.';
      setFormError(msg);
      setLocalFolderHelper({
        selectedFileName: file.name,
        sizeBytes: file.size,
      });
    } finally {
      setUploadingApk(false);
    }
  };

  const handleResetToBuiltinApk = async () => {
    setFormError('');
    setLocalFolderHelper(null);
    setApkDownloadUrl(DEFAULT_APK_PATH);
    await onSaveSettings({
      ...settings,
      apkDownloadUrl: DEFAULT_APK_PATH,
      apkFileName: undefined,
      apkFileSizeBytes: undefined,
      apkUploadedAt: undefined,
      apkSourceType: 'builtin',
    });
    onToast('Active download reset to built-in /sahayak.apk (Direct Download Ready).');
  };

  const handleExtractSnippet = () => {
    setFormError('');
    const parsed = parseFirebaseConfigSnippet(rawSnippet);
    if (!parsed) {
      setFormError(
        'Could not detect Firebase config keys in the pasted snippet. Paste the JSON or JS firebaseConfig object.'
      );
      return;
    }
    if (parsed.apiKey) setFbApiKey(parsed.apiKey);
    if (parsed.authDomain) setFbAuthDomain(parsed.authDomain);
    if (parsed.projectId) setFbProjectId(parsed.projectId);
    if (parsed.storageBucket) setFbStorageBucket(parsed.storageBucket);
    if (parsed.messagingSenderId) setFbMessagingSenderId(parsed.messagingSenderId);
    if (parsed.appId) setFbAppId(parsed.appId);
    onToast('Firebase config fields extracted. Click Save App & Sync Settings to connect.');
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanedLive = liveAppUrl.trim() ? sanitizeExternalUrl(liveAppUrl) : '';
    const trimmedApkInput = apkDownloadUrl.trim();
    const apkResult = trimmedApkInput
      ? normalizeApkDownloadUrl(trimmedApkInput)
      : { url: DEFAULT_APK_PATH, convertedFromDrive: false };

    if (liveAppUrl.trim() && !cleanedLive) {
      setFormError('Please enter a valid https:// URL for Sahayak Live Web App URL.');
      return;
    }
    if (trimmedApkInput && !apkResult.url) {
      setFormError(
        'Please enter a valid /sahayak.apk path or direct https:// APK download URL.'
      );
      return;
    }

    const finalApkUrl = apkResult.url || DEFAULT_APK_PATH;
    const nextApkSourceType: OwnerSettings['apkSourceType'] =
      finalApkUrl === DEFAULT_APK_PATH
        ? 'builtin'
        : finalApkUrl.includes('firebasestorage.googleapis.com')
        ? 'firebase-storage'
        : 'custom-url';

    // Auto-extract pasted firebaseConfig snippet if fields are still empty
    let nextApiKey = fbApiKey.trim();
    let nextAuthDomain = fbAuthDomain.trim();
    let nextProjectId = fbProjectId.trim();
    let nextStorageBucket = fbStorageBucket.trim();
    let nextMessagingSenderId = fbMessagingSenderId.trim();
    let nextAppId = fbAppId.trim();

    if (rawSnippet.trim() && (!nextApiKey || !nextProjectId || !nextAppId)) {
      const parsed = parseFirebaseConfigSnippet(rawSnippet);
      if (parsed) {
        nextApiKey = nextApiKey || parsed.apiKey || '';
        nextAuthDomain = nextAuthDomain || parsed.authDomain || '';
        nextProjectId = nextProjectId || parsed.projectId || '';
        nextStorageBucket = nextStorageBucket || parsed.storageBucket || '';
        nextMessagingSenderId = nextMessagingSenderId || parsed.messagingSenderId || '';
        nextAppId = nextAppId || parsed.appId || '';
        setFbApiKey(nextApiKey);
        setFbAuthDomain(nextAuthDomain);
        setFbProjectId(nextProjectId);
        setFbStorageBucket(nextStorageBucket);
        setFbMessagingSenderId(nextMessagingSenderId);
        setFbAppId(nextAppId);
      }
    }

    const anyFirebaseField = Boolean(nextApiKey || nextProjectId || nextAppId);
    let nextFirebaseConfig: FirebaseConfigInput | null = null;

    if (anyFirebaseField) {
      if (!nextApiKey || !nextProjectId || !nextAppId) {
        setFormError(
          'API Key, Project ID, and App ID are required to enable Firebase Firestore Sync.'
        );
        return;
      }
      nextFirebaseConfig = {
        apiKey: nextApiKey,
        authDomain: nextAuthDomain || `${nextProjectId}.firebaseapp.com`,
        projectId: nextProjectId,
        storageBucket: nextStorageBucket,
        messagingSenderId: nextMessagingSenderId,
        appId: nextAppId,
      };
    }

    setSaving(true);
    try {
      setApkDownloadUrl(finalApkUrl);
      await onSaveSettings({
        ...settings,
        apkDownloadUrl: finalApkUrl,
        apkSourceType: nextApkSourceType,
        apkFileName:
          nextApkSourceType === 'custom-url' && finalApkUrl !== settings.apkDownloadUrl
            ? undefined
            : settings.apkFileName,
        apkFileSizeBytes:
          nextApkSourceType === 'custom-url' && finalApkUrl !== settings.apkDownloadUrl
            ? undefined
            : settings.apkFileSizeBytes,
        liveAppUrl: cleanedLive,
        firebaseConfig: nextFirebaseConfig,
      });
      onToast(
        apkResult.convertedFromDrive
          ? 'Settings saved. Tip: Upload your .apk directly above to avoid Google Drive warning screens.'
          : 'App Download & Firebase Sync settings saved successfully.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnectFirebase = async () => {
    setFbApiKey('');
    setFbAuthDomain('');
    setFbProjectId('');
    setFbStorageBucket('');
    setFbMessagingSenderId('');
    setFbAppId('');
    setRawSnippet('');
    await onSaveSettings({
      ...settings,
      firebaseConfig: null,
    });
    onToast('Disconnected Firebase Cloud Sync. Switched to Local Mode.');
  };

  // Compute Active APK Status Badge label
  const effectiveApkUrl = (settings.apkDownloadUrl || DEFAULT_APK_PATH).trim() || DEFAULT_APK_PATH;
  const isBuiltinApk = effectiveApkUrl === DEFAULT_APK_PATH;
  const isFirebaseUploadedApk =
    !isBuiltinApk &&
    (settings.apkSourceType === 'firebase-storage' ||
      effectiveApkUrl.includes('firebasestorage.googleapis.com'));
  const formattedApkSize = formatFileSizeMb(settings.apkFileSizeBytes);

  const activeApkSourceLabel = isFirebaseUploadedApk
    ? `Hosted APK (Firebase Storage · ${settings.apkFileName || 'sahayak.apk'}${
        formattedApkSize ? ` · ${formattedApkSize}` : ''
      })`
    : isBuiltinApk
    ? `Local/Hosted APK (/sahayak.apk${
        settings.apkFileName && formattedApkSize
          ? ` · ${settings.apkFileName} (${formattedApkSize})`
          : ' · Default'
      })`
    : `Custom Hosted APK URL${formattedApkSize ? ` (${formattedApkSize})` : ''}`;

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
          App Download &amp; Cloud Sync
        </h2>
        <p className="mt-1 text-sm text-[#9AA8B6]">
          Upload your Android <span className="font-mono text-[#5EC2B1]">.apk</span> for instant
          zero-warning downloads and connect Firebase Firestore across the Sahayak App and Website
          for Andaman &amp; Nicobar Islands.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-[12px] bg-rose-500/12 border border-rose-500/30 px-4 py-3 text-sm text-rose-200"
        >
          {formError}
        </div>
      )}

      {/* Card 1: Sahayak App Download Links & Direct APK Uploader */}
      <div className="sahayak-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Download className="h-5 w-5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#F5F3EE]">
              Sahayak App Download Links
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isBuiltinApk && (
              <button
                type="button"
                onClick={handleResetToBuiltinApk}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-[#0F1419] border border-white/[0.1] hover:border-[#5EC2B1]/45 text-xs font-medium text-[#CBD5E1] cursor-pointer transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" />
                <span>Use Built-in /sahayak.apk</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTestDownloadModal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F1419] border border-white/[0.12] hover:border-[#5EC2B1]/50 text-xs sm:text-sm font-medium text-[#D6E0EA] cursor-pointer transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" />
              <span>Test Download Flow</span>
            </button>
          </div>
        </div>

        {/* Active APK Source Status Indicator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[12px] bg-[#10B981]/10 border border-[#10B981]/25 px-4 py-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#D6F5E8] break-words">
                Active Source: {activeApkSourceLabel}
              </p>
              <p className="text-[11px] font-mono text-[#9EDBC5] truncate max-w-full">
                {effectiveApkUrl}
              </p>
            </div>
          </div>
          <span className="font-mono text-[11px] text-[#5EC2B1] shrink-0">
            File: Sahayak-Andaman.apk
          </span>
        </div>

        {/* Direct Android .apk Drag-and-Drop / File Picker Uploader */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#D6E0EA]">
              Upload Android <code className="font-mono text-[#5EC2B1]">.apk</code> File
            </span>
            <span className="text-[11px] text-[#8E9CA9]">
              {hasFirebaseStorage
                ? `Uploads directly to Firebase Storage (${APK_STORAGE_PATH})`
                : 'Firebase Storage optional — auto-routes to public/sahayak.apk'}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".apk,application/vnd.android.package-archive"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              void handleApkFileSelected(selected);
              e.target.value = '';
            }}
          />

          <div
            role="button"
            tabIndex={0}
            aria-label="Upload Android APK file"
            onClick={() => {
              if (!uploadingApk) fileInputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !uploadingApk) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploadingApk) setIsDraggingApk(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDraggingApk(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingApk(false);
              if (uploadingApk) return;
              const dropped = e.dataTransfer.files?.[0];
              void handleApkFileSelected(dropped);
            }}
            className={`rounded-[14px] border-2 border-dashed p-5 sm:p-6 text-center transition-colors cursor-pointer ${
              isDraggingApk
                ? 'border-[#5EC2B1] bg-[#5EC2B1]/10'
                : 'border-white/[0.14] hover:border-[#5EC2B1]/60 bg-[#0F1419]'
            } ${uploadingApk ? 'pointer-events-none opacity-85' : ''}`}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5EC2B1]/12 border border-[#5EC2B1]/25 text-[#5EC2B1]">
              {uploadingApk ? (
                <RefreshCw className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            <p className="mt-3 font-display text-sm sm:text-base font-bold text-[#F5F3EE]">
              {uploadingApk
                ? `Uploading ${uploadingFileMeta?.name || 'sahayak.apk'}...`
                : 'Upload Android .apk File'}
            </p>
            <p className="mt-1 text-xs text-[#9AA8B6] max-w-md mx-auto">
              Drag &amp; drop your built <code className="font-mono text-[#5EC2B1]">.apk</code>{' '}
              here, or tap below to browse from your computer or phone. Visitors download instantly
              with zero Google Drive warning screens.
            </p>

            {/* Live Upload Progress Bar (0% - 100%) */}
            {uploadingApk ? (
              <div className="mt-4 max-w-md mx-auto space-y-2 text-left">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1] truncate pr-2">
                    {uploadingFileMeta?.name}
                    {uploadingFileMeta?.sizeBytes
                      ? ` (${formatFileSizeMb(uploadingFileMeta.sizeBytes)})`
                      : ''}
                  </span>
                  <span className="font-mono font-bold text-[#5EC2B1] tabular-nums shrink-0">
                    {uploadProgress}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#5EC2B1] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#8E9CA9]">
                  Uploading to Firebase Storage path{' '}
                  <code className="font-mono text-[#5EC2B1]">{APK_STORAGE_PATH}</code>...
                </p>
              </div>
            ) : (
              <div className="mt-4 flex justify-center">
                <span className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-xs sm:text-sm transition-colors">
                  <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Choose .apk File</span>
                </span>
              </div>
            )}
          </div>

          {/* Local Public Folder Helper Card when Firebase Storage is not enabled */}
          {localFolderHelper && (
            <div className="rounded-[12px] bg-[#0F1419] border border-[#5EC2B1]/35 p-4 space-y-3">
              <div className="flex items-start gap-3">
                <HardDrive className="h-5 w-5 text-[#5EC2B1] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-bold text-[#F5F3EE]">
                    Firebase Storage Not Enabled — Ready for Direct{' '}
                    <code className="font-mono text-[#5EC2B1]">/sahayak.apk</code> Hosting
                  </p>
                  <p className="text-xs text-[#C5D1DD]">
                    Selected file:{' '}
                    <strong className="text-[#F5F3EE]">{localFolderHelper.selectedFileName}</strong>{' '}
                    <span className="font-mono text-[#5EC2B1]">
                      ({formatFileSizeMb(localFolderHelper.sizeBytes)})
                    </span>
                    . Your website&apos;s active download path has been automatically set to{' '}
                    <code className="font-mono text-[#5EC2B1]">/sahayak.apk</code>.
                  </p>
                  <p className="text-xs text-[#9AA8B6]">
                    Rename your file to{' '}
                    <code className="font-mono text-[#F5F3EE]">sahayak.apk</code> and place it
                    inside your project&apos;s{' '}
                    <code className="font-mono text-[#5EC2B1]">public/</code> folder (
                    <code className="font-mono text-[#5EC2B1]">public/sahayak.apk</code>) before
                    pushing to GitHub / Vercel for 100% instant downloads.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyStandardApkName}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] text-[#0F1419] font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors"
                >
                  {copiedApkName ? (
                    <>
                      <Check className="h-4 w-4 shrink-0" />
                      <span>Copied: sahayak.apk</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 shrink-0" />
                      <span>Copy File Name (sahayak.apk)</span>
                    </>
                  )}
                </button>
                <span className="text-[11px] text-[#8E9CA9]">
                  Or add your Firebase Storage Bucket below to upload straight from this dashboard.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Android APK Download URL & Optional Live Web App URL Inputs */}
        <div className="grid grid-cols-1 gap-5 pt-1">
          <div>
            <label
              htmlFor="admin-apk-url"
              className="block text-xs font-semibold text-[#D6E0EA] mb-1.5"
            >
              Android APK Download URL
            </label>
            <input
              id="admin-apk-url"
              type="text"
              value={apkDownloadUrl}
              onChange={(e) => setApkDownloadUrl(e.target.value)}
              placeholder="/sahayak.apk or https://your-host.com/sahayak.apk"
              className="w-full rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
            />
            <p className="mt-1.5 text-xs text-[#8E9CA9]">
              Accepts a relative path like <span className="font-mono text-[#5EC2B1]">/sahayak.apk</span>{' '}
              or a direct <span className="font-mono text-[#5EC2B1]">https://</span> download URL.
              Leave empty to default to <span className="font-mono text-[#5EC2B1]">/sahayak.apk</span>.
            </p>
          </div>

          <div>
            <label
              htmlFor="admin-live-url"
              className="block text-xs font-semibold text-[#D6E0EA] mb-1.5"
            >
              Sahayak Live Web App URL (Optional)
            </label>
            <input
              id="admin-live-url"
              type="url"
              value={liveAppUrl}
              onChange={(e) => setLiveAppUrl(e.target.value)}
              placeholder="https://your-sahayak-app.web.app"
              className="w-full rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
            />
            <p className="mt-1.5 text-xs text-[#8E9CA9]">
              Used by the secondary <strong>Open Web App</strong> button in the centered download
              banner.
            </p>
          </div>
        </div>
      </div>

      {/* Card 2: Firebase Firestore & Storage Cloud Sync */}
      <div className="sahayak-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-[#5EC2B1] shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold text-[#F5F3EE]">
                Firebase Firestore &amp; Storage Sync Setup
              </h3>
              <p className="text-xs text-[#8E9CA9]">
                Unified live sync and direct APK cloud hosting for the Sahayak App &amp; Website
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold shrink-0">
            {firebaseStatus === 'connected' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/12 border border-[#10B981]/30 text-[#10B981]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Cloud Synced</span>
              </span>
            )}
            {firebaseStatus === 'connecting' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5EC2B1]/12 border border-[#5EC2B1]/30 text-[#5EC2B1]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Connecting...</span>
              </span>
            )}
            {firebaseStatus === 'error' && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-rose-500/12 border border-rose-500/30 text-rose-300">
                Sync Error
              </span>
            )}
            {firebaseStatus === 'idle' && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[#9AA8B6]">
                Local Mode
              </span>
            )}
          </div>
        </div>

        {/* Synced Collection List */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA8B6]">
          <span>Synced collections:</span>
          {SYNCED_COLLECTIONS.map((col, idx) => (
            <React.Fragment key={col}>
              <code className="font-mono text-[#5EC2B1]">{col}</code>
              {idx < SYNCED_COLLECTIONS.length - 1 && <span aria-hidden="true">·</span>}
            </React.Fragment>
          ))}
        </div>

        {firebaseError && (
          <div className="rounded-[11px] bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-200">
            {firebaseError}
          </div>
        )}

        {/* Paste firebaseConfig Snippet */}
        <div className="rounded-[12px] bg-[#0F1419] border border-white/[0.08] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label
              htmlFor="admin-fb-snippet"
              className="text-xs font-semibold text-[#5EC2B1]"
            >
              Paste firebaseConfig JSON / JavaScript Snippet
            </label>
            <button
              type="button"
              onClick={handleExtractSnippet}
              className="px-4 py-2 min-h-[42px] rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-xs sm:text-sm font-semibold text-[#F5F3EE] cursor-pointer transition-colors"
            >
              Extract Fields
            </button>
          </div>
          <textarea
            id="admin-fb-snippet"
            rows={4}
            value={rawSnippet}
            onChange={(e) => setRawSnippet(e.target.value)}
            placeholder={
              'const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  storageBucket: "...",\n  appId: "..."\n};'
            }
            className="w-full rounded-[10px] bg-[#171E26] border border-white/[0.08] px-3.5 py-2.5 font-mono text-xs text-[#E4ECF2] placeholder:text-[#667584]"
          />
        </div>

        {/* Individual Config Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">API Key</label>
            <input
              type="text"
              value={fbApiKey}
              onChange={(e) => setFbApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 font-mono text-xs text-[#F5F3EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">Project ID</label>
            <input
              type="text"
              value={fbProjectId}
              onChange={(e) => setFbProjectId(e.target.value)}
              placeholder="sahayak-andaman"
              className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 font-mono text-xs text-[#F5F3EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">Auth Domain</label>
            <input
              type="text"
              value={fbAuthDomain}
              onChange={(e) => setFbAuthDomain(e.target.value)}
              placeholder="sahayak-andaman.firebaseapp.com"
              className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 font-mono text-xs text-[#F5F3EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">App ID</label>
            <input
              type="text"
              value={fbAppId}
              onChange={(e) => setFbAppId(e.target.value)}
              placeholder="1:1234567890:web:abcdef"
              className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 font-mono text-xs text-[#F5F3EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
              Storage Bucket (for Direct APK Upload)
            </label>
            <input
              type="text"
              value={fbStorageBucket}
              onChange={(e) => setFbStorageBucket(e.target.value)}
              placeholder="sahayak-andaman.firebasestorage.app"
              className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 font-mono text-xs text-[#F5F3EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
              Messaging Sender ID
            </label>
            <input
              type="text"
              value={fbMessagingSenderId}
              onChange={(e) => setFbMessagingSenderId(e.target.value)}
              placeholder="1234567890"
              className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 font-mono text-xs text-[#F5F3EE]"
            />
          </div>
        </div>
      </div>

      {/* Prominent Save Bar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
        <button
          type="submit"
          disabled={saving || uploadingApk}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] disabled:opacity-60 text-[#0F1419] font-display font-bold text-sm cursor-pointer transition-colors min-h-[46px]"
        >
          <Save className="h-4 w-4 shrink-0" />
          <span>{saving ? 'Saving Settings...' : 'Save App & Sync Settings'}</span>
        </button>

        {settings.firebaseConfig && (
          <button
            type="button"
            onClick={handleDisconnectFirebase}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-sm font-medium text-rose-300 cursor-pointer transition-colors min-h-[46px]"
          >
            <Unplug className="h-4 w-4 shrink-0" />
            <span>Disconnect Firebase</span>
          </button>
        )}
      </div>
    </form>
  );
};
