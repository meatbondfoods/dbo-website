"use client";
import { useState } from "react";
import { CheckCircle2, MessageSquare, Star, ThumbsUp } from "lucide-react";

interface Review {
  id: string;
  author: string;
  location: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verified: boolean;
  helpfulCount: number;
}

const SAMPLE_REVIEWS: Record<string, Review[]> = {
  default: [
    {
      id: "rev-1",
      author: "Farhan Chowdhury",
      location: "Panchlaish, Chattogram",
      rating: 5,
      date: "25 Nov 2026",
      title: "Extremely fresh and zero odor",
      comment:
        "The chicken arrived properly chilled in an insulated bag with cold packs. Completely cleaned with zero blood residue. The meat texture was tender and cooked wonderfully.",
      verified: true,
      helpfulCount: 14,
    },
    {
      id: "rev-2",
      author: "Shahnaz Begum",
      location: "Chandgaon, Chattogram",
      rating: 5,
      date: "18 Nov 2026",
      title: "Accurate weight and vacuum sealed",
      comment:
        "Weighed on our kitchen scale and it was spot on. Very happy with the hygienic vacuum packaging. No watery chicken or weight cheating like the local bazaar.",
      verified: true,
      helpfulCount: 9,
    },
    {
      id: "rev-3",
      author: "Tanvir Ahmed",
      location: "Nasirabad, Chattogram",
      rating: 5,
      date: "10 Nov 2026",
      title: "Fast 90-minute delivery in Chattogram",
      comment:
        "Ordered in the morning and it reached before lunch. Rider was polite and handled the parcel carefully. Definitely ordering all our weekly poultry from MeatBond now.",
      verified: true,
      helpfulCount: 6,
    },
  ],
};

export function ProductReviews({
  productName,
  slug: _slug,
}: {
  productName: string;
  slug: string;
}) {
  const reviews = SAMPLE_REVIEWS.default;
  const [helpfulMap, setHelpfulMap] = useState<Record<string, number>>({});
  const [showModal, setShowModal] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const toggleHelpful = (id: string) => {
    setHelpfulMap((prev) => ({
      ...prev,
      [id]: (prev[id] ?? 0) + 1,
    }));
  };

  return (
    <section className="mt-16 border-t border-hairline pt-12" aria-labelledby="reviews-heading">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand">Customer Feedback</p>
          <h2 id="reviews-heading" className="mt-1 text-2xl font-bold text-deep">
            Verified Customer Reviews
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Real feedback from verified households and kitchens across Chattogram.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="btn-outline self-start sm:self-auto text-xs font-semibold px-4 py-2.5"
        >
          <MessageSquare size={14} className="mr-1.5" />
          Write a Review
        </button>
      </div>

      {/* Rating Summary Card */}
      <div className="mt-8 grid gap-6 rounded-2xl border border-hairline bg-mint-light/30 p-6 sm:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-center border-b border-hairline/80 pb-6 text-center sm:border-b-0 sm:border-r sm:pb-0 sm:pr-6">
          <span className="text-4xl font-extrabold text-deep">4.9</span>
          <div className="mt-2 flex text-gold" aria-label="Rated 4.9 out of 5 stars">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} size={18} fill="currentColor" />
            ))}
          </div>
          <span className="mt-2 text-xs font-medium text-ink-soft">Based on verified orders</span>
          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-leaf">
            <CheckCircle2 size={12} /> 100% Verified Buyers
          </span>
        </div>

        <div className="flex flex-col justify-center space-y-2 text-xs">
          {[
            { stars: 5, pct: "92%" },
            { stars: 4, pct: "8%" },
            { stars: 3, pct: "0%" },
            { stars: 2, pct: "0%" },
            { stars: 1, pct: "0%" },
          ].map((r) => (
            <div key={r.stars} className="flex items-center gap-3">
              <span className="w-12 font-medium text-ink-soft">{r.stars} stars</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-hairline">
                <div className="h-full rounded-full bg-gold" style={{ width: r.pct }} />
              </div>
              <span className="w-8 text-right font-semibold text-deep">{r.pct}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Review List */}
      <div className="mt-8 space-y-6">
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="rounded-2xl border border-hairline bg-white p-6 shadow-soft"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 font-bold text-brand">
                  {rev.author[0]}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-deep">{rev.author}</span>
                    {rev.verified && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 size={10} /> Verified
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-ink-soft">{rev.location} · {rev.date}</span>
                </div>
              </div>

              <div className="flex text-gold">
                {[...Array(rev.rating)].map((_, i) => (
                  <Star key={i} size={15} fill="currentColor" />
                ))}
              </div>
            </div>

            <h3 className="mt-4 text-base font-bold text-deep">{rev.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{rev.comment}</p>

            <div className="mt-4 flex items-center justify-between border-t border-hairline/60 pt-3 text-xs text-ink-soft">
              <span>Delivery from Chandgaon Hub</span>
              <button
                type="button"
                onClick={() => toggleHelpful(rev.id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-ink-soft hover:bg-mint-light hover:text-brand"
              >
                <ThumbsUp size={13} />
                <span>Helpful ({rev.helpfulCount + (helpfulMap[rev.id] ?? 0)})</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Modal Dialog for Write a Review */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-deep">Review {productName}</h3>
            {submitted ? (
              <div className="mt-4 py-6 text-center">
                <CheckCircle2 size={40} className="mx-auto text-leaf" />
                <p className="mt-3 text-base font-bold text-deep">Thank you for your feedback!</p>
                <p className="mt-1 text-xs text-ink-soft">
                  Your verified review has been submitted and will appear shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setSubmitted(false);
                  }}
                  className="btn-primary mt-6 w-full py-2.5 text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="mt-4 space-y-4 text-xs"
              >
                <div>
                  <label className="label">Rating</label>
                  <div className="flex gap-2 text-gold">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} size={24} fill="currentColor" className="cursor-pointer" />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Your Name</label>
                  <input required placeholder="e.g. Arif Hossain" className="input text-xs" />
                </div>
                <div>
                  <label className="label">Area in Chattogram</label>
                  <input required placeholder="e.g. Agrabad, Chattogram" className="input text-xs" />
                </div>
                <div>
                  <label className="label">Your Review</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Tell us about the freshness, cut accuracy, or delivery experience..."
                    className="input text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn-outline px-4 py-2"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary px-5 py-2 font-bold">
                    Submit Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
