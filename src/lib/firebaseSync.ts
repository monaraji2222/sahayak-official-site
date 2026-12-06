import type { FirebaseApp } from 'firebase/app';
import type { Firestore, Unsubscribe } from 'firebase/firestore';
import {
  BloodDonor,
  BloodGroup,
  BrandingSettings,
  CustomerReview,
  DonorGender,
  FirebaseConfigInput,
  KycIdType,
  OwnerSettings,
  ServiceCategoryMeta,
  ServiceIconKey,
  WorkerProfile,
  WorkerStatus,
} from '../types';
import { DEFAULT_BRANDING, KYC_ID_TYPES } from '../constants/services';
import { BLOOD_GROUPS, normalizeIndianMobile } from './bloodEligibility';

const DYNAMIC_APP_NAME = 'sahayak-owner-sync';

export const WORKERS_COLLECTION = 'sahayak_workers';
export const BLOOD_DONORS_COLLECTION = 'sahayak_blood_donors';
export const REVIEWS_COLLECTION = 'sahayak_reviews';
export const CATEGORIES_COLLECTION = 'sahayak_categories';
export const CONFIG_COLLECTION = 'sahayak_config';
export const CONFIG_DOC_ID = 'master_settings';

export const SAHAYAK_OWNER_NAME = 'Mohan Prakash';
export const SAHAYAK_REGION_NAME = 'Andaman & Nicobar Islands';
export const SAHAYAK_PROJECT_ID = 'sahayak-andaman';
export const SAHAYAK_DEFAULT_DATABASE_ID =
  'ai-studio-android-sahayak-106a242b-1dd2-46c4-917b-233d3e1ccc70';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  projectId: string | null;
}

function reportFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  severity: 'error' | 'warn' = 'error'
): string {
  const message = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: message,
    operationType,
    path,
    projectId: activeApp?.options?.projectId ?? SAHAYAK_PROJECT_ID,
  };
  if (severity === 'warn') {
    console.warn('Firestore Warning:', JSON.stringify(errInfo));
  } else {
    console.error('Firestore Error:', JSON.stringify(errInfo));
  }
  return message;
}

let activeApp: FirebaseApp | null = null;
let activeDb: Firestore | null = null;
let activeDatabaseId: string = SAHAYAK_DEFAULT_DATABASE_ID;
let syncSessionCounter = 0;

export function resolveConfiguredDatabaseId(config?: FirebaseConfigInput | null): string {
  const raw = (config?.firestoreDatabaseId || config?.databaseId || '').trim();
  return raw || SAHAYAK_DEFAULT_DATABASE_ID;
}

function getFirestoreForDatabase(
  firestore: typeof import('firebase/firestore'),
  firebaseApp: FirebaseApp,
  firestoreDatabaseId?: string
): Firestore {
  const trimmed = (firestoreDatabaseId || '').trim() || SAHAYAK_DEFAULT_DATABASE_ID;
  if (trimmed === '(default)') {
    return firestore.getFirestore(firebaseApp);
  }
  return firestore.getFirestore(firebaseApp, trimmed);
}

function formatFirestoreDiagnostic(
  rawMsg: string,
  projectId: string,
  databaseLabel: string
): string {
  const lower = rawMsg.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return `Firestore security rules in "${projectId}" (database: ${databaseLabel}) are blocking access to sahayak_config or sahayak_reviews. Update rules in Firebase Console, then click Retry Sync.`;
  }
  if (
    lower.includes('not-found') ||
    lower.includes('does not exist') ||
    lower.includes('database') && lower.includes('not found')
  ) {
    return `Firestore database "${databaseLabel}" was not found in project "${projectId}". Verify the exact Firestore Database ID in Firebase Console, then click Retry Sync.`;
  }
  if (lower.includes('invalid-api-key') || lower.includes('api-key')) {
    return `Firebase API Key or App ID for "${projectId}" appears invalid. Verify your firebaseConfig credentials below and save again.`;
  }
  if (lower.includes('timed out')) {
    return `Timed out reaching Firestore database "${databaseLabel}" in "${projectId}". Check network access, database ID, and Firestore rules, then click Retry Sync.`;
  }
  return `Unable to reach Firestore database "${databaseLabel}" in "${projectId}" (${rawMsg || 'offline or rules pending'}). Local backup is safely active—click Retry Sync anytime.`;
}

type FirebaseModules = {
  app: typeof import('firebase/app');
  firestore: typeof import('firebase/firestore');
};

let firebaseModulesPromise: Promise<FirebaseModules> | null = null;

