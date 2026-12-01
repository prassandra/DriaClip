export const ADSENSE_CLIENT = 'ca-pub-2212969526982215' as const;

export const ADSENSE_SLOTS = {
  billboard: '5462390377',
  sideBanner: '1222928318',
  rectangle300x250: '1116459861',
} as const;

export type AdSlotVariant = 'billboard' | 'side' | 'rectangle' | 'auto';

export interface ResolvedAdSlotConfig {
  slotId: string;
  variant: 'billboard' | 'side' | 'rectangle';
  isFixedRectangle: boolean;
  minContainerWidth: number;
  style: {
    display: 'block' | 'inline-block';
    width?: string;
    height?: string;
    maxWidth?: string;
    padding: 0;
  };
  dataAdFormat?: 'auto';
  dataFullWidthResponsive?: 'true';
}

export function resolveAdSlotConfig(
  slotId?: string,
  variant?: AdSlotVariant
): ResolvedAdSlotConfig {
  const normalizedVariant =
    variant === 'rectangle' || slotId === ADSENSE_SLOTS.rectangle300x250
      ? 'rectangle'
      : variant === 'side' || slotId === ADSENSE_SLOTS.sideBanner
      ? 'side'
      : 'billboard';

  if (normalizedVariant === 'rectangle') {
    return {
      slotId: slotId || ADSENSE_SLOTS.rectangle300x250,
      variant: 'rectangle',
      isFixedRectangle: true,
      minContainerWidth: 260,
      style: {
        display: 'inline-block',
        width: '300px',
        height: '250px',
        maxWidth: '100%',
        padding: 0,
      },
      dataAdFormat: undefined,
      dataFullWidthResponsive: undefined,
    };
  }

  if (normalizedVariant === 'side') {
    return {
      slotId: slotId || ADSENSE_SLOTS.sideBanner,
      variant: 'side',
      isFixedRectangle: false,
      minContainerWidth: 120,
      style: {
        display: 'block',
        width: '100%',
        padding: 0,
      },
      dataAdFormat: 'auto',
      dataFullWidthResponsive: 'true',
    };
  }

  return {
    slotId: slotId || ADSENSE_SLOTS.billboard,
    variant: 'billboard',
    isFixedRectangle: false,
    minContainerWidth: 160,
    style: {
      display: 'block',
      width: '100%',
      padding: 0,
    },
    dataAdFormat: 'auto',
    dataFullWidthResponsive: 'true',
  };
}

export const RESPONSIVE_MAIN_AD_SLOTS = [
  ADSENSE_SLOTS.billboard,
  ADSENSE_SLOTS.sideBanner,
] as const;

export function getDefaultResponsiveGridSlots(columns: 2 | 3): string[] {
  return columns === 3
    ? [ADSENSE_SLOTS.billboard, ADSENSE_SLOTS.sideBanner, ADSENSE_SLOTS.billboard]
    : [ADSENSE_SLOTS.billboard, ADSENSE_SLOTS.sideBanner];
}
