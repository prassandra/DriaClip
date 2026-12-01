import type {
  AspectRatio,
  WatermarkMode,
  WatermarkPosition,
} from '../types/driaclip.ts';

export interface ImageOverlayCoords {
  widthPx: number;
  xExpr: string;
  yExpr: string;
  opacity: number;
}

export interface CanvasOverlayRect {
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
}

/**
 * Clamp watermark image scale percentage (relative to output video width)
 */
export function clampWatermarkScale(scale?: number): number {
  const num = Number(scale);
  if (!Number.isFinite(num)) return 18;
  return Math.max(8, Math.min(45, Math.round(num)));
}

/**
 * Clamp watermark opacity percentage (20..100) and return 0.2..1.0 factor
 */
export function normalizeWatermarkOpacity(opacityPercent?: number): number {
  const num = Number(opacityPercent);
  if (!Number.isFinite(num)) return 0.9;
  const clamped = Math.max(20, Math.min(100, num));
  return Number((clamped / 100).toFixed(2));
}

/**
 * Computes FFmpeg overlay coordinates & target width for image watermark
 * across 9:16, 1:1, and 16:9 safe zones.
 */
export function getFFmpegImageOverlayParams(
  targetW: number,
  targetH: number,
  aspectRatio: AspectRatio = '9:16',
  position: WatermarkPosition = 'safe-top-left',
  scalePercent: number = 18,
  opacityPercent: number = 90,
  hasTextAlongside: boolean = false
): ImageOverlayCoords {
  const pct = clampWatermarkScale(scalePercent);
  // Keep even pixel width >= 24 for clean scaling
  const rawW = Math.max(24, Math.round((targetW * pct) / 100));
  const widthPx = rawW % 2 === 0 ? rawW : rawW + 1;
  const opacity = normalizeWatermarkOpacity(opacityPercent);

  let marginX = Math.round(targetW * 0.05);
  let safeTop = Math.round(targetH * 0.068);
  let safeBottomExpr = `${Math.round(targetH * 0.82)}-overlay_h`;

  if (aspectRatio === '1:1') {
    marginX = Math.round(targetW * 0.04);
    safeTop = marginX;
    safeBottomExpr = `main_h-overlay_h-${marginX}`;
  } else if (aspectRatio === '16:9') {
    marginX = Math.round(targetW * 0.035);
    safeTop = Math.round(targetH * 0.05);
    safeBottomExpr = `main_h-overlay_h-${safeTop}`;
  }

  // Offset vertically if text watermark is also rendered at the same position
  const textOffset = hasTextAlongside ? Math.max(36, Math.round(targetW * 0.065)) : 0;

  let xExpr = `${marginX}`;
  let yExpr = `${safeTop + textOffset}`;

  if (position === 'safe-top-right') {
    xExpr = `main_w-overlay_w-${marginX}`;
    yExpr = `${safeTop + textOffset}`;
  } else if (position === 'center-top') {
    const centerTop = aspectRatio === '9:16' ? Math.round(targetH * 0.062) : safeTop;
    xExpr = `(main_w-overlay_w)/2`;
    yExpr = `${centerTop + textOffset}`;
  } else if (position === 'safe-bottom-left') {
    xExpr = `${marginX}`;
    yExpr = textOffset > 0 ? `${safeBottomExpr}-${textOffset}` : safeBottomExpr;
  } else if (position === 'safe-bottom-right') {
    xExpr = `main_w-overlay_w-${marginX}`;
    yExpr = textOffset > 0 ? `${safeBottomExpr}-${textOffset}` : safeBottomExpr;
  }

  return { widthPx, xExpr, yExpr, opacity };
}

/**
 * Computes Canvas 2D coordinates for drawing an image overlay onto a video frame.
 */
