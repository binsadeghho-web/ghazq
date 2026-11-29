import React from 'react';
// Client-only image registry importing local high-resolution assets generated for the platform.
// Note: Keep `.jpg` imports exclusively inside client modules (never import in server.ts or mockData.ts).
// Strict policy: Zero images containing women; each showcase section has a distinct, context-accurate visual.

import honorsAcademicAwardImg from '../assets/images/honors_academic_award_1794827976987.jpg';
import judicialRulingsHallImg from '../assets/images/judicial_rulings_hall_1793828928652.jpg';
import scholarlyResearchChamberImg from '../assets/images/scholarly_research_chamber_1793830009917.jpg';
import showcaseResearchLibraryImg from '../assets/images/showcase_research_library_1794827977676.jpg';
import showcaseRulingsJusticeImg from '../assets/images/showcase_rulings_justice_1794827978567.jpg';
import showcaseWelfareHospitalityImg from '../assets/images/showcase_welfare_hospitality_1794827978552.jpg';
import showcaseBooksArchiveImg from '../assets/images/showcase_books_archive_1794827978868.jpg';

// Newly generated distinct male-only / architectural showcase assets
import showcaseCoursesMaleSeminarImg from '../assets/images/showcase_courses_male_seminar_1795973466045.jpg';
import showcaseSpecializedCounselingMaleImg from '../assets/images/showcase_specialized_counseling_male_1795973468248.jpg';
import showcaseGeneralCounselingCalmImg from '../assets/images/showcase_general_counseling_calm_1795973468374.jpg';
import showcaseSynergyMaleRoundtableImg from '../assets/images/showcase_synergy_male_roundtable_1795973470006.jpg';
import showcaseCartableOfficialDeskImg from '../assets/images/showcase_cartable_official_desk_1795973470298.jpg';
import consultantMaleScholarPortraitImg from '../assets/images/consultant_male_scholar_portrait_1795973472422.jpg';

// Product & publication assets
import productBookJurisprudenceImg from '../assets/images/product_book_jurisprudence_1795010201935.jpg';
import productMultimediaSoftwareImg from '../assets/images/product_multimedia_software_1795010204743.jpg';
import productAudioLecturesImg from '../assets/images/product_audio_lectures_1795010203811.jpg';
import productBookMonographImg from '../assets/images/product_book_monograph_1795010203427.jpg';
import consultantPortraitDefaultImg from '../assets/images/consultant_portrait_default_1795679822967.jpg';

// Cooperative consumables & welfare assets
import coopRiceImg from '../assets/images/coop_rice_1795679836168.jpg';
import coopSaffronImg from '../assets/images/coop_saffron_1795679849359.jpg';
import coopHoneyImg from '../assets/images/coop_honey_1795679836885.jpg';
import coopOliveOilImg from '../assets/images/coop_olive_oil_1795679836410.jpg';
import coopPistachioImg from '../assets/images/coop_pistachio_1795679849087.jpg';
import coopTeaImg from '../assets/images/coop_tea_1795679837297.jpg';
import coopWalnutsImg from '../assets/images/coop_walnuts_1795679835833.jpg';
import coopDatesImg from '../assets/images/coop_dates_1795679837011.jpg';
import coopProteinImg from '../assets/images/coop_protein_1795679886654.jpg';
import coopGroceriesPackImg from '../assets/images/cooperative_groceries_pack_1795679822360.jpg';
import recreationTourBannerImg from '../assets/images/recreation_tour_banner_1795679821951.jpg';
import accommodationMashhadImg from '../assets/images/accommodation_mashhad_1795679886875.jpg';
import accommodationResidenceImg from '../assets/images/accommodation_residence_1795679822642.jpg';

export const PRODUCT_STUDIO_IMAGES = {
  book_jurisprudence: productBookJurisprudenceImg,
  book_monograph: productBookMonographImg,
  multimedia_software: productMultimediaSoftwareImg,
  audio_lectures: productAudioLecturesImg,
};

