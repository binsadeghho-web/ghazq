import React, { useState } from 'react';
import { AlumniKpiMetricId, AlumniProfileSettingsConfig, User } from '../../types';
import {
  DEFAULT_ALUMNI_KPI_CARDS,
  KPI_METRIC_DEFINITIONS,
  userMatchesCategory,
} from '../../utils/identityFieldsSchema';
import { computeProfileCompletion } from '../../utils/profileCompletion';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  GraduationCap,
  Users,
  UserCog,
  UserCheck,
  ShieldAlert,
  Scale,
  Percent,
  SlidersHorizontal,
  X,
  Check,
  UserPlus,
} from 'lucide-react';

interface AlumniKpiBarProps {
  users: User[];
  settings: AlumniProfileSettingsConfig;
  onSaveKpiCards: (kpiCards: AlumniKpiMetricId[]) => Promise<void>;
}

const ACCENT_MAP: Record<
  'emerald' | 'teal' | 'rose' | 'amber' | 'sky' | 'slate',
  { border: string; icon: string; val: string }
> = {
  emerald: {
    border: 'border-emerald-200/80 dark:border-emerald-900/60',
    icon: 'text-emerald-700 dark:text-emerald-400',
    val: 'text-emerald-950 dark:text-emerald-300',
  },
  teal: {
    border: 'border-teal-200/80 dark:border-teal-900/60',
    icon: 'text-teal-700 dark:text-teal-400',
    val: 'text-teal-950 dark:text-teal-300',
  },
  rose: {
    border: 'border-rose-200/80 dark:border-rose-900/60',
    icon: 'text-rose-700 dark:text-rose-400',
    val: 'text-rose-950 dark:text-rose-300',
  },
  amber: {
    border: 'border-amber-200/80 dark:border-amber-900/60',
    icon: 'text-amber-700 dark:text-amber-400',
    val: 'text-amber-950 dark:text-amber-300',
  },
  sky: {
    border: 'border-sky-200/80 dark:border-sky-900/60',
    icon: 'text-sky-700 dark:text-sky-400',
    val: 'text-sky-950 dark:text-sky-300',
  },
  slate: {
    border: 'border-stone-200 dark:border-stone-800',
    icon: 'text-stone-600 dark:text-stone-400',
    val: 'text-stone-900 dark:text-stone-100',
  },
};

function getMetricIcon(id: AlumniKpiMetricId) {
  switch (id) {
    case 'alumni_count':
      return GraduationCap;
    case 'total_users':
      return Users;
    case 'officials_count':
      return UserCog;
    case 'customers_count':
      return UserPlus;
    case 'with_account':
      return UserCheck;
    case 'without_account':
      return ShieldAlert;
    case 'high_grade_judges':
      return Scale;
    case 'avg_completion':
      return Percent;
  }
}

