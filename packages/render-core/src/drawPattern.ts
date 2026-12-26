import type { BackgroundPattern } from '@xcreener/editor-core';
import { isLightBackground } from './drawBackground';
import type { RenderBackgroundConfig } from './types';

/** Number of cells across the longest side, so a pattern looks the same at any export size. */
const CELLS = 28;

function drawDots(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cell: number
): void {
  ctx.beginPath();
  for (let y = cell / 2; y < height; y += cell) {
    for (let x = cell / 2; x < width; x += cell) {
      ctx.moveTo(x + cell * 0.09, y);
      ctx.arc(x, y, cell * 0.09, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cell: number
): void {
  ctx.beginPath();
  for (let x = cell; x < width; x += cell) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = cell; y < height; y += cell) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
}

function drawWaves(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cell: number
): void {
  // Tilted, so the lines are drawn over a square that covers the whole rotated canvas.
  const reach = Math.hypot(width, height) / 2;
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-35 * Math.PI) / 180);
  ctx.lineWidth = cell * 0.18;
  ctx.beginPath();
  for (let y = -reach; y <= reach; y += cell) {
    ctx.moveTo(-reach, y);
    for (let x = -reach; x <= reach; x += cell / 2) {
      ctx.lineTo(x, y + Math.sin((x / (cell * 7)) * Math.PI * 2) * cell * 0.6);
    }
  }
  ctx.stroke();
}

function drawCircles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cell: number
): void {
  ctx.lineWidth = cell * 0.12;
  ctx.beginPath();
  for (let radius = cell; radius < Math.hypot(width, height); radius += cell * 1.5) {
    ctx.moveTo(width + radius, 0);
    ctx.arc(width, 0, radius, 0, Math.PI * 2);
  }
  ctx.stroke();
}

const PATTERNS = { waves: drawWaves, dots: drawDots, grid: drawGrid, circles: drawCircles };

/** Faint texture over the background, dark on light colors and light on dark ones. */
export function drawPattern(
  ctx: CanvasRenderingContext2D,
  pattern: BackgroundPattern | undefined,
  background: RenderBackgroundConfig,
  width: number,
  height: number
): void {
  if (!pattern || pattern === 'none') {
    return;
  }
  const color = isLightBackground(background) ? 'rgba(0, 0, 0, 0.07)' : 'rgba(255, 255, 255, 0.1)';
  const cell = Math.max(width, height) / CELLS;

  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = cell * 0.04;
  PATTERNS[pattern](ctx, width, height, cell);
  ctx.restore();
}
