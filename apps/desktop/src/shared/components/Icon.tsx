import { clsx } from 'clsx';

/** One 20px grid and stroke for every interface icon, from the Xcreener Paper file. */
const PATHS = {
  grid: 'M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM11.5 11.5h5v5h-5z',
  photo: 'M3 5h14v10H3zM3 13l4-4 4 4 2-2 4 4',
  video: 'M3 5.5h9.5v9H3zM12.5 9l4.5-2.5v7L12.5 11',
  globe:
    'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM3.2 10h13.6M10 3c2.6 2.2 2.6 11.8 0 14M10 3c-2.6 2.2-2.6 11.8 0 14',
  folder: 'M3 5.5h5l1.5 2H17v8.5H3z',
  close: 'M5.5 5.5l9 9M14.5 5.5l-9 9',
  plus: 'M10 4v12M4 10h12',
  search: 'M9 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM13 13l4 4',
  undo: 'M7 6 3.5 9.5 7 13M4 9.5h8.5a4 4 0 0 1 0 8H9',
  redo: 'M13 6l3.5 3.5L13 13M16 9.5H7.5a4 4 0 0 0 0 8H11',
  color: 'M3 4h14v12H3zM3 16 17 4',
  frame: 'M3 4h14v12H3zM3 7.5h14',
  text: 'M4.5 5.5V4h11v1.5M10 4v12M8 16h4',
  hide: 'M3 10s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5ZM4 16 16 4',
  sliders:
    'M3 6h8M15 6h2M3 14h2M9 14h8M11 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 14a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  crop: 'M6 2.5V14h11.5M2.5 6H14v11.5',
  lock: 'M5 9h10v7.5H5zM7 9V6.5a3 3 0 0 1 6 0V9',
  highlight: 'M4 16.5h12M6 12.5l6.5-8 3 2.4-6.5 8H6z',
  user: 'M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3.5 17c.5-3.5 3-5 6.5-5s6 1.5 6.5 5',
  share: 'M10 12.5V3M6.5 6 10 2.8 13.5 6M5 9.5H3.8V17h12.4V9.5H15',
  people:
    'M7.5 9.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4ZM2.5 16c.3-2.8 2.2-4 5-4s4.7 1.2 5 4M13 9.3a2.3 2.3 0 1 0-.6-4.5M14.5 12.2c1.8.3 2.9 1.5 3.1 3.5',
  star: 'm10 3 2.2 4.5 5 .7-3.6 3.5.8 4.9-4.4-2.3-4.4 2.3.8-4.9L2.8 8.2l5-.7z',
  card: 'M2.5 5h15v10h-15zM2.5 8.5h15M5.5 12h3',
  keyboard: 'M2.5 5.5h15v9h-15zM5.5 8.5h.1M8.5 8.5h.1M11.5 8.5h.1M14.5 8.5h.1M7 11.5h6',
  clock: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM10 6v4.2l2.8 1.6',
  list: 'M7 5h10M7 10h10M7 15h10M3.5 5h.1M3.5 10h.1M3.5 15h.1',
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'size-4' }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={clsx('shrink-0', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
