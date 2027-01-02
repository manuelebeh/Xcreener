import type { LibraryKind } from '../store';

export function formatCaptureDimensions(width: number, height: number): string {
  return `${width} × ${height}`;
}

/** SQLite writes "2027-01-10 11:00:00", in UTC but without saying so. */
function parseDate(value: string): Date {
  return new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatDay(isoDate: string, now = new Date()): string {
  const date = parseDate(isoDate);
  // Rounded: a day is 23 or 25 hours long when the clocks change.
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / 86_400_000);
  if (daysAgo === 0) {
    return 'Today';
  }
  if (daysAgo === 1) {
    return 'Yesterday';
  }
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatTime(isoDate: string): string {
  return parseDate(isoDate).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/** Splits a list already sorted by date into one group per local day. */
export function groupByDay<T extends { createdAt: string }>(
  items: T[],
  now = new Date()
): { label: string; items: T[] }[] {
  const groups: { label: string; items: T[] }[] = [];
  for (const item of items) {
    const label = formatDay(item.createdAt, now);
    const last = groups.at(-1);
    if (last?.label === label) {
      last.items.push(item);
    } else {
      groups.push({ label, items: [item] });
    }
  }
  return groups;
}

export function isVideoCapture(format: string): boolean {
  return format === 'gif' || format === 'mp4';
}

export function isOfKind(format: string, kind: LibraryKind): boolean {
  return kind === 'all' || isVideoCapture(format) === (kind === 'recording');
}
