import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  MapPin,
  MessageSquareQuote,
  Pin,
  PinOff,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { CustomerReview } from '../../types';

const ISLAND_AREAS = [
  'Sri Vijaya Puram',
  'Aberdeen',
  'Bambooflat',
  'Garacharma',
  'Junglighat',
  'Phoenix Bay',
  'Bathubasti',
  'Haddo',
  'Wimberlygunj',
  'Diglipur',
  'Rangat',
  'Swaraj Dweep',
];

interface ReviewsTabProps {
  reviews: CustomerReview[];
  onAddReview: (review: Omit<CustomerReview, 'id' | 'source'>) => Promise<void>;
  onUpdateReview: (
    review: CustomerReview,
    updates: Partial<Omit<CustomerReview, 'id' | 'source'>>
  ) => Promise<void>;
  onDeleteReview: (review: CustomerReview) => Promise<void>;
  onToast: (message: string) => void;
}

export const ReviewsTab: React.FC<ReviewsTabProps> = ({
  reviews,
  onAddReview,
  onUpdateReview,
  onDeleteReview,
  onToast,
}) => {
  const [showAddForm, setShowAddForm] = useState(reviews.length === 0);
  const [customerName, setCustomerName] = useState('');
  const [area, setArea] = useState('Sri Vijaya Puram');
  const [rating, setRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState('');
  const [approved, setApproved] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedReviews = useMemo(() => {
    return [...reviews].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return b.date.localeCompare(a.date);
    });
  }, [reviews]);

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = customerName.trim();
    const trimmedArea = area.trim() || 'Sri Vijaya Puram';
    const trimmedText = reviewText.trim();

    if (!trimmedName || !trimmedText) {
      setFormError('Please enter both Customer Name and Review Text.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddReview({
        customerName: trimmedName,
        area: trimmedArea,
        serviceCategory: trimmedArea,
        rating,
        reviewText: trimmedText,
        date: new Date().toISOString().slice(0, 10),
        approved,
        pinned: false,
        orderIndex: sortedReviews.length,
      });

      setCustomerName('');
      setArea('Sri Vijaya Puram');
      setRating(5);
      setReviewText('');
      setApproved(true);
      setShowAddForm(false);
      onToast(
        approved
          ? 'Customer feedback added and approved for the website.'
          : 'Customer feedback saved as pending.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F3EE]">
            Customer Feedback
          </h2>
          <p className="text-sm text-[#9AA8B6] mt-1">
            Add, approve, or remove genuine customer reviews synced with{' '}
            <code className="font-mono text-[#5EC2B1]">sahayak_reviews</code> in{' '}
            <code className="font-mono text-[#5EC2B1]">sahayak-andaman</code>. Approved 4★ &amp;
            5★ feedback appears live on the website.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-display font-bold text-[#0F1419] bg-[#F5F3EE] hover:bg-white transition-colors shrink-0 cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'Close Form' : 'Add Feedback'}</span>
        </button>
      </div>

      {/* Add Customer Feedback Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateReview}
          className="sahayak-card p-5 sm:p-6 space-y-5"
        >
          <div>
            <h3 className="font-display text-base font-bold text-[#F5F3EE]">
              Add Real Customer Feedback
            </h3>
            <p className="text-xs text-[#8E9CA9] mt-0.5">
              Only enter genuine reviews received from residents across the Andaman &amp; Nicobar
              Islands.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="feedback-customer-name"
                className="block text-xs font-semibold text-[#C5D1DD] mb-1.5"
              >
                Customer Name *
              </label>
              <input
                id="feedback-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rakesh Verma"
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
                required
              />
            </div>

            <div>
              <label
                htmlFor="feedback-area"
                className="block text-xs font-semibold text-[#C5D1DD] mb-1.5"
              >
                Area in Andaman &amp; Nicobar Islands *
              </label>
              <input
                id="feedback-area"
                type="text"
                list="andaman-areas-list"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Sri Vijaya Puram, Aberdeen, Bambooflat..."
                className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
                required
              />
              <datalist id="andaman-areas-list">
                {ISLAND_AREAS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Quick Island Area Shortcuts */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#7E8D9C] mr-1">Quick areas:</span>
            {ISLAND_AREAS.slice(0, 6).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setArea(loc)}
                className={`px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer border ${
                  area === loc
                    ? 'bg-[#5EC2B1]/15 border-[#5EC2B1]/45 text-[#5EC2B1] font-semibold'
                    : 'bg-[#0F1419] border-white/[0.08] text-[#9AA8B6] hover:text-[#F5F3EE]'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          {/* Interactive 1–5 Star Rating Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <span className="block text-xs font-semibold text-[#C5D1DD] mb-2">
                Star Rating (1–5) *
              </span>
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1419] border border-white/[0.1] px-3 py-2">
                {[1, 2, 3, 4, 5].map((starValue) => (
                  <button
                    key={starValue}
                    type="button"
                    onClick={() => setRating(starValue)}
                    aria-label={`Rate ${starValue} out of 5 stars`}
                    className="p-1 cursor-pointer transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        starValue <= rating
                          ? 'text-[#5EC2B1] fill-[#5EC2B1]'
                          : 'text-white/20'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-xs font-semibold text-[#F5F3EE] tabular-nums">
                  {rating} / 5
                </span>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-[#D6E0EA] cursor-pointer sm:pt-5">
              <input
                type="checkbox"
                checked={approved}
                onChange={(e) => setApproved(e.target.checked)}
                className="w-4 h-4 rounded accent-[#5EC2B1]"
              />
              <span>Approve immediately for public website</span>
            </label>
          </div>

          <div>
            <label
              htmlFor="feedback-text"
              className="block text-xs font-semibold text-[#C5D1DD] mb-1.5"
            >
              Review Text *
            </label>
            <textarea
              id="feedback-text"
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Write the genuine feedback shared by the customer..."
              className="w-full rounded-xl bg-[#0F1419] border border-white/[0.12] focus:border-[#5EC2B1] px-4 py-3 text-sm text-[#F5F3EE] placeholder:text-[#667584]"
              required
            />
          </div>

          {formError && (
            <p className="text-xs text-amber-200 bg-amber-400/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5">
              {formError}
            </p>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl text-sm text-[#94A3B8] hover:text-[#F5F3EE] bg-[#0F1419] border border-white/[0.1] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-display font-bold text-[#0F1419] bg-[#5EC2B1] hover:bg-[#70D0BF] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Feedback'}
            </button>
          </div>
        </form>
      )}

      {/* Feedback List */}
      {sortedReviews.length === 0 ? (
        <div className="sahayak-card p-10 text-center">
          <MessageSquareQuote
            className="w-10 h-10 text-[#5EC2B1]/60 mx-auto mb-3"
            aria-hidden="true"
          />
          <h3 className="font-display text-base font-bold text-[#F5F3EE]">
            No customer feedback synced yet
          </h3>
          <p className="text-sm text-[#9AA8B6] mt-1.5 max-w-md mx-auto leading-relaxed">
            Real reviews from <code className="font-mono text-[#5EC2B1]">sahayak_reviews</code> or
            feedback you add above will appear here and stay unified with the Sahayak Android App.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedReviews.map((review) => {
            const isApproved = review.approved !== false;
            const isDeleting = confirmDeleteId === review.id;
            const displayArea = review.area || review.serviceCategory || 'Sri Vijaya Puram';

            return (
              <article
                key={`${review.source}-${review.id}`}
                className={`sahayak-card p-5 transition-colors ${
                  review.pinned ? 'border-[#5EC2B1]/40' : ''
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                      <h4 className="font-display text-base font-bold text-[#F5F3EE]">
                        {review.customerName}
                      </h4>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5EC2B1]">
                        <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{displayArea}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#F5F3EE] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#5EC2B1] text-[#5EC2B1]" />
                        <span>{review.rating}★</span>
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isApproved ? 'text-[#10B981]' : 'text-amber-300'
                        }`}
                      >
                        &middot; {isApproved ? 'Approved' : 'Hidden'}
                      </span>
                      {review.pinned && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5EC2B1]">
                          <Pin className="w-3 h-3" aria-hidden="true" />
                          <span>Pinned</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-[#D6E0EA] leading-relaxed">
                      &ldquo;{review.reviewText}&rdquo;
                    </p>

                    <p className="text-xs text-[#7E8D9C]">
                      {review.date} &middot;{' '}
                      {review.source === 'firebase' ? 'sahayak-andaman Cloud' : 'Local Backup'}
                      {isApproved && review.rating < 4
                        ? ' · Below 4★ (kept private in admin)'
                        : ''}
                    </p>
                  </div>

                  {/* Clean Actions: Approve/Hide, Pin/Unpin, Delete */}
                  <div className="pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.07] flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateReview(review, { approved: !isApproved });
                        onToast(
                          isApproved
                            ? 'Feedback hidden from public website.'
                            : 'Feedback approved and published live.'
                        );
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        isApproved
                          ? 'bg-[#10B981]/12 text-[#34D399] border-[#10B981]/30 hover:bg-[#10B981]/20'
                          : 'bg-[#5EC2B1] text-[#0F1419] border-[#5EC2B1] hover:bg-[#70D0BF]'
                      }`}
                    >
                      {isApproved ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Approve</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateReview(review, { pinned: !review.pinned });
                        onToast(review.pinned ? 'Feedback unpinned.' : 'Feedback pinned to top.');
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        review.pinned
                          ? 'bg-[#5EC2B1]/15 text-[#5EC2B1] border-[#5EC2B1]/35'
                          : 'bg-[#0F1419] text-[#CBD5E1] border-white/[0.1] hover:border-white/[0.2]'
                      }`}
                    >
                      {review.pinned ? (
                        <>
                          <PinOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Unpin</span>
                        </>
                      ) : (
                        <>
                          <Pin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Pin</span>
                        </>
                      )}
                    </button>

                    {isDeleting ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteReview(review);
                            setConfirmDeleteId(null);
                            onToast('Customer feedback deleted.');
                          }}
                          className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-2 min-h-[40px] rounded-xl text-xs text-[#94A3B8] hover:text-[#F5F3EE] bg-[#0F1419] border border-white/[0.1] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(review.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
