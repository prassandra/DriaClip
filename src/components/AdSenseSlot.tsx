import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADSENSE_CLIENT,
  ADSENSE_SLOTS,
  AdSlotVariant,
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
  const isPushed = useRef(false);
  const [isActivated, setIsActivated] = useState(eager);

  const resolved = useMemo(
    () => resolveAdSlotConfig(slotId, variant),
    [slotId, variant]
  );

  // Step 1: Activate <ins> mount only when eager OR approaching viewport (450px prefetch)
  useEffect(() => {
    if (eager) {
      setIsActivated(true);
      return;
    }

    const wrapper = containerRef.current;
    if (!wrapper) return;

    const checkNearViewport = () => {
      const cs = getComputedStyle(wrapper);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      return r.width > 0 && r.top <= vh + 450 && r.bottom >= -450;
    };

    if (checkNearViewport()) {
      setIsActivated(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setIsActivated(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cs = getComputedStyle(wrapper);
            if (cs.display !== 'none' && cs.visibility !== 'hidden') {
              setIsActivated(true);
              observer.disconnect();
            }
          }
        }
      },
      { rootMargin: '450px 0px' }
    );
    observer.observe(wrapper);

    return () => observer.disconnect();
  }, [eager]);

  // Step 2: Once <ins> is mounted in DOM, verify measurable width and push to adsbygoogle queue
  useEffect(() => {
    if (!isActivated) return;
    isPushed.current = false;

    const el = insRef.current;
    const wrapper = containerRef.current;
    if (!el || !wrapper) return;

    const tryPushAd = () => {
      if (isPushed.current) return true;
      if (!el || !wrapper) return false;

      if (el.getAttribute('data-adsbygoogle-status') || el.childElementCount > 0) {
        isPushed.current = true;
        return true;
      }

      const cs = getComputedStyle(el);
      const wrapCs = getComputedStyle(wrapper);
      if (
        cs.display === 'none' ||
        cs.visibility === 'hidden' ||
        wrapCs.display === 'none' ||
        wrapCs.visibility === 'hidden'
      ) {
        return false;
      }

      const rect = el.getBoundingClientRect();
      const wrapRect = wrapper.getBoundingClientRect();
      const effectiveWidth = Math.max(rect.width, wrapRect.width);
      if (effectiveWidth < resolved.minContainerWidth) {
        return false;
      }

      try {
        if (typeof window !== 'undefined') {
          ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
          isPushed.current = true;
          return true;
        }
      } catch {
        // AdSense already initialized or unavailable
      }
      return false;
    };

    let resizeObserver: ResizeObserver | null = null;
    let resizeRafId: number | null = null;

    const pushTimer = setTimeout(() => {
      if (tryPushAd()) return;

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          if (isPushed.current) {
            resizeObserver?.disconnect();
            return;
          }
          if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
          resizeRafId = requestAnimationFrame(() => {
            resizeRafId = null;
            if (!isPushed.current && tryPushAd()) {
              resizeObserver?.disconnect();
            }
          });
        });
        resizeObserver.observe(wrapper);
      }
    }, 50);

    return () => {
      clearTimeout(pushTimer);
      if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [isActivated, resolved.slotId, resolved.variant, resolved.minContainerWidth, adClient]);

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
  minViewportWidth: number;
  widthClass: string;
  slotId?: string;
}

/**
 * SideBannerRail:
 * Mounts the desktop Side Banner (<ins>) ONLY when viewport width satisfies minViewportWidth,
 * ensuring hidden sidebars never leave un-pushed <ins> tags in the DOM.
 */
export const SideBannerRail: React.FC<SideBannerRailProps> = ({
  minViewportWidth,
  widthClass,
  slotId = ADSENSE_SLOTS.sideBanner,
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
    <aside className={`${widthClass} shrink-0 py-6`}>
      <div className="sticky top-24 p-0 overflow-visible">
        <AdSenseSlot slotId={slotId} eager />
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
      : columns === 3
      ? [
          ADSENSE_SLOTS.rectangle300x250,
          ADSENSE_SLOTS.sideBanner,
          ADSENSE_SLOTS.rectangle300x250,
        ]
      : [ADSENSE_SLOTS.rectangle300x250, ADSENSE_SLOTS.sideBanner];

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
