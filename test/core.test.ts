import { describe, it, expect } from 'vitest';
import { coreHealth } from '../core/index.js';

describe('core', () => {
  it('reports healthy', () => {
    expect(coreHealth().ok).toBe(true);
  });
});