export const CONSULTANT_FALLBACK_IMAGES = {
  default: consultantPortraitDefaultImg,
  scholar: consultantMaleScholarPortraitImg,
  // Kept key name for backwards TypeScript compatibility, strictly points to male scholar portrait
  female: consultantMaleScholarPortraitImg,
};

const BANNED_LEGACY_IMAGE_SUBSTRINGS = [
  'unsplash.com',
  'consultant_portrait_female',
  'showcase_counseling_dialogue',
  'showcase_courses_lecture',
  'honors_judicial_appointment',
  'research_mentorship_hall',
  '/assets/cooperative/',
  '/assets/recreation/',
];

export function isUsableImageUrl(url?: string): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  for (const banned of BANNED_LEGACY_IMAGE_SUBSTRINGS) {
    if (trimmed.includes(banned)) return false;
  }
  return true;
}

export function resolveProductCoverUrl(
  url?: string,
  format: string = 'book',
  index = 0
): string {
  if (isUsableImageUrl(url)) {
    return url;
  }
  if (format === 'multimedia') return productMultimediaSoftwareImg;
  if (format === 'audio_series') return productAudioLecturesImg;
  const bookImgs = [productBookJurisprudenceImg, productBookMonographImg, showcaseBooksArchiveImg];
  return bookImgs[index % bookImgs.length];
}

export function resolveCourseCoverUrl(url?: string, index = 0): string {
  if (isUsableImageUrl(url)) {
    return url;
  }
  const courseImgs = [
    showcaseCoursesMaleSeminarImg,
    scholarlyResearchChamberImg,
    judicialRulingsHallImg,
    showcaseResearchLibraryImg,
    showcaseSpecializedCounselingMaleImg,
    showcaseGeneralCounselingCalmImg,
  ];
  return courseImgs[index % courseImgs.length];
}

export function resolveConsultantAvatarUrl(url?: string, index = 0): string {
  if (isUsableImageUrl(url)) {
    return url;
  }
  return index % 2 === 0 ? consultantPortraitDefaultImg : consultantMaleScholarPortraitImg;
}

export function resolveConsumableImageUrl(url?: string, title?: string): string {
  if (isUsableImageUrl(url)) {
    return url;
  }
  const t = `${title || ''}`.trim();
  if (t.includes('برنج')) return coopRiceImg;
  if (t.includes('روغن') || t.includes('زیتون')) return coopOliveOilImg;
  if (t.includes('گردو')) return coopWalnutsImg;
  if (t.includes('عسل')) return coopHoneyImg;
  if (t.includes('چای')) return coopTeaImg;
  if (t.includes('خرما')) return coopDatesImg;
  if (t.includes('زعفران')) return coopSaffronImg;
  if (t.includes('پسته')) return coopPistachioImg;
  if (t.includes('گوشت') || t.includes('پروتئین')) return coopProteinImg;
  return coopGroceriesPackImg;
}

export function resolveRecreationImageUrl(url?: string, index = 0): string {
  if (isUsableImageUrl(url)) {
    return url;
  }
  const imgs = [recreationTourBannerImg, accommodationMashhadImg, accommodationResidenceImg, showcaseWelfareHospitalityImg];
  return imgs[index % imgs.length];
}

export function handleImageErrorFallback(
  event: React.SyntheticEvent<HTMLImageElement>,
  fallbackUrl: string
): void {
  const img = event.currentTarget;
  if (img.dataset.fallbackApplied === '1') return;
  img.dataset.fallbackApplied = '1';
  if (fallbackUrl && img.src !== fallbackUrl) {
    img.src = fallbackUrl;
  }
}

export const DEFAULT_SHOWCASE_IMAGES: Record<string, string> = {
  hero_portrait: consultantPortraitDefaultImg,
  unified_showcase: showcaseResearchLibraryImg,
  honors_showcase: honorsAcademicAwardImg,
  rulings_showcase: judicialRulingsHallImg,
  research_promo: scholarlyResearchChamberImg,
  course_showcase: showcaseCoursesMaleSeminarImg,
  counseling_promo: showcaseSpecializedCounselingMaleImg,
  counseling_general_showcase: showcaseGeneralCounselingCalmImg,
  welfare_showcase: showcaseWelfareHospitalityImg,
  multimedia_showcase: productAudioLecturesImg,
  books_showcase: showcaseBooksArchiveImg,
  cartable_showcase: showcaseCartableOfficialDeskImg,
  synergy_showcase: showcaseSynergyMaleRoundtableImg,
};