function loadFirebaseModules(): Promise<FirebaseModules> {
  if (!firebaseModulesPromise) {
    firebaseModulesPromise = Promise.all([
      import('firebase/app'),
      import('firebase/firestore'),
    ]).then(([app, firestore]) => ({ app, firestore }));
  }
  return firebaseModulesPromise;
}

function extractDateString(value: unknown): string {
  if (!value) return new Date().toISOString().slice(0, 10);
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return new Date(value).toISOString().slice(0, 10);
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString().slice(0, 10);
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'seconds' in value &&
    typeof (value as { seconds: number }).seconds === 'number'
  ) {
    return new Date((value as { seconds: number }).seconds * 1000).toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function extractOptionalDateString(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }
  return extractDateString(value);
}

function mapWorkerDoc(docId: string, data: Record<string, unknown>): WorkerProfile | null {
  const fullName = String(data.fullName ?? data.name ?? data.workerName ?? '').trim();
  if (!fullName) return null;

  const rawStatus = String(data.status ?? data.verificationStatus ?? '').toLowerCase();
  let status: WorkerStatus = 'pending';
  if (rawStatus === 'blocked' || rawStatus === 'suspended' || data.blocked === true) {
    status = 'blocked';
  } else if (
    data.verified === true ||
    data.isVerified === true ||
    data.idVerified === true ||
    rawStatus === 'verified' ||
    rawStatus === 'approved'
  ) {
    status = 'verified';
  }

  const workerId = String(
    data.workerId ?? data.sahayakId ?? data.code ?? (status === 'verified' ? `SHY-${docId.slice(0, 4).toUpperCase()}` : 'PENDING')
  ).trim();

  const category = String(
    data.category ?? data.serviceCategory ?? data.service ?? data.trade ?? 'General Service'
  ).trim();

  const phone = String(data.phone ?? data.mobile ?? data.mobileNumber ?? '').trim();

  const rawExp = data.experience ?? data.yearsExperience ?? data.exp ?? '';
  const experience =
    typeof rawExp === 'number'
      ? `${rawExp} ${rawExp === 1 ? 'year' : 'years'}`
      : String(rawExp || 'Experienced').trim();

  const rawRate = Number(
    data.rateAmount ?? data.rate ?? data.price ?? data.dailyRate ?? data.hourlyRate ?? 0
  );
  const rateAmount = Number.isFinite(rawRate) && rawRate >= 0 ? rawRate : 0;

  const rawUnit = String(data.rateUnit ?? data.unit ?? '').toLowerCase();
  const rateUnit: 'hr' | 'day' =
    rawUnit.includes('hr') || rawUnit.includes('hour') || (data.hourlyRate && !data.dailyRate)
      ? 'hr'
      : 'day';

  const photoUrl = String(
    data.photoUrl ?? data.photo ?? data.avatarUrl ?? data.imageUrl ?? ''
  ).trim();

  const location = String(data.location ?? data.area ?? data.island ?? '').trim();
  const bio = String(data.bio ?? data.about ?? data.description ?? '').trim();

  const rawKycType = String(data.kycIdType ?? data.idType ?? data.kycType ?? '').trim();
  const kycIdType = KYC_ID_TYPES.includes(rawKycType as KycIdType)
    ? (rawKycType as KycIdType)
    : undefined;

  const kycFrontUrl = String(
    data.kycFrontUrl ?? data.idFrontUrl ?? data.frontIdUrl ?? data.aadhaarFront ?? ''
  ).trim();
  const kycBackUrl = String(
    data.kycBackUrl ?? data.idBackUrl ?? data.backIdUrl ?? data.aadhaarBack ?? ''
  ).trim();

  return {
    id: docId,
    workerId,
    fullName,
    category,
    phone: phone || undefined,
    experience,
    rateAmount,
    rateUnit,
    photoUrl: photoUrl || undefined,
    location: location || undefined,
    bio: bio || undefined,
    status,
    verified: status === 'verified',
    kycIdType,
    kycFrontUrl: kycFrontUrl || undefined,
    kycBackUrl: kycBackUrl || undefined,
    source: 'firebase',
  };
}

