import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Smartphone,
  X,
} from 'lucide-react';
import { DownloadModalContext, OwnerSettings } from '../types';
import {
  APK_DOWNLOAD_FILENAME,
  isCrossOriginUrl,
  resolveApkDownloadUrl,
  sanitizeExternalUrl,
} from '../lib/storage';

interface DownloadAppModalProps {
  context: DownloadModalContext;
  settings: OwnerSettings;
  onClose: () => void;
}

export const DownloadAppModal: React.FC<DownloadAppModalProps> = ({
  context,
  settings,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (!context.open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [context.open, onClose]);

  if (!context.open) return null;

  const resolvedApkUrl = resolveApkDownloadUrl(settings.apkDownloadUrl);
  const safeLiveUrl = sanitizeExternalUrl(settings.liveAppUrl);
  const isWebAppIntent = context.intent === 'webapp' && Boolean(safeLiveUrl);

  const qrTargetUrl = isWebAppIntent
    ? safeLiveUrl
    : resolvedApkUrl.startsWith('/') && typeof window !== 'undefined'
    ? `${window.location.origin}${resolvedApkUrl}`
    : resolvedApkUrl;

  const isExternalApk = isCrossOriginUrl(resolvedApkUrl);

  const handleDownloadClicked = () => {
    setRetrying(true);
    window.setTimeout(() => setRetrying(false), 1800);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrTargetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-[94vw] max-w-lg max-h-[88vh] flex flex-col rounded-[16px] bg-[#171E26] border border-white/[0.12] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-5 sm:p-6 pb-4 border-b border-white/[0.08] shrink-0">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.05em] text-[#5EC2B1] uppercase">
              <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Sahayak · Andaman &amp; Nicobar Islands</span>
            </p>
            <h2
              id="download-modal-title"
              className="mt-1.5 font-display text-lg sm:text-2xl font-bold text-[#F5F3EE]"
            >
              {isWebAppIntent ? 'Opening Sahayak Web App' : 'Downloading Sahayak App'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-[#9AA8B6] hover:text-[#F5F3EE] hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            aria-label="Close download modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Selected Worker Note when triggered from Book on Sahayak App */}
          {context.worker && (
            <div className="rounded-[12px] bg-[#0F1419] border border-[#5EC2B1]/25 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-[#8E9CA9]">Ready to Book on Sahayak App</p>
                <p className="font-display text-sm font-bold text-[#F5F3EE] truncate">
                  {context.worker.fullName} · {context.worker.category}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#5EC2B1] shrink-0 tabular-nums">
                ID: {context.worker.workerId}
              </span>
            </div>
          )}

          {/* Status Confirmation */}
          <div className="rounded-[12px] bg-[#10B981]/10 border border-[#10B981]/25 p-4 flex items-start gap-3">
            <CheckCircle2
              className="h-5 w-5 text-[#10B981] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-sm text-[#D6E6DF]">
              <p className="font-semibold text-[#F5F3EE]">
                {isWebAppIntent
                  ? 'Opening the live Sahayak Web App in a new tab.'
                  : `Your download for ${APK_DOWNLOAD_FILENAME} has started.`}
              </p>
              <p className="mt-1 text-xs text-[#A8C2B8]">
                {isWebAppIntent
                  ? 'You can also install the Android APK below for quick access on your phone.'
                  : `${settings.appVersionLabel || 'v1.0 • 26.4 MB • Android'} · Follow the 2 easy steps below once the download finishes.`}
              </p>
            </div>
          </div>

          {/* 2 Simple Installation Steps */}
          <div>
            <h3 className="font-display text-sm font-bold text-[#F5F3EE] mb-3">
              Simple Install Steps
            </h3>
            <ol className="space-y-2.5 text-sm text-[#C7D3DF]">
              <li className="flex items-start gap-3 rounded-[12px] bg-[#0F1419] border border-white/[0.06] px-4 py-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#5EC2B1]/15 font-mono text-xs font-bold text-[#5EC2B1]">
                  1
                </span>
                <span>
                  Check your browser <strong className="text-[#F5F3EE]">Downloads</strong> or
                  notification bar for{' '}
                  <code className="font-mono text-[#5EC2B1]">{APK_DOWNLOAD_FILENAME}</code>.
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-[12px] bg-[#0F1419] border border-white/[0.06] px-4 py-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#5EC2B1]/15 font-mono text-xs font-bold text-[#5EC2B1]">
                  2
                </span>
                <span>
                  Tap the downloaded file and select{' '}
                  <strong className="text-[#F5F3EE]">Install</strong> (if asked, allow installing
                  apps from your browser).
                </span>
              </li>
            </ol>
          </div>

          {/* Actions + Android QR Code */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center pt-1">
            <div className="sm:col-span-7 flex flex-col gap-2.5">
              <a
                href={resolvedApkUrl}
                target={isExternalApk ? '_blank' : undefined}
                download={isExternalApk ? undefined : APK_DOWNLOAD_FILENAME}
                rel="noopener noreferrer"
                onClick={handleDownloadClicked}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-[#F5F3EE] hover:bg-white text-[#0F1419] font-display font-semibold text-sm transition-colors cursor-pointer"
              >
                {retrying ? (
                  <>
                    <Check className="h-4 w-4 text-[#10B981] shrink-0" aria-hidden="true" />
                    <span>Download Triggered</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Try Download Again</span>
                  </>
                )}
              </a>

              {safeLiveUrl && (
                <a
                  href={safeLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-[#F5F3EE] font-display font-semibold text-sm transition-colors"
                >
                  <ExternalLink className="h-4 w-4 text-[#5EC2B1] shrink-0" aria-hidden="true" />
                  <span>Open Sahayak Web App</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleCopyLink}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F1419] border border-white/[0.08] hover:border-[#5EC2B1]/45 text-xs sm:text-sm font-medium text-[#C5D1DD] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>Download Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#5EC2B1]" />
                    <span>Copy APK Download Link</span>
                  </>
                )}
              </button>
            </div>

            <div className="sm:col-span-5 flex flex-col items-center justify-center p-4 rounded-[14px] bg-[#0F1419] border border-white/[0.08]">
              <div className="p-2.5 rounded-[10px] bg-white">
                <QRCodeSVG
                  value={qrTargetUrl}
                  size={112}
                  bgColor="#FFFFFF"
                  fgColor="#0F1419"
                  level="M"
                />
              </div>
              <p className="mt-2 text-[11px] text-[#9AA8B6] text-center">
                Scan on Android to download
              </p>
            </div>
          </div>
        </div>

        {/* Clean Modal Footer with Close Button */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-white/[0.08] bg-[#131920] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 min-h-[42px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-sm font-semibold text-[#F5F3EE] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
