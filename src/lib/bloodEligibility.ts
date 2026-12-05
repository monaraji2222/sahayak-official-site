import { BloodDonor, BloodGroup } from '../types';

export const BLOOD_GROUPS: BloodGroup[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'O+',
  'O-',
  'AB+',
  'AB-',
];

export const ANDAMAN_LOCALITIES: string[] = [
  'Sri Vijaya Puram',
  'Haddo',
  'Aberdeen',
  'Garacharma',
  'Bathubasti',
  'Bambooflat',
  'Junglighat',
  'Phoenix Bay',
  'Delanipur',
  'Wimberlygunj',
  'Ferrargunj',
  'Swaraj Dweep',
  'Shaheed Dweep',
  'Rangat',
  'Mayabunder',
  'Diglipur',
  'Little Andaman (Hut Bay)',
  'Car Nicobar',
  'Campbell Bay',
];

export type DonorLiveStatus = 'available' | 'in_recovery' | 'unavailable';

export interface DonorEligibilityInfo {
  status: DonorLiveStatus;
  cooldownDays: number;
  nextEligibleDate: Date | null;
  nextEligibleFormatted: string | null;
  lastDonatedFormatted: string;
}

export function formatDonorDate(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '';
  const date =
    typeof dateInput === 'string'
      ? parseLocalDate(dateInput)
      : dateInput;
  if (!date || Number.isNaN(date.getTime())) return typeof dateInput === 'string' ? dateInput : '';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function parseLocalDate(isoDate: string): Date | null {
  const trimmed = isoDate.trim();
  if (!trimmed) return null;
  // Prefer YYYY-MM-DD local parsing to avoid timezone day shifts
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day);
  }
  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function computeDonorEligibility(donor: BloodDonor): DonorEligibilityInfo {
  const cooldownDays = donor.gender === 'Female' ? 120 : 90;

  if (donor.neverDonated || !donor.lastDonationDate) {
    return {
      status: donor.isAvailable ? 'available' : 'unavailable',
      cooldownDays,
      nextEligibleDate: null,
      nextEligibleFormatted: null,
      lastDonatedFormatted: 'First-Time Donor (Never Donated)',
    };
  }

  const lastDate = parseLocalDate(donor.lastDonationDate);
  if (!lastDate) {
    return {
      status: donor.isAvailable ? 'available' : 'unavailable',
      cooldownDays,
      nextEligibleDate: null,
      nextEligibleFormatted: null,
      lastDonatedFormatted: 'First-Time Donor (Never Donated)',
    };
  }

  const nextEligible = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());
  nextEligible.setDate(nextEligible.getDate() + cooldownDays);

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const lastDonatedFormatted = `Last Donated: ${formatDonorDate(lastDate)}`;
  const nextEligibleFormatted = formatDonorDate(nextEligible);

  if (todayStart.getTime() < nextEligible.getTime()) {
    return {
      status: 'in_recovery',
      cooldownDays,
      nextEligibleDate: nextEligible,
      nextEligibleFormatted,
      lastDonatedFormatted,
    };
  }

  return {
    status: donor.isAvailable ? 'available' : 'unavailable',
    cooldownDays,
    nextEligibleDate: nextEligible,
    nextEligibleFormatted,
    lastDonatedFormatted,
  };
}

export function buildBloodWhatsAppUrl(donor: BloodDonor): string {
  const mobile10 = normalizeIndianMobile(donor.mobile);
  const message = `Urgent Blood Request via Sahayak Website: Hello ${donor.fullName}, we urgently need ${donor.bloodGroup} blood in ${donor.area}. Are you available to help?`;
  return `https://wa.me/91${mobile10}?text=${encodeURIComponent(message)}`;
}

export function buildBloodTelUrl(donor: BloodDonor): string {
  const mobile10 = normalizeIndianMobile(donor.mobile);
  return `tel:+91${mobile10}`;
}
