import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { KYC_ID_TYPES } from '../../constants/services';
import { compressImageFileToDataUrl, generateNextSahayakWorkerId } from '../../lib/storage';
import { KycIdType, ServiceCategoryMeta, WorkerProfile, WorkerStatus } from '../../types';
import { KycViewerModal } from './KycViewerModal';

interface WorkersKycTabProps {
  workers: WorkerProfile[];
  categories: ServiceCategoryMeta[];
  onAddWorker: (worker: Omit<WorkerProfile, 'id' | 'source'>) => Promise<void>;
  onUpdateWorker: (
    worker: WorkerProfile,
    updates: Partial<Omit<WorkerProfile, 'id' | 'source'>>
  ) => Promise<void>;
  onDeleteWorker: (worker: WorkerProfile) => Promise<void>;
  onToast: (message: string) => void;
}

type FilterStatus = 'all' | WorkerStatus;

export const WorkersKycTab: React.FC<WorkersKycTabProps> = ({
  workers,
  categories,
  onAddWorker,
  onUpdateWorker,
  onDeleteWorker,
  onToast,
}) => {
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectingWorker, setInspectingWorker] = useState<WorkerProfile | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add / Edit Drawer State
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingWorker, setEditingWorker] = useState<WorkerProfile | null>(null);
  const [saving, setSaving] = useState(false);

  // Shared Form Fields
  const [fullName, setFullName] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || 'AC Repair');
  const [phone, setPhone] = useState('');
  const [experience, setExperience] = useState('');
  const [rateAmount, setRateAmount] = useState('');
  const [rateUnit, setRateUnit] = useState<'hr' | 'day'>('day');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [status, setStatus] = useState<WorkerStatus>('pending');
  const [kycIdType, setKycIdType] = useState<KycIdType>('Aadhaar Card');
  const [photoUrl, setPhotoUrl] = useState('');
  const [kycFrontUrl, setKycFrontUrl] = useState('');
  const [kycBackUrl, setKycBackUrl] = useState('');

  const counts = useMemo(() => {
    const res = { all: workers.length, pending: 0, verified: 0, blocked: 0 };
    for (const w of workers) {
      res[w.status] += 1;
    }
    return res;
  }, [workers]);

  const filteredWorkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workers.filter((w) => {
      if (filterStatus !== 'all' && w.status !== filterStatus) return false;
      if (!q) return true;
      return (
        w.fullName.toLowerCase().includes(q) ||
        w.workerId.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        (w.phone ? w.phone.toLowerCase().includes(q) : false) ||
        (w.kycIdType ? w.kycIdType.toLowerCase().includes(q) : false)
      );
    });
  }, [workers, filterStatus, searchQuery]);

  const openAddForm = () => {
    setEditingWorker(null);
    setFullName('');
    setCategory(categories[0]?.name || 'AC Repair');
    setPhone('');
    setExperience('');
    setRateAmount('');
    setRateUnit('day');
    setLocation('');
    setBio('');
    setStatus('pending');
    setKycIdType('Aadhaar Card');
    setPhotoUrl('');
    setKycFrontUrl('');
    setKycBackUrl('');
    setShowAddForm(true);
  };

  const openEditForm = (w: WorkerProfile) => {
    setShowAddForm(false);
    setEditingWorker(w);
    setFullName(w.fullName);
    setCategory(w.category);
    setPhone(w.phone || '');
    setExperience(w.experience);
    setRateAmount(w.rateAmount > 0 ? String(w.rateAmount) : '');
    setRateUnit(w.rateUnit);
    setLocation(w.location || '');
    setBio(w.bio || '');
    setStatus(w.status);
    setKycIdType(w.kycIdType || 'Aadhaar Card');
    setPhotoUrl(w.photoUrl || '');
    setKycFrontUrl(w.kycFrontUrl || '');
    setKycBackUrl(w.kycBackUrl || '');
  };

  const closeForms = () => {
    setShowAddForm(false);
    setEditingWorker(null);
  };

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    maxDim: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, maxDim, 0.82);
      setter(compressed);
    } catch {
      onToast('Could not process that image file. Try a JPG or PNG image.');
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    try {
      if (editingWorker) {
        const needsId =
          status === 'verified' && !/^SHY-\d+/i.test(editingWorker.workerId);
        const nextWorkerId = needsId
          ? generateNextSahayakWorkerId(workers)
          : editingWorker.workerId;

        await onUpdateWorker(editingWorker, {
          workerId: nextWorkerId,
          fullName: fullName.trim(),
          category,
          phone: phone.trim() || undefined,
          experience: experience.trim() || 'Experienced',
          rateAmount: Math.max(0, Number(rateAmount) || 0),
          rateUnit,
          location: location.trim() || undefined,
          bio: bio.trim() || undefined,
          status,
          verified: status === 'verified',
          kycIdType,
          photoUrl: photoUrl.trim() || undefined,
          kycFrontUrl: kycFrontUrl.trim() || undefined,
          kycBackUrl: kycBackUrl.trim() || undefined,
        });
        onToast(`Updated details for ${fullName.trim()}.`);
        setEditingWorker(null);
      } else {
        const assignedId =
          status === 'verified' ? generateNextSahayakWorkerId(workers) : 'PENDING';
        await onAddWorker({
          workerId: assignedId,
          fullName: fullName.trim(),
          category,
          phone: phone.trim() || undefined,
          experience: experience.trim() || 'Experienced',
          rateAmount: Math.max(0, Number(rateAmount) || 0),
          rateUnit,
          location: location.trim() || undefined,
          bio: bio.trim() || undefined,
          status,
          verified: status === 'verified',
          kycIdType,
          photoUrl: photoUrl.trim() || undefined,
          kycFrontUrl: kycFrontUrl.trim() || undefined,
          kycBackUrl: kycBackUrl.trim() || undefined,
        });
        onToast(
          status === 'verified'
            ? `Approved & added ${fullName.trim()} (${assignedId}).`
            : `Added ${fullName.trim()} to KYC review queue.`
        );
        setShowAddForm(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (worker: WorkerProfile) => {
    const needsId = !/^SHY-\d+/i.test(worker.workerId);
    const assignedId = needsId ? generateNextSahayakWorkerId(workers) : worker.workerId;
    await onUpdateWorker(worker, {
      workerId: assignedId,
      status: 'verified',
      verified: true,
    });
    onToast(`Approved ${worker.fullName} with Worker ID ${assignedId}.`);
  };

  const handleBlock = async (worker: WorkerProfile) => {
    await onUpdateWorker(worker, {
      status: 'blocked',
      verified: false,
    });
    onToast(`Blocked ${worker.fullName}. Removed from public directory.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
            Workers &amp; KYC Verification
          </h2>
          <p className="mt-1 text-sm text-[#9AA8B6]">
            Inspect government KYC documents, assign Sahayak Worker IDs on approval, and manage
            verified professionals across the Andaman &amp; Nicobar Islands.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5EC2B1] hover:bg-[#70D0BF] text-[#0F1419] font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors min-h-[44px]"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Add Worker</span>
        </button>
      </div>

      {/* Add / Edit Worker Form Panel */}
      {(showAddForm || editingWorker) && (
        <form
          onSubmit={handleFormSubmit}
          className="sahayak-card p-6 border-[#5EC2B1]/35 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
            <h3 className="font-display text-base font-bold text-[#F5F3EE]">
              {editingWorker
                ? `Edit Worker: ${editingWorker.fullName} (${editingWorker.workerId})`
                : 'Register New Worker & KYC'}
            </h3>
            <button
              type="button"
              onClick={closeForms}
              className="p-1.5 rounded-[8px] text-[#9AA8B6] hover:text-[#F5F3EE] hover:bg-white/[0.06] cursor-pointer"
              aria-label="Close worker form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Worker full name"
                className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 text-sm text-[#F5F3EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                Service Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 text-sm text-[#F5F3EE]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                Experience
              </label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. 5 years"
                className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 text-sm text-[#F5F3EE]"
              />
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">Rate (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  placeholder="600"
                  className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 font-mono text-sm text-[#F5F3EE]"
                />
              </div>
              <div className="w-24">
                <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">Unit</label>
                <select
                  value={rateUnit}
                  onChange={(e) => setRateUnit(e.target.value as 'hr' | 'day')}
                  className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-2.5 py-2.5 text-sm text-[#F5F3EE]"
                >
                  <option value="day">₹/day</option>
                  <option value="hr">₹/hr</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                Island / Locality
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Sri Vijaya Puram, Bambooflat..."
                className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 text-sm text-[#F5F3EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                KYC ID Type
              </label>
              <select
                value={kycIdType}
                onChange={(e) => setKycIdType(e.target.value as KycIdType)}
                className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 text-sm text-[#F5F3EE]"
              >
                {KYC_ID_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                Verification Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as WorkerStatus)}
                className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 text-sm text-[#F5F3EE]"
              >
                <option value="pending">Pending KYC Review</option>
                <option value="verified">Verified (Auto-assign SHY-ID)</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
                Profile Photo
              </label>
              <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#0F1419] border border-white/[0.12] hover:border-[#5EC2B1]/50 text-xs font-medium text-[#D6E0EA] cursor-pointer">
                <Upload className="h-4 w-4 text-[#5EC2B1]" />
                <span>{photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e, setPhotoUrl, 300)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-[11px] bg-[#0F1419] border border-white/[0.1] hover:border-[#5EC2B1]/45 cursor-pointer">
              <span className="text-xs font-medium text-[#D6E0EA]">
                {kycFrontUrl ? 'Front ID Attached ✓ (Click to replace)' : 'Upload Front KYC ID Image'}
              </span>
              <Upload className="h-4 w-4 text-[#5EC2B1] shrink-0" />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, setKycFrontUrl, 800)}
                className="hidden"
              />
            </label>

            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-[11px] bg-[#0F1419] border border-white/[0.1] hover:border-[#5EC2B1]/45 cursor-pointer">
              <span className="text-xs font-medium text-[#D6E0EA]">
                {kycBackUrl ? 'Back ID Attached ✓ (Click to replace)' : 'Upload Back KYC ID Image'}
              </span>
              <Upload className="h-4 w-4 text-[#5EC2B1] shrink-0" />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, setKycBackUrl, 800)}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#C5D1DD] mb-1.5">
              Worker Bio / Skills Summary
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Skills, languages spoken, hospital/service experience..."
              className="w-full rounded-[10px] bg-[#0F1419] border border-white/[0.12] px-3.5 py-2.5 text-sm text-[#F5F3EE]"
            />
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl bg-[#F5F3EE] hover:bg-white disabled:opacity-60 text-[#0F1419] font-display font-bold text-sm cursor-pointer transition-colors"
            >
              {saving ? 'Saving...' : editingWorker ? 'Save Worker Changes' : 'Save Worker'}
            </button>
            <button
              type="button"
              onClick={closeForms}
              className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F1419] border border-white/[0.12] text-sm font-medium text-[#B8C5D2] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Sub-Filter Pills + Search Bar */}
      <div className="sahayak-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter workers by status">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'pending', label: 'Pending' },
              { key: 'verified', label: 'Verified' },
              { key: 'blocked', label: 'Blocked' },
            ] as { key: FilterStatus; label: string }[]
          ).map((pill) => {
            const active = filterStatus === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setFilterStatus(pill.key)}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-display font-semibold transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#5EC2B1] border-[#5EC2B1] text-[#0F1419]'
                    : 'bg-[#0F1419] border-white/[0.1] text-[#C8D3DE] hover:border-[#5EC2B1]/45'
                }`}
              >
                <span>{pill.label}</span>
                <span className="font-mono text-xs tabular-nums opacity-80">
                  ({counts[pill.key]})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 lg:max-w-sm flex items-center rounded-[11px] bg-[#0F1419] border border-white/[0.1] focus-within:border-[#5EC2B1]/65">
          <Search className="h-4 w-4 text-[#5EC2B1] ml-3.5 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, SHY-ID, phone, KYC..."
            className="w-full bg-transparent px-3 py-2 text-sm text-[#F5F3EE] placeholder:text-[#6E7D8C] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-2 text-[#8E9CA9] hover:text-[#F5F3EE] cursor-pointer"
              aria-label="Clear worker search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Worker List */}
      {filteredWorkers.length === 0 ? (
        <div className="sahayak-card p-10 text-center">
          <p className="font-display text-base font-bold text-[#F5F3EE]">
            No Workers Found in This View
          </p>
          <p className="mt-1.5 text-sm text-[#9AA8B6]">
            {workers.length === 0
              ? 'Zero workers are synced or added yet. Connect Firebase Firestore or click Add Worker above.'
              : 'Try switching the status filter or clearing your search query.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredWorkers.map((worker) => {
            const initials = worker.fullName
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() || '')
              .join('');

            return (
              <div
                key={`${worker.source}-${worker.id}`}
                className="sahayak-card p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    {worker.photoUrl ? (
                      <img
                        src={worker.photoUrl}
                        alt={worker.fullName}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 rounded-[12px] object-cover border border-white/10 shrink-0 bg-[#0F1419]"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-[12px] bg-[#0F1419] border border-[#5EC2B1]/25 flex items-center justify-center font-display font-bold text-base text-[#5EC2B1] shrink-0">
                        {initials || 'SH'}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#5EC2B1] bg-[#0F1419] border border-[#5EC2B1]/30 px-2.5 py-0.5 rounded-full tabular-nums">
                          {worker.workerId}
                        </span>

                        {worker.status === 'verified' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#10B981]/12 border border-[#10B981]/30 text-xs font-semibold text-[#10B981]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        )}
                        {worker.status === 'pending' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-500/12 border border-amber-400/35 text-xs font-semibold text-amber-300">
                            Pending KYC
                          </span>
                        )}
                        {worker.status === 'blocked' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-500/12 border border-rose-500/30 text-xs font-semibold text-rose-300">
                            Blocked
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-base sm:text-lg font-bold text-[#F5F3EE] truncate">
                        {worker.fullName}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[#A8B6C4]">
                        <span className="text-[#5EC2B1] font-medium">{worker.category}</span>
                        {worker.phone && (
                          <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums">
                            <Phone className="h-3.5 w-3.5 text-[#7E8D9C]" />
                            {worker.phone}
                          </span>
                        )}
                        <span className="font-mono text-xs text-[#F5F3EE] tabular-nums">
                          {worker.rateAmount > 0
                            ? `₹${worker.rateAmount.toLocaleString('en-IN')}/${worker.rateUnit}`
                            : 'Rate on request'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#C5D1DD]">
                          <CreditCard className="h-3.5 w-3.5 text-[#5EC2B1]" />
                          {worker.kycIdType || 'Aadhaar Card'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Bar — Clean 2-Column Grid on Mobile, Wrapped Row on Desktop */}
                <div className="pt-3.5 border-t border-white/[0.07] grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectingWorker(worker)}
                    className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] hover:bg-white/[0.06] border border-white/[0.12] hover:border-[#5EC2B1]/50 text-xs sm:text-sm font-semibold text-[#F5F3EE] cursor-pointer transition-colors"
                  >
                    <Eye className="h-4 w-4 text-[#5EC2B1] shrink-0" />
                    <span>Inspect Front &amp; Back ID</span>
                  </button>

                  {worker.status !== 'verified' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(worker)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-display font-bold text-xs sm:text-sm cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Approve</span>
                    </button>
                  )}

                  {worker.status !== 'blocked' && (
                    <button
                      type="button"
                      onClick={() => handleBlock(worker)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-amber-500/12 hover:bg-amber-500/20 border border-amber-400/30 text-xs sm:text-sm font-semibold text-amber-300 cursor-pointer transition-colors"
                    >
                      <Ban className="h-4 w-4 shrink-0" />
                      <span>Block</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openEditForm(worker)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] hover:bg-white/[0.06] border border-white/[0.12] text-xs sm:text-sm font-medium text-[#D6E0EA] cursor-pointer transition-colors"
                  >
                    <Edit3 className="h-4 w-4 text-[#5EC2B1] shrink-0" />
                    <span>Edit Details</span>
                  </button>

                  {confirmDeleteId === worker.id ? (
                    <div className="col-span-2 sm:col-span-1 grid grid-cols-2 sm:inline-flex items-center gap-2 sm:ml-auto">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteWorker(worker);
                          setConfirmDeleteId(null);
                          onToast(`Deleted worker ${worker.fullName}.`);
                        }}
                        className="px-3.5 py-2.5 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.12] text-xs sm:text-sm text-[#B8C5D2] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(worker.id)}
                      className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs sm:text-sm font-semibold text-rose-300 cursor-pointer transition-colors sm:ml-auto"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                      <span>Delete Worker</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <KycViewerModal
        worker={inspectingWorker}
        onClose={() => setInspectingWorker(null)}
      />
    </div>
  );
};