export function getCanvasImageOverlayRect(
  targetW: number,
  targetH: number,
  imgNaturalW: number,
  imgNaturalH: number,
  aspectRatio: AspectRatio = '9:16',
  position: WatermarkPosition = 'safe-top-left',
  scalePercent: number = 18,
  opacityPercent: number = 90,
  hasTextAlongside: boolean = false
): CanvasOverlayRect {
  const pct = clampWatermarkScale(scalePercent);
  const drawW = Math.max(24, Math.round((targetW * pct) / 100));
  const safeImgW = Math.max(1, imgNaturalW);
  const safeImgH = Math.max(1, imgNaturalH);
  const maxDrawH = Math.round(targetH * 0.25);
  let width = drawW;
  let height = Math.max(12, Math.round((drawW * safeImgH) / safeImgW));
  if (height > maxDrawH) {
    height = maxDrawH;
    width = Math.max(12, Math.round((height * safeImgW) / safeImgH));
  }

  let marginX = Math.round(targetW * 0.05);
  let safeTop = Math.round(targetH * 0.068);
  let safeBottomY = Math.round(targetH * 0.82) - height;

  if (aspectRatio === '1:1') {
    marginX = Math.round(targetW * 0.04);
    safeTop = marginX;
    safeBottomY = targetH - height - marginX;
  } else if (aspectRatio === '16:9') {
    marginX = Math.round(targetW * 0.035);
    safeTop = Math.round(targetH * 0.05);
    safeBottomY = targetH - height - safeTop;
  }

  const textOffset = hasTextAlongside ? Math.max(36, Math.round(targetW * 0.065)) : 0;

  let x = marginX;
  let y = safeTop + textOffset;

  if (position === 'safe-top-right') {
    x = targetW - width - marginX;
    y = safeTop + textOffset;
  } else if (position === 'center-top') {
    const centerTop = aspectRatio === '9:16' ? Math.round(targetH * 0.062) : safeTop;
    x = Math.round((targetW - width) / 2);
    y = centerTop + textOffset;
  } else if (position === 'safe-bottom-left') {
    x = marginX;
    y = safeBottomY - textOffset;
  } else if (position === 'safe-bottom-right') {
    x = targetW - width - marginX;
    y = safeBottomY - textOffset;
  }

  return {
    x: Math.max(4, Math.min(targetW - width - 4, x)),
    y: Math.max(4, Math.min(targetH - height - 4, y)),
    width,
    height,
    opacity: normalizeWatermarkOpacity(opacityPercent),
  };
}

/**
 * Decodes a base64 image data URL (`data:image/png;base64,...`) cleanly into a Buffer.
 */
export function parseImageDataUrl(
  dataUrl?: string
): { ext: 'png' | 'jpg' | 'webp'; buffer: Buffer } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;
  const mimeSub = match[1].toLowerCase();
  if (mimeSub === 'svg+xml') {
    // SVG should have been rasterized client-side via canvas; skip raw SVG for FFmpeg
    return null;
  }
  const ext: 'png' | 'jpg' | 'webp' = mimeSub === 'jpeg' || mimeSub === 'jpg' ? 'jpg' : (mimeSub as 'png' | 'webp');
  try {
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length < 16 || buffer.length > 10 * 1024 * 1024) return null;
    return { ext, buffer };
  } catch {
    return null;
  }
}

/**
 * Resolves effective watermark behavior given mode + image presence.
 */
export function resolveWatermarkFlags(options: {
  watermark?: boolean;
  watermarkMode?: WatermarkMode;
  hasWatermarkImage: boolean;
}): { drawText: boolean; drawImage: boolean } {
  if (options.watermark === false) {
    return { drawText: false, drawImage: false };
  }
  const mode: WatermarkMode = options.watermarkMode || (options.hasWatermarkImage ? 'image' : 'text');
  if (mode === 'image') {
    return options.hasWatermarkImage
      ? { drawText: false, drawImage: true }
      : { drawText: true, drawImage: false };
  }
  if (mode === 'both') {
    return {
      drawText: true,
      drawImage: options.hasWatermarkImage,
    };
  }
  return { drawText: true, drawImage: false };
}
