/**
 * Background colors taken from shotcandy.app (https://github.com/btahir/shotcandy, MIT).
 * Ids carry a `candy-` prefix so they never collide with the older presets.
 */
import type { GradientPreset, MeshBlob } from './types';

/** `angle` is in canvas degrees: CSS angle minus 90. */
function linear(id: string, name: string, angle: number, colors: string[], mid = 0.5) {
  return {
    id: `candy-${id}`,
    name,
    angle,
    stops: colors.map((color, index) => ({
      offset: colors.length === 3 && index === 1 ? mid : index / (colors.length - 1),
      color,
    })),
  } satisfies GradientPreset;
}

/** Blobs are `[x%, y%, color, radius%]`, as in CSS `radial-gradient(circle at x y, …)`. */
function mesh(
  id: string,
  name: string,
  base: string,
  blobs: [number, number, string, number][]
): GradientPreset {
  const parsed: MeshBlob[] = blobs.map(([x, y, color, radius]) => ({
    x: x / 100,
    y: y / 100,
    color,
    radius: radius / 100,
  }));
  return {
    id: `candy-mesh-${id}`,
    name,
    angle: 45,
    // Renderers without mesh support fall back to these two colors.
    stops: [
      { offset: 0, color: parsed[0]?.color ?? base },
      { offset: 1, color: base },
    ],
    mesh: { base, blobs: parsed },
  };
}

export const CANDY_GRADIENTS: GradientPreset[] = [
  linear('sherbet', 'Sherbet', 45, ['#ffb38a', '#ff8fab', '#ff6f91']),
  linear('tangerine', 'Tangerine Dream', 45, ['#ffd84d', '#ff9a3c', '#ff5f6d'], 0.55),
  linear('lemonade', 'Lemonade', 60, ['#fff6c9', '#ffd84d']),
  linear('mint-julep', 'Mint Julep', 45, ['#c8f7e1', '#5fd4a8']),
  linear('blueberry', 'Blueberry Soda', 55, ['#a9c8ff', '#4f6bff']),
  linear('grape', 'Grape Soda', 70, ['#2b2440', '#5b3fd6', '#8b6cff'], 0.6),
  linear('cotton-candy', 'Cotton Candy', 30, ['#ffc6da', '#b9d4ff']),
  linear('peach', 'Peach Fizz', 90, ['#ffe0c7', '#ff9e7a']),
  linear('licorice', 'Black Licorice', 70, ['#2a2530', '#0e0c10']),
];

export const CANDY_MESHES: GradientPreset[] = [
  mesh('sherbet', 'Sherbet mesh', '#ffc7b8', [
    [15, 20, '#ffb4c6', 66],
    [90, 15, '#ffd9a8', 61],
    [80, 95, '#ff8fb0', 77],
    [10, 100, '#ffe7b0', 66],
  ]),
  mesh('fruit-salad', 'Fruit Salad', '#ffe3c2', [
    [10, 10, '#ff8fab', 61],
    [90, 10, '#ffd84d', 61],
    [90, 90, '#5fd4a8', 66],
    [10, 90, '#ff9a3c', 61],
  ]),
  mesh('taffy', 'Taffy', '#ffd6c9', [
    [20, 80, '#ff9e7a', 66],
    [75, 20, '#ffc6da', 66],
    [95, 85, '#ffe991', 55],
  ]),
  mesh('sorbet', 'Sorbet', '#ffb8c9', [
    [0, 0, '#ff6a8f', 77],
    [100, 30, '#ffc08a', 66],
    [50, 100, '#c9b8ff', 77],
  ]),
  mesh('bubblegum', 'Bubblegum', '#ffd1e3', [
    [20, 30, '#ff8fc8', 61],
    [85, 70, '#a9c8ff', 66],
    [60, 5, '#ffe9f2', 55],
  ]),
  mesh('sea-glass', 'Sea Glass', '#cdefe6', [
    [10, 10, '#a9c8ff', 66],
    [90, 20, '#a6ebcf', 66],
    [60, 95, '#e2d9ff', 66],
  ]),
  mesh('peach-bloom', 'Peach Bloom', '#ffe6d6', [
    [0, 0, '#ffc2a0', 61],
    [100, 0, '#ffd8e4', 55],
    [100, 100, '#ffb38a', 61],
    [0, 100, '#ffe9b8', 55],
    [50, 50, '#fff6ee', 39],
  ]),
  mesh('mint-chip', 'Mint Chip', '#d8f5e8', [
    [10, 90, '#5fd4a8', 66],
    [90, 10, '#b8f0d0', 66],
    [85, 85, '#a9c8ff', 55],
  ]),
  mesh('lagoon', 'Lagoon', '#7fd8d0', [
    [0, 0, '#4f9bff', 66],
    [100, 10, '#7cf0c4', 61],
    [85, 100, '#3e6be8', 66],
    [10, 95, '#a6f5e0', 55],
    [50, 45, '#d6fff4', 33],
  ]),
  mesh('aurora', 'Aurora Pop', '#1e1633', [
    [20, 20, '#8b6cff', 66],
    [85, 30, '#ff4f7b', 61],
    [50, 100, '#5fd4a8', 66],
  ]),
  mesh('dusk', 'Dusk Candy', '#2b1b33', [
    [10, 90, '#c2376b', 72],
    [90, 85, '#ff9a3c', 61],
    [60, 10, '#5b3fd6', 66],
  ]),
  mesh('blue-hour', 'Blue Hour', '#0f1424', [
    [10, 5, '#2b3a8c', 61],
    [95, 20, '#6b3fd6', 55],
    [70, 105, '#1e6e8c', 66],
    [0, 90, '#141c3a', 55],
    [55, 50, '#24306a', 39],
  ]),
];

export const CANDY_SOLIDS = [
  '#ffffff',
  '#fbf7f1',
  '#f6eee2',
  '#f3e9da',
  '#f2f2f4',
  '#e5e5e5',
  '#ffe3ea',
  '#fff1b8',
  '#ddf6ea',
  '#dce9ff',
  '#e6deff',
  '#ff4f7b',
  '#ff9a3c',
  '#ffd84d',
  '#1b1f2a',
  '#1c1c1f',
  '#241b17',
  '#121014',
] as const;
