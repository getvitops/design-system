import { describe, expect, it, vi } from 'vite-plus/test';
import { DESIGN_TAG, setPageCache } from './cache.ts';

describe('setPageCache', () => {
  it('merges hint tags with the design tag, without duplicates', () => {
    const set = vi.fn();
    setPageCache({ cache: { enabled: true, set } }, { tags: ['a', 'b'] }, undefined, {
      tags: ['b'],
    });
    expect(set).toHaveBeenCalledWith({ tags: [DESIGN_TAG, 'a', 'b'] });
  });

  it('does nothing when caching is off or absent', () => {
    const set = vi.fn();
    setPageCache({ cache: { enabled: false, set } }, { tags: ['a'] });
    setPageCache({}, { tags: ['a'] });
    expect(set).not.toHaveBeenCalled();
  });
});
