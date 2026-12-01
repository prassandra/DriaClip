import React from 'react';
import { createPortal } from 'react-dom';
import { X, Download, Film, Archive, AlertCircle, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { GeneratedClip } from '../types/driaclip';
import { Language } from '../i18n/translations';
import { formatTimeCode } from '../services/videoClipper';
import { AdSenseSlot } from './AdSenseSlot';

export interface DownloadConfirmModalProps {
  isOpen: boolean;
  mode: 'single' | 'zip';
  clip?: GeneratedClip | null;
  totalClipsCount?: number;
  sourceTitle?: string;
  isDownloading: boolean;
  progress: number;
  error?: string | null;
  lang: Language;
  onConfirmDownload: () => void;
  onClose: () => void;
}

export const DownloadConfirmModal: React.FC<DownloadConfirmModalProps> = ({
  isOpen,
  mode,
  clip,
  totalClipsCount = 0,
  sourceTitle,
  isDownloading,
  progress,
  error,
  lang,
  onConfirmDownload,
  onClose,
}) => {
  if (!isOpen || typeof document === 'undefined') return null;
  const isId = lang === 'id';

  const hasImageOverlay =
    clip &&
    clip.watermark !== false &&
    (clip.watermarkMode === 'image' || clip.watermarkMode === 'both') &&
    !!clip.watermarkImageDataUrl;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 animate-in fade-in duration-200 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-confirm-title"
      data-testid="download-confirm-modal"
    >
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-visible my-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-t-2xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
              {mode === 'zip' ? <Archive className="h-4 w-4" /> : <Film className="h-4 w-4" />}
            </div>
            <div className="min-w-0">
              <h3
                id="download-confirm-title"
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate"
              >
                {mode === 'zip'
                  ? isId
                    ? `Siap Mengunduh ${totalClipsCount} Klip (ZIP)`
                    : `Ready to Download ${totalClipsCount} Clips (ZIP)`
                  : isId
                  ? 'Konfirmasi Unduh Klip Video MP4'
                  : 'Confirm MP4 Clip Download'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {mode === 'zip'
                  ? sourceTitle || 'DriaClip Batch Export'
                  : clip?.title || 'DriaClip MP4'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDownloading}
            aria-label={isId ? 'Tutup popup unduh' : 'Close download popup'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Ad directly ABOVE "Mulai Unduh Sekarang" button, zero padding inside ad wrapper */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* AdSense Slot at the top above the download button (zero padding, auto-sizing) */}
          <div className="w-full p-0 overflow-visible" data-testid="download-modal-ad-top">
            <AdSenseSlot slotId="5462390377" format="auto" compact />
          </div>

          {/* Summary metadata strip */}
          {mode === 'single' && clip ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 font-mono text-slate-700 dark:text-slate-300">
                <span className="px-2 py-0.5 rounded bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 font-bold">
                  {clip.aspectRatio}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-bold">
                  {clip.exportQuality}
                </span>
                <span>
                  {formatTimeCode(clip.startTime)} - {formatTimeCode(clip.endTime)} ({clip.duration}s)
                </span>
              </div>

              {clip.watermark !== false && (
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {hasImageOverlay ? (
                    <>
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>
                        {clip.watermarkMode === 'both'
                          ? isId
                            ? 'Watermark Gambar + Teks'
                            : 'Image + Text Watermark'
                          : isId
                          ? 'Watermark Gambar'
                          : 'Image Watermark'}
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{clip.watermarkText || 'DriaClip'}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>{isId ? 'Paket Arsip ZIP + Manifest' : 'ZIP Archive Bundle + Manifest'}</span>
              <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                {totalClipsCount} {isId ? 'Klip' : 'Clips'}
              </span>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Progress Bar when processing */}
          {isDownloading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono text-violet-700 dark:text-violet-300 font-bold">
                <span>
                  {mode === 'zip'
                    ? isId
                      ? 'Membuat Paket ZIP...'
                      : 'Creating ZIP Bundle...'
                    : isId
                    ? 'Memproses & Mengunduh Video...'
                    : 'Rendering & Downloading Video...'}
                </span>
                <span>{Math.max(5, progress)}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-400 transition-all duration-200"
                  style={{ width: `${Math.max(5, progress)}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Buttons Directly Below the Ad */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onConfirmDownload}
              disabled={isDownloading}
              data-testid="start-download-now-btn"
              className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-500 hover:to-indigo-500 text-sm font-extrabold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60"
            >
              {isDownloading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>
                    {isId
                      ? `Sedang Mengunduh (${Math.max(5, progress)}%)...`
                      : `Downloading (${Math.max(5, progress)}%)...`}
                  </span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>{isId ? 'Mulai Unduh Sekarang' : 'Start Download Now'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={isDownloading}
              className="px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-40"
            >
              {isId ? 'Batal' : 'Cancel'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
