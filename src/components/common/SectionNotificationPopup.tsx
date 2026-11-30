import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, BellRing, Check, X } from 'lucide-react';
import { useSectionNotifications } from '../../context/SectionNotificationsContext';

const toFaDigits = (n: number) => n.toLocaleString('fa-IR');

export const SectionNotificationPopup: React.FC = () => {
  const {
    activePopup,
    unreadNotifications,
    navigateToSection,
    markNotificationSeen,
    dismissPopup,
  } = useSectionNotifications();

  const remainingUnread = Math.max(0, unreadNotifications.length - 1);

  return (
    <AnimatePresence>
      {activePopup && (
        <motion.div
          key={activePopup.signature}
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          dir="rtl"
          role="status"
          aria-live="polite"
          className="fixed bottom-24 sm:bottom-20 lg:bottom-7 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[390px] max-w-[400px] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-rose-200 dark:border-rose-800/70 shadow-2xl shadow-rose-950/15 overflow-hidden"
        >
          {/* Top Accent Strip */}
          <div className="h-1 w-full bg-gradient-to-l from-rose-600 via-rose-500 to-amber-500" />

          <div className="p-4">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-3 min-w-0">
                {/* Pulsing Icon Box */}
                <div className="relative w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400">
                  <BellRing className="w-5 h-5" />
                  <span className="absolute -top-1 -left-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-80" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-600 ring-2 ring-white dark:ring-slate-900" />
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-1.5 mb-0.5">
                    <span className="text-[11px] font-black text-rose-600 dark:text-rose-400">
                      {activePopup.sectionTitle}
                    </span>
                    {remainingUnread > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold border border-rose-200/70 dark:border-rose-800/60 tabular-nums">
                        +{toFaDigits(remainingUnread)} اعلان دیگر
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                    {activePopup.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed line-clamp-2">
                    {activePopup.message}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => dismissPopup(activePopup.signature)}
                title="بستن اعلان"
                className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  markNotificationSeen(activePopup.signature);
                  dismissPopup(activePopup.signature);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>متوجه شدم</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToSection(activePopup.sectionId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-md shadow-emerald-900/15 transition-colors cursor-pointer"
              >
                <span>مشاهده بخش</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
