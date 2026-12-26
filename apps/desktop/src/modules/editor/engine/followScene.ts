import type { Annotation } from '../annotations/types';
import type { ComputedLayout } from '../types';

/**
 * Keeps annotations where they belong when the scene changes under them. Blur masks on the
 * capture move and resize with it, so they never uncover what they hide. With `rescaleText`
 * (a new canvas size), texts keep their relative place on the canvas.
 */
export function followScene(
  annotations: Annotation[],
  from: ComputedLayout,
  to: ComputedLayout,
  rescaleText: boolean
): Annotation[] {
  const a = from.screenshot;
  const b = to.screenshot;
  const scaleX = a.width > 0 ? b.width / a.width : 1;
  const scaleY = a.height > 0 ? b.height / a.height : 1;
  const canvasX = to.canvasWidth / from.canvasWidth;
  const canvasY = to.canvasHeight / from.canvasHeight;

  return annotations.map((annotation) => {
    if (annotation.type === 'blur') {
      const x = annotation.x + annotation.width / 2;
      const y = annotation.y + annotation.height / 2;
      const onCapture = x >= a.x && x <= a.x + a.width && y >= a.y && y <= a.y + a.height;
      return onCapture
        ? {
            ...annotation,
            x: b.x + (annotation.x - a.x) * scaleX,
            y: b.y + (annotation.y - a.y) * scaleY,
            width: annotation.width * scaleX,
            height: annotation.height * scaleY,
          }
        : annotation;
    }
    if (annotation.type === 'text' && rescaleText) {
      return {
        ...annotation,
        x: annotation.x * canvasX,
        y: annotation.y * canvasY,
        fontSize: Math.max(12, Math.round(annotation.fontSize * Math.min(canvasX, canvasY))),
      };
    }
    return annotation;
  });
}
