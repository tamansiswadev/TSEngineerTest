import { describe, expect, it } from 'vitest';
import { ageOn, formatTime } from './format';

describe('format', () => {
  it('shows times in WIB', () => {
    expect(formatTime('2026-11-27T02:05:00.000Z')).toBe('09:05');
  });

  it('counts age only after the birthday', () => {
    expect(ageOn('1990-12-01', new Date('2026-11-30'))).toBe(35);
    expect(ageOn('1990-12-01', new Date('2026-12-01'))).toBe(36);
  });
});
