import { describe, expect, it } from 'vitest';
import { buildCacheBustedUrl, shouldTriggerAutoUpdate } from '../../game/autoUpdate';

describe('Auto-Update Version Checker', () => {
  it('builds a cache-busted URL with ?v=<version> while preserving existing query params and hash', () => {
    expect(buildCacheBustedUrl('https://r4nt.github.io/citty/', '20261213-abc1234')).toBe(
      'https://r4nt.github.io/citty/?v=20261213-abc1234',
    );
    expect(
      buildCacheBustedUrl('https://r4nt.github.io/citty/?v=old&lang=de#map', '20261213-def5678'),
    ).toBe('https://r4nt.github.io/citty/?v=20261213-def5678&lang=de#map');
  });

  it('triggers reload only for a genuinely newer unseen version and guards against reload loops', () => {
    expect(shouldTriggerAutoUpdate('v1', 'v2', null)).toBe(true);
    expect(shouldTriggerAutoUpdate('v1', 'v1', null)).toBe(false);
    expect(shouldTriggerAutoUpdate('v1', '', null)).toBe(false);
    expect(shouldTriggerAutoUpdate('v1', null, null)).toBe(false);
    // Loop guard: already attempted reload for v2 in this session!
    expect(shouldTriggerAutoUpdate('v1', 'v2', 'v2')).toBe(false);
    // Still allows jumping to v3 later in the same session
    expect(shouldTriggerAutoUpdate('v1', 'v3', 'v2')).toBe(true);
  });
});
