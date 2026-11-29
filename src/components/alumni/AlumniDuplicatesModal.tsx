import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { getRoleMetadata } from '../../utils/rbacPolicy';
import {
  X,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  RefreshCw,
  ShieldAlert,
  Phone,
  Hash,
} from 'lucide-react';

interface DuplicateUserLite {
  id: string;
  fullName: string;
  nationalId: string;
  phone: string;
  role: string;
  centerCode?: string;
  hasAccount: boolean;
  version: number;
  createdAt?: string;
}

interface DuplicateGroup {
  type: 'national_id' | 'phone';
  value: string;
  users: DuplicateUserLite[];
}

interface AlumniDuplicatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId?: string;
  onDeduplicated: (deletedCount: number) => Promise<void>;
}

export const AlumniDuplicatesModal: React.FC<AlumniDuplicatesModalProps> = ({
  isOpen,
  onClose,
  currentUserId,
  onDeduplicated,
}) => {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const scanDuplicates = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getDuplicateUsers();
      const loadedGroups: DuplicateGroup[] = [
        ...(Array.isArray(res?.duplicateNationalIds)
          ? res.duplicateNationalIds.map(g => ({
              type: 'national_id' as const,
              value: g.key,
              users: g.users || [],
            }))
          : []),
        ...(Array.isArray(res?.duplicatePhones)
          ? res.duplicatePhones.map(g => ({
              type: 'phone' as const,
              value: g.key,
              users: g.users || [],
            }))
          : []),
      ];
      setGroups(loadedGroups);

      // Suggest keeping the primary record (currentUser, or hasAccount=true, or earliest) and pre-selecting redundant duplicates
      const preselected = new Set<string>();
      loadedGroups.forEach(group => {
        const sorted = [...group.users].sort((a, b) => {
          if (a.id === currentUserId) return -1;
          if (b.id === currentUserId) return 1;
          if (a.hasAccount !== b.hasAccount) return a.hasAccount ? -1 : 1;
          return (a.createdAt || '').localeCompare(b.createdAt || '');
        });
        sorted.slice(1).forEach(dup => {
          if (dup.id !== currentUserId) {
            preselected.add(dup.id);
          }
        });
      });
      setSelectedIds(preselected);
    } catch (err: any) {
      setErrorMsg(err?.message || 'خطا در پایش رکوردهای تکراری');
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (isOpen) {
      setResultMsg(null);
      scanDuplicates();
    }
  }, [isOpen, scanDuplicates]);

  if (!isOpen) return null;

  const toggleSelect = (user: DuplicateUserLite) => {
    if (user.id === currentUserId) return;
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(user.id)) next.delete(user.id);
      else next.add(user.id);
      return next;
    });
  };

  const handleSoftDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    setSubmitting(true);
    setErrorMsg(null);
    setResultMsg(null);

    try {
      // Collect unique userId + version pairs from groups
      const versionMap = new Map<string, number>();
      groups.forEach(g =>
        g.users.forEach(u => {
          versionMap.set(u.id, u.version);
        })
      );

      const removals = Array.from(selectedIds).map(id => ({
        id,
        version: versionMap.get(id) ?? 1,
      }));

      const res = await api.deduplicateUsers(removals);
      const count = res?.deletedCount || 0;
      setResultMsg(`تعداد ${toPersianNumbers(count)} رکورد تکراری با موفقیت حذف نرم و نشست‌های مرتبط ابطال گردید.`);
      await onDeduplicated(count);
      await scanDuplicates();
    } catch (err: any) {
      setErrorMsg(err?.message || 'خطا در حذف رکوردهای تکراری');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-1 sm:p-4 overflow-hidden"
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 w-full max-w-4xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden text-stone-900 dark:text-stone-100"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black">
                پایش و پاک‌سازی اطلاعات تکراری (کد ملی و شماره همراه)
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                جهت یکتا بودن کامل شماره موبایل (ورود با پیامک) و کد ملی در سراسر پایگاه داده
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={scanDuplicates}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>اسکن مجدد</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resultMsg && (
            <div className="p-3 rounded-xl bg-emerald-800 text-white font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{resultMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-stone-500 font-bold">
              در حال بررسی یکتایی کد ملی و شماره همراه در پایگاه داده...
            </div>
          ) : groups.length === 0 ? (
            <div className="py-12 text-center space-y-2.5 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-200 dark:border-emerald-900">
              <CheckCircle2 className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
              <h4 className="text-sm font-black text-emerald-950 dark:text-emerald-200">
                هیچ پرونده یا شماره همراه تکراری یافت نشد
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                تمامی کدهای ملی و شماره‌های همراه فعال در پایگاه داده کاملاً یکتا هستند.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200 leading-relaxed">
                تعداد <strong>{toPersianNumbers(groups.length)} گروه تکراری</strong> شناسایی شد. رکوردهای اضافی به‌صورت پیش‌فرض انتخاب شده‌اند؛ پیش از تایید حذف نرم، فهرست زیر را بررسی فرمایید.
              </div>

              {groups.map((group, gIdx) => (
                <div
                  key={`${group.type}_${group.value}_${gIdx}`}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black">
                      {group.type === 'national_id' ? (
                        <Hash className="w-4 h-4 text-rose-600" />
                      ) : (
                        <Phone className="w-4 h-4 text-amber-700" />
                      )}
                      <span>
                        {group.type === 'national_id' ? 'کد ملی تکراری:' : 'شماره همراه تکراری:'}{' '}
                        <span className="font-mono tabular-nums text-rose-700 dark:text-rose-400">
                          {toPersianNumbers(group.value)}
                        </span>
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-stone-500 tabular-nums">
                      {toPersianNumbers(group.users.length)} رکورد هم‌پوشان
                    </span>
                  </div>

                  <div className="divide-y divide-stone-100 dark:divide-stone-800">
                    {group.users.map(u => {
                      const isSelf = u.id === currentUserId;
                      const checked = selectedIds.has(u.id);
                      const roleTitle = getRoleMetadata(u.role as any)?.title || u.role;

                      return (
                        <label
                          key={u.id}
                          className={`px-4 py-3 flex items-center justify-between gap-3 cursor-pointer ${
                            checked
                              ? 'bg-rose-50/60 dark:bg-rose-950/20'
                              : 'hover:bg-stone-50 dark:hover:bg-stone-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              disabled={isSelf}
                              checked={checked}
                              onChange={() => toggleSelect(u)}
                              className="rounded border-stone-300 text-rose-600 cursor-pointer disabled:opacity-40"
                            />
                            <div className="min-w-0">
                              <div className="font-black text-stone-900 dark:text-stone-100 flex items-center gap-2 flex-wrap">
                                <span>{u.fullName}</span>
                                <span className="text-[10px] font-bold text-stone-500">
                                  ({roleTitle})
                                </span>
                                {isSelf && (
                                  <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400">
                                    [حساب فعلی شما - محافظت‌شده]
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-500 dark:text-stone-400 font-mono tabular-nums mt-0.5 flex flex-wrap gap-3">
                                <span>کد ملی: {toPersianNumbers(u.nationalId)}</span>
                                <span>همراه: {toPersianNumbers(u.phone || '---')}</span>
                                <span>کد مرکز: {u.centerCode || '---'}</span>
                                <span>حساب کاربری: {u.hasAccount ? 'فعال' : 'ندارد'}</span>
                              </div>
                            </div>
                          </div>

                          <span
                            className={`text-[11px] font-bold shrink-0 ${
                              checked
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {checked ? 'انتخاب جهت حذف نرم' : 'نگهداری شود'}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300 tabular-nums">
            {toPersianNumbers(selectedIds.size)} رکورد برای حذف نرم انتخاب شده است
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
            >
              بستن
            </button>
            {groups.length > 0 && (
              <button
                type="button"
                disabled={submitting || selectedIds.size === 0}
                onClick={handleSoftDeleteSelected}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {submitting ? 'در حال پاک‌سازی...' : 'حذف نرم موارد انتخاب‌شده'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
