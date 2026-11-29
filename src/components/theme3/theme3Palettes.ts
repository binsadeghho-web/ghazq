import type { Theme3PaletteId } from '../../types';

export interface Theme3PaletteTokens {
  id: Theme3PaletteId;
  name: string;
  subtitle: string;
  // Page canvas & header
  pageBg: string;
  headerBg: string;
  headerBorder: string;
  brandBoxBg: string;
  brandBoxText: string;
  brandTitleText: string;
  brandSubText: string;
  navText: string;
  navHoverBg: string;
  navActivePillBg: string;
  navActivePillText: string;
  navActivePillIcon: string;
  // Hero card (dark featured pass)
  heroGradient: string;
  heroBorder: string;
  heroShadow: string;
  heroAccentLine: string;
  heroAccentText: string;
  heroSubText: string;
  heroCtaBg: string;
  heroCtaText: string;
  heroSecondaryBtnBg: string;
  heroSecondaryBtnBorder: string;
  heroStatBorder: string;
  // Light surface cards (Ledger, Dock, Workbench)
  cardBg: string;
  cardMutedBg: string;
  cardBorder: string;
  cardShadow: string;
  cardHeadingText: string;
  cardSubText: string;
  // Icon & badge accents
  accentBadgeBg: string;
  accentBadgeText: string;
  accentBadgeBorder: string;
  primaryButtonBg: string;
  primaryButtonHoverBg: string;
  primaryButtonText: string;
  // Deck & overlay
  deckHeaderIconBg: string;
  deckHeaderIconText: string;
  deckHeaderIconBorder: string;
  deckArrowBg: string;
  deckArrowHoverBg: string;
  deckArrowBorder: string;
  deckArrowText: string;
  deckCardBorder: string;
  deckCardScrim: string;
  deckCardCtaText: string;
  // Workshop spotlight
  spotlightBg: string;
  spotlightBorder: string;
  spotlightIconBg: string;
  spotlightBadgeBg: string;
  spotlightBadgeText: string;
  // Swatch preview colors for studio UI
  swatchPrimary: string;
  swatchSecondary: string;
  swatchCanvas: string;
}

