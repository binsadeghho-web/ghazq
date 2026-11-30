import React, { useState, useEffect } from 'react';
import { api } from '../../../services/apiClient';
import { triggerSafeMediaDownload } from './productUiHelpers';
import { Download, X, Loader2, FileText, Copy, Check, AlertCircle } from 'lucide-react';

interface ProductPdfPreviewModalProps {
  isOpen: boolean;
  fileUrl?: string | null;
  url?: string | null;
  title: string;
  onClose: () => void;
}

export const ProductPdfPreviewModal: React.FC<ProductPdfPreviewModalProps> = ({
  isOpen,
  fileUrl,
  url,
  title,
  onClose,
}) => {
  const resolvedFileUrl = fileUrl || url || null;
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState(true);
  const [isImage, setIsImage] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;

    if (!isOpen || !resolvedFileUrl) {
      setEmbedUrl(null);
      setErrorMsg(null);
      return;
    }

    const loadPreview = async () => {
      setErrorMsg(null);
      if (resolvedFileUrl.startsWith('/api/storage/private/')) {
        try {
          setLoading(true);
          const { blob, contentType } = await api.fetchPrivateFileBlob(resolvedFileUrl);
          if (!active) return;
          objectUrlToRevoke = URL.createObjectURL(blob);
          const lower = resolvedFileUrl.toLowerCase();
          const mime = (contentType || blob.type || '').toLowerCase();
          setIsPdf(mime.includes('pdf') || lower.endsWith('.pdf'));
          setIsImage(mime.startsWith('image/') || /\.(png|jpg|jpeg|webp|svg)$/.test(lower));
          setEmbedUrl(objectUrlToRevoke);
        } catch (err: any) {
          if (active) setErrorMsg(err?.message || 'امکان بارگذاری پیش‌نمایش فایل وجود ندارد.');
        } finally {
          if (active) setLoading(false);
        }
      } else {
        const lower = resolvedFileUrl.toLowerCase();
        setIsPdf(lower.includes('.pdf') || !/\.(png|jpg|jpeg|webp|svg)$/.test(lower));
        setIsImage(/\.(png|jpg|jpeg|webp|svg)$/.test(lower));
        setEmbedUrl(resolvedFileUrl);
      }
    };

    loadPreview();

    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [isOpen, resolvedFileUrl]);

  if (!isOpen || !resolvedFileUrl) return null;

  const isExternalLink = resolvedFileUrl.startsWith('http://') || resolvedFileUrl.startsWith('https://');

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await triggerSafeMediaDownload(resolvedFileUrl, title);
    } catch (err: any) {
      setErrorMsg(err?.message || 'خطا در دانلود فایل.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(resolvedFileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-hidden"
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-t-[26px] sm:rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[94dvh]"
      >
        <div className="px-4 sm:px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-black truncate">{title}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isExternalLink && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="px-3.5 py-1.5 min-h-[36px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>دانلود فایل</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="p-2 min-h-[36px] min-w-[36px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 bg-slate-950 p-3 sm:p-4 flex items-center justify-center overflow-auto">
          {loading ? (
            <div className="py-16 text-center space-y-3 text-slate-300">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-amber-400" />
              <p className="text-xs font-bold">در حال آماده سازی پیش‌نمایش امن فایل...</p>
            </div>
          ) : errorMsg ? (
            <div className="p-6 max-w-md text-center space-y-3 bg-slate-900 rounded-2xl border border-rose-500/30">
              <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
              <p className="text-xs font-bold text-rose-200">{errorMsg}</p>
              <button
                type="button"
                onClick={handleDownload}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
              >
                دانلود مستقیم فایل
              </button>
            </div>
          ) : embedUrl && isImage ? (
            <img src={embedUrl} alt={title} className="max-h-[76dvh] object-contain rounded-xl" />
          ) : embedUrl && isPdf ? (
            <iframe
              src={embedUrl}
              title={title}
              className="w-full h-[76dvh] rounded-xl bg-white border border-slate-700"
            />
          ) : (
            <div className="p-8 text-center space-y-3 bg-slate-900 rounded-2xl border border-slate-800 text-slate-200">
              <FileText className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-xs font-bold">
                این قالب فایل از نمایش مستقیم درون مرورگر پشتیبانی نمی‌کند؛ می‌توانید فایل کامل را دانلود نمایید.
              </p>
              <button
                type="button"
                onClick={handleDownload}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>دانلود فایل</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
