import React from 'react';
import { MessageSquareHeart, Pin, Star } from 'lucide-react';
import { CustomerReview } from '../types';

interface ReviewsSectionProps {
  reviews: CustomerReview[];
}

function formatDisplayDate(rawDate: string): string {
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({ reviews }) => {
  const eligibleReviews = [...reviews]
    .filter((r) => r.rating >= 4)
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      const orderA = typeof a.orderIndex === 'number' ? a.orderIndex : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.orderIndex === 'number' ? b.orderIndex : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  return (
    <section id="reviews" className="py-16 sm:py-20 scroll-mt-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold tracking-[0.06em] text-[#5EC2B1] uppercase">
            Verified Household Feedback
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F5F3EE] tracking-tight">
            Happy Customers Across Andaman &amp; Nicobar Islands
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#A8B6C4]">
            Real 4★ and 5★ dated reviews submitted by families and businesses after completed
            Sahayak bookings.
          </p>
        </div>

        {eligibleReviews.length === 0 ? (
          <div className="sahayak-card max-w-xl mx-auto p-8 sm:p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[13px] bg-[#5EC2B1]/12 border border-[#5EC2B1]/25 text-[#5EC2B1]">
              <MessageSquareHeart className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-lg sm:text-xl font-bold text-[#F5F3EE]">
              No Customer Reviews Published Yet
            </h3>
            <p className="mt-2 text-sm text-[#A8B6C4] max-w-md mx-auto leading-relaxed">
              We publish only genuine 4★ and 5★ customer reviews from completed bookings in the
              Andaman &amp; Nicobar Islands.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {eligibleReviews.map((review) => (
              <article
                key={`${review.source}-${review.id}`}
                className="sahayak-card p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx < review.rating
                              ? 'text-[#5EC2B1] fill-[#5EC2B1]'
                              : 'text-white/15'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                      <span className="ml-1.5 font-mono text-xs font-semibold text-[#F5F3EE] tabular-nums">
                        {review.rating}★
                      </span>
                    </div>

                    {review.pinned && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5EC2B1]">
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pinned</span>
                      </span>
                    )}
                  </div>

                  <p className="mt-4 text-sm sm:text-[15px] leading-[1.65] text-[#DCE4EC]">
                    &ldquo;{review.reviewText}&rdquo;
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/[0.07]">
                  <p className="font-display text-sm font-bold text-[#F5F3EE]">
                    {review.customerName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8E9CA9]">
                    <span className="text-[#5EC2B1] font-medium">{review.serviceCategory}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={review.date} className="tabular-nums">
                      {formatDisplayDate(review.date)}
                    </time>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