function mapReviewDoc(docId: string, data: Record<string, unknown>): CustomerReview | null {
  const customerName = String(
    data.customerName ?? data.name ?? data.authorName ?? data.userName ?? ''
  ).trim();
  const reviewText = String(
    data.reviewText ?? data.comment ?? data.text ?? data.feedback ?? data.message ?? ''
  ).trim();
  if (!customerName || !reviewText) return null;

  const rawRating = Number(data.rating ?? data.stars ?? 5);
  const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(1, Math.round(rawRating))) : 5;

  const area = String(
    data.area ?? data.locality ?? data.location ?? data.island ?? ''
  ).trim() || undefined;

  const serviceCategory = String(
    data.serviceCategory ?? data.category ?? data.service ?? 'Sahayak App'
  ).trim();

  const workerId = String(data.workerId ?? data.sahayakId ?? '').trim() || undefined;
  const date = extractDateString(data.date ?? data.createdAt ?? data.timestamp);
  const approved =
    typeof data.approved === 'boolean'
      ? data.approved
      : typeof data.isApproved === 'boolean'
      ? data.isApproved
      : true;
  const pinned = data.pinned === true || data.isPinned === true;
  const orderIndex = typeof data.orderIndex === 'number' ? data.orderIndex : undefined;

  return {
    id: docId,
    customerName,
    area,
    serviceCategory,
    workerId,
    rating,
    reviewText,
    date,
    approved,
    pinned,
    orderIndex,
    source: 'firebase',
  };
}

function mapBloodDonorDoc(docId: string, data: Record<string, unknown>): BloodDonor | null {
  const fullName = String(data.fullName ?? data.name ?? data.donorName ?? '').trim();
  const mobile = normalizeIndianMobile(
    String(data.mobile ?? data.phone ?? data.mobileNumber ?? data.whatsapp ?? '')
  );
  if (!fullName || mobile.length < 10) return null;

  const rawGroup = String(data.bloodGroup ?? data.blood_group ?? data.group ?? '')
    .trim()
    .toUpperCase() as BloodGroup;
  const bloodGroup: BloodGroup = BLOOD_GROUPS.includes(rawGroup) ? rawGroup : 'O+';

  const rawGender = String(data.gender ?? 'Male').trim().toLowerCase();
  const gender: DonorGender = rawGender === 'female' ? 'Female' : 'Male';

  const area = String(
    data.area ?? data.locality ?? data.location ?? data.island ?? 'Sri Vijaya Puram'
  ).trim();

  const lastDonationDate = extractOptionalDateString(
    data.lastDonationDate ?? data.lastDonatedDate ?? data.last_donation_date
  );
  const neverDonated =
    data.neverDonated === true ||
    data.firstTimeDonor === true ||
    !lastDonationDate;

  const isAvailable =
    data.isAvailable !== undefined
      ? Boolean(data.isAvailable)
      : data.available !== undefined
      ? Boolean(data.available)
      : true;

  return {
    id: docId,
    fullName,
    bloodGroup,
    gender,
    mobile,
    area,
    lastDonationDate: neverDonated ? null : lastDonationDate,
    neverDonated,
    isAvailable,
    createdAt: extractOptionalDateString(data.createdAt) || undefined,
    updatedAt: extractOptionalDateString(data.updatedAt) || undefined,
    source: 'firebase',
  };
}

function mapCategoryDoc(
  docId: string,
  data: Record<string, unknown>,
  fallbackIndex: number
): ServiceCategoryMeta | null {
  const name = String(data.name ?? data.title ?? '').trim();
  if (!name) return null;

  return {
    id: docId,
    name,
    shortSummary: String(data.shortSummary ?? data.description ?? '').trim(),
    keywords: Array.isArray(data.keywords)
      ? data.keywords.map((k) => String(k))
      : [name.toLowerCase()],
    iconKey: (String(data.iconKey ?? 'wrench') as ServiceIconKey) || 'wrench',
    active: data.active !== false,
    orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : fallbackIndex,
  };
}

export async function disconnectFirebaseSync(): Promise<void> {
  if (!firebaseModulesPromise && !activeApp && !activeDb) {
    return;
  }
  try {
    const { app } = await loadFirebaseModules();
    const existing = app.getApps().find((a) => a.name === DYNAMIC_APP_NAME);
    if (existing) {
      await app.deleteApp(existing);
    }
  } catch {
    // Ignore cleanup errors
  }
  activeApp = null;
  activeDb = null;
  activeDatabaseId = SAHAYAK_DEFAULT_DATABASE_ID;
}

export interface FirebaseSubscriptionCallbacks {
  onWorkers?: (workers: WorkerProfile[]) => void;
  onReviews: (reviews: CustomerReview[]) => void;
  onBloodDonors?: (donors: BloodDonor[]) => void;
  onCategories?: (categories: ServiceCategoryMeta[]) => void;
  onCloudConfig: (
    config: Partial<
      Pick<
        OwnerSettings,
        | 'liveAppUrl'
        | 'apkDownloadUrl'
        | 'appVersionLabel'
        | 'apkFileName'
        | 'apkFileSizeBytes'
        | 'apkUploadedAt'
        | 'apkSourceType'
        | 'ownerPin'
      >
    > & {
      branding?: Partial<BrandingSettings>;
    }
  ) => void;
  onStatus: (status: 'connecting' | 'connected' | 'error', message?: string) => void;
}