export const THEME3_PALETTES: Record<Theme3PaletteId, Theme3PaletteTokens> = {
  emerald_gold: {
    id: 'emerald_gold',
    name: 'زمرد و عاج زرین',
    subtitle: 'ترکیب کلاسیک کرم عاجی، سبز زمردی و طلایی کهربایی',
    pageBg: '#F5F3EC',
    headerBg: 'rgba(245,243,236,0.92)',
    headerBorder: '#DFD8C4',
    brandBoxBg: 'linear-gradient(135deg, #071E17 0%, #0E3428 100%)',
    brandBoxText: '#F3D078',
    brandTitleText: '#071E17',
    brandSubText: '#525E58',
    navText: '#525E58',
    navHoverBg: '#ECE6D6',
    navActivePillBg: '#071E17',
    navActivePillText: '#FFFFFF',
    navActivePillIcon: '#F3D078',
    heroGradient: 'linear-gradient(135deg, #061A14 0%, #0B2A20 52%, #082119 100%)',
    heroBorder: 'rgba(243, 208, 120, 0.28)',
    heroShadow: '0 24px 54px -24px rgba(6,26,20,0.72)',
    heroAccentLine: 'linear-gradient(to left, transparent, rgba(243,208,120,0.8), transparent)',
    heroAccentText: '#F3D078',
    heroSubText: '#A7F3D0',
    heroCtaBg: 'linear-gradient(to left, #D4AF37, #E8C15A, #F3D078)',
    heroCtaText: '#071E17',
    heroSecondaryBtnBg: 'rgba(255,255,255,0.1)',
    heroSecondaryBtnBorder: 'rgba(255,255,255,0.16)',
    heroStatBorder: 'rgba(243, 208, 120, 0.18)',
    cardBg: '#FFFFFF',
    cardMutedBg: '#FBF8EF',
    cardBorder: 'rgba(221, 211, 184, 0.9)',
    cardShadow: '0 14px 34px -20px rgba(7,30,23,0.16)',
    cardHeadingText: '#071E17',
    cardSubText: '#525E58',
    accentBadgeBg: '#FAF3DF',
    accentBadgeText: '#0D3B2E',
    accentBadgeBorder: '#DFD8C4',
    primaryButtonBg: '#071E17',
    primaryButtonHoverBg: '#0D3327',
    primaryButtonText: '#F3D078',
    deckHeaderIconBg: 'linear-gradient(135deg, #071E17 0%, #113D30 100%)',
    deckHeaderIconText: '#F3D078',
    deckHeaderIconBorder: 'rgba(243, 208, 120, 0.35)',
    deckArrowBg: '#FFFFFF',
    deckArrowHoverBg: '#F5F2E8',
    deckArrowBorder: '#DFD8C4',
    deckArrowText: '#071E17',
    deckCardBorder: 'rgba(243, 208, 120, 0.3)',
    deckCardScrim: 'linear-gradient(to top, #04120D 0%, rgba(4,18,13,0.72) 55%, rgba(0,0,0,0.18) 100%)',
    deckCardCtaText: '#F3D078',
    spotlightBg: 'linear-gradient(to left, #FAF5E8, #FFFFFF, #F2FBF7)',
    spotlightBorder: '#DFD8C4',
    spotlightIconBg: '#071E17',
    spotlightBadgeBg: '#FEF3C7',
    spotlightBadgeText: '#92400E',
    swatchPrimary: '#071E17',
    swatchSecondary: '#F3D078',
    swatchCanvas: '#F5F3EC',
  },
  sapphire_pearl: {
    id: 'sapphire_pearl',
    name: 'لاجورد سلطنتی و مرمر نقره‌ای',
    subtitle: 'ترکیب مدرن مرمر یخی، سورمه‌ای لاجوردی، برنز شامپاینی و فیروزه‌ای شفاف',
    pageBg: '#F1F5FA',
    headerBg: 'rgba(241,245,250,0.92)',
    headerBorder: '#CFD9E8',
    brandBoxBg: 'linear-gradient(135deg, #0B1F3A 0%, #153661 100%)',
    brandBoxText: '#E2C08D',
    brandTitleText: '#0B1F3A',
    brandSubText: '#475973',
    navText: '#475973',
    navHoverBg: '#E2E9F4',
    navActivePillBg: '#0F294A',
    navActivePillText: '#FFFFFF',
    navActivePillIcon: '#7DD3FC',
    heroGradient: 'linear-gradient(135deg, #08172E 0%, #0F2B4E 54%, #163963 100%)',
    heroBorder: 'rgba(125, 211, 252, 0.30)',
    heroShadow: '0 24px 54px -24px rgba(8,23,46,0.68)',
    heroAccentLine: 'linear-gradient(to left, transparent, rgba(125,211,252,0.8), transparent)',
    heroAccentText: '#E7C796',
    heroSubText: '#BAE6FD',
    heroCtaBg: 'linear-gradient(to left, #B68A4C, #D5AE72, #E9CAA0)',
    heroCtaText: '#08172E',
    heroSecondaryBtnBg: 'rgba(255,255,255,0.11)',
    heroSecondaryBtnBorder: 'rgba(186,230,253,0.22)',
    heroStatBorder: 'rgba(125, 211, 252, 0.2)',
    cardBg: '#FFFFFF',
    cardMutedBg: '#F5F8FD',
    cardBorder: '#D2DCEB',
    cardShadow: '0 14px 34px -20px rgba(11,31,58,0.16)',
    cardHeadingText: '#0B1F3A',
    cardSubText: '#4A5D78',
    accentBadgeBg: '#EAF1FB',
    accentBadgeText: '#0F294A',
    accentBadgeBorder: '#CBD7EA',
    primaryButtonBg: '#0F294A',
    primaryButtonHoverBg: '#193E6C',
    primaryButtonText: '#E7C796',
    deckHeaderIconBg: 'linear-gradient(135deg, #0B1F3A 0%, #193E6C 100%)',
    deckHeaderIconText: '#E7C796',
    deckHeaderIconBorder: 'rgba(125, 211, 252, 0.35)',
    deckArrowBg: '#FFFFFF',
    deckArrowHoverBg: '#EAF1FB',
    deckArrowBorder: '#CBD7EA',
    deckArrowText: '#0B1F3A',
    deckCardBorder: 'rgba(125, 211, 252, 0.32)',
    deckCardScrim: 'linear-gradient(to top, #061224 0%, rgba(10,28,54,0.72) 55%, rgba(6,18,36,0.2) 100%)',
    deckCardCtaText: '#E7C796',
    spotlightBg: 'linear-gradient(to left, #EEF4FC, #FFFFFF, #F4F7FB)',
    spotlightBorder: '#CBD7EA',
    spotlightIconBg: '#0F294A',
    spotlightBadgeBg: '#DBEAFE',
    spotlightBadgeText: '#1E3A8A',
    swatchPrimary: '#0F294A',
    swatchSecondary: '#7DD3FC',
    swatchCanvas: '#F1F5FA',
  },
};

export function getTheme3Palette(paletteId?: Theme3PaletteId): Theme3PaletteTokens {
  return paletteId === 'sapphire_pearl'
    ? THEME3_PALETTES.sapphire_pearl
    : THEME3_PALETTES.emerald_gold;
}
