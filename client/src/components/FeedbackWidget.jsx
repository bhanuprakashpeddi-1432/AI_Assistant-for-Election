/**
 * @fileoverview User Feedback Widget using Firebase Firestore.
 *
 * Collects star ratings and optional comments from users, persists them to
 * Firestore via the firebase.js module, and tracks submission events in
 * Firebase Analytics. Renders as a collapsible card in the UI.
 *
 * @module components/FeedbackWidget
 */
import React, { useState, useCallback } from 'react';
import { Star, Send, CheckCircle, MessageCircle } from 'lucide-react';
import { saveFeedback, trackEvent } from '../firebase.js';

/**
 * Star rating input component.
 * @param {{ value: number, onChange: (n: number) => void }} props
 */
const StarRating = ({ value, onChange }) => (
  <div
    role="radiogroup"
    aria-label="Rating"
    style={{ display: 'flex', gap: 4 }}
  >
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        role="radio"
        aria-checked={n <= value}
        aria-label={`${n} star${n > 1 ? 's' : ''}`}
        onClick={() => onChange(n)}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 2,
          minHeight: 'unset',
          minWidth: 'unset',
          transition: 'transform 0.15s ease',
          transform: n <= value ? 'scale(1.15)' : 'scale(1)',
        }}
      >
        <Star
          size={22}
          fill={n <= value ? 'var(--color-gold)' : 'none'}
          stroke={n <= value ? 'var(--color-gold)' : '#c8bfaf'}
          strokeWidth={1.5}
        />
      </button>
    ))}
  </div>
);

/**
 * Feedback Widget — a floating card that collects user feedback and stores
 * it in Firebase Firestore.
 */
const FeedbackWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /**
   * Submit the feedback to Firestore and track the event.
   * @param {React.FormEvent} e
   */
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (rating === 0) return;
    setSubmitting(true);
    try {
      await saveFeedback({
        rating,
        comment: comment.trim(),
        page: window.location.pathname,
        userAgent: navigator.userAgent,
      });
      setSubmitted(true);
      trackEvent('feedback_widget_submitted', { rating });
    } catch {
      // saveFeedback already logs the error
    } finally {
      setSubmitting(false);
    }
  }, [rating, comment]);

  if (!isOpen) {
    return (
      <button
        onClick={() => { setIsOpen(true); trackEvent('feedback_widget_opened'); }}
        aria-label="Give feedback"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 1000,
          width: 48,
          height: 48,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--color-navy), var(--color-navy-light))',
          color: 'var(--color-gold-light)',
          border: '2px solid var(--color-gold)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 16px rgba(26,43,60,0.25)',
          transition: 'transform 0.2s, box-shadow 0.2s',
          minHeight: 'unset',
          minWidth: 'unset',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.1)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
      >
        <MessageCircle size={22} />
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Feedback form"
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 1000,
        width: 320,
        background: '#fff',
        borderRadius: 14,
        border: '1px solid #ddd6c8',
        boxShadow: '0 8px 32px rgba(26,43,60,0.15), 0 2px 8px rgba(0,0,0,0.06)',
        overflow: 'hidden',
        animation: 'fadeSlideUp 0.3s ease',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '14px 18px',
          background: 'linear-gradient(135deg, var(--color-navy), var(--color-navy-light))',
          color: '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontFamily: 'var(--font-serif)', fontSize: 15, fontWeight: 700 }}>
          Rate Your Experience
        </span>
        <button
          onClick={() => setIsOpen(false)}
          aria-label="Close feedback form"
          style={{
            background: 'none',
            border: 'none',
            color: '#fff',
            cursor: 'pointer',
            fontSize: 18,
            padding: 0,
            minHeight: 'unset',
            minWidth: 'unset',
            lineHeight: 1,
            opacity: 0.7,
          }}
        >
          ×
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: '18px' }}>
        {submitted ? (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <CheckCircle size={36} color="var(--color-gold)" strokeWidth={1.5} />
            <p
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 15,
                fontWeight: 700,
                color: 'var(--color-navy)',
                margin: '12px 0 4px',
              }}
            >
              Thank you!
            </p>
            <p style={{ fontSize: 12, color: 'var(--color-subtle)', margin: 0 }}>
              Your feedback helps us improve the platform.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p
              style={{
                fontSize: 13,
                color: 'var(--color-foreground)',
                fontFamily: 'var(--font-sans)',
                margin: '0 0 12px',
              }}
            >
              How would you rate this platform?
            </p>

            <StarRating value={rating} onChange={setRating} />

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your thoughts (optional)..."
              aria-label="Feedback comment"
              rows={3}
              style={{
                width: '100%',
                marginTop: 14,
                padding: '10px 12px',
                border: '1.5px solid #c8bfaf',
                borderRadius: 8,
                fontFamily: 'var(--font-sans)',
                fontSize: 13,
                resize: 'vertical',
                outline: 'none',
                transition: 'border-color 0.2s',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => { e.target.style.borderColor = 'var(--color-navy)'; }}
              onBlur={(e) => { e.target.style.borderColor = '#c8bfaf'; }}
            />

            <button
              type="submit"
              disabled={rating === 0 || submitting}
              style={{
                marginTop: 12,
                width: '100%',
                padding: '10px 0',
                background: rating > 0 ? 'var(--color-navy)' : '#e0dcd4',
                color: rating > 0 ? '#fff' : '#999',
                border: 'none',
                borderRadius: 8,
                fontFamily: 'var(--font-sans)',
                fontSize: 13,
                fontWeight: 600,
                cursor: rating > 0 ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'background 0.2s, opacity 0.2s',
                opacity: submitting ? 0.6 : 1,
              }}
            >
              <Send size={14} />
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        )}
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default FeedbackWidget;
