import React, { useEffect, useRef } from 'react';

interface AdSenseSlotProps {
  slotId?: string;
  adClient?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  className?: string;
  fullWidthResponsive?: boolean;
  compact?: boolean;
}

/**
 * AdSenseSlot:
 * - Zero padding and overflow-visible so Google AdSense creatives never clip or shrink.
 * - Keeps <ins class="adsbygoogle"> mounted and auto-sized natively by AdSense (no artificial timer unmount).
 * - Initializes ads via IntersectionObserver + rAF-debounced ResizeObserver without ResizeObserver loops.
 */
export const AdSenseSlot: React.FC<AdSenseSlotProps> = ({
  slotId = '5462390377',
  adClient = 'ca-pub-2212969526982215',
  format = 'auto',
  className = '',
  fullWidthResponsive = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const isPushed = useRef(false);

  useEffect(() => {
    const el = insRef.current;
    const wrapper = containerRef.current;
    if (!el) return;

    const tryPushAd = () => {
      if (isPushed.current) return true;
      if (!el) return false;

      if (el.getAttribute('data-adsbygoogle-status')) {
        isPushed.current = true;
        return true;
      }

      // Ensure container has measurable width before pushing to avoid availableWidth=0 errors
      const width = el.offsetWidth || el.getBoundingClientRect().width;
      if (width < 50) {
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
    }, 120);

    // Retry pushing if element becomes visible/resized later (e.g. modal open or tab switch)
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

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && wrapper) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              if (tryPushAd()) {
                resizeObserver?.disconnect();
              }
              intersectionObserver?.disconnect();
            }
          }
        },
        { rootMargin: '400px 0px' }
      );
      intersectionObserver.observe(wrapper);
    }

    return () => {
      if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      clearTimeout(pushTimer);
    };
  }, [slotId, adClient]);

  return (
    <div
      ref={containerRef}
      className={`adsense-wrapper w-full max-w-full p-0 m-0 overflow-visible ${className}`}
      style={{ padding: 0 }}
    >
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{
          display: 'block',
          width: '100%',
          maxWidth: '100%',
          padding: 0,
          margin: '0 auto',
          backgroundColor: 'transparent',
          textAlign: 'center',
          overflow: 'visible',
        }}
        data-ad-client={adClient}
        data-ad-slot={slotId}
        data-ad-format={format}
        data-full-width-responsive={fullWidthResponsive ? 'true' : 'false'}
      />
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
    <div className={`w-full grid ${gridColsClass} gap-4 p-0 overflow-visible ${className}`}>
      {Array.from({ length: columns }).map((_, idx) => (
        <div key={idx} className="min-w-0 w-full p-0 overflow-visible">
          <AdSenseSlot slotId={slotId} format="auto" compact />
        </div>
      ))}
    </div>
  );
};
