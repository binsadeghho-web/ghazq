import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ChevronLeft, ChevronRight, Sparkles, Award, Pause, Play } from 'lucide-react';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { handleImageErrorFallback } from '../../data/showcaseImages';
import type { Theme3PaletteTokens } from './theme3Palettes';
import { THEME3_PALETTES } from './theme3Palettes';

export interface Theme3VisualSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  metaText: string;
  ctaLabel: string;
  imageUrl?: string;
  accentGradient: string;
  icon: any;
  onPress: () => void;
}

interface Theme3ShowcaseDeckProps {
  title: string;
  headerIcon?: any;
  slides: Theme3VisualSlide[];
  fallbackImageUrl: string;
  cardsPerPageDesktop?: number;
  goldBorderAccent?: boolean;
  autoMotion?: boolean;
  motionSpeedPxPerSec?: number;
  variant?: 'services' | 'honors';
  palette?: Theme3PaletteTokens;
}

export const Theme3ShowcaseDeck: React.FC<Theme3ShowcaseDeckProps> = ({
  title,
  headerIcon: HeaderIcon = Sparkles,
  slides,
  fallbackImageUrl,
  cardsPerPageDesktop = 3,
  goldBorderAccent = false,
  autoMotion = true,
  motionSpeedPxPerSec = 26,
  variant = 'services',
  palette = THEME3_PALETTES.emerald_gold,
}) => {
  const [slideImgFailed, setSlideImgFailed] = useState<Record<string, boolean>>({});
  const [isPaused, setIsPaused] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const isPausedRef = useRef(false);
  const isHoveredRef = useRef(false);
  const autoMotionRef = useRef(autoMotion);
  const speedRef = useRef(motionSpeedPxPerSec);
  const cycleWidthRef = useRef(0);
  const baseXRef = useRef(0);

  const stepAnimRef = useRef<{
    startOffset: number;
    delta: number;
    startTime: number;
    duration: number;
  } | null>(null);

  isPausedRef.current = isPaused;
  autoMotionRef.current = autoMotion;
  speedRef.current = Math.max(8, Number(motionSpeedPxPerSec) || 24);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };
    updateWidth();
    const rafCheck = requestAnimationFrame(updateWidth);
    window.addEventListener('resize', updateWidth);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => updateWidth());
      ro.observe(el);
    }
    return () => {
      cancelAnimationFrame(rafCheck);
      window.removeEventListener('resize', updateWidth);
      ro?.disconnect();
    };
  }, [slides.length, autoMotion]);

  const isHonors = variant === 'honors';

  // Sparse Honors & Card Layout Policy:
  // - 1 card -> full 100% single featured showcase
  // - 2 cards -> full 100% symmetric 2-column showcase
  // - 3+ cards -> configured cardsPerPageDesktop
  const effectiveDesktopCount =
    slides.length <= 1
      ? 1
      : slides.length === 2
      ? 2
      : Math.max(1, cardsPerPageDesktop);

  const visibleCount =
    containerWidth > 0 && containerWidth < 768
      ? 1
      : containerWidth > 0 && containerWidth < 1024
      ? Math.min(2, effectiveDesktopCount)
      : effectiveDesktopCount;

  const gap = 16;
  const effectiveViewportW = containerWidth > 0 ? containerWidth : 960;
  const cardWidth = Math.max(220, (effectiveViewportW - gap * (visibleCount - 1)) / visibleCount);
  const slotWidth = cardWidth + gap;

  const isTrackMode =
    slides.length >= 2 &&
    (autoMotion || slides.length > visibleCount);

  const cycleWidth = isTrackMode ? slides.length * slotWidth : 0;
  const leftBufferCopies = isTrackMode && cycleWidth > 0
    ? Math.max(1, Math.ceil(effectiveViewportW / cycleWidth) + 1)
    : 1;
  const anchorCopyIndex = leftBufferCopies;
  const copies = isTrackMode ? leftBufferCopies + 2 : 1;
  const anchorRightTrackX = (anchorCopyIndex + 1) * cycleWidth - gap;
  const baseX = isTrackMode ? effectiveViewportW - anchorRightTrackX : 0;

  cycleWidthRef.current = cycleWidth;
  baseXRef.current = baseX;

  // Deterministic LTR track geometry:
  // Each copy renders [...slides].reverse() inside a dir="ltr" track with marginRight=gap.
  // At offset=0, copy[anchorCopyIndex]'s rightmost card (slides[0]) is flush with the viewport's right edge.
  // As offset increases 0 -> +cycleWidth, the track smoothly translates rightward so slides[0], slides[1], ...
  // glide gracefully across the viewport while copies[0..anchorCopyIndex-1] enter seamlessly from the left.
  const applyTransform = useCallback(() => {
    const cw = cycleWidthRef.current;
    if (!trackRef.current || cw <= 0) return;
    const normalized = ((offsetRef.current % cw) + cw) % cw;
    offsetRef.current = normalized;
    const translateX = baseXRef.current + normalized;
    trackRef.current.style.transform = `translate3d(${translateX}px, 0, 0)`;
  }, []);

  const slideSignature = slides.map(s => s.id).join('|');
  useEffect(() => {
    offsetRef.current = 0;
    stepAnimRef.current = null;
    applyTransform();
  }, [slideSignature, isTrackMode, applyTransform]);

  useEffect(() => {
    applyTransform();
  }, [containerWidth, cycleWidth, baseX, applyTransform]);

  useEffect(() => {
    if (!isTrackMode || cycleWidth <= 0) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - lastTime));
      lastTime = now;

      if (stepAnimRef.current) {
        const anim = stepAnimRef.current;
        const t = Math.min(1, (now - anim.startTime) / anim.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        offsetRef.current = anim.startOffset + anim.delta * eased;
        applyTransform();
        if (t >= 1) {
          stepAnimRef.current = null;
        }
      } else if (autoMotionRef.current && !isPausedRef.current && !isHoveredRef.current) {
        offsetRef.current += (speedRef.current * dt) / 1000;
        applyTransform();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isTrackMode, cycleWidth, applyTransform]);

  if (slides.length === 0) return null;

  const handleStep = (direction: -1 | 1) => {
    if (!isTrackMode || cycleWidth <= 0) return;
    stepAnimRef.current = {
      startOffset: offsetRef.current,
      delta: direction * slotWidth,
      startTime: performance.now(),
      duration: 320,
    };
  };

  // Single Featured Honor Card (100% full width rich split card)
  const renderSingleFeaturedHonor = (slide: Theme3VisualSlide) => {
    const SlideIcon = slide.icon;
    const imgFailed = Boolean(slideImgFailed[slide.id]);
    return (
      <motion.button
        key={slide.id}
        type="button"
        dir="rtl"
        whileHover={{ y: -3 }}
        whileTap={{ scale: 0.99 }}
        onClick={slide.onPress}
        style={{
          borderColor: palette.deckCardBorder,
          background: palette.heroGradient,
          boxShadow: palette.cardShadow,
        }}
        className="w-full relative rounded-[28px] overflow-hidden text-right border cursor-pointer group grid grid-cols-1 md:grid-cols-12 min-h-[235px]"
      >
        <div className="md:col-span-5 relative min-h-[190px] md:min-h-full overflow-hidden">
          {slide.imageUrl && !imgFailed ? (
            <img
              src={slide.imageUrl}
              alt={slide.title}
              referrerPolicy="no-referrer"
              onError={e => {
                if (
                  fallbackImageUrl &&
                  e.currentTarget.src !== fallbackImageUrl &&
                  e.currentTarget.dataset.fallbackApplied !== '1'
                ) {
                  handleImageErrorFallback(e, fallbackImageUrl);
                } else {
                  setSlideImgFailed(prev => ({ ...prev, [slide.id]: true }));
                }
              }}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full luxury-lattice-bg flex items-center justify-center">
              <Award className="w-20 h-20 opacity-25" style={{ color: palette.heroAccentText }} />
            </div>
          )}
          <div
            aria-hidden="true"
            className="hidden md:block absolute inset-y-0 left-0 w-16"
            style={{ background: 'linear-gradient(to right, rgba(6,26,20,0.85), transparent)' }}
          />
        </div>

        <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-4 text-white relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px"
            style={{ background: palette.heroAccentLine }}
          />
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border border-white/20 bg-white/10"
              style={{ color: palette.heroAccentText }}
            >
              <SlideIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{slide.kicker}</span>
            </span>
            <span
              className="w-9 h-9 rounded-full bg-white/12 border border-white/20 flex items-center justify-center transition-transform group-hover:-translate-x-1"
              style={{ color: palette.heroAccentText }}
            >
              <ArrowLeft className="w-4 h-4" />
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg sm:text-xl font-black leading-snug text-white">
              {slide.title}
            </h3>
            <p className="text-xs sm:text-sm text-stone-200/90 font-medium line-clamp-2">
              {slide.subtitle}
            </p>
          </div>

          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold opacity-90" style={{ color: palette.heroSubText }}>
              {slide.metaText}
            </span>
            <span className="font-black" style={{ color: palette.heroAccentText }}>
              {slide.ctaLabel} ←
            </span>
          </div>
        </div>
      </motion.button>
    );
  };

  const renderCard = (slide: Theme3VisualSlide, sIdx: number, copyIdx: number) => {
    const SlideIcon = slide.icon;
    const imgFailed = Boolean(slideImgFailed[slide.id]);
    return (
      <motion.button
        key={`${slide.id}_copy_${copyIdx}`}
        type="button"
        dir="rtl"
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.985 }}
        onClick={slide.onPress}
        style={{
          ...(isTrackMode ? { width: `${cardWidth}px`, marginRight: `${gap}px` } : undefined),
          borderColor: goldBorderAccent ? palette.deckCardBorder : palette.cardBorder,
          boxShadow: palette.cardShadow,
        }}
        className={`${
          isTrackMode ? 'shrink-0' : 'w-full'
        } ${isHonors ? 'h-[244px]' : 'h-[228px]'} relative rounded-[26px] overflow-hidden text-right border transition-shadow cursor-pointer group bg-gradient-to-br ${slide.accentGradient}`}
      >
        {slide.imageUrl && !imgFailed ? (
          <img
            src={slide.imageUrl}
            alt={slide.title}
            referrerPolicy="no-referrer"
            loading={sIdx === 0 && copyIdx === 0 ? 'eager' : 'lazy'}
            onError={e => {
              if (
                fallbackImageUrl &&
                e.currentTarget.src !== fallbackImageUrl &&
                e.currentTarget.dataset.fallbackApplied !== '1'
              ) {
                handleImageErrorFallback(e, fallbackImageUrl);
              } else {
                setSlideImgFailed(prev => ({ ...prev, [slide.id]: true }));
              }
            }}
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 luxury-lattice-bg opacity-55 flex items-center justify-center">
            <SlideIcon className="w-20 h-20 opacity-20" style={{ color: palette.deckCardCtaText }} />
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: palette.deckCardScrim }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px"
          style={{ background: palette.heroAccentLine }}
        />

        {/* Extra decorative sheen & double hairline border for Honors cards (Item 7) */}
        {isHonors && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-[20px] border border-white/12 group-hover:border-white/25 transition-colors"
          />
        )}

        <div className="relative z-10 h-full p-5 flex flex-col justify-between text-white">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`${
                isHonors
                  ? 'px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-xs border border-white/20'
                  : ''
              } text-[11px] font-black truncate flex items-center gap-1.5`}
              style={{ color: palette.deckCardCtaText }}
            >
              <SlideIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{slide.kicker}</span>
            </span>
            <span
              className="w-8 h-8 rounded-full bg-white/15 group-hover:bg-white border border-white/25 flex items-center justify-center shrink-0 transition-colors"
              style={{ color: palette.deckCardCtaText }}
            >
              <ArrowLeft className="w-4 h-4 group-hover:text-stone-900 transition-colors" />
            </span>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-[15px] font-black leading-snug line-clamp-2 text-white">
              {slide.title}
            </h3>
            <p className="text-[11px] text-stone-200/90 line-clamp-1 font-medium">
              {slide.subtitle}
            </p>
            <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold truncate opacity-90" style={{ color: palette.heroSubText }}>
                {slide.metaText}
              </span>
              <span className="font-black shrink-0 whitespace-nowrap" style={{ color: palette.deckCardCtaText }}>
                {slide.ctaLabel} ←
              </span>
            </div>
          </div>
        </div>
      </motion.button>
    );
  };

  return (
    <section
      aria-label={title}
      className="space-y-3.5"
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
    >
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs"
            style={{
              background: palette.deckHeaderIconBg,
              color: palette.deckHeaderIconText,
              borderColor: palette.deckHeaderIconBorder,
            }}
          >
            <HeaderIcon className="w-4 h-4" />
          </span>
          <h2 className="text-[15px] font-black truncate" style={{ color: palette.cardHeadingText }}>
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold tabular-nums" style={{ color: palette.cardSubText }}>
            {toPersianNumbers(slides.length)} کارت فعال
          </span>

          {isTrackMode && autoMotion && (
            <button
              type="button"
              onClick={() => setIsPaused(p => !p)}
              title={isPaused ? 'ادامه حرکت خودکار' : 'توقف حرکت'}
              style={{
                backgroundColor: palette.deckArrowBg,
                borderColor: palette.deckArrowBorder,
                color: palette.deckArrowText,
              }}
              className="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          )}

          {isTrackMode && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                style={{
                  backgroundColor: palette.deckArrowBg,
                  borderColor: palette.deckArrowBorder,
                  color: palette.deckArrowText,
                }}
                className="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shadow-2xs hover:opacity-90"
                aria-label="اسلاید قبلی"
              >
                <ChevronRight className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                style={{
                  backgroundColor: palette.deckArrowBg,
                  borderColor: palette.deckArrowBorder,
                  color: palette.deckArrowText,
                }}
                className="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shadow-2xs hover:opacity-90"
                aria-label="اسلاید بعدی"
              >
                <ChevronLeft className="w-[18px] h-[18px]" />
              </button>
            </div>
          )}
        </div>
      </div>

      {isTrackMode ? (
        <div ref={viewportRef} dir="ltr" className="overflow-hidden py-1 -my-1">
          <div ref={trackRef} dir="ltr" className="flex w-max will-change-transform">
            {Array.from({ length: copies }).map((_, copyIdx) =>
              [...slides].reverse().map((slide, sIdx) => renderCard(slide, sIdx, copyIdx))
            )}
          </div>
        </div>
      ) : slides.length === 1 && isHonors ? (
        <div>{renderSingleFeaturedHonor(slides[0])}</div>
      ) : slides.length === 1 ? (
        <div className="grid grid-cols-1">{renderCard(slides[0], 0, 0)}</div>
      ) : slides.length === 2 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {slides.map((slide, sIdx) => renderCard(slide, sIdx, 0))}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 md:grid-cols-2 ${
            effectiveDesktopCount === 4
              ? 'lg:grid-cols-4'
              : effectiveDesktopCount === 2
              ? 'lg:grid-cols-2'
              : 'lg:grid-cols-3'
          } gap-4`}
        >
          {slides.map((slide, sIdx) => renderCard(slide, sIdx, 0))}
        </div>
      )}
    </section>
  );
};
