import React, { useEffect, useRef, useState } from 'react';
import { Megaphone } from 'lucide-react';

interface AdSenseSlotProps {
  slotId?: string;
  adClient?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  className?: string;
  fullWidthResponsive?: boolean;
  minHeight?: number;
  label?: string;
  compact?: boolean;
}

type AdState = 'loading' | 'filled' | 'unfilled';

/**
 * AdSenseSlot:
 * - Renders official Google AdSense <ins class="adsbygoogle"> in every placement.
 * - Initializes ads via IntersectionObserver + rAF-debounced ResizeObserver without ResizeObserver loops.
 * - Collapses cleanly when AdSense marks the unit as unfilled or is blocked, without showing promo placeholders.
 */
export const AdSenseSlot: React.FC<AdSenseSlotProps> = ({
  slotId = '5462390377',
  adClient = 'ca-pub-2212969526982215',
  format = 'auto',
  className = '',
  fullWidthResponsive = true,
  label = 'Iklan Sponsor',
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const [adState, setAdState] = useState<AdState>('loading');
  const isPushed = useRef(false);

  useEffect(() => {
    const el = insRef.current;
    const wrapper = containerRef.current;
    if (!el) return;

    let unfilledTimer: ReturnType<typeof setTimeout> | null = null;
    let hasEnteredViewport = false;

    const startUnfilledTimer = () => {
      if (unfilledTimer) return;
      // Collapse cleanly if still unfilled/blocked 3.5s after entering viewport
      unfilledTimer = setTimeout(() => {
        setAdState((prev) => (prev === 'loading' ? 'unfilled' : prev));
      }, 3500);
    };

    const evaluateAdStatus = () => {
      const adStatus = el.getAttribute('data-ad-status');
      const pushedStatus = el.getAttribute('data-adsbygoogle-status');
      const iframe = el.querySelector('iframe');

      if (adStatus === 'filled') {
        setAdState('filled');
        return;
      }

      if (adStatus === 'unfilled') {
        setAdState('unfilled');
        return;
      }

      // Some responsive AdSense units render an iframe with explicit non-zero height before setting data-ad-status
      if (pushedStatus === 'done' && iframe) {
        const iframeHeight = iframe.getBoundingClientRect().height;
        const iframeAttrHeight = parseInt(iframe.getAttribute('height') || '0', 10);
        const insHeightAttr = parseInt((el as HTMLElement).style.height || '0', 10);
        if ((iframeHeight > 40 || iframeAttrHeight > 40) && insHeightAttr > 40) {
          setAdState('filled');
        }
      }
    };

    evaluateAdStatus();

    const observer = new MutationObserver(() => {
      evaluateAdStatus();
    });

    observer.observe(el, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ['data-ad-status', 'data-adsbygoogle-status', 'style', 'height'],
    });

    const tryPushAd = () => {
      if (isPushed.current) return true;
      if (!el) return false;

      if (el.getAttribute('data-adsbygoogle-status')) {
        isPushed.current = true;
        return true;
      }

      // Ensure container has measurable width before pushing to avoid availableWidth=0 errors
      const width = el.offsetWidth || el.getBoundingClientRect().width;
      if (width < 100) {
        return false;
      }

      try {
        if (typeof window !== 'undefined') {
          ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
          isPushed.current = true;
          return true;
        }
      } catch {
        // AdSense already initialized or blocked
      }
      return false;
    };

    const pushTimer = setTimeout(() => {
      tryPushAd();
    }, 100);

    // Retry pushing if element becomes visible/resized later (e.g. tab switch)
    let resizeObserver: ResizeObserver | null = null;
    let resizeRafId: number | null = null;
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
      resizeObserver.observe(el);
    }

    // Trigger unfilled collapse timer only once slot approaches viewport
    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && wrapper) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && !hasEnteredViewport) {
              hasEnteredViewport = true;
              if (tryPushAd()) {
                resizeObserver?.disconnect();
              }
              startUnfilledTimer();
              intersectionObserver?.disconnect();
            }
          }
        },
        { rootMargin: '350px 0px' }
      );
      intersectionObserver.observe(wrapper);
    } else {
      startUnfilledTimer();
    }

    return () => {
      observer.disconnect();
      if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      clearTimeout(pushTimer);
      if (unfilledTimer) clearTimeout(unfilledTimer);
    };
  }, [slotId, adClient]);

  const isFilled = adState === 'filled';
  const isUnfilled = adState === 'unfilled';

  const outerSpacing = compact
    ? 'w-full max-w-full my-0 px-0'
    : 'w-full max-w-full sm:max-w-3xl lg:max-w-5xl mx-auto my-3 sm:my-4 px-1 sm:px-2';

  if (isUnfilled) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`adsense-wrapper ${outerSpacing} ${className}`}
    >
      <div
        className={`relative w-full rounded-2xl transition-colors duration-300 overflow-hidden ${
          isFilled
            ? 'p-2 sm:p-3 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800/90 shadow-md'
            : 'bg-transparent'
        }`}
      >
        {isFilled && (
          <div className="w-full flex items-center justify-between px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
            <span className="flex items-center gap-1.5">
              <Megaphone className="h-3 w-3 text-violet-500" />
              <span>{label}</span>
            </span>
            <span className="font-mono text-[9px] text-slate-400 dark:text-slate-600">
              clip.driacom.com
            </span>
          </div>
        )}

        <div className="block w-full relative z-10">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{
              display: 'block',
              width: '100%',
              maxWidth: '100%',
              backgroundColor: 'transparent',
              margin: '0 auto',
              textAlign: 'center',
            }}
            data-ad-client={adClient}
            data-ad-slot={slotId}
            data-ad-format={format}
            data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
          />
        </div>
      </div>
    </div>
  );
};

interface AdSlotGridProps {
  columns?: 2 | 3;
  slotId?: string;
  className?: string;
}

export const AdSlotGrid: React.FC<AdSlotGridProps> = ({
  columns = 2,
  slotId = '5462390377',
  className = '',
}) => {
  const gridColsClass =
    columns === 3
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2';

  return (
    <div className={`w-full grid ${gridColsClass} gap-4 ${className}`}>
      {Array.from({ length: columns }).map((_, idx) => (
        <AdSenseSlot key={idx} slotId={slotId} format="auto" compact />
      ))}
    </div>
  );
};