export async function startFirebaseSync(
  config: FirebaseConfigInput,
  callbacks: FirebaseSubscriptionCallbacks
): Promise<() => void> {
  const sessionId = ++syncSessionCounter;
  let disposed = false;

  callbacks.onStatus('connecting');
  await disconnectFirebaseSync();

  if (disposed || sessionId !== syncSessionCounter) {
    return () => {};
  }

  const unsubscribers: Unsubscribe[] = [];

  try {
    const { app, firestore } = await loadFirebaseModules();

    if (disposed || sessionId !== syncSessionCounter) {
      return () => {};
    }

    const projectId = config.projectId.trim() || SAHAYAK_PROJECT_ID;
    activeApp = app.initializeApp(
      {
        apiKey: config.apiKey.trim(),
        authDomain: config.authDomain.trim() || `${projectId}.firebaseapp.com`,
        projectId,
        storageBucket: config.storageBucket.trim() || `${projectId}.firebasestorage.app`,
        messagingSenderId: config.messagingSenderId.trim() || undefined,
        appId: config.appId.trim(),
      },
      DYNAMIC_APP_NAME
    );

    const firestoreDatabaseId = resolveConfiguredDatabaseId(config);
    const databaseLabel = firestoreDatabaseId;
    activeDb = getFirestoreForDatabase(firestore, activeApp, firestoreDatabaseId);
    activeDatabaseId = databaseLabel;

    let settled = false;
    const markConnected = () => {
      if (!disposed && sessionId === syncSessionCounter) {
        settled = true;
        callbacks.onStatus('connected');
      }
    };
    const markOfflineOrBlocked = (friendlyMessage: string) => {
      if (!disposed && sessionId === syncSessionCounter && !settled) {
        settled = true;
        callbacks.onStatus('error', friendlyMessage);
      }
    };

    // Timeout guard so "Checking sahayak-andaman..." never gets stuck
    const timeoutId = window.setTimeout(() => {
      markOfflineOrBlocked(
        formatFirestoreDiagnostic('timed out', projectId, databaseLabel)
      );
    }, 7500);

    // Lightweight server read verification on sahayak_config & sahayak_reviews
    void Promise.all([
      firestore.getDocFromServer(firestore.doc(activeDb, CONFIG_COLLECTION, CONFIG_DOC_ID)),
      firestore.getDocsFromServer(
        firestore.query(firestore.collection(activeDb, REVIEWS_COLLECTION), firestore.limit(1))
      ),
    ])
      .then(() => {
        window.clearTimeout(timeoutId);
        markConnected();
      })
      .catch((connErr: unknown) => {
        window.clearTimeout(timeoutId);
        if (disposed || sessionId !== syncSessionCounter) return;
        const rawMsg = reportFirestoreError(
          connErr,
          OperationType.GET,
          `${CONFIG_COLLECTION}/${CONFIG_DOC_ID}`,
          'warn'
        );
        markOfflineOrBlocked(
          formatFirestoreDiagnostic(rawMsg, projectId, databaseLabel)
        );
      });

    const markReady = () => {
      window.clearTimeout(timeoutId);
      markConnected();
    };

    if (callbacks.onWorkers) {
      const onWorkers = callbacks.onWorkers;
      const unsubWorkers = firestore.onSnapshot(
        firestore.query(firestore.collection(activeDb, WORKERS_COLLECTION), firestore.limit(250)),
        (snapshot) => {
          if (disposed || sessionId !== syncSessionCounter) return;
          const list: WorkerProfile[] = [];
          snapshot.forEach((snap) => {
            const mapped = mapWorkerDoc(snap.id, snap.data() as Record<string, unknown>);
            if (mapped) list.push(mapped);
          });
          onWorkers(list);
          if (!snapshot.metadata.fromCache || list.length > 0) {
            markReady();
          }
        },
        (err) => {
          if (disposed || sessionId !== syncSessionCounter) return;
          reportFirestoreError(err, OperationType.LIST, WORKERS_COLLECTION, 'warn');
        }
      );
      unsubscribers.push(unsubWorkers);
    }

    const unsubReviews = firestore.onSnapshot(
      firestore.query(firestore.collection(activeDb, REVIEWS_COLLECTION), firestore.limit(250)),
      (snapshot) => {
        if (disposed || sessionId !== syncSessionCounter) return;
        const list: CustomerReview[] = [];
        snapshot.forEach((snap) => {
          const mapped = mapReviewDoc(snap.id, snap.data() as Record<string, unknown>);
          if (mapped) list.push(mapped);
        });
        callbacks.onReviews(list);
        if (!snapshot.metadata.fromCache || list.length > 0) {
          markReady();
        }
      },
      (err) => {
        if (disposed || sessionId !== syncSessionCounter) return;
        const rawMsg = reportFirestoreError(err, OperationType.LIST, REVIEWS_COLLECTION, 'warn');
        callbacks.onStatus(
          'error',
          rawMsg.includes('permission')
            ? `Firestore rules for "${projectId}" are blocking sahayak_reviews. Local backup is active until rules are updated in Firebase Console.`
            : `Local backup is active while waiting to reach sahayak_reviews in "${projectId}".`
        );
      }
    );
    unsubscribers.push(unsubReviews);

    if (callbacks.onBloodDonors) {
      const onBloodDonors = callbacks.onBloodDonors;
      const unsubDonors = firestore.onSnapshot(
        firestore.query(
          firestore.collection(activeDb, BLOOD_DONORS_COLLECTION),
          firestore.limit(250)
        ),
        (snapshot) => {
          if (disposed || sessionId !== syncSessionCounter) return;
          const list: BloodDonor[] = [];
          snapshot.forEach((snap) => {
            const mapped = mapBloodDonorDoc(snap.id, snap.data() as Record<string, unknown>);
            if (mapped) list.push(mapped);
          });
          onBloodDonors(list);
          if (!snapshot.metadata.fromCache || list.length > 0) {
            markReady();
          }
        },
        (err) => {
          if (disposed || sessionId !== syncSessionCounter) return;
          reportFirestoreError(err, OperationType.LIST, BLOOD_DONORS_COLLECTION, 'warn');
        }
      );
      unsubscribers.push(unsubDonors);
    }

    if (callbacks.onCategories) {
      const onCategories = callbacks.onCategories;
      const unsubCategories = firestore.onSnapshot(
        firestore.query(
          firestore.collection(activeDb, CATEGORIES_COLLECTION),
          firestore.limit(100)
        ),
        (snapshot) => {
          if (disposed || sessionId !== syncSessionCounter) return;
          const list: ServiceCategoryMeta[] = [];
          let idx = 0;
          snapshot.forEach((snap) => {
            const mapped = mapCategoryDoc(snap.id, snap.data() as Record<string, unknown>, idx++);
            if (mapped) list.push(mapped);
          });
          if (list.length > 0) {
            onCategories(list.sort((a, b) => a.orderIndex - b.orderIndex));
          }
          if (!snapshot.metadata.fromCache || list.length > 0) {
            markReady();
          }
        },
        (err) => {
          if (disposed || sessionId !== syncSessionCounter) return;
          reportFirestoreError(err, OperationType.LIST, CATEGORIES_COLLECTION, 'warn');
        }
      );
      unsubscribers.push(unsubCategories);
    }

    const unsubConfig = firestore.onSnapshot(
      firestore.doc(activeDb, CONFIG_COLLECTION, CONFIG_DOC_ID),
      (snap) => {
        if (disposed || sessionId !== syncSessionCounter) return;
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          callbacks.onCloudConfig({
            liveAppUrl: typeof data.liveAppUrl === 'string' ? data.liveAppUrl : undefined,
            apkDownloadUrl:
              typeof data.apkDownloadUrl === 'string' ? data.apkDownloadUrl : undefined,
            appVersionLabel:
              typeof data.appVersionLabel === 'string' ? data.appVersionLabel : undefined,
            apkFileName:
              typeof data.apkFileName === 'string' ? data.apkFileName : undefined,
            apkFileSizeBytes:
              typeof data.apkFileSizeBytes === 'number' ? data.apkFileSizeBytes : undefined,
            apkUploadedAt:
              typeof data.apkUploadedAt === 'string' ? data.apkUploadedAt : undefined,
            apkSourceType:
              data.apkSourceType === 'builtin' ||
              data.apkSourceType === 'firebase-storage' ||
              data.apkSourceType === 'custom-url'
                ? data.apkSourceType
                : undefined,
            ownerPin:
              typeof data.ownerPin === 'string' && /^\d{6}$/.test(data.ownerPin)
                ? data.ownerPin
                : undefined,
            branding:
              data.branding && typeof data.branding === 'object'
                ? (data.branding as Partial<BrandingSettings>)
                : undefined,
          });
        }
        if (!snap.metadata.fromCache || snap.exists()) {
          markReady();
        }
      },
      (err) => {
        if (disposed || sessionId !== syncSessionCounter) return;
        const rawMsg = reportFirestoreError(
          err,
          OperationType.GET,
          `${CONFIG_COLLECTION}/${CONFIG_DOC_ID}`,
          'warn'
        );
        callbacks.onStatus(
          'error',
          rawMsg.includes('permission')
            ? `Firestore rules for "${projectId}" need read/write access on sahayak_config. Local backup is active right now.`
            : `Local backup is active while connecting to sahayak_config in "${projectId}".`
        );
      }
    );
    unsubscribers.push(unsubConfig);

    return () => {
      disposed = true;
      window.clearTimeout(timeoutId);
      unsubscribers.forEach((fn) => fn());
    };
  } catch (err) {
    if (disposed || sessionId !== syncSessionCounter) {
      return () => {};
    }
    const msg = reportFirestoreError(err, OperationType.GET, CONFIG_COLLECTION, 'warn');
    callbacks.onStatus('error', msg || 'Invalid Firebase configuration.');
    return () => {};
  }
}

