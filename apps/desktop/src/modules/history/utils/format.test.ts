import { expect, it } from 'vitest';
import { formatTime, groupByDay, isOfKind } from './format';

it('groups captures by local day, newest first', () => {
  const now = new Date(2027, 0, 10, 12);
  const at = (day: number, hour: number) => ({
    createdAt: new Date(2027, 0, day, hour).toISOString(),
  });
  const groups = groupByDay([at(10, 11), at(10, 1), at(9, 23), at(2, 8)], now);

  expect(groups.map((group) => group.items.length)).toEqual([2, 1, 1]);
  expect(groups[0]?.label).toBe('Today');
  expect(groups[1]?.label).toBe('Yesterday');
  expect(groups[2]?.label).toContain('2');
});

it('reads SQLite dates as UTC', () => {
  expect(formatTime('2027-01-10 11:00:00')).toBe(formatTime('2027-01-10T11:00:00Z'));
});

it('sorts images from recordings', () => {
  const formats = ['png', 'gif', 'mp4'];
  const shown = (kind: Parameters<typeof isOfKind>[1]) =>
    formats.filter((format) => isOfKind(format, kind));
  expect(shown('all')).toEqual(formats);
  expect(shown('image')).toEqual(['png']);
  expect(shown('recording')).toEqual(['gif', 'mp4']);
});
