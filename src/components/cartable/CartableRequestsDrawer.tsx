import React, { useState, useRef, useEffect } from 'react';
import { CartableRequest, RequestStatus } from '../../types';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { formatJalaliDateTime } from '../../utils/jalaliDate';
import {
  Inbox,
  Search,
  User,
  X,
  ChevronLeft,
  Pin,
  PinOff,
  ChevronsLeft,
} from 'lucide-react';

export interface ApplicantGroupSummary {
  applicantId: string;
  fullName: string;
  roleTitle: string;
  totalCount: number;
  activeRequests: CartableRequest[];
  closedRequests: CartableRequest[];
  hasUnread: boolean;
}

interface CartableRequestsDrawerProps {
  isOfficial: boolean;
  mobilePane: 'list' | 'detail';
  viewMode: 'applicants' | 'all_requests';
  selectedReqId: string | null;
  selectedApplicantId: string | null;
  searchQuery: string;
  applicantGroups: ApplicantGroupSummary[];
  filteredRequestsList: CartableRequest[];
  unreadCount: number;
  getStatusText: (status: RequestStatus) => { label: string; color: string };
  onSelectApplicant: (applicantId: string | null) => void;
  onSelectRequest: (requestId: string) => void;
  onSearchChange: (q: string) => void;
}