export const APK_STORAGE_PATH = 'sahayak-releases/sahayak.apk';

export async function uploadApkToFirebaseStorage(
  file: File,
  config: FirebaseConfigInput,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!config.apiKey.trim() || !config.projectId.trim() || !config.storageBucket.trim()) {
    throw new Error('Firebase Storage Bucket is not configured.');
  }

  const [{ app }, storage] = await Promise.all([
    loadFirebaseModules(),
    import('firebase/storage'),
  ]);

  let targetApp = activeApp;
  if (!targetApp) {
    const existing = app.getApps().find((a) => a.name === DYNAMIC_APP_NAME);
    targetApp =
      existing ||
      app.initializeApp(
        {
          apiKey: config.apiKey.trim(),
          authDomain: config.authDomain.trim() || `${config.projectId.trim()}.firebaseapp.com`,
          projectId: config.projectId.trim(),
          storageBucket: config.storageBucket.trim(),
          messagingSenderId: config.messagingSenderId.trim() || undefined,
          appId: config.appId.trim(),
        },
        DYNAMIC_APP_NAME
      );
  }

  const firebaseStorage = storage.getStorage(targetApp, config.storageBucket.trim());
  const apkRef = storage.ref(firebaseStorage, APK_STORAGE_PATH);

  const uploadTask = storage.uploadBytesResumable(apkRef, file, {
    contentType: 'application/vnd.android.package-archive',
    contentDisposition: 'attachment; filename="Sahayak-Andaman.apk"',
    cacheControl: 'public, max-age=300',
  });

  return new Promise<string>((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const pct = Math.min(
            100,
            Math.max(0, Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100))
          );
          onProgress(pct);
        }
      },
      (err) => {
        reject(
          new Error(
            err.message ||
              'Firebase Storage upload failed. Verify your Storage Bucket and Firebase Storage rules.'
          )
        );
      },
      async () => {
        try {
          if (onProgress) onProgress(100);
          const downloadUrl = await storage.getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadUrl);
        } catch (err) {
          reject(
            err instanceof Error
              ? err
              : new Error('Uploaded APK, but failed to retrieve direct download URL.')
          );
        }
      }
    );
  });
}

