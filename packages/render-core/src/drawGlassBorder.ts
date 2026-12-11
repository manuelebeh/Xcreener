import type { GlassBorderConfig, LayoutRect } from '@xcreener/editor-core';

/** Refractive index of the glass; the medium around it is air (n = 1). */
const GLASS_INDEX = 1.5;
/** Light comes from the top left. The rim is lit on both opposite sides, like Apple's. */
const LIGHT = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };
const MAX_SIN = 0.999;

/**
 * Distance, in bezel widths, that a vertical ray travels sideways inside the glass before
 * it leaves it. `u` runs from 0 at the outer edge to 1 at the inner edge.
 *
 * The bezel is a convex quarter circle, so its slope angle satisfies sin(phi) = 1 - u.
 * Snell-Descartes (sin(phi) = n sin(theta)) gives the refracted angle; the ray then bends
 * by phi - theta toward the inside of the shape.
 */
export function refractionShift(u: number): number {
  const sinPhi = Math.min(1 - Math.min(Math.max(u, 0), 1), MAX_SIN);
  const phi = Math.asin(sinPhi);
  const theta = Math.asin(sinPhi / GLASS_INDEX);
  return Math.tan(phi - theta);
}

interface RoundedBox {
  cx: number;
  cy: number;
  halfWidth: number;
  halfHeight: number;
  radius: number;
}

interface Sample {
  /** Signed distance to the outline: negative inside. */
  distance: number;
  /** Unit vector pointing out of the shape. */
  nx: number;
  ny: number;
}

