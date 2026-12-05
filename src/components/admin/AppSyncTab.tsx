import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  RefreshCw,
  Save,
  Unplug,
} from 'lucide-react';
import { parseFirebaseConfigSnippet } from '../../lib/firebaseSync';
import { normalizeApkDownloadUrl, sanitizeExternalUrl } from '../../lib/storage';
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
  const [apkDownloadUrl, setApkDownloadUrl] = useState(settings.apkDownloadUrl);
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

  useEffect(() => {
    setApkDownloadUrl(settings.apkDownloadUrl);
    setLiveAppUrl(settings.liveAppUrl);
    setFbApiKey(settings.firebaseConfig?.apiKey || '');
    setFbAuthDomain(settings.firebaseConfig?.authDomain || '');
    setFbProjectId(settings.firebaseConfig?.projectId || '');
    setFbStorageBucket(settings.firebaseConfig?.storageBucket || '');
    setFbMessagingSenderId(settings.firebaseConfig?.messagingSenderId || '');
    setFbAppId(settings.firebaseConfig?.appId || '');
  }, [settings]);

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
    const apkResult = normalizeApkDownloadUrl(apkDownloadUrl);

    if (liveAppUrl.trim() && !cleanedLive) {
      setFormError('Please enter a valid https:// URL for Sahayak Live Web App URL.');
      return;
    }
    if (apkDownloadUrl.trim() && !apkResult.url) {
      setFormError(
        'Please enter a valid https:// URL, Google Drive share URL, or /sahayak.apk path.'
      );
      return;
    }

    // If user pasted raw snippet without clicking Extract, extract it automatically on Save!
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
      setApkDownloadUrl(apkResult.url);
      await onSaveSettings({
        ...settings,
        apkDownloadUrl: apkResult.url,
        liveAppUrl: cleanedLive,
        firebaseConfig: nextFirebaseConfig,
      });
      onToast(
        apkResult.convertedFromDrive
          ? 'Settings saved & Google Drive link converted to direct APK download URL.'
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

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
          App Download &amp; Cloud Sync
        </h2>
        <p className="mt-1 text-sm text-[#9AA8B6]">
          Configure direct Android APK downloads and connect your Firebase Firestore project used
          across the Sahayak App and Website for Andaman &amp; Nicobar Islands.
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

      {/* Card 1: Android APK & Live Web App URLs */}
      <div className="sahayak-card p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <Download className="h-5 w-5 text-[#5EC2B1]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-[#F5F3EE]">
              Sahayak App Download Links
            </h3>
          </div>
          <button
            type="button"
            onClick={onTestDownloadModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F1419] border border-white/[0.12] hover:border-[#5EC2B1]/50 text-xs sm:text-sm font-medium text-[#D6E0EA] cursor-pointer transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#5EC2B1] shrink-0" />
            <span>Test Download Flow</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5">
          <div>
            <label
              htmlFor="admin-apk-url"
              className="block text-xs font-semibold text-[#D6E0EA] mb-1.5"
            >
              Direct Android .apk Download Link
            </label>
            <input
              id="admin-apk-url"
              type="text"
              value={apkDownloadUrl}
              onChange={(e) => setApkDownloadUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/FILE_ID/view or /sahayak.apk"
              className="w-full rounded-[11px] bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
            />
            <p className="mt-1.5 text-xs text-[#8E9CA9]">
              Paste a direct APK link or standard Google Drive share URL — it automatically
              converts to{' '}
              <span className="font-mono text-[#5EC2B1]">
                drive.google.com/uc?export=download&amp;id=...
              </span>{' '}
              on Save. Leave blank to fall back to{' '}
              <span className="font-mono text-[#5EC2B1]">/sahayak.apk</span>.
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

      {/* Card 2: Firebase Firestore Cloud Sync */}
      <div className="sahayak-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-[#5EC2B1]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold text-[#F5F3EE]">
                Firebase Firestore Sync Setup
              </h3>
              <p className="text-xs text-[#8E9CA9]">
                Unified live sync between the Sahayak App and Official Website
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
            placeholder={'const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  appId: "..."\n};'}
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
              Storage Bucket
            </label>
            <input
              type="text"
              value={fbStorageBucket}
              onChange={(e) => setFbStorageBucket(e.target.value)}
              placeholder="sahayak-andaman.appspot.com"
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
          disabled={saving}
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