export async function pushConfigToFirebase(settings: OwnerSettings): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.setDoc(
      firestore.doc(activeDb, CONFIG_COLLECTION, CONFIG_DOC_ID),
      {
        ownerName: SAHAYAK_OWNER_NAME,
        regionName: SAHAYAK_REGION_NAME,
        liveAppUrl: settings.liveAppUrl,
        apkDownloadUrl: settings.apkDownloadUrl,
        appVersionLabel: settings.appVersionLabel || '',
        apkFileName: settings.apkFileName || '',
        apkFileSizeBytes: settings.apkFileSizeBytes || 0,
        apkUploadedAt: settings.apkUploadedAt || '',
        apkSourceType: settings.apkSourceType || 'builtin',
        ownerPin: settings.ownerPin,
        branding: settings.branding || DEFAULT_BRANDING,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.WRITE, `${CONFIG_COLLECTION}/${CONFIG_DOC_ID}`, 'warn');
    return false;
  }
}

export async function verifyAndSyncConfigToFirebase(
  settings: OwnerSettings
): Promise<{ synced: boolean; error?: string }> {
  const cfg = settings.firebaseConfig;
  if (!cfg || !cfg.apiKey.trim() || !cfg.projectId.trim() || !cfg.appId.trim()) {
    return {
      synced: false,
      error: 'Firebase Web Config is not configured yet.',
    };
  }

  const projectId = cfg.projectId.trim() || SAHAYAK_PROJECT_ID;
  const firestoreDatabaseId = resolveConfiguredDatabaseId(cfg);
  const databaseLabel = firestoreDatabaseId;

  try {
    const { app, firestore } = await loadFirebaseModules();

    let targetDb = activeDb;
    let tempApp: FirebaseApp | null = null;
    const activeProjectAndDbMatch =
      activeApp?.options?.projectId === projectId &&
      activeApp?.options?.apiKey === cfg.apiKey.trim() &&
      activeApp?.options?.appId === cfg.appId.trim() &&
      activeDatabaseId === databaseLabel;

    if (!targetDb || !activeProjectAndDbMatch) {
      const verifyAppName = `sahayak-verify-${Date.now()}`;
      tempApp = app.initializeApp(
        {
          apiKey: cfg.apiKey.trim(),
          authDomain: cfg.authDomain.trim() || `${projectId}.firebaseapp.com`,
          projectId,
          storageBucket: cfg.storageBucket.trim() || `${projectId}.firebasestorage.app`,
          messagingSenderId: cfg.messagingSenderId.trim() || undefined,
          appId: cfg.appId.trim(),
        },
        verifyAppName
      );
      targetDb = getFirestoreForDatabase(firestore, tempApp, firestoreDatabaseId);
    }

    const writeAndReadPromise = (async () => {
      await firestore.setDoc(
        firestore.doc(targetDb, CONFIG_COLLECTION, CONFIG_DOC_ID),
        {
          ownerName: SAHAYAK_OWNER_NAME,
          regionName: SAHAYAK_REGION_NAME,
          liveAppUrl: settings.liveAppUrl,
          apkDownloadUrl: settings.apkDownloadUrl,
          appVersionLabel: settings.appVersionLabel || '',
          apkFileName: settings.apkFileName || '',
          apkFileSizeBytes: settings.apkFileSizeBytes || 0,
          apkUploadedAt: settings.apkUploadedAt || '',
          apkSourceType: settings.apkSourceType || 'builtin',
          ownerPin: settings.ownerPin,
          branding: settings.branding || DEFAULT_BRANDING,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      await Promise.all([
        firestore.getDocFromServer(
          firestore.doc(targetDb, CONFIG_COLLECTION, CONFIG_DOC_ID)
        ),
        firestore.getDocsFromServer(
          firestore.query(firestore.collection(targetDb, REVIEWS_COLLECTION), firestore.limit(1))
        ),
      ]);
    })();

    let timeoutHandle: number | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutHandle = window.setTimeout(
        () => reject(new Error('timed out')),
        7500
      );
    });

    try {
      await Promise.race([writeAndReadPromise, timeoutPromise]);
    } finally {
      if (timeoutHandle !== undefined) {
        window.clearTimeout(timeoutHandle);
      }
      if (tempApp) {
        await app.deleteApp(tempApp).catch(() => {});
      }
    }
    return { synced: true };
  } catch (err) {
    const rawMsg = reportFirestoreError(
      err,
      OperationType.WRITE,
      `${CONFIG_COLLECTION}/${CONFIG_DOC_ID}`,
      'warn'
    );
    return {
      synced: false,
      error: formatFirestoreDiagnostic(rawMsg, projectId, databaseLabel),
    };
  }
}

