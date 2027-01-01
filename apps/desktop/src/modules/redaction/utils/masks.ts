import type { Annotation, BlurAnnotation } from '@/modules/editor/annotations/types';
import { selectRenderInput, useEditorStore } from '@/modules/editor/store';
import { useRedactionStore } from '../store';
import type { Detection, Mask } from '../types';
import { mapRegionToLayout } from './mapToLayout';

/**
 * What is still visible and what a blur covers. The canvas decides: a mask can be undone,
 * redone or deleted there without going through the redaction panel.
 */
export function splitDetections(detections: Detection[], masks: Mask[], annotations: Annotation[]) {
  const onCanvas = new Set(annotations.map((annotation) => annotation.id));
  const covered = new Set(
    masks.filter((mask) => onCanvas.has(mask.annotationId)).map((mask) => mask.detectionId)
  );
  return {
    open: detections.filter((detection) => !covered.has(detection.id)),
    masked: detections.filter((detection) => covered.has(detection.id)),
  };
}

export function openDetections(): Detection[] {
  const { detections, masks } = useRedactionStore.getState();
  return splitDetections(detections, masks, useEditorStore.getState().annotations).open;
}

/** Gives detections found again their previous id, which ties them to their masks. */
export function keepIds(detections: Detection[], previous: Detection[]): Detection[] {
  return detections.map((detection) => {
    const known = previous.find(
      (item) =>
        item.kind === detection.kind &&
        item.x === detection.x &&
        item.y === detection.y &&
        item.width === detection.width &&
        item.height === detection.height
    );
    return known ? { ...detection, id: known.id } : detection;
  });
}

export function maskDetections(detections: Detection[]): void {
  const editor = useEditorStore.getState();
  const input = selectRenderInput(editor);
  if (!input) {
    return;
  }
  const { style, addMasks } = useRedactionStore.getState();
  editor.pushHistory();
  addMasks(
    detections.map((detection) => {
      const rect = mapRegionToLayout(detection, input);
      const annotation: BlurAnnotation = {
        type: 'blur',
        id: crypto.randomUUID(),
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        mode: style.mode,
        intensity: 12,
        ...(style.mode === 'solid' ? { color: style.color } : {}),
      };
      editor.addAnnotation(annotation);
      return { annotationId: annotation.id, detectionId: detection.id };
    })
  );
  // Adding selects: keep the redaction panel in view instead of the last mask's options.
  editor.selectAnnotation(null);
}

export function removeMasks(): void {
  const editor = useEditorStore.getState();
  editor.pushHistory();
  for (const mask of useRedactionStore.getState().masks) {
    editor.removeAnnotation(mask.annotationId);
  }
}
