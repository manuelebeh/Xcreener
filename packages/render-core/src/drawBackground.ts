import { type GradientPreset, resolveGradient } from '@xcreener/editor-core';
import type { RenderBackgroundConfig } from './types';

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  imageWidth: number,
  imageHeight: number,
  width: number,
  height: number
): void {
  const scale = Math.max(width / imageWidth, height / imageHeight);
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  const x = (width - drawWidth) / 2;
  const y = (height - drawHeight) / 2;
  ctx.drawImage(image, x, y, drawWidth, drawHeight);
}

function drawMeshBackground(
  ctx: CanvasRenderingContext2D,
  mesh: NonNullable<GradientPreset['mesh']>,
  width: number,
  height: number
): void {
  ctx.fillStyle = mesh.base;
  ctx.fillRect(0, 0, width, height);

  // As in CSS, the first blob listed ends up on top.
  for (const blob of [...mesh.blobs].reverse()) {
    const cx = blob.x * width;
    const cy = blob.y * height;
    const farthest = Math.hypot(
      Math.max(Math.abs(cx), Math.abs(width - cx)),
      Math.max(Math.abs(cy), Math.abs(height - cy))
    );
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, blob.radius * farthest);
    gradient.addColorStop(0, blob.color);
    gradient.addColorStop(1, `${blob.color}00`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
}

/** Whether dark ink reads better than white on this background. */
export function isLightBackground(background: RenderBackgroundConfig): boolean {
  if (background.type === 'image') {
    return false;
  }
  let colors: string[];
  if (background.type === 'solid') {
    colors = [background.color];
  } else {
    const preset = resolveGradient(background);
    colors = preset.mesh ? [preset.mesh.base] : preset.stops.map((stop) => stop.color);
  }
  const luminance = colors.map((color) => {
    const value = Number.parseInt(color.slice(1), 16);
    return 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255);
  });
  return luminance.reduce((sum, l) => sum + l, 0) / luminance.length > 150;
}

function drawLinearGradientBackground(
  ctx: CanvasRenderingContext2D,
  preset: GradientPreset,
  width: number,
  height: number
): void {
  const radians = (preset.angle * Math.PI) / 180;
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const length = Math.sqrt(width * width + height * height) / 2;
  const x0 = halfWidth - Math.cos(radians) * length;
  const y0 = halfHeight - Math.sin(radians) * length;
  const x1 = halfWidth + Math.cos(radians) * length;
  const y1 = halfHeight + Math.sin(radians) * length;

  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const stop of preset.stops) {
    gradient.addColorStop(stop.offset, stop.color);
  }

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  background: RenderBackgroundConfig,
  width: number,
  height: number
): void {
  switch (background.type) {
    case 'gradient': {
      const preset = resolveGradient(background);
      if (preset.mesh) {
        drawMeshBackground(ctx, preset.mesh, width, height);
      } else {
        drawLinearGradientBackground(ctx, preset, width, height);
      }
      break;
    }
    case 'solid':
      ctx.fillStyle = background.color;
      ctx.fillRect(0, 0, width, height);
      break;
    case 'image':
      if (background.source) {
        const size = readImageSize(background.source);
        if (size) {
          drawCoverImage(ctx, background.source, size.width, size.height, width, height);
        } else {
          ctx.fillStyle = '#1a1a1a';
          ctx.fillRect(0, 0, width, height);
        }
      } else {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, width, height);
      }
      break;
  }
}

function readImageSize(source: CanvasImageSource): { width: number; height: number } | null {
  if ('width' in source && 'height' in source) {
    const width = source.width;
    const height = source.height;
    if (typeof width === 'number' && typeof height === 'number') {
      return { width, height };
    }
  }
  return null;
}
