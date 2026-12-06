import { DEFAULT_BRANDING, SERVICE_CATEGORIES } from '../constants/services';
import {
  BloodDonor,
  BrandingSettings,
  CustomerReview,
  FirebaseConfigInput,
  OwnerSettings,
  ServiceCategoryMeta,
  WorkerProfile,
} from '../types';

const SETTINGS_KEY = 'sahayak_owner_settings_v1';
const LOCAL_WORKERS_KEY = 'sahayak_local_workers_v1';
const LOCAL_REVIEWS_KEY = 'sahayak_local_reviews_v1';
const LOCAL_BLOOD_DONORS_KEY = 'sahayak_blood_donors_v1';
const LOCAL_CATEGORIES_KEY = 'sahayak_categories_v1';

export const DEFAULT_GITHUB_APK_URL =
  'https://github.com/monaraji2222/sahayak-official-site/releases/download/v1.0/sahayak.2.apk';
export const DEFAULT_APK_PATH = DEFAULT_GITHUB_APK_URL;
export const LOCAL_FALLBACK_APK_PATH = '/sahayak.apk';
export const DEFAULT_APP_VERSION_LABEL = 'v1.0 • 26.4 MB • Android';
export const APK_DOWNLOAD_FILENAME = 'sahayak.2.apk';
export const SAHAYAK_FIREBASE_PROJECT_ID = 'sahayak-andaman';
export const DEFAULT_FIRESTORE_DATABASE_ID =
  'ai-studio-android-sahayak-106a242b-1dd2-46c4-917b-233d3e1ccc70';

export function getEnvFirebaseConfig(): FirebaseConfigInput | null {
  const env = import.meta.env;
  const apiKey = typeof env.VITE_FIREBASE_API_KEY === 'string' ? env.VITE_FIREBASE_API_KEY.trim() : '';
  const appId = typeof env.VITE_FIREBASE_APP_ID === 'string' ? env.VITE_FIREBASE_APP_ID.trim() : '';
  const projectId =
    typeof env.VITE_FIREBASE_PROJECT_ID === 'string' && env.VITE_FIREBASE_PROJECT_ID.trim()
      ? env.VITE_FIREBASE_PROJECT_ID.trim()
      : SAHAYAK_FIREBASE_PROJECT_ID;

  if (!apiKey || !appId || !projectId) {
    return null;
  }

  const authDomain =
    typeof env.VITE_FIREBASE_AUTH_DOMAIN === 'string' && env.VITE_FIREBASE_AUTH_DOMAIN.trim()
      ? env.VITE_FIREBASE_AUTH_DOMAIN.trim()
      : `${projectId}.firebaseapp.com`;

  const storageBucket =
    typeof env.VITE_FIREBASE_STORAGE_BUCKET === 'string' && env.VITE_FIREBASE_STORAGE_BUCKET.trim()
      ? env.VITE_FIREBASE_STORAGE_BUCKET.trim()
      : `${projectId}.firebasestorage.app`;

  const messagingSenderId =
    typeof env.VITE_FIREBASE_MESSAGING_SENDER_ID === 'string'
      ? env.VITE_FIREBASE_MESSAGING_SENDER_ID.trim()
      : '';

  const rawDatabaseId =
    (typeof env.VITE_FIREBASE_FIRESTORE_DATABASE_ID === 'string' &&
      env.VITE_FIREBASE_FIRESTORE_DATABASE_ID.trim()) ||
    (typeof env.VITE_FIREBASE_DATABASE_ID === 'string' &&
      env.VITE_FIREBASE_DATABASE_ID.trim()) ||
    '';
  const databaseId =
    rawDatabaseId && rawDatabaseId !== '(default)'
      ? rawDatabaseId
      : DEFAULT_FIRESTORE_DATABASE_ID;

  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
    databaseId,
    firestoreDatabaseId: databaseId,
  };
}

export const DEFAULT_OWNER_SETTINGS: OwnerSettings = {
  liveAppUrl: '',
  apkDownloadUrl: DEFAULT_APK_PATH,
  appVersionLabel: DEFAULT_APP_VERSION_LABEL,
  apkSourceType: 'builtin',
  ownerPin: '123456',
  branding: { ...DEFAULT_BRANDING },
  firebaseConfig: null,
};