function sampleRoundedBox(box: RoundedBox, x: number, y: number): Sample {
  const dx = x - box.cx;
  const dy = y - box.cy;
  const sx = dx < 0 ? -1 : 1;
  const sy = dy < 0 ? -1 : 1;
  const qx = Math.abs(dx) - (box.halfWidth - box.radius);
  const qy = Math.abs(dy) - (box.halfHeight - box.radius);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const outside = Math.hypot(ox, oy);
  const distance = outside + Math.min(Math.max(qx, qy), 0) - box.radius;

  if (qx > 0 && qy > 0) {
    return { distance, nx: (sx * ox) / outside, ny: (sy * oy) / outside };
  }
  return qx > qy ? { distance, nx: sx, ny: 0 } : { distance, nx: 0, ny: sy };
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function sampleBilinear(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
  out: number[]
): void {
  const fx = Math.min(Math.max(x - 0.5, 0), width - 1);
  const fy = Math.min(Math.max(y - 0.5, 0), height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(x0 + 1, width - 1);
  const y1 = Math.min(y0 + 1, height - 1);
  const tx = fx - x0;
  const ty = fy - y0;

  for (let channel = 0; channel < 3; channel++) {
    const top =
      (data[(y0 * width + x0) * 4 + channel] ?? 0) * (1 - tx) +
      (data[(y0 * width + x1) * 4 + channel] ?? 0) * tx;
    const bottom =
      (data[(y1 * width + x0) * 4 + channel] ?? 0) * (1 - tx) +
      (data[(y1 * width + x1) * 4 + channel] ?? 0) * tx;
    out[channel] = top * (1 - ty) + bottom * ty;
  }
}

/** Outer outline of the bezel for a screenshot rect, used to shape the drop shadow too. */
export function glassOuterRect(
  rect: LayoutRect,
  borderRadius: number,
  glass: GlassBorderConfig | undefined
): { rect: LayoutRect; radius: number } {
  if (!glass?.enabled || glass.thickness <= 0) {
    return { rect, radius: borderRadius };
  }
  const t = glass.thickness;
  return {
    rect: { x: rect.x - t, y: rect.y - t, width: rect.width + t * 2, height: rect.height + t * 2 },
    radius: borderRadius + t,
  };
}

/**
 * Draws a liquid glass bezel around `rect`. Call it after the screenshot is drawn: the
 * bezel refracts whatever the canvas holds under it, so the capture edge bends inside it.
 * `pixelRatio` must be the scale of the context transform.
 */
export function drawGlassBorder(
  ctx: CanvasRenderingContext2D,
  rect: LayoutRect,
  borderRadius: number,
  glass: GlassBorderConfig | undefined,
  canvasWidth: number,
  canvasHeight: number,
  pixelRatio: number
): void {
  if (!glass?.enabled || glass.thickness <= 0 || typeof ctx.getImageData !== 'function') {
    return;
  }

  const t = glass.thickness;
  const innerRadius = Math.min(borderRadius, rect.width / 2, rect.height / 2);
  const outerBox: RoundedBox = {
    cx: rect.x + rect.width / 2,
    cy: rect.y + rect.height / 2,
    halfWidth: rect.width / 2 + t,
    halfHeight: rect.height / 2 + t,
    radius: innerRadius + t,
  };

  const pr = pixelRatio;
  const bx0 = Math.max(0, Math.floor((rect.x - t) * pr));
  const by0 = Math.max(0, Math.floor((rect.y - t) * pr));
  const bx1 = Math.min(Math.round(canvasWidth * pr), Math.ceil((rect.x + rect.width + t) * pr));
  const by1 = Math.min(Math.round(canvasHeight * pr), Math.ceil((rect.y + rect.height + t) * pr));
  const width = bx1 - bx0;
  const height = by1 - by0;
  if (width <= 0 || height <= 0) {
    return;
  }

  const image = ctx.getImageData(bx0, by0, width, height);
  // Read from an untouched copy while writing the result into the image itself.
  const src = new Uint8ClampedArray(image.data);
  const out = image.data;

  const rimWidth = Math.max(1.2, t * 0.1);
  const rgb = [0, 0, 0];

  for (let py = 0; py < height; py++) {
    const y = (by0 + py + 0.5) / pr;

    // Pixels inside the capture are far from the bezel: skip them without any math.
    let skipFrom = width;
    let skipTo = width;
    if (y >= rect.y && y <= rect.y + rect.height) {
      const inRoundedRows = y >= rect.y + innerRadius && y <= rect.y + rect.height - innerRadius;
      const spanStart = inRoundedRows ? rect.x : rect.x + innerRadius;
      const spanEnd = inRoundedRows ? rect.x + rect.width : rect.x + rect.width - innerRadius;
      skipFrom = Math.max(0, Math.ceil(spanStart * pr) - bx0 + 1);
      skipTo = Math.min(width, Math.floor(spanEnd * pr) - bx0 - 1);
    }

    for (let px = 0; px < width; px++) {
      if (px >= skipFrom && px < skipTo) {
        px = skipTo - 1;
        continue;
      }

      const x = (bx0 + px + 0.5) / pr;
      const { distance, nx, ny } = sampleRoundedBox(outerBox, x, y);
      // Distance from the capture edge is `distance + t`; both edges are anti-aliased.
      const coverage = clamp01(0.5 - distance * pr) * clamp01(0.5 + (distance + t) * pr);
      if (coverage <= 0) {
        continue;
      }

      const depth = Math.min(Math.max(-distance, 0), t);
      const u = depth / t;

      // Bend the ray toward the inside: the pixel shows what sits further in.
      const shift = refractionShift(u) * t;
      sampleBilinear(
        src,
        width,
        height,
        (x - nx * shift) * pr - bx0,
        (y - ny * shift) * pr - by0,
        rgb
      );

      const facing = Math.abs(nx * LIGHT.x + ny * LIGHT.y);
      const outerRim = facing ** 1.4 * Math.exp(-depth / rimWidth) * 0.85;
      const innerRim = facing ** 2 * Math.exp(-(t - depth) / (rimWidth * 0.8)) * 0.4;
      const body = 0.08 + facing * 0.05;
      const lift = Math.min(1, body + outerRim + innerRim);
      // A hairline darker edge keeps the glass visible on pale backgrounds.
      const edge = Math.exp(-depth / (rimWidth * 0.5)) * 0.1 * (1 - facing);

      const i = (py * width + px) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const base = (rgb[channel] ?? 0) * (1 - edge);
        const glassColor = base + (255 - base) * lift;
        const original = src[i + channel] ?? 0;
        out[i + channel] = original + (glassColor - original) * coverage;
      }
    }
  }

  ctx.putImageData(image, bx0, by0);
}
