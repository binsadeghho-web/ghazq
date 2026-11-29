import React from 'react';
import {
  Layers,
  Home,
  Award,
  Sparkles,
  Palette,
} from 'lucide-react';
import { CustomizerTab } from '../ThemeCustomizerModal';

export type PrimaryCustomizerGroup =
  | 'layout_nav'
  | 'hero_stats'
  | 'honors_unified'
  | 'showcases'
  | 'appearance';

export interface SubTabOption {
  id: CustomizerTab;
  label: string;
}

export const CUSTOMIZER_GROUPS: Array<{
  id: PrimaryCustomizerGroup;
  label: string;
  icon: any;
  defaultSubTab: CustomizerTab;
  subTabs: SubTabOption[];
}> = [
  {
    id: 'layout_nav',
    label: 'چیدمان و منوها',
    icon: Layers,
    defaultSubTab: 'modules',
    subTabs: [
      { id: 'modules', label: 'ترتیب و نمایش بخش‌ها' },
      { id: 'navigation', label: 'منو و ناوبری' },
      { id: 'cards', label: 'کارت‌های شبکه خدمات (Bento)' },
      { id: 'modes', label: 'حالت نمایش گالری‌ها' },
    ],
  },
  {
    id: 'hero_stats',
    label: 'هدر، خوش‌آمد و آمار',
    icon: Home,
    defaultSubTab: 'hero',
    subTabs: [
      { id: 'hero', label: 'بنر خوش‌آمد و دسترسی سریع' },
      { id: 'stats', label: 'شاخص‌های آماری هدر' },
      { id: 'showcase', label: 'آمار گزارش خدمات' },
    ],
  },
  {
    id: 'honors_unified',
    label: 'افتخارات و ویترین جامع',
    icon: Award,
    defaultSubTab: 'honors',
    subTabs: [
      { id: 'honors', label: 'انتصابات و افتخارات (تا ۵ مورد)' },
      { id: 'unified', label: 'ویترین جامع یکپارچه' },
    ],
  },
  {
    id: 'showcases',
    label: 'ویترین بخش‌های تخصصی',
    icon: Sparkles,
    defaultSubTab: 'rulings',
    subTabs: [
      { id: 'rulings', label: 'تالار آراء' },
      { id: 'research', label: 'پژوهش' },
      { id: 'courses', label: 'دوره‌ها' },
      { id: 'counseling', label: 'مشاوره' },
      { id: 'welfare', label: 'رفاهیات' },
      { id: 'books', label: 'کتاب و نشر' },
      { id: 'multimedia', label: 'چندرسانه‌ای' },
    ],
  },
  {
    id: 'appearance',
    label: 'رنگ، فونت و موبایل',
    icon: Palette,
    defaultSubTab: 'styling',
    subTabs: [
      { id: 'styling', label: 'پالت رنگی بوم' },
      { id: 'fonts', label: 'سایز فونت‌ها' },
      { id: 'mobile', label: 'تنظیمات موبایل' },
    ],
  },
];

export function resolveCustomizerGroupAndSubTab(tab: CustomizerTab): {
  group: PrimaryCustomizerGroup;
  subTab: CustomizerTab;
} {
  const directGroup = CUSTOMIZER_GROUPS.find(g => g.id === tab);
  if (directGroup) {
    return { group: directGroup.id, subTab: directGroup.defaultSubTab };
  }
  for (const grp of CUSTOMIZER_GROUPS) {
    if (grp.subTabs.some(st => st.id === tab)) {
      return { group: grp.id, subTab: tab };
    }
  }
  return { group: 'layout_nav', subTab: 'modules' };
}

interface CustomizerTabBarProps {
  activeTab: CustomizerTab;
  onSelectTab: (tab: CustomizerTab) => void;
}

export const CustomizerTabBar: React.FC<CustomizerTabBarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const { group: activeGroup, subTab: activeSubTab } = resolveCustomizerGroupAndSubTab(activeTab);
  const currentGroupMeta =
    CUSTOMIZER_GROUPS.find(g => g.id === activeGroup) || CUSTOMIZER_GROUPS[0];

  return (
    <div className="bg-[#F7F6F0] border-b border-stone-200" dir="rtl">
      {/* Level 1: 5 Crisp Primary Categories */}
      <div className="flex items-center gap-1.5 px-4 sm:px-6 pt-3 overflow-x-auto scrollbar-none">
        {CUSTOMIZER_GROUPS.map(grp => {
          const Icon = grp.icon;
          const isGroupActive = grp.id === activeGroup;
          return (
            <button
              key={grp.id}
              type="button"
              onClick={() => onSelectTab(grp.defaultSubTab)}
              className={`pb-3 px-3.5 text-xs font-extrabold transition-all border-b-2 whitespace-nowrap flex items-center gap-1.5 cursor-pointer shrink-0 ${
                isGroupActive
                  ? 'border-[#071E17] text-[#071E17]'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${isGroupActive ? 'text-emerald-800' : 'text-stone-400'}`} />
              <span>{grp.label}</span>
            </button>
          );
        })}
      </div>

      {/* Level 2: Compact Sub-Tabs for the Selected Category */}
      <div className="px-4 sm:px-6 py-2.5 bg-white/80 border-t border-stone-200/70 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
        {currentGroupMeta.subTabs.map(st => {
          const isSubActive = st.id === activeSubTab;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onSelectTab(st.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                isSubActive
                  ? 'bg-[#071E17] text-[#F3D078] border-[#071E17] shadow-xs'
                  : 'bg-stone-100/80 text-stone-700 border-stone-200/80 hover:bg-stone-200/70'
              }`}
            >
              {st.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
