import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADSENSE_CLIENT,
  ADSENSE_SLOTS,
  AdSlotVariant,
  getDefaultResponsiveGridSlots,
  resolveAdSlotConfig,
} from '../utils/adSenseConfig';

interface AdSenseSlotProps {
  slotId?: string;
  adClient?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  variant?: AdSlotVariant;
  className?: string;
  fullWidthResponsive?: boolean;
  compact?: boolean;
  eager?: boolean;
}

/**
 * AdSenseSlot:
 * - Supports all 3 configured units cleanly:
 *   - 5462390377: Header & Billboard Homepage (display:block, auto, full-width-responsive)
 *   - 1222928318: Side Banner (display:block, auto, full-width-responsive)
 *   - 1116459861: Fixed 300x250 Medium Rectangle (display:inline-block; width:300px; height:250px)
 * - Mounts <ins class="adsbygoogle"> ONLY when near/inside the viewport (or eager=true),
 *   so un-scrolled or CSS-hidden slots never sit un-stamped in the DOM and hijack adsbygoogle.push({}).
 * - Zero padding and overflow-visible so ads never clip or get starved of width.
 */
export const AdSenseSlot: React.FC<AdSenseSlotProps> = ({
  slotId = ADSENSE_SLOTS.billboard,
  adClient = ADSENSE_CLIENT,
  variant,
  className = '',
  eager = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const [isActivated, setIsActivated] = useState(false);

  const resolved = useMemo(
    () => resolveAdSlotConfig(slotId, variant),
    [slotId, variant]
  );

  // Step 1: Mount <ins class="adsbygoogle"> ONLY when visible, container width >= minContainerWidth,
  // and either eager=true or within 150px of the viewport. This guarantees every mounted <ins>
  // is immediately pushable and never sits hidden/narrow in the DOM stealing another slot's push.
  useEffect(() => {
    setIsActivated(false);
    const wrapper = containerRef.current;
    if (!wrapper) return;

    let isNearViewport = eager;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let rafId: number | null = null;
    let cancelled = false;

    const tryActivate = () => {
      if (cancelled || !isNearViewport) return false;
      const cs = getComputedStyle(wrapper);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const rect = wrapper.getBoundingClientRect();
      if (rect.width < resolved.minContainerWidth) return false;
      setIsActivated(true);
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      return true;
    };

    if (!eager) {
      const r = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      if (r.top <= vh + 150 && r.bottom >= -150) {
        isNearViewport = true;
      }
    }

    if (tryActivate()) {
      return () => {
        cancelled = true;
      };
    }

    if (!isNearViewport && typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              isNearViewport = true;
              tryActivate();
              break;
            }
          }
        },
        { rootMargin: '150px 0px' }
      );
      intersectionObserver.observe(wrapper);
    }

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          rafId = null;
          tryActivate();
        });
      });
      resizeObserver.observe(wrapper);
    }

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
    };
  }, [eager, resolved.slotId, resolved.variant, resolved.minContainerWidth]);

  // Step 2: Synchronously queue adsbygoogle.push({}) as soon as <ins> commits to the DOM.
  // Maintain a strict 1:1 ratio of mounted <ins> elements to push({}) calls.
  useEffect(() => {
    if (!isActivated) return;
    const el = insRef.current;
    if (!el) return;
    if (el.dataset.driaclipPushed === '1') return;

    const currentStatus = el.getAttribute('data-adsbygoogle-status');
    const hasUnpushedInDom =
      document.querySelectorAll(
        'ins.adsbygoogle[data-ad-client]:not([data-adsbygoogle-status])'
      ).length > 0;

    if (currentStatus && !hasUnpushedInDom) {
      el.dataset.driaclipPushed = '1';
      return;
    }

    try {
      if (typeof window !== 'undefined') {
        el.dataset.driaclipPushed = '1';
        ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      }
    } catch {
      // AdSense already initialized or unavailable
    }
  }, [isActivated, resolved.slotId, resolved.variant, adClient]);

  return (
    <div
      ref={containerRef}
      className={`adsense-wrapper w-full max-w-full p-0 m-0 overflow-visible text-center ${className}`}
      style={{ padding: 0 }}
    >
      {isActivated && (
        <ins
          key={`${adClient}-${resolved.slotId}-${resolved.variant}`}
          ref={insRef}
          className="adsbygoogle"
          style={resolved.style}
          data-ad-client={adClient}
          data-ad-slot={resolved.slotId}
          {...(resolved.dataAdFormat ? { 'data-ad-format': resolved.dataAdFormat } : {})}
          {...(resolved.dataFullWidthResponsive
            ? { 'data-full-width-responsive': resolved.dataFullWidthResponsive }
            : {})}
        />
      )}
    </div>
  );
};

interface SideBannerRailProps {
  minViewportWidth?: number;
  widthClass?: string;
  slotId?: string;
  className?: string;
}

/**
 * SideBannerRail:
 * Mounts the desktop Right Sidebar (<ins>) ONLY when viewport width satisfies minViewportWidth,
 * ensuring hidden sidebars never leave un-pushed <ins> tags in the DOM.
 * Uses 300px column width so both Side Banner (1222928318, auto) and 300x250 (1116459861) fill reliably.
 */
export const SideBannerRail: React.FC<SideBannerRailProps> = ({
  minViewportWidth = 1200,
  widthClass = 'w-[300px]',
  slotId = ADSENSE_SLOTS.sideBanner,
  className = '',
}) => {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= minViewportWidth : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(`(min-width: ${minViewportWidth}px)`);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [minViewportWidth]);

  if (!matches) return null;

  return (
    <aside
      aria-label="Sidebar Iklan"
      data-testid="right-ad-sidebar"
      className={`${widthClass} shrink-0 py-5 sm:py-6 ${className}`}
    >
      <div className="sticky top-24 w-full p-0 overflow-visible flex flex-col gap-5">
        <div className="w-full p-0 overflow-visible">
          <AdSenseSlot slotId={slotId} eager />
        </div>

        <div className="w-full p-0 overflow-visible">
          <AdSenseSlot slotId={ADSENSE_SLOTS.rectangle300x250} eager />
        </div>
      </div>
    </aside>
  );
};

interface AdSlotGridProps {
  columns?: 2 | 3;
  slotId?: string;
  slots?: string[];
  className?: string;
}

export const AdSlotGrid: React.FC<AdSlotGridProps> = ({
  columns = 2,
  slotId,
  slots,
  className = '',
}) => {
  const resolvedSlots =
    slots && slots.length > 0
      ? slots
      : slotId
      ? Array.from({ length: columns }, () => slotId)
      : getDefaultResponsiveGridSlots(columns);

  const gridColsClass =
    columns === 3
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2';

  return (
    <div className={`w-full grid ${gridColsClass} gap-4 p-0 overflow-visible items-center ${className}`}>
      {resolvedSlots.slice(0, columns).map((id, idx) => (
        <div key={`${id}-${idx}`} className="min-w-0 w-full p-0 overflow-visible">
          <AdSenseSlot slotId={id} />
        </div>
      ))}
    </div>
  );
};
