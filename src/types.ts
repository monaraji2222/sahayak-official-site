export type ServiceIconKey =
  | 'heart-pulse'
  | 'wind'
  | 'home'
  | 'hard-hat'
  | 'hammer'
  | 'heart-handshake'
  | 'baby'
  | 'wrench'
  | 'zap'
  | 'ruler'
  | 'paint-roller'
  | 'truck'
  | 'car'
  | 'shield'
  | 'leaf'
  | 'scissors'
  | 'stethoscope'
  | 'laptop';

export interface ServiceCategoryMeta {
  id: string;
  name: string;
  shortSummary: string;
  keywords: string[];
  iconKey: ServiceIconKey;
  active: boolean;
  orderIndex: number;
}

export type WorkerStatus = 'pending' | 'verified' | 'blocked';

export type KycIdType =
  | 'Aadhaar Card'
  | 'Driving License'
  | 'PAN Card'
  | 'Election Card'
  | 'Island Card';

export interface WorkerProfile {
  id: string;
  workerId: string;
  fullName: string;
  category: string;
  phone?: string;
  experience: string;
  rateAmount: number;
  rateUnit: 'hr' | 'day';
  photoUrl?: string;
  location?: string;
  bio?: string;
  status: WorkerStatus;
  verified: boolean;
  kycIdType?: KycIdType;
  kycFrontUrl?: string;
  kycBackUrl?: string;
  source: 'local' | 'firebase';
}

export interface CustomerReview {
  id: string;
  customerName: string;
  area?: string;
  serviceCategory: string;
  workerId?: string;
  rating: number;
  reviewText: string;
  date: string;
  approved?: boolean;
  pinned?: boolean;
  orderIndex?: number;
  source: 'local' | 'firebase';
}

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';
export type DonorGender = 'Male' | 'Female';

export interface BloodDonor {
  id: string;
  fullName: string;
  bloodGroup: BloodGroup;
  gender: DonorGender;
  mobile: string;
  area: string;
  lastDonationDate: string | null;
  neverDonated: boolean;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
  source: 'local' | 'firebase';
}

export interface BrandingSettings {
  customLogoUrl: string;
  primaryAccent: string;
  backgroundColor: string;
  cardSurfaceColor: string;
  heroHeadline: string;
  heroSubtitle: string;
}

export interface FirebaseConfigInput {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  databaseId?: string;
  firestoreDatabaseId?: string;
}

export interface OwnerSettings {
  liveAppUrl: string;
  apkDownloadUrl: string;
  appVersionLabel: string;
  apkFileName?: string;
  apkFileSizeBytes?: number;
  apkUploadedAt?: string;
  apkSourceType?: 'builtin' | 'firebase-storage' | 'custom-url';
  ownerPin: string;
  branding: BrandingSettings;
  firebaseConfig: FirebaseConfigInput | null;
}

export type FirebaseSyncStatus = 'idle' | 'connecting' | 'connected' | 'error';

export interface DownloadModalContext {
  open: boolean;
  intent: 'download' | 'webapp' | 'book';
  worker?: WorkerProfile | null;
  autoTriggeredUrl?: string | null;
}