export async function pushWorkerToFirebase(
  worker: Omit<WorkerProfile, 'id' | 'source'>
): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.addDoc(firestore.collection(activeDb, WORKERS_COLLECTION), {
      workerId: worker.workerId,
      fullName: worker.fullName,
      category: worker.category,
      phone: worker.phone || '',
      experience: worker.experience,
      rateAmount: worker.rateAmount,
      rateUnit: worker.rateUnit,
      photoUrl: worker.photoUrl || '',
      location: worker.location || '',
      bio: worker.bio || '',
      status: worker.status,
      verified: worker.status === 'verified',
      kycIdType: worker.kycIdType || 'Aadhaar Card',
      kycFrontUrl: worker.kycFrontUrl || '',
      kycBackUrl: worker.kycBackUrl || '',
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.CREATE, WORKERS_COLLECTION);
    return false;
  }
}

export async function updateWorkerInFirebase(
  docId: string,
  updates: Partial<Omit<WorkerProfile, 'id' | 'source'>>
): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.updateDoc(firestore.doc(activeDb, WORKERS_COLLECTION, docId), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.UPDATE, `${WORKERS_COLLECTION}/${docId}`);
    return false;
  }
}

export async function deleteWorkerFromFirebase(docId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, WORKERS_COLLECTION, docId));
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.DELETE, `${WORKERS_COLLECTION}/${docId}`);
    return false;
  }
}

export async function pushReviewToFirebase(
  review: Omit<CustomerReview, 'id' | 'source'>
): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.addDoc(firestore.collection(activeDb, REVIEWS_COLLECTION), {
      customerName: review.customerName,
      area: review.area || 'Sri Vijaya Puram',
      serviceCategory: review.serviceCategory || 'Sahayak App',
      workerId: review.workerId || '',
      rating: review.rating,
      reviewText: review.reviewText,
      date: review.date,
      approved: review.approved !== false,
      pinned: Boolean(review.pinned),
      orderIndex: typeof review.orderIndex === 'number' ? review.orderIndex : 0,
      regionName: SAHAYAK_REGION_NAME,
    });
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.CREATE, REVIEWS_COLLECTION, 'warn');
    return false;
  }
}

