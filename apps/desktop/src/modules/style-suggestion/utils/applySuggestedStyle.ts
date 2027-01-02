import type { StyleSuggestion } from '@xcreener/style-suggestion-core';
import { useEditorStore } from '@/modules/editor/store';
import type { BackgroundConfig } from '@/modules/editor/types';
import { createBlurredScreenshotBackground } from './blurredScreenshotBackground';

async function resolveBackground(
  suggestion: StyleSuggestion,
  screenshot: ImageBitmap
): Promise<BackgroundConfig> {
  const { background } = suggestion;

  if (background.type === 'gradient') {
    return { type: 'gradient', presetId: background.presetId };
  }

  if (background.type === 'solid') {
    return { type: 'solid', color: background.color };
  }

  const blurred = await createBlurredScreenshotBackground(screenshot);
  return { type: 'image', source: blurred };
}

/** False when another capture was opened meanwhile: nothing was applied. */
export async function applySuggestedStyle(suggestion: StyleSuggestion): Promise<boolean> {
  const { screenshot, updateBackground, setPadding, setBorderRadius, updateShadow } =
    useEditorStore.getState();

  if (!screenshot) {
    return false;
  }

  const { captureId } = useEditorStore.getState();
  const background = await resolveBackground(suggestion, screenshot);
  if (useEditorStore.getState().captureId !== captureId) {
    if (background.type === 'image') {
      background.source?.close();
    }
    return false;
  }

  setPadding(suggestion.padding);
  updateBackground(background);
  setBorderRadius(suggestion.borderRadius);
  updateShadow(suggestion.shadow);
  return true;
}
