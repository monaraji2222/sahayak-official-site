import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  MessageSquareQuote,
  Pin,
  PinOff,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { CustomerReview, ServiceCategoryMeta } from '../../types';

interface ReviewsTabProps {
  reviews: CustomerReview[];
  categories: ServiceCategoryMeta[];
  onAddReview: (review: Omit<CustomerReview, 'id' | 'source'>) => Promise<void>;
  onTogglePin: (review: CustomerReview) => Promise<void>;
  onReorderReviews: (orderedReviews: CustomerReview[]) => Promise<void>;
  onDeleteReview: (review: CustomerReview) => Promise<void>;
  onToast: (message: string) => void;
}

export const ReviewsTab: React.FC<ReviewsTabProps> = ({
  reviews,
  categories,
  onAddReview,
  onTogglePin,
  onReorderReviews,
  onDeleteReview,
  onToast,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [serviceCategory, setServiceCategory] = useState(
    categories[0]?.name || 'Home Nurse'
  );
  const [workerId, setWorkerId] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reviewText, setReviewText] = useState('');
  const [pinned, setPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedReviews = useMemo(() => {
    return [...reviews].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      const aHasOrder = typeof a.orderIndex === 'number';
      const bHasOrder = typeof b.orderIndex === 'number';
      if (aHasOrder && bHasOrder && a.orderIndex !== b.orderIndex) {
        return (a.orderIndex ?? 0) - (b.orderIndex ?? 0);
      }
      if (aHasOrder && !bHasOrder) return -1;
      if (!aHasOrder && bHasOrder) return 1;
      return b.date.localeCompare(a.date);
    });
  }, [reviews]);

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!customerName.trim() || !reviewText.trim()) {
      setFormError('Please enter both customer name and review text.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddReview({
        customerName: customerName.trim(),
        serviceCategory: serviceCategory || categories[0]?.name || 'Home Service',
        workerId: workerId.trim() ? workerId.trim().toUpperCase() : undefined,
        rating,
        reviewText: reviewText.trim(),
        date: date || new Date().toISOString().slice(0, 10),
        pinned,
        orderIndex: sortedReviews.length,
      });
      setCustomerName('');
      setWorkerId('');
      setRating(5);
      setReviewText('');
      setPinned(false);
      setShowAddForm(false);
      onToast('Customer review added and published');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sortedReviews.length) return;

    const current = sortedReviews[index];
    const target = sortedReviews[targetIdx];

    // Keep pinned status consistent when swapping across pinned/unpinned boundary
    const nextList = [...sortedReviews];
    nextList[index] = target;
    nextList[targetIdx] = current;

    const reindexed = nextList.map((rev, idx) => ({
      ...rev,
      orderIndex: idx,
    }));

    await onReorderReviews(reindexed);
    onToast('Review display order updated');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F5F3EE]">
            Happy Customers Reviews
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Pin top reviews, reorder how they appear on the website, or remove invalid entries. Only real 4-star &amp; 5-star reviews show on the public page.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-[#0F1419] bg-[#F5F3EE] hover:bg-white transition-colors shrink-0 cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showAddForm ? 'Close Form' : 'Add Review'}
        </button>
      </div>

      {/* Add Review Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateReview}
          className="rounded-2xl border border-white/[0.08] p-5 sm:p-6 space-y-4"
          style={{ backgroundColor: 'var(--sahayak-surface)' }}
        >
          <h3 className="text-base font-semibold text-[#F5F3EE]">
            Add Verified Customer Review
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Customer Name *
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rakesh Verma"
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#64748B] focus:outline-none focus:border-[#5EC2B1]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Service Category
              </label>
              <select
                value={serviceCategory}
                onChange={(e) => setServiceCategory(e.target.value)}
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Rating
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
              >
                <option value={5}>5 Stars (Featured)</option>
                <option value={4}>4 Stars (Featured)</option>
                <option value={3}>3 Stars (Hidden on Home)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Worker ID (Optional)
              </label>
              <input
                type="text"
                value={workerId}
                onChange={(e) => setWorkerId(e.target.value)}
                placeholder="e.g. SHY-101"
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#64748B] focus:outline-none focus:border-[#5EC2B1]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Review Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#5EC2B1]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#CBD5E1] cursor-pointer py-2.5">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="w-4 h-4 rounded accent-[#5EC2B1]"
              />
              Pin this review to the top
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Customer Review Text *
            </label>
            <textarea
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Write the genuine feedback shared by the customer in Andaman & Nicobar Islands..."
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#64748B] focus:outline-none focus:border-[#5EC2B1]"
              required
            />
          </div>

          {formError && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2">
              {formError}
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
              disabled={submitting}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-bold text-[#0F1419] transition-opacity disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: 'var(--sahayak-accent)' }}
            >
              {submitting ? 'Publishing...' : 'Publish Review'}
            </button>
          </div>
        </form>
      )}

      {/* Review List */}
      {sortedReviews.length === 0 ? (
        <div
          className="rounded-2xl border border-white/[0.08] p-10 text-center"
          style={{ backgroundColor: 'var(--sahayak-surface)' }}
        >
          <MessageSquareQuote className="w-10 h-10 text-[#5EC2B1]/60 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-[#F5F3EE]">
            No customer reviews synced yet
          </h3>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-md mx-auto">
            Real reviews from Firestore (<code className="text-[#5EC2B1]">sahayak_reviews</code>) or verified reviews you add here will appear in this list.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedReviews.map((review, index) => {
            const isDeleting = confirmDeleteId === review.id;
            return (
              <div
                key={review.id}
                className={`rounded-2xl border p-5 transition-colors ${
                  review.pinned
                    ? 'border-[#5EC2B1]/40'
                    : 'border-white/[0.08]'
                }`}
                style={{ backgroundColor: 'var(--sahayak-surface)' }}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-[#64748B]">
                        #{index + 1}
                      </span>
                      <h4 className="text-base font-semibold text-[#F5F3EE]">
                        {review.customerName}
                      </h4>
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {review.rating}.0
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-md bg-white/[0.06] text-[#CBD5E1]">
                        {review.serviceCategory}
                      </span>
                      {review.workerId && (
                        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-[#5EC2B1]/10 text-[#5EC2B1] border border-[#5EC2B1]/20">
                          {review.workerId}
                        </span>
                      )}
                      {review.pinned && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                          <Pin className="w-3 h-3" />
                          Pinned Top
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-[#CBD5E1] leading-relaxed">
                      &ldquo;{review.reviewText}&rdquo;
                    </p>

                    <div className="flex items-center gap-3 text-xs text-[#64748B]">
                      <span>Date: {review.date}</span>
                      <span>&bull;</span>
                      <span>
                        Source: {review.source === 'firebase' ? 'Cloud Firestore' : 'Local Storage'}
                      </span>
                    </div>
                  </div>

                  {/* Controls — Clean 2-Column Grid on Mobile, Wrapped Row on Desktop */}
                  <div className="pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.07] grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await onTogglePin(review);
                        onToast(
                          review.pinned
                            ? 'Review unpinned from top'
                            : 'Review pinned to top of Home page'
                        );
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                        review.pinned
                          ? 'bg-[#5EC2B1]/15 text-[#5EC2B1] border-[#5EC2B1]/30 hover:bg-[#5EC2B1]/25'
                          : 'bg-[#0F1419] text-[#CBD5E1] border-white/[0.1] hover:border-white/[0.2]'
                      }`}
                    >
                      {review.pinned ? (
                        <>
                          <PinOff className="w-3.5 h-3.5 shrink-0" />
                          <span>Unpin</span>
                        </>
                      ) : (
                        <>
                          <Pin className="w-3.5 h-3.5 shrink-0" />
                          <span>Pin to Top</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => void handleMove(index, 'up')}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.1] text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-[#F5F3EE] hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                      <span>Move Up</span>
                    </button>

                    <button
                      type="button"
                      disabled={index === sortedReviews.length - 1}
                      onClick={() => void handleMove(index, 'down')}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0F1419] border border-white/[0.1] text-xs sm:text-sm font-medium text-[#CBD5E1] hover:text-[#F5F3EE] hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                      <span>Move Down</span>
                    </button>

                    {isDeleting ? (
                      <div className="col-span-2 sm:col-span-1 grid grid-cols-2 sm:inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteReview(review);
                            setConfirmDeleteId(null);
                            onToast('Customer review deleted');
                          }}
                          className="px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold bg-red-500 text-white hover:bg-red-600 transition-colors cursor-pointer"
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
                        onClick={() => setConfirmDeleteId(review.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