export function formatFileSizeMb(bytes?: number | null): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

function cleanRawUrlInput(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

export function sanitizeExternalUrl(raw: string | undefined | null): string {
  const trimmed = cleanRawUrlInput(raw);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const hasValidProtocol = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    const hasValidHost =
      Boolean(parsed.hostname) &&
      (parsed.hostname.includes('.') || parsed.hostname === 'localhost');
    if (hasValidProtocol && hasValidHost) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function repairStaleSahayakGithubUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const pathLower = parsed.pathname.toLowerCase();

    if (
      (host === 'github.com' ||
        host === 'www.github.com' ||
        host === 'raw.githubusercontent.com') &&
      pathLower.includes('monaraji2222')
    ) {
      // Allow valid future release tags (e.g. /releases/download/v2.0/file.apk),
      // while repairing any broken, missing-segment, or wrong v1.0 asset URLs.
      const validFutureRelease =
        host === 'github.com' &&
        /^\/monaraji2222\/sahayak-official-site\/releases\/download\/v(?!1\.0\/)[^/]+\/[^/]+\.apk$/i.test(
          parsed.pathname
        );
      if (validFutureRelease) {
        return parsed.toString();
      }
      return DEFAULT_GITHUB_APK_URL;
    }
  } catch {
    // Fallback handled by caller
  }
  return url;
}

export function normalizeApkDownloadUrl(raw: string | undefined | null): {
  url: string;
  convertedFromDrive: boolean;
} {
  const trimmed = cleanRawUrlInput(raw);
  if (!trimmed) return { url: '', convertedFromDrive: false };

  if (trimmed === LOCAL_FALLBACK_APK_PATH) {
    return { url: DEFAULT_GITHUB_APK_URL, convertedFromDrive: false };
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !/\s/.test(trimmed)) {
    return { url: trimmed, convertedFromDrive: false };
  }

  const safe = sanitizeExternalUrl(trimmed);
  if (!safe) return { url: '', convertedFromDrive: false };

  try {
    const parsed = new URL(safe);
    if (parsed.hostname.includes('drive.google.com')) {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (fileMatch && fileMatch[1]) {
        return {
          url: `https://drive.google.com/uc?export=download&id=${fileMatch[1]}`,
          convertedFromDrive: true,
        };
      }
      const idParam = parsed.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
        const directUrl = `https://drive.google.com/uc?export=download&id=${idParam}`;
        return {
          url: directUrl,
          convertedFromDrive: directUrl !== safe,
        };
      }
    }
  } catch {
    // Fallback to validated URL
  }

  return { url: repairStaleSahayakGithubUrl(safe), convertedFromDrive: false };
}

export function resolveApkDownloadUrl(configuredApkUrl: string | undefined | null): string {
  const { url } = normalizeApkDownloadUrl(configuredApkUrl);
  return url || DEFAULT_GITHUB_APK_URL;
}

export function isCrossOriginUrl(url: string): boolean {
  if (!url || (url.startsWith('/') && !url.startsWith('//'))) return false;
  try {
    const parsed = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'https://sahayak.local');
    if (typeof window === 'undefined') return true;
    return parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}

