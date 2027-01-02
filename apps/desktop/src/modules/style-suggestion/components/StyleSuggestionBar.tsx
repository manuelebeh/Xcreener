import type { ContentClass, StyleSuggestion } from '@xcreener/style-suggestion-core';
import { Button } from '@xcreener/ui';
import { getGradientPreset } from '@/modules/editor/engine/gradients';
import { useEditorStore } from '@/modules/editor/store';
import { useApplySuggestedStyle } from '../hooks/useStyleSuggestion';
import { useStyleSuggestionStore } from '../store';

const CONTENT_NAMES: Record<ContentClass, string> = {
  code: 'code',
  ui: 'a web UI',
  terminal: 'a terminal',
  photo: 'a photo',
  diagram: 'a diagram',
  text: 'a document',
};

function backgroundName(background: StyleSuggestion['background']): string {
  switch (background.type) {
    case 'gradient':
      return getGradientPreset(background.presetId).name;
    case 'solid':
      return 'Solid color';
    case 'blurred-screenshot':
      return 'Blurred capture';
  }
}

export function StyleSuggestionBar() {
  const screenshot = useEditorStore((s) => s.screenshot);
  const status = useStyleSuggestionStore((s) => s.status);
  const contentClass = useStyleSuggestionStore((s) => s.contentClass);
  const suggestion = useStyleSuggestionStore((s) => s.suggestion);
  const confidence = useStyleSuggestionStore((s) => s.confidence);
  const error = useStyleSuggestionStore((s) => s.error);
  const dismiss = useStyleSuggestionStore((s) => s.dismiss);
  const applySuggested = useApplySuggestedStyle();

  if (!screenshot || status === 'idle' || status === 'dismissed') {
    return null;
  }

  return (
    // One height for every state: the result must not push the rows below under the pointer.
    <div
      className="min-h-26 space-y-2 rounded-md bg-soft p-3 text-[13px] text-foreground"
      data-testid="style-suggestion-bar"
    >
      <div className="flex items-start justify-between gap-2">
        {status === 'classifying' ? <p className="text-muted">Analyzing content…</p> : null}
        {status === 'error' ? (
          <p className="text-muted">{error ?? 'Style suggestion unavailable'}</p>
        ) : null}
        {status === 'ready' && suggestion && contentClass ? (
          <>
            <p title={`${Math.round(confidence * 100)}% sure`}>
              <span className="block font-bold">Looks like {CONTENT_NAMES[contentClass]}</span>
              {backgroundName(suggestion.background)}, {suggestion.padding} px margin
            </p>
            <button
              type="button"
              className="sg-focus-ring -mt-1 -mr-1 size-6 shrink-0 rounded-sm font-medium hover:bg-foreground/[0.08]"
              onClick={dismiss}
              aria-label="Dismiss style suggestion"
              data-testid="style-suggestion-dismiss"
            >
              ×
            </button>
          </>
        ) : null}
      </div>
      {status === 'ready' && suggestion ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="w-full text-[13px]"
          onClick={() => void applySuggested()}
          data-testid="style-suggestion-apply"
        >
          Apply
        </Button>
      ) : null}
    </div>
  );
}
