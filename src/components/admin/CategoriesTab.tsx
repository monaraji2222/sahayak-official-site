import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { SERVICE_ICON_OPTIONS } from '../../constants/services';
import { ServiceCategoryMeta, ServiceIconKey } from '../../types';
import { ServiceCategoryIcon } from '../ServiceCategoryIcon';

interface CategoriesTabProps {
  categories: ServiceCategoryMeta[];
  onSaveCategories: (categories: ServiceCategoryMeta[]) => Promise<void>;
  onDeleteCategory: (catId: string) => Promise<void>;
  onToast: (message: string) => void;
}

export const CategoriesTab: React.FC<CategoriesTabProps> = ({
  categories,
  onSaveCategories,
  onDeleteCategory,
  onToast,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newIconKey, setNewIconKey] = useState<ServiceIconKey>('wrench');
  const [addError, setAddError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editIconKey, setEditIconKey] = useState<ServiceIconKey>('wrench');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.orderIndex - b.orderIndex),
    [categories]
  );

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setAddError('Category name is required.');
      return;
    }
    if (
      sortedCategories.some(
        (c) => c.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      setAddError('A category with this name already exists.');
      return;
    }

    const slug =
      trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;

    const nextCat: ServiceCategoryMeta = {
      id: `${slug}-${Date.now().toString(36).slice(-4)}`,
      name: trimmedName,
      shortSummary:
        newSummary.trim() ||
        `Verified ${trimmedName.toLowerCase()} professionals across Andaman & Nicobar Islands.`,
      keywords: trimmedName
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
      iconKey: newIconKey,
      active: true,
      orderIndex: sortedCategories.length,
    };

    const nextList = [...sortedCategories, nextCat].map((cat, idx) => ({
      ...cat,
      orderIndex: idx,
    }));

    await onSaveCategories(nextList);
    setNewName('');
    setNewSummary('');
    setNewIconKey('wrench');
    setShowAddForm(false);
    onToast(`Added category "${trimmedName}"`);
  };

  const startEditing = (cat: ServiceCategoryMeta) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditSummary(cat.shortSummary);
    setEditIconKey(cat.iconKey);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (catId: string) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const nextList = sortedCategories.map((cat, idx) =>
      cat.id === catId
        ? {
            ...cat,
            name: trimmed,
            shortSummary: editSummary.trim(),
            iconKey: editIconKey,
            keywords: Array.from(
              new Set([
                ...cat.keywords,
                ...trimmed.toLowerCase().split(/\s+/).filter(Boolean),
              ])
            ),
            orderIndex: idx,
          }
        : { ...cat, orderIndex: idx }
    );
    await onSaveCategories(nextList);
    setEditingId(null);
    onToast(`Updated "${trimmed}"`);
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sortedCategories.length) return;
    const nextList = [...sortedCategories];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIdx, 0, moved);
    const reindexed = nextList.map((cat, idx) => ({ ...cat, orderIndex: idx }));
    await onSaveCategories(reindexed);
    onToast('Category order updated');
  };

  const handleToggleActive = async (cat: ServiceCategoryMeta) => {
    const nextList = sortedCategories.map((c, idx) =>
      c.id === cat.id ? { ...c, active: !c.active, orderIndex: idx } : { ...c, orderIndex: idx }
    );
    await onSaveCategories(nextList);
    onToast(cat.active ? `"${cat.name}" hidden from website` : `"${cat.name}" is now visible`);
  };

  const handleConfirmDelete = async (cat: ServiceCategoryMeta) => {
    await onDeleteCategory(cat.id);
    setConfirmDeleteId(null);
    onToast(`Deleted category "${cat.name}"`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F5F3EE]">
            Service Categories
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Control which service pills appear under the live search bar on the Sahayak website and in the worker dropdown.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-[#0F1419] bg-[#F5F3EE] hover:bg-white transition-colors shrink-0 cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showAddForm ? 'Close Form' : 'Add New Category'}
        </button>
      </div>

      {/* Add New Category Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddCategory}
          className="rounded-2xl border border-white/[0.08] p-5 sm:p-6 space-y-5"
          style={{ backgroundColor: 'var(--sahayak-surface)' }}
        >
          <h3 className="text-base font-semibold text-[#F5F3EE]">
            Create New Service Category
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Category Name *
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Solar Technician"
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#64748B] focus:outline-none focus:border-[#5EC2B1]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Short Summary
              </label>
              <input
                type="text"
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="e.g. Rooftop solar panel installation & inverter service."
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#64748B] focus:outline-none focus:border-[#5EC2B1]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-2">
              Select Lucide Icon
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {SERVICE_ICON_OPTIONS.map((opt) => {
                const selected = newIconKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setNewIconKey(opt.key)}
                    className={`flex flex-col items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#5EC2B1] bg-[#5EC2B1]/15 text-[#F5F3EE]'
                        : 'border-white/[0.08] bg-[#0F1419] text-[#94A3B8] hover:text-[#F5F3EE] hover:border-white/[0.18]'
                    }`}
                  >
                    <ServiceCategoryIcon
                      iconKey={opt.key}
                      className={`w-4 h-4 ${selected ? 'text-[#5EC2B1]' : ''}`}
                    />
                    <span className="truncate max-w-full">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {addError && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2">
              {addError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:flex sm:items-center sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl text-sm text-[#94A3B8] hover:text-[#F5F3EE] bg-[#0F1419] border border-white/[0.1] hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-[#0F1419] cursor-pointer"
              style={{ backgroundColor: 'var(--sahayak-accent)' }}
            >
              Save Category
            </button>
          </div>
        </form>
      )}

      {/* Categories List */}
      <div className="space-y-3">
        {sortedCategories.map((cat, index) => {
          const isEditing = editingId === cat.id;
          const isDeleting = confirmDeleteId === cat.id;

          return (
            <div
              key={cat.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                cat.active
                  ? 'border-white/[0.08]'
                  : 'border-white/[0.05] opacity-65'
              }`}
              style={{ backgroundColor: 'var(--sahayak-surface)' }}
            >
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Category Name
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] px-3.5 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#94A3B8] mb-1">
                        Short Summary
                      </label>
                      <input
                        type="text"
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] px-3.5 py-2 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#94A3B8] mb-2">
                      Icon
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {SERVICE_ICON_OPTIONS.map((opt) => {
                        const selected = editIconKey === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => setEditIconKey(opt.key)}
                            className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs cursor-pointer ${
                              selected
                                ? 'border-[#5EC2B1] bg-[#5EC2B1]/15 text-[#F5F3EE]'
                                : 'border-white/[0.08] bg-[#0F1419] text-[#94A3B8]'
                            }`}
                          >
                            <ServiceCategoryIcon iconKey={opt.key} className="w-3.5 h-3.5" />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm text-[#94A3B8] hover:text-[#F5F3EE] bg-[#0F1419] border border-white/[0.1] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveEdit(cat.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold text-[#0F1419] cursor-pointer"
                      style={{ backgroundColor: 'var(--sahayak-accent)' }}
                    >
                      <Check className="w-4 h-4" />
                      Save Changes
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#0F1419] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <ServiceCategoryIcon
                        iconKey={cat.iconKey}
                        className="w-5 h-5 text-[#5EC2B1]"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm sm:text-base font-semibold text-[#F5F3EE]">
                          {cat.name}
                        </h4>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                            cat.active
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-white/[0.05] text-[#94A3B8] border-white/[0.1]'
                          }`}
                        >
                          {cat.active ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      {cat.shortSummary && (
                        <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">
                          {cat.shortSummary}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions — Clean 2-Column Grid on Mobile, Wrapped Row on Desktop */}
                  <div className="pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.07] grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => void handleMove(index, 'up')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.1] text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-[#F5F3EE] hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                      <span>Move Up</span>
                    </button>

                    <button
                      type="button"
                      disabled={index === sortedCategories.length - 1}
                      onClick={() => void handleMove(index, 'down')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.1] text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-[#F5F3EE] hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                      <span>Move Down</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleToggleActive(cat)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold bg-[#0F1419] border border-white/[0.1] text-[#CBD5E1] hover:text-[#F5F3EE] hover:border-white/[0.2] transition-colors cursor-pointer"
                    >
                      {cat.active ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => startEditing(cat)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold bg-[#0F1419] border border-white/[0.1] text-[#CBD5E1] hover:text-[#F5F3EE] hover:border-white/[0.2] transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 shrink-0" />
                      <span>Edit</span>
                    </button>

                    {isDeleting ? (
                      <div className="col-span-2 sm:col-span-1 grid grid-cols-2 sm:inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleConfirmDelete(cat)}
                          className="px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold bg-red-500 text-white hover:bg-red-600 cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm text-[#94A3B8] hover:text-[#F5F3EE] bg-[#0F1419] border border-white/[0.1] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cat.id)}
                        className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