export async function updateReviewInFirebase(
  docId: string,
  updates: Partial<Omit<CustomerReview, 'id' | 'source'>>
): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.updateDoc(firestore.doc(activeDb, REVIEWS_COLLECTION, docId), updates);
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.UPDATE, `${REVIEWS_COLLECTION}/${docId}`);
    return false;
  }
}

export async function deleteReviewFromFirebase(docId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, REVIEWS_COLLECTION, docId));
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.DELETE, `${REVIEWS_COLLECTION}/${docId}`);
    return false;
  }
}

export async function pushBloodDonorToFirebase(
  donor: Omit<BloodDonor, 'id' | 'source'>
): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.addDoc(firestore.collection(activeDb, BLOOD_DONORS_COLLECTION), {
      fullName: donor.fullName,
      bloodGroup: donor.bloodGroup,
      gender: donor.gender,
      mobile: normalizeIndianMobile(donor.mobile),
      area: donor.area,
      lastDonationDate: donor.neverDonated ? null : donor.lastDonationDate,
      neverDonated: donor.neverDonated,
      isAvailable: donor.isAvailable,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.CREATE, BLOOD_DONORS_COLLECTION);
    return false;
  }
}

export async function updateBloodDonorInFirebase(
  docId: string,
  updates: Partial<Omit<BloodDonor, 'id' | 'source'>>
): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.updateDoc(firestore.doc(activeDb, BLOOD_DONORS_COLLECTION, docId), {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.UPDATE, `${BLOOD_DONORS_COLLECTION}/${docId}`);
    return false;
  }
}

export async function deleteBloodDonorFromFirebase(docId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, BLOOD_DONORS_COLLECTION, docId));
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.DELETE, `${BLOOD_DONORS_COLLECTION}/${docId}`);
    return false;
  }
}

export async function syncCategoriesToFirebase(
  categories: ServiceCategoryMeta[]
): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    const db = activeDb;
    await Promise.all(
      categories.map((cat, idx) =>
        firestore.setDoc(firestore.doc(db, CATEGORIES_COLLECTION, cat.id), {
          name: cat.name,
          shortSummary: cat.shortSummary,
          keywords: cat.keywords,
          iconKey: cat.iconKey,
          active: cat.active,
          orderIndex: idx,
        })
      )
    );
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.WRITE, CATEGORIES_COLLECTION);
    return false;
  }
}

export async function deleteCategoryFromFirebase(catId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, CATEGORIES_COLLECTION, catId));
    return true;
  } catch (err) {
    reportFirestoreError(err, OperationType.DELETE, `${CATEGORIES_COLLECTION}/${catId}`);
    return false;
  }
}

export function parseFirebaseConfigSnippet(raw: string): Partial<FirebaseConfigInput> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    if (obj && typeof obj === 'object') {
      const dbId =
        typeof obj.firestoreDatabaseId === 'string'
          ? obj.firestoreDatabaseId
          : typeof obj.databaseId === 'string'
          ? obj.databaseId
          : '';
      return {
        apiKey: typeof obj.apiKey === 'string' ? obj.apiKey : '',
        authDomain: typeof obj.authDomain === 'string' ? obj.authDomain : '',
        projectId: typeof obj.projectId === 'string' ? obj.projectId : '',
        storageBucket: typeof obj.storageBucket === 'string' ? obj.storageBucket : '',
        messagingSenderId: typeof obj.messagingSenderId === 'string' ? obj.messagingSenderId : '',
        appId: typeof obj.appId === 'string' ? obj.appId : '',
        databaseId: dbId,
        firestoreDatabaseId: dbId,
      };
    }
  } catch {
    // Fall through to JS object literal regex extraction
  }

  const extractField = (key: string): string => {
    const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`);
    const match = trimmed.match(regex);
    return match ? match[1] : '';
  };

  const apiKey = extractField('apiKey');
  const projectId = extractField('projectId');
  const appId = extractField('appId');
  if (!apiKey && !projectId && !appId) return null;

  const extractedDbId = extractField('firestoreDatabaseId') || extractField('databaseId');
  return {
    apiKey,
    authDomain: extractField('authDomain'),
    projectId,
    storageBucket: extractField('storageBucket'),
    messagingSenderId: extractField('messagingSenderId'),
    appId,
    databaseId: extractedDbId,
    firestoreDatabaseId: extractedDbId,
  };
}