export function triggerDirectApkDownload(
  url: string,
  filename: string = APK_DOWNLOAD_FILENAME
): void {
  const resolved = resolveApkDownloadUrl(url);
  const anchor = document.createElement('a');
  anchor.href = resolved;
  anchor.rel = 'noopener noreferrer';
  if (isCrossOriginUrl(resolved)) {
    anchor.target = '_blank';
  } else {
    anchor.setAttribute('download', filename);
  }
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function loadOwnerSettings(): OwnerSettings {
  const envFirebaseConfig = getEnvFirebaseConfig();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_OWNER_SETTINGS,
        branding: { ...DEFAULT_BRANDING },
        firebaseConfig: envFirebaseConfig,
      };
    }
    const parsed = JSON.parse(raw) as Partial<OwnerSettings>;
    const rawBranding = (parsed.branding || {}) as Partial<BrandingSettings>;

    const rawLoadedApkUrl =
      typeof parsed.apkDownloadUrl === 'string' ? parsed.apkDownloadUrl.trim() : '';
    const loadedApkUrl = resolveApkDownloadUrl(rawLoadedApkUrl);
    const loadedApkSource: OwnerSettings['apkSourceType'] =
      loadedApkUrl === DEFAULT_GITHUB_APK_URL
        ? 'builtin'
        : parsed.apkSourceType === 'firebase-storage' ||
          loadedApkUrl.includes('firebasestorage.googleapis.com')
        ? 'firebase-storage'
        : 'custom-url';

    const rawSavedDbId = (
      parsed.firebaseConfig?.firestoreDatabaseId ||
      parsed.firebaseConfig?.databaseId ||
      ''
    ).trim();
    const savedDatabaseId =
      rawSavedDbId && rawSavedDbId !== '(default)'
        ? rawSavedDbId
        : DEFAULT_FIRESTORE_DATABASE_ID;

    const savedFirebaseConfig: FirebaseConfigInput | null =
      parsed.firebaseConfig &&
      typeof parsed.firebaseConfig.apiKey === 'string' &&
      parsed.firebaseConfig.apiKey.trim() &&
      typeof parsed.firebaseConfig.projectId === 'string' &&
      parsed.firebaseConfig.projectId.trim() &&
      typeof parsed.firebaseConfig.appId === 'string' &&
      parsed.firebaseConfig.appId.trim()
        ? {
            apiKey: parsed.firebaseConfig.apiKey.trim(),
            authDomain:
              parsed.firebaseConfig.authDomain?.trim() ||
              `${parsed.firebaseConfig.projectId.trim()}.firebaseapp.com`,
            projectId: parsed.firebaseConfig.projectId.trim(),
            storageBucket: parsed.firebaseConfig.storageBucket?.trim() || '',
            messagingSenderId: parsed.firebaseConfig.messagingSenderId?.trim() || '',
            appId: parsed.firebaseConfig.appId.trim(),
            databaseId: savedDatabaseId,
            firestoreDatabaseId: savedDatabaseId,
          }
        : null;

    return {
      liveAppUrl: typeof parsed.liveAppUrl === 'string' ? parsed.liveAppUrl : '',
      apkDownloadUrl: loadedApkUrl,
      appVersionLabel:
        typeof parsed.appVersionLabel === 'string' && parsed.appVersionLabel.trim()
          ? parsed.appVersionLabel.trim()
          : DEFAULT_APP_VERSION_LABEL,
      apkFileName: typeof parsed.apkFileName === 'string' ? parsed.apkFileName : undefined,
      apkFileSizeBytes:
        typeof parsed.apkFileSizeBytes === 'number' && parsed.apkFileSizeBytes > 0
          ? parsed.apkFileSizeBytes
          : undefined,
      apkUploadedAt:
        typeof parsed.apkUploadedAt === 'string' ? parsed.apkUploadedAt : undefined,
      apkSourceType: loadedApkSource,
      ownerPin:
        typeof parsed.ownerPin === 'string' && /^\d{6}$/.test(parsed.ownerPin)
          ? parsed.ownerPin
          : '123456',
      branding: {
        customLogoUrl:
          typeof rawBranding.customLogoUrl === 'string' ? rawBranding.customLogoUrl : '',
        primaryAccent:
          typeof rawBranding.primaryAccent === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawBranding.primaryAccent)
            ? rawBranding.primaryAccent
            : DEFAULT_BRANDING.primaryAccent,
        backgroundColor:
          typeof rawBranding.backgroundColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawBranding.backgroundColor)
            ? rawBranding.backgroundColor
            : DEFAULT_BRANDING.backgroundColor,
        cardSurfaceColor:
          typeof rawBranding.cardSurfaceColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(rawBranding.cardSurfaceColor)
            ? rawBranding.cardSurfaceColor
            : DEFAULT_BRANDING.cardSurfaceColor,
        heroHeadline:
          typeof rawBranding.heroHeadline === 'string' &&
          rawBranding.heroHeadline.trim() &&
          rawBranding.heroHeadline.trim() !==
            'Trusted Home Work & Care Across Andaman & Nicobar Islands'
            ? rawBranding.heroHeadline
            : DEFAULT_BRANDING.heroHeadline,
        heroSubtitle:
          typeof rawBranding.heroSubtitle === 'string' &&
          rawBranding.heroSubtitle.trim() &&
          rawBranding.heroSubtitle.trim() !==
            'Verified local maids, builders, technicians, hospital attendants, and free emergency blood support.'
            ? rawBranding.heroSubtitle
            : DEFAULT_BRANDING.heroSubtitle,
      },
      firebaseConfig: savedFirebaseConfig || envFirebaseConfig,
    };
  } catch {
    return {
      ...DEFAULT_OWNER_SETTINGS,
      branding: { ...DEFAULT_BRANDING },
      firebaseConfig: envFirebaseConfig,
    };
  }
}

