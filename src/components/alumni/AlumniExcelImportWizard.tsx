import React, { useState, useMemo } from 'react';
import { readSheet } from 'read-excel-file/browser';
import { AlumniProfileSettingsConfig, User, UserRole } from '../../types';
import {
  BUILT_IN_FIELD_KEYS,
  autoMatchExcelHeader,
  normalizeDigitsClient,
  resolveIdentityFieldsSchema,
} from '../../utils/identityFieldsSchema';
import { NINE_ORGANIZATIONAL_ROLES } from '../../utils/rbacPolicy';
import { api } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  X,
  Upload,
  FileSpreadsheet,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Check,
  ShieldAlert,
} from 'lucide-react';

interface AlumniExcelImportWizardProps {
  isOpen: boolean;
  onClose: () => void;
  existingUsers: User[];
  settings: AlumniProfileSettingsConfig;
  onImported: () => Promise<void>;
  onOpenDuplicates?: () => void;
}

type ImportStep = 1 | 2 | 3 | 4;

function parseCsvText(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const delimiter = tabCount > commaCount && tabCount >= semiCount ? '\t' : semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter(r => r.some(c => c !== ''));
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).trim();
}

export const AlumniExcelImportWizard: React.FC<AlumniExcelImportWizardProps> = ({
  isOpen,
  onClose,
  existingUsers,
  settings,
  onImported,
  onOpenDuplicates,
}) => {
  const [step, setStep] = useState<ImportStep>(1);
  const [fileName, setFileName] = useState<string>('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [selectedColIndices, setSelectedColIndices] = useState<Set<number>>(new Set());
  const [columnMappings, setColumnMappings] = useState<Record<number, string>>({});
  const [defaultRole, setDefaultRole] = useState<UserRole>('alumni');
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{
    importedCount: number;
    skippedCount: number;
    skippedDetails?: Array<{ rowIndex: number; fullName: string; reason: string }>;
  } | null>(null);

  const activeFields = useMemo(
    () => resolveIdentityFieldsSchema(settings).filter(f => f.enabled),
    [settings]
  );

  const resetWizard = () => {
    setStep(1);
    setFileName('');
    setHeaders([]);
    setRawRows([]);
    setSelectedColIndices(new Set());
    setColumnMappings({});
    setDefaultRole('alumni');
    setErrorMsg(null);
    setImportResult(null);
  };

  const handleClose = () => {
    resetWizard();
    onClose();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setErrorMsg(null);
    setImportResult(null);

    try {
      const lowerName = file.name.toLowerCase();
      let grid: string[][] = [];

      if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv') || lowerName.endsWith('.txt')) {
        const text = await file.text();
        grid = parseCsvText(text);
      } else if (lowerName.endsWith('.xlsx')) {
        const sheetRows = await readSheet(file);
        grid = sheetRows
          .map(r => r.map(c => cellToString(c)))
          .filter(r => r.some(c => c !== ''));
      } else {
        setErrorMsg('فرمت فایل پشتیبانی نمی‌شود. لطفاً فایل با پسوند .xlsx یا .csv انتخاب نمایید.');
        setParsing(false);
        return;
      }

      if (grid.length < 2) {
        setErrorMsg('فایل اکسل انتخابی باید حداقل یک سطر سرستون و یک سطر داده داشته باشد.');
        setParsing(false);
        return;
      }

      const parsedHeaders = grid[0].map((h, i) => (h ? h : `ستون ${i + 1}`));
      const dataRows = grid.slice(1).map(r => parsedHeaders.map((_, idx) => r[idx] || ''));

      // Select all non-empty header columns by default
      const defaultSelected = new Set<number>();
      const initialMapping: Record<number, string> = {};
      parsedHeaders.forEach((header, idx) => {
        const hasAnyValue = dataRows.some(row => row[idx] !== '');
        if (hasAnyValue || header) {
          defaultSelected.add(idx);
          // Smart auto-detection (strictly '' if unknown)
          initialMapping[idx] = autoMatchExcelHeader(header, activeFields);
        }
      });

      setFileName(file.name);
      setHeaders(parsedHeaders);
      setRawRows(dataRows);
      setSelectedColIndices(defaultSelected);
      setColumnMappings(initialMapping);
      setStep(1);
    } catch (err: any) {
      setErrorMsg(err?.message || 'خطا در خواندن فایل اکسل. از سلامت فایل .xlsx یا .csv مطمئن شوید.');
    } finally {
      setParsing(false);
    }
  };

  const toggleColumnSelect = (idx: number) => {
    setSelectedColIndices(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  // Build mapped user objects & duplicate checks
  const mappedPreviewData = useMemo(() => {
    const dbNids = new Set(
      existingUsers.map(u => normalizeDigitsClient(u.nationalId)).filter(Boolean)
    );
    const dbPhones = new Set(
      existingUsers.map(u => normalizeDigitsClient(u.phone)).filter(Boolean)
    );
    const seenBatchNids = new Set<string>();
    const seenBatchPhones = new Set<string>();

    return rawRows.map((row, rowIdx) => {
      const record: Record<string, any> = {
        role: defaultRole,
        customFields: {} as Record<string, any>,
      };
      let firstName = '';
      let lastName = '';

      selectedColIndices.forEach(colIdx => {
        const targetKey = columnMappings[colIdx];
        if (!targetKey) return;
        const val = row[colIdx] || '';
        if (!val) return;

        if (targetKey === '__first_name__') {
          firstName = val;
        } else if (targetKey === '__last_name__') {
          lastName = val;
        } else if (targetKey === 'nationalId' || targetKey === 'phone') {
          record[targetKey] = normalizeDigitsClient(val);
        } else if (targetKey === 'judicialGrade' || targetKey === 'childrenCount' || targetKey === 'serviceYears') {
          record[targetKey] = parseInt(normalizeDigitsClient(val), 10) || 0;
        } else if (BUILT_IN_FIELD_KEYS.has(targetKey) || targetKey === 'role' || targetKey === 'roleTitle') {
          record[targetKey] = val;
        } else {
          record.customFields[targetKey] = val;
        }
      });

      if (!record.fullName && (firstName || lastName)) {
        record.fullName = `${firstName} ${lastName}`.trim();
      }

      const nid = normalizeDigitsClient(record.nationalId || '');
      const ph = normalizeDigitsClient(record.phone || '');

      let issue: string | null = null;
      if (!record.fullName || !nid) {
        issue = 'نام و کد ملی الزامی است';
      } else if (dbNids.has(nid)) {
        issue = 'کد ملی در پایگاه داده تکراری است';
      } else if (ph && dbPhones.has(ph)) {
        issue = 'شماره همراه در پایگاه داده تکراری است';
      } else if (seenBatchNids.has(nid)) {
        issue = 'کد ملی تکراری در همین فایل';
      } else if (ph && seenBatchPhones.has(ph)) {
        issue = 'شماره همراه تکراری در همین فایل';
      }

      if (nid) seenBatchNids.add(nid);
      if (ph) seenBatchPhones.add(ph);

      return {
        rowNumber: rowIdx + 2,
        record,
        issue,
      };
    });
  }, [rawRows, selectedColIndices, columnMappings, defaultRole, existingUsers]);

  const validRecordsCount = mappedPreviewData.filter(r => !r.issue).length;
  const issueRecordsCount = mappedPreviewData.filter(r => Boolean(r.issue)).length;
  const previewSevenRows = mappedPreviewData.slice(0, 7);

  const hasNameMapping = Array.from(selectedColIndices).some(idx => {
    const m = columnMappings[idx];
    return m === 'fullName' || m === '__first_name__' || m === '__last_name__';
  });
  const hasNidMapping = Array.from(selectedColIndices).some(idx => columnMappings[idx] === 'nationalId');

  const handleConfirmImport = async () => {
    setImporting(true);
    setErrorMsg(null);
    try {
      const payload = mappedPreviewData.map(item => item.record);
      const res = await api.bulkImportUsers(payload);
      setImportResult(res);
      await onImported();
      setStep(4);
    } catch (err: any) {
      setErrorMsg(err?.message || 'خطا در ورود دسته‌ای کاربران به پایگاه داده');
    } finally {
      setImporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-1 sm:p-4 overflow-hidden"
      dir="rtl"
      onClick={handleClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 w-full max-w-5xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden text-stone-900 dark:text-stone-100"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black">
                ورود هوشمند و ۴ مرحله‌ای اطلاعات از فایل اکسل (.xlsx / .csv)
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                انتخاب ستون‌ها ← تطبیق هوشمند با فیلدهای سامانه ← پیش‌نمایش ۷ سطر اول ← ثبت نهایی در MySQL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Step Progress Bar */}
        <div className="px-5 py-3 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 grid grid-cols-4 gap-2 text-[11px] font-black shrink-0">
          {[
            { num: 1, label: '۱. انتخاب فایل و ستون‌ها' },
            { num: 2, label: '۲. تطبیق با فیلدهای سامانه' },
            { num: 3, label: '۳. پیش‌نمایش ۷ سطر و کنترل تکراری' },
            { num: 4, label: '۴. نتیجه ثبت در پایگاه داده' },
          ].map(s => (
            <div
              key={s.num}
              className={`px-3 py-2 rounded-xl border text-center truncate ${
                step === s.num
                  ? 'bg-emerald-800 text-white border-emerald-800'
                  : step > s.num
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-[#F5F4EE] dark:bg-stone-800 text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: Upload & Select Columns */}
          {step === 1 && (
            <div className="space-y-4">
              <label className="block p-6 rounded-2xl border-2 border-dashed border-emerald-600/50 bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50/70 transition-colors cursor-pointer text-center space-y-2">
                <Upload className="w-8 h-8 text-emerald-700 dark:text-emerald-400 mx-auto" />
                <div className="text-sm font-black text-stone-900 dark:text-stone-100">
                  {parsing
                    ? 'در حال خواندن و تحلیل فایل اکسل...'
                    : fileName
                    ? `فایل بارگذاری‌شده: ${fileName} (${toPersianNumbers(rawRows.length)} سطر)`
                    : 'برای انتخاب فایل اکسل (.xlsx یا .csv) اینجا کلیک کنید'}
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  ستون‌های فایل به‌صورت خودکار استخراج می‌شوند و در ادامه می‌توانید ستون‌های غیرضروری را حذف کنید.
                </p>
                <input
                  type="file"
                  accept=".xlsx,.csv,.tsv"
                  onChange={handleFileUpload}
                  disabled={parsing}
                  className="hidden"
                />
              </label>

              {headers.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="font-black text-stone-900 dark:text-stone-100">
                      انتخاب ستون‌های مورد نیاز برای ورود به نرم‌افزار ({toPersianNumbers(selectedColIndices.size)} از {toPersianNumbers(headers.length)} ستون):
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedColIndices(new Set(headers.map((_, i) => i)))}
                        className="px-2.5 py-1 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] font-bold cursor-pointer"
                      >
                        انتخاب همه
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedColIndices(new Set())}
                        className="px-2.5 py-1 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] font-bold cursor-pointer"
                      >
                        لغو همه
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {headers.map((header, idx) => {
                      const checked = selectedColIndices.has(idx);
                      const sample1 = rawRows[0]?.[idx] || '';
                      const sample2 = rawRows[1]?.[idx] || '';
                      return (
                        <label
                          key={idx}
                          className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-600/60'
                              : 'bg-[#FCFCFA] dark:bg-stone-900 border-stone-200 dark:border-stone-800 opacity-65'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleColumnSelect(idx)}
                            className="mt-0.5 rounded border-stone-300 text-emerald-700 cursor-pointer"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-black text-stone-900 dark:text-stone-100 truncate">
                              {header}
                            </div>
                            <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                              نمونه: {sample1 || sample2 || '---'}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Column Mapping */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-emerald-950 dark:text-emerald-200">
                  <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    ستون‌های واضح به‌صورت هوشمند تطبیق داده شده‌اند. ستون‌های نامشخص <strong>تطبیق‌نیافته</strong> باقی مانده‌اند تا خودتان فیلد متناظر (شامل فیلدهای سفارشی یا ترکیب نام + نام خانوادگی) را انتخاب کنید.
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold whitespace-nowrap">نقش پیش‌فرض سطرها:</span>
                  <select
                    value={defaultRole}
                    onChange={e => setDefaultRole(e.target.value as UserRole)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-stone-900 border border-emerald-300 dark:border-emerald-700 font-bold"
                  >
                    <option value="alumni">دانش‌آموخته (Alumni)</option>
                    <option value="customer">کاربر آزاد (مشتری)</option>
                    {NINE_ORGANIZATIONAL_ROLES.filter(r => r.id !== 'alumni' && r.id !== 'customer').map(r => (
                      <option key={r.id} value={r.id}>
                        مسئول: {r.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(!hasNameMapping || !hasNidMapping) && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                  <span>
                    برای ادامه، حداقل ستون «نام و نام خانوادگی» (یا نام + نام خانوادگی) و «کد ملی» باید به یکی از ستون‌های اکسل نگاشت شود.
                  </span>
                </div>
              )}

              <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[#F5F4EE] dark:bg-stone-800/70 font-black border-b border-stone-200 dark:border-stone-800">
                    <tr>
                      <th className="py-3 px-4">نام ستون در فایل اکسل</th>
                      <th className="py-3 px-4">نمونه داده</th>
                      <th className="py-3 px-4">فیلد متناظر در نرم‌افزار</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {Array.from(selectedColIndices).map(colIdx => {
                      const mapped = columnMappings[colIdx] || '';
                      return (
                        <tr key={colIdx}>
                          <td className="py-3 px-4 font-black text-stone-900 dark:text-stone-100">
                            {headers[colIdx]}
                          </td>
                          <td className="py-3 px-4 text-stone-500 dark:text-stone-400 max-w-[200px] truncate">
                            {rawRows[0]?.[colIdx] || rawRows[1]?.[colIdx] || '---'}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={mapped}
                              onChange={e =>
                                setColumnMappings(prev => ({
                                  ...prev,
                                  [colIdx]: e.target.value,
                                }))
                              }
                              className={`w-full max-w-xs px-3 py-2 rounded-lg border font-bold ${
                                mapped
                                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 text-emerald-950 dark:text-emerald-200'
                                  : 'bg-[#FCFCFA] dark:bg-stone-900 border-amber-300 dark:border-amber-700 text-stone-700 dark:text-stone-300'
                              }`}
                            >
                              <option value="">-- تطبیق‌نیافته (نادیده گرفته شود) --</option>
                              <optgroup label="ترکیب نام‌های دو ستونه">
                                <option value="__first_name__">نام کوچک (ترکیب خودکار با نام خانوادگی)</option>
                                <option value="__last_name__">نام خانوادگی (ترکیب خودکار با نام کوچک)</option>
                              </optgroup>
                              <optgroup label="فیلدهای فعال پرونده و کارت هویتی">
                                {activeFields.map(field => (
                                  <option key={field.key} value={field.key}>
                                    {field.label} {field.isCustom ? '(فیلد سفارشی)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="نقش سیستمی">
                                <option value="role">نقش کاربر (alumni / customer / ...)</option>
                                <option value="roleTitle">عنوان سمت نمایشی</option>
                              </optgroup>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 3: 7-Row Preview + Duplicate Warnings */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700">
                  <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 block">کل سطرهای فایل</span>
                  <span className="text-lg font-black tabular-nums">{toPersianNumbers(mappedPreviewData.length)} سطر</span>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block">رکوردهای آماده ثبت</span>
                  <span className="text-lg font-black text-emerald-950 dark:text-emerald-200 tabular-nums">
                    {toPersianNumbers(validRecordsCount)} مورد
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 block">
                      تکراری یا ناقص (رد می‌شوند)
                    </span>
                    <span className="text-lg font-black text-amber-950 dark:text-amber-200 tabular-nums">
                      {toPersianNumbers(issueRecordsCount)} مورد
                    </span>
                  </div>
                  {issueRecordsCount > 0 && onOpenDuplicates && (
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        onOpenDuplicates();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      پایش تکراری‌ها
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-black text-stone-900 dark:text-stone-100">
                  پیش‌نمایش {toPersianNumbers(previewSevenRows.length)} سطر نخست از داده‌های نگاشت‌شده:
                </h4>
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-[#F5F4EE] dark:bg-stone-800/70 font-black border-b border-stone-200 dark:border-stone-800">
                      <tr>
                        <th className="py-2.5 px-3">ردیف</th>
                        <th className="py-2.5 px-3">نام و نام خانوادگی</th>
                        <th className="py-2.5 px-3">کد ملی</th>
                        <th className="py-2.5 px-3">شماره همراه</th>
                        <th className="py-2.5 px-3">کد مرکز</th>
                        <th className="py-2.5 px-3">وضعیت کنترل یکتایی</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {previewSevenRows.map(item => (
                        <tr
                          key={item.rowNumber}
                          className={item.issue ? 'bg-rose-50/60 dark:bg-rose-950/20' : ''}
                        >
                          <td className="py-2.5 px-3 font-mono tabular-nums text-stone-500">
                            {toPersianNumbers(item.rowNumber)}
                          </td>
                          <td className="py-2.5 px-3 font-bold">
                            {item.record.fullName || '---'}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            {toPersianNumbers(item.record.nationalId || '---')}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            {toPersianNumbers(item.record.phone || '---')}
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            {item.record.centerCode || '---'}
                          </td>
                          <td className="py-2.5 px-3">
                            {item.issue ? (
                              <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-bold">
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>{item.issue}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>معتبر و یکتا</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Final Import Summary */}
          {step === 4 && importResult && (
            <div className="space-y-4">
              <div className="p-6 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
                <h4 className="text-base font-black text-emerald-950 dark:text-emerald-200">
                  ورود اطلاعات اکسل به پایگاه داده MySQL با موفقیت پایان یافت
                </h4>
                <p className="text-xs text-stone-700 dark:text-stone-300">
                  تعداد <strong>{toPersianNumbers(importResult.importedCount)}</strong> پرونده جدید ثبت گردید و{' '}
                  <strong>{toPersianNumbers(importResult.skippedCount)}</strong> سطر تکراری یا ناقص رد شد.
                </p>
              </div>

              {importResult.skippedDetails && importResult.skippedDetails.length > 0 && (
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto max-h-60">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-[#F5F4EE] dark:bg-stone-800/70 font-black border-b border-stone-200 dark:border-stone-800">
                      <tr>
                        <th className="py-2 px-3">شماره سطر</th>
                        <th className="py-2 px-3">نام</th>
                        <th className="py-2 px-3">علت عدم ثبت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                      {importResult.skippedDetails.map((d, i) => (
                        <tr key={i}>
                          <td className="py-2 px-3 font-mono tabular-nums">{toPersianNumbers(d.rowIndex)}</td>
                          <td className="py-2 px-3 font-bold">{d.fullName}</td>
                          <td className="py-2 px-3 text-rose-700 dark:text-rose-400">{d.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <div>
            {step > 1 && step < 4 && (
              <button
                type="button"
                onClick={() => setStep(prev => (prev - 1) as ImportStep)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>مرحله قبل</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
            >
              {step === 4 ? 'بستن' : 'انصراف'}
            </button>

            {step === 1 && (
              <button
                type="button"
                disabled={headers.length === 0 || selectedColIndices.size === 0}
                onClick={() => setStep(2)}
                className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <span>مرحله بعد: تطبیق فیلدها</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                disabled={!hasNameMapping || !hasNidMapping}
                onClick={() => setStep(3)}
                className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <span>مرحله بعد: پیش‌نمایش ۷ سطر</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                disabled={importing || validRecordsCount === 0}
                onClick={handleConfirmImport}
                className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>
                  {importing
                    ? 'در حال ثبت در پایگاه داده...'
                    : `تایید و ورود ${toPersianNumbers(validRecordsCount)} پرونده به دیتابیس`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
