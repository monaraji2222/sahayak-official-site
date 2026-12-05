import React, { useEffect, useState } from 'react';
import { FileImage, RotateCcw, ShieldCheck, X, ZoomIn, ZoomOut } from 'lucide-react';
import { WorkerProfile } from '../../types';

interface KycViewerModalProps {
  worker: WorkerProfile | null;
  onClose: () => void;
}

export const KycViewerModal: React.FC<KycViewerModalProps> = ({ worker, onClose }) => {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setZoom(1);
    if (!worker) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [worker, onClose]);

  if (!worker) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kyc-viewer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[94vw] max-w-4xl max-h-[88vh] flex flex-col rounded-[16px] bg-[#171E26] border border-white/[0.12] shadow-2xl overflow-hidden my-auto">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/[0.08] bg-[#121820] shrink-0">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5EC2B1] uppercase tracking-[0.05em]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>KYC Document Inspection · {worker.kycIdType || 'Government ID'}</span>
            </p>
            <h2
              id="kyc-viewer-title"
              className="mt-0.5 font-display text-base sm:text-lg font-bold text-[#F5F3EE] truncate"
            >
              {worker.fullName}{' '}
              <span className="font-mono text-sm text-[#5EC2B1] ml-1.5">
                ({worker.workerId})
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#0F1419] border border-white/[0.1] p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg text-[#C5D1DD] hover:text-[#F5F3EE] hover:bg-white/[0.08] cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="px-2 font-mono text-xs text-[#F5F3EE] tabular-nums min-w-[48px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg text-[#C5D1DD] hover:text-[#F5F3EE] hover:bg-white/[0.08] cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg text-[#9AA8B6] hover:text-[#F5F3EE] hover:bg-white/[0.08] cursor-pointer"
                aria-label="Reset zoom"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-xl text-[#9AA8B6] hover:text-[#F5F3EE] hover:bg-white/[0.08] cursor-pointer shrink-0"
              aria-label="Close KYC viewer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Side-by-Side Front & Back ID Panels */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5 overflow-y-auto flex-1">
          {[
            { label: 'Front Side ID', url: worker.kycFrontUrl },
            { label: 'Back Side ID', url: worker.kycBackUrl },
          ].map((side) => (
            <div
              key={side.label}
              className="rounded-[14px] bg-[#0F1419] border border-white/[0.08] overflow-hidden flex flex-col"
            >
              <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
                <span className="font-display text-xs font-bold text-[#F5F3EE] uppercase tracking-wide">
                  {side.label}
                </span>
                <span className="text-[11px] text-[#8E9CA9]">
                  {worker.kycIdType || 'ID Card'}
                </span>
              </div>

              <div className="p-4 flex-1 min-h-[220px] max-h-[380px] overflow-auto flex items-center justify-center bg-[#0B0F14]">
                {side.url ? (
                  <img
                    src={side.url}
                    alt={`${worker.fullName} — ${side.label}`}
                    referrerPolicy="no-referrer"
                    onClick={() => setZoom((z) => (z === 1 ? 1.75 : 1))}
                    style={{
                      transform: `scale(${zoom})`,
                      transformOrigin: 'center center',
                    }}
                    className="max-h-[340px] w-auto object-contain rounded-[10px] transition-transform duration-150 cursor-zoom-in"
                  />
                ) : (
                  <div className="text-center p-6">
                    <FileImage
                      className="h-10 w-10 text-[#4F5D6B] mx-auto"
                      aria-hidden="true"
                    />
                    <p className="mt-2.5 text-sm font-medium text-[#9AA8B6]">
                      No {side.label} uploaded yet
                    </p>
                    <p className="mt-1 text-xs text-[#6E7D8C]">
                      Use Edit Details on this worker to upload or attach their {side.label}.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Close Action for Easy Thumb Reach on Mobile */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.08] bg-[#121820] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-bold text-sm cursor-pointer transition-colors"
          >
            Close ID Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
