import { describe, expect, it } from 'vitest';
import { parseUsername } from '../../src/stats/parse-username';
import { usernameSchema } from '../../src/stats/username';
import { monthWindows, wrappedPeriod } from '../../src/stats/year';

describe('wrappedPeriod', () => {
  it('uses the current year up to today', () => {
    const period = wrappedPeriod(new Date('2027-06-15T10:00:00Z'));
    expect(period).toMatchObject({ year: 2027, isComplete: false, to: '2027-06-15T10:00:00.000Z' });
    expect(monthWindows(period)).toHaveLength(6);
  });

  it('recaps the whole previous year during January', () => {
    const period = wrappedPeriod(new Date('2027-01-31T23:00:00Z'));
    expect(period).toMatchObject({ year: 2026, isComplete: true });
    const windows = monthWindows(period);
    expect(windows).toHaveLength(12);
    expect(windows.at(-1)?.to).toBe('2026-12-31T23:59:59.000Z');
  });
});

describe('usernameSchema', () => {
  it.each(['torvalds', '@gaearon', ' a-b ', 'a'.repeat(39)])('accepts %j', (value) => {
    const username = value.trim().replace(/^@/, '');
    expect(usernameSchema.parse(value)).toBe(username);
    expect(parseUsername(value)).toBe(username);
  });

  it.each(['', '-asere', 'a_b', 'a/b', 'a b', 'a'.repeat(40), 'x is:private'])(
    'rejects %j',
    (value) => {
      expect(usernameSchema.safeParse(value).success).toBe(false);
      expect(parseUsername(value)).toBeNull();
    },
  );
});