export const AlumniKpiBar: React.FC<AlumniKpiBarProps> = ({
  users,
  settings,
  onSaveKpiCards,
}) => {
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeMetricIds: AlumniKpiMetricId[] =
    Array.isArray(settings?.kpiCards) && settings.kpiCards.length > 0
      ? settings.kpiCards
      : DEFAULT_ALUMNI_KPI_CARDS;

  const [draftIds, setDraftIds] = useState<AlumniKpiMetricId[]>(activeMetricIds);

  const openCustomizer = () => {
    setDraftIds(activeMetricIds);
    setIsConfigOpen(true);
  };

  const toggleDraftMetric = (id: AlumniKpiMetricId) => {
    setDraftIds(prev => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev; // keep at least 2 cards
        return prev.filter(x => x !== id);
      }
      if (prev.length >= 8) return prev;
      return [...prev, id];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveKpiCards(draftIds);
      setIsConfigOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const alumniUsers = users.filter(u => userMatchesCategory(u, 'alumni'));
  const officialsUsers = users.filter(u => userMatchesCategory(u, 'officials'));
  const customerUsers = users.filter(u => userMatchesCategory(u, 'customers'));

  const computeValue = (id: AlumniKpiMetricId): number => {
    switch (id) {
      case 'alumni_count':
        return alumniUsers.length;
      case 'total_users':
        return users.length;
      case 'officials_count':
        return officialsUsers.length;
      case 'customers_count':
        return customerUsers.length;
      case 'with_account':
        return users.filter(u => u.hasAccount !== false).length;
      case 'without_account':
        return users.filter(u => u.hasAccount === false).length;
      case 'high_grade_judges':
        return alumniUsers.filter(u => (u.judicialGrade || 0) >= 8).length;
      case 'avg_completion': {
        if (alumniUsers.length === 0) return 0;
        const sum = alumniUsers.reduce(
          (acc, u) => acc + computeProfileCompletion(u, settings).percent,
          0
        );
        return Math.round(sum / alumniUsers.length);
      }
    }
  };

  const gridColsClass =
    activeMetricIds.length <= 2
      ? 'grid-cols-2'
      : activeMetricIds.length === 3
      ? 'grid-cols-2 sm:grid-cols-3'
      : activeMetricIds.length <= 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : activeMetricIds.length <= 6
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
      : 'grid-cols-2 sm:grid-cols-4';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400">
          شاخص‌های آماری برخط ({toPersianNumbers(activeMetricIds.length)} شاخص فعال)
        </span>
        <button
          type="button"
          onClick={openCustomizer}
          className="px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:border-emerald-700 text-[11px] font-bold text-stone-700 dark:text-stone-300 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>شخصی‌سازی کارت‌های آمار</span>
        </button>
      </div>

      {/* Compact Single-Elevation KPI Row */}
      <div className={`grid ${gridColsClass} gap-2.5`}>
        {activeMetricIds.map(id => {
          const def = KPI_METRIC_DEFINITIONS.find(d => d.id === id);
          if (!def) return null;
          const Icon = getMetricIcon(id);
          const style = ACCENT_MAP[def.accent];
          const val = computeValue(id);

          return (
            <div
              key={id}
              className={`bg-white dark:bg-stone-900 px-3.5 py-2.5 rounded-xl border ${style.border} flex items-center justify-between gap-2.5`}
            >
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 block truncate">
                  {def.label}
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className={`text-lg sm:text-xl font-black tabular-nums ${style.val}`}>
                    {toPersianNumbers(val)}
                  </span>
                  <span className="text-[10px] font-bold text-stone-400 dark:text-stone-500">
                    {def.unit}
                  </span>
                </div>
              </div>
              <div className={`w-8 h-8 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 flex items-center justify-center shrink-0 ${style.icon}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* KPI Customizer Modal */}
      {isConfigOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-center justify-center p-3"
          dir="rtl"
          onClick={() => setIsConfigOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
          >
            <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-stone-900 dark:text-stone-100">
                  شخصی‌سازی کارت‌های آمار (KPI)
                </h3>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  تعداد و نوع شاخص‌های نمایش‌داده‌شده در بالای صفحه را انتخاب کنید (حداقل ۲ و حداکثر ۸ شاخص)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsConfigOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2 overflow-y-auto flex-1">
              {KPI_METRIC_DEFINITIONS.map(def => {
                const selected = draftIds.includes(def.id);
                const Icon = getMetricIcon(def.id);
                return (
                  <button
                    key={def.id}
                    type="button"
                    onClick={() => toggleDraftMetric(def.id)}
                    className={`w-full p-3 rounded-xl border text-right flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-600 dark:border-emerald-700'
                        : 'bg-[#FCFCFA] dark:bg-stone-900 border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-stone-900 dark:text-stone-100">
                          {def.label}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          {def.description}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-emerald-800 border-emerald-800 text-white'
                          : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-stone-600 dark:text-stone-300 tabular-nums">
                {toPersianNumbers(draftIds.length)} کارت انتخاب شده است
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsConfigOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'در حال ذخیره...' : 'ذخیره در پایگاه داده'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
