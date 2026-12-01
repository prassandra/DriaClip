import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADSENSE_CLIENT,
  ADSENSE_SLOTS,
  getDefaultResponsiveGridSlots,
  resolveAdSlotConfig,
} from './adSenseConfig';

test('resolves Header & Billboard Homepage unit (5462390377)', () => {
  assert.equal(ADSENSE_CLIENT, 'ca-pub-2212969526982215');
  const cfg = resolveAdSlotConfig(ADSENSE_SLOTS.billboard);
  assert.equal(cfg.slotId, '5462390377');
  assert.equal(cfg.variant, 'billboard');
  assert.equal(cfg.isFixedRectangle, false);
  assert.equal(cfg.style.display, 'block');
  assert.equal(cfg.style.width, '100%');
  assert.equal(cfg.style.padding, 0);
  assert.equal(cfg.dataAdFormat, 'auto');
  assert.equal(cfg.dataFullWidthResponsive, 'true');
});

test('resolves Side Banner unit (1222928318)', () => {
  const cfg = resolveAdSlotConfig(ADSENSE_SLOTS.sideBanner);
  assert.equal(cfg.slotId, '1222928318');
  assert.equal(cfg.variant, 'side');
  assert.equal(cfg.isFixedRectangle, false);
  assert.equal(cfg.style.display, 'block');
  assert.equal(cfg.style.width, '100%');
  assert.equal(cfg.style.padding, 0);
  assert.equal(cfg.dataAdFormat, 'auto');
  assert.equal(cfg.dataFullWidthResponsive, 'true');
});

test('resolves fixed 300x250 rectangle unit (1116459861) without auto format override', () => {
  const cfg = resolveAdSlotConfig(ADSENSE_SLOTS.rectangle300x250);
  assert.equal(cfg.slotId, '1116459861');
  assert.equal(cfg.variant, 'rectangle');
  assert.equal(cfg.isFixedRectangle, true);
  assert.equal(cfg.style.display, 'inline-block');
  assert.equal(cfg.style.width, '300px');
  assert.equal(cfg.style.height, '250px');
  assert.equal(cfg.dataAdFormat, undefined);
  assert.equal(cfg.dataFullWidthResponsive, undefined);
});

test('default responsive main grids never include fixed 300x250 slot (1116459861)', () => {
  for (const cols of [2, 3] as const) {
    const slots = getDefaultResponsiveGridSlots(cols);
    assert.equal(slots.length, cols);
    assert.equal(slots.includes(ADSENSE_SLOTS.rectangle300x250), false);
    for (const s of slots) {
      const cfg = resolveAdSlotConfig(s);
      assert.equal(cfg.isFixedRectangle, false);
      assert.equal(cfg.dataAdFormat, 'auto');
      assert.equal(cfg.dataFullWidthResponsive, 'true');
    }
  }
});
