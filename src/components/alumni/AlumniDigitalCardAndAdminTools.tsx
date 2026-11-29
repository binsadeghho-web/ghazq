import React, { useState, useEffect, useCallback } from 'react';
import { User } from '../../types';
import { api } from '../../services/apiClient';
import {
  ShieldAlert,
  Lock,
  Eye,
  EyeOff,
  Check,
} from 'lucide-react';

interface AlumniDigitalCardAndAdminToolsProps {
  currentUser: User | null;
  selectedUserForCard?: User | null;
  isOfficial: boolean;
  onUsersImported?: () => void;
}

const SECTION_LABELS: Record<string, string> = {
  dashboard: 'داشبورد و اعلانات',
  cartable: 'کارتابل خدمات اداری',
  courses: 'دوره‌ها و کارگاه‌ها',
  rulings: 'تالار نقد آراء قضایی',
  research: 'شبکه راهبری پژوهش',
  counseling: 'کلینیک خدمات مشاوره',
  welfare: 'تسهیلات و تعاونی رفاهی',
  synergy: 'دیوار هم‌افزایی قضایی',
  alumni: 'کاربران و دانش‌آموختگان',
};

export const AlumniDigitalCardAndAdminTools: React.FC<AlumniDigitalCardAndAdminToolsProps> = ({
  isOfficial,
}) => {
  const [privacySettings, setPrivacySettings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadAdminData = useCallback(async () => {
    try {
      const priv = await api.getAlumniPrivacySettings();
      if (Array.isArray(priv)) setPrivacySettings(priv);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
    const unsub = api.subscribeToEvents(ev => {
      if (ev.type.startsWith('admin.') || ev.type.startsWith('users.')) {
        loadAdminData();
      }
    });
    return () => unsub();
  }, [loadAdminData]);

  const handleToggleRevealNameOnly = async (sectionId: string, currentVal: boolean, version: number) => {
    try {
      await api.updateAlumniPrivacySetting(sectionId, !currentVal, version || 1);
      await loadAdminData();
      showToast(
        !currentVal
          ? `در بخش «${SECTION_LABELS[sectionId] || sectionId}» صرفاً نمایش نام دانش‌آموخته مجاز شد (سایر مشخصات کاملاً مخفی).`
          : `در بخش «${SECTION_LABELS[sectionId] || sectionId}» تمامی مشخصات از جمله نام دانش‌آموخته برای دیگران کاملاً مخفی شد.`
      );
    } catch (err: any) {
      showToast(`خطا در ذخیره تنظیمات محرمانگی: ${err?.message || 'خطای غیرمنتظره'}`);
    }
  };

  if (!isOfficial) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl p-5 sm:p-6 border border-stone-200 dark:border-stone-800 space-y-5 font-sans" dir="rtl">
      {toastMsg && (
        <div className="p-3 rounded-xl bg-emerald-800 text-white text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-4">
        <div>
          <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>کنترل محرمانگی دانش‌آموختگان</span>
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
            تعیین سطح نمایش یا مخفی‌سازی نام دانش‌آموختگان در هر یک از بخش‌های سامانه برای سایر کاربران
          </p>
        </div>
      </div>

      {/* Security Policy Notice */}
      <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-200 leading-relaxed flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="font-black block mb-0.5">قاعده امنیتی حفاظت از اطلاعات:</strong>
          <span>
            مشخصات هویتی و شغلی اعضا (کد ملی، تلفن، شعبه، پایه قضایی، آدرس و...) به‌طور پیش‌فرض برای سایر کاربران غیرمجاز مخفی است. در این جدول صرفاً تعیین می‌کنید در کدام بخش‌ها «فقط نام فرد» نمایش داده شود یا نام نیز مخفی بماند.
          </span>
        </div>
      </div>

      {/* Privacy Matrix Table */}
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
        <table className="w-full text-right text-xs">
          <thead className="bg-[#F5F4EE] dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 font-black border-b border-stone-200 dark:border-stone-800">
            <tr>
              <th className="py-3 px-4">نام بخش در سامانه</th>
              <th className="py-3 px-4">وضعیت مشخصات هویتی و شغلی</th>
              <th className="py-3 px-4">وضعیت نمایش نام فرد</th>
              <th className="py-3 px-4 text-center">تغییر وضعیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
            {loading ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-stone-400">
                  در حال دریافت تنظیمات محرمانگی...
                </td>
              </tr>
            ) : privacySettings.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-stone-400">
                  تنظیمات محرمانگی در حال آماده‌سازی است.
                </td>
              </tr>
            ) : (
              privacySettings.map(row => {
                const revealName = Boolean(row.revealNameOnly);
                return (
                  <tr
                    key={row.sectionId}
                    className="hover:bg-stone-50/80 dark:hover:bg-stone-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-black text-stone-900 dark:text-stone-100">
                      {SECTION_LABELS[row.sectionId] || row.sectionId}
                    </td>
                    <td className="py-3 px-4 text-rose-700 dark:text-rose-400 font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>مخفی مطلق</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {revealName ? (
                        <span className="text-amber-700 dark:text-amber-400">
                          صرفاً نام فرد آشکار است
                        </span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          کاملاً مخفی (حتی نام)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleRevealNameOnly(row.sectionId, revealName, row.version)
                        }
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          revealName
                            ? 'bg-stone-800 hover:bg-stone-900 text-white dark:bg-stone-700 dark:hover:bg-stone-600'
                            : 'bg-emerald-800 hover:bg-emerald-900 text-white'
                        }`}
                      >
                        {revealName ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{revealName ? 'مخفی کردن نام' : 'آشکارسازی نام'}</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
