import { useEffect } from 'react';
import { useEditorStore } from '@/modules/editor/store';
import { useSettingsStore } from '@/modules/settings/store';
import { useStyleSuggestionStore } from '../store';
import { useStyleSuggestionScan } from './useStyleSuggestion';

export function useAutoStyleSuggestion(): void {
  const autoStyleSuggestion = useSettingsStore((s) => s.autoStyleSuggestion);
  // Keyed on the capture, not the bitmap: Balance/Inset swaps should not reset the suggestion.
  const captureId = useEditorStore((s) => (s.screenshot ? s.captureId : null));
  const { scan } = useStyleSuggestionScan();

  useEffect(() => {
    if (captureId === useStyleSuggestionStore.getState().captureId) {
      return;
    }
    useStyleSuggestionStore.getState().clear();
    useStyleSuggestionStore.setState({ captureId });
    if (autoStyleSuggestion && captureId !== null) {
      void scan();
    }
  }, [autoStyleSuggestion, captureId, scan]);
}
