import React, { useState, useEffect } from 'react';
import { JudicialRuling } from '../../types';
import { api } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  Highlighter,
  Printer,
  Pin,
  Plus,
  Trash2,
  Award,
  Check,
  X,
  Scale,
} from 'lucide-react';

interface HighlightItem {
  id: string;
  phrase: string;
  color: 'amber' | 'emerald' | 'sky';
  note?: string;
}

interface RulingEnhancementsToolbarProps {
  ruling: JudicialRuling;
  isOfficial: boolean;
  onRulingUpdated: () => void;
}

export const RulingEnhancementsToolbar: React.FC<RulingEnhancementsToolbarProps> = ({
  ruling,
  isOfficial,
  onRulingUpdated,
}) => {
  const [newHighlightPhrase, setNewHighlightPhrase] = useState('');
  const [newHighlightColor, setNewHighlightColor] = useState<'amber' | 'emerald' | 'sky'>('amber');
  const [newHighlightNote, setNewHighlightNote] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [localHighlights, setLocalHighlights] = useState<HighlightItem[]>(() =>
    Array.isArray((ruling as any).highlights) ? (ruling as any).highlights : []
  );
  const [pinnedMap, setPinnedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setLocalHighlights(
      Array.isArray((ruling as any).highlights) ? (ruling as any).highlights : []
    );
    setPinnedMap({});
  }, [ruling.id, (ruling as any).version, (ruling as any).highlights]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const highlights = localHighlights;

  const handleAddHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHighlightPhrase.trim()) return;
    const nextItem: HighlightItem = {
      id: `hl_${Date.now()}`,
      phrase: newHighlightPhrase.trim(),
      color: newHighlightColor,
      note: newHighlightNote.trim() || undefined,
    };
    const nextList = [...highlights, nextItem];
    try {
      await api.updateRulingHighlights(ruling.id, nextList, (ruling as any).version || 1);
      setLocalHighlights(nextList);
      setNewHighlightPhrase('');
      setNewHighlightNote('');
      onRulingUpdated();
      showToast('فراز انتخابی در متن رأی هایلایت و ذخیره گردید.');
    } catch (err: any) {
      showToast(`خطا در ثبت هایلایت: ${err.message}`);
    }
  };

  const handleRemoveHighlight = async (id: string) => {
    const nextList = highlights.filter(h => h.id !== id);
    try {
      await api.updateRulingHighlights(ruling.id, nextList, (ruling as any).version || 1);
      setLocalHighlights(nextList);
      onRulingUpdated();
      showToast('هایلایت حذف شد.');
    } catch (err: any) {
      showToast(`خطا: ${err.message}`);
    }
  };

  const handleTogglePinDiscussion = async (discId: string, currentFeatured: boolean) => {
    try {
      await api.togglePinRulingDiscussion(ruling.id, discId, !currentFeatured);
      setPinnedMap(prev => ({ ...prev, [discId]: !currentFeatured }));
      onRulingUpdated();
      showToast(
        !currentFeatured
          ? 'این دیدگاه به عنوان «نقد برگزیده» سنجاق شد.'
          : 'از حالت نقد برگزیده خارج شد.'
      );
    } catch (err: any) {
      showToast(`خطا: ${err.message}`);
    }
  };

  const isDiscussionFeatured = (disc: any) =>
    disc.id in pinnedMap ? pinnedMap[disc.id] : Boolean(disc.isFeatured);

  const renderHighlightedText = (text: string) => {
    if (!highlights.length) return text;
    let segments: Array<{ text: string; color?: 'amber' | 'emerald' | 'sky'; note?: string }> = [
      { text },
    ];

    highlights.forEach(hl => {
      if (!hl.phrase) return;
      const nextSegments: typeof segments = [];
      segments.forEach(seg => {
        if (seg.color) {
          nextSegments.push(seg);
          return;
        }
        const parts = seg.text.split(hl.phrase);
        parts.forEach((part, idx) => {
          if (part) nextSegments.push({ text: part });
          if (idx < parts.length - 1) {
            nextSegments.push({ text: hl.phrase, color: hl.color, note: hl.note });
          }
        });
      });
      segments = nextSegments;
    });

    return segments.map((seg, idx) => {
      if (!seg.color) return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
      const colorClass =
        seg.color === 'emerald'
          ? 'bg-emerald-200/80 dark:bg-emerald-500/30 text-emerald-950 dark:text-emerald-100 px-1 rounded font-bold'
          : seg.color === 'sky'
          ? 'bg-sky-200/80 dark:bg-sky-500/30 text-sky-950 dark:text-sky-100 px-1 rounded font-bold'
          : 'bg-amber-200/90 dark:bg-amber-500/35 text-amber-950 dark:text-amber-100 px-1 rounded font-bold';
      return (
        <mark key={idx} className={colorClass} title={seg.note || 'فراز هایلایت‌شده'}>
          {seg.text}
        </mark>
      );
    });
  };

  const discussions = Array.isArray(ruling.discussions) ? ruling.discussions : [];
  const featuredDiscussions = discussions.filter(d => isDiscussionFeatured(d));

  return (
    <div className="space-y-4 pt-4 border-t border-[#E2DAC3] dark:border-slate-800" dir="rtl">
      {toastMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-emerald-700" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Archival Highlighter & Official Print Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F2] dark:bg-slate-800/50 border border-[#E2DAC3] dark:border-slate-700 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-xs font-black text-[#071E17] dark:text-slate-100 flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#071E17] text-[#F3D078] flex items-center justify-center shrink-0">
              <Highlighter className="w-3.5 h-3.5" />
            </span>
            <span>هایلایت فرازهای کلیدی دادنامه و نسخه رسمی چاپی</span>
          </span>

          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            className="px-4 py-2 min-h-[38px] rounded-xl bg-[#071E17] hover:bg-[#0E3226] text-[#F3D078] text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>مشاهده و چاپ نسخه رسمی</span>
          </button>
        </div>

        {/* Highlight Submission Form */}
        <form onSubmit={handleAddHighlight} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            type="text"
            value={newHighlightPhrase}
            onChange={e => setNewHighlightPhrase(e.target.value)}
            placeholder="عبارت یا جمله دقیقی از متن رأی را جهت هایلایت وارد کنید..."
            className="sm:col-span-5 px-3 py-2 text-xs rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#A87923]"
          />
          <input
            type="text"
            value={newHighlightNote}
            onChange={e => setNewHighlightNote(e.target.value)}
            placeholder="حاشیه یا نکته علمی (اختیاری)..."
            className="sm:col-span-4 px-3 py-2 text-xs rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#A87923]"
          />
          <select
            value={newHighlightColor}
            onChange={e => setNewHighlightColor(e.target.value as any)}
            className="sm:col-span-2 px-2.5 py-2 text-xs rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-white font-bold"
          >
            <option value="amber">طلایی</option>
            <option value="emerald">سبز</option>
            <option value="sky">آبی</option>
          </select>
          <button
            type="submit"
            disabled={!newHighlightPhrase.trim()}
            className="sm:col-span-1 px-3 py-2 rounded-xl bg-[#A87923] hover:bg-[#8E651C] disabled:opacity-45 text-white text-xs font-black flex items-center justify-center cursor-pointer transition-colors"
            title="ثبت هایلایت"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        {/* Active Highlights + Highlighted Text Preview */}
        {highlights.length > 0 && (
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {highlights.map(hl => (
                <span
                  key={hl.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-[#E2DAC3] dark:border-slate-700 text-[11px] text-stone-800 dark:text-slate-200"
                >
                  <Highlighter className="w-3 h-3 text-[#A87923]" />
                  <strong className="truncate max-w-[160px]">{hl.phrase}</strong>
                  {hl.note && <span className="text-stone-400">({hl.note})</span>}
                  <button
                    type="button"
                    onClick={() => handleRemoveHighlight(hl.id)}
                    className="text-rose-600 hover:text-rose-800 cursor-pointer"
                    aria-label="حذف هایلایت"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-[#E2DAC3] dark:border-amber-700/40 text-xs sm:text-[13px] leading-[1.95] font-serif whitespace-pre-wrap text-stone-800 dark:text-slate-200">
              <span className="text-[11px] font-sans font-black text-[#8E651C] dark:text-amber-400 block mb-1.5">
                نمای متن انشای دادنامه همراه با فرازهای هایلایت‌شده:
              </span>
              {renderHighlightedText(ruling.fullRulingText)}
            </div>
          </div>
        )}
      </div>

      {/* Featured Scientific Critiques & Admin Pinning */}
      {(featuredDiscussions.length > 0 || (isOfficial && discussions.length > 0)) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F2] dark:bg-amber-950/20 border border-[#E2DAC3] dark:border-amber-800/60 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-[#8E651C] dark:text-amber-300 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#A87923]" />
              <span>
                نقدهای برگزیده و سنجاق‌شده هیئت علمی ({toPersianNumbers(featuredDiscussions.length)})
              </span>
            </span>
          </div>

          {featuredDiscussions.length > 0 ? (
            <div className="space-y-2.5">
              {featuredDiscussions.map(disc => (
                <div
                  key={disc.id}
                  className="p-3.5 rounded-xl bg-[#FCFCF9] dark:bg-slate-900 border border-[#E2DAC3] dark:border-amber-800/60 text-xs space-y-1.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-[#071E17] dark:text-amber-300 flex items-center gap-1.5">
                      <Pin className="w-3.5 h-3.5 text-[#A87923]" />
                      <span>
                        {disc.authorName} · {disc.authorRoleTitle}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-[10px] text-stone-400">
                      {disc.timestamp}
                    </span>
                  </div>
                  <p className="text-stone-700 dark:text-slate-200 leading-relaxed">
                    {disc.comment}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              هنوز نقدی به عنوان «نقد برگزیده» انتخاب نشده است.
            </p>
          )}

          {isOfficial && discussions.length > 0 && (
            <div className="pt-2.5 border-t border-[#E2DAC3]/80 dark:border-amber-800/40 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-stone-600 dark:text-slate-300">
                انتخاب نقد برگزیده توسط مدیر:
              </span>
              {discussions.map(disc => {
                const isFeat = isDiscussionFeatured(disc);
                return (
                  <button
                    key={disc.id}
                    type="button"
                    onClick={() => handleTogglePinDiscussion(disc.id, isFeat)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border cursor-pointer transition-all ${
                      isFeat
                        ? 'bg-[#071E17] text-[#F3D078] border-[#071E17]'
                        : 'bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-300 border-[#E2DAC3] dark:border-slate-700 hover:border-[#A87923]'
                    }`}
                  >
                    <Pin className="w-3 h-3" />
                    <span>
                      {isFeat
                        ? `حذف برگزیده (${disc.authorName})`
                        : `برگزیده کردن نقد ${disc.authorName}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Official Print Preview Modal */}
      {showPrintModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-1 sm:p-4 bg-stone-950/75 backdrop-blur-xs overflow-hidden"
          onClick={() => setShowPrintModal(false)}
        >
          <div
            className="w-full max-w-3xl bg-[#FCFCF9] text-stone-900 rounded-t-[26px] sm:rounded-2xl shadow-2xl border border-[#E2DAC3] overflow-hidden max-h-[92dvh] sm:max-h-[88vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-3.5 sm:p-4 bg-[#071E17] text-white flex items-center justify-between gap-2 shrink-0 border-b border-[#F3D078]/25">
              <div className="flex items-center gap-2 min-w-0">
                <Scale className="w-4 h-4 text-[#F3D078] shrink-0" />
                <span className="text-xs font-black truncate">
                  پیش‌نمایش نسخه رسمی چاپی دادنامه و نقدهای برگزیده
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-[#F3D078] hover:bg-amber-300 text-[#071E17] text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>چاپ / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  aria-label="بستن"
                  className="w-10 h-10 rounded-xl hover:bg-white/10 text-stone-200 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-8 overflow-y-auto overscroll-y-contain flex-1 min-h-0 space-y-5 text-right font-serif bg-white">
              <div className="text-center border-b-2 border-[#071E17] pb-4 space-y-1.5">
                <div className="text-xs font-sans font-black text-[#8E651C]">
                  مرکز فقه و حقوق اسلامی — تالار نقد و تحلیل آراء قضایی
                </div>
                <h2 className="text-lg font-black text-[#071E17]">{ruling.title}</h2>
                <div className="text-xs text-stone-600 font-sans tabular-nums">
                  {ruling.courtBranch || 'شعبه تخصصی'} · دادرس: {ruling.judgeName || 'هیئت دادرسان'} · تاریخ:{' '}
                  {ruling.rulingDate || '—'}
                </div>
              </div>

              {ruling.summary && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-black font-sans text-[#071E17]">چکیده گردش کار:</h4>
                  <p className="text-xs leading-[1.9] text-stone-800">{ruling.summary}</p>
                </div>
              )}

              {Array.isArray(ruling.legalPrinciples) && ruling.legalPrinciples.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-black font-sans text-[#071E17]">
                    مستندات قانونی و اصول فقهی:
                  </h4>
                  <ul className="list-disc list-inside text-xs space-y-1 text-stone-800">
                    {ruling.legalPrinciples.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-1.5">
                <h4 className="text-xs font-black font-sans text-[#071E17]">متن کامل انشای رأی:</h4>
                <div className="p-4 rounded-xl border border-[#E2DAC3] bg-[#FCFCF9] text-xs leading-[1.95] whitespace-pre-wrap">
                  {renderHighlightedText(ruling.fullRulingText)}
                </div>
              </div>

              {featuredDiscussions.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-[#E2DAC3]">
                  <h4 className="text-xs font-black font-sans text-[#071E17]">
                    نقدهای علمی برگزیده:
                  </h4>
                  {featuredDiscussions.map(d => (
                    <div
                      key={d.id}
                      className="p-3 rounded-lg bg-[#FAF8F2] border border-[#E2DAC3] text-xs"
                    >
                      <strong>{d.authorName}: </strong>
                      <span>{d.comment}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
