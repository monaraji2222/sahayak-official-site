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

let activeApp: FirebaseApp | null = null;
let activeDb: Firestore | null = null;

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

  const serviceCategory = String(
    data.serviceCategory ?? data.category ?? data.service ?? 'Home Service'
  ).trim();

  const workerId = String(data.workerId ?? data.sahayakId ?? '').trim() || undefined;
  const date = extractDateString(data.date ?? data.createdAt ?? data.timestamp);
  const pinned = data.pinned === true || data.isPinned === true;
  const orderIndex = typeof data.orderIndex === 'number' ? data.orderIndex : undefined;

  return {
    id: docId,
    customerName,
    serviceCategory,
    workerId,
    rating,
    reviewText,
    date,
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
}

export interface FirebaseSubscriptionCallbacks {
  onWorkers: (workers: WorkerProfile[]) => void;
  onReviews: (reviews: CustomerReview[]) => void;
  onBloodDonors: (donors: BloodDonor[]) => void;
  onCategories: (categories: ServiceCategoryMeta[]) => void;
  onCloudConfig: (
    config: Partial<
      Pick<
        OwnerSettings,
        | 'liveAppUrl'
        | 'apkDownloadUrl'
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
  callbacks.onStatus('connecting');
  await disconnectFirebaseSync();

  const unsubscribers: Unsubscribe[] = [];

  try {
    const { app, firestore } = await loadFirebaseModules();

    activeApp = app.initializeApp(
      {
        apiKey: config.apiKey.trim(),
        authDomain: config.authDomain.trim(),
        projectId: config.projectId.trim(),
        storageBucket: config.storageBucket.trim() || undefined,
        messagingSenderId: config.messagingSenderId.trim() || undefined,
        appId: config.appId.trim(),
      },
      DYNAMIC_APP_NAME
    );

    activeDb = firestore.getFirestore(activeApp);

    let anyReady = false;
    const markReady = () => {
      if (!anyReady) {
        anyReady = true;
        callbacks.onStatus('connected');
      }
    };

    const unsubWorkers = firestore.onSnapshot(
      firestore.collection(activeDb, WORKERS_COLLECTION),
      (snapshot) => {
        const list: WorkerProfile[] = [];
        snapshot.forEach((snap) => {
          const mapped = mapWorkerDoc(snap.id, snap.data() as Record<string, unknown>);
          if (mapped) list.push(mapped);
        });
        callbacks.onWorkers(list);
        markReady();
      },
      (err) => {
        callbacks.onStatus(
          'error',
          err.message || `Unable to sync ${WORKERS_COLLECTION} from Firestore.`
        );
      }
    );

    const unsubReviews = firestore.onSnapshot(
      firestore.collection(activeDb, REVIEWS_COLLECTION),
      (snapshot) => {
        const list: CustomerReview[] = [];
        snapshot.forEach((snap) => {
          const mapped = mapReviewDoc(snap.id, snap.data() as Record<string, unknown>);
          if (mapped) list.push(mapped);
        });
        callbacks.onReviews(list);
        markReady();
      },
      () => {
        // Non-fatal if rules restrict single collection
      }
    );

    const unsubDonors = firestore.onSnapshot(
      firestore.collection(activeDb, BLOOD_DONORS_COLLECTION),
      (snapshot) => {
        const list: BloodDonor[] = [];
        snapshot.forEach((snap) => {
          const mapped = mapBloodDonorDoc(snap.id, snap.data() as Record<string, unknown>);
          if (mapped) list.push(mapped);
        });
        callbacks.onBloodDonors(list);
        markReady();
      },
      () => {}
    );

    const unsubCategories = firestore.onSnapshot(
      firestore.collection(activeDb, CATEGORIES_COLLECTION),
      (snapshot) => {
        const list: ServiceCategoryMeta[] = [];
        let idx = 0;
        snapshot.forEach((snap) => {
          const mapped = mapCategoryDoc(snap.id, snap.data() as Record<string, unknown>, idx++);
          if (mapped) list.push(mapped);
        });
        if (list.length > 0) {
          callbacks.onCategories(list.sort((a, b) => a.orderIndex - b.orderIndex));
        }
        markReady();
      },
      () => {}
    );

    const unsubConfig = firestore.onSnapshot(
      firestore.doc(activeDb, CONFIG_COLLECTION, CONFIG_DOC_ID),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          callbacks.onCloudConfig({
            liveAppUrl: typeof data.liveAppUrl === 'string' ? data.liveAppUrl : undefined,
            apkDownloadUrl:
              typeof data.apkDownloadUrl === 'string' ? data.apkDownloadUrl : undefined,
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
        markReady();
      },
      () => {}
    );

    unsubscribers.push(unsubWorkers, unsubReviews, unsubDonors, unsubCategories, unsubConfig);

    return () => {
      unsubscribers.forEach((fn) => fn());
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid Firebase configuration.';
    callbacks.onStatus('error', msg);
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
        liveAppUrl: settings.liveAppUrl,
        apkDownloadUrl: settings.apkDownloadUrl,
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
  } catch {
    return false;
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
  } catch {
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
  } catch {
    return false;
  }
}

export async function deleteWorkerFromFirebase(docId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, WORKERS_COLLECTION, docId));
    return true;
  } catch {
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
      serviceCategory: review.serviceCategory,
      workerId: review.workerId || '',
      rating: review.rating,
      reviewText: review.reviewText,
      date: review.date,
      pinned: Boolean(review.pinned),
      orderIndex: typeof review.orderIndex === 'number' ? review.orderIndex : 0,
    });
    return true;
  } catch {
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
  } catch {
    return false;
  }
}

export async function deleteReviewFromFirebase(docId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, REVIEWS_COLLECTION, docId));
    return true;
  } catch {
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
  } catch {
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
  } catch {
    return false;
  }
}

export async function deleteBloodDonorFromFirebase(docId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, BLOOD_DONORS_COLLECTION, docId));
    return true;
  } catch {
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
  } catch {
    return false;
  }
}

export async function deleteCategoryFromFirebase(catId: string): Promise<boolean> {
  if (!activeDb) return false;
  try {
    const { firestore } = await loadFirebaseModules();
    await firestore.deleteDoc(firestore.doc(activeDb, CATEGORIES_COLLECTION, catId));
    return true;
  } catch {
    return false;
  }
}

export function parseFirebaseConfigSnippet(raw: string): Partial<FirebaseConfigInput> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    if (obj && typeof obj === 'object') {
      return {
        apiKey: typeof obj.apiKey === 'string' ? obj.apiKey : '',
        authDomain: typeof obj.authDomain === 'string' ? obj.authDomain : '',
        projectId: typeof obj.projectId === 'string' ? obj.projectId : '',
        storageBucket: typeof obj.storageBucket === 'string' ? obj.storageBucket : '',
        messagingSenderId: typeof obj.messagingSenderId === 'string' ? obj.messagingSenderId : '',
        appId: typeof obj.appId === 'string' ? obj.appId : '',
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

  return {
    apiKey,
    authDomain: extractField('authDomain'),
    projectId,
    storageBucket: extractField('storageBucket'),
    messagingSenderId: extractField('messagingSenderId'),
    appId,
  };
}
