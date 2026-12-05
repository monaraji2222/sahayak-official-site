import React, { useEffect, useState } from 'react';
import { Delete, Lock, ShieldCheck, X } from 'lucide-react';

interface OwnerPinModalProps {
  open: boolean;
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const OwnerPinModal: React.FC<OwnerPinModalProps> = ({
  open,
  expectedPin,
  onSuccess,
  onClose,
}) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setDigits('');
      setError('');
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (/^\d$/.test(e.key)) {
        setError('');
        setDigits((prev) => {
          if (prev.length >= 6) return prev;
          const next = prev + e.key;
          if (next.length === 6) {
            if (next === expectedPin) {
              setTimeout(() => onSuccess(), 80);
            } else {
              setTimeout(() => {
                setError('Incorrect 6-digit Owner PIN. Please try again.');
                setDigits('');
              }, 120);
            }
          }
          return next;
        });
      } else if (e.key === 'Backspace') {
        setError('');
        setDigits((prev) => prev.slice(0, -1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, expectedPin, onSuccess, onClose]);

  if (!open) return null;

  const handleDigitClick = (digit: string) => {
    setError('');
    if (digits.length >= 6) return;
    const next = digits + digit;
    setDigits(next);
    if (next.length === 6) {
      if (next === expectedPin) {
        setTimeout(() => onSuccess(), 80);
      } else {
        setTimeout(() => {
          setError('Incorrect 6-digit Owner PIN. Please try again.');
          setDigits('');
        }, 120);
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setDigits((prev) => prev.slice(0, -1));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-pin-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[94vw] max-w-sm max-h-[88vh] overflow-y-auto rounded-[16px] bg-[#171E26] border border-white/[0.12] p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#5EC2B1]/15 border border-[#5EC2B1]/30 text-[#5EC2B1]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="owner-pin-title"
                className="font-display text-lg font-bold text-[#F5F3EE]"
              >
                Owner Access
              </h2>
              <p className="text-xs text-[#5EC2B1] truncate">Mohan Prakash · Sahayak Control</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl text-[#9AA8B6] hover:text-[#F5F3EE] hover:bg-white/[0.06] cursor-pointer transition-colors shrink-0"
            aria-label="Close PIN modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-xs text-[#9AA8B6]">
          Enter your 6-digit Owner PIN to manage Sahayak App download links, Firebase Firestore
          sync, verified workers, and customer reviews.
        </p>

        {/* 6-digit PIN Display Slots */}
        <div
          className="mt-5 grid grid-cols-6 gap-2.5"
          aria-label={`Entered ${digits.length} of 6 digits`}
        >
          {Array.from({ length: 6 }).map((_, idx) => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`h-12 rounded-[11px] border flex items-center justify-center font-mono text-lg font-bold transition-colors ${
                  filled
                    ? 'bg-[#172A2E] border-[#5EC2B1] text-[#F5F3EE]'
                    : 'bg-[#0F1419] border-white/[0.1] text-[#667584]'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {error && (
          <p className="mt-3 text-xs font-medium text-rose-400 text-center" role="alert">
            {error}
          </p>
        )}

        {/* Touch-friendly Numeric Keypad */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigitClick(num)}
              className="h-12 rounded-[11px] bg-[#0F1419] hover:bg-[#1E2732] active:scale-[0.97] border border-white/[0.08] font-mono text-base font-semibold text-[#F5F3EE] transition-all cursor-pointer tabular-nums"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits('');
              setError('');
            }}
            className="h-12 rounded-[11px] bg-[#0F1419] hover:bg-[#1E2732] border border-white/[0.08] text-xs font-medium text-[#9AA8B6] hover:text-[#F5F3EE] transition-colors cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigitClick('0')}
            className="h-12 rounded-[11px] bg-[#0F1419] hover:bg-[#1E2732] active:scale-[0.97] border border-white/[0.08] font-mono text-base font-semibold text-[#F5F3EE] transition-all cursor-pointer tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-12 rounded-[11px] bg-[#0F1419] hover:bg-[#1E2732] border border-white/[0.08] flex items-center justify-center text-[#9AA8B6] hover:text-[#F5F3EE] transition-colors cursor-pointer"
            aria-label="Backspace"
          >
            <Delete className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center justify-center gap-1.5 text-[11px] text-[#7E8D9C]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#5EC2B1]" aria-hidden="true" />
          <span>Protected Owner Control · Andaman &amp; Nicobar Islands</span>
        </div>
      </div>
    </div>
  );
};