export function saveOwnerSettings(settings: OwnerSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalWorkers(): WorkerProfile[] {
  try {
    const raw = localStorage.getItem(LOCAL_WORKERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is WorkerProfile =>
          item &&
          typeof item.id === 'string' &&
          typeof item.fullName === 'string'
      )
      .map((item) => {
        const status =
          item.status === 'verified' || item.status === 'pending' || item.status === 'blocked'
            ? item.status
            : item.verified
            ? 'verified'
            : 'pending';
        return {
          ...item,
          workerId: item.workerId || 'PENDING',
          status,
          verified: status === 'verified',
        };
      });
  } catch {
    return [];
  }
}

export function saveLocalWorkers(workers: WorkerProfile[]): void {
  try {
    localStorage.setItem(LOCAL_WORKERS_KEY, JSON.stringify(workers));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalReviews(): CustomerReview[] {
  try {
    const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomerReview =>
        item &&
        typeof item.id === 'string' &&
        typeof item.customerName === 'string' &&
        typeof item.reviewText === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalReviews(reviews: CustomerReview[]): void {
  try {
    localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalBloodDonors(): BloodDonor[] {
  try {
    const raw = localStorage.getItem(LOCAL_BLOOD_DONORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BloodDonor =>
        item &&
        typeof item.id === 'string' &&
        typeof item.fullName === 'string' &&
        typeof item.bloodGroup === 'string' &&
        typeof item.mobile === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalBloodDonors(donors: BloodDonor[]): void {
  try {
    localStorage.setItem(LOCAL_BLOOD_DONORS_KEY, JSON.stringify(donors));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalCategories(): ServiceCategoryMeta[] {
  try {
    const raw = localStorage.getItem(LOCAL_CATEGORIES_KEY);
    if (!raw) return SERVICE_CATEGORIES.map((c) => ({ ...c }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SERVICE_CATEGORIES.map((c) => ({ ...c }));
    }
    return parsed
      .filter(
        (item): item is ServiceCategoryMeta =>
          item && typeof item.id === 'string' && typeof item.name === 'string'
      )
      .map((item, idx) => ({
        ...item,
        active: item.active !== false,
        orderIndex: typeof item.orderIndex === 'number' ? item.orderIndex : idx,
        keywords: Array.isArray(item.keywords) ? item.keywords : [item.name.toLowerCase()],
      }))
      .sort((a, b) => a.orderIndex - b.orderIndex);
  } catch {
    return SERVICE_CATEGORIES.map((c) => ({ ...c }));
  }
}

export function saveLocalCategories(categories: ServiceCategoryMeta[]): void {
  try {
    localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function generateNextSahayakWorkerId(existingWorkers: WorkerProfile[]): string {
  let maxNum = 100;
  for (const w of existingWorkers) {
    const match = w.workerId.match(/SHY-(\d+)/i);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return `SHY-${maxNum + 1}`;
}

export function compressImageFileToDataUrl(
  file: File,
  maxDimension: number = 480,
  quality: number = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function triggerExternalNavigation(url: string): void {
  const safeUrl = sanitizeExternalUrl(url);
  if (!safeUrl) return;
  const anchor = document.createElement('a');
  anchor.href = safeUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
