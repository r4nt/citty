import { describe, expect, it } from 'vitest';
import { getResourceDir } from '../../game/assets';

describe('GLB Asset Resource Path Resolution', () => {
  it('extracts directory base path so external Textures/*.png resolve properly', () => {
    expect(getResourceDir('./assets/kenney/retro-fantasy/floor.glb')).toBe(
      './assets/kenney/retro-fantasy/',
    );
    expect(getResourceDir('/citty/assets/kenney/retro-fantasy/wall-door.glb')).toBe(
      '/citty/assets/kenney/retro-fantasy/',
    );
    expect(getResourceDir('./assets/kenney/platformer/cloud.glb')).toBe(
      './assets/kenney/platformer/',
    );
    expect(getResourceDir('cloud.glb')).toBe('');
  });
});
