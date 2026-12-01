import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampWatermarkScale,
  normalizeWatermarkOpacity,
  getFFmpegImageOverlayParams,
  getCanvasImageOverlayRect,
  parseImageDataUrl,
  resolveWatermarkFlags,
} from './watermarkHelpers.ts';

test('clampWatermarkScale bounds input between 8 and 45 with default 18', () => {
  assert.equal(clampWatermarkScale(undefined), 18);
  assert.equal(clampWatermarkScale(2), 8);
  assert.equal(clampWatermarkScale(80), 45);
  assert.equal(clampWatermarkScale(24.6), 25);
});

test('normalizeWatermarkOpacity bounds input between 0.2 and 1.0', () => {
  assert.equal(normalizeWatermarkOpacity(undefined), 0.9);
  assert.equal(normalizeWatermarkOpacity(5), 0.2);
  assert.equal(normalizeWatermarkOpacity(150), 1);
  assert.equal(normalizeWatermarkOpacity(75), 0.75);
});

test('getFFmpegImageOverlayParams calculates even widths and safe-zone coordinates', () => {
  const params = getFFmpegImageOverlayParams(1080, 1920, '9:16', 'safe-top-right', 20, 80, false);
  assert.equal(params.widthPx % 2, 0);
  assert.equal(params.widthPx, 216);
  assert.equal(params.opacity, 0.8);
  assert.ok(params.xExpr.includes('main_w-overlay_w-'));
  assert.equal(params.yExpr, String(Math.round(1920 * 0.068)));

  const withText = getFFmpegImageOverlayParams(1080, 1920, '9:16', 'center-top', 20, 100, true);
  assert.equal(withText.xExpr, '(main_w-overlay_w)/2');
  assert.ok(Number(withText.yExpr) > Math.round(1920 * 0.062));
});

test('getCanvasImageOverlayRect keeps overlay inside frame bounds', () => {
  const rect = getCanvasImageOverlayRect(720, 1280, 400, 200, '9:16', 'safe-bottom-right', 20, 85, false);
  assert.equal(rect.width, 144);
  assert.equal(rect.height, 72);
  assert.equal(rect.opacity, 0.85);
  assert.ok(rect.x > 500 && rect.x + rect.width <= 720);
  assert.ok(rect.y > 900 && rect.y + rect.height <= 1280);
});

test('parseImageDataUrl validates and decodes png/jpg/webp base64 data URLs', () => {
  const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 1, 2, 3, 4]);
  const url = `data:image/png;base64,${pngBytes.toString('base64')}`;
  const parsed = parseImageDataUrl(url);
  assert.ok(parsed);
  assert.equal(parsed?.ext, 'png');
  assert.equal(parsed?.buffer.length, pngBytes.length);

  assert.equal(parseImageDataUrl('not-a-data-url'), null);
  assert.equal(parseImageDataUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='), null);
});

test('resolveWatermarkFlags resolves text, image, and both modes safely', () => {
  assert.deepEqual(resolveWatermarkFlags({ watermark: false, watermarkMode: 'both', hasWatermarkImage: true }), {
    drawText: false,
    drawImage: false,
  });
  assert.deepEqual(resolveWatermarkFlags({ watermark: true, watermarkMode: 'image', hasWatermarkImage: true }), {
    drawText: false,
    drawImage: true,
  });
  assert.deepEqual(resolveWatermarkFlags({ watermark: true, watermarkMode: 'image', hasWatermarkImage: false }), {
    drawText: true,
    drawImage: false,
  });
  assert.deepEqual(resolveWatermarkFlags({ watermark: true, watermarkMode: 'both', hasWatermarkImage: true }), {
    drawText: true,
    drawImage: true,
  });
});
