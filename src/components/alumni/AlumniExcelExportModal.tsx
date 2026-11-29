import React, { useState, useMemo, useEffect } from 'react';
import writeXlsxFile, { type SheetData } from 'write-excel-file/browser';
import { AlumniProfileSettingsConfig, User } from '../../types';
import {
  getUserFieldValue,
  resolveIdentityFieldsSchema,
  sanitizeSpreadsheetCell,
} from '../../utils/identityFieldsSchema';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { X, Download, CheckSquare, Square, Shield } from 'lucide-react';

interface AlumniExcelExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  filteredUsers: User[];
  allUsers: User[];
  settings: AlumniProfileSettingsConfig;
  categoryLabel: string;
}

const SENSITIVE_FIELD_KEYS = new Set(['nationalId', 'phone', 'idNumber', 'residentialAddress', 'personnelId']);

export const AlumniExcelExportModal: React.FC<AlumniExcelExportModalProps> = ({
  isOpen,
  onClose,
  filteredUsers,
  allUsers,
  settings,
  categoryLabel,
}) => {
  const activeFields = useMemo(
    () => resolveIdentityFieldsSchema(settings).filter(f => f.enabled),
    [settings]
  );

  const [scope, setScope] = useState<'filtered' | 'all'>('filtered');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedKeys(new Set(activeFields.map(f => f.key)));
    }
  }, [isOpen, activeFields]);

  if (!isOpen) return null;

  const targetUsers = scope === 'filtered' ? filteredUsers : allUsers;

  const toggleKey = (key: string) => {
    setSelectedKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectNonSensitiveOnly = () => {
    setSelectedKeys(new Set(activeFields.filter(f => !SENSITIVE_FIELD_KEYS.has(f.key)).map(f => f.key)));
  };

  const handleExport = async () => {
    if (selectedKeys.size === 0 || targetUsers.length === 0) return;
    setExporting(true);
    try {
      const chosenFields = activeFields.filter(f => selectedKeys.has(f.key));

      const headerRow = chosenFields.map(f => ({
        value: f.label,
        fontWeight: 'bold' as const,
        backgroundColor: '#071E17',
        color: '#FFFFFF',
      }));

      const dataRows = targetUsers.map(user =>
        chosenFields.map(field => {
          const raw = getUserFieldValue(user, field);
          const safe = sanitizeSpreadsheetCell(raw ?? '');
          return {
            value: safe === '' ? '' : safe,
          };
        })
      );

      const sheetData: SheetData = [headerRow, ...dataRows];
      const dateTag = new Date().toISOString().slice(0, 10);
      await writeXlsxFile(sheetData, {
        sheet: 'کاربران_و_دانش‌آموختگان',
        rightToLeft: true,
        columns: chosenFields.map(() => ({ width: 22 })),
      }).toFile(`alumni-directory-${dateTag}.xlsx`);

      onClose();
    } finally {
      setExporting(false);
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
        className="bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 w-full max-w-3xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden text-stone-900 dark:text-stone-100"
      >
        <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <Download className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black">خروجی اکسل با انتخاب ستون‌های دلخواه (.xlsx)</h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                فیلدهای غیرمنتخب به‌طور کامل از فایل خروجی حذف می‌شوند
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* Scope Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setScope('filtered')}
              className={`p-3 rounded-xl border text-right cursor-pointer ${
                scope === 'filtered'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-700 font-black'
                  : 'bg-[#FCFCFA] dark:bg-stone-900 border-stone-200 dark:border-stone-800 font-bold'
              }`}
            >
              <div>فهرست فیلترشده فعلی ({categoryLabel})</div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                {toPersianNumbers(filteredUsers.length)} پرونده
              </div>
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`p-3 rounded-xl border text-right cursor-pointer ${
                scope === 'all'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-700 font-black'
                  : 'bg-[#FCFCFA] dark:bg-stone-900 border-stone-200 dark:border-stone-800 font-bold'
              }`}
            >
              <div>کل افراد سامانه (همه دسته‌ها)</div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                {toPersianNumbers(allUsers.length)} پرونده
              </div>
            </button>
          </div>

          {/* Quick Selection Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-black text-stone-800 dark:text-stone-200">
              انتخاب ستون‌های خروجی ({toPersianNumbers(selectedKeys.size)} از {toPersianNumbers(activeFields.length)} ستون):
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedKeys(new Set(activeFields.map(f => f.key)))}
                className="px-2.5 py-1 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-emerald-700" />
                <span>انتخاب همه</span>
              </button>
              <button
                type="button"
                onClick={selectNonSensitiveOnly}
                className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>حذف فیلدهای حساس (موبایل/کدملی/آدرس)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedKeys(new Set())}
                className="px-2.5 py-1 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>لغو همه</span>
              </button>
            </div>
          </div>

          {/* Field Checkboxes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {activeFields.map(field => {
              const checked = selectedKeys.has(field.key);
              return (
                <label
                  key={field.key}
                  className={`px-3 py-2 rounded-xl border flex items-center gap-2 cursor-pointer ${
                    checked
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-600/50 font-bold'
                      : 'bg-[#FCFCFA] dark:bg-stone-900 border-stone-200 dark:border-stone-800 opacity-65'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleKey(field.key)}
                    className="rounded border-stone-300 text-emerald-700 cursor-pointer"
                  />
                  <span className="truncate">{field.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={exporting || selectedKeys.size === 0 || targetUsers.length === 0}
            onClick={handleExport}
            className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {exporting
                ? 'در حال تولید فایل اکسل...'
                : `دریافت فایل اکسل (${toPersianNumbers(targetUsers.length)} ردیف)`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