export const SHOWCASE_IMAGE_LABELS: Array<{ key: string; title: string; desc: string }> = [
  { key: 'hero_portrait', title: 'تصویر / پرتره بنر خوش‌آمدگویی', desc: 'تصویر کنار بنر خوش‌آمد بالای داشبورد در تم ۲ و تم ۳' },
  { key: 'unified_showcase', title: 'تصویر پیش‌فرض نمایشگاه جامع', desc: 'تصویر کلی قاب نمایشگاه جامع خدمات' },
  { key: 'honors_showcase', title: 'تصویر پیش‌فرض افتخارات و انتصابات', desc: 'بنر پیش‌فرض تبریک انتصابات و رتبه‌های برتر' },
  { key: 'rulings_showcase', title: 'تصویر ویترین تالار آراء قضایی', desc: 'پوستر و پس‌زمینه ویترین آراء در حالت ساده و کاروسل' },
  { key: 'research_promo', title: 'تصویر ویترین خدمات پژوهشی', desc: 'تصویر پس‌زمینه باشگاه راهبری پژوهش و رساله‌ها' },
  { key: 'course_showcase', title: 'تصویر ویترین دوره‌های علمی', desc: 'پوستر ویترین دوره‌ها و کارگاه‌های فقه القضا' },
  { key: 'counseling_promo', title: 'تصویر ویترین مشاوره تخصصی شغلی و تحصیلی', desc: 'پوستر خدمات مشاوره تخصصی شغلی و نخبگان' },
  { key: 'counseling_general_showcase', title: 'تصویر ویترین خدمات روانشناختی و مشاوره', desc: 'پوستر خدمات روانشناختی، مشاوره و تحکیم خانواده' },
  { key: 'welfare_showcase', title: 'تصویر ویترین رفاهیات و تسهیلات', desc: 'تصویر خدمات رفاهی، وام و اقامتگاه‌ها' },
  { key: 'multimedia_showcase', title: 'تصویر ویترین درس‌گفتارها و چندرسانه‌ای', desc: 'پوستر آرشیو صوت و تصویر جلسات' },
  { key: 'books_showcase', title: 'تصویر ویترین کتاب و محصولات چند رسانه‌ای', desc: 'تصویر موسوعه‌ها، چندرسانه‌ای و صوت تخصصی' },
  { key: 'cartable_showcase', title: 'تصویر ویترین کارتابل درخواست‌ها', desc: 'تصویر کارت کارتابل اداری و پیگیری درخواست‌ها' },
  { key: 'synergy_showcase', title: 'تصویر ویترین دیوار هم‌افزایی', desc: 'تصویر کارت تالار هم‌افزایی و همیاری علمی نخبگان' },
];

export const BUILTIN_HONOR_IMAGES: Record<string, string> = {
  'builtin:judicial_appointment': judicialRulingsHallImg,
  'builtin:academic_award': honorsAcademicAwardImg,
  'builtin:research_library': scholarlyResearchChamberImg,
  'builtin:rulings_justice': showcaseRulingsJusticeImg,
};

export function resolveHonorImageUrl(url?: string, fallbackIndex = 0): string {
  if (!url || !isUsableImageUrl(url)) {
    const honorDefaults = [honorsAcademicAwardImg, judicialRulingsHallImg, showcaseRulingsJusticeImg];
    return honorDefaults[fallbackIndex % honorDefaults.length];
  }
  if (BUILTIN_HONOR_IMAGES[url]) {
    return BUILTIN_HONOR_IMAGES[url];
  }
  return url;
}

export function resolveShowcaseImageUrl(
  sectionKey: string,
  overrides?: Record<string, string>
): string | undefined {
  const override = overrides?.[sectionKey];
  if (isUsableImageUrl(override)) {
    return override;
  }
  return DEFAULT_SHOWCASE_IMAGES[sectionKey];
}