export const CartableRequestsDrawer: React.FC<CartableRequestsDrawerProps> = ({
  isOfficial,
  mobilePane,
  viewMode,
  selectedReqId,
  selectedApplicantId,
  searchQuery,
  applicantGroups,
  filteredRequestsList,
  unreadCount,
  getStatusText,
  onSelectApplicant,
  onSelectRequest,
  onSearchChange,
}) => {
  // Desktop state: partially open (215px) by default so requests remain visible,
  // and smoothly expands wider (380px-400px) on mouse hover or focus.
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const isExpanded = hovered || pinned || searchFocused;

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  const handleMouseEnter = () => {
    clearCloseTimer();
    setHovered(true);
  };

  const handleMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setHovered(false);
    }, 150);
  };

  const renderPanelContent = (isDesktopDrawer: boolean) => {
    const showFullDetails = !isDesktopDrawer || isExpanded;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-slate-900">
        {/* Drawer Header */}
        <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative w-7 h-7 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Inbox className="w-4 h-4" />
              {!showFullDetails && unreadCount > 0 && (
                <span className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-black text-slate-900 dark:text-white truncate">
                فهرست درخواست‌ها ({toPersianNumbers(filteredRequestsList.length)})
              </h2>
              {showFullDetails && unreadCount > 0 && (
                <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                  {toPersianNumbers(unreadCount)} پیام خوانده‌نشده
                </p>
              )}
            </div>
          </div>

          {isDesktopDrawer && (
            showFullDetails ? (
              <button
                type="button"
                onClick={() => setPinned(prev => !prev)}
                title={pinned ? 'بازگشت به حالت جمع‌شونده با موس' : 'ثابت نگه‌داشتن حالت باز'}
                className={`p-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                  pinned
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                {pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
              </button>
            ) : (
              <span
                className="p-1 rounded-md text-slate-400 dark:text-slate-500 shrink-0"
                title="برای مشاهده کامل موس را اینجا نگه دارید"
              >
                <ChevronsLeft className="w-4 h-4" />
              </span>
            )
          )}
        </div>

        {/* Search Input Only (No extra filter tabs) */}
        <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          {selectedApplicantId && (
            <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-lg text-[10.5px] text-emerald-700 dark:text-emerald-300 font-bold">
              <span className="truncate">متقاضی انتخاب‌شده</span>
              <button
                type="button"
                onClick={() => onSelectApplicant(null)}
                className="p-0.5 hover:bg-emerald-500/20 rounded transition-colors text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
                title="نمایش همه متقاضیان"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="relative">
            <input
              type="text"
              placeholder={showFullDetails ? 'جستجو در عنوان یا کد پیگیری...' : 'جستجو...'}
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className="w-full pl-2.5 pr-7 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2" />
          </div>
        </div>

        {/* Scrollable Items */}
        {isOfficial && viewMode === 'applicants' && !selectedApplicantId ? (
          <div className="divide-y divide-slate-200/60 dark:divide-slate-800 flex-1 overflow-y-auto">
            {showFullDetails && (
              <div className="px-3 py-2 bg-slate-100/80 dark:bg-slate-900/80 text-[10.5px] text-slate-600 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
                متقاضیان (برای مشاهده پرونده‌ها کلیک کنید):
              </div>
            )}
            {applicantGroups.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 space-y-2">
                <Inbox className="w-6 h-6 mx-auto text-slate-400" />
                <p>موردی یافت نشد.</p>
              </div>
            ) : (
              applicantGroups.map(group => (
                <button
                  type="button"
                  key={group.applicantId}
                  onClick={() => onSelectApplicant(group.applicantId)}
                  className="w-full p-2.5 text-right hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <h3 className="text-xs font-extrabold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                          {group.fullName}
                        </h3>
                        {group.hasUnread && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                        )}
                      </div>
                      {showFullDetails && (
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {group.roleTitle}
                        </p>
                      )}
                    </div>
                  </div>

                  {showFullDetails ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 tabular-nums">
                        {toPersianNumbers(group.activeRequests.length)} فعال
                      </span>
                      <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-0.5 transition-transform" />
                    </div>
                  ) : (
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                      {toPersianNumbers(group.activeRequests.length)}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200/60 dark:divide-slate-800 flex-1 overflow-y-auto">
            {filteredRequestsList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 space-y-2">
                <Inbox className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
                <p>درخواستی یافت نشد.</p>
              </div>
            ) : (
              filteredRequestsList.map(req => {
                const isSelected = selectedReqId === req.id;
                const statusMeta = getStatusText(req.status);
                const isUnread = isOfficial ? req.hasUnreadSupervisor : req.hasUnreadApplicant;
                const cleanTrackingCode = toPersianNumbers(
                  req.trackingNumber.replace('TRK-1403-', '').replace('TRK-', '')
                );

                return (
                  <button
                    type="button"
                    key={req.id}
                    onClick={() => {
                      onSelectRequest(req.id);
                      if (isDesktopDrawer && !pinned) {
                        setHovered(false);
                        setSearchFocused(false);
                      }
                    }}
                    className={`w-full p-2.5 text-right transition-colors flex flex-col gap-1 cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/85 dark:bg-emerald-950/35 ring-1 ring-inset ring-emerald-500/35'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10.5px] gap-1.5">
                      <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 min-w-0">
                        <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-bold truncate">
                          #{cleanTrackingCode}
                        </span>
                        {showFullDetails && (
                          <>
                            <span>·</span>
                            <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                              {req.categoryTitle ? req.categoryTitle.split(' ')[0] : 'خدمات'}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-rose-500 shrink-0"
                            title="پیام جدید"
                          />
                        )}
                        <span
                          className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${statusMeta.color}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 leading-snug">
                      {req.title}
                    </h3>

                    {showFullDetails && (
                      <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400 font-medium pt-0.5">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                          {req.applicantName}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatJalaliDateTime(req.updatedAt, { numeric: true, showTime: false })}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile List Pane (< lg) */}
      <div
        className={`${
          mobilePane === 'list' ? 'flex' : 'hidden'
        } lg:hidden w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex-col max-h-[75vh]`}
      >
        {renderPanelContent(false)}
      </div>

      {/* Desktop Partially-Open Right List + Smooth Expand on Hover (>= lg) */}
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="hidden lg:block relative w-[210px] xl:w-[225px] shrink-0 self-stretch z-30"
      >
        <div
          className={`absolute top-0 right-0 bottom-0 rounded-2xl border bg-white dark:bg-slate-900 overflow-hidden transition-all duration-200 ease-out origin-right ${
            isExpanded
              ? 'w-[375px] xl:w-[400px] border-emerald-500/40 dark:border-emerald-500/35 shadow-[0_18px_42px_-14px_rgba(7,30,23,0.38)]'
              : 'w-[210px] xl:w-[225px] border-slate-200 dark:border-slate-800 shadow-xs'
          }`}
        >
          {renderPanelContent(true)}
        </div>
      </div>
    </>
  );
};
