import {
  type LayoutRect,
  type MockupConfig,
  mockupOuterRect,
  type ShadowConfig,
} from '@xcreener/editor-core';
import { drawScreenshot } from './drawScreenshot';
import { drawShadow } from './drawShadow';
import type { RenderScreenshotSource } from './types';

const FONT = '-apple-system, "Segoe UI", system-ui, sans-serif';
const TRAFFIC_LIGHTS = ['#ff5f57', '#febc2e', '#28c840'];
const DEVICE_BODY = '#121216';
const DEVICE_RIM = '#45454d';

/** Rough luminance, to pick readable marks on a chosen frame color. */
function isDark(color: string): boolean {
  const value = Number.parseInt(color.slice(1), 16);
  const luminance =
    0.299 * ((value >> 16) & 255) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255);
  return luminance < 140;
}

function fillRound(
  ctx: CanvasRenderingContext2D,
  rect: LayoutRect,
  radius: number | number[],
  fill: string | CanvasGradient
): void {
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawAddress(
  ctx: CanvasRenderingContext2D,
  url: string,
  bar: LayoutRect,
  dark: boolean
): void {
  if (!url.trim()) {
    return;
  }
  const pill = {
    x: bar.x + bar.width * 0.28,
    y: bar.y + bar.height * 0.18,
    width: bar.width * 0.44,
    height: bar.height * 0.64,
  };
  fillRound(ctx, pill, pill.height * 0.3, dark ? '#1f1f23' : '#ffffff');
  ctx.save();
  ctx.beginPath();
  ctx.rect(pill.x, pill.y, pill.width, pill.height);
  ctx.clip();
  ctx.fillStyle = dark ? '#c9c9d1' : '#55555e';
  ctx.font = `${pill.height * 0.6}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(url.trim(), pill.x + pill.width / 2, pill.y + pill.height / 2);
  ctx.restore();
}

function drawWindowControls(
  ctx: CanvasRenderingContext2D,
  bar: LayoutRect,
  windows: boolean,
  dark: boolean
): void {
  const unit = bar.height;
  const middle = bar.y + unit / 2;
  if (!windows) {
    TRAFFIC_LIGHTS.forEach((color, index) => {
      ctx.beginPath();
      ctx.arc(bar.x + unit * (0.55 + index * 0.45), middle, unit * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });
    return;
  }

  // Minimize, maximize, close.
  const half = unit * 0.13;
  const [minimize, maximize, close] = [2.5, 1.5, 0.55].map((n) => bar.x + bar.width - unit * n) as [
    number,
    number,
    number,
  ];
  ctx.strokeStyle = dark ? '#e4e4ea' : '#34343c';
  ctx.lineWidth = Math.max(1, unit * 0.035);
  ctx.beginPath();
  ctx.moveTo(minimize - half, middle);
  ctx.lineTo(minimize + half, middle);
  ctx.rect(maximize - half, middle - half, half * 2, half * 2);
  ctx.moveTo(close - half, middle - half);
  ctx.lineTo(close + half, middle + half);
  ctx.moveTo(close + half, middle - half);
  ctx.lineTo(close - half, middle + half);
  ctx.stroke();
}

function drawWindow(
  ctx: CanvasRenderingContext2D,
  screenshot: RenderScreenshotSource,
  rect: LayoutRect,
  borderRadius: number,
  shadow: ShadowConfig,
  mockup: MockupConfig
): void {
  const outer = mockupOuterRect(rect, mockup.style, mockup.bezel);
  const radius = Math.max(borderRadius, rect.width * 0.012);
  const dark = mockup.color ? isDark(mockup.color) : mockup.style.endsWith('dark');
  const bar = { x: outer.x, y: outer.y, width: outer.width, height: rect.y - outer.y };

  drawShadow(ctx, outer, radius, shadow);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(outer.x, outer.y, outer.width, outer.height, radius);
  ctx.clip();
  ctx.fillStyle = mockup.color ?? (dark ? '#2c2c31' : '#ececef');
  ctx.fillRect(outer.x, outer.y, outer.width, outer.height);
  drawScreenshot(ctx, screenshot, rect, 0);
  drawWindowControls(ctx, bar, mockup.style.startsWith('windows'), dark);
  drawAddress(ctx, mockup.url, bar, dark);
  ctx.restore();
}

/** Two cards peeking out above the capture. */
function drawStack(
  ctx: CanvasRenderingContext2D,
  screenshot: RenderScreenshotSource,
  rect: LayoutRect,
  borderRadius: number,
  shadow: ShadowConfig,
  mockup: MockupConfig
): void {
  const outer = mockupOuterRect(rect, mockup.style, mockup.bezel);
  const radius = Math.max(borderRadius, rect.width * 0.012);
  const color = mockup.color ?? (mockup.style === 'stack-dark' ? '#1c1c1f' : '#ffffff');
  const step = (rect.y - outer.y) / 2;

  for (const level of [2, 1]) {
    const inset = rect.width * 0.025 * level;
    ctx.globalAlpha = level === 2 ? 0.45 : 0.75;
    fillRound(
      ctx,
      {
        x: rect.x + inset,
        y: rect.y - step * level,
        width: rect.width - inset * 2,
        height: rect.height,
      },
      radius,
      color
    );
  }
  ctx.globalAlpha = 1;
  drawShadow(ctx, rect, radius, shadow);
  drawScreenshot(ctx, screenshot, rect, radius);
}

function drawHandheld(
  ctx: CanvasRenderingContext2D,
  screenshot: RenderScreenshotSource,
  rect: LayoutRect,
  shadow: ShadowConfig,
  mockup: MockupConfig
): void {
  const outer = mockupOuterRect(rect, mockup.style, mockup.bezel);
  const phone = mockup.style === 'phone';
  const bodyRadius = rect.width * (phone ? 0.13 : 0.06);

  drawShadow(ctx, outer, bodyRadius, shadow);
  fillRound(ctx, outer, bodyRadius, mockup.color ?? DEVICE_BODY);
  ctx.strokeStyle = DEVICE_RIM;
  ctx.lineWidth = rect.width * 0.006;
  ctx.stroke();
  drawScreenshot(ctx, screenshot, rect, rect.width * (phone ? 0.09 : 0.03));
  if (phone && mockup.notch) {
    const island = { width: rect.width * 0.3, height: rect.width * 0.085 };
    fillRound(
      ctx,
      {
        x: rect.x + (rect.width - island.width) / 2,
        y: rect.y + rect.width * 0.028,
        ...island,
      },
      island.height / 2,
      '#000000'
    );
  }
}

function drawLaptop(
  ctx: CanvasRenderingContext2D,
  screenshot: RenderScreenshotSource,
  rect: LayoutRect,
  shadow: ShadowConfig,
  mockup: MockupConfig
): void {
  const outer = mockupOuterRect(rect, mockup.style, mockup.bezel);
  const bezel = rect.y - outer.y;
  const lid = {
    x: rect.x - bezel,
    y: outer.y,
    width: rect.width + bezel * 2,
    height: rect.height + bezel * 2,
  };
  const radius = rect.width * 0.024;

  drawShadow(ctx, lid, radius, shadow);
  fillRound(ctx, lid, [radius, radius, 0, 0], mockup.color ?? DEVICE_BODY);
  drawScreenshot(ctx, screenshot, rect, rect.width * 0.004);

  const deck = {
    x: outer.x,
    y: lid.y + lid.height,
    width: outer.width,
    height: outer.y + outer.height - (lid.y + lid.height),
  };
  const metal = ctx.createLinearGradient(0, deck.y, 0, deck.y + deck.height);
  metal.addColorStop(0, '#e3e4e8');
  metal.addColorStop(1, '#9b9da4');
  fillRound(ctx, deck, [0, 0, deck.height * 0.7, deck.height * 0.7], metal);
  const notch = rect.width * 0.14;
  fillRound(
    ctx,
    {
      x: deck.x + (deck.width - notch) / 2,
      y: deck.y,
      width: notch,
      height: deck.height * 0.3,
    },
    [0, 0, deck.height * 0.3, deck.height * 0.3],
    '#8b8d94'
  );
}

/** Draws the capture inside its window or device, shadow included. */
export function drawMockup(
  ctx: CanvasRenderingContext2D,
  screenshot: RenderScreenshotSource,
  rect: LayoutRect,
  borderRadius: number,
  shadow: ShadowConfig,
  mockup: MockupConfig
): void {
  ctx.save();
  switch (mockup.style) {
    case 'phone':
    case 'tablet':
      drawHandheld(ctx, screenshot, rect, shadow, mockup);
      break;
    case 'laptop':
      drawLaptop(ctx, screenshot, rect, shadow, mockup);
      break;
    case 'stack-light':
    case 'stack-dark':
      drawStack(ctx, screenshot, rect, borderRadius, shadow, mockup);
      break;
    default:
      drawWindow(ctx, screenshot, rect, borderRadius, shadow, mockup);
  }
  ctx.restore();
}
