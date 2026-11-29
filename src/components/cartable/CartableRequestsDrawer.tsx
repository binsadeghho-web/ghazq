import React, { useState, useRef, useEffect } from 'react';
import { CartableRequest, RequestStatus } from '../../types';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { formatJalaliDateTime } from '../../utils/jalaliDate';
import { CartableCategoryItem } from './cartableTypes';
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
  categoryFilter: 'all' | string;
  statusFilter: 'all' | RequestStatus;
  categoriesDisabled: boolean;
  activeCategories: CartableCategoryItem[];
  applicantGroups: ApplicantGroupSummary[];
  filteredRequestsList: CartableRequest[];
  totalRequestsCount: number;
  unreadCount: number;
  getStatusText: (status: RequestStatus) => { label: string; color: string };
  onSelectApplicant: (applicantId: string | null) => void;
  onSelectRequest: (requestId: string) => void;
  onSearchChange: (q: string) => void;
  onCategoryFilterChange: (cat: 'all' | string) => void;
  onStatusFilterChange: (status: 'all' | RequestStatus) => void;
}

export const CartableRequestsDrawer: React.FC<CartableRequestsDrawerProps> = ({
  isOfficial,
  mobilePane,
  viewMode,
  selectedReqId,
  selectedApplicantId,
  searchQuery,
  categoryFilter,
  statusFilter,
  categoriesDisabled,
  activeCategories,
  applicantGroups,
  filteredRequestsList,
  totalRequestsCount,
  unreadCount,
  getStatusText,
  onSelectApplicant,
  onSelectRequest,
  onSearchChange,
  onCategoryFilterChange,
  onStatusFilterChange,
}) => {
  // Desktop collapsible state: collapsed by default! Opens smoothly on hover, closes when mouse leaves.
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const isOpen = hovered || pinned || searchFocused;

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

  const statusTabs: Array<{ key: 'all' | RequestStatus; label: string }> = [
    { key: 'all', label: 'همه' },
    { key: 'pending', label: 'جدید' },
    { key: 'in_progress', label: 'جاری' },
    { key: 'archived', label: 'مختومه' },
  ];

  const renderPanelContent = (isDesktopDrawer: boolean) => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900">
      {/* Drawer Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Inbox className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-black text-slate-900 dark:text-white truncate">
              فهرست درخواست‌ها ({toPersianNumbers(filteredRequestsList.length)})
            </h2>
            {unreadCount > 0 && (
              <p className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                {toPersianNumbers(unreadCount)} پیام خوانده‌نشده
              </p>
            )}
          </div>
        </div>

        {isDesktopDrawer && (
          <button
            type="button"
            onClick={() => setPinned(prev => !prev)}
            title={pinned ? 'بازگشت به حالت بازشونده با موس' : 'ثابت نگه‌داشتن فهرست'}
            className={`p-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
              pinned
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            {pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Search + Compact Filters */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
        {selectedApplicantId && (
          <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 rounded-xl text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">
            <span>فیلتر متقاضی انتخاب‌شده</span>
            <button
              type="button"
              onClick={() => onSelectApplicant(null)}
              className="p-0.5 hover:bg-emerald-500/20 rounded-md transition-colors text-slate-500 dark:text-slate-300 cursor-pointer"
              title="نمایش همه متقاضیان"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="relative">
          <input
            type="text"
            placeholder="جستجو در عنوان، کد پیگیری..."
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="w-full pl-3 pr-8 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
        </div>

        {/* Compact Status Filter Strip */}
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg text-[11px]">
          {statusTabs.map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onStatusFilterChange(tab.key)}
              className={`flex-1 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Category Tabs */}
        {!categoriesDisabled && activeCategories.length > 0 && (
          <div className="flex items-center gap-1 p-1 bg-slate-200/75 dark:bg-slate-800/80 rounded-lg text-[11px] overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => onCategoryFilterChange('all')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap font-bold transition-all cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              همه بخش‌ها
            </button>
            {activeCategories.map(cat => (
              <button
                type="button"
                key={cat.id || cat.key}
                onClick={() => onCategoryFilterChange(cat.key)}
                className={`px-2.5 py-1 rounded-md whitespace-nowrap font-bold transition-all cursor-pointer ${
                  categoryFilter === cat.key
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.title.split(' ')[0]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Items */}
      {isOfficial && viewMode === 'applicants' && !selectedApplicantId ? (
        <div className="divide-y divide-slate-200/60 dark:divide-slate-800 flex-1 overflow-y-auto">
          <div className="px-3 py-2 bg-slate-100/80 dark:bg-slate-900/80 text-[10.5px] text-slate-600 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
            متقاضیان (برای مشاهده پرونده‌ها کلیک کنید):
          </div>
          {applicantGroups.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 space-y-2">
              <Inbox className="w-7 h-7 mx-auto text-slate-400" />
              <p>هیچ متقاضی یافت نشد.</p>
            </div>
          ) : (
            applicantGroups.map(group => (
              <button
                type="button"
                key={group.applicantId}
                onClick={() => onSelectApplicant(group.applicantId)}
                className="w-full p-3 text-right hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-2.5 group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                        {group.fullName}
                      </h3>
                      {group.hasUnread && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {group.roleTitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 tabular-nums">
                    {toPersianNumbers(group.activeRequests.length)} فعال
                  </span>
                  <ChevronLeft className="w-3.5 h-3.5 text-slate-400 group-hover:-translate-x-0.5 transition-transform" />
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-200/60 dark:divide-slate-800 flex-1 overflow-y-auto">
          {filteredRequestsList.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 space-y-2">
              <Inbox className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
              <p>هیچ درخواستی یافت نشد.</p>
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
                  className={`w-full p-3 text-right transition-colors flex flex-col gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/35 ring-1 ring-inset ring-emerald-500/35'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] gap-2">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 min-w-0">
                      <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-bold">
                        #{cleanTrackingCode}
                      </span>
                      <span>·</span>
                      <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                        {req.categoryTitle ? req.categoryTitle.split(' ')[0] : 'خدمات'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isUnread && (
                        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-black">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          <span>جدید</span>
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${statusMeta.color}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 leading-snug">
                    {req.title}
                  </h3>

                  <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400 font-medium">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {req.applicantName}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      {formatJalaliDateTime(req.updatedAt, { numeric: true, showTime: false })}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );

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

      {/* Desktop Collapsible Hover Rail + Auto-Expanding Drawer (>= lg) */}
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="hidden lg:block relative w-[58px] shrink-0 self-stretch z-30"
      >
        {/* Always-visible Slim Visual Cue Rail on the Right Side */}
        <div
          onClick={() => setHovered(true)}
          role="button"
          tabIndex={0}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setHovered(prev => !prev);
            }
          }}
          aria-label="باز کردن فهرست درخواست‌ها"
          className="h-full min-h-[580px] rounded-2xl bg-gradient-to-b from-emerald-950 via-[#0A2920] to-emerald-950 dark:from-slate-900 dark:via-emerald-950/90 dark:to-slate-900 border border-emerald-500/35 shadow-sm flex flex-col items-center justify-between py-4 px-1.5 cursor-pointer select-none group hover:border-amber-400/60 transition-colors"
        >
          {/* Top Indicator: Icon + Unread / Count */}
          <div className="flex flex-col items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center group-hover:bg-amber-400 group-hover:text-stone-950 transition-colors">
              <Inbox className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center tabular-nums shadow-xs">
                  {toPersianNumbers(unreadCount)}
                </span>
              )}
            </div>

            <div className="w-7 h-7 rounded-lg bg-white/10 text-emerald-100 flex items-center justify-center" title="جستجوی درخواست‌ها">
              <Search className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Center Vertical Clear Label */}
          <div className="flex flex-col items-center gap-2.5 my-3">
            <span
              className="text-[11.5px] font-black tracking-wide text-white/95 whitespace-nowrap"
              style={{ writingMode: 'vertical-rl' }}
            >
              فهرست درخواست‌ها و جستجو
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/30 text-amber-200 text-[10px] font-black font-mono tabular-nums">
              {toPersianNumbers(totalRequestsCount)}
            </span>
          </div>

          {/* Bottom Hover Hint */}
          <div className="flex flex-col items-center gap-1 text-emerald-200/80 group-hover:text-amber-300 transition-colors">
            <ChevronsLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-[9px] font-bold text-center leading-tight">
              بازشدن
              <br />
              با موس
            </span>
          </div>
        </div>

        {/* Expanded Floating Drawer Panel anchored on Right Edge */}
        <div
          className={`absolute top-0 right-0 bottom-0 w-[390px] xl:w-[420px] rounded-2xl border border-emerald-500/30 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[0_20px_50px_-15px_rgba(7,30,23,0.45)] overflow-hidden transition-all duration-200 ease-out origin-right ${
            isOpen
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-x-3 pointer-events-none'
          }`}
        >
          {renderPanelContent(true)}
        </div>
      </div>
    </>
  );
};
